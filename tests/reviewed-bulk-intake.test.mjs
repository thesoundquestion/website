import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {buildCreatingSystem} from '../system-builder/creating/build-recommendations.mjs';
import {assessRecordingChain} from '../equipment/recording-chain-check.mjs';
import {vinylRoute,vinylCompareHref} from '../system-builder/vinyl/engine.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'), manifest=read('research/reviewed-bulk-intake-2026-12-02.json');
for(const d of manifest)test(d.model+' source-backed scoped admission',()=>{
 const id='research/'+d.category+'/'+d.id,r=catalog.records.find(x=>x.id===id);
 assert.ok(r);assert.equal(r.pricing.currentPrice,null);assert.ok(r.evidence.length);
 const other=catalog.records.find(x=>x.id!==id&&x.categories.includes(d.category));
 assert.ok(buildEquipmentComparison(r,other,{category:d.category}).rows.some(x=>x.left.known));
 if(d.category==='turntable'){
  assert.equal(r.profiles[0].specifications.calculationScope,'comparison_only');
  assert.ok(vinylCompareHref(catalog,id,'turntable').includes(encodeURIComponent(id)));
  assert.equal(vinylRoute(catalog,{turntableId:id,cartridge:'factory',mode:'phono',destinationId:'research/speaker/kanto-ora4',input:'line'}).status,'conditional');
 }else{
  const mic=catalog.records.find(x=>x.categories.includes('microphone')).id;
  assert.equal(r.facts.micPreampCount.value,d.micPreampCount);
  const run=n=>assessRecordingChain(catalog,{captureDeviceId:id,microphoneIds:Array(n).fill(mic),independentTracks:true});
  assert.equal(run(d.micPreampCount).checks.find(x=>x.code==='microphone_preamps').status,'documented_capacity');
  assert.equal(run(d.micPreampCount+1).checks.find(x=>x.code==='microphone_preamps').status,'known_limit');
 }
});


test('scoped interfaces are selectable for owned gear but excluded from automatic shopping examples',()=>{
 const ids=new Set(manifest.filter(x=>x.category==='audio_interface').map(x=>'research/audio_interface/'+x.id));
 for(const mode of ['vocal','podcast','stream','band','drums']){
  const stage=buildCreatingSystem(catalog,{mode,microphoneCount:2,independentTracks:true}).stages.find(x=>x.key==='capture');
  assert.ok(!ids.has(stage?.pick?.id));assert.ok((stage?.alternatives||[]).every(x=>!ids.has(x.id)));
 }
 const id='research/audio_interface/motu-m4';
 const stage=buildCreatingSystem(catalog,{mode:'podcast',microphoneCount:2,independentTracks:true,owned:{capture:id}}).stages.find(x=>x.key==='capture');
 assert.equal(stage.pick.id,id);assert.equal(stage.need,'reuse');
});
