// Explicit recording connection requirements. Port counts are not proof of routing,
// headphone drive, host driver support, or independently controlled monitor mixes.
import {identityAccessoryStage,identityRecordingHost} from './accessory-selection.mjs';
export const accessoryRoles=Object.freeze({
 mic_cables:'XLR microphone cables',stands:'Microphone stands / mounts',
 instrument_cables:'Instrument connections',line_cables:'Line channel connections',
 host_cable:'Recording-device cable / adapter',distribution:'Headphone distribution',
 distribution_link:'Distribution input connection',monitor_cables:'Studio speaker line connections',
 power:'Power supplies / charging and outlets'
});
const stage=(key,title,purpose,extra={})=>({key,title,purpose,need:'verify',quantity:1,pick:null,checks:[],alternatives:[],detail:'',...extra});
const record=(catalog,id)=>catalog.records.find(r=>r.id===id);
export function documentedHeadphoneOutputs(device){
 if(device?.id==='research/audio_interface/maudio-mtrack-duo')return 1; // M-Track Duo source already cited in recordingSetupGuide.
 const types=device?.connections?.outputs?.map(p=>p.type)||[];
 if(types.includes('one_front_6_35mm_stereo_headphone_output'))return 1;
 return null;
}
function accessory(key,qty,purpose,detail,parts,region){
 const data=parts?.[key]||{},name=String(data.name||'').trim().slice(0,110);
 const n=Number(data.owned),owned=Number.isInteger(n)&&n>=0?Math.min(n,qty):0;
 const raw=String(data.quote??'').trim(),price=raw!==''&&Number.isFinite(Number(raw))&&Number(raw)>=0&&data.region===region?Number(raw):null;
 return stage(key,accessoryRoles[key],purpose,{quantity:qty,ownedQuantity:owned,purchaseQuantity:qty-owned,
  pick:name?{model:name,reason:'User-reported choice; confirm the actual connectors, rating and package.'}:null,
  need:name&&owned===qty?'reuse':'verify',detail,
  unitQuote:price,quoteRegion:region,checks:['Confirm the physical fit, signal direction, rating and any included parts before connecting or buying.']});
}
export function applyCreatingConnections(catalog,plan,input){
 const cfg=input.connectionPlan;
 if(!cfg||plan.mode==='live')return plan;
 const route=plan.settings.route,count=plan.settings.microphoneCount,direct=input.directSources||[];
 const capture=record(catalog,plan.stages.find(x=>x.key==='capture')?.pick?.id);
 const mic=record(catalog,plan.stages.find(x=>x.key==='mic')?.pick?.id);
 const region=plan.settings.region,parts=cfg.parts||{},identity=cfg.accounting==='identity';
 const stages=plan.stages.filter(x=>x.key!=='accessories');
 const add=(key,qty,purpose,detail)=>{if(qty>0)stages.push(identity?identityAccessoryStage(key,accessoryRoles[key],purpose,qty,detail,parts[key]):accessory(key,qty,purpose,detail,parts,region));};
 const host=input.recordingHost||'unknown',hostName=String(input.recordingHostName||'').trim();
 const hostStage=stages.find(s=>s.key==='recording_host');
 const usbPath=route==='xlr'||route==='usb',cameraPath=route==='camera_trs'||route==='phone_trrs';
 const hostMismatch=(host==='computer'&&cameraPath)||(host==='camera'&&usbPath);
 const hostMessage=hostMismatch?'The selected recording destination does not match the illustrated connection. A supported adapter or different capture route must be verified; do not assume USB audio or microphone power works.':
  host==='computer'?'Confirm USB audio support, operating-system drivers, recording software and separate track routing on the exact computer.':
  host==='recorder'?'Confirm the exact recorder accepts the selected signals and records the required independent tracks to its supported media.':
  host==='camera'?'Confirm the actual camera or phone microphone input, plug-in power, adapter wiring and recording app.':
  'Choose the recording destination before relying on the capture path.';
 if(hostStage&&identity)stages[stages.indexOf(hostStage)]=identityRecordingHost(hostStage,{name:hostName,retained:cfg.hostOwned===true,detail:hostMessage});
 else if(hostStage){hostStage.detail=hostMessage;hostStage.need='verify';if(hostName&&cfg.hostOwned)hostStage.ownedQuantity=1;hostStage.purchaseQuantity=hostStage.ownedQuantity?0:1;}
 plan.messages.push(hostMessage);
 if(hostMismatch||host!=='computer')plan.setupGuide.steps=plan.setupGuide.steps.filter(s=>!/computer|recording program|USB/.test(s)).concat(hostMessage);
 // App playback and call returns are separate from physical microphone channels.
 if(['podcast','stream'].includes(plan.mode)){
  const desktop=['software','loopback'].includes(cfg.desktopAudio)?cfg.desktopAudio:'none';
  const guest=cfg.remoteGuest===true;
  const device=route==='usb'?mic:route==='xlr'?capture:null;
  const label=device?.model||'the selected recording device';
  const addRoute=(key,title,purpose,detail,checks)=>{
   stages.push(stage(key,title,purpose,{detail,checks}));
   plan.setupGuide.steps.push(detail);
  };
  if(desktop!=='none'){
   const support=device?.facts?.loopback?.value;
   const detail=host!=='computer'?'Computer audio has been requested, but the selected destination is not a computer. Identify a separate supported audio route or change the destination before relying on this plan.':
    desktop==='software'?'Capture the game or app once in your recording program, separately from the microphone. Select the actual playback device or application and check its recording meter.':
    support===true?label+' has documented loopback. Select the supported return input in the recording software and test whether the desired app audio is included.':
    support===false?label+' does not document loopback support as available. Keep this device for the microphone; use a supported software capture route or explicitly select another device.':
    'Loopback support is unverified for '+label+'. Check the exact model and driver; use software capture if supported, rather than buying another interface automatically.';
   addRoute('desktop_audio','Computer / game audio','Record the desired app or playback signal separately from the microphone.',detail,['Avoid capturing the same playback through both an app source and loopback. Test each meter separately and check a short recording.']);
  }
  if(guest){
   const detail=host!=='computer'?'A remote guest needs an actual two-way call and recording route. Confirm how the guest audio reaches this destination and how your microphone reaches the call.':
    'In the call app, select your actual microphone and playback output. Capture the guest in the recording program, and send the guest a return mix that excludes their own voice (mix-minus).';
   addRoute('guest_return','Remote guest and return mix','Record the guest and let them hear the host without feeding their own voice back.',detail,['Keep local microphone monitoring separate from the call return. A documented loopback feature alone does not establish a mix-minus route.','Test both directions with a guest before recording. Check echo, double capture and independent tracks if requested.']);
  }
 }
 const headphone=stages.find(x=>x.key==='headphones');
 const listeners=Number(cfg.listeners),n=Number.isInteger(listeners)&&listeners>=0&&listeners<=32?listeners:1;
 const path=['direct','software','host','none'].includes(cfg.path)?cfg.path:'direct';
 let monitoring=[];
 if(path==='none'||n===0){
  if(headphone)stages.splice(stages.indexOf(headphone),1);
  stages.push(stage('monitoring_path','Monitoring during recording','No live headphone monitoring selected.',{need:'included',detail:'You can listen back after recording. Check input levels before each take.'}));
  monitoring.push('No live headphone monitoring is planned. Check recording levels and listen back before the next take.');
 }else{
  if(headphone){headphone.quantity=n;headphone.detail+=' '+n+' listener(s) need headphones; check actual plugs and how many you already own.';}
  const device=path==='host'?null:route==='xlr'?capture:route==='usb'?mic:null;
  const known=documentedHeadphoneOutputs(device);
  const label=device?.model|| (path==='host'?hostName||'recording destination':'selected capture device');
  const shared=cfg.mix!=='independent';
  monitoring.push(path==='direct'?'Direct monitoring: hear the incoming signal through the recording device if it supports this feature.':
    path==='software'?'Software monitoring: hear the recording program through the selected device output. Check delay, driver and playback routing.':
    'Host monitoring: listen through the recording destination. Confirm its actual output and whether it can hear the incoming recording signal.');
  if(path==='direct'&&route==='xlr'&&capture?.id==='research/audio_interface/maudio-mtrack-duo'&&count===2&&!direct.length){
   monitoring.push('On the M-Track Duo, Direct Mono places both input signals in the shared headphone mix; Direct Stereo places input 1 on the left and input 2 on the right. Confirm the inputs and gain first. Neither setting creates separate listener mixes.');
   if(!plan.setupGuide.links.some(x=>x.url==='https://www.m-audio.com/audio-midi-interfaces/m-track-duo.html'))plan.setupGuide.links.push({label:'M-Audio M-Track Duo inputs and monitoring',url:'https://www.m-audio.com/audio-midi-interfaces/m-track-duo.html'});
  }
  monitoring.push(known===null?'The headphone output count is unverified for '+label+'. Confirm the exact output, level and plug.':
    label+' has '+known+' documented headphone output'+(known===1?'':'s')+'. Physical outputs do not establish independent mixes.');
  stages.push(stage('monitoring_path','Selected monitoring path',monitoring[0],{detail:monitoring.at(-1)}));
  if(!shared&&n>1){
   monitoring.push('Separate listener mixes need independently routed outputs and controls. A splitter or shared headphone amplifier cannot create separate mixes.');
   stages.push(stage('independent_monitor_mixes','Independent headphone mixes','Verify independently routed playback channels and a separate mix for each listener.',{detail:'Do not assume separate sockets or separate volume knobs mean separate mixes.'}));
  }else if(n>1&&(known===null||known<n)){
   add('distribution',1,'Share one monitor mix with '+n+' listeners.','A suitable headphone distribution amplifier may be needed; confirm output capacity and level. Do not assume a passive splitter is suitable.');
   add('distribution_link',1,'Connect the monitor source to the distribution device.','Confirm a compatible line or headphone input and cable; no output type is inferred.');
   monitoring.push('A shared headphone distribution device is '+(known===null?'a conditional requirement until output count is checked.':'needed if all '+n+' listeners use the illustrated device simultaneously.'));
  }
 }
 if(route==='xlr')add('mic_cables',count,'One signal connection for each XLR microphone.','Confirm the actual microphone and preamp connectors and appropriate balanced microphone leads.');
 add('stands',count,'Position each microphone.','Check mount or stand type for each position; included mounts can be counted as owned.');
 add('instrument_cables',direct.filter(s=>s.type==='hiz').length,'Connect each high-impedance instrument source.','Verify actual instrument output, input mode and whether a direct box is needed.');
 add('line_cables',direct.reduce((a,s)=>a+(s.type==='stereo'?2:s.type==='line'?1:0),0),'Connect each mono or stereo line channel.','This is the number of signal channels, not necessarily the number of retail cables; verify breakout or paired cable packaging.');
 if(host==='computer'||cameraPath||host==='camera')add('host_cable',1,'Connect the recording source to its destination.','Verify actual USB, microphone cable or adapter support, including audio data and microphone power where needed.');
 if(input.includeMonitors)add('monitor_cables',2,'Connect left and right powered studio speakers.','Confirm two compatible line outputs, speaker inputs, volume control and cable packaging.');
 add('power',1,'Check power for the selected equipment.','Confirm each device’s required supply, included adapters, USB bus power, battery or mains connections. This is a checklist, not a count of outlets or universal power supplies.');
 if(identity){
  const power=stages.find(s=>s.key==='power');
  const check=(key,detail)=>{const selected=stages.find(s=>s.key===key);if(selected)power.checks.push((selected.pick?.model||selected.title)+': '+detail);};
  for(const source of stages.filter(s=>s.key==='mic'||/^mic_\d+$/.test(s.key))){
   const device=record(catalog,source.pick?.id),phantom=device?.facts?.requires48v?.value;
   const label=source.title+(source.pick?.model?' — '+source.pick.model:'');
   const hasXlr=device?.connections?.outputs?.some(p=>p.type.includes('xlr_3pin'));
   const detail=route==='xlr'&&device&&!hasXlr?'No documented XLR output on this model; resolve the signal connection before selecting power.':route==='xlr'?(phantom===true?'Requires 48 V phantom power from a compatible input; check switching and wiring.':phantom===false?'No 48 V phantom supply required; verify safe wiring before enabling shared phantom power.':'Phantom power requirement unknown; check the exact model.'):
    route==='usb'?'Check USB power, data cable and host compatibility.':'Check plug-in power, battery and adapter requirements.';
   power.checks.push(label+': '+detail);
  }
  if(route==='xlr')check('capture','Confirm the required power supply, voltage and included adapter. A USB socket does not establish bus-power support.');
  check('recording_host','Confirm charging or mains power and adequate power for any connected devices.');
  for(const source of stages.filter(s=>/^direct_\d+$/.test(s.key)))check(source.key,'Verify whether the exact instrument or module needs its own battery or power supply.');
  check('distribution','Confirm whether a separate rated supply is needed and included.');
  check('monitors','Confirm power for each active cabinet or powered master unit and whether any required cable or supply is included. Do not infer the number of power leads from the stereo package count.');
 }
 if(!identity){
 const accessoryRows=stages.filter(s=>Object.hasOwn(accessoryRoles,s.key));
 const known=accessoryRows.filter(s=>s.purchaseQuantity>0&&s.unitQuote!==null);
 const unknown=accessoryRows.filter(s=>s.purchaseQuantity>0&&s.unitQuote===null);
 plan.accessoryCosts={region,knownSubtotal:known.reduce((sum,s)=>sum+s.purchaseQuantity*s.unitQuote,0),knownCount:known.length,unknownCount:unknown.length};
 }else delete plan.accessoryCosts;
 plan.stages=stages;plan.setupGuide.monitoring=monitoring;
 plan.purchased=stages.filter(s=>(s.need==='research'||s.need==='verify')&&s.purchaseQuantity!==0);
 plan.alreadyOwned=stages.filter(s=>s.need==='reuse');
 return plan;
}
