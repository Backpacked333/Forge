// The STEP reader tests supply a local Worker shim for the OCCT module.
import './test-reader.mjs';
import {readCAD} from './cad-reader.js';
import {analyzeGeometry} from './geometric7.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,CylinderGeometry,BoxGeometry} from 'three';
const eq=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<=tol,`${a} should be near ${b}`);
function validate(m){
 const r=analyzeGeometry(m);
 assert.equal(r.axes.length,6);assert.equal(r.limited,false);
 assert.deepEqual(r.axes.map(a=>a.axis),['+Z','-Z','+X','-X','+Y','-Y']);
 for(let a of r.axes){
    assert.ok(a.visible>=0&&a.visible<=1&&a.hidden>=0&&a.hidden<=1);
    assert.ok(a.flatArea>=0&&a.projectedArea>=0);
 }
 for(let f of r.features){
    assert.ok(f.label&&f.detail&&f.points.length);
    assert.deepEqual(f.point,f.points[0]);
    for(let p of f.points){
       assert.equal(p.length,3);
       for(let x of p)assert.ok(Math.abs(x)<=.90001)
    }
 }
 assert.ok(r.recommendation&&r.insights.length);
 return r;
}
async function load(name){
 return readCAD(new File([readFileSync(new URL('assets/examples/'+name,import.meta.url))],'anonymous.'+name.split('.')[1]));
}
const body=await load('BM-110.step');
const m=validate(body);
assert.equal(m.roundCount,7);assert.equal(m.steppedCount,5);
let [nose,bolt,post,groove]=m.features;
assert.equal(nose.kind,'step');eq(nose.diameter,42);eq(nose.bore,34);eq(nose.depth,11.3);
assert.equal(bolt.kind,'step');eq(bolt.diameter,14.5);eq(bolt.bore,8.5);eq(bolt.depth,7.45);
assert.equal(bolt.count,4);assert.equal(bolt.points.length,4);
for(let p of bolt.points){eq(Math.abs(p[0]),1.8*41/110);eq(Math.abs(p[2]),1.8*29/110)}
assert.equal(post.kind,'bore');assert.equal(post.count,2);eq(post.diameter,5);
assert.equal(groove.kind,'groove');eq(groove.width,1.4);eq(groove.depth,1.1);
assert.equal(m.planes[0].axis,'-Z');
const lp=validate(await load('LP-240.stl'));
assert.equal(lp.roundCount,15);assert.equal(lp.steppedCount,0);
assert.equal(lp.axes[0].hidden,0);
assert.deepEqual(lp.features.filter(f=>f.kind==='bore').map(f=>[f.count,f.diameter]),[[1,62],[4,8.5],[6,5.4],[4,4.6]]);
const impeller=validate(await load('AX-76.stl'));
assert.equal(impeller.roundCount,1);assert.equal(impeller.features[0].kind,'occlusion');
eq(impeller.features[1].diameter,8);eq(impeller.features[1].depth,23.25);
assert.ok(impeller.axes[0].hidden>.2&&impeller.axes[0].hidden<.3);
assert.ok(impeller.axes[0].visible>impeller.axes[1].visible);

// Rotate, reverse winding and scale. Geometry recognition must not depend
// on the fixture filename, world axis or winding convention.
for(const [axis,rotate,order] of [
 ['+X',g=>g.rotateZ(-Math.PI/2),[2,1,0]],
 ['-Z',g=>g.rotateX(Math.PI),[0,1,2]],
 ['+Y',g=>g.rotateX(-Math.PI/2),[0,2,1]]
]){
 const geometry=rotate(body.geometry.clone()),p=geometry.attributes.position.array;
 for(let i=0;i<p.length;i+=9)for(let j=i;j<i+3;j++)[p[j],p[j+3]]=[p[j+3],p[j]];
 const r=validate({...body,geometry,dims:order.map(k=>body.dims[k]*2)});
 assert.equal(r.roundCount,7);assert.equal(r.steppedCount,5);
 const primary=r.features.find(f=>f.kind==='step');
 assert.equal(primary.axis,axis);eq(primary.diameter,84);
}
const base=validate(await load('RX-5-base.step')),housing=validate(await load('RX-5.step'));
eq(base.features.find(f=>f.kind==='bore').diameter,96);
eq(housing.features.find(f=>f.kind==='bore').diameter,97);
assert.equal(housing.roundCount-base.roundCount,3);
assert.equal(housing.features.find(f=>f.kind==='bore'&&f.diameter===3).count,3);
const postOnly=new CylinderGeometry(.75,.75,3.5,32,1);
assert.equal(validate({geometry:postOnly,dims:[15,15,35],closed:true,volume:6000}).roundCount,0);
const cube=validate({geometry:new BoxGeometry(3.5,3.5,3.5),dims:[10,10,10],closed:true,volume:1000});
for(let axis of cube.axes){eq(axis.flatArea,100);eq(axis.hidden,0);eq(axis.visible,1/6)}
const plane=new BufferGeometry();
plane.setAttribute('position',new Float32BufferAttribute([-1.75,0,-1.75,1.75,0,-1.75,0,0,1.75],3));
assert.equal(validate({geometry:plane,dims:[100,100,0],closed:false,volume:null}).roundCount,0);
assert.equal(validate({...body,closed:false}).roundCount,0);
console.log('Geometry evidence passed all CAD examples, rotations, winding, scale and open-surface checks.');
import {planChecks,evaluateChecks} from './checks7.js';
for(const evidence of [m,lp,impeller,housing,base,cube]){
  for(const method of ['cnc','laser','metal','polymer']){
    for(let i=-1;i<evidence.features.length;i++){
      const p=planChecks({evidence,dims:[110,100,10]},method,i);
      const good=evaluateChecks(p),bad=evaluateChecks(p,true);
      assert.ok(good.pass&&good.count>=1);
      assert.ok(!bad.pass&&!bad.check.pass);
      assert.equal(good.count,bad.count);
      assert.equal(bad.rows.flatMap(r=>r.readings).filter(r=>!r.pass).length,1);
      assert.ok(bad.check.readings[0].value>bad.check.target+bad.check.tolerance);
      if(['step','bore','groove'].includes(evidence.features[i]?.kind))assert.equal(good.check.featureIndex,i);
    }
  }
}
const chosen=evaluateChecks(planChecks({evidence:m,dims:body.dims},'cnc',1));
assert.equal(chosen.check.count,4);assert.equal(chosen.check.target,14.5);
assert.equal(chosen.check.readings.length,4);assert.equal(chosen.count,19);
console.log('CAD-derived inspection checks, feature selection and simulated gauge faults passed.');
