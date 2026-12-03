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
  assert.deepEqual([...html.matchAll(/data-mode="([^"]+)"/g)].map(match=>match[1]),['matched','original','reference']);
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
