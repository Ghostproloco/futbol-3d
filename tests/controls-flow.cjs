// Regressions for the reported controls: receiving, held pressure and the whole out-of-play flow.
const {chromium}=require('playwright');const {spawn}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');
(async()=>{const server=spawn('python3',['-m','http.server','8791','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});let browser;try{
 await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:process.env.CHROMIUM_ARGS?JSON.parse(process.env.CHROMIUM_ARGS):['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(() => { window.__noStrike = true; }); /* golpeo inmediato (el armado se prueba en scenarios) */ await page.goto('http://127.0.0.1:8791');await page.waitForFunction(()=>!!window.__game);await page.evaluate(()=>document.getElementById('account-dialog')?.close());await page.click('#t-quick');await page.click('#play');await page.click('#kickoff');await page.click('#intro');await page.evaluate(()=>__game.lab.hold(true));
 const receiving=await page.evaluate(()=>{
  const G=__game,L=G.lab,out=[];
  for(const [x,z] of [[15,3],[14,-7],[12,10],[-8,10]])for(const drift of [false,true]){
   const S=L.situation({a:[['MF',0,0],['MF',x,z]],d:[['DF',36,-20]],gk:true});G.input.press=false;L.clear();
   const d=Math.hypot(x,z);L.stick(x/d,z/d);G.action('passDown');G.step(.05);G.action('passUp');
   if(drift){L.stick(-z/d,x/d);G.step(.06);L.stick(x/d,z/d);}
   let who=null;const start={x:S.att[1].x,z:S.att[1].z};
   for(let i=0;i<180;i++){G.step(1/60);if(G.ball.owner){who=G.ball.owner;break;}if(G.state!=='play')break;}
   out.push({x,z,drift,received:who===S.att[1],who:who?.name,moved:Math.hypot(S.att[1].x-start.x,S.att[1].z-start.z),events:L.events.map(e=>e.type)});
  }
  return out;
 });console.log('receiving',JSON.stringify(receiving));assert.ok(receiving.every(r=>r.received),'ordinary aimed passes are approached and controlled, including brief stick drift');
 const manual=await page.evaluate(()=>{const G=__game,L=G.lab;const S=L.situation({a:[['MF',0,0],['MF',20,0]],d:[['DF',35,-20]],gk:true});L.stick(1,0);G.action('passDown');G.step(.05);G.action('passUp');L.stick(0,1);G.step(.4);return {manual:S.att[1].recvManual,vz:S.att[1].vz};});assert.equal(manual.manual,true);assert.ok(manual.vz>2);
 const shortTap=await page.evaluate(()=>{const G=__game,L=G.lab;L.situation({a:[['MF',0,0],['MF',15,0]],d:[['DF',36,-20]],gk:true});L.stick(1,0);G.action('passDown');G.step(.25);G.action('passUp');return L.events.find(e=>e.type==='pass')?.kind;});assert.equal(shortTap,'raso','a normal 250ms thumb press remains a ground pass');
 // The visible pressure button itself, not a direct call to a tackle helper.
 await page.evaluate(()=>{const G=__game,L=G.lab;L.situation({a:[['MF',-2.2,0]],d:[['MF',0,0],['DF',30,20]],defOwns:true,gk:false});L.stick(0,0);G.input.press=false;L.clear();});
 const box=await page.locator('#b-long').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 const pressure=await page.evaluate(()=>{__game.step(2.5);return {attempts:__game.lab.events.filter(e=>e.type==='tackle_start'),steals:__game.lab.events.filter(e=>e.type==='steal'),owner:__game.ball.owner?.team,events:__game.lab.events.map(e=>e.type)}});await page.mouse.up();console.log('pressure',JSON.stringify(pressure));assert.ok(pressure.attempts.some(e=>e.kind==='poke'));assert.ok(pressure.steals.length>0,'pressure attempts a real clean tackle when the ball is exposed');
 const stopped=await page.evaluate(()=>{
  const G=__game,L=G.lab;L.resetRoster();L.play();L.setAutoplay(false);L.stick(0,0);
  for(const q of G.players){q.x=-32+(q.idx%4)*2;q.z=-24+q.team*3;q.vx=q.vz=q.stun=q.recoverT=q.tackleT=0;}
  Object.assign(G.ball,{owner:null,x:8,z:33.9,y:.18,vx:0,vz:35,vy:0,last:1,target:null,noPick:null,noPickT:0,restartOrigin:null,offsideSet:null});
  G.step(1/60);const ctx=G.restart;const initial={state:G.state,phase:ctx?.phase,team:ctx?.team,speed:Math.hypot(G.ball.vx,G.ball.vz),time:G.t.clock};
  const before=G.players.map(p=>({p,x:p.x,z:p.z}));G.action('passDown');G.action('passUp');G.step(.35);
  const held=G.state==='freeze'&&!ctx.released;G.step(1.2);
  const arranged=G.players.filter(p=>p!==ctx.taker);const moved=before.filter(v=>Math.hypot(v.p.x-v.x,v.p.z-v.z)>2).length;
  const formation={phase:ctx.phase,moved,stopped:arranged.every(p=>Math.hypot(p.vx,p.vz)<.001),inside:arranged.every(p=>Math.abs(p.x)<52.5&&Math.abs(p.z)<34),clock:G.t.clock};
  G.step(.8);const notRushed=G.state==='freeze';G.step(.8);
  return {initial,held,formation,notRushed,released:ctx.released,state:G.state};
 });console.log('stoppage',JSON.stringify(stopped));assert.equal(stopped.initial.phase,'stoppage');assert.equal(stopped.initial.speed,0);assert.equal(stopped.initial.team,0);assert.equal(stopped.held,true);assert.ok(stopped.formation.moved>=12);assert.equal(stopped.formation.inside,true);assert.equal(stopped.formation.stopped,true);assert.equal(stopped.initial.time,stopped.formation.clock);assert.equal(stopped.notRushed,true);assert.equal(stopped.released,true);
 if(process.env.ARTIFACT_DIR){await page.evaluate(()=>{const G=__game,q=G.players.find(p=>p.team===0&&p.role==='MF');G.restartWith(q,8,34,'SAQUE DE BANDA',{kind:'throw'});G.step(1.2)});await page.waitForTimeout(900);await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,'whole-team-stoppage.jpg')});}
 const boundary=await page.evaluate(()=>{
  const G=__game,L=G.lab;const S=L.situation({a:[['MF',-15,-10]],d:[['FW',0,34.9],['DF',35,-20]],gk:true});G.input.press=false;
  Object.assign(G.ball,{owner:null,x:0,z:33.9,y:.18,vx:0,vz:40,vy:0,last:0,target:null,noPick:null,noPickT:0,restartOrigin:null,offsideSet:null});G.step(1/60);
  return {state:G.state,team:G.restart?.team,kind:G.restart?.kind};
 });assert.equal(boundary.state,'freeze');assert.equal(boundary.team,1,'an outside pickup cannot reverse the throw-in award');assert.equal(boundary.kind,'throw');
 for(const kind of ['throw','corner','gk']){const result=await page.evaluate(kind=>{const G=__game,L=G.lab;L.resetRoster();L.play();const q=G.players.find(p=>p.team===1&&p.role===(kind==='gk'?'GK':'MF'));G.restartWith(q,kind==='gk'?47:kind==='corner'?-52:8,kind==='gk'?4:33.7,'',{kind});const ctx=G.restart;G.step(1.7);const held=!ctx.released;G.step(3);return {held,released:ctx.released};},kind);assert.equal(result.held,true);assert.equal(result.released,true);}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,receiving:receiving.length,errors}));
}finally{if(browser)await browser.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
