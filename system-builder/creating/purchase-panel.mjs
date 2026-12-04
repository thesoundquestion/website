import {accountCreatingPlan,updateCreatingCostBook} from './stage-accounting.mjs';
import {componentKey,quoteKey} from './cost-accounting.mjs';
const create=(parent,tag,cls,content)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=content;parent.append(el);return el;};
const owns=(obj,k)=>obj&&Object.hasOwn(obj,k);
const number=(raw)=>raw.trim()===''?null:Number(raw);
const money=(v,c)=>v===null?'Unknown':v.toFixed(2)+' '+(c||'');
/** Mount in the Creating results body; all model/region edits must call render again.
 * onBookChange persists the identity-keyed state via rememberPanel.extra.
 * Do not save raw legacy quote fields as this new book. No automatic price lookup.
 */
export function renderCreatingPurchasePanel(parent,plan,initialBook={},onBookChange=()=>{}){
 const region=plan.settings.region;
 let book={ownership:{...initialBook.ownership},quotes:{...initialBook.quotes}},budgets={...initialBook.budgets},budget=budgets[region]??null;
 const section=create(parent,'section','sb-shopping-summary');section.dataset.creatingPurchasePanel='';
 create(section,'h4','','Your selected parts and purchase costs');
 create(section,'p','sb-help','Confirm how many physical units you own and the price and quantity in each local retail package. A model example is not a selected purchase. Old role-only accessory entries are not automatically carried into a new model.');
 const initial=accountCreatingPlan(plan,{...book,budget});
 const fields=new Map();
 const summary=create(section,'div','sb-build-summary');summary.setAttribute('aria-live','polite');
 const subtotal=create(summary,'p','','');subtotal.dataset.costSubtotal='';
 const selected=create(summary,'p','','');selected.dataset.costSelected='';
 const complete=create(summary,'p','','');complete.dataset.costComplete='';
 const budgetStatus=create(summary,'p','','');budgetStatus.dataset.budgetStatus='';
 const budgetLabel=create(section,'label','sb-field','Maximum spending before taxes and shipping (optional)');
 const budgetInput=create(budgetLabel,'input');budgetInput.type='number';budgetInput.min='0';budgetInput.step='0.01';budgetInput.value=budget??'';
 function commit(){onBookChange({...book,budgets});refresh();}
 budgetInput.addEventListener('input',()=>{budget=budgetInput.validity.valid?number(budgetInput.value):null;if(budget===null)delete budgets[region];else budgets[region]=budget;commit();});
 const issues=create(section,'div','sb-build-alerts');issues.dataset.costIssues='';
 for(const part of initial.parts){
  if(!['retained','planned'].includes(part.state)||!componentKey(part)||!Number.isSafeInteger(part.required)||part.required<1)continue;
  const id=componentKey(part),qk=quoteKey(region,part),row=initial.rows.find(r=>r.id===id);
  const box=create(section,'fieldset','sb-panel');box.dataset.costRole=part.role;
  create(box,'legend','',part.title+' · '+part.modelName);
  create(box,'p','',part.required+' physical unit(s) needed. '+(part.state==='retained'?'Retain the exact selected model.':'This is an explicit planned purchase.'));
  const q=book.quotes[qk]||{};
  const field=(caption,value,step,property)=>{
   const label=create(box,'label','sb-field',caption);const input=create(label,'input');input.type='number';input.min=property==='unitsPerPackage'?'1':'0';input.step=step;input.value=value??'';
   input.addEventListener('input',()=>{
    // An invalid edit must immediately withdraw the previous quote.
    input.setAttribute('aria-invalid',String(!input.validity.valid));
    book=updateCreatingCostBook(book,part,region,{[property]:input.validity.valid?number(input.value):null});
    commit();
   });
   return input;
  };
  const ownField=field('Physical units already owned or included',owns(book.ownership,id)?book.ownership[id]:row?.owned,'1','owned');
  ownField.max='1024';
  const quoteField=field('Local price per package ('+(initial.currency||'unknown currency')+')',q.amount,'0.01','amount');quoteField.max='100000000';
  const packageField=field('Physical units in one priced package',q.unitsPerPackage,'1','unitsPerPackage');packageField.max='1024';
  const line=create(box,'p','sb-build-detail','');line.dataset.costLine='';
  fields.set(id,{line,quoteField,packageField});
 }
 function refresh(){
  const c=accountCreatingPlan(plan,{...book,budget});
  subtotal.textContent='Known selected-parts subtotal: '+money(c.knownSubtotal,c.currency);
  selected.textContent=c.selectedTotal===null?'Selected-parts total incomplete.':'Selected-parts quoted total: '+money(c.selectedTotal,c.currency);
  complete.textContent='Complete compatible-system total not established. Check the actual connections and include tax and shipping separately.';
  budgetStatus.textContent=({not_entered:'No spending limit entered.',known_parts_exceed_budget:'Known purchases already exceed your entered budget.',not_established:'Budget fit is not established.',within_entered_parts_budget:'Selected parts fit the entered parts budget.'})[c.budgetStatus];
  for(const r of c.rows){const entry=fields.get(r.id);if(!entry)continue;entry.line.textContent=r.owned===null?'Enter the physical quantity you already own.':r.buy===0?'No additional units to purchase.':r.packages==null?r.buy+' additional physical unit(s); local package cost unknown.':r.buy+' additional physical unit(s), '+r.packages+' retail package(s): '+money(r.amount,c.currency);}
  issues.replaceChildren();
  if(section.querySelector('input:invalid'))create(issues,'p','','Correct the highlighted quantities or prices before relying on the subtotal. Invalid entries are excluded.');
  const groups=[['Exact parts still to choose',c.missing],['Quantities or local prices still unknown',c.unknown],['Compatibility and connection checks still required',c.checks]];
  for(const [heading,items] of groups){if(!items.length)continue;create(issues,'h5','',heading);const list=create(issues,'ul');for(const issue of items)create(list,'li','',(c.parts.find(p=>p.role===issue.role)?.title||issue.role)+': '+issue.reason);}
 }
 refresh();return section;
}
