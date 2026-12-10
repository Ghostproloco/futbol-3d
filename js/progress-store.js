import {isSpecialCardId,SPECIAL_CARD_COUNT} from './special-cards.js';
// The working save stays compatible with existing game modules. Account backups are kept separately.
export const PROGRESS_KEYS=Object.freeze(['gl_my','gl_comp2','gl_career','gl_ach','gl_events','gl_tut_done']);
export const MAX_SAVE_BYTES=400000;
export const ACTIVE_KEY='gl_cloud_active';
export const CLUB_COUNT=172;   // v48: 96 clubes + 4 ligas nuevas (ids de carta = club*100 + n.º); igual que CLUBS.length en data.js
const validId=n=>Number.isInteger(n)&&(isSpecialCardId(n)||(n>=0&&Math.floor(n/100)<CLUB_COUNT&&n%100<18));
export function validateSnapshot(input) {
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!PROGRESS_KEYS.includes(k)))throw Error('invalid-save');
 const s=JSON.stringify(input);if(new TextEncoder().encode(s).length>MAX_SAVE_BYTES)throw Error('save-too-large');
 let count=0;function walk(o,depth=0){if(++count>70000||depth>32)throw Error('invalid-save');if(typeof o==='number'&&!Number.isFinite(o))throw Error('invalid-save');if(o&&typeof o==='object')for(const k of Object.keys(o)){if(['__proto__','constructor','prototype'].includes(k))throw Error('invalid-save');walk(o[k],depth+1);}}
 walk(input);
 if(input.gl_my){const m=input.gl_my;if(m.gems!==undefined&&(!Number.isSafeInteger(m.gems)||m.gems<0))throw Error('invalid-save');if(!Number.isSafeInteger(m.coins)||m.coins<0||!Array.isArray(m.cards)||m.cards.length<11||m.cards.length>CLUB_COUNT*18+SPECIAL_CARD_COUNT||!m.cards.every(validId)||!Array.isArray(m.xi)||m.xi.length!==11||!m.xi.every(id=>m.cards.includes(id)))throw Error('invalid-save');}
 for(const k of ['gl_comp2','gl_career','gl_ach','gl_events'])if(input[k]!=null&&(typeof input[k]!=='object'||Array.isArray(input[k])))throw Error('invalid-save');
 if(input.gl_tut_done!=null&&input.gl_tut_done!=='1')throw Error('invalid-save');
 return JSON.parse(s);
}
export function snapshot(storage=localStorage){const out={};for(const k of PROGRESS_KEYS){const v=storage.getItem(k);if(v!==null)out[k]=k==='gl_tut_done'?v:JSON.parse(v);}return validateSnapshot(out);}
export const sameSave=(a,b)=>PROGRESS_KEYS.every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]));
export function meaningful(s){const m=s.gl_my;return !!(m&&(m.coins!==2000||(m.gems!==undefined&&m.gems!==60)||m.cards.length>18||m.w||m.d||m.l||Object.keys(m.up||{}).length)||s.gl_career||Object.keys(s.gl_comp2||{}).length||s.gl_ach?.played||s.gl_events?.done?.length||s.gl_tut_done);}
export function installSnapshot(s,storage=localStorage){s=validateSnapshot(s);const before=snapshot(storage);try{for(const k of PROGRESS_KEYS){if(s[k]===undefined)storage.removeItem(k);else storage.setItem(k,k==='gl_tut_done'?s[k]:JSON.stringify(s[k]));}}catch(e){for(const k of PROGRESS_KEYS){try{if(before[k]===undefined)storage.removeItem(k);else storage.setItem(k,k==='gl_tut_done'?before[k]:JSON.stringify(before[k]));}catch(_){}}throw e;}}
let context;
export function activateContext(uid,storage=localStorage){storage.setItem(ACTIVE_KEY,uid||'guest');context=uid||'guest';}
export function writeProgress(key,value,storage=localStorage){
 if(!PROGRESS_KEYS.includes(key))throw Error('invalid-progress-key');
 const active=storage.getItem(ACTIVE_KEY)||'guest';if(context===undefined)context=active;
 if(context!==active){if(typeof window!=='undefined')window.dispatchEvent(new Event('gl-account-changed'));throw Error('account-changed');}
 const next=value===null?null:typeof value==='string'?value:JSON.stringify(value);
 if(storage.getItem(key)===next)return;
 try{if(next===null)storage.removeItem(key);else storage.setItem(key,next);}catch(e){if(typeof window!=='undefined')window.dispatchEvent(new Event('gl-progress-error'));throw e;}
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('gl-progress',{detail:{key}}));
}
export function summary(s){const m=s.gl_my;return `${m?.coins??0} monedas · ${m?.gems??60} gemas · ${m?.cards?.length??0} jugadores${s.gl_career?' · Carrera guardada':''}`;}
