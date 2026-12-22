import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bulb,mint} from '../engine/forge.js';
import {surface,dress} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {rad,tau} from './ridge-land.js';
import {ring as gears,readings} from '../sim/rotor.js';
// Inside the hub of the turbine, shared by It stopped and Turning again. Each blade has a
// station: the big gear ring the blade turns on, the motor that drives it, and a small
// gear that only listens. That one is held by the mount this whole story is about.
// A station lies in its own flat plane: x to the right, y up, z towards the visitor.
export const plane=1.02,big=.84,small=big/gears.ratio,where={motor:50.4*rad,sensor:24*rad},seat=[Math.cos(where.sensor)*(big-small),Math.sin(where.sensor)*(big-small),.118];
const V=(...a)=>new T.Vector3(...a),{smoothstep}=T.MathUtils;
// A gear as a flat outline. Teeth point in when the ring is the kind that wraps round.
function teeth(n,r,m,inward){const s=new (inward?T.Path:T.Shape)(),k=inward?-1:1;for(let i=0;i<n;i++)[[-.30,-1.1],[-.15,.85],[.15,.85],[.30,-1.1]].forEach(([u,h],j)=>{const a=(i+u)/n*tau,q=r+k*h*m;s[i||j?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)});s.closePath();return s}
const slab=(shape,depth,bevel=.003,curveSegments=48)=>new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments}).translate(0,0,-depth/2),circle=(r,x=0,y=0)=>new T.Path().absarc(x,y,r,0,tau,true),round=r=>new T.Shape().absarc(0,0,r,0,tau);

