import {assessHeadphoneChain} from '../equipment/headphone-chain-check.mjs';
import {headphoneDriveRequirement} from './headphone-drive.mjs';
const fact=(r,k)=>r?.facts?.[k]?.value??null;
export function ownedHeadphoneEvidence(catalog,{headphone,source}={}){
 if(!headphone?.categories?.includes('headphone'))return null;
 const z=fact(headphone,'nominalImpedanceOhms'),s=fact(headphone,'sensitivityDb'),b=fact(headphone,'sensitivityBasis');
 const basis=b==='dB_SPL_per_V'?'voltage':b==='dB_SPL_per_mW'?'power':null;
 const demand=Number.isFinite(z)&&Number.isFinite(s)&&basis?headphoneDriveRequirement({impedanceOhms:z,sensitivityDb:s,basis,targetDb:95}):null;
 let chain=null;
 if(source)try{chain=assessHeadphoneChain(catalog,{headphoneId:headphone.id,amplifierId:source.id});}catch(e){if(!(e instanceof RangeError))throw e;}
 return {headphone,source:source||null,demand,chain,
  message:!source?'Choose the device that actually drives your headphones to check its published output.':
   !chain?'No documented headphone output on this selected source. A line output does not directly power headphones.':
   chain.powerRatingsAtNominalLoad.length?'A published output rating exists at the headphone’s nominal load. Confirm the jack, gain and actual cable before use.':
   'No matching-load headphone power rating is documented. Do not assume a rating at another impedance establishes drive capability.',
  note:'The 95 dB example is an illustrative electrical demand, not a recommended listening level or safe exposure limit. No actual listening SPL or clipping margin is certified.'};
}
