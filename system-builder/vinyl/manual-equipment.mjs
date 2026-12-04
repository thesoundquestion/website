// Temporary records belong only to this tab and never enter the catalogue.
const roles={
 deck:['record player','turntable',[['output','Output',['','phono','line','switchable']]]],
 cartridge:['cartridge','cartridge',[['type','Type',['','MM','MC','MI']],['mv','Output (mV)'],['load','Recommended resistance (ohms)']]],
 stage:['phono preamp','phono_preamp',[['type','Selected input',['','MM','MC','MI']],['gain','Gain for this input (dB)'],['load','Input resistance (ohms)'],['cap','Input capacitance (pF)'],['maximum','Maximum phono input in this mode (mV)']]],
 destination:['receiving device','amp',[['kind','Equipment type',['','Integrated amplifier or receiver','Power amplifier','Powered speakers']],['port','Available input',['','LINE','PHONO MM','Both','PHONO MC','LINE + PHONO MM/MC']]]],
 downstream:['downstream device','amp',[['kind','Equipment type',['','Integrated amplifier or receiver','Power amplifier','Powered speakers']],['port','Available input',['','LINE']]]],
 speaker:['passive speaker','speaker',[['load','Nominal impedance (ohms)']]]
};
const get=id=>document.getElementById(id);
export function installManual(){
 for(const [role,[label,,fields]] of Object.entries(roles)){
  const select=get(role);
  select.append(new Option('My '+label+' is not listed…','manual/'+role));
  const box=document.createElement('fieldset');box.id='entry-'+role;box.hidden=true;
  const legend=document.createElement('legend');legend.textContent='Your '+label+' (optional details)';box.append(legend);
  for(const [key,title,options] of [['name','Make and model'],...fields]){
   const row=document.createElement('label');row.className='sb-field';row.textContent=title;
   const input=document.createElement(options?'select':'input');input.id='manual-'+role+'-'+key;
   if(options)for(const v of options)input.append(new Option(v||'Not sure',v));
   else if(key==='name')input.maxLength=100;
   else{input.type='number';input.min='0';input.step='any';}
   row.append(input);box.append(row);
  }
  select.closest('label').after(box);
 }
}
export function manualCatalog(base){
 const records=[...base.records];
 for(const [role,[label,category]] of Object.entries(roles)){
  const id='manual/'+role,box=get('entry-'+role);
  box.hidden=get(role).value!==id;
  if(box.hidden)continue;
  const value=k=>get('manual-'+role+'-'+k)?.value.trim()||'';
  const num=k=>{const n=Number(value(k));return value(k)&&Number.isFinite(n)&&n>=0?n:null;};
  const kind=value('kind'),powered=kind==='Powered speakers',type=value('type'),port=value('port'),output=value('output');
  const cat=powered?'speaker':category;
  const s={calculationScope:'comparison_only'};
  if(role==='deck')s.outputModes=output==='switchable'?['phono','line']:output?[output]:[];
  if(role==='cartridge')Object.assign(s,{cartridgeType:type,outputMv:num('mv'),recommendedLoadOhms:num('load')});
  if(role==='stage')Object.assign(s,{cartridgeTypes:type?[type]:[],gainDb:[num('gain')],maximumInputMv:num('maximum'),inputResistanceOhms:num('load'),mcResistanceOptionsOhms:[num('load')].filter(Number.isFinite),inputCapacitancePf:[num('cap')].filter(Number.isFinite)});
  if(role==='speaker')s.speakerNominalImpedanceOhms=num('load');
  if(category==='amp')Object.assign(s,{powered,amplifierKind:kind,physicalInputTypes:[...(['Both','LINE','LINE + PHONO MM/MC'].includes(port)?['line_in']:[]),...(['Both','PHONO MM','LINE + PHONO MM/MC'].includes(port)?['phono_mm']:[]),...(['PHONO MC','LINE + PHONO MM/MC'].includes(port)?['phono_mc']:[])]});
  records.push({id,manual:true,model:value('name')||'Your '+label,categories:[cat],profiles:[{category:cat,specifications:s}],evidence:[],connections:{inputs:[],outputs:[]}});
 }
 return {...base,records};
}
