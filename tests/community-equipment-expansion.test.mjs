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

test('powered monitor specifications preserve distinct acoustic maximum conditions',()=>{
 for(const [name,peak] of [['ADAM Audio D3V',97],['Edifier MR3',92.5],['Edifier MR4',null],['Edifier MR4.5',98],['Edifier MR5',101],['Kali Audio LP-UNF',103]]){
 const r=by(name),s=r.profiles.find(p=>p.category==='speaker').specifications;
 assert.equal(s.powered,true);assert.equal(s.unitsPerRetailPackage,2);
 assert.equal(s.passiveSpeakerOutputRequired,false);assert.equal(s.manufacturerMaximumSplDb,peak);
 assert.ok(s.physicalInputTypes.length);
 if(peak!==null)assert.ok(s.manufacturerMaximumSplConditions);
 }
 const a=by('ADAM Audio D3V').profiles[0].specifications;
 assert.match(a.manufacturerMaximumSplConditions,/sine bursts/);
 assert.match(a.manufacturerMaximumSplConditions,/3% THD/);
 const k=by('Kali Audio LP-UNF').profiles[0].specifications;
 assert.equal(k.frequencyRangeToleranceDb,3);assert.deepEqual(k.quotedRangeMinus10DbHz,[39,25000]);
});
test('passive speakers preserve exact load qualifiers and amplifier recommendations',()=>{
 for(const [name,nom,min,power] of [['Q Acoustics 3020c',6,3.7,[25,90]],['Wharfedale Diamond 12.1i',null,4,[20,100]],['Wharfedale Diamond 12.2i',null,4,[20,120]]]){
 const r=by(name),s=r.profiles.find(p=>p.category==='speaker').specifications;
 assert.equal(s.powered,false);assert.equal(s.speakerNominalImpedanceOhms,nom);
 assert.equal(s.speakerMinimumImpedanceOhms,min);assert.deepEqual(s.recommendedAmplifierPowerWatts,power);
 assert.equal(s.speakerSensitivityBasis,'2.83 V at 1 m');
 if(nom===null)assert.equal(s.manufacturerNominalLoadDescription,'8 Ω compatible');
 }
});
test('headphone manufacturer voltage and milliwatt sensitivity references stay distinct',()=>{
 const f=by('FiiO JadeAudio JT7').profiles[0].specifications;
 const s=by('Sennheiser HD 599').profiles[0].specifications;
 const h=by('HIFIMAN HE400se').profiles[0].specifications;
 assert.equal(f.nominalImpedanceOhms,18);assert.equal(f.sensitivityDb,92);assert.equal(f.sensitivityBasis,'dB_SPL_per_mW');
 assert.equal(s.nominalImpedanceOhms,50);assert.equal(s.sensitivityDb,106);assert.equal(s.sensitivityBasis,'dB_SPL_per_V');
 assert.equal(h.nominalImpedanceOhms,null);assert.equal(h.sensitivityBasis,null);assert.deepEqual(h.manufacturerImpedanceConflictOhms,[25,32]);
});

test('Yamaha R-S700 preserves full-band continuous vs IHF burst ratings',()=>{
 const p=by('Yamaha R-S700').profiles.find(p=>p.category==='amp');
 assert.deepEqual(p.ratings.filter(r=>r[2]==='continuous').map(r=>r.slice(0,2)),[[100,8],[120,6]]);
 assert.ok(p.ratings.some(r=>r[0]===290&&r[1]===2&&r[2]==='burst'));
 assert.match(p.note,/not an approved speaker load|continuous 2 Ω support/);
});
test('PSB Image B5 impedance and sensitivity retain documented bases',()=>{
 const p=by('PSB Image B5').profiles.find(p=>p.category==='speaker');
 assert.equal(p.values.load,8);assert.equal(p.values.minimum,4);assert.equal(p.values.sensitivity,87);
 assert.equal(p.values.basis,'voltage');assert.equal(p.values.speakerRecommendedAmpMax,150);
 assert.match(p.values.speakerPowerNote,/Neither is a verified continuous speaker damage threshold/);
});
test('WiiM Ultra source is not Amp Ultra and voltage output is not speaker power',()=>{
 const a=by('WiiM Amp Ultra').profiles.find(p=>p.category==='amp').specifications;
 const s=by('WiiM Ultra').profiles.find(p=>p.category==='source').specifications;
 assert.deepEqual(a.publishedPowerRatings.map(p=>[p.wattsPerChannel,p.loadOhms]),[[100,8],[200,4]]);
 assert.ok(a.physicalOutputTypes.includes('speaker_terminals'));
 assert.ok(!s.physicalOutputTypes.includes('speaker_terminals'));
 assert.equal(s.lineOutputVoltageVrms,2.1);assert.equal(s.lineOutputImpedanceOhms,null);
 assert.deepEqual(s.phonoGainDb,{MM:41,MC:59});
});
test('V3 Mono remains single-channel and advertised maximum is not continuous',()=>{
 const s=by('Fosi Audio V3 Mono').profiles.find(p=>p.category==='amp').specifications;
 assert.equal(s.amplifierChannels,1);assert.match(s.powerSupply,/32–48 V/);
 assert.ok(s.publishedPowerRatings.every(p=>p.channelsDriven===1&&p.testConditions.includes('Advertised maximum')));
});


test('ZA3 conflicting stereo ratings stay separate from mono and continuous power',()=>{const s=by('Fosi Audio ZA3').profiles.find(p=>p.category==='amp').specifications;assert.deepEqual(s.publishedPowerRatings.map(r=>[r.wattsPerChannel,r.loadOhms,r.channelsDriven]),[[155,4,2],[180,4,2],[235,4,1]]);assert.match(s.ratingCaveat,/cannot reliably estimate sustained power/);assert.equal(row(compare('Fosi Audio ZA3','WiiM Amp Ultra','amp'),'publishedPowerRatings').directlyComparable,false);});
test('Mani 3 separates fixed MM loading from adjustable MC settings',()=>{const s=by('Schiit Mani 3').profiles.find(p=>p.category==='phono_preamp').specifications;assert.equal(s.inputResistanceOhms,47000);assert.deepEqual(s.inputCapacitancePf,[50]);assert.deepEqual(s.mcResistanceOptionsOhms,[10,50,100]);assert.deepEqual(s.mcInputCapacitancePf,[50,100,150,200]);assert.match(s.loadingNote,/Moving magnet/);});
