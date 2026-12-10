import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const client=read('assets/abx-lab.js'),worker=read('workers/abx/index.mjs');
const window={};
runInNewContext(read('assets/abx-equipment.js'),{window});
const trials=JSON.parse(JSON.stringify(window.TSQEquipmentTrials));
test('equipment registry is exactly the private, versioned shortlist with pinned sources',()=>{
 const ids=JSON.parse(read('docs/abx-first-release-shortlist.json')).groups.flatMap(g=>g.comparisons.map(c=>c.candidateId));
 const inventory=JSON.parse(read('docs/abx-expansion-candidates.json')).candidates;
 assert.equal(new Set(ids).size,21);
 assert.deepEqual(trials.map(t=>t.id),ids);
 for(const t of trials){
  const p=inventory.find(x=>x.id===t.id);
  assert.equal(t.publicScoring,false);
  assert.deepEqual(t.modes,['training','challenge','advanced']);
  assert.deepEqual([t.a,t.b],[p.a.path,p.b.path]);
  assert.notEqual(t.a,t.b);
  assert.deepEqual(t.gains,[p.a.playbackGain,p.b.playbackGain]);
  assert.deepEqual(t.options,[p.a.option,p.b.option]);
  assert.equal(t.lessonUrl,p.lessonUrl);
  assert.equal(t.policy,p.policy);
  assert.ok(!['start','room','transparency'].includes(t.experiment));
  assert.ok(!worker.includes(t.id));
 }
});
test('public eligibility matches the entire Worker allowlist by version and mode',()=>{
 const allowed=runInNewContext('('+client.match(/const publicModes=([\s\S]*?);/)[1]+')');
 const validated=runInNewContext(worker.match(/const VALIDATED=new Map\(([\s\S]*?)\);/)[1]);
 assert.equal(validated.length,4);
 assert.deepEqual(Object.entries(allowed).sort(),Array.from(validated,([id,modes])=>{
  assert.equal(modes.length,1);return [id,modes[0]];
 }).sort());
});
