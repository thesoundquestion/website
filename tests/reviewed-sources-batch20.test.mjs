import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'),data=read('research/reviewed-sources-batch20-2026-12-03.json');
for(const d of data)test(d.model+' source facts only',()=>{
 const id='research/source/'+d.id,r=catalog.records.find(x=>x.id===id);assert.ok(r);assert.equal(r.pricing.currentPrice,null);assert.ok(r.evidence.length);
 const s=r.profiles.find(p=>p.specifications?.calculationScope==='comparison_only').specifications;
 assert.equal(s.sourceKind,d.sourceKind);assert.deepEqual(s.physicalOutputTypes,d.physicalOutputTypes);assert.equal(s.lineOutputVoltageVrms??null,null);
 assert.ok(!r.categories.includes('amp'));
 const other=catalog.records.find(x=>x.id!==id&&x.categories.includes('source'));
 const c=buildEquipmentComparison(r,other,{category:'source'});assert.equal(c.status,'facts_only');assert.ok(c.notes.some(n=>n.includes(d.note)));assert.ok(c.rows.some(x=>x.left.known));
 for(const k of ['distortionStatement','headphoneOutputPowerRating','frequencyResponseToleranceDb'])if(Object.hasOwn(d,k))assert.equal(c.rows.find(x=>x.key===k).left.value,d[k]);
 console.log(JSON.stringify({model:d.model,rows:c.rows.map(x=>({label:x.label,left:x.left.display,caution:x.caution})),notes:c.notes}));
});
