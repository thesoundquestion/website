import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const check=(v,m)=>{if(!v)throw new Error(m);};
export function applyDynamicCopy(source,patch){
  check(typeof patch.before==='string'&&patch.before.length>0&&typeof patch.after==='string'&&patch.after.length>0&&patch.before!==patch.after,'Invalid dynamic voice patch');
  check(!/['"\\\r\n\x60]/.test(patch.before)&&! /['"\\\r\n\x60]/.test(patch.after),'Unsafe dynamic copy replacement');
  check(source.split(patch.before).length===2,'Nonunique dynamic copy match: '+patch.path+' '+patch.before);
  // Only permit a substring within a single quoted string literal on one line.
  const at=source.indexOf(patch.before),line=source.slice(source.lastIndexOf('\n',at)+1,source.indexOf('\n',at)===-1?source.length:source.indexOf('\n',at));
  const literals=[...line.matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g)].filter(m=>m[0].includes(patch.before));
  check(literals.length===1,'Replacement must be within one literal: '+patch.path);
  const next=source.replace(patch.before,patch.after);
  check(next.replace(patch.after,patch.before)===source,'Nonreversible dynamic replacement: '+patch.path);
  return next;
}
export function recoverDynamicBaseline(source,patches){
  let original=source;
  for(const patch of [...patches].reverse()){
    check(original.split(patch.after).length===2,'Nonunique canonical dynamic copy: '+patch.path);
    const before=original.replace(patch.after,patch.before);
    check(applyDynamicCopy(before,patch)===original,'Canonical dynamic replay mismatch: '+patch.path);
    original=before;
  }
  return original;
}
export function applyDynamicVoicePreview(output,plan){
  check(existsSync(path.join(output,'.questions-preview-only')),'Preview marker required');
  check(plan.version===1&&Array.isArray(plan.patches),'Invalid dynamic voice plan');
  const files=new Map();
  if(plan.canonical===true){
    for(const name of new Set(plan.patches.map(p=>p.path))){
      check(/^(system-builder|system-check|tools|assets|labs)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(m?js)$/.test(name),'Invalid dynamic voice path');
      const file=path.join(output,name);
      recoverDynamicBaseline(readFileSync(file,'utf8'),plan.patches.filter(p=>p.path===name));
      execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
    }
    return {files:new Set(plan.patches.map(p=>p.path)).size,patches:plan.patches.length,canonical:true};
  }
  for(const p of plan.patches){
    check(/^(system-builder|system-check|tools|assets|labs)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(m?js)$/.test(p.path),'Invalid dynamic voice path');
    const file=path.join(output,p.path);
    files.set(file,applyDynamicCopy(files.get(file)??readFileSync(file,'utf8'),p));
  }
  for(const [file,content] of files){
    writeFileSync(file,content);
    execFileSync(process.execPath,['--check',file],{stdio:'pipe'});
  }
  return {files:files.size,patches:plan.patches.length};
}
