import {test} from 'node:test';import assert from 'node:assert/strict';
import {strikeDuration,strikeMotion,legPose,receivingVelocity} from '../js/motion.js';
import {receptionPoint} from '../js/assistance.js';
test('a sprinting shot plants before contact at 30, 60 and 120 simulation Hz',()=>{
 for(const hz of [30,60,120]){const p={vx:8.5,vz:0,face:0,strikeFacing:.8,strikeKind:'shot'};p.strikeT=p.strikeDur=strikeDuration('shot',8.5,.8);
  while(p.strikeT>0){p.strikeT-=1/hz;strikeMotion(p,1/hz);}assert.ok(Math.hypot(p.vx,p.vz)<.1);assert.ok(Math.abs(p.face-.8)<.01);}
 assert.ok(strikeDuration('shot',8,2)>strikeDuration('shot',0,0));assert.ok(strikeDuration('pass',0,0)<strikeDuration('shot',0,0));
});
test('the strike leg reaches its target with a bent knee and finite angles',()=>{
 for(const [x,y] of [[-.27,-.59],[.37,-.7],[.05,-.83],[.64,-.4]]){const r=legPose(x,y),px=.44*Math.sin(r.hip)+.42*Math.sin(r.hip+r.knee),py=-.44*Math.cos(r.hip)-.42*Math.cos(r.hip+r.knee);assert.ok(r.knee<0);assert.ok(Math.hypot(px-x,py-y)<.003);}
 for(const [x,y] of [[0,0],[100,-100]])assert.ok(Object.values(legPose(x,y)).every(Number.isFinite));
});
test('reception brakes near the control point and stops without oscillating',()=>{
 const p={x:0,z:0};assert.ok(receivingVelocity(p,{x:10,z:0}).x>7);assert.ok(receivingVelocity(p,{x:.3,z:0}).x<3);assert.deepEqual(receivingVelocity(p,{x:.1,z:0}),{x:0,z:0});
});
test('running away from a pass is not counted as useful interception momentum',()=>{
 const ball={x:0,y:.18,z:0,vx:12,vy:0,vz:0};
 const towards=receptionPoint(ball,{x:12,z:3,vx:-6,vz:-2}),away=receptionPoint(ball,{x:12,z:3,vx:6,vz:2});
 assert.ok(away.t>towards.t,JSON.stringify({towards,away}));
});
