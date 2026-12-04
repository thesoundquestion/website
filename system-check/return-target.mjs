// Applying a listening goal never replaces the owner's gear with a suggested model.
const q=new URLSearchParams(location.search);
if(q.get('from')==='builder'&&window.self===window.top){
 const powered=q.get('powered')==='1';
 const form=document.querySelector(powered?'#sc-powered-form':'#check');
 const button=document.createElement('button'),note=document.createElement('p');
 button.type='button';button.className='button button-secondary';
 button.textContent='Apply distance and levels to my Builder';
 note.setAttribute('role','status');
 note.textContent='Your equipment stays as you chose it.';
 form.after(button,note);
 button.addEventListener('click',()=>{
   const field=name=>form.elements.namedItem(name);
   const distance=field(powered?'distanceFt':'distance').valueAsNumber;
   const average=field('average').valueAsNumber,gap=field('gap').valueAsNumber;
   if(!powered&&field('targetMode').value==='peak'){
     note.textContent='Choose linked average and peak levels first.';return;
   }
   if(!(distance>=.5&&distance<=300&&average>=40&&average<=115&&gap>=0&&gap<=45&&average+gap<=135)){
     note.textContent='Enter a distance of 0.5 to 300 ft, an average of 40 to 115 dB and a gap of 0 to 45 dB. Keep the combined peak at or below 135 dB.';return;
   }
   location.assign('/system-builder/?'+new URLSearchParams({resume:1,apply:1,distance,average,gap}));
 });
}
