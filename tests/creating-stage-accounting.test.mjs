import test from 'node:test';
import assert from 'node:assert/strict';
import {describeCreatingStages,accountCreatingPlan,updateCreatingCostBook} from '../system-builder/creating/stage-accounting.mjs';
import {componentKey,quoteKey} from '../system-builder/creating/cost-accounting.mjs';
const plan=(stages,region='CA')=>({settings:{region},proposal:{documented:true},stages});
const stage=(key,pick,extra={})=>({key,title:key,pick,quantity:1,need:'research',...extra});
const sm58={id:'research/microphone/shure-sm58',model:'Shure SM58'};
const duo={id:'research/audio_interface/maudio-mtrack-duo',model:'M-Audio M-Track Duo'};
const part=(s)=>describeCreatingStages(plan([s]))[0];
const cost=(p,book={})=>accountCreatingPlan(p,book);
const quote=(s,amount,unitsPerPackage=1,region='CA')=>({[quoteKey(region,part(s))]:{amount,unitsPerPackage}});
test('ranked microphone and interface remain examples',()=>{
 const p=plan([stage('mic',sm58),stage('capture',duo)]);const c=cost(p);
 assert.equal(c.missing.length,2);assert.equal(c.selectedTotal,null);assert.equal(c.knownSubtotal,null);
});
test('retained core model requires actual owned quantity',()=>{
 const s=stage('headphones',{id:'hp',model:'Tracking headphones'},{quantity:3,need:'reuse'});const c=cost(plan([s]));assert.equal(c.rows[0].owned,null);assert.equal(c.unknown.length,1);
});
test('physical cabinet count wins over retail package count',()=>{
 const s=stage('monitors',{id:'pair',model:'Stereo pair',unitsPerRetailPackage:2},{cabinetCount:2,selectionState:'planned'});const c=cost(plan([s]),{quotes:quote(s,200,2)});assert.equal(c.rows[0].required,2);assert.equal(c.rows[0].packages,1);assert.equal(c.selectedTotal,200);assert.equal(c.fullTotal,null);
});
test('partial headphone ownership accounts for remaining listeners',()=>{
 const s=stage('headphones',{id:'hp',model:'Tracking headphones'},{quantity:3,need:'reuse'});const c=cost(plan([s]),{ownership:{[componentKey(part(s))]:1},quotes:quote(s,60)});assert.equal(c.rows[0].buy,2);assert.equal(c.knownSubtotal,120);
});
test('individual microphone positions are independent even with identical model',()=>{
 const a=stage('mic_1',sm58,{need:'reuse'}),b=stage('mic_2',sm58);const c=cost(plan([a,b]),{ownership:{[componentKey(part(a))]:1},quotes:quote(b,100)});assert.notEqual(c.rows[0].id,c.rows[1].id);assert.equal(c.rows[0].buy,0);assert.equal(c.rows[1].buy,1);assert.equal(c.selectedTotal,100);
});
test('zero microphones and a stereo line source are not an assumed microphone purchase',()=>{
 const s=stage('direct_1',{model:'My electronic drum module'},{need:'reuse'});const a=stage('line_cables',{model:'My line cable'},{quantity:2,ownedQuantity:1,need:'verify'});const c=cost(plan([s,a]),{ownership:{[componentKey(part(s))]:1,[componentKey(part(a))]:1},quotes:quote(a,15)});assert.deepEqual(c.parts.map(p=>p.role),['direct_1','line_cables']);assert.equal(c.rows[1].buy,1);assert.equal(c.knownSubtotal,15);
});
test('accessory quotes stored only by role in legacy form are not reused as exact model quotes',()=>{
 const s=stage('distribution',{model:'Distribution amp'},{ownedQuantity:0,unitQuote:30,quoteRegion:'CA',need:'verify'});const c=cost(plan([s]));assert.equal(c.rows[0].amount,null);assert.equal(c.unknown.length,1);
});
test('changing accessory model does not inherit quote or ownership from book',()=>{
 const a=stage('distribution',{model:'A'},{ownedQuantity:0,need:'verify'}),b=stage('distribution',{model:'B'},{ownedQuantity:0,need:'verify'});const book=updateCreatingCostBook({},part(a),'CA',{owned:1,amount:30,unitsPerPackage:1});const c=cost(plan([b]),book);assert.equal(c.rows[0].owned,0);assert.equal(c.rows[0].amount,null);
});
test('quote changes region without changing ownership',()=>{
 const s=stage('headphones',{model:'My headphones'},{quantity:2,selectionState:'retained'});const book=updateCreatingCostBook({},part(s),'CA',{owned:1,amount:100,unitsPerPackage:1});const us=cost(plan([s],'US'),book);assert.equal(us.rows[0].owned,1);assert.equal(us.rows[0].amount,null);assert.equal(cost(plan([s]),book).knownSubtotal,100);
});
test('named host with actual reported ownership counts zero purchases, not confirmed fit',()=>{
 const s=stage('recording_host',{model:'My laptop'},{need:'verify',ownedQuantity:1});const c=cost(plan([s]),{ownership:{[componentKey(part(s))]:1}});assert.equal(c.selectedTotal,0);assert.equal(c.fullTotal,null);assert.equal(c.checks.length,1);
});
test('unnamed required host stays missing even if owner flag was checked',()=>{
 const s=stage('recording_host',null,{need:'verify',ownedQuantity:1});assert.equal(cost(plan([s])).missing.length,1);
});
test('power checklist and monitoring path are not retail units',()=>{
 const c=cost(plan([stage('power',{model:'Power'}, {need:'verify',ownedQuantity:0,unitQuote:40}),stage('monitoring_path',null,{need:'verify'}),stage('independent_monitor_mixes',null,{need:'verify'})]));assert.equal(c.rows.length,0);assert.equal(c.checks.length,3);assert.equal(c.selectedTotal,null);
});
test('no monitoring is an explicit resolved check, not a purchase',()=>{
 const c=cost(plan([stage('monitoring_path',null,{need:'included'})]));assert.equal(c.rows.length,0);assert.equal(c.checks.length,0);
});
test('USB included interface requires actual containing component identity',()=>{
 const s=stage('capture',null,{need:'included'});assert.equal(cost(plan([s])).missing.length,1);const resolved=cost(plan([{...s,includedBy:'mic: exact USB microphone'}]));assert.equal(resolved.selectedTotal,0);
});
test('unknown package size remains unknown despite catalogue pair fact',()=>{
 const s=stage('monitors',{model:'Pair',unitsPerRetailPackage:2},{cabinetCount:2,selectionState:'planned'});const c=cost(plan([s]),{quotes:{[quoteKey('CA',part(s))]:{amount:100}}});assert.equal(c.rows[0].amount,null);
});
test('manual source and catalogue ID are different identities',()=>{
 const a=stage('mic',sm58,{selectionState:'planned'}),b=stage('mic',{model:sm58.id},{selectionState:'planned'});assert.notEqual(componentKey(part(a)),componentKey(part(b)));
});
test('unknown or missing stages do not contribute even if stale model exists',()=>{
 const s=stage('mic',sm58,{selectionState:'missing'});assert.equal(cost(plan([s]),{quotes:quote(s,100)}).knownSubtotal,null);
});
test('changing price book does not mutate unrelated entries',()=>{
 const s=stage('mic',sm58,{selectionState:'planned'});const old=updateCreatingCostBook({},part(s),'CA',{amount:100,unitsPerPackage:1});const newer=updateCreatingCostBook(old,part(s),'CA',{amount:120});assert.equal(old.quotes[quoteKey('CA',part(s))].amount,100);assert.equal(newer.quotes[quoteKey('CA',part(s))].amount,120);
});
test('invalid quote and quantity edits do not replace valid entries',()=>{
 const s=stage('mic',sm58,{selectionState:'retained'});const old=updateCreatingCostBook({},part(s),'CA',{owned:1,amount:100,unitsPerPackage:1});const newer=updateCreatingCostBook(old,part(s),'CA',{owned:-1,amount:NaN,unitsPerPackage:0});assert.deepEqual(newer,old);
});
test('clear exact price preserves package and unrelated regions',()=>{
 const s=stage('mic',sm58,{selectionState:'planned'}),p=part(s);let b=updateCreatingCostBook({},p,'CA',{amount:100,unitsPerPackage:1});b=updateCreatingCostBook(b,p,'US',{amount:80,unitsPerPackage:1});b=updateCreatingCostBook(b,p,'CA',{amount:null});assert.equal(cost(plan([s]),b).unknown.length,1);assert.equal(cost(plan([s],'US'),b).selectedTotal,80);
});
test('current proposal documented flag cannot certify entire chain',()=>{
 const s=stage('mic',sm58,{selectionState:'planned'});const c=cost(plan([s]),{quotes:quote(s,100),budget:150});assert.equal(c.selectedTotal,100);assert.equal(c.fullTotal,null);assert.equal(c.budgetStatus,'not_established');
});

test('legacy role-only quantity cannot migrate onto a different model',()=>{
 const s=stage('distribution',{model:'New amp'},{ownedQuantity:1,need:'reuse'});
 const c=cost(plan([s]));assert.equal(c.rows[0].owned,null);assert.equal(c.unknown.length,1);
 const confirmed={...s,ownershipIdentity:componentKey(part(s))};assert.equal(cost(plan([confirmed])).rows[0].owned,1);
});
