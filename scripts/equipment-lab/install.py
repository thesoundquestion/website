"""Stage into a private site copy. No deployment, network access or media conversion."""
import argparse, hashlib, json, shutil
from pathlib import Path
here=Path(__file__).resolve().parent
def write(p,s):
 t=p.with_suffix(p.suffix+'.tmp')
 t.write_text(s,encoding='utf8')
 t.replace(p)
def read(p):return p.read_text(encoding='utf8')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def install(root,inventory):
 labs=root/'labs'
 dest=labs/'equipment'
 inv=json.loads(read(inventory))
 catalog=dest/'catalog.json'
 if digest(catalog)!=inv['catalog']:raise ValueError('Unverified catalog')
 doc=json.loads(read(catalog))
 pages=doc['pages']
 if len(pages)!=16 or sum(len(p['options']) for p in pages)!=200:raise ValueError('Incomplete release')
 used=set()
 for p in pages:
  for v in p['options'].values():
   h=v['sha256']
   if v['url']!='audio/'+h+'.flac' or v['frames']!=inv['files'][h]['frames']:raise ValueError(h)
   if h in used:continue
   f=dest/v['url']
   if not f.is_relative_to(dest) or f.stat().st_size!=v['bytes'] or v['bytes']>=25*1024**2 or digest(f)!=h:raise ValueError(f)
   used.add(h)
 if used!=set(inv['files']) or {p.name for p in (dest/'audio').iterdir()}!={h+'.flac' for h in used}:raise ValueError('Unexpected audio')
 for name,h in inv['graphics'].items():
  if digest(dest/'graphics'/name)!=h:raise ValueError(name)
 landing=labs/'index.html'
 html=read(landing)
 marker='<div class="lab-choice-grid">'
 if html.count(marker)!=1:raise ValueError('Review updated Labs layout')
 card=read(here/'card.html').strip()
 if 'href="/labs/equipment/"' not in html:html=html.replace(marker,marker+'\n'+card)
 elif card not in html:raise ValueError('Review existing equipment card')
 header=html[html.index('<body>'):html.index('<main id="main">')].replace('Skip to the labs','Skip to the comparison')
 footer=html[html.index('<footer class="site-footer'):]
 page=read(here/'page.html').replace('<!--HEADER-->',header).replace('<!--FOOTER-->',footer)
 for f in ('player.js','lab.css'):shutil.copyfile(here/f,dest/f)
 write(dest/'index.html',page)
 headers=root/'_headers'
 rules=read(headers) if headers.exists() else ''
 block='/labs/equipment/audio/*\n  Cache-Control: public, max-age=31536000, immutable\n/labs/equipment/catalog.json\n  Cache-Control: no-cache\n'
 if block not in rules:write(headers,rules.rstrip()+'\n'+block)
 write(landing,html)
 print('Private stage verified',len(used),'unique files')
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__)
 a.add_argument('site',type=Path)
 a.add_argument('inventory',type=Path)
 args=a.parse_args()
 install(args.site,args.inventory)
