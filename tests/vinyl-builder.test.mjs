import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vinylRoute,vinylCompareHref} from '../system-builder/vinyl/engine.mjs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const cases=[
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "none",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "documented_route"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "legacy/amp/yamaha-r-s700",
      "input": "phono_mm",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "generic-passive",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "line",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "blocked"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fosi-box-x5",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt82",
      "mode": "phono",
      "stageId": "research/phono_preamp/fluance-pa10",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "unknown"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "unknown",
      "stageId": "none",
      "destinationId": "research/speaker/edifier-mr3-studio",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ],
  [
    {
      "turntableId": "research/turntable/fluance-rt81",
      "mode": "line",
      "stageId": "none",
      "destinationId": "unknown",
      "input": "line",
      "cartridge": "factory"
    },
    "conditional"
  ]
];
for(const [input,status] of cases)test('vinyl route '+JSON.stringify(input),()=>assert.equal(vinylRoute(catalog,input).status,status));
for(const category of ['turntable','phono_preamp','cartridge'])test('vinyl comparison '+category,()=>{const rows=catalog.records.filter(r=>r.categories.includes(category));assert.ok(buildEquipmentComparison(rows[0],rows[1],{category}).rows.some(r=>r.left.known));assert.ok(vinylCompareHref(catalog,rows[0].id,category).includes(encodeURIComponent(rows[0].id)));});

test('cartridge exact-model comparisons preserve load, tracking and output reference',()=>{
  const ids=['at-vm95c','at-vm95e','ortofon-om10'].map(id=>'research/cartridge/'+id);
  const [c,e,o]=ids.map(id=>catalog.records.find(r=>r.id===id));
  for(const r of [c,e,o]){
    assert.ok(r);
    const rows=buildEquipmentComparison(r,r,{category:'cartridge'}).rows;
    const val=k=>rows.find(x=>x.key===k).left.value;
    assert.equal(val('outputMv'),4);
    assert.equal(val('recommendedLoadOhms'),47000);
    assert.equal(val('outputReference'),'1 kHz, 5 cm/s');
    const isOM=r===o;
    assert.deepEqual(val('recommendedCapacitancePf'),isOM?[200,500]:[100,200]);
    assert.deepEqual(val('trackingForceG'),isOM?[1.25,1.75]:[1.8,2.2]);
    assert.equal(val('recommendedTrackingForceG'),isOM?1.5:2);
  }
  assert.equal(c.profiles.find(p=>p.category==='cartridge').specifications.stylusType,'bonded conical');
  assert.equal(e.profiles.find(p=>p.category==='cartridge').specifications.stylusType,'bonded elliptical');
});
