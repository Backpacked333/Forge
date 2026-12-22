import * as T from 'three';
import {dress,room} from '../engine/surfaces.js';
import {model,json} from '../engine/load.js';
import {lit,toneOf} from './hallset.js';
import {makeStudio,inStudio} from './copy-studio.js';
import {byKey,why,gone,goneGLSL,span,pack} from '../sim/copy.js';
// The cell in pieces. Every piece has a number; a small table on the graphics card
// says how far each has travelled, so 2,200 pieces move in four draws.
//  open   0 built .. 1 all apart           crate  0 at home .. 1 in the crate (bought pieces)
//  born   1 there .. 0 not made yet        warm   how much each kind is singled out by light
// Set 0 is the mill nearest to us, modelled right through (models/copy_hero.py). Sets 1
// and 2 are its neighbours and set 3 is everything else (models/copy_cell.py).
const V=a=>new T.Vector3(a[0],a[2],-a[1]),WIDE=1024,MILLS=[1,-2.1,-5.2],MY=1.55;
export const CRATE=[4.2,2.1,1.9];
export const reason=k=>why[k],kindOf=k=>k==='screw'?2:'ABC'.indexOf(byKey[k].who);
// Where each group goes when the cell is opened, in metres, page axes. The near mill needs room, so the rest makes way.
const away={arm:[-3.6,.25,1.2],rail:[-5.2,0,1.5],rack:[4.9,0,-.5],gauge:[4.6,.1,-.2],front:[5,0,1.6],air:[0,3.2,.6],fence:[0,0,0],box:[5.4,.1,-.3],comp:[5.2,.1,-.1]};
const wide=new T.Vector3(1.4,1.55,1.3),rest=new T.Vector3(1.2,1.35,1.2),aside=[0,-1.7,-3.9];
export async function makeCloud(ctx){
 const [heroJ,data,...files]=await Promise.all([json('copy-hero.json'),json('copy-cell.json'),...['copy-hero-core','copy-hero-core-low','copy-hero-skin','copy-hero-skin-low','copy-cell','copy-cell-low'].map(n=>model(n+'.glb'))]),root=new T.Group(),stu=makeStudio(ctx.rend);
 // Every piece that stands there: the near mill, two more, then the rest.
 const all=[],per=[heroJ.pieces.map(p=>[0,p[0],0,'mill',...p.slice(1)]),[],[],[]];data.pieces.forEach(p=>{if(p[0])per[3].push(p);else{per[1].push(p);per[2].push(p)}});
 for(let k=0;k<4;k++)for(const [i,p] of per[k].entries()){
  const home=V([p[4],p[5],p[6]]),own=V([p[10],p[11],p[12]]),half=new T.Vector3(p[7],p[9],p[8]).clone(),grp=new T.Vector3();let o=p[13],go=.02;
  if(k<3){home.x+=MILLS[k];home.z-=MY;if(k)own.multiply(wide);grp.set(aside[k],0,0);go=0}
  else{own.multiply(rest);grp.fromArray(away[p[3]]);if(p[3]==='fence'){const s=p[14];grp.set(-11.6-s*.2-home.x+(s>10?-.6:0),0,(s>10?home.z+.65:-.0)-home.z*(s>10?1:1)+(s>10?0:.6));// filed by the wall, side by side
    const slot=Math.floor(s+.01),along=s>10?0:(s-slot)*1.39;grp.set(-12.4-slot*.24-home.x,0,-1.2+(s>10?((s*10)%5)*.3:along)-home.z);go=.14}}
  all.push({k,i,key:p[1],kind:kindOf(p[1]),mat:p[2],group:p[3],home,own,half,grp,order:o,go,slot:new T.Vector3(),d:new T.Vector3()});
 }
 const bought=all.filter(a=>a.kind===2),L=CRATE[0]-.08,D=CRATE[1]-.08,put=pack(bought.map(a=>[a.half.x*2,a.half.y*2,a.half.z*2]),[L,D]).at;bought.forEach((a,j)=>{a.slot.set(put[j][0]-L/2,put[j][1]+.16,put[j][2]-D/2);a.last=put[j][1]});
 // Table: four rows of slots for each set of four numbers.
 const tab=new Float32Array(WIDE*12*4);for(const a of all){const w=(row,x,y,z,q)=>tab.set([x,y,z,q],((a.k*3+row)*WIDE+a.i)*4);a.fly=Math.min(1,.02+.5*a.slot.y/1.6+.42*Math.abs(Math.sin(a.i*12.9898+a.k*7.1)));
  w(0,...a.own.toArray(),a.order);w(1,...a.grp.toArray(),a.go);w(2,...(a.kind===2?a.slot.toArray():a.home.toArray()),a.kind+(a.kind===2?a.fly*.9:.05))}
 const map=new T.DataTexture(tab,WIDE,12,T.RGBAFormat,T.FloatType);map.needsUpdate=true;const mid=new Float32Array(WIDE*4*4);for(const a of all)mid.set([...a.home.toArray(),a.half.length()],(a.k*WIDE+a.i)*4);const mids=new T.DataTexture(mid,WIDE,4,T.RGBAFormat,T.FloatType);mids.needsUpdate=true;
 const uni={...stu.uni,tab:{value:map},mids:{value:mids},open:{value:0},spread:{value:0},crate:{value:0},born:{value:1.6},warm:{value:new T.Vector3()},crateAt:{value:new T.Vector3(0,0,7)},from:{value:new T.Vector3()},hold:{value:new T.Vector4(-1,0,0,0)},showBought:{value:1},glassOn:{value:1},running:{value:1},clock:room.clock,bob:{value:1},holdOff:{value:new T.Vector3()}};
 const head=`attribute vec3 mr;attribute float set;varying vec3 vMr;varying float vKind,vHeld,vSeed;uniform highp sampler2D tab,mids;uniform float open,spread,crate,born,showBought,clock,bob;uniform vec3 crateAt,from;uniform vec4 hold;\n${goneGLSL}
  // Where point p of this piece is now. Its own way out first, then with its group.
  vec3 travel(vec3 p,vec2 id){int i=int(id.x*2048.),s=int(set+.5);vec4 a=texelFetch(tab,ivec2(i,s*3),0),b=texelFetch(tab,ivec2(i,s*3+1),0),c=texelFetch(tab,ivec2(i,s*3+2),0),m=texelFetch(mids,ivec2(i,s),0);
   float kind=floor(c.w);vKind=kind;vSeed=fract(m.x*7.13+m.y*3.7+m.z*5.1);float out1=gone(open,a.w);vec3 d=a.xyz*out1+b.xyz*gone(spread,b.w*.5);
   // Pieces that hang breathe a little, near ones almost not at all: it should feel calm.
   d.y+=bob*out1*sin(clock*.55+a.w*9.+m.x*.8)*(set<.5?.004:.012*length(a.xyz));
   if(kind>1.5){float t=clamp((crate*1.45-fract(c.w))/.45,0.,1.);t=t*t*(3.-2.*t);d=mix(d,crateAt+c.xyz-m.xyz,t);d.y+=sin(3.14159*t)*(1.6+1.3*vSeed);if(showBought<.5)return vec3(0.,-60.,0.);}
   else{float t=clamp((born*1.6-(a.w*.75+vSeed*.2))/.5,0.,1.);t=t*t*(3.-2.*t);if(t<.999){d=mix(from-m.xyz,d,t);d.y+=sin(3.14159*t)*(1.2+vSeed);p=m.xyz+(p-m.xyz)*smoothstep(0.,.35,t);}}
   vHeld=hold.x>=0.&&abs(hold.x-float(i))<.5&&abs(hold.y-float(s))<.5?hold.z:0.;return p+d;}`;
 const mat=new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4,vertexColors:true});
 dress(mat,{wear:.2,tint:.07,brush:.2,scale:4,key:'pieces',uniforms:uni,vertexHead:head,vertex:'vec3 transformed=travel(position,uv);vMr=mr;',fragmentHead:'varying vec3 vMr;varying float vKind,vHeld,vSeed;uniform vec3 warm;uniform float glassOn,running,clock;',
  fragment:`{roughnessFactor=clamp(roughnessFactor*abs(vMr.y)*2.5,.05,1.);metalnessFactor=vMr.x;
   // Made here: it stands in the warm light. Bought: the warm light leaves it, and only the cold edge is left.
   float made=vKind<.5?warm.x:vKind<1.5?warm.y:0.,cold=vKind>1.5?warm.z:0.,asked=max(max(warm.x,warm.y),warm.z);
   gAO=vMr.z;diffuseColor.rgb*=1.+vMr.x*.12*(g2.r*1.3+g1.r*.7-1.);gW=mix(.95,1.7,made)*(vKind>1.5?1.-.97*cold:1.-.86*asked*(1.-made));gC=mix(1.,.5,made)+cold*2.;gW=mix(gW,1.2,vHeld);gR=cold;
   if(abs(vMr.x-.2)<.01&&vMr.y<.08){metalnessFactor=mix(.2,0.,studio);diffuseColor.rgb*=1.-.9*studio;gW*=.35;gC*=1.-.6*studio;float x=vOwn.x*61.,e=.5+.5*sin(vOwn.y*9.+clock*6.);totalEmissiveRadiance+=vec3(.86,.95,1.)*running*(.55+.35*sin(x+e)*step(1.,vOwn.y)*.4);}
   if(vMr.y<0.)totalEmissiveRadiance+=vec3(1.,.93,.82)*2.6*glassOn*(1.-cold*.85);}`});
 mat.side=T.FrontSide;
 // The mills' points sit round their own origin; shift them to each mill's place.
 const shift=`vec3 P=position;if(set<2.5){P.x+=set<.5?${MILLS[0].toFixed(2)}:set<1.5?${MILLS[1].toFixed(2)}:${MILLS[2].toFixed(2)};P.z-=${MY.toFixed(2)};}vec3 transformed=travel(P,uv);`;
 const skin=inStudio(lit(mat,{key:'pieces'}),stu.uni),v0=skin.onBeforeCompile;skin.onBeforeCompile=(s,r)=>{v0(s,r);s.vertexShader=s.vertexShader.replace('vec3 transformed=travel(position,uv);',shift)};
 const deep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});deep.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+head).replace('#include <begin_vertex>',shift)};
 // One mesh holds both a full and a light version of its triangles. Shadows, the floor's
 // mirror and mills in the background use the light one.
 const ready=(file,part,mats)=>{const src=file.parts[part],o=src.isMesh?src:src.children[0],g=o.geometry.clone();src.updateWorldMatrix(true,true);g.applyMatrix4(o.matrixWorld);const u=g.attributes.uv,ao=g.attributes.uv1,N=u.count,col=new Float32Array(N*3),mr=new Float32Array(N*3);
  for(let i=0;i<N;i++){const nm=mats[Math.min(mats.length-1,Math.floor((1-u.getY(i))*64))],t=nm.startsWith('lamp')?{c:{r:.9,g:.9,b:.88},m:0,r:-.4}:nm==='glass'?{c:{r:.20,g:.25,b:.26},m:.2,r:.07}:toneOf(nm);col[i*3]=t.c.r;col[i*3+1]=t.c.g;col[i*3+2]=t.c.b;mr[i*3]=t.m;mr[i*3+1]=t.r;mr[i*3+2]=ao?ao.getX(i):1}
  g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('mr',new T.BufferAttribute(mr,3));g.deleteAttribute('uv1');return g};
 const meshes=[],add=(hi,lo,sets,name)=>{const g=new T.BufferGeometry(),n=hi.attributes.position.count;
  for(const k of ['position','normal','uv','color','mr']){const a=hi.attributes[k],b=lo.attributes[k],s=a.itemSize,out=new Float32Array((n+b.count)*s);for(const [q,at] of [[a,0],[b,n]])for(let i=0;i<q.count;i++)for(let c=0;c<s;c++)out[(at+i)*s+c]=q.getComponent(i,c);g.setAttribute(k,new T.BufferAttribute(out,s))}
  const a=hi.index.array,b=lo.index.array,ix=new Uint32Array(a.length+b.length);ix.set(a);for(let i=0;i<b.length;i++)ix[a.length+i]=b[i]+n;g.setIndex(new T.BufferAttribute(ix,1));
  const m=new T.InstancedMesh(g,skin,sets.length),M=new T.Matrix4();sets.forEach((_,i)=>m.setMatrixAt(i,M));g.setAttribute('set',new T.InstancedBufferAttribute(new Float32Array(sets),1));
  m.customDepthMaterial=deep;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.name=name;m.userData.light=false;const full=()=>g.setDrawRange(0,a.length),light=()=>g.setDrawRange(a.length,b.length);
  m.onBeforeRender=(r,s,cam)=>cam.userData.light||m.userData.light?light():full();m.onBeforeShadow=light;root.add(m);meshes.push(m);return m};
 const [core,coreL,sk,skL,cell,cellL]=files,M=heroJ.mats,N=data.mats,parts={core:add(ready(core,'core',M),ready(coreL,'core',M),[0],'core'),skin:add(ready(sk,'skin',M),ready(skL,'skin',M),[0],'skin'),mill:add(ready(cell,'mill',N),ready(cellL,'mill',N),[1,2],'mill'),rest:add(ready(cell,'rest',N),ready(cellL,'rest',N),[3],'rest')};
 // The same sums on this side, for hands and for tags.
 const ease=t=>t*t*(3-2*t),inv=new T.Matrix4(),ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3();
 function where(a,out=new T.Vector3()){out.copy(a.own).multiplyScalar(gone(uni.open.value,a.order)).addScaledVector(a.grp,gone(uni.spread.value,a.go*.5));
  if(a.kind===2){const t=ease(Math.min(1,Math.max(0,(uni.crate.value*1.45-a.fly*.9)/.45)));if(t>0){out.lerp(hit.copy(uni.crateAt.value).add(a.slot).sub(a.home),t);out.y+=Math.sin(Math.PI*t)*1.6}}return out.add(a.home)}
 function pick(r){inv.copy(root.matrixWorld).invert();ray.copy(r).applyMatrix4(inv);let best=null,far=1e9;const c=new T.Vector3(),q=new T.Vector3(),h=new T.Vector3();for(const a of all){where(a,c);h.copy(a.half).addScalar(.012);box.min.copy(c).sub(h);box.max.copy(c).add(h);if(ray.intersectBox(box,q)){const d=q.distanceTo(ray.origin)+a.half.length()*.8;if(d<far){far=d;best=a}}}return best}
 return {root,uni,all,meshes,parts,pick,where,stu,hold(a,glow=1){uni.hold.value.set(a?a.i:-1,a?a.k:-1,glow,0)},span,dispose(){stu.dispose();map.dispose();mids.dispose()}}
}
