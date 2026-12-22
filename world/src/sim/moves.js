// What the robot does on every trip of the night, second by second: which joints,
// where on the rail, which fingers are open, what it holds. Nothing here draws.
import {inverse,forward,poseOf,wristFor,turn,ease,mix,along,driveTime,least,lamp,link} from './arm.js';
const T=Math.PI;
// Where things stand in the cell, in metres: x along the rail, y towards the mills.
export const place={mills:[1,-2.1,-5.2],my:1.55,pz:1.10,vise:.115,car:link.base,
 slot:id=>{const k=id-1,r=5-Math.floor(k/9)%6;return [3.59+(k%9)*.17,1.10,.6385+r*.2]},
 seat:n=>[2.772+(n%5)*.164,-1.295+Math.floor(n/5)*.092,.805+Math.floor(n/5)*.046],
 gauge:[2.74,1.20,.977],red:[4.22,-1.13,.76],cart:n=>[4.86+(n%4)*.125,-1.13+(n%2?.05:-.05),.72],tray:[.27,.245,.156]};
export const seconds={door:3,blast:9,out:15.2,turned:26.2,seated:29,loaded:37,checked:40,clamped:42,shut:45,all:48};
const flat=(yaw=0,roll=0,dip=0)=>poseOf.ahead(yaw,roll,dip),down=(yaw=0)=>poseOf.down(yaw);
// Joints that put a hand's middle at a point of the cell, with the carriage at x.
export function reachFor(p,R,hand,x,now){const w=wristFor([p[0]-x,p[1],p[2]-link.base],R,hand);return inverse(w,R,now)}
// The arm as it stands when it has nothing to do, lamp down on the floor ahead.
export const rest=[-.95,-.32,.42,.12,.98,0],carry=[-.62,-.42,.30,0,1.28,0];
// The whole night's trips as a list of keys: {t, x, q, a, b}. a and b are how far
// each hand is open, 0 to 1. line means the hand moves in a straight line there.
export function plan(run){
 let x=2.4,q=rest.slice(),seat=1,other=0;const trips=[];
 for(const k of run.tasks){
  const keys=[],drives=[],mx=place.mills[k.mill],part=k.out?run.parts[k.out-1]:null,S=60;let a=1,b=1,bad=0;
  const key=(t,to={})=>{if(to.q)q=to.q;if(to.a!=null)a=to.a;if(to.b!=null)b=to.b;const l=keys.at(-1);if(l&&l.t===t&&!to.line&&to.a==null&&to.b==null&&l.q.every((v,i)=>v===q[i]))return;keys.push({t,x,q:q.slice(),a,b,line:to.line||null})};
  // Go with the hand to p. n is how long it takes, in seconds.
  const go=(t,p,R,hand,o={})=>{const s=reachFor(p,R,hand,x,q);if(!s.ok){bad++;if(globalThis.WHY)console.log('far',p.map(v=>+v.toFixed(3)),hand,x.toFixed(2),s.q.map(v=>+v.toFixed(2)))}key(t,{q:s.q,line:o.line?{p,R,hand}:null,...o.to});return s};
  const ride=(t0,t1,to)=>{if(Math.abs(to-x)>1e-6)drives.push({t0,t1,a:x,b:to});x=to};
  key(k.start);
  if(k.load){
   const p=place.slot(k.load),px=Math.min(5.4,p[0]),near=[p[0],p[1]-.24,p[2]+.012],t0=Math.max(k.pick,k.start+driveNeed(x,px),k.start+least(q,reachFor(near,down(),"side",px,q).q)*1.05/60);
   ride(k.start,t0,px);const R=down();go(t0,near,R,'side');const d=(k.picked-t0);
   go(t0+d*.32,[p[0],p[1],p[2]],R,'side',{line:1});key(t0+d*.42,{a:0});go(t0+d*.52,[p[0],p[1],p[2]+.012],R,'side',{line:1});go(k.picked,near,R,'side',{line:1})
  }else key(k.picked);
  // Along the rail, tucked, then square to the doors.
  const T0=keys.at(-1).t,room=k.ts-(k.halt?k.halt.mins:0)-T0,run1=Math.min(room,Math.max(driveNeed(x,mx),.12)),from=x;
  const sit=(which,y,up=0)=>[mx+(which===2?1:-1)*place.vise,y,place.pz+.0145+up],F=flat(),D=down();
  const tuck=x<=mx+.01&&x>=mx-.01?null:carry;if(tuck)key(T0+run1*.5,{q:[from>mx?1.05:-1.05,...tuck.slice(1)]});ride(T0,T0+run1,mx);
  const s=seconds,at=n=>k.ts+n/S;
  if(k.out){
   go(T0+run1,sit(2,.72,.03),F,'flat');key(at(s.door+3.4));
   // The finished part comes out and waits on the carriage.
   go(at(8.6),sit(2,place.my),F,'flat',{line:1});key(at(9.1),{b:0});go(at(9.6),sit(2,place.my,.035),F,'flat',{line:1});go(at(11.2),sit(2,.70,.05),F,'flat',{line:1});
   const tr=[mx+place.tray[0],place.tray[1],place.car+place.tray[2]],up=[tr[0],tr[1]+.03,tr[2]+.17];
   if(k.load){
    go(at(13.3),up,D,'flat');go(at(14.3),tr,D,'flat',{line:1});key(at(14.7),{b:1});go(at(s.out+.3),[tr[0],tr[1],tr[2]+.12],D,'flat',{line:1});
    // The half-made part leaves the first vise, rolls over, and goes into the second.
    go(at(17),sit(1,.72,0),F,'flat');go(at(18.4),sit(1,place.my),F,'flat',{line:1});key(at(18.8),{b:0});go(at(19.2),sit(1,place.my,.035),F,'flat',{line:1});go(at(20.5),sit(1,.70,.05),F,'flat',{line:1});
    const U=flat(0,T);go(at(22.2),sit(2,.72,.035),U,'flat');go(at(24),sit(2,place.my,.035),U,'flat',{line:1});go(at(24.6),sit(2,place.my),U,'flat',{line:1});
    let e=0;if(k.chip){ // Air leaks out from under it: lift, blow, set it down again.
     e=k.chip.again*S;key(at(29),{b:0});go(at(30.2),sit(2,place.my,.075),U,'flat',{line:1});key(at(60),{});go(at(62),sit(2,place.my),U,'flat',{line:1});key(at(66))}
    key(at(25+e),{b:1});go(at(s.turned+e),sit(2,.72,0),U,'flat',{line:1});
    // The new block goes into the first vise.
    go(at(s.seated+1.4+e),sit(1,.74,.02),D,'side');go(at(33+e),sit(1,place.my,.012),D,'side',{line:1});go(at(33.6+e),sit(1,place.my),D,'side',{line:1});key(at(34.1+e),{a:1});go(at(36+e),sit(1,.74,.0),D,'side',{line:1});
    // Pick the finished part up again while the jaws close.
    go(at(39.4+e),up,D,'flat');go(at(40.4+e),tr,D,'flat',{line:1});key(at(40.9+e),{b:0});go(at(41.9+e),up,D,'flat',{line:1});key(at(s.all+e-.2),{q:[1.15,...carry.slice(1)]})
   }else key(k.swapped,{q:[1.15,...carry.slice(1)]})
  }else{ // Only a block to put in.
   go(T0+run1,sit(1,.74,.02),D,'side');key(at(5));go(at(8),sit(1,place.my,.012),D,'side',{line:1});go(at(9),sit(1,place.my),D,'side',{line:1});key(at(9.6),{a:1});go(at(12),sit(1,.74,0),D,'side',{line:1});key(at(16),{q:rest});key(k.swapped)
  }
  if(k.halt){k.wait=keys.filter(q=>q.t<k.halt.at).length}
  if(k.out){
   const g=place.gauge,G=flat(),t0=k.gauge,d=k.measured-k.gauge,r=driveNeed(x,g[0]),from=x;key(k.swapped);const n0=Math.max(t0,k.swapped+r);
   if(Math.abs(x-g[0])>1)key((k.swapped+n0)/2,{q:[from<g[0]?-1.05:1.05,...carry.slice(1)]});ride(k.swapped,n0,g[0]);
   go(n0,[g[0],.76,g[2]+.05],G,'flat');const t1=keys.at(-1).t,u=v=>t1+(k.measured-t1)*v;
   go(u(.10),[g[0],g[1],g[2]+.03],G,'flat',{line:1});go(u(.14),[g[0],g[1],g[2]],G,'flat',{line:1});key(u(.17),{b:1});go(u(.24),[g[0],.72,g[2]+.02],G,'flat',{line:1});key(u(.78));
   go(u(.86),[g[0],g[1],g[2]],G,'flat',{line:1});key(u(.89),{b:0});go(u(.92),[g[0],g[1],g[2]+.03],G,'flat',{line:1});go(u(1),[g[0],.72,g[2]+.06],G,'flat',{line:1});
   // Good mounts stand up in the wooden stand; other people's parts go in the cart.
   const to=!part.ok?place.red:part.mount?place.seat(seat++):place.cart(other++),px=Math.min(5.3,to[0]),m=k.measured,w=(k.end-m);part.seat=to;
   const Y=down(q[0]>0?T:-T),turnBy=q[0]>0?T:-T;ride(m,m+w*.42,px);const over=[to[0],to[1]+(part.mount?.0:.02),to[2]+(part.ok&&!part.mount?.20:.16)];
   key(m+w*.30,{q:[turnBy*.55,...carry.slice(1)]});go(m+w*.55,over,Y,'flat');go(m+w*.72,to,Y,'flat',{line:1});key(m+w*.76,{b:1});go(m+w*.88,over,Y,'flat',{line:1});
   key(k.end,{q:[turnBy*.5,...rest.slice(1)]})
  }
  // Unwind so that the next trip starts from the short way round.
  for(let i=1;i<keys.length;i++)if(keys[i].t<keys[i-1].t)keys[i].t=keys[i-1].t;
  const laid=k.out?keys.find(q=>q.t>k.measured&&q.b===1)?.t??k.end:null;
  trips.push({task:k,keys,laid,picked:k.load?keys.find(q=>q.a===0)?.t:null,drives,x0:drives[0]?.a??x,bad})
 }
 return trips
}
const driveNeed=(a,b)=>driveTime(a-b)*1.04/60;
// The arm at working minute t.
export function armAt(run,trips,t){
 let k=null;for(const q of trips){if(q.task.start>t)break;k=q}
 if(!k)return {x:trips[0].x0,q:trips[0].keys[0].q,a:1,b:1,trip:null};
 const h=k.task.halt;if(h&&t>h.at)t=t<h.at+h.mins?h.at:t<k.task.ts?t-h.mins:t;
 const K=k.keys;let i=0,x=k.x0;for(const d of k.drives)if(t>=d.t0)x=d.a+(d.b-d.a)*along(d.b-d.a,(t-d.t0)*60,(d.t1-d.t0)*60);
 while(i<K.length-1&&K[i+1].t<=t)i++;const a=K[i],b=K[i+1];
 if(!b)return {x,q:a.q,a:a.a,b:a.b,trip:t<k.task.end?k:null};
 const u=b.t>a.t?(t-a.t)/(b.t-a.t):1,e=ease(u);let q;
 if(b.line){const f=forward(a.q),to=wristFor([b.line.p[0]-x,b.line.p[1],b.line.p[2]-link.base],b.line.R,b.line.hand),p=f.at.map((v,n)=>v+(to[n]-v)*e);q=inverse(p,b.line.R,a.q).q}else q=mix(a.q,b.q,e);
 return {x,q,a:a.a+(b.a-a.a)*e,b:a.b+(b.b-a.b)*e,trip:k,key:i}
}
// The wrist lamp's place in the cell, which is what draws the thread of light.
export function lampAt(s){const f=forward(s.q),o=turn(f.R,lamp);return [s.x+f.at[0]+o[0],f.at[1]+o[1],f.at[2]+o[2]+link.base]}
export function thread(run,trip,n=90){const k=trip.task,out=[];const a=k.start,b=k.end;for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;out.push([...lampAt(armAt(run,[trip],t)),t])}return out}

