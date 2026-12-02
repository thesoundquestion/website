import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vinylRoute} from '../system-builder/vinyl/engine.mjs';
import {evaluateSubwooferConnection} from '../system-check/subwoofer/engine.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url)));
for (const name of ['edifier-r1700bts','edifier-r1280dbs','edifier-r1280ts','kanto-ora4']) {
  test('RT85 factory MM through a separate phono stage to '+name,()=>{
    const q={turntableId:'research/turntable/fluance-rt85',cartridge:'factory',mode:'phono',
      stageId:'research/phono_preamp/cambridge-audio-alva-solo',destinationId:'research/speaker/'+name,input:'line'};
    const speaker=catalog.records.find(r=>r.id===q.destinationId);
    assert.ok(speaker.connections.inputs.some(port=>port.type==='rca_stereo_line_in'));
    assert.equal(vinylRoute(catalog,q).status,'documented_route');
    assert.equal(vinylRoute(catalog,{...q,stageId:'none'}).status,'blocked');
    assert.equal(vinylRoute(catalog,{...q,mode:'line'}).status,'blocked');
    assert.equal(vinylRoute(catalog,{...q,cartridge:'unknown'}).status,'conditional');
  });
}
test('ORA4 and original ORA retain different physical crossover settings',()=>{
  for (const [model,freq] of [['Kanto ORA4',80],['Kanto ORA',100]]) {
    const result=evaluateSubwooferConnection({sourceModel:model,subModel:'Edifier T5'});
    assert.equal(result.compatible,true);
    assert.equal(result.cable,'Single RCA male-to-male subwoofer lead');
    assert.match(result.mains,new RegExp(freq+' Hz'));
    assert.equal(result.highPassVerified,true);
    assert.equal(evaluateSubwooferConnection({sourceModel:model,subModel:'Unknown'}).compatible,false);
  }
});
