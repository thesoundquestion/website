(() => {
'use strict';
const by=id=>document.getElementById(id),letters=['A','B','C','D'];
const names={A:'Paradigm Phantom V1',B:'Edifier MR3',C:'PSB Image B5',D:'Paradigm Titan V3'};
const ui={stage:by('speaker-stage'),card:by('speaker-card'),placeholder:by('speaker-placeholder'),letter:by('speaker-letter'),status:by('speaker-status'),reveal:by('speaker-reveal'),pending:by('speaker-pending'),transport:by('speaker-transport'),prepare:by('speaker-prepare'),play:by('speaker-play'),reset:by('speaker-reset'),seek:by('speaker-seek'),time:by('speaker-time')};
if(Object.values(ui).some(x=>!x))return;
const buttons=[...document.querySelectorAll('[data-speaker]')],modes=[...document.querySelectorAll('[data-mode]')];
let selected='A',mode='matched',revealed=false,manifest=null,cardGeneration=0,ctx=null,buffers=null,nodes=[],gains=[],running=false,offset=0,startedAt=0,raf=0,preparing=false,controller=null;
const duration=7.5,limit=16*1024*1024,decodedLimit=32*1024*1024;
const safePath=p=>typeof p==='string'&&/^\/assets\/speaker-comparison\/[a-z0-9-]+\.(webp|flac|wav|mp3)$/.test(p);
function validate(m){
 if(!m||typeof m!=='object')return null;
 const cards=m.cards&&letters.every(k=>['blind','reveal'].every(v=>safePath(m.cards[k]?.[v])&&m.cards[k][v].endsWith('.webp')))?m.cards:null;
 const audio=m.audioApproved===true&&m.audio&&['matched','original'].every(v=>letters.every(k=>safePath(m.audio[v]?.[k])&&!m.audio[v][k].endsWith('.webp')))?m.audio:null;
 return {cards,audio};
}
function visual(){
 const token=++cardGeneration,name=revealed?names[selected]:'Identity hidden';
 ui.stage.setAttribute('aria-label','Speaker '+selected+', '+name);
 ui.letter.textContent=selected;
 ui.placeholder.querySelector('span:last-child').textContent=name;
 ui.placeholder.querySelector('.feature-index').textContent=revealed?'SPEAKER REVEAL':'BLIND LISTENING';
 ui.card.hidden=true;ui.card.removeAttribute('src');ui.card.alt='';ui.placeholder.hidden=false;
 const path=manifest?.cards?.[selected]?.[revealed?'reveal':'blind'];
 if(path){const img=new Image();img.onload=()=>{if(token!==cardGeneration)return;ui.card.src=path;ui.card.alt='Speaker '+selected+', '+name;ui.card.hidden=false;ui.placeholder.hidden=true;};img.onerror=()=>{};img.src=path;}
 for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.speaker===selected));
 for(const b of modes)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 ui.reveal.setAttribute('aria-pressed',String(revealed));ui.reveal.textContent=revealed?'Hide speaker identities':'Reveal speaker identities';
}
function status(message){ui.status.textContent=message||('Speaker '+selected+(revealed?' — '+names[selected]:'')+' · '+(mode==='matched'?'Level matched':'Original levels')+(buffers?'':' · Audio not prepared'));}
function position(){return running?Math.max(0,Math.min(duration,offset+ctx.currentTime-startedAt)):offset;}
function setTransport(){const t=position();ui.seek.value=String(t);ui.time.textContent=t.toFixed(1)+' s / 7.5 s';ui.play.textContent=running?'Pause':'Play';ui.play.disabled=!buffers;ui.reset.disabled=!buffers;ui.seek.disabled=!buffers;}
function updateGain(){if(!running)return;const now=ctx.currentTime;for(let i=0;i<gains.length;i++){const g=gains[i].gain;const target=i===((mode==='matched'?0:4)+letters.indexOf(selected))?1:0;if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now);else{const v=g.value;g.cancelScheduledValues(now);g.setValueAtTime(v,now);}g.linearRampToValueAtTime(target,now+.005);}}
function stopNodes(){cancelAnimationFrame(raf);for(const n of nodes){n.onended=null;try{n.stop();}catch{}try{n.disconnect();}catch{}}for(const g of gains)try{g.disconnect();}catch{}nodes=[];gains=[];}
function pause(){if(running)offset=position();running=false;stopNodes();setTransport();}
function tick(){setTransport();if(running)raf=requestAnimationFrame(tick);}
async function play(){if(!buffers||running)return;try{await ctx.resume();}catch{status('Audio permission unavailable. Tap Play again.');return;}if(!buffers||running)return;if(offset>=duration-.02)offset=0;stopNodes();startedAt=ctx.currentTime+.025;const at=startedAt;for(let i=0;i<buffers.length;i++){const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=buffers[i];g.gain.setValueAtTime(i===((mode==='matched'?0:4)+letters.indexOf(selected))?1:0,at);n.connect(g);g.connect(ctx.destination);nodes.push(n);gains.push(g);}
 running=true;const batch=nodes;nodes[0].onended=()=>{if(nodes!==batch||!running)return;offset=duration;running=false;stopNodes();setTransport();};for(const n of nodes)n.start(at,offset,duration-offset);tick();
}
async function prepare(){
 if(preparing||!manifest?.audio)return;const Ctor=window.AudioContext||window.webkitAudioContext;if(!Ctor){status('Synchronized playback is unavailable in this browser.');return;}
 preparing=true;ui.prepare.disabled=true;controller=new AbortController();const signal=controller.signal;
 try{ctx=ctx||new Ctor({latencyHint:'interactive'});await ctx.resume();const paths=['matched','original'].flatMap(v=>letters.map(k=>manifest.audio[v][k]));let bytes=0,decoded=0;const loaded=[];for(const path of paths){const res=await fetch(path,{signal,cache:'force-cache'});if(!res.ok)throw Error('download');const announced=Number(res.headers.get('content-length')||0);if(announced&&bytes+announced>limit)throw Error('download limit');const raw=await res.arrayBuffer();bytes+=raw.byteLength;if(bytes>limit)throw Error('download limit');const b=await ctx.decodeAudioData(raw);if(b.numberOfChannels!==2||Math.abs(b.duration-duration)>.035)throw Error('invalid excerpt duration or channels');decoded+=b.length*b.numberOfChannels*4;if(decoded>decodedLimit)throw Error('memory limit');loaded.push(b);status('Preparing audio '+loaded.length+' of 8…');}if(signal.aborted)return;buffers=loaded;offset=0;status();ui.prepare.textContent='Audio ready';setTransport();}
 catch{buffers=null;status('Audio could not be prepared. Check your connection and retry.');ui.prepare.disabled=false;}
 finally{preparing=false;}
}
for(const b of buttons)b.addEventListener('click',()=>{selected=b.dataset.speaker;visual();updateGain();status();});
for(const b of modes)b.addEventListener('click',()=>{mode=b.dataset.mode;visual();updateGain();status();});
ui.reveal.addEventListener('click',()=>{revealed=!revealed;visual();status();});
ui.prepare.addEventListener('click',prepare);ui.play.addEventListener('click',()=>running?pause():play());ui.reset.addEventListener('click',()=>{const was=running;pause();offset=0;setTransport();if(was)play();});ui.seek.addEventListener('input',()=>{const was=running;pause();offset=Math.min(duration,Math.max(0,Number(ui.seek.value)));setTransport();if(was&&offset<duration)play();});
window.addEventListener('pagehide',()=>{controller?.abort();pause();ctx?.close().catch(()=>{});},{once:true});
visual();setTransport();
fetch('/assets/speaker-comparison/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{manifest=validate(m);visual();if(manifest?.audio){ui.transport.hidden=false;ui.pending.textContent='Prepare the recordings to switch between speakers and playback modes without restarting the passage. Nothing plays automatically.';}else if(manifest?.cards){ui.pending.textContent='Original video artwork is available. Listening audio is awaiting clearance and verification.';}status();}).catch(()=>{});
})();