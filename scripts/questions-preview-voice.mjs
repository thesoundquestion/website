// Site-wide editorial calibration: copied preview only, exact old prose required.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {applyTrim} from './questions-preview-trim.mjs';
export function recoverVoiceBaseline(source,patches){
  let original=source;
  for(const p of [...patches].reverse()){
    if(original.split(p.after).length!==2)throw new Error('Nonunique canonical voice copy '+p.id);
    const before=original.replace(p.after,p.before);
    if(applyTrim(before,p)!==original)throw new Error('Canonical voice replay mismatch '+p.id);
    original=before;
  }
  return original;
}
export function applyVoicePreview(output,plan){
  if(!existsSync(path.join(output,'.questions-preview-only')))throw new Error('Preview marker required');
  if(plan.version!==1||!Array.isArray(plan.patches))throw new Error('Invalid voice plan');
  const seen=new Set(),pages=new Set();
  const grouped=new Map();
  for(const patch of plan.patches){
    if(!/^(?:[a-z0-9-]+\/)*index\.html$/.test(patch.path)||seen.has(patch.id)||!patch.preserve)throw new Error('Invalid voice patch '+patch.id);
    seen.add(patch.id);pages.add(patch.path);
    const file=path.join(output,patch.path);
    if(plan.canonical===true){
      if(!grouped.has(file))grouped.set(file,[]);
      grouped.get(file).push(patch);
    }else writeFileSync(file,applyTrim(readFileSync(file,'utf8'),patch));
  }
  if(plan.canonical===true)for(const [file,patches] of grouped)recoverVoiceBaseline(readFileSync(file,'utf8'),patches);
  return {patches:seen.size,pages:pages.size,canonical:plan.canonical===true};
}
