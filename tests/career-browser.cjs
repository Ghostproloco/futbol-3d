// Carrera en el navegador: empezar, plantilla (cambio titular↔suplente), mercado (fichar), jugar un partido y sumar el resultado.
// npm run test:career   (SHOTS=1 guarda capturas en docs/capturas/carrera/)
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{const sv=spawn('python3',['-m','http.server','8780','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__noStrike=true;localStorage.removeItem('gl_career');});
await p.goto('http://127.0.0.1:8780');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
const shots=process.env.SHOTS, shot=async n=>{if(shots){await p.waitForTimeout(400);await p.screenshot({path:`docs/capturas/carrera/${n}.jpg`,quality:70});}};
const R={};
await p.click('#t-modes');await shot('0-modos');await p.click('#t-career');
await p.selectOption('#car-club','3');await p.click('#car-start');await shot('1-temporada');
R.next=await p.textContent('.compnext small');
await p.click('[data-ctab="plant"]');await shot('2-plantilla');
const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('gl_career')).squad.slice(9,12).map(x=>x.name));
await p.click('.carplant .pitch .mc[data-slot="9"]');await p.click('.carplant .bench .mc >> nth=5');
const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('gl_career')).squad.slice(9,12).map(x=>x.name));
R.swap=before[0]!==after[0];
await p.click('[data-ctab="merc"]');await shot('3-mercado');
await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gl_career'));});
const buyId=await p.getAttribute('[data-buy] >> nth=0','data-buy');
await p.click('[data-buy] >> nth=0');await shot('4-quien-sale');
await p.click('[data-out] >> nth=-1');
R.msg=await p.textContent('#carview').then(t=>(t.match(/[✅❌][^\n]*?\)/)||[''])[0]);
await p.click('[data-ctab="temp"]');await p.click('#car-play');await shot('5-previa');
R.home=await p.textContent('#lu0 h4');
await p.click('#kickoff');await p.click('#intro');
await p.evaluate(()=>{const G=__game;G.lab.hold(true);G.t.clock!=null;});
// acaba el partido: avanza el reloj hasta el final
await p.evaluate(()=>{const G=__game;for(let k=0;k<200&&G.state!=='end';k++){G.step(10);if(G.state==='half'){document.querySelector('#ht-go').click();}}});
R.state=await p.evaluate(()=>__game.state);
await shot('6-final');
R.reward=await p.textContent('#reward');
R.results=await p.evaluate(()=>JSON.parse(localStorage.getItem('gl_career')).results.length);
await p.click('#again');await shot('7-vuelta');
R.screen=await p.evaluate(()=>!document.querySelector('#carm').classList.contains('hide'));
const ok=R.swap&&/Fichado|presupuesto/.test(R.msg)&&R.state==='end'&&R.results===1&&/Confianza/.test(R.reward)&&R.screen&&errs.length===0;
console.log((ok?'OK   ':'FALLA')+' carrera '+JSON.stringify({R,errs}));
await b.close();sv.kill();process.exit(ok?0:1)})();
