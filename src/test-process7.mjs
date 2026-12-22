import assert from 'node:assert/strict';
import * as T from 'three';
import {createProcess7,processStep} from './process7.js';

const scene=new T.Scene(),cell=createProcess7(scene);
let cuts=0,maxBatches=0,tris=0,draws=new Set(),touches=new Set();
const expected=p=>p<.14?'clamp':p<.24?'approach':p<.54?'bore':p<.6?'exchange':p<.77?'dowel':p<.94?'probe':'release';
for(const i of [...Array(1001).keys(),44,308,752,910,190,405]){
  const p=i/1000,m=cell.update(p,20*p),{eye,target}=cell.view(p);
  assert.equal(processStep(p),expected(p));
  assert.ok(eye.distanceTo(target)>160&&eye.distanceTo(target)<400);
  assert.ok(cell.tip.toArray().every(Number.isFinite));
  if(m.stage==='bore'){
     // End of a full-height Ø12 tool is flush with the rear web and the
     // outer edge of the cutter traces the requested Ø97 register.
     assert.ok(Math.abs(cell.tip.y+18)<1e-6);
     assert.ok(Math.abs(Math.hypot(cell.tip.x,cell.tip.z)+6-48.5)<1e-6);
     cuts++;
  }
  if(m.stage==='dowel'&&m.cut){
    const a=(20+120*m.index)*Math.PI/180;
    assert.ok(Math.abs(cell.tip.x-54*Math.cos(a))<1e-6);
    assert.ok(Math.abs(cell.tip.z-54*Math.sin(a))<1e-6);
    assert.ok(cell.tip.y>=9-1e-6);
    if(cell.tip.y<9.01)draws.add(m.index)
  }
  if(m.check){
    assert.ok(Math.abs(Math.hypot(cell.tip.x,cell.tip.z)+2-48.5)<1e-6);
    touches.add(m.sample)
  }
  scene.updateMatrixWorld(true);
  let n=0,count=0;
  scene.traverseVisible(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite));
    if(!o.isMesh)return;
    n++;count+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count||1)
  });
  maxBatches=Math.max(n,maxBatches);tris=Math.max(count,tris)
}
assert.equal(draws.size,3);
assert.equal(touches.size,4);
assert.ok(maxBatches<96&&tris<210000);
console.log('Finish cell passed',{cuts,dowels:draws.size,contacts:touches.size,maxBatches,tris});
