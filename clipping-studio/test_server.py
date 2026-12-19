"""Smoke/integration test: synthetic video, no model/download/account needed."""
import tempfile, pathlib, os, json, subprocess, threading, urllib.request, urllib.error, time, zipfile
import server as s
with tempfile.TemporaryDirectory() as tmp:
    s.DATA=pathlib.Path(tmp)/'data'; src=pathlib.Path(tmp)/'test.mp4'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=size=480x270:rate=30','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','5','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-c:a','aac',str(src)],check=True)
    http=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler); threading.Thread(target=http.serve_forever,daemon=True).start(); base=f'http://127.0.0.1:{http.server_port}'
    def request(path,body=None,headers=None):
        with urllib.request.urlopen(urllib.request.Request(base+path,data=body,headers=headers or {}),timeout=120) as r: return r.read()
    try:
        info=json.loads(request('/api/info')); assert info['ffmpeg'] and info['version']=='0.2.0'; state=json.loads(request('/api/youtube/state'));assert state['configured'] is False; auth={'X-Studio-Token':info['token'],'X-Authorized-Source':'yes'}
        try: request('/api/source',src.read_bytes(),{'X-Authorized-Source':'yes'}); assert False
        except urllib.error.HTTPError as e: assert e.code==403
        try: request('/api/info',headers={'Origin':'https://external.example'}); assert False
        except urllib.error.HTTPError as e: assert e.code==403
        source=json.loads(request('/api/source',src.read_bytes(),auth)); assert 4.9<source['duration']<5.1
        payload={'source_id':source['source_id'],'segments':[{'start':0.1,'end':2.8,'text':'This is a test caption.'}],'clips':[{'start':0,'end':4,'title':'Test clip','hook':'Test title','mode':'fit'},{'start':0.5,'end':4.5,'title':'Crop test','mode':'crop'}]}
        job=json.loads(request('/api/render',json.dumps(payload).encode(),{'X-Studio-Token':info['token'],'Content-Type':'application/json'}))['job_id']
        for _ in range(120):
            state=json.loads(request('/api/jobs/'+job));
            if state['status']!='running': break
            time.sleep(1)
        assert state['status']=='done',state
        assert len(state['result']['clips'])==2
        for c in state['result']['clips']:
            p=s.DATA/'outputs'/job/c['filename']; meta=s.probe(p); assert (meta['width'],meta['height'])==(1080,1920); assert meta['has_audio']; assert abs(meta['duration']-4)<.2
        partial=request(state['result']['clips'][0]['url'],headers={'Range':'bytes=0-63'}); assert len(partial)==64
        package=pathlib.Path(tmp)/'clips.zip'; package.write_bytes(request(state['result']['package']))
        with zipfile.ZipFile(package) as z: assert z.testzip() is None; assert sorted(z.namelist())==['clip-01.mp4','clip-02.mp4','manifest.json']
        # Invalid bounds must be rejected before rendering.
        payload['clips'][0]['end']=100
        try: request('/api/render',json.dumps(payload).encode(),{'X-Studio-Token':info['token']}); assert False
        except urllib.error.HTTPError as e: assert e.code==400
        try: request('/api/youtube/upload',json.dumps({'renderJob':'../../wrong','clipIndex':1}).encode(),{'X-Studio-Token':info['token']}); assert False
        except urllib.error.HTTPError as e: assert e.code==400
        print('PASS: upload, autorizzazione, 2 clip FFmpeg, 1080x1920, audio, range, ZIP, limiti')
    finally: http.shutdown(); http.server_close()
