// Original soundtrack supplied by the game's creator. No uploads, playlist or IndexedDB selection.
export const SOUNDTRACK=Object.freeze({id:'rise-to-glory',title:'Rise to Glory',artist:'Banda sonora original',url:'audio/music/rise-to-glory.mp3'});
let audio=null,onChange=null,inMatch=false,started=false,initialized=false,lastVolume=.45,error=null;
const opts={match:false,vol:.45,muted:false};
try{const old=JSON.parse(localStorage.getItem('gl_musopt')||'{}');if(typeof old.match==='boolean')opts.match=old.match;if(Number.isFinite(old.vol))opts.vol=Math.max(0,Math.min(1,old.vol));if(typeof old.muted==='boolean')opts.muted=old.muted;if(opts.vol>0)lastVolume=opts.vol;}catch(_){}
const save=()=>{try{localStorage.setItem('gl_musopt',JSON.stringify(opts));}catch(_){}};
const allowed=()=>started&&!opts.muted&&opts.vol>0&&(!inMatch||opts.match)&&!document.hidden;
const notify=()=>onChange?.();
function ensureAudio(){
 if(audio)return;audio=new Audio();audio.preload='none';audio.loop=true;audio.src=SOUNDTRACK.url;
 audio.addEventListener('playing',()=>{error=null;notify();});audio.addEventListener('pause',notify);
 audio.addEventListener('error',()=>{error='No se pudo cargar Rise to Glory';notify();});
}
function sync(){
 if(!audio&&!allowed())return;ensureAudio();audio.volume=opts.muted?0:opts.vol*(inMatch?.3:1);
 if(!allowed()){audio.pause();notify();return;}
 if(audio.paused)audio.play().catch(e=>{if(e.name!=='NotAllowedError'&&e.name!=='AbortError')error='No se pudo reproducir Rise to Glory';notify();});
}
export const Music={
 get tracks(){return [SOUNDTRACK];},get current(){return SOUNDTRACK;},get opts(){return opts;},get enabled(){return !opts.muted&&opts.vol>0;},get playing(){return !!audio&&!audio.paused;},get error(){return error;},
 async init(cb){onChange=cb;if(!initialized){initialized=true;document.addEventListener('visibilitychange',sync);}notify();},
 // Re-attempt a blocked start only on a real user gesture, never in an automatic retry loop.
 start(){started=true;sync();},
 setMatch(value){inMatch=!!value;sync();},
 setOpt(key,value){if(key==='vol'&&Number.isFinite(value)){opts.vol=Math.max(0,Math.min(1,value));if(opts.vol>0)lastVolume=opts.vol;}else if(key==='match'||key==='muted')opts[key]=!!value;else return;save();sync();notify();},
 toggle(){started=true;if(this.enabled)opts.muted=true;else{opts.muted=false;if(!opts.vol)opts.vol=lastVolume;}save();sync();notify();},
 vol(){return opts.muted?0:opts.vol*(inMatch?.3:1);},pause(){audio?.pause();},resume(){sync();}
};
