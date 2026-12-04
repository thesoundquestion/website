// Live sound topology: audio outputs, loudspeaker power and monitoring are distinct.
import {identityAccessoryStage} from './accessory-selection.mjs';
export const liveAccessoryRoles=Object.freeze({
 live_amp:'PA power amplifier',live_passive_pa:'Passive PA cabinets',live_monitor:'Powered stage monitors',
 live_di:'Direct boxes (DI)',live_di_cables:'DI-to-mixer signal cables',live_pa_cables:'Mixer-to-PA / amplifier signal cables',
 live_speaker_cables:'Amplifier-to-passive-speaker cables',live_monitor_cables:'Stage monitor signal cables',live_stands:'PA speaker stands / mounting'
});
const number=(v,min,max,fallback)=>{const n=Number(v);return Number.isInteger(n)&&n>=min&&n<=max?n:fallback;};
const ports=(r,d)=>r?.connections?.[d]?.map(p=>p.type)||[];
const name=(s)=>s?.pick?.model||s?.title||'Unselected component';
// Only allocate physical channels where the catalogue identifies a distinct
// mono channel group. Stereo-labelled sockets and USB tracks are not extra mic inputs.
export function allocateLiveInputs(mixer,count,direct=[],diCount=0,labels=[]){
 const inputs=ports(mixer,'inputs'),pre=mixer?.facts?.micPreampCount?.value;
 const hiz=direct.filter(s=>s.type==='hiz');
 if(!Number.isInteger(diCount)||diCount<0||diCount>hiz.length)return {status:'unknown',lines:[],reason:'Choose how many instrument sources actually use a DI.'};
 if(diCount>0&&diCount<hiz.length)return {status:'unknown',lines:[],reason:'Some instruments use a DI. Identify which individual instruments and their actual output levels before assigning mixer inputs.'};
 const required=[...Array.from({length:count},(_,i)=>({label:labels[i]||'Microphone '+(i+1),role:'mic'})),...direct.flatMap((s,i)=>{
  const label=s.name||'Direct source '+(i+1);
  return s.type==='stereo'?[{label:label+' left',role:'line'},{label:label+' right',role:'line'}]:[{label,role:s.type==='hiz'&&diCount===hiz.length?'di':s.type}];
 })];
 const micCount=required.filter(s=>['mic','di'].includes(s.role)).length;
 if(Number.isInteger(pre)&&pre<micCount)return {status:'limit',lines:[],reason:'Published microphone input capacity is insufficient for the microphones and DI outputs.'};
 const mono=inputs.includes('four_mono_mic_line_channels_xlr')||inputs.includes('four_xlr_mic_preamp_inputs_with_line_inputs_same_mono_channels')?4:inputs.includes('eight_mono_xlr_trs_combo_mic_line_inputs')?8:0;
 if(required.some(s=>s.role==='hiz'))return {status:'unknown',lines:[],reason:'Verify the exact high-impedance instrument inputs or choose a suitable DI before assigning channels.'};
 if(!mono||pre!==mono||required.length>mono)return {status:'unknown',lines:[],reason:'The complete physical mixer channel layout for these sources is unverified; check the remaining line input pairs and input modes in the manual.'};
 return {status:'documented',lines:required.map((s,i)=>s.label+' → mixer mono channel '+(i+1)+' ('+(s.role==='di'?'DI output to microphone input':s.role==='mic'?'microphone input':'line input')+')'),reason:'Documented mono input group can accommodate this plan; confirm gain, DI output level and phantom switching before connecting.'};
}
export function applyLivePlan(catalog,plan,input,accessoryRoles){
 const cfg=input.connectionPlan;
 if(plan.mode!=='live'||!cfg||cfg.accounting!=='identity'||!['powered','passive'].includes(cfg.liveTopology))return plan;
 const passive=cfg.liveTopology==='passive',count=plan.settings.microphoneCount,direct=input.directSources||[];
 const cabinets=number(cfg.liveCabinets,1,16,2),monitors=number(cfg.liveMonitors,0,16,0),hiz=direct.filter(s=>s.type==='hiz').length,di=number(cfg.liveDI,0,hiz,0);
 const stages=plan.stages.filter(s=>!['live_monitor','live_support'].includes(s.key)&&(!passive||s.key!=='pa'));
 const mixer=stages.find(s=>s.key==='capture'),pa=stages.find(s=>s.key==='pa');
 const record=s=>catalog.records.find(r=>r.id===s?.pick?.id),m=record(mixer),p=record(pa);
 const outputs=ports(m,'outputs'),inputs=ports(p,'inputs');
 const main=outputs.filter(v=>/main|master/.test(v));
 const add=(key,qty,purpose,detail)=>{if(qty>0)stages.push(identityAccessoryStage(key,liveAccessoryRoles[key]||accessoryRoles[key],purpose,qty,detail,cfg.parts?.[key]));};
 const steps=[main.length?name(mixer)+' documents these main outputs: '+main.map(v=>v.replaceAll('_',' ')).join(', ')+'. Confirm their connector and signal level.':'The exact mixer main output is not verified. Identify a suitable line-level output before connecting the audience system.'];
 const labels=stages.filter(s=>s.key==='mic'||/^mic_\d+$/.test(s.key)).map(s=>s.title+(s.pick?.model?' — '+s.pick.model:''));
 const allocation=allocateLiveInputs(m,count,direct,di,labels);
 steps.unshift(allocation.reason,...allocation.lines);
 if(allocation.status!=='documented')plan.messages.push(allocation.reason);
 const aux=outputs.filter(v=>/aux|monitor_out/.test(v)&&!/headphone|phones/i.test(v));
 if(passive){
  add('live_amp',1,'Amplify the mixer line signal for passive PA speakers.','Choose a suitable PA amplifier; verify channel count, rated minimum load, continuous output, protection and ventilation.');
  add('live_passive_pa',cabinets,'Convert amplifier output into audience sound.','Choose the exact passive PA cabinets. Verify impedance, power handling, wiring per amplifier channel and manufacturer limits before connecting.');
  steps.push('Mixer line output → power amplifier input → amplifier speaker output → passive PA cabinets. Never connect speaker-level power output to a line input or powered PA cabinet.','Do not assume two cabinets can share one amplifier channel; verify combined load and wiring against the actual amplifier manual.');
  if(input.roleChoices?.pa?.id||input.roleChoices?.pa?.name||input.owned?.pa||input.ownedNames?.pa)plan.messages.push('Your powered PA choice is retained in the form but not used or priced in this passive route.');
 }else if(pa){
  pa.cabinetCount=cabinets;const pack=pa.pick?.unitsPerRetailPackage;pa.quantity=Number.isInteger(pack)&&pack>0?Math.ceil(cabinets/pack):cabinets;
  pa.checks.push(inputs.length?'Documented speaker inputs: '+inputs.map(v=>v.replaceAll('_',' ')).join(', ')+'. Verify the matching line input and cable.':'Exact speaker inputs remain unverified. Check the actual model before connecting.');
  steps.push('Mixer line output → powered PA line input. Each powered cabinet contains amplification; do not add a separate speaker power amplifier.');
 }
 add('mic_cables',count,'Connect each XLR microphone to its mixer input.','Verify connectors, gain and phantom switching for each microphone.');
 add('stands',count,'Position each microphone safely.','Verify the mount and stand for each source.');
 add('instrument_cables',hiz,'Connect each instrument to a suitable instrument input or DI.','Verify output, high-impedance input and cable.');
 add('line_cables',direct.reduce((n,s)=>n+(s.type==='stereo'?2:s.type==='line'?1:0),0),'Connect direct line sources.','Count physical channels, not retail cable packages.');
 add('live_di',di,'Match selected instrument outputs to mixer inputs.','Verify DI type, input impedance, output level and power needs.');
 add('live_di_cables',di,'Connect each selected DI output to the mixer.','Verify actual output and matching available mixer input.');
 if(hiz)steps.push('Check every instrument input or DI against the mixer. A DI can change the required input role; verify simultaneous channel assignment again.');
 add('live_pa_cables',passive?Math.min(cabinets,2):cabinets,'Carry line-level audio from the mixer to the audience amplification.','Verify the actual output and input, mono/stereo routing and cable count; do not use a speaker-power output.');
 if(passive)add('live_speaker_cables',cabinets,'Carry amplified speaker power to the passive cabinets.','Use correctly rated speaker cables and connectors; do not substitute instrument or microphone cables.');
 add('live_stands',cabinets,'Provide suitable stable speaker mounting where required.','Verify rated mounts, cabinet weight and safe placement; count included mounts as owned.');
 if(monitors){
  add('live_monitor',monitors,'Let performers hear the mix.','Choose the exact powered monitor; verify mixer auxiliary or monitor sends, signal level and whether a separate mix is supported.');
  add('live_monitor_cables',monitors,'Connect the stage monitors.','Verify line-level send and input; never connect speaker power to a powered monitor.');
  steps.push('Check the mixer auxiliary sends (separate monitor feeds) and the actual monitor input. A second output does not prove an independent mix.');
  steps.push(aux.length?'Documented monitor outputs: '+aux.map(v=>v.replaceAll('_',' ')).join(', ')+'. Verify the mix and output level.':'The separate monitor send is not documented in this catalogue entry; verify the mixer manual before buying or connecting the monitor.');
 }else steps.push('No separate stage monitors selected. Check whether performers can hear enough without them.');
 stages.push({key:'power',title:'Power supplies and safe placement',purpose:'Check every powered device and the venue before use.',need:'verify',quantity:1,pick:null,alternatives:[],checks:['Verify the mixer, amplifier or powered cabinets, any powered DI and monitors against their actual supply ratings.','Confirm safe mounting, cable routing, feedback control and venue electrical capacity. Start at low gain and raise levels gradually.'],detail:'This is a verification checklist, not a single retail power supply.'});
 steps.push('Check coverage, safe placement, feedback and usable sound level at the actual venue. Cabinet quantity alone cannot establish coverage or loudness.');
 plan.stages=stages;plan.setupGuide={steps,monitoring:[],links:[]};plan.purchased=stages.filter(s=>s.need==='research'||s.need==='verify');plan.alreadyOwned=stages.filter(s=>s.need==='reuse');return plan;
}
