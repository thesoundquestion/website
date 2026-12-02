import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const catalog=read('equipment/catalog.generated.json'),ledger=read('equipment/entry-review-ledger.json');
const by=name=>catalog.records.find(r=>r.model===name);
const compare=(a,b,category)=>buildEquipmentComparison(by(a),by(b),{category});
const row=(r,key)=>r.rows.find(x=>x.key===key);
const additions=["WiiM Amp Pro","WiiM Amp Ultra","WiiM Vibelink Amp","Fosi Audio V3 Mono","Fosi Audio ZA3","3e Audio A5","3e Audio A7","3e Audio A7 Mono","WiiM Ultra","Q Acoustics 3020c","Wharfedale Diamond 12.1i","Wharfedale Diamond 12.2i","Sennheiser HD 599","HIFIMAN HE400se","FiiO JadeAudio JT7","RSL Speedwoofer 10S MKII","Schiit Mani 3","Pro-Ject Debut EVO 2"];
test('all 18 exact new models exist once, sourced and explicitly reviewed or research-only',()=>{for(const name of additions){assert.equal(catalog.records.filter(r=>r.model===name).length,1);const r=by(name);assert.ok(r.evidence.length);const review=ledger.records[r.id];const approved=read('equipment/certification/reviews.json').approved[r.id];if(approved){assert.equal(review.releaseDecision,'accepted_with_unknowns');assert.equal(review.checks.outputAndRegression,'verified');assert.ok(review.reviewScope);assert.ok(review.unknowns.length);assert.equal(approved.checks.recommendation_safety,'pass');}else{assert.equal(review.releaseDecision,'research_only');assert.equal(review.checks.outputAndRegression,'unknown');}}});
test('Vibelink input path ratings are separate and not directly comparable',()=>{const p=row(compare('WiiM Vibelink Amp','WiiM Amp Ultra','amp'),'publishedPowerRatings');assert.equal(p.left.value.length,4);assert.equal(p.right.value.length,2);assert.equal(p.directlyComparable,false);assert.ok(p.left.value.some(x=>x.wattsPerChannel===60&&x.loadOhms===8&&x.testConditions.includes('RCA')));});
test('A7 Mono is not A7 stereo',()=>assert.equal(row(compare('3e Audio A7','3e Audio A7 Mono','amp'),'amplifierChannels').right.value,1));
test('WiiM Ultra source has distinct line and phono ratings',()=>{const r=compare('WiiM Ultra','WiiM Pro Plus (RCA)','source');assert.equal(row(r,'lineOutputVoltageVrms').left.value,2.1);assert.equal(row(r,'phonoGainDb').left.value.MC,59);});
test('HE400se impedance conflict remains unknown',()=>{const r=compare('HIFIMAN HE400se','Sennheiser HD 599','headphone');assert.equal(row(r,'nominalImpedanceOhms').left.known,false);assert.deepEqual(row(r,'manufacturerImpedanceConflictOhms').left.value,[25,32]);});
test('speaker minimum load is not nominal compatibility',()=>{const r=compare('Q Acoustics 3020c','Wharfedale Diamond 12.1i','speaker');assert.equal(row(r,'speakerMinimumImpedanceOhms').left.value,3.7);assert.equal(row(r,'speakerNominalImpedanceOhms').right.known,false);});
test('subwoofer electrical power is not output, pass-through is not high-pass',()=>{const r=compare('RSL Speedwoofer 10S MKII','RSL Speedwoofer 10S MKII','subwoofer');assert.equal(row(r,'mainSpeakerHighPass').left.known,false);assert.equal(row(r,'internalAmplificationWatts').directlyComparable,false);});

test('first three scoped approvals retain unknowns and no universal fit claim',()=>{const reviews=read('equipment/certification/reviews.json');for(const id of ["research/turntable/fluance-rt82","research/phono_preamp/fluance-pa10","research/subwoofer/rsl-speedwoofer-10s-mkii"]){assert.equal(ledger.records[id].releaseDecision,'accepted_with_unknowns');assert.equal(ledger.records[id].checks.loadsAndSafety,'unknown');assert.ok(reviews.approved[id].decisionNote.includes('evaluated conditional routes only'));}});

test('3e exact model 1% THD+N power columns are not interchangeable',()=>{
 for(const [name,channels,expected] of [['3e Audio A5',2,[[150,4],[80,8]]],['3e Audio A7',2,[[250,4],[140,8]]],['3e Audio A7 Mono',1,[[480,2],[260,4],[150,8]]]]){
 const r=by(name),s=r.profiles.find(p=>p.category==='amp').specifications;
 assert.equal(s.amplifierChannels,channels);
 assert.deepEqual(s.publishedPowerRatings.map(p=>[p.wattsPerChannel,p.loadOhms]),expected);
 assert.ok(s.publishedPowerRatings.every(p=>p.channelsDriven===channels&&p.testConditions.includes('1% THD+N')));
 assert.deepEqual(s.manufacturerSpeakerLoadRangeOhms,[2,16]);
 assert.ok(s.physicalOutputTypes.includes('bridged_speaker_terminals'));
 }
});
test('WiiM Amp Pro rating duration and input/output direction remain bounded',()=>{
 const s=by('WiiM Amp Pro').profiles.find(p=>p.category==='amp').specifications;
 assert.deepEqual(s.publishedPowerRatings.map(p=>[p.wattsPerChannel,p.loadOhms]),[[60,8],[120,4]]);
 assert.ok(s.publishedPowerRatings.every(p=>p.channelsDriven===null&&p.testConditions.includes('duration/bandwidth not stated')));
 assert.ok(s.physicalOutputTypes.includes('usb_audio_out'));
 assert.ok(!s.physicalInputTypes.includes('usb_audio'));
});
test('Vibelink separates all four rated outputs and has no documented sub or phono',()=>{
 const s=by('WiiM Vibelink Amp').profiles.find(p=>p.category==='amp').specifications;
 assert.deepEqual(s.publishedPowerRatings.map(p=>[p.wattsPerChannel,p.loadOhms]),[[100,8],[200,4],[60,8],[120,4]]);
 assert.ok(s.publishedPowerRatings.every(p=>p.channelsDriven===2&&p.testConditions.includes('20 Hz–20 kHz, 1% THD')));
 assert.deepEqual(s.physicalOutputTypes,['speaker_terminals']);
 assert.ok(s.physicalInputTypes.every(p=>!p.includes('phono')));
});
