// Compare published or explicitly entered values without inferring a mode from
// the order of a manufacturer's switch settings.
const evoManual='https://www.project-audio.com/wp-content/uploads/2020/08/DebutCarbonEVO-Userguide.pdf#page=3';
export function vinylPackageVariants(deckId){
 if(deckId!=='research/turntable/pro-ject-debut-carbon-evo')return [];
 return [
  {model:'Ortofon 2M Red',label:'Ortofon 2M Red',source:evoManual},
  {model:'Sumiko Rainier',label:'Sumiko Rainier (documented US package)',source:'https://www.project-audio.com/wp-content/uploads/2020/10/Debut-Carbon-EVO-Folder.pdf#page=12'}
 ];
}
export function packageCartridge(catalog,deckId,variant){
 const variants=vinylPackageVariants(deckId);
 const t=catalog.records.find(r=>r.id===deckId)?.profiles.find(p=>p.category==='turntable')?.specifications;
 const name=variants.length?variants.find(v=>v.model===variant)?.model:t?.includedCartridge?.split(' (')[0];
 if(!name)return null;
 const matches=catalog.records.filter(r=>!r.manual&&r.categories.includes('cartridge')&&
   (r.model===name||r.model==='Audio-Technica '+name));
 return matches.length===1?matches[0]:null;
}
const duo='research/phono_preamp/cambridge-audio-alva-duo';
const zen='research/phono_preamp/ifi-zen-phono';
export function integratedPhono(device,input='phono_mm'){
 if(!['phono_mm','phono_mc'].includes(input)||!device?.inputs.includes(input))return null;
 const mc=input==='phono_mc';
 const a720=device.id==='legacy/amp/yamaha-a-720';
 const yamaha=['a-s301','a-s501','a-s701'].some(model=>device.id==='legacy/amp/yamaha-'+model);
 return {id:device.id,model:device.model+' PHONO '+(mc?'MC':'MM')+' input',profiles:[{category:'phono_preamp',specifications:{
  cartridgeTypes:[mc?'MC':'MM'],...(a720?{
   inputResistanceOhms:47000,mcResistanceOptionsOhms:[220],
   maximumInputMv:mc?10:165,nominalInputMv:mc?0.16:2.5,
   maximumInputCondition:'at 1 kHz and 0.01% distortion'
  }:yamaha?{
   inputResistanceOhms:47000,maximumInputMv:45,maximumInputMinimum:true,
   maximumInputCondition:'at 1 kHz and 0.03% distortion (Yamaha publishes a minimum rating)',
   nominalInputMv:3
  }:{})
 }}],source:a720?'https://audiocircuit.dk/downloads/yamaha/Yamaha-A720-int-sm.pdf#page=2':yamaha?'https://data.yamaha.com/files/download/other_assets/9/332209/web_VEX7910_A-S701_A-S501_A-S301_om_AB_En_A0.pdf#page=19':device.phonoSource||device.source};
}
export function stageAdvice(cart,stage,cablePf=null){
 if(!cart||!stage)return [];
 const c=cart.profiles.find(p=>p.category==='cartridge')?.specifications;
 const s=stage.profiles.find(p=>p.category==='phono_preamp')?.specifications;
 if(!c||!s||!c.cartridgeType)return ['Check the cartridge type and the matching phono input before choosing settings.'];
 const mc=c.cartridgeType==='MC',notes=[];
 const supported=s.cartridgeTypes??[];
 if(supported.length&&!(mc?supported.includes('MC'):supported.includes('MM')||
   (['MI','MI/MP'].includes(c.cartridgeType)&&supported.includes('MI'))))
  return ['This input does not support the selected cartridge type. Choose an input for '+c.cartridgeType+'.'];
 const modes=stage.id===duo?[mc?60:39]:stage.id===zen?(mc?[48,60,72]:[36]):null;
 const loads=mc?s.mcResistanceOptionsOhms:[s.inputResistanceOhms];
 const valid=loads?.filter(x=>Number.isFinite(x)&&x>0)||[];
 if(valid.length&&cart.id==='research/cartridge/denon-dl-103'){
  const compatible=valid.filter(value=>value>=100);
  notes.push('Denon recommends at least 100 Ω when connecting the DL-103 directly to a phono input. '+
    (compatible.length?'These listed loads meet that recommendation: '+compatible.join(', ')+' Ω.':'The listed loads are below that recommendation. Check for a different input setting or stage.'));
 }else if(valid.length){
  const match=Number.isFinite(c.recommendedLoadOhms)?valid.includes(c.recommendedLoadOhms)
    ?'The listed resistance matches the cartridge recommendation.'
    :'No listed resistance exactly matches the cartridge recommendation. Check the permitted range before buying.'
    :'Check the cartridge manual for its permitted load before selecting a setting.';
  notes.push(match+' '+(mc?'MC':'MM')+' input resistance in ohms — '+valid.join(', ')+'.');
 }else notes.push('Confirm input resistance for this cartridge mode. The wrong load can change the tonal balance.');
 const range=c.recommendedCapacitancePf;
 if(!mc&&range?.length===2&&range.every(Number.isFinite)&&s.inputCapacitancePf?.length){
  const [lo,hi]=range;
  const options=s.inputCapacitancePf.filter(Number.isFinite);
  if(Number.isFinite(cablePf)&&cablePf>=0){
   const ok=options.filter(x=>x+cablePf>=lo&&x+cablePf<=hi);
   notes.push((ok.length?'Within the recommended range at '+ok.join(' or ')+' pF on the preamp.':'None of the listed settings falls inside the recommended range. Check the cable or preamp before buying.')+' With your arm and lead included, the totals are '+options.map(x=>x+cablePf).join(' or ')+' pF. This can affect treble.');
  }else notes.push('For the recommended '+lo+'–'+hi+' pF total, include the wiring inside the arm and the lead to the preamp. '+options.map(x=>x>hi?x+' pF already exceeds the range':x+' pF at the preamp leaves '+Math.max(0,lo-x)+'–'+(hi-x)+' pF for wiring').join('. ')+'.');
 }
 const listed=s.gainDb?.filter(Number.isFinite)||[];
 const uncertainMode=!modes&&supported.includes('MM')&&supported.includes('MC');
 let gains=modes||(uncertainMode?[]:listed);
 let maximum=false;
 if(!gains.length&&!uncertainMode&&Number.isFinite(s.maximumGainDb)){gains=[s.maximumGainDb];maximum=true;}
 if(c.outputMv>0&&gains.length){
  const label=gains.length>1?'These examples show how much the signal grows. Check which settings apply to the selected input. ':maximum?'At maximum gain only. ':'';
  notes.push(label+'Estimated line output at the cartridge reference level ('+c.outputMv+' mV'+(c.outputReference?', '+c.outputReference:'')+') — '+gains.map(g=>g+' dB gives about '+Number((c.outputMv*10**(g/20)/1000).toPrecision(3))+' V').join(', ')+'. Louder grooves can produce more. Higher gain can make loud passages distort. Check the next input’s maximum level separately.');
 }else if(uncertainMode&&listed.length)notes.push('Published gain settings across modes: '+listed.join(', ')+' dB. Match the manual’s setting to this cartridge input before estimating output.');
 else notes.push('Check the gain for this input. Too little can leave playback quiet or noisy. Too much can distort loud records.');
 if(stage.id===zen&&mc)notes.push('The gain and resistance are linked: 48 dB with 47000 Ω, 60 dB with 1000 Ω, and 72 dB with 110 Ω. Choose the mode whose load suits your cartridge.');
 if(s.nominalInputMv>0)notes.push('The phono input sensitivity is '+s.nominalInputMv+' mV. This is the manufacturer’s rated reference, not the maximum input.');
 if(s.maximumInputMv>0&&c.outputMv>0){
  const margin=20*Math.log10(s.maximumInputMv/c.outputMv);
  notes.push('Published input '+(s.maximumInputMinimum?'rating starts at ':'limit is ')+s.maximumInputMv+' mV'+(s.maximumInputCondition?' '+s.maximumInputCondition:'')+'. '+
    (margin>0?'That is about '+Math.round(margin)+' dB above the cartridge’s reference output. Actual record peaks can differ.':
     s.maximumInputMinimum?'The cartridge reference reaches or exceeds the stated minimum rating. Check the actual overload limit.':'The cartridge reference reaches or exceeds this input limit. Use a different setting or stage to avoid distortion.'));
 }else if(stage.id===duo){
  notes.push('Cambridge specifies more than 30 dB of overload margin and lists a nominal input of '+(mc?'0.305':'3.35')+' mV in this mode. The manual leaves the overload test conditions unspecified. Loud record peaks and the next input still need checking.');
 }else notes.push('The input overload margin for this cartridge and setting is unverified. Check the manual if louder passages sound harsh or clipped.');
 return notes;
}
