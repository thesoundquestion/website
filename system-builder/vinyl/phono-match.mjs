// Compare published or explicitly entered values without inferring a mode from
// the order of a manufacturer's switch settings.
export function packageCartridge(catalog,deckId){
 const t=catalog.records.find(r=>r.id===deckId)?.profiles.find(p=>p.category==='turntable')?.specifications;
 const name=t?.includedCartridge?.split(' (')[0];
 if(!name)return null;
 const matches=catalog.records.filter(r=>!r.manual&&r.categories.includes('cartridge')&&
   (r.model===name||r.model==='Audio-Technica '+name));
 return matches.length===1?matches[0]:null;
}
export function stageAdvice(cart,stage,cablePf=null){
 if(!cart||!stage)return [];
 const c=cart.profiles.find(p=>p.category==='cartridge')?.specifications;
 const s=stage.profiles.find(p=>p.category==='phono_preamp')?.specifications;
 if(!c||!s||!c.cartridgeType)return ['Check the cartridge type and the matching phono input before choosing settings.'];
 const mc=c.cartridgeType==='MC',notes=[];
 const loads=mc?s.mcResistanceOptionsOhms:[s.inputResistanceOhms];
 const valid=loads?.filter(x=>Number.isFinite(x)&&x>0)||[];
 if(valid.length){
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
 let gains=s.gainDb?.filter(Number.isFinite)||[];
 let maximum=false;
 if(!gains.length&&Number.isFinite(s.maximumGainDb)){gains=[s.maximumGainDb];maximum=true;}
 if(c.outputMv>0&&gains.length){
  const label=gains.length>1?'These examples show how much the signal grows. Check which settings apply to the selected input. ':maximum?'At maximum gain only. ':'';
  notes.push(label+'Estimated line output at the cartridge reference level ('+c.outputMv+' mV'+(c.outputReference?', '+c.outputReference:'')+') — '+gains.map(g=>g+' dB gives about '+Number((c.outputMv*10**(g/20)/1000).toPrecision(3))+' V').join(', ')+'. Louder grooves can produce more. Check overload limits on both the phono stage and the next input. Higher gain can make loud passages distort.');
 }else notes.push('Check the gain for this input. Too little can leave playback quiet or noisy. Too much can distort loud records.');
 return notes;
}
