// The things a machinist looks for before quoting: inside corners a round
// cutter can't make, slots too narrow for their depth, and walls thin enough to
// bend. It measures them on the triangles, by looking along straight lines.
//
// Points are in the drawing's own X, Y and Z, in millimeters from the center.
import {drawing,dot,cross,unit} from './reach17.js';

// Our rules of thumb. The page calls them that.
export const rules={reach:4,far:8,slot:4,wall:.8,tall:10};
const add=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k,p[2]+d[2]*k],minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const DEG=Math.PI/180;

// Find the first triangle along a line. Triangles are filed in a grid of boxes.
function caster(xyz){
 const n=xyz.length/9,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<xyz.length;i++){lo[i%3]=Math.min(lo[i%3],xyz[i]);hi[i%3]=Math.max(hi[i%3],xyz[i])}
 const wide=lo.map((v,k)=>hi[k]-v),pad=Math.max(...wide)*1e-4;for(let k=0;k<3;k++){lo[k]-=pad;hi[k]+=pad;wide[k]=hi[k]-lo[k]}
 const box=Math.max(Math.cbrt(wide[0]*wide[1]*wide[2]/Math.min(3e5,Math.max(500,n*2))),Math.max(...wide)/120),N=wide.map(w=>Math.max(1,Math.ceil(w/box)));
 const size=wide.map((w,k)=>w/N[k]),half=Math.hypot(...size)/2,start=new Uint32Array(N[0]*N[1]*N[2]+1);
 function each(use){
  for(let f=0,p=0;f<n;f++,p+=9){
   const from=[],to=[];for(let k=0;k<3;k++){const a=xyz[p+k],b=xyz[p+3+k],c=xyz[p+6+k];from[k]=Math.max(0,Math.floor((Math.min(a,b,c)-lo[k])/size[k]-1e-4));to[k]=Math.min(N[k]-1,Math.floor((Math.max(a,b,c)-lo[k])/size[k]+1e-4))}
   const A=[xyz[p],xyz[p+1],xyz[p+2]],c=cross(minus([xyz[p+3],xyz[p+4],xyz[p+5]],A),minus([xyz[p+6],xyz[p+7],xyz[p+8]],A)),l=Math.hypot(...c);if(!l)continue;
   for(let z=from[2];z<=to[2];z++)for(let y=from[1];y<=to[1];y++)for(let x=from[0];x<=to[0];x++){
    const off=((lo[0]+(x+.5)*size[0]-A[0])*c[0]+(lo[1]+(y+.5)*size[1]-A[1])*c[1]+(lo[2]+(z+.5)*size[2]-A[2])*c[2])/l;
    if(Math.abs(off)<=half*1.001)use((z*N[1]+y)*N[0]+x,f)
   }
  }
 }
 each(i=>start[i+1]++);for(let i=1;i<start.length;i++)start[i]+=start[i-1];
 const file=new Uint32Array(start.at(-1)),fill=start.slice();each((i,f)=>{file[fill[i]++]=f});
 const seen=new Uint32Array(n),cell=[0,0,0],next=[0,0,0],step=[0,0,0],by=[0,0,0];let turn=0;
 // The distance to the first surface, or Infinity. `hit` is the triangle.
 function cast(o,d){
  cast.hit=-1;let t=0,far=Infinity;
  for(let k=0;k<3;k++){
   if(Math.abs(d[k])<1e-12){if(o[k]<lo[k]||o[k]>hi[k])return Infinity;continue}
   const a=(lo[k]-o[k])/d[k],b=(hi[k]-o[k])/d[k];t=Math.max(t,Math.min(a,b));far=Math.min(far,Math.max(a,b))
  }
  if(t>far)return Infinity;
  for(let k=0;k<3;k++){
   cell[k]=Math.min(N[k]-1,Math.max(0,Math.floor((o[k]+d[k]*t-lo[k])/size[k])));step[k]=d[k]>0?1:-1;
   if(Math.abs(d[k])<1e-12){next[k]=by[k]=Infinity;continue}
   by[k]=size[k]/Math.abs(d[k]);next[k]=(lo[k]+(cell[k]+(d[k]>0?1:0))*size[k]-o[k])/d[k]
  }
  turn++;let best=Infinity;
  for(;;){
   const i=(cell[2]*N[1]+cell[1])*N[0]+cell[0];
   for(let j=start[i];j<start[i+1];j++){
    const f=file[j];if(seen[f]===turn)continue;seen[f]=turn;
    const p=9*f,ax=xyz[p],ay=xyz[p+1],az=xyz[p+2],ux=xyz[p+3]-ax,uy=xyz[p+4]-ay,uz=xyz[p+5]-az,vx=xyz[p+6]-ax,vy=xyz[p+7]-ay,vz=xyz[p+8]-az;
    const hx=d[1]*vz-d[2]*vy,hy=d[2]*vx-d[0]*vz,hz=d[0]*vy-d[1]*vx,det=ux*hx+uy*hy+uz*hz;if(Math.abs(det)<1e-12)continue;
    const sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,a=(sx*hx+sy*hy+sz*hz)/det;if(a<-1e-5||a>1.00001)continue;
    const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,b=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(b<-1e-5||a+b>1.00001)continue;
    const at=(vx*qx+vy*qy+vz*qz)/det;if(at>1e-7&&at<best){best=at;cast.hit=f}
   }
   const k=next[0]<next[1]?next[0]<next[2]?0:2:next[1]<next[2]?1:2;
   if(best<=next[k])return best;
   cell[k]+=step[k];if(cell[k]<0||cell[k]>=N[k])return best;next[k]+=by[k]
  }
 }
 return cast
}

