import {registerAssembly,motionMode,simplifyVisible,restoreVisible} from './motion.js'
import {viewer} from './viewer.js'
import {systems,district,film} from './design.js'
import {crew} from './crew.js'
import {network} from './network.js'
import {palette} from './capacity.js'
import {finish} from './finish.js'
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {hangarEnvironment} from './lighting.js'
import {treat,concrete} from './surfaces.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {mill} from './mills.js'
import {station} from './line.js'
import {hall} from './hall.js'
import {logistics} from './logistics.js'
const V=(...p)=>new T.Vector3(...p), PI=Math.PI, H=PI/2,cache=new Map(),mats=new Map(),tex=new Map()
function mat(hex,metalness=.12,roughness=.45,emissiveIntensity=0){
 const k=[hex,metalness,roughness,emissiveIntensity].join('/')
 if(!mats.has(k)) mats.set(k,new T.MeshStandardMaterial({color:hex,metalness,roughness,emissive:emissiveIntensity?hex:0,emissiveIntensity}))
 return mats.get(k)
}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function mesh(p,x,y,z,geo,m){const b=new T.Mesh(geo,m);b.position.set(x,y,z);p.add(b);b.castShadow=!m.transparent&&!m.isMeshBasicMaterial;b.receiveShadow=!m.transparent;return b}
function geo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k)}
function box(p,x,y,z,w,h,d,m,r=0){
 return mesh(p,x,y,z,geo([w,h,d,r].join('_'),()=>r>.0001?new RoundedBoxGeometry(w,h,d,1,Math.min(w*.48,h*.48,d*.48,r)):new T.BoxGeometry(w,h,d)),m)
}
function cyl(p,x,y,z,r,h,m,n=20){return mesh(p,x,y,z,geo('cy'+[r,h,n].join('-'),()=>new T.CylinderGeometry(r,r,h,n)),m)}
function tube(p,points,r,m){return mesh(p,0,0,0,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>q.isVector3?q:V(...q))),Math.max(10,points.length*3),r,7,false),m)}
function texture(w,h,f){const el=document.createElement('canvas');el.width=w;el.height=h;f(el.getContext('2d'),w,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function label(p,s,x,y,z,w,h,color='#fff',bg=null){
 const k=[s,w,h,color,bg].join(':')
 if(!tex.has(k)){const t=texture(Math.max(128,Math.min(1024,Math.round(96*w/h))),96,(g,a,b)=>{
 if(bg){g.fillStyle=bg;g.fillRect(0,0,a,b)}g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 72px Arial';g.fillText(s,a*.5,50,a*.98)
 });tex.set(k,new T.MeshBasicMaterial({map:t,alphaTest:.23,toneMapped:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1}))}
 return mesh(p,x,y,z,new T.PlaneGeometry(w,h),tex.get(k))
}
function light(p,x,y,z,c,s,d){let l=new T.PointLight(c,s,d);l.position.set(x,y,z);p.add(l);return l}
function adapter(cuts=true,detail=false){
 let sx=.17,sz=.11,o=.011
 let shape=new T.Shape();shape.moveTo(-sx+o,-sz);for(let [x,z] of [[sx-o,-sz],[sx,-sz+o],[sx,sz-o],[sx-o,sz],[-sx+o,sz],[-sx,sz-o],[-sx,-sz+o]])shape.lineTo(x,z);shape.closePath()
 function hole(x,y,r){let a=new T.Path();a.absarc(x,y,r,0,PI*2,true);shape.holes.push(a)}
 if(cuts){hole(0,0,.0714);for(let a of [-1,1]){for(let b of [-1,1])hole(a*.1394,b*.0714,.01122)
 let hp=new T.Path(),x=a*.1088;hp.moveTo(x-.0136,-.0238);hp.lineTo(x-.0136,.0238);hp.absarc(x,.0238,.0136,Math.PI,0,true);hp.lineTo(x+.0136,-.0238);hp.absarc(x,-.0238,.0136,0,Math.PI,true);shape.holes.push(hp)}}
 let g=new T.ExtrudeGeometry(shape,{depth:.079,bevelThickness:.003,bevelSize:.002,bevelSegments:1,curveSegments:detail?32:5});g.rotateX(-H);g.center();return g
}
function part(p,x,y,z,finished=true,fine=false){return finished?mesh(p,x,y,z,geo(fine?'fineAd':'ad',()=>adapter(true,fine)),mat(0xb6cad5,.78,.3)):box(p,x,y,z,.34,.085,.22,mat(0x9ca9b4,.67,.38),.003)}
// Bake each rigid assembly in its own frame. Preserve articulated joints, glass and live displays.
function batch(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),buckets=new Map()
 function visit(obj){
  if(obj.userData.dynamic)return
  if(obj.userData.rigid){batch(obj);return}
  if(!obj.visible)return
  if(obj.isMesh&&!obj.isInstancedMesh&&!Array.isArray(obj.material)&&!obj.material.transparent){
   let k=obj.material.uuid
   if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(obj)
  }
  for(let q of obj.children)visit(q)
 }
 for(let child of [...root.children])visit(child)
 const remember=registerAssembly(root,buckets)
 for(let items of buckets.values()){
  if(items.length<2)continue
  let list=items.map(obj=>{
   let g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
   g.clearGroups();if(!g.attributes.normal)g.computeVertexNormals()
   for(let a in g.attributes)if(!['position','normal','uv'].includes(a))g.deleteAttribute(a)
   if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld));return g
  })
  let g=mergeGeometries(list,false);if(!g)continue
  let b=mesh(root,0,0,0,g,items[0].material);b.castShadow=items.some(o=>o.castShadow);remember?.(items,b);for(let obj of items)obj.removeFromParent()
 }
}
const ctx={T,box,cyl,group,mat,label,tube,part,light}
function floor(world,spots){
 const steel=mat(0x425973,.52,.42),belt=mat(0x122132,.5,.36),edge=mat(0x92c5dc,.66,.33),lightblue=mat(0x4be5ff,.12,.4,2)
 const slab=group(world);box(slab,0,-.38,0,31.54,.68,20.54,belt,.11)
 box(slab,0,-.48,0,31.58,.045,20.57,steel,.02)
 box(slab,0,-.098,0,31.31,.14,20.23,steel,.04)
 for(let i=-15;i<=15;i++){
  box(slab,i,-.204,10.27,.936,.215,.028,steel,.01)
  for(let j of [-1,1])cyl(slab,i+.408*j,-.21,10.294,.021,.011,edge,8).rotation.x=H
  if(i%4===0)box(slab,i,-.22,10.297,.42,.026,.014,lightblue,.005)
 }
 const map=texture(4096,2640,(a,w,h)=>{
 const s=w/31;a.save();a.scale(s,h/20);a.translate(15.5,10)
 a.fillStyle='#58697b';a.fillRect(-16,-11,32,22)
 function stripe(x,z,x2,z2,width,color){a.beginPath();a.moveTo(x,z);a.lineTo(x2,z2);a.strokeStyle=color;a.lineWidth=width;a.stroke()}
 for(let i=-10;i<=10;i++){stripe(-15.5,i*1.5,15.5,i*1.5,.015,'#435061');stripe(i*1.5,-10,i*1.5,10,.015,'#435061')}
 a.fillStyle='#293d4f';a.fillRect(-15.5,-1.73,31,3.1)
 for(let j of [-1.66,1.32,7.7,9.94])stripe(-15.4,j,15.4,j,.067,'#d7ae53')
 for(let j of [-1.52,1.18,7.83,9.78])stripe(-15.4,j,15.4,j,.02,'#e3e6df')
 for(let i=-15;i<15;i++){
  stripe(i,-.17,i+.42,-.17,.028,'#bac9cc')
  for(let j of [-.89,.54]){let v=j<0?-.13:.13
  stripe(i,j-.125,i+v,j,.042,'#80a3b4');stripe(i,j+.125,i+v,j,.042,'#80a3b4')}
 }
 for(let [id,b] of Object.entries(spots)){
 let [x,z]=b.pos;let mill=id[0]=='m';let wid=mill?5.17:id=='printer'||id=='stores'?3.48:6.02,dep=mill?6.22:5.61
 a.fillStyle=mill?'#728494':'#718293';let y=z+(mill?.4:0)
 a.fillRect(x-wid/2,y-dep/2,wid,dep)
 a.strokeStyle='#a6bac2';a.lineWidth=.026;a.strokeRect(x-wid/2,y-dep/2,wid,dep)
 for(let v of [-1,1])for(let u of [-1,1]){
 let px=x+v*wid*.5,py=y+u*dep*.5;stripe(px,py,px-v*.34,py,.062,'#f1b640');stripe(px,py,px,py-u*.34,.062,'#f1b640')}
 a.fillStyle='rgba(18,28,43,.65)';a.fillRect(x-1.25,y+dep/2-.09,2.5,.39);a.fillStyle='#deecf1';a.font='bold .22px Arial';a.textAlign='center';a.fillText(b.short.toUpperCase(),x,y+dep/2+.18,2.25)
 }
 for(let i=0;i<5;i++){let x=-14.1+i*6.92;for(let k=0;k<8;k++)stripe(x+k*.14,8.2,x+k*.14+.12,8.45,.06,'#ffc456')}
 a.font='bold .33px Arial';a.fillStyle='#c6d3dd';a.fillText('F O R G E     /     F A C I L I T Y    0 1',0,9.21)
 for(let x of [-10,10])a.fillText('WALKWAY     +     KEEP CLEAR',x,9.2)
 a.restore();concrete(a,w,h);let data=a.getImageData(0,0,w,h),d=data.data;for(let i=0;i<d.length;i+=4){let v=(Math.random()-.5)*12;d[i]+=v;d[i+1]+=v;d[i+2]+=v}a.putImageData(data,0,0)
 })
 let ground=mesh(slab,0,0,0,new T.PlaneGeometry(31,20),new T.MeshStandardMaterial({color:0xebf1fa,roughness:.55,metalness:.24,map}));ground.rotation.x=-H;ground.castShadow=false
 batch(slab)
 let bg=mesh(world,0,-.96,0,new T.PlaneGeometry(340,340),mat(0x0b1320,0,.95));bg.rotation.x=-H;bg.castShadow=false
 let grid=new T.GridHelper(160,80,0x446078,0x365470);grid.position.y=-.905;grid.material.transparent=true;grid.material.depthWrite=false;grid.material.opacity=.26;world.add(grid)
}
const softshadow=()=>texture(128,128,(g)=>{let r=g.createRadialGradient(64,64,5,64,64,64);r.addColorStop(0,'rgba(0,5,16,.94)');r.addColorStop(.38,'rgba(0,6,19,.7)');r.addColorStop(.76,'rgba(1,4,12,.19)');r.addColorStop(1,'rgba(5,9,23,0)');g.fillStyle=r;g.fillRect(0,0,128,128)})
let sm
function shade(p,x,z,w,d,opacity=.86,y=.018){sm=sm||softshadow();let a=mesh(p,x,y,z,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:sm,transparent:true,depthWrite:false,opacity}));a.rotation.x=-H;return a}
function guidance(p,coords,color=0x28eaff,r=.034){
 const points=coords.map(([x,z])=>V(x,.034,z))
 const path=new T.CurvePath()
 for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
 const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.84})
 for(let j=1;j<points.length;j++) {
 const a=points[j-1],b=points[j],d=b.clone().sub(a);if(d.length()<.001)continue
 const q=box(p,(a.x+b.x)/2,.028,(a.z+b.z)/2,r,.009,d.length(),m);q.rotation.y=Math.atan2(d.x,d.z)
 }
 const emit=mat(color,.12,.28,2),count=Math.max(3,Math.round(path.getLength()/3.7))
 let streaks=Array.from({length:count},()=>box(p,0,.06,0,.075,.018,.46,emit))
 return t=>{streaks.forEach((b,i)=>{let u=(t*1.65/path.getLength()+i/count)%1,pos=path.getPoint(u),v=path.getTangent(u);b.position.set(pos.x,.044,pos.z);b.rotation.y=Math.atan2(v.x,v.z)})}
}
function labView(scene){
 const root=group(scene),final=group(root),stock=group(root),assembled=group(root),dims=group(root),scanner=group(root),measure=mat(0x4deaff,.1,.34,1.1)
 const alu=mat(0xb4c5d2,.84,.275),steel=mat(0x536278,.8,.23),dark=mat(0x182532,.6,.36),brass=mat(0xd69734,.68,.34)
 const body=mesh(final,0,0,0,adapter(true,true),alu)
 const blank=box(stock,0,0,0,.345,.088,.223,mat(0xa6b3bc,.74,.39),.003)
 let inner=new T.EdgesGeometry(body.geometry,29);final.add(new T.LineSegments(inner,new T.LineBasicMaterial({color:0xd0e6fc,opacity:.43,transparent:true})))
 let ring=(p,x,y,z,r,d,c)=>{let s=mesh(p,x,y,z,new T.TorusGeometry(r,d,7,64),c);s.rotation.x=H;return s}
 for(let i=0;i<22;i++)ring(final,0,.04255,0,.075+i*.00053,.000125,steel)
 for(let sx of [-1,1])for(let sz of [-1,1])ring(final,sx*.1394,.042,sz*.0714,.018,.0007,steel)
 const mark=label(final,'F-204  /  C',0,.0428,.089,.08,.011,'#283949');mark.rotation.x=-H
 let fast=[]
 for(let i of [-1,1])for(let j of [-1,1]){
  let s=group(assembled,i*.1394,0,j*.0714)
  cyl(s,0,.052,0,.021,.018,steel,48);cyl(s,0,.0611,0,.011,.0006,dark,6);cyl(s,0,-.01,0,.011,.108,steel)
  for(let u=0;u<15;u++)ring(s,0,-.065+u*.0046,0,.0105,.00088,steel)
  fast.push(s)
 }
 let base=group(assembled)
 box(base,0,-.064,0,.39,.042,.26,dark,.008)
 for(let j of [-1,1])box(base,0,-.063,j*.129,.35,.004,.006,brass)
 let optics=group(assembled)
 cyl(optics,0,.035,0,.069,.082,dark,64)
 for(let i=0;i<9;i++)cyl(optics,0,.062+i*.003,0,.073-i*.0002,.0018,steel,64)
 cyl(optics,0,.082,0,.035,.004,brass,64);cyl(optics,0,.088,0,.03,.008,mat(0x13344f,.85,.095),64);ring(optics,0,.092,0,.027,.001,measure)
 const m1=label(dims,'100 mm',0,.006,.151,.079,.019,'#a9f7ff');m1.rotation.x=-H
 for(let sign of [-1,1]){box(dims,.106*sign,0,.151,.128,.001,.00075,measure);box(dims,.17*sign,0,.145,.0008,.001,.026,measure)}
 let m2=label(dims,'60 mm',-.206,.006,0,.068,.017,'#a9f7ff');m2.rotation.set(-H,0,-H)
 for(let sign of [-1,1]){box(dims,-.206,0,.074*sign,.00075,.001,.072,measure);box(dims,-.2,0,.11*sign,.024,.001,.0008,measure)}
 box(scanner,0,.045,0,.001,.001,.24,measure);box(scanner,0,.015,0,.0009,.062,.24,new T.MeshBasicMaterial({color:0x39ddff,transparent:true,opacity:.25}))
 root.scale.setScalar(13);root.position.y=2.56
 let plinth=group(scene)
 for(let j=0;j<4;j++)cyl(plinth,0,.05-j*.076,0,3.55+j*.18,.078,j===1?measure:dark,128)
 ring(plinth,0,.092,0,3.23,.008,steel)
 for(let i=0;i<120;i++){let a=i*2*PI/120;box(plinth,3.12*Math.sin(a),.095,3.12*Math.cos(a),.009,.006,i%5?.054:.14,i%5?steel:measure).rotation.y=a}
 cyl(plinth,0,-.46,0,4,.6,dark,128);batch(plinth)
 shade(scene,0,0,6.6,4.5,.83,.1)
 let under=mesh(scene,0,-.78,0,new T.PlaneGeometry(150,150),mat(0x101f31,.43,.53));under.rotation.x=-H;under.castShadow=false
 return (t,mode,spread)=>{let mounted=mode==='fit';final.visible=mode!=='stock';stock.visible=mode==='stock';dims.visible=mode==='stock'||mode==='cut';scanner.visible=mode==='scan';assembled.visible=mounted;scanner.position.x=.17*Math.sin(t*1.6)
 optics.position.y=spread*.1;base.position.y=-spread*.07;fast.forEach((s,i)=>{s.position.y=spread*.135;s.rotation.y=-spread*9+i})}
}
export const spots={
 stores:{pos:[-13,-5.48],short:'Stock',focus:[0,1.85,0],eye:[3.95,3.77,8.81],high:4.44},
 m1:{pos:[-8.4,-5.55],short:'CNC 01'},m2:{pos:[-2.8,-5.55],short:'CNC 02'},m3:{pos:[2.8,-5.55],short:'CNC 03'},m4:{pos:[8.4,-5.55],short:'CNC 04'},
 printer:{pos:[13,-5.35],short:'Additive',focus:[0,1.38,.31],eye:[2.25,2.6,6.1],high:3.3},
 prep:{pos:[-11.3,4.58],short:'Saw',focus:[0,1.06,0],eye:[3.86,3.81,6.7]},
 finish:{pos:[-4,4.58],short:'Finish',focus:[0,1.16,0],eye:[-3.66,3.76,6.6]},
 qa:{pos:[3.01,4.58],short:'Inspection',focus:[0,1.36,.1],eye:[2.98,3.68,6.9]},
 dock:{pos:[10.6,4.58],short:'Dispatch',focus:[0,1.08,.2],eye:[4.0,4.34,8.28]}
}
export function init(view,onPick){
 const rr=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false})
 rr.outputColorSpace=T.SRGBColorSpace;rr.toneMapping=T.ACESFilmicToneMapping;rr.toneMappingExposure=1.03
 rr.shadowMap.enabled=true;rr.shadowMap.type=T.PCFSoftShadowMap
 const post=finish(rr);const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.065,230),ctl=new OrbitControls(cam,view)
 ctl.enableDamping=true;ctl.dampingFactor=.105;ctl.minDistance=1.65;ctl.maxDistance=185;ctl.minPolarAngle=.045;ctl.maxPolarAngle=1.492;ctl.zoomSpeed=.78;ctl.screenSpacePanning=false
 scene.background=new T.Color(0x0b1321);scene.fog=new T.FogExp2(0x101c2c,.0086)
 scene.environment=hangarEnvironment(T,rr);scene.environmentIntensity=.68
 const sun=new T.DirectionalLight(0xffefd8,2.23);sun.position.set(-12,23,12);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-21,right:21,bottom:-20,top:20,near:1,far:70});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.018;sun.shadow.radius=4
 const sky=new T.HemisphereLight(0xd4e9ff,0x49658b,.71);scene.add(sun,sky);let rim=new T.DirectionalLight(0x85caff,2.13);rim.position.set(5,8,-12);scene.add(rim)
 const plant=group(scene),lab=group(scene);lab.visible=false;let labAnim=labView(lab)
 const outer=group(plant),{back}=hall(ctx,outer);if(back)back.userData.rigid=true;batch(outer);floor(plant,spots)
 const people=group(plant),crewAnim=crew(ctx,people);batch(people)
 const region=group(scene),studio2=group(scene)
 let lightBlend=0,regionAnim,rigAnim,rig,passKey=''
 const spotsNight=[[-10,5,-2,0x91dfff],[-1,6,-4,0xffca87],[9,5,-2,0x9ce9ff],[-8,5,5,0xf8b667],[5,5,5,0x91cfff]].map(([x,y,z,c])=>light(scene,x,y,z,c,0,11))
 function stageFor(root){
  const bg=mesh(root,0,-1.01,0,new T.PlaneGeometry(260,260),mat(0x0d1727,.34,.6))
  bg.rotation.x=-H;bg.castShadow=false
  const grid=new T.GridHelper(150,150,0x5e88aa,0x446078);grid.material.transparent=true;grid.material.depthWrite=false;grid.material.opacity=.22;grid.position.y=-.968;root.add(grid)
 }
 function makeRig(){
  stageFor(studio2)
  const platform=group(studio2)
  cyl(platform,0,-.252,.1,5.95,.48,mat(0x1a2c43,.68,.44),128)
  cyl(platform,0,-.535,.1,5.97,.08,mat(0x29daf5,.28,.37,1.04),128)
  cyl(platform,0,-.765,.1,6.08,.38,mat(0x0a1622),128)
  for(let i=0;i<120;i++){let a=i*PI/60;box(platform,5.66*Math.sin(a),-.008,5.66*Math.cos(a)+.1,.021,.012,i%5?.13:.29,i%5?mat(0x5d7084):mat(0x8eeeff,.3,.45,1)).rotation.y=a}
  batch(platform);shade(studio2,0,0,8,8,.98,.001)
  rig=group(studio2);rig.userData.exploded=true;rig.userData.explode=0
  rigAnim=mill(ctx,rig,2);batch(rig);treat(rig)
 }
 const pins=[...systems,...district].map((entry,i)=>{
  let e=document.createElement('button');e.className='pin';e.hidden=true
  e.textContent=i<6?String(i+1):i===9?'Customer':'Factory 0'+(i-5)
  if(i<6){e.title=systems[i][0];e.dataset.a='pin'+i;e.setAttribute('aria-label','Detail '+e.title)}
  else if(i<9)e.dataset.a='site'+(i-6)
  else e.dataset.a='customer'
  document.getElementById('tags').append(e);return e
 })
 const nodes={},animations={},markers={},badges={},rings={},pulse={},paths={},cart=[]
 const hitbox=new T.Raycaster()
 for(let [id,b] of Object.entries(spots)){
  let [x,z]=b.pos;const a=nodes[id]=group(plant,x,0,z);a.userData.pick=id
  let isMill=id[0]==='m'
  animations[id]=isMill?mill(ctx,a,+id[1]):['stores','dock','printer'].includes(id)?logistics(ctx,a,id):station(ctx,a,id)
  if(isMill){
   shade(a,0,-.18,8.3,6.9,.96);shade(a,-1.05,2.1,2.6,2.1,.91);shade(a,1,2.53,3.8,2.3,.91)
  }else{shade(a,0,.04,['printer','stores'].includes(id)?5.6:8,6,.96);shade(a,0,-.4,5,5,.66)}
  batch(a)
  let marker=markers[id]=document.createElement('button')
  marker.className='tag';marker.innerHTML='<i></i><span>'+b.short+'</span>';marker.onclick=()=>onPick(id);document.getElementById('tags').appendChild(marker)
  let hover=rings[id]=group(plant,x,0,z);let md=new T.MeshBasicMaterial({color:0x48edff,transparent:true,opacity:.9});pulse[id]=md
  let w=id=='stores'||id=='printer'?1.82:isMill?2.65:3.1
  for(let sx of [-1,1])for(let sz of [-1,1]){
    let top=isMill?.41:0,y=top+sz*(isMill?3.23:2.88)
    box(hover,sx*(w-.425),.044,y,.93,.012,.078,md)
    box(hover,sx*w,.044,y-sz*.4,.078,.012,.82,md)
  }
  hover.visible=false
 }
 let track=new T.CurvePath(),p1=V(-13.65,0,-.87),p2=V(13.65,0,-.87),p3=V(13.65,0,.53),p4=V(-13.65,0,.53)
 track.add(new T.LineCurve3(p1,p2));track.add(new T.CubicBezierCurve3(p2,V(14.58,0,-.87),V(14.58,0,.53),p3));track.add(new T.LineCurve3(p3,p4));track.add(new T.CubicBezierCurve3(p4,V(-14.58,0,.53),V(-14.58,0,-.87),p1))
 for(let i=0;i<4;i++){
  let a=group(plant);let tick=logistics(ctx,a,'agv')
  shade(a,0,0,1.75,2,.86);batch(a);a.userData.pick='agv';cart.push(a)
  animations['bot'+i]=(t)=>{let u=(t*.019+i*.25+.117)%1;let s=track.getPoint(u),v=track.getTangent(u);a.position.copy(s);a.rotation.y=Math.atan2(v.x,v.z);tick?.(t,'run')}
 }
 for(let ix of [1,2,3,4]){
  let path=group(plant),x=spots['m'+ix].pos[0]
  paths[ix]={path,update:guidance(path,[[-13,-3.25],[-13,-1.3],[-11.3,-1.30],[-11.3,1.92],[-11.3,.04],[x+.65,.04],[x+.65,-2.4],[x-.66,-2.4],[x-.66,.88],[-4,.88],[-4,1.82],[-4,1.0],[3,1],[3,1.82],[3,.98],[10.6,.98],[10.6,1.8]],ix===2?0x42ecff:0x61fcc0,.059)}
 }
 const tokens=palette.map((color,i)=>{
  const e=document.createElement('button');e.style.setProperty('--lot',color);e.dataset.a='lot'+i;e.className='token';e.textContent='ABCD'[i];e.title='Select lot '+e.textContent;e.hidden=true;document.getElementById('tags').append(e);return e
 })
 treat(plant);treat(lab)
 let zoomImpulse=0,velX=0,velZ=0,desiredYaw=0,desiredPitch=0
 let profile='auto',meter=0,average=1/60,autoScale=1,fxMode=1,frames=0,lastQuality=0
 let tween=null,front=false,focused='',panel=false,follow=false,hover='',lastshot=[],drag=false,downPos=[0,0],walk=false,yaw=0,pitch=0,press={},prev=null
 const study=viewer(rr,view)
 function corner(){
 let w=view.clientWidth,h=view.clientHeight,small=w<=760&&h>560,off=panel&&!small?Math.min(382,Math.max(312,w*.29))/2:0,yoff=panel&&small?Math.min(h*.17,138):0
 if(document.body.classList.contains('in-order')){
   const r=document.getElementById('ordSpace').getBoundingClientRect()
   if(r.width){off=r.x+r.width/2-w/2;yoff=h/2-r.y-r.height/2}
 }
 cam.setViewOffset(w,h,-off,yoff,w,h);cam.updateProjectionMatrix()
 }
 function resize(){
  let w=view.clientWidth,h=view.clientHeight
  const dpr=window.devicePixelRatio||1
  let target=profile==='ultra'?Math.max(2.35,dpr):profile==='speed'?Math.min(1.22,dpr):profile==='retina'?Math.max(1.6,dpr):Math.max(1.5,Math.min(2,dpr))*autoScale
  if(shotKey==='adapter'&&profile==='auto')target=Math.max(1.5,Math.min(2,dpr))
  if(shotKey!=='adapter'&&profile==='speed')target=Math.min(.93,dpr)
  const cap=profile==='ultra'?8388608:profile==='retina'?5760000:profile==='speed'?2100000:4200000
  rr.setPixelRatio(Math.min(target,Math.sqrt(cap/(w*h)),rr.capabilities.maxTextureSize/Math.max(w,h)))
  rr.setSize(w,h,false);cam.aspect=w/h;corner()
 }
 let shotKey='map',detail=0,labOn=false
 function shot(key='map',side=false,d=0,duration=1.22){
  if(key==='adapter'){
    const adjust=passKey!=='adapter'&&autoScale<1;passKey='adapter';shotKey=key;lastshot=[key,side,d];walk=false;follow=false;hover='';tween=null;ctl.enabled=false;plant.visible=false;study.enable(true);if(adjust)resize();return
  }
  study.enable(false)
  const kind=key==='lab'?'lab':key.startsWith('atlas')?'atlas':key==='assembly'?'rig':'plant'
  const fromStudy=passKey==='adapter';const jump=passKey!==kind||d===4||detail===4;passKey=kind
  if(kind==='atlas'&&!regionAnim){stageFor(region);regionAnim=network(ctx,region);batch(region)}
  if(kind==='rig'&&!rigAnim)makeRig()
  cam.fov=key==='walk'?68:d===4?46:37;ctl.minDistance=d===4?.32:1.65;cam.updateProjectionMatrix()
  zoomImpulse=0;panel=side;shotKey=key;detail=d;labOn=key==='lab';if(fromStudy&&autoScale<1)resize()
  if(jump&&duration>0){
   duration=.76
   view.animate?.([{opacity:.15},{opacity:1}],{duration:500,easing:'ease-out'})
  }
  plant.visible=kind==='plant';region.visible=kind==='atlas';studio2.visible=kind==='rig';lab.visible=labOn;scene.fog.density=labOn?.012:.0035
  corner()
  let ratio=view.clientWidth/view.clientHeight,small=view.clientWidth<=760&&view.clientHeight>560,avail=side&&!small?ratio*(1-Math.max(.31,314/view.clientWidth)):ratio
  let [tx,ty,tz]=[0,1,0],e=[11.8,20.7,32.5],scale=1
  focused=spots[key]?key:'';follow=key==='agv';walk=key==='walk';ctl.enabled=!walk
  if(kind==='rig'){
   ty=2.46;e=d===3?[0,15,.6]:d===2?[-6.8,3.25,8.25]:d===1?[2.5,2.6,7.95]:[4.85,3.71,14.15];scale=Math.max(1,1.22/avail)
  }else if(kind==='atlas'){
   ty=.45;e=d===3?[0,37,.24]:[8.7,23,32];scale=Math.max(1.03,1.78/avail)
   if(key!=='atlas'){[tx,ty,tz]=district[+key.slice(-1)];ty=1;e=[5.7,7.2,10.45];scale=Math.max(1,1.24/avail)}
  }else if(focused){
   let b=spots[key];let [x,z]=b.pos;let tar=b.focus||[-.08,1.36,.57],eye=b.eye||[3.03,3.47,7.5]
   if(d===1){eye=key[0]==='m'?[.14,2.12,3.88]:key==='qa'?[1.09,2,2.5]:[1.46,2.27,3.78];tar=key[0]==='m'?[-.24,1.43,.15]:key==='qa'?[-.23,1.2,.27]:[0,1.13,.24]}
   if(d===2){eye=key[0]==='m'?[1.02,2.7,5.94]:[-3.12,2.92,4.76];tar=key[0]==='m'?[-.29,1.41,1.99]:[0,1,0]}
   if(d===4){eye=[.172,1.704,.601];tar=[-.24,1.356,.23]}
   tx=x+tar[0];ty=tar[1];tz=z+tar[2];e=eye.map((v,i)=>v-tar[i]);scale=Math.max(1,1.23/avail)*(small?1.16:1)
  if(d===4){scale=1}
  }else if(key==='lab'){e=d===3?[0,10.55,.6]:[4.65,5.56,7.75];ty=2.44;scale=Math.max(1,1.24/avail)}
  else if(key==='top'){e=[0,37.6,.35];ty=0;scale=Math.max(1,1.42/avail)}
  else if(key==='walk'){e=[-2,0,.3];ty=1.65;tx=2;tz=-.3;yaw=desiredYaw=-1.42;pitch=desiredPitch=-.095;velX=velZ=0}
  else if(key==='row'){e=[3.4,10.9,19.5];tx=1.6;ty=1.51;tz=-4.3;scale=Math.max(1,1.68/avail)}
  else if(key==='agv'){let obj=cart[0];tx=obj.position.x;ty=.53;tz=obj.position.z;e=[2.5,2,.41];scale=Math.max(1,.8/avail)}
  else {tz=-.4;ty=.89;scale=Math.max(1.075,1.67/avail)*(small&&panel?1.09:1)}
  if(document.body.classList.contains('in-order')){
    const space=document.getElementById('ordSpace').getBoundingClientRect()
    if(space.width&&d!==4){
      if(key==='row'){tx=.12;e=[2.7,10.8,21.5]}
      const ratio=space.width/space.height,need=key==='row'?1.86:1.2
      scale=Math.max(1,need/ratio)*view.clientHeight/space.height*.97
    }
  }
  const aim=V(tx,ty,tz),pos=V(...e).multiplyScalar(scale).add(aim)
  if(jump){cam.position.copy(pos).sub(aim).multiplyScalar(1.12).add(aim);ctl.target.copy(aim)}
  if(walk||duration===0){cam.position.copy(pos);ctl.target.copy(aim);cam.lookAt(aim);tween=null}
  else tween={a:cam.position.clone(),at:ctl.target.clone(),b:pos,bt:aim,t:0,duration}
  lastshot=[key,side,d]
 }
 function hit(ev){
  if(!plant.visible||walk||document.body.classList.contains('in-order'))return ''
  let rect=view.getBoundingClientRect();hitbox.setFromCamera(new T.Vector2((ev.clientX-rect.x)*2/rect.width-1,-(ev.clientY-rect.y)*2/rect.height+1),cam)
  let target=hitbox.intersectObjects([...Object.values(nodes).filter(q=>q.visible),...cart],true).find(h=>h.object.visible&&!h.object.material?.transparent)?.object
  while(target&&!target.userData.pick)target=target.parent
  return target?.userData.pick||''
 }
 let lastMove=0
 view.addEventListener('pointerdown',e=>{downPos=[e.clientX,e.clientY];prev=downPos;drag=true;tween=null;follow=false;hover='';if(walk)view.setPointerCapture(e.pointerId)})
 view.addEventListener('pointermove',e=>{if(drag&&walk){
  desiredYaw-=(e.clientX-prev[0])*.005;desiredPitch=T.MathUtils.clamp(desiredPitch-(e.clientY-prev[1])*.005,-1.2,1.2);prev=[e.clientX,e.clientY]
 }else if(!drag&&performance.now()-lastMove>110){lastMove=performance.now();hover=hit(e);view.style.cursor=hover?'pointer':'grab'}})
 view.addEventListener('pointerup',e=>{drag=false;if(!walk&&Math.hypot(e.clientX-downPos[0],e.clientY-downPos[1])<5){let key=hit(e);if(key)onPick(key)}})
 view.addEventListener('pointerleave',()=>hover='');view.addEventListener('wheel',e=>{
   if(walk||shotKey==='adapter')return
   e.stopImmediatePropagation();e.preventDefault();tween=null;follow=false
   zoomImpulse=T.MathUtils.clamp(zoomImpulse+(e.ctrlKey?.014:.0016)*e.deltaY*(e.deltaMode===1?14:1),-1.35,1.35)
  },{passive:false,capture:true})
 window.addEventListener('keydown',e=>{if(!e.target.matches?.('input,select'))press[e.code]=true});window.addEventListener('keyup',e=>press[e.code]=false);window.addEventListener('blur',()=>press={})
 window.addEventListener('resize',()=>{resize();shot(...lastshot,0)})
 resize();shot('map',false,0,0)
 let previousTime=0,shadowFrame=0,thrifty=false,firstLow=true,lastOverlay=false
 function economical(){
   return profile==='speed'||profile==='auto'&&thrifty
 }
 function paint(S,exact=false){
  let cinematic=S.page==='film'||S.tour,lens=S.aperture<0?(cinematic||focused||follow||walk?.52:0):S.aperture/100
  if(['map','row','top','atlas'].includes(shotKey)&&S.aperture<0)lens=0
  rr.toneMappingExposure=(S.exposure||100)/100
  let fine=exact||!economical()
  motionMode(!fine)
  let area=null
  if(!fine&&S.page==='order'&&!document.body.classList.contains('clean')){
    const r=document.getElementById('ordSpace').getBoundingClientRect()
    area=r;rr.setScissor(r.x,view.clientHeight-r.y-r.height,r.width,r.height);rr.setScissorTest(true)
  }
  if(!fine)simplifyVisible(scene,cam,view.height,average>.095,area,view.clientWidth,view.clientHeight)
  if(fine&&post&&(fxMode||exact))post(scene,cam,cam.position.distanceTo(ctl.target),lens,exact?2:fxMode,plant.visible)
  else rr.render(scene,cam)
  if(!fine)restoreVisible()
  rr.setScissorTest(false)
 }
 function photo(S){
  // Tile into a single clean image so a high-resolution export never needs a
  // full-size multisampled render target. Overscan keeps local effects continuous.
  const w=view.clientWidth,h=view.clientHeight,W=Math.round(w*6144/Math.max(w,h)),H=Math.round(h*6144/Math.max(w,h))
  const copy=document.createElement('canvas');copy.width=W;copy.height=H
  const g=copy.getContext('2d'),border=48,step=1440,save={...cam.view},ratio=rr.getPixelRatio()
  try{
   rr.setPixelRatio(1);rr.setSize(step+2*border,step+2*border,false)
   rr.shadowMap.needsUpdate=true
   for(let j=0;j<H;j+=step)for(let i=0;i<W;i+=step){
    cam.setViewOffset(W,H,i-border,j-border,step+2*border,step+2*border)
    paint(S,true)
    g.drawImage(view,border,border,step,step,i,j,step,step)
   }
   copy.toBlob(blob=>{
    if(!blob)return
    let a=document.createElement('a'),url=URL.createObjectURL(blob)
    a.download='FORGE-'+shotKey+'-'+W+'x'+H+'.png';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
   },'image/png')
  }finally{
   rr.setPixelRatio(ratio);rr.setSize(w,h,false)
   cam.setViewOffset(save.fullWidth,save.fullHeight,save.offsetX,save.offsetY,save.width,save.height)
   paint(S)
  }
 }
 function update(t,dt,S){
  const {id,fail,route,labels,flow,active,mode,spread,tour,scan,overlay}=S
  let time=t
  if(S.popup&&!S.renderPopup&&lastOverlay)return
  lastOverlay=S.popup
  let actual=S.rawdt??dt
  if(!document.hidden&&actual>0&&actual<2.5){
    average+=(actual-average)*.055;frames++;meter+=actual;lastQuality+=actual
    if(meter>.65){
      S.fps=Math.round(frames/meter);meter=0;frames=0
      if(profile==='auto'&&shotKey!=='adapter'&&lastQuality>(average>.048?.94:3)){
       let desired=autoScale
       if(average>.062){thrifty=true;desired=average>.115?.49:.6}
       else if(average>.0205)desired=Math.max(average>.045?.58:.68,autoScale-.16)
       else if(average<.0151){desired=Math.min(1,autoScale+.08);if(desired>=.96)thrifty=false}
       if(Math.abs(desired-autoScale)>.05){
        autoScale=desired;lastQuality=0;resize()
       }
       if(autoScale<.83&&average>.034)fxMode=0
       else if(autoScale>=.84)fxMode=1
      }
    }
  }
  if(shotKey==='adapter'){study.render(t,dt,S);return}
  ctl.dampingFactor=1-Math.exp(-dt*11)
  lightBlend+=((S.night?1:0)-lightBlend)*(1-Math.exp(-dt*4))
  const dark=lightBlend
  sun.intensity=2.23-dark*1.99
  sky.intensity=.71-.56*dark
  rim.intensity=2.13-.98*dark
  scene.environmentIntensity=.68-.54*dark
  spotsNight.forEach((l,i)=>l.intensity=dark*(i%2?65:82))
  if(region.visible)regionAnim(t,{...S.network,night:S.night})
  if(studio2.visible){rig.userData.explode=S.explode;rigAnim(t+13,'run');S.cellPhase=rig.userData.phase}
  if(plant.visible){
  crewAnim(t)
  for(let key in nodes){
   let a=nodes[key],k=+key[1],m=key[0]==='m'
   a.visible=!m||k<=active
   let work=S.plan?.points?.findIndex(pt=>pt.key===key&&pt.label!=='QA queue'&&pt.label!=='Ready'&&pt.label!=='Staged')??-1
   let stat=fail&&key==='m2'?'fault':key==='qa'&&scan?'hold':S.plan&&work===-1&&m?'idle':'run'
   animations[key]?.(time+(m?13:0),stat,S.page==='order'&&m&&id===key?S.demoPhase:null);if(m&&id===key)S.cellPhase=nodes[key].userData.phase
   let r=rings[key];r.visible=a.visible&&(key===hover||key===id||work>=0||stat==='fault'||stat==='hold'||route===k&&m&&flow)
   pulse[key].color.set(work>=0?palette[work]:stat==='fault'?0xff3e2e:stat==='hold'?0xff9017:0x58eaff)
   pulse[key].opacity=.69+.28*Math.sin(t*3.3)
  }
  for(let i=0;i<4;i++)animations['bot'+i](time)
  for(let key of [1,2,3,4]){let o=paths[key];o.path.visible=!!flow&&route===key;if(o.path.visible)o.update(t)}
  }
  if(labOn)labAnim(t,mode,spread)
  if(S.page==='film'){
   let [k,,,,a,b,c]=film[S.reel]
   ctl.target.set(...c)
   let scale=Math.max(1,Math.min(S.reel===7?1.07:4.05,1.44/cam.aspect))
   cam.position.set(...a).lerp(V(...b),S.u).sub(ctl.target).multiplyScalar(scale).add(ctl.target)
   cam.lookAt(ctl.target);tween=null
  }else if(tween){
   if(follow){let q=cart[0].position;tween.bt.set(q.x,.56,q.z);tween.b.set(q.x+2.4,2.6,q.z+.31)}
   tween.t+=dt;const s=Math.min(1,tween.t/tween.duration),v=s*s*s*(10-15*s+6*s*s)
   ctl.target.lerpVectors(tween.at,tween.bt,v);cam.position.lerpVectors(tween.a,tween.b,v)
   if(detail!==4&&plant.visible&&tween.a.y<7&&tween.b.y<7)cam.position.y+=Math.sin(v*PI)*Math.min(4,tween.a.distanceTo(tween.b)*.29)
   if(s===1)tween=null
  }else if(follow){
   let pos=cart[0].position.clone().add(V(0,.48,0)),dir=V(0,0,1).applyQuaternion(cart[0].quaternion)
   let target=pos.clone().add(V(2.57,1.82,.36))
   cam.position.lerp(target,1-Math.exp(-dt*4.4));ctl.target.lerp(pos,1-Math.exp(-dt*8))
  }else if(tour&&!drag&&!walk&&t!==previousTime){let offset=cam.position.clone().sub(ctl.target);offset.applyAxisAngle(V(0,1,0),Math.max(0,Math.min(.05,t-previousTime))*.026);cam.position.copy(ctl.target).add(offset)}
  if(Math.abs(zoomImpulse)>.00004&&!walk&&S.page!=='film'){
   let dz=zoomImpulse*(1-Math.exp(-dt*13));zoomImpulse-=dz
   cam.position.sub(ctl.target).multiplyScalar(Math.exp(dz)).add(ctl.target)
  }
  if(walk){
   let smooth=1-Math.exp(-dt*13)
   yaw+=(desiredYaw-yaw)*smooth;pitch+=(desiredPitch-pitch)*smooth
   velX+=((+!!press.KeyD-+!!press.KeyA)*3-velX)*smooth
   velZ+=((+!!press.KeyW-+!!press.KeyS)*3-velZ)*smooth
   let dx=velX*dt,dz=velZ*dt;cam.position.x=T.MathUtils.clamp(cam.position.x+dx*Math.cos(yaw)-dz*Math.sin(yaw),-14.7,14.7)
   cam.position.z=T.MathUtils.clamp(cam.position.z-dx*Math.sin(yaw)-dz*Math.cos(yaw),-8.4,9.7)
   cam.position.y=1.65;cam.rotation.set(pitch,yaw,0,'YXZ');ctl.target.copy(cam.position).add(cam.getWorldDirection(V()).multiplyScalar(2))
  }else if(S.page!=='film')ctl.update()
  if(back)back.visible=cam.position.z>-7.3&&!(cam.position.z<ctl.target.z&&cam.position.z<-4.1)
  previousTime=t
  const w=view.clientWidth,h=view.clientHeight,clip=[]
  cam.updateMatrixWorld()
  if(S.page==='order'&&S.routePins?.length){
    const bounds=document.getElementById('ordSpace').getBoundingClientRect(),assigned=[]
    for(let tag of S.routePins){
      const [X,Z]=spots['m'+tag.dataset.mill].pos
      const v=V(X,3.57,Z+.39).project(cam)
      const x=(1+v.x)*w/2-bounds.x,y=(1-v.y)*h/2-bounds.y
      const min=bounds.width<560?59:94
      const visible=v.z<=1&&y>45&&y<bounds.height-65&&x>min/2&&x<bounds.width-min/2&&!assigned.some(([a,b])=>Math.abs(a-x)<min&&Math.abs(b-y)<43)
      tag.hidden=!visible
      if(visible){
        tag.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'
        assigned.push([x,y])
      }
    }
  }
  for(let i=0;i<pins.length;i++){
   let e=pins[i],vis=(S.page==='network'&&i>=6||S.page==='assembly'&&i<6)
   if(!vis){if(!e.hidden)e.hidden=true;continue}
   let p=i<6?V(...systems[i][3]).lerp(V(...systems[i][4]),S.explode):V(...district[i-6])
   let pt=p.project(cam),x=(pt.x+1)*w*.5,y=(1-pt.y)*h*.5
   e.hidden=p.z>1||x<12||x>w-12||y<70||y>h-2
   e.classList.toggle('current',i<6?S.tap===i:S.network.site===i-6)
   e.classList.toggle('muted',i>=6&&i<9&&i-6>=S.network.active)
   e.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)'
  }
  for(let i=0;i<tokens.length;i++){
   let e=tokens[i],pt=S.plan?.points[i]
   if(!pt){if(!e.hidden)e.hidden=true;continue}
   let key=pt.key,j=S.plan.jobs[i],x,z,y
   if(key==='move'){
    const a=spots['m'+j.mill].pos[0];x=a+(-4-a)*T.MathUtils.clamp((pt.u-.22)/.56,0,1)
    z=pt.u<.22?-4.3+4.3*pt.u/.22:pt.u>.78?(pt.u-.78)*4.4/.22:0;y=1.33
   }else{
    const b=spots[key];[x,z]=b.pos;y=b.high||(key[0]==='m'?3.85:3.35)
   }
   let p=V(x,y,z).project(cam),a=S.plan.points.filter(q=>q.key===key),index=a.indexOf(pt)
   x=Math.round((p.x+1)*w*.5)+(index-(a.length-1)/2)*(w<530?24:34)
   y=Math.round((1-p.y)*h*.5)-8
   e.hidden=p.z>1||x<10||y<66||x>w-8||y>h-20
   e.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'
   e.classList.toggle('picked',i===S.plan.selected)
  }
  for(let [key,b] of Object.entries(spots)){
   let el=markers[key],show=plant.visible&&labels&&!labOn&&!walk&&!follow&&nodes[key].visible
   if(show){
    let p=V(b.pos[0],b.high||(key[0]==='m'?3.7:2.85),b.pos[1]).project(cam);let x=Math.round((p.x+1)*w*.5),y=Math.round((1-p.y)*h*.5)-(w<760?8:1);if(w<580&&['m2','m4'].includes(key))y-=43;if(w<1080&&key==='stores')y-=39;if(w<1080&&key==='printer')y-=w<580?4:35
    if(p.z>1||x<32||x>w-32||y<76||y>h-103||clip.some(q=>Math.abs(x-q[0])<(w<760?56:77)&&Math.abs(y-q[1])<35))show=false
    else{clip.push([x,y]);el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';let tag='tag'+(key==='m2'&&fail?' fault':key==='qa'&&scan?' caution':(key===hover||key==='m'+route&&flow?' hot':''));if(el.className!==tag)el.className=tag}
   }
   if(el.hidden===show)el.hidden=!show
  }
  rr.shadowMap.autoUpdate=false
  rr.shadowMap.needsUpdate=economical()?firstLow||++shadowFrame%36===0:!!tween||++shadowFrame%(profile==='speed'?4:profile==='ultra'||profile==='retina'?1:average>.022?3:2)===0
  firstLow=!economical();paint(S)
 }
 return {shot,update,photo,resetModel:study.reset,profile(name){
   profile=name;thrifty=false;autoScale=1;lastQuality=0;fxMode=name==='ultra'?2:name==='speed'?0:1
   const size=name==='ultra'||name==='retina'?4096:2048
   if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;rr.shadowMap.needsUpdate=true}
   resize()
 },resolution(){return [view.width,view.height,profile]},zoom(f){zoomImpulse+=Math.log(f);tween=null;follow=false},get key(){return shotKey},get detail(){return detail},renderInfo(){return rr.info.render}}
}
