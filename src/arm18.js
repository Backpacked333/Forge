// The part in the repair demo: an arm from an old packaging machine. This file
// can draw it from any set of sizes, break it, and wear it down. The spec sheet
// it came with is plain text, and repair18.js reads it like any other.
//
// Millimeters. The big bore is at 0, 0. The arm runs along +X. Z is up.
import {BufferGeometry,Float32BufferAttribute,ShapeUtils,Vector2} from 'three';

export const sheet=`PART      PK-207  IDLER ARM
REV       B   1994-03-08
MATERIAL  ALUMINUM 6061-T6
FINISH    NONE

A   MAIN BORE        DIA 25.000   +0.021 / 0      THRU
B   PIVOT BORE       DIA 12.000   +0.018 / 0      THRU
C   BORE A TO B      120.00       +/- 0.05
D   PLATE THICKNESS  12.00        +/- 0.10
E   MAIN BOSS        DIA 38.00    +/- 0.20
F   MAIN BOSS TOP    28.00        +/- 0.10
G   PIVOT BOSS       DIA 26.00    +/- 0.20
H   PIVOT BOSS TOP   20.00        +/- 0.10
J   SPRING HOLE      DIA 6.00     +/- 0.10        THRU
K   BORE A TO J      46.00        +/- 0.10
L   STOP HOLE        DIA 5.00     +/- 0.10        THRU, TAP M6
M   BORE A TO L      62.00        +/- 0.10

NOTES
1   BREAK ALL SHARP EDGES 0.3
2   OUTLINE NOT TO SCALE. BLEND TO SUIT.`;

const TAU=Math.PI*2,P=(x,y)=>new Vector2(x,y);
const arc=(x,y,r,a,b,n)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return P(x+r*Math.cos(t),y+r*Math.sin(t))});
const ring=(x,r,n=72)=>arc(x,0,r,0,TAU*(n-1)/n,n-1);

// Sizes: bore, pivot, reach, plate, boss, bossTop, eye, eyeTop, spring, springAt,
// stop, stopAt from the paper. half, hub, end and blend are the outline.
function outline(s){
 const side=(R,r)=>{const y=s.half+r,x=Math.sqrt((R+r)**2-y*y);return {x,y,a:Math.atan2(y,x),r}};
 const h=side(s.hub,s.blend),e=side(s.end,s.blend*.75),E=s.reach-e.x;
 const top=[...arc(E,e.y,e.r,-e.a,-Math.PI/2,8),...arc(h.x,h.y,h.r,-Math.PI/2,-Math.PI+h.a,10)];
 return [...arc(s.reach,0,s.end,-Math.PI+e.a,Math.PI-e.a,54),...top,...arc(0,0,s.hub,h.a,TAU-h.a,72),...top.map(p=>P(p.x,-p.y)).reverse()].filter((p,i,a)=>p.distanceTo(a[(i+1)%a.length])>1e-6)
}
// The solid, as a list of triangles nine numbers long.
export function solid(s){
 const out=[],tri=(...p)=>{for(const [x,y,z] of p)out.push(x,y,z)},at=(p,z)=>[p.x,p.y,z];
 const wall=(l,lo,hi,s=1)=>l.forEach((p,i)=>{const q=l[(i+1)%l.length];s>0?tri(at(p,lo),at(q,lo),at(q,hi),at(p,lo),at(q,hi),at(p,hi)):tri(at(p,lo),at(q,hi),at(q,lo),at(p,lo),at(p,hi),at(q,hi))});
 const cap=(l,holes,z,up)=>{const h=holes.map(r=>[...r].reverse()),all=[l,...h].flat();for(const [i,j,k] of ShapeUtils.triangulateShape(l,h))up?tri(at(all[i],z),at(all[j],z),at(all[k],z)):tri(at(all[k],z),at(all[j],z),at(all[i],z))};
 const line=outline(s),A=ring(0,s.bore/2,192),B=ring(s.reach,s.pivot/2,144),bossA=ring(0,s.boss/2,192),bossB=ring(s.reach,s.eye/2),J=ring(s.springAt,s.spring/2,96),L=ring(s.stopAt,s.stop/2,96);
 wall(line,0,s.plate);cap(line,[A,B,J,L],0,false);cap(line,[bossA,bossB,J,L],s.plate,true);
 for(const [b,hole,top] of [[bossA,A,s.bossTop],[bossB,B,s.eyeTop]]){wall(b,s.plate,top);cap(b,[hole],top,true);wall(hole,0,top,-1)}
 for(const h of [J,L])wall(h,0,s.plate,-1);
 return new Float32Array(out)
}

