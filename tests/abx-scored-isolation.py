"""Canonical-origin browser regression with a fake API. No live network or scores."""
import os,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path('site-dist')
fixture=next((root/'labs/equipment/audio').glob('*.flac'))
base='https://thesoundquestion.com/labs/abx/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page()
 p.set_default_timeout(8000)
 for mode,total,share in [('challenge',10,True),('advanced',20,False)]:
  calls=[];audio=[];index=0
  def route(r):
   global index
   u=urlsplit(r.request.url)
   if u.hostname=='thesoundquestion.com':
    path=root/u.path.lstrip('/')
    if path.is_dir():path=path/'index.html'
    return r.fulfill(path=path) if path.is_file() else r.abort()
   if u.hostname!='tsq-abx.thesoundquestion.workers.dev':return r.abort()
   h={'access-control-allow-origin':'https://thesoundquestion.com','access-control-allow-headers':'content-type'}
   if r.request.method=='OPTIONS':return r.fulfill(headers=h)
   if u.path.startswith('/audio/'):
    audio.append(u.path)
    return r.fulfill(path=fixture,headers=h)
   calls.append(u.path)
   if u.path=='/v1/stats':
    return r.fulfill(headers=h,json={'results':[dict(test_id=test,mode=mode,sessions=10,accuracy=.6)]})
   data=r.request.post_data_json
   if u.path=='/v1/start':assert data==dict(testId=test,mode=mode,share=share)
   elif u.path=='/v1/answer':
    assert data['roundToken']==str(index)
    index+=1
    if index==2:return r.abort()
   else:assert u.path=='/v1/resume'
   urls={s:'https://'+u.hostname+'/audio/'+str(index)+'/'+s for s in 'ABX'}
   return r.fulfill(headers=h,json=dict(sessionId='fake',controlKey='key',total=total,answered=index,
      roundToken=str(index),urls=urls,complete=index==total,correct=7,shared=share))
  p.route('**/*',route)
  test='formats-light-'+('128' if share else '320')+'-v1'
  p.goto(base+'?mode='+mode+'&test='+test)
  consent=p.locator('.tsq-abx-consent input')
  assert not consent.is_checked()
  if share:consent.check()
  p.get_by_text('Start scored session',exact=True).last.click()
  for i in range(total):
   p.locator('.tsq-abx-answers button').first.click()
  p.wait_for_function("document.querySelector('.tsq-abx-scoreboard').textContent.includes('You identified')")
  assert not consent.is_checked()
  assert len(audio)==total+2 and len(set(audio))==len(audio)
  assert calls.count('/v1/resume')==1
  p.locator('.tsq-abx-stats-button').click()
  p.wait_for_selector('.tsq-abx-results')
  assert '60%' in p.locator('.tsq-abx-results').inner_text()
  print(mode,total,'share',share,'PASS recovery, opaque URL reuse, final score, consent reset, stats')
  p.unroute('**/*')
 b.close()
