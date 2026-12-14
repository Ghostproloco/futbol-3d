// npm install; npx playwright install chromium; npm run test:browser
// CHROMIUM_PATH can point to an existing Chromium. Artifacts stay outside the repository.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
(async () => {
  const server = spawn('python3', ['-m', 'http.server', '8765', '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  const artifacts = process.env.ARTIFACT_DIR || mkdtempSync(path.join(tmpdir(), 'golazo-browser-'));
  let browser;
  try {
    await new Promise(resolve => setTimeout(resolve, 500));
    let args=['--no-sandbox','--enable-unsafe-swiftshader'];
    if(process.env.CHROMIUM_ARGS) args=JSON.parse(process.env.CHROMIUM_ARGS);
    browser = await chromium.launch({ headless:true, executablePath:process.env.CHROMIUM_PATH || undefined, args });
    const page = await browser.newPage({ viewport: { width:1280, height:800 } });
    // Gameplay regression runs independently of the external authentication service.
    await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));
    const errors=[];
    page.on('pageerror', e => errors.push(e.message));
    async function home() {
      await page.goto('http://127.0.0.1:8765');
      await page.waitForFunction(()=>!!window.__game);
    }
    async function match(tactic='balanced',camera='broadcast') {
      await home();
      await page.click('#t-quick'); await page.click('#play');
      await page.selectOption('#tactic',tactic); await page.selectOption('#camera-mode',camera);
      await page.click('#kickoff'); await page.click('#intro');
      await page.evaluate(()=>__game.step(1.3));
    }
    await home();
    await page.waitForTimeout(1200);
    await page.screenshot({path:path.join(artifacts,'home-desktop.png')});
    await page.setViewportSize({width:844,height:390}); await page.waitForTimeout(400);
    await page.screenshot({path:path.join(artifacts,'home-mobile.png')});
    assert.equal(await page.evaluate(()=>['t-quick','mybtn','t-packs','t-market','t-music'].every(id=>{
      const r=document.getElementById(id).getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
    })),true,'all mobile menu actions fit on screen');
    await page.click('#mybtn'); await page.click('#mytabs [data-v="packs"]');
    const coins=await page.evaluate(()=>__game.My.coins);
    await page.click('[data-pack="basic"]');
    // las cartas del sobre llevan el retrato del modelo del jugador (se generan en unos fotogramas)
    await page.waitForFunction(()=>[...document.querySelectorAll('#packcards img.face')].every(i=>i.src.startsWith('data:image')),null,{timeout:15000});
    await page.click('#packclose');
    assert.ok(await page.evaluate(()=>__game.My.coins) >= coins-500);
    await page.click('#myclose');
    await match('possession','tactical');
    assert.deepEqual(await page.evaluate(()=>[__game.diagnostics.tactic,__game.diagnostics.cameraMode,__game.players.length]),['possession','tactical',22]);
    await page.screenshot({path:path.join(artifacts,'pre-kickoff-mobile.png')});
    await page.evaluate(()=>{__game.action('passDown');__game.action('passUp');__game.step(0.1)});
    assert.equal(await page.evaluate(()=>__game.state),'play');
    // Receivers are selected without the renderer advancing any animation or physical timer.
    const reception=await page.evaluate(()=>{
      const p=__game.ctrl; for(const q of __game.players) if(q!==p){q.x=-40;q.z=25;}
      p.x=0;p.z=0;p.vx=p.vz=0;p.face=0;
      Object.assign(__game.ball,{owner:null,x:-0.8,z:0,y:0.18,vx:12,vz:0,vy:0,noPick:null,noPickT:0,offside:null,target:p,shot:false,restartOrigin:null});
      __game.step(1/60);
      return {owner:__game.ball.owner===p,velocity:Math.hypot(__game.ball.vx,__game.ball.vz),control:p.controlT};
    });
    assert.equal(reception.owner,true); assert.ok(reception.velocity>0); assert.ok(reception.control>0);
    // Pause cancels a held sprint and leaves simulation clock unchanged.
    await page.keyboard.down('Shift'); await page.click('#pause');
    const pausedClock=await page.evaluate(()=>{const t=__game.t.clock;__game.step(1);return[t,__game.t.clock,__game.input.sprintBtn,__game.input.sprint]});
    assert.equal(pausedClock[0],pausedClock[1]);assert.equal(pausedClock[2],false);assert.equal(pausedClock[3],false);
    await page.keyboard.up('Shift'); await page.click('#resume');
    // Human-match final screen, full-time transition, reward and replay navigation.
    await page.evaluate(()=>{__game.t.clock=130;__game.step(1/60);__game.step(5.1)});
    assert.equal(await page.evaluate(()=>__game.t.half),1,'el descanso espera a Continuar');
    await page.click('#ht-go'); await page.evaluate(()=>__game.step(0.5));
    assert.equal(await page.evaluate(()=>__game.t.half),2);
    const halftimeClock=await page.evaluate(()=>__game.t.clock);
    assert.ok(halftimeClock>=120&&halftimeClock<121,'first-half added time does not consume second-half minutes');
    await page.evaluate(()=>{__game.t.clock=260;__game.step(2)});
    assert.equal(await page.evaluate(()=>__game.state),'end');
    await page.click('#tomenu');
    await page.click('#mybtn');await page.click('#myplay');await page.click('#kickoff');   // Mi Equipo: rival de tu división directo a la previa
   await page.click('#intro');
    // los logros que se desbloqueen en este partido dan sus propias monedas: se descuentan para medir solo el premio del empate
    const achBefore=await page.evaluate(async()=>{const {Ach}=await import('./js/achievements.js');return Ach.list().filter(a=>a.done).map(a=>a.id);});
    const reward=await page.evaluate(()=>{
      const before=__game.My.coins;
      __game.t.clock=130;__game.step(1.4);__game.action('passDown');__game.action('passUp');__game.step(6);document.getElementById('ht-go').click();__game.step(1);
      __game.t.clock=260;__game.step(2);
      const daily=(__game.My.lastNotes||[]).filter(n=>n.startsWith('Objetivo:')).reduce((t,n)=>t+(+(n.match(/\+(\d+)$/)||[0,0])[1]),0);   // objetivos del día: cambian con la fecha
      return {before,after:__game.My.coins-daily-((__game.My.lastGate&&__game.My.lastGate.total)||0),state:__game.state};   // la taquilla del estadio se mide aparte
    });
    assert.equal(reward.state,'end');const achCoins=await page.evaluate(async(b)=>{const {Ach}=await import('./js/achievements.js');return Ach.list().filter(a=>a.done&&!b.includes(a.id)).reduce((t,a)=>t+a.coins,0);},achBefore);
    assert.equal(reward.after-reward.before-achCoins,150,'one draw reward is saved (sin taquilla)');
    const simulations=[];
    for(const [tactic,difficulty] of [['balanced',0],['balanced',1],['possession',1],['counter',2]]) {
      await match(tactic,'broadcast');
      const result=await page.evaluate(d=>__game.sim(340,d),difficulty);
      assert.equal(result.state,'end');
      assert.ok(result.passes>20,'teams construct passing sequences');
      assert.equal(result.ev.length,0,'no stuck ball or set piece');
      assert.ok(await page.evaluate(()=>__game.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.face))));
      simulations.push({tactic,difficulty,score:result.score,passes:result.passes,saves:result.saves,shots:result.stats.shots});
    }
    // Rebuilding teams must release their unique GPU textures/materials.
    await match(); await page.waitForTimeout(300); const initial=await page.evaluate(()=>__game.diagnostics.models);
    // v98: la línea base se toma cuando las texturas que se suben al primer dibujado (escudos, sombras) ya están: a 0,3 s
    // daba 121 y a 1 s 124 (igual en v97); lo que se comprueba es que NO crezcan de un partido a otro
    await page.waitForTimeout(1500); const tex0=await page.evaluate(()=>__game.diagnostics.textures);
    for(let i=0;i<3;i++) {
      await page.click('#pause');await page.click('#quit');
      await page.click('#t-quick');await page.click('#play');await page.click('#kickoff');await page.click('#intro');
    }
    await page.waitForTimeout(500);
    const final=await page.evaluate(()=>__game.diagnostics);
    assert.deepEqual(final.models,initial,'rebuilding the same teams releases per-player materials and cached kit textures');
    // Lanzamiento: también las texturas de huesos (3 por jugador). Antes cada partido sumaba 66 en la GPU.
    assert.ok(final.textures<=tex0+4,`GPU textures stay flat across rematches (${tex0} -> ${final.textures})`);
    await page.screenshot({path:path.join(artifacts,'match-mobile.png')});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({simulations,diagnostics:final,errors,artifacts},null,2));
  } finally { if(browser) await browser.close(); server.kill(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
