// Offline, production-shaped candidate acceptance: targeted accessibility and actual visitor journeys.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const doc=JSON.parse(readFileSync(new URL('../staging/questions/content.json',import.meta.url),'utf8'));
const base=process.env.TSQ_QUESTIONS_PREVIEW_URL||'http://127.0.0.1:8767';
const browser=await chromium.launch({channel:'chrome',headless:true});
const routes=['/questions/',...doc.articles.map(a=>'/questions/'+a.slug+'/')];
const journeys=[
 ['Existing receiver / no unnecessary purchase','avr-vs-stereo-amplifier','/system-check/'],
 ['Vinyl newcomer','phono-preamp','/system-builder/vinyl/'],
 ['Digital listener','cd-player-sound-quality','/system-builder/digital/'],
 ['Bass troubleshooting','subwoofer-main-speakers','/system-check/subwoofer/'],
 ['Measurement-oriented listener','amplifier-speaker-matching','/decoder/speaker-frequency-response/#amp-load-visual'],
 ['Curious listener / audible comparison','lossless-audibility','/labs/formats/'],
 ['Preference and evidence','measurements-vs-listening','/labs/four-speaker-test/'],
 ['Listening method','blind-listening','/labs/abx/'],
 ['Brand comparison','brand-sound','/decoder/speaker-frequency-response/']
];
let pages=0,journeyCount=0;
try{
 for(const width of [320,390,768,1365]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const p=await context.newPage();
  const errors=[],broken=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.url().startsWith(base+'/')&&r.status()>=400)broken.push(r.status()+' '+r.url());});
  async function visit(route){
   const response=await p.goto(base+route,{waitUntil:'load'});
   assert.equal(response.status(),200,width+' '+route);
  }
  for(const route of routes){
   await visit(route);
   const result=await p.evaluate(()=>{
    const visible=el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
    const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
    return {lang:document.documentElement.lang,main:document.querySelectorAll('main').length,h1:document.querySelectorAll('h1').length,
     duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),
     unnamed:[...document.querySelectorAll('a,button,input,select,summary')].filter(visible).filter(e=>!((e.getAttribute('aria-label')||e.textContent||'').trim()||e.labels?.length||e.querySelector('img[alt]:not([alt=""])'))).map(e=>e.outerHTML.slice(0,180)),
     overflow:document.documentElement.scrollWidth-innerWidth};
   });
   assert.equal(result.lang,'en-CA',route);assert.equal(result.main,1,route);assert.equal(result.h1,1,route);
   assert.deepEqual(result.duplicateIds,[],route);assert.deepEqual(result.unnamed,[],route);
   assert.ok(result.overflow<=1,width+' '+route+' overflow '+result.overflow);
   assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),'https://thesoundquestion.com'+route);
   await p.keyboard.press('Tab');
   assert.equal(await p.evaluate(()=>document.activeElement.className),'skip-link',route+' first keyboard stop');
   await p.keyboard.press('Enter');
   assert.equal(await p.evaluate(()=>document.activeElement.id),'main',route+' skip focus');
   if(route!=='/questions/'){
    const a=doc.articles.find(x=>route==='/questions/'+x.slug+'/');
    assert.ok(await p.locator('.q-answer').isVisible(),route);
    assert.equal(await p.locator('.q-evidence li').count(),a.sources.length);
    const videoCards=p.locator('.tsq-lesson-video');
    assert.equal(await videoCards.count(),(a.videos||[]).length,route+' related video count');
    for(const [i,v] of (a.videos||[]).entries()){
      const card=videoCards.nth(i);assert.ok(await card.isVisible());
      assert.equal(await card.locator('a.tsq-lesson-video-thumb').getAttribute('href'),'https://www.youtube.com/watch?v='+v.id+'&t='+v.start+'s');
      assert.ok(await card.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0),route+' thumbnail');
    }
    if(a.slug==='brand-sound')assert.equal(await p.locator('.q-brand-comparisons li').count(),10);
    const technical=p.locator('.q-technical');
    assert.equal(await technical.count(),a.sections.filter(s=>s.technical).length);
    for(const disclosure of await technical.all()){
      assert.equal(await disclosure.evaluate(e=>e.open),false,route+' technical detail initially collapsed');
      const control=disclosure.locator(':scope > summary');await control.focus();await control.press('Enter');
      assert.equal(await disclosure.evaluate(e=>e.open),true,route+' technical detail keyboard open');
      assert.ok(await disclosure.locator('p').first().isVisible());await control.press('Space');
      assert.equal(await disclosure.evaluate(e=>e.open),false,route+' technical detail keyboard close');
    }
    const evidence=p.locator('.q-evidence'),summary=evidence.locator(':scope > summary');
    await p.waitForFunction(()=>document.querySelector('.q-evidence').open===false);
    await summary.focus();
    assert.ok(await summary.evaluate(el=>document.activeElement===el),route+' evidence summary focus');
    await summary.press('Enter');
    await p.waitForFunction(()=>document.querySelector('.q-evidence').open===true);
    await summary.press('Space');
    await p.waitForFunction(()=>document.querySelector('.q-evidence').open===false);
    assert.equal(await evidence.evaluate(e=>e.open),false,route+' keyboard disclosure');
    const citation=p.locator('.q-citations a').first();
    await p.evaluate(()=>{window.__tsqSourceHashSeen=false;window.addEventListener('hashchange',()=>{window.__tsqSourceHashSeen=true;},{once:true});});
    await citation.focus();await p.keyboard.press('Enter');
    await p.waitForFunction(()=>window.__tsqSourceHashSeen===true);
    const hash=new URL(p.url()).hash;
    assert.match(hash,/^#source-\d+$/);
    assert.equal(await p.evaluate(()=>document.activeElement.id),hash.slice(1),route+' citation focus');
    assert.ok(await p.locator(hash).isVisible(),route);
    // Fragment navigation can cause the browser to reveal an ancestor disclosure.
    // Verify a fresh deep link independently of native keyboard toggling above.
    await p.goto(base+route+hash,{waitUntil:'load'});
    assert.ok(await p.locator(hash).isVisible(),route+' direct source link');
   }else{
    const search=p.getByRole('searchbox',{name:'Search questions'});
    await search.focus();await p.keyboard.type('receiver AVR');
    assert.ok(await p.locator('[data-question]:visible').count()>0);
    await search.fill('no such audio question zzz');
    assert.equal(await p.locator('[data-question]:visible').count(),0);
    assert.ok(await p.locator('[data-empty]').isVisible());
    const reset=p.getByRole('button',{name:'Clear filters'});
    await reset.focus();await p.keyboard.press('Enter');
    assert.equal(await p.locator('[data-question]:visible').count(),doc.articles.length);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'q-search');
    assert.ok(await p.getByRole('combobox',{name:'Topic'}).isVisible());
   }
   pages++;
  }
  // A real navigation action, not a direct goto of the destination, for each visitor intent.
  for(const [name,slug,destination] of journeys){
   await visit('/questions/'+slug+'/');
   const link=p.locator('.q-related a').and(p.locator('a[href="'+destination+'"]'));
   assert.equal(await link.count(),1,name);
   await link.focus();await p.keyboard.press('Enter');
   await p.waitForURL(base+destination);
   assert.ok(await p.locator('h1').first().isVisible(),name);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+8),width+' '+name+' destination overflow');
   await p.goBack();
   assert.equal(new URL(p.url()).pathname,'/questions/'+slug+'/',name+' return');
   journeyCount++;
  }
  await visit('/decoder/amplifier-power/');
  const mobile=p.locator('.site-header .mobile-nav');
  const nav=await mobile.isVisible()?mobile:p.locator('.site-header .main-nav');
  if(await mobile.isVisible()){await mobile.locator('summary').focus();await p.keyboard.press('Enter');}
  const q=nav.locator('a[href="/questions/"]');await q.focus();await p.keyboard.press('Enter');
  await p.waitForURL(base+'/questions/');
  assert.deepEqual(errors,[],width+' JS errors');
  assert.deepEqual(broken,[],width+' missing local resources');
  console.log('QUESTIONS_ACCEPTANCE_WIDTH_OK '+width+' pages='+routes.length+' journeys='+journeys.length);
  await context.close();
 }
 console.log('QUESTIONS_ACCEPTANCE_OK pages='+pages+' journeys='+journeyCount);
}finally{await browser.close();}
