import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conditionalVinylPlan,vinylRoute,vinylCompareHref,vinylNextSteps,vinylBuildPlan} from '../system-builder/vinyl/engine.mjs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const cases=[
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "none",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "generic-passive",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "line",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fosi-box-x5",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "unknown"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "unknown",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "unknown",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ]
];
for(const [input,status] of cases)test('vinyl route '+JSON.stringify(input),()=>assert.equal(vinylRoute(catalog,input).status,status));
test('comparison-only phono preamps cannot confirm a vinyl route or suppress a wiring warning',()=>{
  const setup={
    turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',
    destinationId:'research/speaker/edifier-mr3-studio',input:'line'
  };
  for(const stage of ['ifi-zen-air-phono','u-turn-pluto-2']){
    const stageId='research/phono_preamp/'+stage;
    assert.equal(vinylRoute(catalog,{...setup,stageId}).status,'conditional');
    assert.equal(vinylRoute(catalog,{...setup,stageId,input:'phono_mm'}).status,'blocked');
  }
  assert.equal(vinylRoute(catalog,{...setup,stageId:'research/phono_preamp/fluance-pa10'}).status,'documented_route');
});
for(const category of ['turntable','phono_preamp','cartridge'])test('vinyl comparison '+category,()=>{const rows=catalog.records.filter(r=>r.categories.includes(category));assert.ok(buildEquipmentComparison(rows[0],rows[1],{category}).rows.some(r=>r.left.known));assert.ok(vinylCompareHref(catalog,rows[0].id,category).includes(encodeURIComponent(rows[0].id)));});

test('cartridge exact-model comparisons preserve load, tracking and output reference',()=>{
  const ids=['at-vm95c','at-vm95e','ortofon-om10'].map(id=>'research/cartridge/'+id);
  const [c,e,o]=ids.map(id=>catalog.records.find(r=>r.id===id));
  for(const r of [c,e,o]){
    assert.ok(r);
    const rows=buildEquipmentComparison(r,r,{category:'cartridge'}).rows;
    const val=k=>rows.find(x=>x.key===k).left.value;
    assert.equal(val('outputMv'),4);
    assert.equal(val('recommendedLoadOhms'),47000);
    assert.equal(val('outputReference'),'1 kHz, 5 cm/s');
    const isOM=r===o;
    assert.deepEqual(val('recommendedCapacitancePf'),isOM?[200,500]:[100,200]);
    assert.deepEqual(val('trackingForceG'),isOM?[1.25,1.75]:[1.8,2.2]);
    assert.equal(val('recommendedTrackingForceG'),isOM?1.5:2);
  }
  assert.equal(c.profiles.find(p=>p.category==='cartridge').specifications.stylusType,'bonded conical');
  assert.equal(e.profiles.find(p=>p.category==='cartridge').specifications.stylusType,'bonded elliptical');
});

const vinylBatchDecks=['at-lp120xusb','at-lp60x','at-lp70x','fluance-rt81','fluance-rt81-plus','pro-ject-debut-evo-2'];
for(const name of vinylBatchDecks)test('batch vinyl routing '+name,()=>{
 const turntableId='research/turntable/'+name;
 const base={turntableId,cartridge:'factory',stageId:'none',destinationId:'research/speaker/edifier-mr3-studio'};
 const route=opts=>vinylRoute(catalog,{...base,...opts}).status;
 const phonoOnly=name==='pro-ject-debut-evo-2';
 assert.equal(route({mode:'line',input:'line'}),phonoOnly?'blocked':'documented_route');
 assert.equal(route({mode:'phono',input:'line'}),'blocked');
 assert.equal(route({mode:'phono',input:'line',stageId:'research/phono_preamp/art-dj-pre-ii'}),'documented_route');
 assert.equal(route({mode:'phono',input:'line',stageId:'research/phono_preamp/fosi-box-x5'}),'conditional');
 assert.equal(route({mode:'phono',input:'phono_mm',destinationId:'legacy/amp/yamaha-r-s700'}),'documented_route');
 assert.equal(route({mode:'line',input:'phono_mm',destinationId:'legacy/amp/yamaha-r-s700'}),'blocked');
 assert.equal(route({mode:'phono',input:'line',stageId:'research/phono_preamp/art-dj-pre-ii',destinationId:'generic-passive'}),'blocked');
 assert.equal(route({mode:'phono',input:'line',stageId:'research/phono_preamp/art-dj-pre-ii',cartridge:'unknown'}),'conditional');
});
test('AT95E is not VM95E; manufacturer conditions retained',()=>{
 const r=catalog.records.find(x=>x.id==='research/cartridge/at95e');
 const s=r.profiles.find(p=>p.category==='cartridge').specifications;
 assert.equal(s.outputMv,3.5);assert.equal(s.outputReference,'1 kHz, 5 cm/s');
 assert.deepEqual(s.trackingForceG,[1.5,2.5]);assert.equal(s.recommendedLoadOhms,47000);
 assert.deepEqual(s.recommendedCapacitancePf,[100,200]);assert.equal(s.replacementStylus,'ATN95E');
});
test('ART and Fosi phono stages preserve known and unknown input loading',()=>{
 const a=catalog.records.find(x=>x.id==='research/phono_preamp/art-dj-pre-ii');
 const f=catalog.records.find(x=>x.id==='research/phono_preamp/fosi-box-x5');
 const rows=buildEquipmentComparison(a,f,{category:'phono_preamp'}).rows;
 const row=k=>rows.find(x=>x.key===k);
 assert.equal(row('inputResistanceOhms').left.value,47000);
 assert.equal(row('inputResistanceOhms').right.known,false);
 assert.deepEqual(row('inputCapacitancePf').left.value,[100,200]);
 assert.equal(row('inputCapacitancePf').right.known,false);
});

