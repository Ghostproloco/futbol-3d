import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Restart, inwardAim, throwTrajectory, firstExit, offsideExempt} from '../js/restarts.js';
test('early input is buffered, ball stays dead through setup and windup, release fires once',()=>{
 const s=new Restart('throw',0,{}, {x:0,z:34});s.request('pass',0.5);
 for(let i=0;i<60;i++)assert.equal(s.tick(1/60),null);
 let releases=0;for(let i=0;i<120;i++)if(s.tick(1/60))releases++;
 assert.equal(releases,1);assert.equal(s.phase,'released');
});
test('outward aiming is constrained inside on both touchlines, with normalized vectors',()=>{
 for(const side of [-1,1])for(const x of [-1,0,1])for(const z of [-1,0,1]) {
  const a=inwardAim(x,z,side);assert.ok(a.z*side<0);assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-8);
 }
});
test('short/long throws arrive at the advertised position and height without exceeding range',()=>{
 for(const long of [false,true])for(const distance of [4,10,17,28,45]) {
  const from={x:0,y:2.05,z:33.95},to={x:distance*0.4,z:33.95-distance*0.9};
  const v=throwTrajectory(from,to,long),t=v.time;
  assert.ok(Math.abs(from.y+v.vy*t-4.9*t*t-0.9)<1e-8);
  assert.ok(Math.hypot(v.x-from.x,v.z-from.z)<=(long?28:17)+1e-8);
  assert.ok(v.z<from.z);
 }
});
test('diagonal exits are classified by the first line crossed, not fixed touchline priority',()=>{
 const a={x:51,y:0.18,z:33},b={x:55,y:0.18,z:34.5};
 assert.equal(firstExit(a,b).axis,'x');
 assert.equal(firstExit(a,{x:53,y:0.18,z:37}).axis,'z');
 assert.equal(firstExit(a,{x:52,y:0.18,z:33.9}),null);
});
test('offside exemption only applies directly from throw, corner or goal kick',()=>{
 for(const k of ['throw','corner','gk'])assert.equal(offsideExempt(k),true);
 for(const k of ['fk','ko','pen',null])assert.equal(offsideExempt(k),false);
});

test('stoppage and formation finish before setup or an early release can advance',()=>{
 const s=new Restart('throw',0,{}, {x:0,z:34},{stoppage:.6,formation:1.25});s.request('pass',.5);
 for(let i=0;i<30;i++)assert.equal(s.tick(1/60),null);
 assert.equal(s.phase,'stoppage');assert.equal(s.elapsed,0);
 for(let i=0;i<60;i++)assert.equal(s.tick(1/60),null);
 assert.equal(s.phase,'formation');assert.equal(s.elapsed,0);
 for(let i=0;i<24;i++)assert.equal(s.tick(1/60),null);
 assert.equal(s.phase,'setup');assert.ok(s.elapsed<.1);
 let releases=0;for(let i=0;i<150;i++)if(s.tick(1/60))releases++;
 assert.equal(releases,1);
});
