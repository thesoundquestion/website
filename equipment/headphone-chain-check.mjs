import {headphoneReferences} from './headphone-use-reviews.mjs';
/**
 * Draft headphone-output evidence checker.
 *
 * Reports only documented headphone-output conditions. It deliberately does
 * not extrapolate an amplifier's 32-ohm rating to a 300-ohm headphone, infer
 * loudness from impedance, or certify safety/connector compatibility.
 */
const find=(catalog,id)=>catalog?.records?.find(item=>item.id===id);
const value=(device,key)=>device?.facts?.[key]?.value??null;
const validLoad=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
export const headphoneOutput=device=>device?.connections?.outputs?.some(port=>
  /headphone|6[._]35mm_single_ended|4[._]4mm_balanced|4[._]4mm_compatible_single_ended/.test(port.type)||
  /headphone amplifier output|headphone output/.test(port.scope))===true;
const make=(code,status,summary,explanation)=>({code,status,summary,explanation});
function powerRatings(device) {
  const entries=[];
  const published=value(device,'headphoneOutputPowerRating');
  if(published&&typeof published==='object'&&!Array.isArray(published)){
    if(validLoad(published.loadOhms)&&validLoad(published.milliwattsPerChannel))
      entries.push({
        loadOhms:published.loadOhms,milliwattsPerChannel:published.milliwattsPerChannel,
        testConditions:published.testConditions||'Not specified',
        outputPath:'Headphone output; exact output mode not explicitly given',
        origin:'headphoneOutputPowerRating'
      });
  }
  const rated=value(device,'ratedOutputMilliwatts');
  if(Array.isArray(rated))for(const r of rated){
    const milli=validLoad(r.milliwattsPerChannel)?r.milliwattsPerChannel:
      validLoad(r.wattsPerChannel)?r.wattsPerChannel*1000:null;
    if(validLoad(r.loadOhms)&&validLoad(milli))
      entries.push({
        loadOhms:r.loadOhms,milliwattsPerChannel:milli,
        testConditions:r.testConditions||'Not specified',outputPath:r.outputMode||r.testConditions||'Mode not specified',
        origin:'ratedOutputMilliwatts',
        metric:r.metric||null
      });
  }
  return entries;
}
function headPhoneBalancedCableVerified(headphone) {
  // Only an exact documented balanced headphone-side cable counts.
  return headphone?.connections?.inputs?.some(x=>
    /balanced_headphone_plug_verified/.test(x.type))===true;
}
export function assessHeadphoneChain(catalog,{headphoneId,amplifierId}={}) {
  if(!Array.isArray(catalog?.records))throw new TypeError('Equipment catalogue required');
  const headphone=find(catalog,headphoneId),amp=find(catalog,amplifierId);
  if(!headphone?.categories?.includes('headphone'))throw new RangeError('Selected device is not a documented headphone');
  if(!amp||!headphoneOutput(amp))throw new RangeError('No verified headphone output documented on selected device');
  const checks=[];
  const reference=headphoneReferences(headphone);
  const ohms=reference.impedance;
  const ratings=powerRatings(amp);
  const headphoneBalanced= headPhoneBalancedCableVerified(headphone);
  const matched=validLoad(ohms)?ratings.filter(x=>x.loadOhms===ohms &&
    (!/4[._]4\s*mm\s*balanced|4[._]4mm_balanced/i.test(x.outputPath)||headphoneBalanced)):[];
  if(validLoad(ohms)){
    checks.push(make('rated_load',matched.length?'matching_load_reference':'unverified',
      matched.length?'The manufacturer gives a headphone power rating at the headphones’ listed '+ohms+' Ω load.':
        'We do not have a published power rating at these headphones’ listed '+ohms+' Ω load.',
      matched.length?'Use the rating for the socket you actually plug into. Standard (single-ended) and balanced headphone outputs may have different power ratings.':
        'A power rating for a different impedance cannot tell us how loudly these headphones will play. We need more information, not necessarily a new amplifier.'));
  }else checks.push(make('rated_load','unverified',
    'We have not confirmed the headphones’ impedance (electrical load).',
    'Without that information we cannot reliably compare the amplifier’s power rating.'));
  const ampOutputTypes=amp.connections.outputs.filter(x=>/headphone|6[._]35mm|4[._]4mm/.test(x.type)&&
    !/line_out|preout|speaker_level/.test(x.type));
  const hpInputTypes=headphone.connections?.inputs?.map(x=>x.type)||[];
  const adapterNotes=headphone.connections?.reviewedAdaptableInputs||[];
  const canUse35=ampOutputTypes.some(x=>/3[._]5mm/.test(x.type))&&hpInputTypes.some(x=>/3[._]5mm/.test(x));
  const canUse635=ampOutputTypes.some(x=>/6[._]35mm_single_ended/.test(x.type))&&
    (hpInputTypes.some(x=>/6[._]35mm/.test(x))||adapterNotes.some(x=>/6[._]35mm/.test(x)));
  const uncertainCable=hpInputTypes.some(x=>/variant_specific/.test(x))||
    (headphone.connections?.descriptions||[]).some(x=>/differs by.*revision|inspect.*cable/i.test(x));
  checks.push(make('connector_evidence',(canUse35||canUse635)&&!uncertainCable?'connector_type_documented':'unverified',
    (canUse35||canUse635)&&!uncertainCable?'The published information supports a standard headphone plug connection.':
      'Check which headphone plug and socket your particular models use.',
    'Do not assume a regular headphone cable can be adapted to a 4.4 mm balanced socket. Check the plug and cable are designed for that connection.'));
  const ampZ=value(amp,'outputImpedanceOhms'),ceiling=value(amp,'outputImpedanceCeilingOhms');
  if(validLoad(ohms)&&validLoad(ampZ))
    checks.push(make('output_impedance','published_reference',
      'Published amplifier output impedance: '+ampZ+' Ω; headphone nominal impedance: '+ohms+' Ω.',
      'The amplifier and headphones can affect each other and change the sound. These two numbers alone do not tell us how much or whether you will prefer it.'));
  else if(validLoad(ohms)&&validLoad(ceiling))
    checks.push(make('output_impedance','published_ceiling_only',
      'Published amplifier output-impedance ceiling: '+ceiling+' Ω (not an exact measured value).',
      'This ceiling cannot be treated as a measured value or used alone to predict the tonal effect.'));
  else checks.push(make('output_impedance','unverified',
    'We do not have enough information to assess whether the amplifier’s output impedance may change the headphone sound.',
    'Brand and maximum power do not tell us how this combination will sound.'));
  const sensitivityBasis=reference.basis;
  if(sensitivityBasis==='dB_SPL_per_mW'||sensitivityBasis==='dB_SPL_per_V')
    checks.push(make('sensitivity_reference','published_reference',
      'Headphone sensitivity reference: '+(sensitivityBasis==='dB_SPL_per_mW'?'dB SPL per mW':'dB SPL per V')+'.',
      'Sensitivity describes how loudly headphones play for a given electrical signal. Compare figures using the same measurement reference; this is not a prediction of your actual listening volume.'));
  else checks.push(make('sensitivity_reference','unverified',
    'We have not confirmed how the headphone sensitivity was measured.',
    'Impedance alone cannot tell us how loudly the headphones will play.'));
  return {
    status:matched.length?'some_load_specific_evidence':'no_matched_power_rating',
    headphone:{id:headphone.id,model:headphone.model},
    reference,
    amplifier:{id:amp.id,model:amp.model},
    powerRatingsAtNominalLoad:matched,
    otherPublishedLoads:ratings.filter(r=>r.loadOhms!==ohms ||
      (/4[._]4\s*mm\s*balanced|4[._]4mm_balanced/i.test(r.outputPath)&&!headphoneBalanced))
      .map(({loadOhms,milliwattsPerChannel,outputPath,testConditions})=>
      ({loadOhms,milliwattsPerChannel,outputPath,testConditions})),
    checks,
    disclaimer:'These ratings describe particular test conditions. This is neither a loudness prediction nor a guarantee that your chosen cable and equipment are suitable.'
  };
}