// What is where at working minute t: in the robot's hands, on its tray, in the jaws.
// Each mill has a block being cut from the top in vise 1 and the one before it,
// turned over, in vise 2. The day shift left one ready in each.
export function holds(run,trips,t){
 const o={a:null,b:null,tray:null,gauge:null,mills:place.mills.map(()=>({one:null,two:'half',door:0,run:0,leak:0,air:0,jaw1:0,jaw2:0}))};
 for(const p of trips){const k=p.task;if(k.start>t)break;const h=k.halt;let w=t;if(h&&t>h.at)w=t<h.at+h.mins?h.at:t<k.ts?t-h.mins:t;const m=o.mills[k.mill],s=(t-k.ts)*60,e=k.chip?k.chip.again*60:0,dropped=h&&t>=h.at;
  const picked=p.picked;
  if(k.load&&w>=picked&&!(dropped&&t<h.at+h.mins*.5)&&s<(k.out?34+e:9.5))o.a={id:k.load};
  if(s<0)continue;
  if(k.out){
   if(k.load){
    if(s>=9&&s<14.6)o.b={id:k.out,done:1};if(s>=14.6&&s<40.8+e)o.tray={id:k.out,done:1};if(s>=18.7&&s<24.9+e)o.b={half:1};if(s>=40.8+e)o.b={id:k.out,done:1};
    m.two=s<9?'done':s<24.6?null:'half';if(k.chip&&s>29.6&&s<61)m.two=null;m.one=s<18.7?'cut':s<34+e?null:'block';
    m.leak=k.chip&&s>25.5&&s<29.8?1:0;m.air=(s>3&&s<8)||(k.chip&&s>31&&s<59&&Math.floor(s*1.2)%2===0)?1:0;m.jaw2=s>8.9&&s<26+e?1:0;m.jaw1=s>18.6&&s<s0(38)+e?1:0
   }else{if(s>=9)o.b={id:k.out,done:1};m.two=s<9?'done':null}
   const g=p.keys.filter(q=>q.t>=k.gauge&&q.t<=k.measured),put=g.find(q=>q.b===1)?.t,back=put&&g.find(q=>q.t>put&&q.b===0)?.t;if(t>=put&&t<back){o.gauge={id:k.out};o.b=null}
   if(t>=p.laid)o.b=null
  }else{m.one=s<9.5?null:'block'}
  const len=(k.swapped-k.ts)*60,n=k.out&&k.load?len-3:len-4;m.door=clampDoor(s,n);if(s<0)m.door=0
 }
 return o
}
const s0=v=>v,clampDoor=(s,n)=>{const o=(s-.8)/1.1,c=(n-s)/1.1;return ease(Math.max(0,Math.min(1,Math.min(o,c))))};
