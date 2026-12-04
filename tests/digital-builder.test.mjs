import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {digitalPlan,digitalCosts} from '../system-builder/digital/engine.mjs';
const c=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url)));
const q={source:'research/source/marantz-cd5004',output:'optical',topology:'passive',amp:'legacy/amp/yamaha-a-s301',speaker:'builder/speaker/psb-alpha-p5',speakerUnits:'single',region:'CAD',budget:'',owned:{},quotes:{}};
test('digital integrated conversion, no silent DAC',()=>{const p=digitalPlan(c,q);assert.equal(p.missing.length,0);assert.equal(p.parts.some(x=>x.role==='dac'),false);assert.equal(p.blocked.length,0);});
test('USB conversion explicitly missing, power-only controller explicitly missing',()=>{let p=digitalPlan(c,{...q,source:'manual',sourceName:'PC',output:'usb'});assert.ok(p.missing.some(x=>x.includes('DAC')));p=digitalPlan(c,{...q,amp:'research/amp/fosi-v3-mono',dac:'legacy/source/topping-e30-ii-rca'});assert.ok(p.missing.includes('Variable volume controller'));assert.equal(p.parts.find(x=>x.role==='amp').count,2);});
test('variable output is required for power amplifier, fixed is blocked and speaker packaging is explicit',()=>{const z={...q,amp:'research/amp/fosi-v3-mono',controller:'research/source/wiim-ultra'};assert.ok(digitalPlan(c,z).missing.includes('Confirm variable volume output'));assert.ok(digitalPlan(c,{...z,volumeMode:'fixed'}).blocked.length);assert.equal(digitalPlan(c,{...q,speakerUnits:'pair'}).parts.find(x=>x.role==='speaker').count,1);assert.ok(digitalPlan(c,{...q,speakerUnits:''}).missing.some(x=>x.includes('priced per cabinet')));});
test('unknown accessory cost cannot establish budget fit',()=>{const p=digitalPlan(c,q),cost=digitalCosts(p,q);assert.equal(cost.complete,false);assert.equal(cost.known,0);});
test('powered chain preserves selected speakers and never adds a separate amplifier',()=>{const z={...q,topology:'powered',source:'manual',sourceName:'Computer',output:'rca',amp:'',speaker:'research/speaker/edifier-mr3-studio',speakerUnits:'',poweredVolume:'speaker'};const p=digitalPlan(c,z);assert.equal(p.parts.some(x=>x.role==='amp'),false);assert.equal(p.parts.find(x=>x.role==='speaker').count,1);assert.ok(p.warnings.some(x=>x.includes('companion speaker')));assert.ok(digitalPlan(c,{...z,amp:q.amp}).blocked.length);});
test('Headphones keep the existing socket option and exclude inactive speaker purchases',()=>{
 const plan=digitalPlan(c,{...q,topology:'headphones',hpPath:'direct',headphones:'research/headphone/sennheiser-hd-650'});
 assert.ok(plan.parts.some(x=>x.role==='headphones'));
 assert.ok(!plan.parts.some(x=>['speaker','amp','dac','hpOutput'].includes(x.role)));
 assert.match(plan.special,/headphoneId=/);
 assert.ok(plan.warnings.some(x=>x.includes('Keep the headphone output on Marantz CD5004')));
 const unknown=digitalPlan(c,{...q,source:'manual',sourceName:'Unknown player',topology:'headphones',hpPath:'direct',headphones:'research/headphone/sennheiser-hd-650'});
 assert.ok(unknown.missing.some(x=>x.includes('real adjustable headphone socket')));
 assert.equal(unknown.special,undefined);
});
test('An optional bass branch keeps the amplifier and speaker and charges only for unowned items',()=>{
 const x={...q,amp:'research/amp/wiim-amp-ultra',includeSub:true,tap:'amp',sub:'research/subwoofer/rsl-speedwoofer-10s-mkii'};
 const plan=digitalPlan(c,x);
 assert.ok(plan.special.includes('WiiM+Amp+Ultra'));
 const row=digitalCosts(plan,x).rows.find(r=>r.role==='sub');
 assert.equal(row.amount,null);
 assert.equal(digitalCosts(plan,{...x,owned:{[row.ownershipKey]:1}}).rows.find(r=>r.role==='sub').amount,0);
 assert.ok(plan.parts.some(r=>r.id===q.speaker));
});
test('Powered wiring follows the actual input and physical package independently of seller pricing',()=>{
 const base={...q,topology:'powered',source:'manual',sourceName:'Computer',output:'rca',amp:'',dac:'',controller:'',poweredVolume:'speaker'};
 const mr='research/speaker/edifier-mr3-studio',kali=c.records.find(r=>r.model==='Kali Audio LP-6 V2').id;
 const leads=z=>digitalPlan(c,{...base,...z}).parts.filter(x=>x.accessory&&/channel lead|stereo cable set|breakout lead|RCA analogue line cable/.test(x.name));
 assert.deepEqual(leads({speaker:mr}).map(x=>x.count),[1]);
 assert.deepEqual(leads({speaker:kali,speakerUnits:'pair'}).map(x=>x.count),[2]);
 assert.deepEqual(leads({speaker:kali,output:'jack'}).map(x=>x.count),[1]);
 assert.equal(leads({speaker:mr,output:'optical'}).length,0);
 assert.ok(digitalPlan(c,{...base,speaker:mr,output:'optical'}).missing.some(x=>x.includes('DAC')));
});
test('powered speaker cannot be passive load; analogue into separate DAC blocked',()=>{assert.ok(digitalPlan(c,{...q,speaker:'research/speaker/edifier-mr3-studio'}).blocked.length);assert.ok(digitalPlan(c,{...q,output:'rca',dac:'legacy/source/topping-e30-ii-rca'}).blocked.length);});

