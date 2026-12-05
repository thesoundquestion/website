import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = file => readFileSync(new URL('../'+file,import.meta.url));
const manifest = JSON.parse(read('assets/speaker-comparison/manifest.json'));
const letters = ['A','B','C','D'];
const build = read('scripts/build-public-site.mjs').toString();

test('the four parallel captures and unchanged episode sequence are local, pinned, minute-long stereo FLAC', () => {
  assert.equal(manifest.durationSeconds,60);
  assert.deepEqual(manifest.sourceExcerptSeconds,[29,89]);
  assert.deepEqual(Object.keys(manifest.speakers),letters);
  for (const [name,clip] of [['episode-sequence',manifest.sequence], ...letters.map(letter=>[
    'speaker-'+letter.toLowerCase(),manifest.speakers[letter]
  ])]) {
    assert.equal(clip.path,'/assets/speaker-comparison/'+name+'.flac');
    const bytes = read(clip.path.slice(1));
    assert.equal(bytes.length,clip.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),clip.sha256);
    assert.ok(build.includes(clip.sha256));
    assert.equal(bytes.subarray(0,4).toString(),'fLaC');
    assert.equal(bytes[4] & 0x7f,0,'first metadata block is STREAMINFO');
    assert.equal(bytes.readUIntBE(5,3),34);
    const stream = bytes.readBigUInt64BE(18);
    assert.equal(Number(stream>>44n),48000);
    assert.equal(Number((stream>>41n)&7n)+1,2);
    assert.equal(Number((stream>>36n)&31n)+1,24);
    assert.equal(Number(stream&((1n<<36n)-1n)),60*48000);
  }
});

test('playback uses the same anonymized audio in all three conditions and credits the licensed source', () => {
  const html = read('labs/four-speaker-test/index.html').toString();
  assert.deepEqual([...html.matchAll(/data-mode="([^"]+)"/g)].map(match=>match[1]),['matched','reference','original']);
  assert.match(html,/id="speaker-sequence"[^>]+preload="none"/);
  assert.match(html,/Night Owl.*Broke For Free/);
  assert.match(html,/creativecommons\.org\/licenses\/by\/3\.0\//);
  assert.equal(manifest.commonPlaybackGainDb,8);
  for (const clip of Object.values(manifest.speakers)) {
    assert.equal(clip.gainDb.original,0);
    for (const mode of ['matched','reference']) {
      assert.ok(Number.isFinite(clip.gainDb[mode]));
      assert.ok(clip.gainDb[mode]<=0 && clip.gainDb[mode]>=-30);
    }
  }
});

test('mode order and accessible instructions preserve the blind listening sequence', () => {
 const html=read('labs/four-speaker-test/index.html').toString();
 for(const mode of ['matched','reference','original']) {
   assert.match(html,new RegExp('data-mode="'+mode+'"[^>]*aria-describedby="mode-'+mode+'-help"'));
   assert.match(html,new RegExp('id="mode-'+mode+'-help"'));
 }
 assert.match(html,/Narrow-band match \(2–4 kHz\)/);
 assert.match(html,/not equalized or filtered/);
 assert.match(html,/id="speaker-identities"/);
 assert.match(html,/youtube\.com\/watch\?v=Upj9HAdvTaw/);
});

test('each measured speaker plot has an independently accessible four-trace legend', () => {
 const evidence=read('library/behind-the-experiments/index.html').toString();
 const names=['Paradigm Phantom V1','Edifier MR3','PSB Image B5','Paradigm Titan V3'];
 assert.equal((evidence.match(/class="speaker-graph-legend"/g)||[]).length,2);
 for(const name of names) {
  assert.equal(evidence.split('data-speaker-trace="'+name+'"').length-1,2);
  assert.equal(evidence.split('data-trace="'+name+'"').length-1,2);
 }
 assert.equal((evidence.match(/data-show-all/g)||[]).length,2);
});

test('existing reveal artwork is pinned, local and never present in the initial blind markup', () => {
 const art=JSON.parse(read('research/episode-4-review-art-provenance.json'));
 assert.equal(art.reveals.length,4);
 for(const row of art.reveals) {
   const bytes=read('assets/speaker-comparison/'+row.file);
   assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);
 }
 if(art.background.sha256) assert.equal(createHash('sha256').update(read('assets/speaker-comparison/blind-background.webp')).digest('hex'),art.background.sha256);
 const html=read('labs/four-speaker-test/index.html').toString();
 assert.match(html,/id="speaker-reveal-image"[^>]*alt="" hidden/);
 assert.doesNotMatch(html,/id="speaker-reveal-image"[^>]*src=/);
});

test('experimental graph view retains raw and compensated vectors with identical point counts', () => {
 const page=readFileSync(new URL('../library/behind-the-experiments/index.html',import.meta.url),'utf8');
 const paths=[...page.matchAll(/data-raw-d="([^"]+)" data-compensated-d="([^"]+)"/g)];
 assert.equal(paths.length,8);
 for(const [,raw,comp] of paths){assert.equal(raw.match(/[ML]/g).length,107);assert.equal(comp.match(/[ML]/g).length,107);assert.notEqual(raw,comp);}
});
