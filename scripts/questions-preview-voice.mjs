// Site-wide editorial calibration: copied preview only, exact old prose required.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {applyTrim} from './questions-preview-trim.mjs';
export function applyVoicePreview(output,plan){
  if(!existsSync(path.join(output,'.questions-preview-only')))throw new Error('Preview marker required');
  if(plan.version!==1||!Array.isArray(plan.patches))throw new Error('Invalid voice plan');
  const seen=new Set(),pages=new Set();
  for(const patch of plan.patches){
    if(!/^(?:[a-z0-9-]+\/)*index\.html$/.test(patch.path)||seen.has(patch.id)||!patch.preserve)throw new Error('Invalid voice patch '+patch.id);
    seen.add(patch.id);pages.add(patch.path);
    const file=path.join(output,patch.path);
    writeFileSync(file,applyTrim(readFileSync(file,'utf8'),patch));
  }
  return {patches:seen.size,pages:pages.size};
}
