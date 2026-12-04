import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const widths=process.env.TSQ_TEST_WIDTH?[Number(process.env.TSQ_TEST_WIDTH)]:[1365,390,320];
assert.ok(widths.every(w=>[1365,390,320].includes(w)));
const browser=await chromium.launch({...(process.env.TSQ_CHROMIUM?{executablePath:process.env.TSQ_CHROMIUM}:{channel:'chrome'}),headless:true,args:['--no-sandbox']});
const duo='research/audio_interface/maudio-mtrack-duo',umc='research/audio_interface/behringer-umc404hd',sm58='research/microphone/shure-sm58',sm57='research/microphone/shure-sm57',at2020='research/microphone/audio-technica-at2020-xlr',hp='legacy/headphone/sony-mdr-7506';
const open=async(p,s)=>{if(!await p.locator(s).evaluate(el=>el.open))await p.locator(s+' > summary').click();};
const role=(p,k)=>p.locator('[data-role='+k+']');
const cost=(p,k)=>p.locator('[data-cost-role='+k+']');
const text=async(p)=>p.locator('.sb-build-workflow').innerText();
const submit=async(p)=>{await p.locator('#sb-purpose-form button[type=submit]').click();await p.locator('#sb-purpose-result').waitFor({state:'visible'});};
const choose=async(p,key,id)=>{await p.selectOption('#sb-purpose-'+key,id);};
const slot=async(p,i,name,id,owned=false)=>{await open(p,'#sb-source-slots');await p.fill('#sb-slot-position-'+i,name);await p.selectOption('#sb-slot-model-'+i,id);if(owned)await p.check('#sb-slot-owned-'+i);};
const direct=async(p,i,type,name)=>{await open(p,'#sb-direct-sources');await p.selectOption('#sb-direct-type-'+i,type);await p.fill('#sb-direct-name-'+i,name);await p.check('#sb-direct-owned-'+i);};
const part=async(p,key,name,state='retained')=>{await open(p,'#sb-connection-parts');await p.fill('#sb-part-'+key+'-name',name);await p.selectOption('#sb-part-'+key+'-state',state);};
const enter=async(row,label,value)=>{const input=row.getByLabel(label);await input.fill(value);await input.press('Tab');};
const own=async(p,key,n='1')=>{await enter(cost(p,key),'Physical units already owned or included',n);assert.match(await cost(p,key).innerText(),/No additional units to purchase/);};
const clean=async(p)=>{assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+8),false);};
async function common(p,interfaceId){
 await open(p,'.sb-own-equipment');await choose(p,'input',interfaceId);await p.selectOption('#sb-role-state-capture','retained');await choose(p,'headphone',hp);await p.selectOption('#sb-role-state-headphones','retained');
 await p.fill('#sb-recording-host-name','My laptop');await p.check('#sb-recording-host-owned');await p.fill('#sb-software-name','Audacity');await p.check('#sb-software-owned');
 await part(p,'mic_cables','My XLR cables');await part(p,'stands','My stands','planned');await part(p,'host_cable','My data cable');
}
async function commonChecks(p,number='2'){
 for(const k of ['capture','headphones','recording_host','software','host_cable'])await own(p,k);
 await own(p,'mic_cables',number);
 await enter(cost(p,'stands'),'Physical units already owned or included','0');await enter(cost(p,'stands'),/Local price per package/,'25');await enter(cost(p,'stands'),'Physical units in one priced package','1');
 assert.match(await p.locator('[data-cost-subtotal]').innerText(),new RegExp((Number(number)*25).toFixed(2)+' CAD'));
 assert.match(await p.locator('[data-cost-complete]').innerText(),/Complete compatible-system total not established/);
 for(const k of ['monitoring_path','power','recording_host','software'])assert.equal(await role(p,k).count(),1);
}
async function roundtrip(p,key,id){
 await role(p,key).getByRole('link',{name:'Compare this exact model and alternatives'}).click();
 await p.waitForFunction(expected=>document.querySelector('#gc-expanded-left')?.value===expected,id);
 await p.goBack();await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);
 assert.match(await cost(p,'stands').getByLabel(/Local price per package/).inputValue(),/^25$/);
}
const allGoals=['songwriter','drums','band','podcast','stream','live','ownership'];
const goals=process.env.TSQ_TEST_GOALS?process.env.TSQ_TEST_GOALS.split(','):allGoals;
assert.ok(goals.length&&goals.every(g=>allGoals.includes(g)));
const failures=[];
try{
 for(const width of widths){
  for(const goal of goals){
   const p=await browser.newPage({viewport:{width,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await p.goto(base+'/system-builder/creating/');await p.waitForFunction(()=>document.querySelector('#sb-purpose-status').textContent.includes('Ready'));
    assert.equal(await p.inputValue('#sb-purpose-select'),'vocal');
    await p.selectOption('#sb-purpose-select',goal==='ownership'?'vocal':goal);
    if(goal==='live'){
     await p.fill('#sb-purpose-count','2');await open(p,'.sb-own-equipment');
     await choose(p,'input','research/mixer_recorder/yamaha-mg10xu');await p.selectOption('#sb-role-state-capture','retained');
     await choose(p,'pa','research/speaker/qsc-k12-2-pa');await p.selectOption('#sb-role-state-pa','retained');
     await slot(p,1,'Singer',sm58,true);await slot(p,2,'Guitar amp',sm57,true);
     await open(p,'#sb-direct-sources');await p.fill('#sb-direct-count','2');await direct(p,0,'hiz','Bass');await direct(p,1,'line','Keys');
     await p.fill('#sb-live-di','1');await p.fill('#sb-live-monitors','1');
     for(const [key,name] of [['mic_cables','My XLR leads'],['stands','My microphone stands'],['instrument_cables','My bass lead'],['line_cables','My keys lead'],['live_di','My DI'],['live_di_cables','My DI output lead'],['live_pa_cables','My PA line leads'],['live_stands','My speaker mounts'],['live_monitor','My stage monitor'],['live_monitor_cables','My monitor lead']])await part(p,key,name);
     await submit(p);const out=await text(p);
     assert.match(out,/Singer — Shure SM58 → mixer mono channel 1/);assert.match(out,/Guitar amp — Shure SM57 → mixer mono channel 2/);assert.match(out,/Bass → mixer mono channel 3/);assert.match(out,/Keys → mixer mono channel 4/);assert.match(out,/Mixer line output → powered PA line input/);assert.match(out,/separate monitor send is not documented/);
     assert.equal(await role(p,'live_amp').count(),0);assert.equal(await role(p,'live_monitor').count(),1);
     for(const [k,n] of [['capture','1'],['mic_1','1'],['mic_2','1'],['mic_cables','2'],['stands','2'],['live_di','1'],['live_di_cables','1'],['live_pa_cables','2'],['live_monitor','1'],['live_monitor_cables','1']])await own(p,k,n);
     await enter(cost(p,'pa'),'Physical units already owned or included','1');await enter(cost(p,'pa'),/Local price per package/,'450');await enter(cost(p,'pa'),'Physical units in one priced package','1');assert.match(await cost(p,'pa').innerText(),/1 additional physical unit.*450\.00 CAD/);
     await p.selectOption('#sb-live-topology','passive');assert.equal(await role(p,'pa').count(),0);assert.match(await text(p),/Never connect speaker-level power output/);assert.match(await text(p),/verify combined load/);
     await part(p,'live_amp','My power amplifier');await part(p,'live_passive_pa','My passive speakers','planned');await part(p,'live_speaker_cables','My speaker cables');await submit(p);
     await own(p,'live_amp');await own(p,'live_speaker_cables','2');await enter(cost(p,'live_passive_pa'),/Local price per package/,'600');await enter(cost(p,'live_passive_pa'),'Physical units in one priced package','2');assert.match(await cost(p,'live_passive_pa').innerText(),/1 retail package.*600\.00 CAD/);
     await p.selectOption('#sb-live-topology','powered');assert.equal(await cost(p,'live_amp').count(),0);assert.equal(await p.inputValue('#sb-purpose-pa'),'research/speaker/qsc-k12-2-pa');assert.equal(await cost(p,'pa').getByLabel(/Local price per package/).inputValue(),'450');
     await p.reload();await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);assert.equal(await p.inputValue('#sb-live-topology'),'powered');assert.equal(await p.inputValue('#sb-slot-model-2'),sm57);assert.equal(await cost(p,'pa').getByLabel(/Local price per package/).inputValue(),'450');
     await p.selectOption('#sb-live-topology','passive');assert.equal(await cost(p,'live_passive_pa').getByLabel(/Local price per package/).inputValue(),'600');assert.match(await p.locator('[data-cost-complete]').innerText(),/Complete compatible-system total not established/);
    }else if(goal==='ownership'){
     await p.fill('#sb-purpose-count','1');await common(p,duo);await choose(p,'microphone',at2020);await p.selectOption('#sb-role-state-mic','planned');await submit(p);
     await own(p,'capture');await own(p,'headphones');await own(p,'recording_host');await own(p,'software');await own(p,'host_cable');await own(p,'mic_cables');
     await enter(cost(p,'stands'),'Physical units already owned or included','0');await enter(cost(p,'stands'),/Local price per package/,'25');await enter(cost(p,'stands'),'Physical units in one priced package','1');
     await enter(cost(p,'mic'),/Local price per package/,'100');await enter(cost(p,'mic'),'Physical units in one priced package','1');assert.match(await p.locator('[data-cost-subtotal]').innerText(),/125\.00 CAD/);
     await roundtrip(p,'mic',at2020);assert.equal(await cost(p,'mic').getByLabel(/Local price per package/).inputValue(),'100');
     await open(p,'.sb-own-equipment');await choose(p,'microphone',sm58);assert.equal(await cost(p,'mic').getByLabel(/Local price per package/).inputValue(),'');assert.match(await p.locator('[data-cost-subtotal]').innerText(),/25\.00 CAD/);
     await p.selectOption('#sb-role-state-mic','missing');assert.equal(await cost(p,'mic').count(),0);assert.match(await p.locator('[data-cost-selected]').innerText(),/incomplete/);
     await choose(p,'microphone',at2020);await p.selectOption('#sb-role-state-mic','planned');assert.equal(await cost(p,'mic').getByLabel(/Local price per package/).inputValue(),'100');
     await p.selectOption('#sb-price-region','US');assert.equal(await cost(p,'mic').getByLabel(/Local price per package/).inputValue(),'');assert.match(await cost(p,'capture').innerText(),/No additional units to purchase/);
     await p.selectOption('#sb-price-region','CA');assert.equal(await cost(p,'mic').getByLabel(/Local price per package/).inputValue(),'100');assert.match(await p.locator('[data-cost-subtotal]').innerText(),/125\.00 CAD/);
     await p.reload();await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);assert.match(await p.locator('[data-cost-subtotal]').innerText(),/125\.00 CAD/);assert.match(await p.locator('[data-cost-complete]').innerText(),/Complete compatible-system total not established/);
    }else if(goal==='stream'){
     await p.fill('#sb-purpose-count','1');await common(p,duo);await choose(p,'microphone','research/microphone/elgato-wave3-mk2');await p.selectOption('#sb-role-state-mic','retained');await p.selectOption('#sb-mic-route','usb');
     await p.selectOption('#sb-desktop-audio','software');await p.selectOption('#sb-remote-guest','remote');await p.selectOption('#sb-monitor-path','software');await submit(p);
     assert.match(await role(p,'capture').innerText(),/No additional purchase/);assert.equal(await role(p,'mic_cables').count(),0);assert.match(await role(p,'desktop_audio').innerText(),/Capture the game or app once/);assert.match(await role(p,'guest_return').innerText(),/excludes their own voice/);assert.equal(await cost(p,'guest_return').count(),0);
     await choose(p,'microphone',sm58);await p.selectOption('#sb-mic-route','xlr');assert.match(await role(p,'capture').innerText(),/M-Track Duo/);assert.equal(await role(p,'mic_cables').count(),1);
     await p.selectOption('#sb-recording-host','camera');await choose(p,'microphone','research/microphone/rode-videomicro-ii');await p.selectOption('#sb-mic-route','camera_trs');assert.match(await role(p,'capture').innerText(),/3.5 mm TRS MICROPHONE input/);assert.match(await role(p,'desktop_audio').innerText(),/destination is not a computer/);
     await choose(p,'microphone','research/microphone/rode-smartlav-plus');await p.selectOption('#sb-mic-route','phone_trrs');assert.match(await role(p,'capture').innerText(),/TRRS headset microphone input/);assert.match(await role(p,'capture').innerText(),/headphone-only dongle/);assert.equal(await p.inputValue('#sb-purpose-input'),duo);
     await p.reload();await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);assert.equal(await p.inputValue('#sb-purpose-microphone'),'research/microphone/rode-smartlav-plus');assert.equal(await p.inputValue('#sb-desktop-audio'),'software');
    }else{
     await p.fill('#sb-purpose-count','2');await common(p,goal==='band'||goal==='songwriter'?umc:duo);
     const names=goal==='drums'?['Snare','Overhead']:goal==='podcast'?['Host','Guest']:goal==='band'?['Singer','Guitar amp']:['Voice','Acoustic guitar'];
     const models=goal==='drums'?[sm57,at2020]:[sm58,sm57];
     await slot(p,1,names[0],models[0],true);await slot(p,2,names[1],models[1]);
     await p.check('#sb-purpose-tracks');
     if(goal==='songwriter'||goal==='band'){
      await open(p,'#sb-direct-sources');await p.fill('#sb-direct-count','2');await direct(p,0,'hiz','My bass');await direct(p,1,'line','My keyboard');await part(p,'instrument_cables','My instrument lead');await part(p,'line_cables','My line lead');
     }
     if(goal==='podcast'){await p.fill('#sb-monitor-listeners','2');await part(p,'distribution','My headphone amplifier','planned');await part(p,'distribution_link','My distribution lead');}
     await submit(p);
     let out=await text(p);
     for(const n of names)assert.ok(out.includes(n+' — '),out);
     assert.match(out,/each named source reaches its own recording track/);
     assert.equal(new Set([...out.matchAll(/physical input (\d+)/g)].map(x=>x[1])).size,goal==='band'||goal==='songwriter'?4:2);
     if(goal==='podcast'){
      // Changing listener quantity must update results before the next cost edit.
      // Do not submit or blur explicitly: reproduce a direct click into the cost row.
      await p.fill('#sb-monitor-listeners','1');
      assert.equal(await role(p,'distribution').count(),0);
     }
     await commonChecks(p);await own(p,'mic_1');
     await roundtrip(p,'mic_1',models[0]);assert.equal(await p.inputValue('#sb-slot-model-2'),models[1]);assert.equal(await p.inputValue('#sb-purpose-input'),goal==='songwriter'||goal==='band'?umc:duo);
     await open(p,'#sb-source-slots');
     await p.selectOption('#sb-slot-model-1','missing');assert.match(await role(p,'mic_1').innerText(),/No exact component selected/);assert.equal(await cost(p,'mic_1').count(),0);assert.equal(await p.inputValue('#sb-slot-model-2'),models[1]);
     await slot(p,1,names[0],models[0],true);
     if(goal==='drums'){
      await role(p,'mic_2').locator('.sb-build-checks summary').click();assert.match(await role(p,'mic_2').innerText(),/Requires 48 V phantom power/);
      await p.fill('#sb-purpose-count','0');await open(p,'#sb-direct-sources');await p.fill('#sb-direct-count','1');await direct(p,0,'stereo','My electronic drum module');await submit(p);out=await text(p);assert.match(out,/My electronic drum module left → physical input/);assert.match(out,/My electronic drum module right → physical input/);assert.equal(await role(p,'mic_cables').count(),0);
     }else if(goal==='podcast'){
      await p.fill('#sb-monitor-listeners','2');await p.selectOption('#sb-monitor-mix','shared');await submit(p);assert.equal(await role(p,'distribution').count(),1);assert.match(await text(p),/Direct Mono.*Direct Stereo/);
      await p.uncheck('#sb-purpose-tracks');assert.match(await text(p),/For a combined recording.*shared mix/);
      await p.selectOption('#sb-remote-guest','remote');assert.match(await role(p,'guest_return').innerText(),/excludes their own voice/);
      await p.selectOption('#sb-monitor-mix','independent');assert.equal(await role(p,'independent_monitor_mixes').count(),1);assert.equal(await role(p,'distribution').count(),0);
     }else{
      await open(p,'.sb-own-equipment');await choose(p,'input',duo);assert.match(await text(p),/capacity is insufficient/);assert.equal(await p.inputValue('#sb-purpose-input'),duo);
      await choose(p,'input',umc);assert.equal(new Set([...(await text(p)).matchAll(/physical input (\d+)/g)].map(x=>x[1])).size,4);
      await p.uncheck('#sb-purpose-tracks');assert.match(await text(p),/For a combined recording.*shared mix/);
     }
    }
    await clean(p);assert.deepEqual(errors,[]);console.log('CREATING_GOAL_ACCEPTANCE_OK '+goal+' '+width);
   }catch(error){failures.push(goal+' '+width+': '+error.message);console.error('CREATING_GOAL_ACCEPTANCE_FAIL '+goal+' '+width,error);}
   finally{await p.close();}
  }
 }
}finally{await browser.close();}
assert.equal(failures.length,0,failures.join('\n'));
