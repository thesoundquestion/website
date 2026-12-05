// Signal-path planning, not acoustic or electrical certification.
import {vinylDestination,vinylPassiveSpeakers,vinylSpeakerEndpoint} from '../vinyl/engine.mjs';
export const ports={usb:'USB audio',optical:'Optical S/PDIF (stereo PCM)',coaxial:'Coaxial S/PDIF (stereo PCM)',rca:'RCA analogue line',jack:'3.5 mm analogue',network:'Network streaming',arc:'HDMI ARC / eARC (TV audio return)',bluetooth:'Bluetooth audio'};
const p=(r,c)=>r?.profiles?.find(x=>x.category===c);
const kind=r=>p(r,'source')?.specifications?.sourceKind||p(r,'source')?.details?.deviceType||'';
const sourceRecord=r=>r.categories.includes('source');
const isDac=r=>sourceRecord(r)&&/DAC|digital.to.analogue converter|sound card/i.test(kind(r))&&!/streamer|CD player/i.test(kind(r));
const isController=r=>sourceRecord(r)&&/preamplifier|volume control|preamp outputs/i.test(kind(r));
const adjustable=r=>isController(r||{categories:[]});
const digitalSignal=s=>['usb','optical','coaxial','arc'].includes(s);
const analogSignal=s=>['rca','jack'].includes(s);
const find=(c,id)=>c.records.find(r=>r.id===id);
const normalize=t=>{
 if(/phono|subwoofer|speaker_level|speaker_terminal|record_line|headphone/i.test(t))return null;
 if(/^hdmi_(?:e?arc)(?:_|$)/i.test(t))return 'arc';
 if(/^bluetooth(?:_|$)/i.test(t))return 'bluetooth';
 if(/optical|toslink/i.test(t))return 'optical';
 if(/coaxial/i.test(t))return 'coaxial';
 if(/usb_audio|^usb$/i.test(t))return 'usb';
 if(/network_audio/i.test(t))return 'network';
 if(/3\.5.?mm/i.test(t))return 'jack';
 if(/rca.*line|^rca_stereo_analog$|^RCA$/i.test(t))return 'rca';
 return null;
};
export function digitalPorts(r,direction){
 const found=(r?.connections?.[direction]||[]).filter(x=>!(direction==='outputs'&&/network_audio/i.test(x.type))).map(x=>normalize(x.type)).filter(Boolean);
 const details=p(r,'source')?.details?.digitalInputs||'';
 if(direction==='inputs'&&isDac(r||{categories:[]})&&p(r,'source')?.details?.reviewStatus==='manufacturer-checked'){
  if(/USB/i.test(details)&&!/no USB/i.test(details))found.push('usb');
  if(/optical/i.test(details))found.push('optical');
  if(/coaxial/i.test(details))found.push('coaxial');
 }
 if(direction==='outputs'&&r?.id==='legacy/source/wiim-pro-plus-rca')found.push('optical','coaxial');
 return [...new Set(found)];
}
export function digitalOptions(c,role,q={}){
 const passive=new Set(vinylPassiveSpeakers(c).map(r=>r.id));
 return c.records.filter(r=>{
  if(role==='headphones')return r.categories.includes('headphone');
  if(role==='hpOutput')return headphoneOutput(r);
  if(role==='sub')return r.categories.includes('subwoofer');
  if(role==='source')return (sourceRecord(r)&&!isDac(r)&&!/preamplifier|processor/i.test(kind(r)))||r.id==='research/source/wiim-ultra';
  if(role==='dac')return isDac(r);
  if(role==='controller')return isController(r);
  if(role==='amp')return r.categories.includes('amp');
  if(role==='speaker')return r.categories.includes('speaker')&&(q.topology==='powered'?!passive.has(r.id)&&(q.listeningUse!=='pa'||r.facts?.speakerKind?.value==='powered_pa_speaker'):passive.has(r.id));
  return false;
 }).sort((a,b)=>a.model.localeCompare(b.model));
}
import {assessHeadphoneChain,headphoneOutput} from '../../equipment/headphone-chain-check.mjs';
import {evaluateSubwooferConnection,subwooferCheckerLink} from '../../system-check/subwoofer/engine.mjs';
function addRole(c,q,plan,role,label){
 const id=q[role],manual=id==='manual',r=find(c,id);
 const name=manual?q[role+'Name']?.trim():r?.model;
 if(!name){plan.missing.push(label);return null;}
 if(r&&!digitalOptions(c,role,q).some(x=>x.id===id)){plan.blocked.push('The selected '+label+' does not serve that role.');return null;}
 if(!plan.parts.some(x=>x.id===id&&!manual)){
  plan.parts.push({role,id:manual?'manual:'+name:id,name,count:1});plan.chain.push(name);
 }
 if(manual)plan.warnings.push('Confirm the sockets and ratings on '+name+'.');
 return r;
}
function supply(plan,name){
 plan.parts.push({role:name,id:name,name,count:1,accessory:true});
}
function finish(plan){
 plan.status=plan.blocked.length?'blocked':plan.missing.length?'missing':plan.warnings.length?'conditional':'proposed';
 return plan;
}
function headphones(c,q){
 const z={chain:[],parts:[],missing:[],warnings:[],blocked:[],conversion:'Keep an existing headphone socket if it plays clearly at your usual volume.',volume:'Use the headphone volume control. Start low and check the plug and cable wiring.'};
 const source=addRole(c,q,z,'source','Choose the music player');
 const direct=q.hpPath==='direct',external=q.hpPath==='external';
 let output=direct?source:null;
 if(!direct&&!external)z.missing.push('Choose an existing headphone socket or a separate output device');
 if(direct){
  z.conversion='Use the player’s headphone socket. No separate converter or amplifier is required if this output suits the headphones.';
  if(!headphoneOutput(source))z.missing.push('Confirm a real adjustable headphone socket. A fixed line output cannot replace it.');
 }else if(external){
  const dac=q.dac?addRole(c,q,z,'dac','Choose the converter'):null;
  output=addRole(c,q,z,'hpOutput','Choose the device with the headphone socket');
  if(!ports[q.output]||q.output==='network')z.missing.push('Choose the actual audio output from the player');
  else{
   if(source&&!digitalPorts(source,'outputs').includes(q.output))z.missing.push('Confirm the player output in its manual');
   if(q.dac&&analogSignal(q.output))z.blocked.push('Remove the separate DAC for an analogue signal.');
   const receiver=q.dac?dac:output;
   if(!digitalPorts(receiver,'inputs').includes(q.output))z.missing.push(digitalSignal(q.output)?'Confirm a matching digital input with conversion or choose a compatible DAC':'Confirm a matching analogue line input and adapter if needed');
   if(q.output!=='bluetooth')supply(z,ports[q.output]+' lead');
   else z.warnings.push('Verify Bluetooth pairing, actual reception support and playback delay. No signal cable is needed for wireless audio.');
   if(q.dac){
    supply(z,'Stereo line lead from converter to headphone device');
    if(!digitalPorts(dac,'outputs').includes('rca')||!digitalPorts(output,'inputs').includes('rca'))z.missing.push('Confirm the converter line output and headphone amplifier line input');
   }
   z.conversion=q.dac?'Connect the player to the converter, then its line output to the headphone device.':digitalSignal(q.output)?'The headphone device must accept and convert the selected digital signal.':'The player already supplies analogue audio. Use a matching line input.';
  }
  if(output&&digitalSignal(q.output)&&!q.dac&&output.connections?.inputs?.length&&output.connections.inputs.every(x=>/^(rca_stereo_analog|rca_line|3.5mm_line)$/.test(x.type)))z.blocked.push('This headphone amplifier lists analogue inputs. Choose an analogue player output or add a compatible DAC before the amplifier.');
  if(output&&(output.id===source?.id||output.id===dac?.id))z.blocked.push('Use the integrated output once. Remove the duplicated device.');
  supply(z,'Power supply or USB power for the output device (check what is included)');
 }
 const hp=addRole(c,q,z,'headphones','Choose headphones');
 supply(z,'Matching headphone cable and plug adapter if needed (check included parts)');
 if(hp&&headphoneOutput(output)){
  if(source&&direct)z.warnings.push('Keep the headphone output on '+source.model+' and try it first. Buy an external amplifier only if this output cannot meet your needs.');
  const check=assessHeadphoneChain(c,{headphoneId:hp.id,amplifierId:output.id});
  z.warnings.push(...check.checks.map(x=>x.summary));
  const connector=check.checks.find(x=>x.code==='connector_evidence');
  if(connector?.status==='unverified')z.warnings.push(connector.explanation);
  z.special='/system-check/?'+new URLSearchParams({from:'digital',headphoneId:hp.id,headphoneOutputId:output.id})+'#headphone-output';
 }else z.missing.push('Verify headphone load, socket and available output before relying on this pairing');
 return finish(z);
}
function withSub(c,q,z){
 if(!q.includeSub)return z;
 const roles=['source','dac','controller',q.topology==='powered'?'speaker':'amp'];
 const selectedTap=roles.includes(q.tap)&&!!q[q.tap];
 const upstream=selectedTap&&digitalOptions(c,q.tap,q).some(x=>x.id===q[q.tap])?find(c,q[q.tap]):null;
 const manualTap=selectedTap&&q[q.tap]==='manual'&&q[q.tap+'Name']?.trim();
 const sub=addRole(c,q,z,'sub','Choose a subwoofer');
 const subName=sub?.model||(q.sub==='manual'?q.subName?.trim():'');
 if(subName&&z.parts.some(x=>x.role==='sub'))z.chain[z.chain.length-1]='Separate bass connection from '+(upstream?.model||(roles.includes(q.tap)&&q[q.tap]==='manual'?q[q.tap+'Name']:'')||'the chosen output')+' to '+subName;
 if(!upstream&&!manualTap)z.missing.push('Identify which selected device supplies the bass signal. Confirm its actual output.');
 if(manualTap)z.warnings.push('Confirm the actual subwoofer output and volume tracking on '+manualTap+'.');
 const args={sourceModel:upstream?.model||'',subModel:sub?.model||'',mainBassMode:q.bassMode||'default',reportedSourceOutput:q.bassOut||null,reportedSubInput:q.bassIn||null,reportedSourceConnector:q.bassOutConnector||null,reportedSubConnector:q.bassInConnector||null};
 if(upstream&&!upstream.connections?.outputs?.some(x=>/subwoofer|sub_out/i.test(x.type))&&!evaluateSubwooferConnection(args).sourceVerified)z.warnings.push('No dedicated subwoofer output is verified on this device. Do not use speaker terminals as a line output.');
 const r=evaluateSubwooferConnection(args);
 if(r.status==='incompatible')z.blocked.push(r.text);
 else if(!r.compatible)z.missing.push('Confirm matching output and input levels. Never connect speaker terminals to a line input.');
 if(r.wiring)z.warnings.push(r.wiring);
 if(!r.highPassVerified&&q.bassMode!=='full')z.warnings.push('Do not assume the subwoofer relieves the main speakers of deep bass. Check the actual filter settings.');
 z.warnings.push(r.text,r.mains||'Confirm whether the main speakers still receive full bass.', 'Keep the main signal path. Confirm that bass volume follows your listening volume.');
 supply(z,r.cable||'Subwoofer connection lead (confirm type before purchase)');
 supply(z,'Subwoofer power or required amplification (check package)');
 if(upstream&&sub&&r.sourceVerified&&r.subVerified)z.special=subwooferCheckerLink(args)+'&from=digital';
 return finish(z);
}

