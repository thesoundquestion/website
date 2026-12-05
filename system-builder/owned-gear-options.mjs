/**
 * Ownership-first recommendation paths. All user-entered equipment remains
 * visible; no matching catalog name is a certification of electrical or sonic fit.
 */
import {shortlistExamples} from './recommendations.mjs';
import {acousticEvidenceForPair} from './acoustic-evidence.mjs';
import {shortlistSpeakersForOwnedAmplifier,shortlistPartyPassiveConcepts,ampSpeakerScreening} from './owned-amp-speakers.mjs';
import {assessAmplifierCandidate,manufacturerNominalPairing} from './amplifier-fit.mjs';
import {builderOnlyAmpFor} from './supplemental-amplifiers.mjs';
import {poweredSubPairFor} from './stereo-subwoofer-examples.mjs';
import {isPoweredSpeakerRecord,POWERED_AMP_MESSAGE} from './speaker-route.mjs';
import {sourceSignalMatch} from './source-signal-match.mjs';
import {compareBudgetReferences, retailPriceReference} from './price-references.mjs';
import {listeningTarget} from './listening-target.mjs';
import {sharedGearAsLegacyView} from './shared-gear-adapter.mjs';

const kinds=['speaker','amp','source','headphone'];
const has=x=>Boolean(x?.name);
const owned=own=>kinds.filter(k=>has(own[k]));
const part=(x,role)=>({name:x.name,count:1,role,url:x.record?.url||null});
const common={subtotal:null,priceDate:null,priceComponents:[],pricingStatus:'regional_price_missing',connectionStatus:'owned_path_unverified',
  editorialGoalFocus:true,secondaryFocus:[],sourceBatteryCaution:false,sceneCaution:false,
  placementCaution:false,levelCaution:false};
