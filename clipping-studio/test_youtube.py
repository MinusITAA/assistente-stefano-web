"""Deterministic tests: fake transport, no live YouTube account or network."""
import tempfile, pathlib, json
import youtube_client as y
CHANNEL='UC'+'a'*22; OTHER='UC'+'b'*22; VID='AbC_123-xyz'; VID2='Zxy_123-AbC'
assert len(VID)==11
class Response:
 def __init__(self,x):self.x=x
 def execute(self):return self.x
class UploadRequest:
 def __init__(self,response):self.response=response;self.calls=0
 def next_chunk(self,num_retries=0):
  assert num_retries==0;self.calls+=1;return None,self.response
class API:
 def __init__(self,channel=CHANNEL,fail=False):self.channel=channel;self.fail=fail;self.insertions=[]
 def channels(self):return self
 def videos(self):return self
 def list(self,**kw):
  if kw.get('mine'):return Response({'items':[{'id':self.channel,'snippet':{'title':'Canale test'}}]})
  return Response({'items':[{'id':VID,'snippet':{'channelId':CHANNEL,'publishedAt':'2026-12-19T10:00:00Z'},'status':{'privacyStatus':'public','uploadStatus':'processed'},'statistics':{'viewCount':'1234'}},{'id':VID2,'snippet':{'channelId':OTHER},'statistics':{'viewCount':'999999'}}]})
 def insert(self,**kw):
  self.insertions.append(kw)
  if self.fail:raise RuntimeError('sensitive provider detail')
  return UploadRequest({'id':VID,'status':{'privacyStatus':kw['body']['status']['privacyStatus'],'uploadStatus':'uploaded'}})
with tempfile.TemporaryDirectory() as d:
 root=pathlib.Path(d);file=root/'clip.mp4';file.write_bytes(b'fake synthetic video')
 payload={'confirmed':True,'title':'Clip test','description':'Promozione autorizzata','privacy':'private','channelId':CHANNEL,'paid':True,'madeForKids':False,'synthetic':False,'campaignId':'test-campaign'}
 for invalid in [dict(payload,confirmed=False),dict(payload,privacy='bad'),dict(payload,paid=False),dict(payload,madeForKids='false'),dict(payload,channelId='invalid')]:
  try:y.prepare_payload(invalid);raise AssertionError('invalid input accepted')
  except ValueError:pass
 api=API();rec,p=y.reserve_upload(root,file,payload);assert rec['state']=='reserved';result=y.upload(root,file,rec['id'],p,client=api,media_factory=lambda path:'fake upload');assert result['video_id']==VID;assert result['remote_status']=='private';assert result['processing_status']=='uploaded';assert api.insertions[0]['body']['paidProductPlacementDetails']['hasPaidProductPlacement'];assert api.insertions[0]['body']['status']['selfDeclaredMadeForKids'] is False
 try:y.reserve_upload(root,file,payload);raise AssertionError('duplicate accepted')
 except ValueError:pass
 views=y.stats(root,[VID,VID2,'https://evil.example/shorts/'+VID],client=api);assert len(views)==1 and views[0]['public_views']==1234;assert y.ledger(root)[0]['public_views']==1234
 assert y.safe_video_id('https://www.youtube.com/shorts/'+VID)==VID;assert y.safe_video_id('https://youtu.be/'+VID)==VID;assert y.safe_video_id('https://youtube.com.evil.example/watch?v='+VID) is None
 file2=root/'clip2.mp4';file2.write_bytes(b'different video');r,p=y.reserve_upload(root,file2,payload)
 try:y.upload(root,file2,r['id'],p,client=API(fail=True),media_factory=lambda path:'fake');raise AssertionError('failure ignored')
 except ValueError as e:assert 'sensitive' not in str(e)
 assert y.ledger(root)[1]['state']=='needs_review';assert 'sensitive' not in json.dumps(y.ledger(root))
 # Local client JSON endpoint allowlist.
 config=root/'client.json';config.write_text(json.dumps({'installed':{'client_id':'abc.apps.googleusercontent.com','client_secret':'test','auth_uri':'https://accounts.google.com/o/oauth2/auth','token_uri':'https://oauth2.googleapis.com/token'}}));assert 'installed' in y.validate_client(config)
 config.write_text(json.dumps({'installed':{'client_id':'abc.apps.googleusercontent.com','client_secret':'test','auth_uri':'https://bad.example','token_uri':'https://oauth2.googleapis.com/token'}}))
 try:y.validate_client(config);raise AssertionError('bad endpoint accepted')
 except ValueError:pass
 print('PASS: YouTube metadata, privacy, disclosure, duplicate protection, owner stats, local OAuth validation, uncertain upload handling (mock).')
