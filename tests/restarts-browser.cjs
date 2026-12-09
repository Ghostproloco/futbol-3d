const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
(async()=>{
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});let browser;
try {
 await new Promise(r=>setTimeout(r,500));
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:8765');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
 await p.click('#t-quick');await p.click('#play');await p.click('#kickoff');await p.click('#intro');
 async function throwSetup(team,side,long=false,early=false) {
  return p.evaluate(({team,side,long,early})=>{
   const g=__game,taker=g.players.find(q=>q.team===team&&q.role==='MF');
   g.restartWith(taker,8,side*34,'PRUEBA',{kind:'throw'});
   const spot={x:g.restart.spot.x,z:g.restart.spot.z};
   const min=Math.min(...g.players.filter(q=>q.team!==team).map(q=>Math.hypot(q.x-spot.x,q.z-spot.z)));
   if(team===0) {
    if(!early)g.step(3);
    g.action(long?'shootDown':'passDown');g.action(long?'shootUp':'passUp');
    g.step(0.1);
    const held=g.ball.owner===taker&&g.state==='freeze';
    g.step(early?3.05:0.35);
    return {held,min,origin:g.ball.restartOrigin?.kind,phase:g.restart?.phase,state:g.state,inside:Math.abs(g.ball.z)<34,vy:g.ball.vy,offside:g.ball.offside===null};
   }
   g.step(4);
   return {min,state:g.state,phase:g.restart?.phase,held:g.ball.owner===taker&&taker.holdThrow};
  },{team,side,long,early});
 }
 const results=[];
 for(const side of [-1,1])for(const long of [false,true])for(const early of [false,true]) {
  const r=await throwSetup(0,side,long,early);assert.ok(r.min>=2);assert.equal(r.held,true);assert.equal(r.state,'play');assert.equal(r.phase,undefined);assert.equal(r.origin,'throw');assert.equal(r.offside,true);assert.equal(r.inside,true);results.push(r);
 }
 for(const side of [-1,1]) {const r=await throwSetup(1,side);assert.equal(r.state,'play');assert.equal(r.held,false);results.push(r);}
 await p.evaluate(()=>{const q=__game.players.find(p=>p.team===0&&p.role==='MF');__game.restartWith(q,8,34,'SAQUE DE BANDA',{kind:'throw'});__game.step(3)});
 await p.waitForTimeout(1200);
 const selected=await p.evaluate(()=>__game.restart.selection.idx);
 await p.click('#restart-next');assert.notEqual(await p.evaluate(()=>__game.restart.selection.idx),selected);
 if(process.env.ARTIFACT_DIR)await p.screenshot({path:path.join(process.env.ARTIFACT_DIR,'throw-in.png')});
 // Ordinary airborne passes/throws are cushioned instead of automatically headed away.
 const chest=await p.evaluate(()=>{
  const g=__game,taker=g.restart.taker,target=g.restart.selection;
  g.action('passDown');g.action('passUp');g.step(0.4);
  for(const q of g.players)if(q!==target){q.x=-40;q.z=-25;}
  target.x=0;target.z=0;target.headT=0;target.vx=target.vz=0;
  Object.assign(g.ball,{x:0,z:0,y:1.45,vx:5,vz:0,vy:-2,owner:null,target,noPick:null,noPickT:0,delivery:'throw',aerialIntent:'pass',restartOrigin:null});
  g.step(1/60);return{owner:g.ball.owner===target,header:target.headT>0,controlled:target.controlT>0};
 });
 assert.equal(chest.owner,true);assert.equal(chest.header,false);assert.equal(chest.controlled,true);
 await p.evaluate(()=>{const q=__game.players.find(p=>p.team===0&&p.role==='MF');__game.restartWith(q,8,34,'',{kind:'throw'});__game.step(3)});
 // The taker cannot retouch his own throw before another player, including after noPick expires.
 const double=await p.evaluate(()=>{
  const g=__game,q=g.restart.taker;g.action('passDown');g.action('passUp');g.step(0.4);
  g.takeBall(q);return {phase:g.restart?.kind,team:g.restart?.team,indirect:g.restart?.indirect};
 });
 assert.equal(double.phase,'fk');assert.equal(double.team,1);assert.equal(double.indirect,true);
 // No direct goal from a throw; normal goal kick/corner is awarded instead.
 for(const own of [false,true]) {
  const r=await p.evaluate(own=>{
   const g=__game,t=g.players.find(p=>p.team===0&&p.role==='MF');
   const before=g.score.slice();
   g.restartWith(t,8,34,'',{kind:'throw'});g.step(3);g.action('passDown');g.action('passUp');g.step(0.4);
   const s=(g.t.flip)*(own?-1:1);
   Object.assign(g.ball,{owner:null,x:s*53,z:0,y:0.18,vx:s*12,vz:0,vy:0,restartOrigin:{kind:'throw',taker:t,team:0},last:0});
   g.checkBounds({x:s*52,y:0.18,z:0});return {before,after:g.score.slice(),kind:g.restart?.kind};
  },own);
  assert.deepEqual(r.before,r.after);assert.equal(r.kind,own?'corner':'gk');
 }
 // CPU must restart every type even without a render frame; nobody can walk while holding a throw.
 for(const kind of ['ko','gk','corner','fk','pen']) {
  const r=await p.evaluate(kind=>{
   const g=__game,q=g.players.find(p=>p.team===1&&p.role===(kind==='gk'?'GK':'MF'));
   g.restartWith(q,kind==='pen'?-41.5:-10,kind==='corner'?33.5:0,'',{kind});g.step(5.5);
   return {state:g.state,pending:g.restart?.kind,finite:g.players.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.z))};
  },kind);
  assert.equal(r.finite,true);assert.notEqual(r.pending,kind,kind+' released');
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({scenarios:results.length+10,results,errors},null,2));
} finally {if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
