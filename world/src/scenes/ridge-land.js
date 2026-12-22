import * as T from 'three';
import {dressAll,surface,dress,room} from '../engine/surfaces.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {picture,json} from '../engine/load.js';
// The ridge out of doors, shared by It stopped (dusk) and Turning again (dawn):
// sky, land, trees, grass, a village and six turbines. One unit is one metre,
// x is east and z is south. The first turbine that matters stands at the origin.
export const rad=Math.PI/180,tau=Math.PI*2;
export const bearing=(az,el=0)=>new T.Vector3(Math.sin(az*rad)*Math.cos(el*rad),Math.sin(el*rad),-Math.cos(az*rad)*Math.cos(el*rad));
const at=new URL('assets/',document.baseURI).href,bytes=async n=>{const r=await fetch(at+n);if(!r.ok)throw Error(n);return new Uint8Array(await r.arrayBuffer())};
const unzip=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// Models packed by models/ridge_pack.py: a zipped .glb with its bytes in planes.
export const packed=name=>once(name,async()=>{const b=await bytes(name),z=b[0]===31?await unzip(b):b,d=new DataView(z.buffer,z.byteOffset),j=d.getUint32(0,true),n=d.getUint32(4,true),glb=new Uint8Array(28+j+n),o=new DataView(glb.buffer),q=n/4,from=8+j;
 [0x46546C67,2,28+j+n,j,0x4E4F534A].forEach((v,i)=>o.setUint32(i*4,v,true));glb.set(z.subarray(8,8+j),20);o.setUint32(20+j,n,true);o.setUint32(24+j,0x004E4942,true);for(let i=0;i<q;i++)for(let k=0;k<4;k++)glb[28+j+i*4+k]=z[from+k*q+i];
 const g=await new GLTFLoader().parseAsync(glb.buffer,''),parts={};g.scene.updateMatrixWorld(true);g.scene.traverse(x=>{if(x.name)parts[x.name]=x});return {scene:g.scene,parts}});
const kept=new Map(),once=(k,f)=>{if(!kept.has(k))kept.set(k,f().catch(e=>{kept.delete(k);throw e}));return kept.get(k)};
const seeded=s=>()=>((s=(s*16807)%2147483647)-1)/2147483646;

// Sky ------------------------------------------------------------------------
// base x detail, as models/ridge_sky.py wrote it. Reads in any direction, so the
// same code draws the sky, tints the haze and lights the water.
export const skyCode=/* glsl */`
uniform sampler2D skyBase,skyFine;uniform float skyTurn,skyGain,skyNight,skySat,skyEase;uniform vec3 sunDir,sunGlow;uniform vec4 air;uniform vec3 mist;uniform vec2 skyLift;
float lifted(float el){return el<=0.?el:el<skyLift.y?el*skyLift.x/skyLift.y:skyLift.x+(el-skyLift.y)*(90.-skyLift.x)/(90.-skyLift.y);}
vec3 skySoft(vec3 d,float least){float el=lifted(max(asin(clamp(d.y,-1.,1.))*57.29578,least));vec2 q=vec2(atan(d.x,-d.z)/6.2831853+skyTurn,pow(max(0.,el+2.)/92.,.625));vec3 c=texture2D(skyBase,q).rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,skySat);
 float s=max(0.,dot(d,sunDir));c+=sunGlow*(.30*pow(s,6.)+.9*pow(s,60.));c/=1.+skyEase*dot(c,vec3(.3,.5,.2));return mix(c*skyGain,vec3(.010,.016,.030)*(1.+2.*exp(-max(el,0.)*.08)),skyNight);}
// The colour of the air between here and there. It takes the sky just above the horizon.
vec3 throughAir(vec3 c,vec3 eye,vec3 p){vec3 d=p-eye;float L=length(d);d/=L;float k=1./air.y,dy=d.y*L*k,part=abs(dy)<1e-3?1.:(1.-exp(-dy))/dy,thick=air.x*exp(-max(eye.y,-20.)*k)*part*L+air.z*L;
 float f=1.-exp(-min(thick,20.));vec3 far=skySoft(normalize(vec3(d.x,max(d.y,.02),d.z)),3.5);return mix(c,far*mist*air.w,f);}`;
const skyVertex='varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}';
export const readSky=name=>once('sky'+name,async()=>{
 const [b,fine]=await Promise.all([bytes(`ridge-${name}.bin`),picture(`ridge-${name}.webp`,false)]),h=new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),W=128,H=64,px=new Uint16Array(W*H*4),one=T.DataUtils.toHalfFloat(1),f=new Float32Array(W*H*3);
 for(let i=0;i<W*H;i++){for(let c=0;c<3;c++){px[i*4+c]=h[i*3+c];f[i*3+c]=T.DataUtils.fromHalfFloat(h[i*3+c])}px[i*4+3]=one}
 const base=new T.DataTexture(px,W,H,T.RGBAFormat,T.HalfFloatType);base.magFilter=base.minFilter=T.LinearFilter;base.wrapS=T.RepeatWrapping;base.needsUpdate=true;fine.generateMipmaps=false;fine.minFilter=T.LinearFilter;fine.wrapT=T.ClampToEdgeWrapping;fine.needsUpdate=true;return {base,fine,f,W,H}});
