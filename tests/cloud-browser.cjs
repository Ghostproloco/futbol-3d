const {chromium}=require('playwright');const {spawn}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
(async()=>{let b;const server=spawn('python3',['-m','http.server','8796','--bind','127.0.0.1'],{cwd:path.join(__dirname,'..'),stdio:'ignore'});try{
 await new Promise(r=>setTimeout(r,500));b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await b.newPage({viewport:{width:844,height:390}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'text/javascript',body:'export const FIREBASE_CONFIG=null;'}));
 await page.goto('http://127.0.0.1:8796');await page.waitForFunction(()=>window.__game);await page.click('#account-open');assert.equal(await page.locator('#account-google').isDisabled(),true);assert.match(await page.locator('#account-detail').innerText(),/aún no está activado/);await page.click('#account-continue');await page.click('#t-quick');await page.click('#play');await page.click('#kickoff');await page.click('#intro');assert.equal(await page.evaluate(()=>__game.players.length),22);assert.deepEqual(errors,[]);
 // Isolated UI fixture: fake transport only in the test, never a production auth bypass.
 await page.route('**/account-fixture',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/<script type="module" src="js\/main.js[^>]*><\/script>/,'')}));
 await page.goto('http://127.0.0.1:8796/account-fixture');
 await page.evaluate(async()=>{
  const {mountAccount}=await import('./js/account-ui.js'),{installSnapshot}=await import('./js/progress-store.js');
  localStorage.clear();const local={gl_my:{coins:2500,cards:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],xi:[0,1,2,3,4,5,6,7,8,9,10]}};installSnapshot(local);
  let onUser;const cloud={schema:1,revision:1,payload:JSON.stringify({gl_my:{...local.gl_my,coins:9000}})};
  const backend={onUser:fn=>{onUser=fn;fn(null)},login:()=>{onUser({uid:'test-account',displayName:'Jugador de prueba',email:'player@example.com'});return Promise.resolve()},logout:()=>{onUser(null);return Promise.resolve()},read:async()=>cloud,write:async()=>2};
  window.testAccount=mountAccount({config:{projectId:'test'},backendFactory:async()=>backend,reload:()=>{window.didReload=true;}});
 });
 await page.waitForFunction(()=>!document.getElementById('account-google').disabled);await page.click('#account-google');await page.waitForFunction(()=>!document.getElementById('account-conflict').hidden);assert.match(await page.locator('#account-local-summary').innerText(),/2500/);assert.match(await page.locator('#account-cloud-summary').innerText(),/9000/);await page.click('#account-use-cloud');await page.waitForFunction(()=>window.didReload);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gl_my')).coins),9000);
 const dir=process.env.ARTIFACT_DIR;if(dir){fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,'cuenta-google.jpg')});}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,guest:true,conflictChoice:true,errors}));
}finally{if(b)await b.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
