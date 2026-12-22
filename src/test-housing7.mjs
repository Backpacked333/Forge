// Check that the downloadable CAD and the renderable solids agree, including
// the 3 x indexing bores, the retained pilots and the ring seat.
import './test-reader.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {readCAD} from './cad-reader.js'
import {createHousing,getHousingGeometry} from './housing7.js'
const variants=[['final','RX-5.step',171865.666],['base','RX-5-base.step',176995.823]]
const volumes=[]
for(const [name,filename,nominal] of variants){
 const src=readFileSync(new URL('assets/examples/'+filename,import.meta.url))
 const cad=await readCAD(new File([src],filename))
 assert.ok(cad.closed&&cad.solids===1)
 assert.ok(cad.dims.every((d,i)=>Math.abs(d-[118,118,41][i])<.025))
 assert.ok(Math.abs(nominal-cad.volume)<nominal*.0002)
 const body=createHousing(name)
 const g=getHousingGeometry(name),p=g.getAttribute('position')
 assert.equal(g.index,null)
 const a=new Vector3(),b=new Vector3(),c=new Vector3()
 let volume=0
 for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
   volume+=a.dot(b.cross(c))/6
 }
 assert.ok(Math.abs(volume-nominal)<.0002*nominal)
 volumes.push(volume)
 const ray=new Raycaster()
 function at(r,t){
   ray.set(new Vector3(r*Math.cos(t*Math.PI/180),25,r*Math.sin(t*Math.PI/180)),new Vector3(0,-1,0))
   return ray.intersectObject(body)[0]?.point.y
 }
 for(let t=0;t<360;t+=40){
   assert.equal(at(54,t),2)
   assert.equal(at(54,t+20),name==='final'&&t%120===0?9:15)
   assert.equal(at(45,t),-18)
   assert.equal(at(15.8,t),undefined)
   assert.equal(at(16.5,t),-18)
   if(name==='final')assert.equal(at(48.25,t),-18)
   else assert.ok(at(48.25,t)>14.5)
 }
}
assert.ok(Math.abs(volumes[1]-volumes[0]-5130.157)<1)
console.log('RX-5 CAD and rendered housing variants agree on envelope, volume, bore, 9 pilots and 3 indexing holes.')
import {readExample} from './example7.js';
const original=globalThis.fetch;
try{
 const calls=[];
 globalThis.fetch=async(url,options)=>{
   calls.push([url,options.cache]);
   if(calls.length===1)return new Response('Unavailable',{status:503});
   return new Response(readFileSync(new URL(url,import.meta.url)))
 };
 const part=await readExample('RX-5-base.step');
 assert.equal(part.data.closed,true);part.data.geometry.dispose();
 assert.deepEqual(calls.map(x=>x[1]),['default','reload']);
 await assert.rejects(readExample('local.step'),/Unknown example/);
 assert.equal(await readExample('BM-110.step',()=>{},()=>false),null);
 assert.equal(calls.length,2);
 console.log('Transient STEP failure recovered. Cancelled and unknown examples made no requests.');
}finally{globalThis.fetch=original}
