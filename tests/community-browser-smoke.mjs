// Draft source-only validation. No publication, artifacts, or external requests.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const BASE='http://127.0.0.1:8766';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
const devices=[['desktop',{viewport:{width:1365,height:900}}],['mobile',{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]];
try{
 for(const [device,options] of devices){
  const context=await browser.newContext(options);
  await context.route('**/*',route=>route.request().url().startsWith(BASE+'/')?route.continue():route.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const visit=async path=>assert.equal((await page.goto(BASE+path,{waitUntil:'load',timeout:30000})).status(),200);
  const visible=async selector=>page.locator(selector).waitFor({state:'visible',timeout:20000});
  const check=async label=>{
   assert.deepEqual(errors,[],device+' '+label+' JS errors');
   const w=await page.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);
   assert.ok(w[1]<=w[0]+8,device+' '+label+' horizontal overflow '+w.join('/'));
   console.log('PASS '+device+' '+label);
  };
  await visit('/system-builder/vinyl/?deck=research%2Fturntable%2Ffluance-rt82&mode=phono&stage=research%2Fphono_preamp%2Ffluance-pa10&destination=research%2Fspeaker%2Fedifier-mr3-studio&input=line&cartridge=factory');
  await page.locator('#check').click();
  assert.match(await page.locator('#verdict').innerText(),/Documented signal path/);
  await check('vinyl route');
  await page.locator('#compare-links a').first().click();
  await page.waitForFunction(()=>document.querySelector('#gc-expanded-left')?.value==='research/turntable/fluance-rt82',null,{timeout:20000});
  assert.match(await page.locator('#gc-expanded-left-title').innerText(),/Fluance RT82/);
  await check('vinyl to main Compare');
  await visit('/system-builder/vinyl/?deck=research%2Fturntable%2Ffluance-rt82&mode=phono&destination=research%2Fsource%2Fwiim-ultra&input=phono_mm&cartridge=factory');
  await page.locator('#check').click();assert.match(await page.locator('#verdict').innerText(),/Check these details first/);
  await page.locator('#downstream').selectOption('research/amp/wiim-vibelink-amp');await page.locator('#check').click();
  assert.match(await page.locator('#verdict').innerText(),/Documented signal path/);assert.match(await page.locator('#chain').innerText(),/WiiM Vibelink Amp/);
  await check('WiiM Ultra downstream vinyl route');
  await visit('/system-check/subwoofer/?source=WiiM%20Amp%20Ultra&sub=RSL%20Speedwoofer%2010S%20MKII&mode=full');
  assert.equal(await page.locator('#sub-source').inputValue(),'WiiM Amp Ultra');
  assert.equal(await page.locator('#sub-model').inputValue(),'RSL Speedwoofer 10S MKII');
  assert.match(await page.locator('#sub-verdict').innerText(),/Connection confirmed/);
  assert.match(await page.locator('#sub-mains').innerText(),/full-range/);
  await check('exact subwoofer route');
  await visit('/system-builder/');
  await page.waitForFunction(()=>Array.from(document.querySelector('#sb-amp').options).some(o=>o.value==='WiiM Vibelink Amp'),null,{timeout:20000});
  await page.locator('#sb-build-intent').selectOption('improve_existing');
  await page.locator('[name="architecture"]').selectOption('passive_separates');
  await page.locator('[name="speaker"]').selectOption('PSB Image B5');
  await page.locator('[name="amp"]').selectOption('WiiM Vibelink Amp');
  await page.locator('[name="source"]').selectOption('WiiM Ultra');
  const conn=page.locator('[name="connection"]');
  if(!await conn.isVisible()){const summary=page.locator('.sb-advanced-form > summary');if(await summary.isVisible())await summary.click();}
  await conn.selectOption('analog');
  await page.locator('#sb-form button[type="submit"]').click();
  await visible('.sb-exact-owned-path');
  assert.match(await page.locator('.sb-exact-owned-path').innerText(),/60 W\/channel at 8 Ω/);
  assert.doesNotMatch(await page.locator('.sb-exact-owned-path').innerText(),/100 W\/channel/);
  await check('owned RCA power scope');
  await conn.selectOption('optical');
  await page.locator('#sb-form button[type="submit"]').click();
  await visible('.sb-exact-owned-path');
  assert.match(await page.locator('.sb-exact-owned-path').innerText(),/100 W\/channel at 8 Ω/);
  assert.doesNotMatch(await page.locator('.sb-exact-owned-path').innerText(),/60 W\/channel/);
  await check('owned optical power scope');
  await page.locator('.sb-exact-owned-path a').filter({hasText:'Compare WiiM Vibelink Amp'}).click();
  await page.waitForFunction(()=>document.querySelector('#gc-expanded-left')?.value==='research/amp/wiim-vibelink-amp',null,{timeout:20000});
  assert.match(await page.locator('#gc-expanded-left-title').innerText(),/WiiM Vibelink Amp/);
  await check('owned amplifier to main Compare');
  await context.close();
 }
}finally{await browser.close();}
