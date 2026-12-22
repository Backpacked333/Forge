// Run from src with node test-reader.mjs. Exercise the real STEP worker and
// WASM reader in an offline JS context, including the example CAD file.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {readCAD} from './cad-reader.js';

globalThis.document={baseURI:new URL('./',import.meta.url).href};
globalThis.Worker=class OfflineReader{
  constructor(location){
    let context=vm.createContext({
      URL,location,console,TextDecoder,TextEncoder,performance,setTimeout,clearTimeout,
      importScripts:path=>vm.runInContext(readFileSync(new URL(path,location),'utf8'),context),
      fetch:async path=>new Response(readFileSync(new URL(path,location))),
      postMessage:data=>this.onmessage({data}),
    });
    context.self=context;
    vm.runInContext(readFileSync(location,'utf8'),context);
    this.postMessage=data=>context.onmessage({data});
  }
  terminate(){}
};

const mount=readFileSync(new URL('assets/examples/BM-110.step',import.meta.url));
const checkpoints=[];
const part=await readCAD(new File([mount],'BM-110.stp'),v=>checkpoints.push(v));
console.log('Bearing mount',JSON.stringify({...part,geometry:undefined}),checkpoints);
assert.equal(part.format,'STEP');
assert.ok(part.faces>1000&&part.faces<=200000);
assert.ok(part.closed);
assert.equal(part.solids,1);
assert.ok(Math.abs(part.volume/111749.1802823-1)<.002);
assert.deepEqual(part.dims.map(Math.round),[110,86,28]);
assert.equal(part.geometry.index,null);
assert.equal(part.geometry.attributes.position.count,part.faces*3);
assert.equal(checkpoints.at(-1),1);
assert.ok(checkpoints.every((v,i)=>!i||checkpoints[i-1]<v));

const xyz=[[0,0,0],[10,0,0],[0,10,0],[0,0,10]];
const tri=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
let ascii=['solid tetrahedron'],obj=xyz.map(p=>'v '+p.join(' '));
for(let face of tri){
  ascii.push('facet normal 0 0 1','outer loop',...face.map(i=>'vertex '+xyz[i].join(' ')),'endloop','endfacet');
  obj.push('f '+face.map(i=>i+1).join(' '));
}
ascii.push('endsolid tetrahedron');
for(let [file,name] of [[ascii,'demo.stl'],[obj,'demo.obj']]){
  let r=await readCAD(new File([file.join('\n')],name));
  assert.ok(r.closed);assert.equal(r.solids,1);
  assert.ok(Math.abs(r.volume-1000/6)<1e-8)
}
let s=await readCAD(new File([obj.slice(0,-1).join('\n')],'open.obj'));
assert.ok(!s.closed);assert.equal(s.volume,null);
for(const f of ['broken.step','broken.stl','broken.obj','other.zip'])await assert.rejects(readCAD(new File(['broken'],f)));
console.log('STEP, STL, OBJ and malformed file checks passed.');


// Independent triangle records must preserve seams and keep distinct solids
// separate. Binary STL has no unit declaration.
function binary(parts){
  const bytes=new ArrayBuffer(84+parts*tri.length*50);
  const view=new DataView(bytes);
  view.setUint32(80,parts*tri.length,true);
  for(let j=0;j<parts;j++)for(let i=0;i<tri.length;i++){
    let offset=84+(j*tri.length+i)*50+12;
    for(let id of tri[i])for(let k=0;k<3;k++){
      view.setFloat32(offset,xyz[id][k]+(k===0?j*14:0),true);
      offset+=4;
    }
  }
  return bytes;
}
const twin=await readCAD(new File([binary(2)],'pair.stl'));
assert.equal(twin.solids,2);
assert.ok(twin.closed);
assert.ok(Math.abs(twin.volume-1000/3)<1e-8);
const invalid=binary(1);
new DataView(invalid).setFloat32(96,NaN,true);
await assert.rejects(readCAD(new File([invalid],'invalid.stl')));
await assert.rejects(readCAD(new File(['v 0 0 0\nv 0 1 0\nv 1 1 0\nf 1 2 6'],'index.obj')));
await assert.rejects(readCAD({name:'large.step',size:16777217,arrayBuffer:()=>{throw new Error('Should not read this file')}}),/16 MB/);
console.log('Binary STL, connected shells and input limits passed.');

