import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shortlistExamples} from '../system-builder/recommendations.mjs';
import {explainEmptyExampleShortlist} from '../system-builder/empty-shortlist-guidance.mjs';
import {poweredHeadroomEstimate,POWERED_OUTPUT_EVIDENCE} from '../system-check/powered-headroom-model.mjs';
import {recommendationHeadroom} from '../system-builder/recommendation-headroom.mjs';

const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const base={
 architecture:'open',useCase:'bedroom',goal:'all_rounder',
 region:'CA',currency:'CAD',level:'quiet',connection:'analog',
 power:'mains',budget:null,budgetStrict:true,used:false,
 distanceFt:6,referenceDate:'2026-11-21',subMode:'no_sub'
};
const search=options=>shortlistExamples({...base,...options},catalog);

test('realistic purchase routes must return at least one explicitly usable choice',()=>{
 for(const [label,options,expectedInput] of [
   ['budget analogue desk pair',{architecture:'consumer_powered_pair',useCase:'desk',budget:180},'analog'],
   ['optical TV bedroom pair',{architecture:'consumer_powered_pair',connection:'optical',budget:230},'optical'],
   ['USB computer powered pair',{architecture:'consumer_powered_pair',connection:'usb',useCase:'desk',budget:250},'usb'],
   ['Bluetooth desk speaker',{architecture:'consumer_powered_pair',connection:'bluetooth',useCase:'desk',budget:180},'bluetooth'],
   ['passive stereo in living room',{architecture:'passive_separates',useCase:'living_room',budget:1500},'analog'],
   ['battery event option',{architecture:'party_pa',useCase:'party',goal:'party',
     power:'battery',connection:'bluetooth',budget:1600},'bluetooth']
 ]){
  const result=search(options);
  assert.ok(result.selected.length>0,label+' produced no usable choices');
  assert.ok(result.selected.every(x=>x.connections.includes(expectedInput)),
    label+' included unsupported input');
  assert.ok(result.selected.every(x=>x.connectionStatus==='native_possible'));
 }
});

test('unsupported HDMI system is rejected and the visitor receives useful specific next steps',()=>{
 const options={architecture:'consumer_powered_pair',useCase:'desk',connection:'hdmi'};
 const result=search(options);
 assert.equal(result.selected.length,0);
 const note=explainEmptyExampleShortlist({...base,...options},result);
 assert.match(note.reason.join(' '),/direct HDMI input/);
 assert.match(note.actions.join(' '),/other outputs/);
 assert.match(note.actions.join(' '),/extractor.*separate purchase/);
 assert.ok(note.excludedCount>0);
});

test('battery-only passive requests explain their blocking constraint without recommending mains hardware',()=>{
 const options={architecture:'passive_separates',power:'battery',connection:'analog'};
 const result=search(options);
 assert.equal(result.selected.length,0);
 const note=explainEmptyExampleShortlist({...base,...options},result);
 assert.match(note.reason.join(' '),/need battery power.*normally needs a wall outlet/);
 assert.match(note.actions.join(' '),/battery-powered PA|mains power/);
});

test('very restrictive known budget never implies that unpriced components cost nothing',()=>{
 const options={architecture:'consumer_powered_pair',budget:20};
 const result=search(options);
 const note=explainEmptyExampleShortlist({...base,...options},result);
 assert.match(note.reason.join(' '),/not verified a complete setup within your CAD 20 budget/);
 assert.match(note.reason.join(' '),/Parts without prices are not assumed free/);
});

test('unknown catalog coverage is described as uncertainty, not proof of incompatibility',()=>{
 const note=explainEmptyExampleShortlist({...base,architecture:'active_studio',connection:'undecided'},{
  selected:[],excluded:[]
 });
 assert.match(note.reason[0],/Nothing in our current catalogue is verified.*A suitable setup may still exist/);
 assert.ok(note.actions.length>0);
});

test('published Builder pages render explicit no-match reasons in both compact and advanced routes',()=>{
 const app=readFileSync(new URL('../system-builder/app.mjs',import.meta.url),'utf8');
 assert.match(app,/explainEmptyExampleShortlist\(request,shortlist\)/);
 assert.doesNotMatch(app,/No complete example fits these selections yet/);
});

test('coverage audit classifies empty and weak-fit requests without treating every empty result as an error',()=>{
 const byArchitecture={},byConnection={},samples=[];
 let requests=0,empty=0,unpricedLeads=0,weakGoalOrRoom=0,knownOverBudget=0;
 for(const architecture of ['open','consumer_powered_pair','active_studio','passive_separates','headphone_first'])
 for(const useCase of ['desk','bedroom','living_room','outdoors','party'])
 for(const goal of ['all_rounder','natural','imaging','bass'])
 for(const connection of ['analog','optical','usb','bluetooth','hdmi'])
 for(const level of ['quiet','moderate','high'])
 for(const budget of [null,180,650]){
   const request={...base,architecture,useCase,goal,connection,level,budget,
     distanceFt:useCase==='desk'?2:useCase==='party'?20:6};
   const result=shortlistExamples(request,catalog);
   requests++;
   if(!result.selected.length){
     empty++;
     byArchitecture[architecture]=(byArchitecture[architecture]||0)+1;
     byConnection[connection]=(byConnection[connection]||0)+1;
     if(samples.length<12)samples.push({architecture,useCase,goal,connection,level,budget});
     const note=explainEmptyExampleShortlist(request,result);
     assert.ok(note.reason.length>0 && note.actions.length>0,'empty route without help');
   }else{
     const lead=result.selected[0];
     if(lead.subtotal===null)unpricedLeads++;
     if(!lead.goals.includes(goal)||!lead.places.includes(useCase))weakGoalOrRoom++;
     if(budget!==null && lead.subtotal!==null && lead.subtotal>budget)knownOverBudget++;
   }
 }
 assert.equal(requests,4500);
 assert.equal(knownOverBudget,0,'firm budget cannot receive a known over-budget lead');
 console.log('BUILDER_COVERAGE_REPORT '+JSON.stringify({
   requests,empty,emptyPercent:Math.round(empty*1000/requests)/10,
   unpricedLeads,weakGoalOrRoom,knownOverBudget,byArchitecture,byConnection,samples
 }));
});