test('vinyl guidance proposes verified fixes, retaining selected equipment',()=>{
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',stageId:'none',destinationId:'research/speaker/edifier-mr3-studio',input:'line',downstreamId:'unknown'};
 const g=vinylNextSteps(catalog,q);
 assert.ok(g.options.length);
 for(const o of g.options){assert.equal(o.selection.turntableId,q.turntableId);assert.equal(o.selection.destinationId,q.destinationId);assert.equal(vinylRoute(catalog,o.selection).status,'documented_route');assert.notEqual(o.selection.stageId,'none');}
 const direct={...q,turntableId:'research/turntable/fluance-rt81',mode:'phono'};
 const opt=vinylNextSteps(catalog,direct).options[0];assert.equal(opt.buys,0);assert.equal(opt.selection.mode,'line');
 const uncertain=vinylNextSteps(catalog,{...q,cartridge:'unknown'});assert.equal(uncertain.options.length,0);assert.match(uncertain.tasks.join(' '),/cartridge/);
 const passive=vinylNextSteps(catalog,{...q,destinationId:'generic-passive'});assert.ok(passive.options.length);for(const o of passive.options)assert.match(o.chain.join(' '),/Compatible passive speakers/);
 const existing={...q,stageId:'research/phono_preamp/fluance-pa10'};assert.equal(vinylNextSteps(catalog,existing).options.length,0);
 const double={...existing,turntableId:'research/turntable/fluance-rt81',mode:'line'};assert.equal(vinylNextSteps(catalog,double).options[0].buys,0);
 const notKnown=vinylNextSteps(catalog,{...q,destinationId:'unknown'});assert.equal(notKnown.options.length,0);assert.match(notKnown.tasks.join(' '),/exact amplifier/);
});

test('beginner builds Rega into R-S700 with only two model choices',()=>{
 for(const model of ['rega-planar-1','rega-planar-2']){
 const q={turntableId:'research/turntable/'+model,destinationId:'legacy/amp/yamaha-r-s700',cartridge:'unknown',mode:'unknown',input:'unknown',stageId:'none',downstreamId:'unknown'};
 const p=vinylBuildPlan(catalog,q);assert.equal(p.status,'proposed');assert.equal(p.selection.input,'phono_mm');assert.equal(p.selection.mode,'phono');assert.equal(p.selection.stageId,'none');assert.equal(p.assumedCartridge,true);assert.equal(p.route.status,'documented_route');assert.equal(vinylRoute(catalog,q).status,'conditional');assert.match(p.chain.join(' '),/Compatible passive speakers/);assert.match(p.cartridge,/Carbon/);
 assert.equal(vinylRoute(catalog,{...p.selection,mode:'line'}).status,'blocked');
 }
});
test('automatic plan finds missing stage or existing built-in stage without inventing cartridge evidence',()=>{
 const q={turntableId:'research/turntable/fluance-rt82',destinationId:'research/speaker/edifier-mr3-studio',cartridge:'unknown',mode:'unknown',input:'unknown',stageId:'none'};
 const p=vinylBuildPlan(catalog,q);assert.equal(p.status,'needs_component');assert.equal(p.selection.stageId,'none');assert.equal(p.required.key,'stageId');assert.ok(p.required.choices.length>1);for(const c of p.required.choices)assert.equal(vinylRoute(catalog,{...p.selection,stageId:c.id}).status,'documented_route');const selected=vinylBuildPlan(catalog,{...q,stageId:'research/phono_preamp/fluance-pa10'});assert.equal(selected.status,'proposed');assert.equal(selected.selection.stageId,'research/phono_preamp/fluance-pa10');
 const built=vinylBuildPlan(catalog,{...q,turntableId:'research/turntable/fluance-rt81'});assert.equal(built.selection.mode,'line');assert.equal(built.selection.stageId,'none');
 assert.equal(vinylBuildPlan(catalog,{...q,turntableId:'research/turntable/technics-sl-1200mk7'}).status,'needs_evidence');
});

