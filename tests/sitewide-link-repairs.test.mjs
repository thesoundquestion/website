import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const records=read('equipment/catalog.generated.json').records;
const fixtures=[
  {
    "id": "research/microphone/sennheiser-md-441-u",
    "old": "https://assets.sennheiser.com/global-downloads/file/3758/Quick_Guide_MD_441-U_11_2022.pdf#page=2",
    "replacement": "https://www.sennheiser.com/globalassets/digizuite/41239-en-quick_guide_md_441-u_11_2022.pdf#page=2"
  },
  {
    "id": "research/source/fosi-audio-p3",
    "old": "https://fosiaudio.com/es/pages/user-instruction-p3",
    "replacement": "https://cdn.shopify.com/s/files/1/2251/7913/files/PREAMP_P3_User_Manual-20230825.pdf?v=1698315512#page=4"
  },
  {
    "id": "research/amp/fosi-za3",
    "old": "https://fosiaudio.com/pages/user-instruction-ZA3",
    "replacement": "https://cdn.shopify.com/s/files/1/2251/7913/files/ZA3-EN-1218.pdf?v=1703034478#page=3"
  },
  {
    "id": "research/amp/fosi-v3-mono",
    "old": "https://fosiaudio.com/pages/user-instruction-v3mono",
    "replacement": "https://cdn.shopify.com/s/files/1/2251/7913/files/V3MONO_-_-240326__compressed.pdf?v=1721643599#page=3"
  },
  {
    "id": "research/amp/yamaha-ax-592",
    "old": "https://kr.yamaha.com/files/download/other_assets/9/335629/AX-592_e.pdf#page=22",
    "replacement": "https://data.yamaha.com/files/download/other_assets/9/335629/AX-592_e.pdf#page=22"
  },
  {
    "id": "research/amp/yamaha-rx-a670",
    "old": "https://usa.yamaha.com/products/audio_visual/av_receivers_amps/rx-a670_u/specs.html",
    "replacement": "https://data.yamaha.com/files/download/other_assets/8/890928/web_YJ193A0_EN1_RX-A670_om_UCABGF_En_A0.pdf#page=137"
  },
  {
    "id": "legacy/speaker/pioneer-hpm-100",
    "old": "https://www.hifi-archiv.info/Pioneer/1978-1.pdf",
    "replacement": "https://www.worldradiohistory.com/Archive-All-Audio/Archive-HiFI-Stereo/SPECIALS/Stereo-Directory-1978.pdf#page=175"
  }
];
for(const f of fixtures)test('source repair '+f.id,()=>{
 const r=records.find(x=>x.id===f.id);assert.ok(r);
 assert.ok(!JSON.stringify(r).includes(f.old));
 assert.ok(r.evidence.some(e=>e.url===f.replacement));
});
test('Pioneer disputed crossover remains explicit and measured sensitivity unchanged',()=>{
 const r=records.find(x=>x.id==='legacy/speaker/pioneer-hpm-100');
 assert.equal(r.facts.speakerSensitivityDb.value,92);
 assert.equal(r.facts.speakerNominalImpedanceOhms.value,8);
 assert.match(r.profiles[0].details.crossover,/1.2 or 3 kHz/);
 assert.match(r.profiles[0].details.detailNote,/1976/);
});