export async function makeSky(name,{glow,peak,gain=1,air=[.0004,60,.00003,1],sun=[0,0,0],mist=[1,1,1],sat=1,ease=0,lift=null,height=2}){
 const s=await readSky(name),uni={skyBase:{value:s.base},skyFine:{value:s.fine},skyTurn:{value:(peak-glow)/360},skyGain:{value:gain},skyNight:{value:0},skySat:{value:sat},skyEase:{value:ease},sunDir:{value:bearing(glow,height)},skyLift:{value:new T.Vector2(...(lift||[45,45]))},sunGlow:{value:new T.Vector3(...sun)},sunDisc:{value:0},air:{value:new T.Vector4(...air)},mist:{value:new T.Vector3(...mist)},clouds:{value:0},hills:{value:0},starTurn:{value:0}};
 const dome=new T.Mesh(new T.IcosahedronGeometry(1,5),new T.ShaderMaterial({uniforms:uni,vertexShader:skyVertex,side:T.BackSide,depthWrite:false,fragmentShader:`varying vec3 dir;uniform float sunDisc,clouds,hills,starTurn;${skyCode}
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
  float ridgeline(float a){return 1.6+1.1*sin(a*3.+1.)+.7*sin(a*7.+2.)+.35*sin(a*17.)+.18*sin(a*41.+a*a*3.);}
  void main(){vec3 d=normalize(dir);float el=asin(clamp(d.y,-1.,1.))*57.29578,u=atan(d.x,-d.z)/6.2831853+skyTurn+clouds;vec3 c=skySoft(d,-2.);
   float t=pow(max(0.,lifted(el)+2.)/92.,.625);vec3 fine=exp2((texture2D(skyFine,vec2(u,1.-t)).rgb-.42)*5.);c*=mix(fine,vec3(1.),skyNight);
   float s=dot(d,sunDir);c+=sunDisc*skyGain*sunGlow*smoothstep(.99995,.999985,s)*60.;
   if(skyNight>.01){vec3 q=floor(d*230.);float st=step(.9985,h3(q))*smoothstep(4.,22.,el);c+=skyNight*st*vec3(.5,.55,.6)*h3(q+7.);}
   if(el<0.)c=mix(c,skySoft(d,1.)*mist*.55,smoothstep(0.,-3.,el));
   if(hills>0.){float a=atan(d.x,-d.z),e=ridgeline(a)*hills-1.6,w=fwidth(el)*.8+.01,e2=ridgeline(a*1.7+4.)*hills*.8-3.6;c=mix(c,skySoft(vec3(d.x,.04,d.z),2.)*vec3(.20,.23,.30),smoothstep(e+w,e-w,el));c=mix(c,vec3(.010,.013,.012)+skySoft(vec3(d.x,.04,d.z),2.)*vec3(.05,.055,.05),smoothstep(e2+w,e2-w,el));}
   gl_FragColor=vec4(c,1.);}`}));
 dome.frustumCulled=false;dome.renderOrder=-10;
 // Soft light from the whole sky, as a mean and a direction for each colour.
 function light(){const sh=[0,1,2,3].map(()=>new T.Vector3()),turn=uni.skyTurn.value,g=uni.skyGain.value,n=uni.skyNight.value,c=new T.Vector3(),d=new T.Vector3();let all=0;
  for(let j=0;j<24;j++)for(let i=0;i<48;i++){const el=(j+.5)/24*180-90,az=(i+.5)/48*360,w=Math.cos(el*rad);d.copy(bearing(az,el));if(el>0){const L=uni.skyLift.value,e2=el<L.y?el*L.x/L.y:L.x+(el-L.y)*(90-L.x)/(90-L.y),t=Math.pow((e2+2)/92,.625),y=Math.min(63,t*64|0),x=((((az/360+turn)%1)+1)%1)*128|0,o=(y*128+x)*3;c.set(s.f[o],s.f[o+1],s.f[o+2]);const q=Math.max(0,d.dot(uni.sunDir.value));const l=c.x*.3+c.y*.6+c.z*.1,k=uni.skySat.value;c.set(l+(c.x-l)*k,l+(c.y-l)*k,l+(c.z-l)*k).addScaledVector(uni.sunGlow.value,.3*q**6+.9*q**60);c.multiplyScalar(g*(1-n)/(1+uni.skyEase.value*(c.x*.3+c.y*.5+c.z*.2)));c.x+=.02*n;c.y+=.03*n;c.z+=.055*n}else c.copy(sh[0]).multiplyScalar(all?0:0).addScaledVector(uni.mist.value,.03*g*(1-n));
   sh[0].addScaledVector(c,w);sh[1].addScaledVector(c,w*d.x);sh[2].addScaledVector(c,w*d.y);sh[3].addScaledVector(c,w*d.z);all+=w}
  for(const v of sh)v.multiplyScalar(1/all);return sh}
 const sky={dome,uni,light,sh:{value:light()}};sky.fresh=()=>{sky.sh.value=light()};return sky
}
const shCode='uniform vec3 sh[4];vec3 soft(vec3 n){return max(vec3(0.),sh[0]+1.33*(sh[1]*n.x+sh[2]*n.y+sh[3]*n.z));}';
// Shadow of a turbine, worked out for each point instead of drawn from a picture:
// where the line to the sun crosses the rotor, how far is it from a blade? The edge
// gets softer with distance, because the sun is a disc and not a point.
export const shadeCode=/* glsl */`
uniform vec4 mills[3];uniform vec4 blades[3];uniform float millsOn;
float wideAt(float r){return r<8.5?mix(.95,1.73,smoothstep(2.5,8.5,r)):mix(1.73,.3,clamp((r-8.5)/35.5,0.,1.));}
float turbineShade(vec3 p,vec3 s){if(millsOn<.5||s.y<.005)return 1.;float lit=1.;
 for(int m=0;m<3;m++){vec3 hub=mills[m].xyz;float yaw=mills[m].w,th=blades[m].x,pitch=blades[m].y;vec3 n=vec3(sin(yaw),0.,cos(yaw)),r=vec3(cos(yaw),0.,-sin(yaw)),foot=hub-n*4.5;
  // Tower and the body on top of it.
  vec2 a=foot.xz-p.xz,sd=s.xz;float L=dot(sd,sd),t=dot(a,sd)/max(L,1e-5);if(t>0.){float d=abs(a.x*sd.y-a.y*sd.x)/sqrt(L),y=p.y+s.y*t,w=.12+t*.0047,g=clamp((y-(hub.y-79.))/79.,0.,1.),wide=mix(2.05,1.18,g);
   float k=smoothstep(wide+w,wide-w,d)*smoothstep(hub.y+w,hub.y-w,y);vec3 q=p+s*t-(hub-n*5.);k=max(k,smoothstep(2.1+w,2.1-w,max(abs(dot(q,vec3(r)))-0.,abs(q.y)))*step(abs(dot(q,n)),9.));lit*=1.-.97*k;}
  float dn=dot(s,n);if(abs(dn)<.02)dn=.02*sign(dn+1e-6);t=dot(hub-p,n)/dn;if(t<=0.)continue;vec3 q=p+s*t-hub;float R=length(q);if(R>47.)continue;float w=.12+t*.0047;
  for(int k=0;k<3;k++){float b=th+float(k)*2.0943951;vec3 d=r*sin(b)+vec3(0.,cos(b),0.),e=cross(n,d);float al=dot(q,d);if(al<0.)continue;
   vec3 c=e*cos(pitch)+n*sin(pitch);c-=s*(dot(c,n)/dn);float half_=max(.22,wideAt(al)*abs(dot(c,e))),off=abs(dot(q,e));float full=min(1.,half_/w*1.3);lit*=1.-.97*full*smoothstep(half_+w,max(0.,half_-w),off)*smoothstep(45.+w,45.-w,al);}
  lit*=1.-.97*smoothstep(1.8+w,1.8-w,R);}
 return lit;}`;

