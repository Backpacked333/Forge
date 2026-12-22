import * as T from 'three';
import {surface,dress,room} from '../engine/surfaces.js';
import {model,json,light,around} from '../engine/load.js';
import {forward,link as L0} from '../sim/arm.js';
import {place} from '../sim/moves.js';
// The cell, ready to stand in any scene: three mills, the robot on its rail, the
// station, the fence. One unit is one metre; x runs along the rail, the mills face
// +z, the origin is on the floor under the middle of the rail. Each named piece is
// melted into one mesh whose colour, metal and roughness sit on its points, so a
// whole mill costs a dozen draws instead of eighty.
const sheet=['paint','dark','charcoal','teal','steel','bright','ground','oxide','alu','cast','rubber','carbide','gold','brass','copper','ruby','ceramic','swarf','machined','concrete','wall','card','yellow','red','blue','white','plastic','wood','fabric','arm','granite','lens','screen'];
const look={};export function tone(name){const b=name.split('.')[0];if(!look[b]){const m=surface(b);look[b]={c:m.color,m:m.metalness,r:m.roughness}}return look[b]}
const ownMeshes=(o,known)=>{const out=[];const walk=(n,top)=>{if(!top&&known.has(n.name))return;if(n.isMesh)out.push(n);n.children.forEach(c=>walk(c,false))};walk(o,true);return out};
// Melt every primitive of one node together. Points keep the node's own space.
export function melt(o,known=new Set(),pick=()=>true){
 const list=ownMeshes(o,known).filter(m=>pick(m.material.name.split('.')[0]));if(!list.length)return null;o.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(o.matrixWorld).invert(),mat=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
 let n=0,k=0;for(const m of list){n+=m.geometry.attributes.position.count;k+=m.geometry.index.count}
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),mr=new Float32Array(n*2),uv=list.every(m=>m.geometry.attributes.uv1)?new Float32Array(n*2):null,ix=n>65535?new Uint32Array(k):new Uint16Array(k);let a=0,b=0;
 for(const m of list){const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv1,I=g.index,t=tone(m.material.name);mat.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(mat);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mat).toArray(pos,(a+i)*3);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize().toArray(nor,(a+i)*3);t.c.toArray(col,(a+i)*3);mr[(a+i)*2]=t.m;mr[(a+i)*2+1]=t.r;if(uv){uv[(a+i)*2]=U.getX(i);uv[(a+i)*2+1]=U.getY(i)}}
  for(let i=0;i<I.count;i++)ix[b+i]=I.getX(i)+a;a+=P.count;b+=I.count}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('mr',new T.BufferAttribute(mr,2));if(uv)g.setAttribute('uv1',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));return g
}
// The one material those meshes share. touch warms the edges when a hand is near,
// baked lets lamps in the bake be turned up and down, inside reads its own room.
const noPoints=T.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )','0').replace('( NUM_DIR_LIGHTS > 0 )','0');
export function metal({touch=null,baked=null,inside=null,calm=false,key='',side=T.FrontSide,wear=.3,scale=4}={}){
 const m=new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4,vertexColors:true,side});
 dress(m,{wear,tint:.14,brush:.22,scale,key:'melt'+(touch?'t':'')+(baked?'b':'')+(inside?'i':''),uniforms:{...(touch?{touch}:{}),...(inside?{shine:inside}:{})},vertexHead:'attribute vec2 mr;varying vec2 vMr;',vertex:'#include <begin_vertex>\nvMr=mr;',fragmentHead:'varying vec2 vMr;'+(touch?'uniform float touch;':'')+(inside?'uniform float shine;':''),
  fragment:`roughnessFactor=clamp(roughnessFactor*vMr.y*2.5,.045,1.);metalnessFactor=vMr.x;${touch?'totalEmissiveRadiance+=vec3(1.,.5,.16)*touch*(.04+1.5*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2));':''}`});
 const f=m.onBeforeCompile;
 m.onBeforeCompile=s=>{f(s);
  if(baked){m.lightMap=baked.a;Object.assign(s.uniforms,baked.uniforms);
   s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',noPoints).replace('uniform sampler2D grime;',`uniform sampler2D grime;uniform sampler2D lightB;uniform vec3 topA,topB,lampA[3],lampB[3];`)
    .replace('vec3 baked=texture2D(lightMap,vLightMapUv).rgb;baked*=baked*lightTop*lightMapIntensity;',`vec3 la=texture2D(lightMap,vLightMapUv).rgb,lb=texture2D(lightB,vLightMapUv).rgb;la*=la*topA;lb*=lb*topB;vec3 baked=la.r*lampA[0]+la.g*lampA[1]+la.b*lampA[2]+lb.r*lampB[0]+lb.g*lampB[1]+lb.b*lampB[2];`)
    .replace('float lit=clamp(dot(baked,vec3(.5)),0.,1.);','float lit=clamp(dot(baked,vec3(.8)),0.,1.);')}
  if(calm)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )','0'));
  if(inside)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',noPoints).replace('if(boxed<.5)return d;','return d;').replace(/\*envMapIntensity/g,'*envMapIntensity*shine').replace('baked*=baked*lightTop*lightMapIntensity;','baked*=baked*lightTop*lightMapIntensity*shine;');
 };
 const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k()+(baked?'B':'')+(inside?'I':'')+(calm?'C':'');if(baked)m.lightMap=baked.a;return m
}
export const lampsOf=()=>({lampA:{value:[0,1,2].map(()=>new T.Color(0,0,0))},lampB:{value:[0,1,2].map(()=>new T.Color(0,0,0))}});
export const bakedPair=(a,b,tops,lamps)=>({a,uniforms:{lightB:{value:b},topA:{value:new T.Vector3(...tops[0])},topB:{value:new T.Vector3(...tops[1])},...lamps}});
// Coolant on glass: thin sheets running down, and drops that hang when it stops.
export function wetGlass(uni){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{grime:room.grime,...uni},
  vertexShader:'varying vec3 vP;varying vec3 vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform sampler2D grime;uniform float clock,flow,wet;uniform vec3 glow,air;varying vec3 vP;varying vec3 vW;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  // Height of water on the pane, in no particular unit.
  float sheet(vec2 p){float w=texture2D(grime,p*vec2(1.6,.35)).r*.03;float a=texture2D(grime,vec2(p.x*2.3+w,p.y*.11+clock*.23)).r,b=texture2D(grime,vec2(p.x*5.1-w,p.y*.19+clock*.41+.3)).g,c=texture2D(grime,vec2(p.x*.7,p.y*.06+clock*.09+.7)).r;return smoothstep(.36,.9,a*.55+b*.5+c*.35-.12);}
  float drops(vec2 p,float s,float slide){vec2 q=p*s;float col=floor(q.x);q.y+=hash(vec2(col,3.))*7.+slide*clock*(.25+hash(vec2(col,9.)))*s*.09;vec2 id=vec2(col,floor(q.y*.5)),f=vec2(fract(q.x)-.5,fract(q.y*.5)-.5);f.x+=(hash(id+2.)-.5)*.5;f.y*=2.;float r=.10+.22*hash(id+5.),d=length(f*vec2(1.,.72+.3*step(0.,f.y)));return step(.35,hash(id))*max(0.,1.-d*d/(r*r));}
  void main(){vec2 p=vP.xy;float s=sheet(p)*flow,d=max(drops(p,34.,.6),drops(p+3.1,78.,.15)*.7)*wet,h=s*.7+d;vec2 g=vec2(dFdx(h),dFdy(h));float px=length(vec2(dFdx(p.x),dFdy(p.y)))+1e-6;g=clamp(g/px*.004,-1.2,1.2);
   vec3 n=normalize(vec3(-g,1.)),e=normalize(cameraPosition-vW);float f=.04+.55*pow(1.-abs(e.z),5.);
   // Milky water scatters the light behind it; its slopes catch the lamps.
   vec3 milk=glow*(.02+s*.15+.08*d)+glow*(max(0.,g.x*.5+g.y*.8)*.9+max(0.,-g.y)*.25)*(s+d);float a=clamp(.04+s*.26+d*.12+max(0.,-g.x*.4-g.y*.5)*.55,0.,.8);
   gl_FragColor=vec4(milk+air*f,a);}`,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
}
// A hose that hangs between two pieces that move.
export function hose(r,material,rings=26,round=9){
 const g=new T.BufferGeometry(),n=(rings+1)*(round+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),ix=[];for(let i=0;i<rings;i++)for(let j=0;j<round;j++){const a=i*(round+1)+j,b=a+round+1;ix.push(a,b,a+1,b,b+1,a+1)}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(ix);const col=new Float32Array(n*3),mr=new Float32Array(n*2),t=tone('rubber');for(let i=0;i<n;i++){t.c.toArray(col,i*3);mr[i*2+1]=.6}g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('mr',new T.BufferAttribute(mr,2));
 const m=new T.Mesh(g,material);m.frustumCulled=false;m.castShadow=true;const p=new T.Vector3(),d=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
 m.lay=(a,b,c,e,up)=>{for(let i=0;i<=rings;i++){const t=i/rings,s=1-t;p.set(0,0,0).addScaledVector(a,s*s*s).addScaledVector(b,3*s*s*t).addScaledVector(c,3*s*t*t).addScaledVector(e,t*t*t);d.set(0,0,0).addScaledVector(a,-s*s).addScaledVector(b,s*s-2*s*t).addScaledVector(c,2*s*t-t*t).addScaledVector(e,t*t).normalize();u.crossVectors(d,up).normalize();w.crossVectors(u,d);
   // Ribbed like the real thing.
   for(let j=0;j<=round;j++){const q=j/round*6.2832,k=(i*(round+1)+j)*3,cu=Math.cos(q),sw=Math.sin(q);for(let x=0;x<3;x++){const v=u.getComponent(x)*cu+w.getComponent(x)*sw;nor[k+x]=v;pos[k+x]=p.getComponent(x)+v*r}}}
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};
 return m
}
export const names=['mill','mill_stop','mill_sign','mill_doorL','mill_glassL','mill_doorR','mill_glassR','jaw1f','jaw1b','jaw2f','jaw2b','mill_room','mill_lamp','mill_chips','mill_head','mill_tool','mill_stub','snapped','carriage','j0','j1','j2','j3','j4','j5','j6','grip','wrist_lamp','fingerA1','fingerA2','fingerB1','fingerB2','rail','link','rack','gauge','gauge_head','gauge_pin','stand','red','cart','bin','bin_chips','air','valve','needle','fence_ends','fence_front','gate_frame','gate_lamp','gate','block','half','mount','other','curl'];
// The robot by itself. pose({x,q,a,b}) sets it from the numbers in sim/arm.js.
export function makeRobot(P,{material=metal(),lampGlow=40}={}){
 const known=new Set(names),root=new T.Group(),J={},ax=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),on=new T.Vector3(0,0,-1);const chain=['carriage','j0','j1','j2','j3','j4','j5','j6','grip'];let above=root;
 for(const n of chain){const g=new T.Group();g.name=n;g.position.copy(P[n].position);const m=new T.Mesh(melt(P[n],known),material);m.castShadow=m.receiveShadow=true;m.name=n;g.add(m);above.add(g);above=J[n]=g}
 for(const n of ['fingerA1','fingerA2','fingerB1','fingerB2']){const m=new T.Mesh(melt(P[n],known),material);m.castShadow=m.receiveShadow=true;m.name=n;J.grip.add(m);J[n]=m}
 const lens=new T.Mesh(P.wrist_lamp.geometry??P.wrist_lamp.children[0].geometry,new T.MeshBasicMaterial({color:new T.Color(1,.66,.34).multiplyScalar(lampGlow)}));lens.position.copy(P.wrist_lamp.position);J.grip.add(lens);J.lens=lens;
 // Two loops of hose: shoulder to elbow, elbow to wrist.
 const h1=hose(.019,material),h2=hose(.017,material);root.add(h1,h2);const v=[...Array(8)].map(()=>new T.Vector3()),inv=new T.Matrix4(),side=new T.Vector3(1,0,0);
 const spot=(o,x,y,z,to)=>to.set(x,y,z).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
 const R={root,J,hands:{a:new T.Group(),b:new T.Group()},x:0,q:[0,0,0,0,0,0],
  pose(s){const q=s.q;R.x=s.x;R.q=q;J.carriage.position.x=s.x;J.j1.quaternion.setFromAxisAngle(up,q[0]);J.j2.quaternion.setFromAxisAngle(ax,-q[1]);J.j3.quaternion.setFromAxisAngle(ax,-q[2]);J.j4.quaternion.setFromAxisAngle(on,q[3]);J.j5.quaternion.setFromAxisAngle(ax,-q[4]);J.j6.quaternion.setFromAxisAngle(on,q[5]);
   const a=(1-s.a)*0,b=0;J.fingerA1.position.x=-s.a*.011+a;J.fingerA2.position.x=s.a*.011+b;J.fingerB1.position.x=-s.b*.011;J.fingerB2.position.x=s.b*.011;
   root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();
   spot(J.j1,-.13,.10,.13,v[0]);spot(J.j1,-.24,.34,.30,v[1]);spot(J.j3,-.25,.02,.34,v[2]);spot(J.j3,-.10,.16,.17,v[3]);side.set(1,.2,.1).normalize();h1.lay(v[0],v[1],v[2],v[3],side);
   spot(J.j3,-.09,.20,.02,v[4]);spot(J.j3,-.15,.36,-.22,v[5]);spot(J.j5,-.17,.20,.10,v[6]);spot(J.j6,-.045,.035,-.02,v[7]);h2.lay(v[4],v[5],v[6],v[7],side)},
  lampAt(to){return to.setFromMatrixPosition(lens.matrixWorld)},lampDir(to){return to.set(0,0,-1).transformDirection(lens.matrixWorld)}};
 // Where each hand holds the middle of a part. A part's own up is +y, its long side x.
 R.hands.b.position.set(0,0,-.238);R.hands.a.position.set(0,.178,-.07);R.hands.a.rotation.x=Math.PI/2;J.grip.add(R.hands.a,R.hands.b);return R
}
// The cable chain: a fixed end in the middle of the trough, a bend, and the carriage.
export function makeChain(P,material){
 const n=106,pitch=.06,r=.11,M=5.85,xf=-.15,geo=melt(P.link,new Set(names)),m=new T.InstancedMesh(geo,material,n),o=new T.Object3D();m.frustumCulled=false;let was=NaN;o.rotation.order='YXZ';
 m.lay=x=>{if(Math.abs(x-was)<1e-4)return;was=x;const xb=(xf+x-M)/2,low=xf-xb;for(let i=0;i<n;i++){const s=i*pitch;let px,py,tilt;if(s<low){px=xf-s;py=.061;tilt=0}else if(s<low+Math.PI*r){const a=(s-low)/r;px=xb-Math.sin(a)*r;py=.061+r-Math.cos(a)*r;tilt=a}else{px=xb+(s-low-Math.PI*r);py=.061+2*r;tilt=Math.PI}
   if(px>x+.02){o.scale.setScalar(0)}else o.scale.setScalar(1);o.position.set(px,py,.47);o.rotation.set(tilt,Math.PI/2,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true};
 return m
}
// One mill with its own lamp, doors, head and jaws. set() takes 0 to 1 for each.
export function makeMill(P,{i=0,outside=metal(),roomLight=null,roomTop=1,inside=null,stop=null,touchGlass=null}={}){
 const known=new Set(names),g=new T.Group(),G=makeMill.cache??=new WeakMap();let c=G.get(P);
 if(!c){c={};for(const n of ['mill','mill_stop','mill_doorL','mill_doorR','jaw1f','jaw1b','jaw2f','jaw2b','mill_room','mill_chips','mill_head','mill_tool','mill_stub'])c[n]=melt(P[n],known,k=>k!=='screen');G.set(P,c)}
 g.position.set(place.mills[i],0,-place.my);const add=(n,m,to=g,cast=false)=>{const o=new T.Mesh(c[n],m);o.name=n;o.castShadow=cast;o.receiveShadow=true;o.position.copy(P[n].position);if(n==='mill')o.position.set(0,0,0);to.add(o);return o};
 const shine={value:1},deep=metal({inside:shine,wear:.35}),wall=metal({inside:shine,wear:.45});if(roomLight){wall.lightMap=roomLight;wall.lightMapIntensity=roomTop/4}if(inside){deep.envMap=wall.envMap=inside;deep.envMapIntensity=1.1;wall.envMapIntensity=.9}
 const o={g,i,shine,body:add('mill',outside,g,false),room:add('mill_room',wall),chips:add('mill_chips',deep),head:new T.Group(),doors:[],jaws:{}};
 o.head.position.copy(P.mill_head.position);g.add(o.head);const nose=add('mill_head',deep,o.head);nose.position.set(0,0,0);o.tool=new T.Group();o.head.add(o.tool);o.whole=add('mill_tool',deep,o.tool);o.stub=add('mill_stub',deep,o.tool);o.stub.visible=false;
 for(const n of ['jaw1f','jaw1b','jaw2f','jaw2b'])o.jaws[n]=add(n,deep);
 const lamp=new T.MeshBasicMaterial({color:0xffffff});o.lampMat=lamp;o.lamps=new T.Group();g.add(o.lamps);for(const m of ownMeshes(P.mill_lamp,known))o.lamps.add(new T.Mesh(m.geometry,lamp));
 const flow={value:1},wet={value:1},glow={value:new T.Color(1,1,1)},air={value:new T.Color(.01,.012,.016)};o.glass={flow,wet,glow,air};const glass=wetGlass({clock:room.clock,flow,wet,glow,air});
 for(const s of ['L','R']){const d=add('mill_door'+s,metalFor(outside),g,false);const p=new T.Mesh(P['mill_glass'+s].geometry??P['mill_glass'+s].children[0].geometry,glass);p.renderOrder=3;p.name='mill_glass';d.add(p);o.doors.push(d)}
 o.stop=add('mill_stop',stop||outside.plain||metalFor(outside));o.stop.castShadow=false;const sign=new T.MeshBasicMaterial({color:0xffffff});for(const m of ownMeshes(P.mill_sign,known)){const q=new T.Mesh(m.geometry,sign);q.position.copy(P.mill_sign.position);g.add(q)}o.sign=sign;
 const scr=ownMeshes(P.mill,known).find(m=>/screen/.test(m.material.name));o.screen=new T.Mesh(scr.geometry,new T.MeshStandardMaterial({color:0x040506,roughness:.15}));g.add(o.screen);
 o.set=({door,lamp:l,tint=[1,1,1],flow:f,wet:w,spin=0,dt=0})=>{if(door!=null)for(const [k,d] of o.doors.entries())d.position.x=(k?1:-1)*.462*door;if(l!=null){shine.value=l;lamp.color.setRGB(...tint).multiplyScalar(.02+7*l);glow.value.setRGB(...tint).multiplyScalar(l)}if(f!=null)flow.value=f;if(w!=null)wet.value=w;o.tool.rotation.y-=spin*dt};
 return o
}
const plains=new WeakMap(),metalFor=m=>{if(!m.lightMap)return m;if(!plains.has(m))plains.set(m,metal({calm:true}));return plains.get(m)};
// Everything loaded, melted and standing where it belongs.
export async function loadCell(ctx){const [cell,roomLight,tops,env]=await Promise.all([model('cell.glb'),light('cell-room.webp'),json('night-light.json'),around(ctx.rend,'inside.hdr')]);return {P:cell.parts,scene:cell.scene,roomLight,roomTop:tops['cell-room'][0],tops,inside:env.env}}
export {forward,L0 as armLengths,place};
