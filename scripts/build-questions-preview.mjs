// Build a separate, deliberately non-production preview on top of an existing static package.
import {cpSync,existsSync,lstatSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateCatalogue,renderIndex,renderQuestion} from './questions-preview-model.mjs';
import {integratePreview} from './questions-preview-integration.mjs';
import {applyTrimPreview} from './questions-preview-trim.mjs';
import {applyVoicePreview} from './questions-preview-voice.mjs';
import {applyDynamicVoicePreview} from './questions-preview-dynamic-voice.mjs';
import {applyTutorVoicePreview} from './questions-preview-tutor-voice.mjs';
import {sealReleaseCandidate} from './questions-release-candidate.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const original = path.join(root,'site-dist');
const args=process.argv.slice(2);
if(args.some(arg=>arg!=='--release-candidate')||args.length>1) throw new Error('Unknown Questions build option');
const releaseCandidate=args.includes('--release-candidate');
const output = path.join(root,'staging',releaseCandidate?'questions-release-candidate':'questions-preview-output');
const marker = path.join(output,'.questions-preview-only');
const assets = path.join(root,'staging','questions');
const doc = validateCatalogue(JSON.parse(readFileSync(path.join(assets,'content.json'),'utf8')));
if (!existsSync(path.join(original,'index.html'))) throw new Error('Run the existing public site build first');
if (existsSync(path.join(original,'questions'))) throw new Error('Production package already contains Questions; review the preview workflow');
for (const a of doc.articles) for (const {href} of a.links) {
  const [route,anchor] = href.split('#');
  const target = path.join(original,route.slice(1),'index.html');
  if (!existsSync(target)) throw new Error('Missing packaged related link: '+href);
  if (anchor && !readFileSync(target,'utf8').includes('id="'+anchor+'"')) throw new Error('Missing packaged anchor: '+href);
}
if (existsSync(output)) {
  if (lstatSync(output).isSymbolicLink() || !existsSync(marker)) throw new Error('Refusing to overwrite non-preview directory');
  rmSync(output,{recursive:true});
}
cpSync(original,output,{recursive:true});
writeFileSync(marker,'Development preview only. Never deploy this directory.\n');
const questions = path.join(output,'questions');
mkdirSync(questions);
writeFileSync(path.join(questions,'index.html'),renderIndex(doc));
for (const a of doc.articles) {
  const dir = path.join(questions,a.slug);
  mkdirSync(dir);
  writeFileSync(path.join(dir,'index.html'),renderQuestion(doc,a.slug));
}
for(const name of ['questions-preview.css','questions-preview.mjs','questions-integration.css']) cpSync(path.join(assets,name),path.join(output,'assets',name));
const trim=applyTrimPreview(output,doc,JSON.parse(readFileSync(path.join(assets,'lesson-trim-pilot.json'),'utf8')));
console.log('Preview-only lesson trim pilot:',JSON.stringify(trim));
const voice=applyVoicePreview(output,JSON.parse(readFileSync(path.join(assets,'site-voice-pilot.json'),'utf8')));
console.log('Preview-only editorial voice pilot:',JSON.stringify(voice));
const dynamicVoice=applyDynamicVoicePreview(output,JSON.parse(readFileSync(path.join(assets,'dynamic-voice-pilot.json'),'utf8')));
console.log('Preview-only dynamic voice:',JSON.stringify(dynamicVoice));
const tutorVoice=applyTutorVoicePreview(output,JSON.parse(readFileSync(path.join(assets,'tutor-voice-pilot.json'),'utf8')));
console.log('Preview-only prepared tutor voice:',JSON.stringify(tutorVoice));
const integration=integratePreview(output,doc,JSON.parse(readFileSync(path.join(assets,'lesson-links.json'),'utf8')));
console.log('Preview-only navigation and lesson links:',JSON.stringify(integration));
if(releaseCandidate) console.log('RELEASE_CANDIDATE_OK '+JSON.stringify(sealReleaseCandidate(output,doc)));
console.log('Questions preview: '+doc.articles.length+' candidate articles, '+output+' (not production output)');
