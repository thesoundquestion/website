import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vinylRoute,vinylCompareHref} from '../system-builder/vinyl/engine.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'), manifest=read('research/reviewed-reference-decks-2026-12-02.json');
for(const d of manifest)test(d.model+' scoped admission and exact connection',()=>{
 const id='research/turntable/'+d.id,r=catalog.records.find(x=>x.id===id);
 assert.ok(r);assert.equal(r.pricing.currentPrice,null);assert.ok(vinylCompareHref(catalog,id,'turntable').includes(encodeURIComponent(id)));
 const q={turntableId:id,cartridge:'factory',mode:'phono',stageId:'research/phono_preamp/cambridge-audio-alva-solo',destinationId:'research/speaker/kanto-ora4',input:'line'};
 assert.equal(vinylRoute(catalog,q).status,(d.route||['rega-planar-1','rega-planar-2'].includes(d.id))?'documented_route':'conditional');
 if(!d.route&&!['rega-planar-1','rega-planar-2'].includes(d.id))return;
 assert.equal(vinylRoute(catalog,{...q,stageId:'none'}).status,'blocked');
 assert.equal(vinylRoute(catalog,{...q,cartridge:'unknown'}).status,'conditional');
 assert.equal(vinylRoute(catalog,{...q,mode:'line'}).status,'blocked');
 if(d.outputModes.includes('line'))assert.equal(vinylRoute(catalog,{...q,mode:'line',stageId:'none'}).status,'documented_route');
});

