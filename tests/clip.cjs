// Compartir golazo: la repetición de tu gol se graba en vídeo y aparece el botón para compartirlo.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
(async()=>{
const server=spawn('python3',['-m','http.server','8768','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});let browser;
try {
 await new Promise(r=>setTimeout(r,500));
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.__shared=null;navigator.canShare=()=>true;navigator.share=async d=>{window.__file=d.files[0];window.__shared={n:d.files.length,type:d.files[0].type,size:d.files[0].size,text:d.text};};});
 await p.goto('http://127.0.0.1:8768');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
 await p.click('#t-quick');await p.click('#play');await p.click('#kickoff');await p.click('#intro');
 await p.evaluate(()=>{__game.action('passDown');__game.action('passUp');});await p.waitForTimeout(1500);
 // gol de tu equipo: balón a puerta vacía
 await p.evaluate(()=>{const g=__game,d=g.t.flip,sh=g.players.find(q=>q.team===0&&q.role==='FW'),gk=g.players.find(q=>q.team===1&&q.role==='GK');
   gk.x=d*30;gk.z=20;sh.x=d*44;sh.z=0;g.takeBall(sh);g.ball.x=sh.x+d*0.4;g.ball.z=0;g.lab.doShot(sh,0.6,0);});
 await p.waitForFunction(()=>__game.state==='replay',null,{timeout:15000});
 await p.waitForFunction(()=>__game.state!=='replay',null,{timeout:30000});
 await p.waitForFunction(()=>!document.getElementById('share-goal').hidden,null,{timeout:5000});
 await p.click('#share-goal');await p.waitForFunction(()=>!!window.__shared,null,{timeout:5000});
 const sh=await p.evaluate(()=>window.__shared);console.log('compartido',sh);
 assert.equal(sh.n,1);assert.ok(sh.size>5000,'vídeo con contenido');assert.match(sh.type,/video\//);assert.match(sh.text,/Golazo/);
 // v89: vertical 9:16 por defecto (TikTok/Shorts/Reels)
 const dim=await p.evaluate(async()=>{const v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(window.__file);await new Promise(r=>v.onloadeddata=r);return [v.videoWidth,v.videoHeight];});
 console.log('tamaño',dim);assert.deepEqual(dim,[720,1280]);
 assert.equal(await p.evaluate(()=>{document.getElementById('o-clipfmt').click();return localStorage.getItem('gl_clipfmt')+':'+document.getElementById('o-clipfmt').textContent;}),'h:Horizontal');
 assert.deepEqual(errors,[]);console.log('clip ok');
} finally {await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1);});
