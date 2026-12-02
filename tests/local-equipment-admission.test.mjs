import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
import {vinylRoute} from '../system-builder/vinyl/engine.mjs';
import {evaluateSubwooferConnection} from '../system-check/subwoofer/engine.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const c=read('equipment/catalog.generated.json'),ledger=read('equipment/entry-review-ledger.json');
const ids=["research/speaker/wharfedale-diamond-121","research/source/tandberg-3015a","research/speaker/jbl-l150a","research/amp/aiyima-a07","research/source/onkyo-dx-6810","research/source/technics-sl-pg200a","research/speaker/jamo-c-91","research/subwoofer/emotiva-airmotiv-xs12","research/turntable/sony-ps-x20","research/speaker/dayton-b652-air","research/subwoofer/polk-psw10","research/subwoofer/rsl-speedwoofer-10e","research/cartridge/audio-technica-at-vm95ml","research/headphone/hifiman-edition-xs","research/source/wiim-mini","research/subwoofer/svs-sb-1000-pro","research/headphone/drop-sennheiser-hd-6xx","research/headphone/fiio-ft1-pro","research/source/wiim-pro","research/cartridge/ortofon-2m-red","research/cartridge/nagaoka-mp-110","research/cartridge/ortofon-2m-blue","research/source/yamaha-cd-s303","research/phono_preamp/ifi-zen-air-phono","research/phono_preamp/u-turn-pluto-2"];
const get=id=>c.records.find(r=>r.id===id);
for(const id of ids)test(id+' preserves facts, unknown price and withheld calculator values',()=>{
 const r=get(id),kind=r.categories[0],p=r.profiles[0].specifications;
 assert.equal(p.calculationScope,'comparison_only');assert.ok(r.evidence.length);assert.equal(r.pricing.currentPrice,null);
 assert.ok(Object.keys(r.facts).every(k=>['speakerKind','powered'].includes(k)));
 if(['speaker','amp','source','headphone'].includes(kind)){const view=sharedGearAsLegacyView(r,kind);assert.deepEqual(view.values,{});assert.deepEqual(view.ratings,[]);}
 const other=c.records.find(x=>x.id!==id&&x.categories.includes(kind));const result=buildEquipmentComparison(r,other,{category:kind});
 assert.ok(result.rows.some(x=>x.left.known));assert.ok(result.notes.some(x=>x.includes('automatic calculation inputs are withheld')));
 assert.equal(ledger.records[id].releaseDecision,'accepted_with_unknowns');
});
test('older Diamond 121 and 12.1 remain distinct',()=>{const a=get('research/speaker/wharfedale-diamond-121'),b=get('legacy/speaker/wharfedale-diamond-12-1');assert.notEqual(a.id,b.id);assert.equal(a.profiles[0].specifications.speakerMinimumImpedanceOhms,4.1);assert.equal(a.profiles[0].specifications.speakerNominalImpedanceOhms,null);});
test('A07 claimed power is not continuous clean power',()=>{const a=get('research/amp/aiyima-a07');assert.match(a.profiles[0].specifications.publishedPowerRatings[0].testConditions,/10% distortion/);assert.equal(buildEquipmentComparison(a,get('research/amp/fosi-za3'),{category:'amp'}).rows.find(x=>x.key==='publishedPowerRatings').directlyComparable,false);});
test('Sony unknown cartridge and output stay conditional',()=>{assert.equal(vinylRoute(c,{turntableId:'research/turntable/sony-ps-x20',cartridge:'factory',mode:'phono',destinationId:'legacy/amp/yamaha-r-s700',input:'phono_mm'}).status,'conditional');});
test('XS12 accepts documented line route, not speaker output or inferred main filtering',()=>{const r=evaluateSubwooferConnection({sourceModel:'WiiM Amp',subModel:'Emotiva Airmotiv XS12',mainBassMode:'full'});assert.equal(r.status,'documented_line_route');assert.equal(r.highPassVerified,false);assert.equal(evaluateSubwooferConnection({sourceModel:'Unknown',subModel:'Emotiva Airmotiv XS12',reportedSourceOutput:'speaker'}).status,'incompatible');});

for(const model of ['Polk PSW10','RSL Speedwoofer 10E','SVS SB-1000 Pro'])test(model+' line input does not establish safe speaker wiring or main filtering',()=>{const a=evaluateSubwooferConnection({sourceModel:'WiiM Amp',subModel:model,mainBassMode:'full'});assert.equal(a.status,'documented_line_route');assert.equal(a.highPassVerified,false);assert.equal(evaluateSubwooferConnection({sourceModel:'Unknown',subModel:model,reportedSourceOutput:'speaker'}).compatible,false);});
test('Edition XS sensitivity reference is not inferred',()=>{const p=get('research/headphone/hifiman-edition-xs').profiles[0].specifications;assert.equal(p.sensitivityDb,null);assert.equal(p.sensitivityBasis,null);});
