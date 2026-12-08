// Single-player wallet. Both currencies persist in gl_my and sync with the existing account save.
export const START_GEMS=60,TRAINING_MAX=5;
export const GEM_OFFERS=Object.freeze([
 {id:'small',gems:20,coins:600,name:'Sesión extra'},
 {id:'medium',gems:60,coins:1600,name:'Plan de desarrollo'},
 {id:'large',gems:140,coins:3400,name:'Proyecto estrella'}
]);
export function migrateWallet(s){
 // Undefined means a legacy save, not an empty wallet. Grant this balance exactly once.
 if(s.gems===undefined)s.gems=START_GEMS;
 else if(!Number.isSafeInteger(s.gems)||s.gems<0)s.gems=0;
 return s;
}
export function trainingCost(baseOvr,level){return 20+level*15+Math.max(0,Math.ceil((baseOvr-75)/5))*5;}
export function trainingLimit(baseOvr){return Math.max(0,Math.min(TRAINING_MAX,99-baseOvr));}
export function trainPlayer(s,p){
 migrateWallet(s);const lv=s.up?.[p.id]||0,cost=trainingCost(p.ovr,lv);
 if(!s.cards.includes(p.id)||!Number.isInteger(lv)||lv<0||lv>=trainingLimit(p.ovr)||s.gems<cost)return null;
 const result={id:p.id,from:p.ovr+lv,to:p.ovr+lv+1,cost};
 s.gems-=cost;(s.up||(s.up={}))[p.id]=lv+1;return result;
}
export function exchangeGems(s,id){
 migrateWallet(s);const offer=GEM_OFFERS.find(o=>o.id===id);
 if(!offer||!Number.isSafeInteger(s.coins)||s.coins<offer.coins||!Number.isSafeInteger(s.gems+offer.gems))return false;
 s.coins-=offer.coins;s.gems+=offer.gems;return true;
}
export function matchGems(gf,ga){return gf>ga?12:gf===ga?7:4;}