function attach(item,own,used,message) {
  const retained=used.filter(k=>has(own[k]));
  const separate=owned(own).filter(k=>!retained.includes(k)).map(k=>
    'Keep '+own[k].name+' for separate use; it is not a verified component of this listening path.');
  return {...item,reuseNames:retained.map(k=>own[k].name),keptSeparate:separate,
    ownershipMessage:message,extra:[...(item.extra||[]),...separate]};
}
function sourceNote(own,inputs=[],headphones=false) {
  if(!has(own.source))return 'Check the source output, volume control and connection before purchase.';
  const out=String(own.source.record?.values?.sourceConnection||'');
  if(headphones)return 'Your '+own.source.name+' uses a '+(out||'currently unverified')+
    ' output. A line output is not automatically a headphone amplifier; verify a suitable headphone socket, drive capability and volume control.';
  return 'Your '+own.source.name+': '+sourceSignalMatch(out,inputs).note;
}
function existingPair(own,request) {
  const speaker=own.speaker, amp=own.amp, screen=ampSpeakerScreening(amp);
  const v=speaker.record?.values||{}, nominal=v.load, minimum=v.minimum;
  let blocker=null;
  if(screen.explicitNominalFloor&&Number.isFinite(nominal)&&nominal<screen.explicitNominalFloor)
    blocker=amp.name+' specifies at least '+screen.explicitNominalFloor+' Ω nominal speakers, while '+speaker.name+' is published as '+nominal+' Ω. Do not connect this combination without manufacturer approval.';
  else if(screen.explicitNominalFloor>=8&&Number.isFinite(minimum)&&minimum<6)
    blocker=speaker.name+' has a published '+minimum+' Ω minimum. Its nominal label alone does not establish compatibility with an 8 Ω-only amplifier.';
  const improvement=request.buildIntent==='improve_existing';
  const dynamicDemand=request.level==='high'||request.goal==='dynamic'||
    request.secondary?.includes('dynamic');
  const message=blocker
    ? 'Both parts are already yours, but the published load information raises a specific compatibility concern. Retain them for assessment, not as a confirmed safe pairing.'
    : improvement&&dynamicDemand?
      'Your '+amp.name+' and '+speaker.name+' are the baseline for an occasionally loud / dynamic-music comparison. Check their estimated clean headroom and compare other speakers before deciding whether a change is worthwhile.':
      improvement?
      'Start by checking your '+speaker.name+' and '+amp.name+'. Keeping them is an option, but compare documented alternatives against your specific listening goal.':
      'Keep your '+speaker.name+' and '+amp.name+'. No demonstrated sound-quality deficit justifies replacing either one on the information entered.';
  const use=['speaker','amp'];
  const parts=[part(speaker,'Already owned passive stereo pair'),part(amp,'Already owned amplifier')];
  if(has(own.source)){use.push('source');parts.push(part(own.source,'Already owned source; verify its amplifier connection'));}
  const item={...common,id:'owned-complete',title:speaker.name+' + '+amp.name,
    kind:blocker?'Owned pairing · compatibility alert':'Keep your existing speaker/amplifier pairing',
    architecture:'passive_separates',soundTarget:speaker.name,
    amplifierModel:amp.record&&!amp.userSupplied?amp.name:null,
    speakerModel:speaker.record&&!speaker.userSupplied?speaker.name:null,
    why:message,tradeoff:blocker||'Full speaker impedance, amplifier manual, clean output at your seat and source connections remain unverified.',
    parts,acousticEvidence:acousticEvidenceForPair(speaker,amp),
    loadCaution:blocker,ownershipBlocker:blocker,levelCaution:request.level==='high',
    extra:['Speaker nominal: '+(Number.isFinite(nominal)?nominal+' Ω':'unverified')+
      (Number.isFinite(minimum)?'; published minimum: '+minimum+' Ω.':'.'),
      screen.exactManufacturerRule||'A resistive load power rating does not certify operation into a real speaker’s changing impedance and phase.',
      ...(has(own.source)?[sourceNote(own,['analog'])]:[]),
      'Use System Check to assess clean level at the seat before considering any upgrade.']};
  return attach(item,own,use,message);
}
function keepPoweredPair(own, request, pair) {
  const used = ['speaker'];
  const parts = [{name: pair.model, count: 1, role: 'Already owned powered stereo pair with built-in amplification', url: pair.url}];
  if (has(own.source)) {
    used.push('source');
    parts.push(part(own.source, 'Already owned source. Check its output against the speakers’ inputs.'));
  }
  const msg = 'Keep your '+pair.model+' and use its built-in amplification. '+pair.note;
  const needsAdapter = request.connection && request.connection !== 'undecided' && !pair.inputs.includes(request.connection);
  const item = attach({...common, id:'owned-powered-pair', title:own.speaker.name,
    kind:'Keep your powered stereo pair', architecture:'consumer_powered_pair', why:msg,
    tradeoff:'Use the speakers’ own volume controls. Keep any separate amplifier for passive speakers.',
    parts, extra:['Connect only source-level signals to the line or optical inputs.'],
    connectionStatus:needsAdapter ? 'adapter_needed' : 'native_possible',
    levelCaution:request.level==='high', placementCaution:Number(request.distanceFt)>10}, own, used, msg);
  return {selected:[item], excluded:[], mode:'keep_powered_pair'};
}
function keepPoweredStudioMonitor(own,request){
  // Shared catalogue explicitly identifies these as mains-powered, line-level
  // studio cabinets, NOT passive loads and NOT a one-box stereo pair.
  const sp=own.speaker.record;
  const url=sp?.url||null;
  const source=own.source?.name?['source']:[];
  const item=attach({
    ...common,id:'owned-studio-monitor',kind:'Keep a powered studio monitor · verify stereo quantity and input route',
    title:own.speaker.name+' · powered studio monitor',architecture:'active_studio',
    why:own.speaker.name+' contains its own amplifier. Connect a suitable line-level signal, not the speaker-level output of a receiver or power amplifier.',
    tradeoff:'Catalogue evidence identifies one powered cabinet. Stereo listening usually requires two matched cabinets, suitable output connections and reliable volume control.',
    parts:[{name:own.speaker.name,count:1,role:'Already owned powered studio cabinet; verify if you own one or two',url},
      ...(own.source?.name?[part(own.source,'Potential source; connector, output level and monitoring volume unverified')]:[])],
    extra:[
      'NEVER connect the speaker outputs of an external amplifier to a powered studio monitor XLR or TRS input.',
      'Check mains power for each cabinet, line-level output capability, cable type, gain trim and stereo speaker count.',
      'Internal biamplifier watt figures are not external passive-speaker power ratings.',
      ...(own.amp?.name?['Your '+own.amp.name+' amplifier is retained separately; it must not feed this monitor via speaker terminals.']:[])
    ],
    connectionStatus:'owned_path_unverified',
    levelCaution:request.level==='high',
    placementCaution:Number(request.distanceFt)>10
  },own,['speaker',...source],'Reuse documented powered monitor(s); confirm quantity and source path before buying.');
  return {selected:[item],excluded:[],mode:'keep_powered_studio'};
}
const amps=[
  {model:'Fosi Audio BT20A Pro',inputs:['analog','bluetooth'],compact:true,
    price:189.99,priceDate:'2026-11-13',url:'https://soulfi-audio.ca/product/fosi-audio-bt20a-pro-bluetooth-amplifier/'},
  {model:'Fosi Audio V3 Stereo',inputs:['analog'],compact:true},
  {model:'AIYIMA A07 MAX Stereo',inputs:['analog'],compact:true},
  {model:'Yamaha A-S301',inputs:['analog','optical'],price:649.95,priceDate:'2026-11-12',
    url:'https://www.crutchfield.ca/p_022AS301B/Yamaha-A-S301.html'},
  {model:'Yamaha A-S501',inputs:['analog','optical']},
  {model:'Cambridge Audio CXA61',inputs:['analog','optical']},
  {model:'WiiM Amp',inputs:['analog','optical']},
  {model:'Sony STR-DH190',inputs:['analog','bluetooth']}
];
/**
 * Explain an amplifier shortlist using actual catalog ratings and the visitor's
 * owned speaker / connection / listening goal. Not a universal sound signature.
 */
