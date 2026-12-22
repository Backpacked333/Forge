import * as T from 'three';
import {V,M,B,mesh,box,cyl,combine,shade,plate,group} from './parts.js';
import {plantShell} from './field.js';
import {buildBank} from './banks.js';
import {buildRail,makeRailPallet,setPayload} from './rail.js';
import {buildPowder} from './powder.js';
import {buildFlex} from './flex.js';
import {buildHuman} from './human.js';
import {buildOutbound} from './outbound.js';
import {bays,byId,makeSchedule,recipes,tiles,transfer,titles,simTime} from './dispatch.js';
const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const ops={stock:buildOutbound,ship:buildOutbound,cnc:buildBank,laser:buildBank,metal:buildPowder,polymer:buildPowder,inspect:buildFlex,assembly:buildFlex,finish:buildFlex};
const cams={
 stock:[[2.52,3.47,6],[0,1.68,-.48]],ship:[[2.55,3.35,4.82],[0,1.08,-.34]],cnc:[[.76,2.03,1.68],[0,1.21,-.18]],
 laser:[[1.44,2.65,2.92],[0,1.06,-.28]],metal:[[.40,2.24,2.04],[-.35,1.2,.4]],polymer:[[1.51,2.77,5.29],[0,1.56,.5]],
 finish:[[1.64,2.66,3.02],[0,1.26,-.15]],inspect:[[1.16,2.31,2.68],[0,1.30,0]],assembly:[[1.43,2.49,3.14],[0,1.24,.16]]
};
const easeOut=x=>x*x*x*(10+x*(-15+x*6));
function payload(l){
    if(!l)return 'blank';
    let k=l.start.kind;
    if(k==='stock')return l.branch.includes('kit')?'kit':'blank';
    if(k==='assembly')return 'complete';
    if(k==='polymer')return 'polymer';
    if(k==='metal'||l.branch==='Flow body')return 'metal';
    if(k==='laser'||l.branch==='Sheet blank')return 'sheet';
    if(k==='cnc'||k==='inspect')return 'wrist';
    return 'blank'
 }
