import {FIREBASE_CONFIG} from './firebase-config.js';
import {createFirebaseBackend} from './firebase-backend.js';
import {CloudSync} from './cloud-sync.js';
import {summary} from './progress-store.js';
const messages={
 'auth/popup-closed-by-user':'Has cerrado la ventana de Google. Tu partida sigue en este dispositivo.',
 'auth/cancelled-popup-request':'Ya hay una ventana de acceso abierta.',
 'auth/popup-blocked':'El navegador bloqueó Google. Permite ventanas emergentes para este juego y vuelve a pulsar.',
 'auth/unauthorized-domain':'El acceso con Google todavía no está activado para esta web.',
 'auth/operation-not-allowed':'El acceso con Google todavía no está activado.',
 'auth/network-request-failed':'No se pudo conectar con Google. Puedes seguir jugando sin conexión.',
 'permission-denied':'La nube no permite guardar esta partida. Se conserva la copia del dispositivo.',
 'cloud-timeout':'La nube está tardando en responder. Tu partida permanece en este dispositivo.',
 'invalid-save':'La partida no tiene un formato válido. No se ha sustituido tu progreso.',
 'save-too-large':'La partida supera el tamaño permitido. Se conserva en este dispositivo.'
};
const errorText=e=>messages[e?.code||e?.message]||'No se pudo completar el guardado en la nube. Tu progreso permanece en este dispositivo.';
export function mountAccount({canSwitch=()=>true,prepare=()=>{},reload=()=>location.reload(),config=FIREBASE_CONFIG,backendFactory=createFirebaseBackend}={}){
 const $=id=>document.getElementById(id),dialog=$('account-dialog');
 let returning=false;
 let backend=null,sync=null,user=null,latest={phase:'guest'},busy=false,started=false,booting=false,loadPromise=null;
 const open=()=>{if(canSwitch()&&!dialog.open)dialog.showModal();};
 const close=()=>{if(busy)return;try{localStorage.setItem('gl_login_prompt_done','1');}catch(_){}dialog.close();};
 function render(){
  const phase=latest.phase,status={guest:'Guardado en este dispositivo',checking:'Recuperando tu progreso…',pending:'Cambios pendientes de subir',saving:'Guardando en la nube…',saved:'Guardado en tu cuenta de Google',conflict:'Hay dos partidas diferentes',error:'Guardado local · pendiente de conexión','account-changed':'La cuenta cambió en otra pestaña'}[phase]||'Guardado en este dispositivo';
  $('account-status').textContent=status;$('account-open').textContent=user?'Mi cuenta':'Guardar con Google';
  $('account-name').textContent=user?.displayName||user?.email||'Tu progreso, contigo';
  $('account-email').textContent=user?.email||'Recupera tu equipo y tus temporadas al cambiar de dispositivo.';
  $('account-detail').textContent=!config?'El acceso con Google aún no está activado. Puedes jugar y guardar en este dispositivo.':busy?'Conectando…':status;
  $('account-google').hidden=!!user;$('account-google').disabled=!config||!backend||busy;
  $('account-retry').hidden=!config||!['error','conflict'].includes(phase)&&!!backend;
  $('account-retry').disabled=busy;
  $('account-signout').hidden=!user;$('account-signout').disabled=busy;
  $('account-offline-signout').hidden=!user||!['error','conflict'].includes(phase);$('account-offline-signout').disabled=busy;
  $('account-conflict').hidden=phase!=='conflict';
  if(phase==='conflict'){$('account-local-summary').textContent=summary(latest.local||{});$('account-cloud-summary').textContent=summary(latest.remote||{});}
  for(const id of ['account-use-local','account-use-cloud','account-continue','account-close'])$(id).disabled=busy;
  $('account-continue').textContent=user?'Continuar jugando':'Jugar como invitado';
 }
 function state(s){latest=s;render();if(s.reload){reload();return;}if(s.phase==='account-changed')reload();if(s.phase==='conflict'&&canSwitch())open();}
 async function onUser(next){user=next;dispatchEvent(new CustomEvent('gl-user',{detail:next?{email:next.email,emailVerified:next.emailVerified}:null}));busy=true;render();try{if(next)await sync.connect(next.uid);else sync.guest();}catch(e){$('account-error').textContent=errorText(e);}finally{busy=false;render();}}
 async function boot(){
  if(!config||loadPromise)return loadPromise;
  booting=true;busy=true;render();
  loadPromise=(async()=>{try{
   const timeout=new Promise((_,reject)=>setTimeout(()=>reject(Error('cloud-timeout')),12000));
   backend=await Promise.race([backendFactory(config),timeout]);
   sync=new CloudSync({storage:localStorage,backend,onState:state});
   await new Promise(resolve=>{let first=true;backend.onUser(async u=>{await onUser(u);if(first){first=false;resolve();}});});
  }catch(e){latest={phase:'error'};$('account-error').textContent=errorText(e);loadPromise=null;}
  finally{booting=false;busy=false;render();if(returning&&!['error','conflict'].includes(latest.phase))dialog.close();}})();return loadPromise;
 }
 $('account-open').onclick=()=>{open();if(!backend&&!booting)boot();};
 $('account-close').onclick=close;$('account-continue').onclick=close;
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 $('account-google').onclick=()=>{
  if(!backend||busy)return;busy=true;$('account-error').textContent='';render();
  // SDK is already loaded: keep the popup call inside this direct user gesture for Safari.
  backend.login().catch(e=>{$('account-error').textContent=errorText(e);busy=false;render();});
 };
 $('account-retry').onclick=async()=>{if(busy)return;if(!backend){await boot();return;}busy=true;render();try{if(user)await sync.connect(user.uid);else await boot();}catch(e){$('account-error').textContent=errorText(e);}finally{busy=false;render();}};
 async function logout(offline){if(!backend||busy)return;busy=true;render();try{
  if(!offline){if(['error','conflict'].includes(sync.phase))throw Error('pending-save');await sync.flush();if(sync.dirty)throw Error('pending-save');}
  sync.stash();await backend.logout();
 }catch(e){$('account-error').textContent=e.message==='pending-save'?'Aún hay cambios sin subir. Reintenta o cierra conservando una copia local.':errorText(e);}finally{busy=false;render();}}
 $('account-signout').onclick=()=>logout(false);$('account-offline-signout').onclick=()=>logout(true);
 for(const [id,choice] of [['account-use-local','local'],['account-use-cloud','cloud']])$(id).onclick=async()=>{if(busy)return;busy=true;render();try{await sync.resolve(choice);}catch(e){$('account-error').textContent=errorText(e);}finally{busy=false;render();}};
 addEventListener('gl-progress',()=>{try{sync?.changed();}catch(e){latest={phase:'error'};$('account-error').textContent=errorText(e);render();}});
 addEventListener('gl-progress-error',()=>{latest={phase:'error'};$('account-error').textContent='No hay espacio para guardar en este dispositivo. No borres los datos del juego.';render();});
 addEventListener('gl-account-changed',()=>reload());
 addEventListener('storage',e=>{if(e.key==='gl_cloud_active')reload();});
 addEventListener('online',()=>{if(sync&&user&&canSwitch()&&sync.phase==='error')sync.connect(user.uid).catch(()=>{});});
 addEventListener('pagehide',()=>{try{sync?.stash();}catch(_){};sync?.flush().catch(()=>{});});
 try{prepare();started=true;}catch(e){$('account-error').textContent='No se puede guardar en este dispositivo. Revisa el espacio disponible.';}
 render();if(config&&started){returning=!!localStorage.getItem('gl_login_prompt_done');open();boot();}
 return {get sync(){return sync;},open};
}
