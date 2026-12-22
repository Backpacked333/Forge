import * as T from 'three';
import {dress} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {roll} from '../sim/fit.js';
// A 6004 bearing that rolls the way one does. One unit is ten centimetres; it stands on
// y = 0 with its middle on the y axis, 0.42 across and 0.12 high.
//   const b=await makeBearing();scene.add(b);b.turn(inner,outer)   angles in radians
//   b.mini is [{geometry,material}] for rows of instanced ones.
const tau=Math.PI*2;
export async function makeBearing(){
 const B=await model('bearing.glb'),size=n=>{const o=B.parts[n],list=o.isMesh?[o]:o.children.filter(c=>c.isMesh);return list.map(q=>({geometry:q.geometry.clone().scale(10,10,10),name:q.material.name.split('.')[0]}))};
 // Lettering etched round the outer ring, the way a real one is marked.
 const c=document.createElement('canvas');c.width=4096;c.height=64;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,4096,64);g.fillStyle='#fff';g.font='600 50px Manrope,Arial,sans-serif';g.textBaseline='middle';
 for(const x of [180,2228]){g.fillText('6004',x,34);g.fillText('20 x 42 x 12',x+300,34);g.fillRect(x+760,31,520,3);g.fillText('9 balls',x+1330,34)}
 const etch=new T.CanvasTexture(c);etch.wrapS=T.RepeatWrapping;etch.anisotropy=8;const uni={etch:{value:etch}};
 const ground=(key,text)=>{const m=new T.MeshStandardMaterial({color:0xc4c8cb,metalness:1,roughness:.17});return dress(m,{wear:.14,tint:.03,scale:7,key:'ring'+key,uniforms:uni,fragmentHead:'uniform sampler2D etch;',fragment:`{float r=length(vOwn.xz)*100.,rr=roughnessFactor,face=step(.97,abs(vOwnN.y)),wallr=step(abs(vOwnN.y),.05);
   if(face>.5){normal=ripple(normal,r/.16,.0000022,rr,faceDirection);${text?`float u=atan(-vOwn.z,vOwn.x)/6.2831853,v=(20.15-r)/1.9;if(v>0.&&v<1.&&vOwnN.y>0.){float k=textureGrad(etch,vec2(u,v),vec2(dFdx(vOwn.x)+dFdx(vOwn.z),0.)*.8,vec2(0.,fwidth(r)*.5)).r;diffuseColor.rgb*=1.-.82*k;rr=mix(rr,.6,k);}`:''}}
   if(wallr>.5)normal=ripple(normal,vOwn.y*100./.11,.0000016,rr,faceDirection);roughnessFactor=rr;}`})};
 const ball=new T.MeshStandardMaterial({color:0xe2e5e8,metalness:1,roughness:.045}),press=new T.MeshStandardMaterial({color:0x8f8a80,metalness:1,roughness:.36});dress(ball,{wear:.25,scale:9});dress(press,{wear:.5,tint:.16,scale:8});
 const mats={ground:ground('p',false),bright:ball,steel:press},out=new T.Group(),mk=(n,m)=>{const [{geometry}]=size(n),o=new T.Mesh(geometry,m);o.castShadow=o.receiveShadow=true;out.add(o);return o};
 const outer=mk('outer',ground('o',true)),inner=mk('inner',mats.ground),cage=mk('cage',press),balls=new T.InstancedMesh(size('ball')[0].geometry,ball,9);balls.castShadow=balls.receiveShadow=true;balls.frustumCulled=false;out.add(balls);
 // One bright scratch on the inner ring, so the eye can follow it round.
 const spot=new T.Mesh(new T.BoxGeometry(.018,.0006,.0045),new T.MeshStandardMaterial({color:0x101214,roughness:.5}));spot.position.set(.1175,.12,0);inner.add(spot);
 const d=new T.Object3D(),R=.155,spin=new T.Quaternion(),Y=new T.Vector3(0,1,0);
 const turn=(a,o=0)=>{outer.rotation.y=o;inner.rotation.y=a;const c0=o+(a-o)*roll.cage;cage.rotation.y=c0;for(let i=0;i<9;i++){const t=c0+i/9*tau;d.position.set(Math.cos(t)*R,.06,-Math.sin(t)*R);d.quaternion.setFromAxisAngle(Y,-(a-o)*roll.ball);d.updateMatrix();balls.setMatrixAt(i,d.matrix)}balls.instanceMatrix.needsUpdate=true};turn(0,0);
 return Object.assign(out,{turn,outer,inner,cage,balls,materials:mats,mini:size('mini').map(m=>({geometry:m.geometry,material:mats[m.name]||mats.ground}))})
}
