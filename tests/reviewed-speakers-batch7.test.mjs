import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json');
const data=read('research/reviewed-speakers-batch7-2026-12-03.json');
const get=d=>catalog.records.find(r=>r.id==='research/speaker/'+d.id);
for(const d of data)test(d.model+' preserves scope, sources and missing or conditional facts',()=>{
  const r=get(d),s=r.profiles[0].specifications;
  assert.equal(r.pricing.currentPrice,null);
  assert.equal(s.calculationScope,'comparison_only');
  assert.equal(s.powered,d.powered);
  assert.equal(s.speakerMinimumImpedanceOhms,null);
  assert.ok(r.evidence.length);
  const other=catalog.records.find(x=>x.id==='research/speaker/kef-r6-meta');
  const c=buildEquipmentComparison(r,other,{category:'speaker'});
  const row=k=>c.rows.find(x=>x.key===k);
  assert.equal(c.status,'facts_only');
  assert.ok(row('speakerKind').left.known);
  assert.equal(row('speakerMinimumImpedanceOhms').left.known,false);
  assert.ok(c.notes.some(n=>n.includes(d.note)));
  assert.ok(c.notes.some(n=>n.includes('safe or suitable pairing')));
  if(!d.powered){
    const sensitivity=row('speakerSensitivityDb');
    assert.equal(sensitivity.left.known,d.speakerSensitivityDb!=null);
    if(d.speakerSensitivityDb!=null)assert.equal(sensitivity.left.value,d.speakerSensitivityDb);
    if(d.speakerSensitivityBasis!=='2.83_V_at_1_m')assert.equal(sensitivity.directlyComparable,false);
  }else{
    assert.equal(s.passiveSpeakerOutputRequired,false);
    assert.deepEqual(s.physicalInputTypes,d.physicalInputTypes);
    assert.equal(s.mainSpeakerHighPass??null,null);
    assert.equal(s.manufacturerMaximumSplDb??null,null);
    if(d.id==='sonos-era-100')assert.deepEqual(s.physicalInputTypes,['bluetooth_stream']);
    if(d.id==='kanto-yu2')assert.equal(s.frequencyRangeToleranceDb,6);
  }
  console.log(JSON.stringify([d.model,row('speakerKind').left.display,row('speakerMinimumImpedanceOhms').left.display]));
});
