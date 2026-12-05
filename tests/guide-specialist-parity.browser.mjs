import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {GOALS} from '../tools/find-my-setup/engine.mjs';
const base=process.env.TSQ_PREVIEW_URL||'http://127.0.0.1:8766';
const widths=process.env.TSQ_TEST_WIDTH?[Number(process.env.TSQ_TEST_WIDTH)]:[1365,390,320];
assert.ok(widths.every(w=>[1365,390,320].includes(w)));
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--no-sandbox']});
const cases={
 match:{owned:'both',speakerType:'passive'},vinyl:{phono:'no',speakers:'passive'},digital:{player:'computer',listen:'powered'},
 improve:{problem:'bass',gear:'powered'},hifi:{focus:'imaging',gear:'none',seat:'desk'},tv:{problem:'dialogue',system:'tv'},headphones:{use:'home',source:'computer'},
 vocal:{backing:'beat',mic:'usb'},songwriter:{method:'separate',instrument:'electric'},drums:{kit:'electronic',control:'separate'},
 band:{method:'rehearsal',sources:'few'},stream:{kind:'game',people:'remote'},podcast:{guests:'remote',edit:'separate'},live:{show:'speech',monitor:'yes'},
 learn:{topic:'recording',style:'read'}
};
const hrefs={match:'/system-builder/',vinyl:'/system-builder/vinyl/',digital:'/system-builder/digital/',improve:'/system-builder/',hifi:'/system-builder/',tv:'/system-builder/digital/',headphones:'/system-builder/digital/'};
const createGoals=['vocal','songwriter','drums','band','stream','podcast','live'];
const readyDigital=p=>p.waitForFunction(()=>!document.querySelector('#digital-check')?.disabled&&!!document.querySelector('#source'));
const values=async(p,checks)=>{for(const [id,value] of Object.entries(checks))assert.equal(await p.inputValue('#'+id),value,id);};
const compare=async(p,label,id)=>{
 await p.locator('#digital-evidence').evaluate(el=>{el.closest('details').open=true;});
 await p.getByRole('link',{name:'Compare '+label,exact:true}).click();
 await p.waitForFunction(id=>document.querySelector('#gc-expanded-left')?.value===id,id);
 await p.goBack();await readyDigital(p);
};
try{
 for(const width of widths){
  assert.deepEqual(new Set(Object.keys(cases)),new Set(GOALS.map(g=>g.id)));
  for(const g of GOALS){
   const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
   try{
    await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await p.goto(base+'/tools/find-my-setup/?goal='+g.id);
    for(const [key,value] of Object.entries(cases[g.id]))await p.locator('input[name="'+key+'"][value="'+value+'"]').check();
    await p.locator('#goal-submit').click();await p.locator('#goal-result').waitFor({state:'visible'});
    if(g.id==='learn'){
     assert.ok(await p.locator('#goal-result .goal-resource-grid a').count()>0);
     assert.equal(await p.locator('#goal-result .goal-builder-handoff .button-primary').count(),0);
    }else{
     const link=p.locator('#goal-result .goal-builder-handoff .button-primary');
     assert.equal(await link.count(),1,g.id);
     const dest=createGoals.includes(g.id)?'/system-builder/creating/':hrefs[g.id];
     const target=new URL(await link.getAttribute('href'),base);
     assert.equal(target.pathname,dest,g.id);await link.click();await p.waitForURL(base+dest+'**');
     if(createGoals.includes(g.id)){
      await p.waitForFunction(()=>!document.querySelector('#sb-purpose-result').hidden);
      await values(p,{'sb-purpose-select':g.id,'sb-purpose-microphone':'','sb-purpose-input':''});
      if(g.id==='vocal')await values(p,{'sb-mic-route':'usb'});
      if(g.id==='songwriter'){await values(p,{'sb-purpose-count':'1','sb-direct-count':'1','sb-direct-type-0':'hiz'});assert.ok(await p.isChecked('#sb-purpose-tracks'));}
      if(g.id==='drums'){await values(p,{'sb-purpose-count':'0','sb-direct-count':'1','sb-direct-type-0':'stereo'});assert.equal(await p.locator('[data-role=mic]').count(),0);}
      if(g.id==='band')assert.equal(await p.isChecked('#sb-purpose-tracks'),false);
      if(g.id==='stream')await values(p,{'sb-purpose-count':'1','sb-desktop-audio':'software','sb-remote-guest':'remote'});
      if(g.id==='podcast'){await values(p,{'sb-purpose-count':'1','sb-remote-guest':'remote'});assert.ok(await p.isChecked('#sb-purpose-tracks'));}
      if(g.id==='live')await values(p,{'sb-purpose-count':'1','sb-live-monitors':'1'});
     }else if(dest==='/system-builder/digital/'){
      await readyDigital(p);await values(p,{source:''});
      if(g.id==='digital')await values(p,{topology:'powered'});
      if(g.id==='tv')await values(p,{'listening-use':'tv'});
      if(g.id==='headphones'){
       await values(p,{topology:'headphones',headphones:''});
       await p.selectOption('#source','research/source/marantz-cd5004');await p.selectOption('#hp-path','external');
       await p.selectOption('#output','rca');await p.selectOption('#hpOutput','research/headphone_amplifier/jds-atom-amp-2');await p.selectOption('#headphones','research/headphone/sennheiser-hd-650');
       await compare(p,'Sennheiser HD 650','research/headphone/sennheiser-hd-650');
       await values(p,{source:'research/source/marantz-cd5004',hpOutput:'research/headphone_amplifier/jds-atom-amp-2',headphones:'research/headphone/sennheiser-hd-650'});
      }
     }else if(dest==='/system-builder/vinyl/')await p.locator('main').waitFor();
     else await p.locator('#sb-form').waitFor();
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+8),false,g.id);assert.deepEqual(errors,[],g.id);
    console.log('GUIDE_GOAL_OK '+g.id+' '+width);
   }finally{await p.close();}
  }
  const p=await browser.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
   await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   await p.goto(base+'/system-builder/digital/');await readyDigital(p);
   await p.selectOption('#source','research/source/marantz-cd5004');await p.selectOption('#output','optical');
   await p.selectOption('#amp','legacy/amp/yamaha-a-s301');await p.selectOption('#speaker','builder/speaker/psb-alpha-p5');await p.selectOption('#speaker-units','pair');
   await compare(p,'Yamaha A-S301','legacy/amp/yamaha-a-s301');
   await values(p,{source:'research/source/marantz-cd5004',amp:'legacy/amp/yamaha-a-s301',speaker:'builder/speaker/psb-alpha-p5'});
   await p.selectOption('#topology','powered');await p.selectOption('#amp','');await p.selectOption('#listening-use','pa');await p.selectOption('#output','rca');await p.selectOption('#speaker','research/speaker/qsc-k12-2-pa');await p.selectOption('#speaker-units','one');
   await compare(p,'QSC K12.2','research/speaker/qsc-k12-2-pa');
   await values(p,{source:'research/source/marantz-cd5004',speaker:'research/speaker/qsc-k12-2-pa','speaker-units':'one'});
   assert.deepEqual(errors,[]);console.log('GUIDE_SPECIALIST_PARITY_OK '+width);
  }finally{await p.close();}
 }
}finally{await browser.close();}
