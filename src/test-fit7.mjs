import assert from 'node:assert/strict';
import * as T from 'three';
import {createFit7} from './fit7.js';
const root=new T.Scene(),v=createFit7(root);
assert.equal(v.exaggeration,20);
assert.deepEqual(v.update({p:.48}),{trial:true,thickness:.2,reading:-.01,accepted:false});
assert.deepEqual(v.update({p:.90}),{trial:false,thickness:.15,reading:.04,accepted:true});
for(const measured of [.17,.18,.19,.20,.21,.22,.23,.24,.25,.26,.27,.28,.29,.3,.31]){
  for(const selected of [null,.15,.2,.25]){
    const r=v.update({p:1,t:0,gap:measured,shim:selected});
    const n=selected==null?null:Math.round((measured-selected)*100);
    assert.equal(r.reading,n==null?null:n/100);
    assert.equal(r.accepted,n>=3&&n<=7)
  }
}
const camera=new T.PerspectiveCamera(34,1.2,.1,250);
for(let i=0;i<=300;i++){
  const p=i/300;
  const state=v.update({p,t:p*14});
  let {target,eye}=v.view(p);
  camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
  root.updateMatrixWorld();
  if(state.reading!=null){
    const label=v.anchors.gap.clone().project(camera);
    assert.ok(Math.abs(label.x)<.95&&Math.abs(label.y)<.95);
    const shim=v.anchors.shim.clone().project(camera);
    assert.ok(Math.abs(shim.x)<.95&&Math.abs(shim.y)<.95)
  }
  root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
}
console.log('Bearing section passed 60 fits and 301 camera poses.');
for(let gap=180;gap<=310;gap++)for(const trialShim of [150,175,200,225,250]){
 const a=v.update({p:.513,gap:gap/1000,trialShim:trialShim/1000});
 assert.equal(a.reading,(gap-trialShim)/1000);assert.equal(a.accepted,gap-trialShim>=30&&gap-trialShim<=70)
}
console.log('655 manual shim trials passed.')
