import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surface,dress} from '../engine/surfaces.js';
// What a plan is made of, for Sell the thinking: a pale model of the part, the
// block it comes from in clear glass, a brass thread along the real tool path
// with a small cutter running on it, and glass jaws with arrows where they push.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp;
// Many materials, one mesh. Colour, metal and roughness travel with the corners.
const fins=new Map(),fin=(n,over)=>{if(over?.[n]){const m=over[n];return [m.color.r,m.color.g,m.color.b,m.metalness,m.roughness]}if(!fins.has(n)){const m=surface(n);fins.set(n,[m.color.r,m.color.g,m.color.b,m.metalness,m.roughness])}return fins.get(n)};
export function melt(node,over){
 const list=[];node.updateMatrixWorld(true);const inv=node.matrixWorld.clone().invert();
 node.traverse(o=>{if(!o.isMesh)return;const g=new T.BufferGeometry(),s=o.geometry,n=s.attributes.position.count;for(const k of ['position','normal']){const a=s.attributes[k],b=new Float32Array(n*3);for(let i=0;i<n;i++)b.set([a.getX(i),a.getY(i),a.getZ(i)],i*3);g.setAttribute(k,new T.BufferAttribute(b,3))}
  g.setIndex(s.index?[...s.index.array]:[...Array(n).keys()]);g.applyMatrix4(inv.clone().multiply(o.matrixWorld));const f=fin(o.material.name.split('.')[0],over),c=new Float32Array(n*3),q=new Float32Array(n*2);for(let i=0;i<n;i++){c[i*3]=f[0];c[i*3+1]=f[1];c[i*3+2]=f[2];q[i*2]=f[3];q[i*2+1]=f[4]}g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('fin',new T.BufferAttribute(q,2));list.push(g)});
 return mergeGeometries(list)
}
export function melted(shop,{scale=6,wear=.35,tint=.14,dust=0,key=''}={}){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1});
 dress(m,{key:'melt'+key+scale+wear+tint+dust,scale,tint,vertexHead:'attribute vec2 fin;varying vec2 vFin;',vertex:'#include <begin_vertex>\nvFin=fin;',fragmentHead:'varying vec2 vFin;',
  fragment:/* glsl */`metalnessFactor=vFin.x;roughnessFactor=clamp(vFin.y*(1.+${wear.toFixed(3)}*(g1.r+g2.r-1.)*1.6)+${(wear*.22).toFixed(3)}*g1.g,.05,1.);
   {float up=smoothstep(.8,.97,normalize(vOwnN).y),d=${dust.toFixed(3)}*up*(.5+g2.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.34),d*.6);roughnessFactor=mix(roughnessFactor,.95,d);metalnessFactor*=1.-d*.8;}`});return shop.lit(m)
}
// Drop the points a straight line does not need.
function thin(p,tol){
 const n=p.length/3,keep=new Uint8Array(n);keep[0]=keep[n-1]=1;const stack=[[0,n-1]];
 while(stack.length){const [a,b]=stack.pop();let far=0,at=-1;const ax=p[a*3],ay=p[a*3+1],az=p[a*3+2],dx=p[b*3]-ax,dy=p[b*3+1]-ay,dz=p[b*3+2]-az,l=dx*dx+dy*dy+dz*dz;
  for(let i=a+1;i<b;i++){const x=p[i*3]-ax,y=p[i*3+1]-ay,z=p[i*3+2]-az,k=l?clamp((x*dx+y*dy+z*dz)/l,0,1):0,d=(x-k*dx)**2+(y-k*dy)**2+(z-k*dz)**2;if(d>far){far=d;at=i}}
  if(far>tol*tol){keep[at]=1;stack.push([a,at],[at,b])}}
 const out=[];for(let i=0;i<n;i++)if(keep[i])out.push(p[i*3],p[i*3+1],p[i*3+2]);return out
}
// Give every line its moment, with quick hops between lines, and remember where
// the tool is at any time. lines: [{p:[x,y,z,...],speed,size}]
export function timed(lines,{speed=5.2,hop=.2,over=.6,tol=.0006,start=0}={}){
 const marks=[],out=[];let t=start,last=null;
 for(const l of lines){const p=thin(l.p,tol),n=p.length/3,when=new Float32Array(n),v=l.speed||speed;
  if(last){const near=Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])<.12;if(near)t+=.04;else{const h=over;marks.push([t+hop*.3,last[0],h,last[2],0]);marks.push([t+hop*.7,p[0],h,p[2],0]);t+=hop}}
  else marks.push([t-.8,p[0],over+.5,p[2],0]);
  for(let i=0;i<n;i++){if(i)t+=Math.hypot(p[i*3]-p[i*3-3],p[i*3+1]-p[i*3-2],p[i*3+2]-p[i*3-1])/v;when[i]=t;marks.push([t,p[i*3],p[i*3+1],p[i*3+2],l.size||1])}
  if(n<2)t+=.05;last=p.slice(-3);out.push({p,when,size:l.size||1})}
 marks.push([t+.5,last[0],over+.5,last[2],0]);let near=0;
 return {lines:out,end:t,where(x,to){if(marks[near][0]>x)near=0;while(near<marks.length-2&&marks[near+1][0]<x)near++;const a=marks[near],b=marks[near+1],k=clamp((x-a[0])/Math.max(1e-6,b[0]-a[0]),0,1);to.set(a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k);return b[4]}}
}
const pixel={value:.001};export const tick=(cam,h)=>{pixel.value=2*Math.tan(cam.fov*Math.PI/360)/h};
// A round wire, drawn as a ribbon that always faces the lens. now: how far it has got.
export function thread(path,{wide=.0062,color=[1,.66,.27],lamp,heat=1}={}){
 const pos=[],dir=[],edge=[],idx=[];
 for(const {p,when} of path.lines){const n=p.length/3;for(let i=0;i<n-1;i++){const a=i*3,b=a+3,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],l=Math.hypot(dx,dy,dz)||1,k=pos.length/3;
  for(const [e,w] of [[a,when[i]],[b,when[i+1]]])for(const s of [-1,1]){const o=(e===a?-1:1)*wide*.5/l;pos.push(p[e]+dx*o,p[e+1]+dy*o,p[e+2]+dz*o);dir.push(dx/l,dy/l,dz/l);edge.push(s,w)}idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('along',new T.Float32BufferAttribute(dir,3));g.setAttribute('edge',new T.Float32BufferAttribute(edge,2));g.setIndex(idx);
 const u={now:{value:-1},wide:{value:wide},pixel,brass:{value:V(...color)},lamp:{value:lamp},heat:{value:heat},fade:{value:1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:/* glsl */`attribute vec3 along;attribute vec2 edge;uniform float wide,pixel;varying float s,w;varying vec3 P,N0,E0;
  void main(){vec4 p=modelMatrix*vec4(position,1.);vec3 d=normalize(mat3(modelMatrix)*along),e=normalize(cameraPosition-p.xyz),n=normalize(cross(d,e)+1e-6);float far=dot(p.xyz-cameraPosition,-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
   p.xyz+=n*edge.x*max(wide*length(modelMatrix[0].xyz),far*pixel*.62);s=edge.x;w=edge.y;P=p.xyz;N0=n;E0=cross(n,d);if(dot(E0,e)<0.)E0=-E0;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:/* glsl */`varying float s,w;varying vec3 P,N0,E0;uniform float now,heat,fade;uniform vec3 brass,lamp;
  void main(){float age=now-w;if(age<0.)discard;vec3 n=normalize(N0*s+E0*sqrt(max(0.,1.-s*s))),e=normalize(cameraPosition-P),l=normalize(lamp-P),r=reflect(-e,n);
   // Lamp on one side, window on the other, and the wire still warm behind the tool.
   float day=smoothstep(-.1,.7,-r.z*.7+r.y*.5),key=max(0.,dot(n,l)),shine=pow(max(0.,dot(r,l)),24.);
   vec3 c=brass*(.10+.5*key+.42*day)+vec3(1.,.8,.5)*shine*2.4;float hot=exp(-age*2.6),warm=exp(-age*.5);c+=(vec3(9.,3.6,.8)*hot+brass*vec3(.9,.7,.5)*(.16+.7*warm))*heat;gl_FragColor=vec4(c*fade,1.);}`}));
 m.frustumCulled=false;m.userData.u=u;return m
}
// Clear glass with its edges lit, for the block and for the jaws that are not there yet.
export function glass(w,h,d,{tint=[.75,.9,1],edge=1,body=1}={}){
 const u={half1:{value:V(w/2,h/2,d/2)},tint:{value:V(...tint)},top:{value:9},push:{value:0},show:{value:1},edge:{value:edge},body:{value:body},pixel};
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec3 P,W,N;void main(){P=position;vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:/* glsl */`varying vec3 P,W,N;uniform vec3 half1,tint;uniform float top,push,show,edge,body,pixel;
  void main(){float over=P.y-top;if(over>0.&&edge<.001)discard;vec3 e=normalize(cameraPosition-W),n=normalize(N);if(dot(n,e)<0.)n=-n;float f=pow(1.-max(0.,dot(n,e)),4.);vec3 r=reflect(-e,n),q=half1-abs(P);
   float a=min(q.x,min(q.y,q.z)),c=max(q.x,max(q.y,q.z)),line=q.x+q.y+q.z-a-c,px=length(W-cameraPosition)*pixel;float wire=1.-smoothstep(.0035,.0035+px*1.4,line);
   // The window wall, seen in it.
   float day=smoothstep(.05,.3,-r.z)*smoothstep(-.05,.25,r.y)*smoothstep(.9,.5,r.y),bars=smoothstep(.02,.07,abs(fract(r.x/max(.15,-r.z)*2.2)-.5))*smoothstep(.02,.07,abs(fract(r.y/max(.15,-r.z)*2.6)-.5));
   vec3 col=tint*(.012+.5*f)+vec3(.8,.9,1.)*day*bars*(.05+.9*f);float al=(.045+.5*f)*body;col*=body;if(over>0.){col*=0.;al=0.;}
   col+=mix(tint,vec3(1.,.93,.8),.4)*wire*edge*(over>0.?.3:.62);al=max(al,wire*edge*.7);col+=vec3(1.,.12,.04)*push*(.06+.5*wire+.4*f);
   gl_FragColor=vec4(col,al)*show;if(gl_FragColor.a+col.r<.002)discard;}`}));
 m.renderOrder=6;m.userData.u=u;return m
}
// A red arrow, turned from the solid: force is a real thing here.
export function arrows(list,mat){const one=mergeGeometries([new T.CylinderGeometry(.03,.03,.24,16).rotateX(Math.PI/2).translate(0,0,-.29),new T.CylinderGeometry(.0,.078,.17,24,1).rotateX(Math.PI/2).translate(0,0,-.085),new T.CylinderGeometry(.043,.043,.02,16).rotateX(Math.PI/2).translate(0,0,-.41)]);
 const m=new T.InstancedMesh(one,mat,list.length),M=new T.Matrix4(),q=new T.Quaternion(),s=V(1,1,1);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
 m.userData.set=(back=0,size=1)=>{list.forEach(([x,y,z,way],i)=>{q.setFromAxisAngle(V(0,1,0),way);const d=V(Math.sin(way),0,Math.cos(way));M.compose(V(x,y,z).addScaledVector(d,-back),q,s.setScalar(size));m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true};m.userData.list=list;m.userData.set();return m}