test('a missing amplifier remains a choice, not an automatically selected purchase',()=>{
 const q={turntableId:'research/turntable/fluance-rt81',destinationId:'generic-passive',cartridge:'unknown',mode:'unknown',input:'unknown',stageId:'none'};
 const p=vinylBuildPlan(catalog,q);assert.equal(p.status,'needs_component');assert.equal(p.required.key,'destinationId');assert.equal(p.selection.destinationId,'generic-passive');assert.ok(p.required.choices.length>1);
});

test('all exact catalogue cartridge types can inform the conditional signal path without pretending physical fit',()=>{
 const q={turntableId:'research/turntable/technics-sl-1200mk7',destinationId:'research/speaker/edifier-mr3-studio',cartridge:'research/cartridge/denon-dl-103',mode:'phono',input:'line',stageId:'none'};
 const mc=conditionalVinylPlan(catalog,q);assert.match(mc.chain.join(' '),/Denon DL-103/);assert.match(mc.chain.join(' '),/MC phono preamp/);assert.ok(mc.stages.some(r=>r.id==='research/phono_preamp/cambridge-audio-alva-duo'));assert.ok(!mc.stages.some(r=>r.id==='research/phono_preamp/fluance-pa10'));
 assert.equal(conditionalVinylPlan(catalog,{...q,stageId:'research/phono_preamp/fluance-pa10'}).blocked,true);
 const mi=conditionalVinylPlan(catalog,{...q,cartridge:'research/cartridge/nagaoka-mp-110'});assert.match(mi.steps.join(' '),/MI\/MP/);assert.match(mi.steps.join(' '),/47000 Ω/);assert.ok(mi.stages.some(r=>r.id==='research/phono_preamp/fluance-pa10'));
});

test('vinyl preserves exact passive speaker choice and quantity through factory route',async()=>{
 const {vinylSpeakerEndpoint,vinylPassiveSpeakers}=await import('../system-builder/vinyl/engine.mjs');
 const {vinylCostPlan}=await import('../system-builder/vinyl/cost-evidence.mjs');
 const speaker=vinylPassiveSpeakers(catalog).find(r=>r.model==='PSB Alpha P5');assert.ok(speaker);
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',input:'phono_mm',stageId:'none',destinationId:'legacy/amp/yamaha-r-s700',speakerId:speaker.id,speakerCount:2};
 const r=vinylRoute(catalog,q);assert.match(r.chain.join(' '),/PSB Alpha P5 × 2/);
 const c=vinylCostPlan(catalog,q,r,{region:'CA',owned:[speaker.id],referenceDate:'2026-12-03'});assert.equal(c.parts.find(x=>x.id===speaker.id)?.quantity,2);assert.equal(c.parts.find(x=>x.id===speaker.id)?.amount,0);assert.equal(c.fullTotal,null);
 assert.equal(vinylSpeakerEndpoint(catalog,{...q,destinationId:'research/speaker/edifier-mr3-studio'}).speaker,null);
 const kef=vinylPassiveSpeakers(catalog).find(r=>r.model==='KEF R6 Meta');assert.ok(kef);assert.equal(vinylSpeakerEndpoint(catalog,{...q,speakerId:kef.id,destinationId:'legacy/amp/yamaha-r-s202'}).blocked,true);
});

