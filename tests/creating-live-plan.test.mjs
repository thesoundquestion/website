import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCreatingProposal} from '../system-builder/creating/build-recommendations.mjs';
import {describeCreatingStages} from '../system-builder/creating/stage-accounting.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const get=(p,k)=>p.stages.find(s=>s.key===k);
const cfg={accounting:'identity',liveTopology:'powered',liveCabinets:2,liveMonitors:1,liveDI:0};
const base={mode:'live',microphoneCount:2,roleChoices:{capture:{state:'retained',id:'research/mixer_recorder/yamaha-mg10xu'},pa:{state:'retained',id:'research/speaker/qsc-k12-2-pa'}},individualSources:[{position:'Singer',id:'research/microphone/shure-sm58'},{position:'Guitar amp',id:'research/microphone/shure-sm57'}]};
const make=(connectionPlan={},extra={})=>buildCreatingProposal(catalog,{...base,...extra,connectionPlan:{...cfg,...connectionPlan}});
test('powered PA uses selected cabinets with line leads, no separate amplifier and explicit monitoring and power',()=>{
 const p=make();assert.equal(get(p,'pa').pick.id,base.roleChoices.pa.id);assert.equal(get(p,'pa').cabinetCount,2);assert.equal(get(p,'live_amp'),undefined);assert.equal(get(p,'live_speaker_cables'),undefined);assert.equal(get(p,'mic_cables').quantity,2);assert.equal(get(p,'live_pa_cables').quantity,2);assert.equal(get(p,'live_monitor').quantity,1);assert.ok(get(p,'power'));assert.match(p.setupGuide.steps.join(' '),/Mixer line output → powered PA line input/);assert.match(p.setupGuide.steps.join(' '),/does not prove an independent mix/);
});
test('passive route retains powered choice outside the purchase list and requires separate amp, passive cabinets and rated speaker cables',()=>{
 const p=make({liveTopology:'passive',liveCabinets:4,liveMonitors:0,parts:{live_amp:{name:'My PA amplifier',state:'retained'},live_passive_pa:{name:'My passive cabinets',state:'planned'}}});assert.equal(get(p,'pa'),undefined);assert.equal(get(p,'live_amp').pick.model,'My PA amplifier');assert.equal(get(p,'live_passive_pa').quantity,4);assert.equal(get(p,'live_speaker_cables').quantity,4);assert.equal(get(p,'live_monitor'),undefined);assert.match(p.setupGuide.steps.join(' '),/Never connect speaker-level power output/);assert.match(p.messages.join(' '),/retained in the form/);assert.equal(describeCreatingStages(p).find(s=>s.role==='live_amp').state,'retained');assert.equal(get(make(),'pa').pick.id,base.roleChoices.pa.id);
});
test('DI and cable quantities follow explicit instrument choices without certifying load or routing',()=>{
 const p=make({liveDI:1},{directSources:[{name:'Bass',type:'hiz'},{name:'Keys',type:'stereo'}]});assert.equal(get(p,'live_di').quantity,1);assert.equal(get(p,'live_di_cables').quantity,1);assert.equal(get(p,'line_cables').quantity,2);assert.match(p.setupGuide.steps.join(' '),/verify simultaneous channel assignment again/);
});
test('live mixer separates named XLR, DI and line roles on documented mono inputs',()=>{
 const p=make({liveDI:1},{directSources:[{name:'Bass',type:'hiz'},{name:'Keys',type:'line'}]});
 const steps=p.setupGuide.steps.join(' ');assert.match(steps,/Singer — Shure SM58 → mixer mono channel 1/);assert.match(steps,/Guitar amp — Shure SM57 → mixer mono channel 2/);assert.match(steps,/Bass → mixer mono channel 3 \(DI output to microphone input\)/);assert.match(steps,/Keys → mixer mono channel 4 \(line input\)/);assert.doesNotMatch(p.messages.join(' '),/known input\/recording limitation/);
 const partial=make({liveDI:1},{directSources:[{name:'Bass',type:'hiz'},{name:'Guitar',type:'hiz'}]});assert.match(partial.setupGuide.steps.join(' '),/Identify which individual instruments/);assert.doesNotMatch(partial.setupGuide.steps.join(' '),/→ mixer mono channel/);
 const tooMany=make({liveDI:3},{directSources:[{name:'Bass',type:'hiz'},{name:'Guitar',type:'hiz'},{name:'Mandolin',type:'hiz'}]});assert.match(tooMany.messages.join(' '),/microphone input capacity is insufficient/);assert.equal(get(tooMany,'capture').pick.id,base.roleChoices.capture.id);
});
test('headphone monitor output is not a documented line-level stage monitor feed',()=>{
 const p=make({liveMonitors:1});const steps=p.setupGuide.steps.join(' ');
 assert.match(steps,/separate monitor send is not documented/);assert.doesNotMatch(steps,/Documented monitor outputs: headphone/);
});
