// node tools/dev/bake.cjs  (con un servidor en 8881 sirviendo la raíz del repo) -> assets/players/anims.json
const { chromium }=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('C',m.text().slice(0,300)));
const J=process.env.JOBS;await p.goto('http://127.0.0.1:8881/tools/dev/bake.html'+(J?'?jobs='+J:''));await p.waitForFunction(()=>window.OUT,null,{timeout:600000});
const o=await p.evaluate(()=>window.OUT);const f=path.join(__dirname,'../../assets/players/anims.json');if(J){const old=JSON.parse(fs.readFileSync(f,'utf8'));if(old.bones.join()!==o.bones.join())throw new Error('huesos distintos');const nm=new Set(o.clips.map(c=>c.name));old.clips=old.clips.filter(c=>!nm.has(c.name)).concat(o.clips);fs.writeFileSync(f,JSON.stringify(old));o.clips=old.clips;}else fs.writeFileSync(f,JSON.stringify(o));   // v54: JOBS=fichero.json añade/reemplaza sólo esos clips
console.log('clips',o.clips.length,'bytes',fs.statSync(f).size);await b.close();})();
