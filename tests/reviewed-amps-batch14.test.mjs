import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'),data=read('research/reviewed-amps-batch14-2026-12-03.json');
for(const d of data)test(d.model+' comparison only',()=>{
 const r=catalog.records.find(x=>x.id==='research/amp/'+d.id);assert.ok(r);assert.equal(r.pricing.currentPrice,null);assert.ok(r.evidence.length);
 const s=r.profiles.find(p=>p.specifications?.calculationScope==='comparison_only').specifications;
 assert.deepEqual(s.publishedPowerRatings,d.publishedPowerRatings);
 for(const k of ['physicalInputTypes','physicalOutputTypes','manufacturerSpeakerLoadRangeOhms'])assert.deepEqual(s[k]??null,d[k]??null);
 const other=catalog.records.find(x=>x.id==='research/amp/'+data.find(x=>x.id!==d.id).id);
 const c=buildEquipmentComparison(r,other,{category:'amp'});
 assert.equal(c.status,'facts_only');assert.ok(c.rows.some(x=>x.left.known));assert.ok(c.notes.some(n=>n.includes(d.note)));
 console.log(JSON.stringify({model:d.model,rows:c.rows.map(x=>({label:x.label,left:x.left.display,caution:x.caution})),notes:c.notes}));
});
