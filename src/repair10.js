// A second visit to the same chuck. The correction uses a fine-boring
// cartridge and a radial section synchronized to the cutting edge.
// All dimensions in mm. This is a motion study, not machine instructions.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createProcess7} from './process7.js';

const V=(...p)=>new T.Vector3(...p),Y=V(0,1,0);
const {PI,cos,sin}=Math,TAU=PI*2;
const {smootherstep:s,lerp:mix,clamp}=T.MathUtils;
const step=(x,a,b)=>clamp((x-a)/(b-a),0,1);
export const radialScale=50;
const dock=86,span=157;
function node(p,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);p.add(g);return g
}
function mesh(p,g,m,x=0,y=0,z=0){
 const a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a
}
function box(p,m,x,y,z,w,h,d,f=0){
 return mesh(p,f?new RoundedBoxGeometry(w,h,d,1,f):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function cylinder(p,m,x,y,z,r,h,n=48,R=r){
 return mesh(p,new T.CylinderGeometry(R,r,h,n),m,x,y,z)
}
function hollow(p,m,x,y,z,r,d){
 return mesh(p,new T.TorusGeometry(r,d,6,48),m,x,y,z)
}
function flatten(p){
 const groups=new Map();
 for(const obj of [...p.children]){
   if(!obj.isMesh||obj.material.map)continue;
   obj.updateMatrix();
   const copy=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
   copy.applyMatrix4(obj.matrix);copy.deleteAttribute('uv');
   if(!groups.has(obj.material))groups.set(obj.material,[]);
   groups.get(obj.material).push(copy);
   obj.geometry.dispose();p.remove(obj)
 }
 for(const [m,list] of groups){
   mesh(p,mergeGeometries(list),m);
   for(const item of list)item.dispose()
 }
}
// Reuse the identical physical fixture, bed and probe as the first operation.
// No duplicate deck rendering. The primary tool, dowel plugs, witnesses and
// allowance mesh stay in the discarded assembly.
function fixture(root){
 const machine=createProcess7(new T.Group());
 const [body,axes,deck]=machine.root.children;
 const [head,ways,,,stylus]=axes.children;
 const housing=body.children[0];
 const jaws=deck.children.filter(o=>o.isGroup).map(o=>o.children.find(g=>g.isGroup));
 if(jaws.length!==3||!stylus||!housing.children[0].isMesh)throw Error('Finishing fixture geometry changed');
 root.add(deck,head,ways,stylus,housing);
 head.name='Taper receiver';stylus.visible=true;stylus.name='Spindle probe';housing.name='RX-5 • second operation';
 const keep=new Set();
 root.traverse(o=>{if(o.isMesh){keep.add(o.geometry);keep.add(o.material)}});
 machine.root.traverse(o=>{
   if(!o.isMesh)return;
   if(!keep.has(o.geometry))o.geometry.dispose();
   if(!keep.has(o.material))o.material.dispose();
   if(o.isInstancedMesh)o.dispose()
 });
 return {deck,jaws,head,ways,stylus,housing}
}
function finishCartridge(root,m){
 const g=node(root);g.name='Single edge boring cartridge';
 const {grey,mid,black,polish,steel,bronze,insert,gold,mint}=m;
 // Pull stud, flange, nonius drum and counterweight.
 for(const [y,h,r,R,a] of [
     [51,2,14,14,polish],[48.7,2.6,12,12,mid],[47,1,13,13,steel],[45.3,2.4,12.2,12.2,black],
     [43.6,1,13,13,bronze],[40.5,5.4,11,11,steel],[36.8,2.4,20,11,mid],
     [33.3,4.6,20,20,grey],[30.5,1,20.2,20.2,black],[27.2,5.8,20.1,20.1,polish],
     [23.8,1,20.2,20.2,bronze],[20.3,6.2,21,21,grey],[16.5,1.7,20,21,black]
 ])cylinder(g,a,0,y,0,r,h,64,R);
 for(let i=0;i<104;i++){
   const a=i*TAU/104;
   box(g,i===0?mint:black,20.1*cos(a),28+(i%4?.38:0),20.1*sin(a),.28,i%4?1.9:3.8,.26).rotation.y=-a;
   if(i%2===0)box(g,black,20*cos(a),33.4,20*sin(a),.45,3.7,.49).rotation.y=-a
 }
 for(let i=0;i<6;i++){
   const a=i*TAU/6+.24;
   cylinder(g,black,20*cos(a),20.5,20*sin(a),2.2,2.8,24).quaternion.setFromUnitVectors(Y,V(cos(a),0,sin(a)));
   cylinder(g,steel,20.6*cos(a),20.5,20.6*sin(a),1.4,2.3,6).quaternion.setFromUnitVectors(Y,V(cos(a),0,sin(a)))
 }
 box(g,grey,0,13.2,0,59,6.5,26,1.3);
 box(g,steel,-25.5,7.9,0,22,10.6,24,1.4);
 for(let j=0;j<6;j++)box(g,black,-35+3.7*j,8,0,.42,7.4,24.04);
 box(g,black,13,10.4,0,46,2,15,.45);
 box(g,mid,17.5,7.7,0,40,7,13.9,.7);
 box(g,polish,22,10.9,4,39,1.4,5,.16);
 box(g,black,27,7.6,5.5,22,5.3,3,.48);
 box(g,grey,38,6.45,-5.70,14.2,10.1,6.4,.5);
 for(let j=0;j<6;j++)box(g,black,16+j*1.8,8.1,6.95,.34,4.5,.29);
 for(const x of [-29,-20,14,27,35]){
   const z=x<0?12:7;
   cylinder(g,black,x,7.2,z,2.39,.37,32).rotateX(PI/2);
   cylinder(g,steel,x,7.2,z+.31,1.94,.42,32).rotateX(PI/2);
   cylinder(g,black,x,7.2,z+.55,1,.16,6).rotateX(PI/2)
 }
 // A gold carbide insert with a countersunk fastener and relief grooves.
 // Only its lower outer corner reaches the finished radius.
 const outline=[[48.5,0],[47.06,7.35],[40.1,8.68],[41.53,1.35]];
 for(const [z,depth,f,a] of [[-2.63,2.44,1,bronze],[-.19,.16,.997,insert],[-.018,.02,.87,gold],[.01,.06,.74,insert]]){
    const path=new T.Shape();
    outline.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](44.3+(x-44.3)*f,4.34+(y-4.34)*f));
    path.closePath();
    const wedge=new T.ExtrudeGeometry(path,{depth,bevelEnabled:false});
    const xyz=wedge.attributes.position;
    for(let k=0;k<xyz.count;k++)xyz.setX(k,xyz.getX(k)+.08*(xyz.getZ(k)+z));
    wedge.computeVertexNormals();mesh(g,wedge,a,0,0,z)
 }
 hollow(g,bronze,44.29,4.32,.1,1.99,.23);
 for(const [z,r,n,a] of [[.19,1.84,36,black],[.3,1.58,36,mid],[.45,.77,6,black]])
    cylinder(g,a,44.29,4.32,z,r,.23,n).rotateX(PI/2);
 flatten(g);
 return g
}
function toolBank(root,m){
 const {mid,black,steel,grey,polish,bronze,mint}=m;
 const base=node(root),holders=[];
 for(const sign of [-1,1]){
   const g=node(root);holders.push(g);
   box(base,black,sign*280,130,-59,94,81,113,4);
   box(base,mid,sign*271,118,0,66,47,64,2);
   box(base,grey,sign*282,122,0,64,42,69,1.6);
   for(const z of [-19,19]){
      cylinder(base,black,sign*235,134,z,10,14).rotateZ(PI/2);
      cylinder(base,polish,sign*230,134,z,7,12).rotateZ(PI/2);
      cylinder(g,steel,sign*158,134,z,5,243).rotateZ(PI/2);
      cylinder(g,bronze,sign*48,134,z,6.8,12).rotateZ(PI/2)
   }
   box(g,grey,sign*32,134,0,29,18,48,1.2);
   box(g,mint,sign*32,134,24.04,19,2,.12);
   for(const z of [-1,1]){
      box(g,steel,sign*11,132.1,z*16,38,4.1,6.5,.42);
      box(g,black,sign*13,132.1,z*13.4,31,2.6,1.72,.24);
      cylinder(g,mid,sign*12,134.2,z*16,1.7,.62,8)
   }
   flatten(g)
 }
 flatten(base);
 // Synchronized opposing forks. Release, translate, lock and clear.
 return q=>{
   const oldFork=s(q,0,.14)-s(q,.245,.51),newFork=s(q,.47,.735)-s(q,.86,1);
   holders[0].position.x=-span*(1-oldFork);holders[1].position.x=span*(1-newFork);
   return {rise:24*(s(q,.14,.245)-s(q,.735,.86)),probeX:-span*s(q,.245,.51),cutterX:span*(1-s(q,.47,.735))}
 }
}