test('Headphone DAC paths retain separate components, reject duplicates and preserve manual unknowns',()=>{
 const x={...q,topology:'headphones',hpPath:'external',headphones:'research/headphone/sennheiser-hd-650',hpOutput:'research/headphone_amplifier/jds-atom-amp-2',dac:'research/source/cambridge-audio-dacmagic-100'};
 const plan=digitalPlan(c,x);assert.equal(plan.blocked.length,0);assert.ok(plan.parts.some(r=>r.role==='dac'));assert.ok(plan.parts.some(r=>r.role==='hpOutput'));assert.match(plan.conversion,/converter, then/);
 const integrated='research/source/cambridge-audio-dacmagic-200m';const y={...x,dac:'',hpOutput:integrated};assert.equal(digitalPlan(c,y).blocked.length,0);assert.ok(!digitalPlan(c,y).parts.some(r=>r.role==='dac'));assert.ok(digitalPlan(c,{...y,dac:integrated}).blocked.some(v=>v.includes('duplicated device')));
 const manual=digitalPlan(c,{...x,hpOutput:'manual',hpOutputName:'Unlisted headphone amp'});assert.ok(manual.parts.some(r=>r.name==='Unlisted headphone amp'));assert.equal(manual.special,undefined);assert.ok(manual.missing.length);
});
test('Reported subwoofer levels reject unsafe mismatch and never certify unlisted hardware',()=>{
 const x={...q,includeSub:true,tap:'amp',amp:'manual',ampName:'My amplifier',sub:'manual',subName:'My sub',bassOut:'speaker',bassIn:'line'};
 assert.ok(digitalPlan(c,x).blocked.some(v=>v.includes('different signal levels')));
 const y=digitalPlan(c,{...x,bassOut:'line',bassOutConnector:'rca',bassInConnector:'rca'});assert.ok(y.missing.some(v=>v.includes('matching output')));assert.ok(y.parts.some(r=>r.name==='My sub'));assert.equal(y.special,undefined);assert.ok(y.parts.some(r=>r.name==='RCA line-level signal lead'));
 const powered=digitalPlan(c,{...q,topology:'powered',amp:'',output:'rca',speaker:'research/speaker/kanto-ora4',includeSub:true,tap:'speaker',sub:'research/subwoofer/rsl-speedwoofer-10s-mkii'});assert.ok(powered.warnings.some(v=>v.includes('80 Hz')));assert.ok(powered.parts.some(r=>r.role==='speaker'));
});

test('Purchase totals distinguish missing, owned, explicit zero, invalid and regional quotes',()=>{
 const plan={parts:[{role:'amp',id:'amp1',name:'Amplifier',count:2},{role:'cable',id:'cable',name:'Cable',count:1,accessory:true}],missing:[],blocked:[]};
 const base={region:'CAD',budget:'100',owned:{'amp|amp1':1},quotes:{'CAD|amp|amp1':'80'}};
 let cost=digitalCosts(plan,base);assert.equal(cost.known,80);assert.equal(cost.complete,false);assert.equal(cost.over,false);
 for(const raw of [null,' ','',-1,'invalid'])assert.equal(digitalCosts(plan,{...base,quotes:{...base.quotes,'CAD|cable|cable':raw}}).complete,false);
 const full={...base,quotes:{...base.quotes,'CAD|cable|cable':'0'}};assert.equal(digitalCosts(plan,full).complete,true);
 assert.equal(digitalCosts({...plan,missing:['Required DAC']},full).complete,false);assert.equal(digitalCosts({...plan,blocked:['Mismatch']},full).complete,false);
 assert.equal(digitalCosts(plan,{...full,region:'USD'}).complete,false);assert.equal(digitalCosts(plan,{...full,budget:null}).over,false);assert.equal(digitalCosts(plan,{...full,budget:' '}).over,false);assert.equal(digitalCosts(plan,{...full,budget:'0'}).over,true);
});

test('TV audio return requires documented ARC rather than ordinary HDMI',()=>{
 const z={...q,listeningUse:'tv',source:'manual',sourceName:'My TV',output:'arc',amp:'research/amp/wiim-amp-pro'};
 const p=digitalPlan(c,z);assert.ok(p.warnings.some(x=>x.includes('Ordinary HDMI inputs')));assert.ok(!p.missing.some(x=>x.includes('Compatible DAC')));assert.ok(p.parts.some(x=>x.name.includes('HDMI ARC')));
 const wrong=digitalPlan(c,{...z,amp:'research/amp/denon-avr-x3800h'});assert.ok(wrong.missing.some(x=>x.includes('Compatible DAC')));
});
test('single powered PA and portable battery paths do not invent a separate amp or battery specification',()=>{
 const z={...q,topology:'powered',amp:'',source:'manual',sourceName:'My phone',output:'bluetooth',speaker:'research/speaker/electrovoice-zlx-12p-g2',speakerUnits:'one',listeningUse:'pa'};
 const p=digitalPlan(c,z);assert.equal(p.parts.find(x=>x.role==='speaker').count,1);assert.ok(!p.parts.some(x=>x.role==='amp'));assert.ok(!p.parts.some(x=>x.name.includes('Bluetooth audio cable')));assert.ok(p.warnings.some(x=>x.includes('audience coverage')));
 const b=digitalPlan(c,{...z,listeningUse:'portable'});assert.ok(b.missing.some(x=>x.includes('battery operation')));assert.ok(b.parts.some(x=>x.name.includes('Charging')));
 const bad=digitalPlan(c,{...z,speaker:'research/speaker/edifier-mr3-studio'});assert.ok(bad.blocked.length);
});
