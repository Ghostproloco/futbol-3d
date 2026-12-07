// Restart flow and geometry. No rendering, input devices, or wall-clock timers.
import { clamp } from './engine.js';
export const RESTART_RULES = {
  ko: { label:'SAQUE DE CENTRO', setup:0.55, windup:0, distance:9.15 },
  throw: { label:'SAQUE DE BANDA', setup:0.7, windup:0.36, distance:2.05 },
  gk: { label:'SAQUE DE PUERTA', setup:0.7, windup:0.2, distance:0 },
  corner: { label:'CÓRNER', setup:0.8, windup:0.2, distance:9.15 },
  fk: { label:'TIRO LIBRE', setup:0.8, windup:0.18, distance:9.15 },
  pen: { label:'PENALTI', setup:0.9, windup:0.22, distance:0 },
};
export class Restart {
  constructor(kind, team, taker, spot, presentation = {}) {
    this.kind=kind;this.team=team;this.taker=taker;this.spot={...spot};
    this.rules=RESTART_RULES[kind] || RESTART_RULES.fk;
    this.stoppage=presentation.stoppage||0;this.formation=presentation.formation||0;this.presentationElapsed=0;
    this.phase=this.stoppage+this.formation>0?'stoppage':'setup';this.elapsed=0;this.windup=0;this.pending=null;this.selection=null;
    this.manualSelection=false;this.supports=[];this.released=false;
  }
  request(action,power=0.5) {
    if(this.phase==='windup'||this.released) return;
    this.pending={action,power:clamp(power,0,1)};
    if(this.phase==='ready') this.startWindup();
  }
  startWindup() { this.phase='windup';this.windup=this.rules.windup; }
  tick(dt) {
    if(this.released) return null;
    if(this.phase==='stoppage'||this.phase==='formation') {
      this.presentationElapsed+=dt;
      this.phase=this.presentationElapsed<this.stoppage?'stoppage':this.presentationElapsed<this.stoppage+this.formation?'formation':'setup';
      return null;
    }
    this.elapsed+=dt;
    if(this.phase==='setup' && this.elapsed>=this.rules.setup) {
      this.phase='ready';if(this.pending)this.startWindup();
    } else if(this.phase==='windup') this.windup-=dt;
    if(this.phase==='windup' && this.windup<=0) {
      this.released=true;this.phase='released';return this.pending;
    }
    return null;
  }
}
export const offsideExempt = kind => ['throw','corner','gk'].includes(kind);
export function inwardAim(x,z,side) {
  // The thrower faces into the field even if the stick points beyond the touchline.
  const inward=Math.max(0.35,-side*z), length=Math.hypot(x,inward);
  return {x:x/length,z:-side*inward/length};
}
export function throwTrajectory(from,to,long=false) {
  let dx=to.x-from.x,dz=to.z-from.z;
  const length=Math.hypot(dx,dz)||1, distance=Math.min(length,long?28:17);
  dx*=distance/length;dz*=distance/length;
  const time=(long?0.8:0.65)+distance/(long?24:28);
  // Target a controllable chest-height arrival instead of applying foot-pass speed to an overhead throw.
  return {vx:dx/time,vz:dz/time,vy:(0.9-from.y+4.9*time*time)/time,time,x:from.x+dx,z:from.z+dz};
}
export function firstExit(before,after,hl=52.5,hw=34,r=0.18) {
  const candidates=[];
  for(const [axis,limit] of [['x',hl+r],['z',hw+r]]) {
    for(const side of [-1,1]) {
      const a=before[axis]*side,b=after[axis]*side;
      if(b<=limit) continue;
      const t=a<=limit && b>a ? clamp((limit-a)/(b-a),0,1) : 0;
      candidates.push({axis,side,t,x:before.x+(after.x-before.x)*t,z:before.z+(after.z-before.z)*t,y:before.y+(after.y-before.y)*t});
    }
  }
  return candidates.sort((a,b)=>a.t-b.t)[0] || null;
}
