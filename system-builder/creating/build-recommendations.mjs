/**
 * The Sound Question | Creating Builder v2.
 * Beginner-first equipment suggestions backed by the single shared registry.
 * Capacity is a prerequisite, never a safety/quality verdict. No fake prices,
 * product scraping, sales links or claims that an example is buyable today.
 */
import {regionalPriceLabel} from '../../equipment/price-tier-client.mjs';
import {validPricePreference} from '../../equipment/price-preference.mjs';
import {allocateRecordingInputs} from './input-allocation.mjs';
import {applyCreatingConnections,accessoryRoles} from './connection-plan.mjs';
import {applyLivePlan,allocateLiveInputs} from './live-plan.mjs';
import {resolveCreatingRole} from './role-choice.mjs';
import {assessRecordingChain} from '../../equipment/recording-chain-check.mjs';

export const CREATING_GOALS=Object.freeze({
  vocal:{name:'Record vocals or a voice track',count:1,why:'Record one voice, with room for backing tracks or extra takes.'},
  songwriter:{name:'Record singing and instruments',count:1,why:'Record one part at a time, or add inputs when playing and singing together.'},
  drums:{name:'Record an acoustic drum kit',count:4,why:'Choose how many microphones will capture the kit at the same moment.'},
  band:{name:'Record a band or rehearsal',count:4,why:'Decide how many microphones and independent parts will record together.'},
  podcast:{name:'Record a podcast or interview',count:2,why:'Plan microphones for the people in the room and a way to monitor playback.'},
  stream:{name:'Stream, game or make videos',count:1,why:'Capture a voice plus computer/guest audio using an appropriate software route.'},
  live:{name:'Amplify a live performance or event',count:2,why:'Build a signal path to speakers for the audience and monitoring for performers.'}
});
export const DEFAULT_GOAL_COUNTS=Object.freeze(Object.fromEntries(
  Object.entries(CREATING_GOALS).map(([key,item])=>[key,item.count])
));
const fact=(record,key)=>record?.facts?.[key]?.value??null;
const has=(r,category)=>r?.categories?.includes(category)===true;
const evidence=r=>r?.evidence?.find(e=>/^https:\/\//.test(e.url))?.url||null;
const roles=r=>r?.profiles?.flatMap(p=>Array.isArray(p.roles)?p.roles:[])||[];
const category=(catalog,kind)=>catalog.records.filter(r=>has(r,kind));
const shoppingReviewed=record=>!record.profiles.some(p=>
  ['comparison_only','recording_capacity'].includes(p.specifications?.calculationScope));
const from=(catalog,id)=>catalog.records.find(r=>r.id===id)||null;
const micRoles={
  vocal:['vocals','studio_vocals','recorded_vocals','spoken_word'],
  songwriter:['studio_vocals','acoustic_instruments','instrument_mic','recorded_vocals'],
  drums:['instrument_mic','stage','acoustic_instruments'],
  band:['live_vocals','stage','instrument_mic'],
  podcast:['podcasting','spoken_word','streaming'],
  stream:['streaming','content_creation','spoken_word','podcasting','on_camera','mobile_video','vlogging','wearable'],
  live:['live_vocals','stage','recorded_vocals']
};
const routeSupports=(r,route)=>r?.connections?.outputs?.some(p=>
  route==='usb'?p.type.includes('usb'):
  route==='camera_trs'?p.type==='3_5mm_trs_mic':
  route==='phone_trrs'?p.type==='3_5mm_trrs_mic':
  p.type==='xlr_3pin'||p.type.includes('xlr_3pin'))||false;
// Connector and phantom requirements are separate; a matching plug is not proof of safety.
function microphoneChecks(record,route){
 if(!record)return ['Exact microphone connector and power requirements are unknown. Verify before connecting.'];
 const output=record.connections?.outputs?.map(p=>p.type.replaceAll('_',' ')).join(', ')||'not documented';
 const checks=['Documented microphone outputs: '+output+'.'];
 if(!routeSupports(record,route)){
  checks.push('The selected microphone does not have a documented '+route.toUpperCase()+' output for this route. Keep the selection but resolve the connection before use.');
  checks.push('Resolve the connection before determining the power requirement for this path.');
  return checks;
 }
 if(route==='xlr'){
  const phantom=fact(record,'requires48v');
  checks.push(phantom===true?'Requires 48 V phantom power through the XLR connection. Verify which input sockets receive power.':phantom===false?'48 V phantom power is not required by this microphone. Check the actual wiring and shared phantom switching before enabling power.':'48 V phantom power requirement is unknown. Verify the exact microphone before enabling power.');
 }else if(route==='usb')checks.push('Verify USB data connection, power and host support. XLR phantom power does not power a USB microphone.');
 else checks.push('Verify the exact microphone input, adapter wiring and plug-in power or battery requirements.');
 return checks;
}
function equipmentItem(record,{prices,region,reason}={}){
  if(!record)return null;
  const tier=regionalPriceLabel(prices,record.id,{region:region||'CA'});
  return {id:record.id,model:record.model,source:evidence(record),
    unitsPerRetailPackage:fact(record,'unitsPerRetailPackage'),
    priceCategory:tier?.label||null,priceRegion:tier?.region||null,
    tierDate:tier?.asOf||null,reason:reason||null};
}
const needs={mic:'microphone',capture:'audio_interface',headphones:'headphone',monitors:'speaker',pa:'speaker'};
const safeOwned=(catalog,owned,kind)=>{
  const id=typeof owned?.[kind]==='string'?owned[kind]:'';
  const picked=id?from(catalog,id):null;
  const cat=kind==='capture'?['audio_interface','mixer_recorder']:
    kind==='monitors'||kind==='pa'?['speaker']:[needs[kind]];
  if(kind==='monitors'&&fact(picked,'speakerKind')!=='powered_studio_monitor')return null;
  if(kind==='pa'&&fact(picked,'speakerKind')!=='powered_pa_speaker')return null;
  return picked&&cat.some(c=>has(picked,c))?picked:null;
};
const customOwned=(ownedNames,kind)=>
  typeof ownedNames?.[kind]==='string'?ownedNames[kind].trim().slice(0,110):'';
function sorted(candidates,score,prices,region,preference){
  const wanted=validPricePreference(preference);
  return candidates.map((r,i)=>{
    const category=regionalPriceLabel(prices,r.id,{region});
    return {r,i,score:score(r),matched:wanted!=='any'&&category?.tier===wanted?1:0};
  }).sort((a,b)=>(b.score+b.matched*4)-(a.score+a.matched*4)||a.i-b.i)
    .map(x=>x.r);
}
function microphoneRank(record,mode){
  const tags=roles(record);
  let score=0;
  for(const [i,role] of (micRoles[mode]||[]).entries())
    if(tags.includes(role))score=Math.max(score,15-i*2);
  // A creator's requested output and use are more important than a generic
  // "premium" brand. No price, tonal character or noise rejection score.
  if(mode==='stream'&&tags.includes('streaming'))score+=6;
  if(mode==='podcast'&&tags.includes('podcasting'))score+=4;
  return score;
}
function captureQualifies(record,{count,independent,live,phantom,directSources=[],liveDI=0}){
  if(!has(record,'audio_interface')&&!has(record,'mixer_recorder'))return false;
  const preamps=fact(record,'micPreampCount');
  if(!Number.isInteger(preamps)||preamps<count)return false;
  if(phantom&&fact(record,'hasPhantom48v')!==true)return false;
  if(directSources.length&&(live?allocateLiveInputs(record,count,directSources,liveDI):allocateRecordingInputs(record,count,directSources,independent)).status!=='documented')return false;
  if(live){
    // A live mixer needs a documented output route, not just USB to a laptop.
    return has(record,'mixer_recorder')&&record.connections.outputs.some(x=>/main|master/.test(x.type));
  }
  const channels=fact(record,'computerRecordingInputs');
  if(!Number.isInteger(channels)||channels<1)return false;
  if(independent&&count>1){
    if(channels<count||fact(record,'usbRecordingMode')==='stereo_mix_only')return false;
  }
  return true;
}
function captureRank(record,{mode,count,independent}){
  let score=has(record,mode==='live'?'mixer_recorder':'audio_interface')?20:9;
  if(independent&&count>1&&['multitrack','independent_mono_channels'].includes(fact(record,'usbRecordingMode')))score+=15;
  if(!independent&&count>1&&fact(record,'usbRecordingMode')==='stereo_mix_only')score+=6;
  if(mode==='stream'&&fact(record,'loopback')===true)score+=9;
  if(mode==='podcast'&&count>1&&fact(record,'usbRecordingMode')==='multitrack')score+=5;
  const extra=fact(record,'micPreampCount');
  if(Number.isInteger(extra))score+=Math.max(0,5-Math.abs(extra-count));
  return score;
}
const headphoneStyles=new Map([
 ['Sony MDR-7506','closed'],['Audio-Technica ATH-M50x','closed'],
 ['Audio-Technica ATH-M40x','closed'],['AKG K371','closed'],
 ['Shure SRH440A','closed'],['FiiO FT1','closed'],
 ['beyerdynamic DT 770 PRO (80 Ω)','closed'],['Shure SE215','iem'],
 ['Moondrop Chu II','iem'],['Sennheiser HD 560S','open'],
 ['Sennheiser HD 600','open'],['Grado SR80x','open'],
 ['Grado SR60x','open'],['Grado SR80e','open'],
 ['Koss KSC75','open'],['Koss Porta Pro (wired)','open']
]);
const headphoneStyle=r=>headphoneStyles.get(r.model)||'unknown';
function headphoneRank(record,mode){
  const tags=roles(record),style=headphoneStyle(record);
  let score=style==='closed'?16:style==='iem'?9:0;
  if(tags.includes('studio_tracking')||tags.includes('tracking'))score+=12;
  if(mode==='podcast'&&tags.includes('podcast_monitoring'))score+=5;
  if(tags.includes('recording_monitoring'))score+=7;
  if(mode==='stream'&&style==='iem')score+=5;
  return score;
}
const micStyle=r=>r?.profiles?.find(p=>p.category==='microphone')?.specifications?.capsule||'unknown';
const maker=r=>r.model.split(/\s+/)[0].toLowerCase();
function diverse(candidates,selected,key,count){
  const rest=candidates.filter(r=>r.id!==selected?.id);
  const chosen=selected?[selected]:[];
  const result=[];
  while(rest.length&&result.length<count){
    let best=-1,bestScore=-Infinity;
    for(let i=0;i<rest.length;i++){
      const r=rest[i];
      const seen=[...chosen,...result];
      const differentMaker=!seen.some(x=>maker(x)===maker(r));
      const differentStyle=key==='mic'?!seen.some(x=>micStyle(x)===micStyle(r)):
        key==='headphones'?!seen.some(x=>headphoneStyle(x)===headphoneStyle(r)):false;
      const score=(differentMaker?5:0)+(differentStyle?9:0)-i*.02;
      if(score>bestScore){best=i;bestScore=score}
    }
    result.push(rest.splice(best,1)[0]);
  }
  return result;
}
function stage(key,title,purpose,{pick=null,alternatives=[],quantity=1,need='research',
  checks=[],detail='',included=false}={}){
  return {key,title,purpose,pick,alternatives,quantity,need,checks,detail,included};
}
function explicitRole(catalog,key,choice,candidates=[]){
  return resolveCreatingRole({choice,records:catalog.records,candidates,
    acceptsRole:r=>safeOwned(catalog,{[key]:r.id},key)===r});
}
function buildStage(catalog,{key,title,purpose,owned,ownedNames,candidates,prices,region,
  quantity=1,reason='',checks=[],alternatives=2,roleChoices={}}){
  const explicit=roleChoices[key]?explicitRole(catalog,key,roleChoices[key],candidates):null;
  const own=safeOwned(catalog,owned,key),custom=customOwned(ownedNames,key);
  const chosen=explicit?(explicit.pick?.id?explicit.pick:null):own||(!custom?candidates[0]||null:null);
  const manual=explicit?(explicit.pick&&!explicit.pick.id?explicit.pick.model:''):custom;
  const selectionState=explicit?.selectionState||(own||custom?'retained':chosen?'example':'missing');
  let need=selectionState==='retained'?'reuse':chosen?'research':'verify';
  const pick=chosen?equipmentItem(chosen,{prices,region,reason:explicit?.reason||reason}):
    manual?{id:null,model:manual,source:null,priceCategory:null,
      reason:'This model is not in our verified catalogue. Check its actual specifications.'}:null;
  const chosenAlternatives=diverse(candidates,chosen,key,alternatives);
  // Preserve the established exact Yamaha comparison family while allowing
  // new monitor models in the main choice/alternatives. No sonic rank implied.
  if(key==='monitors')for(const id of ['research/speaker/yamaha-hs5-studio','research/speaker/yamaha-hs7-studio','research/speaker/yamaha-hs8-studio']){
    const record=candidates.find(r=>r.id===id);
    if(record&&record.id!==chosen?.id&&!chosenAlternatives.some(r=>r.id===id))chosenAlternatives.push(record);
  }
  const optionList=chosenAlternatives
    .map(x=>equipmentItem(x,{prices,region,reason:key==='mic'?
      'Another microphone design or maker for your selected recording route; compare room fit, connection and real cost.':
      key==='headphones'?'Another listening fit to investigate; isolation, comfort and output needs vary.':
      'Different model with documented input/output capacity; compare monitoring and host setup.'}));
  const cabinetStage=key==='monitors'||key==='pa';
  const cabinetCount=cabinetStage?quantity:null;
  const pack=pick?.unitsPerRetailPackage;
  const purchaseQuantity=cabinetStage&&Number.isInteger(pack)&&pack>0?Math.ceil(quantity/pack):quantity;
  return {...stage(key,title,purpose,{pick,alternatives:optionList,quantity:purchaseQuantity,need,checks,
    detail:explicit?.reason||(need==='research'?'Example to investigate before buying; not a sale or availability claim.':
      need==='reuse'?'Use what you own if its documented connections and capacity suit this plan.':'No verified catalogue candidate meets all requested requirements.')}),cabinetCount,selectionState};
}
function generic(key,title,purpose,detail,{quantity=1,need='research'}={}){
  return stage(key,title,purpose,{quantity,need,detail});
}
const lessonsFor={
  vocal:['/decoder/microphone-types/','/decoder/audio-interfaces-mixers/','/decoder/recording-sources/'],
  songwriter:['/decoder/recording-sources/','/decoder/audio-interfaces-mixers/','/decoder/mixing-soundstage/'],
  drums:['/decoder/microphone-types/','/decoder/audio-interfaces-mixers/','/decoder/mixing-soundstage/'],
  band:['/decoder/audio-interfaces-mixers/','/decoder/mixing-soundstage/'],
  podcast:['/decoder/microphone-types/','/decoder/audio-interfaces-mixers/'],
  stream:['/decoder/audio-interfaces-mixers/','/decoder/recording-sources/'],
  live:['/decoder/speaker-types/','/decoder/audio-interfaces-mixers/','/decoder/microphone-types/']
};

function recordingSetupGuide({mode,count,requestedRoute,route,mic,capture,captureReady,independent}){
  if(mode==='live')return null;
  const steps=[],monitoring=[],links=[];
  const micName=mic?.model||'the selected microphone';
  const captureName=capture?.model||'the selected recording interface';
  const xlr=route==='xlr'&&routeSupports(mic,'xlr');
  const dualOutput=routeSupports(mic,'usb')&&routeSupports(mic,'xlr');
  const duo=capture?.model==='M-Audio M-Track Duo';
  if(requestedRoute==='usb'&&count>1&&route==='xlr')
    steps.push('This suggested two-microphone setup uses XLR connections instead of two separate USB microphone devices.');
  if(route==='xlr'){
    if(xlr&&captureReady){
      steps.push('Connect '+count+' × '+micName+' by XLR cable to '+count+' separate microphone inputs on '+captureName+'.');
      steps.push('Connect the interface to the computer by USB.');
      if(dualOutput)steps.push('The microphones also have USB sockets, but this setup uses their XLR outputs.');
      if(independent)steps.push('In the recording program, assign each interface input to its own mono track so you can edit the voices separately afterward.');
    }else if(xlr){
      steps.push('Confirm that the interface or recorder supports all '+count+' microphones in the same session before connecting them. Check the input count and recording mode.');
    }else steps.push('The selected microphone does not have a verified XLR output. Confirm a compatible XLR model before connecting it to the interface.');
    if(duo&&count===2&&captureReady){
      monitoring.push('Set the M-Track Duo to Direct Mono to hear both microphones together with low latency. Direct Stereo sends input 1 to the left and input 2 to the right instead.');
      monitoring.push('The Duo has one headphone output. If both people need headphones, a suitable splitter or headphone distribution amplifier can share the mix; they will not have independently controlled mixes from the Duo alone.');
      links.push({label:'M-Audio M-Track Duo inputs and monitoring',url:'https://www.m-audio.com/audio-midi-interfaces/m-track-duo.html'});
    }else if(count>1)monitoring.push('Confirm the interface can monitor all selected inputs. If both people need headphones, check its number of headphone outputs.');
  }else if(!routeSupports(mic,route)){
    steps.push('Check the microphone’s documented output and choose a matching input before connecting it.');
  }else if(route==='usb'){
    steps.push('Connect '+micName+' directly to the computer by USB. No separate microphone interface is needed for this mic.');
    monitoring.push('Check the microphone’s headphone monitoring features and select its input in the recording software.');
  }else{
    steps.push('Connect the microphone through the compatible '+(route==='camera_trs'?'camera mic input':'phone mic input / adapter')+'. A desktop XLR interface is not used for this route.');
  }
  if(mode==='vocal'){
    steps.push('Position the microphone securely, use a pop filter if needed, and start with the input gain and headphone volume low. Raise the input gain while singing at the loudest expected level; leave room below clipping.');
    steps.push('Select the actual recording input in the recording program, make a short test take, and listen back for clipping, room noise and unwanted monitoring feedback before recording the full performance.');
  }
  // Additional Windows device-routing warnings belong ONLY to genuinely
  // independent USB microphone setups, not to a normal two-XLR Duo.
  if(requestedRoute==='usb'&&count>1){
    monitoring.push('If you instead plug both microphones separately into Windows by USB, they appear as separate audio devices. Recording both and monitoring a shared mix can require extra software routing. That is not how this recommended XLR setup is wired.');
    links.push({label:'Audacity: recording from multiple devices',url:'https://manual.audacityteam.org/man/faq_recording_how_to_s.html'});
  }
  if(dualOutput&&mic?.model==='Audio-Technica ATR2100x-USB')
    links.push({label:'Audio-Technica ATR2100x-USB output connections',url:'https://docs.audio-technica.com/us/P52830_01_ATR2100x_USB_UM.pdf'});
  return {steps,monitoring,links};
}

export function buildCreatingSystem(catalog,{
  mode='vocal',microphoneCount=1,independentTracks=false,micConnection='xlr',
  includeMonitors=false,region='CA',pricePreference='any',prices=null,
  owned={},ownedNames={},mixedPhantom=false,mixedIds=null,directSources=[],roleChoices={},connectionPlan={}
}={}){
  if(!Array.isArray(catalog?.records))throw new TypeError('Shared equipment catalogue required');
  if(!CREATING_GOALS[mode])throw new RangeError('Unknown creating goal');
  const count=Number(microphoneCount);
  if(!Number.isInteger(count)||count<0||count>32||(!count&&!directSources.length))
    throw new RangeError('Choose 1 to 32 microphones at once');
  const live=mode==='live';
  const totalSources=count+directSources.reduce((n,s)=>n+(s.type==='stereo'?2:1),0);
  const independent=!live&&Boolean(independentTracks)&&totalSources>1;
  const supportedRoutes=['usb','xlr','camera_trs','phone_trrs'];
  const routeRequested=supportedRoutes.includes(micConnection)?micConnection:'xlr';
  const chosenPath=routeRequested!=='xlr'&&count===1&&!live&&!directSources.length?routeRequested:'xlr';
  const messages=[],stages=[],notes=[];
  let selectedCapture=null;
  let captureReady=false;
  if(routeRequested!=='xlr'&&count>1)
    messages.push('For several microphones at once, this example uses XLR microphones and an appropriate multichannel capture device. Multiple USB, camera or phone microphones cannot be treated as a simple independent multitrack setup.');
  const micCandidates=sorted(category(catalog,'microphone').filter(r=>shoppingReviewed(r)&&routeSupports(r,chosenPath)),
    r=>microphoneRank(r,mode),prices,region,pricePreference);

  const micStage=buildStage(catalog,{key:'mic',title:count===1?'Microphone':'Microphones',
    purpose:mode==='drums'?'Turn the drum kit into recordable sound. Different positions may need different microphones.':
      mode==='live'?'Pick up vocals or instruments so the mixer can send them to the audience.':
      'Turn speech, singing or instrument sound into an audio signal.',
    owned,ownedNames,roleChoices,candidates:micCandidates,prices,region,quantity:count,
    reason:'Selected from catalogue roles for this project; microphone tone and room fit are not scored.',
    checks:[count>1?'Quantity '+count+' is a planning placeholder. Different sources may need different microphone types.':'Placement and room sound matter as much as model choice.']});
  if(count)stages.push(micStage);
  for(const [i,s] of directSources.entries())stages.push(stage('direct_'+(i+1),s.name||'Direct source '+(i+1),s.type==='hiz'?'Instrument / high-impedance input or suitable DI':s.type==='stereo'?'Stereo line source: two independent physical channels':'Mono line-level input',{pick:s.name?{model:s.name,reason:'User-reported model and signal type; verify actual output.'}:null,need:s.owned&&s.name?'reuse':'verify',checks:['Confirm actual output level, connector, cable and input mode. Do not connect speaker-level outputs.']}));
  const mic=from(catalog,micStage.pick?.id);
  if(count)micStage.checks.push(...microphoneChecks(mic,chosenPath));
  if(count&&mixedIds===null&&mic&&!routeSupports(mic,chosenPath))
    messages.push('Your selected microphone has not been confirmed for the requested '+chosenPath.toUpperCase()+' connection. Check the exact output before purchasing anything.');
  const requiresPhantom=count>0&&(mixedIds!==null?mixedPhantom:fact(mic,'requires48v')===true);
  const directUSB=chosenPath==='usb'&&count===1&&routeSupports(mic,chosenPath);
  const directCamera=chosenPath==='camera_trs'&&routeSupports(mic,chosenPath);
  const directPhone=chosenPath==='phone_trrs'&&routeSupports(mic,chosenPath);
  const captureRule={count,independent,live,phantom:requiresPhantom,directSources,liveDI:Number(connectionPlan?.liveDI??0)};
  if(directUSB){
    stages.push(stage('capture','Computer microphone connection',
      'The chosen USB microphone can connect to the computer without a second external microphone interface.',{
      need:'included',quantity:1,detail:'Use its documented USB output. Confirm drivers, monitoring and how it appears in the recording program.',
      checks:['Do not add a second interface just because studio setups often use one.']}));
  }else if(directCamera||directPhone){
    const camera=directCamera;
    stages.push(stage('capture',camera?'Camera microphone input':'Phone microphone input / adapter',
      'The microphone is connected to the recording device rather than to a typical XLR audio interface.',{
      need:'verify',quantity:1,
      detail:camera?'Check that the exact camera has a 3.5 mm TRS MICROPHONE input supplying the required plug-in power. A headphone socket or ordinary line input is not equivalent.':
        'Confirm a compatible TRRS headset microphone input, adapter wiring and plug-in power on this exact phone. A headphone-only dongle will not record the lavalier.',
      checks:[camera?'Camera power and TRS cabling must be verified before connection.':
        'TRRS pinout and any USB-C/Lightning adapter microphone support must be checked.']}));
  }else if(chosenPath!=='xlr'){
    stages.push(stage('capture','Check the microphone connection','Find an input that matches the selected microphone’s documented output.',{need:'verify'}));
  }else{
    // Scoped owned-equipment capacity reviews do not authorize automatic shopping examples.
    const captureCandidates=sorted(catalog.records.filter(r=>captureQualifies(r,captureRule)&&shoppingReviewed(r)),
      r=>captureRank(r,{mode,count,independent}),prices,region,pricePreference);
    // A tier preference can prioritize within the same suitable equipment role.
    const ranked=captureCandidates;
    const stageCapture=buildStage(catalog,{key:'capture',
      title:live?'Mixer for the performance':'Audio interface, mixer or recorder',
      purpose:live?'Accept microphone signals, let you set levels and send a mix to the audience speakers.':
        'Accept the microphones and send their sound to the recording computer or recorder.',
      owned,ownedNames,roleChoices,candidates:ranked,prices,region,quantity:1,
      reason:'Selected only from documented microphone input capacity and recording/outputs. More channels do not mean better sound.',
      checks:[independent?'This setup needs separately recorded channels, not just a stereo USB mix.':'Check which microphones/inputs can be used at the same time.',
        'Confirm microphone connectors and appropriate gain/phantom-power switching.']});
    stages.push(stageCapture);
    const ownedCapture=safeOwned(catalog,owned,'capture');
    selectedCapture=from(catalog,stageCapture.pick?.id);
    captureReady=captureQualifies(selectedCapture,captureRule);
    if(selectedCapture&&!captureReady){
      const alternative=ranked[0];
      messages.push('Your '+selectedCapture.model+' has a known input/recording limitation or lacks enough verified facts for this request. '+(alternative?'Research '+alternative.model+' as an alternative.':'No listed device has enough documented capacity for this plan.'));
      if(alternative&&!stageCapture.alternatives.some(x=>x.id===alternative.id))
        stageCapture.alternatives.unshift(equipmentItem(alternative,{region,reason:'Alternative with documented capacity'}));
    }
    if(count>0&&selectedCapture&&(mixedIds!==null?mixedIds.length===count:mic&&routeSupports(mic,'xlr'))){
      try{
        const audit=assessRecordingChain(catalog,{
          captureDeviceId:selectedCapture.id,
          microphoneIds:mixedIds||Array.from({length:count},()=>mic.id),
          independentTracks:independent
        });
        for(const item of audit.checks){
          if(item.status==='known_limit')messages.push(item.summary+' '+item.detail);
          else if(item.status==='unverified')notes.push(item.summary+' '+item.detail);
        }
        if(audit.status!=='capacity_documented')
          notes.push('The capacity checker still requires confirmation of real input assignment and software routing.');
      }catch{notes.push('Individual inputs and wiring have not been validated for this exact combination.')}
    }
    if(!ranked.length&&!ownedCapture)
      messages.push('No model in the current catalogue documents enough appropriate inputs for all '+count+' microphones. Do not mistake an unspecified device for a recommendation.');
  }
  if(live){
    const paCandidates=sorted(category(catalog,'speaker')
      .filter(r=>shoppingReviewed(r)&&fact(r,'speakerKind')==='powered_pa_speaker'),
      r=>r.connections.inputs.some(p=>/line/.test(p.type))?9:0,prices,region,pricePreference);
    stages.push(buildStage(catalog,{key:'pa',title:'Audience PA speakers',
      purpose:'Make the mixed sound audible to the audience. These models already contain power amplifiers.',
      owned,ownedNames,roleChoices,candidates:paCandidates,prices,region,quantity:2,
      reason:'This PA speaker has a built-in amplifier. Check whether it can cover your space at a suitable volume.',
      checks:['Two cabinets are an illustrative starting quantity, not a coverage calculation.',
        'Check the audio cables, safe mounting, power outlets, feedback and whether the speakers can play clearly throughout the event.']}));
    stages.push(generic('live_monitor','Performers’ monitoring',
      'Let musicians hear themselves separately from the audience where needed.',
      'Research a floor monitor, headphone monitoring or suitable in-ear system. Confirm mixer auxiliary sends and safe stage levels.',{need:'verify'}));
    stages.push(generic('live_support','Mic stands, mixer-to-PA cables and power',
      'Connect and safely position the equipment.',
      'Plan one appropriate mic cable per XLR microphone, secure stands, speaker stands, rated power and cable routing. Specific connector types and quantities depend on the exact devices.'));
  }else{
    const headphoneCandidates=sorted(category(catalog,'headphone').filter(r=>shoppingReviewed(r)&&['closed','iem'].includes(headphoneStyle(r))),
      r=>headphoneRank(r,mode),prices,region,pricePreference);
    stages.push(buildStage(catalog,{key:'headphones',title:'Monitoring headphones',
      purpose:'Hear a backing track or the recording without speaker sound leaking into a nearby microphone.',
      owned,ownedNames,roleChoices,candidates:headphoneCandidates,prices,region,
      quantity:mode==='podcast'?count:1,alternatives:3,
      reason:'Catalogued headphone model to investigate for tracking comfort and isolation.',
      checks:['Confirm the headphone plug, output level, volume control and comfortable fit.',
        count>1?'More than one performer may need extra headphone outputs or a distribution amplifier.':'A separate headphone amplifier is not automatically needed.']}));
    stages.push(generic('software',mode==='stream'?'Streaming or video software':'Recording and editing software',
      mode==='stream'?'Combine microphone and computer/video sound for a broadcast or recording.':
        'Record, name, listen to and edit the tracks on a computer.',
      mode==='stream'&&directCamera?'Use a compatible camera recorder and video editing software. Confirm power and microphone-input setup on the camera itself.':
      mode==='stream'&&directPhone?'Record using a compatible phone app; confirm the mic input is actually detected. A headphone-only adapter will not work.':
      mode==='stream'?'Example: OBS Studio (free); check the exact operating system, audio devices and guest/game-audio routing.':
        independent||mode==='band'||mode==='drums'||mode==='songwriter'?
          'Choose a multi-track recording program (DAW). Free examples include Waveform Free and Audacity; confirm the exact editing, driver and track-routing features you need.':
          'For a simple voice take, Audacity is one free example. Check microphone input selection, recording levels and how to monitor playback.'));
    if(includeMonitors){
      const monitors=sorted(category(catalog,'speaker').filter(r=>shoppingReviewed(r)&&fact(r,'speakerKind')==='powered_studio_monitor'),
        r=>r.connections.inputs.some(p=>/xlr|trs/.test(p.type))?9:0,prices,region,pricePreference);
      stages.push(buildStage(catalog,{key:'monitors',title:'Optional studio listening speakers',
        purpose:'Listen to your edits away from headphones. They are not required just to record a microphone.',
        owned,ownedNames,roleChoices,candidates:monitors,prices,region,quantity:2,alternatives:4,
        reason:'Catalogued powered studio cabinet, not an amplifier for passive speakers.',
        checks:['Stereo normally needs two powered speaker cabinets; a two-cabinet retail package counts once. Confirm the exact package and your existing cabinet count.',
          'Check two compatible line-level outputs, volume control, mains power and space around each speaker.']}));
    }
    stages.push(generic('accessories','Stands, appropriate cables and basic room setup',
      'Position microphones and connect the capture system.',
      'For XLR microphones, plan one suitable XLR cable and stand per microphone; consider a pop filter for vocals and room-noise control. A USB microphone needs the correct USB cable instead. Verify exact connectors and cable lengths.'));
  }
  if(mode==='songwriter')notes.push('A guitar plugged straight into an interface uses an instrument input rather than another microphone preamp. If you sing and play simultaneously, check both input roles and recording channels before buying.');
  if(mode==='drums')notes.push('An electronic drum kit may need a stereo line input or MIDI instead of microphone inputs. These example microphones describe an acoustic kit only.');
  if(mode==='podcast'||mode==='stream')notes.push('Remote guests or desktop sound may need software capture/loopback. A product’s microphone count does not guarantee clean guest/game routing, echo cancellation or a mix-minus return.');
  if(mode==='stream')notes.push('Streaming and content creation can be a one-mic USB desktop setup, XLR with an interface, a powered 3.5 mm camera microphone, or a compatible phone lavalier. Those are different signal chains.');
  if(independent)notes.push('Separate tracks mean you can change the volume or edit each microphone later. A mixer with many channels may still send only one combined stereo recording to the computer.');
  else if(totalSources>1&&!live)notes.push('You chose a combined recording. Confirm the device or recording program actually creates a shared mix. Once sources are combined into one recording, you cannot independently adjust them afterward.');
  const setupGuide=recordingSetupGuide({mode,count,requestedRoute:routeRequested,route:chosenPath,mic,capture:selectedCapture,captureReady,independent});
  const purchased=stages.filter(x=>x.need==='research');
  return {
    mode,title:CREATING_GOALS[mode].name,settings:{microphoneCount:count,independentTracks:independent,
      route:chosenPath,region,pricePreference:validPricePreference(pricePreference)},
    stages,purchased,alreadyOwned:stages.filter(x=>x.need==='reuse'),messages,notes,setupGuide,
    lessons:lessonsFor[mode],
    disclaimer:'These are equipment ideas and a checklist to help you plan, not a guarantee that everything will work together. Check current local prices, stock, cables and connections before buying.'
  };
}

/** Automatic planning preserves owned items, and labels proposed replacements. */
export function buildCreatingProposal(catalog,input={}){
 const count=Number(input.microphoneCount??1),mode=input.mode||'vocal';
 const directSources=Array.isArray(input.directSources)?input.directSources:[];
 const owned={...(input.owned||{})},changes=[],kept=[];
 const roleChoices=input.roleChoices||{};
 const selectedRole=key=>roleChoices[key]?explicitRole(catalog,key,roleChoices[key]).pick:safeOwned(catalog,owned,key);
 const micChoice=selectedRole('mic'),captureChoice=selectedRole('capture');
 const mic=micChoice?.id?micChoice:null,capture=captureChoice?.id?captureChoice:null;
 const automatic=!input.micConnection||input.micConnection==='auto';
 let route=input.micConnection;
 if(automatic){
  route=input.directSources?.length?'xlr':count>1||mode==='live'?'xlr':mic?((capture&&routeSupports(mic,'xlr'))?'xlr':(['usb','xlr','camera_trs','phone_trrs'].find(x=>routeSupports(mic,x))||'xlr')):mode==='stream'&&!capture?'usb':'xlr';
  changes.push('We chose '+(route==='usb'?'a USB microphone that connects straight to the computer':route==='xlr'?'microphones connected to a recording box using XLR cables':route==='camera_trs'?'the microphone socket on a compatible camera':'a compatible phone microphone connection')+'.');
 }
 const slots=Array.isArray(input.individualSources)&&Number.isInteger(count)&&count>1&&count<=32?Array.from({length:count},(_,i)=>input.individualSources[i]||{}):null;
 const selections=slots?.map((slot,i)=>{
  const fallback=i===0&&!slot.id;
  const selected=fallback?mic:from(catalog,slot.id);
  const record=has(selected,'microphone')?selected:null;
  const name=slot.id==='manual'?String(slot.name||'').trim():fallback?(roleChoices.mic?(micChoice&&!micChoice.id?micChoice.model:''):customOwned(input.ownedNames,'mic')):'';
  return {record,name,position:String(slot.position||'').trim()||'Microphone '+(i+1),owned:fallback?Boolean(record||name)&&roleChoices.mic?.state!=='planned':Boolean(slot.owned)};
 })||null;
 const mixedIds=selections?selections.filter(x=>x.record&&routeSupports(x.record,'xlr')).map(x=>x.record.id):null;
 const mixedPhantom=selections?.some(x=>fact(x.record,'requires48v')===true)||false;
 const build=()=>buildCreatingSystem(catalog,{...input,mode,microphoneCount:count,micConnection:route,owned,mixedIds,mixedPhantom});
 let plan=build();
 if(!selections&&!roleChoices.mic&&automatic&&mic&&!routeSupports(mic,plan.settings.route)&&['usb','xlr','camera_trs','phone_trrs'].some(x=>routeSupports(mic,x))){
  delete owned.mic;const candidate=build(),replacement=candidate.stages.find(x=>x.key==='mic')?.pick;
  if(replacement){kept.push(mic.model);changes.push('Keep '+mic.model+' for another suitable job. This plan needs a different microphone connection; the proposed example uses '+replacement.model+'.');plan=candidate;}else owned.mic=mic.id;
 }
 const actualMic=()=>from(catalog,plan.stages.find(x=>x.key==='mic')?.pick?.id);
 const rule=()=>({count,independent:plan.settings.independentTracks,live:mode==='live',phantom:count>0&&(selections?mixedPhantom:fact(actualMic(),'requires48v')===true),directSources,liveDI:Number(input.connectionPlan?.liveDI??0)});
 const c=plan.stages.find(x=>x.key==='capture');
 if(!roleChoices.capture&&capture&&plan.settings.route==='xlr'&&c?.pick?.id===capture.id&&!captureQualifies(capture,rule())){
  delete owned.capture;const candidate=build(),replacement=candidate.stages.find(x=>x.key==='capture')?.pick;
  if(replacement){kept.push(capture.model);changes.push('Your '+capture.model+' is not documented to handle this recording job. Keep it for smaller jobs; the proposed recording box is '+replacement.model+'.');plan=candidate;}else owned.capture=capture.id;
 }else if(capture&&c?.need==='included'){kept.push(capture.model);changes.push('You do not need to use your '+capture.model+' with this USB microphone. Keep it for other recordings.');}
 const actualCapture=from(catalog,plan.stages.find(x=>x.key==='capture')?.pick?.id);
 const documented=Boolean(actualMic()&&routeSupports(actualMic(),plan.settings.route)&&(plan.settings.route==='xlr'?captureQualifies(actualCapture,rule()):plan.settings.route==='usb'));
 const individualComplete=selections?selections.length===count&&mixedIds.length===count:count===0||Boolean(actualMic()&&routeSupports(actualMic(),plan.settings.route));
 if(selections){
  const candidates=sorted(category(catalog,'microphone').filter(r=>shoppingReviewed(r)&&routeSupports(r,'xlr')),r=>microphoneRank(r,mode),input.prices,input.region,input.pricePreference);
  const individual=selections.map((x,i)=>stage('mic_'+(i+1),x.position,'Individual source microphone',{
   pick:x.record?equipmentItem(x.record,{prices:input.prices,region:input.region,reason:'Selected for this individual source; confirm placement and connection.'}):x.name?{model:x.name,reason:'Unlisted model; verify connector and power.'}:null,
   need:x.record&&routeSupports(x.record,'xlr')?(x.owned?'reuse':'research'):x.name&&x.owned?'reuse':'verify',
   alternatives:diverse(candidates,x.record,'mic',2).map(r=>equipmentItem(r,{prices:input.prices,region:input.region,reason:'XLR microphone option for this position; compare placement, power and cost before choosing.'})),
   checks:[x.record&&routeSupports(x.record,'xlr')?'Confirm input assignment and gain.':'Confirm an actual compatible microphone, connector and power before recording.',...microphoneChecks(x.record,'xlr')]
  }));
  for(const [i,s] of individual.entries())s.selectionState=s.pick?(selections[i].owned?'retained':'planned'):'missing';
  const complete=selections.length===count&&mixedIds.length===count;
  plan.stages.splice(plan.stages.findIndex(x=>x.key==='mic'),1,...individual);
  plan.purchased=plan.stages.filter(x=>x.need==='research');plan.alreadyOwned=plan.stages.filter(x=>x.need==='reuse');
  if(mode!=='live')plan.setupGuide={steps:['Assign each selected XLR microphone to its own suitable microphone preamp. Verify phantom power requirements and individual input assignment before connecting.',complete?'Confirm the recording device has sufficient documented input capacity and configure the desired track routing.':'Select or verify every individual source before treating this as a complete recording path.'],monitoring:['Confirm headphone outputs and monitoring mixes for the actual performers.'],links:[]};
  if(!complete)plan.messages.push('Individual microphone positions remain unresolved. Do not buy multiple copies of an example microphone or assume unlisted models are compatible.');
   }
 if(mode!=='live'&&(directSources.length||selections)){
  const labels=selections?selections.map(x=>x.position+(x.record?' — '+x.record.model:x.name?' — '+x.name:' — model not selected')):
   actualMic()?[actualMic().model]:[];
  const allocation=allocateRecordingInputs(actualCapture,count,directSources,plan.settings.independentTracks,labels);
  const lines=allocation.assignments.map(x=>x.label+' → physical input '+x.channel+' ('+x.role+')');
  const steps=[...(selections?plan.setupGuide.steps:[]),allocation.reason];
  if(!individualComplete)steps.push('These are planned input roles only. Resolve the microphone connections before using this allocation.');
  steps.push(...lines,'Set the appropriate input mode and gain. Assign recording tracks separately from the physical input numbers.');
  if(plan.settings.independentTracks)steps.push('In the recording software, verify each named source reaches its own recording track. Physical input numbers do not establish track routing.');
  else if(count+directSources.reduce((n,s)=>n+(s.type==='stereo'?2:1),0)>1)steps.push('For a combined recording, verify that the device or recording software creates a shared mix of the selected sources. Physical input numbers do not establish which signals are mixed.');
  plan.setupGuide={...plan.setupGuide,steps};
  if(allocation.status!=='documented')plan.messages.push(allocation.reason);
 }
 if(input.recordingHost&&mode!=='live'){
  const host=input.recordingHostName?.trim();
  plan.stages.splice(plan.stages.findIndex(x=>x.key==='software'),0,stage('recording_host','Recording destination',input.recordingHost==='computer'?'Computer with compatible USB audio, drivers and recording software':input.recordingHost==='recorder'?'Standalone recorder: verify the actual routing, track count and media':input.recordingHost==='camera'?'Camera or phone: verify microphone input/adapter and app':'Select the actual recording destination',{pick:host?{model:host,reason:'User-reported device; compatibility is not certified.'}:null,need:'verify'}));
 }
 plan.purchased=plan.stages.filter(x=>x.need==='research');plan.alreadyOwned=plan.stages.filter(x=>x.need==='reuse');
 const software=plan.stages.find(s=>s.key==='software');
 if(software&&input.softwareName?.trim()){
  software.pick={model:input.softwareName.trim().slice(0,110),reason:'User-selected program; verify actual device support and routing.'};
  software.need='verify';software.selectionState=input.softwareOwned?'retained':'planned';
 }
 plan=applyCreatingConnections(catalog,plan,input);
 plan=applyLivePlan(catalog,plan,input,accessoryRoles);
 if(plan.stages.find(s=>s.key==='capture')?.need==='included'&&actualMic())plan.stages.find(s=>s.key==='capture').includedBy=actualMic().model+' USB microphone';
 return {...plan,proposal:{changes,kept,documented:directSources.length?individualComplete&&captureQualifies(actualCapture,rule())&&directSources.every(s=>s.name):selections?individualComplete&&captureQualifies(actualCapture,rule()):documented,automatic}};
}
