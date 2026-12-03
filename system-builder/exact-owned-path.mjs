/** Exact owned-equipment facts, not a purchasing or electrical safety certificate.
 * Read only canonical source profiles; never turn manufacturer test watts into
 * continuous output without explicit test qualification.
 */
const profile=(r,category)=>r?.profiles?.find(p=>p.category===category&&p.specifications)?.specifications||null;
const fact=(r,key)=>r?.facts?.[key]?.value??null;
const portTypes=(r,direction)=>r?.connections?.[direction]?.map(p=>p.type)||[];
const portGroups=Object.freeze({
 analog:['rca_line','rca_stereo_line_in','rca_stereo_line_input','rca_stereo','3.5mm_stereo_line','3.5mm_line','6.35mm_trs_line','xlr_balanced_line','trs_balanced_line'],
 optical:['optical_spdif'],coaxial:['coaxial_spdif'],
 usb:['usb_audio_out','usb_c_audio','usb_audio'],bluetooth:['bluetooth','bluetooth_stream'],hdmi:['hdmi_arc']
});
const supports=(ports,kind)=>ports.some(p=>portGroups[kind]?.includes(p));
const matches=(source,sink,kind)=>{
 const out=portTypes(source,'outputs'),input=portTypes(sink,'inputs');
 if(kind==='analog'){
   const rca=out.some(p=>['rca_line','rca_stereo'].includes(p));
   if(rca&&input.some(p=>['rca_line','rca_stereo_line_in','rca_stereo_line_input','rca_stereo'].includes(p)))return 'RCA line-level';
   return null; // Do not infer adapter wiring or balanced-to-unbalanced compatibility.
 }
 return ['optical','coaxial'].includes(kind)&&supports(out,kind)&&supports(input,kind)?kind==='optical'?'Optical S/PDIF':'Coaxial S/PDIF':null;
};
const powerPath=(row,input,hasScoped)=>{
 const note=String(row.testConditions||'');
 if(!hasScoped)return true;
 if(input==='analog')return /\bRCA\b/i.test(note);
 if(input==='optical'||input==='coaxial')return /optical|coaxial/i.test(note);
 return false;
};
export function exactOwnedPath({source,amp,speaker,connection='undecided'}={}){
 const a=profile(amp,'amp'),sp=profile(speaker,'speaker'),src=profile(source,'source');
 // Preserve the existing legacy workflow. This supplements new research profiles.
 if(!a&&!sp&&!src)return null;
 const messages=[],ratings=[],routes=[],limits=[];
 const powered=fact(speaker,'powered')===true;
 const sink=powered?speaker:amp;
 if(powered&&amp)messages.push('Your powered speakers have their own amplification. Do not connect the amplifier’s speaker terminals to their line inputs; keep that amplifier separate.');
 if(source&&sink){
   for(const kind of ['analog','optical','coaxial']){
     const route=matches(source,sink,kind);if(route)routes.push({kind,label:route});
   }
   if(connection!=='undecided'){
     const selected=routes.find(r=>r.kind===connection);
     if(selected)messages.push(source.model+' → '+sink.model+': documented '+selected.label+' signal route. Confirm output level, volume and settings.');
     else messages.push('The requested connection is not verified for '+source.model+' → '+sink.model+'. '+(routes.length?'Other documented choices: '+routes.map(r=>r.label).join(', ')+'.':'Check the exact output and input before choosing a cable or converter.'));
   }else if(routes.length)messages.push('Documented signal options: '+routes.map(r=>r.label).join(', ')+'. Choose the actual output and input before connecting.');
   else messages.push('No exact source-to-input match established. Check both device manuals; do not infer a match from the shape of the connector.');
 }
 if(a&&!powered){
   if(a.amplifierChannels===1)limits.push('This is a one-channel amplifier. Stereo needs two matched units and an appropriate upstream volume control; confirm the actual number and supply.');
   if(a.powerSupply)limits.push('Power supply/configuration: '+a.powerSupply+'.');
   if(a.volumeControl==='enable or bypass')limits.push('If volume control is bypassed, provide a suitable upstream variable output.');
   if(Array.isArray(a.manufacturerSpeakerLoadRangeOhms))limits.push('Published amplifier load range: '+a.manufacturerSpeakerLoadRangeOhms.join('–')+' Ω. This rating alone does not confirm that the amplifier can safely drive your particular speakers.');
   const nominal=fact(speaker,'speakerNominalImpedanceOhms');
   const minimum=fact(speaker,'speakerMinimumImpedanceOhms')??sp?.speakerMinimumImpedanceOhms??null;
   if(speaker){
     limits.push(speaker.model+': '+(Number.isFinite(nominal)?nominal+' Ω nominal':'nominal impedance not verified')+(Number.isFinite(minimum)?', '+minimum+' Ω published minimum':', minimum not verified')+'.');
     const range=a.manufacturerSpeakerLoadRangeOhms;
     if(Array.isArray(range)&&Number.isFinite(minimum)&&minimum<range[0])limits.push('The speaker minimum is below the amplifier’s published load range. Do not treat the combination as cleared; review the exact manual and reactive load before use.');
     if(Array.isArray(range)&&Number.isFinite(nominal)&&(nominal<range[0]||nominal>range[1]))limits.push('The speaker’s listed impedance is outside the amplifier’s supported range. Do not connect without manufacturer confirmation.');
   }
   const all=a.publishedPowerRatings||[];
   if(a.ratingCaveat)limits.push(a.ratingCaveat);
   const scoped=all.some(row=>/\bRCA\b|optical|coaxial/i.test(String(row.testConditions||'')));
   for(const row of all){
     if(a.amplifierKind==='stereo / mono switchable amplifier'&&row.channelsDriven===1)continue;
     if(!Number.isFinite(nominal)||row.loadOhms!==nominal||!powerPath(row,connection,scoped))continue;
     ratings.push({wattsPerChannel:row.wattsPerChannel,loadOhms:row.loadOhms,channelsDriven:row.channelsDriven,testConditions:row.testConditions});
   }
   if(scoped&&connection==='undecided')limits.push('Power ratings depend on the actual input path. Select analogue or optical to view only the corresponding published figures.');
   if(!ratings.length&&speaker)limits.push('We do not have a published power rating for this speaker impedance and the input you selected.');
   if(ratings.length)limits.push('These ratings describe particular tests or advertised maximums. We cannot use them to promise sustained clean volume or treat them as continuous power.');
 }
 const suggested=routes.find(x=>x.kind===connection)||routes[0];
 const proposedRoute=suggested&&source&&sink?{...suggested,source:source.model,sink:sink.model,passive:!powered}:null;
 return {messages,limits,routes,ratings,proposedRoute,headroomStatus:'not_certified',references:[source,amp,speaker].filter(Boolean).map(r=>({model:r.model,url:r.evidence?.find(e=>/^https:\/\//.test(e.url))?.url||null})).filter(r=>r.url)};
}
