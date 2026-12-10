"""Playwright smoke against site-dist. All requests intercepted, including canonical origin."""
from pathlib import Path
from urllib.parse import urlsplit
import os, json, math
from playwright.sync_api import sync_playwright

root=Path('site-dist')
out=Path(os.getenv('ABX_OUTPUT','/tmp/abx-evidence'))
out.mkdir(exist_ok=True)
origin='https://thesoundquestion.com'
base=origin+'/labs/abx/'
pairs=json.loads((root/'assets/abx-equipment.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 print(browser.version)
 for width,height in [(390,844),(1280,900)]:
  if os.getenv('WIDTH') and int(os.environ['WIDTH'])!=width:continue
  mobile=width<500
  page=browser.new_page(viewport=dict(width=width,height=height),is_mobile=mobile,has_touch=mobile)
  page.set_default_timeout(6000)
  errors=[];audio=[];api=[];offline=False
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   url=urlsplit(r.request.url)
   if url.hostname=='tsq-abx.thesoundquestion.workers.dev': api.append(url.path)
   if url.hostname!='thesoundquestion.com': return r.abort()
   path=root/url.path.lstrip('/')
   if path.is_dir(): path=path/'index.html'
   if path.suffix=='.flac':
    audio.append(path.name)
    if offline:return r.abort()
   if path.is_file():return r.fulfill(path=path)
   return r.fulfill(status=404,body='')
  page.route('**/*',route)
  page.add_init_script("""window.starts=[];window.nodes=[];window.closeCount=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){starts.push(args);nodes.push(this);return start.apply(this,args)};
    const close=AudioContext.prototype.close;
    AudioContext.prototype.close=function(){closeCount++;return close.call(this)}""")
  loc=page.locator
  click=lambda sel:loc(sel).tap() if mobile else loc(sel).click()
  ready=lambda:page.wait_for_selector('[data-playback-mode=synchronized] [data-slot=A]:enabled')
  for i,t in enumerate(pairs):
   page.goto(base+'?test='+t['id']+'&mode=training#abx-tests')
   assert loc('[aria-label="Choose ABX comparison"]').input_value()==t['id']
   assert loc('.tsq-abx-consent').is_hidden()
   audio.clear()
   click('.tsq-abx-start:visible');ready()
   if i==0:loc('.tsq-abx').screenshot(path=out/f'{width}.png')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if mobile:click('[data-slot=A]')
   else:loc('[data-slot=A]').press('Enter')
   page.wait_for_timeout(80)
   page.evaluate("""()=>{for(const k of 'BXABX')document.querySelector('[data-slot='+k+']').click()}""")
   assert page.evaluate("starts.length===3&&starts.every(a=>String(a)===String(starts[0]))&&nodes[0].buffer!==nodes[1].buffer&&nodes.slice(0,2).some(n=>n.buffer===nodes[2].buffer)")
   assert loc('[data-slot=X]').get_attribute('aria-pressed')=='true'
   click('[data-slot=X]');click('[data-slot=X]')
   assert page.evaluate('starts.length===6&&starts[3][1]>0')
   assert audio==[Path(t[k]).name for k in 'ab']
   click('.tsq-abx-answers button:first-child')
   assert 'X was' in loc('.tsq-abx-scoreboard').inner_text()
   if i==0:
    click('[data-slot=B]')
    click('button:text-is("Next trial")')
    assert 'Round 2' in loc('.tsq-abx-progress').inner_text()
   page.goto(loc('.tsq-abx-lesson-link').evaluate('a=>a.href'))
   back=loc('#blindPairs a[href*="'+t['id']+'"]')
   back.wait_for()
   assert page.evaluate('location.hash')=='#'+t['experiment']
   assert '?test='+t['id']+'&mode=training' in back.get_attribute('href')
   print(width,t['id'],'PASS')
  page.goto(origin+'/labs/equipment/#start')
  loc('#lesson.mystery-comparison').wait_for()
  assert loc('#blind').is_hidden() and not loc('#blindPairs a').count()
  page.goto(base)
  assert loc('[aria-label="Choose ABX comparison"] option').count()==9
  loc('[aria-label=Category]').select_option('Amplifiers')
  loc('[aria-label=Experiment]').select_option('Power and musical peaks')
  for mode,n in [('challenge',10),('advanced',20)]:
   click('[data-mode='+mode+']')
   assert loc('.tsq-abx-consent').is_hidden()
   click('.tsq-abx-start:visible');ready()
   assert loc('[aria-label=Category]').is_disabled()
   for j in range(n):
    loc('.tsq-abx-answers button:first-child').evaluate('b=>b.click()')
    if j<n-1:assert 'correct' not in loc('.tsq-abx-scoreboard').inner_text()
   assert '/'+str(n)+' correct' in loc('.tsq-abx-scoreboard').inner_text()
  click('[data-mode=training]')
  offline=True
  click('.tsq-abx-start:visible')
  page.wait_for_function("document.querySelector('.tsq-abx-scoreboard').textContent.includes('could not load')")
  offline=False
  click('.tsq-abx-start:visible');ready()
  click('[data-slot=A]')
  page.evaluate("document.dispatchEvent(new CustomEvent('tsq-lab-audio-focus',{detail:{owner:'other'}}))")
  assert loc('[data-slot=A]').get_attribute('aria-pressed')=='false'
  click('[aria-label="Blind listening games"] .tsq-abx button:text-is("End practice")')
  assert page.evaluate('closeCount>=2')
  page.evaluate('window.TSQFormatBuffers=undefined')
  click('.tsq-abx-start:visible')
  page.wait_for_function("document.querySelector('.tsq-abx-scoreboard').textContent.includes('needs seamless')")
  assert loc('[data-slot=A]').is_disabled()
  assert not api,api
  page.goto(base+'?test=formats-light-128-v1&mode=challenge')
  assert loc('.tsq-abx-consent').is_visible() and not loc('.tsq-abx-consent input').is_checked()
  assert not errors,errors
  print(width,'PASS modes, privacy, retry, focus, cleanup, sync refusal, legacy opt-in')
  page.context.close()
 browser.close()
