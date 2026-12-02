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