// first: which mount the blade in front of the visitor has, 'cracked' or 'fresh'.
export async function makeHub(L,{first='cracked'}={}){
 const part=await model('part.glb'),white=surface('paint',{color:0xcdd6da,scale:1.6,wear:.2,tint:.03}),graphite=surface('charcoal',{color:0x26323a,scale:2,rough:.5}),deep=surface('charcoal',{color:0x141d23,scale:2,rough:.6}),steel=surface('gearsteel',{color:0xa9b2b8,wear:.03,tint:.03,brush:0,scale:3}),bright=surface('bright'),dark=surface('oxide',{color:0x1b2328}),root=new T.Group();L.sc.add(root);
 // Both shafts carry a white hand, set to point the same way. phase() seats a small gear's teeth between the ring's.
 const hands=bulb(0xffffff,1),point=-128*rad,phase=(a,n)=>{const p=tau/n;return ((a-p*(a/(tau/gears.teeth)+.5))%p+p)%p},turned={motor:phase(where.motor,14),sensor:phase(where.sensor,gears.small)};
 const M=2*big/gears.teeth,mesh=(g,m,to,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);to.add(o);return o};
 const g={ring:(()=>{const s=round(.925);s.holes.push(teeth(gears.teeth,big,M,true));return slab(s,.085,.002,120)})(),
  drive:(()=>{const s=teeth(14,small*14/15,M);s.holes.push(circle(.028));return slab(s,.1,.002,24)})(),read:(()=>{const s=teeth(gears.small,small,M);for(let i=0;i<5;i++)s.holes.push(circle(.0125,Math.cos(i/5*tau)*.044,Math.sin(i/5*tau)*.044));return slab(s,.05,.002,24)})(),
  casting:(()=>{const s=round(1.12);s.holes.push(circle(.94));return slab(s,.12,.008,120)})(),
  // The still part in the middle, which carries the motor and the listening gear.
  frame:(()=>{const s=round(.63);s.holes.push(circle(.2));for(let i=0;i<9;i++){const a=(i+.42)/9*tau;s.holes.push(circle(.105,Math.cos(a)*.42,Math.sin(a)*.42))}return slab(s,.05,.007,96)})(),
  bolt:new T.CylinderGeometry(.021,.021,.022,6).rotateX(Math.PI/2),tick:new T.BoxGeometry(.024,.0045,.004),pad:new RoundedBoxGeometry(.118,.094,.05,3,.01),boss:new T.CylinderGeometry(.062,.062,.05,64).rotateX(Math.PI/2),
  flange:new T.CylinderGeometry(.058,.058,.02,48).rotateX(Math.PI/2),body:new T.CylinderGeometry(.048,.048,.17,48).rotateX(Math.PI/2),fin:new T.CylinderGeometry(.056,.056,.006,48).rotateX(Math.PI/2),cap:new T.CylinderGeometry(.052,.056,.04,48).rotateX(Math.PI/2),hand:new RoundedBoxGeometry(.036,.0085,.004,2,.0015).translate(.018,0,0),
  shaft:new T.CylinderGeometry(.0099,.0099,.16,32).rotateX(Math.PI/2),nose:new T.CylinderGeometry(.0125,.0125,.014,40).rotateX(Math.PI/2),screw:new T.CylinderGeometry(.0068,.0068,.009,6),stem:new T.CylinderGeometry(.0038,.0038,.034,12),box:new RoundedBoxGeometry(.052,.034,.03,3,.005),led:new T.CylinderGeometry(.006,.006,.004,24).rotateX(Math.PI/2)};
 const many=(geometry,m,n,f,to)=>{const o=new T.InstancedMesh(geometry,m,n),d=new T.Object3D();for(let i=0;i<n;i++){f(d,i);d.updateMatrix();o.setMatrixAt(i,d.matrix)}o.computeBoundingSphere();to.add(o);return o},around=(d,a,r,z)=>{d.position.set(Math.cos(a)*r,Math.sin(a)*r,z);d.rotation.set(0,0,a)};

 // The metal of a mount. A line of light can cross it, and leaves it drawn in mint.
 const S={scan:{value:new T.Vector2(-90,0)},crack:{value:0},open:{value:0}};
 const metal=(key,o={})=>dress(new T.MeshStandardMaterial({color:o.color??0xced4d8,metalness:1,roughness:o.rough??.27}),{marks:1,wear:.25,tint:o.tint??.05,scale:9,key,...o});
 const fresh=metal('fresh'),scanned=metal('scanned',{tint:.12,uniforms:{scan:S.scan},fragmentHead:'uniform vec2 scan;vec3 gScan=vec3(0.);',lit:'totalEmissiveRadiance+=gScan;',fragment:'{float x=vOwn.x*1000.-scan.x,w=max(fwidth(vOwn.x)*1000.,.25),l=exp(-x*x/(w*w*2.)),past=step(x,0.),e=abs(fract(vOwn.x*1000./5.+.5)-.5)*5.,q=abs(fract((vOwn.z+vOwn.y)*1000./5.+.5)-.5)*5.;float net=1.-smoothstep(w*.3,w*1.1,min(e,q));gScan=scan.y*vec3(.07,.95,.72)*(l*7.+past*net*.55);}'});
 // The cracked one. The crack is a real cut in the model, running from the hole to a corner.
 const cracked=part.parts.cracked.geometry.clone();{const p=cracked.attributes.position,n=cracked.attributes.normal,s=new Float32Array(p.count),dx=-.54464,dz=-.83867,key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e5)).join(),off=i=>dx*p.getX(i)+dz*p.getZ(i),near=i=>Math.abs(off(i))<.0033&&-dz*p.getX(i)+dx*p.getZ(i)>.016,q=i=>dx*n.getX(i)+dz*n.getZ(i),wall=new Map();
  for(let i=0;i<p.count;i++)if(near(i)&&Math.abs(q(i))>.6)wall.set(key(i),s[i]=-Math.sign(q(i)));for(let i=0;i<p.count;i++)if(!s[i])s[i]=near(i)&&wall.get(key(i))||Math.sign(off(i))||1;cracked.setAttribute('side',new T.BufferAttribute(s,1));
  // Where the crack runs: how far it wanders to the side, for every step from the hole to the corner.
  const run=[];for(let i=0;i<p.count;i++)if(near(i)&&Math.abs(q(i))>.6)run.push([-dz*p.getX(i)+dx*p.getZ(i),off(i)]);run.sort((a,b)=>a[0]-b[0]);const N=64,w=new Uint16Array(N*4);for(let i=0;i<N;i++){const x=.014+.044*i/(N-1);let j=0;while(j<run.length-2&&run[j+1][0]<x)j++;const [a,b]=[run[j],run[j+1]],t=T.MathUtils.clamp((x-a[0])/(b[0]-a[0]||1),0,1);w[i*4]=T.DataUtils.toHalfFloat((a[1]+(b[1]-a[1])*t)*1000)}
  S.way={value:new T.DataTexture(w,N,1,T.RGBAFormat,T.HalfFloatType)};S.way.value.minFilter=S.way.value.magFilter=T.LinearFilter;S.way.value.needsUpdate=true}
 const broken=metal('broken',{tint:.16,uniforms:{open:S.open,crack:S.crack,way:S.way},vertexHead:'attribute float side;uniform float open;varying float vWall;',fragmentHead:'varying float vWall;uniform float crack;uniform sampler2D way;vec3 gCrack=vec3(0.);',lit:'totalEmissiveRadiance+=gCrack;',
  vertex:'vec3 transformed=position;{float a=atan(-position.z,position.x)-.57596;a=mod(a+3.14159265,6.2831853)-3.14159265;float k=1.-abs(a)/3.14159265;if(length(position.xz)<.001)k=0.;transformed.xz+=side*open*.5*k*vec2(-.54464,-.83867);float q=dot(position.xz,vec2(-.54464,-.83867));vWall=step(abs(q),.0033)*step(.016,dot(position.xz,vec2(.83867,-.54464)))*step(.6,abs(dot(normal.xz,vec2(-.54464,-.83867))));}',
  fragment:'{float q=dot(vOwn.xz,vec2(-.54464,-.83867))*1000.,al=dot(vOwn.xz,vec2(.83867,-.54464))*1000.,on=smoothstep(15.,16.,al)*crack,e=abs(q-texture2D(way,vec2((al-14.)/44.*.984+.008,.5)).r);gCrack=vec3(1.,.36,.065)*on*(vWall*2.2+1.7*smoothstep(1.3,.5,e)+.22*exp(-e*e*.16));}'});
 const mount=m=>{const o=new T.Group();o.add(new T.Mesh(m==='cracked'?cracked:part.parts.mount.geometry,m==='cracked'?broken:m));return o};
 const rolling=(()=>{const o=new T.Group();o.position.y=.016;for(const k of ['outer','inner','cage',...Array.from({length:9},(_,i)=>'ball'+i)]){const c=part.parts[k].clone(true);c.traverse(q=>{if(q.isMesh)q.material=k==='cage'?dark:bright});o.add(c)}return o})();

 // One station, built once and copied for the other two blades.
 function station(kind){
  const s=new T.Group(),turn=new T.Group();s.add(turn);
  mesh(g.casting,white,s,0,0,-.035);many(g.bolt,dark,40,(d,i)=>around(d,i/40*tau,1.03,.036),s);
  // What turns with the blade: the toothed ring, the wall behind it, and marks to see it by.
  mesh(g.ring,steel,turn);mesh(new T.CircleGeometry(.93,96),deep,turn,0,0,-.13);many(g.tick,surface('white',{glow:.35}),gears.teeth,(d,i)=>{around(d,(i+.5)/gears.teeth*tau,.892-(i%5?0:.004),.0455);d.scale.x=i%5?.6:1.25},turn);for(let i=0;i<6;i++){const b=mesh(new T.BoxGeometry(.62,.03,.05),graphite,turn,Math.cos(i/6*tau)*.5,Math.sin(i/6*tau)*.5,-.11);b.rotation.z=i/6*tau}
  mesh(g.frame,graphite,s,0,0,.075);many(g.bolt,steel,18,(d,i)=>{around(d,(i+.5)/18*tau,.575,.112);d.scale.setScalar(.62)},s);
  // The motor, end on, with a white hand on its cap that shows it turning.
  const mx=Math.cos(where.motor)*(big-small*14/15),my=Math.sin(where.motor)*(big-small*14/15),drive=new T.Group(),motor=new T.Group();s.add(motor);motor.position.set(mx,my,0);motor.add(drive);mesh(g.boss,white,motor,0,0,.075);mesh(g.drive,steel,drive);mesh(g.flange,dark,motor,0,0,.115);mesh(g.body,graphite,motor,0,0,.21);for(let i=0;i<7;i++)mesh(g.fin,graphite,motor,0,0,.145+i*.021);mesh(g.cap,graphite,motor,0,0,.317);const h1=mesh(g.hand,hands,drive,0,0,.341);h1.rotation.z=point-phase(where.motor,14);mesh(g.nose,dark,drive,0,0,.341);
  const lm=mesh(g.led,bulb(mint,.9),motor,.024,.03,.338);
  // The listener: a small gear on a shaft, held only by the mount.
  const pad=mesh(g.pad,white,s,seat[0],seat[1],.09),tip=new T.Group(),star=new T.Group(),hold=new T.Group();tip.position.set(...seat);s.add(tip,hold);hold.position.set(...seat);hold.rotation.x=Math.PI/2;pad.material=white;tip.add(star);
  mesh(g.read,steel,star,0,0,-seat[2]);mesh(g.shaft,bright,star,0,0,-.04);const box=mesh(g.box,graphite,s,seat[0]-.092,seat[1]+.028,.118),ls=mesh(g.led,bulb(mint,.9),s,seat[0]-.092,seat[1]+.03,.134);mesh(g.nose,dark,star,0,0,.036);const h2=mesh(g.hand,hands,star,0,0,.038);h2.rotation.z=point-phase(where.sensor,gears.small);
  const screws=[[41,29],[-41,-29],[41,-29],[-41,29]].map(([x,z])=>{const o=new T.Group();mesh(g.screw,dark,o,0,.0105,0);mesh(g.stem,steel,o,0,-.008,0);o.home=V(x/1000,.0,z/1000);o.position.copy(o.home);hold.add(o);return o});
  const body=new T.Group();hold.add(body);body.add(mount(kind),rolling.clone(true));drive.rotation.z=turned.motor;star.rotation.z=turned.sensor;return {root:s,turn,drive,star,tip,hold,body,screws,motorLed:lm,sensorLed:ls,box,out:1}
 }
 // The hub itself, seen from inside where the camera swings from one blade to the next: a cast ball with a
 // round opening for each blade, and ribs. The side towards the nose stays open, so the ridge is still there.
 {const R=1.5,n=132,m=30,p=[],nn=[],ix=[],ball=(i,j)=>{const a=i/n*tau,z=-1.15+1.9*j/m,q=Math.sqrt(R*R-z*z);return [Math.cos(a)*q,Math.sin(a)*q,z]},open=([x,y])=>[0,1,2].some(k=>x*Math.cos(k*tau/3)+y*Math.sin(k*tau/3)>1.04);
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const v=ball(i,j);p.push(...v);nn.push(-v[0]/R,-v[1]/R,-v[2]/R);if(i<n&&j<m&&![v,ball(i+1,j),ball(i,j+1),ball(i+1,j+1)].some(open)){const a=i*(m+1)+j,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1)}}
  const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute(p,3));w.setAttribute('normal',new T.Float32BufferAttribute(nn,3));w.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));w.setIndex(ix);
  const cast=surface('charcoal',{color:0x3a4952,scale:1.2,rough:.55}),o=new T.Mesh(w,cast);o.userData.shadow=false;root.add(o);
  for(const z of [-.55,-.2,.15,.5]){const q=Math.sqrt(R*R-z*z),side=Math.acos(Math.min(1,1.06/q)),arc=tau/3-2*side;if(arc>.05)for(let k=0;k<3;k++){const rib=mesh(new T.TorusGeometry(q-.01,.022,8,24,arc),white,root,0,0,z);rib.rotation.z=k*tau/3+side;rib.userData.shadow=false}}
  for(let k=0;k<3;k++)for(const z of [-.375,-.025,.325]){const a=(k+.5)*tau/3,q=Math.sqrt(R*R-z*z)-.012,b=mesh(g.bolt,dark,root,Math.cos(a)*q,Math.sin(a)*q,z);b.rotation.set(0,Math.PI/2,0);b.rotateOnWorldAxis(V(0,0,1),a);b.scale.setScalar(1.3)}}
 const list=[first==='cracked'?first:fresh,scanned,fresh].map((k,i)=>{const s=station(k),a=i*tau/3,o=new T.Group();o.rotation.z=a;s.root.rotation.y=-Math.PI/2;s.root.position.x=plane;o.add(s.root);root.add(o);return s}),[A,B]=list;
 const hue=(led,c,k=.9)=>led.material.color.setHex(c).multiplyScalar(k);
 return Object.assign(S,{root,list,A,B,part,mats:{fresh,scanned,broken,white,graphite,steel,bright,dark},mount,hue,cracked,
  // How far the blade has been turned decides everything here. loose: 0 the small gear sits in the ring, 1 it hangs clear of it.
  pose(d,{cracked=true,loose=0}={}){const r=readings(d,cracked),k=Math.max(loose,cracked?smoothstep(Math.abs(d),.5,1.2):0),a=-d*rad;A.turn.rotation.z=a;A.drive.rotation.z=a*gears.teeth/14+turned.motor;A.star.rotation.z=-r.blade*rad*gears.ratio+turned.sensor;A.tip.position.set(seat[0]-.0085*k,seat[1]-.003*k,seat[2]);A.tip.rotation.set(0,-.115*k,0);return Object.assign(r,{k})},
  // A place in a station, in the world.
  at(s,x,y,z,to=V()){return s.root.localToWorld(to.set(x,y,z))}})
}
