import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEquipmentComparison} from '../equipment/comparison-model.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
const c=JSON.parse(readFileSync(new URL('../equipment/catalog.generated.json',import.meta.url),'utf8'));
const ids=["research/headphone/meze-105-aer","research/headphone/meze-109-pro","research/headphone/sony-mdr-mv1","research/cartridge/audio-technica-at-vm95sh","research/cartridge/audio-technica-vm540ml","research/cartridge/denon-dl-103","research/cartridge/sumiko-olympia","research/source/cambridge-audio-dacmagic-100","research/source/cambridge-audio-dacmagic-200m"];
const get=id=>c.records.find(r=>r.id===id);
for(const id of ids)test(id+' is comparison-only with evidence and unknown price',()=>{
 const r=get(id),kind=r.categories[0],p=r.profiles[0].specifications;
 assert.equal(p.calculationScope,'comparison_only');assert.ok(r.evidence.length);assert.equal(r.pricing.currentPrice,null);
 assert.ok(Object.keys(r.facts).every(k=>['speakerKind','powered'].includes(k)));
 if(['speaker','amp','source','headphone'].includes(kind)){const view=sharedGearAsLegacyView(r,kind);assert.deepEqual(view.values,{});assert.deepEqual(view.ratings,[]);}
 const other=c.records.find(x=>x.id!==id&&x.categories.includes(kind));const result=buildEquipmentComparison(r,other,{category:kind});
 assert.ok(result.rows.some(x=>x.left.known));assert.ok(result.notes.some(x=>x.includes('automatic calculation inputs are withheld')));
});
test('DL-103 minimum load is not its internal impedance',()=>{const p=get('research/cartridge/denon-dl-103').profiles[0].specifications;assert.equal(p.recommendedLoadOhms,null);assert.equal(p.cartridgeType,'MC');assert.match(get('research/cartridge/denon-dl-103').profiles[0].note||JSON.stringify(p),/100 ohms/);});
test('Olympia and VM540ML preserve different output test speeds',()=>{assert.notEqual(get('research/cartridge/sumiko-olympia').profiles[0].specifications.outputReference,get('research/cartridge/audio-technica-vm540ml').profiles[0].specifications.outputReference);});
test('200M does not collapse balanced and unbalanced voltages',()=>{const p=get('research/source/cambridge-audio-dacmagic-200m').profiles[0].specifications;assert.equal(p.lineOutputVoltageVrms,null);assert.match(p.lineOutputVoltageStatement,/2.1 V RMS RCA; 4.2 V RMS/);});