test('vinyl receiver inventory includes all canonical amplifiers and powered models without certifying unchecked routes',async()=>{
 const {vinylDestinationOptions,vinylDestination,vinylSpeakerEndpoint}=await import('../system-builder/vinyl/engine.mjs');
 const {vinylCostPlan}=await import('../system-builder/vinyl/cost-evidence.mjs');
 const all=vinylDestinationOptions(catalog);
 for(const r of catalog.records.filter(r=>r.categories.includes('amp')))assert.ok(all.some(x=>x.id===r.id),r.model);
 const avr=catalog.records.find(r=>r.model==='Denon AVR-X3800H');
 assert.equal(vinylDestination(catalog,avr.id).conditional,true);
 const sp=catalog.records.find(r=>r.model==='PSB Alpha P5');
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',stageId:'none',destinationId:avr.id,input:'phono_mm',speakerId:sp.id,speakerCount:2};
 const plan=conditionalVinylPlan(catalog,q);
 assert.match(plan.chain.join(' '),/Denon AVR-X3800H/);assert.match(plan.chain.join(' '),/PSB Alpha P5 × 2/);
 assert.match(plan.steps.join(' '),/conditional, not a verified wiring diagram/);
 assert.notEqual(vinylRoute(catalog,q).status,'documented_route');
 const price=vinylCostPlan(catalog,q,{status:'conditional'},{region:'CA',owned:[avr.id]});
 assert.equal(price.parts.find(x=>x.id===avr.id).amount,0);assert.equal(price.fullTotal,null);
 const mono=catalog.records.find(r=>r.model==='Fosi Audio V3 Mono');assert.equal(vinylDestination(catalog,mono.id).powerOnly,true);
 const power=conditionalVinylPlan(catalog,{...q,destinationId:mono.id,input:'line'});
 assert.match(power.chain.join(' '),/volume-controlled line preamp/);
 const powered=catalog.records.find(r=>r.model==='JBL 305P MkII');
 assert.equal(vinylDestination(catalog,powered.id).kind,'powered');
 assert.equal(vinylSpeakerEndpoint(catalog,{...q,destinationId:powered.id}).speaker,null);
});

import {stageAdvice,packageCartridge} from '../system-builder/vinyl/phono-match.mjs';
import {vinylCostPlan as componentCosts} from '../system-builder/vinyl/cost-evidence.mjs';
test('Factory cartridge is counted once and a replacement stays an incomplete purchase',()=>{
 const turntableId='research/turntable/fluance-rt82',cartId=packageCartridge(catalog,turntableId).id;
 const q={turntableId,cartId,stageId:'research/phono_preamp/fluance-pa10',destinationId:'research/speaker/edifier-mr3-studio'};
 const price=(extra={},owned=[])=>componentCosts(catalog,{...q,...extra},{status:'conditional'},{region:'CA',referenceDate:'2026-12-03',budget:600,owned});
 const line=p=>p.parts.find(r=>r.id===cartId);
 assert.equal(line(price()).included,true);assert.equal(line(price()).amount,0);
 assert.equal(price().budgetStatus,'known_parts_exceed_budget');
 assert.equal(line(price({replacement:true})).amount,null);
 assert.equal(line(price({replacement:true},[cartId])).amount,0);
 assert.equal(price({replacement:true}).fullTotal,null);
});
test('All 15 cartridges and 14 stages preserve evidence limits, including unknown MC resistance',()=>{
 const carts=catalog.records.filter(r=>r.categories.includes('cartridge'));
 const stages=catalog.records.filter(r=>r.categories.includes('phono_preamp'));
 assert.equal(carts.length,15);assert.equal(stages.length,14);
 for(const c of carts)for(const s of stages)assert.doesNotMatch(stageAdvice(c,s,120).join(' '),/NaN|undefined|Infinity/);
 const find=name=>catalog.records.find(r=>r.model===name);
 const mm=pf=>stageAdvice(find('Ortofon OM 10'),find('Fluance PA10'),pf).join(' ');
 assert.match(mm(120),/220 pF/);assert.match(mm(120),/0.318 V/);
 assert.match(mm(450),/None of the listed settings/);
 assert.match(mm(null),/100–400 pF/);
 const mc=stageAdvice(find('Denon DL-103'),find('Cambridge Audio Alva Duo')).join(' ');
 assert.match(mc,/60 dB gives about 0.3 V/);assert.match(mc,/100/);assert.doesNotMatch(mc,/47000|resistance matches/);
});

