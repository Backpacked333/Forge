// Recorded machines: files, loop windows, fallback and placement.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {createSounds,beds12,hits12} from './sounds12.js';
import {bearing12,createFloorAudio} from './factory-audio12.js';
import {sounds} from './sound-map12.js';
const dir=new URL('assets/sound/',import.meta.url),used=new Set([...Object.values(beds12).flatMap(b=>b[0]),...Object.values(hits12).flat()]);
assert.deepEqual([...used].sort(),Object.keys(sounds).sort());
assert.deepEqual(readdirSync(dir).sort(),Object.values(sounds).map(s=>s[0]).sort());
const credits=readFileSync(new URL('assets/credits.txt',import.meta.url),'utf8');
assert.match(credits,/Factory recordings/);
let bytes=0;
for(const [file,length,lead] of Object.values(sounds)){bytes+=statSync(new URL(file,dir)).size;assert.ok(length>.2&&(lead==null||lead>.05))}
assert.ok(bytes<2.5e6,'Factory recordings '+bytes);

// A small stand-in for Web Audio that records the graph.
function fake(){
 const log={sources:[],panners:[],nodes:0};
 const param=v=>({value:v,setTargetAtTime(x){assert.ok(Number.isFinite(x));this.value=x},cancelScheduledValues(){}});
 const node=o=>({connect(d){assert.ok(d);return d},disconnect(){this.off=true},...o});
 const ctx={currentTime:1,sampleRate:8000,destination:node(),
  createBuffer:(c,n,r)=>{const d=Array.from({length:c},()=>new Float32Array(n));return {duration:n/r,getChannelData:i=>d[i]}},
  createGain:()=>node({gain:param(1)}),createConvolver:()=>node(),
  createBiquadFilter:()=>node({frequency:param(350),Q:param(1),gain:param(0)}),
  createPanner(){const p=node({positionX:param(0),positionY:param(0),positionZ:param(0)});log.panners.push(p);return p},
  createBufferSource(){const s=node({playbackRate:param(1),start(t,at){s.at=at},stop(){s.ended=true;s.onended?.()}});log.sources.push(s);return s},
  decodeAudioData:async()=>({recorded:true,duration:20})};
 return {ctx,log}
}
const ok=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),missing=async()=>({ok:false});
for(const kind of Object.keys(beds12)){
  const {ctx,log}=fake(),kit=createSounds(ctx,ok),v=kit.voice(kind,{});
  v.mod(.5,.5);assert.ok(!log.sources.some(s=>s.buffer.recorded),'The model plays while files load');
  await kit.preload();ctx.currentTime+=1;v.mod(.8,.6);
  const real=log.sources.filter(s=>s.buffer.recorded);
  assert.equal(real.length,1,kind);
  const [s]=real,row=Object.values(sounds).find(x=>x[2]===s.loopStart&&Math.abs(x[2]+x[1]-s.loopEnd)<1e-9);
  assert.ok(s.loop&&row&&s.at>=s.loopStart&&s.at<s.loopEnd,kind);
  v.stop();v.stop();assert.ok(log.sources.every(s=>s.ended))
}
{
  // Missing files leave the modelled factory working.
  const {ctx,log}=fake(),kit=createSounds(ctx,missing);await kit.preload();
  assert.equal(kit.loaded,0);
  for(const kind of Object.keys(hits12))kit.hit(kind,{},.5);
  kit.hit('tap',{},.5);assert.equal(log.sources.length,Object.keys(hits12).length+1);
}
for(const pan of [-1,-.4,0,.7,1])for(const rear of [false,true]){
  const [x,y,z]=bearing12(pan,rear,.3);
  assert.ok(Math.abs(x)>=Math.abs(pan)-1e-9&&Math.sign(x)===Math.sign(pan));assert.equal(y,.3);assert.ok(rear?z>0:z<0);
}
{
  // The room tone fills both sides, and headphones switch every open channel.
  const real=globalThis.fetch;globalThis.fetch=ok;
  const {ctx,log}=fake(),floor=createFloorAudio(ctx,ctx.destination);
  const f={mode:'explore',scene:'a',playing:true,progress:.2,time:3,state:{},job:{lens:'floor',status:[],moving:[]}};
  floor.tick(f,.7,false);
  const x=log.panners.map(p=>p.positionX.value);
  assert.ok(Math.min(...x)<-.8&&Math.max(...x)>.8);
  floor.headphones(true);assert.ok(log.panners.every(p=>p.panningModel==='HRTF'));
  ctx.currentTime+=1;floor.tick({...f,progress:.21},.7,true);floor.dispose();
  globalThis.fetch=real
}
console.log('Recorded factory passed',{files:Object.keys(sounds).length,kilobytes:Math.round(bytes/1000)});
