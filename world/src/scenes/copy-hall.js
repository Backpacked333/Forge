import * as T from 'three';
import {box,combine} from '../../../src/parts.js';
import {pad,mint,amber} from '../engine/forge.js';
import {CRATE} from './copy-pieces.js';
// The floor the copies stand on: eight places in rows, the crates that come to them, and
// from far away the same hall again and again.
const {clamp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),up=V(0,1,0),M=(color,metalness,roughness,o={})=>new T.MeshStandardMaterial({color,metalness,roughness,...o}),lit=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
export const pitch=[16.4,12.4],hall=[35,51];
// Cell i stands here. The second beside the first, then a row behind them, then two more rows.
export const place=i=>[(i%2)*pitch[0],-Math.floor(i/2)*pitch[1]];
export const middle=[pitch[0]/2,-1.5*pitch[1]+1.2];

// One shape, many times. put(i,x,y,z,size) moves one of them; size 0 hides it.
function many(group,n){
 group.updateMatrixWorld(true);const root=new T.Group(),list=[],m=new T.Matrix4(),q=new T.Quaternion(),p=V(),s=V();
 group.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld),k=new T.InstancedMesh(g,o.material,n);k.frustumCulled=false;if(o.userData.shadow!==undefined)k.userData.shadow=o.userData.shadow;k.renderOrder=o.renderOrder;list.push(k);root.add(k)});
 root.put=(i,x,y,z,k=1,turn=0)=>{m.compose(p.set(x,y,z),q.setFromAxisAngle(up,turn),s.setScalar(Math.max(1e-5,k)));for(const o of list){o.setMatrixAt(i,m);o.instanceMatrix.needsUpdate=true}};
 for(let i=0;i<n;i++)root.put(i,0,-50,0,0);return root
}
// The crate: a graphite base and frame, amber walls you can see through, an amber lid.
export function crates(n){
 const [L,H,D]=CRATE,dark=M(0x1b272e,.45,.42),skin=M(0xf0a050,.15,.42),steel=M(0x74838c,.7,.32),body=new T.Group(),lid=new T.Group(),a=L/2+.06,d=D/2+.06;
 box(body,dark,0,.06,0,L+.24,.12,D+.24,.02);for(const s of [-1,1]){box(body,dark,0,.02,s*.8,L+.1,.05,.24);for(const t of [-1,1]){box(body,dark,s*a,H/2+.06,t*d,.14,H,.14,.02);box(body,skin,s*a,.42,t*d,.17,.5,.17,.02)}box(body,dark,0,H+.05,s*d,L+.24,.1,.1,.01);box(body,dark,s*a,H+.05,0,.1,.1,D+.24,.01);box(body,skin,0,.24,s*(d+.02),L-.02,.24,.05,.01);box(body,skin,s*(a+.02),.24,0,.05,.24,D-.02,.01);box(body,lit(amber,1.25),0,H-.03,s*(d+.055),L,.04,.012)}
 box(lid,skin,0,.07,0,L+.3,.12,D+.3,.03);for(const x of [-1.9,0,1.9])box(lid,dark,x,.15,0,.2,.05,D+.3);for(const x of [-2.3,2.3])box(lid,steel,x,.2,0,.3,.06,.5);combine(body);combine(lid);
 const wall=new T.MeshStandardMaterial({color:amber,transparent:true,opacity:.2,roughness:.25,metalness:.1,depthWrite:false,side:T.DoubleSide,emissive:amber,emissiveIntensity:.12}),w=new T.Mesh(new T.BoxGeometry(L+.1,H-.4,D+.1).translate(0,H/2+.2,0),wall);w.userData.shadow=false;w.renderOrder=3;body.add(w);
 const B=many(body,n),K=many(lid,n),root=new T.Group();root.add(B,K);
 return {root,set(i,x,z,k,open=0){B.put(i,x,0,z,k);K.put(i,x,(CRATE[1]+.1)*k+open*1.5,z-open*2.2,k)}}
}
// Eight outlines on the floor. dark: nothing there yet. amber: waiting. mint: running.
export function floor(){
 const root=new T.Group(),pads=Array.from({length:8},(_,i)=>{const p=pad(14.6,7.8,{line:.1,r:.3,fill:.14,y:.02}),[x,z]=place(i);p.position.set(x,0,z);p.k=0;root.add(p);return p});return {root,pads}
}
// The campus: this hall and the ones after it, on dark slabs. shape is one far-off cell.
export function campus(shape){
 const root=new T.Group(),n=11,slab=new T.Group(),plate=(w,d,y,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,.5,d),m);o.position.y=y-.25;slab.add(o);return o};
 plate(hall[0]+.5,hall[1]+.5,-.06,M(0x4e6b78,.3,.5));plate(hall[0],hall[1],.004,M(0x22333d,.25,.6));for(let i=0;i<4;i++){const o=new T.Mesh(new T.PlaneGeometry(hall[0]-1.4,.16).rotateX(-Math.PI/2),lit(mint,.75));o.position.set(0,.02,middle[1]*-1-i*pitch[1]+6.1);o.userData.shadow=false;slab.add(o)}
 const S=many(slab,n+1),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.2}),C=new T.InstancedMesh(shape,mat,n*8),m=new T.Matrix4();C.frustumCulled=false;C.userData.shadow=false;C.castShadow=false;root.add(S,C);
 // From the middle outwards, nearest first.
 const at=[];for(let a=-1;a<=2;a++)for(let b=-1;b<=1;b++)if(a||b)at.push([a*(hall[0]+5),b*(hall[1]+5)]);at.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q));
 // k 0 only the first hall .. 1 all of them. The first keeps its own cells.
 return {root,at,set(k){root.visible=k>0;if(!k)return;S.put(0,middle[0],0,middle[1],1);at.forEach(([x,z],j)=>{const u=smoothstep(k*(n+4)-j,0,3.5),e=u?1:0;S.put(j+1,middle[0]+x,-(1-u)*9,middle[1]+z,e*(.6+.4*u));for(let i=0;i<8;i++){const [cx,cz]=place(i),q=clamp(u*1.6-.6,0,1);m.makeScale(q||1e-5,q||1e-5,q||1e-5).setPosition(cx+x,.01-(1-u)*9,cz+z);C.setMatrixAt(j*8+i,m)}});C.instanceMatrix.needsUpdate=true}}
}
