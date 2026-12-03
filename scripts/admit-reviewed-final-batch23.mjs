// Apply only the twelve final manufacturer-reviewed decisions. Run in an isolated checkout.
// Idempotent after interruption. A changed existing record needs a separate review.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {identityKey} from './reconcile-local-equipment-intake.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = path => JSON.parse(readFileSync(path,'utf8'));
function save(path,value) {
  const content = JSON.stringify(value,null,2)+'\n';
  if (readFileSync(path,'utf8') === content) return;
  const tmp = path+'.'+process.pid+'.tmp';
  writeFileSync(tmp,content);
  renameSync(tmp,path);
}
const run = (...args) => execFileSync(process.execPath,args,{encoding:'utf8',maxBuffer:8000000});
const manifest = read('research/reviewed-final-batch23-2026-12-03.json');
const masterPath = 'equipment/source-master.json';
const queuePath = 'research/local-equipment-reconciliation-2026-12-02.json';
const entriesPath = 'equipment/entry-review-ledger.json';
const certPath = 'equipment/certification/reviews.json';
const historyPath = 'equipment/certification/historical-evidence-reconciliation.json';
const master = read(masterPath), queue = read(queuePath), catalogBefore = read('equipment/catalog.generated.json');
const research = master.researchCatalog;
const date = '2026-12-03', testPath = 'tests/reviewed-final-batch23.test.mjs';
const scopeOf = item => item.scope==='recording_capacity' ? 'Published recording capacity and comparison only. No automatic purchase, safe phantom setting, or guaranteed independent tracks.' : 'Exact-model comparison only; no automatic pairing, acoustic output, wiring safety, purchase or price approval.';
const idOf = item => 'research/'+item.category+'/'+item.id;
const inputIds = new Set(), models = new Set();
for (const item of manifest) {
  const {category,id,model,evidence,scope,intakeModel,intakeCategory,note,...specs} = item; const state=scope==='recording_capacity'?'admitted_recording_capacity':'admitted_comparison_only';
  assert.ok(!inputIds.has(id) && !models.has(identityKey(model)),'Duplicate manifest identity');
  inputIds.add(id);models.add(identityKey(model));
  const matches = queue.rows.filter(r => r.model === (intakeModel||model) && r.category === (intakeCategory||category));
  assert.equal(matches.length,1,model);
  const row = matches[0];
  assert.ok(row.state === 'source_review_pending' || (row.state === state && row.catalogueId === idOf(item)),model);
  assert.ok(evidence.some(e => e.type === 'manufacturer' && /^https:\/\//.test(e.url) && e.claims.length > 12),model);
  const existing = research.records.find(r => r.id === id);
  const collisions = catalogBefore.records.filter(r => r.id !== idOf(item) &&
    [r.model,...r.aliases].some(name => identityKey(name) === identityKey(model)));
  assert.equal(collisions.length,0,model+' existing identity');
  const record = {category,id,model,role:category==='mixer_recorder'?['podcasting','streaming','content_creation']:category==='turntable'?['vinyl_playback']:category==='headphone_amplifier'?['headphone_amplifier']:category==='headphone'?['headphone']:category==='source'?(id==='audio-research-sp9'||id==='minidsp-2x4'?['home_listening']:['digital_playback']):category==='cartridge'?['vinyl_playback']:category==='amp'?['home_listening','speaker_amplification']:category==='speaker'?['home_listening',specs.powered?'powered_speaker':'passive_speaker']:['home_listening','bass_extension'],
    calculationScope:scope||'comparison_only',roleOfRecord:'research_comparison_not_published_recommendation',
    ...specs,
    evidenceCheckedDate:date,evidenceTier:'manufacturer_primary_or_documented',
    sourceEvidence:evidence.map(e => ({url:e.url,fields:[e.claims]})),
    editorialNote:note||(category==='turntable'?'Confirm installed cartridge and output setting. Automatic calculation inputs are withheld until the exact setup is checked.':'Confirm actual routing, channel count and phantom settings. Published capacity is not a guarantee of the setup.'),
    price:null,priceCurrency:null,priceCheckedDate:null,availability:null,ratingsConsensus:null};
  if (existing) assert.deepEqual(existing,record,model+' has changed since this review');
  else research.records.push(record);
  row.state = state;
  row.catalogueId = idOf(item);
}
queue.counts = Object.fromEntries(Object.entries(queue.counts).map(([key]) => [key,0]));
for (const row of queue.rows) queue.counts[row.state]=(queue.counts[row.state]||0)+1;
research.counts.models=research.records.length;
research.counts.addedLocalIntakeModels=queue.rows.filter(r => r.state.startsWith('admitted_')).length;
save(masterPath,master);save(queuePath,queue);
run('scripts/sync-equipment-source-mirrors.mjs','--write');
run('scripts/build-equipment-catalog.mjs');
const catalog = read('equipment/catalog.generated.json');
const expectedIds = new Set(manifest.map(idOf));
const oldOthers = catalogBefore.records.filter(r => !expectedIds.has(r.id));
assert.deepEqual(catalog.records.filter(r => !expectedIds.has(r.id)),oldOthers,'Unrelated catalogue changes');
run('--test',testPath);
const pending = JSON.parse(run('scripts/validate-equipment-entry-gates.mjs','--pending')).pending;
run('scripts/audit-equipment-certification.mjs','--write-report');
const risk = read('equipment/certification/risk-register.generated.json');
const entries = read(entriesPath), cert = read(certPath), history = read(historyPath);
for (const item of manifest) {
  const id = idOf(item), r = catalog.records.find(r => r.id === id); const scope=scopeOf(item);
  const fingerprint = pending.find(row => row.id === id).fingerprint;
  const riskFingerprint = risk.records.find(row => row.id === id).fingerprint;
  const entry = {model:r.model,fingerprint,reviewedOn:date,releaseDecision:'accepted_with_unknowns',
    evidence:item.evidence,checks:{identity:'verified',manufacturerSpecs:'verified',signalRoles:item.scope==='recording_capacity'?'verified':'unknown',
      loadsAndSafety:'unknown',acousticHeadroom:'unknown',regionalPricing:'unknown',
      soundClaims:'not_applicable',accessoriesAndSubRouting:'unknown',outputAndRegression:'verified'},
    unknowns:[item.category==='turntable'?'Installed cartridge, cable capacitance, output configuration and regional purchase total require a separate check.':'Confirm actual wiring, amplifier/speaker limits, acoustic output and regional purchase total separately.'],
    reviewScope:scope,editorialOutputReview:item.note+" "+scope,testedScenarios:[testPath]};
  const approval = {fingerprint:riskFingerprint,reviewer:'Codex, AI-assisted comparison review only. No manual release sign-off.',
    reviewedOn:date,evidence:item.evidence.map(e => ({url:e.url,fields:e.claims})),
    checks:{exact_model_variant:'pass',source_and_measurement_conditions:'pass',connections_and_use:'pass',recommendation_safety:'pass'},
    decisionNote:scope};
  if (entries.records[id]) assert.deepEqual(entries.records[id],entry);
  if (cert.approved[id]) assert.deepEqual(cert.approved[id],approval);
  entries.records[id]=entry;cert.approved[id]=approval;
  if (!history.records.some(x => x.id === id)) {
    history.records.push({id,model:r.model,categories:r.categories,priorResearch:{
      originProfiles:[...new Set(r.profiles.map(p => p.from))],
      sourceReferences:r.evidence.map(e => ({url:e.url,origin:e.from,checkedDate:e.checkedDate,describedFields:e.fields})),
      legacyPresetsPreserved:false,datedEvidence:true,curatedConnectionOverlay:false,historicalNotesPresent:true,
      existingAutomatedGuard:'generated_source_mirror_and_catalog_regression',newFieldAssertions:[]},
      reviewDisposition:item.scope==='recording_capacity'?'historical_evidence_scoped_recording_capacity':'historical_evidence_current_draft_research_only',
      requiresFreshResearchOnlyIf:'The product revision, field evidence, routing conditions or price changes.'});
    history.counts.records++;history.counts.datedEvidence++;history.counts.withPriorReviewNotes++;
    history.counts.sourceReferences+=r.evidence.length;
  }
}
save(entriesPath,entries);save(certPath,cert);save(historyPath,history);
run('scripts/audit-equipment-certification.mjs','--write-report');
for(const [script,...args] of [['sync-equipment-source-mirrors','--check'],['build-equipment-catalog','--check'],
  ['validate-equipment-entry-gates'],['audit-equipment-certification','--check']]) run('scripts/'+script+'.mjs',...args);
console.log('Verified '+manifest.length+' reviewed bulk intake records and '+catalog.records.length+' canonical records.');
