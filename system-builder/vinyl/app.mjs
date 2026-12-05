import {loadEquipmentCatalog} from '../../equipment/catalog-client.mjs';
import {conditionalVinylPlan,isVinylPhonoInput,VINYL_DESTINATIONS,vinylRoute,vinylCompareHref,vinylNextSteps,vinylBuildPlan,vinylPassiveSpeakers,vinylSpeakerEndpoint,vinylDestinationOptions,vinylDestination} from './engine.mjs';
import {vinylConnections,vinylMountingEvidence} from './connections.mjs';
import {vinylCostPlan,VINYL_CURRENCIES} from './cost-evidence.mjs';
const $=id=>document.getElementById(id);let catalog,baseCatalog;
import {installManual,manualCatalog} from './manual-equipment.mjs';
import {integratedPhono,packageCartridge,stageAdvice,vinylPackageVariants} from './phono-match.mjs';
const option=(id,label)=>{const o=document.createElement('option');o.value=id;o.textContent=label;return o;};
const link=(url,label)=>{const a=document.createElement('a');a.href=url;a.textContent=label;return a;};
const item=id=>catalog.records.find(r=>r.id===id);
const fields=['deck','cartridge','mode','stage','destination','input','downstream','speaker','speaker-count','powered-count'];
const controllerId='research/source/wiim-ultra';
let quotes={},onHand={},priceEditorSignature='';
const guideSystem=new URLSearchParams(location.search).get('system');
function describe(){
 catalog=manualCatalog(baseCatalog);
 const deckId=$('deck').value;
 const variants=vinylPackageVariants(deckId),field=$('vinyl-package');
 if(field.dataset.deck!==deckId){
  const previous=field.value;
  field.replaceChildren(option('','Check the exact package'),...variants.map(v=>option(v.model,v.label)));
  if(variants.some(v=>v.model===previous))field.value=previous;
  field.dataset.deck=deckId;
 }
 $('vinyl-package-field').hidden=!variants.length;
 const q=selection(),dest=vinylDestination(catalog,q.destinationId);
 $('volume-field').hidden=!dest?.powerOnly;
 const final=dest?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):dest;
 $('vinyl-powered-quantity').hidden=final?.kind!=='powered'||final.stereoPackage===true;
 $('volume-manual').hidden=$('volume-choice').value!=='manual/volume';
 $('replacement-field').hidden=!q.cartId||packageCartridge(catalog,q.turntableId,q.packageVariant)?.id!==q.cartId;
 $('entry-downstream').hidden=dest?.kind!=='preamp'||q.downstreamId!=='manual/downstream';
 const end=vinylSpeakerEndpoint(catalog,selection());$('vinyl-speaker-fields').hidden=!end.active;$('vinyl-owned-speaker').hidden=!end.active;$('downstream-field').hidden=$('destination').value!=='research/source/wiim-ultra';const d=item($('deck').value),s=d?.profiles?.find(p=>p.category==='turntable')?.specifications;$('deck-details').textContent=s?((variants.length?'Select the exact factory package above.':s.includedCartridge?'Factory cartridge: '+s.includedCartridge+'.':'Check which cartridge is fitted.')+' '+(s.outputModes?.includes('line')&&s.outputModes.includes('phono')?'PHONO and LINE outputs available.':s.builtInPhonoStage===false&&Array.isArray(s.outputModes)&&s.outputModes.includes('phono')?'PHONO output only.':'Check whether the output is PHONO or LINE.')):'';}
