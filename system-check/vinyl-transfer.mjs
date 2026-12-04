// The Vinyl Builder keeps unlisted equipment names in this tab.
if(new URLSearchParams(location.search).get('from')==='vinyl'){
 const back=document.querySelector('.sc-tool-tabs a[href="/system-builder/?resume=1"]');
 if(back){
  back.href='/system-builder/vinyl/';
  back.textContent='Return to your vinyl setup →';
 }
 let draft;
 try{draft=JSON.parse(sessionStorage.getItem('tsq-vinyl-check'));}catch{}
 if(draft){
  const form=document.getElementById('check');
  const set=(name,value)=>{form.elements.namedItem(name).value=value;};
  if(typeof draft.amp==='string')set('ampModel',draft.amp.slice(0,120));
  if(typeof draft.speaker==='string'){
   set('speakerModel',draft.speaker.slice(0,120));
   if(Number.isFinite(draft.load)&&draft.load>=0.5&&draft.load<=32)set('load',draft.load);
  }
  if(draft.count===1)set('speakers','0');
 }
}
