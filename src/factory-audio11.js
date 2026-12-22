import {createAcoustics} from './acoustics11.js';
import {score11} from './score11.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const targets=new WeakMap();
function glide(param,value,time,delay=.058){
 if(!Number.isFinite(value)||Math.abs((targets.get(param)??-999)-value)<.0006)return;
 param.setTargetAtTime(value,time,delay);
 targets.set(param,value)
}
// Short reflections off a steel enclosure followed by a diffuse stereo hall.
// Both channels share a left/right layout but never the same noise samples.
function space(ctx){
 const rate=ctx.sampleRate,ir=ctx.createBuffer(2,Math.floor(rate*1.34),rate);
 let s=636;
 const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2147483648-1);
 for(let i=0;i<2;i++){
    const ch=ir.getChannelData(i);
    let lo=0,mid=0;
    for(let k=0;k<ch.length;k++){
       let t=k/rate,white=random();
       mid+=.38*(white-mid);lo+=.08*(white-lo);
       ch[k]=t<.02?0:(mid*.007+lo*.019)*Math.exp(-t*5.3)
    }
    for(const [t,a] of [[.012,.34],[.019,-.28],[.037,.19],[.049,.17],[.067,-.12],[.106,.085]]){
       ch[Math.floor((t+random()*.003)*rate)]=a
    }
 }
 const c=ctx.createConvolver();c.normalize=false;c.buffer=ir;return c
}
export function createFloorAudio(ctx,dest) {
 const gain=(to,initial=1)=>{let g=ctx.createGain();g.gain.value=initial;if(to)g.connect(to);return g};
 const engine=createAcoustics(ctx),master=gain(dest,0),duck=gain(master),room=space(ctx);
 const wet=gain(duck,.24);room.connect(wet);
 const metal=ctx.createBiquadFilter();metal.type='lowpass';metal.frequency.value=5800;
 metal.connect(room);
 const main=gain(duck);main.connect(metal);
 const channels=new Map(),hits=new Set();
 let last='',prev=0,stamp=-1,present=new Set(),nextFar=0,count=0;
 function where(row,f){
   const pan=row.pan||0;
   if(!row.point||!f.spatial)return {pan,far:0};
   const r=f.spatial(row.point);
   if(!r||!Number.isFinite(r[0]+r[1]))return {pan,far:0};
   return {pan:clamp(.84*r[0]+.16*pan,-1,1),far:clamp((r[1]-.48)*.68)}
 }
 function position(o,pan){
    if(o.pan)glide(o.pan.pan,pan,ctx.currentTime,.042);
 }
 function chain(dest){
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=12200;lp.Q.value=-2;
   const pan=ctx.createStereoPanner?.();
   if(pan)lp.connect(pan).connect(dest);else lp.connect(dest);
   return {lp,pan}
 }
 function one(row,f,bus=main){
   if(hits.size>32)return;
   const {pan,far}=where(row,f);
   const fx=chain(bus);
   if(fx.pan)fx.pan.pan.value=pan;
   fx.lp.frequency.value=12600-10200*far;
   const player=engine.hit(row.kind,fx.lp,row.level*(1-.62*far),row.pitch||1);
   hits.add({player,...fx,until:ctx.currentTime+2.6})
 }
 function run(row,f,stamp) {
   const key=row.kind+'.'+row.id;
   let slot=channels.get(key),now=ctx.currentTime;
   if(!slot){
     const {lp,pan}=chain(main),send=gain(lp,0);
     slot={lp,pan,send,src:engine.voice(row.kind,send)};channels.set(key,slot)
   }
   slot.stamp=stamp;slot.last=now;
   const {pan,far}=where(row,f);
   position(slot,pan);
   glide(slot.send.gain,row.level*(1-.61*far),now,.042);
   glide(slot.lp.frequency,(row.dull?3800:12700)*(1-.81*far),now,.067);
   slot.src.mod(clamp(row.speed),clamp(row.load));
 }
 function tick(f,amount,narrating,interrupted=false){
   const now=ctx.currentTime;
   const switchScene=f.scene!==last;
   const jump=interrupted||f.progress<prev-.003||f.progress-prev>Math.max(.085,(now-stamp)*1.2);
   if(!switchScene&&!jump&&now-stamp<.016)return;
   if(switchScene||interrupted){
     for(const e of hits)e.player?.stop?.();
     present.clear()
   }
   const hero=f.mode==='order'&&f.job?.shot?.key==='hero';
   let running=(hero||f.playing)&&!f.modal&&!f.drag;
   const score=running&&amount>0?score11(hero?{...f,playing:true}:f):{voices:[],events:[],room:.20};
   const wide=f.mode==='production'||f.mode==='explore'||f.mode==='order'&&['floor','routing'].includes(f.job?.shot?.model)||f.chapter==='plant';
   const quiet=f.mode==='network'||f.mode==='order'&&[0,1,2,9].includes(f.job?.i)||f.mode==='cad'&&f.job?.step<6;
   const paused=f.modal?.34:running?1:.68;
   const mvt=Math.sin(now*.19);
   glide(master.gain,amount*1.16,now,.034);
   glide(duck.gain,narrating?.46:1,now,narrating?.045:.27);
   glide(wet.gain,.09+(score.room??.38)*.40,now,.16);
   if(amount>0){
     run({id:'HVAC',kind:'air',pan:-.5+.23*mvt,speed:.24+.04*mvt,load:.21,level:paused*(wide?.17:quiet?.062:.125),dull:true},f,now);
     run({id:'space',kind:'plant',pan:.5+.21*Math.cos(now*.109),speed:.37+.04*Math.sin(now*.32),load:.38,level:paused*(wide?.235:quiet?.05:.128),dull:true},f,now);
     for(const row of score.voices)run(row,f,now);
     if(wide&&running){
        const a=now*.44+.33*Math.sin(now*.67);
        const motion=.5+.5*Math.cos(a);
        run({id:'distant',kind:'truck',pan:.93*Math.sin(a),speed:.59-.19*Math.sin(a),load:.44,level:.108*motion*motion,dull:true},f,now);
        if(now>nextFar){
          nextFar=now+2.9+Math.random()*4.6;
          const kind=['metal','hiss','latch','release','clamp','brake','thump'][count++%7];
          one({kind,pan:count%2?.89:-.88,level:.047+Math.random()*.068,pitch:.78+Math.random()*.29},f)
        }
     }
     const active=new Set();let budget=3;
     for(const e of score.events){
       const hit=e.at==null?!present.has(e.id):e.at>(switchScene?-.001:prev)&&e.at<=f.progress;
       if(e.at==null)active.add(e.id);
       if(hit&&budget>0&&!interrupted&&(!jump||switchScene&&f.progress<.045)&&(!switchScene||f.progress<.09||e.at==null)){
          one(e,f);budget--
       }
     }
     present=active
   }
   for(const [key,a] of channels){
     if(a.stamp===now)continue;
     glide(a.send.gain,0,now,.041);
     if(now-a.last>.55){
        a.src.stop();a.lp.disconnect();a.pan?.disconnect();a.send.disconnect();channels.delete(key)
     }
   }
   for(const e of hits)if(e.until<=now){e.lp.disconnect();e.pan?.disconnect();hits.delete(e)}
   prev=f.progress;last=f.scene;stamp=now
 }
 return {tick,dispose(){engine.dispose();master.disconnect();room.disconnect();channels.clear();hits.clear()}}
}