export function explainAmplifierChoice({idea,record,speaker,request={}}) {
  const nominal=speaker?.record?.values?.load;
  const continuous=(record?.ratings||[]).filter(r=>Array.isArray(r)&&r[2]==='continuous'&&
    Number.isFinite(r[0])&&Number.isFinite(r[1]));
  const atNominal=Number.isFinite(nominal) ? continuous.find(r=>r[1]===nominal) : null;
  const rated=atNominal||continuous[0]||null;
  const ratingText=atNominal ? atNominal[0]+' W at '+atNominal[1]+' Ω (published continuous rating at this nominal load)' :
    rated ? rated[0]+' W at '+rated[1]+' Ω (different-load continuous rating; output at this speaker load unverified)' :
    'no verified continuous power figure in our catalog';
  const speakerText=Number.isFinite(nominal)?
    speaker.name+' is listed as '+nominal+' Ω nominal' :
    speaker.name+' has no validated nominal impedance in our catalog';
  const connection=String(request.connection||'undecided');
  const connections=Array.isArray(idea.inputs)?idea.inputs:[];
  const sourceMatches=connection!=='undecided'&&connections.includes(connection);
  const connectionNote=connection==='undecided' ?
    'Your input/volume-control path still needs checking' :
    sourceMatches ? 'Its catalogued '+connection+' input matches your requested connection type; verify the exact jack and signal level' :
      'A native '+connection+' input is not documented in this shortlist; suitable external hardware may be needed';
  const goalNotes={
    dynamic:'For your dynamic-impact goal, this rating gives a headroom figure to investigate, not a clean-SPL guarantee',
    bass:'For your bass goal, amplifier power alone cannot extend the speakers’ low-frequency response',
    imaging:'For your imaging goal, room symmetry and speaker placement matter; these watt ratings cannot establish imaging quality',
    natural:'For your natural-timbre goal, power and impedance specs do not prove a particular tonal character',
    low_volume:'For quiet listening, hiss and low-volume channel balance need testing; higher wattage alone proves neither',
    all_rounder:'For balanced listening, the key is a suitable load, source path and enough clean level rather than a brand sound signature',
    party:'For high-output use, sustained output and coverage must be checked; a home stereo rating alone cannot establish event suitability'
  };
  // A continuous rating at another impedance cannot support even a provisional
  // same-load headroom claim; short-burst figures do not substitute for it.
  const fit=atNominal ? (goalNotes[request.goal]||goalNotes.all_rounder) :
    'No published continuous output at this speaker’s exact nominal load; headroom cannot be inferred from other loads or marketing peak watts';
  const summary='Keeps your '+speaker.name+'. '+idea.model+' has '+ratingText+
    '; '+speakerText+'. '+connectionNote+'. This is a first-stage equipment match, not verified safe loading or clean output.';
  const evidence=[
    'Published rating: '+(rated ? rated[0]+' W at '+rated[1]+' Ω'+(rated[3]?' — '+rated[3]:'') :
      'no verified comparable continuous power rating in the preset')+'.',
    'Load basis: '+speakerText+'. Check the actual impedance minimum, phase and amplifier manual before connecting.',
    'Source: '+connectionNote+'.',
    'Preference: '+fit+'. No measurable sound signature or audible improvement is inferred from amplifier brand, type or power rating.'
  ];
  return {summary,evidence,source:record?.url||null,goalNote:fit,
    ratingWatts:atNominal?.[0]??null,ratingOhms:atNominal?.[1]??null,
    otherLoadReferenceWatts:!atNominal?rated?.[0]??null:null,
    otherLoadReferenceOhms:!atNominal?rated?.[1]??null:null,
    inputFit:connection==='undecided'?'unknown':sourceMatches?'listed':'requires_check'};
}

