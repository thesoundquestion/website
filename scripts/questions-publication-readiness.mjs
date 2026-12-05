// Shared publication transition plan. The CLI is read-only; production output
// requires the separately recorded exact-tree owner admission.
import {readFileSync,readdirSync,lstatSync,existsSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {assertQuestionsCandidateBuild,assertProductionAdmission} from './questions-publication-admission.mjs';
import {validateCatalogue} from './questions-preview-model.mjs';
import {extendSitemap} from './questions-release-candidate.mjs';

const check=(v,m)=>{if(!v)throw new Error(m);};
const read=(root,file)=>readFileSync(path.join(root,file),'utf8');
const candidateRobots='<meta name="robots" content="noindex,nofollow">';
const previewNote='<div class="container"><p class="q-preview-note">Development preview · candidate content, not approved for publication</p></div>';
const robotTags=html=>[...html.matchAll(/<meta\b[^>]*\bname\s*=\s*["']robots["'][^>]*>/gi)].map(m=>m[0]);
const count=(s,t)=>s.split(t).length-1;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

// Validate the precise future transition in memory; never materialize it on disk.
// For existing pages preserve the pre-candidate directive, including permanent
// noindex. Only the new Questions renderer owns its temporary preview banner.
function publicationPage(candidate,{source=null,question=false}={}){
 const tags=robotTags(candidate);
 check(tags.length===1&&tags[0]===candidateRobots,'Expected one temporary robots directive');
 check(count(candidate,'</head>')===1,'Expected one HTML head');
 check(question?source===null:typeof source==='string','Expected exact original HTML for existing route');
 const original=question?[]:robotTags(source);
 check(original.length<=1,'Ambiguous original robots policy');
 check(question?count(candidate,previewNote)===1:!candidate.includes('class="q-preview-note"'),'Unexpected preview banner');
 const restored=candidate.replace(candidateRobots,original[0]||'');
 const proposed=question?restored.replace(previewNote,''):restored;
 check(JSON.stringify(robotTags(proposed))===JSON.stringify(original),'Robots policy changed');
 check(!proposed.includes('class="q-preview-note"'),'Preview note still present');
 check(question?count(candidate,previewNote)===1:true,'Question note missing');
 return {html:proposed,sha256:sha(proposed),originalDirective:original[0]||null,retainsNoindex:original.some(t=>/\bnoindex\b/i.test(t)),removesPreviewBanner:question};
}

export function reviewPublicationPage(candidate,options){
 const {html,...metadata}=publicationPage(candidate,options);
 return metadata;
}
function planPublicationTransition(root,output){
 check(path.resolve(output)===path.resolve(root,'site-dist')&&!lstatSync(output).isSymbolicLink(),'Exact isolated candidate required');
 for(const marker of ['.questions-preview-only','.questions-release-candidate-only'])
  check(lstatSync(path.join(output,marker)).isFile()&&!lstatSync(path.join(output,marker)).isSymbolicLink(),'Candidate marker missing');
 check(read(output,'robots.txt')==='User-agent: *\nDisallow: /\n','Candidate must remain unindexable');
 const productionRobots=read(root,'robots.txt');
 check(/(?:^|\r?\n)Sitemap: https:\/\/thesoundquestion\.com\/sitemap\.xml(?:\r?\n|$)/.test(productionRobots),'Unexpected canonical robots policy');
 const doc=validateCatalogue(JSON.parse(read(root,'staging/questions/content.json')));
 const routes=['/questions/',...doc.articles.map(a=>'/questions/'+a.slug+'/')];
 const expected=new Set(routes.map(r=>r.slice(1)+'index.html'));
 check(read(output,'sitemap.xml')===extendSitemap(read(root,'sitemap.xml'),routes),'Candidate sitemap diverges from canonical source');
 const pages=[],seen=new Set();let files=0;
 function walk(dir){
  for(const e of readdirSync(dir,{withFileTypes:true})){
   const file=path.join(dir,e.name),relative=path.relative(output,file).replaceAll('\\','/');
   check(!e.isSymbolicLink(),'Candidate symlink '+relative);
   if(e.isDirectory()){
    check(!['.git','staging','research','tests','docs','node_modules'].includes(e.name),'Private directory '+relative);
    walk(file);continue;
   }
   check(e.isFile(),'Unexpected entry '+relative);files++;
   if(!relative.endsWith('.html'))continue;
   const question=expected.has(relative);
   check(question||!relative.startsWith('questions/'),'Unadmitted Questions HTML '+relative);
   if(question)seen.add(relative);
   else check(existsSync(path.join(root,relative)),'Existing HTML missing canonical source '+relative);
   const candidate=read(output,relative);
   const page=publicationPage(candidate,{source:question?null:read(root,relative),question});
   if(question)check(candidate.includes('rel="canonical" href="https://thesoundquestion.com/'+relative.slice(0,-'index.html'.length)+'"'),'Wrong canonical '+relative);
   pages.push({path:relative,...page});
  }
 }
 walk(output);
 check(seen.size===expected.size,'Missing Questions route');
 const retainedNoindex=pages.filter(p=>p.retainsNoindex).map(p=>p.path).sort();
 for(const p of retainedNoindex){
  const route='/'+p.replace(/index\.html$/,'');
  check(!read(output,'sitemap.xml').includes('<loc>https://thesoundquestion.com'+route+'</loc>'),'Noindex route included in sitemap '+p);
 }
 return {pages,productionRobots,summary:{files,html:pages.length,questionRoutes:seen.size,
  removedPreviewBanners:pages.filter(p=>p.removesPreviewBanner).length,retainedNoindex,
  restoredExplicitIndex:pages.filter(p=>p.originalDirective&&!p.retainsNoindex).length,
  existingWithoutRobots:pages.filter(p=>!p.removesPreviewBanner&&!p.originalDirective).length,
  robotsPolicySha256:sha(productionRobots),transitionDigest:sha(JSON.stringify(pages.sort((a,b)=>a.path.localeCompare(b.path)).map(({html,...metadata})=>metadata)))}};
}
export function inspectPublicationTransition(root,output=path.join(root,'site-dist')){
 const state=assertQuestionsCandidateBuild(root,{});
 return {status:state.status,deployable:false,readOnly:true,...planPublicationTransition(root,output).summary};
}
// Validate the entire transition before changing any output. Existing preview
// restrictions are preserved; the approval is rechecked before finalization.
export function finalizeQuestionsPublication(root,output,candidate,env){
 const admission=assertProductionAdmission(root,env);
 const {pages,productionRobots,summary}=planPublicationTransition(root,output);
 check(candidate.nonDeployable===true&&candidate.questionRoutes===summary.questionRoutes&&candidate.htmlCount===summary.html&&candidate.files===summary.files,'Candidate package receipt mismatch');
 for(const p of pages)writeFileSync(path.join(output,p.path),p.html,'utf8');
 for(const p of pages)check(sha(read(output,p.path))===p.sha256,'Publication page verification failed '+p.path);
 writeFileSync(path.join(output,'robots.txt'),productionRobots,'utf8');
 check(read(output,'robots.txt')===productionRobots,'Publication robots mismatch');
 unlinkSync(path.join(output,'.questions-preview-only'));
 unlinkSync(path.join(output,'.questions-release-candidate-only'));
 return {...candidate,files:summary.files-2,nonDeployable:false,approvedTreeDigest:admission.approvedTreeDigest,publicationTransition:summary};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 console.log('QUESTIONS_PUBLICATION_TRANSITION_CHECK_OK '+JSON.stringify(inspectPublicationTransition(root)));
}
