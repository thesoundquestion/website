/** Dated component asking-price observations, not price-tier samples or live quotes.
 * Never infer a missing accessory price, use a different region, or count a
 * built-in cartridge/phono stage as an additional product.
 */
import {vinylDestination,vinylSpeakerEndpoint} from './engine.mjs';
import {packageCartridge,vinylPackageVariants} from './phono-match.mjs';
import {PRICE_REFERENCE_DAYS} from '../price-references.mjs';
export const VINYL_PRICE_OBSERVATIONS=Object.freeze([
 {id:'research/turntable/fluance-rt82',region:'CA',currency:'CAD',amount:349.99,checkedOn:'2026-12-02',seller:'Fluance Canada',package:'One turntable with factory cartridge, RCA and ground lead',url:'https://www.fluance.com/rt82t-reference-high-fidelity-vinyl-turntable-black-gloss?___store=fluance_ca'},
 {id:'research/phono_preamp/fluance-pa10',region:'CA',currency:'CAD',amount:139.99,checkedOn:'2026-12-02',seller:'Walmart Canada listing',package:'One PA10 with power supply; additional RCA cable not included',url:'https://www.walmart.ca/en/ip/Fluance-PA10-High-Fidelity-Phono-Preamp-Preamplifier-with-RIAA-Equalization-for-MM-Turntables-Vinyl-Record-Players/14HDZ8NNZ0SX'},
 {id:'research/speaker/edifier-mr3-studio',region:'CA',currency:'CAD',amount:169.99,checkedOn:'2026-12-02',seller:'Edifier Canada',package:'One stereo package (one active and one passive cabinet), included interspeaker cable',url:'https://edifier-online.ca/products/edifier-mr3-powered-studio-monitor-speakers'}
]);
export const VINYL_CURRENCIES={CA:'CAD',US:'USD',GB:'GBP',AU:'AUD',EU:'EUR'};

