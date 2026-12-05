import {readFileSync,existsSync} from 'node:fs';
const ledger=JSON.parse(readFileSync(new URL('../research/builder-product-acceptance.json',import.meta.url),'utf8'));
const required=['vinyl-complete-chain','digital-complete-chain','powered-complete-chain','headphone-complete-chain','subwoofer-complete-chain','existing-system-upgrade','purchase-completeness','cross-tool-roundtrip',"listening-pa-tv","creating-vocal","creating-songwriter","creating-drums","creating-band","creating-podcast","creating-stream","creating-live","creating-cost-ownership","guide-and-specialist-parity"];
const errors=[];
for(const id of required){
 const rows=ledger.items.filter(r=>r.id===id);
 if(rows.length!==1){errors.push(id+': missing or duplicate acceptance row');continue;}
 const r=rows[0];
 if(r.status!=='passed'){errors.push(id+': '+r.status+' — '+(r.finding||r.scenario));continue;}
 const e=r.evidence;
 if(!e||!e.browserTest||!existsSync(new URL('../'+e.browserTest,import.meta.url))||!e.scenario||!/^([a-f0-9]{40})$/.test(e.validatedCommit||'')||!/^https:\/\/github\.com\/thesoundquestion\/website\/actions\/runs\/\d+$/.test(e.workflowRun||''))errors.push(id+': missing executable browser test or validation evidence');
}
if(errors.length){console.error('Builder product acceptance is OPEN:\n'+errors.join('\n'));process.exitCode=1;}
else console.log('All required product acceptance rows have recorded evidence. Exact release-head CI and browser results must also be green.');
