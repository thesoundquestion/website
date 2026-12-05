import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'),data=read('research/reviewed-microphones-batch8-2026-12-03.json');
const get=d=>catalog.records.find(r=>r.id==='research/microphone/'+d.id);
for(const d of data)test(d.model+' exact microphone comparison without setup approval',()=>{
 const r=get(d),s=r.profiles[0].specifications;
 assert.equal(r.pricing.currentPrice,null);
 assert.equal(s.calculationScope,'comparison_only');
 assert.equal(r.facts.requires48v,undefined);
 assert.deepEqual(s.outputs,['xlr_3pin']);
 assert.ok(r.evidence.length);
 const c=buildEquipmentComparison(r,get(data.find(x=>x.id!==d.id)),{category:'microphone'});
 const row=k=>c.rows.find(x=>x.key===k);
 assert.equal(c.status,'facts_only');
 assert.ok(c.notes.some(n=>n.includes(d.note)));
 assert.ok(row('outputConnections').left.known);
 assert.equal(row('pattern').left.value,d.pattern);
 assert.equal(row('requires48v').left.value,d.requires48v);
 assert.equal(row('sensitivityDbvPa').left.value,d.sensitivityDbvPa??null);
 assert.equal(row('maxSplDb').directlyComparable,false);
 if(d.maxSplConditions)assert.equal(row('maxSplConditions').left.value,d.maxSplConditions);
 if(d.id==='rode-nt1-a'){
   assert.equal(row('requires48v').left.known,false);
   assert.match(row('powerMethod').left.value,/Phantom power required/);
 }
 console.log(JSON.stringify([d.model,row('requires48v').left.display,row('maxSplConditions').left.display]));
});
