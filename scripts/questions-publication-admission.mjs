// Release admission is separate from an environment flag and from deployment.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
const admissionPath='staging/questions/release-admission.json';
const stateAt=root=>JSON.parse(readFileSync(path.join(root,admissionPath),'utf8'));
const check=(v,m)=>{if(!v)throw new Error(m);};
const git=(root,args)=>execFileSync('git',args,{cwd:root,maxBuffer:32*1024*1024});
export function releaseTreeDigest(root,ref='HEAD'){
 const entries=git(root,['ls-tree','-r','-z',ref]).toString('utf8').split('\0').filter(Boolean);
 check(entries.some(e=>e.slice(e.indexOf('\t')+1)===admissionPath),'Missing tracked admission record');
 // Only the separate approval record is excluded. Every other tracked file,
 // including tests and build scripts, must match the reviewed tree.
 return createHash('sha256').update(entries.filter(e=>e.slice(e.indexOf('\t')+1)!==admissionPath).join('\0')+'\0').digest('hex');
}
export function validateApprovedAdmission(state,env,treeDigest,reviewedDigest,clean){
 check(state?.version===1&&state.status==='approved','Questions release not admitted: do not publish this candidate');
 check(env.TSQ_PUBLISH_RELEASE==='1','Explicit publication flag required');
 check(!env.CF_PAGES||env.CF_PAGES_BRANCH==='main','Cloudflare preview publication is not permitted');
 check(typeof state.ownerApproval==='string'&&state.ownerApproval.trim().length>0,'Missing owner approval reference');
 check(/^[0-9a-f]{40}$/.test(state.reviewedHead||'')&&/^[0-9a-f]{64}$/.test(state.approvedTreeDigest||''),'Invalid exact release identity');
 check(clean,'Tracked working tree is not clean');
 check(treeDigest===state.approvedTreeDigest&&reviewedDigest===state.approvedTreeDigest,'Reviewed tree mismatch');
 return state;
}
export function assertProductionAdmission(root,env){
 const state=stateAt(root);
 check(state?.version===1&&state.status==='approved','Questions release not admitted: do not publish this candidate');
 check(env.TSQ_PUBLISH_RELEASE==='1','Explicit publication flag required');
 check(/^[0-9a-f]{40}$/.test(state.reviewedHead||''),'Invalid reviewed head');
 const clean=git(root,['status','--porcelain','--untracked-files=no']).toString('utf8').trim()==='';
 return validateApprovedAdmission(state,env,releaseTreeDigest(root),releaseTreeDigest(root,state.reviewedHead),clean);
}
export function assertQuestionsCandidateBuild(root,env){
 const state=stateAt(root);
 if(env.CF_PAGES||env.TSQ_PUBLISH_RELEASE)throw new Error('Questions release not admitted: do not publish this candidate');
 if(state.version!==1||!['pending','approved'].includes(state.status))throw new Error('Invalid Questions release admission state');
 // Local review builds remain non-deployable even after recorded admission.
 return state;
}
