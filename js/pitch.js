import * as THREE from '../lib/three.module.min.js';
// Generated once, no extra grass geometry or per-frame work on phones.
export function createPitchTexture(renderer){
 const s=18,W=105*s,H=68*s,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d');let seed=90317;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<14;i++){g.fillStyle=i%2?'#386c3e':'#3e7544';g.fillRect(i*W/14,0,W/14+1,H);}
 // Fine blades, uneven growth and subtle wear. The same field in every replay and test.
 for(let i=0;i<65000;i++){g.fillStyle=random()<.5?'rgba(147,171,85,.11)':'rgba(14,48,20,.12)';g.fillRect(random()*W,random()*H,.6+random(),1+random()*3);}
 const X=x=>(x+52.5)*s,Z=z=>(z+34)*s;
 for(const end of [-1,1]){
  const wear=g.createRadialGradient(X(end*49),Z(0),0,X(end*49),Z(0),8*s);wear.addColorStop(0,'rgba(151,133,76,.18)');wear.addColorStop(1,'rgba(151,133,76,0)');
  g.save();g.translate(X(end*49),Z(0));g.scale(.6,1);g.translate(-X(end*49),-Z(0));g.fillStyle=wear;g.fillRect(0,0,W,H);g.restore();
 }
 g.strokeStyle='#e7e9d8';g.lineWidth=.12*s;g.fillStyle='#e7e9d8';
 g.strokeRect(g.lineWidth/2,g.lineWidth/2,W-g.lineWidth,H-g.lineWidth);
 g.beginPath();g.moveTo(X(0),0);g.lineTo(X(0),H);g.stroke();
 const circle=(x,z,r,start=0,end=Math.PI*2)=>{g.beginPath();g.arc(X(x),Z(z),r*s,start,end);g.stroke();};
 circle(0,0,9.15);g.beginPath();g.arc(X(0),Z(0),.16*s,0,7);g.fill();
 for(const d of [-1,1]){const gx=d*52.5;
  for(const [depth,width] of [[16.5,40.32],[5.5,18.32]])g.strokeRect(Math.min(X(gx),X(gx-d*depth)),Z(-width/2),depth*s,width*s);
  g.beginPath();g.arc(X(gx-d*11),Z(0),.16*s,0,7);g.fill();const a=Math.acos(5.5/9.15);
  circle(gx-d*11,0,9.15,d>0?Math.PI-a:-a,d>0?Math.PI+a:a);
  for(const side of [-1,1]){const start=d<0?(side<0?0:-Math.PI/2):(side<0?Math.PI/2:Math.PI);circle(gx,side*34,1,start,start+Math.PI/2);}
 }
 const texture=new THREE.CanvasTexture(cv);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return texture;
}
