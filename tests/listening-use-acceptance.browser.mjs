import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const widths=process.env.TSQ_TEST_WIDTH?[Number(process.env.TSQ_TEST_WIDTH)]:[1365,390,320];
assert.ok(widths.every(w=>[1365,390,320].includes(w)));
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox']});
const ready=async p=>p.waitForFunction(()=>!document.querySelector('#digital-check')?.disabled&&!!document.querySelector('#source'));
const manual=async(p,id,value)=>{await p.selectOption('#'+id,'manual');await p.fill('#'+id+'Name',value);await p.locator('#'+id+'Name').press('Tab');};
const warnings=async p=>p.locator('#digital-warnings').innerText();
const subtotal=async p=>p.locator('#digital-total').innerText();
try{
 for(const width of widths){
  const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
   await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   await p.goto(base+'/tools/find-my-setup/?goal=tv');
   await p.locator('input[name="problem"][value="dialogue"]').check();await p.locator('input[name="system"][value="tv"]').check();await p.locator('#goal-submit').click();
   await p.getByRole('link',{name:'Build my TV setup'}).click();await ready(p);
   assert.equal(await p.inputValue('#listening-use'),'tv');for(const id of ['source','amp','speaker','dac','controller'])assert.equal(await p.inputValue('#'+id),'');
   await manual(p,'source','My television');await p.selectOption('#output','arc');
   await p.selectOption('#amp','research/amp/wiim-amp-pro');await p.selectOption('#speaker','builder/speaker/psb-alpha-p5');await p.selectOption('#speaker-units','pair');
   assert.match(await warnings(p),/Ordinary HDMI inputs do not establish ARC/);assert.doesNotMatch(await warnings(p),/Still needed: Compatible DAC/);
   assert.match(await p.locator('#digital-chain').innerText(),/My television.*WiiM Amp Pro.*PSB Alpha P5/s);assert.equal(await p.inputValue('#dac'),'');
   const amp=p.getByRole('group',{name:'WiiM Amp Pro · 1 needed',exact:true});await amp.getByLabel('Quantity already on hand').fill('1');
   await p.selectOption('#amp','research/amp/denon-avr-x3800h');assert.match(await warnings(p),/Still needed: Compatible DAC/);assert.equal(await p.inputValue('#speaker'),'builder/speaker/psb-alpha-p5');assert.equal(await p.inputValue('#sourceName'),'My television');
   await p.selectOption('#amp','research/amp/wiim-amp-pro');assert.equal(await amp.getByLabel('Quantity already on hand').inputValue(),'1');
   await p.selectOption('#output','optical');assert.doesNotMatch(await warnings(p),/Still needed: Compatible DAC/);
   await p.selectOption('#output','arc');await p.selectOption('#topology','powered');await p.selectOption('#amp','');await p.selectOption('#speaker','research/speaker/kanto-ren');await p.selectOption('#speaker-units','pair');
   assert.doesNotMatch(await warnings(p),/Still needed: Compatible DAC/);assert.equal(await p.inputValue('#dac'),'');assert.equal(await p.inputValue('#amp'),'');
   await p.reload();await ready(p);assert.equal(await p.inputValue('#listening-use'),'tv');assert.equal(await p.inputValue('#speaker'),'research/speaker/kanto-ren');assert.equal(await p.inputValue('#output'),'arc');
   await p.click('#digital-reset');assert.equal(await p.inputValue('#listening-use'),'home');
   await p.selectOption('#listening-use','pa');await p.selectOption('#topology','powered');await manual(p,'source','My computer');await p.selectOption('#output','jack');await p.selectOption('#speaker','research/speaker/qsc-k12-2-pa');await p.selectOption('#speaker-units','one');await p.selectOption('#powered-volume','speaker');
   assert.match(await warnings(p),/audience coverage/);assert.match(await warnings(p),/Never short left and right outputs together/);assert.equal(await p.inputValue('#amp'),'');assert.equal(await p.getByRole('group',{name:'QSC K12.2 · 1 needed',exact:true}).count(),1);
   assert.match(await p.locator('#digital-links').innerText(),/numerical clean-output limit is not established/);
   await p.selectOption('#output','bluetooth');await p.selectOption('#speaker','research/speaker/electrovoice-zlx-12p-g2');await p.selectOption('#speaker-units','one');
   assert.match(await warnings(p),/No signal cable is required/);assert.equal(await p.locator('#digital-prices').getByRole('group',{name:/Bluetooth audio cable/}).count(),0);
   const ev=p.getByRole('group',{name:'Electro-Voice ZLX-12P-G2 · 1 needed',exact:true});await ev.getByLabel('Your quote per listed unit (CAD)').fill('600');assert.match(await subtotal(p),/CAD 600.00/);await ev.getByLabel('Quantity already on hand').fill('1');assert.match(await subtotal(p),/CAD 0.00/);
   await p.selectOption('#listening-use','portable');assert.equal(await p.inputValue('#speaker'),'research/speaker/electrovoice-zlx-12p-g2');assert.match(await warnings(p),/battery operation/);assert.match(await subtotal(p),/Total incomplete/);
   await manual(p,'speaker','My battery speaker');await p.selectOption('#speaker-units','one');assert.match(await warnings(p),/battery operation/);assert.match(await warnings(p),/No matching Bluetooth audio input/);assert.equal(await p.getByRole('group',{name:'My battery speaker · 1 needed',exact:true}).getByLabel('Your quote per listed unit (CAD)').inputValue(),'');
   await p.reload();await ready(p);assert.equal(await p.inputValue('#listening-use'),'portable');assert.equal(await p.inputValue('#speakerName'),'My battery speaker');assert.equal(await p.inputValue('#speaker-units'),'one');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+8),false);assert.deepEqual(errors,[]);
   console.log('LISTENING_USE_ACCEPTANCE_OK '+width);
  }finally{await p.close();}
 }
}finally{await browser.close();}
