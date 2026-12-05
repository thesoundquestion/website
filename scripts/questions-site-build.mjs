// Canonical Questions generation, pending explicit release admission.
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs';
import path from 'node:path';
import {validateCatalogue,renderIndex,renderQuestion} from './questions-preview-model.mjs';
import {integratePreview} from './questions-preview-integration.mjs';
import {applyTrimPreview} from './questions-preview-trim.mjs';
import {applyVoicePreview} from './questions-preview-voice.mjs';
import {applyDynamicVoicePreview} from './questions-preview-dynamic-voice.mjs';
import {applyTutorVoicePreview} from './questions-preview-tutor-voice.mjs';
import {sealReleaseCandidate} from './questions-release-candidate.mjs';
import {injectAnalytics} from './analytics-build.mjs';
import {assertQuestionsCandidateBuild,assertProductionAdmission} from './questions-publication-admission.mjs';
import {finalizeQuestionsPublication} from './questions-publication-readiness.mjs';
export {assertQuestionsCandidateBuild};
const read=(root,name)=>JSON.parse(readFileSync(path.join(root,'staging','questions',name),'utf8'));
function generateQuestionsPackage(root,output,analytics){
  if(path.basename(output)!=='site-dist'||existsSync(path.join(output,'questions')))throw new Error('Expected clean standard build output');
  const assets=path.join(root,'staging','questions'),doc=validateCatalogue(read(root,'content.json'));
  for(const name of ['lesson-trim-pilot.json','site-voice-pilot.json','dynamic-voice-pilot.json','tutor-voice-pilot.json']){
    if(read(root,name).canonical!==true)throw new Error('Incomplete canonical editorial integration '+name);
  }
  writeFileSync(path.join(output,'.questions-preview-only'),'Canonical candidate, not admitted for publication.\n');
  applyTrimPreview(output,doc,read(root,'lesson-trim-pilot.json'));
  applyVoicePreview(output,read(root,'site-voice-pilot.json'));
  applyDynamicVoicePreview(output,read(root,'dynamic-voice-pilot.json'));
  applyTutorVoicePreview(output,read(root,'tutor-voice-pilot.json'));
  const pages=[['questions/index.html',renderIndex(doc)],...doc.articles.map(a=>['questions/'+a.slug+'/index.html',renderQuestion(doc,a.slug)])];
  for(const [entry,html] of pages){
    const file=path.join(output,entry);
    mkdirSync(path.dirname(file),{recursive:true});
    writeFileSync(file,injectAnalytics(html,entry,analytics));
  }
  for(const name of ['questions-preview.css','questions-preview.mjs','questions-integration.css'])cpSync(path.join(assets,name),path.join(output,'assets',name));
  const integration=integratePreview(output,doc,read(root,'lesson-links.json'));
  return {...sealReleaseCandidate(output,doc),integration};
}

export function generateQuestionsCandidate(root,output,analytics){
  assertQuestionsCandidateBuild(root,{});
  return generateQuestionsPackage(root,output,analytics);
}
export function generateQuestionsApprovedRelease(root,output,analytics,env){
  assertProductionAdmission(root,env);
  const candidate=generateQuestionsPackage(root,output,analytics);
  return finalizeQuestionsPublication(root,output,candidate,env);
}
