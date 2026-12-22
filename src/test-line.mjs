import assert from 'node:assert/strict';
import * as T from 'three';
import {createLine} from './transfer-line.js';

let samples=0,maxBatches=0,maxTris=0;
for(let method of ['cnc','laser','metal','polymer']){
 for(let [size,stock] of [
   [[1.8,.38,1.44],[2.13,.56,1.67]],
   [[.65,1.8,1.8],[.97,1.86,2.13]],
   [[1.8,.004,.62],[2.13,.004,.88]]
 ]){
   const parent=new T.Scene(),geometry=new T.BoxGeometry(...size),material=new T.MeshStandardMaterial();
   let foreign=0;
   for(let obj of [geometry,material])obj.addEventListener('dispose',()=>foreign++);
   const line=createLine(parent,{id:'FG-1234AB',method,size,stock,material,geometry});
   let count=0,tris=0,target;
   parent.traverse(o=>{
      if(o.geometry===geometry)target=o;
      if(!o.isMesh)return;
      tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3;
      let array=o.instanceMatrix?.array||o.geometry.attributes.position.array;
      assert.ok(array.every(Number.isFinite));count++
   });
   maxBatches=Math.max(maxBatches,count);maxTris=Math.max(maxTris,tris);
   assert.ok(count<90);
   const pos=new T.Vector3();
   for(let [phase,start,end] of [['arrival',-5,-5],['load',-5,0],['make',0,0],['move',0,5],['inspect',5,5],['pack',5,15]]){
      let last=start;
      for(let i=0;i<=100;i++){
         line.update(phase,i/100,samples/50);samples++;
         assert.ok(line.position.x>=last-1e-5);
         if(!i)assert.equal(line.position.x,start);
         if(i===100)assert.equal(line.position.x,end);
         if(phase==='pack'&&i>=44&&i<=80)assert.equal(line.position.x,10);
         assert.equal(line.position.y,0);assert.equal(line.position.z,0);
         assert.equal(target.visible,phase==='move'||phase==='pack');
         target.getWorldPosition(pos);
         assert.equal(pos.x,line.position.x);assert.equal(pos.y,size[1]*.5);
         last=line.position.x
      }
   }
   line.dispose();assert.equal(parent.children.length,0);assert.equal(foreign,0);
   geometry.dispose();material.dispose()
 }
}
console.log({samples,maxBatches,maxTris});
