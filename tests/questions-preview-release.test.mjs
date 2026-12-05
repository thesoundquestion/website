import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {releaseMetadata,extendSitemap} from '../scripts/questions-release-candidate.mjs';
import {renderIndex} from '../scripts/questions-preview-model.mjs';
const root=path.resolve(import.meta.dirname,'..');
const doc=JSON.parse(readFileSync(path.join(root,'staging/questions/content.json'),'utf8'));
test('candidate canonical/social metadata derives from a single article route and escapes input',()=>{
  const html=releaseMetadata(renderIndex(doc),'/questions/','A < B','Quotes "safe" & clear');
  assert.match(html,/rel="canonical" href="https:\/\/thesoundquestion.com\/questions\/"/);
  assert.match(html,/og:title" content="A &lt; B \| The Sound Question"/);
  assert.match(html,/og:description" content="Quotes &quot;safe&quot; &amp; clear"/);
  assert.match(html,/noindex,nofollow/);
  assert.throws(()=>releaseMetadata(html,'/questions/','Duplicate','Duplicate'));
  assert.throws(()=>releaseMetadata(renderIndex(doc),'/../secret/','Bad','Bad'));
});
test('candidate sitemap preserves existing routes and rejects duplicates and unsafe paths',()=>{
  const original=readFileSync(path.join(root,'sitemap.xml'),'utf8');
  const routes=['/questions/',...doc.articles.map(a=>'/questions/'+a.slug+'/')];
  const updated=extendSitemap(original,routes);
  assert.equal(updated.split('<loc>').length-original.split('<loc>').length,26);
  for(const r of routes)assert.ok(updated.includes('<loc>https://thesoundquestion.com'+r+'</loc>'));
  assert.throws(()=>extendSitemap(updated,routes));
  assert.throws(()=>extendSitemap(original,['/questions/','/questions/']));
  assert.throws(()=>extendSitemap(original,['/private/']));
});
