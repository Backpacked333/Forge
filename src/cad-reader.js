import {BufferAttribute,BufferGeometry} from 'three';
import {inspectMesh} from './meshcheck.js';

const limit=200000;
const fault=message=>{throw new Error(message)};
const tooLarge=()=>fault('Export a single part with at most 200,000 triangles.');
const malformed=()=>fault('Invalid coordinates or missing faces. Export a solid and try again.');

function step(buffer,progress){
  const header=new TextDecoder().decode(new Uint8Array(buffer,0,Math.min(2048,buffer.byteLength)));
  if(!header.includes('ISO-10303-21;'))fault('Choose an uncompressed STEP or STP file.');
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('assets/occt/worker.js',document.baseURI));
    const timer=setTimeout(()=>finish(null,'Import timed out. Try a smaller STEP file or a simplified STL.'),60000);
    function finish(result,message){
      worker.terminate();
      clearTimeout(timer);
      if(message)reject(new Error(message));
      else resolve(result);
    }
    worker.onerror=e=>{
      e.preventDefault();
      finish(null,'Could not load the STEP reader. Check your connection or try STL.');
    };
    worker.onmessage=({data})=>{
      if(data.progress)progress(data.progress);
      else finish(data,data.error);
    };
    worker.postMessage(buffer,[buffer]);
  })
}

// Read the vertex/face subset only. Do not fetch textures, materials or links.
function obj(buffer){
  const text=new TextDecoder().decode(buffer),positions=[],tris=[];
  if(text.includes('\0'))malformed();
  for(const [line] of text.matchAll(/[^\r\n]+/g)){
    const entry=line.split('#',1)[0].trim();
    if(!/^[vf]\s/.test(entry))continue;
    const args=entry.split(/\s+/);
    if(args[0]==='v'){
      if(args.length<4)malformed();
      if(positions.length>=limit*9)tooLarge();
      for(let i=1;i<4;i++)positions.push(Number(args[i]));
    }else{
      if(args.length<4)malformed();
      if(args.length>5)fault('Triangulate OBJ polygons with more than four edges before importing.');
      const ids=args.slice(1).map(str=>{
        const id=Number(str.split('/',1)[0]);
        if(!Number.isInteger(id)||!id)malformed();
        const idx=id<0?positions.length+3*id:(id-1)*3;
        if(idx<0||idx>=positions.length)malformed();
        return idx;
      });
      for(let j=2;j<ids.length;j++){
        if(tris.length>=limit*9)tooLarge();
        for(const i of [ids[0],ids[j-1],ids[j]])tris.push(positions[i],positions[i+1],positions[i+2]);
      }
    }
  }
  return {vertices:new Float64Array(tris)};
}

// Vertex welding affects only adjacency tests. Keep each input face at full
// resolution, including discontinuous shading normals at sharp STEP edges.
function topology(xyz,center,extent,precision){
  const n=xyz.length/9,parent=Int32Array.from({length:n},(_,i)=>i);
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  let solids=n,closed=true,oriented=true;
  const edges=new Map(),vertices=new Map();
  const quant=precision/extent;
  function vertex(i){
    const id=Math.round((xyz[i]-center[0])*quant)+','+Math.round((xyz[i+1]-center[1])*quant)+','+Math.round((xyz[i+2]-center[2])*quant);
    let idx=vertices.get(id);
    if(idx==null){idx=vertices.size;vertices.set(id,idx)}
    return idx;
  }
  function edge(a,b,f){
    if(a===b){closed=false;return}
    const key=Math.min(a,b)*xyz.length+Math.max(a,b);
    const prev=edges.get(key);
    if(prev===undefined){edges.set(key,(a<b?1:-1)*(f+1));return}
    if(!prev){closed=false;return}
    if((prev>0)===(a<b))oriented=false;
    edges.set(key,0);
    const i=root(f),j=root(Math.abs(prev)-1);
    if(i!==j){parent[i]=j;solids--}
  }
  for(let i=0;i<xyz.length;i+=9){
    const a=vertex(i),b=vertex(i+3),c=vertex(i+6),f=i/9;
    edge(a,b,f);edge(b,c,f);edge(c,a,f);
  }
  return {solids,closed:closed&&edges.size*2===n*3,oriented};
}

function measure({vertices:xyz,normals,bodies},format){
  if(!xyz.length||xyz.length%9)malformed();
  const faces=xyz.length/9;
  if(faces>limit)tooLarge();
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<xyz.length;i++){
    const v=xyz[i],k=i%3;
    if(!Number.isFinite(v)||Math.abs(v)>1e8)malformed();
    lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)
  }
  const dims=hi.map((v,k)=>v-lo[k]),center=lo.map((v,k)=>v+dims[k]/2);
  const extent=Math.max(...dims);
  if(extent<1e-7)malformed();
  const {solids,closed,oriented}=topology(xyz,center,extent,format==='STEP'?1e6:1e7);
  let area=0,signed=0;
  for(let i=0;i<xyz.length;i+=9){
    const a=xyz[i],b=xyz[i+1],c=xyz[i+2];
    const u=xyz[i+3]-a,v=xyz[i+4]-b,w=xyz[i+5]-c;
    const d=xyz[i+6]-a,e=xyz[i+7]-b,f=xyz[i+8]-c;
    const x=v*f-w*e,y=w*d-u*f,z=u*e-v*d;
    area+=Math.hypot(x,y,z)/2;
    signed+=((a-center[0])*x+(b-center[1])*y+(c-center[2])*z)/6
  }
  if(!area)malformed();
  const scale=3.5/extent,points=new Float32Array(xyz.length);
  for(let i=0;i<xyz.length;i+=3){
    points[i]=(xyz[i]-center[0])*scale;
    points[i+1]=(xyz[i+2]-center[2])*scale;
    points[i+2]=(center[1]-xyz[i+1])*scale;
    if(normals){
      const y=normals[i+1];normals[i+1]=normals[i+2];normals[i+2]=-y;
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(points,3));
  if(normals&&normals.every(Number.isFinite)){
    geometry.setAttribute('normal',new BufferAttribute(normals,3));geometry.normalizeNormals()
  }else geometry.computeVertexNormals();
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {geometry,dims,faces,volume:closed&&oriented&&signed?Math.abs(signed):null,closed,area,solids:Math.max(solids,bodies||0)};
}

export async function readCAD(file,onProgress=()=>{}){
  if(!file?.size||typeof file.arrayBuffer!=='function')fault('Choose a nonempty CAD file.');
  if(file.size>16*1024*1024)fault('Choose a file of 16 MB or less.');
  const name=String(file.name||'');
  const ext=name.split('.').pop().toUpperCase();
  const format=ext==='STP'?'STEP':ext;
  if(!['STEP','STL','OBJ'].includes(format))fault('Choose a STEP, STP, STL or OBJ file.');
  onProgress(.06);
  let result;
  if(format==='STL'){
    result=await inspectMesh(file);
    onProgress(.74);
    result.solids=topology(result.geometry.attributes.position.array,[0,0,0],3.5,1e6).solids;
  }else{
    const bytes=await file.arrayBuffer();
    if(bytes.byteLength!==file.size)malformed();
    onProgress(.12);
    const data=format==='STEP'?await step(bytes,onProgress):obj(bytes);
    onProgress(.81);
    result=measure(data,format)
  }
  onProgress(1);
  return {...result,name,format};
}

