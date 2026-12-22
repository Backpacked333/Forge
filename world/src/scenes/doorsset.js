import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surface,dress,dressAll,room} from '../engine/surfaces.js';
import {model,light,picture,around} from '../engine/load.js';

// The street for "Where to start": three buildings after rain, one low sun. One unit
// is one metre. The model and its baked light come from models/doors.py. The sun
// reaches the street through a sheet with three gaps, so it lands only on what we
// would own: one small computer, one cell, one whole hall.
export const SUN=new T.Vector3(-.330,.259,.908).normalize(),lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
// Where things stand. x is along the street, z comes towards the van.
export const places={
 software:{door:[2.3,3.98,3.45],lit:[2.85,1.62,-4.1],leaf:-.12,bell:[-.36,1.5,.012],plates:[-.36,.62],tag:[4.78,1.62,.03],board:[5.55,1.15],crate:[4.55,1.75],number:[-.36,1.86]},
 cells:{door:[23,10.8,5.1],lit:[25.4,1.2,-5],leaf:-.32,bell:[17.12,1.5,.055],plates:[16.55,.75],tag:[28.95,1.62,.03],board:[29.95,1.5],crate:[27.1,2.2],number:[17.12,1.88]},
 hall:{door:[56,7.4,4.9],lit:[56,.5,-6],leaf:-.2,bell:[51.55,1.5,.012],plates:[50.95,.72],tag:[60.55,1.62,.03],board:[61.5,1.3],crate:[58.7,2.1],number:[51.55,1.88]}};
const canvas=(w,h,draw,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;Object.assign(t,o);return t};
const flat=(tex,w,h,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,...o}));m.receiveShadow=true;return m};
const chance=(n,k=0)=>{const s=Math.sin(n*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)};
const wrap=(g,text,x,y,w,step)=>{let line='';for(const word of text.split(' ')){if(line&&g.measureText(line+' '+word).width>w){g.fillText(line,x,y);y+=step;line=word}else line+=(line?' ':'')+word}g.fillText(line,x,y);return y+step};
const chalk='"Segoe Print","Bradley Hand","Comic Neue",Manrope,cursive';

