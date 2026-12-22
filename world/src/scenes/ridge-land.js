import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {stage,mint,amber} from '../engine/forge.js';
import {surface,dress} from '../engine/surfaces.js';
import {glowMap} from '../../../src/grounds13.js';
// The ridge at night, shared by It stopped and Turning again. The hills are drawn like a
// map: dark ground with a fine teal line for every four metres of height. Six turbines
// stand on it in white. One unit is one metre, and the hub of the turbine that stopped
// is the origin, facing +z, so the camera can fly from the hills straight into it.
// In a middling window the words take more of the width, and a row of six turbines needs a little more room than the
// camera gives by itself. x: how far to the right a shot stands anyway.
export const aside=(shot,eye,x=0)=>Object.defineProperty(shot,'shift',{enumerable:true,get:()=>[x+.6*Math.max(0,Math.min(.1,eye.words-.37)),0]});
// 0 on a wide window, 1 on a tall phone: how much further back things stand there.
export const narrow=()=>Math.max(0,Math.min(1,1.45-innerWidth/innerHeight));
export const rad=Math.PI/180,tau=Math.PI*2,hubUp=79.3,ahead=4.5;
const V=(...a)=>new T.Vector3(...a),{smoothstep}=T.MathUtils,at=new URL('assets/',document.baseURI).href;
// Models packed by models/ridge_pack.py: a zipped .glb with its bytes in planes.
let mills=null;const load=()=>mills??=(async()=>{
 const r=await fetch(at+'ridge-out.bin');if(!r.ok)throw Error('ridge-out.bin');let z=new Uint8Array(await r.arrayBuffer());if(z[0]===31)z=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const d=new DataView(z.buffer,z.byteOffset),j=d.getUint32(0,true),n=d.getUint32(4,true),glb=new Uint8Array(28+j+n),o=new DataView(glb.buffer),q=n/4,from=8+j;[0x46546C67,2,28+j+n,j,0x4E4F534A].forEach((v,i)=>o.setUint32(i*4,v,true));glb.set(z.subarray(8,8+j),20);o.setUint32(20+j,n,true);o.setUint32(24+j,0x004E4942,true);for(let i=0;i<q;i++)for(let k=0;k<4;k++)glb[28+j+i*4+k]=z[from+k*q+i];
 const g=await new GLTFLoader().parseAsync(glb.buffer,''),parts={};g.scene.updateMatrixWorld(true);g.scene.traverse(x=>{if(x.name)parts[x.name]=x});return parts})().catch(e=>{mills=null;throw e});

// The ground. Smooth noise on a long ridge that runs away to the right.
const hash=(i,j)=>{let h=Math.imul(i,374761393)^Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967295},soft=t=>t*t*t*(t*(t*6-15)+10);
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=soft(x-i),v=soft(z-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v-.5};
const raw=(x,z)=>{const s=x*.75-z*.66,q=x*.66+z*.75-(-.09*s+.00007*s*s),front=q>0,w=1-Math.exp(-((q/(front?250:210))**2)),r=Math.hypot(x-400,z+350);
 return 8*Math.sin(s/150)-w*(front?118:96)+w*(74*noise(x/330+7,z/330+3)+34*noise(x/140,z/140+9))+(4+8*w)*(1-smoothstep(r,500,1100))*noise(x/70+5,z/70)+smoothstep(r,900,2600)*(150*noise(x/900+2,z/900)+46)},zero=raw(0,-ahead);
export const height=(x,z)=>raw(x,z)-zero-hubUp;
// Where the towers stand: the one that stopped first, then five more along the ridge.
export const spots=[[0,-ahead],[128,-142],[272,-272],[450,-432],[655,-610],[900,-800]];