test('A bare deck keeps every missing component empty and filters known incompatible speaker loads',()=>{
 const turntableId='research/turntable/technics-sl-1200mk7';
 const base={turntableId,cartridge:'absent',mode:'unknown',stageId:'none',destinationId:'unknown',input:'unknown'};
 const bare=conditionalVinylPlan(catalog,base);
 assert.ok(bare.carts.some(r=>r.model==='Denon DL-103'));
 assert.ok(bare.destinations.some(r=>r.id==='legacy/amp/yamaha-a-s301'));
 assert.match(bare.chain.join(' '),/Add a cartridge/);
 assert.equal(base.destinationId,'unknown');
 const plan=conditionalVinylPlan(catalog,{...base,cartridge:'research/cartridge/denon-dl-103',destinationId:'legacy/amp/yamaha-r-s202'});
 assert.ok(plan.stages.some(r=>r.model==='Cambridge Audio Alva Duo'));
 assert.ok(!plan.speakerChoices.some(r=>r.model==='KEF R6 Meta'));
 assert.ok(plan.missing.includes('passive speakers'));
});

test('Integrated MM and separate MC use the published input-specific settings',async()=>{
 const {integratedPhono}=await import('../system-builder/vinyl/phono-match.mjs');
 const {vinylDestination}=await import('../system-builder/vinyl/engine.mjs');
 const find=name=>catalog.records.find(r=>r.model===name);
 const duo=find('Cambridge Audio Alva Duo');
 assert.doesNotMatch(stageAdvice(find('Denon DL-103'),duo).join(' '),/39 dB/);
 assert.doesNotMatch(stageAdvice(find('Ortofon 2M Red'),duo).join(' '),/60 dB/);
 const yamaha=integratedPhono(vinylDestination(catalog,'legacy/amp/yamaha-a-s301'));
 assert.match(stageAdvice(find('Ortofon 2M Red'),yamaha).join(' '),/45 mV.*1 kHz/);
 assert.match(stageAdvice(find('Denon DL-103'),yamaha).join(' '),/does not support/);
});

test('Factory variants require exact package selection and do not copy Rainier settings from 2M Red',()=>{
 const turntableId='research/turntable/pro-ject-debut-carbon-evo';
 assert.equal(packageCartridge(catalog,turntableId),null);
 assert.equal(packageCartridge(catalog,turntableId,'Ortofon 2M Red').model,'Ortofon 2M Red');
 assert.equal(packageCartridge(catalog,turntableId,'Sumiko Rainier'),null);
 const q={turntableId,cartridge:'factory',packageVariant:'Sumiko Rainier',stageId:'none',destinationId:'legacy/amp/yamaha-a-s301'};
 const price=componentCosts(catalog,q,{status:'conditional'},{region:'CA'});
 assert.ok(price.parts.some(r=>r.model==='Sumiko Rainier'&&r.included));
 assert.ok(!price.parts.some(r=>r.model==='Ortofon 2M Red'));
 const plan=conditionalVinylPlan(catalog,{...q,mode:'unknown',input:'unknown'});
 assert.match(plan.chain.join(' '),/Sumiko Rainier/);
 assert.doesNotMatch(plan.chain.join(' '),/Ortofon 2M Red/);
});

test('Regional price quotes charge only units still needed and wait for missing accessories',()=>{
 const speakerId=catalog.records.find(r=>r.model==='PSB Alpha P5').id;
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',input:'phono_mm',stageId:'none',
   destinationId:'legacy/amp/yamaha-r-s700',speakerId,speakerCount:2};
 const route=vinylRoute(catalog,q),owned=[q.turntableId,q.destinationId];
 const ca={region:'CA',owned},base=componentCosts(catalog,q,route,ca);
 const speakers=base.parts.find(r=>r.id===speakerId),wire=base.parts.find(r=>r.role==='speaker-wire'),power=base.parts.find(r=>r.role==='power');
 const quotes={[speakers.key]:{amount:300,units:2},[wire.key]:{ownedQuantity:2}};
 const onHand={[speakers.ownershipKey]:1};
 const pricing={...ca,quotes,onHand};
 assert.equal(componentCosts(catalog,q,route,pricing).parts.find(r=>r.id===speakerId).amount,300);
 assert.equal(componentCosts(catalog,q,route,pricing).fullTotal,null);
 const usSpeaker=componentCosts(catalog,q,route,{...pricing,region:'US'}).parts.find(r=>r.id===speakerId);
 assert.equal(usSpeaker.amount,null);
 assert.equal(usSpeaker.ownedQuantity,1);
 quotes[power.key]={ownedQuantity:1};
 const complete=componentCosts(catalog,q,route,{...pricing,budget:320});
 assert.equal(complete.fullTotal,300);
 assert.equal(complete.budgetStatus,'within_entered_budget');
});