// Water ---------------------------------------------------------------------
// The street is drawn once more, upside down, and the wet ground looks it up. Dry
// patches smear it, puddles keep it sharp, and drips from the gutters ring it.
function makeWater(ctx,hidden){
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cam=new T.PerspectiveCamera(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const uni={mirror:{value:rt.texture},mirrorM:{value:new T.Matrix4()},drips:{value:Array.from({length:6},(_,i)=>new T.Vector3(0,0,-9))}},size=new T.Vector2(),p=new T.Vector3(),q=new T.Vector3(),flip=new T.Matrix4().makeScale(1,-1,1);let busy=false,seen=-1;
 const W={uni,rt,frame:0,
  draw(rend,scene,from){if(busy||seen===W.frame)return;busy=true;seen=W.frame;rend.getDrawingBufferSize(size);const k=ctx.small?.34:.5;rt.setSize(Math.max(4,size.x*k|0),Math.max(4,size.y*k|0));
   // Reflect the camera in the ground: turn the world over, then turn the picture back.
   cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;cam.matrixWorld.multiplyMatrices(flip,from.matrixWorld).multiply(flip);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.projectionMatrix.copy(from.projectionMatrix);cam.projectionMatrix.elements[9]*=-1;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   uni.mirrorM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
   const was=rend.getRenderTarget(),auto=rend.shadowMap.autoUpdate,off=hidden.filter(o=>o.visible);for(const o of off)o.visible=false;rend.shadowMap.autoUpdate=false;rend.setRenderTarget(rt);rend.clear();rend.render(scene,cam);rend.setRenderTarget(was);rend.shadowMap.autoUpdate=auto;for(const o of off)o.visible=true;busy=false},
  drip(i,x,z,t){uni.drips.value[i%6].set(x,z,t)}};
 return W
}
const wetHead='uniform float clock;uniform sampler2D mirror;uniform mat4 mirrorM;uniform vec3 drips[6];';
const wetCode=(bias,dark)=>`
 {vec2 q=vSpot.xz;float g=texture2D(grime,q*.031).r*.62+texture2D(grime,q*.083+.37).g*.38,fine=texture2D(grime,q*.6).r,pud=smoothstep(.0,.055,g-${bias.toFixed(3)}+(fine-.5)*.05),film=smoothstep(-.16,.02,g-${bias.toFixed(3)});
  vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(mix(normal,up,max(pud,.45+.4*film)));vec2 nudge=vec2(0.);
  for(int i=0;i<6;i++){float age=clock-drips[i].z,d=distance(q,drips[i].xy);if(age>0.&&age<2.4&&d<1.2){float w=sin((d-age*.42)*62.)*exp(-pow((d-age*.42)*9.,2.))*exp(-age*1.9);nudge+=(q-drips[i].xy)/(d+.01)*w*.5;}}
  normal=normalize(normal+(viewMatrix*vec4(nudge.x,0.,nudge.y,0.)).xyz*pud);
  diffuseColor.rgb*=mix(${dark.toFixed(2)},${(dark*.55).toFixed(2)},max(pud,film*.5));
  vec3 V=normalize(vViewPosition);float c=clamp(dot(normal,V),.02,1.),F=.02+.98*pow(1.-c,5.);vec3 nW=inverseTransformDirection(normal,viewMatrix);
  vec4 m=mirrorM*vec4(vSpot.x,0.,vSpot.z,1.);vec2 uv=m.xy/m.w+nW.xz*vec2(.25,.5)*mix(.35,1.,pud);float rough=mix(mix(.42,.2,film),.01,pud),jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),w=0.;vec3 s=vec3(0.);
  for(int i=0;i<9;i++){float f=(float(i)-4.+jit-.5)/4.,k=exp(-f*f*2.);vec2 at=uv+vec2(f*.012*sin(float(i)*2.4),f*.2)*rough;s+=min(textureLod(mirror,clamp(at,.002,.998),rough*7.).rgb,vec3(12.))*k;w+=k;}
  totalEmissiveRadiance+=s/w*F*mix(mix(.5,.85,film),1.25,pud);roughnessFactor=1.;}`;

// Hills ---------------------------------------------------------------------
function makeHills(){
 const g=new T.Group(),wave=(x,s)=>Math.sin(x*.0021+s)*.5+Math.sin(x*.0053+s*2.7)*.27+Math.sin(x*.0131+s*5.1)*.13+Math.sin(x*.031+s*1.3)*.05;
 const strip=(z,base,high,seed,color,trees)=>{const n=trees?2600:700,x0=-1500,w=3100,v=[],c=[],ix=[],top=new T.Color(...color),low=top.clone().lerp(new T.Color(.40,.435,.465),.45);for(let i=0;i<=n;i++){const x=x0+w*i/n,t=trees*(.35+.65*chance(Math.floor(i/2.3),seed))*(.4+.6*chance(Math.floor(i/17),seed+3)),y=base+high*(wave(x,seed)*.5+.5)+t;const drop=trees?trees*1.6:high*.1,k=.9+.2*chance(Math.floor(i/3),seed+9);v.push(x,y,z,x,y-drop,z,x,base-60,z);c.push(top.r*k,top.g*k,top.b*k,...top.clone().lerp(low,.12).toArray(),low.r,low.g,low.b);if(i<n)for(const q of [0,1]){const a=i*3+q;ix.push(a,a+1,a+3,a+1,a+4,a+3)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(v,3));G.setAttribute('color',new T.Float32BufferAttribute(c,3));G.setIndex(ix);const m=new T.Mesh(G,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));g.add(m);return x=>base+high*(wave(x,seed)*.5+.5)};
 strip(-1500,60,150,4.1,[.36,.41,.46],0);const crest=strip(-900,34,120,1.7,[.2,.245,.27],5);strip(-420,2,42,2.6,[.105,.13,.125],8);strip(-120,-1,5,7.7,[.05,.062,.05],6.5);
 // The turbine whose bearing started all this.
 const white=new T.MeshBasicMaterial({color:new T.Color(1.15,1.17,1.18)}),shade=new T.MeshBasicMaterial({color:new T.Color(.86,.9,.94)}),tx=-420,ty=crest(tx)-4,mill=new T.Group(),hub=new T.Group();mill.position.set(tx,ty,-885);
 const tower=new T.Mesh(new T.CylinderGeometry(1.4,2.4,82,18),shade);tower.position.y=41;const nose=new T.Mesh(new T.BoxGeometry(3.6,3.8,11),white);nose.position.set(0,83.6,-1);hub.position.set(0,83.6,6.2);hub.add(new T.Mesh(new T.SphereGeometry(1.9,18,12),white));
 for(let i=0;i<3;i++){const s=new T.Shape();s.moveTo(-.9,1);s.quadraticCurveTo(-2.3,9,-1.5,14);s.lineTo(-.25,46);s.lineTo(.15,46);s.lineTo(1,10);s.lineTo(.9,1);const b=new T.Mesh(new T.ShapeGeometry(s),i===1?shade:white);b.material.side=T.DoubleSide;b.rotation.z=i*Math.PI*2/3;hub.add(b)}
 mill.add(tower,nose,hub);mill.rotation.y=.35;g.add(mill);g.hub=hub;
 g.more=[[-690,-886,.5],[90,-880,1.4],[395,-884,2.6]].map(([x,z,a])=>{const m=mill.clone(true);m.position.set(x,crest(x)-4,z);m.children[2].rotation.z=a;g.add(m);return m.children[2]});return g
}

export async function makeStreet(ctx){
 const [kit,cell,part,env,skyT,brick,brickN,road,roadN,shopL,plantL,hallL,streetL]=await Promise.all([model('doors.glb'),model('cell-far.glb'),model('part.glb'),around(ctx.rend,'doors-sky.hdr'),picture('doors-sky.webp',false),picture('doors-brick.webp'),picture('doors-brick-n.webp',false),picture('doors-road.webp'),picture('doors-road-n.webp',false),light('doors-shop.webp'),light('doors-plant.webp'),light('doors-hall.webp'),light('doors-street.webp')]);
 const K=kit.parts,sc=new T.Scene(),copy=n=>{const o=K[n].clone(true);o.position.set(0,0,0);dressAll(o,own);return o};sc.environment=env.env;sc.background=new T.Color(0x20252a);
 // Surfaces this street needs and nobody else does.
 const damp=`{float low=1.-smoothstep(.05,1.25,vSpot.y+g1.g*.8-.35),run=smoothstep(.62,.8,texture2D(grime,vec2(vSpot.x+vSpot.z,vSpot.y*.06)*.55).r);diffuseColor.rgb*=1.-.42*low-.2*run;roughnessFactor=mix(roughnessFactor,.4,low*.6);}`;
 const big=/brick|clad|render|stone|plaster|charcoal|timber|steel|boxgreen|yellow|slab|white|kerb|concrete/;
 const mk=(o,d)=>dress(new T.MeshStandardMaterial(o),{world:true,...d}),ribs=(pitch,amp)=>`{float rr=roughnessFactor;normal=ripple(normal,(abs(vOwnN.x)>.5?vSpot.z:vSpot.x)/${pitch.toFixed(3)},abs(vOwnN.y)>.5?0.:${amp.toFixed(4)},rr,faceDirection);roughnessFactor=rr;}`;
 const slats=surface('charcoal'),own={
  brick:mk({map:brick,normalMap:brickN,roughness:.86,color:0xe9ded6},{tint:.5,wear:.2,scale:.22,key:'st brick',fragment:damp}),
  clad:mk({color:0x5b6a72,roughness:.46,metalness:.15},{tint:.22,wear:.35,scale:.3,key:'st clad',fragment:damp+ribs(.2,.012)}),cladlight:mk({color:0xb3b7b5,roughness:.5},{tint:.2,wear:.3,scale:.3,key:'st clad2',fragment:damp}),
  render:mk({color:0xcfc6b6,roughness:.86},{tint:.3,wear:.2,bump:.35,scale:.5,key:'st render',fragment:damp}),stone:mk({color:0xb4aa99,roughness:.85},{tint:.45,bump:.4,scale:.6,key:'st stone',fragment:damp}),
  // Sawn boards: the grain is a stretched smear along the street, not a dent, or it looks like leather up close.
  wood:mk({color:0x8a6040,roughness:.78},{tint:.2,wear:.25,scale:3,key:'st wood',fragment:'{float q=texture2D(grime,vec2(vSpot.x*.22,(vSpot.y+vSpot.z)*5.3)).r,n=texture2D(grime,vec2(vSpot.x*.9,(vSpot.z-vSpot.y)*23.)).g;diffuseColor.rgb*=.5+.55*q+.42*n;roughnessFactor*=.8+.35*q;}'}),
  plaster:mk({color:0xb9b3a5,roughness:.9},{tint:.45,scale:.3,key:'st plaster'}),slab:mk({color:0x8d8a83,roughness:.72},{tint:.5,wear:.5,bump:.2,scale:.35,key:'st slab'}),
  tube:new T.MeshBasicMaterial({color:new T.Color(5,4.8,4.3)}),bulb:new T.MeshBasicMaterial({color:new T.Color(12,8,4)}),pane:new T.MeshStandardMaterial({color:0x0b0f12,roughness:.04,metalness:.2,transparent:true,opacity:.45,depthWrite:false,envMapIntensity:.8}),
  shutter:mk({color:0x2f4a40,roughness:.5},{tint:.4,wear:.4,scale:.8,key:'st shutA',world:false,fragment:'if(vSpot.y>3.62)discard;'}),shutterB:mk({color:0x9da4a6,roughness:.42,metalness:.2},{tint:.25,wear:.4,scale:.5,key:'st shutB',world:false,fragment:'if(vSpot.y>5.3)discard;'}),shutterC:mk({color:0x8b8a83,roughness:.5,metalness:.35},{tint:.5,wear:.5,scale:.5,key:'st shutC',world:false,fragment:'if(vSpot.y>5.1)discard;'}),
  pc:mk({color:0xb9bbb6,roughness:.5},{tint:.12,wear:.2,scale:6,key:'st pc',world:false}),screen:surface('screen'),kerb:null};
 own.kerb=own.stone;for(const [k,m] of Object.entries(own))m.name||=k;
 // The baked pieces.
 const baked=(name,map)=>{const o=K[name].clone(true);o.traverse(q=>{if(!q.isMesh)return;const src=own[q.material.name.split('.')[0]]||surface(q.material.name);if(src===own.tube||src===own.bulb){q.material=src;return}const m=src.clone();m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey;m.lightMap=map;m.lightMapIntensity=Math.PI;q.material=m;q.receiveShadow=true;q.castShadow=big.test(src.name||q.material.name)});sc.add(o);return o};
 const shop=baked('shop',shopL),plant=baked('plant',plantL),hall=baked('hall',hallL),front=baked('street',streetL),panes=K.panes.clone(true);panes.traverse(o=>{if(o.isMesh){o.material=own.pane;o.renderOrder=3}});sc.add(panes);
 // Sky, hills, ground.
 const sky=new T.Mesh(new T.SphereGeometry(1550,48,24,0,Math.PI*2,0,Math.PI*.53),new T.ShaderMaterial({uniforms:{sky:{value:skyT}},side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D sky;varying vec3 d;void main(){vec3 n=normalize(d);float el=asin(clamp(n.y,-1.,1.))/3.14159265;vec2 uv=vec2(atan(n.z,n.x)/6.2831853+.5,(el*1024.+8.)/520.);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x=fract(dx.x+.5)-.5;dy.x=fract(dy.x+.5)-.5;vec3 c=textureGrad(sky,vec2(uv.x,clamp(uv.y,.02,.995)),dx,dy).rgb;c*=c*3.1;gl_FragColor=vec4(mix(vec3(.40,.435,.465),c,smoothstep(-.01,.05,el*3.14)),1.);}`}));sky.renderOrder=-5;sky.frustumCulled=false;sc.add(sky);
 const hills=makeHills();sc.add(hills);
 const hidden=[],water=makeWater(ctx,hidden),wetSrc=dress(new T.MeshStandardMaterial({map:road,normalMap:roadN,roughness:.9}),{world:true,tint:.3,scale:.12,key:'st road',uniforms:water.uni,fragmentHead:wetHead,fragment:wetCode(.5,.62)}),wetSlab=dress(new T.MeshStandardMaterial({color:0x9a958c,roughness:.8}),{world:true,tint:.45,bump:.25,scale:.4,key:'st wetslab',uniforms:water.uni,fragmentHead:wetHead,fragment:`{vec2 j=abs(fract(vSpot.xz*vec2(.3333,.4))-.5);float gap=smoothstep(.4965,.4995,max(j.x,j.y));diffuseColor.rgb*=1.-.55*gap;}`+wetCode(.55,.72)});
 const plane=(w,d,x,z,y,rep,mat)=>{const g=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(g.attributes.position.getX(i)+x)/rep,(g.attributes.position.getZ(i)+z)/rep);const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.receiveShadow=true;sc.add(m);return m};
 const wetYard=wetSlab.clone();dress(wetYard,{world:true,tint:.45,bump:.25,scale:.4,key:'st wetyard',uniforms:water.uni,fragmentHead:wetHead,fragment:wetCode(.44,.5)});const tar=plane(220,12.8,27,13,-.12,3,wetSrc),far=plane(300,60,27,49.5,0,3,wetYard),yard=plane(2400,120,0,-60,-.2,8,dress(new T.MeshStandardMaterial({color:0x3f463a,roughness:1}),{world:true,tint:.6,scale:.05,key:'st grass'}));yard.receiveShadow=false;
 front.traverse(o=>{if(o.isMesh&&o.material.name==='slab'){const m=wetSlab.clone();m.onBeforeCompile=wetSlab.onBeforeCompile;m.customProgramCacheKey=wetSlab.customProgramCacheKey;m.lightMap=streetL;m.lightMapIntensity=Math.PI;o.material=m;o.castShadow=false;hidden.push(o);o.onBeforeRender=(r,s,c)=>water.draw(r,s,c)}});
 for(const o of [tar,far]){hidden.push(o);o.onBeforeRender=(r,s,c)=>water.draw(r,s,c)}hidden.push(yard);
 // The sun and what stands in its way.
 const sun=new T.DirectionalLight(0xffb469,0);sun.castShadow=true;const c=sun.shadow.camera;c.left=-29;c.right=29;c.bottom=-9;c.top=19;c.near=5;c.far=170;sun.shadow.mapSize.set(ctx.small?2048:4096,ctx.small?1024:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.065;sun.shadow.radius=2.2;sc.add(sun,sun.target);
 const ghost=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}),shade=K.shade.clone(true);shade.traverse(o=>{if(o.isMesh){o.material=ghost;o.castShadow=true;o.frustumCulled=false}});sc.add(shade);hidden.push(shade);
 // Light you can see in the damp air, only where the sun gets in.
 const shaft=(node,at,gain)=>{const m=new T.ShaderMaterial({uniforms:{k:{value:0},clock:room.clock,grime:room.grime,at:{value:new T.Vector3(...at)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`uniform float k,clock;uniform sampler2D grime;uniform vec3 at;varying vec3 w,n;void main(){vec3 v=normalize(cameraPosition-w);float d=dot(w-at,vec3(-.330,.259,.908)),soft=pow(abs(dot(normalize(n),v)),1.6),dust=texture2D(grime,vec2(w.x+w.z*.4,w.y*1.4)*.22+vec2(clock*.006,-clock*.004)).r*.7+texture2D(grime,vec2(w.x-w.z,w.y)*.9-clock*.01).g*.5;float a=k*${gain.toFixed(3)}*soft*dust*smoothstep(9.,1.,d)*(1.-smoothstep(-.4,2.6,w.z));gl_FragColor=vec4(vec3(1.,.72,.44)*a,1.);}`});const o=K[node].clone(true);o.traverse(q=>{if(q.isMesh){q.material=m;q.castShadow=q.receiveShadow=false;q.renderOrder=6}});sc.add(o);hidden.push(o);return {mesh:o,set k(v){m.uniforms.k.value=v;o.visible=v>.002}}};
 const shafts={software:shaft('shaftA',[2.85,1.62,-4.1],1.5),cells:shaft('shaftB',[25.4,0,-5.4],.5)};
 // Outside, the same three beams come down through the cloud. Each is a slanted box,
 // so how far a line of sight runs through it is simple to work out.
 const beam=(c,w,h,gain,soft)=>{const L=150,S=SUN.clone().normalize(),at=(u,v,d)=>[c[0]+u*w/2+S.x*d,c[1]+v*h/2+S.y*d,.12+S.z*d],pos=[],ix=[];for(const d of [0,L])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(...at(u,v,d));for(const [a,b,e,f] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]])ix.push(a,b,e,a,e,f);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);
  const m=new T.ShaderMaterial({uniforms:{k:{value:0},clock:room.clock,grime:room.grime,c:{value:new T.Vector3(c[0],c[1],.12)},e:{value:new T.Vector3(w/2,h/2,L)},S:{value:S}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`uniform float k,clock;uniform sampler2D grime;uniform vec3 c,e,S;varying vec3 w;
   vec3 slant(vec3 p){float s=p.z/S.z;return vec3(p.x-s*S.x,p.y-s*S.y,s);}
   void main(){if(!gl_FrontFacing)discard;vec3 o=slant(cameraPosition-c),d=slant(normalize(w-cameraPosition));d+=step(abs(d),vec3(1e-5))*1e-5;vec3 a=(vec3(-e.xy,0.)-o)/d,b=(e-o)/d,lo=min(a,b),hi=max(a,b);float t0=max(max(max(lo.x,lo.y),lo.z),0.),t1=min(min(hi.x,hi.y),hi.z);if(t1<=t0)discard;float sum=0.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for(int i=0;i<5;i++){vec3 q=o+d*mix(t0,t1,(float(i)+j)/5.);vec2 edge=smoothstep(vec2(0.),vec2(${soft.toFixed(3)}),e.xy-abs(q.xy));float fine=texture2D(grime,vec2(q.x*.11+q.y*.05,q.y*.13)+clock*.0016).r;sum+=edge.x*edge.y*(.35+1.3*fine)*smoothstep(e.z*.75,e.z*.1,q.z)*smoothstep(0.,1.2,q.z);}
    float hgt=sum/5.*(1.-exp(-(t1-t0)*${gain.toFixed(4)}));gl_FragColor=vec4(vec3(1.,.70,.40)*k*hgt,1.);}`});
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=7;sc.add(o);return m.uniforms.k};
  // The baked light behind the plant's side-door glass is black, so the glass gets its own dark pane.
 for(const [w,h,z,color,rough] of [[.36,.56,.052,0x15181b,.6],[.29,.49,.06,0x0c1216,.07]]){const o=new T.Mesh(new T.BoxGeometry(w,h,.02),new T.MeshStandardMaterial({color,roughness:rough}));o.position.set(30.05,1.65,z);sc.add(o)}
 const beams={software:beam([1.36,2.82],1.3,.95,.34,.2),cells:beam([23,2.95],10.6,4.4,.06,.9),hall:beam([56,4.2],28.4,8.6,.03,2.2)};
 // Shutters.
 const leaves={};for(const [k,n] of [['software','leafA'],['cells','leafB'],['hall','leafC']]){const o=copy(n),p=places[k];o.position.set(p.door[0],0,p.leaf);o.traverse(q=>{if(q.isMesh)q.material.side=T.DoubleSide});sc.add(o);leaves[k]={mesh:o,open:0,want:0,speed:0,height:p.door[2]-.12}}
 // What we would own, and what stands about.
 const dim=root=>{root.traverse(o=>{if(!o.isMesh)return;const one=m=>{const q=m.clone();q.onBeforeCompile=m.onBeforeCompile;q.customProgramCacheKey=m.customProgramCacheKey;q.envMapIntensity=.3;return q};o.material=Array.isArray(o.material)?o.material.map(one):one(o.material)});return root};
 const pc=dim(copy('computer'));pc.position.set(2.85,1.62,-4.1);sc.add(pc);
 const ours=cell.scene.clone(true);dressAll(ours);dim(ours);ours.position.set(25.4,0,-5.4);sc.add(ours);
 // Everything that never moves is melted into one mesh for each material.
 const still=[],keep=o=>{still.push(o);return o},put=(n,x,z,turn=0,y=0)=>{const o=copy(n);o.position.set(x,y,z);o.rotation.y=turn;return keep(o)};
 const settle=()=>{const by=new Map();for(const root of still){root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,n=g.attributes.position.count,pos=new Float32Array(n*3),nor=new Float32Array(n*3),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld),v=new T.Vector3();for(let i=0;i<n;i++){v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld).toArray(pos,i*3);v.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize().toArray(nor,i*3)}const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,3));G.setIndex(g.index?Array.from(g.index.array):[...Array(n).keys()]);(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(G)})}
  for(const [m,list] of by){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;sc.add(o)}still.length=0};
 put('skip',-4.3,2.4,.05);put('truck',12.1,3.5);for(const x of [-9.4,9.3,39.6,70.8])put('pole',x,7.25);for(const x of [-14,32.4,66])put('lampost',x,7.35);
 // Wires between the poles, with a little sag.
 {const xs=[-9.4,9.3,39.6,70.8],v=[];for(let i=0;i<3;i++)for(const o of [-.75,-.25,.25,.75])for(let k=0;k<24;k++)for(const e of [k,k+1]){const t=e/24,L=xs[i+1]-xs[i];v.push(lerp(xs[i],xs[i+1],t)+o*.0,7.3-(1-Math.pow(2*t-1,2))*L*.022,7.35+o*.9)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));sc.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x14171a})))}
 // Bright chips in the skip outside the machine shop.
 {const g=new T.BufferGeometry(),n=2600,v=[],nn=[];for(let i=0;i<n;i++){const x=(chance(i,1)-.5)*3.3,z=(chance(i,2)-.5)*1.4,y=.98+.3*(1-Math.pow(Math.abs(x)/1.7,2))*(1-Math.pow(Math.abs(z)/.8,2))-chance(i,3)*.08,a=chance(i,4)*6.28,b=chance(i,5)*2-1,s=.018+chance(i,6)*.035;const u=[Math.cos(a)*s,b*s*.8,Math.sin(a)*s],w=[-Math.sin(a)*s*.45,chance(i,7)*s*.5,Math.cos(a)*s*.45];v.push(x-u[0],y-u[1],z-u[2],x+w[0],y+w[1],z+w[2],x+u[0],y+u[1],z+u[2],x-w[0],y-w[1]+.01,z-w[2],x-u[0],y-u[1],z-u[2],x+u[0],y+u[1],z+u[2])}g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xd3d7da,metalness:1,roughness:.28,side:T.DoubleSide}));m.position.set(-4.3,0,2.4);m.rotation.y=.05;sc.add(m)}
 // Words that belong to the buildings.
 const worn=(g,w,h,n=900,k=0)=>{g.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){g.globalAlpha=chance(i,k+4)*.5;const r=1+chance(i,k+3)**4*16;g.beginPath();g.ellipse(chance(i,k+1)*w,chance(i,k+2)*h,r*2,r,chance(i,k+5)*3,0,7);g.fill()}g.globalCompositeOperation='source-over';g.globalAlpha=1};
 const old=flat(canvas(1400,240,(g,w,h)=>{g.fillStyle='#efe6d2';g.font='800 150px Manrope,Arial';g.textAlign='center';g.letterSpacing='14px';g.fillText('MACHINE SHOP',w/2,175);worn(g,w,h,2600)}),3.9,.67,{transparent:true,opacity:.72,depthWrite:false});old.position.set(0,7.02,.012);sc.add(old);
 const goods=flat(canvas(900,120,(g,w)=>{g.fillStyle='#e8ebea';g.font='700 92px Manrope,Arial';g.textAlign='center';g.letterSpacing='22px';g.fillText('GOODS IN',w/2,94)}),2.6,.35,{transparent:true,depthWrite:false});goods.position.set(23,5.32,.09);sc.add(goods);
 const let_=flat(canvas(800,520,(g,w,h)=>{g.fillStyle='#e9e6dc';g.fillRect(0,0,w,h);g.strokeStyle='#26343f';g.lineWidth=14;g.strokeRect(22,22,w-44,h-44);g.fillStyle='#26343f';g.textAlign='center';g.font='800 210px Manrope,Arial';g.fillText('TO LET',w/2,265);g.font='600 74px Manrope,Arial';g.fillText('One hall, 670 square metres',w/2,400,w-90);g.fillStyle='#0002';for(let i=0;i<60;i++)g.fillRect(chance(i,1)*w,chance(i,2)*h*.4,2,chance(i,3)*h*.6)}),1.7,1.1);let_.position.set(50.65,3.55,.04);sc.add(let_);const back=new T.Mesh(new T.BoxGeometry(1.76,1.16,.05),surface('timber'));back.position.set(50.65,3.55,.012);back.castShadow=true;sc.add(back);
 for(const [i,k] of ['software','cells','hall'].entries()){const p=places[k],m=flat(canvas(160,160,g=>{g.fillStyle='#1d3f63';g.fillRect(0,0,160,160);g.strokeStyle='#e8ebea';g.lineWidth=7;g.strokeRect(12,12,136,136);g.fillStyle='#f0f2f1';g.font='800 118px Manrope,Arial';g.textAlign='center';g.fillText(i+1,80,122)}),.2,.2,{roughness:.2});m.position.set(p.number[0],p.number[1]+.08,p.bell[2]+.01);sc.add(m)}
 const V={scene:sc,K,own,copy,put,keep,settle,flat,canvas,wrap,chance,chalk,sun,shafts,leaves,water,hills,hidden,ours,pc,panes,part:part.parts.mount,light:0,haze:.5,beam:{},
  // The shadow picture follows the van, in whole steps so that edges do not crawl.
  aim(x){const s=2;const X=Math.round(x/s)*s;if(V.aimed===X)return;V.aimed=X;sun.target.position.set(X,0,2);sun.position.copy(sun.target.position).addScaledVector(SUN,110);sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true},
  update(dt,clock){water.frame++;hills.hub.rotation.z-=dt*1.25;for(const h of hills.more)h.rotation.z-=dt*1.19;sun.intensity=15*V.light;for(const k in leaves){const l=leaves[k];if(Math.abs(l.want-l.open)>.0005||Math.abs(l.speed)>.001){l.speed+=((l.want-l.open)*7-l.speed*4.2)*dt;l.speed=clamp(l.speed,-.75,.75);l.open=clamp(l.open+l.speed*dt,0,1.02);l.mesh.position.y=l.open*l.height;sun.shadow.needsUpdate=true}}
   shafts.software.k=V.light*ease((leaves.software.open-.3)*1.6);shafts.cells.k=V.light*ease((leaves.cells.open-.2)*1.4);for(const k in beams)beams[k].value=V.light*V.haze*(V.beam[k]??1)},
  dispose(){water.rt.dispose()}};
 sun.shadow.autoUpdate=false;V.aim(0);return V
}
