// Preview-only authoring model. Do not publish this catalogue without editorial admission.
export const categories = ['Amplification','Digital & Sources','Speakers & Room','Headphones','Vinyl & Analog','Listening & Perception','Recording & Production','Practical Setup'];
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const plain = v => typeof v === 'string' && v.trim().length > 0;
const texts = v => Array.isArray(v) && v.length > 0 && v.every(plain);
const keys = (value, permitted) => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).every(k => permitted.includes(k));
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const localPattern = /^\/(?:[a-z0-9-]+\/)+(?:#[a-zA-Z0-9_-]+)?$/;
function secureSource(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
}
export function validateCatalogue(doc) {
  assert(keys(doc,['version','articles']) && doc.version === 1 && Array.isArray(doc.articles) && doc.articles.length > 0, 'Invalid catalogue');
  const slugs = new Set();
  for (const a of doc.articles) {
    assert(keys(a,['slug','category','title','summary','aliases','answer','sections','sources','links','related','videos']), 'Unexpected article fields');
    assert(plain(a.slug) && slugPattern.test(a.slug) && !slugs.has(a.slug), 'Invalid or duplicate slug');
    slugs.add(a.slug);
    assert(categories.includes(a.category) && plain(a.title) && plain(a.summary) && texts(a.aliases) && texts(a.answer), 'Incomplete article '+a.slug);
    assert(Array.isArray(a.sources) && a.sources.length > 0, 'Missing evidence sources '+a.slug);
    const ids = new Set();
    for (const s of a.sources) {
      assert(keys(s,['id','title','url','note']) && plain(s.id) && slugPattern.test(s.id) && !ids.has(s.id) && plain(s.title) && plain(s.note) && secureSource(s.url), 'Invalid or duplicate source '+a.slug);
      ids.add(s.id);
    }
    assert(Array.isArray(a.sections) && a.sections.length > 0, 'Missing explanation '+a.slug);
    const used = new Set();
    for (const s of a.sections) {
      assert(keys(s,['title','paragraphs','sources','technical','comparisons']) && plain(s.title) && texts(s.paragraphs) && (s.technical===undefined||texts(s.technical)) && Array.isArray(s.sources) && new Set(s.sources).size === s.sources.length && s.sources.every(id => ids.has(id)), 'Invalid section or evidence pointer '+a.slug);
      assert(s.comparisons===undefined||(Array.isArray(s.comparisons)&&s.comparisons.length>0&&s.comparisons.every(c=>keys(c,['name','reputation','explanation','sources'])&&plain(c.name)&&plain(c.reputation)&&plain(c.explanation)&&Array.isArray(c.sources)&&new Set(c.sources).size===c.sources.length&&c.sources.every(id=>s.sources.includes(id)))), 'Invalid reputation comparison '+a.slug);
      s.sources.forEach(id=>used.add(id));
    }
    assert(used.size === ids.size, 'Unlinked evidence source '+a.slug);
    assert(a.videos===undefined||(Array.isArray(a.videos)&&a.videos.length>0&&new Set(a.videos.map(v=>v.id+':'+v.start)).size===a.videos.length&&a.videos.every(v=>keys(v,['episode','id','title','duration','start','thumbnail','description'])&&Number.isInteger(v.episode)&&v.episode>0&&/^[A-Za-z0-9_-]{11}$/.test(v.id)&&plain(v.title)&&Number.isInteger(v.duration)&&Number.isInteger(v.start)&&v.start>=0&&v.start<v.duration&&v.thumbnail==='/assets/episode-thumbnails/episode-'+v.episode+'.webp'&&plain(v.description))), 'Invalid related video '+a.slug);
    assert(Array.isArray(a.links) && a.links.length > 0 && a.links.every(l=>keys(l,['label','href']) && plain(l.label) && typeof l.href === 'string' && localPattern.test(l.href)), 'Invalid related link '+a.slug);
    assert(new Set(a.links.map(l=>l.href)).size === a.links.length, 'Duplicate related link '+a.slug);
  }
  for(const a of doc.articles) {
    assert(Array.isArray(a.related) && a.related.length>0 && a.related.length<=3 && new Set(a.related).size===a.related.length && a.related.every(id=>id!==a.slug && slugs.has(id)), 'Invalid related questions '+a.slug);
  }
  return doc;
}
const e = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p = value => value.map(v=>'<p>'+e(v)+'</p>').join('\n');
const route = slug => '/questions/'+slug+'/';
const nav = [['/decoder/','Lessons'],['/questions/','Questions'],['/labs/','Labs'],['/tools/','Tools'],['/library/','Library'],['/about/','About'],['/connect/','Connect']].map(([href,label])=>'<a href="'+href+'"'+(href==='/questions/'?' aria-current="location"':'')+'>'+label+'</a>').join('');
function page(title,desc,main,script=false) {
  return '<!doctype html>\n<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta name="robots" content="noindex,nofollow"><meta name="description" content="'+e(desc)+'"><title>'+e(title)+' | The Sound Question</title><link rel="stylesheet" href="/assets/styles.css"><link rel="stylesheet" href="/assets/questions-preview.css"><link rel="stylesheet" href="/assets/lesson-video-links.css"></head><body><a class="skip-link" href="#main">Skip to content</a><div class="site-shell"><header class="site-header"><div class="container header-inner"><a class="brand" href="/" aria-label="The Sound Question home"><img src="/assets/mark.svg" width="42" height="42" alt=""><span>The Sound <b>Question</b></span></a><nav class="main-nav" aria-label="Primary navigation">'+nav+'</nav><details class="mobile-nav"><summary>Menu</summary><nav aria-label="Mobile primary navigation">'+nav+'</nav></details></div></header><main id="main" tabindex="-1" class="q-main"><div class="container"><p class="q-preview-note">Development preview · candidate content, not approved for publication</p></div>'+main+'</main><footer class="site-footer tsq-footer-compact"><div class="container tsq-footer-inner"><span>© 2026 The Sound Question · Free to explore</span><nav aria-label="Policies"><a href="/privacy/">Privacy</a><a href="/content-use/">Content Use &amp; Attribution</a></nav></div></footer></div>'+(script?'<script type="module" src="/assets/questions-preview.mjs"></script>':'')+'</body></html>\n';
}
export function renderIndex(doc) {
  validateCatalogue(doc);
  const active = categories.filter(c=>doc.articles.some(a=>a.category===c));
  const cards = doc.articles.map(a=>'<li class="q-card" data-question data-category="'+e(a.category)+'" data-search="'+e([a.title,a.summary,a.category,...a.aliases].join(' '))+'"><span class="q-category">'+e(a.category)+'</span><h2><a href="'+route(a.slug)+'">'+e(a.title)+'</a></h2><p>'+e(a.summary)+'</p></li>').join('\n');
  return page('The Questions','Common audio questions explained, with practical examples and supporting evidence.',
    '<section class="container q-intro"><p class="section-kicker">THE SOUND QUESTION</p><h1>The <span class="gradient-text">Questions</span></h1><p class="lead">Does a better CD player sound different? Do you need more power? What does adding a sub actually change? Let’s look at the things we wonder about when we listen to music or put a system together.</p><p>Start wherever you like. If you want the principles behind an answer, the <a href="/decoder/">lessons</a> are there to help.</p></section><section class="container q-discovery" aria-labelledby="q-browse"><h2 id="q-browse">Find a question</h2><div class="q-controls" data-controls hidden><div><label for="q-search">Search questions</label><input id="q-search" type="search" placeholder="e.g. DAC, receiver, subwoofer" autocomplete="off"></div><div><label for="q-topic">Topic</label><select id="q-topic"><option value="">All topics</option>'+active.map(c=>'<option value="'+e(c)+'">'+e(c)+'</option>').join('')+'</select></div><button type="button" data-reset>Clear filters</button></div><p role="status" aria-live="polite" data-count>'+doc.articles.length+' questions</p><p data-empty hidden>No matching questions. Try a different term or clear the filters.</p><ul class="q-grid">'+cards+'</ul></section>',true);
}
export function renderQuestion(doc,slug) {
  validateCatalogue(doc);
  const a = doc.articles.find(x=>x.slug===slug);
  assert(a,'Unknown article');
  const n = new Map(a.sources.map((s,i)=>[s.id,i+1]));
  const citations = ids => ids.length ? '<p class="q-citations">Sources: '+ids.map(id=>'<a href="#source-'+n.get(id)+'" aria-label="Source '+n.get(id)+'">['+n.get(id)+']</a>').join(' ')+'</p>' : '';
  const comparison = items => items?'<ul class="q-brand-comparisons" aria-label="Brand reputation and what to check">'+items.map(c=>'<li><h3>'+e(c.name)+'</h3><p class="q-reputation"><strong>Reputation:</strong> '+e(c.reputation)+'</p><p>'+e(c.explanation)+'</p>'+citations(c.sources)+'</li>').join('')+'</ul>':'';
  const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  const videos=a.videos?'<aside class="tsq-lesson-videos" aria-label="Related YouTube videos">'+a.videos.map(v=>{const full='https://www.youtube.com/watch?v='+v.id,clip=full+'&t='+v.start+'s';return '<article class="tsq-lesson-video" data-episode="'+v.episode+'"><a class="tsq-lesson-video-thumb" href="'+e(clip)+'" aria-label="Watch Episode '+v.episode+' from '+clock(v.start)+' on YouTube"><img src="'+e(v.thumbnail)+'" width="480" height="270" alt="" decoding="async"><span class="tsq-lesson-video-play" aria-hidden="true">▶</span></a><div class="tsq-lesson-video-copy"><p class="tsq-video-kicker">RELATED VIDEO · EPISODE '+v.episode+'</p><strong class="tsq-lesson-video-title">'+e(v.title)+'</strong><p>'+e(v.description)+'</p><div class="tsq-lesson-video-actions"><a href="'+e(clip)+'">Watch discussion ('+clock(v.start)+')</a><a href="'+e(full)+'">Full episode ('+clock(v.duration)+')</a></div></div></article>'}).join('')+'</aside>':'';
  const body = a.sections.map(s=>'<section><h2>'+e(s.title)+'</h2>'+p(s.paragraphs)+comparison(s.comparisons)+(s.technical?'<details class="q-technical"><summary>Supporting technical detail</summary>'+p(s.technical)+'</details>':'')+citations(s.sources)+'</section>').join('\n');
  const sources = a.sources.map((s,i)=>'<li id="source-'+(i+1)+'" tabindex="-1"><a href="'+e(s.url)+'" rel="noopener noreferrer">'+e(s.title)+'</a><p>'+e(s.note)+'</p></li>').join('\n');
  const links = a.links.map(l=>'<li><a href="'+e(l.href)+'">'+e(l.label)+'</a></li>').join('\n');
  const related = a.related.map(id=>{const target=doc.articles.find(x=>x.slug===id);return '<li><a href="'+route(id)+'">'+e(target.title)+'</a></li>';}).join('\n');
  return page(a.title,a.summary,'<article class="container q-article"><p class="q-breadcrumb"><a href="/questions/">The Questions</a> / '+e(a.category)+'</p><h1>'+e(a.title)+'</h1><div class="q-answer">' +p(a.answer)+'</div>'+videos+body+'<section class="q-related"><h2>Explore the principle</h2><ul>'+links+'</ul></section><section class="q-related" aria-labelledby="q-related-title"><h2 id="q-related-title">Related questions</h2><ul>'+related+'</ul></section><details class="q-evidence" open><summary>Evidence and further reading</summary><ol>'+sources+'</ol></details><nav class="page-endnav" aria-label="End-of-page navigation"><a class="page-endnav-primary" href="/questions/">Explore more questions →</a><a href="#">↑ Back to top</a></nav></article>',true);
}
