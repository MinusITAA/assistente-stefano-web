#!/usr/bin/env python3
"""Clipping Studio: local-only rendering service; no credentials or remote calls."""
from __future__ import annotations
import argparse, importlib.util, json, math, mimetypes, os, re, secrets, shutil, subprocess, threading, time, uuid, webbrowser, zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import youtube_client as yt

ROOT = Path(__file__).resolve().parent
MAX_UPLOAD = 1024**3
MAX_JSON = 2 * 1024**2
FORMATS = 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm'
ID_RE = re.compile(r'^[0-9a-f]{32}$')
STATIC = {'/': 'index.html', '/index.html': 'index.html', '/studio.css': 'studio.css', '/studio.js': 'studio.js', '/core.js': 'core.js'}
DATA = Path(os.environ.get('CLIPPING_STUDIO_DATA', str(Path.home() / 'ClippingStudio'))).expanduser().resolve()
TOKEN = secrets.token_urlsafe(32)
JOBS: dict = {}
LOCK = threading.Lock()
BUSY = threading.Lock()


def run(cmd, timeout=120, cwd=None):
    p = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout, cwd=cwd)
    if p.returncode:
        raise ValueError((p.stderr or 'Errore del programma video')[-1500:])
    return p.stdout


def require_video_tools():
    for tool in ('ffmpeg', 'ffprobe'):
        if not shutil.which(tool):
            raise ValueError(f'{tool} non trovato. Installa FFmpeg e riavvia.')


def probe(path):
    require_video_tools()
    result = json.loads(run(['ffprobe','-v','error','-protocol_whitelist','file,pipe','-format_whitelist',FORMATS,'-show_streams','-show_format','-of','json',str(path)], 45))
    videos = [x for x in result.get('streams', []) if x.get('codec_type') == 'video' and not x.get('disposition',{}).get('attached_pic')]
    if not videos:
        raise ValueError('Il file non contiene una traccia video valida.')
    duration = float(result.get('format',{}).get('duration',0))
    if not math.isfinite(duration) or duration <= 0 or duration > 4*3600:
        raise ValueError('Durata video non valida o superiore a 4 ore.')
    v = videos[0]
    return {'duration': duration, 'width':v['width'], 'height':v['height'], 'video_index':v['index'], 'has_audio':any(s.get('codec_type') == 'audio' for s in result['streams'])}


def source_data(source_id):
    if not isinstance(source_id,str) or not ID_RE.fullmatch(source_id):
        raise ValueError('Sorgente non valida.')
    folder = DATA / 'sources' / source_id
    metadata = folder / 'meta.json'
    if not metadata.is_file() or not (folder/'source.video').is_file():
        raise ValueError('Carica il video originale autorizzato.')
    return folder/'source.video', json.loads(metadata.read_text(encoding='utf-8'))


def number(value, name):
    if isinstance(value,bool): raise ValueError(f'{name} non valido.')
    try: v = float(value)
    except (TypeError, ValueError): raise ValueError(f'{name} non valido.') from None
    if not math.isfinite(v): raise ValueError(f'{name} non valido.')
    return v


def clean_text(value, limit):
    return str(value or '').replace('\x00','').strip()[:limit]


def validate_segments(raw, duration):
    if not isinstance(raw,list) or len(raw)>10000: raise ValueError('Sottotitoli non validi.')
    segments=[]
    for s in raw:
        if not isinstance(s,dict): raise ValueError('Sottotitolo non valido.')
        a,b = number(s.get('start'),'Inizio sottotitolo'),number(s.get('end'),'Fine sottotitolo')
        t=clean_text(s.get('text'),350)
        if a >= 0 and b>a and a<duration and t:
            segments.append({'start':a,'end':min(b,duration),'text':t})
    return sorted(segments,key=lambda s:s['start'])


