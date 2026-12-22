import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {model,picture} from '../engine/load.js';
import {dress,surface} from '../engine/surfaces.js';
// The small things in "Make it near": nine lit places, the hall, the hand and
// whatever travels between them. A place is one mesh with its colours in the
// corners and its lamp light in a picture, so nine of them cost nine draws.
// How far each place's lamp light is turned up: the kitchen has one bulb, the ferry a floodlight.
const gain={washer:7,farm:8,ship:7,camp:6,clinic:7,bench:8,plant:5,chair:4,pole:4};
const glowOf={glow:5,glowCool:4,lamp:7,lampLow:1.5,screen:.9},V=T.Vector3,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
// The surfaces list has kinder names for some of what the model calls things.
const hues={black:[.02,.021,.024],paint:[.6,.62,.62],charcoal:[.045,.05,.055],teal:[.012,.27,.2]};

// One plain mesh from a node of the file, moved so that at is its origin.
function solid(node,at,dim=1){
 const parts=[],m4=new T.Matrix4(),v=new V(),n3=new T.Matrix3();
 node.traverse(o=>{if(!o.isMesh)return;m4.copy(o.matrixWorld);if(at)m4.premultiply(new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z));n3.getNormalMatrix(m4);
  const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,L=g.attributes.uv,k=P.count,p=new Float32Array(k*3),q=new Float32Array(k*3),u=new Float32Array(k*2),c=new Float32Array(k*3),d=new Float32Array(k*3);
  const m=o.material,name=m.name.split('.')[0],h=hues[name]||[m.color.r,m.color.g,m.color.b],shine=(glowOf[name]||0)*dim;if(shine&&m.emissive){const e=m.emissive,t=Math.max(e.r,e.g,e.b);h[0]=t?e.r/t:1;h[1]=t?e.g/t:.74;h[2]=t?e.b/t:.46}
  for(let i=0;i<k;i++){v.fromBufferAttribute(P,i).applyMatrix4(m4).toArray(p,i*3);v.fromBufferAttribute(N,i).applyMatrix3(n3).normalize().toArray(q,i*3);if(L){u[i*2]=L.getX(i);u[i*2+1]=L.getY(i)}c.set(h,i*3);d[i*3]=Math.min(.75,m.metalness);d[i*3+1]=m.roughness;d[i*3+2]=shine}
  const r=new T.BufferGeometry();for(const [a,b,s] of [['position',p,3],['normal',q,3],['uv',u,2],['color',c,3],['made',d,3]])r.setAttribute(a,new T.BufferAttribute(b,s));r.setIndex(g.index?Array.from(g.index.array):Array.from({length:k},(_,i)=>i));parts.push(r)});
 const g=mergeGeometries(parts);for(const r of parts)r.dispose();g.computeBoundingSphere();return g
}

