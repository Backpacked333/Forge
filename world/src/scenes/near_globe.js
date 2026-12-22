import * as T from 'three';
import {picture,json} from '../engine/load.js';
// The Earth, for any scene that needs one. The surface, the clouds and the air
// are worked out for every pixel: where the ray lands, what the sun still has
// left when it gets there, and how much blue the air adds on the way back.
// Everything inside the shader is in Earth radii, with the North Pole up.
export const RADIUS=10,rad=Math.PI/180;
export const toVec=([lat,lon],r=1,out=new T.Vector3())=>{const c=Math.cos(lat*rad);return out.set(c*Math.cos(lon*rad),Math.sin(lat*rad),-c*Math.sin(lon*rad)).multiplyScalar(r)};
export const toLatLon=v=>{const l=v.length();return [Math.asin(v.y/l)/rad,Math.atan2(-v.z,v.x)/rad]};

// sq, because pow() of a negative number is undefined and some cards return nothing.
const air=/* glsl */`float sq(float x){return x*x;}
uniform vec3 sun,eyeAt;uniform float power,wideDay,thick;
const vec3 tR=vec3(.046,.108,.265),tO=vec3(.018,.042,.003);const float tM=.014;
#define HR (.00126*thick)
#define HM (.00034*thick)
#define TOP (.0157*thick)
// How much more air a slanted ray meets than one straight up.
float chap(float X,float c){float k=sqrt(1.5708*X);if(c>=0.)return k/((k-1.)*c+1.);float s=sqrt(max(0.,1.-c*c)),x0=X*s;return 2.*sqrt(1.5708*x0)*exp(min(30.,X-x0))-k/((k-1.)*-c+1.);}
vec3 sunLeft(vec3 p){
 float r=length(p),h=max(0.,r-1.),c=dot(p,sun)/r,d=r*sqrt(max(0.,1.-c*c)),lit=c>0.?1.:smoothstep(.9992-wideDay*.5,1.0016+wideDay*.5,d);
 if(lit<=0.)return vec3(0.);float ro=1.+.004*thick,q=min(.9975,r*r/(ro*ro)*(1.-c*c));
 float mR=exp(-h/HR)*chap(r/HR,max(c,-.35)),mM=exp(-h/HM)*chap(r/HM,max(c,-.35));
 return lit*exp(-(tR*1.5*mR+tM*mM+tO/sqrt(1.-q)));
}
// Light the air throws towards the eye between a and b. left is what survives of whatever lies behind.
vec3 airLight(vec3 o,vec3 d,float a,float b,int n,bool limb,out vec3 left){
 float cs=dot(d,sun),pR=.0597*(1.+cs*cs),pM=.0796*(1.-.5776)/pow(1.5776-1.52*cs,1.5),mid=(a+b)*.5,hw=(b-a)*.5;vec3 od=vec3(0.),sum=vec3(0.);
 for(int i=0;i<n;i++){float x=(float(i)+.5)/float(n),t,dt;if(limb){float y=x*2.-1.;t=mid+hw*y*abs(y);dt=hw*4.*abs(y)/float(n);}else{t=a+(b-a)*(1.-(1.-x)*(1.-x));dt=(b-a)*2.*(1.-x)/float(n);}
  vec3 p=o+d*t;float h=length(p)-1.;float rR=exp(-h/HR)/HR,rM=exp(-h/HM)/HM;od+=(tR*rR+tM*rM)*dt;vec3 s=sunLeft(p);
  sum+=s*exp(-od)*(tR*rR*(pR+.012)+tM*rM*(pM+.01))*dt;}
 left=exp(-od);return sum*power*3.1416;
}`;
const vertexShader='varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

