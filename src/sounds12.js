// Real machines over the modelled ones. Each kind has a recording, cut into a
// seamless loop, and a quiet layer from acoustics11.js that follows load more
// closely than a recording can. Until a file has loaded, the model plays alone.
import {createAcoustics} from './acoustics11.js';
import {sounds} from './sound-map12.js';

// Recordings, playback rate at rest and at full speed, level of the model layer.
export const beds12={
 air:[['air'],.94,1.04,.12,'air'],plant:[['plantL'],.94,1.05,.16,'plant'],far:[['plantR'],.92,1.05,.12,'air'],
 spindle:[['spindle','spindle2'],.62,1.24,.42,'spindle'],cut:[['cut','cut2'],.78,1.12,.34,'cut'],
 rail:[['rail'],.62,1.3,.34,'rail'],laser:[['laser'],.8,1.14,.42,'laser'],motor:[['motor'],.6,1.28,.38,'motor'],
 gear:[['gear'],.55,1.2,.4,'gear'],belt:[['belt'],.74,1.2,.4,'belt'],truck:[['truck'],.8,1.5,.45,'truck'],
 pump:[['pump'],.84,1.12,.3,'pump'],printer:[['printer'],.86,1.12,.12,'rail'],wash:[['wash','wash2'],.86,1.14,.5,'wash']
};
export const hits12={
 lock:['lock1','lock2'],clamp:['clamp1','clamp2'],metal:['metal1','metal2','metal3'],hiss:['hiss1','hiss2'],
 burst:['burst1','burst2'],release:['release1','release2'],latch:['latch1','latch2'],snap:['snap1','snap2'],
 tool:['tool1','tool2'],brake:['brake1'],thump:['thump1','thump2','thump3'],far:['far1','far2','far3','far4','far5']
};
const unit=x=>x>0?x<1?x:1:0;
export function createSounds(ctx,fetcher=name=>fetch('assets/sound/'+sounds[name][0])){
 const model=createAcoustics(ctx),buffers=new Map(),live=new Set(),turns=new Map();
 let dead=false,started=false;
 async function load(name){
   if(buffers.has(name)||!sounds[name])return;
   buffers.set(name,null);
   try{
     const r=await fetcher(name);if(!r.ok)throw Error('Missing sound');
     buffers.set(name,await ctx.decodeAudioData(await r.arrayBuffer()))
   }catch{}
 }
 // The room tone first, then everything else a few files at a time.
 async function preload(){
   if(started)return;started=true;
   const all=[...new Set([...Object.values(beds12).flatMap(b=>b[0]),...Object.values(hits12).flat()])];
   const next=async()=>{while(all.length&&!dead)await load(all.shift())};
   await Promise.all([next(),next(),next()])
 }
 const ready=names=>names.filter(n=>buffers.get(n));
 function source(name,to,loop,rate,level){
   const src=ctx.createBufferSource(),gain=ctx.createGain(),[,length,lead=0]=sounds[name];
   src.buffer=buffers.get(name);src.loop=loop;src.playbackRate.value=rate;gain.gain.value=level;
   if(loop){src.loopStart=lead;src.loopEnd=lead+length}
   src.connect(gain);gain.connect(to);
   const o={src,gain,loop,stop(fade=.03){
     if(!live.has(o)||o.ending)return;o.ending=true;
     gain.gain.cancelScheduledValues?.(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,fade/3);
     try{src.stop(ctx.currentTime+fade)}catch{}
   }};
   live.add(o);src.onended=()=>{live.delete(o);src.disconnect();gain.disconnect()};
   src.start(ctx.currentTime,loop?lead+Math.random()*length:0);
   return o
 }
 function voice(kind,to){
   const row=beds12[kind];if(dead||!row)return {mod(){},stop(){}};
   const [names,low,high,under,base]=row,floor=ctx.createGain(),tune=.97+.06*Math.random();
   floor.gain.value=1;floor.connect(to);
   const synth=model.voice(base,floor);let real=null,gone=false,next=0,seed=Math.random()*20;
   function mod(speed=.3,load=.3){
     synth.mod(speed,load);
     if(gone||dead)return;
     const now=ctx.currentTime;
     if(!real){
       const have=ready(names);if(!have.length)return;
       real=source(have[Math.floor(Math.random()*have.length)],to,true,low,0);
       floor.gain.setTargetAtTime(under,now,.12);next=0
     }
     if(now<next)return;next=now+.07;
     const s=unit(speed),l=unit(load),drift=1+.004*Math.sin(now*.9+seed)+.002*Math.sin(now*3.7+seed);
     real.src.playbackRate.setTargetAtTime((low+(high-low)*s)*(1-.05*l*(kind==='spindle'))*tune*drift,now,.09);
     real.gain.gain.setTargetAtTime(.42+.3*s+.28*l,now,.05)
   }
   return {mod,stop(){if(gone)return;gone=true;synth.stop();real?.stop(.05);setTimeout(()=>floor.disconnect(),120)}}
 }
 function hit(kind,to,level=1,pitch=1){
   if(dead||!(level>0))return {stop(){}};
   const have=ready(hits12[kind]||[]);
   if(!have.length)return model.hit(kind==='far'?'metal':kind,to,level*(kind==='far'?.6:1),pitch);
   if(live.size>60)for(const o of live)if(!o.loop){o.stop();break}
   const n=(turns.get(kind)??Math.floor(Math.random()*3))+1;turns.set(kind,n);
   return source(have[n%have.length],to,false,Math.min(1.5,Math.max(.6,pitch))*(.95+.1*Math.random()),unit(level)*(.86+.14*Math.random()))
 }
 return {preload,voice,hit,get loaded(){return ready(Object.keys(sounds)).length},
   dispose(){dead=true;for(const o of live)o.stop();model.dispose();buffers.clear()}}
}
