import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
// Files, fetched once and shared. Progress counts files, which is honest enough.
const at=new URL('assets/',document.baseURI).href,kept=new Map(),gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),hdr=new RGBELoader(),img=new T.TextureLoader();
export const progress={want:0,have:0};
const once=(key,make)=>{if(!kept.has(key)){progress.want++;const p=make();p.then(()=>progress.have++,()=>kept.delete(key));kept.set(key,p)}return kept.get(key)};
export const model=name=>once(name,async()=>{const g=await gl.loadAsync(at+name),o={};g.scene.updateMatrixWorld(true);g.scene.traverse(n=>{if(n.name)o[n.name]=n});return {scene:g.scene,parts:o}});
export const json=name=>once(name,async()=>{const r=await fetch(at+name);if(!r.ok)throw Error(name);return r.json()});
export const picture=(name,color=true)=>once(name+color,async()=>{const t=await img.loadAsync(at+name);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t});
// Baked light lies on the second UV set, the way Blender wrote it.
export const light=name=>once(name+'light',async()=>{const t=await img.loadAsync(at+name);t.colorSpace=T.NoColorSpace;t.flipY=false;t.channel=1;t.generateMipmaps=true;return t});
export const around=(rend,name)=>once(name+'env',async()=>{const t=await hdr.loadAsync(at+name);t.mapping=T.EquirectangularReflectionMapping;const g=new T.PMREMGenerator(rend),e=g.fromEquirectangular(t).texture;g.dispose();return {env:e,sky:t}});
