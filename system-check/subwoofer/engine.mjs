/**
 * Signal-level and documented bass-routing compatibility, not a claim about
 * amplifier load safety or exact measured crossover response.
 *
 * Sources are kept per exact model. Unknown connections fail closed.
 */
const WIIM_SUB_HELP='https://faq.wiimhome.com/en/support/solutions/articles/72000634761';
const wiimLine=name=>Object.freeze({name,output:'line',connector:'rca',bass:'configurable',source:WIIM_SUB_HELP});
export const SUB_OUTPUT_MODELS=Object.freeze({
 'WiiM Amp Pro':wiimLine('WiiM Amp Pro'),
 'WiiM Amp Ultra':wiimLine('WiiM Amp Ultra'),
 'WiiM Ultra':wiimLine('WiiM Ultra'),
 'Edifier R1280DBs':{
  name:'Edifier R1280DBs',output:'line',connector:'3.5mm',bass:'attenuated_unknown',
  source:'https://usa-oss.edifier.com/Uploads/images/2021/07/15/2021071511185516263191358605.pdf'
 },
 'Kanto ORA4':{
  name:'Kanto ORA4',output:'line',connector:'rca',bass:'fixed_hpf_80',
  source:'https://kantoaudio.com/powered-speakers/ora4/'
 },
 'Kanto ORA':{
  name:'Kanto ORA',output:'line',connector:'rca',bass:'fixed_hpf_100',
  source:'https://kantoaudio.com/en-us/products/ora'
 },
 'WiiM Amp':{
  name:'WiiM Amp',output:'line',connector:'rca',bass:'configurable',
  source:'https://faq.wiimhome.com/en/support/solutions/articles/72000634761-subwoofer-advanced-options-subwoofer-bypass-mode-main-speakers-output-bass'
 },
 'Denon AVR-S650H':{
  name:'Denon AVR-S650H',output:'line',connector:'rca',bass:'receiver_speaker_small',
  source:'https://manuals.denon.com/AVRS650H/NA/EN/download.php?filename=%2FAVRS650H%2FNA%2FEN%2Fpdf%2FAVRS650H_NA_EN.pdf'
 }
});
export const SUB_INPUT_MODELS=Object.freeze({
"Polk PSW10":{"name":"Polk PSW10","input":"line","connector":"rca","speakerLevelAlso":true,"lowPass":"adjustable","source":"https://www.polkaudio.com/en-ca/product/home-speakers/psw-10/112479-01-00-101.html","note":"Use RCA line output. Confirm amplifier-specific speaker wiring; do not assume the speaker outputs remove bass."},
"RSL Speedwoofer 10E":{"name":"RSL Speedwoofer 10E","input":"line","connector":"rca","lowPass":"adjustable","source":"https://rslspeakers.com/products/rsl-speedwoofer-10e","note":"Use RCA line input. Do not assume this model has the 10S MKII's speaker-level inputs."},
"SVS SB-1000 Pro":{"name":"SVS SB-1000 Pro","input":"line","connector":"rca","speakerLevelAlso":true,"lowPass":"adjustable","source":"https://www.svsound.com/products/sb-1000-pro-subwoofer","note":"Use RCA line output; check speaker-level wiring separately. No automatic main-speaker filtering is assumed."},

 'Emotiva Airmotiv XS12':{name:'Emotiva Airmotiv XS12',input:'line',connector:'rca',lowPass:'adjustable',source:'https://device.report/m/486dea3594f73635fdb20b5f2bdc6f41d1abb08f591e6d07c0b2697367b60ec4',note:'Use a documented RCA line input for the subwoofer signal; the two RCA inputs are summed. Check crossover settings. No speaker-level input or main-speaker filtering is assumed.'},
 'RSL Speedwoofer 10S MKII':{
  name:'RSL Speedwoofer 10S MKII',input:'line',connector:'rca',speakerLevelAlso:true,
  lowPass:'adjustable_or_lfe',source:'https://rslspeakers.com/products/rsl-speedwoofer-10s-mkii',
  note:'Use the documented RCA line/LFE input for this route. The separate speaker-level input requires amplifier-specific wiring approval. RCA pass-through does not necessarily remove bass from the main speakers.'
 },
 'Edifier T5':{
  name:'Edifier T5',input:'line',connector:'rca',
  lowPass:'adjustable',source:'https://new-edifier-us-oss.edifier.com/files/20240918/ab7c8c4b29b818271ce3ae9f8b50c016.pdf'
 }
});
const outputAliases=Object.freeze({
 'WiiM Amp (original)':'WiiM Amp',
 'Denon AVR-S650H (North America)':'Denon AVR-S650H',
 'Kanto ORA original':'Kanto ORA'
});
const subAliases=Object.freeze({'Edifier T5 powered subwoofer':'Edifier T5'});
export function evaluateSubwooferConnection({
 sourceModel,subModel,mainBassMode='default',
 reportedSourceOutput=null,reportedSubInput=null,
 reportedSourceConnector=null,reportedSubConnector=null
}={}) {
 const source=SUB_OUTPUT_MODELS[outputAliases[sourceModel]||sourceModel]||null;
 const sub=SUB_INPUT_MODELS[subAliases[subModel]||subModel]||null;
 const basic={sourceModel:sourceModel||null,subModel:subModel||null,
   sourceVerified:!!source,subVerified:!!sub,
   sourceUrl:source?.source||null,subUrl:sub?.source||null};
 if(sub?.speakerLevelAlso&&!source&&reportedSourceOutput==='speaker')return {...basic,status:'reported_possible',compatible:false,highPassVerified:false,cable:null,text:'This subwoofer has an input for an amplifier’s speaker output, but we have not confirmed that your amplifier can safely use it.',wiring:'Do not connect until both manufacturers confirm the wiring. Some amplifiers (bridged or differential outputs) must never have their speaker negatives joined.',mains:'We have not confirmed whether this setup reduces bass sent to the main speakers.'};
 if(!source||!sub){
   const signalOut=source?.output||reportedSourceOutput;
   const signalIn=sub?.input||reportedSubInput;
   const valid=['line','speaker'];
   const both=valid.includes(signalOut)&&valid.includes(signalIn);
   const levelMismatch=both&&signalOut!==signalIn;
   const possible=both&&signalOut===signalIn;
   const highLevel=possible&&signalOut==='speaker';
   const outConnector=source?.connector||reportedSourceConnector;
   const inConnector=sub?.connector||reportedSubConnector;
   const cable=possible&&!highLevel&&outConnector==='rca'&&inConnector==='rca'
     ?'RCA line-level signal lead'
     :possible&&!highLevel&&outConnector==='3.5mm'&&inConnector==='rca'
       ?'3.5 mm-to-dual-RCA line-level lead'
       :null;
   return {...basic,
     status:levelMismatch?'incompatible':possible?'reported_possible':'unverified',
     compatible:false,highPassVerified:false,
     cable,
     text:levelMismatch
       ?'No. The entered output and input operate at different signal levels. Do not connect directly.'
       :possible
       ?'This may work: the output and input types you entered match, but check both manuals before connecting.'
       :'We do not have enough information about these models to confirm the connection.',
     wiring:levelMismatch?(signalOut==='speaker'?
       'Do not connect an amplified speaker output to a line-level input.':
       'This output supplies a line-level signal. Look for a subwoofer input that the manual identifies as line-level.'):
       highLevel?'Both are described as speaker-level connections. Check that the subwoofer supports your amplifier’s exact wiring, especially with bridged outputs. Do not connect until confirmed.':
       possible?'Check the sockets, wiring and signal limits in both manuals before connecting.':
       'Identify the exact output and subwoofer input first. Do not assume a speaker-output signal can connect to an RCA line input.',
     mains:'We have not confirmed whether this connection reduces bass sent to your main speakers.'
   };
 }
 if(source.output!==sub.input)return {...basic,status:'incompatible',compatible:false,
   text:'The documented signal types are not directly compatible.',
   wiring:'Do not connect these outputs and inputs directly.',cable:null,
   mains:'We have not confirmed a way to split the bass between the subwoofer and main speakers.',highPassVerified:false};
 const cable=source.connector==='rca'&&sub.connector==='rca'
   ?'Single RCA male-to-male subwoofer lead'
   :source.connector==='3.5mm'&&sub.connector==='rca'
   ?'3.5 mm-to-dual-RCA signal cable':'Confirm appropriate line-level adapter';
 let mains='Main speakers remain full-range (they still receive bass); we have not confirmed a filter that removes it.';
 let highPassVerified=false;
 if(source.bass==='fixed_hpf_100'){
   mains='The original ORA automatically reduces bass below about 100 Hz sent to its main speakers when you use Sub Out.';
   highPassVerified=true;
 }else if(source.bass==='fixed_hpf_80'){
   mains='The ORA4 automatically sends bass below 80 Hz to the subwoofer and reduces it at the main speakers.';
   highPassVerified=true;
 }else if(source.bass==='attenuated_unknown'){
   mains='Edifier documents reduced main-speaker bass with Sub Out but does not provide a crossover frequency.';
 }else if(source.bass==='configurable'){
   highPassVerified=mainBassMode!=='full';
   mains=highPassVerified
     ?'In WiiM Home, enable the subwoofer and turn off Main Speakers Output Bass to reduce bass sent to the main speakers.'
     :'In WiiM Home, leaving Main Speakers Output Bass on keeps the main speakers full-range (they still receive bass).';
 }else if(source.bass==='receiver_speaker_small'){
   highPassVerified=mainBassMode!=='full';
   mains=highPassVerified
     ?'Set Front speakers to Small and choose a crossover on the Denon to reduce bass from the mains.'
     :'Front speakers set to Large can still receive bass (full-range). Check your receiver settings if you want the subwoofer to handle the deepest bass.';
 }
 return {...basic,status:'documented_line_route',compatible:true,cable,
   highPassVerified,mains,
   wiring:'Connect '+source.name+' Sub Out to '+sub.name+' RCA Signal In using '+cable+
     '. Set the subwoofer level conservatively, then adjust its documented low-pass control according to the actual main-speaker crossover.'+(sub.note?' '+sub.note:'')+(source.name==='WiiM Ultra'?' WiiM Ultra is a preamplifier/streamer, not a speaker amplifier; use its appropriate main line output and downstream amplification or powered speakers.':''),
   text:'Yes. These models have a documented connection for the subwoofer. Check the setup steps below.'};
}
/** Resolve the output-side device, never assume the downstream amplifier is
 * the subwoofer source. A unique exact documented output can be selected;
 * multiple distinct documented output devices require an explicit choice. */
