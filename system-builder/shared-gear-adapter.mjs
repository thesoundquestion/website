/**
 * Source-preserving adapter from the canonical registry to the Builder's
 * existing calculator/compatibility representation. Source-published values
 * remain attached to the exact model and category; unknowns stay unknown.
 */
const supportedKinds=new Set(['speaker','amp','source','headphone']);
const validNumber=v=>typeof v==='number'&&Number.isFinite(v);
const basisForSpeaker=b=>b==='1_W_at_1_m'?'power':['2.83_V_at_1_m','2.83 V at 1 m'].includes(b)?'voltage':null;
const basisForHeadphone=b=>b==='dB_SPL_per_mW'?'power':b==='dB_SPL_per_V'?'voltage':null;

export function sharedGearAsLegacyView(entry,kind){
  if(!entry||!supportedKinds.has(kind)||!Array.isArray(entry.categories))return null;
  const sourceDevice=kind==='source'&&entry.categories.some(c=>['computer_sound_card','audio_interface','headphone_amplifier'].includes(c));
  if(!entry.categories.includes(kind)&&!sourceDevice)return null;
  const fact=key=>entry.facts?.[key]?.value;
  const profiles=Array.isArray(entry.profiles)?entry.profiles:[];
  // When a complete exact-model legacy or Builder profile exists, it is the
  // authoritative source of its existing typed values and power-test rows.
  const profile=profiles.find(x=>x.category===kind&&x.from==='system-check/gear.js')||
    profiles.find(x=>x.category===kind&&x.from==='system-builder/supplemental-*.mjs')||null;
  const research=profiles.find(x=>x.category===kind&&x.specifications)||null;
  const specs=research?.specifications||{};
  if(specs.calculationScope==='comparison_only'&&!profile)return {
    model:String(entry.model||''),type:kind,values:{},ratings:[],
    note:String(research.note||'Check the published specifications before entering calculation values.'),
    url:entry.evidence?.[0]?.url||null,details:null,catalogueId:entry.id,
    speakerKind:fact('speakerKind')||null,powered:fact('powered')===true,
    evidence:'Published specifications for comparison; automatic calculation inputs withheld'
  };
  const values={...(profile?.values||{})};
  const put=(key,value)=>{
    if(values[key]===undefined&&validNumber(value))values[key]=value;
  };
  const putBasis=(value)=>{
    if(values.basis===undefined&&value)values.basis=value;
  };
  if(kind==='speaker'){
    put('load',fact('speakerNominalImpedanceOhms'));
    put('minimum',fact('speakerMinimumImpedanceOhms')??specs.speakerMinimumImpedanceOhms);
    put('sensitivity',fact('speakerSensitivityDb'));
    putBasis(basisForSpeaker(fact('speakerSensitivityBasis')));
  }else if(kind==='amp'){
    put('minimum',fact('minimumSpeakerImpedanceOhms'));
  }else if(kind==='headphone'){
    put('load',fact('nominalImpedanceOhms'));
    put('sensitivity',fact('sensitivityDb'));
    putBasis(basisForHeadphone(fact('sensitivityBasis')));
  }else if(kind==='source'){
    put('sourceVoltage',fact('lineOutputVoltageVrms')??specs.lineOutputVoltageVrms);
    // Identify a documented RCA line output, never an RCA phono or speaker output.
    if(values.sourceConnection===undefined&&specs.physicalOutputTypes?.includes('rca_line'))values.sourceConnection='RCA';
    put('sourceZ',fact('lineOutputImpedanceOhms')??specs.lineOutputImpedanceOhms);
  }
  const ratings=(profile?.ratings||[]).filter(row=>Array.isArray(row)&&row.length>=3)
    .map(row=>[...row]);
  if(kind==='amp'&&!ratings.length){
    const facts=fact('speakerPowerRatings');
    if(Array.isArray(facts)){
      for(const row of facts){
        if(validNumber(row?.wattsPerChannel)&&row.wattsPerChannel>0&&
          validNumber(row?.loadOhms)&&row.loadOhms>0&&
          typeof row.duration==='string'&&row.duration.trim()){
          ratings.push([row.wattsPerChannel,row.loadOhms,row.duration,
            ...(row.testConditions!==undefined?[row.testConditions]:[])]);
        }
      }
    }
  }
  const source=entry.evidence?.find(e=>e.from===profile?.from&&/^https:\/\//.test(e.url))||
    entry.evidence?.find(e=>/^https:\/\//.test(e.url));
  return {
    model:String(entry.model||''),
    type:kind,values,ratings,
    note:String(profile?.note||research?.note||(sourceDevice?'Selected source/electronics device. Verify its documented output role; no line or headphone capability is inferred.':'Shared catalogue entry; only source-stated specifications are used.')),
    url:source?.url||null,
    details:profile?.details||null,
    catalogueId:entry.id,
    speakerKind:fact('speakerKind')||null,
    powered:fact('powered')===true,
    evidence:'Shared source-verified catalogue; no unknown specifications inferred'
  };
}
