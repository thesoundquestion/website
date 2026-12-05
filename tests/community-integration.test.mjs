import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareCatalogHandoff} from '../system-builder/compare-handoff.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
import {vinylGuideHref,vinylCompareHref} from '../system-builder/vinyl/engine.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const by=model=>catalog.records.find(r=>r.model===model);
for(const [model,type] of [["WiiM Amp Ultra","catalog_amp"],["Q Acoustics 3020c","catalog_speaker"],["WiiM Ultra","catalog_source"],["FiiO JadeAudio JT7","catalog_headphone"],["RSL Speedwoofer 10S MKII","subwoofer"],["Fluance RT82","turntable"],["Schiit Mani 3","phono_preamp"],["Ortofon OM 10","cartridge"]])test('exact main Compare handoff '+model,()=>{const r=by(model);const u=new URL(compareCatalogHandoff(r),'https://thesoundquestion.com');assert.equal(u.pathname,'/system-check/compare/');assert.equal(u.searchParams.get('type'),type);assert.equal(u.searchParams.get('left'),r.id);});
test('new exact facts are usable without inventing legacy power or impedance',()=>{const q=sharedGearAsLegacyView(by('Q Acoustics 3020c'),'speaker');assert.equal(q.values.minimum,3.7);assert.equal(q.values.basis,'voltage');const w=sharedGearAsLegacyView(by('Wharfedale Diamond 12.1i'),'speaker');assert.equal(w.values.load,undefined);assert.equal(w.values.minimum,4);const u=sharedGearAsLegacyView(by('WiiM Ultra'),'source');assert.equal(u.values.sourceVoltage,2.1);assert.equal(u.values.sourceConnection,'RCA');assert.equal(sharedGearAsLegacyView(by('WiiM Vibelink Amp'),'amp').ratings.length,0);assert.equal(sharedGearAsLegacyView(by('HIFIMAN HE400se'),'headphone').values.load,undefined);});
test('vinyl guide and comparison retain known choices',()=>{assert.equal(vinylGuideHref({phono:'yes',speakers:'powered'}),'/system-builder/vinyl/?mode=line&system=powered');const u=new URL(vinylCompareHref(catalog,by('Fluance RT82').id,'turntable'),'https://thesoundquestion.com');assert.equal(u.pathname,'/system-check/compare/');assert.equal(u.searchParams.get('left'),by('Fluance RT82').id);});

import {evaluateSubwooferConnection} from '../system-check/subwoofer/engine.mjs';
import {subwooferConnections} from '../system-builder/subwoofer-connection.mjs';
for(const sourceModel of ['WiiM Amp Pro','WiiM Amp Ultra','WiiM Ultra'])for(const subModel of ['Edifier T5','RSL Speedwoofer 10S MKII'])test('shared exact sub route '+sourceModel+' / '+subModel,()=>{
 const r=evaluateSubwooferConnection({sourceModel,subModel});assert.equal(r.status,'documented_line_route');assert.equal(r.highPassVerified,true);
 assert.equal(evaluateSubwooferConnection({sourceModel,subModel,mainBassMode:'full'}).highPassVerified,false);
 assert.equal(subwooferConnections({ampName:sourceModel,subName:subModel}).verifiedModelPath,true);
});
test('high-level RSL route stays conditional and model conflict blocks wiring',()=>{assert.equal(subwooferConnections({ampName:'Fosi Audio V3 Mono',subName:'RSL Speedwoofer 10S MKII',ampOutput:'speaker_only'}).direct,false);assert.equal(evaluateSubwooferConnection({sourceModel:'Fosi Audio V3 Mono',subModel:'RSL Speedwoofer 10S MKII',reportedSourceOutput:'speaker'}).compatible,false);assert.equal(subwooferConnections({ampName:'WiiM Amp Ultra',subName:'RSL Speedwoofer 10S MKII',ampOutput:'speaker_only'}).direct,false);});

test('explicit RSL port and WiiM full-range choice survive model lookup',()=>{const args={ampName:'WiiM Amp Ultra',subName:'RSL Speedwoofer 10S MKII'};assert.equal(subwooferConnections({...args,subInput:'speaker_high'}).direct,false);assert.equal(subwooferConnections({...args,highPass:'none'}).bassStatus,'not_present');});

import {exactOwnedPath} from '../system-builder/exact-owned-path.mjs';
test('owned Vibelink ratings follow exact input and exact speaker nominal load without becoming continuous watts',()=>{
 const args={source:by('WiiM Ultra'),amp:by('WiiM Vibelink Amp'),speaker:by('PSB Image B5')};
 const a=exactOwnedPath({...args,connection:'analog'}),d=exactOwnedPath({...args,connection:'optical'});
 assert.deepEqual(a.ratings.map(r=>r.wattsPerChannel),[60]);assert.deepEqual(d.ratings.map(r=>r.wattsPerChannel),[100]);assert.equal(exactOwnedPath(args).ratings.length,0);
 assert.equal(a.headroomStatus,'not_certified');assert.ok(a.routes.some(r=>r.kind==='analog'));assert.ok(a.routes.some(r=>r.kind==='optical'));
 assert.equal(exactOwnedPath({...args,speaker:by('Wharfedale Diamond 12.1i'),connection:'analog'}).ratings.length,0);
 assert.ok(exactOwnedPath({...args,connection:'usb'}).messages.some(x=>x.includes('not verified')));
});
test('powered and mono routes retain distinct amplification requirements',()=>{
 const args={source:by('WiiM Ultra'),amp:by('Fosi Audio V3 Mono'),speaker:by('PSB Image B5'),connection:'analog'};
 assert.ok(exactOwnedPath(args).limits.some(x=>x.includes('one-channel')));
 const powered=exactOwnedPath({...args,speaker:by('Edifier MR3')});assert.ok(powered.messages.some(x=>x.includes('Do not connect')));assert.equal(powered.ratings.length,0);
});