const ground=/* glsl */`precision highp float;
varying vec3 vP;uniform sampler2D day,night,land,cloud,noise;uniform float drift,lights,clouds,clock,moon,pops;uniform vec4 clear[2];${air}
vec2 dX,dY;
vec2 uvOf(vec3 p){return vec2(atan(-p.z,p.x+1e-7)*.15915494+.5,asin(clamp(p.y,-1.,1.))*.31830989+.5);}
void slopes(vec2 uv){dX=dFdx(uv);dY=dFdy(uv);dX.x-=floor(dX.x+.5);dY.x-=floor(dY.x+.5);dX=clamp(dX,-.08,.08);dY=clamp(dY,-.08,.08);}
vec4 tex(sampler2D t,vec2 uv){return textureGrad(t,uv,dX,dY);}
float fine=0.;
// Cloud amount. Far away it is the picture alone; close by, noise breaks it into cells.
float cloudAt(vec3 p,float blur){vec2 uv=uvOf(p)+vec2(drift,0.);float c=textureGrad(cloud,uv,dX*blur,dY*blur).r;
 if(fine>.01){vec2 q=uv*vec2(2.,1.)*46.;float n=texture2D(noise,q).r*.6+texture2D(noise,q*3.7).r*.4;c*=mix(1.,.45+1.15*n,fine);}
 for(int i=0;i<2;i++)if(clear[i].w>0.)c*=smoothstep(clear[i].w*.55,clear[i].w*1.6,distance(p,clear[i].xyz));
 return c*clouds;}
void main(){
 vec3 n=normalize(vP),V=normalize(eyeAt-n);vec2 uv=uvOf(n);slopes(uv);float mu=dot(n,sun),nv=max(.001,dot(n,V));
 float px=length(dX*vec2(8192.,4096.));fine=1.-smoothstep(.25,1.1,px);
 vec3 east=normalize(vec3(-n.z,0.,n.x)+vec3(1e-6,0.,0.)),north=cross(east,n);east=-east;north=normalize(cross(n,east));
 // Mountains.
 float h0=tex(land,uv).r,sea=1.-smoothstep(.05,.15,h0);vec2 st=vec2(1./4096.,1./2048.)*max(1.,px*.4);float cl=max(.12,cos((uv.y-.5)*3.14159));
 float hx=max(.172,textureGrad(land,uv+vec2(st.x,0.),dX,dY).r)-max(.172,textureGrad(land,uv-vec2(st.x,0.),dX,dY).r),hy=max(.172,textureGrad(land,uv+vec2(0.,st.y),dX,dY).r)-max(.172,textureGrad(land,uv-vec2(0.,st.y),dX,dY).r);
 vec3 gn=normalize(n-(east*hx/(st.x*12.566*cl)+north*hy/(st.y*6.2832))*.0105*(1.-sea));
 vec3 base=tex(day,uv).rgb;base=mix(base,base*base*1.4,.18)*mix(vec3(1.16,1.06,.98),vec3(.55,.8,1.25),sea);
 if(fine>.01)base*=1.+fine*.55*(texture2D(noise,uv*vec2(2.,1.)*150.).r-.5)*(1.-sea);
 // Clouds sit a little above the ground, so they slide over it as the eye moves.
 const float up=.0022;float b=nv,s=-b+sqrt(b*b+(1.+up)*(1.+up)-1.);vec3 cp=normalize(n+V*s);
 float c=cloudAt(cp,1.),op=smoothstep(.06,.72,c);
 vec3 T0=sunLeft(n*1.0002),flatSun=normalize(sun-n*mu+1e-5);
 float shade=1.;if(mu>-.05){vec3 sp=normalize(n+sun*min(.02,up/max(.09,mu)));shade=1.-.82*smoothstep(.08,.75,cloudAt(sp,1.6));}
 float lam=mix(max(0.,mu),max(0.,dot(gn,sun)),smoothstep(-.02,.12,mu)),soft=smoothstep(-wideDay,wideDay,mu);if(wideDay>.02)lam=mix(lam,.32*soft+max(0.,mu)*.68,min(1.,wideDay*3.));
 vec3 sky=vec3(.055,.095,.17)*smoothstep(-.12,.3,mu),col=base*(T0*lam*shade+sky)*power;
 // Sunlight on water: a bright path that breaks up on the waves.
 if(sea>.01&&mu>-.03){float w=texture2D(noise,uv*vec2(2.,1.)*90.).r-.5;vec3 wn=normalize(n+(east*w+north*(texture2D(noise,uv*vec2(2.,1.)*90.+.37).r-.5))*.05*fine),H=normalize(sun+V);float a=.055+.05*texture2D(noise,uv*vec2(2.,1.)*7.).r,nh=max(0.,dot(wn,H)),d=nh*nh*(a*a-1.)+1.,F=.02+.98*pow(1.-max(0.,dot(V,H)),5.);
  col+=sea*T0*power*shade*min(30.,a*a/(3.1416*d*d)*F*.32*min(1.,max(0.,mu)/nv+.1));}
 // Night. Lights come out as the sun goes down, and thin cloud lets some through.
 float dark=1.-smoothstep(-.13,.015,mu);
 if(dark>0.){float L=tex(night,uv).r,wide=textureLod(night,uv,5.).r;
  if(fine>.01){vec2 q=uv*vec2(2.,1.);float g=texture2D(noise,q*210.).g*.62+texture2D(noise,q*571.).g*.38;L*=mix(1.,g*2.1,fine*.85);}
  float e=L*L*(1.+3.6*L*L);float tone=texture2D(noise,uv*vec2(2.,1.)*9.).b;
  vec3 lamp=mix(vec3(1.,.5,.16),vec3(1.,.74,.42),smoothstep(.12,.75,L));lamp=mix(lamp,vec3(.86,.93,1.),smoothstep(.72,.9,tone)*.55);
  float thru=1.-op*.86;vec3 lit=lamp*e*lights*2.3*thru+vec3(1.,.55,.24)*wide*wide*lights*(.35+1.5*op);
  col+=lit*dark;
  col+=(base*vec3(.33,.46,.66)/(1.+1.6*base.g)+vec3(.012,.016,.026))*moon*dark*(1.-op*.6);}
 // The clouds themselves, lit from the side the sun is on.
 if(op>.001){float ref=mu>-.12?cloudAt(normalize(cp+flatSun*.0045),1.8):c,side=clamp((c-ref)*2.6,-.6,1.),cm=mu+.028;vec3 Tc=sunLeft(cp*(1.+up*2.)),w=Tc*(max(0.,cm)*.82+.18*smoothstep(-.03,.12,cm))*(1.+side*mix(.95,.55,smoothstep(0.,.6,mu)))*mix(.66,1.,op);
  if(wideDay>.02)w=mix(w,Tc*(.3*soft+.5*max(0.,mu)),min(1.,wideDay*3.));
  float under=textureLod(night,uv,4.).r;vec3 cc=w*power*.78+sky*1.5*power*.6+vec3(1.,.56,.26)*under*under*lights*.75*dark+vec3(.5,.62,.9)*moon*.42*dark*(.6+.4*c);
  for(int i=0;i<2;i++){float k=pops+float(i)*7.31,q=floor(k),f=fract(k);vec3 at=normalize(sin(vec3(q*12.9,q*4.1+1.,q*7.7+2.))*vec3(1.,.28,1.));float dd=distance(cp,at);cc+=vec3(.75,.85,1.)*dark*exp(-dd*dd*900.)*step(.55,c+.25)*step(f,.32)*(.5+.5*sin(f*90.))*2.4;}
  col=mix(col,cc,op*.96);}
 float a=-dot(eyeAt,-V),disc,t1=length(eyeAt-n);{float bb=dot(eyeAt,-V);disc=bb*bb-dot(eyeAt,eyeAt)+(1.+TOP)*(1.+TOP);a=max(0.,-bb-sqrt(max(0.,disc)));}
 vec3 left,add=airLight(eyeAt,-V,a,t1,STEPS,false,left);
 // Half of what the air takes out of a beam still arrives, a little blurred.
 col=col*mix(left,vec3(1.),.35)+add;gl_FragColor=vec4(col.r>=0.&&col.r<1e5?col:vec3(0.),1.);
}`;
const shell=/* glsl */`precision highp float;
varying vec3 vP;uniform sampler2D noise;uniform float glow,aurora,clock;${air}
void main(){
 vec3 d=normalize(vP-eyeAt);float b=dot(eyeAt,d),q=dot(eyeAt,eyeAt),disc=b*b-q+(1.+TOP)*(1.+TOP);if(disc<0.)discard;disc=sqrt(disc);
 vec3 left,add=airLight(eyeAt,d,max(0.,-b-disc),-b+disc,LIMB,true,left);
 // A faint green line of glowing oxygen high above the night side.
 float th=sqrt(max(0.,q-b*b))-1.,nightly=1.-smoothstep(-.12,.06,dot(normalize(eyeAt-d*b),sun));vec3 mid=normalize(eyeAt-d*b);
 add+=vec3(.32,.62,.3)*glow*nightly*(exp(-sq((th-.0108*thick)/(.0012*thick)))+.16*smoothstep(0.,.002,th)*smoothstep(.0108*thick,.003,th));
 if(aurora>0.)for(int i=0;i<6;i++){float t=-b+disc*(float(i)/2.5-1.);vec3 p=eyeAt+d*t;float r=length(p);vec3 u=p/r;float ml=abs(dot(u,normalize(vec3(.05,1.,.16)))),band=exp(-sq((ml-.925)/.011)),lon=atan(u.z,u.x)*3.;float w=texture2D(noise,vec2(lon*.6+clock*.004,ml*2.)).r;w=smoothstep(.42,.8,w)*(1.-smoothstep(-.2,.05,dot(u,sun)));float hh=(r-1.)/thick;add+=aurora*band*w*(vec3(.16,1.,.42)*smoothstep(.009,.0125,hh)*smoothstep(.0155,.012,hh)*.12+vec3(.7,.12,.4)*smoothstep(.0125,.0157,hh)*.03);}
 gl_FragColor=vec4(add.r>=0.&&add.r<1e5?add:vec3(0.),1.);
}`;

