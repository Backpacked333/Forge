import {createSounds} from './sounds12.js';
import {score11} from './score11.js';

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const targets=new WeakMap();
function glide(param,value,time,delay=.058){
 if(!Number.isFinite(value)||Math.abs((targets.get(param)??-999)-value)<.0006)return;
 param.setTargetAtTime(value,time,delay);
 targets.set(param,value)
}
// A room response with early reflections off flat walls, then a diffuse tail.
// Each ear gets its own noise, so the tail surrounds the listener.
function space(ctx,seconds,decay,walls,seed){
 const rate=ctx.sampleRate,ir=ctx.createBuffer(2,Math.floor(rate*seconds),rate);
 let s=seed;
 const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2147483648-1);
 for(let i=0;i<2;i++){
    const ch=ir.getChannelData(i);
    let lo=0,mid=0;
    for(let k=0;k<ch.length;k++){
       const t=k/rate,white=random(),shine=.38*Math.exp(-t*1.7)+.04;
       mid+=shine*(white-mid);lo+=.08*(white-lo);
       ch[k]=t<walls*.7?0:(mid*.0075+lo*.017)*Math.exp(-t*decay)*Math.min(1,(t-walls*.7)*30)
    }
    for(const [t,a] of [[1,.3],[1.55,-.25],[2.9,.19],[4,.16],[5.6,-.12],[8.8,.085],[13.1,-.06]]){
       const at=Math.floor((t*walls*(i?1.13:1)+random()*.0015+.0015)*rate);
       if(at<ch.length)ch[at]+=a*(i?-1:1)*.9
    }
 }
 const c=ctx.createConvolver();c.normalize=false;c.buffer=ir;return c
}
// Bearing of a sound for the panner. pan runs from -1 to 1 across the view, and
// rear and high tell a headphone listener that it is behind or above them.
export function bearing12(pan,rear=false,high=0){
 const angle=clamp(pan,-1,1)*Math.PI/2;
 return [Math.sin(angle),clamp(high,-.7,.7),(rear?1:-1)*Math.max(.04,Math.cos(angle))]
}
export function createFloorAudio(ctx,dest) {
 const gain=(to,initial=1)=>{let g=ctx.createGain();g.gain.value=initial;if(to)g.connect(to);return g};
 const engine=createSounds(ctx),master=gain(dest,0),duck=gain(master);
 // Speech sits between one and four kilohertz. Lower the factory there while
 // the guide talks, and leave its weight and air in place.
 const dip=ctx.createBiquadFilter();dip.type='peaking';dip.frequency.value=2100;dip.Q.value=.62;dip.gain.value=0;
 dip.connect(duck);
 const main=gain(dip),wetHall=gain(dip,.2),wetLab=gain(dip,.2);
 const hall=space(ctx,2.5,2.5,.021,636),lab=space(ctx,.62,8.5,.007,9127);
 hall.connect(wetHall);lab.connect(wetLab);
 const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=5200;
 soft.connect(hall);soft.connect(lab);
 const channels=new Map(),hits=new Set();
 let last='',prev=0,stamp=-1,present=new Set(),nextFar=0,phones=false;
 engine.preload();
 function where(row,f){
   const pan=row.pan||0;
   if(!row.point||!f.spatial)return {pan,far:row.far||0,rear:!!row.rear,high:row.high||0};
   const r=f.spatial(row.point);
   if(!r||!Number.isFinite(r[0]+r[1]))return {pan,far:0,rear:false,high:0};
   return {pan:clamp(.9*r[0]+.1*pan,-1,1),far:clamp((r[1]-.48)*.68),rear:!!r[2],high:r[3]||0}
 }
 function place(o,p,now){
   const [x,y,z]=bearing12(p.pan,p.rear,p.high);
   if(o.pan.positionX){
     glide(o.pan.positionX,x,now,o.set?.05:.001);glide(o.pan.positionY,y,now,o.set?.05:.001);glide(o.pan.positionZ,z,now,o.set?.05:.001)
   }else o.pan.setPosition(x,y,z);
   o.set=true
 }
 function chain(){
   const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=12200;lp.Q.value=-2;
   const pan=ctx.createPanner(),send=gain(soft,.3);
   pan.panningModel=phones?'HRTF':'equalpower';pan.rolloffFactor=0;
   lp.connect(pan);pan.connect(main);lp.connect(send);
   return {lp,pan,send}
 }
 function drop(o){o.lp.disconnect();o.pan.disconnect();o.send.disconnect()}
 // Distance dulls a sound, lowers it, and leaves more of the room in it.
 const tone=(far,rear,dull)=>(dull?4200:14500)*(1-.8*far)*(rear?.72:1);
 function one(row,f){
   if(hits.size>32)return;
   const p=where(row,f),fx=chain();place(fx,p,ctx.currentTime);
   fx.lp.frequency.value=tone(p.far,p.rear,row.dull);fx.send.gain.value=.22+.9*p.far;
   const player=engine.hit(row.kind,fx.lp,row.level*(1-.62*p.far),row.pitch||1);
   hits.add({player,...fx,until:ctx.currentTime+5.6})
 }
 function run(row,f,stamp) {
   const key=row.kind+'.'+row.id;
   let slot=channels.get(key),now=ctx.currentTime;
   if(!slot){
     slot=chain();slot.level=gain(slot.lp,0);slot.src=engine.voice(row.kind,slot.level);channels.set(key,slot)
   }
   slot.stamp=stamp;slot.last=now;
   const p=where(row,f);
   place(slot,p,now);
   glide(slot.level.gain,row.level*(1-.58*p.far),now,row.slow?.3:.05);
   glide(slot.lp.frequency,tone(p.far,p.rear,row.dull),now,.067);
   glide(slot.send.gain,row.dry?.06:.16+.85*p.far,now,.1);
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
   const wide=f.mode==='production'||f.mode==='explore'||f.mode==='cell'||f.mode==='order'&&['floor','routing'].includes(f.job?.shot?.model)||f.chapter==='plant';
   const quiet=f.mode==='network'||f.mode==='order'&&[0,1,2,9].includes(f.job?.i)||f.mode==='cad'&&f.job?.step<6;
   const paused=f.modal?.34:running?1:.68;
   const mvt=Math.sin(now*.19),room=score.room??.38;
   glide(master.gain,amount*1.9,now,.034);
   glide(duck.gain,narrating?.5:1,now,narrating?.06:.34);
   glide(dip.gain,narrating?-8:0,now,narrating?.06:.34);
   glide(wetHall.gain,room>.4?.12+(room-.4)*.72:0,now,.2);
   glide(wetLab.gain,room>.4?.05:.10+room*.35,now,.2);
   if(amount>0){
     // Room tone from both sides and overhead. The two sides are different
     // recordings, so the space stays wide on any pair of speakers.
     const bed=wide?1:quiet?.72:.85;
     run({id:'above',kind:'air',pan:.12*mvt,high:.6,speed:.4+.1*mvt,load:.21,level:paused*bed*.075,dull:true,dry:true,slow:true},f,now);
     run({id:'left',kind:'plant',pan:-.95+.05*mvt,rear:true,speed:.45,load:.38,level:paused*bed*.19,dull:true,dry:true,slow:true},f,now);
     run({id:'right',kind:'far',pan:.95-.05*mvt,rear:true,speed:.45,load:.38,level:paused*bed*.19,dull:true,dry:true,slow:true},f,now);
     for(const row of score.voices)run(row,f,now);
     if(wide&&running){
        // A forklift passes in front, crosses, and returns behind the listener.
        const a=now*.31+.33*Math.sin(now*.47),near=.5+.5*Math.cos(a*2);
        run({id:'distant',kind:'truck',pan:.98*Math.sin(a),rear:Math.cos(a)<0,far:.35+.4*(1-near),speed:.45-.2*Math.sin(a),load:.44,level:.05+.09*near},f,now);
     }
     // Work goes on elsewhere in the building in every scene. A design room
     // hears less of it, and hears it through the wall.
     if(running&&f.mode!=='network'){
        const beyond=wide?1:quiet?.5:.65;
        if(now>nextFar){
          nextFar=now+(1.7+Math.random()*3.9)/beyond;
          const kind=['far','hiss','far','release','clamp','far','brake','thump'][Math.floor(Math.random()*8)];
          one({kind,pan:Math.random()*1.96-.98,rear:Math.random()<.5,high:Math.random()*.4,far:(wide?.45:.7)+Math.random()*(wide?.45:.28),level:(.1+Math.random()*.17)*(wide?1:.4+beyond),pitch:.8+Math.random()*.3},f)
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
     glide(a.level.gain,0,now,.07);
     if(now-a.last>.7){
        a.src.stop();drop(a);a.level.disconnect();channels.delete(key)
     }
   }
   for(const e of hits)if(e.until<=now){drop(e);hits.delete(e)}
   prev=f.progress;last=f.scene;stamp=now
 }
 return {tick,
   // Binaural placement for headphones. On speakers it would only smear.
   headphones(on){phones=on;for(const o of [...channels.values(),...hits])o.pan.panningModel=on?'HRTF':'equalpower'},
   get loaded(){return engine.loaded},get voices(){return channels.size},
   dispose(){engine.dispose();master.disconnect();channels.clear();hits.clear()}}
}
