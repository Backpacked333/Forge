// The machinist's checks, on blocks with a pocket of known size cut into them.
import assert from 'node:assert/strict';
import {ShapeUtils,Vector2} from 'three';
import {readCAD} from './cad-reader.js';
import {study,answer} from './plan17.js';
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} should be near ${b}`);

// A rectangle, with corners of radius r, counterclockwise.
function rect(w,d,r=0,x=0,y=0,n=10){
 if(!r)return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>new Vector2(x+a*w/2,y+b*d/2));
 return [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].flatMap(([a,b,q])=>Array.from({length:n+1},(_,i)=>{const t=(q+i/n)*Math.PI/2;return new Vector2(x+a*(w/2-r)+r*Math.cos(t),y+b*(d/2-r)+r*Math.sin(t))}))
}
// A block with pockets from the top. Floor 0 makes them windows.
function block(outer,holes,H,floor){
 const out=[],tri=(a,b,c)=>out.push(...a,...b,...c),at=(p,z)=>[p.x,p.y,z];
 const wall=(l,lo,hi,s)=>l.forEach((p,i)=>{const q=l[(i+1)%l.length];if(s>0){tri(at(p,lo),at(q,lo),at(q,hi));tri(at(p,lo),at(q,hi),at(p,hi))}else{tri(at(p,lo),at(q,hi),at(q,lo));tri(at(p,lo),at(p,hi),at(q,hi))}});
 const cap=(l,hs,z,s)=>{const cut=hs.map(h=>[...h].reverse()),all=[l,...cut].flat();for(const [a,b,c] of ShapeUtils.triangulateShape(l,cut))s>0?tri(at(all[a],z),at(all[b],z),at(all[c],z)):tri(at(all[a],z),at(all[c],z),at(all[b],z))};
 wall(outer,0,H,1);cap(outer,holes,H,1);cap(outer,floor?[]:holes,0,-1);
 for(const h of holes){wall(h,floor,H,-1);if(floor)cap(h,[],floor,1)}
 return out
}
async function part(tris,turn=p=>p){
 const n=tris.length/9,b=new DataView(new ArrayBuffer(84+50*n));b.setUint32(80,n,true);
 for(let f=0;f<n;f++)for(let i=0;i<3;i++)turn(tris.slice(9*f+3*i,9*f+3*i+3)).forEach((v,k)=>b.setFloat32(96+50*f+12*i+4*k,v,true));
 const s=study(await readCAD(new File([b.buffer],'block.stl')));assert.ok(s.check,s.stop?.title);return s
}
const say=(s,k)=>answer(s).checks.find(c=>c.key===k),box=rect(100,70);

// A square pocket: four sharp corners, 20 deep. Its floor edges are no trouble.
{
 const s=await part(block(box,[rect(50,40)],30,10)),c=s.check,a=answer(s);
 assert.equal(c.sharp.count,4);near(c.sharp.deep,20,.1);assert.equal(c.slot,null);assert.equal(c.thin,null);
 assert.equal(a.verdict,'change');assert.match(a.title,/with one change/);assert.ok(a.each);
 // 20 deep takes a 5 mm cutter, so a radius of 2.5.
 assert.match(say(s,'corner').title,/^Four inside corners are sharp/);assert.match(say(s,'corner').text,/2\.5 mm or more/);
 // Four edges, each standing on a corner of the pocket.
 for(const [p,q] of c.sharp.lines)for(const v of [p,q]){near(Math.abs(v[0]),25,.01);near(Math.abs(v[1]),20,.01)}
 // It makes no difference how the file is turned.
 const t=await part(block(box,[rect(50,40)],30,10),([x,y,z])=>[z,x,y]);
 assert.equal(t.check.sharp.count,4);near(t.check.sharp.deep,20,.1);
 const tilt=await part(block(box,[rect(50,40)],30,10),([x,y,z])=>[x*.8-y*.6,x*.6+y*.8,z]);assert.equal(tilt.check.sharp.count,4)
}
// A window can be cut from both ends, so the cutter only has to go halfway.
near((await part(block(box,[rect(50,40)],30,0))).check.sharp.deep,15,.1);
// A notch that is open at the side can be cut from the side. No sharp corner.
{
 const L=[[50,35],[-50,35],[-50,-35],[-15,-35],[-15,0],[15,0],[15,-35],[50,-35]].map(p=>new Vector2(...p));
 const c=(await part(block(L,[],30,0))).check;assert.equal(c.sharp,null)
}
// Rounded corners: the radius is read back, and judged against the depth.
for(const [r,ok] of [[4,''],[2,'ask'],[1,'change']]){
 const s=await part(block(box,[rect(50,40,r)],30,10)),t=s.check.tight,row=say(s,'corner');
 assert.equal(s.check.sharp,null);assert.equal(t.count,4);near(t.r,r,r*.03,'radius');assert.equal(row.ok,ok,`R${r}`);
 if(ok){near(t.worst.deep,20,.1);assert.equal(t.slow,4);assert.ok(t.faces.length>=4*10*2)}
}
// Coarse curves are still curves: a quarter turn in only three steps.
{const c=(await part(block(box,[rect(50,40,8,0,0,3)],30,10))).check;assert.equal(c.sharp,null);near(c.tight.r,8,.3)}
// A round hole is drilled or bored. It has no corners and is not a slot.
{
 const ring=(r,x)=>Array.from({length:48},(_,i)=>new Vector2(x+r*Math.cos(i*Math.PI/24),r*Math.sin(i*Math.PI/24)));
 const s=await part(block(box,[ring(2.1,-25),ring(2.1,25)],30,0)),c=s.check;
 assert.equal(c.sharp,null);assert.equal(c.tight,null);assert.equal(c.slot,null);
 assert.equal(say(s,'hole').ok,'ask');assert.match(say(s,'hole').title,/long and thin/);
 const short=await part(block(box,[ring(2.1,-25),ring(2.1,25)],18,0));assert.match(say(short,'hole').text,/^Two holes are 4\.2 mm wide.*M5/)
}
// A slot 3 wide and 24 deep, with round ends.
{
 const s=await part(block(box,[rect(60,3,1.499)],30,6)),c=s.check;
 near(c.slot.wide,3,.05);near(c.slot.deep,24,.2);assert.equal(say(s,'slot').ok,'ask');assert.ok(c.slot.faces.length);
 assert.equal((await part(block(box,[rect(60,12,5.9)],30,6))).check.slot,null)
}
// Two pockets with 1.5 mm left between them, 20 tall. Then a sound 6 mm.
{
 const wall=async t=>part(block(box,[rect(30,40,5,-15-t/2),rect(30,40,5,15+t/2)],30,10));
 const s=await wall(1.5),c=s.check.thin,row=say(s,'wall');near(c.thick,1.5,.02);near(c.tall,20,.2);assert.equal(row.ok,'ask');assert.match(row.text,/1\.5 mm thick and 20 mm tall/);
 // Only the wall and the start of its curves light up, not the rest.
 const g=s.model.geometry.attributes.position.array,k=100/3.5;for(const f of c.faces)near(Math.abs((g[9*f]+g[9*f+3]+g[9*f+6])/3*k),.75,.4);
 assert.ok(c.faces.length);
 const good=await wall(6);assert.equal(good.check.thin,null);assert.equal(say(good,'wall').ok,'');near(good.check.least,5,1.1)
}
// A floor of half a millimeter.
{const c=(await part(block(box,[rect(50,40,6)],30,.5))).check;near(c.thin.thick,.5,.02);assert.equal(c.thin.tall,null)}
console.log('Machinist checks: corners, gaps, walls and holes measured on known shapes.');
