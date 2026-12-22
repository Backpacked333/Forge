import * as T from 'three'
import assert from 'node:assert/strict'
import {createInspection} from './inspection6.js'
let samples=0
for(const size of [[1.8,.01,1.2],[1.8,.53,1.3],[1.5,1.8,1.8],[.01,1.8,.1]]){
  const geometry=new T.BoxGeometry(...size).toNonIndexed()
  const material=new T.MeshStandardMaterial()
  const parent=new T.Scene()
  const asset=createInspection(parent,{size,geometry,material})
  let disposed=0
  geometry.addEventListener('dispose',()=>disposed++)
  material.addEventListener('dispose',()=>disposed++)
  const meshes=[]
  parent.traverse(o=>{if(o.isMesh)meshes.push(o)})
  const exact=meshes.find(o=>o.geometry===geometry&&o.material===material)
  assert.ok(exact)
  let previous=-Infinity
  for(let i=0;i<=200;i++){
    const p=i/200
    asset.update(p,p*7,true)
    parent.updateMatrixWorld(true)
    const q=asset.tip
    assert.ok(exact.visible)
    assert.ok(q.x>3&&q.x<7)
    assert.ok(q.y>size[1], 'Part hits optical head')
    assert.ok(q.z>-.8&&q.z<0)
    const box=new T.Box3().setFromObject(exact)
    assert.ok(Math.abs(box.min.y)<1e-6&&Math.abs(box.max.y-size[1])<1e-6)
    if(p>=.16&&p<=.8){assert.ok(q.x>=previous);previous=q.x}
    assert.ok(exact.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(5,size[1]/2,0))<1e-6)
    if(p<=.01||p>=.99)assert.ok(q.y>1.9)
    samples++
  }
  asset.update(.5,0,false)
  parent.updateMatrixWorld(true)
  assert.ok(!exact.visible)
  // All static scan mechanics should clear the swept transport volume.
  for(const m of meshes){
    if(!m.visible)continue
    let pos=m.geometry.attributes.position,v=new T.Vector3()
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld)
      assert.ok(v.x>=3&&v.x<=7)
      assert.ok(Math.abs(v.z)>1.07||v.y>1.9||v.y<0,JSON.stringify(v))
    }
  }
  asset.dispose()
  assert.equal(parent.children.length,0)
  assert.equal(disposed,0)
  material.dispose()
  geometry.dispose()
}
console.log('Inspection carriage passed '+samples+' poses and idle clearances.')

