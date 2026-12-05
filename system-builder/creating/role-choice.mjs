// Separate what the visitor chose from what the Builder can illustrate.
// Candidate ranking is not a substitute for user selection or compatibility.
const name = x => typeof x === 'string' ? x.trim() : '';
const explicit = new Set(['planned','retained','missing','example']);
export function resolveCreatingRole({choice,legacyOwnedId,legacyOwnedName,candidates=[],records=[],acceptsRole=()=>false}={}) {
 const state=choice?.state;
 const suggestions=candidates.filter(r=>r&&name(r.id)&&acceptsRole(r));
 const result=(selectionState,pick,reason)=>({selectionState,pick,reason,alternatives:suggestions.filter(r=>r.id!==pick?.id)});
 if(choice&& !explicit.has(state))return result('missing',null,'Unknown selection state; choose this component again.');
 if(state==='missing')return result('missing',null,'No exact model selected.');
 if(state==='example'||(!choice&&!name(legacyOwnedId)&&!name(legacyOwnedName))) {
  const first=suggestions[0];
  return result(first?'example':'missing',first||null,first?'Illustrative candidate only, not a selected purchase.':'No documented example for this role.');
 }
 const requested=choice?name(choice.id):name(legacyOwnedId);
 const manual=choice?name(choice.name):name(legacyOwnedName);
 const wanted=choice?state:'retained';
 if(requested&&manual)return result('missing',null,'Choose either the exact catalogue model or an unlisted model, not both.');
 if(requested) {
  const r=records.find(x=>x?.id===requested);
  if(!r||!acceptsRole(r))return result('missing',null,'Selected ID is unavailable or belongs to a different equipment role.');
  // Keep an exact selected model even if not in the compatible candidate list.
  // The engine must assess its actual capabilities instead of substituting it.
  return result(wanted,r,suggestions.some(x=>x.id===r.id)?'Exact model selected; check the actual chain.':'Exact selection retained; capability or suitability needs review.');
 }
 if(manual)return result(wanted,{id:null,model:manual.slice(0,110)},'Unlisted model; actual specifications require verification.');
 return result('missing',null,'Select or enter an exact model.');
}
