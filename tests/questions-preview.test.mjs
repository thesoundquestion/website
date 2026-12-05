import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {validateCatalogue,renderIndex,renderQuestion} from '../scripts/questions-preview-model.mjs';
import {normalize,matches} from '../staging/questions/questions-preview.mjs';
const root = path.resolve(import.meta.dirname,'..');
const read = p => readFileSync(path.join(root,p),'utf8');
const doc = JSON.parse(read('staging/questions/content.json'));
test('candidate schema, unique routes and all related destinations resolve',()=>{
  assert.equal(validateCatalogue(doc),doc);
  for(const a of doc.articles) for(const l of a.links){
    const [route,anchor]=l.href.split('#');
    const file=route.slice(1)+'index.html';
    assert.ok(existsSync(path.join(root,file)),l.href);
    if(anchor) assert.ok(read(file).includes('id="'+anchor+'"'),l.href);
  }
});
test('schema rejects duplicate routes, unknown fields, unlinked sources and unsafe URLs',()=>{
  for(const mutate of [
    d=>d.articles.push(d.articles[0]),
    d=>d.articles[0].privateNotes='private',
    d=>d.articles[0].sections[0].sources=['unknown'],
    d=>d.articles[0].sections[0].technical=[],
    d=>d.articles[0].sections[0].comparisons=[{name:'test',reputation:'test',explanation:'test',sources:['unknown']}],
    d=>d.articles[0].videos=[{episode:4,id:'javascript:',title:'test',duration:10,start:20,thumbnail:'/bad',description:'test'}],
    d=>d.articles[0].sources[0].url='javascript:alert(1)',
    d=>d.articles[0].links[0].href='/../secret/',
    d=>d.articles[0].sections.forEach(s=>s.sources=[]),
    d=>d.articles[0].related=[d.articles[0].slug],
    d=>d.articles[0].related=['unknown-question'],
    d=>d.articles[0].answer=[]
  ]){const d=structuredClone(doc);mutate(d);assert.throws(()=>validateCatalogue(d));}
});
test('index renders ordinary links and all candidates without JS; controls are progressive',()=>{
  const h=renderIndex(doc);
  assert.match(h,/name="robots" content="noindex,nofollow"/);
  assert.match(h,/data-controls hidden/);
  assert.match(h,/role="status"/);
  assert.match(h,/label for="q-search"/);
  assert.match(h,/label for="q-topic"/);
  assert.match(h,/<main id="main" tabindex="-1"/);
  for(const a of doc.articles) assert.ok(h.includes('href="/questions/'+a.slug+'/"'));
  assert.equal((h.match(/data-question data-category/g)||[]).length,doc.articles.length);
  assert.doesNotMatch(h,/fetch\(|community\.jsonl|RECOVERY_STATE|reddit\.com/i);
});
test('article has visible answer, source anchors, evidence and working return path',()=>{
  for(const a of doc.articles){
    const h=renderQuestion(doc,a.slug);
    assert.match(h,/class="q-answer"/);
    assert.match(h,/class="q-evidence" open/);
    for(const id of a.related) assert.ok(h.includes('href="/questions/'+id+'/"'));
    assert.match(h,/href="\/questions\/">Explore more questions/);
    assert.match(h,/name="robots" content="noindex,nofollow"/);
    for(let i=1;i<=a.sources.length;i++){assert.ok(h.includes('id="source-'+i+'"'));assert.ok(h.includes('href="#source-'+i+'"'));}
  }
});
test('all author-provided markup is escaped',()=>{
  const d=structuredClone(doc);d.articles[0].title='<script>alert("x")</script>';
  const h=renderIndex(d);
  assert.ok(h.includes('&lt;script&gt;'));
  assert.doesNotMatch(h,/<script>alert/);
});
test('search aliases, accents, multiple terms, category and empty queries',()=>{
  assert.equal(normalize('  ÉQ / High-Pass '),'eq high pass');
  assert.equal(matches('AVR receiver integrated amp','Amplification','receiver AVR','Amplification'),true);
  assert.equal(matches('AVR receiver integrated amp','Amplification','receiver AVR','Speakers & Room'),false);
  assert.equal(matches('CD player digital transport','Digital & Sources','vinyl',''),false);
  assert.equal(matches('subwoofer high-pass filter','Speakers & Room','high pass',''),true);
  assert.equal(matches('subwoofer','Speakers & Room','',''),true);
});
test('canonical package generates candidate Questions through an explicit pending-admission gate, not raw staging files',()=>{
  const build=read('scripts/build-public-site.mjs');
  assert.match(build,/generateQuestionsCandidate\(root,output,analytics\)/);
  assert.doesNotMatch(build.match(/const routes = new Set\(\[[\s\S]*?\]\);/)?.[0]||'missing',/['"]staging['"]/);
  assert.ok(['pending','approved'].includes(JSON.parse(read('staging/questions/release-admission.json')).status));
  assert.match(build,/assertQuestionsCandidateBuild/);
  assert.doesNotMatch(read('sitemap.xml'),/\/questions\//);
  assert.ok(!existsSync(path.join(root,'questions','index.html')));
});

test('preview overlay adds homepage entry and lesson links without removing original content',async()=>{
  const {integrateHtml}=await import('../scripts/questions-preview-integration.mjs');
  const links=JSON.parse(read('staging/questions/lesson-links.json'));
  const home=integrateHtml(read('index.html'),'index.html',doc,links);
  assert.equal(home.counts.home,1);
  assert.match(home.html,/href="\/questions\/"><strong>The Questions/);
  for(const [slug,ids] of Object.entries(links.lessons)){
    const original=read('decoder/'+slug+'/index.html');
    const result=integrateHtml(original,'decoder/'+slug+'/index.html',doc,links);
    assert.equal(result.counts.nav,2);
    assert.equal(result.counts.lesson,1);
    for(const id of ids)assert.ok(result.html.includes('href="/questions/'+id+'/"'));
    const navMarker='<!-- LESSON_NAV_BEGIN -->';
    assert.equal(result.html.split(navMarker).length,original.split(navMarker).length);
    for(const id of original.matchAll(/\bid="([^"]+)"/g))assert.ok(result.html.includes('id="'+id[1]+'"'));
  }
});

test('trim pilot uses exact source text and preserves anchors, existing links and scripts',async()=>{
  const {applyTrim,recoverTrimBaseline}=await import('../scripts/questions-preview-trim.mjs');
  const plan=JSON.parse(read('staging/questions/lesson-trim-pilot.json'));
  assert.equal(plan.canonical,true);
  const lessons=new Set(plan.patches.map(p=>p.lesson));
  for(const lesson of lessons){
    const canonical=read('decoder/'+lesson+'/index.html'),patches=plan.patches.filter(p=>p.lesson===lesson);
    let original=recoverTrimBaseline(canonical,patches);
    assert.notEqual(original,canonical);
    for(const p of patches){
      original=applyTrim(original,p);
      for(const id of p.related)assert.ok(doc.articles.some(a=>a.slug===id));
    }
    assert.equal(original,canonical);
  }
  assert.equal(lessons.size,27);
});

test('site-wide voice calibration patches preserve exact anchors, links, scripts and markup outside selected prose',async()=>{
  const {applyTrim}=await import('../scripts/questions-preview-trim.mjs');
  const {recoverVoiceBaseline}=await import('../scripts/questions-preview-voice.mjs');
  const plan=JSON.parse(read('staging/questions/site-voice-pilot.json'));
  assert.equal(plan.canonical,true);
  const pages=new Map();
  for(const file of new Set(plan.patches.map(p=>p.path))){
    const canonical=read(file),patches=plan.patches.filter(p=>p.path===file);
    let original=recoverVoiceBaseline(canonical,patches);
    assert.notEqual(original,canonical);
    for(const p of patches)original=applyTrim(original,p);
    assert.equal(original,canonical);
    pages.set(file,canonical);
  }
  assert.equal(pages.size,new Set(plan.patches.map(p=>p.path)).size);
  assert.ok(pages.size>=58);
});

test('dynamic voice replacements only change reversible literal prose',async()=>{
  const {applyDynamicCopy,recoverDynamicBaseline}=await import('../scripts/questions-preview-dynamic-voice.mjs');
  const plan=JSON.parse(read('staging/questions/dynamic-voice-pilot.json'));
  assert.equal(plan.canonical,true);
  const pages=new Map();
  for(const file of new Set(plan.patches.map(p=>p.path))){
    const canonical=read(file),patches=plan.patches.filter(p=>p.path===file);
    let original=recoverDynamicBaseline(canonical,patches);
    assert.notEqual(original,canonical);
    for(const p of patches)original=applyDynamicCopy(original,p);
    assert.equal(original,canonical);
    pages.set(file,canonical);
  }
  assert.equal(pages.size,new Set(plan.patches.map(p=>p.path)).size);
  assert.ok(pages.size>=9);
  assert.throws(()=>applyDynamicCopy('const status=ready;', {path:'example',before:'ready',after:'waiting'}));
});

test('prepared tutor voice preserves all routing, answer keys, examples, links and identifiers',async()=>{
 const {applyTutorCopy}=await import('../scripts/questions-preview-tutor-voice.mjs');
 const bank=JSON.parse(read('assets/lesson-tutor/approved-answers.json'));
 const plan=JSON.parse(read('staging/questions/tutor-voice-pilot.json'));
 assert.equal(plan.canonical,true);
 assert.deepEqual(applyTutorCopy(bank,plan),bank);
 assert.equal(new Set(plan.patches.map(p=>p.lesson)).size,27);
 assert.equal(plan.patches.filter(p=>p.key==='simple').length,27);
 const baseline=structuredClone(bank);
 for(const p of plan.patches){assert.equal(bank[p.lesson].answers[p.key].text,p.after);baseline[p.lesson].answers[p.key].text=p.before;}
 assert.deepEqual(applyTutorCopy(baseline,{...plan,canonical:false}),bank);
 assert.throws(()=>applyTutorCopy(baseline,plan));
 assert.throws(()=>applyTutorCopy(bank,{...plan,canonical:false}));
 const mixed=structuredClone(bank),first=plan.patches[0];
 mixed[first.lesson].answers[first.key].text=first.before;
 assert.throws(()=>applyTutorCopy(mixed,plan));
 assert.equal(read('deployment/lesson-tutor/approved-answers.generated.js'),'// AUTO-GENERATED from assets/lesson-tutor/approved-answers.json.\n// Shared approved teaching text; update the JSON source and regenerate this file together.\n// Plain JavaScript avoids Wrangler Pages\' older JSON import-attributes parser.\nexport default '+JSON.stringify(bank,null,2)+';\n');
 assert.throws(()=>applyTutorCopy(bank,{version:1,patches:[{lesson:'sound-basics',key:'simple',before:'not original',after:'changed'}]}));
});

test('combined lesson editorial overlay preserves original graphics, media, interactive controls and destinations on all 27 lessons',async()=>{
  const {applyTrim}=await import('../scripts/questions-preview-trim.mjs');
  const {integrateHtml}=await import('../scripts/questions-preview-integration.mjs');
  const trims=JSON.parse(read('staging/questions/lesson-trim-pilot.json')).patches;
  const voice=JSON.parse(read('staging/questions/site-voice-pilot.json')).patches;
  const links=JSON.parse(read('staging/questions/lesson-links.json'));
  const lessons=[...new Set(trims.map(p=>p.lesson))];
  assert.equal(lessons.length,27);
  const blocks=html=>[...html.matchAll(/<(svg|script|audio|video|canvas|iframe)\b[\s\S]*?<\/\1>/gi)].map(m=>m[0]);
  const controls=html=>[...html.matchAll(/<(?:img|source|input|button|select|textarea)\b[^>]*>/gi)].map(m=>m[0]);
  const anchors=html=>new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  const destinations=html=>new Set([...html.matchAll(/\bhref="([^"]+)"/g)].map(m=>m[1]));
  for(const lesson of lessons){
    const file='decoder/'+lesson+'/index.html';
    const {recoverVoiceBaseline}=await import('../scripts/questions-preview-voice.mjs');
    const canonical=read(file),voicePatches=voice.filter(p=>p.path===file),trimPatches=trims.filter(p=>p.lesson===lesson);
    const {recoverTrimBaseline}=await import('../scripts/questions-preview-trim.mjs');
    const voiceOnly=recoverTrimBaseline(canonical,trimPatches);
    const original=recoverVoiceBaseline(voiceOnly,voicePatches);
    let next=original;
    for(const p of trimPatches)next=applyTrim(next,p);
    for(const p of voicePatches)next=applyTrim(next,p);
    assert.equal(canonical,next,lesson+' canonical/overlay ordering parity');
    assert.deepEqual(blocks(next),blocks(original),lesson+' graphics/media/script parity');
    assert.deepEqual(controls(next),controls(original),lesson+' input/media/control parity');
    const integrated=integrateHtml(next,file,doc,links).html;
    for(const id of anchors(original))assert.ok(anchors(integrated).has(id),lesson+' lost anchor '+id);
    const migrated=new Map(trimPatches.flatMap(p=>Object.entries(p.movedLinks||{})));
    for(const href of destinations(original)){
      if(migrated.has(href)){
        const article=doc.articles.find(a=>a.slug===migrated.get(href));
        assert.ok(article?.sources.some(s=>s.url===href),lesson+' lost migrated source '+href);
        assert.ok(renderQuestion(doc,article.slug).includes('href="'+href.replaceAll('&','&amp;')+'"'),lesson+' missing rendered migrated source '+href);
        assert.ok(!destinations(integrated).has(href),lesson+' still retains migrated destination '+href);
      }else assert.ok(destinations(integrated).has(href),lesson+' lost destination '+href);
    }
    assert.deepEqual(blocks(integrated),blocks(original),lesson+' integrated graphics/media/script parity');
    assert.deepEqual(controls(integrated),controls(original),lesson+' integrated input/media/control parity');
  }
});

test('conversational explanations keep detailed test conditions optional and migrate model shopping out of lessons',()=>{
  const article=doc.articles.find(a=>a.slug==='avr-vs-stereo-amplifier');
  const main=[...article.answer,...article.sections.flatMap(s=>s.paragraphs)].join(' ');
  const detail=article.sections.flatMap(s=>s.technical||[]).join(' ');
  assert.doesNotMatch(main,/72\.7|123 watts|resistive loads|2\.3 dB/);
  assert.match(detail,/123 watts/);
  assert.match(detail,/72\.7 watts/);
  assert.match(detail,/2\.3 dB/);
  assert.match(renderQuestion(doc,article.slug),/<details class="q-technical"><summary>Supporting technical detail<\/summary>/);
  const lesson=read('decoder/speaker-frequency-response/index.html');
  assert.doesNotMatch(lesson,/Examples of what to check on individual models|Optional shopping context/);
  assert.match(lesson,/id="brand-guide"/);
  const plan=JSON.parse(read('staging/questions/lesson-trim-pilot.json'));
  const migration=plan.patches.find(p=>p.id==='FR06-model-context');
  assert.equal(Object.keys(migration.movedLinks).length,6);
  for(const [url,slug] of Object.entries(migration.movedLinks)){
    assert.ok(!lesson.includes(url));
    assert.ok(doc.articles.find(a=>a.slug===slug).sources.some(s=>s.url===url));
  }
  assert.equal(doc.articles.length,26);
  assert.ok(doc.articles.flatMap(a=>a.sections).filter(s=>s.technical).length>=25);
});

test('dedicated brand question consolidates visible amplifier and speaker reputations, model evidence and lesson discovery',()=>{
 const a=doc.articles.find(a=>a.slug==='brand-sound'),h=renderQuestion(doc,a.slug);
 assert.equal(a.sections[0].comparisons.length,4);assert.equal(a.sections[1].comparisons.length,6);
 for(const name of ['Yamaha','Marantz','Denon','Tube amplifiers','Klipsch','Cerwin-Vega','JBL','KEF','Bowers & Wilkins'])assert.ok(a.sections.flatMap(s=>s.comparisons||[]).some(c=>c.name.includes(name)),name);
 assert.match(h,/class="q-brand-comparisons"/);assert.match(h,/Reputation:/);
 assert.match(read('decoder/speaker-frequency-response/index.html'),/href="\/questions\/brand-sound\/"/);
 for(const source of ['yamaha-as501','marantz-40n','klipsch-rp600m-ii','yamaha-hs','cerwin-xls15','kef-r3-meta'])assert.ok(a.sources.some(s=>s.id===source),source);
});
test('Questions video cards reuse published lesson episode metadata and validated timestamps',()=>{
 const register=JSON.parse(read('research/lesson-video-links.json'));let count=0;
 for(const a of doc.articles)for(const v of a.videos||[]){
  const episode=register.episodes.find(x=>x.ep===v.episode);
  assert.ok(episode,a.slug);assert.equal(v.id,episode.id);assert.equal(v.title,episode.title);assert.equal(v.duration,episode.duration);assert.equal(v.thumbnail,episode.thumbnail);
  assert.ok(Object.values(register.lessons).flat().some(x=>x[0]===v.episode&&x[1]===v.start));
  assert.ok(existsSync(path.join(root,v.thumbnail.slice(1))));
  const h=renderQuestion(doc,a.slug);
  assert.ok(h.includes('https://www.youtube.com/watch?v='+v.id+'&amp;t='+v.start+'s'));
  assert.ok(h.includes('src="'+v.thumbnail+'"'));assert.match(h,/class="tsq-lesson-video"/);
  count++;
 }
 assert.equal(doc.articles.filter(a=>a.videos).length,12);assert.equal(count,15);
});
