import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildEquipmentComparison, comparableCategories } from '../equipment/comparison-model.mjs';
import { compareCatalogHandoff } from '../system-builder/compare-handoff.mjs';
import { sharedGearAsLegacyView } from '../system-builder/shared-gear-adapter.mjs';
import { ownedHeadphoneReviews, headphoneReferences } from '../equipment/headphone-use-reviews.mjs';
import { headphoneOutput, assessHeadphoneChain } from '../equipment/headphone-chain-check.mjs';
import { assessRecordingChain } from '../equipment/recording-chain-check.mjs';
import { buildCreatingSystem, CREATING_GOALS } from '../system-builder/creating/build-recommendations.mjs';
import { vinylRoute, VINYL_DESTINATIONS } from '../system-builder/vinyl/engine.mjs';
import { SUB_INPUT_MODELS, SUB_OUTPUT_MODELS, evaluateSubwooferConnection } from '../system-check/subwoofer/engine.mjs';
import { POWERED_ACOUSTIC_RECORDS, poweredEvidenceFor, poweredListeningAssessment } from '../system-builder/powered-output-evidence.mjs';

// Run the mirror, admission and certification gates alongside this runtime audit.
// Pass --matrix to include the evidence and approved scope of each admitted model.
const root = new URL('../', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const tally = (map, key) => map[key] = (map[key] ?? 0) + 1;
const catalog = read('equipment/catalog.generated.json');
const ledger = read('research/local-equipment-reconciliation-2026-12-02.json');
const entry = read('equipment/entry-review-ledger.json').records;
const cert = read('equipment/certification/reviews.json').approved;
const risk = read('equipment/certification/risk-register.generated.json');
const byId = Object.fromEntries(catalog.records.map(record => [record.id, record]));
const byModel = model => catalog.records.find(record => record.model === model || record.aliases.includes(model));
const groups = {};
const findings = {};
const stats = { ids: 0, categories: {}, ledger: {}, risk: risk.counts, pairs: {}, cells: 0, unknownCells: 0, exclusions: {}, headphone: {}, recording: {}, creating: 0, vinyl: {}, subwoofer: {}, powered: {}, noSource: [] };
const note = (key, subject, detail) => {
  const target = findings[key] ??= { count: 0, examples: [] };
  target.count++;
  if (target.examples.length < 12) target.examples.push({subject, detail});
};
const modelRoles = [];
for (const row of ledger.rows) {
  tally(stats.ledger, row.state);
  if (!row.state.startsWith('admitted_')) continue;
  const matches = row.catalogueId ? [byId[row.catalogueId]] : catalog.records.filter(record => record.model === row.model || record.aliases.includes(row.model));
  assert.equal(matches.filter(Boolean).length, 1, row.model);
  const record = matches[0];
  const scopes = record.profiles.flatMap(profile => profile.specifications?.calculationScope || []);
  const expectedScope = {admitted_comparison_only: 'comparison_only', admitted_recording_capacity: 'recording_capacity', admitted_vinyl_route: 'vinyl_signal_route'}[row.state];
  assert.ok(scopes.includes(expectedScope), record.id);
  assert.ok(cert[record.id] && entry[record.id], record.id);
  assert.ok(entry[record.id].evidence?.some(e => e.type === 'manufacturer'), record.id);
  assert.equal(record.pricing.currentPrice, null, record.id);
  const uses = ['published comparison'];
  if (expectedScope === 'recording_capacity') uses.push('owned recording capacity');
  if (expectedScope === 'vinyl_signal_route') uses.push('reviewed vinyl signal route');
  const headphoneProfile = record.profiles.find(profile => profile.category === 'headphone');
  const headphoneReview = ownedHeadphoneReviews[headphoneProfile?.researchId];
  if (headphoneReview) uses.push(headphoneReview.use === 'demand' ? 'owned headphone electrical-demand example' : 'owned headphone load reference');
  const subInput = SUB_INPUT_MODELS[record.model];
  if (subInput) uses.push('documented line-level subwoofer input');
  if (VINYL_DESTINATIONS.some(destination => destination.id === record.id)) uses.push('documented vinyl receiving input');
  if (record.id === 'research/turntable/fluance-rt85') uses.push('reviewed RT85 factory-cartridge route');
  modelRoles.push({id: record.id, intake: row.category, scope: expectedScope, evidence: entry[record.id].evidence.map(e => e.url),
    uses, scopeNote: cert[record.id].decisionNote, certification: cert[record.id].fingerprint});
}
for (const record of catalog.records) {
  assert.ok(record.model && byId[record.id] === record, record.id);
  stats.ids++;
  if (!record.evidence.length) stats.noSource.push(record.id);
  const categories = comparableCategories(record, record);
  assert.deepEqual([...categories].sort(), [...record.categories].sort(), record.id);
  for (const category of categories) {
    (groups[category] ??= []).push(record);
    tally(stats.categories, category);
  }
  const route = compareCatalogHandoff(record);
  if (route) assert.equal(new URL(route, 'https://example.invalid').searchParams.get('left'), record.id);
  for (const profile of record.profiles.filter(profile => profile.specifications?.calculationScope === 'comparison_only')) {
    const projection = sharedGearAsLegacyView(record, profile.category);
    const legacy = record.profiles.some(p => p.category === profile.category && ['system-check/gear.js','system-builder/supplemental-*.mjs'].includes(p.from));
    if (projection && !legacy) {
      assert.deepEqual(projection.values, {}, record.id);
      assert.deepEqual(projection.ratings, [], record.id);
      tally(stats.exclusions, 'legacy_calculator');
    }
    if (profile.category === 'headphone' && !legacy) {
      const observed = headphoneReferences(record);
      const reviewed = ownedHeadphoneReviews[profile.researchId];
      assert.equal(observed.impedance, reviewed ? profile.specifications.nominalImpedanceOhms : null, record.id);
      assert.equal(observed.sensitivity, reviewed?.use === 'demand' ? profile.specifications.sensitivityDb : null, record.id);
      tally(stats.headphone, reviewed?.use ?? 'comparison_only');
    }
  }
}
const enumFields = new Set(['speakerKind','headphoneKind','amplifierKind','sourceKind','sensitivityBasis','speakerSensitivityBasis','usbRecordingMode','outputModes','powerMethod','cartridgeType']);
const enumValues = new Map();
for (const [category, records] of Object.entries(groups)) {
  for (const [i, left] of records.entries()) {
    for (const right of records.slice(i)) {
      const comp = buildEquipmentComparison(left, right, {category});
      assert.equal(comp.status, 'facts_only', left.id);
      tally(stats.pairs, category);
      const rowKeys = comp.rows.map(row => row.key);
      if (new Set(rowKeys).size !== rowKeys.length) note('duplicate_comparison_row', category, rowKeys.filter((key,i) => rowKeys.indexOf(key) < i));
      for (const row of comp.rows) {
        for (const [cell, record] of [[row.left,left],[row.right,right]]) {
          stats.cells++;
          assert.ok(typeof cell.display === 'string' && cell.display.trim(), record.id);
          if (!cell.known) {
            stats.unknownCells++;
            assert.equal(cell.display, 'Not verified', record.id);
            assert.equal(row.directlyComparable, false, record.id);
          }
          assert.doesNotMatch(cell.display, /\[object Object\]|\bNaN\b|\bInfinity\b/, record.id);
          if (left === right && enumFields.has(row.key) && cell.known && /_/.test(cell.display))
            enumValues.set(record.id + ' ' + row.key, cell.display);
        }
      }
    }
  }
  const unrelated = catalog.records.find(record => !comparableCategories(records[0], record).length);
  assert.equal(buildEquipmentComparison(records[0], unrelated).status, 'not_comparable');
}
for (const [subject, value] of enumValues) note('internal_comparison_label', subject, value);
stats.enumValues = [...new Set(enumValues.values())].sort();
const mic = byModel('Shure SM58');
const headphones = groups.headphone;
const providers = catalog.records.filter(headphoneOutput);
for (const device of providers) for (const headphone of headphones) {
  const result = assessHeadphoneChain(catalog, {headphoneId: headphone.id, amplifierId: device.id});
  tally(stats.headphone, result.status);
  assert.ok(result.powerRatingsAtNominalLoad.every(r => r.loadOhms === result.reference.impedance));
}
for (const capture of [...groups.audio_interface,...groups.mixer_recorder]) {
  for (const microphone of groups.microphone) for (const quantity of [1,2,9]) for (const independentTracks of [false,true]) {
    const result = assessRecordingChain(catalog,{captureDeviceId:capture.id,microphoneIds:Array(quantity).fill(microphone.id),independentTracks});
    tally(stats.recording,result.status);
  }
  if (capture.profiles.some(p => p.specifications?.calculationScope === 'recording_capacity')) {
    const num = capture.facts.micPreampCount?.value;
    assert.ok(Number.isInteger(num) && num > 0, capture.id);
    const large = assessRecordingChain(catalog,{captureDeviceId:capture.id,microphoneIds:Array(num+1).fill(mic.id)});
    assert.equal(large.checks[0].status,'known_limit',capture.id);
  }
}
for (const mode of Object.keys(CREATING_GOALS))
  for (const micConnection of ['xlr','usb','camera_trs','phone_trrs'])
    for (const microphoneCount of [1,2,8,32]) {
      const plan = buildCreatingSystem(catalog,{mode,micConnection,microphoneCount,independentTracks:true,includeMonitors:true});
      stats.creating++;
      for (const stage of plan.stages) {
        const options = [stage.pick,...stage.alternatives].filter(item => item?.id);
        for (const {id} of options) assert.ok(byId[id].profiles.every(profile =>
          !['comparison_only','recording_capacity'].includes(profile.specifications?.calculationScope)), id);
      }
    }
const destinationId = 'research/speaker/edifier-mr3-studio';
const deck = byModel('Fluance RT82');
const supportedVinylIds = new Set();
for (const turntable of groups.turntable)
  for (const stage of ['none',...groups.phono_preamp.map(record => record.id)])
    for (const dest of VINYL_DESTINATIONS)
      for (const mode of ['phono','line'])
        for (const input of ['line','phono_mm']) {
          const result = vinylRoute(catalog,{turntableId:turntable.id,cartridge:'factory',mode,stageId:stage,destinationId:dest.id,input,downstreamId:destinationId});
          tally(stats.vinyl,result.status);
          if (result.status === 'documented_route') {
            supportedVinylIds.add(turntable.id);
            supportedVinylIds.add(stage);
          }
          const stageScope = byId[stage]?.profiles.find(p => p.category === 'phono_preamp')?.specifications?.calculationScope;
          if (result.status === 'documented_route' && stageScope === 'comparison_only' && turntable === deck && dest.id === destinationId)
            note('comparison_only_phono_clears_route',stage,{mode,input});
        }
for (const {id,scope} of modelRoles)
  if (scope === 'vinyl_signal_route') assert.ok(supportedVinylIds.has(id), id);
for (const sourceModel of [...Object.keys(SUB_OUTPUT_MODELS),'unlisted'])
  for (const subModel of [...Object.keys(SUB_INPUT_MODELS),'unlisted'])
    for (const mainBassMode of ['default','full','highpass']) {
      const value = evaluateSubwooferConnection({sourceModel,subModel,mainBassMode});
      tally(stats.subwoofer,value.status);
      assert.equal(value.compatible, Boolean(SUB_INPUT_MODELS[subModel] && SUB_OUTPUT_MODELS[sourceModel]));
    }
for (const [name, evidence] of Object.entries(POWERED_ACOUSTIC_RECORDS)) {
  for (const distanceFt of [3,6,15]) for (const level of ['quiet','moderate','high']) {
    const observed = poweredListeningAssessment(evidence,{distanceFt,level});
    tally(stats.powered,observed?.status ?? 'missing_measurement_distance');
  }
  for (const suffix of [' MKIII',' II',' Plus',' USB',' 2']) {
    if (poweredEvidenceFor({model:name + suffix})) note('powered_output_inherited_by_lookalike',name+suffix,name);
  }
}
const head = execFileSync('git', ['rev-parse','HEAD'], {cwd:fileURLToPath(root),encoding:'utf8'}).trim();
const report = {head,stats,findings};
if (process.argv.includes('--matrix')) report.modelRoles = modelRoles;
console.log(JSON.stringify(report,null,2));
if (Object.keys(findings).length) process.exitCode = 1;
