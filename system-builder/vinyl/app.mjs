import {loadEquipmentCatalog} from '../../equipment/catalog-client.mjs';
import {conditionalVinylPlan,VINYL_DESTINATIONS,vinylRoute,vinylCompareHref,vinylNextSteps,vinylBuildPlan,vinylPassiveSpeakers,vinylSpeakerEndpoint,vinylDestinationOptions,vinylDestination} from './engine.mjs';
import {vinylCostPlan} from './cost-evidence.mjs';
const $=id=>document.getElementById(id);let catalog,baseCatalog;
import {installManual,manualCatalog} from './manual-equipment.mjs';
import {packageCartridge,stageAdvice} from './phono-match.mjs';
const option=(id,label)=>{const o=document.createElement('option');o.value=id;o.textContent=label;return o;};
const link=(url,label)=>{const a=document.createElement('a');a.href=url;a.textContent=label;return a;};
const item=id=>catalog.records.find(r=>r.id===id);
const fields=['deck','cartridge','mode','stage','destination','input','downstream','speaker','speaker-count'];
const guideSystem=new URLSearchParams(location.search).get('system');
function describe(){
 catalog=manualCatalog(baseCatalog);
 const q=selection(),dest=vinylDestination(catalog,q.destinationId);
 $('volume-field').hidden=!dest?.powerOnly;
 $('replacement-field').hidden=!q.cartId||packageCartridge(catalog,q.turntableId)?.id!==q.cartId;
 $('entry-downstream').hidden=dest?.kind!=='preamp'||q.downstreamId!=='manual/downstream';
 const end=vinylSpeakerEndpoint(catalog,selection());$('vinyl-speaker-fields').hidden=!end.active;$('vinyl-owned-speaker').hidden=!end.active;$('downstream-field').hidden=$('destination').value!=='research/source/wiim-ultra';const d=item($('deck').value),s=d?.profiles?.find(p=>p.category==='turntable')?.specifications;$('deck-details').textContent=s?((s.includedCartridge?'Factory cartridge: '+s.includedCartridge+'.':'Check which cartridge is fitted.')+' '+(s.outputModes?.includes('line')&&s.outputModes.includes('phono')?'PHONO and LINE outputs available.':s.builtInPhonoStage===false&&Array.isArray(s.outputModes)&&s.outputModes.includes('phono')?'PHONO output only.':'Check whether the output is PHONO or LINE.')):'';}
function selection(){const value=$('cartridge').value;const volumeControlName=$('volume-model').value.trim();
 return {replacement:$('buy-replacement').checked,volumeControlName,volumeControlId:volumeControlName?'manual/volume':null,turntableId:$('deck').value,cartridge:value,cartId:item(value)?.categories.includes('cartridge')?value:cartId,mode:$('mode').value,stageId:$('stage').value,destinationId:$('destination').value,input:$('input').value,downstreamId:$('downstream').value,speakerId:$('speaker').value,speakerCount:Number($('speaker-count').value)};}
