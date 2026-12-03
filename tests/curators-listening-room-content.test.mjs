import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../library/curators-listening-room/index.html', import.meta.url), 'utf8');
const section = id => {
  const start = html.indexOf('<section class="curator-category section section-border" id="' + id + '"');
  assert.ok(start > -1, 'Missing section: ' + id);
  const end = html.indexOf('<section class="curator-category section section-border"', start + 20);
  return html.slice(start, end > -1 ? end : undefined);
};

test('Listening Room selection totals match actual cards', () => {
  const count = [...html.matchAll(/<article class="curator-track"/g)].length;
  const riffs = section('riffs-and-grooves');
  assert.equal(count, 51);
  assert.equal([...riffs.matchAll(/<article class="curator-track"/g)].length, 21);
  assert.match(html, /51 listening selections/);
  assert.match(html, /03 \/ 21 SELECTIONS/);
  assert.match(html, /Band Interaction <span aria-hidden="true">\(21\)<\/span>/);
  const ids = [...html.matchAll(/<article class="curator-track" id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'Unique track IDs required');
});

test('Tool and Guster entries retain the requested listening cues', () => {
  const tool = section('musical-journeys');
  const riffs = section('riffs-and-grooves');
  assert.match(tool, /<h3>The Patient<\/h3>/);
  assert.match(tool, /cymbals/);
  assert.match(tool, /extended, airy top end/);
  assert.match(riffs, /<h3>What You Wish For<\/h3>/);
  assert.match(riffs, /Guster/);
  assert.match(riffs, /contrasting vocal tones and harmonies/);
  assert.match(riffs, /a little compressed/);
});

test('The Count of Tuscany notes cite the firsthand backstory, not an unverified cannabis claim', () => {
  const journeys = section('musical-journeys');
  assert.match(journeys, /real trip with friends to a Tuscan winery and castle/);
  assert.match(journeys, /The lyrics make it even better/);
  assert.match(journeys, /my joke, not Petrucci&#39;s explanation/);
  assert.match(journeys, /https:\/\/guitarmessenger.com\/john-petrucci-interview-2\//);
});


test('New listening selections and platform links are published', () => {
  const spatial = section('spatial');
  const riffs = section('riffs-and-grooves');
  const dynamics = section('dynamics');
  assert.match(spatial, /Wilson Phillips/);
  assert.match(spatial, /Everything in Its Right Place/);
  assert.match(riffs, /Garrett Mason/);
  assert.match(riffs, /Cowboys from Hell/);
  assert.match(riffs, /John the Fisherman/);
  assert.match(dynamics, /Sister Christian/);
  assert.match(html, /spotify\.com\/playlist\/2oIjBSeLGbg6gqqaeyGrKI/);
  assert.match(html, /sdz\.sh\/2r8wVo/);
});

test('paired Blind Melon opening songs count as one recommendation for the entire debut album',()=>{
 const mixing=section('mixing');
 const dynamics=section('dynamics');
 const albumSection=mixing.match(/<article class="curator-track" id="track-mixing-2">([\s\S]*?)<\/article>/)?.[1]||'';
 assert.equal([...mixing.matchAll(/<article class="curator-track"/g)].length,2);
 assert.equal([...dynamics.matchAll(/<article class="curator-track"/g)].length,7);
 assert.match(html,/05 \/ 2 SELECTIONS/);
 assert.match(html,/04 \/ 7 SELECTIONS/);
 assert.match(html,/Mixing &amp; Production Choices <span aria-hidden="true">\(2\)<\/span>/);
 assert.match(html,/Dynamics, Emotion &amp; Performance <span aria-hidden="true">\(7\)<\/span>/);
 assert.match(albumSection,/<p class="curator-artist">Blind Melon<\/p><h3>Soak the Sin \/ Tones of Home<\/h3>/);
 for(const term of ['busy rock arrangement','remarkably open','drum tone','high-end detail','No Rain',
   'one of my first favourite albums','almost every other track on this album outdoes it',
   'Full-album recommendation','proper front-to-back listen']){
  assert.ok(albumSection.includes(term),'Missing listening cue: '+term);
 }
 assert.match(albumSection,/open.spotify.com\/album\/7yz9SLBNG9nOTuP1aP638b/);
 const songLink=albumSection.match(/<a class="curator-spotify" href="([^"]+)"/)?.[1];
 const albumLink=albumSection.match(/<a href="([^"]+)"[^>]*aria-label="Open the full Blind Melon/)?.[1];
 assert.equal(songLink,'https://open.spotify.com/search/Blind%20Melon%20Soak%20the%20Sin');
 assert.equal(albumLink,'https://open.spotify.com/album/7yz9SLBNG9nOTuP1aP638b');
 assert.notEqual(songLink,albumLink,'the selected song and full album must have separate Spotify links');
 assert.match(albumSection,/Find song on Spotify/);
 assert.match(albumSection,/Listen to the full album on Spotify/);
 assert.doesNotMatch(albumSection,/Soup \(1995\)/);
 assert.equal([...html.matchAll(/<article class="curator-track"/g)].length,51);
 assert.match(html,/51 selections cover 55 tracks/);
});

 test('reference guide links to seven existing selections without duplicating songs or playback links',()=>{
 const guide=html.match(/<section class="curator-reference container" id="audiophile-reference"[\s\S]*?<\/section>/)?.[0]||'';
 assert.match(guide,/Episode 3/i);assert.match(guide,/roughly equal volume/);assert.match(guide,/different releases of the same song can sound different/);
 const ids=["track-riffs-and-grooves-8","track-dynamics-6","track-riffs-and-grooves-5","track-dynamics-8","track-spatial-1","track-spatial-4","track-riffs-and-grooves-12"];
 assert.equal((guide.match(/class="curator-reference-item"/g)||[]).length,ids.length);
 assert.equal((html.match(/class="curator-reference-label"/g)||[]).length,ids.length);
 for(const id of ids){assert.ok(guide.includes('href="#'+id+'"'));const card=html.match(new RegExp('<article class="curator-track" id="'+id+'">([\\s\\S]*?)<\\/article>'))?.[1]||'';assert.match(card,/Audiophile reference/);assert.match(card,/curator-reference-sources/);}
 assert.equal((html.match(/<article class="curator-track"/g)||[]).length,51);
});

test('reference cues use everyday listening language and define audiophile',()=>{ const guide=html.match(/<section class="curator-reference container" id="audiophile-reference"[\s\S]*?<\/section>/)?.[0]||''; assert.match(guide,/An audiophile is someone/); assert.match(guide,/quieter sounds just as easily/); assert.match(guide,/quieter taps/); assert.match(guide,/individual low notes/); assert.doesNotMatch(guide,/bass definition|instrument separation|dynamic contrast|dense arrangements|soundstage|acoustic realism|mastering/i); });
