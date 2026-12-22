import * as T from 'three';
import * as encoded from './housing7-data.js';

// The two meshes are made from the exact same OpenCascade solids as the
// downloadable STEP files. Geometry is millimetres Y up. Visual tessellation
// is quantized to 0.002 mm. The STEP solids keep their analytic surfaces.
const geometryCache=new Map();
function cadMesh(variant) {
 if(geometryCache.has(variant))return geometryCache.get(variant);
 if(variant!=='base'&&variant!=='final')throw new Error('Unknown housing variant');
 // Coordinates and indices are signed 16-bit deltas. Decode faces shared
 // between both variants once in the download, preserving their sharp edges.
 const chunks=[encoded.common,encoded[variant]].map(b=>{
   const bytes=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
   const head=new DataView(bytes.buffer);
   return {bytes,n:head.getUint32(0,true),tri:head.getUint32(4,true)}
 });
 const n=chunks[0].n+chunks[1].n;
 const p=new Float32Array(n*3),f=new Uint16Array(3*(chunks[0].tri+chunks[1].tri));
 let vertices=0,indices=0;
 for(const section of chunks){
    const {bytes,n,tri}=section;
    let j=8;
    function delta(){
       let u=0,shift=0,d;
       do{
          d=bytes[j++];u|=(d&127)<<shift;shift+=7
       }while(d&128);
       return (u>>>1)^-(u&1)
    }
    const point=new Int16Array(3);
    for(let i=0;i<n*3;i++){
       point[i%3]+=delta();
       p[vertices*3+i]=point[i%3]*.002
    }
    let index=0;
    for(let i=0;i<tri*3;i++){
       index=(index+delta())&65535;
       f[indices++]=vertices+index
    }
    vertices+=n;
 } 
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setIndex(new T.BufferAttribute(f,1));g.computeVertexNormals();
 g.computeBoundingBox();g.computeBoundingSphere();
 geometryCache.set(variant,g);
 return g
}
export function getHousingGeometry(variant='final') {
 const g=cadMesh(variant).toNonIndexed();
 g.computeBoundingBox();g.computeBoundingSphere();
 return g
}
// A concentric tool-finish pattern, generated deterministically without the DOM.
let map;
function turnedFinish(){
 if(map)return map;
 let s=60321;
 const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const n=256,p=new Uint8Array(n*4);
 for(let i=0;i<n;i++){
   const v=216+Math.floor(14*random()+9*Math.sin(i*Math.PI/4)+4*Math.sin(i*Math.PI/8));
   p.set([v,v+1,v+3,255],4*i)
 }
 map=new T.DataTexture(p,n,1);
 map.wrapS=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map
}
export function createHousing(variant='final'){
 const a=new T.Group();
 a.name=variant==='final'?'RX-5 · ring housing':'RX-5 · common blank';
 const g=cadMesh(variant).clone(),pos=g.attributes.position,norm=g.attributes.normal;
 const rgb=new Float32Array(3*pos.count),uv=new Float32Array(2*pos.count);
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),r=Math.hypot(x,z);
   const axial=Math.abs(norm.getY(i));
   // Darken blind holes, cooling roots and recesses. End faces remain bright.
   const groove=r>56&&r<57.7&&y>-18&&y<7.6;
   const hole=r>51.1&&r<56.6&&axial<.1;
   const bore=r<=48.6&&r>=47.9&&y>-18.1;
   const shade=hole?.25:groove?.41:bore?.82:(r<44&&y< -20&&y> -25.9)?.65:axial>.1&&axial<.95?1.08:.97;
   rgb[3*i]=shade*.91;rgb[3*i+1]=shade*.946;rgb[3*i+2]=shade;
   uv[2*i]=(axial>.95?r:y)/17;
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3));
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
 const m=new T.MeshStandardMaterial({color:0xbec8cf,metalness:.82,roughness:.285,vertexColors:true,map:turnedFinish()});
 const body=new T.Mesh(g,m);
 body.name='RX-5 · Al 6061-T6 · '+variant;body.castShadow=true;body.receiveShadow=true;a.add(body);
 return a
}
