import * as T from 'three';
import {surface,dress,dressAll} from '../engine/surfaces.js';
import {model,light,around} from '../engine/load.js';
import {everyGrip,along,across} from '../sim/grip.js';
import {makeTumble,floorOf400,spot,field,leave} from '../sim/tumble.js';

// Four hundred vises on one floor, one for every bite and squeeze. All of them are
// cut in the same two seconds. sim/grip.js says how each one ends, sim/tumble.js
// throws the blocks. One unit is 10 cm.
const N=400,m4=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S1=new T.Vector3(1,1,1),lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const luck=(n,k)=>{const s=Math.sin(n*41.13+k*17.77)*24634.6345;return s-Math.floor(s)};
export const lift=.72;                 // the floor is this far below the part's own zero
export const at=g=>{const [x,z]=spot(g.i,g.j);return new T.Vector3(x,lift,z)};
// One InstancedMesh for each material in a model.
export function many(node,count,{cast=true,scale=10,skin={}}={}){const g=new T.Group();node.updateMatrixWorld(true);node.traverse(o=>{if(!o.isMesh)return;const k=new T.InstancedMesh(o.geometry.clone().scale(scale,scale,scale),surface(o.material.name,skin),count);k.frustumCulled=false;k.castShadow=cast;k.receiveShadow=true;g.add(k)});g.put=(i,m)=>{for(const k of g.children)k.setMatrixAt(i,m)};g.sent=()=>{for(const k of g.children)k.instanceMatrix.needsUpdate=true};return g}
// Things that fly and need no looking after: the graphics card works out the path.
export function makeSpray(count,{spark=false,size=.05}={}){
 const geo=spark?new T.BoxGeometry(1,.03,.03):(()=>{const v=[],ix=[],n=7;for(let i=0;i<n;i++){const a=i/(n-1)*3.9,r=1-.05*i;for(const e of [-1,1])v.push(Math.cos(a)*r,e*.8+i*.08,Math.sin(a)*r)}for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g})();
 const from=new T.InstancedBufferAttribute(new Float32Array(count*4),4),speed=new T.InstancedBufferAttribute(new Float32Array(count*4),4);from.setUsage(T.DynamicDrawUsage);speed.setUsage(T.DynamicDrawUsage);for(let i=0;i<count;i++)from.array[i*4+3]=1e6;
 const all=new T.InstancedBufferGeometry();all.setIndex(geo.index);for(const k of ['position','normal'])all.setAttribute(k,geo.attributes[k]);all.setAttribute('from',from);all.setAttribute('speed',speed);all.instanceCount=count;const now={value:0};
 const head='attribute vec4 from,speed;uniform float now;varying float vAge;',path=`float age=now-from.w,gone=step(age,0.),t=clamp(age,0.,speed.w);vAge=age;`;
 const mat=spark?new T.MeshBasicMaterial({color:0xffffff}):new T.MeshStandardMaterial({color:0xd6d9db,metalness:1,roughness:.26,side:T.DoubleSide});
 if(spark)mat.onBeforeCompile=s=>{s.uniforms.now=now;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+head).replace('#include <begin_vertex>',`${path}vec3 v=speed.xyz-vec3(0.,60.*t,0.),d=normalize(v+1e-4),a=normalize(cross(d,vec3(.3,.9,.2))),b=cross(d,a);float live=(1.-gone)*step(age,speed.w)*(1.-age/speed.w);vec3 transformed=from.xyz+speed.xyz*t-vec3(0.,30.*t*t,0.)+(d*(position.x-.5)*length(v)*${(size*.4).toFixed(4)}+(a*position.y+b*position.z)*${(size*20).toFixed(3)})*live;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAge;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(14.,9.,4.),vec3(9.,1.6,.15),clamp(vAge*3.2,0.,1.));')};
 else dress(mat,{key:'spray',uniforms:{now},flatOwn:true,vertexHead:head,vertex:`${path}float spin=t*(18.+22.*fract(from.x*7.3))+from.z*3.;vec3 ax=normalize(sin(from.xyz*31.7)+.01),p0=position*${size.toFixed(3)}*(.6+fract(from.x*3.7)*1.1)*(1.-gone);
  vec3 transformed=from.xyz+speed.xyz*t-vec3(0.,49.*t*t,0.)+p0*cos(spin)+cross(ax,p0)*sin(spin)+ax*dot(ax,p0)*(1.-cos(spin));`});
 const mesh=new T.Mesh(all,mat);mesh.frustumCulled=false;mesh.receiveShadow=!spark;let next=0;
 // floor is how high the ground is under the end of the path.
 return {mesh,now,clear(){for(let i=0;i<count;i++)from.array[i*4+3]=1e6;from.needsUpdate=true},
  send(x,y,z,vx,vy,vz,when,{floor=.03,life=0}={}){const k=next++%count,g=spark?30:49,h=y-floor,t=life||(vy+Math.sqrt(Math.max(0,vy*vy+4*g*h)))/(2*g);from.array.set([x,y,z,when],k*4);speed.array.set([vx,vy,vz,t],k*4);from.needsUpdate=speed.needsUpdate=true}}
}
const paint=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';draw(g,w,h);
 // Boots and trolleys have worn it.
 g.globalCompositeOperation='destination-out';for(let i=0;i<w*h/900;i++){g.globalAlpha=.1+luck(i,3)*.6;const r=1+luck(i,4)**6*14;g.beginPath();g.ellipse(luck(i,1)*w,luck(i,2)*h,r*(1+luck(i,5)*3),r*.7,luck(i,6)*3,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const onFloor=(tex,w,h,x,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:tex,color:0xd9d6cc,transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.position.set(x,.012,z);m.receiveShadow=true;m.renderOrder=1;return m};

export async function makeFloor(ctx,kit){
 const [hall,lm,env]=await Promise.all([model('holdfloor.glb'),light('holdfloor-light.webp'),around(ctx.rend,'holdfloor.hdr')]),sc=new T.Scene();sc.environment=env.env;sc.environmentIntensity=1;sc.background=new T.Color(0x07080a);
 const room=hall.scene.clone(true);room.scale.setScalar(10);dressAll(room);sc.add(room);
 room.traverse(o=>{if(!o.isMesh)return;if(o.geometry.attributes.uv1){const src=surface(o.material.name);o.material=o.material.clone();o.material.onBeforeCompile=src.onBeforeCompile;o.material.customProgramCacheKey=src.customProgramCacheKey;o.material.lightMap=lm;o.material.lightMapIntensity=1}if(/day/.test(o.material.name))o.castShadow=false});
 // Low sun through the tall windows, a little behind the vises.
 const sun=new T.DirectionalLight(0xffcf9c,5.2);sun.position.set(-86,36,-36).multiplyScalar(1.6);sun.castShadow=true;const c=sun.shadow.camera;c.left=-44;c.right=44;c.top=26;c.bottom=-26;c.near=20;c.far=260;sun.shadow.mapSize.set(ctx.small?2048:4096,ctx.small?1024:2560);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;sun.shadow.radius=2;sc.add(sun,sun.target);
 const grips=everyGrip(),tum=makeTumble(N,[.58,.19,.46],floorOf400);
 const full=grips.filter(g=>g.ends==='holds'||g.ends==='springs'),viseA=many(kit.viseA,N,{skin:{metal:.75}}),viseB=many(kit.viseB,N),raw=many(kit.raw,N,{skin:{metal:.5,rough:.5}}),done=many(kit.done,full.length,{skin:{metal:.55,rough:.42}}),rails=many(kit.rail,20),heads=many(kit.head,N),tool=many(kit.stub,N,{cast:false});sc.add(viseA,viseB,raw,done,rails,heads,tool);full.forEach((g,i)=>{g.d=i});
 // Two crane beams carry the rails, and four ropes carry the beams.
 const crane=new T.Group(),beam=new T.BoxGeometry(58,.9,.7),rope=new T.CylinderGeometry(.07,.07,60,8).translate(0,30,0);for(const z of [-1,1]){const b=new T.Mesh(beam,surface('yellow'));b.position.set(0,.55,z*35.4);b.castShadow=b.receiveShadow=true;crane.add(b);for(const x of [-1,1]){const k=new T.Mesh(rope,surface('steel'));k.position.set(x*28,1,z*35.4);k.castShadow=true;crane.add(k)}}sc.add(crane);
 // Each rail sits to the side of its spindles that leaves the blocks in plain view from above.
 const side=i=>{const x=(i-9.5)*field.dx;return Math.abs(x)<16?(x<0?-1:1):(x<0?1:-1)},half=new T.Quaternion(),yAxis=new T.Vector3(0,1,0);
 // A soft dark patch where each vise meets the floor.
 const blot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),d=g.createImageData(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const u=Math.max(0,Math.abs(x-31.5)/32-.5)*2,v=Math.max(0,Math.abs(y-31.5)/32-.62)*2.6;d.data[(y*64+x)*4+3]=255*Math.pow(Math.max(0,1-Math.hypot(u,v)),2)*.85}g.putImageData(d,0,0);return new T.CanvasTexture(c)})();
 const under=new T.InstancedMesh(new T.PlaneGeometry(2.3,3.3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0,map:blot,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),N);under.frustumCulled=false;sc.add(under);
 for(const g of grips){const [x,z]=spot(g.i,g.j);m4.makeTranslation(x,lift,z);viseA.put(g.n,m4);viseB.put(g.n,m4);under.setMatrixAt(g.n,m4.makeTranslation(x,.02,z))}viseA.sent();viseB.sent();
 // The floor is the chart. Its scales are painted on it.
 const word=(g,t,x,y,size)=>{g.font=`700 ${size}px Manrope,Arial`;g.fillText(t,x,y)};
 sc.add(onFloor(paint(4096,520,(g,w,h)=>{g.textAlign='center';for(const q of grips)if(!q.j){const x=(q.i+.5)/20*w;word(g,String(q.b),x,150,q.b%1?64:112);g.fillRect(x-4,0,8,q.b%1?26:46)}word(g,'BITE, MILLIMETRES',w/2,410,190)}),52,6.6,0,39.2));
 sc.add(onFloor(paint(620,4096,(g,w,h)=>{g.textAlign='right';for(const q of grips)if(!q.i){const y=h-(q.j+.5)/20*h;word(g,String(q.F),w-70,y+40,112);g.fillRect(w-46,y-4,46,8)}g.save();g.translate(330,h/2);g.rotate(-Math.PI/2);g.textAlign='center';word(g,'SQUEEZE, KILONEWTONS',0,0,190);g.restore()}),10.3,68,-32.4,0));
 // Two pictures for the lamp: everything that still holds, and the one with most room.
 const gobo=list=>{const s=256,c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,s,s);g.filter='blur(5px)';g.fillStyle='#fff';for(const q of list){const [x,z]=spot(q.i,q.j);g.fillRect(s/2+(x-1.5)/76*s,s/2+(z-1.9)/76*s,3/76*s,3.8/76*s)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;return t};
 const lampHeight=66,lamp=new T.SpotLight(0xffc587,0,0,Math.atan(38/lampHeight),.25,2);lamp.position.set(0,lampHeight,.01);lamp.castShadow=true;lamp.shadow.mapSize.setScalar(ctx.small?1024:2048);lamp.shadow.camera.near=20;lamp.shadow.camera.far=80;lamp.shadow.bias=-.0008;lamp.shadow.normalBias=.03;lamp.shadow.radius=3;sc.add(lamp,lamp.target);
 const holds=grips.filter(g=>g.ends==='holds'),pick=grips.reduce((a,g)=>g.margin>a.margin?g:a),maps={all:gobo(holds),safe:gobo(grips.filter(g=>g.safe)),one:gobo([pick])};lamp.map=maps.all;
 const chips=makeSpray(ctx.small?1600:4200,{size:.06}),sparks=makeSpray(1500,{spark:true});chips.mesh.castShadow=false;sc.add(chips.mesh,sparks.mesh);
 const show=(set,i,x,y,z,sx=1,sy=1,sz=1)=>{P.set(x,y,z);S1.set(sx,sy,sz);set.put(i,m4.compose(P,Q.identity(),S1))},hide=(set,i)=>set.put(i,m4.makeScale(0,0,0));
 // When each block gives way, in seconds after the cutters touch.
 const when=grips.map(g=>g.ends==='slides'?.12+luck(g.n,1)*.7:g.ends==='tips'?.35+luck(g.n,2)*1.25:g.ends==='hits'?1.1+luck(g.n,3)*.9:1.5+luck(g.n,4)*.7);
 const F={scene:sc,grips,holds,pick,t:-1,cutAt:0,sun,lamp,chips,sparks,hero:null,events:[],
  reset(){F.solo(false);F.t=-1;F.railY=46;chips.clear();sparks.clear();for(const g of grips){const [x,z]=spot(g.i,g.j);tum.set(g.n,x,field.base+.19,z);show(raw,g.n,x,lift,z);if(g.d!==undefined)hide(done,g.d);g.state=0;g.rest=false}raw.sent();done.sent();sun.intensity=5.2;lamp.intensity=0;lamp.map=maps.all;F.pose(0)},
  // Leave a gap in the instances where the detailed vise stands.
  stand(g){for(const s of [viseA,viseB]){if(F.gap)show(s,F.gap.n,...at(F.gap).toArray());hide(s,g.n);s.sent()}F.gap=g},
  start(){F.t=0;F.cut=true},light(k){lamp.map=maps[k]},
  // The close-up shows the real vise in this one's place.
  solo(on){const g=pick,[x,z]=spot(g.i,g.j);g.away=on;if(on){hide(raw,g.n);hide(done,g.d);hide(viseB,g.n);raw.sent()}else show(viseB,g.n,x,lift,z);done.sent();viseB.sent()},
  pose(clock){
   const y=F.railY;const up=y<44;rails.visible=heads.visible=tool.visible=crane.visible=up;if(!up)return;crane.position.y=y+3.7;half.setFromAxisAngle(yAxis,Math.PI/2);S1.set(1,1,.5);for(let i=0;i<20;i++){P.set((i-9.5)*field.dx+side(i)*.76,y+3.0,0);rails.put(i,m4.compose(P,half,S1))}rails.sent();S1.set(1,1,1);
   for(const g of grips){const [x,z]=spot(g.i,g.j),run=F.cut&&F.t<2.4?.34:0,a=clock*9+g.n;P.set(x+Math.cos(a)*run,y+1.0,z+Math.sin(a)*run*.7);half.setFromAxisAngle(yAxis,-side(g.i)*Math.PI/2);heads.put(g.n,m4.compose(P,half,S1));if(F.broken?.has(g.n))hide(tool,g.n);else show(tool,g.n,x+Math.cos(a)*run,y+1.0,z+Math.sin(a)*run*.7)}heads.sent();tool.sent()},
  update(dt,clock){
   chips.now.value=sparks.now.value=clock;F.events.length=0;
   if(F.t>=0){F.t+=dt;let moved=false;
    for(const g of grips){const [x,z]=spot(g.i,g.j),w=when[g.n];
     if(F.t<2.4&&F.cut&&(g.state!==1)&&Math.random()<dt*(ctx.small?7:16)){const a=Math.random()*6.28,s=6+Math.random()*13;chips.send(x+Math.cos(a)*.3,1.0,z+Math.sin(a)*.3,Math.cos(a)*s,6+Math.random()*15,Math.sin(a)*s,clock)}
     if(!g.state&&F.t>=w){
      if(g.ends==='holds'||g.ends==='springs'){g.state=2;hide(raw,g.n);if(!g.away)show(done,g.d,x,lift,z);moved=true}
      else{g.state=1;const [v,s]=leave(g);tum.throw(g.n,v,s);F.events.push(g);
       if(g.ends==='hits'){(F.broken??=new Set()).add(g.n);for(let k=0;k<(ctx.small?7:14);k++){const a=Math.random()*6.28,s=14+Math.random()*34;sparks.send(x+.1,field.top+.05,z+.46,Math.cos(a)*s,4+Math.random()*26,Math.abs(Math.sin(a))*s,clock+Math.random()*.09,{life:.22+Math.random()*.4})}}}}}
    if(tum.step(Math.min(dt,.033)))moved=true;
    for(const g of grips)if(g.state===1&&(tum.state[g.n]===1||!g.rest)){const i=g.n;g.rest=tum.state[i]===2;Q.set(tum.q[i*4],tum.q[i*4+1],tum.q[i*4+2],tum.q[i*4+3]);P.set(tum.p[i*3],tum.p[i*3+1],tum.p[i*3+2]);S1.set(1,1,1);m4.compose(P,Q,S1);m4.multiply(mid);raw.put(i,m4)}
    if(moved)raw.sent();
    // The jaws open, and the ones squeezed too hard go oval. Drawn 1,000 times too big.
    if(F.open>=0){F.open+=dt;for(const g of grips)if(g.ends==='springs'){const [x,z]=spot(g.i,g.j),t=F.open-luck(g.n,8)*.8,k=t<0?0:1-Math.exp(-t*4.5)*Math.cos(t*17);show(done,g.d,x,lift,z,1+along(g.b,g.F)/54*k,1,1+across(g.b,g.F)/54*k)}done.sent()}else if(moved)done.sent()}
   F.pose(clock);
   // Once everything lies still, its shadows need drawing only once more.
   const calm=F.t>8;sun.shadow.autoUpdate=!calm;lamp.shadow.autoUpdate=!calm&&lamp.intensity>0;if(calm&&!F.calm)sun.shadow.needsUpdate=lamp.shadow.needsUpdate=true;F.calm=calm;},
  dispose(){for(const t of Object.values(maps))t.dispose();blot.dispose()}};
 // The model's zero is the part's; the tumbling box turns about its middle.
 const mid=new T.Matrix4().makeTranslation(0,-.1,0);
 F.reset();for(const g of grips)g.rest=false;return F
}
