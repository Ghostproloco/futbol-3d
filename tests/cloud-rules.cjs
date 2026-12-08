// Run inside the Firestore emulator (npm run test:cloud-rules).
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const {doc,setDoc,getDoc,getDocs,collection,deleteDoc,serverTimestamp,Timestamp}=require('firebase/firestore');
(async()=>{const env=await initializeTestEnvironment({projectId:'demo-golazo',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.join(__dirname,'../firestore.rules'),'utf8')}});try{
 await env.clearFirestore();const a=env.authenticatedContext('alice').firestore(),b=env.authenticatedContext('bob').firestore(),guest=env.unauthenticatedContext().firestore();
 const value=revision=>({schema:1,revision,payload:'{}',updatedAt:serverTimestamp(),deviceId:'test-device'});
 await assertSucceeds(setDoc(doc(a,'golazoSaves','alice'),value(1)));
 await assertSucceeds(getDoc(doc(a,'golazoSaves','alice')));
 await assertFails(getDoc(doc(b,'golazoSaves','alice')));await assertFails(getDoc(doc(guest,'golazoSaves','alice')));
 await assertFails(setDoc(doc(b,'golazoSaves','alice'),value(2)));await assertFails(setDoc(doc(guest,'golazoSaves','guest'),value(1)));
 await assertFails(getDocs(collection(a,'golazoSaves')));
 await assertFails(setDoc(doc(a,'golazoSaves','alice'),value(4)));await assertSucceeds(setDoc(doc(a,'golazoSaves','alice'),value(2)));
 await assertFails(setDoc(doc(a,'golazoSaves','alice'),{...value(3),email:'not-needed@example.com'}));
 await assertFails(setDoc(doc(a,'golazoSaves','alice'),{...value(3),updatedAt:Timestamp.fromMillis(0)}));
 await assertFails(setDoc(doc(a,'golazoSaves','alice'),{...value(3),payload:'x'.repeat(400001)}));
 await assertFails(deleteDoc(doc(a,'golazoSaves','alice')));assert.equal((await getDoc(doc(a,'golazoSaves','alice'))).data().revision,2);
 console.log('Firestore rules: owner access, isolation, revision, size and timestamps PASS');
}finally{await env.cleanup();}})().catch(e=>{console.error(e);process.exitCode=1;});
