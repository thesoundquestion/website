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
  assert.equal(updated.split('<loc>').length-original.split('<loc>').length,27);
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

test('candidate mode refuses publication flags and pending production admission stays blocked',async()=>{
 const {assertQuestionsCandidateBuild}=await import('../scripts/questions-site-build.mjs');
 const {assertProductionAdmission,validateApprovedAdmission}=await import('../scripts/questions-publication-admission.mjs');
 const state=assertQuestionsCandidateBuild(root,{});
 assert.ok(['pending','approved'].includes(state.status));
 assert.throws(()=>assertQuestionsCandidateBuild(root,{CF_PAGES:'1'}),/not admitted/);
 assert.throws(()=>assertQuestionsCandidateBuild(root,{TSQ_PUBLISH_RELEASE:'1'}),/not admitted/);
 const pending={version:1,status:'pending'};
 for(const env of [{CF_PAGES:'1'},{TSQ_PUBLISH_RELEASE:'1'},{CF_PAGES:'1',CF_PAGES_BRANCH:'main',TSQ_PUBLISH_RELEASE:'1'}]){
   assert.throws(()=>validateApprovedAdmission(pending,env,'a'.repeat(64),'a'.repeat(64),true),/not admitted/);
   if(state.status==='pending')assert.throws(()=>assertProductionAdmission(root,env),/not admitted/);
 }
});
test('synthetic approved receipt requires explicit owner reference, reviewed tree equality, clean checkout and explicit publication flag',async()=>{
 const {validateApprovedAdmission}=await import('../scripts/questions-publication-admission.mjs');
 const digest='a'.repeat(64),other='b'.repeat(64);
 const fixture={version:1,status:'approved',reviewedHead:'c'.repeat(40),approvedTreeDigest:digest,ownerApproval:'synthetic test fixture only'};
 const env={TSQ_PUBLISH_RELEASE:'1'};
 assert.equal(validateApprovedAdmission(fixture,env,digest,digest,true),fixture);
 assert.throws(()=>validateApprovedAdmission({...fixture,ownerApproval:''},env,digest,digest,true),/owner approval/);
 assert.throws(()=>validateApprovedAdmission(fixture,{},digest,digest,true),/publication flag/);
 assert.throws(()=>validateApprovedAdmission(fixture,{...env,CF_PAGES:'1',CF_PAGES_BRANCH:'review/draft'},digest,digest,true),/preview publication/);
 assert.throws(()=>validateApprovedAdmission(fixture,env,other,digest,true),/tree mismatch/);
 assert.throws(()=>validateApprovedAdmission(fixture,env,digest,other,true),/tree mismatch/);
 assert.throws(()=>validateApprovedAdmission(fixture,env,digest,digest,false),/not clean/);
});

