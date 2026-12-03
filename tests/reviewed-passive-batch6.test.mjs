import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json');
const data=read('research/reviewed-passive-batch6-2026-12-03.json');
const get=d=>catalog.records.find(r=>r.id==='research/speaker/'+d.id);
for (const d of data) test(d.model+' shows sourced comparison facts and preserves unknowns',()=>{
  const r=get(d), s=r.profiles[0].specifications;
  assert.equal(r.pricing.currentPrice,null);
  assert.equal(s.calculationScope,'comparison_only');
  assert.equal(s.powered,false);
  assert.equal(s.speakerMinimumImpedanceOhms,d.speakerMinimumImpedanceOhms);
  assert.ok(r.evidence.length);
  const other=get(data.find(x=>x.id!==d.id && x.speakerMinimumImpedanceOhms!=null));
  const c=buildEquipmentComparison(r,other,{category:'speaker'});
  assert.equal(c.status,'facts_only');
  const row=k=>c.rows.find(x=>x.key===k);
  assert.ok(row('speakerKind').left.known);
  assert.equal(row('speakerMinimumImpedanceOhms').left.known,d.speakerMinimumImpedanceOhms!=null);
  if(d.speakerSensitivityDb){
    assert.equal(s.speakerSensitivityBasis,'2.83_V_at_1_m');
    assert.equal(row('speakerSensitivityDb').left.value,d.speakerSensitivityDb);
  }else{
    assert.equal(row('speakerSensitivityDb').left.known,false);
    assert.equal(row('speakerSensitivityDb').directlyComparable,false);
    assert.equal(s.crossoverHz??null,null);
    assert.equal(s.responseMinus3DbHz??null,null);
  }
  assert.ok(c.notes.some(n=>n.includes('safe or suitable pairing')));
  console.log(JSON.stringify([d.model,row('speakerMinimumImpedanceOhms').left.display,row('speakerSensitivityDb').left.display,c.notes.filter(n=>n.includes(d.model))]));
});
