// Modo admin: sólo la cuenta de la lista lo ve; regalos del club y poderes del partido funcionan.
const {chromium}=require('playwright');const {spawn}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');
(async()=>{let b;const server=spawn('python3',['-m','http.server','8799','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});try{
 await new Promise(r=>setTimeout(r,500));b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const pg=await b.newPage({viewport:{width:844,height:390}}),errors=[];pg.on('pageerror',e=>errors.push(e.message));
 await pg.goto('http://127.0.0.1:8799/index.html');await pg.waitForFunction(()=>!!window.__game);await pg.evaluate(()=>document.getElementById('account-dialog')?.close());
 assert.equal(await pg.isVisible('#admin-open'),false,'sin cuenta admin no se ve');
 const h=await pg.evaluate(async()=>{const {checkAdmin,adminTestHash,adminHash}=await import('./js/admin.js');adminTestHash(await adminHash('prueba-admin@ejemplo.com'));return {otra:await checkAdmin({email:'otra@gmail.com',emailVerified:true}),mayus:await checkAdmin({email:'Prueba-Admin@Ejemplo.com ',emailVerified:true}),sinVerificar:await checkAdmin({email:'prueba-admin@ejemplo.com',emailVerified:false}),nadie:await checkAdmin(null)};});
 assert.deepEqual(h,{otra:false,mayus:true,sinVerificar:false,nadie:false});
 assert.equal(await pg.isVisible('#admin-open'),false,'al cerrar sesión se apaga');
 await pg.evaluate(()=>__game.lab.adminTest(true));await pg.click('#admin-open');
 const c0=await pg.evaluate(()=>({c:__game.My.coins,g:__game.My.gems}));
 for(const k of ['coins','gems','stars','stadium','train','div1'])await pg.click(`[data-grant=${k}]`);
 const c1=await pg.evaluate(()=>{const M=__game.My,d=M.data;return {c:M.coins,g:M.gems,messi:d.cards.includes(990001),antony:d.cards.includes(990002),st:d.stadium.stands,div:d.div};});
 assert.equal(c1.c-c0.c,100000);assert.equal(c1.g-c0.g,10000);assert.ok(c1.messi&&c1.antony);assert.equal(c1.st,5);assert.equal(c1.div,1);
 assert.equal(await pg.isDisabled('#admin-goal'),true,'gol sólo en partido');
 await pg.click('#admin-close');await pg.click('#t-quick');await pg.click('#play');await pg.click('#kickoff');await pg.click('#intro');
 await pg.click('#pause');await pg.click('#admin-pause');await pg.click('[data-power=laser]');await pg.click('#admin-goal');
 assert.deepEqual(await pg.evaluate(()=>__game.score.slice()),[1,0]);await pg.click('#admin-close');await pg.click('#resume');
 const tz=await pg.evaluate(()=>{const L=__game.lab,d=__game.t.flip,out=[];for(let i=0;i<8;i++){const p=L.teams[0].find(q=>q.role==='FW');L.place(p,d*27,(i-4)*2.5,d>0?0:Math.PI);L.takeBall(p);L.doShot(p,0.8,(i%3-1)*0.7,'normal');const B=__game.ball;out.push(B.z+B.vz/Math.abs(B.vx)*Math.abs(d*52.5-B.x));}return out;});
 assert.ok(tz.every(z=>Math.abs(z)<3.4),'tiro láser entre los palos '+tz.map(z=>z.toFixed(1)));
 await pg.click('#pause');await pg.click('#admin-pause');await pg.click('#admin-win');
 await pg.waitForFunction(()=>__game.state==='end'||__game.lab.mvp||!document.getElementById('endm').classList.contains('hide'));
 const sc=await pg.evaluate(()=>__game.score.slice());assert.ok(sc[0]>sc[1],'gana');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,hash:h,grants:c1,laser:tz.map(z=>+z.toFixed(1)),final:sc}));
}catch(e){console.error(e);process.exitCode=1;}finally{if(b)await b.close();server.kill();}})();
