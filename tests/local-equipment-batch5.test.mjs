import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
const c=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const ids=["research/speaker/edifier-r1700bts","research/speaker/edifier-r1280dbs","research/speaker/edifier-r1280ts","research/speaker/kanto-ora4","research/turntable/fluance-rt85"];
const get=id=>c.records.find(r=>r.id===id);
for(const id of ids)test(id+' is comparison-only with evidence and unknown price',()=>{
 const r=get(id),kind=r.categories[0],p=r.profiles[0].specifications;
 assert.equal(p.calculationScope,'comparison_only');assert.ok(r.evidence.length);assert.equal(r.pricing.currentPrice,null);
 assert.ok(Object.keys(r.facts).every(k=>['speakerKind','powered'].includes(k)));
 if(['speaker','amp','source','headphone'].includes(kind)){const view=sharedGearAsLegacyView(r,kind);assert.deepEqual(view.values,{});assert.deepEqual(view.ratings,[]);}
 const other=c.records.find(x=>x.id!==id&&x.categories.includes(kind));const result=buildEquipmentComparison(r,other,{category:kind});
 assert.ok(result.rows.some(x=>x.left.known));assert.ok(result.notes.some(x=>x.includes('automatic calculation inputs are withheld')));
});

test('factory RT85 configuration does not have a line-level output',()=>{const p=get('research/turntable/fluance-rt85').profiles[0].specifications;assert.equal(p.builtInPhonoStage,false);assert.deepEqual(p.outputModes,['phono']);});
