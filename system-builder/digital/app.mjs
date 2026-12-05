import {loadEquipmentCatalog} from '../../equipment/catalog-client.mjs';
import {digitalOptions,digitalPlan,digitalCosts,digitalPorts,ports} from './engine.mjs';
import {poweredEvidenceFor} from '../powered-output-evidence.mjs';
import {compareCatalogHandoff} from '../compare-handoff.mjs';
const $=id=>document.getElementById(id);
const roles={headphones:'Headphones',hpOutput:'Device with headphone output',sub:'Subwoofer',source:'Music player / streamer / CD player',dac:'Separate DAC (only if needed)',controller:'Separate volume controller (only if needed)',amp:'Speaker amplifier',speaker:'Speakers'};
const key='tsq-digital-builder-v1';
import {listeningTarget} from '../listening-target.mjs';
import {poweredPracticalGuidance} from '../../system-check/powered-headroom-model.mjs';
import {poweredListeningAssessment} from '../powered-output-evidence.mjs';
const validSeat=({distance,average,gap})=>distance!==''&&average!==''&&gap!==''&&distance>=.5&&distance<=300&&average>=40&&average<=115&&gap>=0&&gap<=45&&Number(average)+Number(gap)<=135;
function syncSeat(){for(const k of ['distance','level','average','gap'])$('seat-'+k).value=q[k];}
$('seat-level').addEventListener('change',()=>{
 q.level=$('seat-level').value;
 if(q.level!=='custom'){const t=listeningTarget(q);q.average=t.average;q.gap=t.gap;}
 syncSeat();render();
});
for(const k of ['distance','average','gap'])$('seat-'+k).addEventListener('input',ev=>{
 q[k]=ev.target.value;if(k!=='distance')$('seat-level').value=q.level='custom';render();
});
const blank=()=>({distance:6,level:'moderate',average:listeningTarget().average,gap:listeningTarget().gap,topology:'passive',listeningUse:'home',output:'',volumeMode:'',speakerUnits:'',poweredVolume:'',player:'',region:'CAD',budget:'',owned:{},quotes:{}});
let q=blank(),catalog,priceSignature='';
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const opt=(v,t)=>new Option(t,v);
function save(){try{sessionStorage.setItem(key,JSON.stringify(q));}catch{}}
function load(){try{q={...blank(),...JSON.parse(sessionStorage.getItem(key)||'{}')};}catch{q=blank();}}
function choice(role){
 const div=node('div');div.id=role+'-field';
 const label=node('label',roles[role]);label.className='sb-field';
 const select=node('select');select.id=role;
 const candidates=digitalOptions(catalog,role,q);
 if(role==='source'&&q.player){const term=q.player==='cd'?/CD|disc/i:q.player==='streamer'?/streamer/i:null;if(term)candidates.sort((a,b)=>Number(term.test(b.model+' '+JSON.stringify(b.profiles)))-Number(term.test(a.model+' '+JSON.stringify(a.profiles))));}
 select.append(opt('',role==='dac'||role==='controller'?'None selected / check if needed':'Choose exact model'));
 for(const r of candidates){
  const inputs=digitalPorts(r,'inputs');
  const extra=role==='dac'&&q.output?(inputs.includes(q.output)?' · matching input':' · check input'):'';
  select.append(opt(r.id,r.model+extra));
 }
 select.append(opt('manual','Enter unlisted model'));
 // Keep a selected model visible even when topology changes. Require an explicit correction.
 if(q[role]&&!Array.from(select.options).some(o=>o.value===q[role]))select.append(opt(q[role],catalog.records.find(r=>r.id===q[role])?.model+' · check system type'));
 select.value=q[role]||'';label.append(select);div.append(label);
 const ml=node('label','Exact unlisted model name');ml.className='sb-field';ml.hidden=select.value!=='manual';
 const input=node('input');input.id=role+'Name';input.maxLength=120;input.value=q[role+'Name']||'';ml.append(input);div.append(ml);
 select.addEventListener('change',()=>{q[role]=select.value;if(role==='sub'){q.bassIn='';q.bassInConnector='';}if(role===q.tap){q.bassOut='';q.bassOutConnector='';}if(['source','dac','controller'].includes(role)){q.volumeMode='';$('volume-mode').value='';}if(role==='speaker'){q.speakerUnits='';$('speaker-units').value='';q.poweredVolume='';$('powered-volume').value='';}ml.hidden=select.value!=='manual';render();if(role==='source'||role==='amp'||role==='sub'||role===q.tap)refreshOptions();});
 input.addEventListener('change',()=>{if(q[role+'Name']!==input.value){if(role==='sub'){q.bassIn='';q.bassInConnector='';$('bass-in').value='';$('bass-in-connector').value='';}if(role===q.tap){q.bassOut='';q.bassOutConnector='';$('bass-out').value='';$('bass-out-connector').value='';}}q[role+'Name']=input.value;render();});
 return div;
}
function refreshOptions(){
 const hp=q.topology==='headphones',ext=hp&&q.hpPath==='external';
 $('digital-fields').replaceChildren(choice('source'));
 $('speaker-units').querySelector('[value=one]').hidden=!(q.topology==='powered'&&['portable','pa'].includes(q.listeningUse));
 $('hp-path-row').hidden=!hp;$('hp-path').value=q.hpPath||'';
 $('output').closest('label').hidden=hp&&!ext;
 $('speaker-units').closest('label').hidden=hp;
 $('digital-rest').replaceChildren(...(hp?(ext?['dac','hpOutput','headphones']:['headphones']):['dac','controller','amp','speaker']).map(choice));
 if(!hp)$('amp-field').hidden=q.topology==='powered'&&!q.amp;
 $('bass-panel').hidden=hp;$('include-sub').checked=!!q.includeSub;
 $('bass-fields').hidden=!q.includeSub;$('bass-tap').value=q.tap||'';$('bass-mode').value=q.bassMode||'default';
 for(const [id,k] of [['bass-out','bassOut'],['bass-in','bassIn'],['bass-out-connector','bassOutConnector'],['bass-in-connector','bassInConnector']])$(id).value=q[k]||'';
 $('bass-choice').replaceChildren(...(!hp&&q.includeSub?[choice('sub')]:[]));
}
for(const [id,k] of [['hp-path','hpPath'],['include-sub','includeSub'],['bass-tap','tap'],['bass-mode','bassMode'],['bass-out','bassOut'],['bass-in','bassIn'],['bass-out-connector','bassOutConnector'],['bass-in-connector','bassInConnector']]){
 $(id).addEventListener('change',ev=>{q[k]=id==='include-sub'?ev.target.checked:ev.target.value;if(id==='bass-tap'){q.bassOut='';q.bassOutConnector='';}refreshOptions();render();});
}
function showPrice(plan){
 const cost=digitalCosts(plan,q),sig=JSON.stringify([q.region,cost.rows.map(r=>[r.key,r.count])]);
 if(sig!==priceSignature){
  priceSignature=sig;const target=$('digital-prices');target.replaceChildren();
  for(const r of cost.rows){
   const group=node('fieldset');group.className='sb-panel';group.append(node('legend',r.name+' · '+r.count+' needed'));
   const label=node('label','Quantity already on hand');label.className='sb-field';const owned=node('input');owned.type='number';owned.min='0';owned.max=String(r.count);owned.step='1';owned.value=String(r.owned);label.append(owned);
   const priceLabel=node('label','Your quote per listed unit ('+q.region+')');priceLabel.className='sb-field';const price=node('input');price.type='number';price.min='0';price.step='0.01';price.value=r.price??'';priceLabel.append(price);
   owned.addEventListener('input',()=>{q.owned[r.ownershipKey]=owned.value;showPrice(plan);save();});
   price.addEventListener('input',()=>{q.quotes[r.key]=price.value;showPrice(plan);save();});
   group.append(label,priceLabel);target.append(group);
  }
 }
 const message='Known subtotal: '+q.region+' '+cost.known.toFixed(2)+'. '+(cost.complete?'All listed costs entered; confirm the actual package and remaining setup checks.':'Total incomplete: missing parts or local prices. We cannot confirm budget fit.')+(cost.over?' Known parts alone exceed your budget.':'');
 $('digital-total').textContent=message;
}
function render(){
 const plan=digitalPlan(catalog,q);$('digital-result').hidden=false;
 const source=catalog.records.find(r=>r.id===q.source),outputs=digitalPorts(source,'outputs').filter(x=>x!=='network');
 $('digital-port-hint').textContent=source?(outputs.length?'Documented audio outputs on '+source.model+': '+outputs.map(x=>ports[x]).join(', ')+'. Choose the one you will actually use.':'Check the source manual for its audio output.'):q.listeningUse==='tv'?'Enter your exact TV model if unlisted. Confirm its ARC/eARC, optical or analogue audio output, not just an HDMI socket.':q.player==='computer'||q.player==='phone'?'For a computer or phone, enter the exact model if unlisted and confirm USB audio or an analogue output.':'Choose the source model and its actual output; do not assume a connector.';
 $('volume-mode-field').hidden=q.topology==='headphones'||!q.controller&&!q.dac&&!q.source;
 $('seat').disabled=$('seat').hidden=q.topology!=='powered';
 $('powered-volume-field').hidden=q.topology!=='powered';
 $('digital-verdict').textContent={blocked:'Change this connection before using it',missing:'Your setup needs more information or equipment',conditional:'Your proposed setup needs a few checks',proposed:'Your proposed connection path'}[plan.status];
 $('digital-result').dataset.verdict=plan.status;
 $('digital-chain').replaceChildren(...plan.chain.map(x=>node('li',x)));
 $('digital-conversion').textContent=plan.conversion;$('digital-volume').textContent=plan.volume;
 const warnings=$('digital-warnings');warnings.replaceChildren();for(const x of [...plan.blocked,...plan.missing.map(x=>'Still needed: '+x),...plan.warnings])warnings.append(node('p',x));
 const evidence=$('digital-evidence');evidence.replaceChildren();
 for(const part of plan.parts){const r=catalog.records.find(x=>x.id===part.id);if(!r)continue;
  const fallback=['amp','speaker','source'].find(type=>r.categories.includes(type));
  const line=node('p'),href=compareCatalogHandoff(r)||(fallback?'/system-check/compare/?'+new URLSearchParams({type:'catalog_'+fallback,left:r.id}):null);
  if(href){const a=node('a','Compare '+r.model);a.href=href;line.append(a);}
  else line.append(document.createTextNode(r.model+' · exact comparison unavailable for this record'));
  const url=r.evidence?.find(x=>x.url?.startsWith('https://'))?.url;if(url){const s=node('a','Source documentation');s.href=url;line.append(' · ',s);}evidence.append(line);
 }
 const links=$('digital-links');links.replaceChildren();
 if(plan.special&&!plan.blocked.length){const a=node('a',q.topology==='headphones'?'Check this headphone output':'Check the subwoofer connection');a.href=plan.special;links.append(a,document.createElement('br'));}
 const amp=catalog.records.find(r=>r.id===q.amp),speaker=catalog.records.find(r=>r.id===q.speaker);
 if(speaker&&q.topology==='powered'&&!plan.blocked.length&&['portable','pa'].includes(q.listeningUse)){
  links.append(node('p','Check actual audience coverage or portable listening needs at a comfortable level. A numerical clean-output limit is not established for this configuration.'));
 }else if(speaker&&q.topology==='powered'&&!plan.blocked.length){
  if(!validSeat(q))links.append(node('p','Check the seat distance and levels. Keep the combined peak at or below 135 dB.'));
  else{
   const evidence=poweredEvidenceFor({model:speaker.model}),averageDb=Number(q.average),peakDb=averageDb+Number(q.gap),distanceFt=Number(q.distance);
   const target={averageDb,peakDb,distanceFt};
   const assessment=poweredListeningAssessment(evidence&&{...evidence,units:2},target);
   const practical=poweredPracticalGuidance(speaker.model,target);
   links.append(node('p',distanceFt+' ft · '+averageDb+' dB average / '+peakDb+' dB peak. '+(assessment?.text||practical?.summary||'Try a familiar loud passage at a comfortable level. If bass loses definition, sit closer or turn down. A clean output limit is unavailable for this setup.')));
   const a=node('a','Check listening level for these exact powered speakers');
   a.href='/system-check/powered/?'+new URLSearchParams({from:'digital',model:evidence?.model||speaker.model,count:'2',distance:distanceFt,average:averageDb,gap:q.gap,level:q.level});
   links.append(a);
  }
 }
 if(amp&&speaker&&q.topology==='passive'&&!plan.blocked.length){const a=node('a','Check these exact speakers and amplifier');a.href='/system-check/?from=digital&amp='+encodeURIComponent(amp.model)+'&speaker='+encodeURIComponent(speaker.model);links.append(a,' · Return to this setup without replacing any equipment.');}
 showPrice(plan);save();
}
async function init(){
 try{catalog=await loadEquipmentCatalog();load();const params=new URLSearchParams(location.search);
 if(['tv','portable','pa'].includes(params.get('use')))q.listeningUse=params.get('use');
 if(params.get('listen')==='headphones')q.topology='headphones';
 $('listening-use').value=q.listeningUse;
 if(params.has('player')&&['computer','streamer','cd','phone'].includes(params.get('player'))){q.player=params.get('player');if(!q.speaker&&!q.amp&&['powered','receiver','passive'].includes(params.get('listen')))q.topology=params.get('listen')==='powered'?'powered':'passive';}
 $('digital-guide').textContent=q.player?'From your guide: '+({computer:'computer',phone:'phone or tablet',cd:'CD player',streamer:'network streamer'}[q.player])+'. Choose its exact model or enter it as unlisted. Existing selected equipment is kept.':'';
 // Guide intent is a one-time input, not a permanent override on reload.
 if(['use','player','listen'].some(k=>params.has(k))){
  const url=new URL(location.href);for(const k of ['use','player','listen'])url.searchParams.delete(k);
  history.replaceState(null,'',url);save();
 }
 if(params.get('applySeat')==='1'){
  const incoming=Object.fromEntries(['distance','average','gap'].map(k=>[k,params.get(k)??'']));
  if(validSeat(incoming))Object.assign(q,incoming,{level:'custom'});
  history.replaceState(null,'',location.pathname);
 }
 syncSeat();
 $('volume-mode').value=q.volumeMode;$('speaker-units').value=q.speakerUnits;$('powered-volume').value=q.poweredVolume;
 $('topology').value=q.topology;$('output').append(...Object.entries(ports).map(([v,t])=>opt(v,t)));$('output').value=q.output;$('region').value=q.region;$('budget').value=q.budget;
 refreshOptions();$('digital-check').disabled=false;$('digital-status').textContent='Ready. Select the parts you want to use.';
 if(q.source||q.amp||q.speaker||q.headphones||q.includeSub)render();
 }catch(e){$('digital-status').textContent='Equipment catalogue unavailable. No connection assessment can be shown.';console.error(e);}
}
$('digital-form').addEventListener('submit',e=>{e.preventDefault();if(catalog){render();$('digital-verdict').focus();}});
$('listening-use').addEventListener('change',()=>{q.listeningUse=$('listening-use').value;refreshOptions();render();});
$('topology').addEventListener('change',()=>{q.topology=$('topology').value;refreshOptions();render();});
$('output').addEventListener('change',()=>{q.output=$('output').value;refreshOptions();render();});
$('volume-mode').addEventListener('change',()=>{q.volumeMode=$('volume-mode').value;render();});
$('powered-volume').addEventListener('change',()=>{q.poweredVolume=$('powered-volume').value;render();});
$('speaker-units').addEventListener('change',()=>{q.speakerUnits=$('speaker-units').value;render();});
$('region').addEventListener('change',()=>{q.region=$('region').value;q.budget='';$('budget').value='';render();});
$('budget').addEventListener('input',()=>{q.budget=$('budget').value;showPrice(digitalPlan(catalog,q));save();});
$('digital-reset').addEventListener('click',()=>{q=blank();$('listening-use').value=q.listeningUse;syncSeat();$('seat').hidden=$('seat').disabled=true;sessionStorage.removeItem(key);$('topology').value=q.topology;$('output').value='';$('volume-mode').value='';$('speaker-units').value='';$('powered-volume').value='';$('digital-guide').textContent='';$('digital-port-hint').textContent='';$('budget').value='';$('region').value=q.region;refreshOptions();$('digital-result').hidden=true;priceSignature='';});
init();