// Land -------------------------------------------------------------------------
export const readLand=()=>once('land',async()=>{
 const [z,info,cover,pic]=await Promise.all([bytes('ridge-land.bin'),json('ridge-land.json'),picture('ridge-land.webp',false),new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=at+'ridge-land.webp'})]),b=z[0]===31?await unzip(z):z,{n,far,lo,hi}=info;
 const open=(o,n)=>{const a=new Float32Array(n*n),q=new Uint16Array(n*n),m=n*n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;let v=(b[o+k]<<8)+b[o+m+k];v+=(i?q[k-1]:0)+(j?q[k-n]:0)-(i&&j?q[k-n-1]:0);q[k]=v&65535;a[k]=lo+q[k]/65535*(hi-lo)}return a};
 const near=open(0,n),wide=open(n*n*2,far),pickFrom=(a,n,s)=>(x,z)=>{const u=T.MathUtils.clamp((x-info.center[0])/s+(n-1)/2,0,n-1.001),v=T.MathUtils.clamp((z-info.center[1])/s+(n-1)/2,0,n-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*n+i;return (a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+n]*(1-f)+a[k+n+1]*f)*g};
 const hn=pickFrom(near,n,info.step),hf=pickFrom(wide,far,info.farStep),reach=n*info.step/2-60,height=(x,z)=>{const d=Math.max(Math.abs(x-info.center[0]),Math.abs(z-info.center[1])),k=T.MathUtils.smoothstep(d,reach-200,reach);return k<=0?hn(x,z):k>=1?hf(x,z):hn(x,z)*(1-k)+hf(x,z)*k};
 const cv=document.createElement('canvas');cv.width=cv.height=576;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(pic,0,0,576,576);const img=g.getImageData(0,0,576,576).data,span=n*info.step,coverAt=(x,z)=>{const i=((x-info.center[0])/span+.5)*576|0,j=((z-info.center[1])/span+.5)*576|0;if(i<0||j<0||i>575||j>575)return [150,0,0];const k=(j*576+i)*4;return [img[k],img[k+1],img[k+2]]};
 // Which way the ground faces, for light finer than the mesh.
 const px=new Uint16Array(n*n*4),h=T.DataUtils.toHalfFloat;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,l=near[j*n+Math.max(0,i-1)],r=near[j*n+Math.min(n-1,i+1)],u=near[Math.max(0,j-1)*n+i],d=near[Math.min(n-1,j+1)*n+i];px[k*4]=h((l-r)/(2*info.step));px[k*4+1]=h((u-d)/(2*info.step));px[k*4+2]=h(Math.max(-9,Math.min(9,(l+r+u+d-4*near[k]))));px[k*4+3]=h(1)}
 const face=new T.DataTexture(px,n,n,T.RGBAFormat,T.HalfFloatType);face.magFilter=face.minFilter=T.LinearFilter;face.needsUpdate=true;cover.wrapS=cover.wrapT=T.ClampToEdgeWrapping;return {info,height,coverAt,cover,face,span}});