export async function makeRidge(ctx,{twin=null}={}){
 const S=stage(ctx,{grid:0,fog:.00042,sun:2.5,from:[-6,3.4,3.6],env:1}),sc=S.scene,P=await load(),small=ctx.small,all=twin?[...spots,twin]:spots;
 const enamel=surface('paint',{scale:.35,wear:.15}),graphite=surface('charcoal',{color:0x2b373e,scale:.4}),steel=surface('steel',{scale:1}),shell={shellwhite:enamel,white:enamel,paintwhite:enamel,steel,alu:steel,concrete:graphite};
 // Land ------------------------------------------------------------------------------
 // Cells grow with distance from where the visitor stands, and are finest in front of him.
 const rings=small?190:280,sect=small?320:500,g=new T.BufferGeometry(),p=new Float32Array(rings*(sect+1)*3),nn=new Float32Array(p.length),ix=[],n=V();
 for(let i=0;i<rings;i++){const r=i?14*Math.pow(420,(i-1)/(rings-2)):0;for(let j=0;j<=sect;j++){const u=j/sect*2-1,a=-1.2+Math.PI*(.62*u+.38*u*u*u),x=-140+Math.cos(a)*r,z=400+Math.sin(a)*r,k=(i*(sect+1)+j)*3,e=Math.max(2,r*.012),y=height(x,z);p.set([x,y,z],k);n.set(y-height(x+e,z),e,y-height(x,z+e)).normalize();nn.set([n.x,n.y,n.z],k);if(i&&j<sect){const b=i*(sect+1)+j,c=b-sect-1;ix.push(c,c+1,b,b,c+1,b+1)}}}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setIndex(ix);
 const rim=all.map(([x,z])=>new T.Vector3(x,z,11)),glow=all.map(()=>new T.Vector3()),m=new T.MeshStandardMaterial({color:0x16222a,roughness:.8,metalness:.05});
 dress(m,{wear:.1,tint:.04,scale:.02,key:'contours'+all.length,flatOwn:true,uniforms:{rim:{value:rim},glow:{value:glow}},fragmentHead:`uniform vec3 rim[${all.length}],glow[${all.length}];vec3 gLine=vec3(0.);`,lit:'totalEmissiveRadiance+=gLine;',
  fragment:`{float y=vSpot.y/4.,w=fwidth(y),fine=1.-smoothstep(.6,1.5,abs(fract(y-.5)-.5)/w),wide=1.-smoothstep(.7,1.8,abs(fract(y*.2-.5)-.5)/(w*.2));float far=1.-smoothstep(500.,3400.,length(vSpot.xz-vec2(150.,-100.)));
   fine*=1.-smoothstep(.16,.5,w);wide*=1.-smoothstep(.8,2.4,w);diffuseColor.rgb*=.35+.65*far;gLine=vec3(.05,.21,.22)*(fine*.42+wide*.95)*(.16+.84*far);
   for(int i=0;i<${all.length};i++){float r=length(vSpot.xz-rim[i].xy),e=fwidth(r);gLine+=glow[i]*(1.6*(1.-smoothstep(.35,.35+e*1.3,abs(r-rim[i].z)))+.16*exp(-r*r/420.));}}`});
 const land=new T.Mesh(g,m);land.receiveShadow=true;land.userData.shadow=false;land.frustumCulled=false;sc.add(land);
 // A sky that is only a little lighter where it meets the hills, so they keep an edge.
 const sky=new T.Mesh(new T.SphereGeometry(5200,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;void main(){float h=max(0.,normalize(d).y+.03);gl_FragColor=vec4(mix(vec3(.0022,.0052,.0082),vec3(.017,.042,.055),exp(-h*6.)),1.);}'}));sky.userData.shadow=false;sky.renderOrder=-1;sc.add(sky);

 // Turbines ----------------------------------------------------------------------------
 const flare=Object.assign(glowMap(),{userData:{once:true}}),put=(name,to,over)=>{const o=P[name].clone(true);o.traverse(q=>{if(!q.isMesh)return;const k=q.material.name.split('.')[0];q.material=over?.[k]||shell[k]||graphite});o.position.set(0,0,0);o.quaternion.identity();to.add(o);return o};
 function mill(i,[x,z],near){
  const root=new T.Group(),head=new T.Group(),rotor=new T.Group(),blades=[],y=height(x,z);root.position.set(x,y,z);sc.add(root);root.add(head);head.position.set(0,hubUp,ahead);head.add(rotor);
  put(near?'tower':'farTower',root);const body=put(near?'nacelle':'farBody',root,{shellwhite:graphite,white:graphite});body.position.y=hubUp-1.9;const hub=[put(near?'spinner':'farHub',rotor)];if(near)hub.push(Object.assign(put('hatch',rotor),{}));if(near)hub[1].position.set(0,0,2.66);
  for(let k=0;k<3;k++){const b=new T.Group();b.rotation.z=-Math.PI/2+k*tau/3;rotor.add(b);blades.push(put(near?'blade':'farBlade',b))}
  // The light that says how it is: a bulb on the roof with a halo that stays visible from afar.
  const lamp=new T.Group(),core=new T.Mesh(new T.SphereGeometry(.42,16,12),new T.MeshBasicMaterial()),halo=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));core.userData.shadow=halo.userData.shadow=false;lamp.position.set(0,hubUp+3.6,-1.2);lamp.add(core,halo);root.add(lamp);
  const M={i,root,head,rotor,blades,body,hub,lamp,angle:i*.77,pitch:0,speed:1,power:1,glow:1,hubAt:V(x,y+hubUp,z+ahead),set(c,k=1){M.color=c;M.glow=k;core.material.color.setHex(c).multiplyScalar(2.4*k);halo.material.color.setHex(c).multiplyScalar(k);const q=new T.Color(c);glow[i].set(q.r,q.g,q.b).multiplyScalar(k);return M},pose(){rotor.rotation.z=-M.angle;for(const b of blades)b.rotation.y=-M.pitch}};
  M.shade=(eye)=>{const d=eye.distanceTo(lamp.getWorldPosition(n));halo.scale.setScalar(Math.max(3.4,d*.026)*(M.big||1));core.scale.setScalar(Math.max(1,d/150))};M.set(i?mint:amber);M.pose();return M}
 const list=all.map((s,i)=>mill(i,s,i===0)),hero=list[0];
 // The nose of the near one turns to glass as the camera comes up to it.
 const nose=[];for(const o of [...hero.hub,hero.body])o.traverse(q=>{if(q.isMesh){q.material=q.material.clone();q.userData.solid=true;nose.push(q)}});const plain=new Map();for(const q of nose){const a=[enamel,graphite,steel].find(s=>s.name===q.material.name);q.material.onBeforeCompile=a.onBeforeCompile;q.material.customProgramCacheKey=a.customProgramCacheKey;plain.set(q,1)}
 let shown=1;const open=k=>{if(k===shown)return;shown=k;for(const q of nose){q.visible=k>.01;q.material.transparent=k<1;q.material.opacity=k;q.castShadow=k>.6}hero.lamp.visible=k>.3};
 // The one that belongs to somebody else is graphite, much paler than indoors and with a cold edge of light, so
 // it stands out against a night sky. Only its lamp and the ring at its foot have a colour.
 if(twin){const M=list[6],q=M.lamp.children[0],m=q.material;const g=new T.MeshStandardMaterial({color:0x8d9ca5,metalness:.12,roughness:.55});dress(g,{wear:0,tint:0,key:'theirs',flatOwn:true,lit:'{float e=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vec3(.10,.13,.15)*(.35+2.2*e*e);}'});M.root.traverse(o=>{if(o.isMesh)o.material=g});q.material=m;M.big=1.5;M.set(amber,0);M.root.visible=false}
 return {...S,sc,land,list,hero,twin:list[6],enamel,graphite,steel,open,parts:P,
  // speed is turns a minute for the five that work; the first is posed by the scene.
  update(dt,speed=13.4){const eye=ctx.eye.cam.position;for(const M of list){if(M.i>0&&M.i<6)M.angle+=dt*speed*M.speed*tau/60;M.pose();M.shade(eye)}open(smoothstep(eye.length(),5.5,13));sky.position.copy(eye)}}
}
