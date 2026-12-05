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
export function recoverTrimBaseline(source,patches){
  let original=source;
  for(const p of [...patches].reverse()){
    check(original.split(p.after).length===2,'Nonunique canonical trim '+p.id);
    const before=original.replace(p.after,p.before);
    check(applyTrim(before,p)===original,'Canonical trim replay mismatch '+p.id);
    original=before;
  }
  return original;
}
export function applyTrimPreview(output,doc,plan){
  check(existsSync(path.join(output,'.questions-preview-only')),'Preview marker required');
  check(plan.version===1&&Array.isArray(plan.patches),'Invalid trim plan');
  const ids=new Set(doc.articles.map(a=>a.slug)),unique=new Set(),grouped=new Map();
  for(const patch of plan.patches){
    check(/^[a-z0-9-]+$/.test(patch.lesson)&&!unique.has(patch.id)&&typeof patch.preserve==='string'&&patch.related.every(id=>ids.has(id)),'Invalid trim record '+patch.id);
    unique.add(patch.id);
    const file=path.join(output,'decoder',patch.lesson,'index.html');
    if(plan.canonical===true){
      if(!grouped.has(file))grouped.set(file,[]);
      grouped.get(file).push(patch);
    }else writeFileSync(file,applyTrim(readFileSync(file,'utf8'),patch));
  }
  if(plan.canonical===true)for(const [file,patches] of grouped)recoverTrimBaseline(readFileSync(file,'utf8'),patches);
  return {patches:plan.patches.length,lessons:new Set(plan.patches.map(p=>p.lesson)).size,canonical:plan.canonical===true};
}
