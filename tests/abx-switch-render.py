"""Render actual Web Audio switches and compare every sample to a linear crossfade."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
    page=browser.new_page()
    page.route('**/*',lambda r:r.fulfill(path=Path('site-dist')/r.request.url.split('/',3)[3]))
    page.goto('https://preview.invalid/labs/abx/index.html')
    results=page.evaluate("""async()=>{
      const results=[];
      for(const t of window.TSQEquipmentTrials){
        const bytes=await Promise.all([t.a,t.b].map(async path=>(await fetch(path)).arrayBuffer()));
        for(const answer of ['A','B']){
          const rate=48000,lead=1200,frames=48000,fade=192;
          const ctx=new OfflineAudioContext(2,frames,rate);
          const engine=new TSQFormatBuffers();
          const buffers=await Promise.all(bytes.map(b=>ctx.decodeAudioData(b.slice(0))));
          engine.originals=buffers.map((b,i)=>[b,t.gains[i]]);
          engine.buffers=new Map();engine.volumes={};engine.duration=buffers[0].duration;
          engine.context=new Proxy(ctx,{get(c,k){
            if(k==='state')return 'running';
            return typeof c[k]==='function'?c[k].bind(c):c[k];
          }});
          const swapped=answer==='B';
          engine.assignTrial(swapped,answer);
          engine.play();
          engine.select('128'); // change inside scheduled lead
          const slots=['lossless','128','320'];
          const steps=[[8192,2],[16384,0],[16512,1],[24576,2],[32768,0]];
          const jobs=steps.map(([n,k])=>ctx.suspend(n/rate).then(()=>{
            engine.select(slots[k]);return ctx.resume();
          }));
          const actual=await ctx.startRendering();await Promise.all(jobs);
          let err=0;
          for(let ch=0;ch<2;ch++){
            const data=actual.getChannelData(ch),pcm=buffers.map(b=>b.getChannelData(ch));
            const index=[+swapped,+!swapped,answer==='A'?+swapped:+!swapped];
            let weight=index[1],target=weight,from=weight,start=0,j=0;
            for(let n=lead;n<frames;n++){
              weight=from+(target-from)*Math.min(1,(n-start)/fade);
              if(steps[j]?.[0]===n){
                from=weight;target=index[steps[j++][1]];start=n;
              }
              const expected=(1-weight)*pcm[0][n-lead]*t.gains[0]+weight*pcm[1][n-lead]*t.gains[1];
              err=Math.max(err,Math.abs(expected-data[n]));
            }
          }
          results.push([t.id,answer,err]);
        }
      }
      return results;
    }""")
    for row in results:print(*row)
    assert len(results)==42 and all(row[2]<1e-6 for row in results)
    browser.close()
