import {isSpecialCardId} from './special-cards.js';
import {STORE} from './store-build.js';
// Add future releases here. Aliases share a redemption ID; never reuse an old ID for a new reward.
export const PROMOS=Object.freeze(STORE?[]:[
 Object.freeze({id:'messi-2012-launch',codes:['MESSI2012'],title:'Messi 2012',players:[990001],coins:0,gems:2000}),
 Object.freeze({id:'antony-ajax-launch',codes:['ANTONY2019','ANTONY2020','ANTONYAJAX'],title:'Antony · Ajax',players:[990002],coins:0,gems:0})
]);
export const normalizeCode=value=>typeof value==='string'?value.trim().toUpperCase().replace(/[\s-]/g,''):'';
export function redeemPromo(state,input,catalog=PROMOS){
 const code=normalizeCode(input);
 if(!code||code.length>40)return {ok:false,reason:code?'invalid':'empty'};
 const promo=catalog.find(p=>p.codes.includes(code));
 if(!promo||promo.active===false)return {ok:false,reason:'invalid'};
 if(state.redeemedCodes?.[promo.id])return {ok:false,reason:'used'};
 if(![promo.coins,promo.gems].every(n=>Number.isSafeInteger(n)&&n>=0)||!promo.players.every(isSpecialCardId))return {ok:false,reason:'invalid'};
 const next=structuredClone(state);
 if(![next.coins,next.gems].every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isSafeInteger(next.coins+promo.coins)||!Number.isSafeInteger(next.gems+promo.gems))return {ok:false,reason:'invalid'};
 next.coins+=promo.coins;next.gems+=promo.gems;
 for(const id of promo.players)if(!next.cards.includes(id))next.cards.push(id);
 (next.redeemedCodes||={})[promo.id]={title:promo.title,players:[...promo.players],coins:promo.coins,gems:promo.gems};
 return {ok:true,id:promo.id,title:promo.title,players:[...promo.players],coins:promo.coins,gems:promo.gems,next};
}