test('Complete quotes on a conditional route show selected cost without claiming budget fit',()=>{
 const q={turntableId:'research/turntable/technics-sl-1200mk7',cartridge:'research/cartridge/denon-dl-103',
   mode:'phono',input:'line',stageId:'research/phono_preamp/cambridge-audio-alva-duo',
   destinationId:'research/speaker/edifier-mr3-studio',deckUsed:true};
 const route={status:'conditional',selectionComplete:true};
 const initial=componentCosts(catalog,q,route,{region:'CA'});
 assert.equal(initial.parts.find(r=>r.role==='ground').included,false);
 const quotes=Object.fromEntries(initial.parts.filter(r=>!r.included).map(r=>[r.key,{amount:20}]));
 const priced=componentCosts(catalog,q,route,{region:'CA',quotes,budget:500});
 assert.ok(priced.selectedTotal>0);
 assert.equal(priced.fullTotal,null);
 assert.equal(priced.budgetStatus,'not_established');
 assert.equal(componentCosts(catalog,q,{status:'blocked'},{region:'CA',quotes}).selectedTotal,null);
});

test('Yamaha A-720 supports a direct low-output MC chain without swapping the speakers or buying a stage',async()=>{
 const {integratedPhono}=await import('../system-builder/vinyl/phono-match.mjs');
 const {vinylDestination}=await import('../system-builder/vinyl/engine.mjs');
 const q={turntableId:'research/turntable/technics-sl-1200mk7',cartridge:'research/cartridge/denon-dl-103',
   destinationId:'legacy/amp/yamaha-a-720',input:'unknown',stageId:'none',mode:'phono'};
 const plan=conditionalVinylPlan(catalog,q);
 assert.equal(plan.connection.integrated,'phono_mc');
 assert.match(plan.chain.join(' '),/Yamaha A-720 \(PHONO MC\)/);
 assert.equal(plan.stages.length,0);
 assert.equal(conditionalVinylPlan(catalog,{...q,input:'phono_mm'}).blocked,true);
 assert.equal(conditionalVinylPlan(catalog,{...q,cartridge:'research/cartridge/ortofon-2m-red',input:'phono_mc'}).blocked,true);
 assert.equal(conditionalVinylPlan(catalog,{...q,stageId:'research/phono_preamp/cambridge-audio-alva-duo',input:'phono_mc'}).blocked,true);
 const stage=integratedPhono(vinylDestination(catalog,q.destinationId),'phono_mc');
 const advice=stageAdvice(catalog.records.find(r=>r.id===q.cartridge),stage).join(' ');
 assert.match(advice,/at least 100 Ω.*meet that recommendation: 220 Ω.*0\.16 mV.*10 mV/);
 assert.doesNotMatch(advice,/47000|165 mV/);
});

test('Vinyl quote quantities distinguish an MR3 package from two individually sold powered cabinets',()=>{
 const jbl=catalog.records.find(r=>r.model==='JBL 305P MkII');
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',input:'line',
   stageId:'research/phono_preamp/fluance-pa10',destinationId:jbl.id,poweredCount:2};
 const route={status:'conditional'};
 const individual=componentCosts(catalog,q,route,{region:'CA'}).parts.find(x=>x.role==='receiver');
 assert.equal(individual.quantity,2);
 const quoted=componentCosts(catalog,q,route,{region:'CA',quotes:{[individual.key]:{amount:235}}});
 assert.equal(quoted.parts.find(x=>x.role==='receiver').amount,470);
 const stereo=componentCosts(catalog,{...q,destinationId:'research/speaker/edifier-mr3-studio'},route,{region:'CA'});
 assert.equal(stereo.parts.find(x=>x.role==='receiver').quantity,1);
});

// The expanded compare modes accept canonical catalogue IDs; legacy speaker/amp modes do not.
for(const category of ['speaker','amp','turntable','phono_preamp','cartridge'])test('vinyl canonical comparison handoff '+category,()=>{
 const row=catalog.records.find(r=>r.categories.includes(category)&&r.id.startsWith('research/'));
 assert.ok(row);
 const u=new URL(vinylCompareHref(catalog,row.id,category),'https://thesoundquestion.com');
 assert.equal(u.searchParams.get('type'),['speaker','amp'].includes(category)?'catalog_'+category:category);
 assert.equal(u.searchParams.get('left'),row.id);
 const right=catalog.records.find(r=>r.id===u.searchParams.get('right'));
 assert.ok(right&&right.id!==row.id&&right.categories.includes(category));
});
