import {test} from 'node:test';
import assert from 'node:assert/strict';
import {receptionPoint,receivingOverride,pressurePoint} from '../js/assistance.js';
test('receiver moves into a reachable rolling pass instead of staying at the original endpoint',()=>{
 const p={x:12,z:3,vx:0,vz:0};
 const r=receptionPoint({x:0,z:0,y:.18,vx:13,vz:0,vy:0},p);
 assert.equal(r.reachable,true);assert.ok(r.x>7&&r.x<20);assert.equal(r.z,0);
});
test('an unrecoverable fast ball never produces an off-field chase target',()=>{
 for(const side of [-1,1]){
  const r=receptionPoint({x:50,z:side*33,y:.18,vx:18,vz:side*22,vy:0},{x:30,z:0,vx:0,vz:0});
  assert.ok(Math.abs(r.x)<52.5&&Math.abs(r.z)<34);assert.equal(r.reachable,false);
 }
});
test('small or brief stick changes retain receiving; a sustained manual change cancels',()=>{
 const old={x:1,z:0};let time=0;
 for(let i=0;i<5;i++){const r=receivingOverride(old,{x:0,z:1},time);time=r.time;assert.equal(r.cancel,false);}
 assert.equal(receivingOverride(old,{x:1,z:.2},time).time,0);
 for(let i=0;i<12;i++){const r=receivingOverride(old,{x:0,z:1},time);time=r.time;}
 assert.equal(receivingOverride(old,{x:0,z:1},time).cancel,true);
});
test('containing approaches the ball from the side when the owner shields it',()=>{
 const target=pressurePoint({x:-2,z:0},{x:0,z:0,face:0},{x:.6,z:0,vx:0,vz:0});
 assert.ok(Math.abs(target.z)>1);assert.ok(target.x>.5);
});
