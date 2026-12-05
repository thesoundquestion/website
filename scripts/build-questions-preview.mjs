// Copy the actual generated package for offline inspection; never generate a divergent preview.
import {cpSync,existsSync,lstatSync,readFileSync,rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const original=path.join(root,'site-dist'),args=process.argv.slice(2);
if(args.some(arg=>arg!=='--release-candidate')||args.length>1)throw new Error('Unknown Questions build option');
const output=path.join(root,'staging',args.length?'questions-release-candidate':'questions-preview-output');
const marker='.questions-release-candidate-only';
if(!existsSync(path.join(original,marker))||!existsSync(path.join(original,'questions','index.html')))throw new Error('Build the canonical candidate package first');
if(existsSync(output)){
  if(lstatSync(output).isSymbolicLink()||!existsSync(path.join(output,'.questions-preview-only')))throw new Error('Refusing to overwrite non-preview directory');
  rmSync(output,{recursive:true});
}
cpSync(original,output,{recursive:true});
console.log('Canonical candidate copy: '+output+' (not deployable)');
