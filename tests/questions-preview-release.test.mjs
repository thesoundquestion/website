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

test('publication transition preserves original index policy and rejects ambiguous or mixed preview metadata',async()=>{
  const {reviewPublicationPage}=await import('../scripts/questions-publication-readiness.mjs');
  const preview='<html><head><meta name="robots" content="noindex,nofollow"></head><body>Example</body></html>';
  const original='<html><head><meta name="robots" content="noindex,nofollow"></head><body>Example</body></html>';
  const untagged='<html><head></head><body>Example</body></html>';
  assert.equal(reviewPublicationPage(preview,{source:original}).retainsNoindex,true);
  assert.equal(reviewPublicationPage(preview,{source:original}).originalDirective,'<meta name="robots" content="noindex,nofollow">');
  assert.equal(reviewPublicationPage(preview,{source:untagged}).originalDirective,null);
  assert.equal(reviewPublicationPage(preview,{source:original.replace('noindex,nofollow','index,follow')}).originalDirective,'<meta name="robots" content="index,follow">');
  assert.throws(()=>reviewPublicationPage(untagged,{source:original}));
  assert.throws(()=>reviewPublicationPage(preview.replace('</head>','<meta name="robots" content="index,follow"></head>'),{source:original}));
  assert.throws(()=>reviewPublicationPage(preview,{source:original.replace('</head>','<meta name="robots" content="index,follow"></head>')}));
  assert.throws(()=>reviewPublicationPage(preview));
  assert.throws(()=>reviewPublicationPage(preview,{question:true}));
});

test('all prospective Questions renderings remove only their temporary banner and index restriction in memory',async()=>{
  const {reviewPublicationPage}=await import('../scripts/questions-publication-readiness.mjs');
  const {renderQuestion}=await import('../scripts/questions-preview-model.mjs');
  for(const html of [renderIndex(doc),...doc.articles.map(a=>renderQuestion(doc,a.slug))]){
    const p=reviewPublicationPage(html,{question:true});
    assert.equal(p.removesPreviewBanner,true);assert.equal(p.originalDirective,null);assert.equal(p.retainsNoindex,false);
    assert.match(p.sha256,/^[a-f0-9]{64}$/);
    assert.match(html,/noindex,nofollow/);assert.match(html,/class="q-preview-note"/);
  }
});

test('pending admission still refuses both publication environment flags',async()=>{
 const {assertQuestionsCandidateBuild}=await import('../scripts/questions-site-build.mjs');
 assert.equal(assertQuestionsCandidateBuild(root,{}).status,'pending');
 assert.throws(()=>assertQuestionsCandidateBuild(root,{CF_PAGES:'1'}),/not admitted/);
 assert.throws(()=>assertQuestionsCandidateBuild(root,{TSQ_PUBLISH_RELEASE:'1'}),/not admitted/);
});
