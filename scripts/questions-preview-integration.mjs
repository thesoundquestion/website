// Add discovery links to the copied preview only. Never run on tracked production files.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
const e=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const require=(condition,message)=>{if(!condition)throw new Error(message);};
const link='<a href="/questions/">Questions</a>';
const card='<a href="/questions/"><strong>The Questions</strong><small>Common audio questions, explained. Find out what matters before changing your gear.</small><span class="home-quick-art" aria-hidden="true"><svg viewBox="0 0 120 70" focusable="false"><path class="home-art-guide" d="M8 15H112M8 35H112M8 55H112"/><path class="home-art-main" d="M40 21c0-11 10-16 20-16s20 5 20 15c0 9-10 13-15 17s-5 8-5 12"/><circle class="home-art-node" cx="60" cy="61" r="3"/></svg></span><span aria-hidden="true">→</span></a>';
function insertNav(block) {
  if(block.includes('href="/questions/"')) return block;
  const found=[...block.matchAll(/<a\b[^>]*href="\/decoder\/"[^>]*>[\s\S]*?<\/a>/g)];
  require(found.length===1,'Expected one Lessons destination in existing navigation');
  return block.replace(found[0][0],found[0][0]+link);
}
export function integrateHtml(html,relative,doc,links) {
  const slugs=new Map(doc.articles.map(a=>[a.slug,a]));
  const counts={nav:0,home:0,lesson:0};
  const source=html;
  if(relative==='index.html') {
    html=html.replace(/<nav class="home-quick-links"[^>]*>[\s\S]*?<\/nav>/,block=>{
      require(!block.includes('href="/questions/"'),'Homepage already has Questions');
      require(/<a href="\/labs\/">/.test(block),'Homepage Labs entry missing');
      counts.home++;
      return block.replace('<a href="/labs/">',card+'\n  <a href="/labs/">');
    });
    require(counts.home===1,'Homepage entry insertion failed');
  }else{
    html=html.replace(/<nav class="main-nav"[^>]*>[\s\S]*?<\/nav>/g,block=>{counts.nav++;return insertNav(block);});
    html=html.replace(/<details class="mobile-nav">[\s\S]*?<\/details>/g,block=>{counts.nav++;return insertNav(block);});
    require(counts.nav===0||counts.nav===2,'Unexpected navigation multiplicity: '+relative);
  }
  const lesson=relative.match(/^decoder\/([a-z0-9-]+)\/index\.html$/)?.[1];
  if(lesson && links.lessons[lesson]){
    const ids=links.lessons[lesson];
    require(ids.length>0&&ids.length<=3&&new Set(ids).size===ids.length&&ids.every(id=>slugs.has(id)),'Invalid related lesson mapping '+lesson);
    const marker='<!-- LESSON_NAV_BEGIN -->';
    require(source.split(marker).length===2,'Missing or duplicate course nav marker '+lesson);
    const list=ids.map(id=>'<li><a href="/questions/'+id+'/">'+e(slugs.get(id).title)+'</a></li>').join('');
    html=html.replace(marker,'<aside class="container q-lesson-links" aria-labelledby="q-lesson-heading"><h2 id="q-lesson-heading">Questions about this topic</h2><ul>'+list+'</ul></aside>\n'+marker);
    counts.lesson++;
  }
  if(counts.home||counts.nav||counts.lesson){
    // Every integrated preview page is explicitly non-indexable. Original site-dist is untouched.
    if(/<meta\b[^>]*name="robots"[^>]*>/i.test(html)) html=html.replace(/<meta\b[^>]*name="robots"[^>]*>/i,'<meta name="robots" content="noindex,nofollow">');
    else html=html.replace('</head>','<meta name="robots" content="noindex,nofollow">\n</head>');
    html=html.replace('</head>','<link rel="stylesheet" href="/assets/questions-integration.css">\n</head>');
  }
  return {html,counts};
}
export function integratePreview(output,doc,links){
  require(existsSync(path.join(output,'.questions-preview-only')),'Preview marker required');
  require(links.version===1&&links.lessons&&typeof links.lessons==='object','Invalid lesson links schema');
  for(const slug of Object.keys(links.lessons)){
    require(/^[a-z0-9-]+$/.test(slug)&&existsSync(path.join(output,'decoder',slug,'index.html')),'Unknown lesson '+slug);
  }
  const summary={pages:0,nav:0,home:0,lesson:0};
  function walk(dir){
    for(const d of readdirSync(dir,{withFileTypes:true})){
      const full=path.join(dir,d.name);
      if(d.isDirectory()){if(d.name!=='questions'&&d.name!=='assets')walk(full);continue;}
      if(!d.isFile()||!d.name.endsWith('.html'))continue;
      const original=readFileSync(full,'utf8');
      const relative=path.relative(output,full).replaceAll('\\','/');
      const {html,counts}=integrateHtml(original,relative,doc,links);
      if(html!==original){writeFileSync(full,html);summary.pages++;}
      for(const k of Object.keys(counts)) summary[k]+=counts[k];
    }
  }
  walk(output);
  require(summary.home===1&&summary.lesson===Object.keys(links.lessons).length,'Incomplete preview integration');
  return summary;
}
