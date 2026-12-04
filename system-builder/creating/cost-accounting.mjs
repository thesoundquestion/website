// Pure Creating purchase accounting. Prices and quantities are user-reported,
// not evidence of availability, connector compatibility or equipment quality.
export const CURRENCIES = Object.freeze({CA:'CAD',US:'USD',GB:'GBP',EU:'EUR',AU:'AUD'});
const quantity = n => Number.isSafeInteger(n) && n >= 0 && n <= 1024;
const label = v => typeof v === 'string' ? v.trim() : '';
const selection = new Set(['planned','retained','missing','example','included','check']);
const own = (obj, k) => obj && Object.hasOwn(obj,k) ? obj[k] : undefined;

export function componentKey(part) {
  const role = label(part?.role);
  const id = label(part?.modelId), name = label(part?.modelName);
  if (!role || (!id && !name)) return null;
  // A catalogue ID and a manually entered name must never collide.
  return JSON.stringify([role,id?'catalogue':'manual',id||name,label(part.variant)]);
}
export function quoteKey(region, part) {
  const key = componentKey(part);
  return key && own(CURRENCIES,region) ? JSON.stringify([region,key]) : null;
}
function cents(n) {
  // Limit to sensible nonnegative cent-denominated user prices.
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 1e8) return null;
  const rounded = Math.round(n*100);
  return Math.abs(n*100-rounded) <= 1e-5 ? rounded : null;
}
export function calculateCreatingCosts(parts,{region,ownership={},quotes={},budget=null,routeStatus='unverified'}={}) {
  if (!Array.isArray(parts)) throw new TypeError('A list of required component roles is needed');
  const currency = own(CURRENCIES,region) || null;
  const rows=[], missing=[], unknown=[], checks=[], seen=new Set();
  let knownCents=0, accounted=0;
  const issue = (list,role,reason) => list.push({role,reason});
  for (const p of parts) {
    const role=label(p?.role);
    if (!role || seen.has(role)) {
      issue(missing,role||'(unnamed)','Missing or duplicate role; totals cannot be complete.');
      continue;
    }
    seen.add(role);
    const state = p.state;
    if (!selection.has(state)) {issue(missing,role,'Unknown selection state.');continue;}
    if (state==='included') {
      // Inclusion must be explicit, not inferred from an example or an absent price.
      if (!label(p.includedBy)) {issue(missing,role,'Identify the component that includes this role.');continue;}
      rows.push({role,state,includedBy:p.includedBy,amount:0});accounted++;
      continue;
    }
    if (state==='check') {
      // A power/port/routing checklist is not a purchasable physical unit.
      if (p.verified!==true) issue(checks,role,'Verification still required.');
      continue;
    }
    const id=componentKey(p);
    if (state==='missing'||state==='example'||!id) {issue(missing,role,'Choose an exact component; example or missing is not a purchase.');continue;}
    if (!quantity(p.required)||p.required===0) {issue(missing,role,'Required physical quantity is unknown or invalid.');continue;}
    if (p.verified!==true) issue(checks,role,'Compatibility or practical fit still needs verification.');
    const stored=own(ownership,id);
    // A retained model is not proof that all required physical units are owned.
    // The adapter must supply an explicit quantity for retained components.
    const held=stored!==undefined?stored:state==='planned'?0:null;
    if (!quantity(held)) {issue(unknown,role,'Enter how many physical units are already owned or included.');rows.push({role,id,state,required:p.required,owned:null,buy:null,amount:null});continue;}
    const owned=Math.min(held,p.required), buy=p.required-owned;
    if (!buy) {rows.push({role,id,state,required:p.required,owned,buy,packages:0,amount:0});accounted++;continue;}
    const key=quoteKey(region,p),quote=key?own(quotes,key):null;
    const price=cents(quote?.amount),units=quote?.unitsPerPackage;
    // Even when a factory pair is known, the visitor's quoted listing must
    // identify its selling unit. A per-unit price is not a pair price.
    if (price===null||!quantity(units)||units===0) {
      issue(unknown,role,'Enter a local price and physical units in that exact quoted package.');
      rows.push({role,id,state,required:p.required,owned,buy,packages:null,amount:null});continue;
    }
    const packages=Math.ceil(buy/units),total=packages*price;
    if (!Number.isSafeInteger(total)||!Number.isSafeInteger(knownCents+total)) {issue(unknown,role,'Quoted total is outside safe numeric bounds.');continue;}
    knownCents+=total;accounted++;
    rows.push({role,id,state,required:p.required,owned,buy,unitsPerPackage:units,packages,packagePrice:price/100,amount:total/100});
  }
  if (!parts.length) issue(missing,'system','No required roles supplied.');
  const knownSubtotal=currency&&accounted?knownCents/100:null;
  const selectedTotal=currency&&!missing.length&&!unknown.length&&knownSubtotal!==null?knownSubtotal:null;
  const fullTotal=routeStatus==='documented'&&!checks.length?selectedTotal:null;
  const budgetCents=cents(budget);
  const budgetStatus=budgetCents===null?'not_entered':
    knownSubtotal!==null&&knownCents>budgetCents?'known_parts_exceed_budget':
    fullTotal!==null?'within_entered_parts_budget':'not_established';
  return {region,currency,rows,missing,unknown,checks,knownSubtotal,selectedTotal,fullTotal,budgetStatus};
}
