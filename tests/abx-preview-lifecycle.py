"""Exercise the actual loopback launcher, cancellation, wrong bytes and clip end."""
import os,subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

server=subprocess.Popen([sys.executable,os.getenv('LAUNCHER','scripts/preview-abx.py'),'--no-browser'],stdout=subprocess.PIPE,text=True)
try:
 url=server.stdout.readline().strip()
 assert url.startswith('http://127.0.0.1:')
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
  p=browser.new_page(viewport=dict(width=320,height=720),is_mobile=True,has_touch=True)
  p.set_default_timeout(12000)
  p.route('https://**/*',lambda r:r.abort())
  p.goto(url)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.evaluate("""()=>{const original=fetch;window.fetch=(url,init)=>String(url).endsWith('.flac')?
    new Promise((_,reject)=>init.signal.addEventListener('abort',()=>{window.cancelled=true;reject(Error('cancel'))})):original(url,init);
    window.restore=()=>window.fetch=original}""")
  p.get_by_text('Prepare recordings',exact=True).filter(visible=True).last.tap()
  p.get_by_text('Cancel',exact=True).tap()
  assert p.evaluate('window.restore();window.cancelled')
  wrong=Path('site-dist'+p.evaluate('TSQEquipmentTrials.at(-1).b'))
  p.route('**/*.flac',lambda r:r.fulfill(path=wrong))
  p.locator('.tsq-abx-start:visible').tap()
  p.wait_for_function("document.querySelector('.tsq-abx-scoreboard').textContent.includes('needs seamless')")
  assert p.locator('[data-slot=X]').is_disabled()
  p.unroute('**/*.flac')
  p.locator('.tsq-abx-start:visible').tap()
  x=p.locator('[data-slot=X]')
  x.tap()
  assert x.get_attribute('aria-pressed')=='true'
  p.wait_for_selector('[data-training-playing=false] [data-slot=X][aria-pressed=false]')
  x.tap()
  assert x.get_attribute('aria-pressed')=='true'
  print('PASS loopback launcher, 320 px, cancellation, wrong FLAC rejected, retry, natural end and replay')
  browser.close()
finally:
 server.terminate()
 server.wait()
