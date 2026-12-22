import * as T from 'three';
import {box,combine} from '../../../src/parts.js';
import {pad,mint,amber} from '../engine/forge.js';
import {CRATE} from './copy-pieces.js';
// The floor the copies stand on: eight places in rows, and the crates that come to them.
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),M=(color,metalness,roughness,o={})=>new T.MeshStandardMaterial({color,metalness,roughness,...o}),lit=(c,k)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
export const pitch=[16.4,12.4];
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
 // off: how far the lid is lifted away. Right off, it is gone.
 return {root,set(i,x,z,k,off=0){B.put(i,x,0,z,k);K.put(i,x,(CRATE[1]+.1)*k+off*2.4,z,off>.98?0:k*Math.min(1,(1-off)*4))}}
}
// Eight outlines on the floor. dark: nothing there yet. amber: waiting. mint: running.
export function floor(){
 const root=new T.Group(),pads=Array.from({length:8},(_,i)=>{const p=pad(14.6,7.8,{line:.1,r:.3,fill:.14,y:.02}),[x,z]=place(i);p.position.set(x,0,z);p.k=0;root.add(p);return p});return {root,pads}
}