// Open a radial window through the exact CAD tessellation. The two
// illustrative section faces follow the actual housing's turned profile.
function section(root,housing,m){
 const crop={value:1.2},cap=node(root);
 function clip(material){
   material.onBeforeCompile=shader=>{
     shader.uniforms.rxWindow=crop;
     shader.vertexShader='varying vec2 rxLoc;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrxLoc=position.xz;');
     shader.fragmentShader='varying vec2 rxLoc;uniform float rxWindow;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(rxLoc.y>rxWindow*length(rxLoc))discard;');
   };
   material.customProgramCacheKey=()=>'rx5-section'
 }
 const wall=housing.children[0];
 clip(wall.material);
 const profile=[[58.35,-26],[59,-25.35],[59,-19],[58.4,-18.4]];
 for(let i=0;i<6;i++){
   const y=-17.4+4.15*i;
   profile.push([58.4,y],[57.95,y+.45],[57.35,y+.45],[57.15,y+.65],[57.15,y+2.4],[57.35,y+2.6],[57.95,y+2.6],[58.4,y+3.05])
 }
 profile.push([58.4,7.8],[59,8.4],[59,14.25],[58.25,15],[49,15],[48.5,14.5],[48.5,-18],[16.3,-18],[16,-18.3],[16,-25.7],[16.3,-26],[20.8,-26],[21.1,-25.7],[21.1,-25.3],[22.5,-25.3],[22.5,-25.7],[22.8,-26],[44.2,-26],[44.5,-25.7],[44.5,-25.3],[47,-25.3],[47,-25.7],[47.3,-26]);
 const shape=new T.Shape(profile.map(c=>new T.Vector2(...c)));
 const sectionSurface=new T.ShapeGeometry(shape);
 const tex=new Uint8Array(32*32*4);
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
   const c=(i+j)%32<4?55:115;
   tex.set([c,c+19,c+25,255],(j*32+i)*4)
 }
 const grain=new T.DataTexture(tex,32,32,T.RGBAFormat);grain.needsUpdate=true;
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(.7,.7);grain.minFilter=T.LinearMipmapLinearFilter;
 grain.magFilter=T.LinearFilter;grain.generateMipmaps=true;grain.colorSpace=T.SRGBColorSpace;
 const hatched=new T.MeshBasicMaterial({map:grain,side:T.DoubleSide});
 const left=mesh(cap,sectionSurface,hatched),right=mesh(cap,sectionSurface,hatched);
 // A sleeve remains below the advancing edge. A 50× physical thickness
 // expresses a radial correction small enough to disappear at display size.
 const excess=new T.MeshStandardMaterial({color:0xef7020,roughness:.37,metalness:.42,emissive:0x5b2702,side:T.DoubleSide});
 const face=new T.MeshBasicMaterial({color:new T.Color(1.34,.53,.074),side:T.DoubleSide});
 const sleeve=mesh(root,new T.CylinderGeometry(1,1,1,192,1,true),excess);
 clip(excess);
 const surfaceArc=mesh(root,new T.PlaneGeometry(1,1),face);
 const surfaceLeft=mesh(root,new T.PlaneGeometry(1,1),face);
 const fresh=new T.MeshStandardMaterial({color:0x48d2bd,roughness:.22,metalness:.72,emissive:0x055949,side:T.DoubleSide,transparent:true});
 const bore=mesh(root,new T.CylinderGeometry(48.45,48.45,1,192,1,true),fresh);
 clip(fresh);
 const boundary=mesh(root,new T.RingGeometry(.01,1,192),face);boundary.rotation.x=-PI/2;
 const strip=boundary.geometry.attributes.position;
 const ruler=node(root,48.48,0,.12);
 box(ruler,m.mint,0,0,0,.088,1,.11);
 const glyphs=[];
 for(const flip of [-1,1]){
    const g=node(root);glyphs.push(g);
    mesh(g,new T.ConeGeometry(.21,.55,20),m.white).rotation.z=-flip*PI/2;
    box(g,m.white,-flip*.93,0,0,1.41,.06,.06)
 }
 const surface=(obj,angle,r,w,h)=>{
   obj.position.set((r+w/2)*cos(angle),-18+h/2,(r+w/2)*sin(angle));
   obj.rotation.y=-angle;obj.scale.set(w,h,1)
 };
 return (a,h,w,on)=>{
   const radius=48.5-w;
   const θ=(1-a)*PI/2;
   crop.value=a<.0001?1.01:sin(θ);
   cap.visible=a>.0001;left.rotation.y=θ-PI;right.rotation.y=-θ;
   sleeve.visible=h>.001&&w>.0001;
   sleeve.scale.set(radius,h, radius);sleeve.position.y=-18+h/2;
   surfaceArc.visible=surfaceLeft.visible=sleeve.visible&&cap.visible;
   surface(surfaceArc,θ,radius,w,h);surface(surfaceLeft,PI-θ,radius,w,h);
   const b=32.5-h;
   bore.visible=on&&b>.003;
   fresh.opacity=.55*a+.18;
   bore.position.y=14.5-b/2;bore.scale.y=Math.max(.001,b);
   ruler.visible=a>.97&&b>.01;
   ruler.scale.y=b;ruler.position.y=14.5-b/2;
   boundary.visible=sleeve.visible&&a<.0001&&w>.1;
   if(boundary.visible){
      for(let i=0;i<=192;i++)strip.setXYZ(i,radius*cos(TAU*i/192),radius*sin(TAU*i/192),0);
      for(let i=0;i<=192;i++)strip.setXYZ(193+i,48.5*cos(TAU*i/192),48.5*sin(TAU*i/192),0);
      strip.needsUpdate=true;boundary.frustumCulled=false;boundary.position.y=h-18;
   }
   for(const [i,g] of glyphs.entries()){
      g.visible=a>.995&&h>3;g.position.set(i?48.78:radius-.30,h-20.3,.21)
   }
 }
}
function makeChips(root,m){
 const curled=Array.from({length:35},(_,i)=>V(.54*cos(.43*i)*(1+i*.013),.061*i,.54*sin(.43*i)*(1+i*.013)));
 const bundle=new T.InstancedMesh(new T.TubeGeometry(new T.CatmullRomCurve3(curled),32,.067,5),m.steel,39);
 const random=i=>Math.abs(sin(i*678.347)*125.6)%1;
 const tmp=new T.Object3D();
 root.add(bundle);bundle.frustumCulled=false;
 return (p,y,a,v)=>{
    let n=0;
    if(v)for(let i=0;i<39;i++){
       const age=(p*(5.8+random(i)*2.4)+random(i*3+8))%1;
       if(age>step(p,.185,.30))continue;
       const r=48.25-age*(3+11*random(i*6+7)),z=age*(2+7*random(i+13));
       tmp.position.set(r*cos(a)-z*sin(a),y+age*(6+27*random(i+35)-9*age),r*sin(a)+z*cos(a));
       tmp.rotation.set(i+age*5,i*2+age*6,i+age*8);
       tmp.scale.setScalar((.32+.57*random(i+24))*(1-s(age,.62,1)));
       tmp.updateMatrix();bundle.setMatrixAt(n++,tmp.matrix)
    }
    bundle.count=n;bundle.visible=n>0;bundle.instanceMatrix.needsUpdate=true
 }
}
const theta0=-PI/2;
function touches(q,r){
 const f=4*clamp(q,0,1),id=Math.min(3,Math.floor(f)),v=f-id;
 // Four contacts. Return clear before moving to another quadrant.
 const angle=theta0+(id+(id===3?0:s(v,.66,1)))*PI/2;
 const stroke=s(v,.00,.30)-s(v,.49,.65);
 const rho=mix(31,r-2,stroke);
 return {id,angle,x:rho*cos(angle),z:rho*sin(angle),hit:v>=.30&&v<=.49,count:id+(v>=.30?1:0)}
}
function witness(root,m){
 let spots=[],lines=[];
 for(let i=0;i<4;i++){
   let g=node(root);spots.push(g);hollow(g,m.mint,0,0,0,2.6,.1);
   box(g,m.mint,0,0,0,1.84,.16,.14);box(g,m.mint,0,0,0,.16,1.84,.14);
   const a=theta0+i*PI/2;
   g.position.set(48.25*cos(a),0,48.25*sin(a));g.rotation.y=PI/2-a;
   if(i>=2){
     const line=cylinder(root,new T.MeshBasicMaterial({color:0x2ad6bf,transparent:true,opacity:.51}),0,0,0,.19,96.3,6);
     line.quaternion.setFromUnitVectors(Y,V(cos(a),0,sin(a)));lines.push(line)
   }
 }
 return (n,y)=>{
   for(let i=0;i<4;i++){
     spots[i].position.y=y;spots[i].visible=i<n;
     if(i>=2){lines[i-2].visible=i<n;lines[i-2].position.y=y}
   }
 }
}