/** Speaker ownership requires shopping for an amp, not replacing the speakers. */
export function shortlistAmpsForOwnedSpeakers({own={},request={},inventory={},catalog=null}={}) {
  let speaker=own.speaker||{};
  const canonical=catalog?.records?.find(r=>r.model===speaker.name&&r.categories.includes('speaker'));
  const specs=canonical?.profiles?.find(p=>p.category==='speaker'&&p.specifications)?.specifications;
  // Published exact-model nominal impedance supports conditional shopping guidance,
  // not promotion to the certified calculator or automatic System Check.
  const provisional=!Number.isFinite(speaker.record?.values?.load)&&specs?.calculationScope==='comparison_only'&&specs.powered===false&&Number.isFinite(specs.speakerNominalImpedanceOhms)&&specs.speakerNominalImpedanceOhms>0;
  if(provisional)speaker={...speaker,record:{...speaker.record,values:{...speaker.record?.values,load:specs.speakerNominalImpedanceOhms,minimum:specs.speakerMinimumImpedanceOhms,recommendedAmpMinW:specs.recommendedAmplifierPowerWatts?.[0],recommendedAmpMaxW:specs.recommendedAmplifierPowerWatts?.[1]}}};
  const target=listeningTarget(request),distance=Number(request.distanceFt);
  const reference=specs?.speakerSensitivityBasis==='2.83_V_at_1_m'?2.83**2/specs.speakerNominalImpedanceOhms:specs?.speakerSensitivityBasis==='1_W_at_1_m'?1:null;
  const requiredPeak=provisional&&reference&&Number.isFinite(specs.speakerSensitivityDb)&&Number.isFinite(distance)&&distance>0?reference*10**((target.peakDb-specs.speakerSensitivityDb+20*Math.log10(distance*0.3048))/10):null;
  const planningNote=provisional?'Manufacturer specifies '+specs.speakerNominalImpedanceOhms+' Ω nominal'+(Number.isFinite(specs.speakerMinimumImpedanceOhms)?', '+specs.speakerMinimumImpedanceOhms+' Ω minimum':'')+'. '+(requiredPeak!==null?'At '+distance+' ft, an illustrative one-speaker free-field estimate needs about '+Math.ceil(requiredPeak)+' W at the nominal load for '+target.peakDb+' dB peaks. Room gain, impedance variation and compression are not included. ':'')+(specs.speakerKind==='passive_center'?'This is a centre-channel speaker, normally used with an AV receiver or a compatible separately driven centre channel; it is not a stereo pair. ':''):'';

  if(isPoweredSpeakerRecord(speaker.record)||poweredSubPairFor(speaker.name))
    return {selected:[],excluded:[{title:speaker.name,reason:POWERED_AMP_MESSAGE}],mode:'powered_speaker_not_passive'};
  const nominal=speaker.record?.values?.load;
  const minimum=speaker.record?.values?.minimum;
  const selected=[],conditional=[],excluded=[];
  for(const idea of amps) {
    const record=(inventory.amp||[]).find(x=>x.model===idea.model)||
      builderOnlyAmpFor(idea.model)||sharedGearAsLegacyView(catalog?.records?.find(r=>r.model===idea.model&&r.categories.includes('amp')),'amp');
    if(!record)continue;
    const screen=ampSpeakerScreening({name:idea.model,record});
    // Never recommend a new amplifier against an unknown nominal speaker load.
    if(!Number.isFinite(nominal)){
      excluded.push({title:idea.model,reason:'The owned speaker has no verified numeric nominal impedance. The matching must wait for an exact speaker specification.'});
      continue;
    }
    // A low test impedance is not a maker-approved nominal speaker limit.
    // Missing impedance phase curves alone cannot disqualify a candidate.
    const manualPairing=manufacturerNominalPairing(idea.model,nominal);
    if(manualPairing&&!manualPairing.supported){
      excluded.push({title:idea.model,reason:manualPairing.statement});
      continue;
    }
    if(!manualPairing&&Number.isFinite(screen.explicitNominalFloor)&&
       Number.isFinite(nominal)&&nominal<screen.explicitNominalFloor){
      excluded.push({title:idea.model,reason:'The published amplifier minimum is '+
        screen.explicitNominalFloor+' Ω nominal, while these speakers are '+nominal+' Ω nominal.'});
      continue;
    }
    const snapshot = request.region==='CA'&&request.currency==='CAD'&&Number.isFinite(idea.price) ? {
      date:idea.priceDate,components:[{label:idea.model,amount:idea.price,url:idea.url}]
    } : null;
    const prices=retailPriceReference(snapshot,request.referenceDate);
    const rationale=explainAmplifierChoice({idea,record,speaker,request});
    const fit=assessAmplifierCandidate({idea,record,speaker,request});
    // An exact-load continuous rating earns priority, but missing one must
    // not discard a candidate with acceptable nominal impedance permission.
    // Another-load watt figure is NEVER converted into a made-up output.
    if(!Number.isFinite(nominal)){
      excluded.push({title:idea.model,reason:'No usable nominal speaker impedance was supplied.'});
      continue;
    }
    if(!fit.amp.exact&&fit.amp.displayWatts===null){
      excluded.push({title:idea.model,reason:'No documented continuous rating for this amplifier at any speaker test load.'});
      continue;
    }
    const requestedInput=String(request.connection||'undecided');
    const sourcePath=has(own.source)?sourceSignalMatch(own.source.record?.values?.sourceConnection,idea.inputs):null;
    if(requestedInput!=='undecided'&&!idea.inputs.includes(requestedInput)){
      excluded.push({title:idea.model,reason:'Requested '+requestedInput+' connection is not documented as a native input.'});
      continue;
    }
    const exactPower=fit.amp.exact;
    const ratingSummary=exactPower?
      idea.model+' is published at '+fit.amp.watts+' W/channel continuously into '+
        nominal+' Ω, matching the published nominal impedance of '+speaker.name+'. ':
      idea.model+' has no directly documented continuous output rating at '+nominal+
        ' Ω for '+speaker.name+'. '+(fit.amp.displayWatts!==null?
        'The published '+fit.amp.displayWatts+' W / '+fit.amp.displayOhms+
        ' Ω test must not be converted into a power estimate at '+nominal+' Ω. ':'');
    const message=planningNote+ratingSummary+
      (manualPairing?manualPairing.statement:
        'Check the manufacturer’s supported nominal speaker impedance.')+
      (exactPower&&fit.documentedBurst!==null?' Its separate '+fit.documentedBurst+
        ' W/channel short-burst figure at '+nominal+' Ω provides additional test information.':'');
    const used=['speaker'];const parts=[part(speaker,'Already owned; no new speaker purchase'),
      {name:idea.model,count:1,role:'Only new amplifier candidate, subject to verification',url:record.url}];
    if(has(own.source)){used.push('source');parts.push(part(own.source,'Already owned source, connection check required'));}
    (fit.amp.exact&&(!sourcePath||sourcePath.direct||sourcePath.status==='unknown')?selected:conditional).push(attach({...common,id:'owned-speaker-amp-'+idea.model.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
      title:speaker.name+' + '+idea.model,kind:provisional?'Conditional amplifier candidate · published speaker specifications':'Keep your speakers · add an amplifier',
      architecture:'passive_separates',soundTarget:speaker.name,why:message,
      amplifierModel:idea.model,speakerModel:speaker.name,manualPairing,
      amplifierReason:message,amplifierEvidence:[
        exactPower?'Rated continuously: '+fit.amp.watts+' W/channel at '+nominal+' Ω.':
          'No published continuous output at '+nominal+' Ω: do not predict output from another load.',
        ...(manualPairing?[manualPairing.statement+' Speaker impedance setting: '+manualPairing.setting+'.']:[]),
        ...(fit.documentedBurst!==null?['IHF short-burst rating: '+fit.documentedBurst+' W/channel at '+nominal+' Ω.']:[]),
        'The listening-level headroom result depends on the chosen dB SPL target and distance.'
      ],amplifierSource:rationale.source,
      amplifierFit:fit,amplifierFitRank:fit.sortValue+(sourcePath?.direct?2:0),compactAmp:idea.compact===true,
      matchEvidence:provisional?'published_speaker_planning_only':exactPower?'exact_load_rating':'nominal_load_only',
      sourceConnectionStatus:sourcePath?.status||'not_selected',
      tradeoff:'Compare current local cost and actual available inputs; different wattage is not proof of different sound quality.',
      loadCaution:exactPower||provisional&&manualPairing?.supported?null:
        'No comparable amplifier power test at '+nominal+' Ω. This is a conditional impedance and connection candidate, not a proven headroom match.',
      parts,...prices,
      pricingStatus:prices.subtotal===null?'regional_price_missing':'partial_subtotal',
      priceEvidence:idea.model==='Fosi Audio BT20A Pro'?
        'corroborated_ordinary_CAD_asking_32V_PSU_variant_check':null,
      sceneCaution:false,levelCaution:false,
      extra:[...(sourcePath?[sourcePath.note]:[]),...(provisional?[planningNote,'Confirm actual amplifier load permission, channel configuration and clean output. This is a planning lead, not a certified pairing.']:[])]},
      own,used,message));
  }
  selected.sort((a,b)=>b.amplifierFitRank-a.amplifierFitRank ||
    compareBudgetReferences(a.subtotal,b.subtotal,request) || a.title.localeCompare(b.title));
  // Return fully comparable candidates first. Fill remaining slots with
  // qualified alternatives only when fewer than three exact-load matches exist.
  // A conditional option must never masquerade as a calculated wattage match.
  conditional.sort((a,b)=>b.amplifierFitRank-a.amplifierFitRank||
    compareBudgetReferences(a.subtotal,b.subtotal,request)||a.title.localeCompare(b.title));
  const shortlist=[...selected.slice(0,3),
    ...conditional.slice(0,Math.max(0,3-selected.length))];
  if (shortlist.length===3 && !shortlist.some(item=>item.compactAmp) && request.level!=='high' &&
      request.goal!=='party' && request.useCase!=='party' && request.useCase!=='outdoors') {
    // Leave room to compare a simpler amplifier at ordinary listening levels.
    const compact=selected.find(item=>item.compactAmp && item.amplifierFit.directInput);
    if (compact) shortlist.push(compact);
  }
  return {selected:shortlist,excluded,mode:'keep_speakers'};
}
function keepHeadphone(own,request){
  const used=['headphone'],parts=[part(own.headphone,'Already owned; keep this headphone')];
  if(has(own.source)){used.push('source');parts.push(part(own.source,'Already owned source; headphone-drive compatibility unverified'));}
  const msg='Keep your '+own.headphone.name+'. No demonstrated limitation shows it needs replacing. Confirm fit, isolation, tonal preference and a suitable headphone output.';
  return attach({...common,id:'owned-headphones',title:own.headphone.name,kind:'Keep your existing headphones',
    architecture:'headphone_first',soundTarget:own.headphone.name,why:msg,
    tradeoff:'No verified drive/output or fit result; source and sound preferences remain individual.',
    parts,extra:[sourceNote(own,[],true),'The output must support the headphone sensitivity, impedance and comfortable volume without excess noise.']},own,used,msg);
}
function keepAmp(own,request,inventory){
  const r=shortlistSpeakersForOwnedAmplifier({...request,amp:own.amp,speakers:inventory.speaker||[]});
  const selected=r.selected.map(item=>{
    const used=['amp'];const parts=[part(own.amp,'Already owned; no new amplifier purchase'),...item.parts];
    if(has(own.source)){used.push('source');parts.push(part(own.source,'Already owned; verify matching amp input'));}
    const changingSpeakers=Boolean(request.upgradeReference?.name);
    const msg=changingSpeakers
      ? 'Keep your '+own.amp.name+' and compare '+item.title+' with your existing '+
        request.upgradeReference.name+'. These are alternatives to investigate, not verified improvements.'
      : 'Keep your '+own.amp.name+' and investigate '+item.title+' for the missing stereo speakers. The amplifier’s load suitability is still conditional.';
    return attach({...item,why:changingSpeakers?item.why:msg,speakerRationale:item.why,parts,preferenceMatchAvailable:true,
      extra:[...(item.extra||[]),...(has(own.source)?[sourceNote(own,['analog'])]:[])]},own,used,msg);
  });
  return {selected,excluded:r.excluded,mode:'keep_amp'};
}
function keepSource(own,request,inventory={}){
  const partyPassive=(request.goal==='party'||request.useCase==='party') &&
    request.architecture==='passive_separates' && request.power!=='battery';
  const r=partyPassive ?
    shortlistPartyPassiveConcepts({...request,speakers:inventory.speaker||[]}) :
    shortlistExamples(request);
  const selected=r.selected.map(item=>{
    const msg='Keep your '+own.source.name+' as the source for this system. The remaining speakers and amplification are examples, not a reason to replace the source.';
    return attach({...item,why:msg,preferenceMatchAvailable:true,
      parts:[part(own.source,'Already owned source, suitable input to verify'),...item.parts],
      extra:[...(item.extra||[]),sourceNote(own,item.connections||[],item.architecture==='headphone_first')],
      sourceCaution:sourceNote(own,item.connections||[],item.architecture==='headphone_first'),
      sourceBatteryCaution:request.power==='battery'},own,['source'],msg);
  });
  return {selected,excluded:r.excluded,mode:'keep_source'};
}
function keepSeparate(own,request){
  const msg='Keep the equipment you entered for its compatible use. The selected '+request.architecture+
    ' or '+request.power+' requirement cannot be assumed to use it directly; that is a pathway limitation, not proof of poor sound quality.';
  return attach({...common,id:'owned-other-route',title:'Your existing equipment',
    kind:'Keep for its supported listening use',architecture:request.architecture||'open',
    why:msg,tradeoff:'Check the exact signal path and power requirements before buying a different architecture.',
    parts:owned(own).map(k=>part(own[k],'Already owned; no new purchase assumed')),
    extra:['Different format, connection or off-grid requirements may need separate equipment.']},
    own,owned(own),msg);
}
/**
 * Only an explicit "improve existing" request permits comparing replacements
 * for working powered speakers or headphones. Treat documented system examples
 * as alternatives, NOT proof of more output or better sound. The owned source
 * follows the comparison only with the same output/drive checks as elsewhere.
 */
