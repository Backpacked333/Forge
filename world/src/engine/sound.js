// Sound for the world. Recordings where a recording is best, made on the spot
// where the sound has to follow the hand. Each scene gets its own channel, which
// fades when the visitor leaves it.
const at=new URL('assets/sound/',document.baseURI).href,files=new Map();
let ctx=null,out=null,scene=null,on=true,noise=null;const waiting=[],listeners=new Set();
export const state={get on(){return on},get live(){return ctx?.state==='running'}};
export function wake(){
 if(!on)return;
 if(!ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;ctx=new C({latencyHint:'interactive'});
  out=ctx.createGain();out.gain.value=0;const lid=ctx.createDynamicsCompressor();lid.threshold.value=-12;lid.ratio.value=5;lid.attack.value=.004;out.connect(lid).connect(ctx.destination);scene=ctx.createGain();scene.connect(out);
  noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const d=noise.getChannelData(0);let s=1;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}}
 ctx.resume?.();out.gain.setTargetAtTime(.9,ctx.currentTime,.15);while(waiting.length)waiting.shift()()
}
export function mute(v){on=!v;if(!ctx){if(on)wake();return}if(on)wake();else out.gain.setTargetAtTime(0,ctx.currentTime,.06);for(const f of listeners)f(on)}
export const heard=f=>listeners.add(f);
const file=name=>{if(!files.has(name))files.set(name,fetch(at+name+'.mp3').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>null));return files.get(name)};
// One narrator, one sentence at a time. The room drops back while he speaks.
let talk=null,turnOf=0;export const talking=()=>!!talk;
export function hush(t=.12){turnOf++;if(!talk)return;const {n,g}=talk;talk=null;g.gain.setTargetAtTime(0,ctx.currentTime,t);n.onended=null;n.stop(ctx.currentTime+t*6);scene.gain.setTargetAtTime(1,ctx.currentTime,.5)}
export async function speak(name){
 hush();const mine=turnOf;if(!ctx)return void waiting.push(()=>{if(mine===turnOf)speak(name)});
 const b=await fetch(new URL('assets/voice/'+name+'.mp3',document.baseURI)).then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>null);if(!b||mine!==turnOf)return;
 const n=ctx.createBufferSource(),g=ctx.createGain();n.buffer=b;g.gain.value=1;n.connect(g).connect(out);n.start();talk={n,g};scene.gain.setTargetAtTime(.42,ctx.currentTime,.2);n.onended=()=>{if(talk?.n===n){talk=null;scene.gain.setTargetAtTime(1,ctx.currentTime,.6)}}
}
// Everything a scene can do with sound. Calls made before the first press wait.
export function channel(){
 let bus=null,dead=false;const live=new Set(),when=f=>{if(dead)return;if(ctx)f();else waiting.push(()=>dead||f())},mine=()=>{if(!bus){bus=ctx.createGain();bus.connect(scene)}return bus};
 const S={
  get ctx(){return ctx},get bus(){return ctx?mine():null},get noise(){return noise},when,
  // One recording, once.
  play(name,{gain=1,rate=1,pan=0,delay=0}={}){when(async()=>{const b=await file(name);if(!b||dead)return;const n=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();n.buffer=b;n.playbackRate.value=rate;g.gain.value=gain;p.pan.value=pan;n.connect(g).connect(p).connect(mine());n.start(ctx.currentTime+delay)})},
  // A recording that keeps going. Set gain, rate and pan at any time.
  loop(name,{gain=0,rate=1,pan=0}={}){const want={gain,rate,pan},L={set(o,t=.12){Object.assign(want,o);if(L.g){const n=ctx.currentTime;L.g.gain.setTargetAtTime(want.gain,n,t);L.n.playbackRate.setTargetAtTime(want.rate,n,t);L.p.pan.setTargetAtTime(want.pan,n,t)}}};
   when(async()=>{const b=await file(name);if(!b||dead)return;L.n=ctx.createBufferSource();L.g=ctx.createGain();L.p=ctx.createStereoPanner();L.n.buffer=b;L.n.loop=true;L.g.gain.value=0;L.n.connect(L.g).connect(L.p).connect(mine());L.n.start(0,Math.random()*b.duration);live.add(L.n);L.set({},.4)});return L},
  // Steady noise through a filter: wind, air, coolant, a room.
  hiss({gain=0,freq=600,q=.7,type='bandpass',pan=0}={}){const want={gain,freq,pan},H={set(o,t=.15){Object.assign(want,o);if(H.g){const n=ctx.currentTime;H.g.gain.setTargetAtTime(want.gain,n,t);H.f.frequency.setTargetAtTime(want.freq,n,t);H.p.pan.setTargetAtTime(want.pan,n,t)}}};
   when(()=>{const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;H.f=ctx.createBiquadFilter();H.f.type=type;H.f.Q.value=q;H.f.frequency.value=freq;H.g=ctx.createGain();H.g.gain.value=0;H.p=ctx.createStereoPanner();n.connect(H.f).connect(H.g).connect(H.p).connect(mine());n.start(0,Math.random()*3);live.add(n);H.set({},.5)});return H},
  // A held note with overtones. partials is a list of [multiple, level].
  note({freq=220,gain=0,partials=[[1,1]],type='sine',pan=0}={}){const want={freq,gain},N={set(o,t=.05){Object.assign(want,o);if(N.g){const n=ctx.currentTime;N.g.gain.setTargetAtTime(want.gain,n,t);for(const [o2,m] of N.o)o2.frequency.setTargetAtTime(want.freq*m,n,t)}}};
   when(()=>{N.g=ctx.createGain();N.g.gain.value=0;N.o=partials.map(([m,l])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=want.freq*m;g.gain.value=l;o.connect(g).connect(N.g);o.start();live.add(o);return [o,m]});const p=ctx.createStereoPanner();p.pan.value=pan;N.g.connect(p).connect(mine());N.set({},.2)});return N},
  // A short struck sound: metal, wood, a stamp. modes is a list of [Hz, seconds, level].
  hit(modes,{gain=.3,pan=0,snap=.2,delay=0}={}){when(()=>{const t=ctx.currentTime+delay,p=ctx.createStereoPanner();p.pan.value=pan;p.connect(mine());for(const [f,d,l] of modes){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(gain*l,t);g.gain.exponentialRampToValueAtTime(1e-4,t+d);o.connect(g).connect(p);o.start(t);o.stop(t+d+.02)}
   if(snap){const n=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();n.buffer=noise;f.type='highpass';f.frequency.value=900;g.gain.setValueAtTime(gain*snap,t);g.gain.exponentialRampToValueAtTime(1e-4,t+.05);n.connect(f).connect(g).connect(p);n.start(t,Math.random()*2,.08)}})},
  ring(o){S.hit([[1770,.9,.5],[2830,.6,.25],[4960,.35,.15],[7210,.2,.08]],{snap:.1,...o})},
  thud(o){S.hit([[72,.22,1],[118,.14,.5],[210,.07,.25]],{snap:.25,...o})},
  tick(o){S.hit([[2400,.03,.5],[3900,.02,.4]],{gain:.12,snap:.5,...o})},
  end(){dead=true;if(!bus)return;const b=bus;b.gain.setTargetAtTime(0,ctx.currentTime,.22);setTimeout(()=>{for(const n of live)try{n.stop()}catch{}b.disconnect()},1500)}
 };return S
}