// Drive every joint, witness and cut surface directly from chapter time so
// seeking backward restores the earlier physical state.
export function createRepair10(parent){
 const root=node(parent);root.name='RX-5 • bore correction';
 const standard=(color,metalness=.72,roughness=.29,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts});
 const m={grey:standard(0x37434c),black:standard(0x091118,.34,.4),mid:standard(0x56636a),
    steel:standard(0x9ca9b2,.84,.26),polish:standard(0xe2f3ff,.94,.19),
    bronze:standard(0x754119,.73,.33),gold:standard(0xa97526,.68,.25),
    insert:standard(0xefbd63,.61,.285,{emissive:0x3c1e00}),
    white:new T.MeshBasicMaterial({color:new T.Color(1.3,1.63,1.94)}),
    mint:new T.MeshBasicMaterial({color:new T.Color(.08,1.64,1.21)})};
 const {jaws,head,ways,stylus,housing}=fixture(root);
 const bore=finishCartridge(root,m),rack=toolBank(root,m),skin=section(housing,housing,m);
 const chips=makeChips(root,m),marks=witness(root,m);
 // A local contact halo indicates each captured point. It never replaces the
 // probe ball or hides the contact in a solid marker.
 const halo=hollow(root,m.mint,0,0,0,2.96,.13);halo.visible=false;
 const witnessLight=new T.PointLight(0x53e8d1,0,23,2);root.add(witnessLight);
 const goldLight=new T.PointLight(0xfad396,0,22,2);root.add(goldLight);
 const tilt=-70*PI/180;
 const face=V(54*cos(tilt),17,54*sin(tilt));
 const datum=V(0,8,-31),park=V(0,dock,0),tip=V(),pos=V();
 // Analytical free-state overlay, magnified deviation only. The CAD
 // surface remains nominal and the gauge uses unmagnified dimensions.
 const released=node(root);
 const ref=new T.MeshBasicMaterial({color:0xd5f2fc,transparent:true,opacity:.8});
 const miss=new T.MeshBasicMaterial({color:0x5af2cf});
 const datumCircle=new T.Mesh(new T.TorusGeometry(48.5,.18,6,192),ref);
 datumCircle.rotation.x=-PI/2;released.add(datumCircle);released.position.y=15.7;
 const contour=new T.Mesh(new T.TorusGeometry(48.5,.46,8,192),miss);
 contour.rotation.x=-PI/2;released.add(contour);
 const radials=[];
 for(let i=0;i<4;i++){
   const spoke=new T.Mesh(new T.CylinderGeometry(.18,.18,1,8),i%2?ref:miss);
   const angle=i*PI/4;
   spoke.quaternion.setFromUnitVectors(Y,V(cos(angle),0,sin(angle)));
   released.add(spoke);radials.push(spoke)
 }
 const band=new T.Mesh(new T.RingGeometry(44.5,52.5,192),
   new T.MeshBasicMaterial({color:0x24e8c9,opacity:.12,side:T.DoubleSide,transparent:true,depthWrite:false}));
 band.position.y=-.15;band.rotation.x=-PI/2;released.add(band);
 let cam={};
 function update({phase='locate',p=0,t=0,before=96.94,after=97.002,oval=0,springOK=true,retain=false,mill='C2',serial='RX-001'}={}){
   p=clamp(p,0,1);
   const opening=phase==='spring',position=p;
   if(opening){phase='verify';p=.928+.072*s(position,0,.31)}
   released.visible=opening;
   const locating=phase==='locate',cutting=phase==='recut',verify=phase==='verify';
   const prior=clamp((after-before)/2,0,.12);
   const width=prior*(cutting?radialScale:1);
   const feed=cutting?step(p,.18,.84):verify?1:0;
   const slice=cutting?s(p,.26,.425)-s(p,.73,.85):0;
   const open=locating?1-s(p,.085,.18):verify&&(opening||!retain)?s(p,.928,.99):0;
   for(const jaw of jaws)jaw.position.x=open*11;
   housing.position.y=locating?14*(1-s(p,0,.091)):0;
   const q=locating?step(p,.80,1):verify?1-step(p,0,.22):1;
   const {rise,probeX,cutterX}=rack(q);
   let stage='',hit=false,n=0,a=0;
   const engage=cutting&&p>=.18&&p<=.84;
   skin(slice,32.5*(1-feed),width,cutting);
   if(!cutting){
      const lo=locating?.37:.34,hi=locating?.71:.80;
      const scan=touches(step(p,lo,hi),locating?48.5-prior:48.5);
      n=scan.count;hit=scan.hit;
      if(locating&&p<lo){
        const approach=s(p,.03,.21),inward=s(p,.29,.34);
        pos.set(face.x*approach,86-59*approach,-50.74*approach);
        pos.y-=10*(s(p,.218,.252)-s(p,.27,.297));
        if(p>=.218&&p<.29){pos.x=face.x;pos.z=face.z}
        pos.x*=1-inward;pos.z=mix(pos.z,datum.z,inward);
        pos.y-=19*s(p,.329,lo);
        hit=p>=.252&&p<.27;
        stage=p<.085?'Seat on pads':p<.18?'Close soft jaws':p<.294?'Touch datum face':'Enter register';
      }else if(verify&&p<lo){
        pos.copy(park).lerp(datum,s(p,.22,lo));
        stage=p<.22?'Load ruby probe':'Enter register';
      }else if(p<hi){
        pos.set(scan.x,8,scan.z);
        stage=(locating?'Find center':'Verify ID')+' · '+(scan.id+1)+' / 4';
      }else{
        pos.set(scan.x,8,scan.z).lerp(park,s(p,hi,locating?.80:.915));
        stage=locating?(p<.8?'Clear bore':'Load boring head'):(p<.928?'Retract probe':retain&&!opening?'Hold for release':'Open soft jaws');
      }
      head.position.copy(pos);head.position.y+=rise;
      stylus.position.copy(pos);stylus.position.x+=probeX;
      bore.position.set(cutterX,dock,0);
      tip.copy(stylus.position);
   }else{
      stage=p<.18?'Approach seat':p<.34?'Finish bore':p<.755?'Section · cutting edge':p<.84?'Reach shoulder':'Retract cartridge';
      // Two revolutions into the window. Once synchronized, the virtual
      // camera samples the edge at the same angular position every turn.
      a=TAU*(2*s(p,.02,.33)+s(p,.758,.927));
      const y=mix(dock,14.5,s(p,0,.18))-32.48*feed+(dock+17.98)*s(p,.845,1);
      pos.set(0,y,0);
      head.position.copy(pos);bore.position.copy(pos);stylus.position.set(probeX,dock,0);
      tip.set(48.5*cos(a),y,48.5*sin(a));
   }
   if(opening){
     const parkX=-143*s(position,0,.29);
     head.position.x+=parkX;stylus.position.x+=parkX;tip.copy(stylus.position)
   }
   root.userData.serial=serial;root.userData.station=mill;
   ways.position.set(head.position.x,0,head.position.z-23);
   bore.rotation.y=-a;
   marks(!cutting&&q===0?n:0,8);
   chips(p,tip.y,a,engage);
   halo.position.copy(tip);halo.visible=hit;
   witnessLight.position.copy(tip);witnessLight.intensity=hit?17:0;
   goldLight.position.copy(tip).add(V(-3,3,6));goldLight.intensity=engage?26:0;
   const exchange=locating?s(p,.685,.818):verify?1-s(p,.19,.375):1-s(p,0,.173)+s(p,.85,1);
   const near=locating?s(p,.035,.21)-s(p,.692,.81):verify?s(p,.18,.36)-s(p,.79,.98):0;
   const detail=cutting?s(p,.315,.466)-s(p,.701,.85):0;
   let focus,eye,azimuth,elevation,dist;
   if(cutting){
      const tighten=s(p,0,.209)-s(p,.811,1);
      focus=V(0,8-9*feed,0);
      azimuth=-.47+.29*tighten;elevation=.675+.27*tighten;dist=254-77*tighten+42*(s(p,.68,.79)-s(p,.84,1));
   }else{
      const angle=locating?-.64+.51*s(p,.05,.758):-.14-.40*s(p,.32,.94);
      focus=V(.12*near*pos.x,6+.29*near*pos.y,.12*near*pos.z);
      azimuth=mix(angle,-PI/4,near);elevation=.57+.32*near;dist=304-157*near;
   }
   focus.lerp(V(0,118,0),exchange);
   azimuth=mix(azimuth,-.26,exchange);elevation=mix(elevation,.23,exchange);
   dist=mix(dist,344,exchange);
   const dir=V(sin(azimuth)*cos(elevation),sin(elevation),cos(azimuth)*cos(elevation));
   if(detail>0){
     focus.lerp(V(43.3,tip.y+2.6,-.7),detail);
     dir.lerp(V(-.23,.16,.96).normalize(),detail).normalize();
     dist=mix(dist,46.7-7.1*s(p,.459,.705),detail)
   }
   if(opening){
     const progress=s(position,.06,.45),d=oval*progress*.25;
     contour.scale.set(1+d/48.5,1-d/48.5,1);
     miss.color.setHex(!springOK&&progress>.89?0xffac5e:0x4df8d5);
     radials.forEach((bar,i)=>bar.scale.y=97+2*d*[1,0,-1,0][i]);
     const up=s(position,0,.5);
     dir.lerp(V(0,.974,.221),up).normalize();
     focus.lerp(V(0,10,0),up);dist=mix(dist,222,up)
   }
   eye=dir.multiplyScalar(dist).add(focus);
   halo.quaternion.setFromUnitVectors(V(0,0,1),eye.clone().sub(tip).normalize());
   cam={eye,target:focus};
   return {stage,point:tip.clone(),count:n,hit,feed,section:slice,radial:prior,
      cutting:engage,probe:stylus.position.clone(),clamped:open<.001,receiver:head.position.clone(),
      cutter:bore.position.clone(),viewDetail:detail}
 }
 update({});
 return {root,update,view:()=>({eye:cam.eye.clone(),target:cam.target.clone()})}
}

