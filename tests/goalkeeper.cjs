// Portero: lo controlas tú cuando bloca, saque de puerta corto/largo a elección y la IA no le roba al portero.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
(async()=>{
const server=spawn('python3',['-m','http.server','8766','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});let browser;
try {
 await new Promise(r=>setTimeout(r,500));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8766');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
 await p.click('#t-quick');await p.click('#play');await p.click('#kickoff');await p.click('#intro');
 await p.evaluate(()=>{__game.action('passDown');__game.action('passUp');__game.step(2);});
 // 1) Bloca tu portero: lo manejas tú, se mueve dentro del área y TIRO = despeje largo de volea
 const fwdKey=await p.evaluate(()=>__game.t.flip>0?'ArrowRight':'ArrowLeft'),backKey=fwdKey==='ArrowRight'?'ArrowLeft':'ArrowRight';
 const c0=await p.evaluate(()=>{
  const g=__game,gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip;
  for(const q of g.players)if(q.team===1){q.x=d*20;q.z=q.z*0.5;}
  gk.x=-d*50;gk.z=0;gk.vx=gk.vz=0;
  Object.assign(g.ball,{x:gk.x+d*0.6,z:0,y:1.1,vx:0,vy:0,vz:0,owner:null,target:null,noPick:null,noPickT:0});
  g.takeBall(gk,'hands');return {ctrlIsGk:g.ctrl===gk,hold:gk.holdBall,x0:gk.x*d};
 });
 await p.keyboard.down(fwdKey);await p.keyboard.down('ArrowDown');
 const c1=await p.evaluate(()=>{const g=__game,gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip;g.step(3.5);return {x:gk.x*d,z:gk.z,still:g.ball.owner===gk};});
 await p.keyboard.up('ArrowDown');
 await p.evaluate(()=>{__game.action('shootDown');__game.step(0.3);__game.action('shootUp');let m=-99;for(let i=0;i<30;i++){__game.step(0.1);m=Math.max(m,__game.ball.x*__game.t.flip);}window.__gkMax=m;});
 await p.keyboard.up(fwdKey);
 const catchRes=await p.evaluate(c=>{const g=__game,gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip;
  return {...c,inBox:c.x<=-52.5+16.3+0.01&&c.x>c.x0+3&&Math.abs(c.z)<20,released:g.ball.owner!==gk,ev:g.lab.events.filter(e=>e.type==='gk_punt').length,ballX:window.__gkMax,ctrlAfter:g.ctrl&&g.ctrl.role};
 },{...c0,...c1});
 console.log('catch',catchRes);
 assert.equal(catchRes.ctrlIsGk,true);assert.equal(catchRes.hold,true);assert.equal(catchRes.inBox,true);
 assert.equal(catchRes.released,true);assert.equal(catchRes.ev,1);assert.ok(catchRes.ballX>0,'despeje largo');assert.notEqual(catchRes.ctrlAfter,'GK');
 // 2) Regla de 6 s: si no haces nada, saca solo
 const six=await p.evaluate(()=>{
  const g=__game,gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip;
  for(const q of g.players)if(q.team===1){q.x=d*20;}
  gk.x=-d*48;gk.z=0;
  Object.assign(g.ball,{x:gk.x+d*0.6,z:0,y:1.1,vx:0,vy:0,vz:0,owner:null,target:null,noPick:null,noPickT:0});
  g.takeBall(gk,'hands');g.step(5);const at5=g.ball.owner===gk;g.step(3);return {at5,after:g.ball.owner!==gk};
 });
 console.log('six',six);assert.equal(six.at5,true);assert.equal(six.after,true);
 // 3) Saque de puerta: PASE corto al defensa, TIRO largo al de arriba
 async function goalKick(long) {
  return p.evaluate(long=>{
   const g=__game,gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip;
   const n0=g.lab.events.filter(e=>e.type==='gk_long').length;g.restartWith(gk,-d*47,4,'SAQUE DE PUERTA',{kind:'gk'});g.step(2.5);
    if(long){g.action('shootDown');g.step(0.2);g.action('shootUp');}else{g.action('passDown');g.action('passUp');}
   let far=0,who=null;for(let i=0;i<60;i++){g.step(0.1);far=Math.max(far,(g.ball.x+d*47)*d);if(g.ball.owner&&g.ball.owner!==gk){who=g.ball.owner.team+g.ball.owner.role;break;}}
   return {state:g.state,far:+far.toFixed(1),long:g.lab.events.filter(e=>e.type==='gk_long').length-n0,who};
  },long);
 }
 const short=await goalKick(false),lng=await goalKick(true);
 console.log('gk short',short,'long',lng);
 assert.ok(short.far<30,'saque corto');assert.equal(short.who,'0DF');assert.equal(short.long,0);assert.ok(lng.far>40,'saque largo');assert.equal(lng.long,1);
 // 4) Cesión: el portero la controla con el pie con un rival encima y la IA no le roba ni marca
 const steals=await p.evaluate(()=>{
  const g=__game;let lost=0,goals=0;
  for(let k=0;k<12;k++){
   const gk=g.players.find(q=>q.team===0&&q.role==='GK'),d=g.t.flip,fw=g.players.filter(q=>q.team===1&&q.role!=='GK');
   g.setAutoplay&&g.setAutoplay(true);
   gk.x=-d*49;gk.z=(k%3-1)*4;gk.vx=gk.vz=0;
   fw[0].x=gk.x+d*(2.5+k%4);fw[0].z=gk.z+(k%2?1.5:-1.5);fw[1].x=gk.x+d*7;fw[1].z=gk.z-4;
   Object.assign(g.ball,{x:gk.x+d*0.5,z:gk.z,y:0.11,vx:0,vy:0,vz:0,owner:null,target:null,noPick:null,noPickT:0,delivery:'foot'});
   g.takeBall(gk,'feet');g.lab.clear();const s0=g.score.slice?g.score.slice():[g.score[0],g.score[1]];
   for(let i=0;i<30;i++){g.step(0.1);if(g.ball.owner&&g.ball.owner.team===1&&Math.hypot(g.ball.x-gk.x,g.ball.z-gk.z)<3){lost++;window.__lostK=(window.__lostK||[]).concat(k+':'+g.lab.events.slice(-6).map(e=>e.type+(e.kind?'.'+e.kind:'')+(e.by?'@'+e.by:'')).join(','));break;}if(g.ball.owner&&g.ball.owner.team===0&&g.ball.owner!==gk)break;}
   g.step(3);const ev=g.lab.events;if(g.score[1]>s0[1]&&!ev.some(e=>e.type==='gk_clear'||(e.type==='pass'&&e.by===gk.name)))goals++;   // un gol después de que el portero ya la jugara (despeje que acaba en un tiro desviado) no es culpa de la cesión
   g.setAutoplay&&g.setAutoplay(false);
   if(g.state!=='play'){g.restartWith(g.players.find(q=>q.team===0&&q.role==='MF'),0,0,'',{kind:'fk'});g.step(3);g.action('passDown');g.action('passUp');g.step(1);}
  }
  return {lost,goals,ks:window.__lostK};
 });
 console.log('cesion',steals);assert.ok(steals.lost<=1,'la IA le roba al portero');assert.equal(steals.goals,0);
 assert.deepEqual(errors,[]);
 console.log('goalkeeper ok');
} finally {await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1);});
