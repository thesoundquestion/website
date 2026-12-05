// Run against the local static release package; no live services.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const BASE='http://127.0.0.1:8766',d9='legacy/speaker/cerwin-vega-d-9',d7='legacy/speaker/cerwin-vega-d-7';
try {
 for(const width of [1365,390]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await context.route('**/*',r=>r.request().url().startsWith(BASE+'/')?r.continue():r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const visit=async p=>assert.equal((await page.goto(BASE+p,{waitUntil:'load'})).status(),200);
  await visit('/system-check/?speaker=Cerwin-Vega%20D-7&amp=Yamaha%20R-S202');
  const picker=page.locator('[data-gear="speaker"] select');
  await page.waitForFunction(()=>document.querySelector('[name="load"]')?.value==='8');
  await picker.selectOption({label:'Cerwin-Vega D-9'});
  assert.equal(await page.locator('[name="load"]').inputValue(),'');
  assert.equal(await page.locator('[name="sensitivity"]').inputValue(),'101');
  assert.match(await page.locator('#gear-speaker-note').innerText(),/Do not assume 8/);
  await page.locator('[name="load"]').fill('4');
  assert.equal(await page.locator('[name="load"]').inputValue(),'4');
  await visit('/system-check/?'+new URLSearchParams({embedded:'1',autocheck:'1',speaker:'Cerwin-Vega D-9',amp:'Yamaha R-S202',distanceFt:'8',average:'75',gap:'15'}));
  await page.waitForFunction(()=>document.body.classList.contains('sc-auto-result'));
  assert.equal(await page.locator('[name="load"]').inputValue(),'');
  assert.match(await page.locator('body').innerText(),/Model-specific headroom has not been calculated/);
  await visit('/system-check/compare/?'+new URLSearchParams({type:'catalog_speaker',left:d9,right:d7}));
  await page.waitForFunction(id=>document.querySelector('#gc-expanded-left')?.value===id&&!document.querySelector('#gc-expanded-results')?.hidden,d9);
  const row=page.locator('#gc-expanded-rows tr').filter({has:page.getByRole('rowheader',{name:'Nominal impedance',exact:true})});
  assert.match(await row.innerText(),/Not verified/);
  assert.match(await page.locator('#gc-expanded-notes').innerText(),/no automatic nominal load is assigned/);
  assert.ok(await page.locator('#gc-expanded-sources a[href="https://gotnorice.com/cerwin.JPG"]').count()>0);
  for(const destination of ['legacy/amp/yamaha-r-s202','legacy/amp/sony-str-dh190']){
   await visit('/system-builder/vinyl/?'+new URLSearchParams({deck:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',stage:'research/phono_preamp/fluance-pa10',destination,input:'line'}));
   await page.locator('#check').waitFor({state:'visible'});
   await page.locator('#destination').selectOption(destination);
   await page.locator('#speaker').selectOption(d9);
   await page.locator('#check').click();
   assert.equal(await page.locator('#speaker').inputValue(),d9);
   await page.locator('#result details').filter({has:page.locator('#notes')}).locator('summary').click();
   // The conditional route displays endpoint details in the default assumptions area.
   const note=await page.locator('#result').innerText();
   console.log('VINYL_D9_RESULT',width,destination,note.slice(0,1600));
   assert.match(note,/nominal impedance not verified/);
   assert.doesNotMatch(note,/published amplifier requirements allow this nominal speaker load/);
   const incompatible=page.locator('#speaker option[value="legacy/speaker/elac-debut-3-0-df63"]');
   if(await incompatible.count()){await page.locator('#speaker').selectOption('legacy/speaker/elac-debut-3-0-df63');await page.locator('#check').click();assert.equal(await page.locator('#result').getAttribute('data-verdict'),'blocked');}
  }
  await visit('/system-check/compare/?'+new URLSearchParams({type:'catalog_speaker',left:'research/speaker/amphion-one15',right:'builder/speaker/fluance-sx6-elite-sx6-bk'}));
  await page.waitForFunction(()=>document.querySelector('#gc-expanded-left')?.value==='research/speaker/amphion-one15'&&!document.querySelector('#gc-expanded-results')?.hidden);
  assert.equal(await page.locator('#gc-expanded-right').inputValue(),'builder/speaker/fluance-sx6-elite-sx6-bk');
  assert.deepEqual(errors,[]);
  await context.close();console.log('LEGACY_BROWSER_OK',width);
 }
} finally {await browser.close();}
