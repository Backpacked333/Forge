import * as T from 'three';
import {RADIUS} from './near_globe.js';
// Marks laid on the Earth: hair-thin routes, places, rings of ticks, small lamps
// and the paper tag that counts the days.
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending},V=T.Vector3;
export const res={value:new T.Vector2(1280,720)};
const strip=(()=>{const n=160,p=[],ix=[];for(let i=0;i<=n;i++)p.push(i/n,-1,0,i/n,1,0);for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g})();
// A route between two points. With lift it follows the ground and rises on the
// way, like a plane; without, it is a gentle curve through c. from and to say how
// much of it shows, head is a brighter spot at its front end.
export function route({color=[1,1,1],width=1.6,lift=null,fade=0}={}){
 const u={a:{value:new V(1,0,0)},b:{value:new V(0,1,0)},c:{value:new V()},lift:{value:lift??0},from:{value:0},to:{value:0},color:{value:new V(...color)},level:{value:1},width:{value:width},head:{value:0},fade:{value:fade},dash:{value:0},res};
 const m=new T.Mesh(strip,new T.ShaderMaterial({...add,uniforms:u,side:T.DoubleSide,defines:lift===null?{}:{ARC:1},vertexShader:`uniform vec3 a,b,c;uniform float lift,width,from,to;uniform vec2 res;varying float t,s;
  vec3 at(float t){
  #ifdef ARC
   float w=acos(clamp(dot(a,b),-1.,1.)),k=max(1e-4,sin(w));return (a*sin((1.-t)*w)+b*sin(t*w))/k*${RADIUS.toFixed(1)}*(1.0012+lift*4.*t*(1.-t));
  #else
   return mix(mix(a,c,t),mix(c,b,t),t);
  #endif
  }
  void main(){t=mix(from,to,position.x);s=position.y;vec4 p=projectionMatrix*modelViewMatrix*vec4(at(t),1.),q=projectionMatrix*modelViewMatrix*vec4(at(t+.004),1.);
   vec2 d=(q.xy/max(.001,q.w)-p.xy/max(.001,p.w))*res;d=length(d)<1e-5?vec2(0.,1.):normalize(d);p.xy+=vec2(-d.y,d.x)*s*(width+2.)/res*p.w;gl_Position=p;}`,
  fragmentShader:`float sq(float x){return x*x;}uniform vec3 color;uniform float level,width,to,head,fade,dash;varying float t,s;void main(){float e=abs(s)*(width+2.),k=1.-smoothstep(width-1.,width+1.,e);k*=mix(1.,smoothstep(0.,1.,t),fade);if(dash>0.)k*=smoothstep(.45,.55,abs(fract(t*dash)-.5)*2.);float h=head*exp(-sq((to-t)*46.)*4.);gl_FragColor=vec4(color*(level+h*5.)*k,1.);}`}));
 m.frustumCulled=false;m.renderOrder=6;return Object.assign(m,{u,between(p,q,mid){u.a.value.copy(p);u.b.value.copy(q);if(mid)u.c.value.copy(mid);return m},show(from,to,level){u.from.value=from;u.to.value=to;if(level!=null)u.level.value=level;m.visible=to>from+1e-4&&u.level.value>.002;return m}})
}
const quad=new T.PlaneGeometry(2,2);
// Places: a warm square lamp each, and under it a ring as wide as half a day's drive.
export function placeMarks(list){
 const n=list.length,at=new Float32Array(n*3),k=new Float32Array(n);list.forEach((v,i)=>{v.toArray(at,i*3);k[i]=i});
 const u={count:{value:0},size:{value:1},clock:{value:0},res,level:{value:1},pick:{value:-1},work:{value:0},reach:{value:.6278},rim:{value:1}},make=(vs,fs)=>{const g=new T.InstancedBufferGeometry();g.index=quad.index;g.attributes.position=quad.attributes.position;g.setAttribute('at',new T.InstancedBufferAttribute(at,3));g.setAttribute('k',new T.InstancedBufferAttribute(k,1));g.instanceCount=n;
  const m=new T.Mesh(g,new T.ShaderMaterial({...add,side:T.DoubleSide,uniforms:u,vertexShader:`attribute vec3 at;attribute float k;uniform float count,size,clock,pick,work,reach;uniform vec2 res;varying vec2 q;varying float on,mine;void main(){q=position.xy;float a=clamp(count-k,0.,1.);on=a;mine=1.-step(.5,abs(k-pick));if(a<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}${vs}}`,fragmentShader:`varying vec2 q;varying float on,mine;uniform float level,clock,work,rim;void main(){${fs}}`}));m.frustumCulled=false;return m};
 const dots=make(`vec4 p=modelViewMatrix*vec4(at*${(RADIUS*1.002).toFixed(3)},1.);float d=-p.z,pop=1.+.9*sin(a*3.14159)*(1.-a);p.xyz*=1.-.03*min(1.,2./d);float s=max(.055*size,9.*d/res.y*.63)*pop*(1.+.5*mine);p.xy+=q*s;gl_Position=projectionMatrix*p;`,
  `float b=max(abs(q.x),abs(q.y)),core=1.-smoothstep(.2,.27,b),halo=exp(-dot(q,q)*7.)*(1.-smoothstep(.7,1.,length(q)));gl_FragColor=vec4(vec3(1.,.8,.55)*(core*3.4+halo*(.5+mine*work*1.4*(.7+.3*sin(clock*9.))))*on*level,1.);`);
 const rings=make(`vec3 e=normalize(cross(vec3(0.,1.,0.),at)),n=cross(at,e);gl_Position=projectionMatrix*modelViewMatrix*vec4(at*${(RADIUS*1.0025).toFixed(3)}+(e*q.x+n*q.y)*reach*(.4+.6*a*(2.-a)),1.);`,
  `float r=length(q),w=fwidth(r)*1.1,edge=1.-smoothstep(0.,w,abs(r-.965)-w*.35);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.72,.42)*(edge*.2+.016*(1.-r*.4))*on*level*rim,1.);`);
 dots.renderOrder=7;rings.renderOrder=5;return {dots,rings,u}
}
// A flat dial on the ground: n ticks that fill one by one.
export function dial(n,color=[1,.55,.14]){
 const u={n:{value:n},done:{value:0},color:{value:new V(...color)},level:{value:1},pulse:{value:-1},shade:{value:0}},m=new T.Mesh(quad,new T.ShaderMaterial({...add,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.0,-position.y,1.);}',
  fragmentShader:`float sq(float x){return x*x;}varying vec2 q;uniform float n,done,level,pulse,shade;uniform vec3 color;void main(){float r=length(q),a=fract(.25-atan(q.y,q.x)/6.28319)*n,i=floor(a),f=abs(fract(a)-.5),px=fwidth(r);if(r>1.)discard;
   float band=smoothstep(.74-px,.74+px,r)*(1.-smoothstep(.94-px,.94+px,r)),w=.13*n/21.,tick=band*(1.-smoothstep(w,w+px*n*.2,f)),full=clamp(done-i,0.,1.);
   float ring=pulse>=0.?(exp(-sq((r-pulse)/.012))+.18*exp(-sq((r-pulse+.05)/.05))*step(r,pulse))*(1.-pulse)*(1.-pulse):0.;gl_FragColor=vec4(color*level*(tick*step(1.5,n)*mix(.16,2.6,full)+ring*2.),shade*level*(1.-smoothstep(.9,1.,r))*smoothstep(.25,.72,r));}`}));
 m.frustumCulled=false;m.renderOrder=6;return Object.assign(m,{u})
}
// A small lamp seen from far away. It is pulled a little towards the eye so that
// the ground it stands on doesn't cut it in half.
export function spark(color=[1,.7,.4],size=.5){
 const u={color:{value:new V(...color)},level:{value:1},size:{value:size},least:{value:7},res},m=new T.Mesh(quad,new T.ShaderMaterial({...add,uniforms:u,vertexShader:`uniform float size,least;uniform vec2 res;varying vec2 q;void main(){q=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float d=-p.z;p.xyz*=1.-min(.05,.5*size/d);p.xy+=q*max(size,least*d/res.y*1.26);gl_Position=projectionMatrix*p;}`,
  fragmentShader:'varying vec2 q;uniform vec3 color;uniform float level;void main(){float r=dot(q,q);if(r>1.)discard;float f=(1.-r)*(1.-r);gl_FragColor=vec4(color*level*f*(exp(-r*60.)*5.+exp(-r*7.)*.34),1.);}'}));
 m.frustumCulled=false;m.renderOrder=8;return Object.assign(m,{u})
}
// Lamplight that spills from a small place onto the ground round it.
export function pool(color=[1,.62,.3]){
 const u={color:{value:new V(...color)},level:{value:0}},m=new T.Mesh(quad,new T.ShaderMaterial({...add,side:T.DoubleSide,uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,0.,-position.y,1.);}',
  fragmentShader:'varying vec2 q;uniform vec3 color;uniform float level;void main(){float r=length(q);if(r>1.)discard;gl_FragColor=vec4(color*level*pow(1.-r,2.2),1.);}'}));m.frustumCulled=false;m.renderOrder=4;return Object.assign(m,{u})
}
// Curtains of light over the ice.
export function aurora(noise){
 const n=220,p=[],uv=[],ix=[];for(let i=0;i<=n;i++)for(let j=0;j<=6;j++){p.push(i/n,j/6,0);uv.push(i/n,j/6)}for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=i*7+j;ix.push(a,a+7,a+1,a+1,a+7,a+8)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);const u={clock:{value:0},level:{value:0},noise:{value:noise}},G=new T.Group();
 for(let k=0;k<3;k++){const m=new T.Mesh(g,new T.ShaderMaterial({...add,side:T.DoubleSide,uniforms:{...u,k:{value:k}},vertexShader:`varying vec2 q;uniform float clock,k;void main(){q=uv;float x=uv.x*2.-1.,t=clock*.05+k*2.1;float z=-3.4-k*1.5+sin(x*3.1+t)*.62+sin(x*7.3-t*1.7+k)*.22+sin(x*17.+t*2.3)*.05,h=(1.15+.5*k)*(.8+.3*sin(x*4.+t*1.3));gl_Position=projectionMatrix*modelViewMatrix*vec4(x*(5.+2.2*k)+k*.9-.5,.10+uv.y*h-.055*(x*x*(5.+2.2*k)*(5.+2.2*k)+z*z)*.85,z,1.);}`,
  fragmentShader:`varying vec2 q;uniform float clock,k,level;uniform sampler2D noise;void main(){float a=texture2D(noise,vec2(q.x*2.3+k*.31+clock*.006,clock*.011+k*.2)).r,b=texture2D(noise,vec2(q.x*11.+clock*.02+k,q.y*.05+clock*.03)).r,fall=exp(-q.y*2.3)*smoothstep(0.,.07,q.y)*(1.-smoothstep(.2+.4*b,.62+.36*b,q.y)),e=smoothstep(0.,.12,q.x)*(1.-smoothstep(.88,1.,q.x)),v=smoothstep(.3,.8,a)*(.45+.9*b*b)*fall*e;
  vec3 c=mix(vec3(.08,.95,.42),vec3(.42,.2,.72),smoothstep(.18,.75,q.y));gl_FragColor=vec4(c*v*level*(.62-.14*k),1.);}`}));m.frustumCulled=false;m.renderOrder=-3;G.add(m)}
 return Object.assign(G,{u})
}
// The tag on the part. Its words are the state of the race and nothing else.
export function tag(){
 const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;let was='';
 const draw=(big,rows,stamp='')=>{const key=big+rows.join('|')+stamp;if(key===was)return false;was=key;g.fillStyle='#d9cfb6';g.fillRect(0,0,768,512);
  // Paper: a little stained, a little creased.
  let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<1600;i++){g.fillStyle=`rgba(${r()>.5?'90,70,40':'255,250,235'},${r()*.07})`;g.fillRect(r()*768,r()*512,1+r()*26,1+r()*2)}const q=g.createRadialGradient(650,440,10,650,440,240);q.addColorStop(0,'rgba(110,80,40,.2)');q.addColorStop(1,'rgba(110,80,40,0)');g.fillStyle=q;g.fillRect(0,0,768,512);
  g.fillStyle='#1c1914';g.beginPath();g.arc(384,46,21,0,7);g.fill();g.strokeStyle='#8c6a3a';g.lineWidth=9;g.beginPath();g.arc(384,46,29,0,7);g.stroke();
  g.fillStyle='#211d17';g.textBaseline='alphabetic';g.textAlign='left';let z=158;do g.font=`700 ${z}px Manrope,Arial`;while(g.measureText(big).width>684&&(z-=6)>60);g.fillText(big,42,234);g.fillRect(44,274,680,3);
  rows.forEach((x,i)=>{g.font='600 58px Plex,monospace';g.fillStyle=i===0?'#6d3a0a':'#1d2a26';g.fillText(x,44,354+i*76)});
  if(stamp){g.save();g.translate(384,396);g.rotate(-.045);g.globalAlpha=.9;g.strokeStyle=g.fillStyle='#8d1f12';g.lineWidth=9;g.strokeRect(-300,-84,600,160);g.textAlign='center';g.font='800 128px Plex,monospace';g.fillText(stamp,0,42);g.restore()}
  t.needsUpdate=true;return true};
 return {map:t,draw}
}
