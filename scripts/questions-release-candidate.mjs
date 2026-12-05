// Production-shaped, non-deployable candidate metadata and package verification.
import {readFileSync,writeFileSync,readdirSync,existsSync,lstatSync,statSync} from 'node:fs';
import path from 'node:path';
const origin='https://thesoundquestion.com';
const check=(v,m)=>{if(!v)throw new Error(m);};
const e=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(root,file)=>readFileSync(path.join(root,file),'utf8');
export function releaseMetadata(html,route,title,description){
  check(/^\/questions\/(?:[a-z0-9-]+\/)?$/.test(route),'Invalid canonical route');
  check(!/<link\b[^>]*rel="canonical"/i.test(html),'Duplicate canonical metadata');
  check(html.split('</head>').length===2,'Missing page head');
  const url=origin+route;
  const metadata=[
    '<link rel="canonical" href="'+url+'">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="The Sound Question">',
    '<meta property="og:title" content="'+e(title+' | The Sound Question')+'">',
    '<meta property="og:description" content="'+e(description)+'">',
    '<meta property="og:url" content="'+url+'">',
    '<meta name="twitter:card" content="summary">',
    '<link rel="icon" type="image/svg+xml" href="/assets/mark.svg">'
  ].join('\n');
  return html.replace('</head>',metadata+'\n</head>');
}
export function extendSitemap(xml,routes){
  check(xml.split('</urlset>').length===2,'Invalid existing sitemap');
  check(new Set(routes).size===routes.length,'Duplicate new routes');
  for(const r of routes)check(/^\/questions\/(?:[a-z0-9-]+\/)?$/.test(r)&&!xml.includes('<loc>'+origin+r+'</loc>'),'Invalid or duplicate sitemap route '+r);
  return xml.replace('</urlset>',routes.map(r=>'  <url><loc>'+origin+r+'</loc></url>').join('\n')+'\n</urlset>');
}
export function sealReleaseCandidate(root,doc){
  check(['questions-release-candidate','site-dist'].includes(path.basename(root))&&existsSync(path.join(root,'.questions-preview-only'))&&!lstatSync(root).isSymbolicLink(),'Isolated release candidate marker required');
  const pages=[{route:'/questions/',title:'The Questions',description:'Common audio questions explained, with practical examples and supporting evidence.'},...doc.articles.map(a=>({route:'/questions/'+a.slug+'/',title:a.title,description:a.summary}))];
  for(const {route,title,description} of pages){
    const f=path.join(root,route.slice(1),'index.html');
    writeFileSync(f,releaseMetadata(readFileSync(f,'utf8'),route,title,description));
  }
  const sitemap=extendSitemap(read(root,'sitemap.xml'),pages.map(p=>p.route));
  writeFileSync(path.join(root,'sitemap.xml'),sitemap);
  // Do not allow a candidate host to be indexed. This robots file is deliberately
  // NOT the production robots policy. The normal build remains untouched.
  writeFileSync(path.join(root,'robots.txt'),'User-agent: *\nDisallow: /\n');
  writeFileSync(path.join(root,'.questions-release-candidate-only'),'Candidate metadata and sitemap for offline review. Never deploy this directory.\n');
  let files=0,htmlCount=0,maxBytes=0;
  function walk(dir){
    for(const ent of readdirSync(dir,{withFileTypes:true})){
      const f=path.join(dir,ent.name);
      check(!ent.isSymbolicLink(),'Unexpected symlink in package '+f);
      if(ent.isDirectory()){check(!['.git','staging','research','tests','docs','node_modules'].includes(ent.name),'Unexpected private directory '+f);walk(f);continue;}
      check(ent.isFile(),'Unexpected package entry '+f);files++;maxBytes=Math.max(maxBytes,statSync(f).size);
      if(!f.endsWith('.html'))continue;
      let html=readFileSync(f,'utf8');
      const tag='<meta name="robots" content="noindex,nofollow">';
      const tags=[...html.matchAll(/<meta\b[^>]*name="robots"[^>]*>/gi)];
      check(tags.length<=1,'Duplicate robots metadata '+f);
      check(html.split('</head>').length===2,'Missing head '+f);
      html=tags.length?html.replace(tags[0][0],tag):html.replace('</head>',tag+'\n</head>');
      writeFileSync(f,html);htmlCount++;
    }
  }
  walk(root);
  check(files<=20000&&maxBytes<=25*1024*1024,'Candidate exceeds Pages package limits');
  const manifest=JSON.parse(read(root,'_routes.json'));
  check(manifest.version===1&&JSON.stringify(manifest.include)===JSON.stringify(['/api/lesson-tutor'])&&JSON.stringify(manifest.exclude)===JSON.stringify([]),'Changed Functions routing');
  for(const {route} of pages){
    const html=read(root,route.slice(1)+'index.html');
    check(html.includes('rel="canonical" href="'+origin+route+'"'),'Missing canonical '+route);
    for(const m of html.matchAll(/href="(\/[^"#?]+\/)(?:#([^"]+))?"/g)){
      const destination=m[1].slice(1)+'index.html';
      check(existsSync(path.join(root,destination)),'Missing candidate destination '+m[1]);
      if(m[2])check(read(root,destination).includes('id="'+m[2]+'"'),'Missing candidate anchor '+m[1]+'#'+m[2]);
    }
  }
  // Verify every new Questions reference in the actual packaged HTML, including
  // canonical lesson bodies, global navigation and the generated section itself.
  function verifyQuestionReferences(dir){
    for(const ent of readdirSync(dir,{withFileTypes:true})){
      const file=path.join(dir,ent.name);
      if(ent.isDirectory()){verifyQuestionReferences(file);continue;}
      if(!ent.name.endsWith('.html'))continue;
      for(const m of readFileSync(file,'utf8').matchAll(/href="(\/questions\/(?:[a-z0-9-]+\/)?)(?:#([^"]+))?"/g)){
        const dest=path.join(root,m[1].slice(1),'index.html');
        check(existsSync(dest),'Broken Questions reference '+m[1]+' from '+file);
        if(m[2])check(readFileSync(dest,'utf8').includes('id="'+m[2]+'"'),'Broken Questions fragment '+m[1]+'#'+m[2]);
      }
    }
  }
  verifyQuestionReferences(root);
  return {questionRoutes:pages.length,htmlCount,files,maxBytes,nonDeployable:true};
}
