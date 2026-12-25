// The front door has to tell the truth about shapes nobody has prepared, so
// this builds parts with known answers and checks each one, then the examples.
import './test-reader.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,BufferGeometry,Float32BufferAttribute,LatheGeometry,Vector2} from 'three';
import {readCAD} from './cad-reader.js';
import {study,answer,exact} from './plan17.js';
import {simulate,quote} from './cell14.js';
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,`${a} should be near ${b}`);

// Write triangles as an STL and read them back the way a visitor's file is read.
async function stl(tris,name='part.stl'){
 const n=tris.length/9,b=new DataView(new ArrayBuffer(84+50*n));b.setUint32(80,n,true);
 for(let f=0;f<n;f++)for(let i=0;i<9;i++)b.setFloat32(96+50*f+4*i,tris[9*f+i],true);
 return readCAD(new File([b.buffer],name))
}
const flat=g=>{const q=g.index?g.toNonIndexed():g;return [...q.attributes.position.array]};
// A ring or a cup: the outline of half its section, turned around Z.
const turned=points=>{const a=flat(new LatheGeometry([...points,points[0]].map(p=>new Vector2(...p)),96)),out=[];
 for(let i=0;i<a.length;i+=9){const t=[0,3,6].map(k=>[a[i+k],-a[i+k+2],a[i+k+1]]),u=t[1].map((v,k)=>v-t[0][k]),w=t[2].map((v,k)=>v-t[0][k]);
  if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-6)out.push(...t.flat())}
 return out};
// An outline pushed along Y. Convex pieces share no faces, so give the outline as a triangle list.
function pushed(outline,tris,length){
 const out=[],at=(i,y)=>[outline[i][0],y,outline[i][1]];
 for(const [a,b,c] of tris){out.push(...at(a,0),...at(b,0),...at(c,0),...at(a,length),...at(c,length),...at(b,length))}
 outline.forEach((_,i)=>{const j=(i+1)%outline.length;out.push(...at(i,0),...at(i,length),...at(j,0),...at(j,0),...at(i,length),...at(j,length))});
 return out
}

// A plain block: everything but its underside opens upward.
{
 const box=study(await stl(flat(new BoxGeometry(80,60,30)))),r=box.reach,a=answer(box);
 assert.equal(r.up[1],'Z');assert.equal(r.blocked,0);assert.equal(r.sides.length,0);
 near(r.under,80*60/(2*(80*60+80*30+60*30)),.01);near(r.top+r.under,1,.001);
 assert.equal(a.verdict,'yes');assert.deepEqual(a.steps.map(s=>s.key),['hold','top','under']);
 assert.match(a.steps[2].text,/two flat sides/);assert.deepEqual(a.asks.map(q=>q.key),['units']);
 // Standing on end in the file, it still gets laid on its broad side.
 assert.equal(study(await stl(flat(new BoxGeometry(30,80,60)))).reach.up[1],'X');
}
// A ring with a groove cut inside its bore. No straight line reaches the
// outer wall of the groove, and that must cost it its price.
{
 const ring=study(await stl(turned([[20,0],[40,0],[40,40],[20,40],[20,24],[32,24],[32,20],[20,20]]))),a=answer(ring);
 assert.ok(ring.reach.blocked>.03,'the hidden groove was missed: '+ring.reach.blocked);
 assert.equal(a.verdict,'blocked');assert.equal(a.each,null);assert.ok(a.asks.some(q=>q.key==='blocked'));
 // The red faces are the ones deep in the groove, and only those.
 const g=ring.model.geometry.attributes.position.array,k=80/3.5;let red=0;
 ring.reach.faces.forEach((v,f)=>{if(v!==4)return;red++;for(let i=0;i<3;i++){const p=9*f+3*i,z=g[p+1]*k+20;assert.ok(z>19.5&&z<24.5&&Math.hypot(g[p],g[p+2])*k<32.5)}});
 assert.ok(red);
 // The same ring without the groove is easy, and is held by its rim.
 const open=answer(study(await stl(turned([[20,0],[40,0],[40,40],[20,40]]))));
 assert.equal(open.verdict,'yes');assert.match(open.steps.at(-1).text,/three jaws/);
}
// A slot in the side of a block, open to the left. It takes one tilt.
{
 const s=study(await stl(pushed([[0,0],[80,0],[80,40],[0,40],[0,26],[30,26],[30,14],[0,14]],[[0,1,6],[0,6,7],[1,2,6],[2,5,6],[2,3,5],[3,4,5]],70))),a=answer(s);
 assert.ok(s.model.closed&&s.model.volume,'the slotted block is not a solid');
 assert.equal(s.reach.blocked,0);assert.equal(s.reach.sides.length,1);assert.equal(a.steps[2].key,'side');assert.equal(a.verdict,'yes');
}
// Files that nobody could plan from are refused with a reason, not a price.
{
 const box=flat(new BoxGeometry(80,60,30)),two=[...box,...box.map((v,i)=>i%3?v:v+200)];
 for(const [tris,title] of [[box.slice(9),/isn’t closed/],[two,/more than one part/],[box.map(v=>v/40),/units/]]){
  const a=answer(study(await stl(tris)));assert.equal(a.verdict,'stop');assert.match(a.title,title);assert.equal(a.each,undefined);assert.equal(a.steps.length+a.checks.length,0)
 }
 const big=answer(study(await stl(box.map(v=>v*8))));assert.equal(big.verdict,'stop');assert.match(big.title,/too big/)
}

