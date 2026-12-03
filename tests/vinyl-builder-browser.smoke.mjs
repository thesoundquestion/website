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
 await p.locator('#vinyl-advanced summary').click();await p.selectOption('#cartridge','factory');
 await p.selectOption('#deck','research/turntable/fluance-rt82');await p.selectOption('#destination','research/speaker/edifier-mr3-studio');await p.selectOption('#mode','phono');await p.selectOption('#input','line');
 assert.equal(await p.locator('#verdict').textContent(),'This setup needs a change');
 assert.match(await p.locator('#vinyl-next').textContent(),/Add a phono preamp/);
 await p.getByRole('button',{name:'Use this setup'}).first().click();
 assert.equal(await p.locator('#verdict').textContent(),'These connections can work');
 await p.selectOption('#cartridge','unknown');assert.equal(await p.locator('#verdict').textContent(),'Your proposed vinyl setup');assert.match(await p.locator('#vinyl-assumptions').textContent(),/confirm which one is fitted/);
 assert.equal(await p.getByRole('button',{name:'Use this setup'}).count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 assert.deepEqual(errors,[]);await p.close();console.log('VINYL_BROWSER_OK '+width);
 }
}finally{await browser.close();}
