// Can a cutter get there? For each side a part can be cut from, find the
// surface that a straight tool can touch. This looks along straight lines only.
// It knows nothing about tool width. check17.js looks at that.
//
// Points are in the drawing's own X, Y and Z, in millimeters from the center.
const AX=['X','Y','Z'],N=320,LIFT=1.6,angles=90;
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const axis=(k,s=1)=>[0,1,2].map(i=>i===k?s:0);
export const nameOf=(k,s)=>(s>0?'+':'-')+AX[k];

// Up to a few points on every triangle, more on a large one, with the way it faces.
function sample(xyz,extent,flip){
 const at=[],face=[],area=[],owner=[],spot=(extent/45)**2;
 for(let p=0,f=0;p<xyz.length;p+=9,f++){
  const A=[xyz[p],xyz[p+1],xyz[p+2]],u=[xyz[p+3]-A[0],xyz[p+4]-A[1],xyz[p+5]-A[2]],v=[xyz[p+6]-A[0],xyz[p+7]-A[1],xyz[p+8]-A[2]];
  const n=cross(u,v),l=Math.hypot(...n);if(!l)continue;
  const m=Math.min(6,Math.max(1,Math.ceil(Math.sqrt(l/2/spot)))),out=n.map(x=>flip*x/l),each=l/2/(m*m);
  // The middle of each of m × m equal, smaller triangles.
  for(let i=0;i<m;i++)for(let j=0;j<m-i;j++)for(const half of j<m-i-1?[1,2]:[1]){
   const s=(i+half/3)/m,t=(j+half/3)/m;
   at.push(A[0]+u[0]*s+v[0]*t,A[1]+u[1]*s+v[1]*t,A[2]+u[2]*s+v[2]*t);face.push(...out);area.push(each);owner.push(f)
  }
 }
 return {at,face,area,owner,n:area.length}
}

