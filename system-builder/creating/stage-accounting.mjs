// Adapter for Creating Builder stage descriptors at 95842eb8.
// The accounting engine never turns a planning example into a chosen purchase.
import {calculateCreatingCosts,componentKey,quoteKey} from './cost-accounting.mjs';
const core=new Set(['mic','capture','headphones','monitors','pa']);
const verificationOnly=new Set(['power','monitoring_path','independent_monitor_mixes','desktop_audio','guest_return']);
const states=new Set(['planned','retained','missing','example']);
const text=v=>typeof v==='string'?v.trim():'';
const qty=v=>Number.isSafeInteger(v)&&v>=0&&v<=1024;
export function describeCreatingStages(plan){
 if(!Array.isArray(plan?.stages))throw new TypeError('Creating stages required');
 return plan.stages.map(stage=>{
  const role=stage.key, modelId=text(stage.pick?.id),modelName=text(stage.pick?.model);
  const base={role,title:stage.title,modelId,modelName,variant:text(stage.pick?.variant),verified:false};
  // Routing and power checklists have no physical purchase quantity.
  if(verificationOnly.has(role))return {...base,state:'check',verified:stage.need==='included'&&role==='monitoring_path'};
  if(stage.need==='included'){
   // Only the engine can name the component containing this function.
   // Never infer inclusion from an arbitrary stage title or example model.
   return {...base,state:'included',includedBy:text(stage.includedBy)};
  }
  let state=states.has(stage.selectionState)?stage.selectionState:null;
  if(!state){
   if(!modelId&&!modelName)state='missing';
   else if(core.has(role))state=stage.need==='reuse'?'retained':'example';
   // Individual source slots and user-entered accessories are exact choices,
   // unlike the ranked examples for the aggregate core roles.
   else if(/^mic_\d+$|^direct_\d+$/.test(role)||stage.ownedQuantity!==undefined)state=stage.need==='reuse'||stage.ownedQuantity>0?'retained':'planned';
   else state='missing';
  }
  if(!modelId&&!modelName)state='missing';
  const required=stage.cabinetCount??stage.quantity;
  return {...base,state,required,existingPhysicalQuantity:qty(stage.ownedQuantity)&&stage.ownershipIdentity===componentKey(base)?stage.ownedQuantity:null};
 });
}
export function accountCreatingPlan(plan,{ownership={},quotes={},budget=null}={}){
 const parts=describeCreatingStages(plan),held={...ownership};
 for(const p of parts){
  const key=componentKey(p);
  if(key&&!Object.hasOwn(held,key)&&p.existingPhysicalQuantity!==null&&p.existingPhysicalQuantity!==undefined)held[key]=p.existingPhysicalQuantity;
 }
 // The current engine's proposal.documented is a microphone/input check,
 // NOT a complete-system compatibility assessment. Do not promote it here.
 return {...calculateCreatingCosts(parts,{region:plan.settings?.region,ownership:held,quotes,budget,routeStatus:'unverified'}),parts};
}
export function updateCreatingCostBook(book,part,region,change){
 const id=componentKey(part),key=quoteKey(region,part);
 if(!id||!key||!['planned','retained'].includes(part.state))return book;
 const next={ownership:{...book?.ownership},quotes:{...book?.quotes}};
 if(Object.hasOwn(change,'owned')){
  if(change.owned===null)delete next.ownership[id];
  else if(qty(change.owned))next.ownership[id]=change.owned;
 }
 const current={...next.quotes[key]};
 if(Object.hasOwn(change,'amount')){
  if(change.amount===null)delete current.amount;
  else if(typeof change.amount==='number'&&Number.isFinite(change.amount)&&change.amount>=0&&change.amount<=1e8&&Math.abs(change.amount*100-Math.round(change.amount*100))<=1e-5)current.amount=change.amount;
 }
 if(Object.hasOwn(change,'unitsPerPackage')){
  if(change.unitsPerPackage===null)delete current.unitsPerPackage;
  else if(qty(change.unitsPerPackage)&&change.unitsPerPackage>0)current.unitsPerPackage=change.unitsPerPackage;
 }
 if(Object.keys(current).length)next.quotes[key]=current;else delete next.quotes[key];
 return next;
}
