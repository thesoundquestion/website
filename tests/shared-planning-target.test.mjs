import test from 'node:test';
import assert from 'node:assert/strict';
import {listeningTarget} from '../system-builder/listening-target.mjs';
import {checkerHandoffLink} from '../system-builder/checker-handoff.mjs';
import {recommendationHeadroom} from '../system-builder/recommendation-headroom.mjs';
for(const [level,averageDb,peakDb,words] of [['quiet',65,80,/background/],['moderate',80,95,/everyday/],['high',85,95,/struggle/]]){
 test('Six-foot Edifier advice and passive handoff share '+level+' targets',()=>{
  const request={level,distanceFt:6};
  const result=recommendationHeadroom({poweredHeadroomModel:'Edifier R1700BTs'},request);
  assert.match(result.summary,words);
  assert.equal(result.metrics.peakMarginDb,null);
  assert.deepEqual(result.target,{distanceFt:6,averageDb,peakDb});
  const url=new URL(checkerHandoffLink({architecture:'passive_separates'},request),'https://example.org');
  assert.equal(+url.searchParams.get('peak'),peakDb);
  assert.equal(+url.searchParams.get('average'),averageDb);
 });
}
test('A dynamic recording can use a larger explicit gap',()=>{
 assert.equal(listeningTarget({averageDb:72,peakDb:94}).gap,22);
 assert.equal(listeningTarget({level:'high',averageDb:85,peakDb:70}).gap,10);
});
