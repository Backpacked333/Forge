import * as T from 'three';
import {dress,room,surface} from '../engine/surfaces.js';
import {model,light,picture} from '../engine/load.js';
import {melt,metal,lampsOf,bakedPair,loadCell,makeMill,makeRobot,makeChain,names,place} from './night-cell.js';
// The hall at night: baked light that can be turned up and down lamp by lamp, a
// wet floor that mirrors everything, the sky through the high windows, a clock.
const C=(r,g,b)=>new T.Color(r,g,b),glowing=(c=0xffffff)=>new T.MeshBasicMaterial({color:c});
export const bounds={x0:-13.6,x1:9.6,z0:-5.1,z1:6.6,top:6.7};
// A picture drawn by hand: clock faces, tags, lists.
export function drawn(w,h,draw,{srgb=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;t.redraw=(...a)=>{draw(g,w,h,...a);t.needsUpdate=true};t.redraw();return t}
export async function makeSet(ctx){
 const S=await loadCell(ctx),[hallM,floorT]=await Promise.all([model('night.glb'),picture('night-floor.webp',false)]),N=hallM.parts,P=S.P,known=new Set([...names,...Object.keys(N).filter(n=>!n.startsWith('mesh'))]);
 const maps={};await Promise.all(['floor','hall','station','mill1','mill2','mill3'].flatMap(n=>['a','b'].map(async k=>{maps[n+k]=await light(`night-${n}-${k}.webp`)})));
 const sc=new T.Scene();sc.background=C(.0012,.0016,.0024);const lamps=lampsOf(),A=lamps.lampA.value,B=lamps.lampB.value,pair=n=>bakedPair(maps[n+'a'],maps[n+'b'],[S.tops[`night-${n}-a`],S.tops[`night-${n}-b`]],lamps);
 const set={sc,S,P,N,known,A,B,hot:[],unseen:[]},add=(geo,mat,to=sc,cast=true)=>{const m=new T.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;to.add(m);return m};
 const plain=set.plain=metal({key:'plain'});
 set.hall=add(melt(N.hall,known),metal({baked:pair('hall'),wear:.4,scale:2.2}),sc,false);
 set.roller=add(melt(N.roller,known),plain,sc,false);
 // The station is one mesh: everything there that never moves shares its light.
 const st=new T.Group();for(const n of ['rail','rack','gauge','stand','red','cart','bin','air'])st.add(P[n].clone());st.updateMatrixWorld(true);const only=new Set(['gauge_head','gauge_pin','valve','needle','bin_chips']);
 set.station=add(melt(st,only),metal({baked:pair('station'),wear:.4}));
 set.heap=add(melt(P.bin_chips,known),metal({side:T.DoubleSide,wear:.2}),sc,false);set.heap.position.copy(P.bin_chips.position);
 set.mills=[0,1,2].map(i=>{const touch={value:0},m=makeMill(P,{i,outside:metal({baked:pair('mill'+(i+1)),wear:.12,scale:1.1}),roomLight:S.roomLight,roomTop:S.roomTop,inside:S.inside,stop:metal({touch})});m.stopTouch=touch;m.stop.material.emissive=new T.Color(0,0,0);sc.add(m.g);return m});
 set.robotTouch={value:0};set.robot=makeRobot(P,{material:metal({touch:set.robotTouch}),lampGlow:26});sc.add(set.robot.root);
 set.chain=makeChain(P,plain);set.chain.lay(0);sc.add(set.chain);
 // Things on their own hinges: the probe, the valve, the needle, the gate.
 const own=(n,mat=plain,to=sc)=>{const g=new T.Group();g.position.setFromMatrixPosition(P[n].matrixWorld);const m=new T.Mesh(melt(P[n],known),mat);m.castShadow=m.receiveShadow=true;g.add(m);to.add(g);return g};
 set.probe=own('gauge_pin');set.probeHead=own('gauge_head');set.valveTouch={value:0};set.valve=own('valve',metal({touch:set.valveTouch}));set.needle=own('needle');set.gateTouch={value:0};set.gate=own('gate',metal({touch:set.gateTouch}));
 set.fence=add(melt(P.fence_ends,known),plain);set.front=add(melt(P.fence_front,known),plain);set.frame=add(melt(P.gate_frame,known),plain);
 set.gateLamp=glowing();for(const o of [P.gate_lamp]){const m=new T.Mesh(o.geometry,set.gateLamp);m.position.setFromMatrixPosition(o.matrixWorld);sc.add(m)}
 set.roof=[1,2].map(k=>{const m=glowing(0),o=new T.Mesh(N['hall_lamps'+k].geometry,m);sc.add(o);return m});
 const exit=new T.Mesh(N.exit.geometry,glowing());exit.material.color.setRGB(.06,.75,.33);exit.position.copy(N.exit.position);sc.add(exit);
 // Sky ---------------------------------------------------------------------
 const skyU={hi:{value:C(0,0,0)},lo:{value:C(0,0,0)},stars:{value:0},grime:room.grime,clock:room.clock};set.sky=skyU;
 const skyM=k=>new T.ShaderMaterial({uniforms:skyU,vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform sampler2D grime;uniform vec3 hi,lo;uniform float stars,clock;varying vec3 vW;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
  void main(){${k?'vec2 q=vec2(vW.z*.05,vW.y*.11);float y=clamp(vW.y/7.,0.,1.);':'vec2 q=vec2(vW.x*.06,vW.y*.12);float y=clamp((vW.y-3.6)/2.2,0.,1.);'}
   float cl=texture2D(grime,q*.6+.2).r*.6+texture2D(grime,q*1.7).g*.4;vec3 c=mix(lo,hi,pow(y,${k?'.45':'.7'}));c*=mix(1.,.62+.8*cl,.6);vec2 s=floor((vW.${k?'zy':'xy'})*26.);c+=stars*step(.9965,hash(s))*hash(s+3.)*vec3(.5,.6,.8);gl_FragColor=vec4(c,1.);}`});
 const sky=new T.Mesh(N.sky.geometry,skyM(0));sc.add(sky);
 set.out=new T.Group();sc.add(set.out);const far=new T.Mesh(new T.PlaneGeometry(60,24).rotateY(Math.PI/2),skyM(1));far.position.set(-52,9,1.8);set.out.add(far);
 set.sunDisc=new T.Mesh(new T.CircleGeometry(.62,40).rotateY(Math.PI/2),glowing());set.sunDisc.position.set(-51.5,3.2,3.4);set.out.add(set.sunDisc);
 const yard=new T.Mesh(new T.PlaneGeometry(38,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x2a2b2b,roughness:.42}));yard.position.set(-32.6,-.004,1.8);set.out.add(yard);
 {const far=[];for(let i=0;i<22;i++){const w=1.5+Math.abs(Math.sin(i*7.1))*4,h=1+Math.abs(Math.sin(i*3.7))*3.4;far.push([w,h,-18+i*1.9])}const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),glowing(0x07090c),far.length),o=new T.Object3D();far.forEach(([w,h,z],i)=>{o.position.set(-48,h/2,z);o.scale.set(1,h,w);o.updateMatrix();m.setMatrixAt(i,o.matrix)});set.out.add(m)}
 set.van=new T.Group();const van=add(melt(N.van,known),metal({wear:.15}),set.van);van.name='van';set.tail=glowing(0);set.vanHead=glowing(0);set.van.add(new T.Mesh(N.van_tail.geometry,set.tail),new T.Mesh(N.van_head.geometry,set.vanHead));set.van.rotation.y=Math.PI/2;set.van.position.set(-15.4,0,.8);set.van.visible=false;sc.add(set.van);set.out.visible=false;
 // Clock --------------------------------------------------------------------
 set.time='';set.clockT=drawn(512,150,(g,w,h,s='17:00',tone='#ffb45c')=>{g.fillStyle='#050403';g.fillRect(0,0,w,h);g.font='700 128px Plex,ui-monospace,Menlo,monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1b120a';g.fillText('88:88',w/2,h/2+6);g.fillStyle=tone;g.fillText(s,w/2,h/2+6)});
 const face=new T.Mesh(new T.PlaneGeometry(.86,.252),new T.MeshBasicMaterial({map:set.clockT}));face.material.color.setScalar(2.4);face.position.copy(N.clock.position);face.position.z+=.004;sc.add(face);set.clock=add(melt(N.clock,known),plain);set.clock.position.copy(N.clock.position);
 // Lamps that move or light what moves ----------------------------------------
 const wrist=set.wrist=new T.SpotLight(0xffb469,60,14,.62,.85,1.6);wrist.castShadow=true;wrist.shadow.mapSize.setScalar(ctx.small?1024:2048);wrist.shadow.camera.near=.12;wrist.shadow.camera.far=14;wrist.shadow.bias=-.0008;wrist.shadow.normalBias=.012;wrist.shadow.radius=3;sc.add(wrist,wrist.target);
 const gateSpot=set.gateSpot=new T.SpotLight(0xffb469,16,7,1.0,1,2);gateSpot.position.set(-7.25,2.42,.64);gateSpot.target.position.set(-6.5,0,.75);sc.add(gateSpot,gateSpot.target);
 set.near=set.mills.map((m,i)=>{const l=new T.PointLight(0xffffff,0,5.5,2);l.position.set(place.mills[i],1.45,-.70);sc.add(l);return l});
 // Moonlight from the high windows, for the things that move. It draws their edges.
 const moon=set.moon=new T.DirectionalLight(0x86a8ff,0);moon.position.set(-2.4,6.5,-7);sc.add(moon);
 // The floor ----------------------------------------------------------------
 const mir=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),mirCam=new T.PerspectiveCamera(),mirM=new T.Matrix4(),half=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const fu={mirror:{value:mir.texture},mirM:{value:mirM},floorT:{value:floorT},wetness:{value:1},step0:{value:1}};
 const floorM=new T.MeshStandardMaterial({color:0x6d6a63,roughness:.6,metalness:0});
 const fb=metal({baked:pair('floor')});floorM.lightMap=maps.floora;
 dress(floorM,{wear:0,tint:0,scale:.5,key:'nightfloor',world:true,uniforms:{...fu,...pair('floor').uniforms},fragmentHead:'uniform sampler2D mirror,floorT,lightB;uniform mat4 mirM;uniform float wetness;uniform vec3 topA,topB,lampA[3],lampB[3];float pool,sheen;vec3 fN;',
  fragment:`{vec2 p=vSpot.xz;vec3 f1=texture2D(floorT,p*.27).rgb,f2=texture2D(floorT,vec2(p.y,-p.x)*.083+.31).rgb;float big=texture2D(grime,p*.043+.1).r*.6+texture2D(grime,p*.11+.4).r*.4;
   // Water lies in the low places; the rest is only damp. The rail's lane is walked dry.
   float low=1.-(f1.b*.35+f2.b*.65);pool=smoothstep(.50,.62,big*.62+low*.42)*wetness;float damp=wetness*(.35+.5*smoothstep(.3,.7,f2.g));
   diffuseColor.rgb*=(.35+1.1*f1.r)*(.6+.8*f2.r);diffuseColor.rgb*=mix(1.,.42,max(pool,damp*.7));
   sheen=mix(mix(.62,.30,damp)+.16*(f1.g-.5),.035,pool);roughnessFactor=clamp(sheen,.05,1.);
   // Joints cut in the slab, and the yellow walkway line.
   vec2 j=abs(fract(p/vec2(5.8,5.6)+vec2(.02,.34))-.5)*vec2(5.8,5.6);float cutl=min(2.9-j.x,2.8-j.y),px=fwidth(cutl)+.0006;float joint=1.-smoothstep(.004,.004+px*1.5,cutl);diffuseColor.rgb*=1.-.75*joint;
   float l1=abs(p.y-2.62),worn=smoothstep(.25,.6,f1.r+.35*f2.g);float line=(1.-smoothstep(.045,.047+px,l1))*worn;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.27,.03),line*.8);
   vec2 e2=vec2(.012,0.);float b0=texture2D(floorT,p*.27,1.).b;vec2 sl=vec2(texture2D(floorT,(p+e2)*.27,1.).b-b0,texture2D(floorT,(p+e2.yx)*.27,1.).b-b0)*.055*(1.-pool)/(1.+length(cameraPosition-vSpot)*.25);fN=normalize(vec3(-sl.x/.012*.012*3.,1.,-sl.y/.012*.012*3.));normal=normalize((viewMatrix*vec4(fN,0.)).xyz);}`});
 const f0=floorM.onBeforeCompile;floorM.onBeforeCompile=s=>{f0(s);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )','0').replace('( NUM_DIR_LIGHTS > 0 )','0'))
   .replace('vec3 baked=texture2D(lightMap,vLightMapUv).rgb;baked*=baked*lightTop*lightMapIntensity;','vec3 la=texture2D(lightMap,vLightMapUv).rgb,lb=texture2D(lightB,vLightMapUv).rgb;la*=la*topA;lb*=lb*topB;vec3 baked=la.r*lampA[0]+la.g*lampA[1]+la.b*lampA[2]+lb.r*lampB[0]+lb.g*lampB[1]+lb.b*lampB[2];baked*=1.7;')
   .replace(/radiance\+=getIBLRadiance\([^;]*;/,`
   // What the water shows: the hall upside down, sharp in the pools, smeared where it is only damp.
   {vec3 V=normalize(cameraPosition-vSpot);float r=roughnessFactor,far=length(cameraPosition-vSpot);vec3 n=fN;vec3 sum=vec3(0.);float tot=0.,turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float lod=clamp(r*7.5-.6,0.,5.),reach=.03+r*r*7.;
    for(int i=0;i<9;i++){float t=(float(i)+turn)/9.-.5;vec4 q=mirM*vec4(vSpot+vec3(n.x,0.,n.z)*.55+vec3(-V.x,0.,-V.z)*t*reach,1.);vec2 uv=q.xy/q.w;float w=exp(-t*t*5.)*step(0.,uv.x)*step(uv.x,1.);sum+=min(textureLod(mirror,uv,lod).rgb,vec3(24.))*w;tot+=w;}
    vec3 m=sum/max(tot,.001);radiance+=m*1.9;}`)};
 floorM.customProgramCacheKey=()=>'nightfloor';fb.dispose();
 const fg=(N.hall_floor.geometry||N.hall_floor.children[0].geometry);set.floor=add(fg,floorM,sc,false);
 // Stand-ins for the mills in the mirror: a plain body and a glow behind the glass.
 // The water smears everything, so nobody can tell, and it saves a third of the work.
 const ghost=new T.Group();ghost.visible=false;sc.add(ghost);const glowM=[0,1,2].map(i=>{const g=new T.Group();g.position.set(place.mills[i],0,-place.my);ghost.add(g);const box=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o)};const dark=new T.MeshStandardMaterial({color:0x101214,roughness:.5}),paint=new T.MeshStandardMaterial({color:0x8d9292,roughness:.4});
  box(.46,2.1,.5,-.77,1.2,.42,paint);box(.46,2.1,.5,.77,1.2,.42,paint);box(2,.5,1.6,0,.42,-.15,paint);box(2,.32,1.6,0,2.24,-.15,paint);box(2,2.2,1,0,1.2,-.6,dark);box(.4,.68,.08,.78,1.58,.86,dark);const m=glowing();box(1.05,1.2,.02,0,1.44,.5,m);return m});
 const v=new T.Vector3(),n=new T.Vector3(),rot=new T.Matrix4(),look=new T.Vector3(),tgt=new T.Vector3();
 set.mirror=cam=>{
  const r=ctx.rend,w=r.domElement.width,h=r.domElement.height,W=Math.max(2,Math.round(w*.5)),H=Math.max(2,Math.round(h*.5));if(mir.width!==W||mir.height!==H)mir.setSize(W,H);
  mirCam.position.setFromMatrixPosition(cam.matrixWorld);rot.extractRotation(cam.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(mirCam.position);n.set(0,1,0).applyMatrix4(rot);mirCam.position.y*=-1;look.y*=-1;n.y*=-1;mirCam.up.copy(n);mirCam.near=cam.near;mirCam.far=cam.far;mirCam.lookAt(look);mirCam.updateMatrixWorld();mirCam.projectionMatrix.copy(cam.projectionMatrix);mirCam.projectionMatrix.elements[8]*=-1;mirCam.projectionMatrixInverse.copy(mirCam.projectionMatrix).invert();
  mirM.copy(half).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  ghost.visible=true;glowM.forEach((m,i)=>m.color.copy(A[i]).multiplyScalar(.95));const was=[];for(const o of [set.floor,set.heap,set.front,set.station,...set.unseen,...set.mills.flatMap(m=>[m.chips,m.room,m.body,m.head,m.lamps,...Object.values(m.jaws)])]){was.push([o,o.visible]);o.visible=false}
  const auto=r.shadowMap.autoUpdate,t=r.getRenderTarget();r.shadowMap.autoUpdate=false;r.setRenderTarget(mir);r.clear();r.render(sc,mirCam);r.setRenderTarget(t);r.shadowMap.autoUpdate=auto;for(const [o,x] of was)o.visible=x;ghost.visible=false};
 // What metal sees around it: a rough copy of the hall, lit the way it is lit now.
 const pm=new T.PMREMGenerator(ctx.rend),mini=new T.Scene(),probe=new T.Vector3(-.4,1.5,1.4);mini.position.copy(probe).multiplyScalar(-1);
 const M=(g,x,y,z,m)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);mini.add(o);return m};const shellM=new T.MeshBasicMaterial({side:T.BackSide});M(new T.BoxGeometry(23.2,6.7,11.7),-2,3.35,.75,shellM);
 const floorE=M(new T.PlaneGeometry(23,11.6).rotateX(-Math.PI/2),-2,.02,.75,glowing()),winE=[0,1,2].map(i=>{M(new T.BoxGeometry(2,2.4,1.6),place.mills[i],1.2,-1.72,glowing(0x030405));return M(new T.PlaneGeometry(.9,1.1),place.mills[i],1.44,-.86,glowing())}),skyE=M(new T.PlaneGeometry(23,2),-2,4.55,-5.0,glowing()),doorE=M(new T.PlaneGeometry(4,4).rotateY(Math.PI/2),-13.4,2,1.8,glowing()),lampE=glowing(),gateE=M(new T.SphereGeometry(.12),-7.2,2.4,.64,glowing());
 for(const x of [-10.4,-4.8,.8,6.4])for(const z of [3.2,-1.2])M(new T.CircleGeometry(.24,20).rotateX(Math.PI/2),x,5.02,z,lampE);
 let envT=null,sig='';
 set.around=force=>{const s=[...A,...B].map(c=>c.toArray().map(v=>Math.round(Math.log(v+.004)*9)).join()).join();if(s===sig&&!force)return;sig=s;
  const all=A.reduce((a,c)=>a.add(c),C(0,0,0));shellM.color.setRGB(.004,.005,.007).add(C(0,0,0).copy(all).multiplyScalar(.005)).add(C(0,0,0).copy(B[0]).multiplyScalar(.035)).add(C(0,0,0).copy(B[1]).multiplyScalar(.28));floorE.color.copy(shellM.color).multiplyScalar(.8).add(C(0,0,0).copy(all).multiplyScalar(.009));
  winE.forEach((m,i)=>m.color.copy(A[i]).multiplyScalar(1.5));skyE.color.copy(B[0]);doorE.color.copy(B[2]);lampE.color.copy(B[1]).multiplyScalar(22);gateE.color.copy(set.gateLamp.color).multiplyScalar(.5);
  const e=pm.fromScene(mini,.02,.1,60);if(envT)envT.dispose();envT=e;sc.environment=e.texture;for(const m of set.mills)m.glass.air.value.copy(shellM.color)};
 set.enter=()=>{room.boxed.value=1;room.boxLo.value.set(bounds.x0,0,bounds.z0);room.boxHi.value.set(bounds.x1,bounds.top,bounds.z1);room.probe.value.copy(probe);set.around(true)};
 set.dispose=()=>{mir.dispose();envT?.dispose();pm.dispose()};
 sc.updateMatrixWorld(true);return set
}