export function digitalPlan(c,q){
 if(q.topology==='headphones')return headphones(c,q);
 return withSub(c,q,speakerPlan(c,q));
}
function speakerPlan(c,q){
 const missing=[],warnings=[],blocked=[],chain=[],links=[],parts=[];
 const lookup=role=>find(c,q[role]);
 const selected=(role,label,count=1)=>{
  const id=q[role],r=lookup(role),manual=id==='manual';
  if(!id){missing.push(label);chain.push('Required: '+label);return null;}
  const name=r?.model||(manual?(q[role+'Name']||'Unlisted '+label):'');
  if(!name||(!r&&!manual)){missing.push(label+' model');return null;}
  if(manual)warnings.push('Check the exact '+label+' model, ports and specifications in its manual.');
  if(manual&&!q[role+'Name']?.trim())missing.push(label+' model name');
  if(r&&!digitalOptions(c,role,q).some(x=>x.id===id)){blocked.push('The selected '+label+' does not serve that role. Choose the correct type.');return null;}
  chain.push(name+(count>1?' × '+count:''));parts.push({role,id:manual?'manual:'+name.trim().toLowerCase():id,name,count});return r;
 };
 const cable=(name,count=1)=>{const row=parts.find(x=>x.accessory&&x.id===name);if(row)row.count+=count;else parts.push({role:name,id:name,name,count,accessory:true});};
 const source=selected('source','music player');
 const portable=q.listeningUse==='portable',pa=q.listeningUse==='pa',special=portable||pa;
 if(special&&q.topology!=='powered')missing.push('Choose the actual powered portable or PA speaker path; passive equipment needs a separate verified amplification and power plan.');
 let signal=q.output;
 if(!signal||!ports[signal]){missing.push('Music player output');signal='';}
 const outs=digitalPorts(source,'outputs');
 if(source&&signal&&!outs.includes(signal)){const message='The selected output is not documented for '+source.model+'. Confirm its actual audio output before connecting.';warnings.push(message);missing.push('Verified music player output');}
 if(signal==='arc'){warnings.push('Connect the TV socket specifically labelled ARC or eARC to an audio receiver supporting audio return. Ordinary HDMI inputs do not establish ARC. Start with stereo PCM and verify TV audio settings, control and format support.');}
 if(signal==='network'){missing.push('Actual audio output from the network player');warnings.push('Wi-Fi or Ethernet brings music to a streamer; choose its actual audio output to the next component.');signal='';}
 const receiving=lookup(q.topology==='powered'?'speaker':'amp');
 const amp=lookup('amp'), dest=amp?vinylDestination(c,amp.id):null;
 const mono=dest?.monoblock===true;
 const powerOnly=q.topology!=='powered'&&dest?.powerOnly===true;
 const receivingInputs=digitalPorts(receiving,'inputs');
 const poweredDest=q.topology==='powered'?vinylDestination(c,receiving?.id):null;
 if(poweredDest?.ports)for(const port of poweredDest.ports){const type=normalize(port);if(type&&!receivingInputs.includes(type))receivingInputs.push(type);}
 if(dest?.inputs.includes('line')&&!receivingInputs.includes('rca')&&!dest.conditional)receivingInputs.push('rca');
 const ctl=lookup('controller'),dac=lookup('dac');
 const nextInputs=q.controller?digitalPorts(ctl,'inputs'):receivingInputs;
 const needDac=digitalSignal(signal)&&!nextInputs.includes(signal);
 if(signal==='bluetooth'&&(q.dac||q.controller))blocked.push('For this Bluetooth path, choose a receiving speaker or amplifier with a documented Bluetooth input. To use a separate receiver or converter, verify its reception and line output, then plan the wired downstream connection separately.');
 const controllerConverts=!q.dac&&!!ctl&&digitalSignal(signal)&&nextInputs.includes(signal)&&digitalPorts(ctl,'outputs').includes('rca')&&p(ctl,'source')?.specifications?.hasBuiltInDac===true;
 const dacControls=!!q.dac&&adjustable(dac);
 const sourceControls=!!source&&adjustable(source)&&analogSignal(signal);
 const selectedControl=q.controller?'controller':dacControls?'dac':sourceControls?'source':'';
 const mode=q.volumeMode||'';
 let conversion=signal==='rca'||signal==='jack'?'Conversion already takes place in your music player.':signal?'Use the receiving device’s matching digital input if documented.':'Choose the source output first.';
 if(q.dac){
  const dac=selected('dac','DAC');
  if(['rca','jack'].includes(signal))blocked.push('A separate digital-to-analogue converter cannot accept this analogue signal. Remove it or select a documented digital output.');
  if(dac&&signal&&!digitalPorts(dac,'inputs').includes(signal))warnings.push('Confirm '+dac.model+' accepts '+ports[signal]+'. This input is not documented in our reviewed record.');
  if(dac&&!digitalPorts(dac,'outputs').includes('rca'))warnings.push('Confirm a stereo RCA line output on '+dac.model+'.');
  if(signal)cable(ports[signal]+' cable');
  signal='rca';conversion='The selected DAC changes digital audio into an analogue line signal.';
 }else if(controllerConverts){conversion='The selected controller also contains a DAC; no separate DAC is needed.';
 }else if(needDac&&(receiving||q.controller)){
  missing.push('Compatible DAC or receiver with matching digital input');chain.push('Required: DAC or matching digital input');
  conversion='Your selected receiving device has no documented '+ports[signal]+' input. Choose a compatible DAC or change the receiving device.';
 }else if(needDac&&!receiving)conversion='Select an amplifier or powered speakers first. If they lack this digital input, a separate DAC is needed.';
 if(q.controller){
  const controller=selected('controller','volume controller');
  if(q.controller===q.source||q.controller===q.dac&&q.dac!=='manual')blocked.push('The same selected device cannot be counted twice. Use its built-in volume function instead.');
  if(controller&&signal&&!digitalPorts(controller,'inputs').includes(signal))warnings.push('Confirm that the controller accepts the selected signal. Its matching input is not documented.');
  if(controller&&!digitalPorts(controller,'outputs').includes('rca'))warnings.push('Confirm a variable RCA line output on the controller.');
  if(signal)cable(ports[signal]+' cable');
  signal='rca';
 }
 const externalPoweredControl=q.topology==='powered'&&receiving&&poweredDest?.volume!==true&&q.poweredVolume==='external';
 if(q.topology==='powered'&&receiving&&poweredDest?.volume!==true&&!q.poweredVolume)missing.push('Confirm where powered speaker volume is adjusted');
 if(externalPoweredControl&&!selectedControl)missing.push('Variable volume controller');
 if(externalPoweredControl&&selectedControl&&mode==='fixed')blocked.push('Do not use fixed or bypass output when the separate controller is your only volume adjustment.');
 if(externalPoweredControl&&selectedControl&&!mode)missing.push('Confirm variable volume output');
 if(q.topology==='powered'&&receiving&&poweredDest?.volume!==true&&q.poweredVolume==='speaker')warnings.push('Check the speaker manual for usable listening-volume adjustment, not just an input sensitivity trim.');
 const volume=selectedControl?'Volume is controlled by the selected '+selectedControl+'. Use adjustable output, not fixed/bypass, when feeding a power amplifier. Start at low volume.':
  powerOnly?'A power amplifier needs a separate adjustable line-level volume control.':
  dest&&!dest.conditional&&dest.volume?'Adjust volume on the selected amplifier.':
  q.topology==='powered'&&receiving&&vinylDestination(c,receiving.id)?.volume?'Adjust volume on the powered speaker system.':'Confirm where volume is controlled before playback.';
 if(powerOnly&&!selectedControl){missing.push('Variable volume controller');chain.push('Required: volume controller');}
 if(powerOnly&&selectedControl){if(mode==='fixed')blocked.push('Fixed or bypass output into a power amplifier is not a safe volume-control path. Select variable output or use a separate controller.');else if(mode!=='variable')missing.push('Confirm variable volume output');}
 if(powerOnly&&selectedControl&&mode==='variable')warnings.push('Verify the selected device is actually in adjustable preamp mode and turn its volume down before enabling the power amplifier.');
 if(q.topology==='powered'){
  if(q.amp)blocked.push('Do not connect a separate speaker amplifier to powered speakers. Change the system type or clear the amplifier.');
 }else selected('amp','speaker amplifier',mono?2:1);
 if(q.topology!=='powered'&&receiving&&signal&&!receivingInputs.includes(signal)&&!(!q.dac&&needDac))warnings.push('Confirm a matching '+ports[signal]+' input on '+receiving.model+'; do not connect speaker outputs to line inputs.');
 if(signal&&q.topology!=='powered'&&signal!=='bluetooth')cable(ports[signal]+' cable');
 if(signal==='bluetooth'&&q.topology!=='powered'&&!receivingInputs.includes(signal))missing.push('Confirm Bluetooth reception or choose a compatible receiver.');
 const sp=lookup('speaker'),packageCount=p(sp,'speaker')?.specifications?.unitsPerRetailPackage;
 const boxedPair=packageCount===2||poweredDest?.stereoPackage===true;
 const single=special&&q.topology==='powered'&&q.speakerUnits==='one';
 const speakerCount=single?1:q.speakerUnits==='pair'?1:q.speakerUnits==='single'?2:boxedPair?1:2;
 if(q.speakerUnits==='one'&&!single)missing.push('Choose the correct cabinet quantity for this listening system; the single powered cabinet option belongs to portable or PA listening.');
 if(single&&boxedPair)missing.push('The selected model is a stereo package, not a single independent cabinet. Choose its actual package or a different speaker.');
 selected('speaker',q.topology==='powered'?'powered speakers':'passive speakers',speakerCount);
 if(q.speaker&&!q.speakerUnits&&!boxedPair)missing.push('Confirm whether speakers are priced per cabinet or per pair');
 if(boxedPair&&q.speakerUnits==='single')warnings.push('The documented model is a boxed stereo pair. Confirm the actual seller package before entering quotes.');
 if(q.topology!=='powered'){
  cable('Speaker cable (one run per channel)',2);
  const end=vinylSpeakerEndpoint(c,{destinationId:q.amp,speakerId:q.speaker,speakerCount:2});
  if(end.blocked)blocked.push('The published speaker load conflicts with the selected amplifier. Do not connect this combination.');
  if(end.speaker&&end.amp)warnings.push(...end.details);
 }else if(sp){
  if(single){warnings.push('Use the selected single powered cabinet; confirm whether it accepts both channels and how the stereo recording is mixed. Never short left and right outputs together.');}
  else if(boxedPair){warnings.push('Use the documented stereo input and connect the companion speaker as the manufacturer describes; do not attach an external speaker amplifier.');}
  else{warnings.push('For two individually powered monitors, route left and right line-level channels separately. Confirm the matching input connectors, channel assignment and power for each cabinet. Do not use speaker-level outputs.');}
 }
 if(!q.controller&&!powerOnly&&(!dest||dest.conditional)&&!(q.topology==='powered'&&receiving&&vinylDestination(c,receiving.id)?.volume))warnings.push('Confirm usable volume adjustment on the selected equipment.');
 if(portable){
  cable('Charging / power supply (confirm package contents)');
  if(sp?.facts?.batteryPowered?.value!==true)missing.push('Confirm actual battery operation, charging and runtime for the selected portable speaker; a Bluetooth input does not establish battery power.');
  warnings.push('Check operating time at your listening level and outdoor rating. Do not assume mains-powered speakers work away from an outlet.');
 }else {cable('Power leads / required power supplies (confirm package contents)');}
 if(pa){warnings.push('Check audience coverage, placement, safe mounting, clean output and venue power. Cabinet count alone does not establish usable loudness.');if(q.topology==='powered')cable('Rated PA speaker mounting (if needed)',single?1:2);}
 if(special&&q.topology==='powered'&&!q.speakerUnits)missing.push('Choose one cabinet, two separate cabinets or a boxed pair.');
 if(q.topology==='powered'&&boxedPair) cable('Link cable if required (confirm package contents)');
 if(q.topology==='powered'&&signal&&q.speaker){
  // Retail quantity does not change the physical channel wiring.
  const inputs=p(sp,'speaker')?.specifications?.physicalInputTypes||[];
  const matched=receivingInputs.includes(signal);
  const adapt=analogSignal(signal)&&receivingInputs.includes(signal==='jack'?'rca':'jack');
  const target=matched?signal:adapt?(signal==='jack'?'rca':'jack'):null;
  if(!target){
   missing.push('Confirm a compatible speaker input or choose a converter');
   warnings.push('No matching '+ports[signal]+' input is documented here. '+(inputs.length?'Listed connections include '+inputs.join(', ').replaceAll('_',' ')+'. ':'')+'Check the manual before buying cables. A plug adapter cannot convert digital audio to analogue.');
  }else if(signal==='bluetooth'){
   warnings.push('Pair the source and speaker directly; verify Bluetooth reception and latency. No signal cable is required for this connection.');
  }else if(digitalSignal(signal)){
   cable(ports[signal]+' cable');
   warnings.push('Use the corresponding digital input. Confirm the supported format and how both channels reach the speakers.');
  }else{
   const route=ports[signal]+' to '+ports[target];
   warnings.push('Use the '+ports[target]+' line input. '+(adapt?'Choose a stereo adapter lead with the correct ends. ':'')+'Keep left and right channels separate.');
   if(single)cable(route+' lead (verify stereo input or suitable summing device)');
   else if(boxedPair)cable(route+' stereo cable set');
   else if(signal==='jack')cable(route+' stereo breakout lead (left and right ends)');
   else cable(route+' individual channel lead',2);
  }
 }
 return {chain,parts,missing:[...new Set(missing)],warnings:[...new Set(warnings)],blocked:[...new Set(blocked)],conversion,volume,
 status:blocked.length?'blocked':missing.length?'missing':warnings.length?'conditional':'proposed'};
}
export function digitalCosts(plan,q){
 const rows=plan.parts.map(part=>{
  const basis=part.role==='speaker'?'|'+(q.speakerUnits||'unconfirmed')+'|'+part.count:'';
  const key=q.region+'|'+part.role+'|'+part.id+basis,ownershipKey=part.role+'|'+part.id+basis;
  const owned=Math.min(part.count,Math.max(0,Math.floor(Number(q.owned?.[ownershipKey])||0)));
  const quantity=part.count-owned,raw=q.quotes?.[key];
  const price=raw!==undefined&&raw!==null&&String(raw).trim()!==''&&Number.isFinite(Number(raw))&&Number(raw)>=0?Number(raw):null;
  return {...part,key,ownershipKey,owned,quantity,price,amount:quantity===0?0:price===null?null:quantity*price};
 });
 const known=rows.reduce((s,r)=>s+(r.amount??0),0);
 const complete=plan.missing.length===0&&plan.blocked.length===0&&rows.every(r=>r.amount!==null);
 return {rows,known,complete,over:q.budget!==null&&q.budget!==undefined&&String(q.budget).trim()!==''&&Number.isFinite(Number(q.budget))&&Number(q.budget)>=0&&known>Number(q.budget)};
}
