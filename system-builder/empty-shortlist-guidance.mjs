/**
 * User-facing explanation when a curated, safety-gated example shortlist is
 * empty. This is guidance, not a new recommendation or an implied certified
 * compatibility path. Only give a specific reason supported by request fields
 * and verified shortlist exclusions.
 */
const connectionLabels=Object.freeze({
  hdmi:'HDMI',optical:'optical digital',usb:'USB audio',
  bluetooth:'Bluetooth',analog:'analogue audio'
});
const architectureLabels=Object.freeze({
  passive_separates:'a passive speaker and amplifier system',
  consumer_powered_pair:'a powered stereo pair',
  active_studio:'a pair of powered studio monitors',
  headphone_first:'headphones',
  party_pa:'a powered event/PA system'
});
const meaningful=x=>typeof x==='string'&&x.trim()?x.trim():null;

export function explainEmptyExampleShortlist(request={},shortlist={}){
  const reason=[];
  const actions=[];
  const excluded=Array.isArray(shortlist.excluded)?shortlist.excluded:[];
  const rejected=excluded.map(x=>String(x?.reason||'')).join(' ');
  const connection=meaningful(request.connection);
  const arch=meaningful(request.architecture);
  const wanted=connection&&connection!=='undecided'?connectionLabels[connection]||connection:null;
  const budget=Number.isFinite(request.budget)&&request.budget>=0?request.budget:null;
  const currency=['CAD','USD','GBP','EUR','AUD'].includes(request.currency)?request.currency:'local currency';

  if(request.power==='battery' && arch&&['passive_separates','consumer_powered_pair','active_studio'].includes(arch)){
    reason.push('You need battery power, but this type of home stereo normally needs a wall outlet.');
    actions.push('Try a documented battery-powered PA system, or allow mains power if a suitable outlet is available.');
  }
  if(wanted && (/No documented direct .* input/.test(rejected)||connection==='hdmi')){
    reason.push('None of the shortlisted '+(architectureLabels[arch]||'systems')+
      ' has a documented direct '+wanted+' input for the source you selected.');
    actions.push('Check the other outputs on your player, then choose a matching input.');
    if(connection==='hdmi')
      actions.push('An HDMI audio extractor or compatible receiver is a separate purchase and requires its own format, volume-control, connection and price checks.');
  }
  if(budget!==null && request.budgetStrict!==false &&
      /budget|over the limit|above the limit|exceeds/i.test(rejected)){
    reason.push('We have not verified a complete setup within your '+currency+' '+budget+' budget. Parts without prices are not assumed free.');
    actions.push('Increase the budget, consider a different system type, or compare a separately verified used listing.');
  }
  if(!reason.length)
    reason.push('Nothing in our current catalogue is verified to meet all these requirements. A suitable setup may still exist.');
  if(!actions.length)
    actions.push('If you already own suitable gear, keep it in the plan. Check the missing specs or change one requirement at a time to see what limits the options.');
  return {
    title:'No verified complete-system match yet',
    reason:reason.slice(0,2),
    actions:actions.slice(0,3),
    excludedCount:excluded.length
  };
}
