// Recorta el GLB de Quaternius: node tools/dev/strip-glb.mjs entrada.glb salida.glb Anim1,Anim2,...  (necesita @gltf-transform/core, functions y extensions)
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {resample, prune, dedup, quantize} from '@gltf-transform/functions';
const [,, inp, out, keepCsv] = process.argv;
const keep = new Set(keepCsv.split(','));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc=await io.read(inp); const r=doc.getRoot();
for(const a of r.listAnimations()){
  if(!keep.has(a.getName())){for(const c of a.listChannels()){c.getSampler()?.dispose();c.dispose();} for(const s of a.listSamplers()) s.dispose(); a.dispose();continue;}
  for(const c of a.listChannels()){
    const p=c.getTargetPath(), n=c.getTargetNode()?.getName()||'';
    if(p==='scale' || (p==='translation' && !/hips|pelvis|^root$/i.test(n))){const s=c.getSampler(); c.dispose(); s.dispose();}
  }
}
const used=()=>{let n=0;for(const a of r.listAccessors()) if(a.listParents().some(p=>p.propertyType!=='Root')) n++; return n;};
console.log('acc',r.listAccessors().length,'used',used());
await doc.transform(resample({tolerance:1e-4}), dedup(), quantize({pattern:/^(NORMAL|WEIGHTS)/,quantizeNormal:10}));
let d=0; for(const a of r.listAccessors()) if(!a.listParents().some(p=>p.propertyType!=='Root')){a.dispose();d++;}
console.log('disposed',d,'acc',r.listAccessors().length);
await io.write(out, doc);