function selection(){
 const value=$('cartridge').value,controller=$('volume-choice').value;
 const volumeControlName=controller===controllerId?'WiiM Ultra':controller==='manual/volume'?$('volume-model').value.trim():'';
 return {deckUsed:$('vinyl-deck-used').checked,replacement:$('buy-replacement').checked,packageVariant:$('vinyl-package').value,volumeControlName,
  volumeControlId:volumeControlName?controller:null,volumeControlKind:controller===controllerId?'variable':$('volume-kind').value,
  turntableId:$('deck').value,cartridge:value,cartId:item(value)?.categories.includes('cartridge')?value:'',
  mode:$('mode').value,stageId:$('stage').value,destinationId:$('destination').value,input:$('input').value,
  downstreamId:$('downstream').value,poweredCount:Number($('powered-count').value),speakerId:$('speaker').value,speakerCount:Number($('speaker-count').value)};
}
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
 if(showOptions&&g.options.some(o=>o.buys===0)){
 area.append(node('h3','Ways to make it work'),node('p','These are documented connection options, not a ranking of sound or price. We show options that need no extra equipment first.'));
 for(const [i,o] of g.options.filter(o=>o.buys===0).entries()){
 const card=node('div');card.className='sb-pathway';card.append(node('h4',o.buys?'Option '+(i+1)+': change or add equipment':'Option '+(i+1)+': no new equipment needed'));
 const ul=node('ul');for(const c of o.changes)ul.append(node('li',c));card.append(ul,node('p',o.chain.join(' → ')));
 const button=node('button','Use this setup');button.type='button';button.className='button button-secondary';button.addEventListener('click',()=>{
 for(const [key,id] of Object.entries(selectedFields)){if(o.selection[key]!==undefined&&$(id).value!==o.selection[key]){$(id).value=o.selection[key];const owned=document.querySelector('[data-owned="'+key+'"]');if(owned)owned.checked=false;}}
 describe();render();$('verdict').focus();
 });card.append(button);area.append(card);
 }
 }
 if(r.status==='documented_route'){area.append(node('h3','What you still need'),node('p',d?.kind==='amplifier'||(d?.kind==='preamp'&&VINYL_DESTINATIONS.find(x=>x.id===q.downstreamId)?.kind==='amplifier')?(endpoint.speaker?'Selected '+endpoint.label+'. Check its amplifier load and speaker cable.':'Choose the exact passive speakers above and check their amplifier compatibility and speaker cable.'):'The selected powered speakers already contain an amplifier. Check the cables and manufacturer setup instructions before connecting.'));if(endpoint.amp&&endpoint.speaker)appendSystemCheck(area,q);else if(d?.kind==='amplifier'||d?.kind==='preamp')area.append(link('/system-builder/','Check amplifier and speaker options'));}
}
import {rememberPanel} from '../remember-panel.mjs';
let memory;
function chooseComponent(id,value){
 $(id).value=value;
 if(id==='stage')$('vinyl-advanced').open=true;
 const key=id==='cartridge'?'cartId':Object.keys(selectedFields).find(k=>selectedFields[k]===id);
 const owned=document.querySelector('[data-owned="'+key+'"]');
 if(owned)owned.checked=false;
 describe();render();$('verdict').focus();
}
function conditionalResults(plan,q){
 $('result').hidden=false;
 $('result').dataset.verdict=plan.blocked?'blocked':'conditional';
 $('verdict').textContent=plan.blocked?'Change this connection':'A possible setup to check';
 $('message').textContent=plan.message;
 $('vinyl-flow-title').textContent=plan.blocked?'Check before connecting':'Proposed path once the parts are confirmed';
 $('vinyl-flow').textContent=plan.chain.join(' → ');
 for(const id of ['vinyl-next','notes','compare-links','evidence','vinyl-cost','vinyl-assumptions'])$(id).replaceChildren();
 const box=$('vinyl-assumptions');
 const edits=node('div');
 if(!plan.blocked)appendConnections(edits,q,plan.connection,'Connections to check');
 box.append(edits);
 for(const step of plan.steps)box.append(node('p',step));
 function picker(id,title,rows,value,apply){
   if(!rows?.length)return;
   const label=node('label',title),select=node('select');
   select.id=id;label.htmlFor=id;label.className='sb-field';
   select.append(option('','Choose a model…'));
   for(const row of rows)select.append(option(row.id,row.model));
   select.value=value||'';
   select.addEventListener('change',()=>apply(select.value));
   label.append(select);box.append(label);
 }
 const manual=(id,rows,label)=>rows?.length?[...rows,{id:'manual/'+id,model:label}]:rows;
 picker('vinyl-cart-choice','Choose a cartridge to check for physical fit',manual('cartridge',plan.carts,'Enter an unlisted cartridge'),q.cartId,id=>{
   if(id){$('buy-replacement').checked=q.cartridge==='absent';chooseComponent('cartridge',id);}
 });
 picker('vinyl-stage-choice','Choose a phono preamp for this cartridge type',manual('stage',plan.stages,'Enter an unlisted phono preamp'),'',id=>{if(id)chooseComponent('stage',id);});
 picker('vinyl-destination-choice','Choose the receiving amplifier or powered speakers',manual('destination',plan.destinations,'Enter an unlisted amplifier or powered speakers'),'',id=>{
  if(id)chooseComponent('destination',id);
 });
 picker('vinyl-downstream-choice','Choose what connects after the WiiM Ultra',manual('downstream',plan.downstreamChoices,'Enter an unlisted amplifier or powered speakers'),'',id=>{
  if(id)chooseComponent('downstream',id);
 });
 picker('vinyl-speaker-choice','Choose passive speakers for this amplifier',manual('speaker',plan.speakerChoices,'Enter unlisted passive speakers'),'',id=>{
  if(id)chooseComponent('speaker',id);
 });
 for(const id of [q.turntableId,q.cartId,q.stageId,q.destinationId,vinylDestination(catalog,q.destinationId)?.kind==='preamp'?q.downstreamId:null,vinylSpeakerEndpoint(catalog,q).speaker?.id]){
   const row=item(id);if(!row)continue;
   const href=vinylCompareHref(catalog,id,row.categories[0]);
   if(href)$('compare-links').append(link(href,'Compare '+row.model),node('br'));
   const source=row.evidence?.[0]?.url;if(source?.startsWith('https://'))$('evidence').append(link(source,row.model+' source documentation'),node('br'));
 }
 if(!plan.blocked)appendSystemCheck(box,q);
 const pricedSelection=plan.connection?.line?{...q,mode:'line'}:q;
 showCosts(pricedSelection,{status:plan.blocked?'blocked':'conditional',selectionComplete:plan.missing?.length===0});
}
function appendConnections(box,q,connection,title='How to connect the selected parts'){
 if(!connection)return;
 const steps=vinylConnections(catalog,q,connection);
 if(steps.length){
  const list=node('ol');for(const step of steps)list.append(node('li',step));
  box.append(node('h3',title),list);
 }
 const mounting=vinylMountingEvidence(q);
 if(mounting){
  const details=node('details');
  details.append(node('summary','Cartridge mounting and alignment'),node('p',mounting.text));
  for(const source of mounting.sources)details.append(link(source.url,source.label),node('br'));
  box.append(details);
 }
}
function appendSystemCheck(box,q){
 const end=vinylSpeakerEndpoint(catalog,q);
 if(!end.amp||!end.speaker||end.blocked)return;
 const manualAmp=end.amp.id.startsWith('manual/'),manualSpeaker=end.speaker.manual;
 const params=new URLSearchParams({from:'vinyl'});
 if(!manualAmp)params.set('amp',end.amp.model);
 if(!manualSpeaker)params.set('speaker',end.speaker.model);
 const a=link('/system-check/?'+params,'Check these exact speakers and amplifier');
 a.addEventListener('click',()=>{
  try{
   sessionStorage.setItem('tsq-vinyl-check',JSON.stringify({
    amp:manualAmp?end.amp.model:null,speaker:manualSpeaker?end.speaker.model:null,count:end.count,
    load:manualSpeaker?end.speaker.profiles[0].specifications.speakerNominalImpedanceOhms:null
   }));
  }catch{}
 });
 box.append(a);
}
function showCosts(q,route){
 const area=$('vinyl-cost'),editor=$('vinyl-price-entry');
 area.replaceChildren();
 const region=$('vinyl-region').value;
 const owned=[...document.querySelectorAll('[data-owned]:checked')].map(el=>q[el.dataset.owned]).filter(Boolean);
 const rawBudget=$('vinyl-budget').value;
 const cost=vinylCostPlan(catalog,q,route,{region,owned,quotes,onHand,budget:rawBudget===''?null:Number(rawBudget)});
 const signature=JSON.stringify(cost.parts.map(r=>[r.key,r.quantity,r.included,r.buyQuantity===0&&r.enteredOwnership===undefined]));
 if(priceEditorSignature!==signature){
  priceEditorSignature=signature;
  const wasOpen=editor.querySelector('details')?.open;
  editor.replaceChildren();
  if(region&&cost.parts.length){
   const details=node('details');details.open=wasOpen===true;
   details.append(node('summary','Enter prices and accessory ownership in '+VINYL_CURRENCIES[region]));
   for(const row of cost.parts.filter(r=>!r.included)){
    const group=node('fieldset');group.append(node('legend',row.model));
    if(row.help)group.append(node('p',row.help));
    const input=(key,label,min,max,step)=>{
     const field=node('label',label),control=node('input');
     field.className='sb-field';control.type='number';control.min=min;control.step=step;
     if(max!==null)control.max=max;
     control.value=(key==='ownedQuantity'?row.enteredOwnership:row.quote[key])??'';
     control.addEventListener('input',()=>{
      const value=control.valueAsNumber;
      const valid=Number.isFinite(value)&&control.validity.valid;
      if(key==='ownedQuantity'){
       if(valid)onHand[row.ownershipKey]=value;else delete onHand[row.ownershipKey];
      }else{
       const entry=quotes[row.key]??={};
       if(valid)entry[key]=value;else delete entry[key];
      }
      render();
     });
     field.append(control);group.append(field);
    };
    if(row.accessory||row.quantity>1)input('ownedQuantity','Quantity already on hand (of '+row.quantity+')',0,row.quantity,1);
    input('amount','Your quote ('+cost.currency+')',0,100000000,'0.01');
    if(row.quantity>1)input('units','Items covered by this quote (blank means one)',1,row.quantity,1);
    details.append(group);
   }
   editor.append(details);
  }
 }
 if(!region||!cost.parts.length)return;
 const fmt=n=>new Intl.NumberFormat('en',{style:'currency',currency:cost.currency,currencyDisplay:'code'}).format(n);
 area.append(node('h3','Cost of selected parts'));
 for(const row of cost.parts){
  const label=row.included?(row.role==='cartridge'?'Included with the record player':'Included in the equipment package'):row.owned?'Already owned':
    row.amount===null?'Local price not verified':fmt(row.amount)+(typeof row.quote.amount==='number'?' (your quote)':'');
  const p=node('p',row.model+(row.quantity>1?' × '+row.quantity:'')+' · '+label+
    (row.ownedQuantity>0&&!row.owned?' · '+row.ownedQuantity+' already owned':''));
  if(row.observation)p.append(' · ',link(row.observation.url,row.observation.seller+' · '+row.observation.checkedOn));
  area.append(p);
 }
 const total=node('p',cost.fullTotal!==null?'Equipment and setup subtotal: '+fmt(cost.fullTotal)+'. Taxes and delivery may add to this.':
   cost.selectedTotal!==null?'Selected parts and setup subtotal: '+fmt(cost.selectedTotal)+'. Check the setup conditions and any tax or delivery before buying.':
   cost.knownSubtotal===null?'No local numeric subtotal available':'Known equipment subtotal: '+fmt(cost.knownSubtotal));
 total.id='vinyl-known-subtotal';area.append(total);
 if(cost.missing.length){const ul=node('ul');for(const missing of cost.missing)ul.append(node('li',missing));area.append(ul);}
 area.append(node('p',cost.budgetStatus==='known_parts_exceed_budget'?'Known parts alone exceed the entered budget.':
   cost.budgetStatus==='within_entered_budget'?'These parts fit the entered budget before any applicable tax and delivery.':
   cost.fullTotal===null?'Full budget fit is not established.':''));
}
function explainStage(q,connection){
 const dest=vinylDestination(catalog,q.destinationId);
 const input=connection?.integrated||(isVinylPhonoInput(q.input)?q.input:null);
 const external=item(q.stageId),builtIn=q.mode!=='line'&&input&&integratedPhono(dest,input);
 const stage=external||builtIn;
 const cart=item(q.cartId)||(['unknown','factory'].includes(q.cartridge)?packageCartridge(catalog,q.turntableId,q.packageVariant):null);
 if(!stage||!cart||q.mode==='line')return;
 const box=node('details');box.id='phono-settings';
 box.append(node('summary','Gain and loading for '+cart.model+' with '+stage.model));
 if(!q.cartId&&q.cartridge!=='factory')box.append(node('p','This assumes the listed factory cartridge is still fitted.'));
 for(const line of stageAdvice(cart,stage,$('cable-pf').valueAsNumber))box.append(node('p',line));
 if(builtIn?.source&&!external)box.append(link(builtIn.source,'Manufacturer phono input specifications'));
 $('vinyl-assumptions').append(box);
}
function render(){describe();memory?.save();const chosen=selection();
 const alternative=conditionalVinylPlan(catalog,chosen);
 if(alternative){conditionalResults(alternative,chosen);if(!alternative.blocked)explainStage(chosen,alternative.connection);return;}
 const actual=vinylRoute(catalog,chosen);
 const auto=chosen.mode==='unknown'||chosen.input==='unknown'||chosen.cartridge==='unknown';
 const plan=vinylBuildPlan(catalog,chosen);
 const explicitBlock=actual.status==='blocked'&&((chosen.mode==='line'&&(isVinylPhonoInput(chosen.input)||chosen.stageId!=='none'))||(isVinylPhonoInput(chosen.input)&&chosen.stageId!=='none'));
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
 if(!pending&&!proposed&&r.status==='documented_route')appendConnections(box,q,{line:q.mode==='line',integrated:isVinylPhonoInput(q.input)?q.input:null});
 const endpoint=vinylSpeakerEndpoint(catalog,q);
 if(!pending&&r.status!=='blocked'&&endpoint.active&&!endpoint.speaker){
  const label=node('label','Choose passive speakers for this amplifier');label.className='sb-field';
  const select=node('select');select.id='vinyl-speaker-choice';label.htmlFor=select.id;
  select.append(option('','Choose a model…'));
  for(const speaker of vinylPassiveSpeakers(catalog).filter(s=>!s.manual&&!vinylSpeakerEndpoint(catalog,{...q,speakerId:s.id}).blocked).sort((a,b)=>a.model.localeCompare(b.model)))select.append(option(speaker.id,speaker.model));
  select.append(option('manual/speaker','Enter unlisted passive speakers'));
  select.addEventListener('change',()=>{if(select.value)chooseComponent('speaker',select.value);});
  label.append(select);box.append(node('p','Your amplifier still needs speakers. Choose a model to check the load and complete the selected setup.'),label);
 }
 showCosts(q,proposed&&plan.assumedCartridge?{status:'conditional'}:r);
 $('result').hidden=false;}
