import assert from 'node:assert/strict';
import * as T from 'three';
import {solve7} from './solver7.js';
import {createHall10} from './hall10.js';
const plan=solve7(),scene=new T.Scene(),host=new T.Group();
scene.add(host);
const hall=createHall10(host),cam=new T.PerspectiveCamera(34,1.35,.03,110);
assert.equal(Object.keys(hall.anchors).length,10);
let checks=0,frames=0,samples=0,hits=0;
for(const chart of [plan.normal,plan.recovery,plan.wait,plan.C1,plan.C3]){
 for(let f=0;f<=44;f++){
  const p=f/44;
  const when=chart.outage?chart.outage.start+p*(chart.end-chart.outage.start):p*plan.outage.start;
  const positions=hall.update(chart,when,p*18,p);
  for(const o of chart.ops){
    if(o.start<=when&&o.end>when){
      assert.ok(positions[o.lot]?.isVector3);
      checks++
    }
  }
  scene.updateMatrixWorld(true);
  hall.root.traverse(q=>{
    if(!q.visible)return;
    if(q.isInstancedMesh)assert.ok(q.count<=q.instanceMatrix.count);
    assert.ok(q.matrixWorld.elements.every(Number.isFinite));
  });
  for(const mode of ['cinema','overview','aisle','bench']){
   const {eye,target}=hall.view(mode);
   assert.ok(eye.y>1.3&&eye.distanceTo(target)>4);
   cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
   scene.onBeforeRender(null,scene,cam);
   assert.ok(scene.fog.near<scene.fog.far);
   if(mode==='overview')for(const v of Object.values(hall.anchors)){
     const uv=v.clone().project(cam);
     assert.ok(Math.abs(uv.x)<.91&&Math.abs(uv.y)<.94&&Math.abs(uv.z)<1)
   }
   if(f%4===0&&mode==='cinema'){
     const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target)*.51);
     const occluding=ray.intersectObjects(scene.children,true).filter(e=>{
       let q=e.object;
       while(q){if(!q.visible)return false;q=q.parent}
       return !e.object.material.transparent
     });
     samples++;if(occluding.length)hits++
   }
   frames++
  }
 }
}
assert.equal(hits,0,'Near-field geometry blocks a shot');
console.log('Hall tracking and sight lines passed',{checks,frames,samples,hits});
