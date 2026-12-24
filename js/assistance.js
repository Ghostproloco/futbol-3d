// Receiving and containing helpers: simulation coordinates, no renderer or device events.
import { clamp, groundTravel, ROLL_DECEL, runReach, segmentDistance } from './engine.js';

// Follow the earliest reachable point BEFORE the ball leaves the pitch. Unlike a terminal interception
// guess, this never sends a receiver to a point metres beyond a touchline.
export function receptionPoint(ball,p,vmax=7.8,hl=52.5,hw=34) {
  const b={x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz};
  const dt=1/30;
  const head=(p.wantHeader||0)>0,height=head?2.15:1.55,reachRadius=head?.25:.55;
  let best={x:clamp(b.x,-hl+.35,hl-.35),z:clamp(b.z,-hw+.35,hw-.35),t:0,reachable:false},bestMiss=Infinity;
  for(let t=0;t<=4;t+=dt) {
    if(Math.abs(b.x)>hl+.18||Math.abs(b.z)>hw+.18)break;
    if(b.y<height && b.vy<=1) {
      const dx=b.x-p.x,dz=b.z-p.z,L=Math.hypot(dx,dz)||1;
      // Momentum away from the interception must first be cancelled. Total speed is not useful speed.
      const startSpeed=clamp(((p.vx||0)*dx+(p.vz||0)*dz)/L,-vmax,vmax);
      const reach=Math.max(0,runReach(p,startSpeed,vmax,t));   // v117: la misma física con la que corre
      const miss=Math.hypot(b.x-p.x,b.z-p.z)-reach-reachRadius;
      if(miss<bestMiss){bestMiss=miss;best={x:clamp(b.x,-hl+.35,hl-.35),z:clamp(b.z,-hw+.35,hw-.35),t,reachable:miss<=0};}
      if(miss<=0)return best;
    }
    const speed=Math.hypot(b.vx,b.vz),rolling=b.y<=.2&&b.vy<=0;
    const distance=rolling?groundTravel(speed,dt):speed*dt;
    if(speed>0){b.x+=b.vx/speed*distance;b.z+=b.vz/speed*distance;}
    b.vy-=9.8*dt;b.y+=b.vy*dt;
    if(b.y<.18){b.y=.18;if(b.vy<-2){b.vy*=-.5;b.vx*=.8;b.vz*=.8;}else b.vy=0;}
    const drag=rolling?Math.max(0,speed-ROLL_DECEL*dt)/(speed||1):Math.exp(-.08*dt);
    b.vx*=drag;b.vz*=drag;
  }
  return best;
}

// Brief thumb drift must not silently cancel receiving. A sustained, clear direction change still gives
// full manual control; neutral input and the original passing direction keep the assistance active.
export function receivingOverride(previous,stick,elapsed=0,dt=1/60) {
  const m=Math.hypot(stick.x,stick.z),old=Math.hypot(previous?.x||0,previous?.z||0);
  const dot=m>.01&&old>.01?(stick.x*previous.x+stick.z*previous.z)/(m*old):1;
  const deliberate=m>.55 && (old<.2 || dot<.55);
  const time=deliberate?elapsed+dt:0;
  return {time,cancel:time>=.14};
}

// Approach the exposed ball; go round the carrier if his body blocks a clean standing tackle.
export function pressurePoint(p,owner,ball) {
  const future={x:ball.x+ball.vx*.12,z:ball.z+ball.vz*.12};
  const blocked=segmentDistance(owner.x,owner.z,p.x,p.z,future.x,future.z);
  if(blocked.distance<.62&&blocked.t>.15&&blocked.t<.97) {
    let dx=future.x-owner.x,dz=future.z-owner.z,L=Math.hypot(dx,dz);
    if(L<.2){dx=Math.cos(owner.face);dz=Math.sin(owner.face);L=1;}
    const a={x:owner.x+dx/L*.85-dz/L*1.05,z:owner.z+dz/L*.85+dx/L*1.05};
    const b={x:owner.x+dx/L*.85+dz/L*1.05,z:owner.z+dz/L*.85-dx/L*1.05};
    return Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b;
  }
  return future;
}