// A small tile of three patterns: soft clouds, scattered street lights, wide patches.
function noiseTile(n=256){
 let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,grid=k=>{const g=Array.from({length:k*k},r);return (x,y)=>{const X=x*k,Y=y*k,i=Math.floor(X),j=Math.floor(Y),f=t=>t*t*(3-2*t),u=f(X-i),v=f(Y-j),a=(p,q)=>g[((q%k)+k)%k*k+((p%k)+k)%k];return (a(i,j)*(1-u)+a(i+1,j)*u)*(1-v)+(a(i,j+1)*(1-u)+a(i+1,j+1)*u)*v}};
 const o=[4,8,16,32,64].map(grid),wide=[3,6].map(grid),d=new Uint8Array(n*n*4),dots=new Float32Array(n*n);
 for(let i=0;i<n*n*.16;i++){const x=r()*n|0,y=r()*n|0,a=Math.pow(r(),2.4)*3+.25;for(const [p,q,w] of [[0,0,1],[1,0,.35],[-1,0,.35],[0,1,.35],[0,-1,.35]])dots[((y+q+n)%n)*n+(x+p+n)%n]+=a*w}
 for(let k=0;k<26;k++){let x=r()*n,y=r()*n,a=r()*6.28;for(let i=0;i<130;i++){a+=(r()-.5)*.25;x+=Math.cos(a);y+=Math.sin(a);dots[(((y|0)%n+n)%n)*n+((x|0)%n+n)%n]+=.7}}
 let m=0;for(const v of dots)m+=v;m/=n*n;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,k=(j*n+i)*4;let v=0,a=.5;for(const f of o){v+=f(x,y)*a;a*=.55}d[k]=255*Math.min(1,Math.max(0,(v/1.03-.5)*1.7+.5));d[k+1]=Math.min(255,dots[j*n+i]/m*122);d[k+2]=255*(wide[0](x,y)*.6+wide[1](x,y)*.4);d[k+3]=255}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}
