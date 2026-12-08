// Tutorial: los 7 pasos se completan con las acciones reales y la primera vez da 500 monedas. npm run test:tutorial
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{const sv=spawn('python3',['-m','http.server','8778','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__noStrike=true;});
await p.goto('http://127.0.0.1:8778');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
await p.click('#t-train');await p.click('#tut-start');await p.click('#intro');
const c0=await p.evaluate(()=>__game.My.coins);
await p.evaluate(()=>{__game.lab.hold(true);__game.step(1);});
const log=[];const T=()=>p.evaluate(()=>__game.tut);
const setup=()=>p.evaluate(()=>{const L=__game.lab,G=__game;L.resetRoster();L.play();L.setAutoplay(false);const f=G.t.flip;
  const a=L.teams[0].find(q=>q.role==='MF');L.place(a,0,0,0);L.setCtrl(a);L.takeBall(a);a.immune=1;return a.name;});
// 1 mover
await p.evaluate(()=>{__game.lab.stick(1,0);__game.step(1.5);__game.lab.stick(0,0);__game.step(1);});log.push(await T());
// 2 pase raso
await setup();await p.evaluate(()=>{const G=__game,L=G.lab,f=G.t.flip;const m=L.teams[0].filter(q=>q.role==='MF')[1];L.place(m,8*f,0,0);L.stick(f,0);G.action('passDown');G.step(0.05);G.action('passUp');G.step(1.2);});log.push(await T());
// 3 bombeado
await setup();await p.evaluate(()=>{const G=__game,L=G.lab,f=G.t.flip;const m=L.teams[0].filter(q=>q.role==='FW')[0];L.place(m,25*f,5,0);L.stick(f,0.2);G.action('passDown');G.step(0.6);G.action('passUp');G.step(1.2);});log.push(await T());
// 4 hueco
await setup();await p.evaluate(()=>{const G=__game,L=G.lab,f=G.t.flip;const m=L.teams[0].filter(q=>q.role==='FW')[0];L.place(m,15*f,3,0);L.stick(f,0);G.action('long',true);G.step(0.05);G.action('long',false);G.step(1.2);});log.push(await T());
// 5 tiro
await setup();await p.evaluate(()=>{const G=__game,L=G.lab,f=G.t.flip;const a=G.ctrl;L.place(a,30*f,0,0);L.takeBall(a);G.action('shootDown');G.step(0.2);G.action('shootUp');G.step(1.2);});log.push(await T());
// 6 regate
await setup();await p.evaluate(()=>{const G=__game;G.action('skill',true,{move:'side',x:1,z:0});G.step(1.2);});log.push(await T());
// 7 defensa
await p.evaluate(()=>{const G=__game,L=G.lab;L.resetRoster();L.play();const o=L.teams[1].find(q=>q.role==='MF');L.place(o,0,0,0);L.takeBall(o);const d=L.teams[0].find(q=>q.role==='DF');L.place(d,-1.5*G.t.flip,0,0);L.setCtrl(d);G.action('shootDown');G.step(1.5);});log.push(await T());
const c1=await p.evaluate(()=>__game.My.coins);
const ok=log.slice(0,6).every((x,i)=>x&&x.i===i+1)&&log[6]===null&&c1-c0===500&&errs.length===0;
console.log((ok?'OK   ':'FALLA')+' tutorial_completo '+JSON.stringify({log,monedas:c1-c0,errs}));
await b.close();sv.kill();process.exit(ok?0:1)})();
