import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
export function applyTutorCopy(bank,plan){
 if(plan.version!==1||!Array.isArray(plan.patches))throw new Error('Invalid tutor copy plan');
 const result=structuredClone(bank),seen=new Set();
 for(const p of plan.patches){
  const id=p.lesson+'/'+p.key;
  if(seen.has(id)||!Object.hasOwn(result,p.lesson)||!['simple','hear','buy','spec','related'].includes(p.key)||typeof p.after!=='string'||!p.after.trim()||result[p.lesson].answers[p.key]?.text!==(plan.canonical===true?p.after:p.before))throw new Error('Invalid tutor patch '+id);
  seen.add(id);result[p.lesson].answers[p.key].text=p.after;
 }
 return result;
}
export function applyTutorVoicePreview(output,plan){
 if(!existsSync(path.join(output,'.questions-preview-only')))throw new Error('Preview marker required');
 const file=path.join(output,'assets/lesson-tutor/approved-answers.json');
 const original=JSON.parse(readFileSync(file,'utf8')),updated=applyTutorCopy(original,plan);
 writeFileSync(file,JSON.stringify(updated,null,2)+'\n');
 return {lessons:new Set(plan.patches.map(x=>x.lesson)).size,patches:plan.patches.length,canonical:plan.canonical===true};
}
