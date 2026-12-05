/**
 * Creating Builder: purpose -> novice questions -> model-backed equipment list.
 * Optional owned items are reused first. Validation remains a separate tool.
 */
import {loadEquipmentCatalog} from '../../equipment/catalog-client.mjs';
import {loadRegionalPriceTiers,regionalPriceLabel} from '../../equipment/price-tier-client.mjs';
import {preferVerifiedPriceTier,pricingPreferenceCoverage,validPricePreference} from '../../equipment/price-preference.mjs';
import {CREATING_GOALS,DEFAULT_GOAL_COUNTS,buildCreatingProposal} from './build-recommendations.mjs';
import {compareCatalogHandoff} from '../compare-handoff.mjs';
import {poweredEvidenceFor} from '../powered-output-evidence.mjs';
import {accessoryRoles as recordingAccessoryRoles} from './connection-plan.mjs';
import {liveAccessoryRoles} from './live-plan.mjs';
const accessoryRoles={...recordingAccessoryRoles,...liveAccessoryRoles};
import {renderCreatingPurchasePanel} from './purchase-panel.mjs';

const $=id=>document.getElementById(id);
const mode=$('sb-purpose-select'),form=$('sb-purpose-form'),result=$('sb-purpose-result');
const body=$('sb-purpose-result-body'),status=$('sb-purpose-status');
const priceRegion=$('sb-price-region'),pricePreference=$('sb-price-preference'),priceEvidence=$('sb-price-evidence');
const countInput=$('sb-purpose-count'),tracks=$('sb-purpose-tracks'),route=$('sb-mic-route');
const addStudio=$('sb-include-monitors');
const choices={
  mic:{select:$('sb-purpose-microphone'),other:$('sb-purpose-microphone-other'),types:['microphone']},
  capture:{select:$('sb-purpose-input'),other:$('sb-purpose-input-other'),types:['audio_interface','mixer_recorder']},
  headphones:{select:$('sb-purpose-headphone'),other:$('sb-purpose-headphone-other'),types:['headphone']},
  monitors:{select:$('sb-purpose-monitor'),other:$('sb-purpose-monitor-other'),kind:'powered_studio_monitor'},
  pa:{select:$('sb-purpose-pa'),other:$('sb-purpose-pa-other'),kind:'powered_pa_speaker'}
};
const recModes=new Set(['vocal','songwriter','drums','band','podcast','stream']);
let catalog=null,prices=null,loadPending=null,hasRun=false;
let costBook={};
const node=(tag,cls,value)=>{
  const item=document.createElement(tag);
  if(cls)item.className=cls;
  if(value!==undefined)item.textContent=String(value);
  return item;
};
const append=(parent,tag,cls,value)=>{
  const item=node(tag,cls,value);parent.append(item);return item;
};
function link(parent,url,label){
  if(typeof url!=='string'||!/^https:\/\//.test(url)&&!url.startsWith('/'))return;
  const a=append(parent,'a','sb-verified-link',label);
  a.href=url;
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
}
function factsList(parent,lines){
  if(!lines?.length)return;
  const ul=append(parent,'ul','sb-builder-notes');
  for(const line of lines)append(ul,'li','',line);
}
function modelsFor(choice){
  return catalog.records.filter(r=>
    choice.kind?r.facts?.speakerKind?.value===choice.kind:
      choice.types.some(category=>r.categories.includes(category))
  ).sort((a,b)=>a.model.localeCompare(b.model));
}
function refreshEquipmentOptions(){
  if(!catalog)return;
  const region=priceRegion.value,preference=validPricePreference(pricePreference.value);
  const relevant=[];
  for(const choice of Object.values(choices)){
    const previous=choice.select.value;
    choice.select.replaceChildren();
    const empty=node('option','','No catalogue model selected');empty.value='';choice.select.append(empty);
    const options=preferVerifiedPriceTier(modelsFor(choice),prices,{region,preference});
    for(const model of options){
      relevant.push(model);
      const opt=node('option','',model.model);
      opt.value=model.id;
      const tier=regionalPriceLabel(prices,model.id,{region});
      if(tier)opt.textContent+=' · '+tier.label;
      choice.select.append(opt);
    }
    if(options.some(x=>x.id===previous))choice.select.value=previous;
  }
  const unique=[...new Map(relevant.map(x=>[x.id,x])).values()];
  const coverage=pricingPreferenceCoverage(unique,prices,{region,preference});
  priceEvidence.textContent=(preference==='any'?'No price category is weighted. ':coverage.note+' ')+
    'This snapshot has '+coverage.unknown+' models without a supported local price category. '+
    'Missing prices are not treated as cheap, and cost does not establish sound quality or compatibility.';
}
const slots=$('sb-source-slots'),slotList=$('sb-source-slot-list');
const directCount=$('sb-direct-count'),directList=$('sb-direct-list');
const partList=$('sb-connection-parts-list');
for(const [key,title] of Object.entries(accessoryRoles)){
 if(key==='power')continue; // the power checklist is not a retail item
 const group=node('fieldset','sb-panel');group.append(node('legend','',title));group.dataset.accessoryRole=key;
 const field=(label,control,suffix)=>{control.id='sb-part-'+key+'-'+suffix;const l=node('label','sb-field',label);l.append(control);group.append(l);};
 const name=node('input');name.maxLength=110;field('Exact model or description',name,'name');
 const state=node('select');for(const [v,t] of [['missing','Not chosen yet'],['retained','Keep this exact item'],['planned','Choose this exact item to buy']])state.append(new Option(t,v));field('Accessory choice',state,'state');partList.append(group);
}
function connectionPlan(){
 return {accounting:'identity',liveTopology:$('sb-live-topology').value,liveCabinets:$('sb-live-cabinets').value,liveMonitors:$('sb-live-monitors').value,liveDI:$('sb-live-di').value,desktopAudio:$('sb-desktop-audio').value,remoteGuest:$('sb-remote-guest').value==='remote',path:$('sb-monitor-path').value,listeners:$('sb-monitor-listeners').value,mix:$('sb-monitor-mix').value,hostOwned:$('sb-recording-host-owned').checked,parts:Object.fromEntries(Object.keys(accessoryRoles).filter(key=>key!=='power').map(key=>[key,Object.fromEntries(['name','state'].map(s=>[s,$('sb-part-'+key+'-'+s).value]))]))};
}
function directSources(){
 const n=Number(directCount.value);
 return Array.from({length:Number.isInteger(n)&&n>=0&&n<=8?n:0},(_,i)=>({type:$('sb-direct-type-'+i).value,name:$('sb-direct-name-'+i).value.trim(),owned:$('sb-direct-owned-'+i).checked}));
}
function syncDirect(){
 const n=Number(directCount.value);
 [...directList.children].forEach((x,i)=>x.hidden=i>=n);
}
for(let i=0;i<8;i++){
 const group=node('fieldset','sb-panel');group.append(node('legend','','Direct source '+(i+1)));
 const field=(text,control)=>{const label=node('label','sb-field',text);label.append(control);group.append(label);};
 const type=node('select');type.id='sb-direct-type-'+i;for(const [v,t] of [['hiz','Instrument / Hi-Z'],['line','Mono line output'],['stereo','Stereo line output (two channels)']])type.append(new Option(t,v));field('Signal type',type);
 const name=node('input');name.id='sb-direct-name-'+i;name.maxLength=110;name.placeholder='Exact guitar, keyboard or module';field('Source model',name);
 const own=node('input');own.id='sb-direct-owned-'+i;own.type='checkbox';field('Already owned',own);directList.append(group);
}
directCount.addEventListener('input',syncDirect);syncDirect();
function buildSlots(){
 if(slotList.children.length)return;
 const models=modelsFor(choices.mic);
 for(let i=1;i<=32;i++){
  const group=node('fieldset','sb-panel');group.append(node('legend','','Microphone '+i));
  const field=(text,control)=>{const label=node('label','sb-field',text);label.append(control);group.append(label);};
  const position=node('input');position.id='sb-slot-position-'+i;position.maxLength=70;position.placeholder='e.g. vocal, kick, overhead';field('Source / position',position);
  const select=node('select');select.id='sb-slot-model-'+i;select.append(new Option(i===1?'Use microphone above':'Not chosen',''));
  if(i===1)select.append(new Option('Not chosen (do not use microphone above)','missing'));
  for(const m of models)select.append(new Option(m.model,m.id));
  select.append(new Option('Unlisted model','manual'));field('Exact microphone',select);
  const manual=node('input');manual.id='sb-slot-manual-'+i;manual.maxLength=110;field('Unlisted model name',manual);
  const owned=node('input');owned.type='checkbox';owned.id='sb-slot-owned-'+i;field('Already own this microphone',owned);
  select.addEventListener('change',()=>{owned.checked=false;if(select.value!=='manual')manual.value='';});
  slotList.append(group);
 }
 syncSlots();
}
function syncSlots(){
 const n=Number(countInput.value);slots.hidden=!(Number.isInteger(n)&&n>1);
 [...slotList.children].forEach((x,i)=>x.hidden=i>=n);
}
function individualSources(){
 const n=Number(countInput.value);
 if(n<2)return null;
 return Array.from({length:n},(_,j)=>{const i=j+1;return {id:$('sb-slot-model-'+i)?.value||'',name:$('sb-slot-manual-'+i)?.value.trim()||'',position:$('sb-slot-position-'+i)?.value.trim()||'',owned:!!$('sb-slot-owned-'+i)?.checked};});
}
countInput.addEventListener('input',syncSlots);
async function loadOnce(){
  if(catalog)return catalog;
  if(loadPending)return loadPending;
  loadPending=(async()=>{
    catalog=await loadEquipmentCatalog();
    try{prices=await loadRegionalPriceTiers()}catch{prices=null}
    refreshEquipmentOptions();buildSlots();
    status.textContent='Ready to suggest a complete setup. The equipment you already own is optional.';
    return catalog;
  })().catch(err=>{loadPending=null;throw err});
  return loadPending;
}
function visible(selector,show){
  for(const element of document.querySelectorAll(selector))element.hidden=!show;
}
async function showMode(){
  const id=mode.value;
  if(!CREATING_GOALS[id])return;
  countInput.value=DEFAULT_GOAL_COUNTS[id];syncSlots();
  // A solo desktop creator usually needs no second USB interface. When the
  // project changes, reset only the recording route, never the owned gear.
  route.value='auto';
  // Goals do not silently replace the visitor's owned gear.
  visible('.sb-tracks',recModes.has(id));
  visible('.sb-monitors-choice',recModes.has(id));
  visible('.sb-mic-route',recModes.has(id));
  visible('.sb-headphone',recModes.has(id));
  visible('.sb-monitor',recModes.has(id));
  visible('.sb-live',id==='live');
  visible('[data-accessory-role^=live_]',id==='live');
  for(const key of ['host_cable','distribution','distribution_link','monitor_cables'])visible('[data-accessory-role='+key+']',id!=='live');
  visible('.sb-recording-detail',id!=='live');
  visible('.sb-remote-audio',id==='podcast'||id==='stream');
  $('sb-purpose-description').textContent=CREATING_GOALS[id].why+
    ' You can leave the equipment choices empty. We will still suggest a setup.';
  result.hidden=true;body.replaceChildren();
  try{await loadOnce();if(hasRun)refreshPlan(false)}catch{
    status.textContent='Equipment inventory could not load. We cannot responsibly recommend specific models. Try reloading this page.';
  }
}
for(const [key,choice] of Object.entries(choices)){
  const original=choice.select.closest('label');
  const group=node('div');original.before(group);group.append(original);
  const label=node('label','sb-field '+[...original.classList].filter(x=>x!=='sb-field').join(' '),'How should this model be treated?');
  const state=node('select');state.id='sb-role-state-'+key;
  for(const [v,t] of [['legacy','Use owned choice or show an example'],['retained','Keep this exact model'],['planned','Choose this exact model to buy'],['missing','Not selected yet']])state.append(new Option(t,v));
  label.append(state);group.append(label);choice.state=state;
  choice.select.addEventListener('change',()=>{
    if(choice.select.value)choice.other.value='';
  });
  choice.other.addEventListener('input',()=>{
    if(choice.other.value.trim())choice.select.value='';
    if(hasRun){result.hidden=true;status.textContent='Your equipment entry changed. Finish typing and leave the field to update the setup.';}
  });
}
priceRegion.addEventListener('change',refreshEquipmentOptions);
pricePreference.addEventListener('change',refreshEquipmentOptions);
mode.addEventListener('change',()=>{
  const url=new URL(location.href);
  url.searchParams.set('goal',mode.value);
  history.replaceState(null,'',url);
  showMode();
});
function chosenOwned(){
  const owned={},ownedNames={},roleChoices={};
  for(const [key,choice] of Object.entries(choices)){
    const custom=choice.other.value.trim();
    if(choice.state.value!=='legacy')roleChoices[key]={state:choice.state.value,id:custom?'':choice.select.value,name:custom};
    else if(custom)ownedNames[key]=custom;
    else if(choice.select.value)owned[key]=choice.select.value;
  }
  return {owned,ownedNames,roleChoices};
}
const statuses={
  research:'Suggested equipment to investigate',
  reuse:'Already owned · keep if suitable',
  included:'Already included · no extra device needed',
  verify:'Need to research this requirement'
};
function modelComparisonLink(pick,alternative=null){
  if(!pick?.id||!catalog)return null;
  const current=catalog.records.find(x=>x.id===pick.id);
  const other=alternative?.id?catalog.records.find(x=>x.id===alternative.id):null;
  return compareCatalogHandoff(current,other);
}
function renderStage(stage,index){
  const li=node('li','sb-build-step');
  const top=append(li,'div','sb-build-step-top');
  append(top,'span','sb-build-step-number',String(index+1).padStart(2,'0'));
  const titles=append(top,'div','sb-build-step-title');
  append(titles,'h4','',stage.title);
  append(titles,'p','sb-build-status sb-build-status-'+stage.need,statuses[stage.need]||'Review');
  li.dataset.role=stage.key;
  if(stage.selectionState==='retained'&&stage.need!=='reuse')append(titles,'p','sb-build-status','Keep this model if suitable. Confirm the quantity below.');
  if(stage.selectionState==='planned')append(titles,'p','sb-build-status','Explicitly chosen to buy');
  if(stage.selectionState==='example')append(titles,'p','sb-build-status','Example only · not a selected purchase');
  if(stage.selectionState==='missing')append(titles,'p','sb-build-status','No exact component selected');
  if(stage.quantity>1)append(top,'span','sb-build-qty','× '+stage.quantity);
  if(stage.ownedQuantity!==undefined)append(li,'p','sb-build-detail',stage.ownedQuantity+' owned/included · '+stage.purchaseQuantity+' additional unit(s) to account for');
  if(stage.unitQuote!==undefined&&stage.purchaseQuantity>0)append(li,'p','sb-build-detail',stage.unitQuote===null?'Local unit price not entered for this region.':'User-entered local unit quote: '+stage.unitQuote.toFixed(2)+' ('+stage.quoteRegion+')');
  if(stage.cabinetCount&&stage.pick?.unitsPerRetailPackage===2)append(top,'span','sb-build-qty','Stereo pair · one package');
  append(li,'p','sb-build-purpose',stage.purpose);
  if(stage.pick){
    const pick=append(li,'div','sb-build-pick');
    append(pick,'strong','',stage.pick.model);
    if(stage.pick.priceCategory)append(pick,'span','sb-price-category',
      stage.pick.priceCategory+' · '+stage.pick.priceRegion+' (reviewed '+stage.pick.tierDate+')');
    if(stage.pick.reason)append(pick,'p','sb-build-reason',stage.pick.reason);
    if(stage.pick.source)link(pick,stage.pick.source,'Model specifications / source');
    const comparison=modelComparisonLink(stage.pick,stage.alternatives?.[0]);
    if(comparison)link(pick,comparison,'Compare this exact model and alternatives');
    const powered=poweredEvidenceFor({model:stage.pick.model});
    if(powered){
      const q=new URLSearchParams({model:powered.model,
        count:String((stage.cabinetCount??stage.quantity)>=2?2:1)});
      link(pick,'/system-check/powered/?'+q.toString(),
        'Check powered loudness for your listening distance');
    }
  }else if(stage.need==='research'){
    append(li,'p','sb-build-example','Choose a suitable item meeting this description. No verified single-model suggestion is required for this accessory or software.');
  }else if(stage.need==='verify'){
    append(li,'p','sb-build-example','Our catalogue does not verify a suitable specific product yet. Keep this requirement on your shopping list.');
  }else if(stage.need==='included'){
    append(li,'p','sb-build-example','No additional purchase necessary for this stage in the illustrated path.');
  }
  if(stage.detail)append(li,'p','sb-build-detail',stage.detail);
  const slot=stage.key.match(/^mic_(\d+)$/);
  const choose=pick=>{
    if(slot){
      const i=slot[1],select=$('sb-slot-model-'+i);
      if(!pick?.id||!select||![...select.options].some(o=>o.value===pick.id))return;
      select.value=pick.id;$('sb-slot-manual-'+i).value='';$('sb-slot-owned-'+i).checked=false;
      slots.open=true;refreshPlan(false);select.focus();return;
    }
    const c=choices[stage.key];if(!c||!pick?.id||![...c.select.options].some(o=>o.value===pick.id))return;
    c.select.value=pick.id;c.other.value='';c.state.value='planned';refreshPlan(false);
    c.select.closest('details').open=true;c.select.focus();
  };
  if(stage.selectionState==='example'&&choices[stage.key]&&stage.pick?.id){const btn=append(li,'button','button button-secondary','Choose this example model');btn.type='button';btn.addEventListener('click',()=>choose(stage.pick));}
  if(stage.alternatives?.length){
    const alts=append(li,'details','sb-build-alternatives');
    append(alts,'summary','','Other documented models to compare');
    const list=append(alts,'ul');
    for(const alt of stage.alternatives){
      const row=append(list,'li');
      append(row,'strong','',alt.model);
      if(alt.priceCategory)append(row,'span','sb-price-category',' '+alt.priceCategory);
      if(alt.reason)append(row,'small','sb-build-alternative-reason',alt.reason);
      if(alt.source)link(row,alt.source,'Specifications');
      const comparison=modelComparisonLink(alt,stage.pick);
      if(comparison)link(row,comparison,'Compare these models');
      if(choices[stage.key]||slot){const btn=append(row,'button','button button-secondary','Choose this model');btn.type='button';btn.addEventListener('click',()=>choose(alt));}
    }
  }
  if(stage.checks?.length){
    const checks=append(li,'details','sb-build-checks');
    append(checks,'summary','','What to check before purchasing or connecting');
    factsList(checks,stage.checks);
  }
  return li;
}
function render(plan){
  body.replaceChildren();
  append(body,'p','sb-build-opening','A practical example for: '+plan.title+'. These are the parts you would need to put together or reuse, not a generic list of expensive gear.');
  const summary=append(body,'div','sb-build-summary');
  append(summary,'div','','Stages needing selection or review: '+plan.stages.filter(s=>s.need!=='included').length);
  append(summary,'div','','Roles marked to retain: '+plan.stages.filter(s=>s.selectionState==='retained'||s.need==='reuse').length);
  append(summary,'div','','Total stages to plan: '+plan.stages.length);
  const unresolved=plan.stages.filter(stage=>stage.need==='verify');
  if(plan.proposal){const block=append(body,'section','sb-build-alerts');append(block,'h4','','Your proposed recording setup');factsList(block,plan.proposal.changes);append(block,'p','',plan.proposal.documented?'The microphone connection and recording input count are documented for this proposal. Confirm the actual devices and accessories before buying.':'The recording path still has an unconfirmed connection or input requirement. The remaining checks below explain what is missing.');}
  const review=append(body,'section','sb-build-alerts');
  append(review,'h4','',unresolved.length||!plan.proposal?.documented?'Some parts still need checking':'A possible setup to explore');
  append(review,'p','',unresolved.length?'Before buying or connecting anything, resolve the items below. We cannot confirm a complete working setup yet.':'The parts below are a starting plan. Check the actual models, cables and inputs before connecting; this is not a confirmed complete system.');
  if(unresolved.length)factsList(review,unresolved.map(x=>x.title+': '+x.purpose+' '+x.detail));
  if(plan.messages.length){
    const alerts=append(body,'section','sb-build-alerts');
    append(alerts,'h4','','Important limits for this setup');
    factsList(alerts,plan.messages);
  }
  append(body,'h4','sb-build-list-title','Your system, from microphone to finished sound');
  const list=append(body,'ol','sb-build-flow');
  plan.stages.forEach((item,i)=>list.append(renderStage(item,i)));
  if(plan.setupGuide){
    const guide=append(body,'section','sb-build-workflow');
    append(guide,'h4','','How will this setup work?');
    factsList(guide,plan.setupGuide.steps);
    if(plan.setupGuide.monitoring.length){
      append(guide,'h5','','What will people hear in their headphones?');
      factsList(guide,plan.setupGuide.monitoring);
    }
    if(plan.setupGuide.links.length){
      const sources=append(guide,'div','sb-build-workflow-sources');
      append(sources,'h5','','Helpful setup guides');
      const list=append(sources,'ul');
      for(const entry of plan.setupGuide.links){
        const row=append(list,'li');
        link(row,entry.url,entry.label);
      }
    }
  }
  const shopping=append(body,'section','sb-shopping-summary');
  append(shopping,'h4','','What you might need to get');
  append(shopping,'p','','Enter quantities and local package prices below for the models you chose. Examples and unresolved roles are not purchases.');
  append(shopping,'p','sb-help','Before buying, check the total price including taxes and cables, local stock, whether it fits your room, and whether everything connects to your computer and other gear.');
  renderCreatingPurchasePanel(body,plan,costBook,next=>{costBook=next;memory.save();});
  if(plan.notes.length){
    const considerations=append(body,'section','sb-build-next');
    append(considerations,'h4','','Practical things beginners should know');
    factsList(considerations,plan.notes);
  }
  const learning=append(body,'section','sb-build-learning');
  append(learning,'h4','','Learn what the pieces do');
  const ul=append(learning,'ul');
  const names={
    '/decoder/audio-interfaces-mixers/':'Audio interfaces, mixers and recording channels',
    '/decoder/microphone-types/':'Microphone types and uses',
    '/decoder/recording-sources/':'How a recording begins',
    '/decoder/mixing-soundstage/':'Separate tracks and mixing',
    '/decoder/speaker-types/':'Studio and PA speaker types'
  };
  for(const href of plan.lessons){
    const li=append(ul,'li');
    link(li,href,names[href]||'More about this part of the chain');
  }
  // Exact catalogue comparison actions live alongside each relevant stage.
  // Never pretend the passive System Check calculator can analyze microphone
  // signal chains, headphone outputs or powered monitors.
  append(body,'p','sb-chain-disclaimer',plan.disclaimer);
  result.hidden=false;
}
function refreshPlan(manual){
  if(!catalog){status.textContent='The equipment list is unavailable right now, so we cannot suggest specific models. Try reloading the page.';return}
  const count=Number(countInput.value);
  if(!Number.isInteger(count)||count<0||count>32||(!count&&!directSources().length)||!Number.isInteger(Number(directCount.value))||Number(directCount.value)<0||Number(directCount.value)>8){
    status.textContent='Choose 0–32 microphones and 0–8 direct sources, with at least one source.';
    result.hidden=true;if(manual)countInput.focus();return;
  }
  try{
    const plan=buildCreatingProposal(catalog,{
      mode:mode.value,microphoneCount:count,independentTracks:tracks.checked,
      micConnection:route.value,includeMonitors:addStudio.checked,
      region:priceRegion.value,pricePreference:pricePreference.value,prices,...chosenOwned(),individualSources:individualSources(),directSources:directSources(),recordingHost:$('sb-recording-host').value,recordingHostName:$('sb-recording-host-name').value,connectionPlan:connectionPlan(),softwareName:$('sb-software-name').value,softwareOwned:$('sb-software-owned').checked
    });
    render(plan);
    status.textContent='Created a suggested setup with '+plan.stages.length+' stages and '+plan.purchased.length+' possible purchases or details to check.';
    hasRun=true;memory.save();if(manual)result.scrollIntoView({block:'start',behavior:'auto'});
  }catch{
    status.textContent='Could not build this setup. Review the microphone count and options.';
    result.hidden=true;
  }
}
form.addEventListener('submit',event=>{event.preventDefault();refreshPlan(true)});
// Commit number edits while the user is still in the form. A redraw on blur
// can otherwise remove the cost input the user just clicked before its input
// event arrives. Do not redraw again for the same committed numeric value.
const renderedNumbers=new WeakMap();
form.addEventListener('input',event=>{
  const field=event.target;
  if(hasRun&&field instanceof HTMLInputElement&&field.type==='number'){
    refreshPlan(false);renderedNumbers.set(field,field.value);
  }
});
form.addEventListener('change',event=>{
  const field=event.target;
  if(!hasRun||field===mode)return;
  if(renderedNumbers.has(field)){
    const same=renderedNumbers.get(field)===field.value;renderedNumbers.delete(field);
    if(same)return;
  }
  refreshPlan(false);
});
import {rememberPanel} from '../remember-panel.mjs';
const memory=rememberPanel(form,'creating',{extra:()=>({hasRun,costBook})});
if(memory.saved?.extra?.costBook)costBook=memory.saved.extra.costBook;
memory.restore(['sb-purpose-select','sb-price-region','sb-price-preference']);
const requested=new URLSearchParams(location.search).get('goal');
if(requested&&CREATING_GOALS[requested])mode.value=requested;
showMode().then(()=>{
 const q=new URLSearchParams(location.search),n=Number(q.get('count'));
 if(q.has('count')&&Number.isInteger(n)&&n>=0&&n<=32&&(n>0||['hiz','line','stereo'].includes(q.get('direct'))))countInput.value=String(n);
 if(['auto','usb','xlr','camera_trs','phone_trrs'].includes(q.get('route')))route.value=q.get('route');
 if(['1','0'].includes(q.get('tracks')))tracks.checked=q.get('tracks')==='1';
 if(['hiz','line','stereo'].includes(q.get('direct'))){directCount.value='1';$('sb-direct-type-0').value=q.get('direct');$('sb-direct-sources').open=true;}
 if(['podcast','stream'].includes(mode.value)&&q.get('remote')==='1')$('sb-remote-guest').value='remote';
 if(mode.value==='stream'&&q.get('desktop')==='software')$('sb-desktop-audio').value='software';
 if(mode.value==='live'&&q.get('monitors')==='1')$('sb-live-monitors').value='1';
 memory.restore();syncSlots();syncDirect();
 if((requested||memory.saved?.extra?.hasRun)&&catalog)refreshPlan(false);
});