const node=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
const selectedFields={turntableId:'deck',cartridge:'cartridge',mode:'mode',stageId:'stage',destinationId:'destination',input:'input',downstreamId:'downstream',speakerId:'speaker'};
function renderGuidance(q,r,{showOptions=true}={}){
 const g=vinylNextSteps(catalog,q),area=$('vinyl-next');area.replaceChildren();
 const d=VINYL_DESTINATIONS.find(x=>x.id===q.destinationId);
 const deck=item(q.turntableId);
 const flow=$('vinyl-flow');flow.replaceChildren();
 const raw=q.mode==='phono', needs=raw&&q.stageId==='none'&&q.input==='line';
 const endpoint=vinylSpeakerEndpoint(catalog,q);
 const chain=r.chain.length?r.chain:[deck?.model||'Choose record player',...(needs?['Missing: phono preamp']:q.stageId!=='none'?[item(q.stageId)?.model||'Separate phono preamp']:[]),d?.kind==='unknown'?'Choose amplifier or speakers':d?.model||'Choose amplifier or speakers',...(d?.kind==='passive'?['Missing: speaker amplifier']:[])];
 chain.forEach((label,i)=>{if(i)flow.append(node('span','→'));const part=node('span',label);part.className='vinyl-chain-part';flow.append(part);});
 $('vinyl-flow-title').textContent=r.status==='documented_route'?'How to connect it':r.chain.length?'Connection path so far (not fully checked)':'Your selected parts (not a confirmed wiring diagram)';
 $('result').dataset.verdict=r.status;
 if(g.tasks.length){area.append(node('h3','What to check or change'));const ul=node('ul');for(const t of g.tasks)ul.append(node('li',t));area.append(ul);}
 if(showOptions&&g.options.length){
 area.append(node('h3','Ways to make it work'),node('p','These are documented connection options, not a ranking of sound or price. We show options that need no extra equipment first.'));
 for(const [i,o] of g.options.entries()){
 const card=node('div');card.className='sb-pathway';card.append(node('h4',o.buys?'Option '+(i+1)+': change or add equipment':'Option '+(i+1)+': no new equipment needed'));
 const ul=node('ul');for(const c of o.changes)ul.append(node('li',c));card.append(ul,node('p',o.chain.join(' → ')));
 const button=node('button','Use this setup');button.type='button';button.className='button button-secondary';button.addEventListener('click',()=>{
 for(const [key,id] of Object.entries(selectedFields)){if(o.selection[key]!==undefined&&$(id).value!==o.selection[key]){$(id).value=o.selection[key];const owned=document.querySelector('[data-owned="'+key+'"]');if(owned)owned.checked=false;}}
 describe();render();$('verdict').focus();
 });card.append(button);area.append(card);
 }
 }
 if(r.status==='documented_route'){area.append(node('h3','What you still need'),node('p',d?.kind==='amplifier'||(d?.kind==='preamp'&&VINYL_DESTINATIONS.find(x=>x.id===q.downstreamId)?.kind==='amplifier')?(endpoint.speaker?'Selected '+endpoint.label+'. Check its amplifier load and speaker cable.':'Choose the exact passive speakers above and check their amplifier compatibility and speaker cable.'):'The selected powered speakers already contain an amplifier. Check the cables and manufacturer setup instructions before connecting.'));if(endpoint.amp&&endpoint.speaker)area.append(link('/system-check/?'+new URLSearchParams({amp:endpoint.amp.model,speaker:endpoint.speaker.model}).toString(),'Check these exact speakers and amplifier'));else if(d?.kind==='amplifier'||d?.kind==='preamp')area.append(link('/system-builder/','Check amplifier and speaker options'));}
}
import {rememberPanel} from '../remember-panel.mjs';
let cartId='',memory;
function conditionalResults(plan,q){
 $('result').hidden=false;
 $('result').dataset.verdict=plan.blocked?'blocked':'conditional';
 $('verdict').textContent=plan.blocked?'Change this connection':'A possible setup to check';
 $('message').textContent=plan.message;
 $('vinyl-flow-title').textContent=plan.blocked?'Check before connecting':'Proposed path once the parts are confirmed';
 $('vinyl-flow').textContent=plan.chain.join(' → ');
 for(const id of ['vinyl-next','notes','compare-links','evidence','vinyl-cost','vinyl-assumptions'])$(id).replaceChildren();
 const box=$('vinyl-assumptions');
 for(const step of plan.steps)box.append(node('p',step));
 function picker(id,title,rows,value,apply){
   if(!rows?.length)return;
   const label=node('label',title),select=node('select');
   select.id=id;label.htmlFor=id;label.className='sb-field';
   select.append(option('','Choose a model…'));
   for(const row of rows)select.append(option(row.id,row.model));
   select.value=value||'';
   select.addEventListener('change',()=>{apply(select.value);describe();render();$('verdict').focus();});
   label.append(select);box.append(label);
 }
 picker('vinyl-cart-choice','Cartridge models to check for physical fit',plan.carts,q.cartId,id=>{cartId=id;if(id)$('cartridge').value=id;$('buy-replacement').checked=false;const owned=document.querySelector('[data-owned="cartId"]');if(owned)owned.checked=false;});
 picker('vinyl-stage-choice','Choose a compatible-type phono preamp to investigate',plan.stages,'',id=>{
   $('stage').value=id||'none';
   const owned=document.querySelector('[data-owned="stageId"]');if(owned)owned.checked=false;
 });
 for(const id of [q.turntableId,q.cartId,q.stageId,q.destinationId,vinylDestination(catalog,q.destinationId)?.kind==='preamp'?q.downstreamId:null,vinylSpeakerEndpoint(catalog,q).speaker?.id]){
   const row=item(id);if(!row)continue;
   const href=vinylCompareHref(catalog,id,row.categories[0]);
   if(href)$('compare-links').append(link(href,'Compare '+row.model),node('br'));
   const source=row.evidence?.[0]?.url;if(source?.startsWith('https://'))$('evidence').append(link(source,row.model+' source documentation'),node('br'));
 }
 const end=vinylSpeakerEndpoint(catalog,q);
 if(!plan.blocked&&end.amp&&end.speaker){
   if(end.speaker.manual||end.amp.id.startsWith('manual/'))box.append(link('/system-check/','Enter the unlisted amplifier and speaker specifications in System Check'));
   else box.append(link('/system-check/?'+new URLSearchParams({amp:end.amp.model,speaker:end.speaker.model}),'Check these exact speakers and amplifier'));
 }
 if($('vinyl-region').value){
   const owned=[...document.querySelectorAll('[data-owned]:checked')].map(el=>q[el.dataset.owned]).filter(Boolean);
   const price=vinylCostPlan(catalog,q,{status:'conditional'},{region:$('vinyl-region').value,owned,budget:$('vinyl-budget').value===''?null:Number($('vinyl-budget').value)});
   const area=$('vinyl-cost');area.append(node('h3','Selected component cost references (incomplete setup)'));
   for(const row of price.parts)area.append(node('p',row.model+(row.quantity>1?' × '+row.quantity:'')+' · '+(row.included?'Included with the record player':row.owned?'Already owned':row.amount===null?'Local price not verified':new Intl.NumberFormat('en-CA',{style:'currency',currency:price.currency}).format(row.amount))));
   if(price.knownSubtotal!==null)area.append(node('p','Known equipment subtotal: '+new Intl.NumberFormat('en-CA',{style:'currency',currency:price.currency}).format(price.knownSubtotal)));
   area.append(node('p',(price.budgetStatus==='known_parts_exceed_budget'?'Known parts alone exceed the entered budget. ':'Full budget fit is not established. ')+price.missing.join('; ')));
 }
}
function explainStage(q){
 const stage=item(q.stageId);
 const cart=item(q.cartId)||(['unknown','factory'].includes(q.cartridge)?packageCartridge(catalog,q.turntableId):null);
 if(!stage||!cart||q.mode==='line')return;
 const box=node('details');box.id='phono-settings';
 box.append(node('summary','Gain and loading for '+cart.model+' with '+stage.model));
 if(!q.cartId)box.append(node('p','This assumes the listed factory cartridge is still fitted.'));
 for(const line of stageAdvice(cart,stage,$('cable-pf').valueAsNumber))box.append(node('p',line));
 $('vinyl-assumptions').append(box);
}
function render(){describe();memory?.save();const chosen=selection();
 const alternative=conditionalVinylPlan(catalog,chosen);
 if(alternative){conditionalResults(alternative,chosen);if(!alternative.blocked)explainStage(chosen);return;}
 const actual=vinylRoute(catalog,chosen);
 const auto=chosen.mode==='unknown'||chosen.input==='unknown'||chosen.cartridge==='unknown';
 const plan=vinylBuildPlan(catalog,chosen);
 const explicitBlock=actual.status==='blocked'&&((chosen.mode==='line'&&(chosen.input==='phono_mm'||chosen.stageId!=='none'))||(chosen.input==='phono_mm'&&chosen.stageId!=='none'));
 const proposed=!explicitBlock&&auto&&plan.status==='proposed';
 const pending=!explicitBlock&&plan.status==='needs_component'&&(auto||actual.status!=='documented_route');
 const q=proposed||pending?plan.selection:chosen,r=proposed||pending?plan.route:actual;
 const box=$('vinyl-assumptions');box.replaceChildren();
 if(pending){
 $('verdict').textContent='Your setup needs one more component';
 $('message').textContent=plan.message;
 box.append(node('p','Standard cartridge: '+plan.cartridge+'. Confirm the actual fitted cartridge if the record player is used or modified.'));
 const label=node('label','Choose a '+plan.required.role);label.className='sb-field';label.htmlFor='vinyl-required-component';
 const select=node('select');select.id='vinyl-required-component';select.append(option('','Select a model…'));
 for(const choice of plan.required.choices)select.append(option(choice.id,choice.model));
 select.value='';
 select.addEventListener('change',()=>{if(!select.value)return;const field=selectedFields[plan.required.key];$(field).value=select.value;const owned=document.querySelector('[data-owned="'+plan.required.key+'"]');if(owned)owned.checked=false;describe();render();$('verdict').focus();});
 label.append(select);box.append(label,node('p','These options have documented signal connections for this proposed setup. They are not ranked by price or sound. Check cartridge loading, actual model configuration and local price before buying.'));
 }else if(proposed){
 $('verdict').textContent='Your proposed vinyl setup';
 $('message').textContent='Here is a documented way to put your selected equipment together, using the standard cartridge. This is a proposed setup, not a check of an unknown installed cartridge.';
 box.append(node('p','Standard cartridge: '+plan.cartridge+'. '+(plan.assumedCartridge?'If this is a used record player or the cartridge has been changed, confirm which one is fitted before connecting.':'No replacement cartridge is needed for the standard configuration.')));
 const d=VINYL_DESTINATIONS.find(x=>x.id===q.destinationId);
 box.append(node('p',q.stageId!=='none'?'Separate phono preamp to use: '+item(q.stageId).model+'.':q.input==='phono_mm'?'No separate phono preamp required: '+d.model+' already has one built in.':'No separate phono preamp required: the record player has one built in.'));
 const steps=node('ol');for(const step of [q.mode==='phono'?'Use the record player’s PHONO output.':'Set the record player to LINE so its built-in phono preamp prepares the signal.',...(q.stageId!=='none'?['Connect to '+item(q.stageId).model+' and use its MM setting.']:[]),'Use the sockets marked '+(q.input==='phono_mm'?'PHONO':'LINE, AUX or CD')+' on '+d.model+'.',...(d.kind==='preamp'?['Connect the WiiM Ultra LINE OUT to the indicated downstream device.']:[]),'Switch equipment off before connecting and follow the manuals; start playback with the volume low.'])steps.append(node('li',step));
 box.append(node('h3','How to put it together'),steps);
 }else{
 $('verdict').textContent={documented_route:'These connections can work',blocked:'This setup needs a change',conditional:auto?'Your setup needs a few details':'Not enough information yet'}[r.status];
 $('message').textContent=!explicitBlock&&auto&&plan.status!=='proposed'?plan.message:r.message;
 }
 renderGuidance(q,r,{showOptions:!pending});
 if(pending){$('result').dataset.verdict='needs_component';$('vinyl-flow-title').textContent='Proposed connection path (choose the missing component)';}
 if(proposed){$('result').dataset.verdict='proposed';$('vinyl-flow-title').textContent='Suggested connection path (standard cartridge)';}
$('notes').replaceChildren(...r.notes.map(n=>{const li=document.createElement('li');li.textContent=n;return li;}));
 const ids=[q.turntableId,q.stageId,vinylSpeakerEndpoint(catalog,q).speaker?.id];const d=item(q.turntableId)?.profiles?.find(p=>p.category==='turntable')?.specifications;
 if(d&&typeof d.includedCartridge==='string'&&d.includedCartridge&&q.cartridge==='factory'){const cart=catalog.records.find(r=>r.categories.includes('cartridge')&&r.model.endsWith(d.includedCartridge.replace(' integral','')));if(cart)ids.push(cart.id);}
 const comparisons=$('compare-links');comparisons.replaceChildren();const ev=$('evidence');ev.replaceChildren();for(const id of ids){const r=item(id);if(!r)continue;const href=vinylCompareHref(catalog,id,r.categories[0]);if(href){const p=document.createElement('p');p.append(link(href,'Compare '+r.model+' with another model'));comparisons.append(p);}const source=r.evidence?.[0]?.url;if(source?.startsWith('https://')){const p=document.createElement('p');p.append(link(source,r.model+' source documentation'));ev.append(p);}}
 const dest=VINYL_DESTINATIONS.find(x=>x.id===q.destinationId);if(dest?.source){const p=document.createElement('p');p.append(link(dest.source,dest.model+' documentation'));if(dest.phonoSource)p.append(' · ',link(dest.phonoSource,'additional connection instructions'));ev.append(p);}
 const downstream=dest?.kind==='preamp'?VINYL_DESTINATIONS.find(x=>x.id===q.downstreamId):null;
 if(downstream?.source){const p=document.createElement('p');p.append(link(downstream.source,downstream.model+' documentation'));ev.append(p);}
 if(!pending&&r.status!=='blocked')explainStage(q);
 const costBox=$('vinyl-cost');costBox.replaceChildren();
 const owned=Array.from(document.querySelectorAll('[data-owned]:checked')).map(el=>q[el.dataset.owned]).filter(Boolean);
 const rawBudget=$('vinyl-budget').value;const cost=vinylCostPlan(catalog,q,r,{region:$('vinyl-region').value,owned,budget:rawBudget===''?null:Number(rawBudget)});
 if(cost.status==='partial'){
 const h=document.createElement('h3');h.textContent=proposed?'Dated purchasing references for the proposed setup':'Dated purchasing references';costBox.append(h);
 const fmt=n=>new Intl.NumberFormat('en-CA',{style:'currency',currency:cost.currency}).format(n)+' '+cost.currency;
 for(const row of cost.parts){const p=document.createElement('p');p.textContent=row.model+' · '+(row.owned?'Already owned (no new equipment cost)':row.amount===null?'Local price not verified':fmt(row.amount));if(row.observation&&!row.owned)p.append(' · ',link(row.observation.url,row.observation.seller+' · '+row.observation.checkedOn+' · '+row.observation.package));costBox.append(p);}
 const total=document.createElement('p');total.id='vinyl-known-subtotal';total.textContent=cost.knownSubtotal===null?'No local numeric subtotal available':'Known equipment subtotal: '+fmt(cost.knownSubtotal);costBox.append(total);
 const n=document.createElement('p');n.textContent='Not a complete installed cost. '+cost.missing.join('; ')+'. '+(cost.budgetStatus==='known_parts_exceed_budget'?'Known parts alone exceed the entered budget.':'Full budget fit is not established.');costBox.append(n);
 }else if($('vinyl-region').value){const n=document.createElement('p');n.textContent=pending?'Choose the required component before estimating the cost. No product has been selected for you.':'Choose a setup with confirmed connection types before checking the price.';costBox.append(n);}
 $('result').hidden=false;}
