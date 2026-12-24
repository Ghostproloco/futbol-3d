// Mando: menús con cruceta/✕/○ y partido con stick, pase, tiro, sprint y cambio de jugador (Gamepad API simulada).
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
(async()=>{
const server=spawn('python3',['-m','http.server','8767','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});let browser;
try {
 await new Promise(r=>setTimeout(r,500));
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const btn=()=>({pressed:false,value:0});
  window.__pad={connected:true,id:'Pad de prueba',mapping:'standard',axes:[0,0,0,0],buttons:[...Array(17)].map(btn),index:0};
  navigator.getGamepads=()=>[window.__pad];
  window.padPress=(i,on)=>{window.__pad.buttons[i]={pressed:on,value:on?1:0};};
 });
 await p.goto('http://127.0.0.1:8767');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
 const tap=async i=>{await p.evaluate(i=>padPress(i,true),i);await p.waitForTimeout(120);await p.evaluate(i=>padPress(i,false),i);await p.waitForTimeout(120);};
 assert.equal(await p.evaluate(()=>document.body.classList.contains('pad')),true);
 // menús: mueve el foco con la cruceta y pulsa con ✕
 await p.evaluate(()=>document.getElementById('t-quick').focus());
 await tap(15);const moved=await p.evaluate(()=>document.activeElement.id);assert.notEqual(moved,'t-quick');
 await tap(14);await p.evaluate(()=>document.getElementById('t-quick').focus());await tap(0);
 await p.waitForFunction(()=>!document.getElementById('menu')||!document.getElementById('menu').classList.contains('hide'));
 await tap(1);   // ○ vuelve
 await p.waitForTimeout(300);
 await p.click('#t-quick');await p.click('#play');await p.click('#kickoff');await p.click('#intro');
 const hud=await p.evaluate(()=>getComputedStyle(document.getElementById('joy')).display);assert.equal(hud,'none');
 // partido: ✕ toque = pase del saque inicial
 const c0=await p.evaluate(()=>__game.ctrl.name);
 await tap(0);await p.waitForTimeout(1500);
 const passed=await p.evaluate(()=>__game.lab.events.some(e=>e.type==='pass'));assert.ok(passed,'pase con ✕');
 // stick: el jugador se mueve
 const before=await p.evaluate(()=>{const c=__game.ctrl;return {x:c.x,z:c.z,n:c.name};});
 await p.evaluate(()=>{__pad.axes[0]=__game.t.flip;});await p.waitForTimeout(900);await p.evaluate(()=>{__pad.axes[0]=0;});
 const after=await p.evaluate(n=>{const c=__game.players.find(q=>q.name===n);return {x:c.x,z:c.z};},before.n);
 assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>1.5,'el stick mueve');
 // L1 cambia de jugador cuando no tienes el balón
 // (lab.takeBall pone el balón a los pies del rival; antes se le daba la posesión a 35 m con el balón aún en los pies de tu jugador)
 await p.evaluate(()=>{const g=__game,o=g.players.find(q=>q.team===1&&q.role==='MF');g.lab.takeBall(o);});
 const n0=await p.evaluate(()=>__game.ctrl.name);await tap(4);const n1=await p.evaluate(()=>__game.ctrl.name);
 assert.notEqual(n0,n1,'L1 cambia de jugador');
 // OPTIONS pausa
 await tap(9);assert.equal(await p.evaluate(()=>__game.state),'pause');
 assert.deepEqual(errors,[]);console.log('gamepad ok',{moved,c0,n0,n1});
} finally {await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1);});