export function vinylCostPlan(catalog,q,route,{region='',owned=[],quotes={},onHand={},referenceDate=new Date().toISOString().slice(0,10),budget=null}={}){
 const currency=VINYL_CURRENCIES[region]||null;
 const dest=vinylDestination(catalog,q.destinationId);
 const final=dest?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):dest;
 const endpoint=vinylSpeakerEndpoint(catalog,q);
 const factory=packageCartridge(catalog,q.turntableId,q.packageVariant);
 const variant=vinylPackageVariants(q.turntableId).find(v=>v.model===q.packageVariant);
 const exactCart=q.cartId||catalog.records.find(x=>x.id===q.cartridge&&x.categories.includes('cartridge'))?.id;
 const factorySelected=['factory','unknown'].includes(q.cartridge);
 const cartId=exactCart||(factorySelected?factory?.id:null);
 const bundled=Boolean(cartId&&factory?.id===cartId&&!q.replacement);
 const deck=catalog.records.find(x=>x.id===q.turntableId);
 const deckSpecs=deck?.profiles.find(x=>x.category==='turntable')?.specifications;
 const poweredUnits=final?.kind==='powered'&&!final.stereoPackage&&q.poweredCount===2?2:1;
 const stage=q.stageId&&q.stageId!=='none'?q.stageId:null;
 const volume=dest?.powerOnly?q.volumeControlId:null;
 const parts=[];
 const priceIncomplete=[];
 const missing=[];
 const add=(role,id,{model,quantity=1,included=false,accessory=false,help='',ownedCount}={})=>{
  if(!id||id==='unknown'||id==='generic-passive')return;
  model=model||catalog.records.find(x=>x.id===id)?.model||id;
  const identity=[role,id,model,role==='deck'?q.packageVariant||'':''];
  const key=JSON.stringify([region,...identity]);
  const ownershipKey=JSON.stringify(identity);
  const quote=quotes[key]||{};
  const enteredOwnership=onHand[ownershipKey]??quote.ownedQuantity;
  const observation=VINYL_PRICE_OBSERVATIONS.find(x=>x.id===id&&x.region===region&&x.currency===currency);
  const age=observation?(Date.parse(referenceDate)-Date.parse(observation.checkedOn))/86400000:NaN;
  const current=Boolean(observation&&age>=0&&age<PRICE_REFERENCE_DAYS);
  const ownedQuantity=included?0:Math.min(quantity,Number.isInteger(enteredOwnership)&&enteredOwnership>=0?enteredOwnership:ownedCount??(owned.includes(id)?quantity:0));
  const buyQuantity=included?0:quantity-ownedQuantity;
  const override=currency&&typeof quote.amount==='number'&&Number.isFinite(quote.amount)&&quote.amount>=0&&quote.amount<=100000000;
  const unitQuantity=override&&Number.isInteger(quote.units)&&quote.units>0?quote.units:1;
  const unitPrice=override?quote.amount:current?observation.amount:null;
  const amount=buyQuantity===0?0:unitPrice===null?null:Math.ceil(buyQuantity/unitQuantity)*Math.round(unitPrice*100)/100;
  if(amount===null)priceIncomplete.push(model+' local price');
  parts.push({role,id,key,ownershipKey,enteredOwnership,model,quantity,ownedQuantity,buyQuantity,included,accessory,help,owned:ownedQuantity===quantity,
    quote,unitPrice,unitQuantity,amount,observation:current&&!override&&buyQuantity>0?observation:null});
 };
 add('deck',q.turntableId);
 add('cartridge',cartId,{included:bundled});
 if(!cartId&&factorySelected&&variant)add('cartridge','package/'+variant.model,{model:variant.model,included:true});
 add('stage',stage);
 add('controller',volume,{model:q.volumeControlName});
 add('receiver',q.destinationId,{quantity:dest?.monoblock?endpoint.count:dest?.kind==='powered'?poweredUnits:1});
 if(dest?.kind==='preamp')add('downstream',q.downstreamId,{quantity:final?.monoblock?endpoint.count:poweredUnits});
 add('speaker',endpoint.speaker?.id,{quantity:endpoint.count});
 const isLine=q.mode==='line'||(q.mode==='unknown'&&deckSpecs?.outputModes?.length===1&&deckSpecs.outputModes[0]==='line');
 const accessory=(id,model,help,rest={})=>add(id,'accessory/'+id,{model,accessory:true,help,...rest});
 if(deck){
  const includedLeads=['research/turntable/fluance-rt82','research/turntable/technics-sl-1200mk7'].includes(deck.id)&&!q.deckUsed;
  accessory('deck-lead','Turntable audio lead',isLine?'Connect the LINE output to a line input.':'Connect the PHONO output to the first phono input.',{included:includedLeads});
  if(!isLine)accessory('ground','Turntable ground lead','Use the ground terminal if the turntable and phono-stage manuals call for it.',{included:includedLeads});
  const lineHops=Number(Boolean(stage))+Number(Boolean(volume))+Number(dest?.kind==='preamp'&&Boolean(final&&['amplifier','powered'].includes(final.kind)));
  if(lineHops)accessory('line-lead','Stereo line cable','Allow one cable set between each pair of line-level components. Check both sockets before buying.',{quantity:lineHops});
  if(final?.kind==='amplifier'&&endpoint.speaker)accessory('speaker-wire','Speaker cable run','Allow one run from the amplifier to each passive speaker.',{quantity:endpoint.count});
  if(final?.id==='research/speaker/edifier-mr3-studio')accessory('speaker-link','Edifier MR3 speaker link cable','Connect the powered cabinet to its partner with the supplied cable.',{included:true});
  if(exactCart&&!bundled)accessory('mounting','Cartridge mounting and alignment','Check the mounting hardware, headshell, tracking force and alignment. Enter the cost of parts or fitting if needed.');
  accessory('power','Required power cords and supplies','Confirm that each powered component comes with the correct supply or cord. Enter any additional cost here.');
 }
 if(!deck)missing.push('Choose a turntable');
 if(!cartId&&!(factorySelected&&(variant||deckSpecs?.includedCartridge&&vinylPackageVariants(deck?.id).length===0)))missing.push('Confirm the fitted cartridge or select one');
 if(!dest||['passive','unknown'].includes(dest.kind))missing.push('Choose an amplifier or powered speakers');
 if(dest?.kind==='preamp'&&(!final||['passive','unknown'].includes(final.kind)))missing.push('Choose an amplifier or powered speakers after the line preamp');
 if(!stage&&!isLine&&(q.input==='line'||q.input==='unknown'&&dest?.inputs?.includes('line')&&!dest.inputs.includes('phono_mm')))missing.push('Choose the required phono stage');
 if(dest?.powerOnly&&!volume)missing.push('Choose a volume controller');
 if(endpoint.active&&!endpoint.speaker)missing.push('Choose passive speakers');
 const known=parts.filter(x=>x.amount!==null&&!x.included);
 const knownSubtotal=currency&&known.length?known.reduce((n,r)=>n+Math.round(r.amount*100),0)/100:null;
 const selectedTotal=currency&&!missing.length&&!priceIncomplete.length&&
   (route?.status==='documented_route'||route?.status==='conditional'&&route.selectionComplete)?knownSubtotal:null;
 const fullTotal=route?.status==='documented_route'?selectedTotal:null;
 const budgetStatus=Number.isFinite(budget)&&knownSubtotal!==null&&knownSubtotal>budget?'known_parts_exceed_budget':
   Number.isFinite(budget)&&fullTotal!==null?'within_entered_budget':'not_established';
 return {status:!currency||route?.status==='blocked'?'unavailable':fullTotal===null?'partial':'complete',currency,parts,knownSubtotal,fullTotal,selectedTotal,budgetStatus,missing:[...missing,...priceIncomplete]};
}
