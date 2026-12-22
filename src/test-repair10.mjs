import assert from 'node:assert/strict';
import * as T from 'three';
import {createRepair10,radialScale} from './repair10.js';
const scene=new T.Scene();
const cell=createRepair10(scene);
const frame=new T.PerspectiveCamera(34,1.35,.032,4000);
const tests={poses:0,face:false,locate:new Set(),verify:new Set(),maxTriangles:0,maxDraws:0,contactFrames:0};
const eq=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<d,`${a} vs ${b}`);
assert.equal(radialScale,50);
let previous;
for(const phase of ['locate','recut','verify']){
  for(let i=0;i<=1000;i++){
    const p=i/1000;
    const state=cell.update({phase,p,t:p*13,before:96.94,after:97.000});
    scene.updateMatrixWorld(true);
    const {eye,target}=cell.view();
    const {point:pt,cutting,hit,count,probe,cutter,receiver}=state;
    const dist=eye.distanceTo(target);
    assert.ok(dist>=39&&dist<345);
    frame.position.copy(eye);frame.lookAt(target);frame.updateMatrixWorld(true);
    const projection=pt.clone().project(frame);
    if(cutting||hit){
      assert.ok(state.clamped);
      assert.ok(Math.abs(projection.x)<.9&&Math.abs(projection.y)<.9);
      tests.contactFrames++
    }
    const points=['cutter','probe','receiver'];
    if(i===0&&previous)for(const id of points)eq(previous[id].distanceTo(state[id]),0);
    for(const id of points)assert.ok(state[id].toArray().every(Number.isFinite));
    previous=state;
    let draws=0,tri=0;
    const visible=[];
    scene.traverseVisible(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      if(o.isMesh){
        visible.push(o);draws++;
        tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)*(o.count??1)/3
      }
    });
    tests.maxDraws=Math.max(tests.maxDraws,draws);
    tests.maxTriangles=Math.max(tests.maxTriangles,tri);
    if(hit){
      // Check both mechanical contact and actual visibility of the ruby.
      const ray=new T.Raycaster(eye,pt.clone().sub(eye).normalize(),0,eye.distanceTo(pt));
      const top=ray.intersectObjects(visible,false)[0];
      assert.equal(top.object.material.color.getHex(),0xee0040);
      eq(probe.distanceTo(receiver),0);
      if(pt.y>10){eq(pt.y-2,15);tests.face=true}
      else{
         eq(pt.y,8);
         eq(Math.hypot(pt.x,pt.z)+2,phase==='verify'?48.5:48.47);
         tests[phase].add(count)
      }
    }
    if(cutting){
      eq(cutter.distanceTo(receiver),0);eq(Math.hypot(pt.x,pt.z),48.5);
      assert.ok(pt.y>=-18&&pt.y<=14.501);
      eq(state.radial,.03);
      if(p>.48&&p<.69){
        eq(state.section,1);eq(state.viewDetail,1);eq(pt.x,48.5);
        eq(pt.z,0)
      }
    }
    if(phase!=='recut'&&probe.y<17&&Math.hypot(probe.x,probe.z)>46.501)assert.fail('Probe would penetrate the housing');
    assert.ok(probe.distanceTo(cutter)>=120);
    tests.poses++
  }
}
assert.equal(tests.face,true);
assert.deepEqual([...tests.locate],[1,2,3,4]);
assert.deepEqual([...tests.verify],[1,2,3,4]);
assert.ok(tests.maxTriangles<200000&&tests.maxDraws<117);
let key={phase:'recut',p:.514,t:8,before:96.94,after:97};
const before=cell.update(key);cell.update({phase:'verify',p:.5});cell.update({phase:'locate',p:0});
assert.deepEqual(cell.update(key),before);
console.log('RX-5 rework motion and probe visibility passed',tests);