function groups(n){
 const up=Int32Array.from({length:n},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 return {find,join(a,b){up[find(a)]=find(b)}}
}

// Every edge where the surface folds inward, between two flat facets.
function folds({xyz,flip,extent}){
 const n=xyz.length/9,ids=new Map(),id=new Uint32Array(n*3),face=new Float32Array(n*3),Q=2e5/extent;
 for(let i=0;i<n*3;i++){const k=(Math.round(xyz[3*i]*Q)+3e5)*3.6e11+(Math.round(xyz[3*i+1]*Q)+3e5)*6e5+Math.round(xyz[3*i+2]*Q)+3e5;let v=ids.get(k);if(v===undefined)ids.set(k,v=ids.size);id[i]=v}
 const at=i=>[xyz[3*i],xyz[3*i+1],xyz[3*i+2]],normal=f=>[face[3*f],face[3*f+1],face[3*f+2]];
 for(let f=0;f<n;f++){const A=at(3*f),c=cross(minus(at(3*f+1),A),minus(at(3*f+2),A)),l=Math.hypot(...c);if(l>1e-10)face.set(c.map(v=>v*flip/l),3*f)}
 const flat=groups(n),half=new Map(),edges=[],V=ids.size;
 for(let f=0;f<n;f++){if(!face[3*f]&&!face[3*f+1]&&!face[3*f+2])continue;for(let j=0;j<3;j++){
  const a=3*f+j,b=3*f+(j+1)%3,key=Math.min(id[a],id[b])*V+Math.max(id[a],id[b]),o=half.get(key);
  if(o===undefined){half.set(key,a);continue}
  half.delete(key);const g=Math.floor(o/3),p=normal(f),q=normal(g),turn=Math.acos(Math.max(-1,Math.min(1,dot(p,q))));
  if(turn<.4*DEG){flat.join(f,g);continue}
  // Folded inward when the far corner of one stands in front of the other.
  if(turn<1.5*DEG||dot(minus(at(3*f+(j+2)%3),at(3*g)),q)<=0)continue;
  const A=at(a),B=at(b),long=Math.hypot(...minus(B,A));if(long>extent*1e-5)edges.push({f,g,A,B,long,turn,u:unit(minus(B,A)),p,q})
 }}
 // Pieces of one straight fold count once.
 const folded=new Map();
 for(const e of edges){
  e.a=flat.find(e.f);e.b=flat.find(e.g);const key=Math.min(e.a,e.b)*n+Math.max(e.a,e.b),o=folded.get(key);
  if(!o)folded.set(key,{...e,all:e.long,parts:[e]});else{o.all+=e.long;o.parts.push(e);if(e.long>o.long)Object.assign(o,{A:e.A,B:e.B,u:e.u,long:e.long})}
 }
 return {list:[...folded.values()],normal,flat}
}

// Rounded inside corners and round holes arrive as a row of narrow flat strips.
function rounds(list,normal){
 const by=new Map(),strips=new Map();
 for(const e of list)if(e.turn<50*DEG)for(const f of [e.a,e.b]){let l=by.get(f);if(!l)by.set(f,l=[]);l.push(e)}
 for(const [f,l] of by){
  l.sort((a,b)=>b.long-a.long);const e=l[0],o=l.find(o=>o!==e&&Math.abs(dot(o.u,e.u))>.9995&&Math.hypot(...cross(minus(o.A,e.A),e.u))>1e-3);
  if(o)strips.set(f,{f,ends:[e,o],wide:Math.hypot(...cross(minus(o.A,e.A),e.u)),u:e.u,long:Math.min(e.all,o.all)})
 }
 const used=new Set(),rows=[];
 for(const s of strips.values()){
  if(used.has(s))continue;
  const row=[],folds=new Set(),todo=[s];used.add(s);
  while(todo.length){
   const c=todo.pop();row.push(c);
   for(const e of c.ends){folds.add(e);const o=strips.get(e.a===c.f?e.b:e.a);if(o&&!used.has(o)&&o.ends.includes(e)&&Math.max(o.wide,c.wide)<2.2*Math.min(o.wide,c.wide)){used.add(o);todo.push(o)}}
  }
  const turn=[...folds].reduce((a,e)=>a+e.turn,0),r=row.reduce((a,c)=>a+c.wide,0)/row.length/(2*Math.sin(Math.min(Math.PI,turn/row.length)/2));
  rows.push({row,turn,r,u:s.u,long:Math.max(...row.map(c=>c.long)),full:turn>330*DEG,normals:row.map(c=>normal(c.f))})
 }
 return {rows,strips}
}

export function check(model,reach,shape=drawing(model)){
 const {xyz,extent,pts,total}=shape,cast=caster(xyz),eps=extent*4e-4,open=(p,d)=>cast(p,d)===Infinity;
 const {list,normal,flat}=folds(shape),{rows,strips}=rounds(list,normal);

 // How far down a tool has to go along t: from the rim to the floor, or to the
 // middle when it can come from both ends. Null when that way is shut.
 function depth(out,ins,t){
  for(const p of out)if(!open(p,t))return null;
  const back=t.map(v=>-v),rim=Math.min(...ins.map(p=>cast(p,t))),floor=Math.min(...out.map(p=>cast(p,back)));
  if(rim===Infinity)return null;
  if(floor<Infinity)return {deep:rim+floor,through:false};
  const low=Math.min(...ins.map(p=>cast(p,back)));
  return low===Infinity?null:{deep:(rim+low)/2,through:true}
 }
 const best=(out,ins,ways)=>ways.reduce((b,t)=>{const v=depth(out,ins,t);return v&&(!b||v.deep<b.deep)?v:b},null);
 const both=u=>[u,u.map(v=>-v)],middle=e=>e.A.map((v,k)=>(v+e.B[k])/2);

 // Sharp inside corners. The flat end of a cutter makes a sharp fold when it
 // can stand on either face, so those pass. The rest would come out round.
 const sharp=[],hidden=e=>reach.faces[e.f]===4||reach.faces[e.g]===4;
 for(const e of list){
  if(e.turn<35*DEG||e.turn<50*DEG&&(strips.has(e.a)||strips.has(e.b))||e.all<Math.max(.4,extent*.008)||hidden(e))continue;
  const mid=middle(e),lean=unit(add(e.p,e.q,1)),p=add(mid,lean,eps);
  if(open(p,e.p)||open(p,e.q))continue;
  const d=best([p],[add(mid,lean,-eps)],both(e.u));
  if(d)sharp.push({deep:d.deep,lines:e.parts.map(o=>[o.A,o.B])})
 }
 // Rounded ones. The radius caps the width of the cutter, unless it can come
 // in along the curve and cut it with its own rounded end.
 const tight=[];
 for(const c of rows){
  if(c.full||c.turn<50*DEG||c.long<extent*.004||c.r>extent/4)continue;
  const s=c.row[c.row.length>>1],e=s.ends[0],o=s.ends[1],m=middle(e),along=dot(minus(m,o.A),c.u),mid=m.map((v,k)=>(v+o.A[k]+c.u[k]*along)/2),n=normal(s.f),p=add(mid,n,eps);
  if(c.row.some(q=>reach.faces[q.f]===4)||[...c.normals,...s.ends.flatMap(e=>[e.p,e.q])].some(d=>open(p,d)))continue;
  const d=best([p],[add(mid,n,-eps)],both(c.u));
  if(d)tight.push({r:c.r,deep:d.deep,ratio:d.deep/(2*c.r),strips:c.row.map(q=>q.f)})
 }

 // Now measure across: the gap in front of a point, and the metal behind it.
 const hole=new Set(rows.filter(c=>c.full).flatMap(c=>c.row.map(q=>q.f))),inHole=f=>hole.has(flat.find(f));
 const want=4500,gap=total/want,tests=[];let sum=gap/2;
 for(let i=0;i<pts.n;i++){sum+=pts.area[i];if(sum<gap)continue;sum%=gap;
  const p=pts.at.slice(3*i,3*i+3),n=pts.face.slice(3*i,3*i+3);tests.push({i,f:pts.owner[i],p,n})}
 const up=reach.frame.up;
 const round=n=>{const a=Math.abs(dot(n,up))<.9?unit(cross(cross(n,up),n)):unit(cross(n,reach.frame.right)),b=cross(n,a);
  return Array.from({length:12},(_,i)=>{const c=Math.cos(i*Math.PI/6),s=Math.sin(i*Math.PI/6);return a.map((v,k)=>v*c+b[k]*s)})};
 const slots=[],walls=[];
 for(const s of tests){
  s.slot=s.wall=0;if(reach.faces[s.f]===4)continue;
  const {p,n}=s,back=n.map(v=>-v),thick=cast(add(p,n,-eps/20),back)+eps/20,far=cast.hit,ways=round(n);
  if(thick<extent/5&&dot(normal(far),n)<-.85){
   const ins=[add(p,n,-thick/2)],out=[add(p,n,Math.max(eps,thick*.05)),add(p,n,-thick-Math.max(eps,thick*.05))];let tall=null;
   for(const t of ways){
    if(!open(out[0],t)||!open(out[1],t))continue;
    const b=t.map(v=>-v),top=cast(ins[0],t),foot=Math.min(cast(out[0],b),cast(out[1],b),cast(ins[0],b));
    if(top<Infinity&&(tall===null||top+foot<tall))tall=top+foot
   }
   // A part lying flat is one big "wall". Clamping it is step one, not a fault.
   const lying=Math.abs(dot(n,up))>.9,ratio=lying||tall===null?0:tall/thick;
   if(thick<rules.wall&&(ratio>1.5||lying&&!model.flat)||ratio>rules.tall){s.wall=1;walls.push({thick,tall:lying?null:tall,ratio})}
   s.thick=thick
  }
  const across=cast(add(p,n,eps/20),n)+eps/20,o=cast.hit;
  if(o>=0&&across<extent/4&&dot(normal(o),n)<-.7&&!(inHole(s.f)&&inHole(o))){
   const own=Math.min(eps,(thick||eps)/2),d=best([add(p,n,across/2)],[add(p,n,-own),add(p,n,across+eps)],ways);
   if(d){s.deep=d.deep/across;slots.push({wide:across,deep:d.deep,ratio:s.deep});if(s.deep>rules.slot)s.slot=1}
  }
 }
 // One odd reading is not a finding. Ignore the top few, and tiny patches.
 const worst=(a,by)=>{a.sort((x,y)=>by(y)-by(x));return a[Math.floor(a.length*.05)]||null},few=Math.max(4,want*.002);
 const deepSlots=slots.filter(s=>s.ratio>rules.slot),slot=deepSlots.length>=few?worst(deepSlots,s=>s.ratio):null;
 const thin=walls.length>=few?worst(walls,w=>Math.max(rules.wall/w.thick*rules.tall,w.ratio)):null;
 const least=tests.filter(s=>s.thick).map(s=>s.thick).sort((a,b)=>a-b);

 // Color a triangle like the nearest point we measured that faces the same way.
 const cellSize=Math.sqrt(gap)*1.5,bins=new Map(),key=p=>Math.floor(p[0]/cellSize+500)*1e6+Math.floor(p[1]/cellSize+500)*1e3+Math.floor(p[2]/cellSize+500);
 for(const s of tests){const k=key(s.p);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(s)}
 function paint(kind){
  const out=[];
  for(let f=0,p=0;f<xyz.length/9;f++,p+=9){
   const c=[0,1,2].map(k=>(xyz[p+k]+xyz[p+3+k]+xyz[p+6+k])/3),n=normal(f);let near=null,d=Infinity;
   for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const s of bins.get(key([c[0]+x*cellSize,c[1]+y*cellSize,c[2]+z*cellSize]))||[]){
    if(dot(s.n,n)<.7)continue;const q=Math.hypot(...minus(s.p,c));if(q<d){d=q;near=s}
   }
   if(near?.[kind])out.push(f)
  }
  return out
 }
 const slow=tight.filter(c=>c.ratio>rules.reach).sort((a,b)=>b.ratio-a.ratio),pick=new Set(slow.flatMap(c=>c.strips)),curve=[];
 if(pick.size)for(let f=0;f<xyz.length/9;f++)if(pick.has(flat.find(f)))curve.push(f);
 return {
  sharp:sharp.length?{count:sharp.length,deep:Math.max(...sharp.map(c=>c.deep)),lines:sharp.flatMap(c=>c.lines)}:null,
  tight:tight.length?{count:tight.length,r:Math.min(...tight.map(c=>c.r)),slow:slow.length,worst:slow[0]||null,faces:curve}:null,
  slot:slot&&{...slot,faces:paint('slot')},widest:slots.length?worst(slots,s=>s.ratio):null,
  thin:thin&&{...thin,faces:paint('wall')},least:least[Math.floor(least.length*.01)]??null
 }
}