// Exercise the admitted finalizer only on a synthetic temporary Git repository.
// Never create an approved admission record or deployable output in the real site.
test('exact-tree admission and publication finalization on synthetic package only',async t=>{
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {execFileSync}=await import('node:child_process');
 const {releaseTreeDigest,assertProductionAdmission}=await import('../scripts/questions-publication-admission.mjs');
 const {inspectPublicationTransition,finalizeQuestionsPublication}=await import('../scripts/questions-publication-readiness.mjs');
 const fixture=mkdtempSync(path.join(tmpdir(),'tsq-publication-fixture-'));
 t.after(()=>rmSync(fixture,{recursive:true,force:true}));
 const put=(file,content)=>{const full=path.join(fixture,file);mkdirSync(path.dirname(full),{recursive:true});writeFileSync(full,content,'utf8');};
 const get=file=>readFileSync(path.join(fixture,file),'utf8');
 const git=(...args)=>execFileSync('git',['-c','core.autocrlf=false','-c','user.name=TSQ Synthetic Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...args],{cwd:fixture,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const originalRobots='User-agent: *\nAllow: /\nSitemap: https://thesoundquestion.com/sitemap.xml\n';
 const originalSitemap='<urlset><url><loc>https://thesoundquestion.com/</loc></url></urlset>\n';
 const originalIndex='<html><head></head><body>Fixture home</body></html>';
 const noindex='<meta name="robots" content="noindex,nofollow">';
 const originalTool='<html><head>'+noindex+'</head><body>Fixture internal tool</body></html>';
 const article=(slug,related)=>({slug,category:'Amplification',title:slug,summary:'Synthetic fixture',aliases:[slug],answer:['Synthetic answer'],sections:[{title:'Example',paragraphs:['Synthetic example'],sources:['test']}],sources:[{id:'test',title:'Fixture source',url:'https://example.invalid/source',note:'Synthetic source'}],links:[{label:'Tool',href:'/tools/internal/'}],related:[related]});
 const fixtureDoc={version:1,articles:[article('fixture-a','fixture-b'),article('fixture-b','fixture-a')]};
 const admissionFile='staging/questions/release-admission.json';
 const pending={version:1,status:'pending'};
 put(admissionFile,JSON.stringify(pending));
 put('staging/questions/content.json',JSON.stringify(fixtureDoc));
 put('robots.txt',originalRobots);put('sitemap.xml',originalSitemap);
 put('index.html',originalIndex);put('tools/internal/index.html',originalTool);
 git('init','-q');git('add','--all');git('commit','-qm','Synthetic reviewed source');
 const reviewedHead=git('rev-parse','HEAD'),digest=releaseTreeDigest(fixture);
 const out=path.join(fixture,'site-dist');
 const pages=['/questions/','/questions/fixture-a/','/questions/fixture-b/'];
 put('site-dist/.questions-preview-only','fixture candidate');
 put('site-dist/.questions-release-candidate-only','fixture candidate');
 put('site-dist/robots.txt','User-agent: *\nDisallow: /\n');
 put('site-dist/sitemap.xml',extendSitemap(originalSitemap,pages));
 put('site-dist/index.html',originalIndex.replace('</head>',noindex+'</head>'));
 put('site-dist/tools/internal/index.html',originalTool);
 for(const route of pages){
   put('site-dist'+route+'index.html','<html><head>'+noindex+'<link rel="canonical" href="https://thesoundquestion.com'+route+'"></head><body><div class="container"><p class="q-preview-note">Development preview · candidate content, not approved for publication</p></div><h1>Fixture</h1></body></html>');
 }
 const receipt={nonDeployable:true,questionRoutes:3,htmlCount:5,files:9,maxBytes:1000};
 const env={TSQ_PUBLISH_RELEASE:'1'};
 const initial=inspectPublicationTransition(fixture,out);
 assert.equal(initial.questionRoutes,3);assert.equal(initial.html,5);assert.equal(initial.files,9);
 assert.equal(initial.status,'pending');assert.deepEqual(initial.retainedNoindex,['tools/internal/index.html']);
 assert.throws(()=>finalizeQuestionsPublication(fixture,out,receipt,env),/not admitted/);
 assert.equal(get('site-dist/robots.txt'),'User-agent: *\nDisallow: /\n');
 assert.ok(existsSync(path.join(out,'.questions-preview-only')));
 // This approval belongs exclusively to the temporary synthetic fixture.
 put(admissionFile,JSON.stringify({version:1,status:'approved',reviewedHead,approvedTreeDigest:digest,ownerApproval:'Synthetic test only'}));
 git('add',admissionFile);git('commit','-qm','Synthetic approval fixture');
 assert.equal(releaseTreeDigest(fixture),digest);
 assert.equal(assertProductionAdmission(fixture,env).approvedTreeDigest,digest);
 put('index.html',originalIndex+'changed');
 assert.throws(()=>finalizeQuestionsPublication(fixture,out,receipt,env),/not clean/);
 put('index.html',originalIndex);
 assert.throws(()=>finalizeQuestionsPublication(fixture,out,{...receipt,questionRoutes:4},env),/receipt mismatch/);
 assert.ok(existsSync(path.join(out,'.questions-release-candidate-only')));
 const result=finalizeQuestionsPublication(fixture,out,receipt,env);
 assert.equal(result.nonDeployable,false);assert.equal(result.files,7);
 assert.equal(get('site-dist/robots.txt'),originalRobots);
 assert.equal(get('site-dist/index.html'),originalIndex);
 assert.equal(get('site-dist/tools/internal/index.html'),originalTool);
 assert.equal(get('site-dist/sitemap.xml'),extendSitemap(originalSitemap,pages));
 for(const route of pages){
   const html=get('site-dist'+route+'index.html');
   assert.doesNotMatch(html,/q-preview-note|name="robots"/);
   assert.ok(html.includes('href="https://thesoundquestion.com'+route+'"'));
 }
 assert.ok(!existsSync(path.join(out,'.questions-preview-only')));
 assert.ok(!existsSync(path.join(out,'.questions-release-candidate-only')));
});
