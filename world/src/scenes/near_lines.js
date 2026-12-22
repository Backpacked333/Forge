import * as T from 'three';
import {mint,amber} from '../engine/brand.js';
import {R,toVec} from './near_globe.js';
// Beacons and arcs, after the ones in src/network.js: a white heart, a ring, a slow
// wave, and a thin bright line with its own glow. They keep their size on screen
// however close the eye comes, and light adds to light, so nothing here casts a shadow.
export const H={value:810},clock={value:0};
const tint=(c,k)=>new T.Color(c).multiplyScalar(k),set={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
const px='uniform float H;float px(float z){return -z*2./(projectionMatrix[1][1]*H);}';
const mark=`vec3 mark(vec2 s,vec3 c,float done,float beat,float t){float r=length(s),w=fract(t),a=fract(atan(s.x,s.y)/6.2831853),fw=fwidth(r);
 float heart=1.-smoothstep(.085,.085+fw*1.6,r),ring=1.-smoothstep(.022,.022+fw*1.4,abs(r-.44)),lit=done<0.?1.:mix(.16,1.,step(a,done)),wave=(1.-smoothstep(0.,.05,abs(r-.45-.5*w)))*(1.-w)*beat;
 return c*(ring*lit+wave*.6+exp(-r*5.2)*.55*(1.-smoothstep(.7,1.,r)))+vec3(1.15)*heart;}`;

// All the places at once. count says how many are open; flash runs a wave of light through them.
export function placeMarks(list){
 const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.instanceCount=list.length;
 g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(p=>toVec(p,R*1.0006).toArray())),3));g.setAttribute('grown',new T.InstancedBufferAttribute(new Float32Array(list.length),1));g.setAttribute('born',new T.InstancedBufferAttribute(new Float32Array(list.map((_,i)=>i*.377%1)),1));
 const u={H,clock,size:{value:20},level:{value:1},flash:{value:0},skip:{value:-1},color:{value:tint(mint,1.5)}},m=new T.ShaderMaterial({...set,depthTest:false,uniforms:u,vertexShader:`attribute vec3 spot;attribute float grown,born;varying vec2 s;varying float a,t;uniform float clock,size,flash,skip;${px}
  void main(){s=position.xy*1.02;vec4 w=modelMatrix*vec4(spot,1.),p=viewMatrix*w;float side=dot(normalize(w.xyz),normalize(cameraPosition-w.xyz));a=grown*smoothstep(0.,.16,side)*(float(gl_InstanceID)==skip?0.:1.);t=clock*.45+born;float k=size*(1.+.7*flash)*(.55+.45*smoothstep(0.,.5,side))*(1.+.9*sin(3.14159*min(1.,grown)));p.xy+=position.xy*k*px(p.z);gl_Position=a>.01?projectionMatrix*p:vec4(2.);}`,
  fragmentShader:`varying vec2 s;varying float a,t;uniform vec3 color;uniform float level,flash;${mark}void main(){gl_FragColor=vec4(mark(s,color,-1.,.8,t)*a*(level+flash),1.);}`}),o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;return Object.assign(o,{u,grown:g.attributes.grown})
}

// One beacon. done fills its ring, like a dial.
export function beacon(color=mint,size=34){
 const u={H,clock,size:{value:size},done:{value:-1},beat:{value:1},level:{value:1},color:{value:tint(color,1.7)}},o=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...set,depthTest:false,uniforms:u,vertexShader:`varying vec2 s;varying float a;uniform float size;${px}void main(){s=position.xy*1.02;vec4 w=modelMatrix*vec4(0.,0.,0.,1.),p=viewMatrix*w;a=smoothstep(0.,.12,dot(normalize(w.xyz),normalize(cameraPosition-w.xyz)));p.xy+=position.xy*size*px(p.z);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 s;varying float a;uniform vec3 color;uniform float done,beat,level,clock;${mark}void main(){gl_FragColor=vec4(mark(s,color,done,beat,clock*.55)*a*level,1.);}`}));
 o.frustumCulled=false;o.renderOrder=7;return Object.assign(o,{u,paint(c){u.color.value.set(c).multiplyScalar(1.7)},put(v){o.position.copy(v).setLength(R*1.0008);return o}})
}

