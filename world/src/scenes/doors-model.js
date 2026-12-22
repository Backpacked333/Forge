import * as T from 'three';
import {bulb,mint} from '../engine/forge.js';
import {canvas} from '../../../src/parts.js';
// Many machines drawn as one. A group is melted into one shape for each material and
// drawn as often as it is needed. theirs: painted in the customer's plain graphite.
// coarse: corners closer than this many metres become one, for copies seen small.
const grey=new T.MeshStandardMaterial({color:0x5a6b76,metalness:.15,roughness:.56}),dim=new T.MeshBasicMaterial({color:0x222e35}),pane=new T.MeshStandardMaterial({color:0x5a6b76,transparent:true,opacity:.12,depthWrite:false});
export const graphite=grey;
export function crowd(root,count=1,{theirs=false,coarse=0}={}){
 root.updateMatrixWorld(true);const back=root.matrixWorld.clone().invert(),lots=new Map(),M=new T.Matrix4(),one=new T.Matrix4();
 const add=(g,m,at)=>{const names=theirs?['position','normal']:['position','normal','uv','color','finish'].filter(k=>g.attributes[k]),key=m.uuid+names;if(!lots.has(key))lots.set(key,{m,names,list:[]});const s=new T.BufferGeometry();for(const k of names)s.setAttribute(k,g.attributes[k]);s.setIndex(g.index);lots.get(key).list.push([s,at])};
 root.traverseVisible(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.geometry.attributes.normal)return;const m=o.material,mine=theirs?(m.transparent?pane:m.isMeshBasicMaterial?dim:grey):m;M.copy(back).multiply(o.matrixWorld);if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,one);add(o.geometry,mine,M.clone().multiply(one))}else add(o.geometry,mine,M.clone())});
 const out=new T.Group();out.userData.all=[];
 for(const {m,names,list} of lots.values()){
  const n=list.reduce((a,[g])=>a+g.attributes.position.count,0),ni=list.reduce((a,[g])=>a+(g.index?.count??g.attributes.position.count),0),geo=new T.BufferGeometry(),index=new Uint32Array(ni),v=new T.Vector3(),N=new T.Matrix3();
  for(const k of names){const size=list[0][0].attributes[k].itemSize,a=new Float32Array(n*size);let at=0;for(const [g,mat] of list){const s=g.attributes[k];if(k==='position'||k==='normal'){N.getNormalMatrix(mat);for(let i=0;i<s.count;i++,at+=3){v.fromBufferAttribute(s,i);k==='position'?v.applyMatrix4(mat):v.applyMatrix3(N).normalize();v.toArray(a,at)}}else for(let i=0;i<s.count;i++)for(let j=0;j<size;j++)a[at++]=j<s.itemSize?s.getComponent(i,j):1}geo.setAttribute(k,new T.BufferAttribute(a,size))}
  let at=0,base=0;for(const [g] of list){const c=g.attributes.position.count,ix=g.index;if(ix)for(let i=0;i<ix.count;i++)index[at++]=base+ix.getX(i);else for(let i=0;i<c;i++)index[at++]=base+i;base+=c}
  geo.setIndex(new T.BufferAttribute(index,1));if(coarse&&!m.map&&!m.alphaMap&&!m.normalMap)thin(geo,coarse);const o=new T.InstancedMesh(geo,m,count);o.frustumCulled=false;out.add(o);out.userData.all.push(o)
 }
 const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
 // Put copy i at x,z at a size k. Size 0 hides it.
 out.place=(i,x,z,k=1,turn=0,y=0)=>{M.compose(p.set(x,y,z),q.setFromAxisAngle(up,turn),s.setScalar(Math.max(k,1e-5)));for(const o of out.userData.all){o.setMatrixAt(i,M);o.instanceMatrix.needsUpdate=true}return out};
 for(let i=0;i<count;i++)out.place(i,0,0,1);return out
}

// Corners in the same small cube, facing the same way and in the same colour, are one corner.
function thin(g,size){
 const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,ix=g.index.array,seen=new Map(),to=new Uint32Array(p.count),keep=[];
 for(let i=0;i<p.count;i++){const k=[p.getX(i)/size,p.getY(i)/size,p.getZ(i)/size,n.getX(i)*1.5,n.getY(i)*1.5,n.getZ(i)*1.5,...(c?[c.getX(i)*6,c.getY(i)*6,c.getZ(i)*6]:[])].map(Math.round).join();if(!seen.has(k)){seen.set(k,keep.length);keep.push(i)}to[i]=seen.get(k)}
 const out=[];for(let i=0;i<ix.length;i+=3){const a=to[ix[i]],b=to[ix[i+1]],d=to[ix[i+2]];if(a!==b&&b!==d&&a!==d)out.push(a,b,d)}
 for(const [k,a] of Object.entries(g.attributes)){const s=a.itemSize,v=new Float32Array(keep.length*s);keep.forEach((i,j)=>{for(let q=0;q<s;q++)v[j*s+q]=a.array[i*s+q]});g.setAttribute(k,new T.BufferAttribute(v,s))}
 g.setIndex(out)
}

// Ours, wherever only the thinking is ours: one white desk with a plan on its screen.
// paint(c,...): draws something else on the 640 by 400 screen, with whatever draw() is given.
export function desk(paint){
 const g=new T.Group(),enamel=new T.MeshStandardMaterial({color:0xe9f0f2,roughness:.32,metalness:.05}),dark=new T.MeshStandardMaterial({color:0x141f26,roughness:.45,metalness:.4}),map=canvas(640,400,()=>{}),c=map.image.getContext('2d');map.userData.once=true;
 const b=(m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};b(enamel,0,.42,0,.6,.84,.46);b(enamel,0,.04,0,1,.08,.7);b(enamel,0,.87,.05,1.9,.07,.86);b(enamel,0,1.62,-.13,1.98,1.32,.08);b(dark,0,1.62,-.085,1.86,1.2,.02);b(bulb(mint,1.5),0,.87,.485,1.86,.02,.012);
 const s=new T.Mesh(new T.PlaneGeometry(1.8,1.125),new T.MeshBasicMaterial({map,toneMapped:false}));s.position.set(0,1.62,-.072);g.add(s);g.screen=s;let was=-9;
 // The plan draws itself: the part in white, the path of the cutter in mint.
 const plan=t=>{blank(c);
  c.strokeStyle='#eef6f8';c.lineWidth=5;c.beginPath();c.roundRect(130,56,380,288,40);c.stroke();c.beginPath();c.arc(320,200,64,0,7);c.stroke();for(const [x,y] of [[182,106],[458,106],[182,294],[458,294]]){c.beginPath();c.arc(x,y,17,0,7);c.stroke()}
  c.strokeStyle='#35dfc0';c.lineWidth=6;c.beginPath();const n=Math.floor((t*.16%1)*220);for(let i=0;i<=n;i++){const a=i/220*Math.PI*10,r=72+i/220*62,x=320+Math.cos(a)*r*1.12,y=200+Math.sin(a)*r*.86;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()};
 g.draw=(t,...a)=>{if(Math.abs(t-was)<.045)return;was=t;paint?paint(c,...a):plan(t);map.needsUpdate=true};
 if(!paint)g.draw(5);return g
}
// The empty screen: near-black with a fine grid.
export const blank=c=>{c.fillStyle='#08161c';c.fillRect(0,0,640,400);c.strokeStyle='#163b46';c.lineWidth=1;for(let i=16;i<640;i+=32){c.beginPath();c.moveTo(i,0);c.lineTo(i,400);c.moveTo(0,i);c.lineTo(640,i);c.stroke()}};
