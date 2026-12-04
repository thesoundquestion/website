/** Dated component asking-price observations, not price-tier samples or live quotes.
 * Never infer a missing accessory price, use a different region, or count a
 * built-in cartridge/phono stage as an additional product.
 */
import {vinylDestination,vinylSpeakerEndpoint} from './engine.mjs';
import {packageCartridge} from './phono-match.mjs';
import {PRICE_REFERENCE_DAYS} from '../price-references.mjs';
export const VINYL_PRICE_OBSERVATIONS=Object.freeze([
 {id:'research/turntable/fluance-rt82',region:'CA',currency:'CAD',amount:349.99,checkedOn:'2026-12-02',seller:'Fluance Canada',package:'One turntable with factory cartridge, RCA and ground lead',url:'https://www.fluance.com/rt82t-reference-high-fidelity-vinyl-turntable-black-gloss?___store=fluance_ca'},
 {id:'research/phono_preamp/fluance-pa10',region:'CA',currency:'CAD',amount:139.99,checkedOn:'2026-12-02',seller:'Walmart Canada listing',package:'One PA10 with power supply; additional RCA cable not included',url:'https://www.walmart.ca/en/ip/Fluance-PA10-High-Fidelity-Phono-Preamp-Preamplifier-with-RIAA-Equalization-for-MM-Turntables-Vinyl-Record-Players/14HDZ8NNZ0SX'},
 {id:'research/speaker/edifier-mr3-studio',region:'CA',currency:'CAD',amount:169.99,checkedOn:'2026-12-02',seller:'Edifier Canada',package:'One stereo package (one active and one passive cabinet), included interspeaker cable',url:'https://edifier-online.ca/products/edifier-mr3-powered-studio-monitor-speakers'}
]);
const currencies={CA:'CAD',US:'USD',GB:'GBP',AU:'AUD',EU:'EUR'};
export function vinylCostPlan(catalog,q,route,{region='',owned=[],referenceDate=new Date().toISOString().slice(0,10),budget=null}={}){
 const currency=currencies[region]||null;
 if((route?.status!=='documented_route'&&route?.status!=='conditional')||!currency)return {status:'unavailable',currency,parts:[],knownSubtotal:null,fullTotal:null,budgetStatus:'unknown',missing:[]};
 const dest=vinylDestination(catalog,q.destinationId);
 const final=dest?.kind==='preamp'?vinylDestination(catalog,q.downstreamId):dest;
 const endpoint=vinylSpeakerEndpoint(catalog,q);
 const cartId=q.cartId||catalog.records.find(x=>x.id===q.cartridge&&x.categories.includes('cartridge'))?.id;
 const bundled=Boolean(cartId&&packageCartridge(catalog,q.turntableId)?.id===cartId&&!q.replacement);
 const ids=[q.turntableId,cartId,dest?.powerOnly?q.volumeControlId:null,endpoint.speaker?.id,q.stageId!=='none'?q.stageId:null,q.destinationId,dest?.kind==='preamp'?q.downstreamId:null].filter(id=>id&&id!=='unknown'&&id!=='generic-passive');
 const rows=ids.map(id=>{
  const r=catalog.records.find(x=>x.id===id),alreadyOwned=owned.includes(id);
  const observation=VINYL_PRICE_OBSERVATIONS.find(x=>x.id===id&&x.region===region&&x.currency===currency);
  const age=observation?(Date.parse(referenceDate)-Date.parse(observation.checkedOn))/86400000:NaN;
  const current=Boolean(observation&&age>=0&&age<PRICE_REFERENCE_DAYS);
  const included=bundled&&id===cartId;
  return {id,included,model:r?.model||(id===q.volumeControlId?q.volumeControlName:id),quantity:id===endpoint.speaker?.id?endpoint.count:1,owned:alreadyOwned,amount:alreadyOwned||included?0:current?observation.amount:null,observation:current&&!included?observation:null};
 });
 const missing=rows.filter(x=>x.amount===null).map(x=>x.model+' local price');
 if(bundled)missing.push('Confirm the cartridge is supplied with this exact package. Mark it as a separate replacement if buying another one');
 if(q.cartridge==='absent'&&!cartId)missing.push('A cartridge, stylus and fitting');
 if(cartId&&!bundled&&!owned.includes(cartId))missing.push('Confirm cartridge mounting and alignment costs');
 if(route.status!=='documented_route')missing.push('Confirm cartridge fit, phono stage and all required connections before estimating a complete system');
 if(final?.powerOnly)missing.push('Confirm a suitable volume-controlled upstream preamp');
 if(final?.kind==='amplifier')missing.push(endpoint.speaker?'Confirm speaker cable and amplifier load; verify whether local speaker prices are per cabinet or pair':'Compatible passive stereo speakers and speaker cable');
 if(q.stageId!=='none'||dest?.kind==='preamp')missing.push('Confirm enough suitable stereo RCA leads for every line-level connection');
 missing.push('Taxes, delivery and any missing setup accessories');
 const known=rows.filter(x=>x.amount!==null);
 const knownSubtotal=known.length?known.reduce((n,r)=>n+Math.round(r.amount*100),0)/100:null;
 const budgetStatus=Number.isFinite(budget)&&knownSubtotal!==null&&knownSubtotal>budget?'known_parts_exceed_budget':'not_established';
 return {status:'partial',currency,parts:rows,knownSubtotal,fullTotal:null,budgetStatus,missing};
}
