import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCreatingProposal} from '../system-builder/creating/build-recommendations.mjs';
import {allocateRecordingInputs} from '../system-builder/creating/input-allocation.mjs';
import {describeCreatingStages} from '../system-builder/creating/stage-accounting.mjs';
const catalog=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const byName=name=>catalog.records.find(r=>r.model===name);
const id=name=>byName(name).id;
const stage=(plan,key)=>plan.stages.find(s=>s.key===key);
const chosen=name=>({state:'retained',id:id(name)});
const make=(opts={})=>buildCreatingProposal(catalog,{mode:'vocal',microphoneCount:1,recordingHost:'computer',recordingHostName:'Laptop',connectionPlan:{accounting:'identity',path:'direct',listeners:1,hostOwned:true},...opts});
const text=(p,key)=>stage(p,key).checks.join(' ');
const steps=p=>p.setupGuide.steps.join(' ');
test('XLR vocal shows exact output and separate phantom requirement',()=>{
 const p=make({roleChoices:{mic:chosen('Audio-Technica AT2020 (XLR)'),capture:chosen('M-Audio M-Track Duo')}});
 assert.match(text(p,'mic'),/xlr 3pin/);assert.match(text(p,'mic'),/Requires 48 V phantom power/);
 assert.match(text(p,'power'),/Audio-Technica AT2020.*Requires 48 V/);assert.match(text(p,'power'),/M-Audio M-Track Duo.*Confirm the required power supply/);assert.match(text(p,'power'),/Laptop.*charging or mains power/);
 assert.equal(describeCreatingStages(p).find(x=>x.role==='power').state,'check');
});
test('USB vocal does not inherit phantom requirement or separate interface',()=>{
 const p=make({roleChoices:{mic:chosen('Elgato Wave:3 MK.2')}});
 assert.equal(p.settings.route,'usb');assert.equal(stage(p,'capture').need,'included');assert.equal(stage(p,'mic_cables'),undefined);assert.match(text(p,'mic'),/USB data connection, power/);assert.doesNotMatch(text(p,'mic'),/Requires 48 V/);assert.match(text(p,'power'),/Elgato Wave:3 MK.2.*USB power/);
});
test('Explicit USB-only mic in XLR setup is retained but unresolved',()=>{
 const p=make({micConnection:'xlr',roleChoices:{mic:chosen('Elgato Wave:3 MK.2'),capture:chosen('M-Audio M-Track Duo')}});
 assert.equal(stage(p,'mic').pick.id,id('Elgato Wave:3 MK.2'));assert.equal(p.proposal.documented,false);assert.match(text(p,'mic'),/does not have a documented XLR output/);
});
test('Unlisted vocal microphone does not acquire guessed connector or power',()=>{
 const p=make({roleChoices:{mic:{state:'retained',name:'My vintage mic'}}});assert.equal(p.proposal.documented,false);assert.match(text(p,'mic'),/unknown/);assert.match(text(p,'power'),/My vintage mic.*requirement unknown/);
});
test('Songwriter input guide retains named sources and distinct physical inputs',()=>{
 const p=make({mode:'songwriter',independentTracks:true,roleChoices:{mic:chosen('Shure SM58'),capture:chosen('M-Audio M-Track Duo')},directSources:[{type:'hiz',name:'My guitar',owned:true}]});
 assert.match(steps(p),/Shure SM58 → physical input [12] \(mic\)/);assert.match(steps(p),/My guitar → physical input [12] \(hiz\)/);assert.match(steps(p),/each named source reaches its own recording track/);assert.match(text(p,'power'),/My guitar.*battery or power supply/);
});
test('mixed acoustic drums use actual source power requirements and named input positions',()=>{
 const p=make({mode:'drums',microphoneCount:2,independentTracks:true,roleChoices:{mic:{state:'missing'},capture:chosen('M-Audio M-Track Duo')},individualSources:[{position:'Snare',id:id('Shure SM57'),owned:true},{position:'Overhead',id:id('Audio-Technica AT2020 (XLR)')}]});
 assert.match(text(p,'mic_1'),/not required/);assert.match(text(p,'mic_2'),/Requires 48 V/);assert.match(steps(p),/Snare — Shure SM57 → physical input/);assert.match(steps(p),/Overhead — Audio-Technica AT2020 \(XLR\) → physical input/);assert.match(text(p,'power'),/Overhead — Audio-Technica AT2020 \(XLR\): Requires 48 V/);assert.equal(p.proposal.documented,true);
});
test('short individual source list retains every requested microphone slot',()=>{
 const p=make({mode:'drums',microphoneCount:3,individualSources:[{position:'Kick',id:id('Shure SM57')}]});assert.equal(p.stages.filter(s=>/^mic_\d+$/.test(s.key)).length,3);assert.equal(stage(p,'mic_3').selectionState,'missing');assert.equal(p.proposal.documented,false);assert.match(steps(p),/planned input roles only/);
});
test('unknown phantom needs remain unknown per model',()=>{
 const p=make({mode:'drums',microphoneCount:2,individualSources:[{id:id('Shure SM57')},{id:id('Audio-Technica AT4040')}]});assert.match(text(p,'mic_2'),/48 V phantom power requirement is unknown/);
});
test('electronic drum stereo route requires two line inputs and no microphone power',()=>{
 const p=make({mode:'drums',microphoneCount:0,independentTracks:true,roleChoices:{capture:chosen('M-Audio M-Track Duo')},directSources:[{name:'Drum module',type:'stereo'}]});assert.match(steps(p),/Drum module left → physical input/);assert.match(steps(p),/Drum module right → physical input/);assert.equal(stage(p,'mic_cables'),undefined);assert.equal(stage(p,'stands'),undefined);assert.doesNotMatch(text(p,'power'),/phantom/);
});
test('documented allocation label changes never add channels or alter capacity checks',()=>{
 const r=byName('M-Audio M-Track Solo');const a=allocateRecordingInputs(r,1,[{type:'hiz',name:'Guitar'}],true,['Voice']);assert.equal(a.status,'documented');assert.equal(new Set(a.assignments.map(x=>x.channel)).size,2);assert.ok(a.assignments.some(x=>x.label==='Voice'));assert.equal(allocateRecordingInputs(r,2,[{type:'hiz',name:'Guitar'}],true,['Voice','Overhead']).status,'limit');
});
test('live multiple microphone selection does not invent a recording guide',()=>{
 const p=make({mode:'live',microphoneCount:2,individualSources:[{id:id('Shure SM58')},{id:id('Shure SM57')}]});assert.equal(p.setupGuide,null);assert.ok(stage(p,'mic_1'));assert.ok(stage(p,'pa'));
});
test('podcast direct monitoring retains exact Duo guidance for individual sources without promising independent mixes',()=>{
 const opts={mode:'podcast',microphoneCount:2,independentTracks:true,roleChoices:{capture:chosen('M-Audio M-Track Duo')},individualSources:[{position:'Host',id:id('Shure SM58')},{position:'Guest',id:id('Shure SM57')}]};
 const p=make({...opts,connectionPlan:{accounting:'identity',path:'direct',listeners:2,mix:'shared'}});
 assert.match(steps(p),/Host — Shure SM58 → physical input/);assert.match(steps(p),/Guest — Shure SM57 → physical input/);
 assert.match(p.setupGuide.monitoring.join(' '),/Direct Mono.*Direct Stereo.*Neither setting creates separate listener mixes/);assert.ok(stage(p,'distribution'));
 const separate=make({...opts,connectionPlan:{accounting:'identity',path:'direct',listeners:2,mix:'independent'}});assert.ok(stage(separate,'independent_monitor_mixes'));assert.equal(stage(separate,'distribution'),undefined);
 const software=make({...opts,connectionPlan:{accounting:'identity',path:'software',listeners:2,mix:'shared'}});assert.doesNotMatch(software.setupGuide.monitoring.join(' '),/Direct Mono/);
});
test('band mixed microphones, Hi-Z and line inputs require four distinct physical channels',()=>{
 const opts={mode:'band',microphoneCount:2,independentTracks:true,individualSources:[{position:'Vocal',id:id('Shure SM58')},{position:'Room',id:id('Shure SM57')}],directSources:[{name:'Bass',type:'hiz'},{name:'Keys',type:'line'}]};
 const p=make({...opts,roleChoices:{capture:chosen('Behringer U-PHORIA UMC404HD')}});
 assert.equal(p.proposal.documented,true);for(const name of ['Vocal — Shure SM58','Room — Shure SM57','Bass','Keys'])assert.ok(steps(p).includes(name+' → physical input'));
 const channels=[...steps(p).matchAll(/physical input (\d+)/g)].map(x=>x[1]);assert.equal(new Set(channels).size,4);
 const short=make({...opts,roleChoices:{capture:chosen('M-Audio M-Track Duo')}});assert.equal(short.proposal.documented,false);assert.equal(stage(short,'capture').pick.id,id('M-Audio M-Track Duo'));assert.doesNotMatch(steps(short),/→ physical input/);
});
test('vocal recorder change preserves the microphone connection but not the computer routing assumption',()=>{
 const p=make({recordingHost:'recorder',recordingHostName:'My standalone recorder',roleChoices:{mic:chosen('Audio-Technica AT2020 (XLR)'),capture:chosen('M-Audio M-Track Duo')}});
 assert.match(steps(p),/Connect 1 × Audio-Technica AT2020 .* by XLR cable/);assert.doesNotMatch(steps(p),/Connect the interface to the computer by USB/);assert.match(steps(p),/Confirm the exact recorder accepts/);assert.match(steps(p),/leave room below clipping/);assert.equal(stage(p,'recording_host').pick.model,'My standalone recorder');
});
test('first source can be explicitly unresolved independently of retained aggregate microphone',()=>{
 const p=make({mode:'songwriter',microphoneCount:2,roleChoices:{mic:chosen('Shure SM58'),capture:chosen('Behringer U-PHORIA UMC404HD')},individualSources:[{id:'missing',position:'Voice'},{id:id('Shure SM57'),position:'Guitar amp',owned:true}],directSources:[{name:'Keys',type:'line'}]});
 assert.equal(stage(p,'mic_1').selectionState,'missing');assert.equal(stage(p,'mic_1').pick,null);assert.equal(stage(p,'mic_2').pick.id,id('Shure SM57'));assert.equal(p.proposal.documented,false);
 assert.ok(stage(p,'mic_1').alternatives.length);assert.ok(stage(p,'mic_2').alternatives.every(a=>a.id!==id('Shure SM57')));
 assert.match(steps(p),/For a combined recording.*shared mix/);
});
test('stream computer audio and guest return are separate verification routes, not invented purchases',()=>{
 const cfg={accounting:'identity',path:'software',listeners:1,desktopAudio:'software',remoteGuest:true};
 const p=make({mode:'stream',micConnection:'usb',roleChoices:{mic:chosen('Elgato Wave:3 MK.2')},connectionPlan:cfg});
 assert.match(steps(p),/Capture the game or app once/);assert.match(steps(p),/excludes their own voice/);
 assert.equal(stage(p,'capture').need,'included');assert.equal(stage(p,'mic_cables'),undefined);
 for(const role of ['desktop_audio','guest_return'])assert.equal(describeCreatingStages(p).find(x=>x.role===role).state,'check');
 assert.equal(stage(make({mode:'vocal',connectionPlan:cfg}),'desktop_audio'),undefined);
});
test('loopback and guest return never infer compatibility from microphone capacity',()=>{
 const cfg={accounting:'identity',path:'direct',listeners:1,desktopAudio:'loopback',remoteGuest:true};
 const p=make({mode:'podcast',micConnection:'xlr',roleChoices:{mic:chosen('Shure SM58'),capture:chosen('M-Audio M-Track Duo')},connectionPlan:cfg});
 const detail=stage(p,'desktop_audio').detail;
 assert.match(detail,/M-Audio M-Track Duo/);assert.match(detail,/Loopback support is unverified|does not document loopback support|has documented loopback/);
 assert.match(text(p,'guest_return'),/loopback feature alone does not establish/);
 const camera=make({mode:'stream',recordingHost:'camera',connectionPlan:cfg});
 assert.match(stage(camera,'desktop_audio').detail,/destination is not a computer/);assert.match(stage(camera,'guest_return').detail,/two-way call/);
});
