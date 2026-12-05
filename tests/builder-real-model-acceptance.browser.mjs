import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
try{
 for(const width of [1365,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  for(const model of ['KEF R6 Meta','Kanto YU Passive 4','DALI Spektor 2','Jamo S803','PSB Alpha P5']){
   await page.goto(base+'/system-builder/');
   await page.waitForFunction(()=>document.querySelector('#sb-inventory-state')?.textContent.includes('Canonical equipment catalogue loaded:'));
   await page.locator('#sb-build-intent').selectOption('amp_for_speakers');
   await page.locator('#sb-speaker').selectOption(model);
   await page.locator('[name="goal"]').selectOption('natural');
   await page.locator('[name="useCase"]').selectOption('living_room');
   await page.locator('[name="distanceFt"]').fill('6');
   await page.locator('[name="level"]').selectOption('moderate');
   await page.getByRole('button',{name:'Find my matches'}).click();
   await page.locator('#sb-results').waitFor({state:'visible'});
   const result=await page.locator('#sb-result-body').innerText();
   assert.ok(result.includes(model),model);
   assert.doesNotMatch(result,/No verified complete-system match yet/,model);
   if(model==='KEF R6 Meta')assert.match(result,/centre-channel speaker/);
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+' '+model);
  }
  await page.close();
 }
}finally{await browser.close();}
