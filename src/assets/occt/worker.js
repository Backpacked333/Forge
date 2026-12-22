// One disposable worker per part. Read only the bytes supplied by the caller.
// Open CASCADE is loaded lazily so the rest of FORGE does not need WebAssembly.
importScripts('./occt-import-js.js');
self.onmessage=async ({data})=>{
  try {
    self.postMessage({progress:.18});
    const response=await fetch('./occt-import-js.wasm');
    if(!response.ok)throw new Error('CAD runtime unavailable');
    const occt=await occtimportjs({wasmBinary:await response.arrayBuffer(),print:()=>{},printErr:()=>{}});
    self.postMessage({progress:.43});
    const params={linearUnit:'millimeter',linearDeflectionType:'bounding_box_ratio',linearDeflection:.00015,angularDeflection:.12};
    let r=occt.ReadStepFile(new Uint8Array(data),params);
    if(!r?.success||!r.meshes?.length){
      self.postMessage({error:'No surfaces found. Export a solid as a STEP file and try again.'});
      return;
    }
    const count=r.meshes.reduce((n,m)=>n+m.index.array.length,0);
    if(!count||count>600000){
      self.postMessage({error:'This STEP exceeds 200,000 triangles. Export just one simplified part.'});
      return;
    }
    const vertices=new Float64Array(count*3),normals=new Float32Array(count*3);
    let p=0,hasNormals=true;
    for(const mesh of r.meshes){
      const pos=mesh.attributes.position.array, normal=mesh.attributes.normal?.array;
      if(!normal||normal.length!==pos.length)hasNormals=false;
      for(const id of mesh.index.array){
        const i=3*id;
        for(let k=i;k<i+3;k++){
          vertices[p]=pos[k];
          if(hasNormals)normals[p]=normal[k];
          p++;
        }
      }
    }
    self.postMessage({vertices,normals:hasNormals?normals:null,bodies:r.meshes.length},[vertices.buffer,normals.buffer]);
  }catch(e){
    self.postMessage({error:'STEP import failed. Check your connection and file, or try a single-part STL.'});
  }
};