// The highest surface seen from direction d, one height for each small square.
function skyline(xyz,d,extent){
 const e=unit(cross(Math.abs(d[2])>.9?[1,0,0]:[0,0,1],d)),g=cross(d,e),size=extent*1.76/N,mid=N/2;
 const top=new Float32Array(N*N).fill(-Infinity);
 for(let p=0;p<xyz.length;p+=9){
  const q=[0,3,6].map(o=>{const v=[xyz[p+o],xyz[p+o+1],xyz[p+o+2]];return [dot(v,e)/size+mid,dot(v,g)/size+mid,dot(v,d)]});
  const [a,b,c]=q,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(det)<1e-9)continue;
  const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(N-1,Math.floor(Math.max(a[0],b[0],c[0])));
  const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(N-1,Math.floor(Math.max(a[1],b[1],c[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const s=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/det,t=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/det;
   if(s<-1e-6||t<-1e-6||s+t>1.000001)continue;
   const h=a[2]+s*(b[2]-a[2])+t*(c[2]-a[2]);if(h>top[y*N+x])top[y*N+x]=h
  }
 }
 return {d,e,g,size,mid,top}
}
// Step off the surface a little, then look up. Nothing may be in the way.
function sees(sky,pts,i){
 const {d,e,g,size,mid,top}=sky,k=3*i,n=[pts.face[k],pts.face[k+1],pts.face[k+2]],lean=dot(n,d);
 if(lean<-.02)return false;
 const off=size*LIFT,p=[pts.at[k]+n[0]*off,pts.at[k+1]+n[1]*off,pts.at[k+2]+n[2]*off];
 const x=Math.round(dot(p,e)/size+mid),y=Math.round(dot(p,g)/size+mid);
 if(x<0||y<0||x>=N||y>=N)return true;
 return top[y*N+x]<=dot(p,d)+size*1.5
}

// The part's triangles in millimeters, with points spread over its surface.
export function drawing(model){
 const g=model.geometry.attributes.position.array,extent=Math.max(...model.dims),s=extent/3.5,xyz=new Float32Array(g.length);
 let signed=0;
 for(let i=0;i<g.length;i+=3){xyz[i]=g[i]*s;xyz[i+1]=-g[i+2]*s;xyz[i+2]=g[i+1]*s}
 for(let p=0;p<xyz.length;p+=9)signed+=dot([xyz[p],xyz[p+1],xyz[p+2]],cross([xyz[p+3],xyz[p+4],xyz[p+5]],[xyz[p+6],xyz[p+7],xyz[p+8]]));
 const flip=signed<0?-1:1,pts=sample(xyz,extent,flip);
 return {xyz,extent,flip,pts,total:pts.area.reduce((a,b)=>a+b,0)}
}
export function reach(model,{xyz,extent,pts,total}=drawing(model)){
 const all=Array.from({length:pts.n},(_,i)=>i);
 const look=(d,list=all)=>{const sky=skyline(xyz,d,extent),hit=new Uint8Array(pts.n);let area=0,open=0;
  for(const i of list)if(sees(sky,pts,i)){hit[i]=1;area+=pts.area[i];open+=pts.area[i]*Math.max(0,dot(d,[pts.face[3*i],pts.face[3*i+1],pts.face[3*i+2]]))}
  return {d,hit,area,open}};
 const six=[0,1,2].flatMap(k=>[1,-1].map(sign=>({k,sign,...look(axis(k,sign))})));

 // Lay it on its broadest side, with the busier face up.
 const flat=[0,1,2].map(k=>Math.max(...six.filter(v=>v.k===k).map(v=>v.open)));
 const k=[2,0,1].reduce((a,b)=>flat[b]>flat[a]*1.02?b:a),pair=six.filter(v=>v.k===k);
 const up=pair[1].area>pair[0].area*1.005?pair[1]:pair[0],down=pair.find(v=>v!==up);
 const right=axis((k+1)%3),back=cross(up.d,right);

 // 1 from the top, 2 from below after turning it over, 3 from a side, 4 nowhere.
 const group=new Uint8Array(pts.n).fill(4),share=[0,0,0,0,0];
 for(let i=0;i<pts.n;i++)group[i]=up.hit[i]?1:down.hit[i]?2:4;
 const sides=[],enough=total*.004;
 const left=()=>{let a=0;for(let i=0;i<pts.n;i++)if(group[i]===4)a+=pts.area[i];return a};
 function take(views){
  while(left()>enough){
   let best=null,gain=enough;
   for(const v of views){let a=0;for(let i=0;i<pts.n;i++)if(group[i]===4&&v.hit[i])a+=pts.area[i];if(a>gain){gain=a;best=v}}
   if(!best)return;
   for(let i=0;i<pts.n;i++)if(group[i]===4&&best.hit[i])group[i]=3;
   sides.push({d:best.d,name:sideName(best.d),share:gain/total})
  }
 }
 function sideName(d){
  const a=dot(d,right),b=dot(d,back),c=dot(d,up.d);
  if(Math.abs(c)>.1&&Math.abs(c)<.99||Math.abs(a)>.1&&Math.abs(b)>.1)return 'an angle';
  return Math.abs(a)>.9?(a>0?'the right':'the left'):b>0?'the back':'the front'
 }
 take(six.filter(v=>v.k!==k));
 // A five-axis mill can also lean the part over, to any angle. Look from many
 // of them before saying that a face can't be reached: with 26 directions the
 // example impeller seemed to have hidden faces, and with 60 it has none.
 if(left()>enough){
  const rest=[];for(let i=0;i<pts.n;i++)if(group[i]===4)rest.push(i);
  take(Array.from({length:angles},(_,i)=>{const z=1-(2*i+1)/angles,r=Math.sqrt(1-z*z),a=i*Math.PI*(3-Math.sqrt(5));return look([r*Math.cos(a),r*Math.sin(a),z],rest)}))
 }
 for(let i=0;i<pts.n;i++)share[group[i]]+=pts.area[i]/total;
 // Specks smaller than the squares we look through are not a finding.
 const blocked=share[4]>.004?share[4]:0;
 const faces=new Uint8Array(xyz.length/9),votes=new Map();
 for(let i=0;i<pts.n;i++){const key=pts.owner[i]*5+group[i];votes.set(key,(votes.get(key)||0)+1)}
 const most=new Uint16Array(faces.length);
 for(const [key,n] of votes){const f=Math.floor(key/5);if(n>most[f]){most[f]=n;faces[f]=key%5}}
 // Round, seen from above: the same width both ways, with a rim that reaches
 // it in every direction and never goes past it.
 const span=d=>model.dims[d.findIndex(v=>Math.abs(v)>.5)],far=span(right)/2,rim=new Uint8Array(72);
 let round=Math.abs(span(right)-span(back))<.02*span(right);
 for(let i=0;round&&i<xyz.length;i+=3){
  const v=[xyz[i],xyz[i+1],xyz[i+2]],a=dot(v,right),b=dot(v,back),q=Math.hypot(a,b)/far;
  if(q>1.02)round=false;else if(q>.96)rim[Math.floor((Math.atan2(b,a)/Math.PI+1)*35.999)]=1
 }
 round&&=rim.reduce((n,v)=>n+v,0)>=(xyz.length<72*90?20:62);
 return {up:nameOf(k,up.sign),frame:{right,back,up:up.d},size:[span(right),span(back),model.dims[k]],
  top:share[1],under:share[2],side:share[3],blocked,sides,faces,round}
}
