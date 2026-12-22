import * as T from 'three';
import {surface,dressAll,dress,room} from '../engine/surfaces.js';
import {model,json,light,around} from '../engine/load.js';
import {makeStock,makeRun,tools,blank} from '../sim/carve.js';
// The inside of the mill, shared by Hold it, Cut it and Check it. One unit is ten
// centimetres. The metal is really removed: the same path a machine would run
// takes cells off a height map of the block.
export const MM=.01;
export async function makeInside(ctx){
 const [inside,kit,ops,lm,env]=await Promise.all([model('inside.glb'),model('tools.glb'),json('path.json'),light('inside-light.webp'),around(ctx.rend,'inside.hdr')]);
 const sc=new T.Scene();sc.environment=env.env;sc.environmentIntensity=1.25;sc.background=new T.Color(0x050607);
 // A copy, so two scenes can each have their own room.
 const box=inside.scene.clone(true),parts={};box.scale.setScalar(10);dressAll(box);sc.add(box);box.traverse(o=>{if(o.name)parts[o.name]=o});
 box.traverse(o=>{if(!o.isMesh)return;const base=o.geometry.attributes.uv1;if(base){o.material=o.material.clone();const src=surface(o.material.name);o.material.onBeforeCompile=src.onBeforeCompile;o.material.customProgramCacheKey=src.customProgramCacheKey;o.material.lightMap=lm;o.material.lightMapIntensity=1.35}
  if(/lamp|day/.test(o.material.name))o.castShadow=false});
 // The lamp that throws the shadows. Its bounce is already in the bake.
 const key=new T.SpotLight(0xf4f8ff,215,0,.42,.7,2);key.position.set(-5,7.2,.9);key.target.position.set(0,0,0);key.castShadow=true;key.shadow.mapSize.setScalar(ctx.small?1024:2048);key.shadow.camera.near=4;key.shadow.camera.far=16;key.shadow.bias=-.0006;key.shadow.normalBias=.004;key.shadow.radius=5;sc.add(key,key.target);
 const warm=new T.DirectionalLight(0xffcfa4,.42);warm.position.set(8,1.6,2.5);sc.add(warm);
 // A light bar high on the back wall. It rakes the flats and shows every swirl.
 const rake=new T.SpotLight(0xdcebff,90,0,.5,.8,2);rake.position.set(1.8,3.1,-4.3);rake.target.position.set(0,.1,0);sc.add(rake,rake.target);
 // Stock --------------------------------------------------------------------
 const S=makeStock(ctx.small?.3:.2),{nx,ny}=S;
 const cells=new T.DataTexture(S.cell,nx,ny,T.RGBAFormat,T.FloatType),marks=new T.DataTexture(S.mark,nx,ny,T.RGBAFormat,T.UnsignedByteType);
 for(const t of [cells,marks]){t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true}marks.magFilter=marks.minFilter=T.LinearFilter;
 const g=new T.BufferGeometry(),count=nx*ny+2*(nx+ny)*2,pos=new Uint16Array(count*4),idx=[];let q=0;const put=(i,j,s)=>{pos.set([i,j,s,0],q*4);return q++};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)put(i,j,0);
 const index=new Uint32Array(((nx-1)*(ny-1)*1.25+4*(nx-1)+4*(ny-1))*6+6|0);let w=0;const tri=(a,b,c)=>{index[w++]=a;index[w++]=b;index[w++]=c};
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;if((i+j)&1){tri(a,b,d);tri(a,d,c)}else{tri(a,b,c);tri(b,d,c)}}
 const skirt=(list,flip)=>{let prev=null;for(const [i,j] of list){const u=put(i,j,1),v=put(i,j,2);if(prev){const [a,b]=prev;if(flip){tri(a,b,u);tri(u,b,v)}else{tri(a,u,b);tri(u,v,b)}}prev=[u,v]}};
 const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));skirt(row(nx,i=>[i,0]),true);skirt(row(nx,i=>[i,ny-1]),false);skirt(row(ny,j=>[0,j]),false);skirt(row(ny,j=>[nx-1,j]),true);
 // The shadow is drawn from every second point: a quarter of the triangles, and nobody can tell.
 const whole=w,top=(nx-1)*(ny-1)*6;for(let j=0;j<ny-2;j+=2)for(let i=0;i<nx-2;i+=2){const a=j*nx+i,b=a+2,c=a+2*nx,d=c+2;tri(a,b,d);tri(a,d,c)}for(let k=top;k<whole;k++)index[w++]=index[k];
 g.setAttribute('grid',new T.BufferAttribute(pos.subarray(0,q*4),4,false));g.setAttribute('position',new T.BufferAttribute(new Float32Array(q*3),3));g.setIndex(new T.BufferAttribute(index.subarray(0,w),1));g.setDrawRange(0,whole);
 const uni={cells:{value:cells},marked:{value:marks},cellSize:{value:S.pitch},span:{value:new T.Vector2(nx,ny)}};
 const vertexHead='attribute vec4 grid;uniform highp sampler2D cells;uniform float cellSize;varying float vPhase;varying vec2 vGrid;varying float vSkirt;';
 const vertex=`vec4 c=texelFetch(cells,ivec2(grid.xy),0);float hh=grid.z>1.5?${blank.bottom.toFixed(1)}:c.x;
  vec3 transformed=vec3(grid.x*cellSize-${blank.x.toFixed(1)}+(grid.z>.5?0.:c.y),hh,-(grid.y*cellSize-${blank.y.toFixed(1)}+(grid.z>.5?0.:c.z)));vPhase=c.w;vGrid=grid.xy;vSkirt=grid.z;`;
 const metal=new T.MeshStandardMaterial({color:0xced1d3,metalness:1,roughness:.23,flatShading:true});
 dress(metal,{wear:.18,tint:.05,scale:.012,key:'stock',uniforms:uni,vertexHead,vertex,flatOwn:true,fragmentHead:'uniform sampler2D marked;uniform highp sampler2D cells;uniform vec2 span;varying float vPhase;varying vec2 vGrid;varying float vSkirt;',
  fragment:`{vec4 mk=texture2D(marked,(vGrid+.5)/span);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float flatness=smoothstep(.9,.99,dot(normal,up)),steep=1.-smoothstep(.25,.6,dot(normal,up));
   // Round walls: the way each cell faces, averaged over its neighbours.
   if(steep>0.&&vSkirt<.01){vec2 a=vec2(0.),gr=vec2(0.);for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 b=texture2D(marked,(vGrid+.5+vec2(float(i),float(j))*1.4)/span).ba*255.-128.;vec3 w=(viewMatrix*vec4(b.x,0.,-b.y,0.)).xyz;if(dot(w,normal)>0.)a+=b;ivec2 at=clamp(ivec2(vGrid)+ivec2(i,j)*2,ivec2(0),ivec2(span)-1);gr-=vec2(float(i),float(j))*texelFetch(cells,at,0).x;}
    if(dot(a,a)<=400.)a=dot(gr,gr)>1.?gr*50.:vec2(0.);
    if(dot(a,a)>400.)normal=normalize(mix(normal,normalize((viewMatrix*vec4(a.x,0.,-a.y,0.)).xyz),steep));}
   float rr=roughnessFactor;if(flatness>.01){vec3 b=ripple(normal,vPhase,.00005+mk.r*.00016,rr,faceDirection);normal=normalize(mix(normal,b,flatness*step(.7,mk.g+step(mk.g,.2))));}
   else{float side=vOwn.y/.42;normal=ripple(normal,side,.000006,rr,faceDirection);}
   // Metal nobody has touched yet is dull and grey from the saw and the mill.
   float raw=1.-smoothstep(0.,.4,mk.g);rr=mix(rr,.52+.1*g1.r,raw);diffuseColor.rgb*=mix(1.,.62,raw);roughnessFactor=rr;}`});
 const stock=new T.Mesh(g,metal);stock.scale.setScalar(MM);stock.frustumCulled=false;stock.castShadow=stock.receiveShadow=true;sc.add(stock);
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});depth.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vertexHead).replace('#include <begin_vertex>',vertex)};stock.customDepthMaterial=depth;stock.onBeforeShadow=()=>g.setDrawRange(whole,w-whole);stock.onAfterShadow=()=>g.setDrawRange(0,whole);
 const foot=new T.Mesh(new T.BoxGeometry(blank.x*2*MM,.001,blank.y*2*MM),surface('alu'));foot.position.y=blank.bottom*MM;sc.add(foot);
 // Send only the rows the cutter touched.
 const gl=ctx.rend.getContext();
 function upload(){
  const d=S.dirty;if(d.x1<d.x0||d.y1<d.y0)return;
  for(const [tex,arr,type] of [[cells,S.cell,gl.FLOAT],[marks,S.mark,gl.UNSIGNED_BYTE]]){const p=ctx.rend.properties.get(tex);if(!p.__webglTexture){tex.needsUpdate=true;continue}
   ctx.rend.state.activeTexture(gl.TEXTURE0);ctx.rend.state.bindTexture(gl.TEXTURE_2D,p.__webglTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,nx);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,d.x0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,d.y0);
   gl.texSubImage2D(gl.TEXTURE_2D,0,d.x0,d.y0,d.x1-d.x0+1,d.y1-d.y0+1,gl.RGBA,type,arr);
   gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)}
  S.clean()
 }
 // Spindle ------------------------------------------------------------------
 const head=new T.Group(),spin=new T.Group();sc.add(head);head.add(spin);dressAll(kit.scene);
 const P=kit.parts,own=n=>{const o=P[n].clone(true);o.position.set(0,0,0);o.scale.setScalar(10);return o};
 const spindle=own('spindle');head.add(spindle);const holder=own('holder');spin.add(holder);
 const bits={face:own('facemill'),rough:own('mill10'),fine:own('mill4'),drill8:own('drill')};bits.corner=bits.rough;bits.drill5=bits.groove=bits.chamfer=bits.fine;for(const b of new Set(Object.values(bits)))spin.add(b);
 // Chips ---------------------------------------------------------------------
 const N=ctx.small?260:900,curl=(()=>{const v=[],ix=[],n=10;for(let i=0;i<n;i++){const a=i/(n-1)*4.2,r=1-.045*i,c=Math.cos(a)*r,s=Math.sin(a)*r;for(const e of [-1,1])v.push(c,e*.85+i*.07,s)}for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+3,a,a+3,a+2)}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(v,3));o.setIndex(ix);o.computeVertexNormals();return o})();
 const chips=new T.InstancedMesh(curl,surface('swarf'),N);chips.frustumCulled=false;chips.castShadow=true;sc.add(chips);const fly=Array.from({length:N},()=>({on:0,p:new T.Vector3(0,-9,0),v:new T.Vector3(),r:new T.Euler(),w:new T.Vector3(),s:1}));let nextChip=0,owed=0;const dummy=new T.Object3D(),zero=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<N;i++)chips.setMatrixAt(i,zero);
 const floorAt=p=>{const x=p.x/MM,y=-p.z/MM;if(Math.abs(x)<blank.x&&Math.abs(y)<blank.y)return S.height(x,y)*MM;const r=Math.hypot(p.x,p.z);if(Math.abs(p.x)<.5&&Math.abs(p.z)<.98)return -.115;return r<.88?-.7:r<1.5?-1.02:r<1.7?-1.3:-4.5+Math.max(0,(Math.abs(p.x)-3.4))*.78};
 function throwChip(at,ux,uy,hot){const c=fly[nextChip=(nextChip+1)%N];c.on=1;c.p.set((at[0]+hot*ux)*MM,(at[2]+Math.random()*3)*MM,-(at[1]+hot*uy)*MM);const a=Math.atan2(uy,ux)+(Math.random()-.5)*1.7-1.1,s=1.5+Math.random()*4.5;c.v.set(Math.cos(a)*s,.7+Math.random()*3.2,-Math.sin(a)*s);c.r.set(Math.random()*6,Math.random()*6,Math.random()*6);c.w.set(Math.random()*30-15,Math.random()*30-15,Math.random()*30-15);c.s=(.8+Math.random()*1.5)*MM}
 // The run -------------------------------------------------------------------
 const run=makeRun(ops);let i=0,time=0,tip=[-90,0,34],opNow=-1;const R={speed:1,wave:0,playing:true,clear:0};
 function advance(sec){
  // Never carve more than a few hundred strokes in one frame.
  time+=sec;let guard=0;
  while(i<run.moves.length&&guard++<900){const m=run.moves[i],end=m.t+m.dur,a=Math.max(0,(m.done||0)),b=Math.min(1,(time-m.t)/m.dur);if(b<=a)break;
   const o=ops[m.op],p=k=>m.a[k]+(m.b[k]-m.a[k])*a,e=k=>m.a[k]+(m.b[k]-m.a[k])*b;
   if(m.cut){const gone=S.sweep(o.tool,p(0),p(1),e(0),e(1),e(2),(m.run||0)+m.L*a,{feed:o.tool==='face'?.7:.5,wave:R.wave});owed+=gone/ (ctx.small?90:36);if(gone>0){const L=Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1])||1,ux=(m.b[0]-m.a[0])/L,uy=(m.b[1]-m.a[1])/L;let n=0;while(owed>1&&n++<7){owed--;throwChip([e(0),e(1),e(2)],ux,uy,tools[o.tool].r)}owed=Math.min(owed,4)}}
   tip=[e(0),e(1),e(2)];opNow=m.op;if(b<1){m.done=b;break}m.done=1;i++;if(time<end)break}
  if(guard>=900)time=Math.min(time,run.moves[Math.min(i,run.moves.length-1)].t)
 }
 function restart(){i=0;time=0;for(const m of run.moves)m.done=0;S.reset();opNow=-1;tip=[-90,0,34]}
 function jump(t){restart();while(i<run.moves.length&&run.moves[i].t<t){const m=run.moves[i],o=ops[m.op];if(m.cut)S.sweep(o.tool,m.a[0],m.a[1],m.b[0],m.b[1],m.b[2],m.run||0,{feed:o.tool==='face'?.7:.5});tip=m.b;opNow=m.op;m.done=1;i++}time=t}
 let show='';
 function pose(dt){
  head.position.set(tip[0]*MM,tip[2]*MM,-tip[1]*MM);const tool=opNow<0?'face':ops[opNow].tool;
  if(tool!==show){show=tool;const b=bits[tool];for(const o of new Set(Object.values(bits)))o.visible=o===b;const wide=b===bits.fine;holder.position.y=wide?-.1:tool==='face'?.1:0;spindle.position.y=holder.position.y;b.scale.setScalar(tool==='drill5'?6:tool==='groove'?3.5:tool==='chamfer'?7.5:10)}
  spin.rotation.y-=dt*(R.playing?37:0)
 }
 function chipsOn(dt){let moved=false;for(let n=0;n<N;n++){const c=fly[n];if(!c.on)continue;moved=true;c.v.y-=22*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;const f=floorAt(c.p);if(c.p.y<f+c.s*.6){if(c.p.y<f-.12)c.p.addScaledVector(c.v,-dt*1.2),c.v.x*=-.3,c.v.z*=-.3;else{c.p.y=f+c.s*.6;if(Math.abs(c.v.y)<.9){c.on=0}else c.v.y*=-.32;c.v.x*=.5;c.v.z*=.5;c.w.multiplyScalar(.4);
    // The air jet keeps the surface being cut clear.
    const r=Math.hypot(c.p.x,c.p.z);if(r<R.clear){c.on=1;const k=(2+Math.random()*2.5)/(r||1);c.v.set(c.p.x*k,1.2+Math.random()*1.4,c.p.z*k)}}}
   dummy.position.copy(c.p);dummy.rotation.copy(c.r);dummy.scale.setScalar(c.s);dummy.updateMatrix();chips.setMatrixAt(n,dummy.matrix)}if(moved)chips.instanceMatrix.needsUpdate=true}
 // The lamp FORGE thinks with. It points at whatever is being looked at.
 const lamp=new T.SpotLight(0xffc98f,0,0,.17,.55,2);lamp.position.set(3.6,3.4,3.2);sc.add(lamp,lamp.target);const lampTo=new T.Vector3(),L={on:0,at:lampTo,power:150};
 return {scene:sc,box,parts,kit,S,stock,metal,foot,run,ops,R,L,key,warm,rake,head,spin,spindle,holder,bits,chips,throwChip,advance,restart,jump,pose,chipsOn,upload,
  get time(){return time},get tip(){return tip},set tip(v){tip=v},get opNow(){return opNow},set opNow(v){opNow=v;show=''},get at(){return i},
  // Play up to the start of operation n, at whatever speed, and stop there.
  before(n){const k=run.moves.findIndex(m=>m.op===n);return k<0?run.total:run.moves[k].t},
  enter(){room.boxed.value=1;room.boxLo.value.set(-6.2,-5,-4.6);room.boxHi.value.set(6.2,8.2,5.6);room.probe.value.set(0,.5,0)},
  update(dt){lamp.intensity+=((L.on?L.power:0)-lamp.intensity)*Math.min(1,dt*4);lamp.target.position.lerp(lampTo,Math.min(1,dt*3))}}
}
