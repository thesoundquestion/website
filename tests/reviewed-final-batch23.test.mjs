import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const catalog=read('equipment/catalog.generated.json'),data=read('research/reviewed-final-batch23-2026-12-03.json');
for(const d of data)test(d.model+' facts only with explicit limits',()=>{
 const id='research/'+d.category+'/'+d.id,r=catalog.records.find(x=>x.id===id);assert.ok(r);assert.equal(r.pricing.currentPrice,null);assert.ok(r.evidence.length);
 const s=r.profiles.find(p=>p.specifications?.calculationScope==='comparison_only').specifications;
 const other=catalog.records.find(x=>x.id!==id&&x.categories.includes(d.category));
 assert.ok(other);const c=buildEquipmentComparison(r,other,{category:d.category});assert.equal(c.status,'facts_only');assert.ok(c.notes.some(n=>n.includes(d.note)));assert.ok(c.rows.some(x=>x.left.known));
 for(const k of ['physicalInputTypes','physicalOutputTypes','speakerMinimumImpedanceOhms','speakerSensitivityDb','speakerSensitivityBasis','powered','mainSpeakerHighPass','lineOutputVoltageStatement'])if(Object.hasOwn(d,k))assert.deepEqual(s[k]??null,d[k]??null,k);
 if(d.category==='speaker'||d.category==='subwoofer')assert.equal(s.manufacturerMaximumSplDb??null,null);
 if(d.category==='source')assert.equal(s.lineOutputVoltageVrms??null,null);
 if(d.category==='headphone'){assert.equal(s.sensitivityDb??null,null);assert.equal(c.rows.find(x=>x.key==='sensitivityDb').left.known,false);}
 if(d.category==='amp'){assert.deepEqual(s.publishedPowerRatings,d.publishedPowerRatings);const pw=c.rows.find(x=>x.key==='publishedPowerRatings');if(pw)assert.equal(pw.directlyComparable,false);}
 if(d.category==='source')assert.ok(!r.categories.includes('amp'));
 if(d.category==='mixer_recorder'){assert.equal(s.micPreampCount,8);assert.equal(s.computerRecordingInputs,12);assert.equal(s.standaloneRecordTracks,12);assert.equal(c.rows.find(x=>x.key==='micPreampCount').left.value,8);assert.ok(c.notes.some(n=>n.includes('Comparison only')));}
 if(d.category==='turntable')assert.equal(s.builtInPhonoStage,false);
 if(d.category==='headphone_amplifier'){assert.equal(s.hasBuiltInDac,false);assert.deepEqual(s.ratedOutputMilliwatts,[]);}
 console.log(JSON.stringify({model:d.model,rows:c.rows.map(x=>({label:x.label,left:x.left.display,caution:x.caution})),notes:c.notes}));
});
