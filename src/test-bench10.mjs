import assert from 'node:assert/strict'
import * as T from 'three'
import {createBench10,benchState} from './bench10.js'
const root=new T.Group(),rig=createBench10(root)
const check=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,`${x} vs ${y}`)
const camera=new T.PerspectiveCamera(34,1.35,1,4000)
const drive=root.getObjectByName('Input codewheel')
const brake=root.getObjectByName('Output codewheel')
const input=root.getObjectByName('18T sun and input shaft')
const output=root.getObjectByName('Output spider')
const shell=root.getObjectByName('Lower housing')
const ram=root.getObjectByName('Clamping ram')
const guard=root.getObjectByName('Retracting interlocked screen')
const servo=root.getObjectByName('Servo slide')
const absorber=root.getObjectByName('Brake slide')
let passed=0,reverse=0,moving=0,maxShift=0,pos=0,rot=0,lastEye=null
for(let i=0;i<=1000;i++){
 const p=i/1000,r=rig.update({p,t:17*p,serial:'RX-042',shim:175,gap:224})
 assert.ok(r.stage.length>0)
 assert.deepEqual(r,benchState(p))
 check(r.input,r.output*5)
 assert.equal(r.complete,p>=.89)
 assert.ok(r.torque>=0&&r.torque<=8)
 if(r.torque>0)assert.ok(r.direction)
 if(r.direction){
   moving++
   assert.ok(r.guarded&&r.guard===1)
   check(guard.position.y,0);check(r.clamp,1);check(r.dock,1)
   check(ram.position.y,0);check(servo.position.x,0);check(absorber.position.x,0)
   if(r.direction<0)reverse++
 }
 assert.ok(r.travelIn>=rot-1e-6)
 if(r.complete)passed++
 rot=r.travelIn
 check(input.rotation.y,drive.rotation.x)
 check(output.rotation.y,brake.rotation.x)
 check(input.rotation.y,output.rotation.y*5)
 check(shell.rotation.y,0)
 check(servo.position.x,-absorber.position.x)
 check(guard.position.y,-237*(1-r.guard))
 const {eye,target}=rig.view()
 if(lastEye)maxShift=Math.max(maxShift,lastEye.distanceTo(eye))
 lastEye=eye
 camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld()
 for(const x of [-53,53]){
   for(const point of [[x,-96,83],[-72+servo.position.x,28,0],[81+absorber.position.x,28,0],[-22,60,0],[11,59,22]]){
      const q=new T.Vector3(...point).project(camera)
      assert.ok(Math.abs(q.x)<.95&&Math.abs(q.y)<.95&&q.z<1&&q.z>0)
      pos++
   }
 }
}
assert.ok(maxShift<7)
assert.equal(moving,560)
assert.equal(reverse,250)
assert.equal(passed,111)
for(const t of [.56,.60,.61]){
 const data=benchState(t);check(data.input,5);check(data.output,1);check(data.torque,0)
}
for(const t of [.4,.47,.73,.77])check(benchState(t).torque,8)
const done=rig.update({p:1})
check(done.input,0);check(done.output,0);check(done.travelOut,2);check(done.travelIn,10);check(done.dock,0);check(done.clamp,0)
for(let i=0;i<=100;i++){
  const p=((i*37)%101)/100
  assert.deepEqual(rig.update({p,t:-i}),benchState(p))
}
let meshes=0,triangles=0
root.updateMatrixWorld(true)
root.traverseVisible(o=>{
 if(!o.isMesh)return
 assert.ok(o.matrixWorld.elements.every(Number.isFinite))
 meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3
})
assert.ok(meshes<175&&triangles<275000)
console.log('Acceptance test rig passed',{moving,reverse,projectedWitnesses:pos,maxShift,meshes,triangles})
assert.deepEqual(benchState(.56).pulses,{input:240,output:48})
assert.deepEqual(done.forward,{input:240,output:48})
assert.deepEqual(done.reverse,done.forward)
assert.deepEqual(done.pulses,{input:480,output:96})
