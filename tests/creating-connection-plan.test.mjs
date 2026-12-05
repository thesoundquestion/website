import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCreatingProposal} from '../system-builder/creating/build-recommendations.mjs';
import {documentedHeadphoneOutputs} from '../system-builder/creating/connection-plan.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const duo='research/audio_interface/maudio-mtrack-duo';
const pick=(p,k)=>p.stages.find(s=>s.key===k);
const plan=(input={},cfg={})=>buildCreatingProposal(catalog,{mode:'vocal',microphoneCount:1,micConnection:'xlr',owned:{capture:duo},recordingHost:'computer',recordingHostName:'My computer',...input,connectionPlan:{path:'direct',listeners:2,mix:'shared',...cfg}});
test('documented single output requires a shared distribution route for two listeners, unknown stays unknown',()=>{
 assert.equal(documentedHeadphoneOutputs(catalog.records.find(r=>r.id===duo)),1);
 assert.equal(documentedHeadphoneOutputs({id:'unknown',connections:{outputs:[]}}),null);
 const p=plan();assert.equal(pick(p,'headphones').quantity,2);assert.equal(pick(p,'distribution').quantity,1);
 assert.match(p.setupGuide.monitoring.join(' '),/one|1 documented headphone output/);
 assert.ok(!pick(plan({},{listeners:1}),'distribution'));
 const separate=plan({},{mix:'independent'});assert.ok(pick(separate,'independent_monitor_mixes'));assert.ok(!pick(separate,'distribution'));
 const none=plan({},{path:'none'});assert.ok(!pick(none,'headphones'));assert.ok(!pick(none,'distribution'));
});
test('host mismatch stays unresolved and cannot instruct direct USB capture to a camera',()=>{
 const p=plan({recordingHost:'camera',recordingHostName:'My camera'});
 assert.match(pick(p,'recording_host').detail,/does not match/);
 assert.equal(pick(p,'recording_host').need,'verify');
 assert.doesNotMatch(p.setupGuide.steps.join(' '),/Connect the interface to the computer by USB/);
});
test('accessory ownership and quotes count physical requirements, isolate regions and retain unknowns',()=>{
 const parts={mic_cables:{name:'My cable',owned:1,quote:'15',region:'CA'},distribution:{name:'My distribution box',owned:0,quote:'0',region:'CA'},host_cable:{name:'USB lead',owned:0,quote:'12',region:'US'}};
 const p=plan({mode:'drums',microphoneCount:2},{parts});
 const c=pick(p,'mic_cables');assert.equal(c.quantity,2);assert.equal(c.ownedQuantity,1);assert.equal(c.purchaseQuantity,1);assert.equal(c.unitQuote,15);
 assert.equal(pick(p,'distribution').unitQuote,0);assert.equal(pick(p,'host_cable').unitQuote,null);
 assert.equal(p.accessoryCosts.knownSubtotal,15);assert.ok(p.accessoryCosts.unknownCount>0);
 const ed=plan({mode:'drums',microphoneCount:0,directSources:[{type:'stereo',name:'Drum module',owned:true}]});
 assert.ok(!pick(ed,'mic_cables'));assert.ok(!pick(ed,'stands'));assert.equal(pick(ed,'line_cables').quantity,2);
});