export function resolveSubOutputDevice({amp='',source='',speaker='',choice='auto'}={}){
 const entries=[['amp',amp],['source',source],['speaker',speaker]].filter(([,name])=>typeof name==='string'&&name.trim());
 const known=name=>Object.values(SUB_OUTPUT_MODELS).some(r=>r.name.toLowerCase()===name.toLowerCase())||Object.keys(outputAliases).some(alias=>alias.toLowerCase()===name.toLowerCase());
 if(['amp','source','speaker'].includes(choice)){
   const name=entries.find(([kind])=>kind===choice)?.[1]||'';
   return {name,ambiguous:false,missing:!name};
 }
 const candidates=[...new Set(entries.map(([,name])=>name).filter(known))];
 if(candidates.length>1)return {name:'',ambiguous:true,missing:false};
 if(candidates.length===1)return {name:candidates[0],ambiguous:false,missing:false};
 return {name:entries.length===1?entries[0][1]:'',ambiguous:entries.length>1,missing:!entries.length};
}
export function subwooferCheckerLink({sourceModel,subModel,mainBassMode='default'}={}) {
 if(!sourceModel)return null;
 const q=new URLSearchParams({source:sourceModel,mode:mainBassMode});
 if(subModel)q.set('sub',subModel);
 return '/system-check/subwoofer/?'+q.toString();
}
