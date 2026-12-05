import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
const c=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const ids=["research/headphone/sennheiser-hd-550","research/headphone/sennheiser-hd-650","research/headphone/sennheiser-hd-660s2","research/headphone/beyerdynamic-dt-990-pro-250-ohm","research/headphone/philips-fidelio-x2hr","research/headphone/audio-technica-ath-r70x","research/headphone/sennheiser-hd-490-pro-plus","research/headphone/hifiman-sundara","research/headphone/hifiman-ananda-nano"];
const get=id=>c.records.find(r=>r.id===id);
for(const id of ids)test(id+' is comparison-only with evidence and unknown price',()=>{
 const r=get(id),kind=r.categories[0],p=r.profiles[0].specifications;
 assert.equal(p.calculationScope,'comparison_only');assert.ok(r.evidence.length);assert.equal(r.pricing.currentPrice,null);
 assert.ok(Object.keys(r.facts).every(k=>['speakerKind','powered'].includes(k)));
 if(['speaker','amp','source','headphone'].includes(kind)){const view=sharedGearAsLegacyView(r,kind);assert.deepEqual(view.values,{});assert.deepEqual(view.ratings,[]);}
 const other=c.records.find(x=>x.id!==id&&x.categories.includes(kind));const result=buildEquipmentComparison(r,other,{category:kind});
 assert.ok(result.rows.some(x=>x.left.known));assert.ok(result.notes.some(x=>x.includes('automatic calculation inputs are withheld')));
});
test('headphone sensitivity with missing or conflicting reference remains unavailable',()=>{for(const id of ['beyerdynamic-dt-990-pro-250-ohm','audio-technica-ath-r70x','hifiman-sundara','hifiman-ananda-nano']){const v=get('research/headphone/'+id).profiles[0].specifications;assert.equal(v.sensitivityDb,null);assert.equal(v.sensitivityBasis,null);assert.ok(v.manufacturerSensitivityStatement);}});
test('voltage and power sensitivity references are preserved',()=>{assert.equal(get('research/headphone/sennheiser-hd-660s2').profiles[0].specifications.sensitivityBasis,'dB_SPL_per_V');assert.equal(get('research/headphone/sennheiser-hd-490-pro-plus').profiles[0].specifications.sensitivityBasis,'dB_SPL_per_mW');});
