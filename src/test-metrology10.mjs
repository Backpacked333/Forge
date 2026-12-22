// Mechanical, camera and metrology invariants for a full scrub and replay.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createGauge10} from './metrology10.js';
const near=(a,b,tol=.00001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const root=new T.Group(),gauge=createGauge10(root);
const cam=new T.PerspectiveCamera(34,1.36,.1,1100);
const ball=root.getObjectByName('Ruby · Ø4 mm');
const diameters=[96.94,96.942,96.94,96.938,96.941,96.939,96.941,96.939];
const segments=[['reference',4],['datum',3],['scan',16]];
const readings=[],situations=[];
let lastPoint=null,frames=0,nSight=0;
for(const [phase,n] of segments){
 let count=0;
 for(let index=0;index<=1200;index++){
   const p=index/1200;
   const values={phase,p,t:8*p,diameters,master:100.001,verdict:'fail'};
   const q=gauge.update(values);
   assert.ok(q.count===count||q.count===count+1);
   if(q.count!==count){
      assert.ok(q.contact);
      assert.equal(q.index,count++);
      situations.push(values)
      if(phase==='scan')readings.push(q)
   }
   if(lastPoint)assert.ok(q.point.distanceTo(lastPoint)<5,'no jumps between phases');
   lastPoint=q.point.clone();
   const {x,y,z}=q.point;
   if(phase==='reference'&&y<15)assert.ok(Math.hypot(x+169,z)<48.001);
   if(phase==='scan'&&y<17){
      assert.ok(Math.hypot(x,z)<=46.5);
      assert.ok(y-2>=-18);
      assert.ok(y+33>15)
   }
   if(phase==='datum'){
      assert.ok(y>=17);
      if(q.contact){
         near(y,17);
         near(Math.hypot(x,z),54);
      }
   }
   if(phase==='reference'&&q.contact)near(2*Math.hypot(x+169,z)+4,100.001);
   for(const mode of ['','wide','macro']){
     const {eye,target}=gauge.view(mode);
     cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
     const ndc=q.point.clone().project(cam);
     assert.ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&Math.abs(ndc.z)<1);
     frames++;
   }
   if(index%20===0){
     root.updateMatrixWorld(true);
     near(ball.getWorldPosition(new T.Vector3()).distanceTo(q.point),0);
     root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
   }
 }
 assert.equal(count,n);
}
for(let i=0;i<8;i++){
 const j=Math.floor(i/4)*8+i%4,a=readings[j],b=readings[j+4];
 assert.equal(a.activePair,i);assert.equal(b.activePair,i);
 near(a.point.x+b.point.x,0);near(a.point.z+b.point.z,0);
 near(a.point.y,i<4?8:-10);near(b.point.y,a.point.y);
 near(a.point.distanceTo(b.point)+4,diameters[i])
}
// The shaft can overlap the center from above. A ray on the lateral ruby
// silhouette must be clear of all solids in every metrology close-up.
for(const a of situations){
   const q=gauge.update(a);
   for(const mode of ['','macro']){
     const {eye}=gauge.view(mode);
     root.updateMatrixWorld(true);
     const side=new T.Vector3(0,1,0).cross(eye.clone().sub(q.point)).normalize();
     let clear=false;
     const visible=[];
     root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent&&o!==ball)visible.push(o)});
     for(const sign of [-1,1]){
       const dst=q.point.clone().addScaledVector(side,sign*1.2),ray=dst.clone().sub(eye);
       const hits=new T.Raycaster(eye,ray.clone().normalize(),.01,ray.length()-1.6).intersectObjects(visible,false);
       if(!hits.length){clear=true;break}
     }
     assert.ok(clear,a.phase+' '+q.index+' '+mode);nSight++
   }
}
console.log('CMM contact, return, camera and paired diameter checks passed',{contacts:situations.length,frames,nSight});
