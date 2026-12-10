// Publish tracked website runtime files only; preserve engineering/tests in Git.
import { copyFileSync, existsSync, mkdirSync, rmSync, lstatSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { analyticsConfig, injectAnalytics } from './analytics-build.mjs';
import {assertQuestionsCandidateBuild,generateQuestionsCandidate,generateQuestionsApprovedRelease} from './questions-site-build.mjs';
import {assertProductionAdmission} from './questions-publication-admission.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publishing=Boolean(process.env.CF_PAGES||process.env.TSQ_PUBLISH_RELEASE);
if(publishing)assertProductionAdmission(root,process.env);
else assertQuestionsCandidateBuild(root,process.env);
// Never publish a stale projection or a partially updated inventory.
// This is a read-only preflight; regeneration remains an explicit development step.
execFileSync(process.execPath,['scripts/build-equipment-catalog.mjs','--check'],
  {cwd:root,stdio:'pipe'});
// Every release path must enforce the legacy/new-record review boundary.
execFileSync(process.execPath,['scripts/audit-equipment-certification.mjs','--check'],
  {cwd:root,stdio:'pipe'});
// The Pages Functions bundler needs an ESM form of the same approved-answer
// data the browser loads as JSON; refuse any stale or independently edited copy.
execFileSync(process.execPath,['scripts/build-tutor-bank-module.mjs','--check'],
  {cwd:root,stdio:'pipe'});
const output = path.join(root, 'site-dist');
const analytics = analyticsConfig(process.env);
const routes = new Set([
  'about', 'connect', 'content-use', 'decoder', 'journey', 'lab', 'labs',
  'library', 'privacy', 'system-builder', 'system-check', 'tools', 'assets', 'equipment',
]);
const rootFiles = new Set(['index.html', '404.html', 'robots.txt', 'sitemap.xml', '_redirects', '_routes.json', '_headers', 'favicon.ico', 'favicon-96x96.png']);
const runtimeExt = new Set([
  '.html', '.css', '.js', '.mjs', '.json', '.svg', '.webp', '.png',
  '.jpg', '.jpeg', '.gif', '.ico', '.woff', '.woff2', '.pdf', '.txt',
]);
const mediaExt = new Set(['.wav', '.flac', '.mp3', '.ogg', '.aiff', '.aif', '.m4a', '.mp4', '.webm']);
// A shared inventory is the only source of published preset projections.
// Both legacy consumers must receive generated, checked records.
const equipmentRuntime = new Set([
  'equipment/catalog.generated.json',
  'equipment/legacy-presets.generated.js',
  'equipment/compare-details.generated.js',
  'equipment/catalog-core.mjs',
  'equipment/catalog-client.mjs',
  'equipment/builder-catalog-options.mjs',
  'equipment/catalog-legacy-adapters.mjs',
 'equipment/builder-catalog-options.mjs',
  'equipment/price-tiers.mjs',
  'equipment/price-tier-client.mjs',
  'equipment/price-preference.mjs',
  'equipment/price-tiers.generated.json',
  // Phase 2 is review-only, but its isolated draft preview needs this module.
  'equipment/comparison-model.mjs',
  'equipment/recording-chain-check.mjs',
  'equipment/headphone-use-reviews.mjs',
  'equipment/headphone-chain-check.mjs'
]);
// Release only the exactly approved 59-page illustrated handbook.
const retiredHandbook = 'library/make-audio-make-sense/make-audio-make-sense.pdf';
const illustratedHandbook = 'library/make-audio-make-sense/make-audio-make-sense-illustrated.pdf';
const approvedPumpImage = 'assets/illustrations/tsq-pump-taps-approved.png';
const approvedPumpImageSha256 = 'df1c51dc0ab6c3b82468873110131617825865bc21a604883e1a4fffcde4a1da';
const illustratedHandbookExpectedSize = 12018958;
const illustratedHandbookExpectedSha256 = 'd647ee22a1931adf45e8cf72fd25792fb10d12a8017e64d54ca105209cfeee77';
/* Allow only explicitly reviewed, checked full-band MP3 examples. Keep the
 * default deny rule for every other audio/video file, including raw stems. */
const approvedMedia = new Map([
  ['assets/audio/formats/light-128.mp3','7ea7d336bc5bb8011aa560aa3394beef6384ba295c51c9a8a8bd66521b011777'],
  ['assets/audio/formats/light-320.mp3','7c7d8ed8ff588af53537a37580af8212209ed3b15ea456e0739a31e7cd36b445'],
  ['assets/audio/formats/diva-128.mp3','b37ad76293aec0020da3697f0051fa03ef70dc30b727b6b8ec625b0295256f9d'],
  ['assets/audio/formats/diva-320.mp3','b1d87b86ac97d63cfff783d1a0fc15a756fa0485a4b1b48dd572e0483766a1c2'],
]);

// Release only the exact lossless clips verified for Experiment 05.
const speakerMedia = new Map([
  ['assets/speaker-comparison/episode-sequence.flac','bfcdfe6f6d0b4ce9a77c7e595338d2ab8d65569f1393e053cb3130230fb7cf7b'],
  ['assets/speaker-comparison/speaker-a.flac','bf07c4743e2a137dbdbea8338185c6c395d6c9859bdb43a57479493c9c9e332b'],
  ['assets/speaker-comparison/speaker-b.flac','d5109ee591e3ef70d704939ced0a02e41d7ef43913fbc4d54fc4d55ad9643c9c'],
  ['assets/speaker-comparison/speaker-c.flac','d38b6b44c5e8d8b2c31dd2e670dfe4730a1a731a7c928fc6d8f29560c2dcf4e6'],
  ['assets/speaker-comparison/speaker-d.flac','9b92209dc6d1121c3b0caa94a2c7f368221041d449d53392d0c60cd001f8869f'],
]);

// Explicitly admitted Equipment Listening Lab. The fixed catalog digest
// binds every allowed audio hash, trim, byte count, frame count and selection.
const labPrefix='labs/equipment/';
const labCatalogPath=labPrefix+'catalog.json';
const labCatalogBytes=readFileSync(path.join(root,labCatalogPath));
const labCatalogDigest='10342cdb5d136229175ee386f1d36c13c34a9ec2d5d5c5f60aac29eaf90ae92b';
if(createHash('sha256').update(labCatalogBytes).digest('hex')!==labCatalogDigest) throw new Error('Equipment Lab catalog digest changed');
const labDoc=JSON.parse(labCatalogBytes);
const equipmentLabMedia=new Map(), equipmentLabSizes=new Map();
if(labDoc.pages.length!==16||labDoc.pages.reduce((n,p)=>n+Object.keys(p.options).length,0)!==232) throw new Error('Incomplete Equipment Lab');
for(const p of labDoc.pages)for(const v of Object.values(p.options)){
  if(!/^[a-f0-9]{64}$/.test(v.sha256)||v.url!=='audio/'+v.sha256+'.flac'||!Number.isInteger(v.bytes)||v.bytes<=0||v.bytes>25*1024*1024||!Number.isInteger(v.frames)||v.frames<=0)throw new Error('Invalid Equipment Lab asset');
  const entry=labPrefix+v.url;
  if(equipmentLabSizes.has(entry)&&equipmentLabSizes.get(entry)!==v.bytes)throw new Error('Conflicting asset size');
  equipmentLabMedia.set(entry,v.sha256);equipmentLabSizes.set(entry,v.bytes);
}
if(equipmentLabMedia.size!==135)throw new Error('Incomplete Equipment Lab media set');
const equipmentLabGraphics=new Map([
  ['labs/equipment/graphics/03_filter_responses.png','f67e0f0d8129786824a186120181b434db3f245f98360f25e5a81b08891a6592'],
  ['labs/equipment/graphics/07_headphone_impedance.png','ac4357d387e619f11e5392a4804c7672f5d8bffd604cb0b05440eee83f87a668'],
]);

const git = process.env.TSQ_GIT_EXECUTABLE || 'git';
const raw = execFileSync(git, ['ls-files', '-z'], { cwd: root });
const tracked = raw.toString('utf8').split('\0').filter(Boolean);
if (tracked.length < 80) throw new Error('Too few Git-tracked files in checkout; refusing empty publish');

const files = [];
for (const entry of tracked) {
  if (entry.startsWith('/') || entry.includes('\\') || entry.split('/').includes('..')) {
    throw new Error('Unsafe Git path: ' + entry);
  }
  const parts = entry.split('/');
  const ext = path.extname(entry).toLowerCase();
  const inPublicRoute = parts.length > 1 && routes.has(parts[0]);
  const topLevel = parts.length === 1 &&
    (rootFiles.has(entry) || /^[a-f0-9]{32}\.txt$/i.test(entry));
  if (!inPublicRoute && !topLevel) continue;
  if (parts[0] === 'equipment' && !equipmentRuntime.has(entry)) continue;
  if (entry === retiredHandbook) continue; // Preserve in Git history, but do not serve the retired three-page edition.
  const mediaHash = approvedMedia.get(entry) ?? speakerMedia.get(entry) ?? equipmentLabMedia.get(entry);
  if (mediaExt.has(ext) && !mediaHash) throw new Error('Publication of unapproved audio/video blocked: ' + entry);
  if (!topLevel && !runtimeExt.has(ext) && !mediaHash) continue;
  if (parts.some(p => p.startsWith('.'))) continue;
  const from = path.join(root, ...parts);
  if (!existsSync(from)) throw new Error('Tracked runtime file absent: ' + entry);
  if (!lstatSync(from).isFile()) throw new Error('Non-regular runtime file: ' + entry);
  if (entry === approvedPumpImage) {
    const digest = createHash('sha256').update(readFileSync(from)).digest('hex');
    if (digest !== approvedPumpImageSha256) throw new Error('Approved pump illustration hash mismatch: '+entry);
  }
  if (entry === illustratedHandbook) {
    const fileSize = statSync(from).size;
    if (fileSize !== illustratedHandbookExpectedSize) throw new Error('Wrong illustrated handbook file size: ' + fileSize);
    const digest = createHash('sha256').update(readFileSync(from)).digest('hex');
    if (digest !== illustratedHandbookExpectedSha256) throw new Error('Wrong illustrated handbook SHA-256; refusing unapproved PDF');
  }
  if (equipmentLabGraphics.has(entry) && createHash('sha256').update(readFileSync(from)).digest('hex')!==equipmentLabGraphics.get(entry)) throw new Error('Equipment Lab graphic hash mismatch: '+entry);
  if(equipmentLabSizes.has(entry)&&statSync(from).size!==equipmentLabSizes.get(entry))throw new Error('Equipment Lab asset size mismatch: '+entry);
  if (mediaHash) {
    const maxMediaBytes = (equipmentLabMedia.has(entry) ? 25 : speakerMedia.has(entry) ? 12 : 2) * 1024 * 1024;
    if (statSync(from).size > maxMediaBytes) throw new Error('Approved media unexpectedly large: ' + entry);
    const digest = createHash('sha256').update(readFileSync(from)).digest('hex');
    if (digest !== mediaHash) throw new Error('Approved media hash changed: ' + entry);
  }

  files.push({ entry, from });
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
let maxBytes = 0;
for (const {entry, from} of files) {
  const dest = path.join(output, ...entry.split('/'));
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(from, dest);
  if (analytics && entry.endsWith('.html')) {
    const original = readFileSync(dest, 'utf8');
    const instrumented = injectAnalytics(original, entry, analytics);
    if (instrumented !== original) writeFileSync(dest, instrumented, 'utf8');
  }
  // Git for Windows can convert tracked SVG text to CRLF during checkout.
  // Restore the canonical LF bytes only for the three measured waveform
  // diagrams, then enforce their ORIGINAL SHA-256 values below. This does
  // not relax their integrity checks or affect any other asset/binary file.
  if (/^assets\/waveforms\/mastering-(?:dynamic|moderate|brickwalled)\.svg$/.test(entry)) {
    const checkedOut = readFileSync(dest, 'utf8');
    if (checkedOut.includes('\r\n')) writeFileSync(dest, checkedOut.replace(/\r\n/g, '\n'), 'utf8');
  }
  maxBytes = Math.max(maxBytes, statSync(dest).size);
}
if (files.length > 20000) throw new Error('Cloudflare Free 20,000-file quota exceeded');
if (maxBytes > 25 * 1024 * 1024) throw new Error('Cloudflare Pages 25 MiB per-file limit exceeded');
const required = [
 '_headers', labCatalogPath, labPrefix+'index.html', labPrefix+'player.js', labPrefix+'lab.css', ...equipmentLabMedia.keys(), ...equipmentLabGraphics.keys(),
 'index.html', '_routes.json', 'favicon.ico', 'favicon-96x96.png', 'assets/styles.css', 'assets/lesson-tutor/approved-answers.json',
 'decoder/index.html', 'decoder/technical-glossary/index.html', approvedPumpImage, 'labs/index.html', 'lab/index.html',
 'lab/mastering/index.html', 'labs/formats/index.html', 'tools/index.html', 'system-check/index.html', 'system-check/compare/index.html', 'system-check/compare/expanded.mjs',
 'system-builder/index.html', 'system-builder/headphone-options.mjs', 'system-builder/recommendations.mjs', 'system-builder/creating/index.html',
 'system-builder/creating/app.mjs', 'system-builder/creating/build-recommendations.mjs', 'system-builder/goal-chain-engine.mjs',
 'system-builder/goal-chain-builder.css', 'equipment/catalog.generated.json',
 'equipment/legacy-presets.generated.js', 'equipment/compare-details.generated.js',
 'equipment/catalog-core.mjs', 'equipment/catalog-client.mjs',
 'equipment/catalog-legacy-adapters.mjs',
 'equipment/price-tiers.mjs', 'equipment/price-tier-client.mjs', 'equipment/price-preference.mjs',
 'equipment/price-tiers.generated.json', 'equipment/comparison-model.mjs',
 'tools/equipment-comparison-preview/index.html',
 'tools/equipment-comparison-preview/preview.mjs',
 'tools/equipment-comparison-preview/style.css',
 'equipment/recording-chain-check.mjs', 'equipment/headphone-chain-check.mjs',
 'tools/chain-check-preview/index.html',
 'tools/chain-check-preview/preview.mjs',
 'tools/chain-check-preview/style.css', illustratedHandbook,
 'labs/abx/index.html', 'assets/abx-equipment.js', 'assets/abx-lab.js', 'assets/abx-lab.css',
 'labs/four-speaker-test/index.html', 'labs/four-speaker-test/player.css', 'labs/four-speaker-test/player.js',
 'assets/speaker-comparison/manifest.json', ...speakerMedia.keys(),
 'assets/lab-readiness.js', 'assets/lab-readiness.css',
 'assets/format-comparison-engine.js',
 'assets/community-board.js', 'assets/community-board.css',
 'assets/share-site.js', 'library/curators-listening-room/index.html',
 'assets/waveforms/mastering-provenance.json',
 'assets/waveforms/mastering-dynamic.svg',
 'assets/waveforms/mastering-moderate.svg',
 'assets/waveforms/mastering-brickwalled.svg',
];
for (const file of required) {
 if (!existsSync(path.join(output, ...file.split('/')))) throw new Error('Required runtime file missing: ' + file);
}
// Only the optional tutor API is permitted to run through Pages Functions.
const functionRoutes = JSON.parse(readFileSync(path.join(output,'_routes.json'),'utf8'));
if(functionRoutes.version!==1 || JSON.stringify(functionRoutes.include)!==JSON.stringify(['/api/lesson-tutor']) ||
   JSON.stringify(functionRoutes.exclude)!==JSON.stringify([])) throw new Error('Unsafe Pages Functions routing');
// Waveform images must be measured from actual published master audio once,
// never generated with browser-side audio downloads on initial page visit.
const waveformManifest = JSON.parse(readFileSync(path.join(output, 'assets/waveforms/mastering-provenance.json'),'utf8'));
if (waveformManifest.bins !== 960 || waveformManifest.channels !== 2 ||
    !/signed min\/max and RMS/.test(waveformManifest.method||'')) throw new Error('Unverified mastering waveform provenance');
for (const kind of ['dynamic','moderate','brickwalled']) {
 const entry = waveformManifest.sources?.[kind];
 const pathName = 'assets/waveforms/mastering-'+kind+'.svg';
 if (!entry || entry.svg !== '/'+pathName || !/^[a-f0-9]{64}$/.test(entry.sha256||'') ||
     !(entry.duration_seconds >= 39 && entry.duration_seconds <= 41) ||
     entry.frames !== 1764000) throw new Error('Missing mastering waveform source record: '+kind);
 const local = path.join(output,pathName);
 if (statSync(local).size > 120000) throw new Error('Oversized mastering waveform: '+kind);
 const actual = createHash('sha256').update(readFileSync(local)).digest('hex');
 if (actual !== entry.svg_sha256) throw new Error('Mastering waveform mismatch: '+kind);
}
if ([...approvedMedia.keys()].some(file => !existsSync(path.join(output, ...file.split('/'))))) throw new Error('Approved MP3 asset missing from public build');
const candidate=publishing?generateQuestionsApprovedRelease(root,output,analytics,process.env):generateQuestionsCandidate(root,output,analytics);
console.log('PUBLIC_BUILD_OK trackedFiles=' + files.length + ' maxBytes=' + maxBytes + ' output=site-dist candidate='+JSON.stringify(candidate));
