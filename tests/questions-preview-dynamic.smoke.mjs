// Run after generating the isolated package. Compare the original and preview
// presentation models for identical structured decisions under the same inputs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,rmSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {recoverDynamicBaseline} from '../scripts/questions-preview-dynamic-voice.mjs';
const root=new URL('../',import.meta.url),preview=new URL('staging/questions-preview-output/',root);
const oldPlan=JSON.parse(readFileSync(new URL('staging/questions/dynamic-voice-pilot.json',root),'utf8'));
assert.equal(oldPlan.canonical,true);
const baselineDir=mkdtempSync(path.join(tmpdir(),'tsq-voice-baseline-'));
const baseline=pathToFileURL(baselineDir+'/');
try{
cpSync(preview,baseline,{recursive:true});
for(const name of new Set(oldPlan.patches.map(x=>x.path))){
  const canonical=readFileSync(new URL(name,root),'utf8');
  const packaged=readFileSync(new URL(name,preview),'utf8');
  assert.equal(packaged,canonical,name+' package differs from canonical');
  writeFileSync(new URL(name,baseline),recoverDynamicBaseline(canonical,oldPlan.patches.filter(x=>x.path===name)));
}
const pairs=async p=>[await import(new URL(p,baseline)),await import(new URL(p,preview))];
const strip=(x,keys)=>Object.fromEntries(Object.entries(x).filter(([k])=>!keys.includes(k)));
let cases=0;
function compare(a,b,keys){assert.deepEqual(strip(a,keys),strip(b,keys));cases++;}
const [original,changed]=await pairs('system-builder/beginner-output.mjs');
const [simpleOld,simpleNew]=await pairs('system-builder/simple-system-summary.mjs');
const [flowOld,flowNew]=await pairs('system-builder/setup-workflow.mjs');
const [emptyOld,emptyNew]=await pairs('system-builder/empty-shortlist-guidance.mjs');
const [poweredOld,poweredNew]=await pairs('system-builder/powered-output-evidence.mjs');
const {EXAMPLES}=await import(new URL('system-builder/recommendations.mjs',root));
let changedCopy=0;
for(const item of [...EXAMPLES,{architecture:'passive_separates',parts:[],ownershipBlocker:'Known conflict'},{architecture:'passive_separates',parts:[],connectionStatus:'adapter_needed'}]){
 for(const request of [{},{goal:'bass',useCase:'living_room',budget:500,subMode:'plan_sub',connection:'optical',distanceFt:8},{goal:'natural',useCase:'desk',budget:1000,connection:'analog'}]){
  const a=original.explainBeginnerOption(item,request),b=changed.explainBeginnerOption(item,request);
  compare(a,b,['reason','goalExplanation','rolePath','matchingEvidence','checks','firstChecks','remainingChecks','costAndTradeoffs','setupWorkflow']);
  assert.equal(a.checks.length,b.checks.length);assert.equal(a.firstChecks.length,b.firstChecks.length);
  assert.equal(a.remainingChecks.length,b.remainingChecks.length);
  assert.equal(a.costAndTradeoffs.length,b.costAndTradeoffs.length);
  assert.deepEqual(b.firstChecks,b.checks.slice(0,2));assert.deepEqual(b.remainingChecks,b.checks.slice(2));
  if(a.matchingEvidence!==b.matchingEvidence||a.rolePath!==b.rolePath||a.goalExplanation!==b.goalExplanation)changedCopy++;
  const c=simpleOld.explainSimpleSystem(item,request,true),d=simpleNew.explainSimpleSystem(item,request,true);
  compare(c,d,['why','connection','fitCaution','priceCaution']);
  const e=flowOld.explainSetupWorkflow(item,request),f=flowNew.explainSetupWorkflow(item,request);
  compare(e,f,['steps','equipment']);assert.equal(e.steps.length,f.steps.length);
 }
}
assert.ok(changedCopy>0,'expected revised copy to be exercised');
for(const q of [{},{budget:500,currency:'CAD',connection:'hdmi'},{power:'battery',architecture:'passive_separates'}]){
 const x=emptyOld.explainEmptyExampleShortlist(q,{excluded:[{reason:'budget'}]}),y=emptyNew.explainEmptyExampleShortlist(q,{excluded:[{reason:'budget'}]});
 compare(x,y,['reason','actions']);assert.equal(x.reason.length,y.reason.length);assert.equal(x.actions.length,y.actions.length);
}
assert.deepEqual(poweredOld.POWERED_ACOUSTIC_RECORDS,poweredNew.POWERED_ACOUSTIC_RECORDS);
for(const record of Object.values(poweredOld.POWERED_ACOUSTIC_RECORDS)){
 for(const distanceFt of [3,10,50]){
  for(const [averageDb,peakDb] of [[65,80],[80,95],[105,120]]){
   const x=poweredOld.poweredListeningAssessment(record,{distanceFt,averageDb,peakDb}),y=poweredNew.poweredListeningAssessment(record,{distanceFt,averageDb,peakDb});
   if(x===null){assert.equal(y,null);cases++;}else compare(x,y,['text']);
  }
 }
}

const catalog=JSON.parse(readFileSync(new URL('equipment/catalog.generated.json',root),'utf8'));
const [dOld,dNew]=await pairs('system-builder/digital/engine.mjs');
const [vOld,vNew]=await pairs('system-builder/vinyl/engine.mjs');
const [hOld,hNew]=await pairs('system-builder/recommendation-headroom.mjs');
const q={source:'research/source/marantz-cd5004',output:'optical',topology:'passive',amp:'legacy/amp/yamaha-a-s301',speaker:'builder/speaker/psb-alpha-p5',speakerUnits:'single',region:'CAD',budget:'',owned:{},quotes:{}};
for(const overrides of [{},{source:'manual',sourceName:'PC',output:'usb'},{amp:'research/amp/fosi-v3-mono',dac:'legacy/source/topping-e30-ii-rca'},{amp:'research/amp/fosi-v3-mono',controller:'research/source/wiim-ultra',volumeMode:'fixed'},{topology:'powered',source:'manual',sourceName:'Computer',output:'rca',amp:'',speaker:'research/speaker/edifier-mr3-studio',poweredVolume:'speaker'},{topology:'headphones',hpPath:'direct',headphones:'research/headphone/sennheiser-hd-650'},{includeSub:true,tap:'amp',amp:'manual',ampName:'My amplifier',sub:'manual',subName:'My sub',bassOut:'speaker',bassIn:'line'},{output:'network'},{listeningUse:'tv',source:'manual',sourceName:'TV',output:'arc'}]){
 const req={...q,...overrides};
 const a=dOld.digitalPlan(catalog,req),b=dNew.digitalPlan(catalog,req);
 compare(a,b,['warnings']);assert.equal(a.warnings.length,b.warnings.length);
 assert.deepEqual(dOld.digitalCosts(a,req),dNew.digitalCosts(b,req));
}
const base={turntableId:'research/turntable/fluance-rt81',mode:'line',stageId:'none',destinationId:'research/speaker/edifier-mr3-studio',input:'line',cartridge:'factory'};
for(const overrides of [{},{turntableId:'research/turntable/fluance-rt82'},{mode:'phono'},{cartridge:'unknown'},{destinationId:'legacy/amp/yamaha-r-s700',input:'phono_mm'},{stageId:'research/phono_preamp/art-dj-pre-ii'},{turntableId:'research/turntable/fluance-rt82',mode:'phono',stageId:'research/phono_preamp/fluance-pa10'},{destinationId:'generic-passive'},{}]){
 const req={...base,...overrides};
 const a=vOld.vinylRoute(catalog,req),b=vNew.vinylRoute(catalog,req);
 compare(a,b,['message','notes']);assert.equal(a.notes?.length,b.notes?.length);
}
for(const item of EXAMPLES){
 for(const distanceFt of [3,8,15]){
  const req={distanceFt,level:'moderate'};
  compare(hOld.recommendationHeadroom(item,req,catalog),hNew.recommendationHeadroom(item,req,catalog),['summary','detail','basis']);
 }
}
console.log('PASS: '+cases+' baseline/canonical output comparisons; all dynamic files reversible; changed copy exercised');
}finally{rmSync(baselineDir,{recursive:true,force:true});}
