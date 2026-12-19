"""Official YouTube Data API integration. OAuth credentials never leave the PC.
No external call is made unless the user connects or requests an operation.
"""
from __future__ import annotations
import hashlib, importlib.util, json, os, re, threading, uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen

SCOPES=['https://www.googleapis.com/auth/youtube.upload','https://www.googleapis.com/auth/youtube.readonly']
TOKEN_NAME='.youtube-token.json'
LEDGER_NAME='youtube-uploads.json'
VIDEO_ID=re.compile(r'^[A-Za-z0-9_-]{11}$')
CHANNEL_ID=re.compile(r'^UC[A-Za-z0-9_-]{22}$')
LOCK=threading.RLock()


def now(): return datetime.now(timezone.utc).isoformat()

def private_json(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
    try:
        fd=os.open(str(temp),os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
        with os.fdopen(fd,'w',encoding='utf-8') as f: json.dump(data,f,ensure_ascii=False,indent=2)
        os.replace(temp,path)
        try: os.chmod(path,0o600)
        except OSError: pass
    finally:
        if temp.exists(): temp.unlink()


def installed():
    return importlib.util.find_spec('googleapiclient') is not None and importlib.util.find_spec('google_auth_oauthlib') is not None


def validate_client(path):
    config=json.loads(Path(path).read_text(encoding='utf-8'))
    d=config.get('installed') if isinstance(config,dict) else None
    if not isinstance(d,dict): raise ValueError('Serve un client OAuth Google di tipo Applicazione desktop (JSON scaricato da Google Cloud).')
    if not isinstance(d.get('client_id'),str) or not d['client_id'].endswith('.apps.googleusercontent.com') or not d.get('client_secret'):
        raise ValueError('Client OAuth Google non valido.')
    if d.get('auth_uri')!='https://accounts.google.com/o/oauth2/auth' or d.get('token_uri')!='https://oauth2.googleapis.com/token':
        raise ValueError('Endpoint OAuth non ufficiali: file rifiutato.')
    # Use only the whitelisted config: never follow arbitrary endpoints from user input.
    return {'installed':{'client_id':d['client_id'],'client_secret':d['client_secret'],'auth_uri':d['auth_uri'],'token_uri':d['token_uri'],'redirect_uris':['http://localhost']}}


def connect(data_dir, config_path):
    from google_auth_oauthlib.flow import InstalledAppFlow
    flow=InstalledAppFlow.from_client_config(validate_client(config_path),SCOPES,autogenerate_code_verifier=True)
    creds=flow.run_local_server(host='127.0.0.1',port=0,open_browser=True,authorization_prompt_message='Apri il browser per autorizzare il tuo canale YouTube.',success_message='Autorizzazione completata. Torna a Clipping Studio.',access_type='offline',prompt='consent')
    if not creds.refresh_token: raise ValueError('Google non ha fornito un token di rinnovo. Riprova autorizzando entrambe le funzioni.')
    private_json(Path(data_dir)/TOKEN_NAME,json.loads(creds.to_json()))
    return channel(data_dir)


def service(data_dir):
    if not installed(): raise ValueError('Connettore YouTube non installato. Avvia Connetti-YouTube.cmd.')
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request as GoogleRequest
    from googleapiclient.discovery import build
    path=Path(data_dir)/TOKEN_NAME
    if not path.is_file(): raise ValueError('Nessun account YouTube collegato. Avvia Connetti-YouTube.cmd sul PC.')
    with LOCK:
        obj=json.loads(path.read_text(encoding='utf-8'))
        if obj.get('token_uri') not in (None,'https://oauth2.googleapis.com/token'): raise ValueError('Token OAuth non valido.')
        obj['token_uri']='https://oauth2.googleapis.com/token'
        creds=Credentials.from_authorized_user_info(obj,SCOPES)
        if not creds.valid:
            if not creds.refresh_token: raise ValueError('Autorizzazione scaduta: ricollega il canale.')
            creds.refresh(GoogleRequest()); private_json(path,json.loads(creds.to_json()))
    return build('youtube','v3',credentials=creds,cache_discovery=False,static_discovery=True)


def channel(data_dir,client=None):
    api=client or service(data_dir)
    items=api.channels().list(part='snippet',mine=True,maxResults=50).execute().get('items',[])
    # An upload belongs to the OAuth-selected channel, never pick an arbitrary one.
    if len(items)!=1 or not CHANNEL_ID.fullmatch(str(items[0].get('id',''))):
        raise ValueError('Non è stato possibile identificare un unico canale autorizzato. Ricollega il canale YouTube desiderato.')
    return {'id':items[0]['id'],'title':str(items[0].get('snippet',{}).get('title','Canale'))[:200]}


def connection_info(data_dir):
    return {'installed':installed(),'configured':(Path(data_dir)/TOKEN_NAME).is_file()}


def disconnect(data_dir):
    path=Path(data_dir)/TOKEN_NAME
    if not path.exists(): return {'disconnected':True,'revoked':False}
    import urllib.parse
    with LOCK:
        token=json.loads(path.read_text(encoding='utf-8')); value=token.get('refresh_token') or token.get('token')
        revoked=False
        if value:
            try:
                request=Request('https://oauth2.googleapis.com/revoke',data=urllib.parse.urlencode({'token':value}).encode(),headers={'Content-Type':'application/x-www-form-urlencoded'},method='POST')
                with urlopen(request,timeout=10) as r: revoked=r.status==200
            except Exception: pass
        path.unlink(missing_ok=True)
        # Do not keep OAuth-derived view counts after disconnecting.
        rows=read_ledger(data_dir)
        for row in rows:
            for k in ('public_views','last_synced','remote_status','processing_status','channel_title'): row.pop(k,None)
        write_ledger(data_dir,rows)
    return {'disconnected':True,'revoked':revoked}


def read_ledger(data_dir):
    path=Path(data_dir)/LEDGER_NAME
    if not path.is_file():return []
    rows=json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(rows,list):raise ValueError('Registro YouTube non valido.')
    return rows

def write_ledger(data_dir,rows):private_json(Path(data_dir)/LEDGER_NAME,rows)

def ledger(data_dir):
    with LOCK: return [dict(row) for row in read_ledger(data_dir)]


def put_record(data_dir,id,**changes):
    with LOCK:
        rows=read_ledger(data_dir)
        for row in rows:
            if row['id']==id: row.update(changes);write_ledger(data_dir,rows);return dict(row)
    raise ValueError('Caricamento non trovato.')


def safe_video_id(value):
    if not isinstance(value,str):return None
    if VIDEO_ID.fullmatch(value):return value
    try:
        from urllib.parse import parse_qs
        u=urlparse(value)
        if u.scheme!='https' or u.username or u.password:return None
        if u.netloc=='youtu.be':v=u.path.strip('/')
        elif u.netloc in ('www.youtube.com','youtube.com','m.youtube.com'):
            if u.path=='/watch':v=parse_qs(u.query).get('v',[''])[0]
            elif u.path.startswith('/shorts/'):v=u.path.split('/')[2]
            else:return None
        else:return None
        return v if VIDEO_ID.fullmatch(v) else None
    except Exception:return None


def prepare_payload(payload):
    if payload.get('confirmed') is not True:raise ValueError('Conferma esplicitamente il caricamento del video.')
    privacy=payload.get('privacy')
    if privacy not in ('private','unlisted','public'):raise ValueError('Scegli la visibilità.')
    for key in ('paid','madeForKids','synthetic'):
        if type(payload.get(key)) is not bool:raise ValueError('Completa le dichiarazioni del contenuto.')
    title=str(payload.get('title','')).strip(); desc=str(payload.get('description','')).strip()
    if not 1<=len(title)<=100 or len(desc)>5000:raise ValueError('Titolo 1–100 caratteri, descrizione fino a 5000.')
    if any(x in title+desc for x in ('<','>','\x00')):raise ValueError('Titolo o descrizione non validi.')
    campaign_id=str(payload.get('campaignId',''))[:100]
    if campaign_id and payload['paid'] is not True:raise ValueError('Per una campagna remunerata dichiara la promozione a pagamento.')
    expected=payload.get('channelId')
    if not isinstance(expected,str) or not CHANNEL_ID.fullmatch(expected):raise ValueError('Verifica il canale prima di pubblicare.')
    return {'title':title,'description':desc,'privacy':privacy,'paid':payload['paid'],'madeForKids':payload['madeForKids'],'synthetic':payload['synthetic'],'campaignId':campaign_id,'campaign':str(payload.get('campaign',''))[:200],'channelId':expected}


def reserve_upload(data_dir,source_path,payload,client=None):
    """Persist before contacting upload endpoint. Do not retry an uncertain upload."""
    info=prepare_payload(payload); source_path=Path(source_path)
    if not source_path.is_file():raise ValueError('Clip esportata non trovata.')
    digest=hashlib.sha256()
    with source_path.open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):digest.update(chunk)
    hash_=digest.hexdigest()
    with LOCK:
        rows=read_ledger(data_dir)
        if any(x.get('sha256')==hash_ and x.get('channel_id')==info['channelId'] for x in rows):raise ValueError('Questa clip è già presente nel registro di caricamento. Controlla YouTube Studio: non verrà ricaricata automaticamente.')
        rec={'id':uuid.uuid4().hex,'sha256':hash_,'channel_id':info['channelId'],'title':info['title'],'requested_privacy':info['privacy'],'campaignId':info['campaignId'],'campaign':info['campaign'],'state':'reserved','created_at':now()}
        rows.append(rec);write_ledger(data_dir,rows)
    return rec,info


def upload(data_dir,source_path,record_id,info,progress=lambda _:None,client=None,media_factory=None):
    try:
        api=client or service(data_dir)
        ch=channel(data_dir,api)
        if ch['id']!=info['channelId']:raise ValueError('Account cambiato: nessun caricamento effettuato.')
        put_record(data_dir,record_id,state='uploading',channel_title=ch['title'])
        if media_factory is None:
            from googleapiclient.http import MediaFileUpload
            media_factory=lambda path: MediaFileUpload(str(path),mimetype='video/mp4',chunksize=8*1024*1024,resumable=True)
        body={'snippet':{'title':info['title'],'description':info['description']},'status':{'privacyStatus':info['privacy'],'selfDeclaredMadeForKids':info['madeForKids'],'containsSyntheticMedia':info['synthetic']},'paidProductPlacementDetails':{'hasPaidProductPlacement':info['paid']}}
        req=api.videos().insert(part='snippet,status,paidProductPlacementDetails',body=body,media_body=media_factory(source_path))
        response=None
        while response is None:
            status,response=req.next_chunk(num_retries=0)
            if status:progress(f'YouTube: {int(status.progress()*100)}%')
        vid=str(response.get('id',''))
        if not VIDEO_ID.fullmatch(vid):raise ValueError('YouTube non ha restituito un ID valido. Controlla YouTube Studio.')
        st=response.get('status') or {};sn=response.get('snippet') or {}
        return put_record(data_dir,record_id,state='uploaded',video_id=vid,url=f'https://www.youtube.com/shorts/{vid}',remote_status=st.get('privacyStatus'),processing_status=st.get('uploadStatus'),published_at=sn.get('publishedAt'),completed_at=now())
    except Exception as e:
        # Never store opaque provider errors that might include a credential/URL.
        put_record(data_dir,record_id,state='needs_review',error='Caricamento non confermato. Controlla YouTube Studio prima di qualsiasi nuovo tentativo.')
        raise ValueError('YouTube non ha confermato il caricamento. Verifica il canale e YouTube Studio; non verrà ritentato automaticamente.') from None


def stats(data_dir,ids,client=None):
    if not isinstance(ids,list) or len(ids)>50:raise ValueError('Richiesti al massimo 50 video per chiamata.')
    parsed=list(dict.fromkeys(safe_video_id(x) for x in ids if safe_video_id(x)))
    if not parsed:return []
    api=client or service(data_dir);ch=channel(data_dir,api)
    data=api.videos().list(part='snippet,status,statistics',id=','.join(parsed)).execute()
    out=[]
    for item in data.get('items',[]):
        v=str(item.get('id','')); sn=item.get('snippet',{});status=item.get('status',{});statistics=item.get('statistics',{})
        if v not in parsed or sn.get('channelId')!=ch['id']:continue # never collect unrelated channel data
        view=statistics.get('viewCount'); view=int(view) if isinstance(view,(int,str)) and str(view).isdigit() else None
        out.append({'video_id':v,'public_views':view,'remote_status':status.get('privacyStatus'),'processing_status':status.get('uploadStatus'),'published_at':sn.get('publishedAt'),'last_synced':now()})
    with LOCK:
        rows=read_ledger(data_dir); by_id={x['video_id']:x for x in out}
        for row in rows:
            if row.get('channel_id')==ch['id'] and row.get('video_id') in by_id: row.update(by_id[row['video_id']])
        write_ledger(data_dir,rows)
    return out
