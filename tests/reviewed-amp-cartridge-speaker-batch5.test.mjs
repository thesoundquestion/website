import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'), manifest=read('research/reviewed-amp-cartridge-speaker-batch5-2026-12-02.json');
for(const d of manifest)test(d.model+' exact comparison only, no current price',()=>{
 const id='research/'+d.category+'/'+d.id,r=catalog.records.find(x=>x.id===id);
 assert.ok(r); assert.equal(r.pricing.currentPrice,null); assert.ok(r.evidence.length);
 assert.equal(r.profiles[0].specifications.calculationScope,'comparison_only');
 const other=catalog.records.find(x=>x.id!==id&&x.categories.includes(d.category));
 assert.ok(buildEquipmentComparison(r,other,{category:d.category}).rows.some(x=>x.left.known));
 if(d.category==='amp') assert.deepEqual(r.profiles[0].specifications.publishedPowerRatings,d.publishedPowerRatings);
 if(d.category==='speaker') assert.equal(r.profiles[0].specifications.speakerMinimumImpedanceOhms,d.speakerMinimumImpedanceOhms);
 if(d.category==='cartridge') {assert.equal(r.profiles[0].specifications.outputMv,d.outputMv);assert.deepEqual(r.profiles[0].specifications.recommendedCapacitancePf,d.recommendedCapacitancePf);}
 if(d.category==='subwoofer') assert.equal(r.profiles[0].specifications.mainSpeakerHighPass,null);
});
