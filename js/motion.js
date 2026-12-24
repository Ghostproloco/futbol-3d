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
 const decel=shot?31:24,speed=Math.hypot(p.vx,p.vz),next=p.strikeFar?speed:Math.max(Math.min(speed,p.strikeKeep||0),speed-decel*dt);   // v57: strikeKeep = velocidad que mantiene el que manejas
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
// v53: regates con el balón llevado por el pie. Fotogramas clave [k, delante, alto, lado] con k = progreso 0..1 del
// regate; "lado" en metros hacia el lado de SALIDA (×sd), "delante"/"alto" respecto a la cadera (suelo ≈ -0,84).
// Cada regate tiene: pierna A (la que hace el gesto: lado ±1 respecto a la salida), pierna B y dónde va el balón
// (delante, lado; respecto al centro del cuerpo). main.js mueve el balón con SKILL_KF[t].ball y models.js las piernas.
export const SKILL_KF={
 // bicicleta: la pierna contraria a la salida rodea el balón por dentro→encima→fuera y apoya; el otro pie la saca con el exterior
 step:{a:-1,A:[[0,0,-.84,-.12],[.15,.24,-.68,.02],[.32,.44,-.63,-.12],[.5,.36,-.8,-.42],[.62,.2,-.84,-.38],[1,0,-.84,-.14]],
       B:[[0,0,-.84,.12],[.55,-.02,-.84,.12],[.7,.3,-.74,.02],[.85,.46,-.8,.3],[1,.14,-.84,.14]],
       ball:[[0,.46,0],[.66,.46,0],[.9,.56,.42],[1,.6,.48]],lean:[[0,0],[.2,-1],[.55,-1],[.75,1],[1,.4]],prof:[[0,.15],[.6,.2],[.66,1.5],[1,1.3]]},
 // croqueta: interior de un pie lleva el balón al otro pie con un saltito de lado
 croq:{a:-1,A:[[0,.05,-.84,-.14],[.25,.3,-.78,-.12],[.45,.36,-.8,.08],[.65,.1,-.84,-.1],[1,0,-.84,-.12]],
       B:[[0,0,-.84,.12],[.3,.05,-.78,.42],[.55,.3,-.8,.38],[.8,.28,-.84,.32],[1,.05,-.84,.14]],
       ball:[[0,.42,-.15],[.25,.42,-.12],[.55,.42,.3],[1,.5,.32]],lean:[[0,0],[.25,-.4],[.6,1],[1,.3]],prof:[[0,.35],[.25,.4],[.4,1.3],[1,1.1]]},
 // cola de vaca / arrastre: pisa el balón con la suela, lo arrastra hacia atrás por detrás de la pierna de apoyo y sale
 drag:{a:-1,A:[[0,.05,-.84,-.1],[.18,.42,-.64,-.02],[.5,.02,-.66,0],[.72,-.16,-.8,.16],[1,0,-.84,-.12]],sole:[[0,0],[.15,.5],[.55,.5],[.75,0],[1,0]],
       B:[[0,0,-.84,.12],[1,0,-.84,.12]],
       ball:[[0,.46,0],[.18,.46,0],[.55,.08,.02],[.8,-.22,.26],[1,-.3,.3]],lean:[[0,0],[.3,0],[.7,1],[1,.5]],prof:[[0,.2],[.2,.5],[.5,1.2],[1,1.2]]},
 // autopase: empeine estirado, toque largo y arrancada (el balón lo lleva carryBall)
 knock:{a:1,A:[[0,0,-.84,.1],[.15,-.25,-.66,.1],[.35,.6,-.7,.05],[.6,.25,-.84,.1],[1,0,-.84,.1]],B:[[0,0,-.84,-.12],[1,0,-.84,-.12]],lean:[[0,0],[1,0]],prof:[[0,1],[1,1]]},
};
const ez=t=>t*t*(3-2*t);
export function skillKey(K,k){let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const a=K[i],b=K[i+1],t=ez(clamp((k-a[0])/((b[0]-a[0])||1),0,1));return a.slice(1).map((v,j)=>v+(b[j+1]-v)*t);}