function positionOf(l,t){
 let p=l.path,u=clamp(t-l.at-transfer,0,p.length-1),i=Math.min(p.length-2,Math.floor(u)),f=u-i;
 // Slow across a right angle or end stop, keep speed on long tiled runs.
 let a=p[i],b=p[i+1],v=i>0?p[i-1]:a,w=i+2<p.length?p[i+2]:b;
 let incoming=(b.x-v.x)**2+(b.z-v.z)**2===4,outgoing=(w.x-a.x)**2+(w.z-a.z)**2===4;
 let k=f*f*(3-2*f)+(incoming?f*(f-1)*(f-1):0)+(outgoing?f*f*(f-1):0);
 return [mix(a.x,b.x,k),.22,mix(a.z,b.z,k)]
}
function activeEvent(list,t){return list.find(e=>t>=e.start&&t<e.end)}
function homeRail(list,t,x){
 let after=list.findIndex(e=>e.start>t);
 let a=list[after<0?list.length-1:after-1],b=list[after];
 if(!a&&!b)return 0;
 if(!a||!b)return (b||a).b.x-x;
 let d=Math.min(13,b.start-a.end);
 return mix(a.b.x,b.b.x,smooth(t,b.start-d,b.start))-x
}
export function createWorks(sc){
 sc.fog=new T.FogExp2(0x203038,.013);
 const hall=plantShell(sc),models=[],rails=[],bots=[],pallets=[],sites=[],reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const place=(o,x,y,z,yaw=0)=>{sc.add(o.root);o.root.position.set(x,y,z);o.root.rotation.y=yaw;return o};
 for(let b of bays){
   models.push(place(ops[b.kind](b.kind),b.x,.053,b.z));
   if(!(b.i%2))rails.push(place(buildRail(),b.x+3,0,b.z));
   const bot=(mode,x,z,yaw)=>bots.push({...place(buildHuman(),b.x+x,.051,b.z+z,yaw),b,mode});
   if(b.kind==='ship')bot('pack',1.65,1.24,Math.PI);
   if(b.kind==='inspect')bot('check',b.id==='Q2'?1.93:-1.93,1.66,b.id==='Q2'?-1.16:1.06);
   if(b.kind==='stock'){
     bot('service',-1.82,1.98,Math.PI);
     let stand=group();sc.add(stand);stand.position.set(b.x-1.82,.05,b.z+1.47);
     box(stand,M(0x19262c),0,.6,0,.11,1.18,.11);box(stand,M(0x1e2d31),0,1.28,0,.5,.34,.086,.025);
     box(stand,B(0x125366),0,1.28,.046,.454,.294,.008);for(let n=0;n<4;n++)box(stand,B(0x72e8cd),-.05,1.22+n*.039,.051,.22+.07*Math.sin(n),.012,.008)
   }
 }
 for(let i=0;i<26;i++){let p=makeRailPallet();sc.add(p);p.visible=false;pallets.push(p)}
 let ring=mesh(sc,new T.TorusGeometry(.607,.026,6,40),B(0x35ffda));ring.rotation.x=-1.571;
 const ghost=group();sc.add(ghost);
 const state={product:0,issue:'none',lots:1,optimized:true,plan:null,delay:null,tab:'floor',lens:'floor',focus:null,routes:true,scale:0,t:0,speed:1,playing:true,direct:false,leg:null,shot:null,cycle:false,follow:false,path:[],status:[],moving:[],guide:false,jobIndex:0,framed:false};
 let lastId='',camTime=0,camStart=null,camNow=null,flowTime=0;
 const S=state,cache=new Map();
 function plan(){
    function get(optimize){
       let k=[S.product,S.issue,S.lots,optimize].join('-');if(!cache.has(k))cache.set(k,makeSchedule({product:S.product,lots:S.lots,issue:S.issue,optimize}));
       return cache.get(k)
    }
    S.active=get(true);S.wait=S.issue==='machine'?get(false):S.active;
    S.plan=S.optimized?S.active:S.wait;
    S.job=S.plan.primary[S.jobIndex]||S.plan.primary[0];S.path=S.job.legs;
    let orig=S.plan.reference?.primary[0];
    if(S.issue==='machine'){
       let ev=orig.ops.find(o=>o.b===S.plan.closed);S.match=S.job.ops.find(o=>o.b.kind===ev.b.kind);
       S.highlight=S.job.legs.find(l=>l.dest===S.match.b)
    }else if(S.issue==='tile'){
       let old=orig.legs.find(l=>l.path.includes(S.plan.broken)&&l.at>=S.plan.downFrom);
       S.highlight=S.job.legs.find(l=>l.branch===old?.branch&&l.dest.kind===old?.dest.kind);
    }else S.highlight=null;
    S.highlight??=S.path.find(l=>l.dest.kind===['cnc','metal','laser'][S.product])||S.path[0];
    S.t=S.highlight.at+transfer+Math.min(3,S.highlight.path.length*.2);
    S.leg=S.highlight;S.focus=null;S.head=S.job.code;S.tab=S.lens='floor';S.shot=null;S.follow=false;S.cycle=false;S.playing=true;S.stage=-1
 }
 plan();
 const shotFor=(type,ev,leg)=>{
   if(type==='tiles'){
     let a=leg.at+transfer;return {type,leg,start:a,end:leg.input,rate:1.65}
   }
   if(type==='rail'){
     let start=ev?ev.start:leg.input;
     return {type,leg:leg||ev.leg,b:ev?.b||leg.dest,start,end:start+transfer,rate:1.42}
   }
   if(type==='robot')return {type,b:ev?.b||byId('D2'),start:ev?.start||280,end:(ev?.start||280)+26,rate:2};
   if(['campus','floor','flow','aisle'].includes(type))return {type,start:S.t,end:S.plan.end,rate:3.65};
   return {type,b:ev.b,event:ev,start:ev.start,end:ev.end,rate:Math.max(1.5,(ev.end-ev.start)/12)}
 };
 function pick(type,station){
    let q=S.job,ev=null,leg=S.leg||S.highlight;
    let a=S.plan.events.filter(e=>e.kind==='process'&&e.b.kind===type&&(!station||e.b===station));
    if(a.length)ev=a.filter(e=>e.job===q)[0]||a.reduce((e,n)=>Math.abs(n.start-S.t)<Math.abs(e.start-S.t)?n:e);
    if(type==='robot')ev=station?{b:station,start:S.t}:q.ops.find(e=>e.b.kind==='ship');
    if(type==='rail'){ev=q.events.find(e=>e.leg===leg&&e.kind==='in');if(!ev)leg=S.highlight}
    return shotFor(type,ev,leg)
 }
 function setupShot(a,isStory=false){
    S.shot=a;S.lens=a.type;S.focus=a.b||null;
    if(a.leg)S.leg=a.leg;
    if(!['floor','campus'].includes(a.type))S.t=a.start;
    S.cycle=!isStory&&a.type!=='floor'&&a.type!=='campus';S.playing=true;
    S.head=a.b?.id||S.job.code
 }
 function select(type,b=null){
    S.done=false;S.follow=false;S.stage=-1;S.tab=type;S.framed=false;
    if(['floor','campus','flow','aisle'].includes(type)){
       if(type==='aisle'){S.aisleStart=flowTime;S.lane=b?.lane??0;S.playing=true}
       if(type==='flow'){S.routes=true;S.playing=true}
       S.focus=null;S.lens=type;S.shot=null;S.cycle=false;
       if(S.t>=S.plan.end||S.t<S.plan.start)S.t=S.plan.start+12
    }else setupShot(pick(type,b));
 }
 // Media cuts follow actual reserved windows, including the slowest branch
 // at the assembly join. Time not sampled during a cut is excluded explicitly.
 function storyboard(){
    const j=S.job,steps=[],p=S.product,first=S.highlight;
    let legs=j.legs.filter(l=>l.branch===j.legs.find(k=>k.dest.kind===['cnc','metal','laser'][p])?.branch||l.branch==='Matched kit');
    let next=leg=>j.ops.find(e=>e.b===leg.dest&&e.start>=leg.finish);
    if(p===0){
      let print=j.ops.find(e=>e.b.kind==='polymer');let delivery=j.legs.find(l=>l.dest===print.b);
      steps.push(shotFor('polymer',print,delivery));
    }
    for(let [i,l] of legs.entries()){
      const a=next(l);
      if(!a)continue;
      if(i===0||l===first||a.b.kind==='ship'||a.b.kind==='inspect'){
        let out=j.events.find(e=>e.kind==='out'&&e.leg===l);
        if(!i)steps.push(shotFor('rail',out,l));
        steps.push(shotFor('tiles',null,l));
        if(i===0)steps.push(shotFor('rail',null,l))
      }
      if(a.b.kind==='assembly'){
         let part=j.legs.filter(o=>o.dest===a.b).sort((v,w)=>w.finish-v.finish)[0];
         if(part!==l)steps.push(shotFor('tiles',null,part));
      }
      steps.push(shotFor(a.b.kind,a,l))
    }
    steps.push(shotFor('robot',j.ops.find(o=>o.b.kind==='ship')));
    return steps
 }
 function follow(i=0){
   if(i===0||!S.sequence)S.sequence=storyboard();
   if(i>=S.sequence.length){select('floor');S.t=S.job.end;S.playing=false;S.done=true;return}
   S.done=false;S.stage=i;S.tab='follow';S.follow=true;
   let a={...S.sequence[i]};a.rate=(a.end-a.start)/6.8;
   setupShot(a,true)
 }
 function visit(op){
    select(op.b.kind,op.b);
    setupShot(shotFor(op.b.kind,op));
    S.leg=S.job.legs.find(l=>l.dest===op.b&&l.branch===op.branch)||S.highlight
 }
 function track(l){
    select('tiles');setupShot(shotFor('tiles',null,l))
 }
 function replan(o){
    Object.assign(S,{jobIndex:0,optimized:true,done:false,...o});plan()
 }
 function seek(p){
    select('floor');S.t=mix(S.plan.start,S.plan.end,clamp(p,0,1));S.playing=false
 }
 function toggle(){
    if(S.done||S.t>=S.plan.end&&S.tab==='floor'){S.t=S.plan.start;S.done=false}
    S.playing=!S.playing
 }
 function clock(dt){
    if(!S.playing)return;
    if(S.shot){
      S.t+=S.shot.rate*dt*S.speed;
      if(S.t>=S.shot.end){
        if(S.follow)follow(S.stage+1);
        else if(S.cycle)S.t=S.shot.start;
        else S.t=S.plan.start
      }
    }else{
      S.t+=dt*3.48*S.speed;
      if(S.t>=S.plan.end)S.t=S.plan.start;
    }
    flowTime+=dt*S.speed;
 }
 function machines(t,guide=false){
   let {plan,focus}=S;
   const phase=e=>(t-e.start)/(e.end-e.start);
   S.status=bays.map(b=>{
     let e=activeEvent(plan.machine[b.i],t),fault=b===plan.closed&&t>=plan.downFrom&&t<plan.downUntil;
     let moving=activeEvent(plan.rails[b.pair],t);
     let s={phase:e?phase(e):0,mode:fault?'fault':e?'running':moving?.b===b?'setup':'idle',cutaway:focus===b&&['cnc','metal','laser','inspect','finish','assembly','ship'].includes(S.lens),job:e?.job,product:e?.job.hero?S.product:0};
     models[b.i].update(flowTime+b.i*2.74,s);return s
   });
   rails.forEach((r,i)=>{
      let l=plan.rails[i],e=activeEvent(l,t),x=r.root.position.x;
      r.root.visible=!(focus?.pair===i&&!['rail','tiles'].includes(S.lens));
      r.update(flowTime,{x:e?e.b.x-x:homeRail(l,t,x),active:!!e,dir:e?.kind,phase:e?phase(e):0,load:true,payload:payload(e?.leg)})
   });
   for(let [i,h] of bots.entries()){
     h.update(flowTime+i*1.88,{mode:h.mode});
     h.root.visible=h.b!==focus||['robot','rail'].includes(S.lens)
   }
   S.moving=[];let pi=0;ring.visible=false;
   for(let l of plan.legs){
      if(t<l.at||t>=l.finish)continue;
      let pos;
      if(t>=l.at+transfer*.78&&t<l.input+transfer*.18){
         pos=positionOf(l,t);S.moving.push({leg:l,pos})
      }else if(t<l.at+transfer*.18)pos=[l.start.x,.95,l.start.z+1.98];
      else if(t>=l.input+.78*transfer)pos=[l.dest.x,.95,l.dest.z+1.98];
      if(!pos)continue;
      let o=pallets[pi++];if(o){o.visible=true;o.position.set(...pos);setPayload(o,payload(l))}
      if(l.job===S.job&&S.routes&&(l===S.leg||!ring.visible)){
        ring.visible=true;ring.position.set(pos[0],pos[1]+.065,pos[2])
      }
   }
   while(pi<pallets.length)pallets[pi++].visible=false;
   if(!S.shot)S.leg=S.path.find(l=>t>=l.at&&t<l.finish)||S.path.find(l=>t<l.at)||S.path.at(-1);
   S.numRunning=S.status.filter(s=>s.mode==='running').length;
   S.numJobs=plan.jobs.filter(j=>j.start<=t&&j.end>t).length;
 }
 function pose(w,h,guide,thumb){
    let aspect=w/h,phone=w<=680&&aspect<1,compact=aspect<1.2;
    let type=S.lens,b=S.focus,cam,target,dx=0,dy=phone?-.04:0,fov=39;
    let a=flowTime,v=S.t,move=reduced?0:Math.sin(a*.23),high=['floor','campus','flow'].includes(type);
    const offset=(vec)=>V(...vec).add(V(b.x,0,b.z));
    if(high){
       let campus=type==='campus',flow=type==='flow',angle=campus?.28:flow?0:-.285+.045*move;
       let d=campus?166:49.4;
       let rise=campus?.91:flow?1.516:.738;
       target=V(0,1.1,campus?1:1.75);fov=43;
       if(aspect<1.48)d*=Math.min(2.7,(phone?1.14:1.44)/aspect);
       if(phone){rise=.96;angle=-.18;dy=-.009;d*=1.075}
       if(flow){
          rise=1.522;angle=0;target.z=1.2;
          d=phone?Math.max(61,54/aspect):Math.max(57,77/aspect);
          dx=phone?0:.135;dy=phone?-.035:0
       }
       cam=V(Math.sin(angle)*Math.cos(rise),Math.sin(rise),Math.cos(angle)*Math.cos(rise)).multiplyScalar(d).add(target);
       if(thumb){cam.set(-12,22,37)}
    }else if(type==='aisle'){
       // A shoulder-height dolly on the clear side of the transfer corridor.
       let k=S.lane||0,travel=(1-Math.cos((flowTime-(S.aisleStart||0))*.102))*.5;
       let x=mix(-18.35,8.3,travel),z=k===1?-9:k===2?0:9;
       cam=V(x,1.64+.08*move,z+5.65);target=V(x+5.15,1.71,z+1.63);fov=59
    }else if(type==='tiles'){
       let pos=positionOf(S.leg,v);
       target=V(...pos);target.y=.43;
       // Stay inside the clear transport corridor as we pass between machines.
       let off=Math.min(...[-4.5,4.5,13.5].map(z=>Math.abs(z-pos[2])));
       let amount=smooth(off,.32,1.74);
       cam=target.clone().add(V(mix(1.24+.23*move,.22,amount),mix(2.9,2.62,amount),mix(1.21,1.83,amount)));
       fov=48
    }else if(type==='rail'){
       cam=offset([1.94+.47*move,2.56,6.29]);target=offset([phone?-.09:-.37,2.12,2.98]);fov=phone?59:56
    }else if(type==='robot'){
       // View the articulated packer over the outside shoulder of its bench.
       let bot=bots.find(h=>h.b===b);
       const at=bot.root.position;
       cam=at.clone().add((b.kind==='stock'?V(-2.12+.1*move,1.72,-.86):V(-1.62-.14*move,1.66,1.73)).applyAxisAngle(V(0,1,0),bot.root.rotation.y));target=at.clone().add(V(0,1.1,.235).applyAxisAngle(V(0,1,0),bot.root.rotation.y));fov=40;
    }else{
       let q=cams[type]||cams.cnc;
       cam=offset(q[0]);target=offset(q[1]);cam.x+=move*.13;cam.y+=.068*move;fov=42.5;
    }
    if(!high){
       if(!thumb){dx=phone?0:compact?.152:.135;dy=phone?-.064:-.014}
       if(type==='aisle'){dx=phone?0:.065;dy=phone?-.054:0}
       if(aspect<1.32)fov=2*Math.atan(Math.tan(fov*Math.PI/360)*Math.min(2.18,(phone?.85:1.32)/aspect))*180/Math.PI;
    }
    if(guide&&!thumb){
      dx=phone?0:.181;dy=phone?-.16:-.045;
      if(phone)fov=Math.min(107,fov+13);
      else if(high)fov=54
    }
    return {cam,target,dx,dy,fov}
 }
 let wasGuide=false,saved=null,savedTime=0;
 function restore(){
    if(!saved)return;
    Object.assign(S,saved);flowTime=savedTime;saved=null;lastId='';wasGuide=false
 }
 function render({camera,control,free,w,h,dt,guide,p,thumb,clean,reset}){
    let narrow=w<=680&&h>w;
    if(guide||thumb){
       if(!saved){saved={...S};savedTime=flowTime}
       let i=thumb?0:p<.22?0:p<.42?1:p<.61?2:p<.804?3:4;
       const start=[0,.22,.42,.61,.804],end=[.22,.42,.61,.804,1];
       let a=clamp((p-start[i])/(end[i]-start[i]),0,1);
       if(!wasGuide||i!==S.sceneIndex||thumb){
          if(!wasGuide){S.product=0;S.issue='none';S.lots=1;S.optimized=true;S.jobIndex=0;plan();S.routes=true}
          S.sceneIndex=i;select(['floor','tiles','rail','robot','campus'][i])
       }
       flowTime=p*36;
       if(S.shot)S.t=mix(S.shot.start,S.shot.end,a);else S.t=S.highlight.at+11+a*15;
       S.scale=i===4?smooth(a,0,.6):0;wasGuide=true
    }else{
       if(wasGuide)restore()
       let old=S.lens,step=S.stage;clock(dt);
       if(S.lens!==old||step!==S.stage){reset();free=false}
       S.scale=clamp(S.scale+(S.lens==='campus'?1:-1)*dt*.63,0,1)
    }
    S.flowTime=flowTime;machines(S.t,guide);
    let now=pose(w,h,guide,thumb);
    let {cam,target,dx,dy,fov}=now;
    if(clean){dx=0;dy=0}
    // The walkthrough's words cover the lower half of a phone.
    else if(S.raised&&w<=680&&h>w)dy-=.18;
    let id=S.lens+(S.lens==='aisle'?S.lane:'')+(S.focus?.id||'')+(S.follow?S.stage:'')+guide;
    if(id!==lastId&&!thumb){
       let campus=S.lens==='campus'||lastId.startsWith('campus');
       camStart=camNow;camTime=!camNow||reduced||guide&&!campus?1:0;lastId=id
    }
    if(free&&!thumb){
       control.update();cam=camera.position.clone();target=control.target.clone();camTime=1
    }else{
      if(!thumb&&camStart&&camTime<1){
        camTime=Math.min(1,camTime+dt*(S.lens==='campus'||camStart.campus?.55:S.follow?Math.max(1,S.speed*.86):1));
        let k=easeOut(camTime);let distance=camStart.target.distanceTo(target);
        let stageJump=distance>7&&!camStart.high&&!['floor','campus','flow'].includes(S.lens);
        cam.lerp(camStart.cam,1-k);target.lerp(camStart.target,1-k);
        if(stageJump)cam.y+=Math.min(11,distance*.54)*Math.sin(k*Math.PI);
        fov=mix(camStart.fov,fov,k);dx=mix(camStart.dx,dx,k);dy=mix(camStart.dy,dy,k)
      }
      camera.position.copy(cam);camera.lookAt(target);
      if(!thumb){
       let high=['floor','campus','flow'].includes(S.lens);
       control.target.copy(target);control.enableRotate=true;control.enablePan=high;control.screenSpacePanning=false;
       control.minPolarAngle=.035;control.maxPolarAngle=high?1.34:1.546;
       control.minDistance=high?6:.5;control.maxDistance=camTime<1||S.lens==='campus'?500:high?190:cam.distanceTo(target)*2.4;
       control.update()
      }
    }
    let dist=cam.distanceTo(target);
    camera.near=dist>12?.11:.012;camera.far=Math.max(128,dist*2.4);camera.fov=fov;
    let aspect=w/h;
    camera.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(!thumb){camNow={cam:cam.clone(),target:target.clone(),dx,dy,fov,high:dist>14,campus:S.lens==='campus'}}
    sc.fog.density=Math.min(.025,.38/dist);hall.update(S.t,camera,S.plan,S);S.settled=camTime>=.96;
    if(thumb&&saved)restore()
    return dist
 }
 return {S,render,choose(i){S.jobIndex=i;plan()},visit,track,select,follow,replan,toggle,seek,pick,resetMotion(){restore();camNow=null;lastId='';camStart=null},getEvent(){return activeEvent(S.job.ops,S.t)}}
}

