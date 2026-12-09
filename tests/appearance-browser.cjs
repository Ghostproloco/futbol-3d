const {chromium}=require('playwright');const {spawn}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
(async()=>{let browser;const server=spawn('python3',['-m','http.server','8795','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});try{
 await new Promise(r=>setTimeout(r,500));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8795');await page.waitForFunction(()=>window.__game);await page.evaluate(()=>document.getElementById('account-dialog')?.close());
 const editors='#t-names,#namem,#clubed,[data-ed],[data-look],[data-lk],#mypat,#cepaste';assert.equal(await page.locator(editors).count(),0);
 const out=process.env.ARTIFACT_DIR;if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,'menu-sin-editores.jpg')});}
 await page.click('#mybtn');await page.click('#mytabs [data-v="xi"]');assert.equal(await page.locator(editors).count(),0);assert.equal(await page.locator('#myname').evaluate(e=>e.tagName),'B');assert.equal(await page.locator('#myform').count(),1);
 await page.click('#myclose');await page.click('#t-quick');await page.click('#play');await page.click('#kickoff');await page.click('#intro');
 await page.evaluate(()=>{__game.lab.hold(true);__game.step(2)});
 const render=await page.evaluate(async()=>{
  const {squad}=await import('./js/data.js');const {buildPlayer,releasePlayer}=await import('./js/models.js');const kit=(await import('./js/data.js')).CLUBS[0];
  const styles=[];for(let hair=0;hair<16;hair++){const m=buildPlayer({kit,num:7,skin:3,hair,hairCol:1,beard:1,height:1,build:1});let finite=true;m.g.traverse(o=>{if(o.isMesh)finite=finite&&[o.position.x,o.position.y,o.position.z,...o.scale.toArray()].every(Number.isFinite)});styles.push({hair,finite});releasePlayer(m);}
  const same=__game.players.every(p=>{const r=squad(p.info.club).find(q=>q.id===p.info.id);return r&&r.skin===p.info.skin&&r.hair===p.info.hair&&r.height===p.info.height});
  return {styles,same,players:__game.players.length};
 });assert.ok(render.styles.every(s=>s.finite));assert.equal(render.same,true);assert.equal(render.players,22);
 if(out){await page.screenshot({path:path.join(out,'partido-apariencias.jpg')});await page.evaluate(async()=>{
  const {card}=await import('./js/data.js'),{fillFaces}=await import('./js/portrait.js');const ids=[0,9,10,7,108,305,2009,506];
  const el=document.createElement('div');el.id='visual-proof';el.style='position:fixed;inset:0;z-index:10000;background:#101b2c;color:white;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:24px;font:18px system-ui;text-align:center';
  el.innerHTML=ids.map(id=>{const p=card(id);return `<div style="background:#192b42;border-radius:12px;padding:8px;display:grid;place-items:center"><img style="height:270px;max-width:100%" data-face="${id}:${p.skin}:${p.hair}:${p.hairCol}:${p.beard}:${p.pos==='POR'?1:0}"><b>${p.name}</b></div>`}).join('');document.body.appendChild(el);fillFaces(el,k=>card(+k.split(':')[0]));
 });await page.waitForFunction(()=>[...document.querySelectorAll('#visual-proof img')].every(i=>i.complete&&i.naturalWidth>0));await page.screenshot({path:path.join(out,'jugadores-referencia.jpg')});await page.evaluate(()=>document.querySelector('#visual-proof').remove());}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,styles:render.styles.length,players:render.players,errors}));
}finally{if(browser)await browser.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
