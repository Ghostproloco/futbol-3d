import { Restart, inwardAim, throwTrajectory, offsideExempt } from './restarts.js';
import { cardFor } from './contact.js';
import { shapeTarget } from './engine.js';
import { Sound } from './audio.js';

export function createMatchRules(match) {
  const {
    HL, HW, GOAL_W, GOAL_H, R, ball, players, forms, slots, input, officials,
    dirOf, clamp, rnd, msOf, shortOf, buzz, logEvent, flash, clearInput, setCtrl,
    humanTeam, nearestOf, bestReceiver, kick, ballPhysics, doShot, doThrough,
    passTo, doPass, prepareReceiver
  } = match;

  function offLine(team) { const d = dirOf(team); const xs = match.teams[1 - team].map(o => o.x * d).sort((a, b) => b - a); return xs.length > 1 ? xs[1] : -1e9; }
  function offsideMark(p, t) { const d = dirOf(p.team); return t.x * d > 0 && t.x * d > ball.x * d + 0.3 && t.x * d > offLine(p.team) + 0.3 ? t : null; }

  function markOffsideAtKick(p, sourceKind) {
    // fuera de juego: se fija en el momento del golpeo (salvo banda, córner y saque de puerta)
    ball.offsideSet = offsideExempt(sourceKind) ? null : match.teams[p.team].filter(t => t !== p && offsideMark(p, t));
    if (ball.offsideSet && !ball.offsideSet.length) ball.offsideSet = null;
    // v47 (VAR): cuánto está adelantado cada uno al golpeo y dónde estaba el penúltimo defensor
    if (ball.offsideSet) { const d = dirOf(p.team), line = Math.max(ball.x * d, offLine(p.team)); ball.offsideInfo = new Map(ball.offsideSet.map(t => [t, { margin: t.x * d - line, ax: t.x, az: t.z, dx: line * d }])); }
    // v102: foto de la línea en cada golpeo (para el VAR que pide el jugador) y defensas que levantan el brazo si hay
    // un atacante justo en la línea
    if (!offsideExempt(sourceKind)) {
      const d = dirOf(p.team), line = Math.max(ball.x * d, offLine(p.team)); let near = -9;
      const pos = new Map(); for (const t of match.teams[p.team]) if (t !== p) { pos.set(t, [t.x, t.z]); if (t.x * d > 0) near = Math.max(near, t.x * d - line); }
      ball.kickSnap = { team: p.team, dx: line * d, pos };
      if (match.appealOff && near > -1.2 && near < 1) match.appealOff(1 - p.team);
    } else ball.kickSnap = null;
  }

  // Todo toque pasa por aquí: doble toque del sacador, fuera de juego y registro del último toque.
  // Devuelve false si el toque ha parado el juego.
  function touchBall(p) {
    if (secondTouch(p)) return false;
    touchRestart(p);
    if (ball.varFlag && ball.varFlag.team !== p.team) ball.varFlag = null;   // el rival la tocó: esa jugada ya no acaba en gol revisable
    const oi = ball.offsideSet && ball.offsideSet.includes(p) && ball.offsideInfo && ball.offsideInfo.get(p);
    // v47: el asistente se equivoca a veces en los fueras de juego muy justos (menos de 0,7 m) y deja seguir; si la jugada
    // acaba en gol, el VAR lo revisa (main.js → startVar)
    if (match.state === 'play' && oi && oi.margin < 0.7 && !match.noVar && Math.random() < 0.5 * (1 - oi.margin / 0.7) + 0.15) {
      ball.varFlag = { team: p.team, who: p.name, margin: oi.margin, ax: oi.ax, az: oi.az, dx: oi.dx }; logEvent('offside_missed', { who: p.name, team: p.team, margin: +oi.margin.toFixed(2) });
      ball.offsideSet = null; ball.offside = null; ball.offsideInfo = null;
    }
    if (match.state === 'play' && ball.offsideSet && ball.offsideSet.includes(p)) {
      ball.offsideSet = null; ball.offside = null; logEvent('offside', { who: p.name, team: p.team });
      Sound.whistle(1); officials.flag(p.x); freeKick(1 - p.team, p.x, p.z, '🚩 FUERA DE JUEGO'); Sound.say('offside', 2, Math.random() < 0.4 ? ['c_offside', null] : null); return false;
    }
    ball.offsideSet = null; ball.offside = null; ball.last = p.team; ball.lastTouch = p;
    return true;
  }

  function restartWith(p, x, z, msg, opts = {}) {
    if(!p) p=match.teams[opts.team ?? 0].find(q=>q.role!=='GK');
    if(!p) return;
    const kind=opts.kind || 'fk';
    for(const q of players) {
      q.vx=q.vz=q.stun=q.tackleT=q.slideT=q.pokeT=q.recoverT=q.diveT=q.getUpT=q.skillT=q.kickT=q.passT=q.headT=0;q.strikeT=q.swingK=0;q.strikeFn=null;q.hJump=null;q.jumpY=0;q.strikeAim=null;q.strikeFacing=null;q.strikeRecover=0;q.strikeContact=null;q.dive=null;q.tackleRead=0;
      q.holdThrow=q.holdBall=false;q.runTo=null;q.recvAssist=0;q.recvManual=false;q.gkReady=false;q.touchT=q.controlT=0;
    }
    p.x=x;p.z=kind==='throw' ? Math.sign(z)*(HW+0.12) : z;
    ball.x=x;ball.z=z;ball.y=R;ball.vx=ball.vy=ball.vz=0;
    ball.owner=p;ball.target=ball.offside=ball.noPick=ball.flightFrom=ball.restartOrigin=null;
    ball.noPickT=0;ball.shot=false;ball.last=p.team;ball.lastP=p;match.recCount=0;match.kickoffLock=-1;
    match.setPiece=kind;p.face=Math.atan2(-z,dirOf(p.team)*20);
    if(kind==='throw') {p.holdThrow=true;p.face=Math.atan2(-Math.sign(z),0);}
    if(kind==='gk') p.face=Math.atan2(0,dirOf(p.team));
    setCtrl(p);
    beginRestart(kind,p.team,p,{x,z});
    if(msg) flash(kind==='gk'&&humanTeam(p.team)?msg+' · PASE corto · TIRO largo':msg,kind==='gk'?1800:1000);
  }
  function beginRestart(kind,team,taker,spot) {
    logEvent('restart', { kind, team, x: +(spot?.x ?? 0).toFixed(1), z: +(spot?.z ?? 0).toFixed(1) });
    clearInput();
    const presentation=['throw','corner','gk'].includes(kind)?{stoppage:.6,formation:1.25}:kind==='fk'?{stoppage:.3,formation:.65}:{};
    ball.varFlag=null;match.restart=new Restart(kind,team,taker,spot,presentation);match.state='freeze';match.freeze=match.restart.rules.setup;
    for(const p of players){p.vx=p.vz=0;p.recvAssist=0;p.recvCancel=0;p.recvManual=false;p.recvStick=null;p.runTo=null;p.pressRead=0;}
    match.supportPlan[0].map.clear();match.supportPlan[1].map.clear();match.supportPlan[0].t=match.supportPlan[1].t=0;
    setCtrl(taker);
    enforceRestartDistance();
    if(match.restart.phase==='setup')positionRestartTeams();
  }
  function positionRestartTeams() {
    const {kind,team,taker,spot}=match.restart;
    if(kind!=='ko'&&kind!=='pen') {
      for(const q of players) {
        if(q===taker)continue;
        const d=dirOf(q.team),own=q.team===team;
        if(q.role==='GK'){q.x=-d*(HL-2.2);q.z=clamp(spot.z*.08,-3,3);continue;}
        const shape=shapeTarget(q.role,q.idx,spot.x*d,spot.z*d,own,clamp(spot.x*d+15,-10,HL-2),q.team===0?match.tactic:'balanced',match.shapeSlot?match.shapeSlot(q):null);
        q.x=clamp(shape.x*d,-HL+1.5,HL-1.5);q.z=clamp(shape.z*d,-HW+1.5,HW-1.5);q.face=Math.atan2(spot.z-q.z,spot.x-q.x);
      }
      arrangeSetPiece(taker,spot.x,spot.z);
    }
    if(kind==='throw') {
      const side=Math.sign(spot.z),d=dirOf(team);
      const support=match.teams[team].filter(q=>q!==taker&&q.role!=='GK').sort((a,b)=>Math.hypot(a.x-spot.x,a.z-spot.z)-Math.hypot(b.x-spot.x,b.z-spot.z)).slice(0,3);
      const offsets=[[d*5,-side*7],[-d*7,-side*10],[d*16,-side*14]];
      support.forEach((q,i)=>{
        q.x=clamp(spot.x+offsets[i][0],-HL+2,HL-2);q.z=clamp(spot.z+offsets[i][1],-HW+2,HW-2);
        q.face=Math.atan2(spot.z-q.z,spot.x-q.x);match.restart.supports.push(q);
      });
      match.restart.selection=support[0]||null;
    } else if(kind==='gk') {
      const d=dirOf(team),g=-d*HL;
      const support=match.teams[team].filter(q=>q!==taker&&q.role==='DF').slice(0,2);
      support.forEach((q,i)=>{q.x=g+d*12;q.z=i?10:-10;});
      match.restart.supports=support;match.restart.selection=support[0]||null;
    } else if(kind==='ko') {
      match.restart.selection=match.teams[team].filter(q=>q!==taker&&q.role==='MF').sort((a,b)=>Math.hypot(a.x-taker.x,a.z-taker.z)-Math.hypot(b.x-taker.x,b.z-taker.z))[0]||null;
    } else if(kind==='pen') {
      taker.face=Math.atan2(0,dirOf(team));
    } else {
      const dx=dirOf(team)*(HL-9)-taker.x,dz=-taker.z,L=Math.hypot(dx,dz)||1;
      match.restart.selection=bestReceiver(taker,{x:dx/L,z:dz/L},kind==='corner');
      // v66: en córner, por defecto al área (el más libre solía ser el que se ofrece en corto y todos los córners
      // acababan en pase corto y centro raso). En corto sólo a veces o si la persona lo elige con la dirección.
      if(kind==='corner'){const mates=match.teams[team].filter(q=>q!==taker),r=Math.random(),role=r<0.15?'short':r<0.5?'near':r<0.8?'far':'spot';
        const pick=mates.find(q=>q.cornerRole===role)||mates.find(q=>q.cornerRole==='near');if(pick)match.restart.selection=pick;}
      if(!match.restart.selection)match.restart.selection=match.teams[team].filter(q=>q!==taker&&q.role!=='GK').sort((a,b)=>Math.hypot(a.x-taker.x,a.z-taker.z)-Math.hypot(b.x-taker.x,b.z-taker.z))[0]||null;
    }
    for(const q of players) {q.vx=q.vz=q.touchT=q.controlT=q.diveT=q.getUpT=q.slideT=q.pokeT=q.tackleT=q.recoverT=q.skillT=q.kickT=q.passT=q.headT=0;q.strikeT=q.swingK=0;q.strikeFn=null;q.hJump=null;q.jumpY=0;q.strikeAim=null;q.strikeFacing=null;q.strikeRecover=0;q.strikeContact=null;q.dive=null;q.restartWindup=0;q.think=0.5;}
    enforceRestartDistance();
    for(let n=0;n<3;n++)for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
      const a=players[i],b=players[j];if(a===taker||b===taker)continue;
      let dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L>=1.15)continue;
      if(L<.01){dx=1;dz=(i%2?.2:-.2);L=Math.hypot(dx,dz);}
      const push=(1.15-L)/2;a.x=clamp(a.x-dx/L*push,-HL+1,HL-1);a.z=clamp(a.z-dz/L*push,-HW+1,HW-1);b.x=clamp(b.x+dx/L*push,-HL+1,HL-1);b.z=clamp(b.z+dz/L*push,-HW+1,HW-1);
    }
    enforceRestartDistance();match.restart.placed=true;
  }
  function enforceRestartDistance() {
    if(!match.restart)return;
    const {taker,team,kind,spot,rules}=match.restart,d=dirOf(team);
    for(const q of players) {
      if(q===taker)continue;
      // Opponents stay outside the penalty area at goal kicks. Penalties keep everyone behind the ball and arc.
      if(kind==='gk'&&q.team!==team&&q.x*d < -HL+16.8&&Math.abs(q.z)<20.5)q.x=(-HL+17.2)*d;
      if(kind==='pen') {
        if(q.role==='GK'&&q.team!==team){q.x=d*(HL-0.8);q.z=clamp(q.z,-GOAL_W+0.5,GOAL_W-0.5);}
        else if(q.role!=='GK')q.x=Math.min(q.x*d,spot.x*d-9.4)*d;
        continue;
      }
      if(q.team===team)continue;
      let dx=q.x-spot.x,dz=q.z-spot.z,L=Math.hypot(dx,dz);
      if(L<rules.distance) {
        if(L<0.01){dx=-d;dz=kind==='throw'?-Math.sign(spot.z):0;L=Math.hypot(dx,dz);}
        q.x=clamp(spot.x+dx/L*rules.distance,-HL+0.35,HL-0.35);
        q.z=clamp(spot.z+dz/L*rules.distance,-HW+0.35,HW-0.35);
        // Clipping at a corner may reduce distance: use an in-field diagonal in that case.
        if(Math.hypot(q.x-spot.x,q.z-spot.z)<rules.distance-0.01) {
          const nx=spot.x>0?-1:1,nz=spot.z>0?-1:1;
          q.x=clamp(spot.x+nx*rules.distance*0.72,-HL+0.35,HL-0.35);
          q.z=clamp(spot.z+nz*rules.distance*0.72,-HW+0.35,HW-0.35);
        }
      }
    }
  }
  function cycleRestartReceiver() {
    if(!match.restart||match.restart.phase==='windup')return;
    const list=match.restart.supports.length?match.restart.supports:match.teams[match.restart.team].filter(p=>p!==match.restart.taker&&p.role!=='GK');
    if(!list.length)return;
    match.restart.selection=list[(list.indexOf(match.restart.selection)+1)%list.length];match.restart.manualSelection=true;
  }
  function restartInput(kind,on) {
    if(match.restart.team!==match.curSlot||!humanTeam(match.restart.team))return;
    if(kind==='skill'){cycleRestartReceiver();return;}
    if(kind==='passDown'){match.passHeld=true;match.passPow=0;return;}
    if(kind==='shootDown'){if(match.restart.kind==='throw'){match.passHeld=true;match.passPow=0;}else{match.shootHeld=true;match.shootPow=0;}return;}
    if(kind==='passUp'||(kind==='shootUp'&&match.restart.kind==='throw')) {
      if(match.passHeld)match.restart.request(match.passPow>0.42||kind==='shootUp'?'long':'pass',match.passPow);
      match.passHeld=false;match.passPow=0;return;
    }
    if(kind==='shootUp'){if(match.shootHeld)match.restart.request('shot',Math.max(0.25,match.shootPow));match.shootHeld=false;match.shootPow=0;return;}
    if(kind==='cross'&&on)match.restart.request('long',0.7);
    if(kind==='long'&&on)match.restart.request('through',0.5);
  }
  function updateRestart(dt) {
    const ctx=match.restart;
    match.freeze=Math.max(0,ctx.rules.setup-ctx.elapsed);
    if(match.passHeld)match.passPow=Math.min(1,match.passPow+dt*1.3);
    if(match.shootHeld)match.shootPow=Math.min(1,match.shootPow+dt*1.25);
    for(const q of players) {q.vx=q.vz=0;q.stun=Math.max(0,q.stun-dt);q.tackleT=0;}
    const aim=Math.hypot(input.x,input.z)>0.25;
    if(aim && ctx.team===match.curSlot && humanTeam(ctx.team) && ctx.phase!=='windup') {
      let direction={x:input.x,z:input.z};
      if(ctx.kind==='throw') direction=inwardAim(input.x,input.z,Math.sign(ctx.spot.z));
      ctx.taker.face=Math.atan2(direction.z,direction.x);
      const candidate=bestReceiver(ctx.taker,direction,ctx.kind!=='ko');
      if(candidate && (!ctx.manualSelection||aim))ctx.selection=candidate;
    }
    if(ctx.selection && (!aim||ctx.phase==='windup'))ctx.taker.face=Math.atan2(ctx.selection.z-ctx.taker.z,ctx.selection.x-ctx.taker.x);
    if(ctx.kind==='throw') {
      const inward=inwardAim(Math.cos(ctx.taker.face),Math.sin(ctx.taker.face),Math.sign(ctx.spot.z));
      ctx.taker.face=Math.atan2(inward.z,inward.x);
      ctx.taker.holdThrow=true;
    }
    enforceRestartDistance();
    const human=humanTeam(ctx.team);
    const wallWait=ctx.kind==='fk'&&ctx.wallN>0&&humanTeam(1-ctx.team)?2.4:0.45;   // v79: tiempo para elegir la barrera
    if(!ctx.pending && ((!human&&ctx.elapsed>ctx.rules.setup+wallWait)||(human&&ctx.elapsed>12))) {
      const near=Math.hypot(dirOf(ctx.team)*HL-ctx.taker.x,ctx.taker.z)<28;
      ctx.request(ctx.kind==='pen'||(ctx.kind==='fk'&&near)?'shot':ctx.kind==='corner'?'long':'pass',0.65);
    }
    const release=ctx.tick(dt);
    if(!ctx.placed&&(ctx.phase==='formation'||ctx.phase==='setup'))positionRestartTeams();
    ctx.taker.restartWindup=ctx.phase==='windup'?1-ctx.windup/(ctx.rules.windup||1):0;
    ballPhysics(dt);
    if(release) releaseRestart(ctx,release);
  }
  function releaseRestart(ctx,command) {
    match.restart=null;match.state='play';match.freeze=0;match.passHeld=match.shootHeld=false;match.passPow=match.shootPow=0;
    const p=ctx.taker,t=ctx.selection,aim={x:Math.cos(p.face),z:Math.sin(p.face)};
    if(ctx.kind==='throw') {launchThrow(p,t,command.action!=='pass',aim);return;}
    if(ctx.kind==='gk'&&(command.action==='shot'||command.action==='long')) {gkLong(p,aim);return;}
    if(command.action==='shot'&&ctx.kind==='fk'&&!humanTeam(ctx.team)) {aiFreeKick(p,ctx);return;}
    if(command.action==='shot')doShot(p,command.power,input.z);
    else if(command.action==='through')doThrough(p,aim);
    else if(t)passTo(p,t,command.action==='long'||ctx.kind==='corner');
    else doPass(p,aim,command.action==='long',command.power);
    if(ctx.indirect&&ball.restartOrigin)ball.restartOrigin.indirect=true;
  }
  // v79: falta directa de la IA. Antes usaba el stick del humano y casi todas daban en la barrera (3 goles de 90).
  // Ahora: con rosca al palo que no tapa la barrera (a veces fuerte por encima, al palo de la barrera) y con la
  // altura justa para pasar por encima; según el tiro del lanzador, a veces se queda corta y da en la barrera.
  function aiFreeKick(p,ctx) {
    const side=Math.sign(ctx.spot.z)||(Math.random()<0.5?1:-1),wall=players.filter(q=>q.wall),sho=p.info?.sho??70;
    const near=Math.random()<0.25;
    doShot(p,near?rnd(0.8,0.95):rnd(0.6,0.8),near?side*0.85:-side*rnd(0.85,1.02),near?'normal':'finesse');
    if(!wall.length)return;
    const wx=wall.reduce((a,q)=>a+q.x,0)/wall.length,wz=wall.reduce((a,q)=>a+q.z,0)/wall.length;
    // Parábola que pasa por encima de la barrera (a) y baja a la altura elegida en la portería (b): golpeo con caída.
    const hs0=Math.hypot(ball.vx,ball.vz)||1,ux=ball.vx/hs0,uz=ball.vz/hs0,A=Math.hypot(wx-ball.x,wz-ball.z),gx=dirOf(p.team)*HL;
    const B=Math.max(A+4,(gx-ball.x)/(ux||1e-3)),clear=Math.random()<0.55+(sho-60)/80,y0=ball.y;
    const hw=clear?rnd(2.35,2.6):rnd(1.5,2.1),hg=clear?rnd(1.2,2.5):rnd(1,2.2);
    const u2=2*(B*(hw-y0)-A*(hg-y0))/(9.8*A*B*(B-A));if(!(u2>0))return;
    const u=Math.sqrt(u2),hs=clamp(1/u,15,30),V=(hw-y0+4.9*A*A/(hs*hs))/A;
    ball.vx=ux*hs;ball.vz=uz*hs;ball.vy=V*hs;
  }
  // Saque de puerta largo: busca al compañero más adelantado en la dirección del stick; si no, balón largo a esa zona.
  function gkLong(p,aim) {
    const d=dirOf(p.team);let best=null,bs=-1e9;
    for(const t of match.teams[p.team]) {
      if(t===p||t.role==='GK'||t.sentOff)continue;
      const dx=t.x-p.x,dz=t.z-p.z,L=Math.hypot(dx,dz);
      if(dx*d<30||L>62)continue;
      const s=(dx*aim.x+dz*aim.z)/L*20+dx*d*0.15-match.teams[1-p.team].filter(o=>Math.hypot(o.x-t.x,o.z-t.z)<4).length*6;
      if(s>bs){bs=s;best=t;}
    }
    logEvent('gk_long',{by:p.name,to:best?.name||null});
    if(best)passTo(p,best,true);else{const a=aim.x*d>0.2?aim:{x:d,z:aim.z||0},L=Math.hypot(a.x,a.z)||1;kick(p,a.x/L*26,10,a.z/L*26,0.7);}
  }
  function launchThrow(p,target,long=false,aim) {
    const side=Math.sign(p.z),direction=inwardAim(aim?.x??Math.cos(p.face),aim?.z??Math.sin(p.face),side);
    const from={x:p.x,y:2.05,z:side*(HW-0.08)};
    let to=target?{x:target.x,z:target.z}:{x:p.x+direction.x*(long?24:11),z:from.z+direction.z*(long?24:11)};
    to={x:clamp(to.x,-HL+1.5,HL-1.5),z:clamp(to.z,-HW+2,HW-2)};
    const flight=throwTrajectory(from,to,long);
    ball.x=from.x;ball.z=from.z;ball.y=from.y;
    p.face=Math.atan2(flight.vz,flight.vx);
    kick(p,flight.vx,flight.vy,flight.vz,0.3);
    ball.delivery='throw';ball.aerialIntent='pass';ball.offside=null;ball.target=target||null;
    match.passCount++;msOf(p).p++;ball.passBy=p;   // v74: saque de banda: cuenta como pase
    if(target) {target.runTo={x:flight.x,z:flight.z,t:flight.time+0.8};prepareReceiver(target,flight.time);}
  }
  function touchRestart(p) {if(ball.restartOrigin && p!==ball.restartOrigin.taker)ball.restartOrigin=null;}
  function secondTouch(p) {
    if(!ball.restartOrigin || p!==ball.restartOrigin.taker)return false;
    ball.restartOrigin=null;
    restartWith(nearestOf(1-p.team,p.x,p.z),p.x,p.z,'DOBLE TOQUE · LIBRE INDIRECTO',{kind:'fk'});
    // An indirect restart cannot score without another player's touch.
    match.restart.indirect=true;
    return true;
  }

  // Coloca a los jugadores en córners (rematadores y marcas) y faltas cerca del área (barrera)
  function arrangeSetPiece(taker, x, z) {
    const att = taker.team, d = dirOf(att), gx = d * HL;
    for (const q of players) { q.wall = false; q.cornerRole = null; }
    if (match.setPiece === 'corner') {
      // v55: córner ensayado. Rematadores al primer palo, penalti, segundo palo y frontal, y uno que se ofrece en corto
      // (el humano lo elige con la dirección o con Regate; la IA elige jugada: primer palo, segundo palo o en corto).
      const s = Math.sign(z) || 1;
      const spots = [[5.5, 2.8, 'near'], [7, -3.6, 'far'], [11, 0.5, 'spot'], [9, -6.5, 'back'], [16.5, 2, 'edge']];
      const atk = match.teams[att].filter(q => q !== taker && q.role !== 'GK').sort((a, b) => b.x * d - a.x * d).slice(0, 6);
      atk.slice(0, 5).forEach((q, i) => { q.x = gx - d * spots[i][0]; q.z = s * spots[i][1] + rnd(-0.5, 0.5); q.cornerRole = spots[i][2]; });
      const short = atk[5]; if (short) { short.x = gx - d * 5.5; short.z = s * (HW - 7.5); short.cornerRole = 'short'; }
      taker.cornerPlan = Math.random() < 0.38 ? 'near' : Math.random() < 0.6 ? 'far' : 'short';
      const marked = atk.slice(0, 5);
      const def = match.teams[1 - att].filter(q => q.role !== 'GK').sort((a, b) => b.x * d - a.x * d);
      def.slice(0, marked.length).forEach((q, i) => { q.x = marked[i].x + d * 0.9; q.z = marked[i].z + 0.6; });
      if (def[marked.length]) { def[marked.length].x = gx - d * 1; def[marked.length].z = Math.sign(z) * 3; }
      const gk = match.teams[1 - att].find(q => q.role === 'GK'); if (gk) { gk.x = gx - d * 0.8; gk.z = Math.sign(z) * 0.8; }
    } else if (match.setPiece === 'fk') {
      const dist = Math.hypot(gx - x, z);
      if (dist < 32) {
        placeWall(att, x, z, match.restart && match.restart.wallN || wallCount(att, x, z));
        const atk = match.teams[att].filter(q => q !== taker && q.role !== 'GK').sort((a, b) => b.x * d - a.x * d).slice(0, 3);
        atk.forEach((q, i) => { q.x = gx - d * (9 + i * 3); q.z = (i - 1) * 6; });
      }
    }
  }
  // v79: barrera. Cuántos: por distancia y ángulo (de frente y cerca, 5; escorada, 2). Dónde: el extremo de fuera
  // tapa el palo cercano y el resto se abre hacia el centro; el portero cubre el otro palo.
  function wallCount(att, x, z) {
    const gx = dirOf(att) * HL, dist = Math.hypot(gx - x, z), ang = Math.abs(Math.atan2(Math.abs(z), Math.abs(gx - x)));
    return clamp(Math.round(5 - (dist - 18) / 6 - ang * 2.4), 2, 5);
  }
  function placeWall(att, x, z, n) {
    for (const q of players) if (q.wall) q.wall = false;
    const gx = dirOf(att) * HL, dist = Math.hypot(gx - x, z);
    if (dist >= 32) return 0;
    n = clamp(n | 0, 1, 5);
    const side = Math.sign(z) || 1, post = { x: gx, z: side * 3.66 * (Math.abs(z) < 2 ? 0.3 : 1) };
    const pl = Math.hypot(post.x - x, post.z - z), ux = (post.x - x) / pl, uz = (post.z - z) / pl;
    let nx = -uz, nz = ux; if ((nz * -side) < 0 || (Math.abs(nz) < 1e-3 && nx * -side < 0)) { nx = -nx; nz = -nz; }   // abrirse hacia el centro
    const wall = match.teams[1 - att].filter(q => q.role !== 'GK' && q !== match.restart?.taker).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n);
    wall.forEach((q, i) => { const o = -0.35 + i * 0.7; q.x = x + ux * 9.15 + nx * o; q.z = z + uz * 9.15 + nz * o; q.vx = q.vz = 0; q.wall = true; q.face = Math.atan2(z - q.z, x - q.x); });   // v55: saltan al golpeo
    const gk = match.teams[1 - att].find(q => q.role === 'GK'); if (gk) { gk.x = gx - dirOf(att) * 0.9; gk.z = -side * (Math.abs(z) < 2 ? 0.2 : 0.5); }
    if (match.restart) match.restart.wallN = wall.length;
    return wall.length;
  }
  // El humano que defiende cambia el número de la barrera (2 → 3 → 4 → 5 → 2)
  function cycleWall() {
    const r = match.restart; if (!r || r.kind !== 'fk' || r.phase === 'windup' || r.phase === 'formation') return 0;
    const cur = players.filter(q => q.wall).length; if (!cur) return 0;
    return placeWall(r.team, r.spot.x, r.spot.z, cur >= 5 ? 2 : cur + 1);
  }
  function freeKick(att, x, z, msg) {
    x = clamp(x, -HL + 1, HL - 1); z = clamp(z, -HW + 1, HW - 1);
    restartWith(nearestOf(att, x, z), x, z, msg, { kind: 'fk', dist: 9, freeze: 1.4, keepGK: true });
    if (!/AMARILLA|ROJA/.test(msg || '')) Sound.say('freekick', 1);
  }
  function penalty(att, msg, who = null) {
    const d = dirOf(att), taker = who || match.teams[att].find(q => q.role === 'FW') || nearestOf(att, d * HL, 0);
    restartWith(taker, d * (HL - 11), 0, (msg ? msg + ' · ' : '') + 'PENALTI', { kind: 'pen', freeze: 1e9, think: 1.6, dist: 0 });
    Sound.say('penalty', 3, ['c_pen', null]);
    let k = 0;
    for (const q of players) {
      if (q === taker) continue;
      if (q.role === 'GK' && q.team !== att) { q.x = d * (HL - 0.8); q.z = 0; continue; }
      q.x = d * (HL - 21.5) + rnd(-1.5, 1.5); q.z = (k++) * 2.7 - 28; q.vx = q.vz = 0;
    }
  }
  // Expulsión: el jugador sale y el equipo se reorganiza (si falta un defensa, baja el centrocampista de su banda
  // y un delantero ocupa el hueco del medio; si falta un medio, baja un delantero).
  function sendOff(p) {
    p.g.visible = false; p.shadow.visible = false;
    const i = players.indexOf(p); if (i >= 0) players.splice(i, 1);
    match.teams[p.team] = match.teams[p.team].filter(q => q !== p);
    if (match.ctrl === p) match.ctrl = null; for (const sl of slots) if (sl && sl.ctrl === p) sl.ctrl = null;
    if (ball.owner === p) ball.owner = null;
    if (ball.target === p) ball.target = null;
    if (match.restart && match.restart.selection === p) match.restart.selection = null;
    p.tackleT = p.slideT = 0;
    reshape(p.team, p);
    logEvent('sendoff', { who: p.name, team: p.team, role: p.role });
  }
  function reshape(team, gone) {
    const t = match.teams[team], FORM = forms[team], laneZ = q => FORM[q.idx][2];
    const fill = (role, from) => {
      const cands = t.filter(q => q.role === from);
      if (!cands.length) return null;
      const q = cands.sort((a, b) => Math.abs(laneZ(a) - FORM[gone.idx][2]) - Math.abs(laneZ(b) - FORM[gone.idx][2]))[0];
      const old = { idx: q.idx, role: q.role };
      q.idx = gone.idx; q.role = role; return old;
    };
    let hole = null;
    if (gone.role === 'DF') hole = fill('DF', 'MF');
    else if (gone.role === 'MF') hole = { idx: gone.idx, role: 'MF' };
    if (hole && hole.role === 'MF' && t.filter(q => q.role === 'FW').length > 1) {
      const fw = t.filter(q => q.role === 'FW').sort((a, b) => Math.abs(laneZ(a)) - Math.abs(laneZ(b)))[0];
      fw.idx = hole.idx; fw.role = 'MF';
    }
    for (const q of t) q.home = { x: forms[q.team][q.idx][1] * dirOf(q.team), z: forms[q.team][q.idx][2] * dirOf(q.team) };
  }
  // Falta por contacto real. La tarjeta depende del tipo de entrada, de si llega por detrás, de la velocidad y de
  // si el rival iba solo hacia la portería (simplificación de "ocasión manifiesta"), sin azar.
  function foul(offender, victim, info = {}) {
    const dv = dirOf(victim.team);
    const lastMan = ball.owner === victim && victim.x * dv > 0 && !match.teams[offender.team].some(q => q !== offender && q.role !== 'GK' && q.x * dv > victim.x * dv);
    offender.fouls = (offender.fouls || 0) + 1;
    let card = offender.role === 'GK' ? null : cardFor({ kind: info.kind || 'poke', behind: info.behind || 0, speed: info.speed || 0, lastMan, fouls: offender.fouls });
    logEvent('foul', { by: offender.name, team: offender.team, kind: info.kind, contact: 1, behind: +(info.behind || 0).toFixed(2), card, d: +Math.hypot(offender.x - victim.x, offender.z - victim.z).toFixed(2) });
    let txt = 'FALTA';
    if (card === 'yellow' && ++offender.yellow >= 2) card = 'red';
    if (card) txt = (card === 'red' ? '🟥 ROJA' : '🟨 AMARILLA') + ' · ' + offender.name + ' (' + shortOf(offender.team) + ')';
    if (card) buzz(card === 'red' ? [60, 40, 60] : 40);
    const ox = victim.x, oz = victim.z, att = victim.team, d = dirOf(att);
    // Ley de la ventaja: si el equipo que recibe la falta sigue con el balón y la jugada es buena (en campo rival, con un
    // compañero cerca por delante o el balón ya en otro compañero), el árbitro deja seguir. La tarjeta se enseña igual.
    const holder = ball.owner, inArea = ox * d > HL - 16.5 && Math.abs(oz) < 20.16;
    const support = match.teams[att].some(q => q !== victim && q.role !== 'GK' && q.x * d > ox * d - 2 && Math.hypot(q.x - ox, q.z - oz) < 14);
    const adv = match.state === 'play' && card !== 'red' && !inArea && holder && holder.team === att && ox * d > 0 && (holder !== victim || support);
    if (adv) {
      if (card) officials.card(card);
      logEvent('advantage', { by: offender.name, team: offender.team, card });
      flash('VENTAJA' + (card ? ' · ' + txt : ''), 1800); Sound.say(card ? 'yellow' : 'foul', 1);
      if (holder === victim) victim.stun = Math.max(victim.stun, 0.15);   // trastabilla pero sigue
      return;
    }
    Sound.whistle(1);
    const pen = ox * d > HL - 16.5 && Math.abs(oz) < 20.16;
    // v102: a veces, cinemática (se encaran, llega el árbitro, habla y enseña la tarjeta); el saque va al acabar
    const finish = cine => {
      if (!cine) Sound.say(card === 'red' ? 'red' : card ? 'yellow' : 'foul', 2, card === 'red' ? ['c_red', null] : card ? (Math.random() < 0.6 ? ['c_card', null] : null) : Math.random() < 0.3 ? ['c_foul', null] : null);
      victim.stun = Math.max(victim.stun, 0.8);
      if (match.injure) match.injure(victim, info, card);   // v55: entrada fuerte → puede lesionar
      if (card === 'red') sendOff(offender);
      const t2 = cine && card ? (pen ? null : 'FALTA') : txt;
      if (pen) penalty(att, t2);
      else freeKick(att, ox, oz, t2);
    };
    if (match.foulCine && match.foulCine(offender, victim, card, info, finish, txt, pen)) return;
    if (card) officials.card(card);
    finish(false);
  }

  function awardRestart(exit) {
    const s = exit.side;
    if(exit.axis==='z') {
      const team=1-ball.last, x=clamp(exit.x,-HL+0.5,HL-0.5), z=s*HW;
      restartWith(nearestOf(team,x,z),x,z,'SAQUE DE BANDA',{kind:'throw'});
      if (match.protest) match.protest(1-team,x,z);
      Sound.say('throwin',1);return;
    }
    const defender=dirOf(0)===s ? 1 : 0;
    if(ball.last!==defender) {
      restartWith(match.teams[defender].find(p=>p.role==='GK'),s*(HL-5.5),Math.sign(exit.z||1)*4,'SAQUE DE PUERTA',{kind:'gk'});
      Sound.say('goalkick',1);
    } else {
      const att=1-defender,z=Math.sign(exit.z||1)*(HW-0.35);
      restartWith(nearestOf(att,s*(HL-0.35),z),s*(HL-0.35),z,'CÓRNER',{kind:'corner'});
      if (match.protest) match.protest(defender,s*(HL-6),z*0.5);
      Sound.say('corner',1);
    }
  }

  function isLegalGoal(exit) {
    const invalidDirect = ball.restartOrigin?.kind === 'throw' || ball.restartOrigin?.indirect;
    return exit.axis === 'x' && Math.abs(exit.z) + R < GOAL_W && exit.y + R < GOAL_H && !invalidDirect;
  }

  return {
    offLine, offsideMark, markOffsideAtKick, touchBall,
    restartWith, beginRestart, cycleRestartReceiver, restartInput, updateRestart,
    launchThrow, gkLong, touchRestart, cycleWall, wallCount, secondTouch, foul, sendOff, freeKick, penalty,
    awardRestart, isLegalGoal
  };
}
