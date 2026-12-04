/** Source-backed vinyl signal routing. Not full electrical or acoustic certification. */
import {isPoweredSpeakerRecord} from '../speaker-route.mjs';
import {poweredSubPairFor} from '../stereo-subwoofer-examples.mjs';
import {manufacturerNominalPairing} from '../amplifier-fit.mjs';
import {packageCartridge,vinylPackageVariants} from './phono-match.mjs';
export const isVinylPhonoInput=id=>id==='phono_mm'||id==='phono_mc';
const vinLabel=id=>id==='phono_mc'?'PHONO MC':id==='phono_mm'?'PHONO MM':'LINE';
const spec=(r,c)=>r?.profiles?.find(p=>p.category===c)?.specifications;
const lookup=(catalog,id,c)=>catalog?.records?.find(r=>r.id===id&&r.categories.includes(c));
export const VINYL_DESTINATIONS=Object.freeze([
 ...[
   ['edifier-r1700bts','Edifier R1700BTs','https://ca.edifier.com/products/r1700bts'],
   ['edifier-r1280dbs','Edifier R1280DBs','https://ca.edifier.com/products/r1280dbs'],
   ['edifier-r1280ts','Edifier R1280Ts','https://ca.edifier.com/products/r1280ts'],
   ['kanto-ora4','Kanto ORA4','https://kantoaudio.com/powered-speakers/ora4/']
 ].map(([id,model,source])=>({id:'research/speaker/'+id,model,kind:'powered',inputs:['line'],volume:true,source})),
 {id:'research/speaker/edifier-mr3-studio',model:'Edifier MR3',kind:'powered',inputs:['line'],volume:true,stereoPackage:true,source:'https://edifier-online.ca/products/edifier-mr3-powered-studio-monitor-speakers'},
 // Existing reviewed catalogue connections: integrated amplifiers with stereo line input and speaker outputs.
 {"id":"legacy/amp/cambridge-audio-axa35","model":"Cambridge Audio AXA35","kind":"amplifier","inputs":["line","phono_mm"],"volume":true,"source":"https://www.cambridgeaudio.com/eur/en/manuals/axa35"},
 {"id":"legacy/amp/denon-pma-600ne","model":"Denon PMA-600NE","kind":"amplifier","inputs":["line","phono_mm"],"volume":true,"source":"https://manuals.denon.com/PMA600NE/NA/en/OBAOSYecuyrqrs.php"},
 {"id":"legacy/amp/yamaha-a-720","model":"Yamaha A-720","kind":"amplifier","inputs":["line","phono_mm","phono_mc"],"volume":true,"source":"https://audiocircuit.dk/downloads/yamaha/Yamaha-A720-int-sm.pdf"},
 {"id":"legacy/amp/yamaha-a-s301","model":"Yamaha A-S301","kind":"amplifier","inputs":["line","phono_mm"],"volume":true,"source":"https://ca.yamaha.com/files/download/other_assets/8/332208/web_VEX7880_A-S701_A-S501_A-S301_om_U_EnFr_A0.pdf"},
 {"id":"legacy/amp/yamaha-a-s501","model":"Yamaha A-S501","kind":"amplifier","inputs":["line","phono_mm"],"volume":true,"source":"https://ca.yamaha.com/files/download/other_assets/8/332208/web_VEX7880_A-S701_A-S501_A-S301_om_U_EnFr_A0.pdf"},
 {"id":"legacy/amp/yamaha-a-s701","model":"Yamaha A-S701","kind":"amplifier","inputs":["line","phono_mm"],"volume":true,"source":"https://ca.yamaha.com/files/download/other_assets/8/332208/web_VEX7880_A-S701_A-S501_A-S301_om_U_EnFr_A0.pdf"},
 {"id":"legacy/amp/yamaha-r-s202","model":"Yamaha R-S202","kind":"amplifier","inputs":["line"],"volume":true,"source":"https://www.manualslib.com/manual/2234369/Yamaha-R-S202.html?page=14"},
 {id:'legacy/amp/yamaha-r-s700',model:'Yamaha R-S700',kind:'amplifier',inputs:['line','phono_mm'],volume:true,source:'https://usa.yamaha.com/products/audio_visual/hifi_components/r-s700/specs.html',phonoSource:'https://ca.yamaha.com/files/download/other_assets/1/330561/R-S700_S500_om_CA-3.pdf'},
 {id:'research/amp/wiim-amp-pro',model:'WiiM Amp Pro',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000616447-how-to-use-audio-input-ports-of-the-wiim-amp-or-wiim-amp-pro'},
 {id:'research/amp/wiim-amp-ultra',model:'WiiM Amp Ultra',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000646021'},
 {id:'research/amp/wiim-vibelink-amp',model:'WiiM Vibelink Amp',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000642332'},
 {id:'research/source/wiim-ultra',model:'WiiM Ultra',kind:'preamp',inputs:['line','phono_mm'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000641302',phonoSource:'https://faq.wiimhome.com/en/support/solutions/articles/72000631695-how-to-set-up-your-wiim-ultra'},
 {id:'generic-passive',model:'Passive speakers alone',kind:'passive',inputs:[]},
 {id:'unknown',model:'Another amplifier or speaker system',kind:'unknown',inputs:[]}
]);
// Expose catalogue models without upgrading comparison evidence into a
// documented wiring verdict. Only VINYL_DESTINATIONS certify routes.
export function vinylDestinationOptions(catalog){
 const known=VINYL_DESTINATIONS.filter(d=>['unknown','passive'].includes(d.kind)||catalog.records.some(r=>r.id===d.id));
 const ids=new Set(known.map(d=>d.id));
 for(const r of catalog.records){
  if(ids.has(r.id))continue;
  const powered=r.categories.includes('speaker')&&(isPoweredSpeakerRecord(r)||poweredSubPairFor(r.model)||spec(r,'speaker')?.powered===true);
  if(!powered&&!r.categories.includes('amp'))continue;
  const p=spec(r,powered?'speaker':'amp'),ports=p?.physicalInputTypes||[];
  const inputs=[];
  if(ports.some(x=>['rca_line','rca_stereo_line_in','balanced_xlr_line','6.35mm_trs_line','line_in','3.5mm_line'].includes(x)))inputs.push('line');
  if(ports.includes('phono_mm'))inputs.push('phono_mm');
  if(ports.includes('phono_mc'))inputs.push('phono_mc');
  const kind=powered?'powered':'amplifier';
  const monoblock=!powered&&/monoblock/i.test(p?.amplifierKind||'');
  const powerOnly=!powered&&/power amplifier|monoblock/i.test(p?.amplifierKind||'')&&!/volume control/i.test(p?.amplifierKind||'');
  known.push({id:r.id,model:r.model,kind,inputs,ports,volume:null,powerOnly,monoblock,conditional:true,manual:r.manual===true,source:r.evidence?.[0]?.url||null});
 }
 return known;
}
export function vinylDestination(catalog,id){return vinylDestinationOptions(catalog).find(x=>x.id===id);}
export function vinylPassiveSpeakers(catalog){
 return catalog.records.filter(r=>r.categories.includes('speaker')&&!isPoweredSpeakerRecord(r)&&!poweredSubPairFor(r.model)&&!r.profiles.some(p=>p.category==='speaker'&&p.specifications?.powered===true));
}
export function vinylSpeakerEndpoint(catalog,q){
 const dest=vinylDestination(catalog,q.destinationId);
 const final=dest?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):dest;
 const active=['amplifier','passive'].includes(final?.kind);
 const speaker=active?vinylPassiveSpeakers(catalog).find(r=>r.id===q.speakerId):null;
 const count=Number(q.speakerCount)===1?1:2;
 const sp=spec(speaker,'speaker'),legacy=speaker?.profiles?.find(p=>p.category==='speaker'&&p.values)?.values;
 const nominal=sp?.speakerNominalImpedanceOhms??legacy?.load,minimum=sp?.speakerMinimumImpedanceOhms??legacy?.minimum;
 const rule=speaker&&final?.kind==='amplifier'?manufacturerNominalPairing(final.model,nominal):null;
 const blocked=rule?.supported===false||(final?.model==='Yamaha R-S202'&&Number.isFinite(nominal)&&nominal<8);
 const details=speaker?[speaker.model+' · '+count+' speaker'+(count===1?'':'s')+(Number.isFinite(nominal)?' · '+nominal+' Ω nominal':' · nominal impedance not verified')+(Number.isFinite(minimum)?' · '+minimum+' Ω minimum':''),
  ...(sp?.speakerKind==='passive_center'?['This is a centre-channel speaker, not a conventional stereo pair. Confirm channel assignment.']:[]),
  ...(blocked?['The published nominal speaker load conflicts with the amplifier requirements. Do not connect this pairing.']:['Confirm amplifier load, channel configuration and listening level before connecting; the phono signal route does not establish speaker compatibility.'])]:[];
 if(speaker&&rule?.supported)details.push('The published amplifier requirements allow this nominal speaker load. Available listening level still depends on the speaker, room and distance.');
 return {active,speaker,count,blocked,details,amp:final?.kind==='amplifier'?final:null,label:speaker?speaker.model+' × '+count:'Compatible passive speakers'};
}
export function vinylRoute(catalog,{turntableId,cartridge='unknown',mode='unknown',stageId='none',destinationId='unknown',input='unknown',downstreamId='unknown',speakerId='',speakerCount=2}={}){
 const deck=lookup(catalog,turntableId,'turntable'),t=spec(deck,'turntable');
 const dest=VINYL_DESTINATIONS.find(x=>x.id===destinationId);
 const stage=stageId==='none'?null:lookup(catalog,stageId,'phono_preamp'),p=spec(stage,'phono_preamp');
 const result=(status,message,chain=[],notes=[])=>({status,message,chain,notes});
 if(!t)return result('conditional','Choose your exact turntable. Its output type is not known yet.');
 // RT85W factory 2M Blue and its raw RCA output have a separate route review.
 const reviewedRT85=deck.id==='research/turntable/fluance-rt85' && t.includedCartridge==='Ortofon 2M Blue' &&
   t.cartridgeType==='MM' && t.builtInPhonoStage===false && t.physicalOutputTypes?.includes('rca_phono');
 if(!Array.isArray(t.outputModes)||!t.outputModes.length||(t.calculationScope==='comparison_only'&&!reviewedRT85))return result('conditional','Check your record player’s actual output and installed cartridge before connecting.');
 if(!t.outputModes.includes(mode))return result(mode==='unknown'?'conditional':'blocked',mode==='unknown'?'Check whether the turntable is set to PHONO or LINE.':'This turntable does not have the selected output mode.');
 if(stageId!=='none'&&!p)return result('conditional','We do not have enough information about this separate phono preamp to confirm the connection.');
 if(mode==='line'&&(p||isVinylPhonoInput(input)))return result('blocked','Do not send LINE output into a PHONO input. That would process the record player’s sound twice and may cause serious distortion.');
 if(p&&isVinylPhonoInput(input))return result('blocked','Connect the external phono preamp to LINE, AUX or CD, not PHONO.');
 if(dest?.kind==='passive')return result('blocked','Passive speakers need a speaker amplifier. A turntable or phono preamp cannot drive them directly.');
 if(!dest||dest.kind==='unknown'||!lookup(catalog,dest.id,dest.kind==='powered'?'speaker':dest.kind==='preamp'?'source':'amp'))return result('conditional','Check the model you are connecting to, which input you will use and how you will adjust the volume.');
 if(input==='unknown')return result('conditional','Choose the input you intend to use.');
 if(!dest.inputs.includes(input)||!dest.volume)return result('blocked','The selected input is not documented on this device.');
 if(mode==='phono'&&!p&&input==='line')return result('blocked','PHONO output needs a phono preamp before it can connect to a regular LINE input.');
 if(cartridge!=='factory')return result('conditional','Check which cartridge is fitted to your record player and which phono preamp settings it needs.');
 if(t.cartridgeType==='MM'&&input==='phono_mc')return result('blocked','Use PHONO MM with this factory moving-magnet cartridge. The MC setting has different loading and much higher gain.');
 if(t.cartridgeType!=='MM')return result('conditional','We need to check whether the installed cartridge works with this phono preamp.');
 if(p?.calculationScope==='comparison_only')return result('conditional','Check the phono preamp manual for the correct input and settings for your cartridge. The catalogue has specifications for this preamp, but this connection still needs confirmation.');
 if(p&&!p.cartridgeTypes?.includes('MM'))return result('blocked','This phono preamp is not documented as supporting the original moving-magnet (MM) cartridge.');
 const chain=[deck.model+' ('+mode.toUpperCase()+')',...(stage?[stage.model+' (MM mode, LINE out)']:[]),dest.model+' ('+vinLabel(input)+')'];
 let finalDest=dest;
 if(dest.kind==='preamp'){
   const downstream=VINYL_DESTINATIONS.find(x=>x.id===downstreamId);
   if(downstream?.kind==='passive')return result('blocked','The WiiM Ultra cannot drive passive speakers directly. Add a suitable speaker amplifier or powered speakers.',chain);
   if(!downstream||!['powered','amplifier'].includes(downstream.kind)||!downstream.inputs.includes('line')||!lookup(catalog,downstream.id,downstream.kind==='powered'?'speaker':'amp'))
     return result('conditional','The WiiM Ultra can handle the record player’s signal, but cannot power passive speakers. Choose a speaker amplifier or powered speakers and use their LINE input.',chain);
   finalDest=downstream;
   chain.push(dest.model+' LINE OUT (RCA)',downstream.model+' (LINE)');
 }
 const endpoint=vinylSpeakerEndpoint(catalog,{destinationId,downstreamId,speakerId,speakerCount});
 if(finalDest.kind==='amplifier')chain.push(endpoint.label);
 if(endpoint.blocked)return result('blocked','The selected passive speaker load conflicts with the amplifier requirements.',chain,endpoint.details);
 const notes=['Start with the volume low. Follow manufacturer instructions for grounding and the correct power supplies.','This checks how to connect the equipment. We still need to check the cartridge settings, how clearly the system plays at your volume, speaker compatibility and total cost.'];
 if(p)notes.push('Set the phono preamp to MM (moving magnet). Follow your cartridge’s gain and capacitance recommendations, including the record player cable.');
 if(p?.loadingNote)notes.push(p.loadingNote);
 if(dest.kind==='preamp')notes.push('Select the correct input on the WiiM Ultra, use RCA Line Out to the downstream LINE input, and confirm the actual output/volume settings. If using its PHONO input select MM for the factory cartridge.');
 if(finalDest.kind==='amplifier')notes.push(...(endpoint.speaker?endpoint.details:['Check amplifier and speaker compatibility separately before connecting passive speakers.']));
 const unknownLoad=p&&!Number.isFinite(p.inputResistanceOhms);
 return result(unknownLoad?'conditional':'documented_route',unknownLoad?'The connections make sense, but we have not confirmed the phono preamp’s settings are right for this cartridge.':p?'The separate phono preamp prepares the record player’s signal for a regular audio input.':'No external phono preamp is needed for this signal path.',chain,notes);
}
/** Only carry non-identifying answers; exact deck and input remain user choices. */
export function vinylGuideHref(answers={}){
 const params=[];
 if(['yes','no'].includes(answers.phono))params.push('mode='+ (answers.phono==='yes'?'line':'phono'));
 if(['powered','passive','receiver','unsure'].includes(answers.speakers))params.push('system='+encodeURIComponent(answers.speakers));
 return '/system-builder/vinyl/'+(params.length?'?'+params.join('&'):'');
}
export function vinylCompareHref(catalog,id,category){
 if(id?.startsWith('manual/')||!lookup(catalog,id,category)||!['turntable','phono_preamp','cartridge','speaker','amp'].includes(category))return null;
 const other=catalog.records.find(r=>!r.manual&&r.id!==id&&r.categories.includes(category));
 return '/system-check/compare/?type='+encodeURIComponent(category)+'&left='+encodeURIComponent(id)+(other?'&right='+encodeURIComponent(other.id):'');
}

/** Find source-backed fixes, not inferred compatibility. Never change the record player
 * or the cartridge assumption. Retain selected receiving equipment when possible. */
export function vinylNextSteps(catalog,q,{limit=3}={}){
 const t=spec(lookup(catalog,q.turntableId,'turntable'),'turntable');
 const d=VINYL_DESTINATIONS.find(x=>x.id===q.destinationId);
 const stages=catalog.records.filter(r=>r.categories.includes('phono_preamp'));
 const name=id=>catalog.records.find(r=>r.id===id)?.model||VINYL_DESTINATIONS.find(r=>r.id===id)?.model||id;
 const current=vinylRoute(catalog,q);
 const tasks=[];
 if(!t)return {tasks:['Choose the record player first. We will check the type of signal it sends.'],options:[]};
 if(!d||d.kind==='unknown')tasks.push('Choose the exact amplifier or speakers you want to connect. Powered speakers have an amplifier inside; ordinary passive speakers need a separate amplifier.');
 if(q.cartridge!=='factory')tasks.push('Check the cartridge (the small part that holds the needle). Choose Original factory cartridge only if it is still fitted, or you are planning to buy the original setup.');
 if(t.outputModes?.length===1&&q.mode!==t.outputModes[0])tasks.push('This record player only has '+t.outputModes[0].toUpperCase()+' output. Select that setting; it is not an optional switch on this model.');
 if(d?.kind==='passive')tasks.push('Keep your passive speakers, but add a speaker amplifier between the record player and speakers. Check the amplifier and your exact speakers separately.');
 if(d?.kind==='preamp'&&(!q.downstreamId||['unknown','generic-passive'].includes(q.downstreamId)))tasks.push('The WiiM Ultra cannot power ordinary speakers. Add an amplifier or choose powered speakers and connect them to its LINE output.');
 if(d&&['powered','amplifier','preamp'].includes(d.kind)&&!d.inputs.includes(q.input))tasks.push('Available inputs on '+d.model+': '+d.inputs.map(x=>x==='line'?'LINE / AUX / CD (regular audio input)':vinLabel(x)+' (for the corresponding cartridge type)').join(' or ')+'.');
 if(current.status==='documented_route')return {tasks,options:[]};
 if(!d||d.kind==='unknown'||!Array.isArray(t.outputModes)||!t.outputModes.length||q.cartridge!=='factory')return {tasks,options:[]};
 const dests=d.kind==='passive'?VINYL_DESTINATIONS.filter(x=>x.kind==='amplifier'): [d];
 const candidates=[];
 for(const dest of dests){
  let downstreams=dest.kind==='preamp'?(q.downstreamId&&!['unknown','generic-passive'].includes(q.downstreamId)?[q.downstreamId]:VINYL_DESTINATIONS.filter(x=>['amplifier','powered'].includes(x.kind)&&(q.downstreamId!=='generic-passive'||x.kind==='amplifier')).map(x=>x.id)):[q.downstreamId||'unknown'];
  for(const downstreamId of downstreams)for(const mode of t.outputModes)for(const input of dest.inputs)for(const stageId of ['none',...stages.map(s=>s.id)]){
    const next={...q,mode,input,stageId,destinationId:dest.id,downstreamId};
    const r=vinylRoute(catalog,next);
    if(r.status!=='documented_route')continue;
    const changes=[];
    if(mode!==q.mode)changes.push(mode==='line'?'Set the record player to LINE (its built-in phono preamp is on).':'Use the record player’s PHONO output (the raw signal from the needle).');
    if(stageId!==q.stageId)changes.push(stageId==='none'?'Remove or bypass the separate phono preamp; this route already has one.':(q.stageId&&q.stageId!=='none'?'Replace the selected phono preamp with ':'Add a phono preamp: ')+name(stageId)+'.');
    if(dest.id!==q.destinationId)changes.push('Add '+dest.model+' before your passive speakers.');
    if(input!==q.input)changes.push('Use the '+(input==='line'?'LINE / AUX / CD':vinLabel(input))+' input on '+dest.model+'.');
    if(dest.kind==='preamp'&&downstreamId!==q.downstreamId)changes.push('Connect the WiiM Ultra LINE OUT to '+name(downstreamId)+' using its LINE input.');
    if(!changes.length)continue;
    const buys=Number(stageId!=='none'&&stageId!==q.stageId)+Number(dest.id!==q.destinationId)+Number(dest.kind==='preamp'&&downstreamId!==q.downstreamId);
    const score=buys*100+changes.length*3+Number(stageId!=='none');
    candidates.push({selection:next,changes,chain:r.chain,score,buys});
  }
 }
 candidates.sort((a,b)=>a.score-b.score||a.selection.stageId.localeCompare(b.selection.stageId));
 const options=[];const seen=new Set();
 for(const c of candidates){
  const sig=[c.selection.mode,c.selection.input,c.selection.stageId==='none'?'none':c.selection.stageId,c.selection.destinationId,c.selection.downstreamId].join('|');
  if(!seen.has(sig)){seen.add(sig);options.push(c);}if(options.length>=limit)break;
 }
 if(!options.length)tasks.push('We could not confirm a corrected combination using the documented equipment. This is not proof the equipment cannot work. Check the manuals or choose another documented component.');
 return {tasks,options};
}

/** Standard factory proposal, not confirmation of an unknown fitted cartridge. */
export function conditionalVinylPlan(catalog,q){
 const deck=lookup(catalog,q.turntableId,'turntable'),t=spec(deck,'turntable');
 const dest=vinylDestination(catalog,q.destinationId);
 const downstream=dest?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):null;
 if(!deck||!dest)return null;
 if(dest.kind==='unknown'&&!['absent','changed'].includes(q.cartridge)&&!lookup(catalog,q.cartridge,'cartridge'))return null;
 const used=q.cartridge==='changed',bare=q.cartridge==='absent';
 const exactCart=lookup(catalog,q.cartridge,'cartridge')||lookup(catalog,q.cartId,'cartridge');
 const cart=exactCart||(q.cartridge==='factory'?packageCartridge(catalog,q.turntableId,q.packageVariant):null);
 const hasManual=[deck.id,dest.id,downstream?.id,q.stageId,vinylSpeakerEndpoint(catalog,q).speaker?.id].some(id=>id?.startsWith('manual/'));
 if(!hasManual&&!exactCart&&!used&&!bare&&!vinylPackageVariants(q.turntableId).length&&t?.includedCartridge&&t.cartridgeType==='MM'&&t.outputModes?.length&&!dest.conditional&&!downstream?.conditional)return null;
 const stage=lookup(catalog,q.stageId,'phono_preamp');
 const cp=spec(cart,'cartridge'),sp=spec(stage,'phono_preamp');
 const type=cp?.cartridgeType||'',mc=type==='MC',mi=type==='MI/MP'||type==='MI';
 const matches=r=>{const p=spec(r,'phono_preamp');return p?.cartridgeTypes?.includes(mc?'MC':'MM')||(mi&&p?.cartridgeTypes?.includes('MI'));};
 const stageChoices=catalog.records.filter(r=>r.categories.includes('phono_preamp')&&matches(r));
 const line=q.mode==='line'||(q.mode==='unknown'&&t?.outputModes?.includes('line')&&
  (t.outputModes.length===1||(!mc&&!stage&&!isVinylPhonoInput(q.input))));
 if(q.mode==='phono'&&t.outputModes?.length&&!t.outputModes.includes('phono'))return {blocked:true,message:'This deck only has a LINE output. Use a line input and bypass any extra phono stage.',chain:[deck.model],steps:[]};
 if(dest.manual&&dest.inputs.length&&q.input!=='unknown'&&!dest.inputs.includes(q.input))
  return {blocked:true,message:'The input you selected conflicts with the inputs you entered for '+dest.model+'. Check the actual socket and correct the selection.',chain:[deck.model,dest.model],steps:[]};
 if(dest.powerOnly&&q.volumeControlKind==='fixed'&&q.volumeControlId)
  return {blocked:true,message:'This power amplifier needs an adjustable line output. A fixed output cannot control the listening volume. Choose a variable controller before connecting.',chain:[deck.model,dest.model],steps:[]};
 const preferredPhono=mc?'phono_mc':'phono_mm';
 const integratedInput=!line&&!stage&&dest.inputs.includes(preferredPhono)&&
   (q.input==='unknown'||!q.input||q.input===preferredPhono)?preferredPhono:null;
 const direct=Boolean(integratedInput);
 const needsStage=!line&&!direct&&!stage&&['powered','amplifier','preamp'].includes(dest.kind);
 const outputUnknown=!t?.outputModes?.length;
 if(!line&&(stage||needsStage&&dest.manual)&&dest.inputs.some(isVinylPhonoInput)&&!dest.inputs.includes('line')&&dest.conditional)
  return {blocked:true,message:'The selected preamp needs a LINE input. Do not use the listed PHONO input. Confirm a separate line input or remove the external stage.',chain:[deck.model,...(stage?[stage.model]:[]),dest.model],steps:[]};
 const variants=vinylPackageVariants(q.turntableId);
 const exactPackage=variants.find(v=>v.model===q.packageVariant);
 const standard=!cart&&!used&&!bare&&(exactPackage||(!variants.length&&t?.includedCartridge&&t.cartridgeType==='MM'));
 const chain=[deck.model,cart?.model||(bare?'Add a cartridge':standard?(exactPackage?.model||t.includedCartridge)+' (standard package; confirm fitted)':'Identify the fitted cartridge')];
 const steps=[];
 if(hasManual)steps.push('This plan uses the details you entered. Check the actual sockets and manuals before connecting. Leave any unknown settings blank.');
 if(cart&&!type)steps.push('Identify the cartridge type first. The moving-magnet path below is only an example. A moving-coil cartridge may need a different input.');
 if(stage?.manual&&!sp.cartridgeTypes.length)steps.push('Confirm which cartridge types the separate stage accepts before using it.');
 for(const d of [dest,downstream].filter(x=>x?.conditional)){
  steps.push(d.model+': catalogue model retained. '+(d.ports.length?'Published inputs: '+d.ports.join(', ').replaceAll('_',' ')+'. ':'Input types not verified. ')+'Confirm the exact analogue input, signal level and volume control in its manual. This route is conditional, not a verified wiring diagram.');
  if(d.powerOnly&&q.volumeControlId&&d===dest)steps.push('Keep your selected controller if its line output is adjustable. Confirm its output range and the amplifier input before connecting.');
  else if(d.powerOnly)steps.push('This is a power amplifier. Add a suitable volume-controlled line preamp unless an upstream device already provides verified volume control; a fixed-output phono stage alone is not a volume control.');
 }
 if(cart){
  steps.push('Selected cartridge: '+cart.model+' ('+(type||'type to check')+'). '+(exactCart?'Confirm mounting, cartridge and headshell mass, arm adjustment and alignment before use.':'Confirm this cartridge is still fitted.'));
  if(type&&Number.isFinite(cp.outputMv))steps.push('Published output: '+cp.outputMv+' mV'+(cp.outputReference?' ('+cp.outputReference+')':'')+'. '+(mc?'Use suitable low-output MC gain and loading; an MM input alone is not sufficient.':'Use a suitable high-output MM'+(mi?'/MI':'')+' phono input; check gain and loading.'));
  if(Number.isFinite(cp.recommendedLoadOhms))steps.push('Recommended load: '+cp.recommendedLoadOhms+' Ω.');
  if(cp.recommendedCapacitancePf?.length)steps.push('Recommended total capacitance: '+cp.recommendedCapacitancePf.join('–')+' pF, including tonearm and cable.');
  if(cp.trackingForceG?.length)steps.push('Published tracking-force range: '+cp.trackingForceG.join('–')+' g.');
  if(cart.profiles.find(p=>p.category==='cartridge')?.note)steps.push(cart.profiles.find(p=>p.category==='cartridge').note);
  if(t?.cartridgeReplaceable===false&&packageCartridge(catalog,q.turntableId,q.packageVariant)?.id!==cart.id&&exactCart)return {blocked:true,message:'This deck has a fixed cartridge. Check the correct replacement stylus instead of fitting another cartridge body.',chain,steps,carts:[],stages:[]};
  if(type&&!mc&&q.input==='phono_mc'&&!stage)return {blocked:true,message:'Choose the MM input for this cartridge. The low-output MC input applies more gain and a different electrical load.',chain,steps};
  if(mc&&(q.input==='phono_mm'||line))return {blocked:true,message:'This selected low-output MC cartridge needs a documented suitable MC phono stage. Use raw PHONO output and feed its LINE output to a regular line input.',chain,steps,carts:[],stages:stageChoices};
  if(type&&stage&&sp?.cartridgeTypes?.length&&!matches(stage))return {blocked:true,message:'The selected phono preamp does not document support for this cartridge type. Choose an appropriate alternative.',chain:[...chain,stage.model],steps,carts:[],stages:stageChoices};
 }else if(used)steps.push('Keep the fitted cartridge for now. Read the model on its body or ask the seller. A replacement needle alone may be all you need.');
 else if(standard&&exactPackage)steps.push('Factory package selected: '+exactPackage.model+'. Confirm the fitted cartridge and its manual before choosing settings.');
 else if(bare)steps.push('Add a cartridge with a stylus. Check the mounting, weight range and tracking force against the arm manual. Allow for fitting and alignment.');
 else steps.push((variants.length?'Choose the exact factory package shown above. ':t?.includedCartridge?'One listed package has '+t.includedCartridge+'. ':'')+'Check what comes with this exact deck. If there is no cartridge, choose “No cartridge fitted” above. If it has one, identify it before buying anything.');
 if(line&&dest.conditional&&dest.inputs.some(isVinylPhonoInput)&&!dest.inputs.includes('line'))return {blocked:true,message:'Do not send LINE output to the listed PHONO input. Confirm a line input or choose raw PHONO output if available.',steps:[],chain:[deck.model,dest.model]};
 if(line&&(stage||isVinylPhonoInput(q.input)))return {blocked:true,message:'Use LINE into LINE, AUX or CD. Remove the extra phono stage and avoid the PHONO input.',steps:[],chain:[deck.model]};
 if(line&&t?.outputModes?.length&&!t.outputModes.includes('line'))return {blocked:true,message:'This deck has no documented LINE output. Choose PHONO.',steps:[],chain:[deck.model]};
 if(stage&&isVinylPhonoInput(q.input))return {blocked:true,message:'Connect the separate preamp to LINE, AUX or CD. Do not feed a second phono stage.',steps:[],chain:[deck.model]};
 if(!stage&&isVinylPhonoInput(q.input)&&!dest.conditional&&!dest.inputs.includes(q.input)&&!['passive','unknown'].includes(dest.kind))return {blocked:true,message:'This device does not have the chosen phono input mode. Choose a documented input or a suitable external phono stage.',chain,steps};
 if(outputUnknown)steps.push('Check the output label or manual. Choose PHONO for a raw cartridge signal or LINE for an already amplified signal.');
 if(line){chain.push('LINE output');steps.push('Confirm the deck has a working built-in preamp and use its LINE setting. Connect to LINE or AUX.');}
 else{
  if(!cart)steps.push('This example assumes a PHONO output and a moving-magnet (MM) cartridge. Check both labels first. A moving-coil cartridge may need a different input. If the deck offers LINE, you may be able to skip a separate preamp.');
  else if(stage&&sp.loadingNote)steps.push(sp.loadingNote);
  if(direct)steps.push('Use the built-in '+vinLabel(integratedInput)+' input. Check the gain and loading details for the selected cartridge before deciding whether to buy a separate preamp.');
  if(needsStage)steps.push('Add a suitable '+(mc?'MC':'MM')+' phono preamp between the deck and the line input. It brings the quiet cartridge signal up to the level the input expects.');
  if(stage)chain.push(stage.model);
  else if(needsStage)chain.push('Choose '+(mc?'an MC':'an MM')+' phono preamp');
 }
 const endpoint=vinylSpeakerEndpoint(catalog,q);
 if(dest.kind==='passive')chain.push('Choose a speaker amplifier');
 if(dest.powerOnly&&!q.volumeControlId)chain.push('Required: volume-controlled line preamp (unless already provided)');
 if(dest.powerOnly&&q.volumeControlId)chain.push(q.volumeControlName+' (variable LINE output to confirm)');
 if(dest.kind!=='passive')chain.push((dest.kind==='unknown'?'Choose an amplifier or powered speakers':dest.model)+(['unknown'].includes(dest.kind)?'':!line&&direct?' ('+vinLabel(integratedInput)+')':dest.conditional&&!dest.inputs.includes('line')?' (analogue input to confirm)':' (LINE)'));
 if(dest.kind==='amplifier'||dest.kind==='passive')chain.push(endpoint.label);
 if(dest.kind==='passive')steps.push('Choose a speaker amplifier in the receiving device list. Keep your passive speakers selected below. A phono stage cannot power them.');
 if(downstream?.powerOnly)steps.push('Use a verified variable output upstream. Confirm volume control and start at minimum before using the power amplifier.');
 if(dest.kind==='preamp'){
  if(downstream?.kind==='passive')return {blocked:true,message:'Use the WiiM Ultra’s LINE output into a speaker amplifier. Passive speakers require an amplifier.',chain,steps};
  if(downstream?.manual&&!downstream.inputs.includes('line')&&downstream.ports.length)return {blocked:true,message:'This downstream device needs a LINE input for the WiiM Ultra. Its PHONO input cannot take this signal.',chain,steps};
  if(downstream&&['amplifier','powered'].includes(downstream.kind)){chain.push(downstream.model+(downstream.conditional?' (input to confirm)':' (LINE)'));if(endpoint.active)chain.push(endpoint.label);}
  else chain.push('Choose amplifier or powered speakers');
 }
 steps.push(...endpoint.details);
 if(endpoint.blocked)return {blocked:true,message:'The selected passive speaker load conflicts with the amplifier requirements.',chain,steps,carts:[],stages:[]};
 if((isVinylPhonoInput(q.input)&&dest.conditional&&!dest.inputs.includes(q.input))||(q.input==='line'&&dest.conditional&&!dest.inputs.includes('line')))steps.push('The selected input is not documented for this model in our catalogue. Check the actual socket and manual; do not assume a connection.');
 steps.push('Check the audio cables, power supplies and ground connection in the manuals. For a replacement cartridge, confirm mounting, alignment and tracking force.');
 const amplifierChoices=vinylDestinationOptions(catalog).filter(d=>!d.conditional&&d.kind==='amplifier'&&
   !vinylSpeakerEndpoint(catalog,{...q,destinationId:d.id}).blocked);
 const destinations=dest.kind==='unknown'||dest.kind==='passive'
   ? [...amplifierChoices,...(dest.kind==='unknown'?vinylDestinationOptions(catalog).filter(d=>!d.conditional&&['powered','preamp'].includes(d.kind)):[])] : [];
 const downstreamChoices=dest.kind==='preamp'&&!['amplifier','powered'].includes(downstream?.kind)
   ? [...amplifierChoices,...vinylDestinationOptions(catalog).filter(d=>d.kind==='powered'&&!d.conditional)] : [];
 const speakerChoices=endpoint.active&&!endpoint.speaker?vinylPassiveSpeakers(catalog).filter(s=>
   !vinylSpeakerEndpoint(catalog,{...q,speakerId:s.id}).blocked):[];
 const missing=[
  ...(!cart&&!standard?['cartridge']:[]),
  ...(needsStage?['a phono preamp']:[]),
  ...(dest.kind==='unknown'||dest.kind==='passive'?['a receiving amplifier or powered speakers']:[]),
  ...(dest.kind==='preamp'&&downstreamChoices.length?['an amplifier or powered speakers after the WiiM Ultra']:[]),
  ...(dest.powerOnly&&!q.volumeControlId?['a volume controller']:[]),
  ...(endpoint.active&&!endpoint.speaker?['passive speakers']:[])
 ];
 return {message:missing.length?'Choose '+missing.join(', ')+' to finish planning the signal path.':
   'The selected components give you a possible signal path. Check the connection details and the cartridge fit before using it.',chain,steps,missing,
 connection:{line,integrated:integratedInput},carts:bare?catalog.records.filter(r=>r.categories.includes('cartridge')&&!r.manual):[],
 stages:needsStage?stageChoices.filter(r=>!r.manual):[],destinations,downstreamChoices,speakerChoices};
}

export function vinylBuildPlan(catalog,q={}){
 const deck=lookup(catalog,q.turntableId,'turntable'),t=spec(deck,'turntable');
 const dest=VINYL_DESTINATIONS.find(x=>x.id===q.destinationId);
 if(!deck||!t)return {status:'needs_model',message:'Choose a record player to start building.'};
 if(!dest||dest.kind==='unknown')return {status:'needs_destination',message:'Choose the amplifier or powered speakers you want to use. We will work out how to join them to '+deck.model+'.'};
 if(!t.includedCartridge||t.cartridgeType!=='MM'||!t.outputModes?.length)return {status:'needs_evidence',message:deck.model+' may need a cartridge or a check of its output setting. '+(dest.inputs.includes('phono_mm')?dest.model+' already has an input for a moving-magnet cartridge. ':'')+'Check the record player manual before buying a separate preamp.'};
 const candidate={...q,cartridge:'factory'},checked=vinylRoute(catalog,candidate);
 const options=checked.status==='documented_route'?[{selection:candidate,chain:checked.chain,changes:[],buys:0}]:vinylNextSteps(catalog,candidate,{limit:Infinity}).options;
 const first=options.find(o=>(!q.stageId||q.stageId==='none'||q.stageId===o.selection.stageId)&&
   (!q.downstreamId||['unknown','generic-passive'].includes(q.downstreamId)||q.downstreamId===o.selection.downstreamId));
 if(!first)return {status:'needs_evidence',message:'We cannot yet establish a complete connection for these models. Keep your equipment and check the source instructions before buying or connecting.'};
 // The search establishes that a route is possible; it must not make
 // a purchase decision on behalf of the visitor. Group valid candidates
 // by the first unresolved equipment role, then wait for an explicit choice.
 const needed=[
  ['destinationId','speaker amplifier',first.selection.destinationId!==candidate.destinationId],
  ['downstreamId','amplifier or powered speakers',dest.kind==='preamp'&&first.selection.downstreamId!==(candidate.downstreamId||'unknown')],
  ['stageId','phono preamp',first.selection.stageId!=='none'&&first.selection.stageId!==(candidate.stageId||'none')]
 ].find(x=>x[2]);
 if(needed){
  const [key,role]=needed;
  const choices=[...new Set(options.map(o=>o.selection[key]))].filter(id=>id&&id!=='none'&&id!=='unknown'&&id!=='generic-passive').map(id=>({id,model:catalog.records.find(r=>r.id===id)?.model||VINYL_DESTINATIONS.find(r=>r.id===id)?.model})).filter(x=>x.model).sort((a,b)=>a.model.localeCompare(b.model));
  const selection={...candidate,mode:first.selection.mode,input:first.selection.input};
  const chain=[deck.model+' ('+first.selection.mode.toUpperCase()+')'];
  if(key==='stageId')chain.push('Required: phono preamp',dest.model+' (LINE)');
  else if(key==='destinationId')chain.push('Phono preamp if needed','Required: speaker amplifier','Your passive speakers');
  else chain.push(...(first.selection.stageId!=='none'?[candidate.stageId&&candidate.stageId!=='none'?catalog.records.find(r=>r.id===candidate.stageId)?.model||'Selected phono preamp':'Phono preamp if needed']:[]),dest.model,'Required: amplifier or powered speakers');
  if(key==='stageId'&&dest.kind==='amplifier')chain.push('Compatible passive speakers');
  if(key==='stageId'&&dest.kind==='preamp')chain.push('Amplifier or powered speakers');
  const message=key==='stageId'?'A separate phono preamp is required to prepare the record player signal for '+dest.model+'. Choose a model below.':key==='destinationId'?'Passive speakers need a speaker amplifier. Choose one below; we will then check whether the record player also needs a separate phono preamp.':'The WiiM Ultra cannot power passive speakers. Choose the downstream amplifier or powered speakers.';
  return {status:'needs_component',selection,chain,route:{status:'conditional',message,chain,notes:[]},required:{key,role,choices},message,cartridge:t.includedCartridge,assumedCartridge:q.cartridge!=='factory'};
 }
 return {status:'proposed',...first,route:vinylRoute(catalog,first.selection),cartridge:t.includedCartridge,assumedCartridge:q.cartridge!=='factory'};
}
