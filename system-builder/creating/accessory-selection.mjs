// Identity-based purchase mode: the stage describes the selected item, never a
// price or on-hand quantity. The purchase book is the sole source of those.
export function identityAccessoryStage(role,title,purpose,quantity,detail,selection={}){
 const base={key:role,title,purpose,quantity,detail,need:'verify',pick:null,checks:[],alternatives:[]};
 if(role==='power')return {...base,checks:['Check every actual device and its power supply. This is not a retail product.']};
 const model=typeof selection?.name==='string'?selection.name.trim().slice(0,110):'';
 const state=selection?.state;
 if(!model||!['planned','retained'].includes(state))return {...base,selectionState:'missing',checks:['Choose the actual connection or accessory; verify fit and rating.']};
 return {...base,selectionState:state,pick:{model,reason:'User-selected accessory; verify connectors, rating and package.'},checks:['Confirm the actual connectors, signal direction, rating and included parts.']};
}
export function identityRecordingHost(stage,{name,retained=false,detail}={}){
 const model=typeof name==='string'?name.trim().slice(0,110):'';
 // Do not carry a legacy role-only quote or physical ownership forward.
 const {ownedQuantity,purchaseQuantity,unitQuote,quoteRegion,ownershipIdentity,...rest}=stage;
 return {...rest,detail,need:'verify',pick:model?{model,reason:'User-reported device; compatibility is not certified.'}:null,selectionState:model?(retained?'retained':'planned'):'missing'};
}
