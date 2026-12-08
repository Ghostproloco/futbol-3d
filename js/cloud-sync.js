import {snapshot,installSnapshot,validateSnapshot,sameSave,meaningful,activateContext,ACTIVE_KEY} from './progress-store.js';
const CACHE=uid=>'gl_cloud_cache_'+uid;
const read=(st,k,def=null)=>{const s=st.getItem(k);return s?JSON.parse(s):def;};
const bounded=(p,ms=12000)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('cloud-timeout')),ms);p.then(v=>{clearTimeout(t);resolve(v)},e=>{clearTimeout(t);reject(e)});});
export function decodeRemote(doc){if(!doc)return null;if(doc.schema!==1||!Number.isSafeInteger(doc.revision)||doc.revision<1||typeof doc.payload!=='string')throw Error('invalid-save');return {...doc,snapshot:validateSnapshot(JSON.parse(doc.payload))};}
export class CloudSync {
 constructor({storage,backend,onState=()=>{},delay=1500}){this.storage=storage;this.backend=backend;this.notify=onState;this.delay=delay;this.uid=null;this.phase='guest';this.epoch=0;this.revision=0;this.dirty=false;this.timer=null;this.flight=null;this.blocked=false;}
 emit(phase,extra={}){this.phase=phase;this.notify({phase,uid:this.uid,dirty:this.dirty,...extra});}
 stash(){const active=this.storage.getItem(ACTIVE_KEY)||'guest',s=snapshot(this.storage);if(active==='guest')this.storage.setItem('gl_cloud_guest',JSON.stringify(s));else{const old=read(this.storage,CACHE(active),{revision:0,dirty:true});this.storage.setItem(CACHE(active),JSON.stringify({...old,snapshot:s,dirty:old.dirty||!sameSave(old.snapshot||{},s)}));}}
 cache(){if(this.uid)this.storage.setItem(CACHE(this.uid),JSON.stringify({snapshot:snapshot(this.storage),revision:this.revision,dirty:this.dirty,needsChoice:!!this.needsChoice}));}
 apply(s){const changed=!sameSave(snapshot(this.storage),s);installSnapshot(s,this.storage);activateContext(this.uid,this.storage);return changed;}
 changed(){
  if(!this.uid)return;const active=this.storage.getItem(ACTIVE_KEY)||'guest';if(active!==this.uid){this.emit('account-changed');return;}
  this.dirty=true;this.cache();if(this.phase!=='conflict'&&!this.blocked){this.emit('pending');this.schedule();}
 }
 schedule(){clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush().catch(()=>{}),this.delay);}
 async connect(uid){
  clearTimeout(this.timer);const epoch=++this.epoch;this.blocked=true;this.stash();
  const active=this.storage.getItem(ACTIVE_KEY)||'guest',existing=read(this.storage,CACHE(uid));
  let local=active===uid?snapshot(this.storage):existing?.snapshot||(active==='guest'?snapshot(this.storage):read(this.storage,'gl_cloud_guest',{}));
  validateSnapshot(local);this.uid=uid;this.revision=existing?.revision||0;this.dirty=existing?.dirty||false;this.needsChoice=existing?.needsChoice||(!existing&&meaningful(local));this.emit('checking');
  let remote;try{remote=decodeRemote(await bounded(this.backend.read(uid)));}catch(e){if(epoch!==this.epoch)return;const reload=this.apply(local);this.dirty=true;this.cache();this.emit('error',{error:e.message,reload});return;}
  if(epoch!==this.epoch)return;
  if((this.storage.getItem(ACTIVE_KEY)||'guest')!==active){this.emit('account-changed');return;}
  if(active===uid||active==='guest'&&!existing)local=snapshot(this.storage);
  if(!existing&&meaningful(local))this.needsChoice=true;
  if(remote&&!sameSave(local,remote.snapshot)&&(this.needsChoice||this.dirty&&this.revision!==remote.revision)){
   const reload=this.apply(local);this.remote=remote;this.dirty=true;this.cache();this.emit('conflict',{local,remote:remote.snapshot,reload});return;
  }
  if(remote&&(!this.dirty||sameSave(local,remote.snapshot))){const reload=this.apply(remote.snapshot);this.revision=remote.revision;this.dirty=false;this.needsChoice=false;this.blocked=false;this.cache();this.emit('saved',{reload});return;}
  if(!remote)this.revision=0;
  const reload=this.apply(local);this.dirty=true;this.needsChoice=false;this.blocked=false;this.cache();try{await this.flush();}finally{if(reload)this.notify({phase:this.phase,uid,reload});}
 }
 async flush(){
  clearTimeout(this.timer);if(this.flight){await this.flight;if(this.dirty&&!this.blocked)return this.flush();return;}
  if(!this.uid||!this.dirty||this.blocked)return;
  const uid=this.uid,epoch=this.epoch,base=this.revision,sent=snapshot(this.storage);this.emit('saving');
  this.flight=(async()=>{try{
   const revision=await bounded(this.backend.write(uid,base,sent));
   if(epoch!==this.epoch)return;
   this.revision=revision;this.dirty=!sameSave(snapshot(this.storage),sent);this.cache();this.emit(this.dirty?'pending':'saved');if(this.dirty)this.schedule();
  }catch(e){if(epoch!==this.epoch)return;this.blocked=true;
   if(e.remote){try{this.remote=decodeRemote(e.remote);this.emit('conflict',{local:snapshot(this.storage),remote:this.remote.snapshot});}catch(invalid){this.emit('error',{error:invalid.message});}}
   else this.emit('error',{error:e.message});
   this.cache();throw e;
  }finally{this.flight=null;}})();return this.flight;
 }
 async resolve(choice){
  if(!['local','cloud'].includes(choice))throw Error('invalid-choice');
  if(this.phase!=='conflict'||!this.remote)throw Error('no-conflict');
  const local=snapshot(this.storage);this.storage.setItem('gl_cloud_previous_'+this.uid,JSON.stringify({local,remote:this.remote.snapshot}));
  this.revision=this.remote.revision;this.needsChoice=false;this.blocked=false;
  if(choice==='cloud'){const reload=this.apply(this.remote.snapshot);this.dirty=false;this.cache();this.emit('saved',{reload});}
  else if(choice==='local'){this.dirty=true;this.cache();await this.flush();}
  else throw Error('invalid-choice');
 }
 guest(){clearTimeout(this.timer);++this.epoch;this.stash();const active=this.storage.getItem(ACTIVE_KEY)||'guest';this.uid=null;this.blocked=false;this.dirty=false;if(active==='guest'){this.emit('guest');return;}const s=read(this.storage,'gl_cloud_guest',{});installSnapshot(s,this.storage);activateContext(null,this.storage);this.emit('guest',{reload:true});}
 destroy(){clearTimeout(this.timer);++this.epoch;}
}