async function init(){try{catalog=await loadEquipmentCatalog();for(const r of vinylPassiveSpeakers(catalog).sort((a,b)=>a.model.localeCompare(b.model)))$('speaker').append(option(r.id,r.model));for(const r of catalog.records.filter(x=>x.categories.includes('cartridge')).sort((a,b)=>a.model.localeCompare(b.model)))$('vinyl-cartridge-models').append(option(r.id,r.model));for(const [id,category] of [['deck','turntable'],['stage','phono_preamp']])for(const r of catalog.records.filter(x=>x.categories.includes(category)))$(id).append(option(r.id,r.model));for(const d of vinylDestinationOptions(catalog).sort((a,b)=>Number(b.kind===(guideSystem==='powered'?'powered':['passive','receiver'].includes(guideSystem)?'amplifier':'unknown'))-Number(a.kind===(guideSystem==='powered'?'powered':['passive','receiver'].includes(guideSystem)?'amplifier':'unknown'))))if(d.kind==='unknown'||d.kind==='passive'||item(d.id))$('destination').append(option(d.id,d.model+(d.conditional?' · check inputs':'')));$('destination').value='unknown';for(const d of vinylDestinationOptions(catalog))if(d.kind==='passive'||(['powered','amplifier'].includes(d.kind)&&item(d.id)))$('downstream').append(option(d.id,d.model+(d.conditional?' · check inputs':'')));baseCatalog=catalog;installManual();
const p=new URLSearchParams(location.search);for(const id of fields){const v=p.get(id);if(v&&Array.from($(id).options).some(o=>o.value===v))$(id).value=v;}if(['cartridge','mode','stage','input'].some(id=>p.has(id)))$('vinyl-advanced').open=true;memory=rememberPanel($('vinyl-form'),'vinyl',{extra:()=>({cartId,advanced:$('vinyl-advanced').open,region:$('vinyl-region').value,budget:$('vinyl-budget').value,owned:[...document.querySelectorAll('[data-owned]:checked')].map(x=>x.dataset.owned)})});
memory.restore();catalog=manualCatalog(baseCatalog);
const previous=memory.saved?.extra;
if(previous){
 cartId=item(previous.cartId)?.categories.includes('cartridge')?previous.cartId:'';
 $('vinyl-advanced').open=!!previous.advanced;
 $('vinyl-region').value=previous.region||'';
 $('vinyl-budget').value=previous.budget||'';
 for(const x of document.querySelectorAll('[data-owned]'))x.checked=previous.owned?.includes(x.dataset.owned)&&!!selection()[x.dataset.owned];
}
describe();$('check').disabled=false;if($('deck').value)render();$('status').textContent=guideSystem==='powered'?'You chose powered speakers. Confirm the exact receiving model and input.':['receiver','passive'].includes(guideSystem)?'You chose a receiver or passive speaker system. Confirm the exact amplifier and input.':'Select your equipment and check the signal path.';}catch{$('status').textContent='Equipment catalogue unavailable. No connection verdict can be shown.';}}
$('vinyl-form').addEventListener('submit',e=>{e.preventDefault();if(catalog){render();$('verdict').focus();}});for(const id of fields)$(id).addEventListener('change',()=>{if(catalog){if(id==='deck'||id==='cartridge')$('buy-replacement').checked=false;if(id==='cartridge'){cartId='';const ownedCart=document.querySelector('[data-owned="cartId"]');if(ownedCart)ownedCart.checked=false;}const key=Object.keys(selectedFields).find(k=>selectedFields[k]===id);const owned=document.querySelector('[data-owned="'+key+'"]');if(owned)owned.checked=false;describe();render();}});for(const el of document.querySelectorAll('#vinyl-region,#vinyl-budget,[data-owned]'))el.addEventListener('change',()=>{if(catalog&&$('deck').value)render();});
$('vinyl-form').addEventListener('input',event=>{
 const id=event.target.id;
 if(!baseCatalog||!id.match(/^(manual-|volume-model|cable-pf|buy-replacement|vinyl-budget)/))return;
 if(id.endsWith('-name')||id==='volume-model'){
  const key=id==='volume-model'?'volumeControlId':id==='manual-cartridge-name'?'cartId':Object.keys(selectedFields).find(k=>selectedFields[k]===id.split('-')[1]);
  const owned=document.querySelector('[data-owned="'+key+'"]');if(owned)owned.checked=false;
 }
 render();
});
init();