async function init(){try{catalog=await loadEquipmentCatalog();for(const r of vinylPassiveSpeakers(catalog).sort((a,b)=>a.model.localeCompare(b.model)))$('speaker').append(option(r.id,r.model));for(const r of catalog.records.filter(x=>x.categories.includes('cartridge')).sort((a,b)=>a.model.localeCompare(b.model)))$('vinyl-cartridge-models').append(option(r.id,r.model));for(const [id,category] of [['deck','turntable'],['stage','phono_preamp']])for(const r of catalog.records.filter(x=>x.categories.includes(category)))$(id).append(option(r.id,r.model));for(const d of vinylDestinationOptions(catalog).sort((a,b)=>Number(b.kind===(guideSystem==='powered'?'powered':['passive','receiver'].includes(guideSystem)?'amplifier':'unknown'))-Number(a.kind===(guideSystem==='powered'?'powered':['passive','receiver'].includes(guideSystem)?'amplifier':'unknown'))))if(d.kind==='unknown'||d.kind==='passive'||item(d.id))$('destination').append(option(d.id,d.model+(d.conditional?' · check inputs':'')));$('destination').value='unknown';for(const d of vinylDestinationOptions(catalog))if(d.kind==='passive'||(['powered','amplifier'].includes(d.kind)&&item(d.id)))$('downstream').append(option(d.id,d.model+(d.conditional?' · check inputs':'')));baseCatalog=catalog;installManual();
const p=new URLSearchParams(location.search);for(const id of fields){const v=p.get(id);if(v&&Array.from($(id).options).some(o=>o.value===v))$(id).value=v;}if(['cartridge','mode','stage','input'].some(id=>p.has(id)))$('vinyl-advanced').open=true;memory=rememberPanel($('vinyl-form'),'vinyl',{extra:()=>({quotes,onHand,advanced:$('vinyl-advanced').open,region:$('vinyl-region').value,budget:$('vinyl-budget').value,owned:[...document.querySelectorAll('[data-owned]:checked')].map(x=>x.dataset.owned)})});
memory.restore(['deck']);describe();memory.restore();catalog=manualCatalog(baseCatalog);
const previous=memory.saved?.extra;
if(previous){
 quotes=previous.quotes||{};
 onHand=previous.onHand||{};
 if(!$('volume-choice').value&&$('volume-model').value)$('volume-choice').value='manual/volume';
 $('vinyl-advanced').open=!!previous.advanced;
 $('vinyl-region').value=previous.region||'';
 $('vinyl-budget').value=previous.budget||'';
 for(const x of document.querySelectorAll('[data-owned]'))x.checked=previous.owned?.includes(x.dataset.owned)&&!!selection()[x.dataset.owned];
}
describe();$('check').disabled=false;if($('deck').value)render();$('status').textContent=guideSystem==='powered'?'You chose powered speakers. Confirm the exact receiving model and input.':['receiver','passive'].includes(guideSystem)?'You chose a receiver or passive speaker system. Confirm the exact amplifier and input.':'Select your equipment and check the signal path.';}catch{$('status').textContent='Equipment catalogue unavailable. No connection verdict can be shown.';}}
$('vinyl-form').addEventListener('submit',e=>{e.preventDefault();if(catalog){render();$('verdict').focus();}});for(const id of fields)$(id).addEventListener('change',()=>{if(catalog){if(id==='deck'||id==='cartridge')$('buy-replacement').checked=false;if(id==='cartridge'){const ownedCart=document.querySelector('[data-owned="cartId"]');if(ownedCart)ownedCart.checked=false;}const key=Object.keys(selectedFields).find(k=>selectedFields[k]===id);const owned=document.querySelector('[data-owned="'+key+'"]');if(owned)owned.checked=false;describe();render();}});for(const el of document.querySelectorAll('#vinyl-deck-used,#vinyl-package,#volume-choice,#volume-kind,#vinyl-region,#vinyl-budget,[data-owned]'))el.addEventListener('change',()=>{if(el.id==='volume-choice')document.querySelector('[data-owned="volumeControlId"]').checked=false;if(el.id==='vinyl-region')$('vinyl-budget').value='';if(catalog&&$('deck').value)render();else memory?.save();});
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
