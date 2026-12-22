// Mechanical animation checks in the full presentation model's coordinates.
// The checks cover the rendered pitch motion and nominal section, not loads.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createReducer} from './reducer7.js'
const {root,update,anchors}=createReducer(new T.Group())
const get=name=>root.children.find(o=>o.name.startsWith(name))
const sun=get('18T'),planets=get('Three'),ring=get('72T'),carrier=get('Output spider')
const shim=get('Selective'),bearing=get('Output bearing'),lid=get('Bearing retainer')
const close=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`)
const pi=Math.PI,tau=2*pi
const dim=(g)=>new T.Box3().setFromObject(g,true)
const p=new T.Vector3()
let tris=0
root.traverse(o=>{
 if(!o.geometry)return
 const {position,normal}=o.geometry.attributes
 assert.ok(position.array.every(Number.isFinite))
 if(normal)assert.ok(normal.array.every(Number.isFinite))
 tris+=(o.geometry.index?.count||position.count)/3
})
assert.ok(tris<200000)
close(dim(root).min.y,-37)
close(dim(root).max.y,42)
assert.equal(planets.children.length,3)
assert.equal(get('M4').children.length,9)
function profile(part,rmin,rmax){
  const seen=new Map()
  // Deduplicate the two sets of side-wall vertices of each gear.
  for(const child of part.children) {
     const attr=child.geometry.attributes.position
     for(let i=0;i<attr.count;i++){
       p.fromBufferAttribute(attr,i)
       const r=Math.hypot(p.x,p.z)
       if(r+1e-5<rmin||r-1e-5>rmax||p.y>=0||p.y<=-17.96||p.y===-12)continue
       const angle=(Math.atan2(-p.z,p.x)+tau)%tau
       seen.set(Math.round(angle*1e6),[angle,r])
     }
  }
  return [...seen.values()].sort((a,b)=>a[0]-b[0])
}
function countTeeth(profile,threshold){
 let n=0
 for(let i=0;i<profile.length;i++){
   if(profile[i][1]<threshold&&profile[(i+1)%profile.length][1]>=threshold)n++
 }
 return n
}
const outside=profile(ring,43,47.1),inside=profile(sun,9.5,12.5)
assert.equal(countTeeth(inside,11.25),18)
assert.equal(countTeeth(outside,45),72)
for(const planet of planets.children)assert.equal(countTeeth(profile(planet,15,18.125),16.875),27)
for(let j=0;j<=720;j++){
 const angle=5*tau*j/720
 update({angle,open:1})
 assert.equal(lid.visible,false)
 close(sun.rotation.y,angle)
 close(carrier.rotation.y,angle/5)
 close(ring.rotation.y,0)
 for(const planet of planets.children) {
   planet.getWorldPosition(p)
   close(Math.hypot(p.x,p.z),28.125)
   const psi=planets.rotation.y,relative=planet.rotation.y
   // Pitch-line velocity at both opposing contacts.
   close((angle-psi)*18+relative*27,0)
   close(psi*72+relative*27,0)
 }
}
for(const [gap,s] of [[190,150],[.24,.2],[.295,.25],[.205,.175]]){
 update({gap,shim:s})
 close(dim(shim).min.y,dim(bearing).max.y)
 close(26.24-dim(shim).max.y,(gap-s)/(gap>1?1000:1))
}
for(const focus of ['','case','shim','gears','lid','carrier'])for(let i=0;i<=100;i++){
 const v=i/100
 update({angle:12*v,focus,isolate:v,open:0,explode:v})
 for(const pt of Object.values(anchors))assert.ok(pt.toArray().every(Number.isFinite))
 if(focus==='case'&&v===1)assert.equal(root.children.filter(o=>o.visible).length,1)
}
for(let i=0;i<=200;i++){
  const e=i/200
  update({assembly:true,explode:e})
  const stack=['Input bearing','Lower housing','72T','Orbit','Three','Output spider','Output bearing','Selective','Bearing retainer','M4']
  const offsets=stack.map(k=>get(k).position.y-(k==='Selective'?26:0))
  for(let j=1;j<offsets.length;j++)assert.ok(offsets[j]>=offsets[j-1]-1e-6)
  close(offsets.at(-1)-offsets[1],148*e)
}
update({explode:1})
assert.ok(dim(root).max.y<105&&dim(root).min.y>-105)

// Sample clearance over a whole repeating tooth engagement. In the orbit
// frame the planet centre is fixed. Test each of its tooth-wall vertices
// against the actual piecewise-linear inner and outer profiles.
const planet=profile(planets.children[0],15,18.125)
function radius(shape,theta){
 theta=(theta+tau)%tau
 let lo=0,hi=shape.length-1
 while(lo<hi){
   const mid=(lo+hi)>>1
   if(shape[mid][0]<theta)lo=mid+1
   else hi=mid
 }
 if(theta>shape[lo][0])lo=0
 const [t0,r0]=shape[(lo+shape.length-1)%shape.length],[t1,r1]=shape[lo]
 return r0*r1*Math.sin(t1-t0)/(r1*Math.sin(t1-theta)+r0*Math.sin(theta-t0))
}
for(let i=0;i<=180;i++){
 const sunAngle=i*tau/(18*180),planetAngle=-sunAngle*18/27,ringAngle=-sunAngle*18/72
 for(const [a,r] of planet){
    const x=r*Math.cos(a+planetAngle)+28.125,z=r*Math.sin(a+planetAngle),theta=Math.atan2(z,x),curr=Math.hypot(x,z)
    assert.ok(curr>radius(inside,theta-sunAngle))
    assert.ok(curr<radius(outside,theta-ringAngle))
 }
}
console.log('RX-5 model passed',{tris,kinematicPoses:721,transitionPoses:606,assemblyPoses:201,engagementPoses:181})
