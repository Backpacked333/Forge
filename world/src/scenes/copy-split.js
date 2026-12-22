import * as T from 'three';
// Takes one of the original machines apart. Its shapes were melted together to draw fast,
// so first find which points still hang together, then give every loose shape a row: where
// it is, how big, what it is made of. Small detail (slots, labels) stays on what it sits on.
const v=new T.Vector3(),N=new T.Matrix3(),c0=new T.Color();
export function split(root,skip=()=>false){
 root.updateMatrixWorld(true);const back=root.matrixWorld.clone().invert(),M=new T.Matrix4(),out=[],marks=[];
 root.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!o.geometry.attributes.normal||skip(o))return;
  const g=o.geometry,p=g.attributes.position,n=p.count,ix=g.index,m=o.material,col=g.attributes.color,pos=new Float32Array(n*3),nor=new Float32Array(n*3);M.multiplyMatrices(back,o.matrixWorld);N.getNormalMatrix(M);
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(M).toArray(pos,i*3);v.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(N).normalize().toArray(nor,i*3)}
  const up=new Int32Array(n);for(let i=0;i<n;i++)up[i]=i;const top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{a=top(a);b=top(b);if(a!==b)up[b]=a},seen=new Map(),q=x=>Math.round(x*2000)+16384;
  for(let i=0;i<n;i++){const k=(q(pos[i*3])*32768+q(pos[i*3+1]))*32768+q(pos[i*3+2]);const w=seen.get(k);w===undefined?seen.set(k,i):join(w,i)}
  const tri=ix?ix.array:null,T3=tri?tri.length:n;for(let i=0;i<T3;i+=3){const a=tri?tri[i]:i;join(a,tri?tri[i+1]:i+1);join(a,tri?tri[i+2]:i+2)}
  const by=new Map();for(let i=0;i<T3;i++){const k=top(tri?tri[i]:i);if(!by.has(k))by.set(k,[]);by.get(k).push(tri?tri[i]:i)}
  const names=[];for(let a=o;a&&a!==root;a=a.parent)if(a.name)names.push(a.name);
  for(const list of by.values()){const box=new T.Box3();for(const i of list)box.expandByPoint(v.fromArray(pos,i*3));const mid=box.getCenter(new T.Vector3()),half=box.getSize(new T.Vector3()).multiplyScalar(.5);
   if(col)c0.fromBufferAttribute(col,list[0]).multiply(m.color);else c0.copy(m.color);
   (m.map?marks:out).push({pos,nor,uv:g.attributes.uv,list,mid,half,size:half.length(),color:c0.clone(),mat:m,glow:m.isMeshBasicMaterial,clear:m.transparent&&!m.map,names,from:o})}
 });
 return {shapes:out,marks}
}
// Give small shapes to the bigger one they sit on. free(s) keeps a shape on its own.
export function gather(shapes,marks,free=()=>false){
 const big=[...shapes].sort((a,b)=>b.size-a.size),near=(s,wide)=>{let best=null,far=1e9;for(const b of big){if(b===s||b.clear||b.size<s.size*1.25)continue;const d=Math.max(Math.abs(s.mid.x-b.mid.x)-b.half.x,Math.abs(s.mid.y-b.mid.y)-b.half.y,Math.abs(s.mid.z-b.mid.z)-b.half.z);if(d>wide)continue;const k=Math.abs(d)+b.size*.06;if(k<far){far=k;best=b}}return best};
 for(const s of shapes){const [a,b]=[s.half.x,s.half.y,s.half.z].sort((x,y)=>x-y);if(free(s))continue;if(s.size<.13||b<.022||a<.012&&s.size<.6)s.on=near(s,.05)}
 for(const s of marks)s.on=near(s,.09);
 const root=s=>{let k=0;while(s.on&&k++<8)s=s.on;return s};for(const s of [...shapes,...marks]){const r=root(s);if(r!==s)(r.with??=[]).push(s)}
 return shapes.filter(s=>!s.on)
}
