// Planning examples only. Keep the visitor's explicit levels separate from presets.
export const profiles=Object.freeze({
 quiet:Object.freeze({average:65,gap:15,label:'Quiet / background'}),
 moderate:Object.freeze({average:80,gap:15,label:'Comfortable / normal'}),
 high:Object.freeze({average:85,gap:10,label:'Occasionally loud'})
});
export function listeningTarget(request={}){
 const preset=Object.hasOwn(profiles,request.level)?profiles[request.level]:profiles.moderate;
 const a=request.averageDb,p=request.peakDb;
 const custom=Number.isFinite(a)&&Number.isFinite(p)&&a>=40&&a<=115&&p>=a&&p<=135&&p-a<=45;
 const average=custom?a:preset.average,gap=custom?p-a:preset.gap;
 return {average,gap,averageDb:average,peakDb:average+gap,label:custom?'Your listening target':preset.label};
}
