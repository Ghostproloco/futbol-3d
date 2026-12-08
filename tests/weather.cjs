// Clima: noche / tarde / lluvia se aplican al empezar el partido; la lluvia dibuja gotas y el balón bota menos. npm run test:weather
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{const sv=spawn('python3',['-m','http.server','8779','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8779');await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
const shots=process.env.SHOTS;const res={};
for(const w of ['dia','lluvia','noche']){
  await p.evaluate(w=>{localStorage.setItem('gl_clima',w);},w);
  await p.reload();await p.waitForFunction(()=>!!window.__game);await p.evaluate(()=>document.getElementById('account-dialog')?.close());
  await p.click('#t-quick');await p.click('#play');await p.click('#kickoff');await p.click('#intro');
  await p.evaluate(()=>{__game.step(2);});await p.waitForTimeout(600);
  // bote: suelta el balón desde 4 m con algo de avance y mide la altura del primer rebote
  const bounce=await p.evaluate(()=>{const L=__game.lab,G=__game;L.hold(true);L.resetRoster();L.play();const B=G.ball;B.owner=null;B.x=0;B.z=30;B.y=4;B.vx=6;B.vz=0;B.vy=0;let top=0,hit=false;
    for(let i=0;i<180;i++){G.step(1/60);if(B.y<0.2)hit=true;if(hit)top=Math.max(top,B.y);}return +top.toFixed(2);});
  res[w]={wx:await p.evaluate(()=>__game.weather()),bounce};
  if(shots){await p.evaluate(()=>{__game.lab.hold(false);});await p.waitForTimeout(900);await p.screenshot({path:`docs/capturas/clima/${w}.jpg`,quality:70});}
}
const ok=res.dia.wx==='dia'&&res.lluvia.wx==='lluvia'&&res.noche.wx==='noche'&&res.lluvia.bounce<res.noche.bounce&&errs.length===0;
console.log((ok?'OK   ':'FALLA')+' clima '+JSON.stringify({res,errs}));
await b.close();sv.kill();process.exit(ok?0:1)})();
