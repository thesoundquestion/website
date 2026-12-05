import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const records=read('equipment/catalog.generated.json').records;
const by=id=>records.find(r=>r.id===id);
const fixtures=[
  {
    "id": "research/headphone/hifiman-edition-xs",
    "old": "https://www.hifiman.com/products/detail/315",
    "replacement": "https://hifiman.com/attachments/file/20250211/20250211034100_22527.pdf#page=7"
  },
  {
    "id": "research/headphone/epos-h6pro-closed",
    "old": "https://www.eposaudio.com/globalassets/__pim/products/h6-series/h6pro---closed---green/3e6ae19a-9a78-4fee-a8bc-ae04ab3eb042_37374_fact-sheet-h6pro-closed_en_original.pdf#page=2",
    "replacement": "https://products.b-cdn.net/Brochures/08320483-5970-47d0-ac1b-56e62d588c47_23849_fact-sheet-h6pro-closed_en_original.pdf#page=2"
  },
  {
    "id": "research/headphone/hifiman-he400se",
    "old": "https://www.hifiman.com/products/detail/310",
    "replacement": "https://hifiman.com/attachments/file/20250211/20250211035004_73539.pdf#page=3"
  },
  {
    "id": "research/speaker/kanto-yu-passive-4",
    "old": "https://www.kantoaudio.com/wp-content/uploads/YUP-_Tri_EngManual_2021-01-20-linear.pdf#page=3",
    "replacement": "https://www.bhphotovideo.com/lit_files/1034691.pdf#page=3"
  },
  {
    "id": "research/speaker/kanto-yu-passive-5",
    "old": "https://www.kantoaudio.com/wp-content/uploads/YUP-_Tri_EngManual_2021-01-20-linear.pdf#page=3",
    "replacement": "https://www.bhphotovideo.com/lit_files/1034691.pdf#page=3"
  },
  {
    "id": "research/speaker/kanto-yu2",
    "old": "https://www.kantoaudio.com/wp-content/uploads/YU2SS_EngManual_2021-09-22-linear.pdf#page=9",
    "replacement": "https://www.bhphotovideo.com/lit_files/608742.pdf#page=9"
  },
  {
    "id": "research/speaker/kanto-yu",
    "old": "https://www.kantoaudio.com/wp-content/uploads/YU_Fr_Manual_2021-09-22-linear.pdf#page=11",
    "replacement": "https://manuals.plus/m/18a3f86e1e840482cfb4d6920ffb38c28b79807a698e21b78baa0b618b72bedb.pdf#page=11"
  },
  {
    "id": "research/amp/fosi-audio-bt20a",
    "old": "https://fosiaudio.com/de/pages/user-instruction-bt20a",
    "replacement": "https://cdn.shopifycdn.net/s/files/1/2251/7913/files/BT20A_Updated_User_Manual.pdf?v=1614246550#page=2"
  },
  {
    "id": "legacy/amp/nad-c-316bee-v2",
    "old": "https://nadelectronics.com/wp1.nadelectronics.com/wp-content/uploads/2018/05/NAD_C316BEEV2_Data_Sheet.pdf",
    "replacement": "https://nadelectronics.in/wp-content/uploads/2024/01/NAD_C316BEEV2_Data_Sheet.pdf#page=3"
  },
  {
    "id": "legacy/speaker/klipsch-rp-600m-original",
    "old": "https://www.erinsaudiocorner.com/loudspeakers/klipsch_rp_600m/",
    "replacement": "https://assets.klipsch.com/product-specsheets/RP-600M_Spec-Sheet_v01.pdf#page=1"
  }
];
for(const f of fixtures)test('verified link replacement '+f.id,()=>{
 const r=by(f.id);assert.ok(r);
 assert.ok(!JSON.stringify(r).includes(f.old));assert.ok(JSON.stringify(r).includes(f.replacement));
});
test('conflicted HE400se data stays unknown and both manuals are available',()=>{
 const r=by('research/headphone/hifiman-he400se'),s=r.profiles[0].specifications;
 assert.deepEqual(s.manufacturerImpedanceConflictOhms,[25,32]);
 for(const k of ['nominalImpedanceOhms','sensitivityDb','sensitivityBasis'])assert.equal(s[k],null);
 assert.ok(r.evidence.some(e=>e.url.endsWith('HE400SE-EN.pdf#page=4')));
 assert.match(r.profiles[0].note,/32 Ω.*25 Ω/);
});
test('original Kanto 5.25 range is source-specific and load remains unknown',()=>{
 const r=by('research/speaker/kanto-yu-passive-5'),s=r.profiles[0].specifications;
 assert.equal(s.speakerMinimumImpedanceOhms,null);
 assert.deepEqual(s.speakerFrequencyRangeHz,[50,20000]);
 assert.match(r.profiles[0].note,/50 Hz.*55 Hz/);
 assert.equal(s.calculationScope,'comparison_only');
});
test('Fosi maximum is not sustained power or a new calculator input',()=>{
 const r=by('research/amp/fosi-audio-bt20a'),s=r.profiles[0].specifications;
 assert.equal(s.calculationScope,'comparison_only');assert.match(s.ratingCaveat,/108 W/);
 assert.equal(s.publishedPowerRatings[0].channelsDriven,null);
 assert.equal(r.facts.speakerPowerRatings,undefined);
});
test('original Klipsch independent values preserved',()=>{
 const r=by('legacy/speaker/klipsch-rp-600m-original');
 assert.equal(r.facts.speakerSensitivityDb.value,89.6);
 assert.equal(r.facts.speakerMinimumImpedanceOhms.value,3.5);
 assert.match(r.profiles[0].note,/compatibility/);
});
