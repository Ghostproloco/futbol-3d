import {validateSnapshot} from './progress-store.js';
// Pinned modular SDK; loaded only when a configured cloud account is used.
export async function createFirebaseBackend(config){
 const [appSdk,authSdk,dbSdk]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
  import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js')
 ]);
 const app=appSdk.getApps().find(a=>a.name==='golazo-cloud')||appSdk.initializeApp(config,'golazo-cloud'),auth=authSdk.getAuth(app),db=dbSdk.getFirestore(app);
 if(config.emulators&&['127.0.0.1','localhost'].includes(location.hostname)){
  authSdk.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
  dbSdk.connectFirestoreEmulator(db,'127.0.0.1',8080);
 }
 try{await authSdk.setPersistence(auth,authSdk.browserLocalPersistence);}catch(_){await authSdk.setPersistence(auth,authSdk.browserSessionPersistence);}
 const provider=new authSdk.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
 const ref=uid=>dbSdk.doc(db,'golazoSaves',uid);
 let device=localStorage.getItem('gl_cloud_device');if(!device){device=crypto.randomUUID();localStorage.setItem('gl_cloud_device',device);}
 return {
  onUser:fn=>authSdk.onAuthStateChanged(auth,fn),
  login:()=>authSdk.signInWithPopup(auth,provider),
  logout:()=>authSdk.signOut(auth),
  async read(uid){const s=await dbSdk.getDocFromServer(ref(uid));return s.exists()?s.data():null;},
  async write(uid,revision,snapshot){const payload=JSON.stringify(validateSnapshot(snapshot));return dbSdk.runTransaction(db,async tx=>{
   const s=await tx.get(ref(uid)),old=s.exists()?s.data():null;
   if((old?.revision||0)!==revision){const e=Error('save-conflict');e.remote=old;throw e;}
   tx.set(ref(uid),{schema:1,revision:revision+1,payload,updatedAt:dbSdk.serverTimestamp(),deviceId:device});return revision+1;
  });}
 };
}