def ass_time(seconds):
    cs = max(0, round(seconds*100)); h,cs=divmod(cs,360000); m,cs=divmod(cs,6000); s,cs=divmod(cs,100)
    return f'{h}:{m:02}:{s:02}.{cs:02}'


def ass_text(text):
    # Prevent user-controlled ASS formatting commands. Wrap on words.
    raw=' '.join(str(text).replace('\\','／').replace('{','(').replace('}',')').split())
    import textwrap
    return r'\N'.join(textwrap.wrap(raw, width=30, break_long_words=True, break_on_hyphens=False))


def make_ass(path, start, end, segments, hook):
    header='''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Arial,62,&H00FFFFFF,&H0000FFFF,&H00101010,&H50000000,-1,0,0,0,100,100,0,0,1,5,1,2,68,155,350,1
Style: Hook,Arial,72,&H00FFFFFF,&H0000FFFF,&H00101010,&H50000000,-1,0,0,0,100,100,0,0,1,5,1,8,66,100,210,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
    events=[]
    if hook:
        events.append(f'Dialogue: 1,0:00:00.00,{ass_time(min(2.8,end-start))},Hook,,0,0,0,,{ass_text(hook)}')
    for s in segments:
        a=max(s['start'],start)-start; b=min(s['end'],end)-start
        if b>a:
            # Break bulky cues into readable successive captions.
            words=s['text'].split(); chunks=[' '.join(words[i:i+9]) for i in range(0,len(words),9)]
            for i,ch in enumerate(chunks):
                x=a+(b-a)*i/len(chunks); y=a+(b-a)*(i+1)/len(chunks)
                events.append(f'Dialogue: 0,{ass_time(x)},{ass_time(y)},Caption,,0,0,0,,{ass_text(ch)}')
    path.write_text(header+'\n'.join(events)+'\n',encoding='utf-8')


def sanitize_clips(payload, duration):
    clips=payload.get('clips')
    if not isinstance(clips,list) or not 1<=len(clips)<=8: raise ValueError('Seleziona da 1 a 8 clip.')
    output=[]
    for c in clips:
        if not isinstance(c,dict): raise ValueError('Clip non valida.')
        start,end=number(c.get('start'),'Inizio'),number(c.get('end'),'Fine')
        if start<0 or end>duration+0.05 or not 3<=end-start<=180: raise ValueError('Intervallo clip non valido (3–180 secondi, entro il video).')
        mode=c.get('mode','fit')
        if mode not in ('fit','crop'): raise ValueError('Inquadratura non valida.')
        output.append({'start':start,'end':min(end,duration),'title':clean_text(c.get('title'),100) or 'Clip','hook':clean_text(c.get('hook'),90),'description':clean_text(c.get('description'),1000),'mode':mode})
    return output


def render_job(job_id, payload):
    require_video_tools(); source,meta=source_data(payload.get('source_id'))
    clips=sanitize_clips(payload,meta['duration']); segments=validate_segments(payload.get('segments',[]),meta['duration'])
    folder=DATA/'outputs'/job_id; folder.mkdir(parents=True,exist_ok=False)
    manifest=[]
    for i,c in enumerate(clips,1):
        set_job(job_id, progress=f'Esportazione {i}/{len(clips)}')
        ass=folder/f'clip-{i:02}.ass'; make_ass(ass,c['start'],c['end'],segments,c['hook'])
        if c['mode']=='crop': scale='scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920'
        else: scale='scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x111827'
        vf=f'{scale},setsar=1,subtitles={ass.name}'
        out=folder/f'clip-{i:02}.mp4'
        cmd=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-y','-threads','2','-filter_threads','2','-protocol_whitelist','file,pipe','-format_whitelist',FORMATS,'-ss',str(c['start']),'-i',str(source),'-t',str(c['end']-c['start']),'-map',f"0:{meta['video_index']}",'-map','0:a:0?','-vf',vf,'-r','30','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-b:a','128k','-movflags','+faststart',str(out)]
        run(cmd, timeout=1800, cwd=folder)
        checked=probe(out)
        if checked['width']!=1080 or checked['height']!=1920 or abs(checked['duration']-(c['end']-c['start']))>1.0: raise ValueError('Controllo del video esportato non riuscito.')
        manifest.append({**c,'filename':out.name,'duration':checked['duration'],'url':f'/media/{job_id}/{i:02}'})
    (folder/'manifest.json').write_text(json.dumps({'campaign':clean_text(payload.get('campaign'),200),'clips':manifest},ensure_ascii=False,indent=2),encoding='utf-8')
    with zipfile.ZipFile(folder/'clips.zip','w',zipfile.ZIP_STORED) as z:
        for item in manifest: z.write(folder/item['filename'],item['filename'])
        z.write(folder/'manifest.json','manifest.json')
    return {'clips':manifest,'package':f'/package/{job_id}'}


def transcribe_job(job_id,payload):
    source,meta=source_data(payload.get('source_id'))
    if not meta['has_audio']: raise ValueError('Il video non contiene audio.')
    if importlib.util.find_spec('faster_whisper') is None: raise ValueError('Whisper non installato. Avvia Installa-AI o importa un file SRT.')
    from faster_whisper import WhisperModel
    model_name=payload.get('model','base')
    if model_name not in ('tiny','base','small'): raise ValueError('Modello non valido.')
    language=payload.get('language') or None
    if language not in (None,'it','en','es','de','fr','pt'): raise ValueError('Lingua non valida.')
    set_job(job_id,progress='Caricamento modello Whisper (al primo avvio può scaricarlo)')
    model=WhisperModel(model_name,device='cpu',compute_type='int8',download_root=str(DATA/'models'))
    set_job(job_id,progress='Trascrizione audio in corso')
    iterable,info=model.transcribe(str(source),language=language,vad_filter=True,beam_size=3)
    segments=[]
    for s in iterable:
        segments.append({'start':round(s.start,3),'end':round(s.end,3),'text':s.text.strip()})
        if len(segments)%20==0: set_job(job_id,progress=f'Trascrizione: {s.end:.0f} / {meta["duration"]:.0f} secondi')
    return {'segments':validate_segments(segments,meta['duration']),'language':info.language}


def set_job(job_id, **kwargs):
    with LOCK: JOBS[job_id].update(kwargs)


def start_job(fn,payload,validate_source=True):
    if validate_source: source_data(payload.get('source_id'))
    if not BUSY.acquire(blocking=False): raise ValueError('C’è già un’elaborazione in corso.')
    job_id=uuid.uuid4().hex
    with LOCK: JOBS[job_id]={'status':'running','progress':'Preparazione'}
    def work():
        try: set_job(job_id,status='done',result=fn(job_id,payload),progress='Completato')
        except Exception as e: set_job(job_id,status='error',error=str(e)[:1500],progress='Errore')
        finally: BUSY.release()
    threading.Thread(target=work,daemon=True).start(); return job_id


def exported_clip(payload):
    job=payload.get('renderJob'); idx=payload.get('clipIndex')
    if not isinstance(job,str) or not ID_RE.fullmatch(job) or type(idx) is not int or not 1<=idx<=8: raise ValueError('Clip esportata non valida.')
    folder=DATA/'outputs'/job; manifest=folder/'manifest.json'; target=folder/f'clip-{idx:02}.mp4'
    if not manifest.is_file() or not target.is_file(): raise ValueError('Esporta prima il video nel motore locale.')
    data=json.loads(manifest.read_text(encoding='utf-8'))
    if not any(c.get('filename')==target.name for c in data.get('clips',[])):raise ValueError('Clip non presente nel manifesto di esportazione.')
    return target


def youtube_upload_job(job_id,payload):
    target=exported_clip(payload)
    if not yt.connection_info(DATA)['configured']:raise ValueError('Collega il tuo canale YouTube.')
    record,info=yt.reserve_upload(DATA,target,payload)
    return yt.upload(DATA,target,record['id'],info,lambda p:set_job(job_id,progress=p))


def youtube_action(action,payload):
    # Keep errors from Google SDK (including request details) out of local logs/API responses.
    if action=='channel':
        if not yt.connection_info(DATA)['configured']: raise ValueError('Avvia Connetti-YouTube.cmd e autorizza il canale.')
        try:return yt.channel(DATA)
        except Exception:raise ValueError('Impossibile verificare il canale. Controlla rete, consenso e YouTube Data API v3.') from None
    if action=='sync':
        try:return {'videos':yt.stats(DATA,payload.get('ids'))}
        except Exception:raise ValueError('Sincronizzazione non riuscita. Verifica il canale e la connessione.') from None
    if action=='disconnect':
        if BUSY.locked():raise ValueError('Attendi il completamento dell’elaborazione.')
        return yt.disconnect(DATA)
    raise ValueError('Azione sconosciuta.')


class Handler(BaseHTTPRequestHandler):
    server_version='ClippingStudio/0.2.0'
    def valid(self):
        host=self.headers.get('Host',''); expected=f'127.0.0.1:{self.server.server_port}'
        return host==expected and self.headers.get('Origin',f'http://{expected}')==f'http://{expected}' and self.headers.get('Sec-Fetch-Site','same-origin') in ('same-origin','none')
    def headers_common(self):
        self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    def json(self,status,data):
        b=json.dumps(data,ensure_ascii=False).encode(); self.send_response(status); self.headers_common(); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def send_file(self,path,kind,download=None):
        if not path.is_file(): return self.json(404,{'error':'File non trovato.'})
        size=path.stat().st_size; lo,hi=0,size-1; code=200
        r=self.headers.get('Range','')
        if r and kind=='video/mp4':
            m=re.fullmatch(r'bytes=(\d+)-(\d*)',r)
            if not m: return self.json(416,{'error':'Intervallo non supportato.'})
            lo=int(m[1]); hi=min(size-1,int(m[2])) if m[2] else size-1
            if lo>hi or lo>=size: return self.json(416,{'error':'Intervallo non valido.'})
            code=206
        self.send_response(code); self.headers_common(); self.send_header('Content-Type',kind); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(hi-lo+1)); self.send_header('Accept-Ranges','bytes')
        if code==206: self.send_header('Content-Range',f'bytes {lo}-{hi}/{size}')
        if download: self.send_header('Content-Disposition',f'attachment; filename="{download}"')
        self.end_headers()
        with path.open('rb') as f:
            f.seek(lo); remaining=hi-lo+1
            while remaining:
                chunk=f.read(min(1024*1024,remaining))
                if not chunk: break
                self.wfile.write(chunk); remaining-=len(chunk)
    def do_GET(self):
        p=urlsplit(self.path).path
        # Permit a user following the launch link from the hosted assistant;
        # API/media requests remain same-origin and mutations require a token.
        navigation=(p in ('/','/index.html') and self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}' and self.headers.get('Sec-Fetch-Mode')=='navigate' and self.headers.get('Sec-Fetch-Dest')=='document' and not self.headers.get('Origin'))
        if not self.valid() and not navigation: return self.json(403,{'error':'Origine non consentita.'})
        if p in STATIC:
            name=STATIC[p]; return self.send_file(ROOT/name,{'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','js':'application/javascript; charset=utf-8'}[name.rsplit('.',1)[1]])
        if p=='/api/info': return self.json(200,{'token':TOKEN,'ffmpeg':bool(shutil.which('ffmpeg') and shutil.which('ffprobe')),'whisper':importlib.util.find_spec('faster_whisper') is not None,'version':'0.2.0'})
        if p=='/api/youtube/state': return self.json(200,{**yt.connection_info(DATA),'uploads':yt.ledger(DATA)})
        m=re.fullmatch(r'/api/jobs/([0-9a-f]{32})',p)
        if m:
            with LOCK: result=dict(JOBS.get(m[1],{}))
            return self.json(200 if result else 404,result or {'error':'Elaborazione non trovata.'})
        m=re.fullmatch(r'/media/([0-9a-f]{32})/(0[1-8])',p)
        if m: return self.send_file(DATA/'outputs'/m[1]/f'clip-{m[2]}.mp4','video/mp4')
        m=re.fullmatch(r'/package/([0-9a-f]{32})',p)
        if m: return self.send_file(DATA/'outputs'/m[1]/'clips.zip','application/zip','clipping-studio.zip')
        return self.json(404,{'error':'Pagina non trovata.'})
    def do_POST(self):
        if not self.valid() or not secrets.compare_digest(self.headers.get('X-Studio-Token',''),TOKEN): return self.json(403,{'error':'Sessione o origine non consentita.'})
        p=urlsplit(self.path).path
        try:
            size=int(self.headers.get('Content-Length','0'))
            if p=='/api/source':
                if self.headers.get('X-Authorized-Source')!='yes': raise ValueError('Conferma i diritti di utilizzo del video.')
                require_video_tools()
                if not 0<size<=MAX_UPLOAD: raise ValueError('File vuoto o maggiore di 1 GB.')
                source_id=uuid.uuid4().hex; folder=DATA/'sources'/source_id; folder.mkdir(parents=True)
                try:
                    remaining=size
                    with (folder/'source.video').open('wb') as f:
                        while remaining:
                            chunk=self.rfile.read(min(1024*1024,remaining))
                            if not chunk: raise ValueError('Caricamento incompleto.')
                            f.write(chunk); remaining-=len(chunk)
                    meta=probe(folder/'source.video'); (folder/'meta.json').write_text(json.dumps(meta),encoding='utf-8')
                except Exception: shutil.rmtree(folder,ignore_errors=True); raise
                return self.json(200,{'source_id':source_id,**meta})
            if not 0<size<=MAX_JSON: raise ValueError('Richiesta non valida.')
            payload=json.loads(self.rfile.read(size))
            if not isinstance(payload,dict): raise ValueError('Richiesta non valida.')
            if p=='/api/youtube/upload':
                exported_clip(payload);yt.prepare_payload(payload)
                return self.json(202,{'job_id':start_job(youtube_upload_job,payload,validate_source=False)})
            if p in ('/api/youtube/channel','/api/youtube/sync','/api/youtube/disconnect'):
                return self.json(200,youtube_action(p.rsplit('/',1)[1],payload))
            if p=='/api/transcribe': return self.json(202,{'job_id':start_job(transcribe_job,payload)})
            if p=='/api/render':
                _,meta=source_data(payload.get('source_id')); sanitize_clips(payload,meta['duration']); validate_segments(payload.get('segments',[]),meta['duration'])
                return self.json(202,{'job_id':start_job(render_job,payload)})
            return self.json(404,{'error':'Operazione non trovata.'})
        except (ValueError,TypeError,KeyError,OSError,subprocess.TimeoutExpired) as e: return self.json(400,{'error':str(e)[:1500]})
    def log_message(self,fmt,*args): print(f'[Studio] {fmt % args}')


def main():
    parser=argparse.ArgumentParser(); parser.add_argument('--port',type=int,default=8790); parser.add_argument('--no-browser',action='store_true'); args=parser.parse_args()
    DATA.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler); url=f'http://127.0.0.1:{server.server_port}/'
    print(f'Clipping Studio: {url}\nDati: {DATA}\nChiudi la finestra o Ctrl+C per fermarlo.',flush=True)
    if not args.no_browser: threading.Timer(.6,lambda:webbrowser.open(url)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()

if __name__=='__main__': main()
