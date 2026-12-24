// One source of truth for the directional actions shown beside the live controls.
export const GESTURE={
 'b-shoot':{up:'VASELINA',down:'RASO',side:'ROSCA',dup:'TRALLAZO',ddown:'TRIVELA'},
 'b-pass':{up:'BOMBEADO',down:'RASO FUERTE',side:'PARED',dup:'CAMBIO DE JUEGO',ddown:'TACÓN'},
 'b-long':{up:'HUECO POR ARRIBA',down:'HUECO RASO FUERTE'},
 'b-sprint':{up:'SOMBRERO',down:'AMAGO DE TIRO',side:'RULETA',dup:'ELÁSTICA',ddown:'CAÑO'}
};
const labels={up:'Arriba',down:'Abajo',side:'A un lado',dup:'Diagonal arriba',ddown:'Diagonal abajo'};
const nice={VASELINA:'Vaselina',RASO:'Tiro raso',ROSCA:'Con rosca',TRALLAZO:'Trallazo',TRIVELA:'Trivela',BOMBEADO:'Pase bombeado','RASO FUERTE':'Raso fuerte',PARED:'Pared','CAMBIO DE JUEGO':'Cambio de juego','TACÓN':'Tacón','HUECO POR ARRIBA':'Hueco por arriba','HUECO RASO FUERTE':'Hueco raso fuerte',SOMBRERO:'Sombrero','AMAGO DE TIRO':'Amago de tiro',RULETA:'Ruleta','ELÁSTICA':'Elástica',CAÑO:'Caño'};
let classic=false;
export function setGuideScheme(v){classic=!!v;lastSignature='';}
export function guideFor(id,c={}){
 const title={'b-pass':'PASE','b-shoot':'TIRO','b-long':'AL HUECO','b-sprint':'SPRINT','b-cross':'CENTRO'}[id]||'CONTROL';
 if(c.incoming&&['b-pass','b-long','b-shoot'].includes(id))return {title:'DE PRIMERAS',neutral:id==='b-shoot'?'Remate de primeras':id==='b-long'?'Pase al hueco de primeras':'Pase de primeras',hint:'Apunta con el joystick. La acción sale al recibir.',options:[]};
 if(c.restart)return {title:c.throwing?'SAQUE DE BANDA':'BALÓN PARADO',neutral:id==='b-shoot'?(c.throwing?'Saque largo':'Tiro'):id==='b-sprint'?'Cambiar receptor':id==='b-long'?'Al hueco':id==='b-cross'?'Envío largo':c.passLong?'Saque largo':'Saque corto',hint:id==='b-pass'?'Toque: corto · Mantén: largo. Apunta con el joystick.':'Apunta con el joystick. Los gestos especiales no se usan en los saques.',options:[]};
 if(!c.attacking)return {title:{'b-pass':'CAMBIO','b-shoot':'ENTRADA','b-long':'PRESIÓN','b-cross':'CONTENER','b-sprint':'SPRINT'}[id],neutral:{'b-pass':'Cambiar jugador','b-shoot':'Entrar al balón','b-long':'Presionar al rival','b-cross':'Contener al rival','b-sprint':'Correr'}[id],hint:id==='b-pass'?'Toca para cambiar. El joystick elige el compañero.':id==='b-shoot'?'Cerca: de pie · A distancia: plancha.':id==='b-long'?'Mantén para acercarte al balón e intentar el robo.':id==='b-cross'?'Mantén para defender de frente.':'Mantén para correr.',options:[]};
 if(c.keeper)return {title:'SAQUE DEL PORTERO',neutral:id==='b-sprint'?'Correr':c.passLong?'Envío largo':'Saque corto',hint:'Muévete por el área y apunta. PASE: saque con la mano · Mantén PASE: más lejos · TIRO: despeje largo de volea.',options:[]};
 const neutral=id==='b-pass'?(c.passLong?'Pase largo':'Pase raso'):id==='b-shoot'?'Tiro normal':id==='b-long'?'Al hueco raso':id==='b-sprint'?'Correr · toque: regate':'Centro al área';
 // esquema clásico: deslizar no cambia la acción, así que no se enseñan las flechas
 if(c.classic??classic)return {title,neutral:id==='b-sprint'?'Correr · toque: regate':neutral,hint:{'b-pass':'Toque: raso · Mantén: largo.','b-shoot':'Mantén para cargar y suelta.','b-long':'Apunta con el joystick y suelta.','b-sprint':'Mantén para correr. Toque corto: regate.'}[id]||'Apunta con el joystick y toca para centrar.',options:[]};
 const options=Object.entries(GESTURE[id]||{}).map(([key,action])=>({key,label:nice[action]||action,direction:labels[key]}));
 return {title,neutral,hint:id==='b-pass'?'Toque: raso · Mantén: largo. Desliza y suelta para elegir.':options.length?'Mantén, desliza hacia la flecha y suelta.':'Apunta con el joystick y toca para centrar.',options};
}
// Read simulation charge, never a separate wall clock. Some pass gestures ignore charge.
export function chargeFor(id,c={},gesture=null){
 if(c.incoming||(!c.attacking&&!c.restart))return null;
 const value=id==='b-pass'?(gesture&&gesture!=='up'&&!c.restart?null:c.passCharge):id==='b-shoot'?(c.throwing?c.passCharge:c.shotCharge):null;
 if(!Number.isFinite(value))return null;
 return Math.max(0,Math.min(1,value));
}
function updateCharge(button,gesture){
 const value=chargeFor(button.id,context,gesture),meter=el.querySelector('.gesture-charge');
 meter.hidden=value===null;
 if(value===null){button.removeAttribute('data-charging');return;}
 const percent=Math.round(value*100);meter.querySelector('output').textContent=percent+'%';meter.querySelector('.gesture-charge-fill').style.width=percent+'%';
 meter.setAttribute('aria-valuenow',String(percent));
 const threshold=button.id==='b-pass'&&!gesture;
 meter.classList.toggle('has-threshold',threshold);
 meter.querySelector('.gesture-charge-label').textContent=threshold?(value>=.42?'Pase largo':'Pase raso'):'Carga';
 let ring=button.querySelector('.control-charge');
 if(!ring){button.insertAdjacentHTML('beforeend','<svg class="control-charge" viewBox="0 0 100 100" aria-hidden="true"><circle class="charge-track" cx="50" cy="50" r="47"/><circle class="charge-fill" cx="50" cy="50" r="47" pathLength="100"/></svg>');ring=button.querySelector('.control-charge');}
 button.dataset.charging='true';ring.style.setProperty('--charge',percent);
}
const vectors={up:[[0,-1]],down:[[0,1]],side:[[-1,0],[1,0]],dup:[[-1,-1],[1,-1]],ddown:[[-1,1],[1,1]]};
function arrows(key){return (vectors[key]||[]).map(([x,y])=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M7 10l5-5 5 5" transform="rotate(${Math.atan2(x,-y)*180/Math.PI} 12 12)"/></svg>`).join('');}
const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
export function guidePosition(button,w,h,viewport,obstacles=[]){
 const pad=8,cx=button.x+button.w/2,cy=button.y+button.h/2;
 const candidates=[{x:button.x-w-16,y:cy-h/2},{x:cx-w/2,y:button.y-h-16},{x:button.x+button.w+16,y:cy-h/2},{x:button.x-w-16,y:button.y-h-16}];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),n));
 return candidates.map((p,i)=>{const a={x:clamp(p.x,pad,viewport.w-w-pad),y:clamp(p.y,pad,viewport.h-h-pad),w,h};return {...a,score:overlap(a,button)*12+obstacles.reduce((s,o)=>s+overlap(a,o)*(o.weight||1),0)+i*.1};}).sort((a,b)=>a.score-b.score)[0];
}
let context={},active=null,selected=null,lastSignature='',lastLayout='',el=null;
const rect=r=>({x:r.left,y:r.top,w:r.width,h:r.height});
export function hideControlGuide(id){if(id&&active?.id!==id)return;active=null;selected=null;lastSignature='';lastLayout='';if(el)el.hidden=true;document.querySelectorAll('#btns [data-charging]').forEach(b=>b.removeAttribute('data-charging'));}
export function showControlGuide(button,g=null){
 if(document.body.classList.contains('editlay'))return;
 if(active&&active!==button)active.removeAttribute('data-charging');active=button;selected=g;el=document.getElementById('gesture-guide');if(!el)return;
 const guide=guideFor(button.id,context),choice=guide.options.find(o=>o.key===g),signature=JSON.stringify([button.id,guide,g]);
 if(signature!==lastSignature){lastSignature=signature;el.innerHTML=`<div class="gesture-heading">${guide.title}</div><p class="gesture-selection" role="status" aria-live="polite">${choice?choice.label:guide.neutral}</p>${guide.options.length?`<div class="gesture-options">${guide.options.map(o=>`<div class="gesture-option${o.key===g?' selected':''}" data-direction="${o.key}"><span class="gesture-arrows" title="${o.direction}">${arrows(o.key)}</span><b>${o.label}</b></div>`).join('')}</div>`:''}<small>${guide.hint}</small><div class="gesture-charge" role="progressbar" aria-label="Carga de la acción" aria-valuemin="0" aria-valuemax="100" hidden><div><span class="gesture-charge-label">Carga</span><output></output></div><div class="gesture-charge-track"><i class="gesture-charge-fill"></i><i class="gesture-charge-threshold"></i></div></div>`;}
 updateCharge(button,g);el.hidden=false;const r=rect(button.getBoundingClientRect()),box=el.getBoundingClientRect();
 const layoutKey=[button.id,r.x,r.y,r.w,r.h,box.width,box.height,innerWidth,innerHeight].join(':');if(layoutKey===lastLayout)return;lastLayout=layoutKey;
 const obstacles=[...document.querySelectorAll('#btns .b,#jbase,#radar,#score')].filter(o=>o!==button).map(o=>({...rect(o.getBoundingClientRect()),weight:3}));
 if(context.ball)obstacles.push({x:context.ball.x-26,y:context.ball.y-26,w:52,h:52,weight:8});
 const p=guidePosition(r,box.width,box.height,{w:innerWidth,h:innerHeight},obstacles);el.style.left=p.x+'px';el.style.top=p.y+'px';
 el.dataset.side=p.x+p.w<=r.x?'left':p.y+p.h<=r.y?'above':p.x>=r.x+r.w?'right':'below';
 el.style.setProperty('--anchor-y',Math.max(14,Math.min(p.h-14,r.y+r.h/2-p.y))+'px');el.style.setProperty('--anchor-x',Math.max(14,Math.min(p.w-14,r.x+r.w/2-p.x))+'px');
}
export function setControlGuideContext(next){context=next;if(active)showControlGuide(active,selected);}
