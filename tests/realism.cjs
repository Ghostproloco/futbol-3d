const {chromium}=require('playwright');const {spawn}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
(async()=>{let browser;const server=spawn('python3',['-m','http.server','8791','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});try{
 await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));await page.goto('http://127.0.0.1:8791');await page.waitForFunction(()=>window.__game);await page.click('#t-quick');await page.click('#play');await page.click('#kickoff');await page.click('#intro');
 const results=await page.evaluate(async()=>{
  const G=__game,L=G.lab;L.hold(true);L.support(false);let seed=712;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const run=t=>{for(let i=0;i<Math.round(t*60);i++)G.step(1/60);};const sit=(a,d=[['DF',40,-28],['DF',42,28]])=>{L.stick(0,0);const s=L.situation({a,d,gk:false});for(const o of s.def)o.stun=20;return s;};
  const out={};
  // Reproduce a stale running destination: the receiver must now meet the real, rolling pass.
  {const s=sit([['MF',0,0],['MF',15,3]]),r=s.att[1];L.passTo(s.att[0],r,false);r.runTo={x:40*G.t.flip,z:28,t:4};run(.3);const approached=r.z<3;let owner=null;for(let i=0;i<180;i++){G.step(1/60);if(G.ball.owner){owner=G.ball.owner;break;}}out.staleDestination={approached,received:owner===r};}
  // Same controls as the game: neutral, old pass direction, moving sideways and moving away.
  out.receiving=[];
  for(const z of [-5,5])for(const velocity of [[0,0],[0,5],[5,0]]){const s=sit([['MF',0,0],['MF',17,z]]),r=s.att[1];r.vx=velocity[0]*G.t.flip;r.vz=velocity[1];L.stick(G.t.flip,0);L.passTo(s.att[0],r,false);let who=null;for(let i=0;i<240;i++){G.step(1/60);if(G.ball.owner){who=G.ball.owner;break;}}out.receiving.push({z,velocity,received:who===r});}
  // A real button shot from a sprint must brake (v57: to a jog, not to a standstill), keep the match running, then launch once.
  {const s=sit([['FW',22,0],['MF',10,12]]),p=s.att[0],r=s.att[1];p.vx=8*G.t.flip;G.ball.vx=p.vx;L.stick(G.t.flip,0);L.action('shootDown');run(.08);L.action('shootUp');const start=G.t.clock,rx=r.x;let before=null,after=null;
   for(let i=0;i<50;i++){if(p.strikeT>0)before={speed:Math.hypot(p.vx,p.vz),owns:G.ball.owner===p};G.step(1/60);if(L.events.some(e=>e.type==='shot')){after={speed:Math.hypot(p.vx,p.vz),elapsed:G.t.clock-start,otherMoved:Math.hypot(r.x-rx,r.vz)>0};break;}}
   out.shot={before,after,count:L.events.filter(e=>e.type==='shot').length};
   const {animate}=await import('./js/models.js'),THREE=await import('./lib/three.module.min.js');animate(p,0,1/60);p.g.position.set(p.x,0,p.z);p.g.rotation.y=-p.face;p.g.updateMatrixWorld(true);
   const contact=p.strikeContact,scale=p.g.scale.x,foot=p.feet[p.kickingFoot||0].localToWorld(new THREE.Vector3(.09,-.03,0));const point=new THREE.Vector3(contact.x*scale,contact.y*scale,contact.z*scale).applyAxisAngle(new THREE.Vector3(0,1,0),-p.face).add(new THREE.Vector3(p.x,0,p.z));out.contactDistance=foot.distanceTo(point);out.contactGeometry={contact,foot:foot.toArray(),point:point.toArray(),pose:p.feet[p.kickingFoot||0].rotation.toArray()};
   window.visualPlayer=p;L.cam({pos:[p.x-3,1.8,p.z+3.5],look:[p.x,.9,p.z]});
  }
  // Losing the ball during the backswing must cancel it, never launch a ghost shot.
  {const s=sit([['FW',20,0],['MF',10,8]]);L.stick(G.t.flip,0);L.action('shootDown');run(.05);L.action('shootUp');G.step(1/60);G.ball.owner=null;G.ball.x+=10;run(.5);out.cancelled=!L.events.some(e=>e.type==='shot')&&!s.att[0].strikeFn;}
  return out;
 });
 console.log(JSON.stringify(results,null,2));assert.ok(results.staleDestination.approached&&results.staleDestination.received);assert.ok(results.receiving.every(r=>r.received));assert.ok(results.shot.before.owns);assert.ok(results.shot.after.speed<3.5);  /* v57: el tuyo frena mucho al chutar desde el esprint pero no se queda clavado */assert.ok(results.shot.after.elapsed>.16&&results.shot.after.otherMoved);assert.equal(results.shot.count,1);assert.ok(results.contactDistance<.18);assert.ok(results.cancelled);assert.deepEqual(errors,[]);
 if(process.env.ARTIFACT_DIR){fs.mkdirSync(process.env.ARTIFACT_DIR,{recursive:true});await page.evaluate(()=>{const G=__game,L=G.lab;const s=L.situation({a:[['FW',22,0]],d:[['DF',42,-28]],gk:false});for(const o of s.def)o.stun=20;L.stick(G.t.flip,0);L.action('shootDown');G.step(.08);L.action('shootUp');G.step(.16);const p=s.att[0];window.photoPlayer=p;document.getElementById('banner').style.display='none';L.cam({pos:[p.x-2,1.6,p.z+3],look:[p.x,.8,p.z]});});await page.waitForTimeout(120);await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,'tiro-armado.jpg')});
  await page.evaluate(()=>{for(let i=0;i<60&&!__game.lab.events.some(e=>e.type==='shot');i++)__game.step(1/60);if(!__game.lab.events.some(e=>e.type==='shot'))throw Error('Missing contact frame');});await page.waitForTimeout(100);await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,'tiro-contacto.jpg')});
  await page.evaluate(()=>__game.step(.12));await page.waitForTimeout(100);await page.screenshot({path:path.join(process.env.ARTIFACT_DIR,'tiro-seguimiento.jpg')});
 }
 console.log('Realism integration PASS');
}finally{await browser?.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
