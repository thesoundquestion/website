import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ownershipPlan} from '../system-builder/owned-gear-options.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
import {isPoweredSpeakerRecord} from '../system-builder/speaker-route.mjs';
import {listeningCatalogOptions} from '../equipment/builder-catalog-options.mjs';
import {removeUnsafeRecommendations} from '../system-builder/recommendation-safety-gate.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const inventory={amp:catalog.records.filter(r=>r.categories.includes('amp')).map(r=>sharedGearAsLegacyView(r,'amp'))};
const request={architecture:'passive_separates',buildIntent:'amp_for_speakers',goal:'natural',useCase:'living_room',connection:'undecided',power:'mains',region:'CA',currency:'CAD',budget:null};
const failures=[];
for(const r of catalog.records.filter(r=>r.categories.includes('speaker'))){
 const projected=sharedGearAsLegacyView(r,'speaker');
 const s=r.profiles.find(p=>p.category==='speaker'&&p.specifications)?.specifications;
 const load=projected?.values?.load??(s?.powered===false?s.speakerNominalImpedanceOhms:null);
 if(isPoweredSpeakerRecord(r)||isPoweredSpeakerRecord(projected)||!(load>=4&&load<=8))continue;
 test('ordinary amplifier search: '+r.model,()=>{
  for(const distanceFt of [3,6,12])for(const level of ['quiet','moderate','high']){
   const q={...request,distanceFt,level};
   const result=removeUnsafeRecommendations(ownershipPlan({own:{speaker:{name:r.model,record:projected}},request:q,inventory,catalog}),q);
   assert.ok(result.selected.length,r.model+' '+distanceFt+' ft '+level+' returned no leads: '+JSON.stringify(result.excluded));
   assert.ok(result.selected.every(x=>x.speakerModel===r.model&&x.manualPairing?.supported!==false));
  }
 });
}
test('all canonical listening category options are selectable regardless of price evidence',()=>{
 for(const [kind,categories] of Object.entries({amp:['amp'],speaker:['speaker'],headphone:['headphone'],source:['source','computer_sound_card','audio_interface','headphone_amplifier']})){
  const expected=[...new Set(catalog.records.filter(r=>r.categories.some(c=>categories.includes(c))).map(r=>r.model))].sort();
  assert.deepEqual(listeningCatalogOptions(catalog,kind).flatMap(b=>b.items.map(r=>r.model)).sort(),expected);
 }
});