const load=async f=>study(await readCAD(new File([readFileSync(new URL('assets/examples/'+f,import.meta.url))],f)));
const mount=await load('BM-110.step'),impeller=await load('AX-76.stl'),plate=await load('LP-240.stl'),housing=await load('RX-5.step'),box=await load('SB-112.stl');
// One part never has two prices: the overnight cell asks the same for this one.
{
 const a=answer(mount,{metal:'al',qty:50}),cell=quote(simulate({cycle:a.cut,qty:50,metal:'al',grams:301.7/.35990876879099154}));
 near(a.each,cell.each,.01);near(a.order,a.each*50,.01);assert.equal(a.seat,42);
 assert.match(a.steps[1].text,/seven round holes/);
 for(let i=1;i<exact.length;i++)assert.ok(answer(mount,{limit:i}).each>answer(mount,{limit:i-1}).each);
 assert.ok(answer(mount,{qty:1}).each>answer(mount,{qty:200}).each&&answer(mount,{metal:'ss'}).each>answer(mount,{metal:'al'}).each);
}
// With too few directions the impeller looked impossible. It is only hard.
assert.equal(impeller.reach.blocked,0);assert.equal(answer(impeller).verdict,'hard');assert.equal(answer(impeller).checks.find(c=>c.key==='slot').ok,'ask');
// Nothing about the examples has to change. The mount's pockets have radii of 5 and 3.95.
for(const part of [mount,impeller,plate,housing])assert.ok(!part.check.sharp&&!part.check.slot&&!part.check.thin&&!part.check.tight.slow);
assert.ok(answer(plate).asks.some(q=>q.key==='laser'));assert.equal(answer(plate).jaws,false);
assert.match(answer(housing).steps.at(-1).text,/three jaws.*nine round holes/);
// The sensor box is wrong on purpose. Every check has something to say.
{const a=answer(box);assert.equal(a.verdict,'change');assert.deepEqual(a.checks.map(c=>c.ok),['change','ask','ask','ask']);assert.equal(a.checks.filter(c=>c.show).length,3);assert.match(a.checks[3].text,/Four holes.*M3/)}
for(const part of [mount,impeller,plate,housing,box])for(const metal of ['al','ss']){
 const r=part.reach,a=answer(part,{metal});near(r.top+r.side+r.under+r.blocked,1,.005);assert.equal(r.faces.length,part.model.faces);
 assert.ok(!/undefined|NaN|null/.test(JSON.stringify([a.title,a.text,a.steps,a.asks,a.checks.map(c=>[c.title,c.text])])));
}
console.log('Front door: reach, plan, questions and price agree.');
