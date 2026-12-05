/** Non-runtime intake reconciliation. Similar names are not proof of identity. */
export const identityKey=s=>String(s).toLowerCase().normalize('NFKD').replace(/\+/g,'plus').replace(/(\d)\.(?=\d)/g,'$1decimal').replace(/[^a-z0-9]/g,'');
const baseName=s=>String(s).replace(/\([^)]*\)/g,'').trim();
export function reconcileIntake(rows,catalog){
 const index=new Map(),intake=new Map();
 for(const r of catalog.records)for(const name of [r.model,...(r.aliases||[])]){
  const key=identityKey(name);if(!index.has(key))index.set(key,new Set());index.get(key).add(r.id);
 }
 for(const r of rows){const key=identityKey(r.model);if(!intake.has(key))intake.set(key,[]);intake.get(key).push(r.model);}
 return rows.map(r=>{
  const key=identityKey(r.model),exact=[...(index.get(key)||[])],collisions=intake.get(key);
  const possible=catalog.records.filter(x=>[x.model,...(x.aliases||[])].some(n=>identityKey(baseName(n))===identityKey(baseName(r.model)))).map(x=>x.id).filter(id=>!exact.includes(id));
  const disposition=r.reviewStatus||r.disposition,hold=disposition==='hold_incomplete_or_ambiguous';
  return {model:r.model,category:r.category,originalDisposition:disposition,exactMatches:exact,variantReview:possible,intakeCollision:collisions.length>1?collisions:[],
   state:hold?'held':exact.length===1&&collisions.length===1?'existing_identity_review':exact.length>1||possible.length||collisions.length>1?'variant_review':'source_review_pending'};
 });
}