// Distance to the surface of the arm, for lining up a scan with the paper.
// Negative inside. Good near the surface, which is all it is used for.
export function distance(s){
 const e={y:s.half+s.blend,R:s.hub+s.blend};e.x=Math.sqrt(e.R**2-e.y**2);
 const f={r:s.blend*.75};f.y=s.half+f.r;f.x=s.reach-Math.sqrt((s.end+f.r)**2-f.y**2);
 return (x,y,z)=>{
  const a=Math.hypot(x,y),b=Math.hypot(x-s.reach,y),w=Math.abs(y);
  let flat=Math.min(a-s.hub,b-s.end,Math.max(w-s.half,-x,x-s.reach));
  // The blends, where the arm meets each end.
  if(x>0&&x<e.x&&w<e.y&&x*e.y>w*e.x*.999-1e-9)flat=Math.min(flat,s.blend-Math.hypot(x-e.x,w-e.y));
  if(x<s.reach&&x>f.x&&w<f.y&&(s.reach-x)*f.y>w*(s.reach-f.x))flat=Math.min(flat,f.r-Math.hypot(x-f.x,w-f.y));
  const slab=(d,lo,hi)=>Math.max(d,lo-z,z-hi);
  const body=Math.min(slab(flat,0,s.plate),slab(a-s.boss/2,0,s.bossTop),slab(b-s.eye/2,0,s.eyeTop));
  return Math.max(body,s.bore/2-a,s.pivot/2-b,s.spring/2-Math.hypot(x-s.springAt,y),s.stop/2-Math.hypot(x-s.stopAt,y))
 }
}

// Where the metal tore: a rough face across the arm near x = at.
export const tear=at=>(y,z)=>at+2.6*Math.sin(y*.31+1.1)+1.5*Math.sin(y*.83+z*.45)+.9*Math.sin(z*1.13-y*.4)+.5*Math.sin(y*2.3+z*1.9);

// Keep the triangles on one side of the tear, and give the break a face.
export function snap(tris,s,at,side=1){
 const f=tear(at),out=[],g=p=>side*(f(p[1],p[2])-p[0]);
 function clip(a,b,c,deep){
  const l=Math.max(...[[a,b],[b,c],[c,a]].map(([p,q])=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))),near=Math.min(a[0],b[0],c[0])<at+6&&Math.max(a[0],b[0],c[0])>at-6;
  if(near&&l>1.4&&deep<14){
   // Halve the longest side, so the tear can follow the metal closely.
   const e=[[a,b,c],[b,c,a],[c,a,b]].sort((p,q)=>Math.hypot(...q[0].map((v,k)=>v-q[1][k]))-Math.hypot(...p[0].map((v,k)=>v-p[1][k])))[0],m=e[0].map((v,k)=>(v+e[1][k])/2);
   clip(e[0],m,e[2],deep+1);clip(m,e[1],e[2],deep+1);return
  }
  const pts=[a,b,c],d=pts.map(g),poly=[];
  for(let i=0;i<3;i++){const j=(i+1)%3;if(d[i]>=0)poly.push(pts[i]);if(d[i]>=0!==d[j]>=0){const t=d[i]/(d[i]-d[j]);poly.push(pts[i].map((v,k)=>v+(pts[j][k]-v)*t))}}
  for(let i=2;i<poly.length;i++)out.push(...poly[0],...poly[i-1],...poly[i])
 }
 for(let p=0;p<tris.length;p+=9)clip([...tris.subarray(p,p+3)],[...tris.subarray(p+3,p+6)],[...tris.subarray(p+6,p+9)],0);
 const start=out.length/9,ny=34,nz=16,q=(i,j)=>{const y=-s.half+2*s.half*i/ny,z=s.plate*j/nz;return [f(y,z),y,z]};
 for(let i=0;i<ny;i++)for(let j=0;j<nz;j++){const a=q(i,j),b=q(i+1,j),c=q(i+1,j+1),d=q(i,j+1);for(const t of side>0?[[a,b,c],[a,c,d]]:[[a,c,b],[a,d,c]])out.push(...t.flat())}
 return {tris:new Float32Array(out),torn:start}
}
// Years of load push a bore out of round, toward the pull.
export function wear(tris,s,amount){
 const out=tris.slice(),R=s.bore/2;
 for(let i=0;i<out.length;i+=3){const r=Math.hypot(out[i],out[i+1]);if(r<R*1.01){const c=Math.max(0,out[i]/r),k=1+amount*c*c/r;out[i]*=k;out[i+1]*=k}}
 return out
}
export function geometry(tris){
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(tris,3));g.computeVertexNormals();return g
}