test('powered-speaker estimates preserve the acoustic evidence boundary across distances and listening levels',()=>{
 const targets=[[65,80],[80,95],[85,105]];
 for(const [model,evidence] of Object.entries(POWERED_OUTPUT_EVIDENCE)){
  let previousAtSameTarget=null;
  for(const feet of [3,6,12,20]){
   const quiet=poweredHeadroomEstimate(model,{distanceFt:feet,averageDb:65,peakDb:80});
   assert.ok(['projected','partial','unverified'].includes(quiet.status),model);
   assert.ok(evidence.source?.startsWith('https://'),model);
   if(previousAtSameTarget!==null&&quiet.peakMarginDb!==null)
    assert.ok(quiet.peakMarginDb<=previousAtSameTarget,model+' should not gain peak headroom farther away');
   if(quiet.peakMarginDb!==null)previousAtSameTarget=quiet.peakMarginDb;
   const levels=targets.map(([averageDb,peakDb])=>
     poweredHeadroomEstimate(model,{distanceFt:feet,averageDb,peakDb}));
   if(!evidence.peak){
    assert.ok(levels.every(x=>x.peakMarginDb===null&&x.projectedPeakDb===null),
      model+' cannot derive a peak acoustic limit from electrical watts');
   }else{
    assert.ok(levels.every(x=>x.peakMarginDb!==null),model);
    assert.ok(levels[0].peakMarginDb>=levels[1].peakMarginDb);
    assert.ok(levels[1].peakMarginDb>=levels[2].peakMarginDb);
   }
  }
 }
});

test('Yamaha A-S301 and PSB P5 theoretical headroom independently agrees with voltage-ratio physics',()=>{
 const request={...base,architecture:'passive_separates',distanceFt:6};
 const item=shortlistExamples(request,catalog).selected.find(x=>x.id==='passive-as301-p5');
 assert.ok(item,'known manufacturer-supported pairing required');
 const result=recommendationHeadroom(item,request,catalog);
 assert.equal(result.status,'projected');
 // The 87 dB PSB reference is 2.83 V/1 m, not 1 W/1 m at all impedances.
 // The Yamaha publishes 60 W/channel continuously into 8 ohms.
 const voltsAtRated=Math.sqrt(60*8);
 const seatMeters=Math.max(1,6*0.3048);
 const independentlyProjected=87+20*Math.log10(voltsAtRated/2.83)
    -20*Math.log10(seatMeters);
 const independentlyExpectedMargin=independentlyProjected-80;
 assert.ok(Math.abs(result.metrics.projectedPeakDb-independentlyProjected)<0.11);
 assert.ok(Math.abs(result.metrics.peakMarginDb-independentlyExpectedMargin)<0.11);
 assert.ok(result.detail.includes('continuous'));
 const further=recommendationHeadroom(item,{...request,distanceFt:12},catalog);
 assert.ok(further.metrics.peakMarginDb<result.metrics.peakMarginDb);
 const louder=recommendationHeadroom(item,{...request,level:'high'},catalog);
 assert.ok(louder.metrics.peakMarginDb<result.metrics.peakMarginDb);
});

test('a published maximum SPL with no microphone reference distance must not produce numeric JBL headroom',()=>{
 const x=poweredHeadroomEstimate('JBL 305P MkII',{distanceFt:6,averageDb:80,peakDb:95});
 assert.equal(x.evidence.publishedLimits.peakDb,108);
 assert.equal(x.evidence.publishedLimits.continuousDb,94);
 assert.equal(x.status,'unverified');
 assert.equal(x.projectedPeakDb,null);
 assert.equal(x.projectedContinuousDb,null);
 assert.equal(x.peakMarginDb,null);
 assert.match(x.caveat,/distance/);
});

test('every powered numerical SPL projection requires an explicit positive measurement distance',()=>{
 for(const [model,evidence] of Object.entries(POWERED_OUTPUT_EVIDENCE)){
   for(const kind of ['continuous','peak','peakBenchmark']){
     const point=evidence[kind];
     if(!point)continue;
     assert.ok(Number.isFinite(point.db)&&Number.isFinite(point.atMeters)&&point.atMeters>0,
       model+' '+kind+' missing independently sourced acoustic distance');
     assert.ok(typeof point.reference==='string'&&point.reference.length>25,
       model+' '+kind+' missing provenance/measurement definition');
   }
   if(evidence.publishedLimits&&!evidence.continuous&&!evidence.peak&&!evidence.peakBenchmark){
     const projected=poweredHeadroomEstimate(model,{distanceFt:6,averageDb:80,peakDb:95});
     assert.equal(projected.projectedContinuousDb,null,model);
     assert.equal(projected.projectedPeakDb,null,model);
   }
 }
});

test('a low number alone is not evidence that budget caused an empty shortlist',()=>{
 const note=explainEmptyExampleShortlist({...base,budget:100,architecture:'headphone_first',connection:'undecided'},
   {selected:[],excluded:[]});
 assert.doesNotMatch(note.reason.join(' '),/spending limit|Unpriced parts/);
 assert.match(note.reason.join(' '),/current catalog/);
});
