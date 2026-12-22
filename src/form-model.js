// Mesh-only shape inference. The fitted MLP suggests a shape family. It
// cannot determine alloy, tolerances, a viable tool path or safe fixturing.
import {Vector3} from 'three';
import {model} from './form-weights.js';

const clamp=x=>Math.max(0,Math.min(x,1));
const v=()=>new Vector3();
const world=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];
const align=Math.cos(Math.PI/180*1.4);

// Project triangles in the part's displayed pose. Consolidate near-identical
// heights at shared edges. A hole is a connected island of empty rays that
// cannot be reached from the border. This estimate misses sub-pixel features.
function silhouette(a,bounds){
 const N=96, dim=bounds.getSize(v());
 if(!dim.x||!dim.y||!dim.z)return {throughHoles:0,hidden:0};
 const sx=(N-3)/dim.x,sz=(N-3)/dim.z;
 const lo=new Float64Array(N*N).fill(Infinity),hi=new Float64Array(N*N).fill(-Infinity);
 const mult=new Uint8Array(N*N);
 const eps=dim.y*.00002;
 for(let p=0;p<a.length;p+=9){
    const x=(a[p]-bounds.min.x)*sx+1.21,z=(a[p+2]-bounds.min.z)*sz+1.37;
    const dx=(a[p+3]-a[p])*sx,dz=(a[p+5]-a[p+2])*sz;
    const ex=(a[p+6]-a[p])*sx,ez=(a[p+8]-a[p+2])*sz;
    const det=dx*ez-dz*ex;
    if(Math.abs(det)<1e-11)continue;
    const l=Math.ceil(x+Math.min(0,dx,ex)),r=Math.floor(x+Math.max(0,dx,ex));
    const t=Math.ceil(z+Math.min(0,dz,ez)),b=Math.floor(z+Math.max(0,dz,ez));
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
       let u=((i-x)*ez-(j-z)*ex)/det,w=((j-z)*dx-(i-x)*dz)/det;
       if(u< -1e-7||w< -1e-7||u+w>1.0000001)continue;
       const k=j*N+i,y=a[p+1]+(a[p+4]-a[p+1])*u+(a[p+7]-a[p+1])*w;
       if(hi[k]-lo[k]>eps&&Math.abs(y-hi[k])>eps&&Math.abs(y-lo[k])>eps)mult[k]=1;
       if(y<lo[k])lo[k]=y;
       if(y>hi[k])hi[k]=y;
    }
 }
 let seen=0,occluded=0,throughHoles=0;
 const visited=new Uint8Array(N*N);
 for(let k=0;k<lo.length;k++){
    if(lo[k]!==Infinity){seen++;occluded+=mult[k];continue}
    if(visited[k])continue;
    const pending=[k];visited[k]=1;let border=false,count=0;
    while(pending.length){
       const m=pending.pop();count++;
       if(m<N||m%N===0||m%N===N-1||m>=N*(N-1))border=true;
       for(let n of [m-1,m+1,m-N,m+N])if(!visited[n]&&lo[n]===Infinity){
          pending.push(n);visited[n]=1
       }
    }
    if(!border&&count>=3)throughHoles++;
 }
 return {throughHoles,hidden:occluded/Math.max(1,seen)}
}

