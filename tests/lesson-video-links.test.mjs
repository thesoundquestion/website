import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = p => readFileSync(new URL('../'+p,import.meta.url));
const manifest = JSON.parse(read('research/lesson-video-links.json'));
test('official episode thumbnails are local, optimized and pinned',()=>{
 for(const episode of manifest.episodes){
  const bytes=read(episode.thumbnail.slice(1));
  assert.equal(bytes.length,episode.bytes);
  assert.ok(bytes.length<40000);
  assert.equal(bytes.subarray(0,4).toString(),'RIFF');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),episode.sha256);
 }
});
test('lesson cards match verified episode timestamps and do not load YouTube assets',()=>{
 for(const [slug,links] of Object.entries(manifest.lessons)){
  const page=read('decoder/'+slug+'/index.html').toString();
  const cards=[...page.matchAll(/<article class="tsq-lesson-video" data-episode="(\d+)">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length,links.length,slug);
  assert.match(page,/href="\/assets\/lesson-video-links\.css"/);
  for(let i=0;i<links.length;i++){
   const [ep,start]=links[i];const e=manifest.episodes.find(x=>x.ep===ep);
   assert.ok(start>=0&&start<e.duration);
   assert.equal(Number(cards[i][1]),ep);
   const card=cards[i][2];
   assert.ok(card.includes('src="'+e.thumbnail+'"'));
   assert.ok(card.includes('href="https://www.youtube.com/watch?v='+e.id+'&amp;t='+start+'s"'));
   assert.ok(card.includes('href="https://www.youtube.com/watch?v='+e.id+'"'));
   assert.doesNotMatch(card,/<iframe|<script|src="https?:/i);
  }
 }
});
