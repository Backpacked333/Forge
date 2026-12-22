import * as T from 'three';
import {json,model} from '../engine/load.js';
import {mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {fixtures,sledge,millX,millZ,railZ} from './cells-unit.js';
import {split,gather} from './copy-split.js';
import {byKey,gone,goneGLSL,pack} from '../sim/copy.js';
// The FORGE cell in pieces. The outside is the original machines, taken apart shape by
// shape. The inside of each mill is modelled right through (models/copy_hero.py): castings,
// rails, ball screws, spindle, drives. Every piece has a number, and a small table on the
// graphics card says how far each has travelled, so all of it moves in a few draws.
//  open   0 built .. 1 all apart (the first cell only)    tint   how strongly each kind wears its colour
// Its copies are made of the same pieces with the corners thinned out, and each has its own state:
//  born   0 not made .. 1 there     crate  1 in the crate .. 0 at home (bought pieces)     wake   0 dark .. 1 running
const WIDE=1024,V=(...a)=>new T.Vector3(...a),{clamp}=T.MathUtils;
// The original mills are bigger than the small ones in the estimate, and the crate with them.
export const CRATE=[5.6,2.5,2.7],CRATEZ=6.1;
export const kindOf=k=>k==='screw'?2:'ABC'.indexOf(byKey[k].who);
const pale=new T.Color(0xe6edf0);

// What is this shape? Told from where it sits on the machine and what it looks like.
function millKey(s){
 const {x,y,z}=s.mid,ax=Math.abs(x),h=s.half,l=s.color.getHSL({}).l,dims=[h.x,h.y,h.z].sort((a,b)=>a-b);
 if(s.clear)return 'glass';if(s.glow)return 'glass';
 if(s.size<.026&&dims[2]<.03)return 'screw';
 if(x>1.5&&z>1.27&&y>1&&y<2.3)return 'control';if(ax<2&&x>1.8&&y>2.38&&z>.6&&z<.9)return 'safety';
 if(y<.12)return 'bracket';if(y<.62&&h.x>1.5&&z<1)return 'cast';
 if(y>2.85&&ax>1.2&&z<-1&&Math.abs(h.x-h.z)<.06)return 'motor';if(y>2.8&&h.z>.8)return 'fluid';if(y>2.8&&dims[2]<.7&&ax>.4&&z<-1.5)return 'fluid';
 if(y>2.4||y>.9&&h.y>.6&&dims[2]>.6&&z<-1)return 'skin';if(dims[1]<.075&&dims[2]>.12)return 'bracket';if(dims[1]<.05)return 'bracket';
 return 'skin'
}
function armKey(s){
 const h=s.half,d=[h.x,h.y,h.z].sort((a,b)=>a-b),hx=s.color.getHexString(),tool=s.names.some(n=>/tool changer/.test(n));
 if(s.size<.032)return 'screw';if(tool)return d[2]<.1?'finger':'valve';
 if(hx==='e7edf1'||hx==='abb8c3')return s.size>.12?'arm':'plate';if(hx==='121920')return s.size>.3?'control':'drive';return s.size>.09?'drive':'plate'
}
function restKey(s){
 const {x,y,z}=s.mid,h=s.half,L=s.color.getHSL({}).l;
 if(s.clear)return 'glass';
 if(Math.abs(z-railZ)<.6&&y<.32&&x<6.7){if(h.x>5)return h.y>.05?'beam':'track';return h.y>.04?'plate':'skin'}
 if(x>6.6)return s.glow?'safety':y>1&&h.y<.15&&h.x>.05?'safety':h.y>.4||h.z>.4?'fence':'clip';
 if(x>5)return h.x>.6&&!s.glow?'skin':'control';if(x>1.6)return y>1.45||h.y<.05?'fluid':'air';
 if(x<-4)return y>1.5&&h.x<.2?'camera':s.glow?'control':y>.85&&h.x<.25?'holder':'granite';
 return h.y>.3?'fence':h.y<.05&&h.x>.6&&y>.7?'plate':h.y<.06&&(h.x<.04||h.z<.04)?'clip':'fence'
}
const outward=s=>{ // how a piece of the enclosure leaves, in metres
 const {x,y,z}=s.mid,ax=Math.abs(x);
 if(y>2.42)return [V(x*.26,.85+(y-2.45)*1.25,(z+.4)*.28),.02+.1*(3.2-y)];
 if(z>.95)return [V(x*.34,(y-.9)*.38,1.15+(z-1)*2.2),.12+.12*clamp(1.6-z,0,1)];
 if(z<-1.75)return [V(x*.1,.35,-1.2-(-1.8-z)*1.6),.3];
 if(ax>1.75)return [V(Math.sign(x)*(.55+(ax-1.7)*1.3),(y-.9)*.3,(z+.4)*.35),.18+.1*(2.3-ax)];
 return [V(x*.45,Math.max(0,(y-.4)*.4),(z+.4)*.45),.3]};

export const MOST=8;
export async function makeCloud(ctx,pose){
 const [hero,...files]=await Promise.all([json('copy-hero.json'),model('copy-hero-core-low.glb'),model('copy-hero-skin.glb'),...(ctx.small?[]:[model('copy-hero-core.glb')])]),root=new T.Group(),all=[],per=[[],[],[],[]];
 // One solid geometry per unit, with colour, metal, roughness, glow and piece number at each point.
 const heap=()=>({n:0,list:[]}),put=(b,s,id)=>{b.n+=s.list.length;b.list.push([s,id])};
 const geo=b=>{const n=b.n,P=new Float32Array(n*3),Q=new Float32Array(n*3),C=new Float32Array(n*3),R=new Float32Array(n*3),U=new Float32Array(n*2),I=new Float32Array(n),g=new T.BufferGeometry();let k=0;
  for(const [s,id] of b.list){const m=s.mat,glow=s.glow?Math.max(1,m.color.r):0,metal=s.glow?0:m.metalness??0,rough=s.glow?1:m.roughness??1,c=s.color;for(const i of s.list){const j=k*3,a=i*3;P[j]=s.pos[a];P[j+1]=s.pos[a+1];P[j+2]=s.pos[a+2];Q[j]=s.nor[a];Q[j+1]=s.nor[a+1];Q[j+2]=s.nor[a+2];C[j]=c.r;C[j+1]=c.g;C[j+2]=c.b;R[j]=metal;R[j+1]=rough;R[j+2]=glow;if(s.uv){U[k*2]=s.uv.getX(i);U[k*2+1]=s.uv.getY(i)}I[k++]=id}}
  for(const [q,a,w] of [['position',P,3],['normal',Q,3],['color',C,3],['mr',R,3],['uv',U,2],['pid',I,1]])g.setAttribute(q,new T.BufferAttribute(a,w));return g};
 const units=[{sets:[0,1,2],body:heap(),extra:new Map()},{sets:[3],body:heap(),extra:new Map()}],layer=(u,m)=>{if(!u.extra.has(m))u.extra.set(m,heap());return u.extra.get(m)};
 const fill=(u,s,id)=>{for(const q of [s,...(s.with||[])]){if(q.mat.map||q.clear)put(layer(u,q.mat),q,id);else put(u.body,q,id)}};
 // The mill: the original outside, and in place of its inside the one that is modelled through.
 const inner=/A-axis|C-axis|Machining spindle|HSK/,cnc=machine('cnc');cnc.update?.(0,{phase:0,mode:'idle'});
 const mill=split(cnc.root,o=>{for(let a=o;a&&a!==cnc.root;a=a.parent)if(inner.test(a.name))return true;return false}),inside=s=>Math.abs(s.mid.x)<1.34&&s.mid.y>.6&&s.mid.y<2.42&&s.mid.z<1&&s.mid.z>-1.88;
 const shell=gather(mill.shapes.filter(s=>!inside(s)),mill.marks,s=>s.size<.026);
 shell.forEach((s,i)=>{fill(units[0],s,i);const [own,order]=outward(s);for(let k=0;k<3;k++)per[k].push({key:millKey(s),home:s.mid,half:s.half,own,order})});
 // Of the modelled mill only the inside is drawn. Its own sheet metal stays in the file.
 const kept=(k,i)=>i<103||k==='jaw'||k==='cutter'||(k==='bracket'||k==='fluid')&&i>271,base=shell.length,A=a=>V(a[0],a[2],-a[1]),coreAt=V(0,0,-.18),core=hero.pieces.map((p,i)=>({key:p[0],off:!kept(p[0],i),home:A(p.slice(1,4)).add(coreAt),half:V(p[4],p[6],p[5]),own:A(p.slice(7,10)).multiply(V(1.15,1.1,1.1)).add(V(0,.5,1)),order:.3+.6*p[10]}));
 for(let k=0;k<3;k++)per[k].push(...core);
 // The rest of the cell: robot, rail, gauge, trays, cabinet, air, gate.
 const arm=machine('arm');arm.update?.(0,{pose:pose.arm});const car=new T.Group();car.add(sledge(),arm.root);arm.root.position.y=pose.lift;car.position.set(pose.x,0,railZ);const a=split(car),aP=gather(a.shapes,a.marks,s=>s.size<.032&&s.size>.012),f=split(fixtures()),fP=gather(f.shapes,f.marks);
 const waist=V(pose.x,1.1,railZ);aP.forEach((s,i)=>{fill(units[1],s,i);const d=s.mid.clone().sub(waist);per[3].push({key:s.from.parent===car.children[0]||s.mid.y<.42?(s.half.x>.5?'plate':'track'):armKey(s),home:s.mid,half:s.half,arm:1,own:V(d.x*1.1,Math.max(0,d.y+.85)*.75,d.z*1.3+.5),order:.1+.7*clamp(1-s.mid.y/2.6,0,1)})});
 fP.forEach((s,i)=>{fill(units[1],s,aP.length+i);const {x,y,z}=s.mid,c=x>6.6?6.86:x>5?5.7:x>1.6?2.3:x<-4?-5:x<-1.2?-2.4:-.1,rail=Math.abs(z-railZ)<.6&&x<6.7;per[3].push({key:restKey(s),home:s.mid,half:s.half,rail,own:rail?V(x*.12,y*2.2,0):V((x-c)*.8,y*.7+.1,(z-2.86)*.9+.3),order:.15+.6*Math.abs(Math.sin(x*3.1+y*5.3))})});
 per.forEach((l,k)=>l.forEach((p,i)=>{if(p.off)return;const home=p.home.clone();if(k<3)home.add(V(millX[k],0,millZ));all.push({...p,k,i,kind:kindOf(p.key),home,grp:V(),go:.02,slot:V()})}));
 return finish()

 function finish(){
  // Mills make room for each other. What stands in front of them comes forward.
  for(const p of all){if(p.k<3)p.grp.set([-2.5,.5,3.6][p.k],.3,0);else p.grp.set(p.arm?-2.4:p.rail?0:p.home.x<1?-2.4:p.home.x<3.6?4.7:2.4,.3,p.rail?1.5:p.home.x>1&&p.home.x<3.6?.2:1.3);p.go=p.arm?1.02:.02}
  // The crate. Pieces travel a little smaller, and the long rails come in lengths that fit.
  const small=.85,bought=all.filter(p=>p.kind===2),L=CRATE[0]-.1,D=CRATE[2]-.1,box=pack(bought.map(p=>{const k=2*Math.min(small,2.55/p.half.length());return [p.half.x*k,p.half.y*k,p.half.z*k]}),[L,D],{cell:.08,tries:16}),squash=Math.min(1,(CRATE[1]-.16)/box.high);bought.forEach((p,j)=>p.slot.set(box.at[j][0]-L/2,box.at[j][1]*squash+.12,box.at[j][2]-D/2));
  const tab=new Float32Array(WIDE*16*4);for(const p of all){const w=(row,x,y,z,q)=>tab.set([x,y,z,q],((p.k*4+row)*WIDE+p.i)*4);p.fly=Math.min(1,.02+.5*p.slot.y/1.6+.42*Math.abs(Math.sin(p.i*12.9898+p.k*7.1)));
   w(0,...p.own.toArray(),p.order);w(1,...p.grp.toArray(),p.go);w(2,...(p.kind===2?p.slot:p.home).toArray(),p.kind+(p.kind===2?p.fly*.9:.05));w(3,...p.home.toArray(),p.half.length())}
  const map=new T.DataTexture(tab,WIDE,16,T.RGBAFormat,T.FloatType);map.needsUpdate=true;
  const uni={tab:{value:map},open:{value:0},spread:{value:0},tint:{value:V()},cA:{value:Array.from({length:MOST},(_,i)=>new T.Vector4(0,0,i?0:1,0))},cB:{value:Array.from({length:MOST},()=>new T.Vector4(0,0,1,1))},cC:{value:Array.from({length:MOST},()=>new T.Vector4(0,CRATEZ,1,0))},hold:{value:new T.Vector4(-1,0,0,0)},holdOff:{value:V()},power:{value:1},clock:{value:0},bob:{value:1},quiet:{value:0},small:{value:small},cMint:{value:new T.Color(mint)},cPale:{value:pale},cAmber:{value:new T.Color(amber)}};
  const head=`attribute float pid;attribute vec2 set;varying float vKind,vHeld,vFly,vWake,vFirst;uniform highp sampler2D tab;uniform float open,spread,clock,bob,small;uniform vec3 holdOff;uniform vec4 hold,cA[8],cB[8],cC[8];\n${goneGLSL}
  // Where point p of this piece is now. Its own way out first, then with its group.
  vec3 travel(vec3 p){int i=int(pid+.5),s=int(set.x+.5),n=int(set.y+.5);vec4 A=cA[n],B=cB[n],C=cC[n];float first=n==0?1.:0.;if(s<3){p.x+=s==0?${millX[0].toFixed(2)}:s==1?${millX[1].toFixed(2)}:${millX[2].toFixed(2)};p.z+=${millZ.toFixed(2)};}
   vec4 a=texelFetch(tab,ivec2(i,s*4),0),b=texelFetch(tab,ivec2(i,s*4+1),0),c=texelFetch(tab,ivec2(i,s*4+2),0),m=texelFetch(tab,ivec2(i,s*4+3),0);
   float kind=floor(c.w),seed=fract(m.x*7.13+m.y*3.7+m.z*5.1),out1=gone(open*first,a.w);vKind=kind;vFirst=first;vWake=B.z;vFly=0.;vec3 d=a.xyz*out1+b.xyz*gone(spread*first,fract(b.w)*.5);
   d.y+=bob*out1*sin(clock*.55+a.w*9.+m.x*.8)*.02;
   // The robot goes up and down its rail while the cell runs.
   if(b.w>1.)d.x+=C.w*(1.-smoothstep(0.,.12,open*first))*(.6+4.*sin(clock*.42+float(n)*2.1));
   if(kind>1.5){float t=clamp((A.w*1.45-fract(c.w))/.45,0.,1.);t=t*t*(3.-2.*t);d=mix(d,vec3(C.x,0.,C.y)+c.xyz-m.xyz,t);d.y+=sin(3.14159*t)*(1.4+1.3*seed);p=m.xyz+(p-m.xyz)*mix(1.,min(small,2.55/m.w),t);vFly=smoothstep(0.,.25,t);if(C.z<.5)return vec3(0.,-60.,0.);}
   else{float t=clamp((A.z*1.6-(a.w*.75+seed*.2))/.5,0.,1.);t=t*t*(3.-2.*t);if(t<.999){d=mix(vec3(B.x,0.,B.y),d,t);d.y+=sin(3.14159*t)*(2.+1.5*seed);p=m.xyz+(p-m.xyz)*smoothstep(0.,.3,t);vFly=1.-smoothstep(.8,1.,t);}}
   vHeld=first>.5&&hold.x>=0.&&abs(hold.x-float(i))<.5&&abs(hold.y-float(s))<.5?hold.z:0.;return p+d+vec3(A.x,0.,A.y)+(vHeld>.7?holdOff:vec3(0.));}`;
  const frag='varying float vKind,vHeld,vFly,vWake,vFirst;uniform vec3 tint,cMint,cPale,cAmber;uniform float power,quiet;',paint=(body)=>`{float ask=vFirst*max(max(tint.x,tint.y),tint.z),k=vFirst*(vKind<.5?tint.x:vKind<1.5?tint.y:tint.z);vec3 kc=vKind<.5?cMint:vKind<1.5?cPale:cAmber;k=max(max(k,vHeld),vFly);
   float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),far=1.-.5*quiet*vFirst*(1.-step(.7,vHeld));${body}}`;
  const patch=(m,body)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 mr;varying vec3 vMr;\n'+head).replace('#include <begin_vertex>','vec3 transformed=travel(position);vMr=mr;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMr;'+frag).replace('#include <opaque_fragment>',m.isMeshBasicMaterial?paint(body)+'\noutgoingLight=diffuseColor.rgb;\n#include <opaque_fragment>':'#include <opaque_fragment>').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(m.isMeshBasicMaterial?'':paint(body)))};m.customProgramCacheKey=()=>'copy'+m.type+body.length;return m};
  // In colour, a piece keeps its shading but wears its kind. The kinds not asked about step back.
  const wear='diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.72*ask),kc*(.5+.5*sqrt(l))*far,k);';
  const mat=patch(new T.MeshStandardMaterial({vertexColors:true}),`metalnessFactor=mix(vMr.x,.12,k);roughnessFactor=mix(vMr.y,.42,k);if(vMr.z>.5){totalEmissiveRadiance+=diffuseColor.rgb*vMr.z*power*vWake*(1.-k);diffuseColor.rgb*=.4;}diffuseColor.rgb*=mix(mix(.58,1.,vWake),1.,k);${wear}totalEmissiveRadiance+=kc*k*(.05+.35*vHeld);`);
  const deep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});deep.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+head).replace('#include <begin_vertex>','vec3 transformed=travel(position);')};
  const list=(sets,from=0,to=1)=>Array.from({length:to-from},(_,n)=>sets.map(k=>[k,n+from])).flat(),add=(g,m,l,shadow=true)=>{const o=new T.InstancedMesh(g,m,l.length),I=new T.Matrix4();l.forEach((_,i)=>o.setMatrixAt(i,I));g.setAttribute('set',new T.InstancedBufferAttribute(new Float32Array(l.flat()),2));o.frustumCulled=false;o.castShadow=o.receiveShadow=shadow;if(shadow)o.customDepthMaterial=deep;else o.userData.shadow=false;root.add(o);return o};
  // What the copies are drawn with: [mesh, instances for each cell, first cell in it].
  const parts={},copies=[],more=(g,sets,size)=>copies.push([add(thin(g,ctx.small?size*1.5:size),mat,list(sets,1,MOST)),sets.length,1]);
  units.forEach((u,i)=>{const g=geo(u.body);parts[i?'rest':'shell']=add(g,mat,list(u.sets));more(g,u.sets,COARSE[i]);for(const [m,b] of u.extra){const c=m.clone();c.name='';if(m.map)patch(c,'diffuseColor.rgb*=(1.-.8*ask)*mix(.58,1.,vWake);');else{c.opacity=.2;patch(c,'metalnessFactor=.3;roughnessFactor=.1;'+wear+'diffuseColor.a=mix(diffuseColor.a*(1.-.5*ask),.24,k);')}const o=add(geo(b),c,list(u.sets,0,MOST),false);o.renderOrder=2;copies.push([o,u.sets.length,0])}});
  // The inside: every face for the nearest mill, a light version for the others.
  const look=n=>TONE[n.split('.')[0]]||TONE.steel;
  // files: one or two models, melted into one. A triangle that spans two pieces is a leftover of the light version and goes.
  function ready(list){const P=[],Q=[],C=[],R=[],I=[],X=[],c=new T.Color(),q=V();
   for(const [file,name] of list){const src=file.parts[name],o=src.isMesh?src:src.children[0],g=o.geometry,u=g.attributes.uv,ao=g.attributes.uv1,ix=g.index.array,p=g.attributes.position,nr=g.attributes.normal,to=new Int32Array(p.count).fill(-1),idOf=i=>Math.floor(u.getX(i)*2048);src.updateWorldMatrix(true,true);const M=o.matrixWorld.clone();
    const point=i=>{if(to[i]>=0)return to[i];const t=look(hero.mats[Math.min(hero.mats.length-1,Math.floor((1-u.getY(i))*64))]),k=ao?.45+.55*ao.getX(i):1;q.fromBufferAttribute(p,i).applyMatrix4(M).add(coreAt);P.push(q.x,q.y,q.z);q.fromBufferAttribute(nr,i).transformDirection(M);Q.push(q.x,q.y,q.z);c.setHex(t[0]).multiplyScalar(k);C.push(c.r,c.g,c.b);R.push(t[1],t[2],t[3]||0);I.push(base+idOf(i));return to[i]=I.length-1};
    for(let i=0;i<ix.length;i+=3){const id=idOf(ix[i]);if(id!==idOf(ix[i+1])||id!==idOf(ix[i+2])||!kept(hero.pieces[id][0],id))continue;X.push(point(ix[i]),point(ix[i+1]),point(ix[i+2]))}}
   const g=new T.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',Q,3],['color',C,3],['mr',R,3],['pid',I,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(X);return g}
  const light=ready([[files[0],'core'],[files[1],'skin']]);parts.plain=add(light,mat,list([0,2,1]));more(light,[0,1,2],COARSE[2]);const inner=copies.at(-1)[0];inner.castShadow=false;inner.userData.shadow=false;if(files[2]){parts.fine=add(ready([[files[2],'core'],[files[1],'skin']]),mat,list([1]))}
  // The whole cell in one shape, for halls seen from far away.
  const far=size=>{const lots=[...[0,1,2].map(k=>[parts.shell.geometry,millX[k],millZ]),[parts.rest.geometry,0,0]],g=new T.BufferGeometry(),n=lots.reduce((a,[q])=>a+q.attributes.position.count,0);for(const [k,w] of [['position',3],['normal',3],['color',3],['mr',3]]){const v=new Float32Array(n*w);let at=0;for(const [q,x,z] of lots){const a=q.attributes[k].array;v.set(a,at);if(k==='position')for(let i=at;i<at+a.length;i+=3){v[i]+=x;v[i+2]+=z}at+=a.length}g.setAttribute(k,new T.BufferAttribute(v,w))}g.setAttribute('pid',new T.BufferAttribute(new Float32Array(n),1));const out=thin(g,size);out.deleteAttribute('pid');out.deleteAttribute('mr');return out};
  const show=n=>{for(const [o,k,from] of copies){o.count=k*(n-from);o.visible=o.count>0}};show(1);
  // The same sums on this side, for hands and for labels.
  const ease=t=>t*t*(3-2*t),inv=new T.Matrix4(),ray=new T.Ray(),b=new T.Box3(),hit=V(),c=V(),h=V();
  function where(a,out=V()){out.copy(a.own).multiplyScalar(gone(uni.open.value,a.order)).addScaledVector(a.grp,gone(uni.spread.value,a.go*.5));
   if(a.kind===2){const t=ease(clamp((uni.cA.value[0].w*1.45-a.fly*.9)/.45,0,1)),C=uni.cC.value[0];if(t>0){out.lerp(hit.set(C.x,0,C.y).add(a.slot).sub(a.home),t);out.y+=Math.sin(Math.PI*t)*1.6}}return out.add(a.home)}
  function pick(r){inv.copy(root.matrixWorld).invert();ray.copy(r).applyMatrix4(inv);let best=null,far=1e9;for(const a of all){where(a,c);h.copy(a.half).addScalar(.02);b.min.copy(c).sub(h);b.max.copy(c).add(h);if(ray.intersectBox(b,hit)){const d=hit.distanceTo(ray.origin)+a.half.length()*.8;if(d<far){far=d;best=a}}}return best}
  return {root,uni,all,parts,pick,where,box,show,far,
   // The fine inside is only for standing close, and from far away none of it shows.
   near(on,away){if(parts.fine)parts.fine.visible=on;parts.plain.count=on&&parts.fine?2:3;parts.plain.castShadow=on;parts.plain.visible=!away;if(away)inner.visible=false},hold(a,glow=1){uni.hold.value.set(a?a.i:-1,a?a.k:-1,glow,0)},dispose(){map.dispose();mat.dispose();deep.dispose()}}
 }
}
// Corners of one piece in the same small cube, facing the same way and in the same colour, are one corner.
function thin(g,size){
 const A=g.attributes,p=A.position.array,n=A.normal.array,c=A.color.array,id=A.pid.array,N=id.length,ix=g.index?.array,seen=new Map(),to=new Uint32Array(N),keep=[],q=(v,k)=>Math.round(v*k)+512;
 for(let i=0;i<N;i++){const a=i*3,k=((q(p[a],1/size)*1031+q(p[a+1],1/size))*1031+q(p[a+2],1/size))*4+(((Math.abs(n[a])>.7?1:Math.abs(n[a+1])>.7?2:Math.abs(n[a+2])>.7?3:0))),h=k*7+(c[a+1]>.35?1:0)+(c[a]>.35?2:0),key=h+'_'+id[i];let j=seen.get(key);if(j===undefined){seen.set(key,j=keep.length);keep.push(i)}to[i]=j}
 const out=[],M=ix?ix.length:N;for(let i=0;i<M;i+=3){const a=to[ix?ix[i]:i],b=to[ix?ix[i+1]:i+1],d=to[ix?ix[i+2]:i+2];if(a!==b&&b!==d&&a!==d)out.push(a,b,d)}
 const r=new T.BufferGeometry();for(const [k,a] of Object.entries(A)){if(a.isInstancedBufferAttribute||k==='uv')continue;const w=a.itemSize,v=new Float32Array(keep.length*w);keep.forEach((i,j)=>{for(let e=0;e<w;e++)v[j*w+e]=a.array[i*w+e]});r.setAttribute(k,new T.BufferAttribute(v,w))}
 r.setIndex(out);return r
}
// How far corners may move on a copy, in metres: mills, robot and floor, inside of the mill.
const COARSE=[.03,.045,.14];
// The materials of the modelled inside, in FORGE colours: [colour, metal, roughness, glow].
const TONE={alu:[0xc3d0d8,.7,.32],blue:[0x33505f,.3,.4],brass:[0xaebbc2,.8,.3],bright:[0xdfe8ec,.85,.2],carbide:[0x5a666e,.8,.25],cast:[0x7d8f9b,.35,.45],charcoal:[0x33434d,.3,.4],copper:[0xb0683a,.7,.35],dark:[0x26343d,.3,.42],glass:[0x2c4450,.2,.1],gold:[0xb9c4c9,.8,.25],ground:[0xc6d1d8,.85,.28],lamp:[0xe6f6ff,0,1,2.4],lampLow:[0xe6f6ff,0,1,1.3],machined:[0xd1dce3,.8,.26],oxide:[0x2b353c,.6,.4],paint:[0xe9efef,.3,.35],plastic:[0x2a3942,.1,.45],red:[0xb0412f,.1,.4],rubber:[0x182127,0,.7],screen:[0x0d2a2c,.1,.2],steel:[0xaab8c1,.75,.32],teal:[0x0fc7ab,.3,.35],white:[0xe9efef,.2,.4],yellow:[0xd9a04a,.1,.45]};