const shrink=(img,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:w<2000}).drawImage(img,0,0,w,h);return c};

export async function makeGlobe(ctx){
 const [day,night,land,cloud,milky,stars]=await Promise.all([picture('near-day.webp',true),picture('near-night.webp',false),picture('near-land.webp',false),picture('near-cloud.webp',false),picture('near-milky.webp',true),json('near-stars.json')]);
 const most=ctx.rend.capabilities.maxTextureSize;
 for(const t of [night,land,cloud])if(t.format!==T.RedFormat){t.format=T.RedFormat;t.needsUpdate=true}
 if((ctx.small||most<8192)&&night.image.width>4096){night.image=shrink(night.image,4096,2048);night.needsUpdate=true}
 const look=shrink(land.image,720,360).getContext('2d').getImageData(0,0,720,360).data,lamps=shrink(night.image,720,360).getContext('2d').getImageData(0,0,720,360).data;
 const read=(d,lat,lon)=>d[(Math.min(359,Math.max(0,Math.round((90-lat)*2)))*720+((Math.round((lon+180)*2)%720)+720)%720)*4]/255;
 const U={sun:{value:new T.Vector3(1,0,0)},eyeAt:{value:new T.Vector3(0,0,2)},power:{value:2.5},wideDay:{value:0},thick:{value:1.75},noise:{value:noiseTile()},clock:{value:0},
  day:{value:day},night:{value:night},land:{value:land},cloud:{value:cloud},drift:{value:0},lights:{value:1},clouds:{value:1},moon:{value:.09},pops:{value:0},clear:{value:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)]},glow:{value:.014},aurora:{value:1}};
 const group=new T.Group(),mat=(o)=>new T.ShaderMaterial({uniforms:U,vertexShader,...o});
 const ball=new T.Mesh(new T.SphereGeometry(1,ctx.small?144:200,ctx.small?96:128),mat({fragmentShader:ground,defines:{STEPS:ctx.small?5:8}}));ball.scale.setScalar(RADIUS);ball.renderOrder=-5;
 const top=.0157*1.75+.0002,skin=new T.Mesh(new T.SphereGeometry(1+top*1.02,200,128),mat({fragmentShader:shell,defines:{LIMB:ctx.small?10:16},side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));skin.scale.setScalar(RADIUS);skin.renderOrder=-4;
 group.add(ball,skin);for(const o of [ball,skin])o.frustumCulled=false;
 // The sky: real stars in their real places, the Milky Way, the sun and the Moon.
 const heaven=new T.Group(),N=stars.length/4,p=new Float32Array(N*3),c=new Float32Array(N*4),v=new T.Vector3();
 for(let i=0;i<N;i++){const [ra,dec,bv,m]=[stars[i*4]/50,stars[i*4+1]/50,stars[i*4+2]/20,stars[i*4+3]/20];toVec([dec,ra],1,v).toArray(p,i*3);
  const t=4600*(1/(.92*bv+1.7)+1/(.92*bv+.62)),k=T.MathUtils.clamp((t-3000)/9000,0,1);c.set([1.25-.5*k,1-.12*Math.abs(k-.35),.55+.8*k,Math.pow(10,-.4*(m-1.2))],i*4)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('tint',new T.BufferAttribute(c,4));
 const seen={value:1},dots=new T.Points(g,new T.ShaderMaterial({uniforms:{seen,far:{value:300},dpr:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'attribute vec4 tint;uniform float far,dpr;varying vec4 vT;void main(){vT=tint;vec4 q=modelViewMatrix*vec4(position*far,1.);gl_Position=projectionMatrix*q;gl_PointSize=dpr*clamp(1.5+1.5*sqrt(tint.a),1.6,4.2);}',
  fragmentShader:'varying vec4 vT;uniform float seen;void main(){vec2 e=gl_PointCoord-.5;float k=exp(-dot(e,e)*14.);gl_FragColor=vec4(vT.rgb*k*min(5.,.16+vT.a*1.5)*seen,1.);}'}));
 const far=new T.Mesh(new T.SphereGeometry(320,48,32),new T.ShaderMaterial({uniforms:{seen,map:{value:milky}},side:T.BackSide,depthWrite:false,vertexShader,
  fragmentShader:'varying vec3 vP;uniform sampler2D map;uniform float seen;void main(){vec3 n=normalize(vP);vec2 uv=vec2(.5-atan(-n.z,n.x)*.15915494,asin(n.y)*.31830989+.5);vec3 c=textureLod(map,uv,0.).rgb;gl_FragColor=vec4(c*c*.85*seen,1.);}'}));
 dots.frustumCulled=far.frustumCulled=false;far.renderOrder=-9;dots.renderOrder=-8;heaven.add(far,dots);
 const flare={value:1},disc=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{flare,hue:{value:new T.Vector3(1,1,1)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 q;void main(){q=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;uniform float flare;uniform vec3 hue;void main(){float r=length(q);if(r>1.)discard;float core=1.-smoothstep(.028,.036,r),halo=pow(max(0.,1.-r),7.)*.16+exp(-r*34.)*2.2;gl_FragColor=vec4(hue*(core*60.+halo*flare),1.);}'}));disc.scale.setScalar(80);disc.renderOrder=-7;
 const moonAt=new T.Vector3(.7,.25,-.66).normalize(),moon=new T.Mesh(new T.SphereGeometry(1.35,40,28),new T.ShaderMaterial({uniforms:{sunW:{value:new T.Vector3()},noise:U.noise},vertexShader:'varying vec3 vN;void main(){vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vN;uniform vec3 sunW;uniform sampler2D noise;void main(){vec3 n=normalize(vN);float m=texture2D(noise,n.xy*.42+.3).b*.6+texture2D(noise,n.xy*1.3).r*.4;float l=max(0.,dot(n,sunW));gl_FragColor=vec4(vec3(1.,.97,.92)*(pow(l,.7)*(.42+.75*smoothstep(.3,.62,m))*1.15+.006),1.);}'}));
 // The sun's own colour fades and reddens as the edge of the Earth takes it.
 const a=new T.Vector3(),b=new T.Vector3(),inv=new T.Quaternion(),sunW=new T.Vector3();
 function update(dt,time,cam,sunEarth){
  U.sun.value.copy(sunEarth).normalize();group.updateMatrixWorld();inv.copy(group.quaternion).invert();
  U.eyeAt.value.copy(cam.position).sub(group.position).applyQuaternion(inv).divideScalar(RADIUS);U.clock.value=time;U.drift.value=(U.drift.value+dt*.000035)%1;U.pops.value=time*.31;
  sunW.copy(U.sun.value).applyQuaternion(group.quaternion);
  heaven.position.copy(cam.position);heaven.updateMatrixWorld(true);disc.position.copy(cam.position).addScaledVector(sunW,300);disc.quaternion.copy(cam.quaternion);
  moon.position.copy(cam.position).addScaledVector(moonAt,280);moon.material.uniforms.sunW.value.copy(sunW);
  // How much of the sun this eye can see, and through how much air.
  a.copy(U.eyeAt.value);const r=a.length(),k=a.dot(U.sun.value)/r,d=k>0?9:r*Math.sqrt(1-k*k),h=(d-1)/(.00126*U.thick.value),o=k>0?0:Math.exp(-Math.max(0,h))*56,see=k>0?1:T.MathUtils.smoothstep(d,.9985,1.0012);
  disc.material.uniforms.hue.value.set(Math.exp(-o*.046),Math.exp(-o*.108),Math.exp(-o*.265)).multiplyScalar(see);G.sunSeen=see;G.sunHue.copy(disc.material.uniforms.hue.value)
 }
 const dpr=()=>ctx.rend.getPixelRatio()*Math.max(.8,ctx.rend.domElement.height/900);
 const G={group,ball,skin,heaven,disc,moon,moonAt,U,seen,flare,update,sunW,sunSeen:1,sunHue:new T.Vector3(1,1,1),water:(lat,lon)=>read(look,lat,lon)<.1&&Math.abs(lat)<78,height:(lat,lon)=>Math.max(0,read(look,lat,lon)-.17),lamps:(lat,lon)=>read(lamps,lat,lon),
  add(sc){sc.add(group,heaven,disc,moon);dots.material.uniforms.dpr.value=dpr()},dispose(){for(const t of [day,night,land,cloud,milky])t.dispose();U.noise.value.dispose()}};
 return G
}