function compareOwnedListeningOptions(own,request,architecture,kind,catalog=null){
  if(request.buildIntent!=='improve_existing'||!has(own[kind]))return [];
  const current=own[kind].name;
  const options=shortlistExamples({...request,architecture},catalog).selected;
  return options.filter(item=>!(item.parts||[]).some(p=>
    String(p.name||'').toLowerCase().includes(current.toLowerCase()))).slice(0,3).map(item=>{
    const reuse=has(own.source)?['source']:[];
    const sourceParts=has(own.source)?[part(own.source,
      'Already owned source; output, volume and input compatibility require verification')]:[];
    const note=has(own.source)?sourceNote(own,item.connections||[],architecture==='headphone_first'):null;
    const type=kind==='headphone'?'headphones':'powered speakers';
    const reason='You asked to improve your existing setup. Compare '+item.title+
      ' with your '+current+' for your listening priorities. This is a different '+
      type+' option to audition or investigate, not evidence that your current equipment performs worse.';
    return attach({...item,why:reason,compareAgainst:{kind,model:current},
      parts:[...sourceParts,...(item.parts||[])],
      extra:[...(item.extra||[]),...(note?[note]:[]),
        'Check the exact connection, level capability and real local total before replacing owned equipment.']},
      own,reuse,reason);
  });
}
function comparisonReasons(own,request){
  const out=[];
  if(request.power==='battery')out.push('Battery operation may justify a separate portable system. Your mains equipment remains useful where wall power exists.');
  if(request.architecture==='party_pa'||request.useCase==='party')out.push('A home setup is not automatically a suitable event PA. Verify coverage, sustained output, transport and power before replacing anything.');
  if(has(own.speaker))out.push(request.buildIntent==='improve_existing' ?
    'A higher-sensitivity or larger speaker can be worth investigating for your level, bass or dynamic goals. Compare published figures using compatible measurement methods, then verify actual clean output; the Builder has not measured a deficiency in your present speakers.' :
    'Replacing your speakers requires a demonstrated limitation in bass, headroom, condition, placement or compatibility; none was measured by this form.');
  if(has(own.amp))out.push('Replacing your amplifier requires an actual load restriction, inadequate clean power, missing input or defect; a newer receiver is not inherently better.');
  if(has(own.source))out.push('Replace your source/DAC only if its output, input format or demonstrated performance cannot meet this path.');
  if(has(own.headphone))out.push('Replace your headphones only for a real fit, isolation, sound or output mismatch.');
  return out;
}
export function ownershipPlan({own={},request={},inventory={},catalog=null}={}){
  if(!owned(own).length)return null;
  const arch=request.architecture||'open';
  // A loud/party listening GOAL is not a request to discard a working
  // passive stereo. Only an explicit PA architecture or mandatory battery
  // requirement forces the separate-event-system treatment.
  const event=arch==='party_pa'||request.power==='battery';
  const headphonePath=arch==='headphone_first'||(arch==='open'&&!has(own.speaker)&&!has(own.amp)&&has(own.headphone));
  const poweredPair=poweredSubPairFor(own.speaker?.name);
  const poweredStudio=own.speaker?.record?.speakerKind==='powered_studio_monitor';
  const poweredPa=own.speaker?.record?.speakerKind==='powered_pa_speaker';
  let plan;
  if(headphonePath&&has(own.headphone))plan={selected:[
    keepHeadphone(own,request),
    ...compareOwnedListeningOptions(own,request,'headphone_first','headphone',catalog)
  ],excluded:[],mode:'keep_headphones'};
  else if(poweredStudio||poweredPa) {
    // No amplifier matching can ever run on these powered line-input units.
    if(poweredStudio&&!event){
      plan=keepPoweredStudioMonitor(own,request);
      plan.selected.push(...compareOwnedListeningOptions(own,request,'active_studio','speaker',catalog));
    }else plan={selected:[keepSeparate(own,request)],excluded:[],mode:'retain_powered_separate'};
  }
  else if(poweredPair) {
    if(!event&&(arch==='open'||arch==='consumer_powered_pair')){
      plan=keepPoweredPair(own,request,poweredPair);
      plan.selected.push(...compareOwnedListeningOptions(own,request,'consumer_powered_pair','speaker',catalog));
    }else plan={selected:[keepSeparate(own,request)],excluded:[],mode:'retain_separate'};
  }
  else if(!event&&(arch==='open'||arch==='passive_separates')&&has(own.speaker)&&has(own.amp)){
    const first=existingPair(own,request);
    // A known electrical blocker stays in excluded, never in a purchase/keep card.
    const selected=first.ownershipBlocker?[]:[first];
    const excluded=first.ownershipBlocker?
      [{title:first.title,reason:first.ownershipBlocker}]:[];
    if(first.ownershipBlocker){
      const partial=shortlistAmpsForOwnedSpeakers({own,request,inventory,catalog});
      if(partial.selected.length)selected.push(partial.selected[0]);
    }
    if(request.buildIntent==='improve_existing'){
      const byAmp=keepAmp(own,{...request,upgradeReference:own.speaker},inventory);
      // Real, catalog-backed speaker alternatives are research candidates, not
      // declared upgrades. Always show them when the user explicitly asks to
      // improve a system, even if the current pair has no diagnosed defect.
      selected.push(...byAmp.selected.filter(item=>item.speakerModel!==own.speaker.name).slice(0,4));
    }else if(first.ownershipBlocker){
      const byAmp=keepAmp(own,request,inventory);
      if(byAmp.selected.length)selected.push(byAmp.selected[0]);
    }
    plan={selected,excluded,mode:request.buildIntent==='improve_existing'?
      'improve_existing_pair':'keep_both'};
  }
  else if(!event&&(arch==='open'||arch==='passive_separates')&&has(own.speaker)&&!has(own.amp))
    plan=shortlistAmpsForOwnedSpeakers({own,request,inventory,catalog});
  else if(!event&&(arch==='open'||arch==='passive_separates')&&has(own.amp)&&!has(own.speaker))
    plan=keepAmp(own,request,inventory);
  else if(has(own.source)&&!has(own.speaker)&&!has(own.amp)&&!has(own.headphone))
    plan=keepSource(own,request,inventory);
  else if(has(own.speaker)&&has(own.amp)) {
    const item=existingPair(own,request);
    item.pathwayCaution='This keeps your passive stereo system for a separate mains-powered listening route; it does not meet the selected '+arch+' / '+request.power+' requirement.';
    plan=item.ownershipBlocker?
      {selected:[],excluded:[{title:item.title,reason:item.ownershipBlocker}],mode:'keep_separate_pair'}:
      {selected:[item],excluded:[],mode:'keep_separate_pair'};
  }
  else if(has(own.speaker)){
    const alt=shortlistAmpsForOwnedSpeakers({own,request,inventory,catalog});
    for(const item of alt.selected)
      item.pathwayCaution='This preserves your passive speakers in a separate stereo route, not the requested '+arch+' / '+request.power+' route.';
    plan={...alt,mode:'keep_separate_speaker'};
  }
  else if(has(own.amp)){
    const alt=keepAmp(own,request,inventory);
    for(const item of alt.selected)
      item.pathwayCaution=(arch==='open' && request.power!=='battery' &&
        (request.goal==='party'||request.useCase==='party')) ?
        'Your amplifier can remain in a passive high-output system if the exact speaker load and clean level are verified; this does not certify it as an event PA.' :
        'This preserves your amplifier for a separate passive stereo route, not the requested '+arch+' / '+request.power+' route.';
    plan={...alt,mode:'keep_separate_amp'};
  }
  else if(has(own.headphone)){
    const item=keepHeadphone(own,request);
    item.pathwayCaution='Your headphones can still serve a separate personal listening path, but they do not satisfy the requested '+arch+' / '+request.power+' route.';
    plan={selected:[item],excluded:[],mode:'keep_separate_headphones'};
  }
  else plan={selected:[keepSeparate(own,request)],excluded:[],mode:'retain_separate'};
  // Independent caller safety gate: ownershipPlan is also used outside
  // the DOM renderer, so blocked load/connection candidates must never
  // remain in selected even when the user owns some or all components.
  const blocked=(plan.selected||[]).filter(item=>
    item.safetyStatus==='blocked'||Boolean(item.ownershipBlocker)||Boolean(item.loadCaution));
  if(blocked.length){
    const rejected=blocked.map(item=>({title:item.title,
      reason:item.ownershipBlocker||item.loadCaution||item.safetyReason||
        'Exact-model load or connection safety is not established.'}));
    plan={...plan,selected:plan.selected.filter(item=>!blocked.includes(item)),
      excluded:[...(plan.excluded||[]),...rejected]};
  }
  // Never replace a rejected unsafe pairing with a generic 'keep it' recommendation.
  if(!plan.selected.length && !(plan.excluded||[]).length)plan.selected=[keepSeparate(own,request)];
  return {...plan,comparisonReasons:comparisonReasons(own,request)};
}
