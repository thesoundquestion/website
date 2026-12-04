// Tab-local work in progress. Explicit incoming links take priority over old choices.
export function rememberPanel(panel,key,{extra=()=>({})}={}){
 const storageKey='tsq-panel-v1:'+key;
 const signature=location.search;
 const controls=()=>[...panel.querySelectorAll('input,select,textarea')].filter(x=>
   (x.id||x.dataset.owned)&&!['password','file','hidden','submit','button'].includes(x.type));
 const name=x=>x.id||'owned-'+x.dataset.owned;
 let saved=null,reset=false;
 try{
  const value=JSON.parse(sessionStorage.getItem(storageKey));
  const navigation=performance.getEntriesByType('navigation')[0]?.type;
  const returning=navigation==='reload'||navigation==='back_forward';
  if(value&&(!signature||(returning&&signature===value.signature)))saved=value;
 }catch{}
 const save=()=>{
  if(reset)return;
  try{
   const values=Object.fromEntries(controls().map(x=>[name(x),x.type==='checkbox'?x.checked:x.value]));
   sessionStorage.setItem(storageKey,JSON.stringify({signature:location.search,values,extra:extra()}));
  }catch{}
 };
 function restore(only){
  const missing=[];
  for(const x of controls()){
   if(only&&!only.includes(name(x)))continue;
   const v=saved?.values?.[name(x)];
   if(x.type==='checkbox'){if(typeof v==='boolean')x.checked=v;continue;}
   if(typeof v!=='string')continue;
   if(x.tagName==='SELECT'&&![...x.options].some(o=>o.value===v)){
    x.value='';if(v)missing.push(v);continue;
   }
   x.value=v;
  }
  if(missing.length)notice.textContent='A previous choice is no longer listed. Choose the exact model again before relying on this setup.';
 }
 const button=document.createElement('button'),notice=document.createElement('p');
 button.type='button';button.className='button button-secondary';button.textContent='Start again';
 notice.setAttribute('role','status');notice.textContent='Your choices stay in this tab.';
 button.addEventListener('click',()=>{
  reset=true;
  try{sessionStorage.removeItem(storageKey)}catch{}
  location.replace(location.pathname);
 });
 panel.append(notice,button);
 for(const event of ['input','change','submit'])panel.addEventListener(event,save);
 window.addEventListener('pagehide',save);
 return {restore,save,saved};
}
