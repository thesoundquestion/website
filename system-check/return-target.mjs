// Returning levels alone never replaces the user's equipment.
// Adopting a checked setup is a separate, explicit choice.
const q=new URLSearchParams(location.search);
if(q.get('from')==='digital'){
 const back=document.querySelector('.sc-tool-tabs a[href="/system-builder/?resume=1"]');
 if(back){back.href='/system-builder/digital/';back.textContent='Return to your digital setup →';}
}else if(window.self===window.top&&!q.has('scenario')&&!q.has('headphoneId')&&!q.has('headphoneOutputId')&&location.hash!=='#headphone-output'){
 const powered=q.get('powered')==='1';
 const form=document.querySelector(powered?'#sc-powered-form':'#check');
 const button=document.createElement('button'),gearButton=document.createElement('button'),note=document.createElement('p');
 for(const b of [button,gearButton]){b.type='button';b.className='button button-secondary';}
 button.textContent='Apply distance and levels to my Builder';
 gearButton.textContent='Use this equipment as my existing setup in Builder';
 note.setAttribute('role','status');
 note.textContent='Apply levels only to keep your equipment unchanged, or explicitly adopt the checked models as equipment you own. Other choices are retained; a powered speaker setup does not need a separate power amplifier.';
 if(q.get('from')==='builder')form.after(button,gearButton,note);
 else{
   note.textContent='Use the exact checked models as your existing equipment in the Builder. Other saved preferences will be retained.';
   form.after(gearButton,note);
 }
 function apply(adopt){
   const field=name=>form.elements.namedItem(name);
   const distance=field(powered?'distanceFt':'distance').valueAsNumber;
   const average=field('average').valueAsNumber,gap=field('gap').valueAsNumber;
   if(!powered&&field('targetMode').value==='peak'){
     note.textContent='Choose linked average and peak levels first.';return;
   }
   if(!(distance>=.5&&distance<=300&&average>=40&&average<=115&&gap>=0&&gap<=45&&average+gap<=135)){
     note.textContent='Enter a distance of 0.5 to 300 ft, an average of 40 to 115 dB and a gap of 0 to 45 dB. Keep the combined peak at or below 135 dB.';return;
   }
   const params=new URLSearchParams({resume:1,apply:1,distance,average,gap});
   if(adopt){
     if(!powered&&field('mode').value!=='check'){note.textContent='Choose Can my amp deliver it? to transfer an existing amplifier and speaker setup.';return;}
     const speaker=field(powered?'model':'speakerModel').value.trim();
     const amp=powered?'':field('ampModel').value.trim();
     if(!speaker||(!powered&&!amp)){note.textContent='Choose the exact speaker and, for passive speakers, amplifier model first.';return;}
     params.set('adoptGear','1');params.set('speaker',speaker);
     params.set('amp',amp);params.set('speakerPowerType',powered?'powered':'passive');
   }
   location.assign('/system-builder/?'+params);
 }
 button.addEventListener('click',()=>apply(false));
 gearButton.addEventListener('click',()=>apply(true));
}