export async function makeLand(ctx,{sky,sun=null,trees=22000,windows=.6,lamps=1,grass=[],heart=[200,150],clear=null,close=[0,0,0]}){
 const [land,near,nearN,wide,card,cardFace,out]=await Promise.all([readLand(),picture('ridge-turf.webp'),picture('ridge-turf-n.webp',false),picture('ridge-hill.webp'),picture('ridge-trees.webp'),picture('ridge-trees-face.webp',false),packed('ridge-out.bin')]);
 const {info,height,coverAt}=land,scene=new T.Scene(),small=ctx.small,rnd=seeded(77),group=new T.Group();scene.add(sky.dome,group);
 const sunUni={sunLight:{value:new T.Vector3(...(sun?.color||[0,0,0]))},sunDir:sky.uni.sunDir,windT:{value:0},windV:{value:1}},mills={mills:{value:[0,1,2].map(()=>new T.Vector4(0,-900,0,0))},blades:{value:[0,1,2].map(()=>new T.Vector4())},millsOn:{value:sun?1:0}};
 const common={...sky.uni,...sunUni,...mills,sh:sky.sh};
 // Ground: a round grid, fine in the middle and coarse far away.
 {const rings=small?120:170,sect=small?288:420,g=new T.BufferGeometry(),p=new Float32Array((rings*(sect+1)+0)*3),ix=[];for(let i=0;i<rings;i++){const r=i?5*Math.pow(3200,(i-1)/(rings-2)):0;for(let j=0;j<=sect;j++){const a=j/sect*tau,x=heart[0]+Math.cos(a)*r,z=heart[1]+Math.sin(a)*r,k=(i*(sect+1)+j)*3;p[k]=x;p[k+1]=height(x,z);p[k+2]=z;if(i&&j<sect){const b=i*(sect+1)+j,c=b-sect-1;ix.push(c,c+1,b,b,c+1,b+1)}}}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix);
  const m=new T.ShaderMaterial({uniforms:{...common,cover:{value:land.cover},face:{value:land.face},turf:{value:near},turfN:{value:nearN},hill:{value:wide},frame:{value:new T.Vector4(info.center[0],info.center[1],land.span,info.n)}},
   vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 P;uniform sampler2D cover,face,turf,turfN,hill;uniform vec4 frame;uniform vec3 sunLight;${skyCode}${shCode}${shadeCode}
   float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){vec2 uv=(P.xz-frame.xy)/frame.z+.5,q=uv*(frame.w-1.)/frame.w+.5/frame.w;float D=distance(P,cameraPosition),inside=step(abs(uv.x-.5),.497)*step(abs(uv.y-.5),.497);
    vec3 fc=texture2D(face,q).xyz,flat_=normalize(cross(dFdx(P),dFdy(P)));if(flat_.y<0.)flat_=-flat_;vec3 n=mix(flat_,normalize(vec3(fc.x,1.,fc.y)),inside);
    vec3 c=mix(vec3(.55,.35+.3*vn(P.xz/700.),0.),texture2D(cover,vec2(uv.x,1.-uv.y)).rgb,inside);
    // Each field has a crop: bare earth, stubble, grass or young wheat.
    float t=c.r;vec3 col=mix(vec3(.105,.070,.046),vec3(.24,.185,.095),smoothstep(.1,.38,t));col=mix(col,vec3(.115,.125,.040),smoothstep(.40,.62,t));col=mix(col,vec3(.075,.125,.030),smoothstep(.66,.92,t));
    vec2 w=P.xz;mat2 turn1=mat2(.8,.6,-.6,.8);vec3 h1=texture2D(hill,w/31.).rgb,h2=texture2D(hill,turn1*w/83.).rgb;float mid=smoothstep(900.,60.,D);vec3 rel=mix(h2/vec3(.115,.107,.036),h1/vec3(.115,.107,.036),.5);col*=mix(vec3(1.),clamp(rel,.35,2.4),.42+.25*mid)*(.72+.56*vn(w/64.)*vn(w/17.+3.)+.28*vn(w/240.));
    // Rows left by the plough and the drill.
    float a=floor(t*5.)*1.3,row=dot(w,vec2(cos(a),sin(a)))/3.1,rw=fwidth(row);float rows=(1.-smoothstep(.55,.18,t))*(1.-smoothstep(.15,.5,rw));col*=1.+rows*.16*sin(row*6.2832);
    float close=smoothstep(70.,6.,D);if(close>0.){vec3 g=mix(texture2D(turf,w/2.6).rgb,texture2D(turf,turn1*w/4.1+.3).rgb,smoothstep(.35,.65,vn(w/1.9)));col=mix(col,col*.35+g*vec3(.62,.80,.42)*.75,close*.8);vec3 b=texture2D(turfN,w/2.6).xyz*2.-1.;n=normalize(n+vec3(b.x,0.,-b.y)*.7*close);}
    float wood=c.g;col=mix(col,vec3(.020,.026,.012)*(.7+.6*vn(w/6.)),smoothstep(.25,.7,wood));
    float road=smoothstep(.35,.6,c.b);vec3 grit=mix(vec3(.27,.25,.215),vec3(.095,.095,.098),smoothstep(.76,.92,c.b))*(.8+.4*vn(w*1.7));col=mix(col,grit,road);
    float fold=clamp(1.-fc.z*.045*inside,.72,1.12);vec3 lit=soft(n)*fold*(1.-.45*smoothstep(.2,.8,wood));
    float s=dot(sunDir,n);vec3 v=normalize(cameraPosition-P);
    if(sunLight.r+sunLight.g>0.){float sh_=turbineShade(P,sunDir);vec3 h=normalize(v+sunDir);
     // Grass seen against the sun glows; seen with it behind, it goes flat.
     float back=pow(max(0.,dot(-v,sunDir)),3.)*(1.-road);lit+=sunLight*sh_*(max(0.,s)*.9+.05*smoothstep(-.05,.2,s)+back*.55*smoothstep(-.02,.06,s))*(1.-.5*smoothstep(.2,.8,wood));}
    gl_FragColor=vec4(throughAir(col*lit,cameraPosition,P),1.);}`});
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;group.add(mesh);land.ground=mesh}
 // River: a flat ribbon that shows the sky.
 {const r=info.river,p=[],ix=[];let y=1e9;const ys=r.map(([x,z])=>height(x,z)+1.7);for(let i=0;i<ys.length;i++){let s=0,k=0;for(let j=-5;j<=5;j++)if(ys[i+j]!==undefined){s+=ys[i+j];k++}r[i][2]=s/k}r.forEach(([x,z,h],i)=>{p.push(x-13,h,z,x+13,h,z);if(i)ix.push(i*2-2,i*2,i*2-1,i*2-1,i*2,i*2+1)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  group.add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-500,uniforms:common,vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 P;uniform float windT;${skyCode}
   void main(){vec3 v=normalize(P-cameraPosition);float D=distance(P,cameraPosition);vec2 w=P.xz;vec2 r=vec2(sin(w.x*.9+w.y*.35+windT*1.1)+sin(w.x*.37-w.y*.8+windT*.8),sin(w.y*.95+w.x*.2+windT)+sin(w.y*.33+w.x*.7-windT*.7))*.012/(1.+D*.004);vec3 n=normalize(vec3(r.x,1.,r.y)),d=reflect(v,n);d.y=abs(d.y)+.01;float f=.02+.98*pow(1.-max(0.,dot(-v,n)),5.);gl_FragColor=vec4(throughAir(mix(vec3(.006,.009,.009),skySoft(d,4.),f),cameraPosition,P),1.);}`})))}
 // Trees: scanned ones, each a flat card that turns to face the camera and still takes light.
 {const max=small?Math.round(trees*.5):trees,A=[],B=[];let tries=0;const zone=[[-30,620,-1500,560,.72],[-900,-120,-1200,900,.12],[600,1500,-1500,1500,.16]],kinds=[[0,12],[1,12],[2,9],[3,12],[4,9],[5,8],[6,12],[7,13]];
  const add=(x,z,k,size)=>{if(clear?.(x,z))return;const y=height(x,z)-.3,kind=kinds[k],s=kind[1]*size;A.push(x,y,z,s);B.push(k,rnd(),rnd(),1)};
  for(const [x0,x1,z0,z1,part] of zone){const want=A.length/4+max*part;tries=0;while(A.length/4<want&&tries++<max*9){const x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0),c=coverAt(x,z);if(c[2]>40)continue;const g=c[1]/255;if(g<.3&&rnd()>.012)continue;if(rnd()<Math.max(.3,g*g*1.25)){const fir=g>.6&&Math.sin(x/160)+Math.sin(z/130+2)+rnd()*1.4>.2;add(x,z,fir?rnd()*4|0:4+(rnd()*4|0),(fir?.75+.7*rnd():.7+.6*rnd())*(g<.6?.62:1))}}}
  // Gardens and lanes round the village.
  for(let i=0;i<130;i++){const a=rnd()*tau,r=30+rnd()*190,x=info.village[0]+Math.cos(a)*r*1.1,z=info.village[1]+Math.sin(a)*r;if(coverAt(x,z)[2]<30)add(x,z,4+(rnd()*4|0),.45+.35*rnd())}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4;
  const m=new T.ShaderMaterial({uniforms:{...common,card:{value:card},cardFace:{value:cardFace}},side:T.DoubleSide,alphaToCoverage:true,
   vertexShader:`attribute vec4 spot,kind;varying vec2 q,own;varying vec3 P,X,Z;varying vec3 K;uniform float windT;void main(){vec3 to=cameraPosition-spot.xyz;to.y=0.;Z=normalize(to);X=vec3(Z.z,0.,-Z.x);float flip=kind.z>.5?1.:-1.;own=vec2(position.x*flip+.5,position.y);q=vec2((mod(kind.x,4.)+own.x)/4.,(1.-floor(kind.x/4.)+position.y)/2.);
    float s=spot.w;P=spot.xyz+X*(position.x*s)+vec3(0.,position.y*s,0.);P.x+=sin(windT*1.3+spot.x*.05+spot.z*.07)*.018*s*position.y*position.y;K=vec3(kind.y,flip,s);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`varying vec2 q,own;varying vec3 P,X,Z,K;uniform sampler2D card,cardFace;uniform vec3 sunLight;${skyCode}${shCode}${shadeCode}
   void main(){vec4 c=texture2D(card,q);float a=(c.a-.34)/max(fwidth(c.a),.0001)+.5;if(a<.02)discard;vec3 f=texture2D(cardFace,q).xyz*2.-1.;f.x=f.x*K.y+(own.x-.5)*1.5;f=normalize(f+vec3(0.,.25,.35));vec3 n=normalize(X*f.x+vec3(0.,1.,0.)*f.y+Z*f.z);
    float deep=.35+.65*smoothstep(0.,.75,own.y);vec3 col=c.rgb*c.rgb*(.75+.6*K.x)*mix(vec3(1.),vec3(1.25,.95,.6),step(.82,K.x)*step(.5,1.)*.6);vec3 lit=soft(n)*deep*.9;
    if(sunLight.r+sunLight.g>0.){float s=dot(n,sunDir),back=max(0.,dot(normalize(P-cameraPosition),sunDir));lit+=sunLight*turbineShade(P,sunDir)*(max(0.,s*.8+.2)*.8+pow(back,4.)*.9*(1.-abs(own.x-.5)))*deep;}
    gl_FragColor=vec4(throughAir(col*lit,cameraPosition,P),clamp(a,0.,1.));}`});
  const o=new T.Mesh(g,m);o.frustumCulled=false;group.add(o);land.trees=o}
 // Grass, only where the camera comes down to it.
 land.grass=[];for(const {x,z,r,n,h=.32} of grass){const N=small?n*.45|0:n,A=new Float32Array(N*4),B=new Float32Array(N*4),V=[],U=[],I=[];for(let k=0;k<6;k++){const a=k*1.1+.3,lx=Math.cos(k*2.4)*.05,lz=Math.sin(k*2.4)*.05,H=.65+.35*((k*5)%6)/5,o=V.length/3;for(let i=0;i<4;i++){const t=i/3,w=.0045*(1-t*t)+.0004,b=t*t*(.22+.1*(k%3));V.push(lx+Math.cos(a)*w+Math.sin(a)*b*H,t*H,lz-Math.sin(a)*w+Math.cos(a)*b*H,lx-Math.cos(a)*w+Math.sin(a)*b*H,t*H,lz+Math.sin(a)*w+Math.cos(a)*b*H);U.push(t,k,t,k);if(i){const q=o+i*2;I.push(q-2,q-1,q,q,q-1,q+1)}}}
  for(let i=0;i<N;i++){const d=r*Math.pow(rnd(),.62),a=rnd()*tau,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;A.set([X,height(X,Z)-.01,Z,h*(.55+.9*rnd())*(1+d/r*.5)*(coverAt(X,Z)[2]>70?.25:1)],i*4);B.set([rnd()*tau,rnd(),d/r,1+1.9*d/r],i*4)}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('own',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.setAttribute('spot',new T.InstancedBufferAttribute(A,4));g.setAttribute('kind',new T.InstancedBufferAttribute(B,4));g.instanceCount=N;
  const m=new T.ShaderMaterial({uniforms:common,side:T.DoubleSide,vertexShader:`attribute vec4 spot,kind;attribute vec2 own;varying vec3 P,N;varying vec3 G;varying float S;uniform float windT,windV;uniform vec3 sunDirX;${shadeCode}uniform vec3 sunDir;
    void main(){float c=cos(kind.x),s=sin(kind.x);vec3 p=position;p.xz=mat2(c,s,-s,c)*p.xz*kind.w;p*=vec3(spot.w*2.4,spot.w,spot.w*2.4);float gust=sin(spot.x*.16-spot.z*.07-windT*2.3)*.5+.5;gust=gust*gust*(.6+.4*sin(spot.z*.31+windT*1.1));float bend=own.x*own.x*(.10+.55*gust+.05*sin(windT*7.+kind.y*30.))*windV*spot.w;p.x+=bend*.9;p.z-=bend*.45;p.y-=bend*.32;
     P=spot.xyz+p;N=normalize(vec3(c*.5+bend,1.,s*.5));G=vec3(own.x,kind.y,own.y);S=turbineShade(spot.xyz,sunDir);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:`varying vec3 P,N,G;varying float S;uniform vec3 sunLight;${skyCode}${shCode}
    void main(){vec3 col=mix(vec3(.030,.044,.012),mix(vec3(.13,.17,.045),vec3(.30,.245,.115),smoothstep(.45,.95,fract(G.y*7.+G.z*.37))),G.x);vec3 v=normalize(P-cameraPosition),lit=soft(normalize(N))*(.35+.65*G.x);float back=pow(max(0.,dot(v,sunDir)),2.);lit+=sunLight*S*(.42*G.x+.1+back*1.5*G.x);gl_FragColor=vec4(throughAir(col*lit,cameraPosition,P),1.);}`});
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.visible=false;group.add(o);(land.grass??=[]).push(o)}
 // Everything built: real materials with the same air in front of them. ----------------
 const airy=m=>{const c=m.clone(),old=m.onBeforeCompile,key=m.customProgramCacheKey();c.onBeforeCompile=(s,r)=>{old(s,r);Object.assign(s.uniforms,sky.uni,sunUni);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+skyCode).replace('#include <fog_fragment>','gl_FragColor.rgb=throughAir(gl_FragColor.rgb,cameraPosition,vSpot);')};c.customProgramCacheKey=()=>'airy'+key;return c};
 const skins=new Map(),skin=n=>{if(!skins.has(n))skins.set(n,airy(surface(n)));return skins.get(n)};
 // Panes: a room behind each one, lit or dark.
 const panes={value:windows},pane=new T.MeshStandardMaterial({color:0x0a0c0e,roughness:.07,metalness:0});dress(pane,{key:'pane',scale:2,uniforms:{panes},vertexHead:'attribute float seed;flat varying float win;varying vec3 place;',vertex:'vec3 transformed=position;win=fract(sin(float(gl_VertexID/24)*12.9898+seed*78.233)*43758.5453);place=position;',fragmentHead:'uniform float panes;flat varying float win;varying vec3 place;'});
 {const f=pane.onBeforeCompile;pane.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','float on=step(win,panes);totalEmissiveRadiance+=on*mix(vec3(1.,.36,.08),vec3(1.,.50,.18),fract(win*57.))*(.7+1.5*fract(win*91.))*(.72+.28*smoothstep(1.4,.2,fract(place.y/2.75)*2.));')}}
 const glassy=airy(pane);skins.set('pane',glassy);const parts=out.parts,spots={house0:[],house1:[],house2:[],house3:[],barn:[],church:[]};
 {const [vx,vz]=info.village,street=(a,b,n,off)=>{for(let i=0;i<n;i++)for(const s of [-1,1]){if(rnd()<.12)continue;const t=(i+.5+(rnd()-.5)*.35)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L,o=off+rnd()*4,k=rnd();const name=k<.3?'house0':k<.58?'house1':k<.78?'house2':k<.93?'house3':'barn';spots[name].push([x+nx*o*s,z+nz*o*s,Math.atan2(-dz,dx)+(s>0?Math.PI:0)*1+(rnd()-.5)*.12])}};
  street([vx+4,vz-196],[vx+2,vz-14],8,15);street([vx+4,vz+16],[vx+62,vz+150],7,15);street([vx-14,vz+18],[vx-60,vz+130],5,14);street([vx+18,vz-2],[vx+150,vz-34],6,15);street([vx+20,vz+70],[vx+120,vz+84],4,16);spots.church.push([vx-46,vz-26,.35]);spots.barn.push([vx+170,vz+36,.6],[vx-60,vz-150,1.2])}
 const mat=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),one3=new T.Vector3(1,1,1),v=new T.Vector3();
 const meshesOf=o=>{const l=[];o?.traverse(x=>x.isMesh&&l.push(x));return l};
 for(const [name,all] of Object.entries(spots)){if(!all.length)continue;for(const src of [parts[name],parts[name+'Panes']])for(const o of meshesOf(src)){
   // Window frames, gutters and sills only where the camera comes near enough to see them.
   const list=/^house/.test(name)&&/^(white|concrete)/.test(o.material.name)?all.filter(([x,z])=>Math.hypot(x-close[0],z-close[1])<close[2]):all;if(!list.length)continue;const isPane=/^pane/.test(o.material.name),g=isPane?o.geometry.clone():o.geometry,im=new T.InstancedMesh(g,skin(o.material.name.split('.')[0]),list.length);if(isPane)g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(list.map(()=>rnd()*9)),1));
   list.forEach(([x,z,a],i)=>{const y=Math.min(height(x-5,z-4),height(x+5,z+4),height(x-5,z+4),height(x+5,z-4),height(x,z));im.setMatrixAt(i,mat.compose(v.set(x,y-.15,z),q4.setFromAxisAngle(up,a),one3))});im.frustumCulled=false;im.receiveShadow=false;group.add(im)}}
 // Street lamps, as posts and as points of light with a halo.
 const pole=[],[vx,vz]=info.village;for(let i=0;i<9;i++)pole.push([vx+9,vz-190+i*23]);for(let i=0;i<6;i++)pole.push([vx+16+i*10,vz+20+i*24]);for(let i=0;i<5;i++)pole.push([vx+30+i*26,vz-13-i*6]);
 for(const o of meshesOf(parts.streetlamp)){const im=new T.InstancedMesh(o.geometry,skin(o.material.name.split('.')[0]),pole.length);pole.forEach(([x,z],i)=>im.setMatrixAt(i,mat.compose(v.set(x,height(x,z),z),q4.identity(),one3)));im.frustumCulled=false;group.add(im)}
 const glowM=(color,size)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...sky.uni,power:{value:1},size:{value:size},color:{value:new T.Vector3(...color)},tall:{value:720}},vertexShader:'uniform float size,tall;varying vec3 P;void main(){P=position;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(min(size,.35-p.z*.03)*tall*projectionMatrix[1][1]*.5/-p.z,2.5,240.);}',fragmentShader:`varying vec3 P;uniform float power,size;uniform vec3 color;${skyCode}void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float g=pow(1.-r,3.)*.35+smoothstep(.22,.0,r)*2.;vec3 c=throughAir(vec3(1.),cameraPosition,P)-throughAir(vec3(0.),cameraPosition,P);gl_FragColor=vec4(color*g*power*c,1.);}`});
 const points=(list,color,size)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(list.flat(),3));const p=new T.Points(g,glowM(color,size));p.frustumCulled=false;group.add(p);return p};
 const lampGlow=points(pole.map(([x,z])=>[x,height(x,z)+5.3,z+.95]),[2.2,1.15,.42],5);
 // Turbines -----------------------------------------------------------------------
 const farOnes=info.turbines.filter((_,i)=>i!==1),hero=info.turbines[1],hubUp=79.3,tilt=5*rad,lean=[];
 const T1=n=>meshesOf(parts[n])[0],inst=(n,c)=>meshesOf(parts[n]).map(o=>{const im=new T.InstancedMesh(o.geometry,skin(o.material.name.split('.')[0]),c);im.frustumCulled=false;im.castShadow=false;group.add(im);return im});
 const towers=inst('farTower',5),bodies=inst('farBody',5),hubs=inst('farHub',5),wings=inst('farBlade',15);
 const F={yaw:0,spin:farOnes.map(()=>rnd()*tau),rate:farOnes.map((_,i)=>1+(i%3-1)*.025),pitch:0};
 const base=new T.Matrix4(),rotM=new T.Matrix4(),tm=new T.Matrix4(),pos=new T.Vector3();
 const hubOf=(t,yaw,to=new T.Vector3())=>to.set(t[0]+Math.sin(yaw)*4.5,t[2]+hubUp,t[1]+Math.cos(yaw)*4.5);
 function place(){farOnes.forEach((t,i)=>{base.makeRotationY(F.yaw).setPosition(t[0],t[2],t[1]);for(const o of towers)o.setMatrixAt(i,base);tm.makeTranslation(0,77.4,0);for(const o of bodies)o.setMatrixAt(i,mat.multiplyMatrices(base,tm));rotor(i,t)});for(const o of [...towers,...bodies])o.instanceMatrix.needsUpdate=true}
 function rotor(i,t){tm.makeRotationY(F.yaw).setPosition(hubOf(t,F.yaw,pos));rotM.makeRotationX(-tilt);tm.multiply(rotM);rotM.makeRotationZ(-F.spin[i]);tm.multiply(rotM);for(const o of hubs)o.setMatrixAt(i,tm);for(let k=0;k<3;k++){mat.makeRotationZ(-k*tau/3);mat.premultiply(tm);rotM.makeRotationY(-F.pitch);mat.multiply(rotM);for(const o of wings)o.setMatrixAt(i*3+k,mat)}}
 const H={root:new T.Group(),yaw:new T.Group(),rotor:new T.Group(),blades:[],angle:0,pitch:90*rad,flex:{value:0}};H.root.position.set(hero[0],hero[2],hero[1]);group.add(H.root);H.root.add(H.yaw);
 const own=(n,to,shadow=true)=>{const o=parts[n].clone(true);o.position.set(0,0,0);o.traverse(m=>{if(m.isMesh){m.material=skin(m.material.name.split('.')[0]);m.castShadow=shadow;m.receiveShadow=true}});to.add(o);return o};
 own('tower',H.root);own('base',H.root).rotation.y=1.2;const body=own('nacelle',H.yaw);body.position.y=77.4;const head=new T.Group();head.position.set(0,hubUp,4.5);head.rotation.x=-tilt;H.yaw.add(head);head.add(H.rotor);own('spinner',H.rotor);H.door=own('hatch',H.rotor);H.door.position.set(.40,0,2.66);H.beacon=own('beacon',H.yaw);H.beacon.position.set(-.7,81.3,-4.45);H.vane=own('vane',H.yaw);H.vane.position.set(.29,82.4,-4.5);H.cups=own('cups',H.yaw);H.cups.position.set(1.1,82.4,-4.5);
 {const dark=new T.Mesh(new T.CircleGeometry(.36,40),new T.MeshBasicMaterial({color:0x020203}));dark.position.z=2.52;H.rotor.add(dark)}
 // The hatch turns about its left edge.
 {const d=H.door.children.length?H.door:H.door;d.traverse(m=>{if(m.isMesh){m.geometry=m.geometry.clone();m.geometry.translate(-.40,0,0)}})}
 const wing=skin('shellwhite').clone();{const f=skin('shellwhite').onBeforeCompile;wing.onBeforeCompile=(s,r)=>{f(s,r);s.uniforms.flex=H.flex;s.uniforms.turned=H.turned;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float flex;uniform vec2 turned;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=max(0.,transformed.y-6.)/39.;transformed.xz+=turned*flex*k*k;}');
   // The front edge has worn, and rain has streaked the root.
   s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','{float r=vOwn.y;float e=smoothstep(.0,.10,vOwnN.x)*0.;roughnessFactor=mix(roughnessFactor,.7,e);diffuseColor.rgb*=1.-.16*smoothstep(7.,1.6,r)*g1.r;}\n#include <lights_physical_fragment>')};wing.customProgramCacheKey=()=>'wing'}
 H.turned={value:new T.Vector2(0,-1)};
 // The shadow has to bend with the blade, or the blade shades itself.
 const wingShade=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});wingShade.onBeforeCompile=s=>{s.uniforms.flex=H.flex;s.uniforms.turned=H.turned;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float flex;uniform vec2 turned;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=max(0.,transformed.y-6.)/39.;transformed.xz+=turned*flex*k*k;}')};
 for(let k=0;k<3;k++){const g=new T.Group(),b=own('blade',g);b.traverse(m=>{if(m.isMesh&&m.material===skin('shellwhite')){m.material=wing;m.customDepthMaterial=wingShade}});g.rotation.z=-k*tau/3;H.rotor.add(g);H.blades.push(b)}
 H.best={value:-1};
 H.scale=()=>{const c=document.createElement('canvas');c.width=2048;c.height=256;const g=c.getContext('2d');g.fillStyle='#e9e9e4';g.fillRect(0,0,2048,256);g.fillStyle='#14181a';g.textAlign='center';const X=a=>2048*a/360;for(let a=-10;a<=100;a+=2){const big=a%10===0;if(a<0||a>90)continue;g.fillRect(X(a)-(big?3:1.5),0,big?6:3,big?74:40);if(a%30===0){g.font='800 112px Manrope,Arial';for(const x of a?[X(a)]:[0,2048]){g.save();g.translate(x,122);g.rotate(Math.PI);g.fillText(a,0,0);g.restore()}}}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const m=new T.MeshStandardMaterial({map:t,roughness:.5});dress(m,{wear:.3,tint:.1,scale:.6,key:'scale',uniforms:{best:H.best},fragmentHead:'uniform float best;',fragment:'{float a=(vMapUv.x>.75?vMapUv.x-1.:vMapUv.x)*360.,k=smoothstep(6.5,4.5,abs(a-best))*step(0.,best);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.55,.12),k*.75);totalEmissiveRadiance+=vec3(1.,.42,.07)*k*1.1*(.25+.75*step(vMapUv.y,.97));}'});const am=airy(m),red=skin('red');
  H.rotor.children.forEach(g=>{const b=H.blades.find(b=>b.parent===g);if(!b)return;const o=new T.Mesh(new T.CylinderGeometry(.957,.957,.52,120,1,true),am);o.position.y=2.32;b.add(o);o.receiveShadow=true;
   // The pointer stands still on the hub, in front.
   const p=new T.Mesh(new T.ConeGeometry(.085,.30,3),red);p.position.set(0,1.90,1.02);p.rotation.set(.0,Math.PI/2,0);g.add(p);const q=new T.Mesh(new T.BoxGeometry(.05,.36,.03),red);q.position.set(0,1.62,1.06);g.add(q)});return am};
 const red=points([...info.turbines.map(t=>[t[0],t[2]+81.6,t[1]])],[3.2,.10,.05],16);
 H.hub=new T.Vector3();
 const S={scene,land,sky,group,height,coverAt,info,H,F,hero,farOnes,panes,lampGlow,red,skin,airy,own,parts,common,sunUni,mills,wing,points,hubOf,meshesOf,
  yaw(a,b=a){H.yaw.rotation.y=a;F.yaw=b;place();hubOf(hero,a,H.hub);const m=mills.mills.value,n=[...farOnes].sort((p,q)=>Math.hypot(p[0]-hero[0],p[1])-Math.hypot(q[0]-hero[0],q[1]));m[0].set(H.hub.x,H.hub.y,H.hub.z,a);for(let i=0;i<2;i++){const h=hubOf(n[i],b);m[i+1].set(h.x,h.y,h.z,b)}S.near=[farOnes.indexOf(n[0]),farOnes.indexOf(n[1])]},
  // Poses everything that moves. speed is radians a second for the working turbines.
  update(dt,time,{speed=1.403,hero:w=null}={}){
   sunUni.windT.value=time;H.rotor.rotation.z=-H.angle;for(const b of H.blades)b.rotation.y=-H.pitch;H.turned.value.set(Math.sin(H.pitch)*1,-Math.cos(H.pitch));H.vane.rotation.y=Math.sin(time*.9)*.12+Math.sin(time*2.3)*.05;H.cups.rotation.y=time*9;
   for(let i=0;i<5;i++){F.spin[i]+=dt*speed*F.rate[i];rotor(i,farOnes[i])}for(const o of [...hubs,...wings])o.instanceMatrix.needsUpdate=true;
   const blink=(time%2.2)<.9?1:.04;red.material.uniforms.power.value=blink*S.redPower;lampGlow.material.uniforms.power.value=S.lampPower;for(const m of [red,lampGlow])m.material.uniforms.tall.value=ctx.rend.domElement.height;
   const b=mills.blades.value;b[0].set(H.angle,H.pitch,0,0);if(S.near)for(let i=0;i<2;i++)b[i+1].set(F.spin[S.near[i]],F.pitch,0,0)},
  redPower:1,lampPower:lamps};
 // What metal and glass see out here.
 S.surround=()=>{const s=new T.Scene();s.add(sky.dome);const g=new T.PMREMGenerator(ctx.rend),e=g.fromScene(s,0,.1,10).texture;g.dispose();scene.add(sky.dome);S.env?.dispose?.();S.env=scene.environment=e;return e};S.surround();
 return S
}
