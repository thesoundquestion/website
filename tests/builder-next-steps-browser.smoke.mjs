import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [1365,390]){
  const p=await browser.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await p.goto(base+'/system-check/subwoofer/?source=WiiM%20Amp&sub=Edifier%20T5');
  await p.waitForFunction(()=>document.querySelector('#sub-verdict').textContent.includes('Connection confirmed'));
  await p.selectOption('#sub-model','');assert.match(await p.locator('#sub-next').textContent(),/Unknown does not mean incompatible/);
  await p.getByRole('button',{name:/Check Polk PSW10/}).click();
  assert.match(await p.locator('#sub-verdict').textContent(),/Connection confirmed/);
  await p.goto(base+'/system-check/powered/');
  await p.selectOption('#powered-model','__manual__');
  await p.fill('#powered-manual-peak','80');await p.fill('#powered-manual-reference','1');await p.fill('#powered-distance','20');await p.selectOption('#powered-level','high');
  await p.locator('#powered-form button[type=submit]').click();
  assert.match(await p.locator('#powered-next').textContent(),/lower listening level or sit closer/);
  await p.goto(base+'/system-builder/creating/');
  await p.waitForFunction(()=>document.querySelector('#sb-purpose-status').textContent.includes('Ready'));
  await p.locator('#sb-purpose-form button[type=submit]').click();
  await p.locator('#sb-purpose-result').waitFor({state:'visible'});
  assert.match(await p.locator('#sb-purpose-result-body').textContent(),/possible setup to explore|parts still need checking/);
  await p.selectOption('#sb-purpose-select','drums');
  await p.locator('#sb-purpose-result').waitFor({state:'visible'});
  assert.match(await p.locator('#sb-purpose-result-body').textContent(),/possible setup to explore|parts still need checking/);
  await p.goto(base+'/system-builder/creating/?goal=drums&count=3&tracks=1');await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);
  await p.locator('#sb-source-slots summary').click();
  const micOptions=await p.locator('#sb-slot-model-1').evaluate(el=>Array.from(el.options).filter(o=>o.value&&o.value!=='manual').map(o=>({id:o.value,name:o.textContent})));
  const sm58=micOptions.find(o=>o.name==='Shure SM58'),other=micOptions.find(o=>o.id!==sm58.id);assert.ok(sm58&&other);
  await p.fill('#sb-slot-position-1','Kick');await p.selectOption('#sb-slot-model-1',sm58.id);await p.check('#sb-slot-owned-1');
  await p.fill('#sb-slot-position-2','Overhead');await p.selectOption('#sb-slot-model-2',other.id);
  await p.locator('#sb-purpose-form button[type=submit]').click();
  assert.match(await p.locator('#sb-purpose-result-body').innerText(),/Kick/);assert.match(await p.locator('#sb-purpose-result-body').innerText(),/Overhead/);assert.match(await p.locator('#sb-purpose-result-body').innerText(),/Individual microphone positions remain unresolved/);
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);assert.equal(await p.inputValue('#sb-slot-model-1'),sm58.id);assert.equal(await p.inputValue('#sb-slot-model-2'),other.id);assert.ok(await p.isChecked('#sb-slot-owned-1'));
  await p.goto(base+'/system-builder/creating/?goal=podcast&count=2&tracks=1');await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);await p.locator('.sb-own-equipment > summary').click();await p.selectOption('#sb-purpose-input','research/audio_interface/maudio-mtrack-solo');assert.match(await p.locator('#sb-purpose-result-body').textContent(),/Keep it for smaller jobs/);assert.match(await p.locator('#sb-purpose-result-body').textContent(),/M-Audio M-Track Duo/);
  await p.goto(base+'/tools/find-my-setup/?goal=podcast');
  await p.locator('input[name="guests"][value="solo"]').check();await p.locator('input[name="edit"][value="combined"]').check();await p.locator('#goal-submit').click();
  const handoff=p.getByRole('link',{name:'Continue to Creating Builder →'});assert.match(await handoff.getAttribute('href'),/count=1&tracks=0/);await handoff.click();
  await p.locator('#sb-purpose-result').waitFor({state:'visible'});assert.equal(await p.locator('#sb-purpose-count').inputValue(),'1');assert.equal(await p.locator('#sb-purpose-tracks').isChecked(),false);
  await p.goto(base+'/system-builder/');await p.locator('#sb-build-intent').selectOption('headphones');
  assert.equal(await p.locator('#sb-headphone-amp-choice').inputValue(),'unsure');assert.equal(await p.locator('#sb-headphone-dac-choice').inputValue(),'unsure');
  await p.locator('#sb-headphone-source').selectOption('computer_usb');await p.locator('#sb-form button[type="submit"]').click();
  await p.waitForFunction(()=>document.querySelector('.sb-headphone-amp-result')?.textContent.includes('FiiO K11'));
  assert.match(await p.locator('.sb-headphone-amp-result').textContent(),/We selected a documented way/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+8),false);
  assert.deepEqual(errors,[]);await p.close();console.log('BUILDER_NEXT_STEPS_OK '+width);
 }
}finally{await browser.close();}