export function extractForm(geo,probe=true){
 const g=geo.index?geo.toNonIndexed():geo;
 const a=g.getAttribute('position')?.array;
 if(!a?.length||a.length%9)throw Error('A triangle mesh is required.');
 if(!g.boundingBox)g.computeBoundingBox();
 const normals=new Float64Array(a.length/9*4);
 const x=v(),b=v(),c=v(),raw=v(),primary=v(),secondary=v(),center=g.boundingBox.getCenter(v());
 let largest=0,total=0,V=0;
 for(let p=0,k=0;p<a.length;p+=9,k+=4){
    x.fromArray(a,p);b.fromArray(a,p+3).sub(x);c.fromArray(a,p+6).sub(x);
    raw.crossVectors(b,c);
    const area=raw.length()*.5;
    if(!area)continue;
    V+=raw.dot(x.sub(center))/6;
    raw.normalize().toArray(normals,k);normals[k+3]=area;total+=area;
    if(area>largest){largest=area;primary.copy(raw)}
 }
 if(!total)throw Error('No surface area to analyze.');
 // Orient one frame to a large flat face and its strongest independent edge.
 let best=0;
 for(let k=0;k<normals.length;k+=4){
    raw.fromArray(normals,k);
    const d=Math.abs(raw.dot(primary));if(d>.999)continue;
    const score=normals[k+3]*(1-d)**2;
    if(score>best){best=score;secondary.copy(raw)}
 }
 if(!best)secondary.copy(Math.abs(primary.x)<.88?world[0]:world[2]);
 const third=v().crossVectors(primary,secondary).normalize();
 secondary.crossVectors(third,primary).normalize();
 const frame=[primary,secondary,third];
 const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];
 const planar=[0,0,0],wall=[0,0,0],cos4=[0,0,0],sin4=[0,0,0],axial=[0,0,0];
 let axisAligned=0,orthogonal=0,overhang=0;
 const d=[0,0,0];
 for(let p=0,k=0;p<a.length;p+=9,k+=4){
    const area=normals[k+3];if(!area)continue;
    raw.fromArray(normals,k);
    for(let i=0;i<3;i++)d[i]=raw.dot(frame[i]);
    if(Math.max(Math.abs(raw.x),Math.abs(raw.y),Math.abs(raw.z))>align)axisAligned+=area;
    if(Math.max(Math.abs(d[0]),Math.abs(d[1]),Math.abs(d[2]))>align)orthogonal+=area;
    let y=V<0?-raw.y:raw.y;if(y<-.707&&y> -align)overhang+=area;
    for(let i=0;i<3;i++){
       for(let j=p;j<p+9;j+=3){
          const q=x.fromArray(a,j).dot(frame[i]);
          if(q<l[i])l[i]=q;if(q>h[i])h[i]=q;
       }
       const nd=Math.abs(d[i]);
       if(nd>align){planar[i]+=area;axial[i]+=area;continue}
       if(nd<.025)axial[i]+=area;
       // Fourth angular harmonic of the side normals. Orthogonal sets
       // reinforce each other, while evenly distributed normals cancel.
       const u=d[(i+1)%3],w=d[(i+2)%3],s=u*u+w*w;
       const r=(u*u-w*w)/s,j=2*u*w/s;
       cos4[i]+=(r*r-j*j)*area;sin4[i]+=2*r*j*area;wall[i]+=area;
    }
 }
 const lengths=h.map((m,i)=>m-l[i]);
 let rotational=0;
 for(let i=0;i<3;i++){
    const u=lengths[(i+1)%3],w=lengths[(i+2)%3],isotropy=Math.min(u,w)/Math.max(u,w,1e-12);
    const diversity=wall[i]?(1-Math.hypot(cos4[i],sin4[i])/wall[i]):0;
    rotational=Math.max(rotational,diversity*isotropy)
 }
 // Measure broad contact with the outside envelope. A square flange
 // with a center bore has many radial interior faces but flat outer walls.
 const boxFaces=[0,0,0],tol=Math.max(...lengths)*.00015;
 for(let p=0,k=0;p<a.length;p+=9,k+=4){
    const area=normals[k+3];if(!area)continue;
    raw.fromArray(normals,k);
    for(let i=0;i<3;i++)if(Math.abs(raw.dot(frame[i]))>align){
       const mid=(x.fromArray(a,p).dot(frame[i])+x.fromArray(a,p+3).dot(frame[i])+x.fromArray(a,p+6).dot(frame[i]))/3;
       if(Math.min(h[i]-mid,mid-l[i])<=tol)boxFaces[i]+=area;
       break;
    }
 }
 const contact=boxFaces.map((f,i)=>clamp(f/Math.max(1e-15,2*lengths[(i+1)%3]*lengths[(i+2)%3]))).sort((a,b)=>a-b);
 const sorted=lengths.sort((a,b)=>a-b),[short,mid,long]=sorted;
 const volume=Math.abs(V),frameVol=Math.max(1e-12,long*mid*short);
 const z={
   contact:contact[1],thinness:clamp(short/Math.max(1e-12,mid)),slenderness:clamp(mid/long),
   fill:clamp(volume/frameVol),compactness:clamp(36*Math.PI*V*V/(total**3)),
   planar:clamp(Math.max(...planar)/total),axisAligned:clamp(axisAligned/total),
   orthogonal:clamp(orthogonal/total),rotational:clamp(rotational),
   extruded:clamp(Math.max(...axial)/total),overhang:clamp(overhang/total),
   surfaceRatio:clamp(total/(4*(short*mid+mid*long+short*long)))
 };
 if(probe)Object.assign(z,silhouette(a,g.boundingBox));
 if(g!==geo)g.dispose();
 return z
}
export const formInfo=model.info;
const labels={plate:'Flat profile',round:'Rotary form',block:'Prismatic body',complex:'Complex surface'};
export function classifyForm(geo){
 const features=extractForm(geo);
 let x=model.names.map((s,i)=>(features[s]-model.mean[i])/model.scale[i]);
 for(let [k,{w,b}] of model.layers.entries()){
   const y=b.slice();
   for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++)y[j]+=w[i][j]*x[i];
   x=k===model.layers.length-1?y:y.map(n=>Math.max(n,0))
 }
 let top=Math.max(...x),v=x.map(n=>Math.exp(n-top)),total=v.reduce((a,b)=>a+b,0);
 const scores=Object.fromEntries(model.keys.map((key,i)=>[key,v[i]/total]));
 const key=model.keys[x.indexOf(top)],pct=n=>Math.round(100*n)+'%';
 const summary={
    plate:'Thickness is '+pct(features.thinness)+' of the middle span.',
    block:pct(features.orthogonal)+' of surface area follows three perpendicular axes.',
    round:'The side faces suggest a common axis of rotation.',
    complex:'The surface has a mix of slopes and face directions.'
 }[key];
 return {key,label:labels[key],features,scores,summary}
}
