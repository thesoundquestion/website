import {POWERED_ACOUSTIC_RECORDS,poweredListeningAssessment} from '../../system-builder/powered-output-evidence.mjs';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
import {rememberPanel} from '../../system-builder/remember-panel.mjs';
import {listeningTarget} from '../../system-builder/listening-target.mjs';
const select=$('powered-model');
select.append(new Option('Choose your exact model',''));
for(const record of Object.values(POWERED_ACOUSTIC_RECORDS)){
 const option=document.createElement('option');
 option.value=record.model;option.textContent=record.model;select.append(option);
}
const other=document.createElement('option');
other.value='__manual__';other.textContent='Other model: enter the manufacturer’s loudness ratings';
select.append(other);
if(q.has('model')){
 const model=q.get('model');
 if(Object.hasOwn(POWERED_ACOUSTIC_RECORDS,model)||model==='__manual__')select.value=model;
 else{
  const placeholder=new Option('Choose your exact model','');
  placeholder.disabled=true;
  select.prepend(placeholder);
  select.value='';
 }
}
select.addEventListener('change',()=>{
 if(select.value==='__manual__')$('powered-manual').open=true;
});
if(select.value==='__manual__')$('powered-manual').open=true;
const d=Number(q.get('distance'));
if(Number.isFinite(d)&&d>=0.5&&d<=300&&q.has('distance'))$('powered-distance').value=d;
else if(!q.has('distance'))$('powered-distance').value='';
if(['quiet','moderate','high'].includes(q.get('level')))$('powered-level').value=q.get('level');
if(['1','2'].includes(q.get('count')))$('powered-count').value=q.get('count');
const average=$('powered-average'),gap=$('powered-gap');
function preset(){
 if($('powered-level').value==='custom')return;
 const t=listeningTarget({level:$('powered-level').value});
 average.value=t.average;gap.value=t.gap;
}
$('powered-level').append(new Option('My own levels','custom'));
if(q.get('level')==='custom')$('powered-level').value='custom';
for(const input of [average,gap])input.addEventListener('input',()=>{$('powered-level').value='custom';});
preset();
if(q.has('average')&&q.has('gap')){average.value=q.get('average');gap.value=q.get('gap');}
$('powered-level').addEventListener('change',preset);
const memory=rememberPanel($('powered-form'),'powered');
memory.restore();
// The dedicated powered checker is also used by Builder recommendation cards.
const transfer=document.createElement('div'),transferNote=document.createElement('p');
transferNote.setAttribute('role','status');
function transferButton(label,adopt){
 const button=document.createElement('button');button.type='button';button.className='button button-secondary';button.textContent=label;
 button.addEventListener('click',()=>{
  const distance=$('powered-distance').valueAsNumber,a=average.valueAsNumber,g=gap.valueAsNumber;
  if(!(distance>=.5&&distance<=300&&a>=40&&a<=115&&g>=0&&g<=45&&a+g<=135)){
   transferNote.textContent='Enter valid distance and listening levels first.';return;
  }
  const params=new URLSearchParams({resume:1,apply:1,distance,average:a,gap:g});
  if(adopt){
   if(!Object.hasOwn(POWERED_ACOUSTIC_RECORDS,select.value)){
    transferNote.textContent='Choose a listed exact speaker model before transferring equipment. Manually entered ratings are not a model identity.';return;
   }
   params.set('adoptGear','1');params.set('speaker',select.value);params.set('amp','');params.set('speakerPowerType','powered');
  }
  location.assign('/system-builder/?'+params);
 });
 transfer.append(button);
}
if(q.get('from')==='digital'){
 const apply=document.createElement('button');apply.type='button';apply.textContent='Apply only distance and levels to my digital setup';
 apply.addEventListener('click',()=>{
  const distance=$('powered-distance').valueAsNumber,a=average.valueAsNumber,g=gap.valueAsNumber;
  if(!(distance>=.5&&distance<=300&&a>=40&&a<=115&&g>=0&&g<=45&&a+g<=135)){transferNote.textContent='Check distance and levels first.';return;}
  location.assign('/system-builder/digital/?'+new URLSearchParams({applySeat:1,distance,average:a,gap:g}));
 });
 transfer.append(apply);
 const back=document.createElement('a');back.href='/system-builder/digital/';back.textContent='Return to your digital setup';transfer.append(back);
 if(q.has('model')&&!Object.hasOwn(POWERED_ACOUSTIC_RECORDS,q.get('model'))){const notice=document.createElement('p');notice.textContent='Selected in your digital setup: '+q.get('model')+'. No matching published output profile is stored. Check its manual; do not substitute another speaker.';transfer.append(notice);}
}else{
 if(q.get('from')==='builder')transferButton('Apply distance and levels to my Builder',false);
 transferButton('Use this equipment as my existing setup in Builder',true);
}
transfer.append(transferNote);$('powered-form').after(transfer);
function nextSteps(lines){const box=$('powered-next');box.replaceChildren();if(!lines.length)return;const h=document.createElement('h3');h.textContent='What to do next';const ul=document.createElement('ul');for(const line of lines){const li=document.createElement('li');li.textContent=line;ul.append(li);}box.append(h,ul);}
function render(){
 $('powered-technical').hidden=true;nextSteps([]);
 const a=average.valueAsNumber,g=gap.valueAsNumber;
 if(!(a>=40&&a<=115&&g>=0&&g<=45&&a+g<=135)){
   $('powered-verdict').textContent='Check the average and peak allowance. Their sum must be 135 dB or less.';return;
 }
 let original=POWERED_ACOUSTIC_RECORDS[select.value];
 if(select.value==='__manual__'){
  const peakRaw=$('powered-manual-peak').value.trim();
  const continuousRaw=$('powered-manual-continuous').value.trim();
  const referenceRaw=$('powered-manual-reference').value.trim();
  const peak=Number(peakRaw),reference=Number(referenceRaw);
  const continuous=continuousRaw?Number(continuousRaw):null;
  if(!peakRaw||!referenceRaw||!Number.isFinite(peak)||peak<40||peak>160||
      !Number.isFinite(reference)||reference<0.1||reference>100||
      (continuous!==null&&(!Number.isFinite(continuous)||continuous<40||continuous>peak))){
    $('powered-verdict').textContent='Enter the published maximum loudness (peak SPL) and the distance it was measured at. The continuous loudness rating is optional.';
    nextSteps(['Find the speaker manual and copy its maximum sound level and measurement distance. Leave the sustained rating blank if it is not stated. Do not guess.']);return;
  }
  original={model:'Unlisted powered speaker',maxPeakDb:peak,
   maxContinuousDb:continuous,referenceMeters:reference,evidenceType:'user_reported',
   units:1,conditions:'Values entered by the listener, not independently checked.',source:null};
 }
 if(!original){$('powered-verdict').textContent='This model has no saved loudness rating here. Choose the exact model or enter its published ratings.';nextSteps(['Choose your exact model, or look up its published maximum sound level and test distance. Missing information is not a reason to replace your speakers.']);return;}
 if(!Number.isFinite(original.referenceMeters)||original.referenceMeters<=0){
   $('powered-verdict').textContent='We have a published loudness rating for '+original.model+
     ', but we do not know how far away it was measured. That means we cannot reliably estimate loudness at your seat.';
   $('powered-technical').hidden=false;
   $('powered-technical-text').textContent=original.conditions;
   $('powered-numbers').textContent='We cannot tell from this rating whether the speaker will play clearly at your chosen distance and volume. That does not mean it cannot.';
   $('powered-source').hidden=!original.source;
   if(original.source)$('powered-source').href=original.source;
   nextSteps(['Check the manufacturer’s manual for the distance used to measure the maximum sound level. Try your existing speakers at a comfortable volume before deciding to replace them.']);return;
 }
 const result=poweredListeningAssessment({...original,units:Number($('powered-count').value)},
 {distanceFt:Number($('powered-distance').value),level:$('powered-level').value,averageDb:a,peakDb:a+g});
 if(!result){$('powered-verdict').textContent='Please enter a valid listening distance.';nextSteps(['Measure from the speakers to where you sit, in feet, and enter that distance.']);return;}
 $('powered-verdict').textContent=result.text;
 const below=result.estimatedPeakDb<result.targetPeakDb||(result.estimatedContinuousDb!==null&&result.estimatedContinuousDb<result.targetAverageDb);
 if(below){const options=['Try a lower listening level or sit closer to the speakers. Change those choices above to check the estimate again.','If you cannot change either, compare speakers with documented higher output. Do not turn up the volume to force a speaker beyond its limits.'];nextSteps(options);}
 else if(result.status==='estimated_suitable')nextSteps(['Keep these speakers on your list. Listen at a comfortable level; the calculation does not guarantee clean bass or low distortion.']);
 else if(result.status==='estimated_limited_reserve')nextSteps(['Try a lower listening level or shorter distance if louder parts sound strained. Do not assume you need new speakers.']);
 else nextSteps(['Check the missing manufacturer ratings or test conditions. A brief maximum loudness rating does not establish how clearly the speaker can play for longer periods.']);
 $('powered-technical').hidden=false;
 $('powered-technical-text').textContent=result.detail;
 $('powered-numbers').textContent='Estimated short-term maximum at your seat: '+result.estimatedPeakDb+
  ' dB. '+(result.estimatedContinuousDb===null
    ?'We do not have a continuous loudness rating, so we cannot promise clear sound at this volume.'
    :'Estimated sustained loudness: '+result.estimatedContinuousDb+
      ' dB. '+(result.marginDb===null?'Reported values have not been independently confirmed.':
       result.marginDb>=0?'Estimated room for louder peaks above your chosen target: '+result.marginDb+' dB.':'Estimated shortfall against your chosen target: '+Math.abs(result.marginDb)+' dB.'));
 $('powered-source').hidden=!result.source;
 if(result.source)$('powered-source').href=result.source;
 const url=new URL(location.href);
 for(const [key,value]of Object.entries({model:select.value,distance:$('powered-distance').value,
 average:a,gap:g,level:$('powered-level').value,count:$('powered-count').value}))url.searchParams.set(key,value);
 history.replaceState(null,'',url);
}
$('powered-form').addEventListener('submit',e=>{e.preventDefault();render()});$('powered-form').addEventListener('change',render);
if(memory.saved||(q.has('model')&&(q.has('distance')||!select.value)))render();
