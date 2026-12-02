/** Source-backed vinyl signal routing. Not full electrical or acoustic certification. */
const spec=(r,c)=>r?.profiles?.find(p=>p.category===c)?.specifications;
const lookup=(catalog,id,c)=>catalog?.records?.find(r=>r.id===id&&r.categories.includes(c));
export const VINYL_DESTINATIONS=Object.freeze([
 {id:'research/speaker/edifier-mr3-studio',model:'Edifier MR3',kind:'powered',inputs:['line'],volume:true,source:'https://edifier-online.ca/products/edifier-mr3-powered-studio-monitor-speakers'},
 {id:'legacy/amp/yamaha-r-s700',model:'Yamaha R-S700',kind:'amplifier',inputs:['line','phono_mm'],volume:true,source:'https://usa.yamaha.com/products/audio_visual/hifi_components/r-s700/specs.html',phonoSource:'https://ca.yamaha.com/files/download/other_assets/1/330561/R-S700_S500_om_CA-3.pdf'},
 {id:'research/amp/wiim-amp-pro',model:'WiiM Amp Pro',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000616447-how-to-use-audio-input-ports-of-the-wiim-amp-or-wiim-amp-pro'},
 {id:'research/amp/wiim-amp-ultra',model:'WiiM Amp Ultra',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000646021'},
 {id:'research/amp/wiim-vibelink-amp',model:'WiiM Vibelink Amp',kind:'amplifier',inputs:['line'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000642332'},
 {id:'research/source/wiim-ultra',model:'WiiM Ultra',kind:'preamp',inputs:['line','phono_mm'],volume:true,source:'https://faq.wiimhome.com/en/support/solutions/articles/72000641302',phonoSource:'https://faq.wiimhome.com/en/support/solutions/articles/72000631695-how-to-set-up-your-wiim-ultra'},
 {id:'generic-passive',model:'Passive speakers alone',kind:'passive',inputs:[]},
 {id:'unknown',model:'Another amplifier or speaker system',kind:'unknown',inputs:[]}
]);
export function vinylRoute(catalog,{turntableId,cartridge='unknown',mode='unknown',stageId='none',destinationId='unknown',input='unknown',downstreamId='unknown'}={}){
 const deck=lookup(catalog,turntableId,'turntable'),t=spec(deck,'turntable');
 const dest=VINYL_DESTINATIONS.find(x=>x.id===destinationId);
 const stage=stageId==='none'?null:lookup(catalog,stageId,'phono_preamp'),p=spec(stage,'phono_preamp');
 const result=(status,message,chain=[],notes=[])=>({status,message,chain,notes});
 if(!t)return result('conditional','Choose your exact turntable. Its output type is not known yet.');
 if(!t.outputModes.includes(mode))return result(mode==='unknown'?'conditional':'blocked',mode==='unknown'?'Check whether the turntable is set to PHONO or LINE.':'This turntable does not have the selected output mode.');
 if(stageId!=='none'&&!p)return result('conditional','The selected external phono stage is not documented.');
 if(mode==='line'&&(p||input==='phono_mm'))return result('blocked','Do not send LINE output into a PHONO input. That would apply phono amplification and equalization twice.');
 if(p&&input==='phono_mm')return result('blocked','Connect the external phono preamp to LINE, AUX or CD, not PHONO.');
 if(dest?.kind==='passive')return result('blocked','Passive speakers need a speaker amplifier. A turntable or phono preamp cannot drive them directly.');
 if(!dest||dest.kind==='unknown'||!lookup(catalog,dest.id,dest.kind==='powered'?'speaker':dest.kind==='preamp'?'source':'amp'))return result('conditional','Confirm the exact receiving device, input and volume control before connecting.');
 if(input==='unknown')return result('conditional','Choose the input you intend to use.');
 if(!dest.inputs.includes(input)||!dest.volume)return result('blocked','The selected input is not documented on this device.');
 if(mode==='phono'&&!p&&input==='line')return result('blocked','A raw PHONO signal needs a suitable phono stage before a LINE input.');
 if(cartridge!=='factory')return result('conditional','Check the installed cartridge type and loading before using this route.');
 if(t.cartridgeType!=='MM')return result('conditional','The installed cartridge needs a separately verified phono match.');
 if(p&&!p.cartridgeTypes?.includes('MM'))return result('blocked','This stage does not document support for the factory moving-magnet cartridge.');
 const chain=[deck.model+' ('+mode.toUpperCase()+')',...(stage?[stage.model+' (MM mode, LINE out)']:[]),dest.model+' ('+(input==='phono_mm'?'PHONO MM':'LINE')+')'];
 let finalDest=dest;
 if(dest.kind==='preamp'){
   const downstream=VINYL_DESTINATIONS.find(x=>x.id===downstreamId);
   if(downstream?.kind==='passive')return result('blocked','The WiiM Ultra cannot drive passive speakers directly. Add a suitable speaker amplifier or powered speakers.',chain);
   if(!downstream||!['powered','amplifier'].includes(downstream.kind)||!downstream.inputs.includes('line')||!lookup(catalog,downstream.id,downstream.kind==='powered'?'speaker':'amp'))
     return result('conditional','The WiiM Ultra supplies the phono/line stage, not speaker power. Choose the downstream amplifier or powered speakers and use its LINE input.',chain);
   finalDest=downstream;
   chain.push(dest.model+' LINE OUT (RCA)',downstream.model+' (LINE)');
 }
 if(finalDest.kind==='amplifier')chain.push('Compatible passive speakers');
 const notes=['Start with the volume low. Follow manufacturer instructions for grounding and the correct power supplies.','Signal routing only: cartridge loading, clipping margins, speaker load, listening loudness and full system cost are not certified.'];
 if(p)notes.push('Set the stage for MM. Check gain and total capacitance including the cable; quoted input capacitance is not the total load.');
 if(dest.kind==='preamp')notes.push('Select the correct input on the WiiM Ultra, use RCA Line Out to the downstream LINE input, and confirm the actual output/volume settings. If using its PHONO input select MM for the factory cartridge.');
 if(finalDest.kind==='amplifier')notes.push('Check amplifier and speaker compatibility separately before connecting passive speakers.');
 const unknownLoad=p&&!Number.isFinite(p.inputResistanceOhms);
 return result(unknownLoad?'conditional':'documented_route',unknownLoad?'The signal roles match, but the external stage’s exact cartridge load is unverified.':p?'An external phono stage supplies the required equalization.':'No external phono preamp is needed for this signal path.',chain,notes);
}
/** Only carry non-identifying answers; exact deck and input remain user choices. */
export function vinylGuideHref(answers={}){
 const params=[];
 if(['yes','no'].includes(answers.phono))params.push('mode='+ (answers.phono==='yes'?'line':'phono'));
 if(['powered','passive','receiver','unsure'].includes(answers.speakers))params.push('system='+encodeURIComponent(answers.speakers));
 return '/system-builder/vinyl/'+(params.length?'?'+params.join('&'):'');
}
export function vinylCompareHref(catalog,id,category){
 if(!lookup(catalog,id,category)||!['turntable','phono_preamp','cartridge'].includes(category))return null;
 const other=catalog.records.find(r=>r.id!==id&&r.categories.includes(category));
 return '/system-check/compare/?type='+encodeURIComponent(category)+'&left='+encodeURIComponent(id)+(other?'&right='+encodeURIComponent(other.id):'');
}