// Sun on the small things comes from their own place on the Earth, not from the
// sun in the visitor's eye, so it is worked out here and the scene's lights are left out.
export function doll({map=null,wear=.18,tint=.12,key='doll',body='',head='',uniforms={},scale=5}={}){
 const u={sunDir:{value:new V(0,1,0)},sunCol:{value:new V()},skyCol:{value:new V()},glowOn:{value:1},...uniforms},m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,lightMap:map});
 dress(m,{wear,tint,scale,key,uniforms:u,vertexHead:'attribute vec3 made;varying vec3 vMade;',vertex:'#include <begin_vertex>\nvMade=made;',
  fragmentHead:'varying vec3 vMade;uniform vec3 sunDir,sunCol,skyCol;uniform float glowOn;'+head,
  fragment:`metalnessFactor=vMade.x;roughnessFactor=clamp(roughnessFactor*vMade.y,.05,1.);if(vMade.z>0.){totalEmissiveRadiance+=vColor*vMade.z*glowOn;diffuseColor.rgb*=.08;}${body}`});
 const was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was(s,r);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
   reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);irradiance+=skyCol*(.75+.25*dot(geometryNormal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
   {IncidentLight own;own.color=sunCol;own.direction=normalize((viewMatrix*vec4(sunDir,0.)).xyz);own.visible=true;RE_Direct(own,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}`)
  // Metal in a lit room mirrors the lamp above and the dark floor below.
  .replace(/textureCubeUV\(envMap,envMapRotation\*fitRoom\(r\),roughness\)\.rgb\*envMapIntensity/,'(mix(vec3(.012,.014,.02),vec3(.62,.46,.3)*(.3+.7*glowOn),smoothstep(-.1,.95,r.y))*(1.+1.5*smoothstep(.75,.98,r.y))+skyCol*1.4)')};
 const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k()+key;return {mat:m,u}
}

// What the bright metal in the hand mirrors: the lamps of the hall, then the
// Earth below with its lit edge, and the black above.
export const mirror={inside:{value:1},earthDir:{value:new V(0,-1,0)},earthCos:{value:.9},sunW:{value:new V(1,0,0)},dayK:{value:1},hush:{value:1}};
const mirrorHead=/* glsl */`float sq(float x){return x*x;}uniform vec3 earthDir,sunW;uniform float inside,earthCos,dayK,hush;
vec3 around(vec3 d,float rough){
 vec3 room=vec3(.02,.023,.028);if(inside>0.){if(d.y>.02){vec2 q=d.xz/d.y*4.9,g=abs(fract(q/vec2(5.,5.4)+.5)-.5)*vec2(5.,5.4);float w=.35+rough*2.2,e=exp(-dot(g,g)/(w*w));room+=vec3(1.,.86,.66)*e*(5.5/(1.+rough*rough*26.))*smoothstep(.02,.3,d.y);room+=vec3(.05,.055,.065)*smoothstep(0.,.5,d.y);}else room+=vec3(.06,.052,.042)*smoothstep(0.,-.6,d.y);}
 // Outside: the Earth is a disc with a soft bright rim on the side the sun is.
 float c=dot(d,earthDir),k=.012+rough*.35,on=smoothstep(earthCos-k,earthCos+k,c);vec3 side=normalize(d-earthDir*c+1e-5);float up=clamp((1.-c)/(1.-earthCos),0.,1.2);vec3 n=normalize(-earthDir+side*up*1.15);float mu=dot(n,sunW);
 vec3 e=mix(vec3(.02,.022,.034),vec3(.5,.66,.95),smoothstep(-.06,.45,mu))*dayK+vec3(1.,.42,.14)*.5*exp(-sq((mu+.01)/.09))*dayK+vec3(.05,.03,.014);
 e+=vec3(.35,.6,1.)*1.6*exp(-sq((c-earthCos)/(.012+rough*.12)))*smoothstep(-.35,.3,dot(side,sunW))*dayK;
 vec3 space=vec3(.006,.007,.011)+vec3(1.,.95,.88)*pow(max(0.,dot(d,sunW)),mix(400.,8.,rough))*dayK*1.5;
 return mix(mix(space,e,on),room,inside)*hush;}`;
const mine=new Map();
export function polished(name,extra={}){
 const key=name+JSON.stringify(extra);if(mine.has(key))return mine.get(key);
 const m=surface(name,{scale:52,wear:.1,tint:.035,brush:/alu|steel|machined/.test(name)?.18:0,bump:0,...extra,uniforms:mirror,fragmentHead:mirrorHead,key:'near'+name}),was=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{was(s,r);s.fragmentShader=s.fragmentShader.replace('textureCubeUV(envMap,envMapRotation*n,1.).rgb*envMapIntensity','around(n,1.)').replaceAll(/textureCubeUV\(envMap,envMapRotation\*fitRoom\(r\),roughness\)\.rgb\*envMapIntensity/g,'around(r,roughness)')};
 const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k()+'near';mine.set(key,m);return m
}

export async function makeSets(ctx){
 const [{parts,scene},base,lm,cell]=await Promise.all([model('near.glb'),model('part.glb'),picture('near-light.webp',false),model('cell-far.glb').catch(()=>null)]);scene.updateMatrixWorld(true);
 const map=lm.clone();map.flipY=false;map.channel=0;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=4;map.needsUpdate=true;
 const lib={},geos=[];
 for(const name of ['washer','farm','ship','camp','clinic','bench','plant','chair','pole']){
  const slot=new V(Object.keys(lib).length*7,0,0),dim=name==='chair'?.3:.8,still=solid(parts['set_'+name],slot,dim),movers={};geos.push(still);
  for(const k in parts)if(k.startsWith('p_'+name+'_')){const id=k.slice(name.length+3),at=parts[k].getWorldPosition(new V()),g=solid(parts[name+'_'+id],at);geos.push(g);movers[id]=[g,at.sub(slot)]}
  lib[name]={still,movers}
 }
 // Soft dark under whatever can drive away, because its shadow isn't in the picture.
 const shade=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.62,depthWrite:false,alphaMap:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,6,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.55,'#888');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})()}),flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const blob=(at,w,d,y=.006)=>{const m=new T.Mesh(flat,shade);m.scale.set(w,1,d);m.position.set(at?.x||0,y,at?.z||0);m.renderOrder=1;return m};
 // One place, ready to stand on the ground. run(dt, on) moves it: on is 0 stopped, 1 working.
 function place(name){
  const {still,movers}=lib[name],{mat,u}=doll({map,wear:.07,tint:.05}),root=new T.Group(),m={},red=new T.Color(5,.16,.06),white=new T.Color(4.6,4.4,4);root.name=name;root.add(new T.Mesh(still,mat));
  for(const id in movers){const [g,at]=movers[id],o=new T.Group();o.position.copy(at);o.home=at.clone();o.add(new T.Mesh(g,id==='beacon'?new T.MeshBasicMaterial({color:0xffffff}):mat));m[id]=o;root.add(o)}
  const under=(to,id)=>{if(m[id]){const w=m[id].position.clone();m[to].attach(m[id]);m[id].home=m[id].position.clone();m[id].out=w}};
  root.updateMatrixWorld(true);
  if(name==='farm'){under('combine','reel');under('combine','beacon');m.combine.add(blob(null,.95,.42))}
  if(name==='ship'){under('ferry','ramp');under('ferry','beacon')}
  if(name==='clinic'){under('top','back');under('top','beacon')}
  if(name==='chair'){under('chair','left');under('chair','right');under('chair','beacon');m.chair.add(blob(null,.5,.4,.028))}
  if(name==='bench')under('rotor','beacon'),m.rotor.remove(m.beacon),root.add(m.beacon),m.beacon.position.copy(m.beacon.out);
  if(m.water)m.water.visible=false;
  let t=0,go=0;const lampHue=new T.Color(),bm=m.beacon.children[0].material,axis=new V(Math.sin(20*Math.PI/180),0,Math.cos(20*Math.PI/180));
  const S={name,root,m,u,mat,on:0,lit:.22,beat:1,
   run(dt,time){
    go=T.MathUtils.damp(go,S.on,S.on?1.6:5,dt);t+=dt*go;const g=go;
    mat.lightMapIntensity=gain[name]*(.2+.8*(S.lit*(1-g)+g));u.glowOn.value=S.lit*(1-g)+g;
    const pulse=.12+.88*Math.pow(.5+.5*Math.sin(time*3.3),3);lampHue.copy(red).multiplyScalar(pulse*S.beat).lerp(white,T.MathUtils.smoothstep(g,.35,.8));bm.color.copy(lampHue);
    if(name==='washer'){m.drum.rotation.set(0,0,0);m.drum.rotateOnAxis(axis,t*5.2)}
    if(name==='farm'){m.reel.rotation.z=-t*2.4;m.combine.position.x=m.combine.home.x+Math.min(.33,t*.045)-.1*(1-g);m.combine.position.y=m.combine.home.y+Math.sin(time*23)*.0007*g}
    if(name==='ship'){const k=(a,b)=>T.MathUtils.smoothstep(t,a,b),down=k(.2,1.6)-k(4.6,6);m.ramp.rotation.z=.95*(1-down);m.car.position.x=m.car.home.x-.98*k(1.7,4.2);const sail=Math.pow(k(5.6,17),1.4)*.0-Math.max(0,t-6)*.022;m.ferry.position.x=m.ferry.home.x+Math.max(-.36,sail);m.ferry.position.y=m.ferry.home.y+Math.sin(time*1.1)*.004;m.ferry.rotation.x=Math.sin(time*.9)*.008;if(t>4.3)m.car.position.x=m.car.home.x-.98+(m.ferry.position.x-m.ferry.home.x)}
    if(name==='camp'){const s=Math.sin(t*3.4);m.handle.rotation.z=-.16-.34*s*g+.1*(1-g);m.water.visible=g>.35;m.water.scale.set(.85+.3*Math.max(0,-Math.cos(t*3.4)),1+.02*Math.sin(time*40),.85+.3*Math.max(0,-Math.cos(t*3.4)))}
    if(name==='clinic'){const h=T.MathUtils.smoothstep(t,.2,3.4);m.top.position.y=m.top.home.y+h*.085;m.back.rotation.x=h*.62}
    if(name==='bench')m.rotor.rotation.z=-t*3.1-.4;
    if(name==='plant'){m.shaft.rotation.x=t*21;m.needle.rotation.z=1.7-2.6*T.MathUtils.smoothstep(t,.3,2.4)-Math.sin(time*9)*.02*g}
    if(name==='chair'){const d=.42*(1-Math.exp(-t*.55))-.08*Math.max(0,Math.sin(t*.8-1.2))*g;m.chair.position.x=m.chair.home.x+.18-d;m.left.rotation.z=m.right.rotation.z=(d)/(.3*.47)}
   },reset(){t=go=0;S.on=0}};
  S.run(0,0);return S
 }
 // Loose things share one material a kind.
 const plain=doll({key:'things'}),thing=n=>new T.Mesh(geo[n],plain.mat),geo={};for(const n of ['plane','van','shop','works','shelf','box','mill','mill_beacon'])geos.push(geo[n]=solid(parts[n],n==='mill_beacon'?parts[n].getWorldPosition(new V()):null));
 const beaconAt=parts.mill_beacon.getWorldPosition(new V());
 // The hall is lit by its own lamps, worked out at each point; the roof by the sky.
 const hall=doll({key:'hall',scale:1.2,uniforms:{open:{value:0}},head:'uniform float open;',body:`{vec3 L=vec3(0.),n=normalize(vOwnN);if(vSpot.y<8.62){
   float z0=floor((-vSpot.z+4.2)/5.4)*5.4-4.2+2.7;for(int i=0;i<6;i++){float x=i<1?-16.:i<2?-10.:i<3?-5.:i<4?5.:i<5?10.:16.;for(int j=-1;j<2;j++){vec3 d=vec3(x,6.5,-(z0+float(j)*5.4))-vSpot;float r2=dot(d,d)+.05;vec3 u=d/sqrt(r2);L+=vec3(1.,.8,.56)*max(0.,dot(n,u))*smoothstep(.18,.55,u.y)*26./r2;}}
   L+=vec3(.05,.045,.04)*(1.-.5*n.y);}else L+=vec3(.10,.13,.2)*(.4+.6*max(0.,n.y))+vec3(1.,.75,.45)*.7*exp(-2.2*length(max(vec2(0.),abs(vSpot.xz-vec2(0.,.1))-vec2(1.7,2.3))))*step(.0,1.-n.y);
   totalEmissiveRadiance+=diffuseColor.rgb*L*.3183;}`});
 geos.push(geo.hall=solid(parts.hall),geo.leafL=solid(parts.leafL),geo.leafR=solid(parts.leafR));
 const hallG=new T.Group(),leafL=new T.Mesh(geo.leafL,hall.mat),leafR=new T.Mesh(geo.leafR,hall.mat);hallG.add(new T.Mesh(geo.hall,hall.mat),leafL,leafR);
 // Two rows of the cells from the night, working.
 if(cell){const g=new T.Group();for(const n of ['cell_far','cell_far_front','cell_far_windows'])if(cell.parts[n])g.add(cell.parts[n].clone());g.updateMatrixWorld(true);geos.push(geo.cells=solid(g,null,.3));const many=new T.InstancedMesh(geo.cells,hall.mat,12),m4=new T.Matrix4();for(let i=0;i<12;i++)many.setMatrixAt(i,m4.makeTranslation(i%2?10.6:-9.9,0,-7.2-Math.floor(i/2)*6.2));many.frustumCulled=false;hallG.add(many)}

 // The hand, with the part between its fingers.
 const hand=new T.Group(),named={black:'dark',glowCool:'lampLow',glow:'lamp',screen:'lens'},lampM=new T.MeshBasicMaterial({color:new T.Color(6,4,2.2)}),eyeM=new T.MeshBasicMaterial({color:new T.Color(2,2.6,3)});
 for(const n of ['hand','fingerL','fingerR'])parts[n].traverse(o=>{if(!o.isMesh)return;const name=o.material.name.split('.')[0],q=solid(o);q.deleteAttribute('color');q.deleteAttribute('made');geos.push(q);const m=new T.Mesh(q,name==='glow'?lampM:name==='glowCool'?eyeM:polished(named[name]||name));m.castShadow=m.receiveShadow=true;if(name==='glow')m.castShadow=false;m.finger=n==='fingerL'?-1:n==='fingerR'?1:0;hand.add(m)});
 const partG=solid(base.parts.mount);geos.push(partG);partG.deleteAttribute('color');partG.deleteAttribute('made');partG.rotateX(Math.PI/2).translate(0,0,-.022);
 const part=new T.Mesh(partG,polished('machined',{scale:60,wear:.08,tint:.02}));part.castShadow=part.receiveShadow=true;hand.add(part);
 return {lib,place,thing,plain,geo,beaconAt,hall:hallG,leafL,leafR,hallU:hall.u,hand,part,partG,lampM,dispose(){for(const g of geos)g.dispose();map.dispose()}}
}
