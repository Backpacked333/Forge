import assert from 'node:assert/strict'
import {createAcoustics} from './acoustics11.js'
let seed=36513
const original=Math.random
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const sources=[],gains=[],buffers=[]
const param=()=>({value:0,setTargetAtTime(v){assert.ok(Number.isFinite(v));this.value=v},cancelScheduledValues(){}})
const node=()=>({connect(out){this.dest=out},disconnect(){this.disconnected=true}})
const ctx={
 currentTime:.01,
 createBuffer(c,n,rate){
   assert.equal(c,1);const data=new Float32Array(n)
   const b={getChannelData:()=>data,duration:n/rate}
   buffers.push(b);return b
 },
 createGain(){const gain={...node(),gain:param()};gains.push(gain);return gain},
 createBufferSource(){
    const src={...node(),playbackRate:param(),start(t,offset){assert.ok(offset>=0&&offset<this.buffer.duration)},stop(){this.stopped=true}}
    sources.push(src);return src
 }
}
const engine=createAcoustics(ctx)
function signal(buffer){
 let square=0,sum=0,peak=0
 const a=buffer.getChannelData(0)
 for(let x of a){square+=x*x;sum+=x;peak=Math.max(peak,Math.abs(x))}
 return {peak,rms:Math.sqrt(square/a.length),dc:sum/a.length}
}
const loops=['air','plant','spindle','cut','rail','wash','laser','motor','gear','belt','truck','pump']
let maxPeak=0
for (const kind of loops){
 const voice=engine.voice(kind,{});voice.mod(1,1)
 const pair=sources.slice(-2)
 let variance=0
 for(const s of pair){
    assert.ok(s.loop);assert.equal(s.dest.gain.value,1)
    const {rms,peak,dc}=signal(s.buffer)
    variance+=rms*rms;maxPeak=Math.max(maxPeak,peak)
    assert.ok(Math.abs(dc)<.001,kind+' DC '+dc);assert.ok(peak<.85,kind+' peak '+peak)
 }
 assert.ok(Math.abs(Math.sqrt(variance)-.1)<.004)
 voice.mod(0,0);voice.mod(NaN,NaN);voice.stop();voice.stop()
 for(const s of pair){assert.ok(s.stopped);s.onended();assert.ok(s.disconnected&&s.dest.disconnected)}
}
let strikes=0
for(const kind of ['lock','release','metal','tap','clamp','latch','hiss','burst','brake','step','thump','snap','tool','chirp','pass','reject','alarm']){
 for(let i=0;i<4;i++){
    engine.hit(kind,{},1)
    const s=sources.at(-1)
    assert.ok(!s.loop)
    const {rms,peak}=signal(s.buffer)
    assert.ok(peak<.65&&peak>.09&&rms>.004,kind+' peak '+peak+' rms '+rms)
    const dst=s.buffer.getChannelData(0)
    assert.equal(Math.abs(dst.at(-1)),0)
    assert.equal(Math.abs(dst[0]),0)
    s.onended();assert.ok(s.disconnected&&s.dest.disconnected)
    strikes++
 }
}
const size=buffers.length
for(let i=0;i<200;i++)engine.hit('metal',{})
assert.equal(buffers.length,size)
assert.ok(sources.filter(s=>!s.disconnected).length<=56)
engine.voice('spindle',{});engine.dispose();engine.dispose()
assert.ok(sources.every(s=>s.disconnected)&&gains.every(g=>g.disconnected))
Math.random=original
console.log('Factory sound buffers passed',{loops:loops.length,maxPeak,strikes,buffers:size})