import {vinylRoute} from '../system-builder/vinyl/engine.mjs';
test('WiiM Ultra vinyl preamp requires a downstream receiving device',()=>{
 const args={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',stageId:'none',destinationId:'research/source/wiim-ultra',input:'phono_mm'};
 assert.equal(vinylRoute(catalog,args).status,'conditional');assert.equal(vinylRoute(catalog,{...args,downstreamId:'generic-passive'}).status,'blocked');
 const a=vinylRoute(catalog,{...args,downstreamId:'research/amp/wiim-vibelink-amp'});assert.equal(a.status,'documented_route');assert.ok(a.chain.includes('WiiM Vibelink Amp (LINE)'));assert.ok(a.chain.includes('Compatible passive speakers'));
 assert.equal(vinylRoute(catalog,{...args,downstreamId:'research/speaker/edifier-mr3-studio'}).status,'documented_route');
 for(const id of ['wiim-amp-pro','wiim-amp-ultra','wiim-vibelink-amp']){assert.equal(vinylRoute(catalog,{...args,destinationId:'research/amp/'+id,input:'line',stageId:'research/phono_preamp/fluance-pa10'}).status,'documented_route');assert.equal(vinylRoute(catalog,{...args,destinationId:'research/amp/'+id,input:'line'}).status,'blocked');}
});

import {resolveSubOutputDevice} from '../system-check/subwoofer/engine.mjs';
test('subwoofer output can be upstream of the speaker amplifier; multiple devices require a choice',()=>{
 assert.equal(resolveSubOutputDevice({amp:'WiiM Vibelink Amp',source:'WiiM Ultra'}).name,'WiiM Ultra');
 assert.equal(resolveSubOutputDevice({amp:'WiiM Amp Ultra',source:'WiiM Ultra'}).ambiguous,true);
 assert.equal(resolveSubOutputDevice({amp:'WiiM Amp Ultra',source:'WiiM Ultra',choice:'amp'}).name,'WiiM Amp Ultra');
 assert.equal(resolveSubOutputDevice({amp:'Unlisted',speaker:'Unknown'}).ambiguous,true);
 assert.equal(resolveSubOutputDevice({amp:'WiiM Vibelink Amp'}).name,'WiiM Vibelink Amp');
});

import {ownedHeadphoneEvidence} from '../system-builder/owned-headphone-evidence.mjs';
test('owned headphone electronics selections survive shared adapter and stay load-specific',()=>{
 const hp=by('Sennheiser HD 600'),amp=by('JDS Labs Atom Amp 2');
 assert.equal(sharedGearAsLegacyView(amp,'source').catalogueId,amp.id);
 const r=ownedHeadphoneEvidence(catalog,{headphone:hp,source:amp});assert.equal(r.chain.powerRatingsAtNominalLoad[0].milliwattsPerChannel,286);
 const hd=ownedHeadphoneEvidence(catalog,{headphone:by('Sennheiser HD 599'),source:amp});assert.equal(hd.chain.powerRatingsAtNominalLoad.length,0);assert.ok(hd.demand.voltsRms>0);
 const jt=ownedHeadphoneEvidence(catalog,{headphone:by('FiiO JadeAudio JT7'),source:amp});assert.equal(jt.chain.powerRatingsAtNominalLoad.length,0);assert.ok(jt.demand.milliwatts>0);
 assert.equal(ownedHeadphoneEvidence(catalog,{headphone:by('HIFIMAN HE400se'),source:amp}).demand,null);
 assert.equal(ownedHeadphoneEvidence(catalog,{headphone:hp,source:by('WiiM Ultra')}).chain.powerRatingsAtNominalLoad.length,0);
});

import {vinylCostPlan} from '../system-builder/vinyl/cost-evidence.mjs';
test('vinyl price references retain region, package quantity, ownership, expiry and incomplete accessories',()=>{
 const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',stageId:'research/phono_preamp/fluance-pa10',destinationId:'research/speaker/edifier-mr3-studio',input:'line'};
 const route=vinylRoute(catalog,q);
 const opt={region:'CA',referenceDate:'2026-12-02',budget:600};
 const r=vinylCostPlan(catalog,q,route,opt);assert.equal(r.knownSubtotal,659.97);assert.equal(r.fullTotal,null);assert.equal(r.budgetStatus,'known_parts_exceed_budget');const equipment=r.parts.filter(part=>!part.accessory&&!part.included);
 assert.deepEqual(equipment.map(part=>part.id),[q.turntableId,q.stageId,q.destinationId]);
 assert.equal(equipment.find(part=>part.id===q.destinationId).quantity,1);
 assert.equal(r.parts.find(part=>part.role==='cartridge').included,true);
 assert.equal(r.parts.find(part=>part.role==='deck-lead').included,true);
 assert.equal(r.parts.find(part=>part.role==='line-lead').amount,null);
 assert.equal(vinylCostPlan(catalog,q,route,{...opt,owned:[q.turntableId]}).knownSubtotal,309.98);
 assert.equal(vinylCostPlan(catalog,q,route,{...opt,region:'US'}).knownSubtotal,null);
 assert.equal(vinylCostPlan(catalog,q,route,{...opt,referenceDate:'2027-01-01'}).knownSubtotal,null);
 assert.equal(vinylCostPlan(catalog,q,{status:'blocked'},opt).status,'unavailable');
});
