// Reversible candidate copy edits; exact old text must match before editing a preview.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
const check=(condition,message)=>{if(!condition)throw new Error(message);};
export function applyTrim(html,patch){
  check(typeof patch.before==='string'&&patch.before.length>0&&typeof patch.after==='string'&&patch.after.length>0&&patch.before!==patch.after,'Bad patch '+patch.id);
  check(html.split(patch.before).length===2,'Expected one exact source match '+patch.id);
  const next=html.replace(patch.before,patch.after);
  for(const m of html.matchAll(/\bid="([^"]+)"/g)) check(next.includes('id="'+m[1]+'"'),'Lost anchor '+m[1]+' in '+patch.id);
  for(const m of patch.before.matchAll(/href="([^"]+)"/g)) check(next.includes('href="'+m[1]+'"'),'Lost existing link '+m[1]+' in '+patch.id);
  check(JSON.stringify([...html.matchAll(/<script\b[\s\S]*?<\/script>/gi)].map(m=>m[0]))===JSON.stringify([...next.matchAll(/<script\b[\s\S]*?<\/script>/gi)].map(m=>m[0])),'Changed scripts '+patch.id);
  return next;
}
export function applyTrimPreview(output,doc,plan){
  check(existsSync(path.join(output,'.questions-preview-only')),'Preview marker required');
  check(plan.version===1&&Array.isArray(plan.patches),'Invalid trim plan');
  const ids=new Set(doc.articles.map(a=>a.slug)),unique=new Set();
  for(const patch of plan.patches){
    check(/^[a-z0-9-]+$/.test(patch.lesson)&&!unique.has(patch.id)&&typeof patch.preserve==='string'&&patch.related.every(id=>ids.has(id)),'Invalid trim record '+patch.id);
    unique.add(patch.id);
    const file=path.join(output,'decoder',patch.lesson,'index.html');
    writeFileSync(file,applyTrim(readFileSync(file,'utf8'),patch));
  }
  return {patches:plan.patches.length,lessons:new Set(plan.patches.map(p=>p.lesson)).size};
}
