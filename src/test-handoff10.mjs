import assert from 'node:assert/strict';
import * as T from 'three';
import {createHandoff10} from './handoff10.js';

const scene=new T.Scene(),model=createHandoff10(scene),cam=new T.PerspectiveCamera(34,1.35,.1,6000);
const paths={unload:[-620,-300],clean:[-300,300],deliver:[300,620],return:[620,-620],isolate:[620,960]};
let batches=0,triangles=0,poses=0;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5, a+' != '+b);
for(let [phase,[start,end]] of Object.entries(paths)){
  const states=new Set();
  let last=null;
  for(let i=0;i<=300;i++){
    const p=i/300;
    const a=model.update({phase,p,serial:'RX-003R'});
    const {eye,target}=model.view();
    states.add(a.stage);poses++;
    if(i===0)near(a.x,start);
    if(i===300)near(a.x,end);
    if(!i||i===300){near(a.y,0);near(a.grip,0)}
    if(last){
      assert.ok(Math.abs(last.x-a.x)<23);
      assert.ok(Math.abs(last.y-a.y)<12)
    }
    if(a.y>1e-5){near(a.up,a.y);near(a.grip,1);near(a.loose,1)}
    if(phase==='clean'){near(a.x,a.pallet);near(a.y,0)}
    if(phase==='return'&&i===300)near(a.loose,0);
    if(phase==='unload'&&i===0)near(a.loose,0);
    last=a;
    cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
    for(let k=0;k<16;k++){
       const angle=Math.PI*k/8;
       for(let y of [-20.5,20.5]){
         let v=a.part.clone().add(new T.Vector3(59*Math.cos(angle),y,59*Math.sin(angle))).project(cam);
         assert.ok(Math.abs(v.x)<.8&&Math.abs(v.y)<.95&&v.z<1,'Part cropped at '+phase+' '+p)
       }
    }
    scene.updateMatrixWorld(true);let count=0,n=0;
    scene.traverseVisible(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      if(!o.isMesh)return;
      n++;count+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count||1)
    });
    batches=Math.max(n,batches);triangles=Math.max(count,triangles);
    // Primary sightline. The rising guard crosses the lens at the start
    // of pickup, and closes at the end of the return journey.
    if(i%30===15&&!(phase==='unload'&&p<.13)&&!(phase==='return'&&p>.89)){
       const ray=new T.Raycaster(eye,a.part.clone().sub(eye).normalize(),1,eye.distanceTo(a.part)-64);
       const obstruction=ray.intersectObjects(scene.children,true).find(q=>q.object.visible&&!q.object.material.transparent&&!q.object.isInstancedMesh);
       assert.ok(!obstruction,'Occluded at '+phase+' '+p)
    }
  }
  assert.ok(states.size>5)
}
assert.ok(batches<119&&triangles<200000);
console.log('Rail and transfer checks passed',{poses,batches,triangles});

