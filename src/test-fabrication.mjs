import * as T from 'three';
import assert from 'node:assert/strict';
import {createFabrication} from './fabrication.js';
const material=new T.MeshStandardMaterial({color:0x98a8b4,metalness:.6});
const stockMaterial=material.clone();
const shape=new T.Shape();
shape.moveTo(-.9,-.67);shape.lineTo(.44,-.67);
shape.quadraticCurveTo(.9,-.66,.9,-.28);
shape.lineTo(.9,.67);shape.lineTo(-.9,.67);shape.closePath();
for (const [x,y,r] of [[0,0,.255],[-.66,.4,.08],[-.66,-.4,.08],[.66,.4,.08],[.57,-.37,.08]]){
   let loop=new T.Path();loop.absarc(x,y,r,0,2*Math.PI,true);shape.holes.push(loop)
}
const sheet=new T.ExtrudeGeometry(shape,{depth:.098,curveSegments:56,bevelEnabled:false}).rotateX(-Math.PI/2).center();
const root=new T.Group();
let updates=0;
const scene=new T.Scene();scene.add(root);
for(let geometry of [sheet,new T.SphereGeometry(.9,220,135),new T.BoxGeometry(.89,.9,1.8),new T.TorusGeometry(.61,.28,80,200).rotateX(Math.PI/2).toNonIndexed()]){
  geometry.computeBoundingBox();
  let size=geometry.boundingBox.getSize(new T.Vector3()).toArray();
  for(let method of ['cnc','laser','polymer','metal']){
    let job={method,size,stock:size.map(u=>u*1.175),geometry,material,stockMaterial};
    let disposed=0;
    const note=()=>disposed++;
    for(let obj of [geometry,material,stockMaterial])obj.addEventListener('dispose',note);
    let fab=createFabrication(root,job);
    assert.ok(fab.profileCount>0);
    if(geometry===sheet)assert.equal(fab.profileCount,6);
    assert.equal(fab.passes>0,method==='cnc');
    const add=['polymer','metal'].includes(method);
    assert.equal(fab.layers>0,add);
    let item;
    root.traverse(o=>{if(o.geometry===geometry)item=o});
    assert.ok(item);
    if(add){
      const shader={...T.ShaderLib.physical,uniforms:{}};
      item.material.onBeforeCompile(shader);
      assert.ok(shader.fragmentShader.includes('partLocalY>sectionY'));
      assert.ok(shader.vertexShader.includes('partLocalY=position.y'))
    }
    const points=Array.from({length:101},(_,i)=>i/100).concat([.68,.16,.69,.99,1]);
    for(let p of points){
      fab.update(p,p*10);updates++;
      assert.ok(fab.tip.toArray().every(Number.isFinite));
      root.updateMatrixWorld(true);
      root.traverseVisible(o=>{
        assert.ok(o.matrixWorld.elements.every(Number.isFinite));
        if(o.geometry&&o.geometry!==geometry&&!o.geometry.boundingBox){
          o.geometry.computeBoundingBox();
          if(o.geometry.attributes.position.count)assert.ok(Number.isFinite(o.geometry.boundingBox.min.x))
        }
      })
    }
    assert.ok(item.visible);
    assert.ok(fab.tip.y>size[1]);
    fab.update(.5,2,false);let hasPart=false;
    root.traverseVisible(o=>{if(o.geometry===geometry)hasPart=true});
    assert.ok(!hasPart);assert.ok(fab.tip.y>size[1]);
    fab.dispose();assert.equal(disposed,0);assert.equal(root.children.length,0);
    for(let obj of [geometry,material,stockMaterial])obj.removeEventListener('dispose',note);
  }
}
console.log('Fabrication checks passed',updates,'poses, 4 methods, 4 solids.');
