import test from 'node:test';
import assert from 'node:assert/strict';
import {explainSimpleSystem} from '../system-builder/simple-system-summary.mjs';
import {explainBeginnerOption} from '../system-builder/beginner-output.mjs';
import {vinylRoute} from '../system-builder/vinyl/engine.mjs';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));

test('missing price is not a claim of affordability or unaffordability',()=>{
 const x=explainSimpleSystem({title:'Example',architecture:'passive_separates',parts:[]},{budget:500});
 assert.match(x.priceCaution,/local total is unconfirmed, so we cannot establish budget fit/);
 assert.equal(x.subtotal,null);
});
test('missing amplifier match does not imply a confirmed safe speaker load',()=>{
 const x=explainBeginnerOption({architecture:'passive_separates',parts:[]},{});
 assert.match(x.matchingEvidence,/not confirmed.*safely drive/);
 assert.equal(x.priority,'conditional');
});
test('vinyl guidance retains a firm prohibition on double phono processing',()=>{
 const x=vinylRoute(catalog,{turntableId:'research/turntable/at-lp120xusb',cartridge:'factory',mode:'line',stageId:'research/phono_preamp/art-dj-pre-ii',destinationId:'legacy/amp/yamaha-r-s700',input:'line'});
 assert.equal(x.status,'blocked');
 assert.match(x.message,/Do not connect|Do not send/);
});
