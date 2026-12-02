import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vinylRoute,vinylCompareHref} from '../system-builder/vinyl/engine.mjs';
import {vinylCostPlan} from '../system-builder/vinyl/cost-evidence.mjs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const catalog=read('equipment/catalog.generated.json');
for (const reviewed of read('research/reviewed-phono-stages-2026-12-02.json')) {
  test(reviewed.model+' uses the reviewed input and output, with separate loading and price checks',()=>{
    const id='research/phono_preamp/'+reviewed.id;
    const r=catalog.records.find(r=>r.id===id), spec=r.profiles[0].specifications;
    assert.equal(r.model,reviewed.model);
    assert.deepEqual(spec.cartridgeTypes,reviewed.cartridgeTypes);
    assert.equal(spec.inputResistanceOhms,reviewed.inputResistanceOhms);
    assert.deepEqual(spec.gainDb,reviewed.gainDb);
    assert.deepEqual(spec.inputCapacitancePf,reviewed.inputCapacitancePf);
    assert.deepEqual(r.evidence.map(e=>e.url).sort(),reviewed.evidence.map(e=>e.url).sort());
    const q={turntableId:'research/turntable/fluance-rt82',cartridge:'factory',mode:'phono',
      stageId:id,destinationId:'research/speaker/edifier-mr3-studio',input:'line'};
    const route=vinylRoute(catalog,q);
    assert.equal(route.status,'documented_route');
    assert.ok(route.chain.some(part=>part.includes(reviewed.model)));
    assert.ok(route.notes.includes(reviewed.loadingNote));
    assert.equal(vinylRoute(catalog,{...q,cartridge:'unknown'}).status,'conditional');
    assert.equal(vinylRoute(catalog,{...q,input:'phono_mm'}).status,'blocked');
    assert.equal(vinylRoute(catalog,{...q,destinationId:'generic-passive'}).status,'blocked');
    assert.equal(vinylRoute(catalog,{...q,turntableId:'research/turntable/fluance-rt81',mode:'line'}).status,'blocked');
    assert.equal(new URL(vinylCompareHref(catalog,id,'phono_preamp'),'https://example.org').searchParams.get('left'),id);
    const other=catalog.records.find(x=>x.model==='ART DJ PRE II');
    assert.ok(buildEquipmentComparison(r,other,{category:'phono_preamp'}).rows.some(x=>x.key==='cartridgeTypes' && x.left.known));
    for(const region of ['CA','US','AU','GB','EU']) {
      const cost=vinylCostPlan(catalog,q,route,{region,referenceDate:'2026-12-02',budget:1});
      assert.equal(cost.parts.find(x=>x.id===id).amount,null);
      assert.equal(cost.fullTotal,null);
      assert.ok(['not_established','known_parts_exceed_budget'].includes(cost.budgetStatus));
    }
  });
}
