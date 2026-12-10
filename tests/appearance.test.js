import {test} from 'node:test';
import assert from 'node:assert/strict';
import {APPEARANCE_COUNT,appearanceFor} from '../js/appearance.js';
import {REAL} from '../js/real.js';

test('all 96 squads have individual bounded visual profiles',async()=>{
 const {CLUBS,squad,card}=await import('../js/data.js');
 assert.equal(CLUBS.length,172);assert.equal(APPEARANCE_COUNT,1728);
 const styles=new Set();
 for(let ci=0;ci<96;ci++)for(const p of squad(ci)){
  assert.deepEqual(appearanceFor(p.id),Object.fromEntries(['skin','hair','hairCol','beard','height','build'].map(k=>[k,p[k]])));
  assert.ok(p.skin>=0&&p.skin<8&&p.hair>=0&&p.hair<16&&p.hairCol>=0&&p.hairCol<7&&p.beard>=0&&p.beard<5);
  assert.ok(p.height>=.85&&p.height<=1.2&&p.build>=.9&&p.build<=1.12);
  assert.equal(card(p.id).hair,p.hair);styles.add(p.hair);
 }
 assert.ok(styles.size>=12);
 // v48: las 4 ligas nuevas (clubes 96-171) usan el aspecto generado por país, con los mismos límites
 for(let ci=96;ci<CLUBS.length;ci++)for(const p of squad(ci)){
  assert.ok(p.skin>=0&&p.skin<8&&p.hair>=0&&p.hair<16&&p.hairCol>=0&&p.hairCol<7&&p.beard>=0&&p.beard<5,p.name);
  assert.ok(p.height>=.85&&p.height<=1.2&&p.build>=.9&&p.build<=1.12);assert.equal(card(p.id).hair,p.hair);
 }
});
test('legacy local editors cannot override official visual profiles or names',async()=>{
 globalThis.localStorage={getItem:k=>JSON.stringify(k==='gl_looks'?{9:{skin:0,hair:7}}:k==='gl_names'?{9:'Old alias'}:k==='gl_clubs'?{0:{name:'Old club'}}:{})};
 try {
  const {squad,CLUBS}=await import('../js/data.js?legacy-appearance-test');
  assert.equal(squad(0)[9].name,'Mbappé');assert.equal(CLUBS[0].name,'Real Madrid');
  assert.deepEqual(appearanceFor(9),Object.fromEntries(['skin','hair','hairCol','beard','height','build'].map(k=>[k,squad(0)[9][k]])));
 } finally {delete globalThis.localStorage;}
});
test('changing display names keeps the same visual identity',async()=>{
 const original=REAL[0][2];
 try {
  REAL[0][2]=original.replace('Courtois 89','Portero Nuevo 89');
  const {squad}=await import('../js/data.js?renamed-appearance-test');const p=squad(0)[0];
  assert.equal(p.name,'Portero Nuevo');assert.equal(p.id,0);assert.equal(p.height,appearanceFor(0).height);assert.equal(p.hair,appearanceFor(0).hair);
 } finally {REAL[0][2]=original;}
});
test('look callers receive independent copies and recognizable contrasting features',()=>{
 const a=appearanceFor(9);a.skin=0;assert.equal(appearanceFor(9).skin,4);
 assert.equal(appearanceFor(2009).hairCol,3);assert.ok(appearanceFor(0).height>appearanceFor(9).height);
 assert.equal(appearanceFor(305).hair,12);assert.equal(appearanceFor(1105).hair,7);
});
test('las partidas guardadas aceptan cartas de todas las ligas (v48)',async()=>{
 const {CLUBS,squad}=await import('../js/data.js');const {CLUB_COUNT,validateSnapshot}=await import('../js/progress-store.js');
 assert.equal(CLUB_COUNT,CLUBS.length);
 const cards=[...squad(0).slice(0,11).map(p=>p.id),squad(171)[0].id];
 assert.ok(validateSnapshot({gl_my:{coins:10,gems:0,cards,xi:cards.slice(0,11)}}));
});
