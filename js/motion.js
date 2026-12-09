// Shared simulation/animation geometry. Metres and seconds; no renderer or input dependencies.
import {clamp} from './engine.js';
export const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const STRIKE_FOLLOW={shot:.55,pass:.32};   // seguimiento visible tras el contacto
export function strikeDuration(kind,speed=0,turn=0,charged=0){
 // A moving, badly oriented player needs an extra adjustment step. Charging already shows the backswing.
 return (kind==='shot'?.23:.13)+Math.min(speed,9)*(kind==='shot'?.009:.004)+Math.min(Math.abs(turn),Math.PI)*.035-Math.min(1,charged)*.035;
}
export function strikeMotion(p,dt){
 const progress=clamp(1-p.strikeT/p.strikeDur,0,1),shot=p.strikeKind==='shot';
 const decel=shot?31:24,speed=Math.hypot(p.vx,p.vz),next=Math.max(0,speed-decel*dt);
 if(speed){p.vx*=next/speed;p.vz*=next/speed;}
 const da=angleDelta(p.face,p.strikeFacing??p.face),rate=shot?14:18;
 p.face+=clamp(da,-rate*dt,rate*dt);
 return progress;
}
// Two-bone leg IK in the model's forward/up plane. Bend knees backwards, never through the ground.
export function legPose(x,y,thigh=.44,shin=.42){
 const distance=clamp(Math.hypot(x,y),Math.abs(thigh-shin)+.001,thigh+shin-.001);
 const knee=-Math.acos(clamp((distance*distance-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1));
 const hip=Math.atan2(x,-y)-Math.atan2(shin*Math.sin(knee),thigh+shin*Math.cos(knee));
 return {hip,knee};
}
export function receivingVelocity(p,target,vmax=7.8){
 const dx=target.x-p.x,dz=target.z-p.z,L=Math.hypot(dx,dz);
 // Brake into the control point instead of overshooting it and turning back after the pass.
 const speed=Math.min(vmax,Math.sqrt(2*16*Math.max(0,L-.12)));
 return {x:L>.12?dx/L*speed:0,z:L>.12?dz/L*speed:0};
}