// A line from one point of the Earth to another. show(from,to) lights the part between
// two shares of the way; rise lifts it off the ground and bend swings it to one side.
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
export function arc({color=mint,width=9,steps=96}={}){
 const n=(steps+1)*2,pos=new Float32Array(n*3),dir=new Float32Array(n*3),uv=new Float32Array(n*2),ix=[];for(let i=0;i<=steps;i++){for(const s of [0,1])uv.set([i/steps,s*2-1],(i*2+s)*2);if(i){const k=i*2;ix.push(k-2,k-1,k,k,k-1,k+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('direction',new T.BufferAttribute(dir,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);
 const u={H,clock,width:{value:width},color:{value:tint(color,1.7)},from:{value:0},to:{value:1},head:{value:0},flow:{value:0},level:{value:1}};
 const o=new T.Mesh(g,new T.ShaderMaterial({...set,side:T.DoubleSide,uniforms:u,vertexShader:`attribute vec3 direction;varying vec2 s;uniform float width;${px}void main(){s=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(cross(mat3(modelViewMatrix)*direction,p.xyz))*uv.y*width*px(p.z);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 s;uniform float clock,from,to,head,flow,level;uniform vec3 color;void main(){if(s.x<from||s.x>to)discard;float y=abs(s.y),fw=fwidth(s.y),core=1.-smoothstep(.12,.12+fw*1.5,y),d=fract(clock*.5-s.x),near=to-s.x;
   vec3 c=color*(core+exp(-5.*y)*.22*(1.-y));c+=(vec3(1.)*core+color*exp(-4.*y)*(1.-y))*(flow*(exp(-d*10.)+exp(-(1.-d)*70.))+head*exp(-near*26.));gl_FragColor=vec4(c*level,1.);}`}));
 o.material.forceSinglePass=true;o.frustumCulled=false;o.renderOrder=5;o.visible=false;let a0=new T.Vector3(0,0,1),b0=new T.Vector3(1,0,0),up=0,side=0,w=1;
 const at=(t,out=new T.Vector3())=>{const s=Math.sin(w),h=Math.sin(Math.PI*Math.min(1,Math.max(0,t)));if(w<1e-4)out.copy(a0);else out.copy(a0).multiplyScalar(Math.sin((1-t)*w)/s).addScaledVector(b0,Math.sin(t*w)/s);return out.addScaledVector(C.crossVectors(a0,b0).normalize(),side*h).normalize().multiplyScalar(R*(1.0012+up*h))};
 return Object.assign(o,{u,at,between(a,b,{rise=.12,bend=0}={}){a0=A.copy(a).normalize().clone();b0=B.copy(b).normalize().clone();up=rise;side=bend;w=a0.angleTo(b0);const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();
   for(let i=0;i<=steps;i++){const t=i/steps;at(t,p);at(t+.002,q);at(t-.002,r);q.sub(r).normalize();for(const s of [0,1]){p.toArray(pos,(i*2+s)*3);q.toArray(dir,(i*2+s)*3)}}g.attributes.position.needsUpdate=g.attributes.direction.needsUpdate=true;return o},
  show(from,to,level=1,head=0){u.from.value=from;u.to.value=to;u.level.value=level;u.head.value=head;o.visible=level>.01&&to>from;return o}})
}
// A thin upright light, so a beacon can be found from far off.
export function mast(color=amber){const o=arc({color,width:7,steps:12}),fade=o.material;fade.fragmentShader=fade.fragmentShader.replace('gl_FragColor=vec4(c*level,1.)','gl_FragColor=vec4(c*level*(1.-s.x)*(1.-s.x),1.)');const p=o.geometry.attributes.position,d=o.geometry.attributes.direction;
 return Object.assign(o,{stand(v,tall){const n=v.clone().normalize();for(let i=0;i<p.count;i++){const t=(i>>1)/12;p.setXYZ(i,...n.clone().multiplyScalar(R*(1+tall*t)).toArray());d.setXYZ(i,n.x,n.y,n.z)}p.needsUpdate=d.needsUpdate=true;return o},paint(c){o.u.color.value.set(c).multiplyScalar(1.7)}})
}
