import {vinylDestination,vinylSpeakerEndpoint} from './engine.mjs';

export function vinylConnections(catalog,q,{line,integrated}){
 const deck=catalog.records.find(r=>r.id===q.turntableId);
 const cart=catalog.records.find(r=>r.id===(q.cartId||q.cartridge));
 const stage=catalog.records.find(r=>r.id===q.stageId);
 const receiver=vinylDestination(catalog,q.destinationId);
 const downstream=receiver?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):null;
 const final=downstream||receiver;
 const speakers=vinylSpeakerEndpoint(catalog,q);
 const out=[];
 if(!deck)return out;
 const type=cart?.profiles.find(p=>p.category==='cartridge')?.specifications?.cartridgeType;
 if(line){
  const next=receiver?.powerOnly?q.volumeControlName:receiver?.model;
  if(next&&receiver.kind!=='unknown'&&receiver.kind!=='passive')
   out.push('Set '+deck.model+' to LINE if it has an output switch. Connect LINE OUT to the regular audio input on '+next+'.');
 }else if(integrated&&receiver){
  out.push('Connect '+deck.model+' PHONO OUT to the '+(integrated==='phono_mc'?'PHONO MC':'PHONO MM')+' input on '+receiver.model+'. Follow the turntable and receiver manuals for the ground lead.');
 }else if(stage){
  out.push('Connect '+deck.model+' PHONO OUT to '+stage.model+(type==='MC'?' using its MC setting or input':type?' using its MM or MI setting as specified':' using the input for the fitted cartridge')+'. Connect the ground lead if the manuals call for it.');
  const next=receiver?.powerOnly?q.volumeControlName:receiver?.model;
  if(next&&receiver.kind!=='unknown'&&receiver.kind!=='passive')
   out.push('Connect '+stage.model+' LINE OUT to a regular line input on '+next+'.');
 }
 if(receiver?.powerOnly&&q.volumeControlName)
  out.push('Connect the variable LINE OUT on '+q.volumeControlName+' to '+receiver.model+' LINE IN. Turn the controller’s volume down before switching on the power amplifier.');
 if(downstream&&['amplifier','powered'].includes(downstream.kind))
  out.push('Connect the WiiM Ultra LINE OUT to a line input on '+downstream.model+
   (downstream.powerOnly?'. Disable fixed volume and turn the WiiM volume down before switching on the power amplifier.':'.'));
 if(speakers.amp&&speakers.speaker&&!speakers.blocked)
  out.push('Use one speaker cable from each amplifier channel in use to '+(speakers.count===1?'the selected speaker.':'its speaker. Connect left to left and right to right.'));
 if(final?.kind==='powered'&&q.poweredCount===2&&!final.stereoPackage)
  out.push('Run left and right line channels to their own powered cabinets. Connect each cabinet to power and use the upstream volume control if the speakers adjust separately.');
 if(final?.id==='research/speaker/edifier-mr3-studio')
  out.push('Connect the two MR3 cabinets with the supplied speaker link cable. Adjust listening volume on the powered cabinet.');
 return out;
}

const technics='https://www.technics.com/ca/products/dj-series/sl-1200mk7.specs.html';
const denon='https://www.denon.com/on/demandware.static/-/Library-Sites-denon_apac_shared/default/dw78e89003/downloads/dl-103-owners-manual-global.pdf#page=14';

export function vinylMountingEvidence(q){
 if(q.turntableId!=='research/turntable/technics-sl-1200mk7'||(q.cartId||q.cartridge)!=='research/cartridge/denon-dl-103')return null;
 return {
  text:'The Denon DL-103 weighs 8.5 g, within the SL-1200MK7’s 5.6 to 12 g range with the original headshell and no auxiliary weight. Confirm screws, body clearance and alignment when mounting. Denon specifies 2.5 g of tracking force, within the arm’s adjustment range. Arm resonance and clearance with other headshells still need checking.',
  sources:[{url:technics,label:'Technics tonearm and supplied hardware'},{url:denon,label:'Denon mounting and tracking instructions'}]
 };
}
