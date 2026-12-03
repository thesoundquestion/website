import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'),data=read('research/reviewed-headphones-batch11-2026-12-03.json');
const get=d=>catalog.records.find(r=>r.id==='research/headphone/'+d.id);
for(const d of data)test(d.model+' comparison only',()=>{
 const r=get(d);assert.ok(r);
 const s=r.profiles.find(p=>p.specifications?.calculationScope==='comparison_only').specifications;
 assert.equal(r.pricing.currentPrice,null);
 for(const k of ['nominalImpedanceOhms','sensitivityDb','sensitivityBasis','sensitivityConditions','headphoneKind'])assert.equal(s[k]??null,d[k]??null);
 assert.ok(r.evidence.length);
 const other=catalog.records.find(x=>x.id==='research/headphone/letshuoer-s12');
 const c=buildEquipmentComparison(r,other,{category:'headphone'});
 assert.equal(c.status,'facts_only');
 assert.ok(c.notes.some(n=>n.includes(d.note)));
 assert.equal(c.rows.find(x=>x.key==='sensitivityDb').directlyComparable,false);
 const imp=c.rows.find(x=>x.key==='nominalImpedanceOhms').left;
 if(d.nominalImpedanceOhms===null)assert.equal(imp.known,false);else assert.equal(imp.value,d.nominalImpedanceOhms);
 if(d.sensitivityDb===null){assert.equal(c.rows.find(x=>x.key==='sensitivityDb').left.known,false);assert.equal(c.rows.find(x=>x.key==='manufacturerSensitivityStatement').left.value,d.manufacturerSensitivityStatement);}
 console.log(JSON.stringify({model:d.model,rows:c.rows.map(x=>({label:x.label,left:x.left.display,caution:x.caution})),notes:c.notes}));
});
