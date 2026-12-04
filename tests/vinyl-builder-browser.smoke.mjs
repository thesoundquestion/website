import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const browser=await chromium.launch({headless:true,...(process.env.TSQ_CHROMIUM?{executablePath:process.env.TSQ_CHROMIUM}:{channel:'chrome'}),args:['--no-sandbox']});
try{
 for(const width of [1365,390]){
 const p=await browser.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 await p.goto(base+'/system-builder/vinyl/');await p.waitForFunction(()=>!document.querySelector('#check').disabled);
 await p.selectOption('#deck','research/turntable/rega-planar-1');await p.selectOption('#destination','legacy/amp/yamaha-r-s700');
 assert.equal(await p.locator('#verdict').textContent(),'Your proposed vinyl setup');assert.match(await p.locator('#vinyl-assumptions').textContent(),/Rega Carbon/);assert.match(await p.locator('#vinyl-assumptions').textContent(),/No separate phono preamp required/);assert.match(await p.locator('#vinyl-flow').textContent(),/PHONO MM/);assert.match(await p.locator('#vinyl-flow').textContent(),/Compatible passive speakers/);assert.equal(await p.locator('#vinyl-advanced').evaluate(e=>e.open),false);
 await p.selectOption('#deck','research/turntable/fluance-rt82');await p.selectOption('#destination','research/speaker/edifier-mr3-studio');
 assert.equal(await p.locator('#vinyl-required-component').inputValue(),'');assert.equal(await p.locator('#stage').inputValue(),'none');assert.match(await p.locator('#vinyl-flow').textContent(),/Required: phono preamp/);
 await p.locator('#vinyl-advanced summary').click();await p.selectOption('#cartridge','factory');
 await p.selectOption('#deck','research/turntable/fluance-rt82');await p.selectOption('#destination','research/speaker/edifier-mr3-studio');await p.selectOption('#mode','phono');await p.selectOption('#input','line');
 assert.equal(await p.locator('#verdict').textContent(),'Your setup needs one more component');
 assert.match(await p.locator('#vinyl-flow').textContent(),/Required: phono preamp/);
 assert.equal(await p.locator('#stage').inputValue(),'none');assert.equal(await p.locator('#vinyl-required-component').inputValue(),'');
 assert.ok(await p.locator('#vinyl-required-component option').count()>2);
 await p.selectOption('#vinyl-required-component','research/phono_preamp/fluance-pa10');
 assert.equal(await p.locator('#verdict').textContent(),'These connections can work');
 await p.selectOption('#cartridge','unknown');assert.equal(await p.locator('#verdict').textContent(),'Your proposed vinyl setup');assert.match(await p.locator('#vinyl-assumptions').textContent(),/confirm which one is fitted/);
 assert.equal(await p.getByRole('button',{name:'Use this setup'}).count(),0);
 assert.equal(await p.locator('#vinyl-cartridge-models option').count(),15);
 await p.selectOption('#deck','research/turntable/technics-sl-1200mk7');await p.selectOption('#cartridge','research/cartridge/denon-dl-103');await p.selectOption('#stage','none');
 assert.match(await p.locator('#vinyl-flow').textContent(),/Denon DL-103/);assert.match(await p.locator('#vinyl-flow').textContent(),/MC phono preamp/);
 assert.equal(await p.locator('#vinyl-stage-choice option[value="research/phono_preamp/fluance-pa10"]').count(),0);
 await p.selectOption('#vinyl-stage-choice','research/phono_preamp/cambridge-audio-alva-duo');assert.match(await p.locator('#vinyl-flow').textContent(),/Alva Duo/);
 await p.reload();await p.waitForFunction(()=>!document.querySelector('#check').disabled);assert.equal(await p.locator('#cartridge').inputValue(),'research/cartridge/denon-dl-103');
 await p.selectOption('#deck','research/turntable/fluance-rt82');await p.selectOption('#cartridge','factory');await p.selectOption('#stage','none');await p.selectOption('#destination','legacy/amp/yamaha-r-s700');await p.selectOption('#input','phono_mm');
 const passiveId=await p.locator('#speaker option').filter({hasText:'PSB Alpha P5'}).getAttribute('value');
 await p.selectOption('#speaker',passiveId);assert.match(await p.locator('#vinyl-flow').textContent(),/PSB Alpha P5 × 2/);
 await p.reload();await p.waitForFunction(()=>!document.querySelector('#check').disabled);assert.equal(await p.locator('#speaker').inputValue(),passiveId);
 const ids=await p.evaluate(async()=>{const c=await (await fetch('/equipment/catalog.generated.json')).json();return c.records.filter(r=>r.categories.includes('amp')).map(r=>r.id);});
 const available=await p.locator('#destination').evaluate(el=>Array.from(el.options).map(o=>o.value));
 for(const id of ids)assert.ok(available.includes(id),id);
 await p.selectOption('#destination','research/amp/denon-avr-x3800h');
 assert.match(await p.locator('#vinyl-flow').textContent(),/Denon AVR-X3800H/);
 assert.match(await p.locator('#vinyl-flow').textContent(),/PSB Alpha P5/);
 assert.equal(await p.locator('#result').getAttribute('data-verdict'),'conditional');
 await p.reload();await p.waitForFunction(()=>!document.querySelector('#check').disabled);
 assert.equal(await p.locator('#destination').inputValue(),'research/amp/denon-avr-x3800h');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 assert.deepEqual(errors,[]);await p.close();console.log('VINYL_BROWSER_OK '+width);
 }
}finally{await browser.close();}
