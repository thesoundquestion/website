// Reviewed channel layouts from canonical recording-input records. Combo inputs share a physical channel.
const layouts={
 'research/audio_interface/arturia-minifuse-1':[['mic','line','hiz']],
 'research/audio_interface/arturia-minifuse-2':Array.from({length:2},()=>['mic','line','hiz']),
 'research/audio_interface/arturia-minifuse-4':[['mic','line','hiz'],['mic','line','hiz'],['line'],['line']],
 'research/audio_interface/audient-id4-mkii':[['mic','line'],['hiz']],
 'research/audio_interface/behringer-um2':[['mic','line'],['hiz']],
 'research/audio_interface/behringer-umc22':[['mic','line'],['hiz']],
 'research/audio_interface/behringer-umc202hd':Array.from({length:2},()=>['mic','line','hiz']),
 'research/audio_interface/behringer-umc404hd':Array.from({length:4},()=>['mic','line','hiz']),
 'research/audio_interface/focusrite-scarlett-solo-4':[['line','hiz'],['mic']],
 'research/audio_interface/focusrite-scarlett-2i2-4':Array.from({length:2},()=>['mic','line','hiz']),
 'research/audio_interface/focusrite-scarlett-4i4-4':[['mic','line','hiz'],['mic','line','hiz'],['line'],['line']],
 'research/audio_interface/maudio-mtrack-duo':Array.from({length:2},()=>['mic','line','hiz']),
 'research/audio_interface/maudio-mtrack-solo':[['mic','line'],['line','hiz']],
 'research/audio_interface/motu-m2':Array.from({length:2},()=>['mic','line','hiz']),
 'research/audio_interface/motu-m4':[['mic','line','hiz'],['mic','line','hiz'],['line'],['line']],
 'research/audio_interface/presonus-audiobox-go':[['mic','line'],['hiz']],
 'research/mixer_recorder/yamaha-ag03mk2':[['mic','line'],['hiz','line']]
};
const fact=(r,k)=>r?.facts?.[k]?.value??null;
export function allocateRecordingInputs(record,microphoneCount,directSources=[],independent=false,microphoneLabels=[]){
 const mic=Number(microphoneCount),sources=Array.isArray(directSources)?directSources:[];
 if(!Number.isInteger(mic)||mic<0||mic>32||sources.some(x=>!['hiz','line','stereo'].includes(x.type)))return {status:'unknown',assignments:[],reason:'Invalid source requirements.'};
 const required=[...Array.from({length:mic},(_,i)=>({role:'mic',label:typeof microphoneLabels?.[i]==='string'&&microphoneLabels[i].trim()?microphoneLabels[i].trim():'Microphone '+(i+1)})),...sources.flatMap((s,i)=>{const name=s.name||'Direct source '+(i+1);return s.type==='stereo'?[{role:'line',label:name+' left'},{role:'line',label:name+' right'}]:[{role:s.type,label:name}];})];
 const total=required.length,analog=fact(record,'simultaneousAnalogInputs'),tracks=fact(record,'computerRecordingInputs');
 if(Number.isInteger(analog)&&analog<total||Number.isInteger(fact(record,'micPreampCount'))&&fact(record,'micPreampCount')<mic||independent&&(Number.isInteger(tracks)&&tracks<total||fact(record,'usbRecordingMode')==='stereo_mix_only'&&total>1))return {status:'limit',assignments:[],total,reason:'Published simultaneous input or independent recording capacity is insufficient.'};
 const channels=layouts[record?.id];
 if(!channels||!Number.isInteger(analog)||analog!==channels.length||!Number.isInteger(tracks)||tracks<(independent?total:1))return {status:'unknown',assignments:[],total,reason:'The simultaneous channel layout or computer recording capacity is not verified for these roles.'};
 // Bipartite matching: a single physical channel is never assigned twice.
 const match=Array(channels.length).fill(-1);
 function assign(i,seen){for(let j=0;j<channels.length;j++){if(seen.has(j)||!channels[j].includes(required[i].role))continue;seen.add(j);if(match[j]===-1||assign(match[j],seen)){match[j]=i;return true;}}return false;}
 for(let i=0;i<required.length;i++)if(!assign(i,new Set()))return {status:'limit',assignments:[],total,reason:'The documented channel roles cannot fit all sources simultaneously; a combo socket is not two inputs.'};
 return {status:'documented',total,assignments:match.flatMap((i,j)=>i<0?[]:[{...required[i],channel:j+1}]),reason:'Documented physical channel allocation; verify switches, gain, power, driver and track routing.'};
}
