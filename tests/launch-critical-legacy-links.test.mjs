import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {vinylSpeakerEndpoint} from '../system-builder/vinyl/engine.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const cat=read('equipment/catalog.generated.json');
const by=id=>cat.records.find(r=>r.id===id);
const d9=by('legacy/speaker/cerwin-vega-d-9');
const prefix='legacy/speaker/';
const brochure='https://gotnorice.com/cerwin.JPG';
const sales='https://elac.com/download/debut-3-0/debut-3-0-sales-sheet_2.0.0.pdf#page=3';
const manual='https://elac.com/download/dc53/debut-3-owners-manual_1.0.0.pdf#page=13';
test('D-series manufacturer brochure replaces the dead archive without guessing nominal D9 load',()=>{
 for(const [model,sens] of [['d-3',94],['d-5',96],['d-7',98],['d-9',101]]){
  const r=by(prefix+'cerwin-vega-'+model);
  assert.equal(r.facts.speakerSensitivityDb.value,sens);
  assert.ok(r.evidence.every(e=>e.url===brochure));
  const p=r.profiles.find(p=>p.category==='speaker');
  assert.equal(p.values.basis,'power');
  if(model==='d-9'){
   assert.equal(r.facts.speakerNominalImpedanceOhms,undefined);
   assert.equal(p.values.load,undefined);
   assert.equal(sharedGearAsLegacyView(r,'speaker').values.load,undefined);
   assert.match(p.note,/Do not assume 8/);
  }else assert.equal(p.values.load,8);
 }
});
test('D9 comparison explicitly withholds load, retains sensitivity, displays both conflicting figures',()=>{
 const c=buildEquipmentComparison(d9,by(prefix+'cerwin-vega-d-7'),{category:'speaker'});
 const row=c.rows.find(r=>r.key==='speakerNominalImpedanceOhms');
 assert.equal(row.left.known,false);
 assert.equal(row.directlyComparable,false);
 assert.ok(c.notes.some(n=>n.includes('Cerwin-Vega D-9')&&n.includes('8 ')&&n.includes('4 ')&&n.includes('no automatic nominal load')));
});
test('D9 remains selectable with unknown load; never gives manufacturer load permission',()=>{
 for(const destinationId of ['legacy/amp/yamaha-r-s202','legacy/amp/sony-str-dh190']){
  const q={destinationId,speakerId:d9.id,speakerCount:2};
  const r=vinylSpeakerEndpoint(cat,q);
  assert.equal(r.speaker.id,d9.id);
  assert.match(r.details.join(' '),/nominal impedance not verified/);
  assert.doesNotMatch(r.details.join(' '),/published amplifier requirements allow/);
  assert.equal(vinylSpeakerEndpoint(cat,{...q,speakerId:prefix+'elac-debut-3-0-df63'}).blocked,true);
 }
});
test('ELAC specification and power-handling citations remain separate and ratings unchanged',()=>{
 for(const [model,load,min,sens,nom,peak,max] of [['db53',6,4.8,86.5,50,70,120],['db63',6,4.8,87,60,80,140],['df63',4,3.6,87.5,100,150,180]]){
  const r=by(prefix+'elac-debut-3-0-'+model),v=r.profiles.find(p=>p.category==='speaker').values;
  assert.deepEqual([v.load,v.minimum,v.sensitivity,v.speakerPowerNominal,v.speakerPowerPeak,v.speakerRecommendedAmpMax],[load,min,sens,nom,peak,max]);
  assert.equal(v.speakerPowerSource,manual);assert.ok(r.evidence.some(e=>e.url===sales));
 }
});
test('Pioneer SX-950 retains continuous 85 W per channel at 8 ohms, no added rating',()=>{
 const r=by('legacy/amp/pioneer-sx-950');
 assert.deepEqual(r.profiles[0].ratings.map(x=>x.slice(0,3)),[[85,8,'continuous']]);
 assert.ok(r.evidence.some(e=>e.url==='https://www.preservationsound.com/wp-content/uploads/2012/08/Pioneer_1977_Catalog.pdf#page=2'));
});
