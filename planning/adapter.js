// F-204 dimensional study. World units are millimetres. The body is a closed
// mesh with separate surface paths on its face, bores, seats and side walls.
import * as T from 'three'
const PI=Math.PI, V=(...p)=>new T.Vector3(...p)

function workpiece(){
 const vertices=[],normals=[],surfaces=[]
 // Quarter arcs joined by the straight sections of the profile. Zero spans
 // produce exact circles or obrounds instead of a rectangular approximation.
 function profile(x,z,sx,sz,r,n) {
  const points=[]
  for(let q=0;q<4;q++){
   const cx=x+(q===0||q===3?sx:-sx),cz=z+(q<2?sz:-sz)
   for(let j=0;j<=n;j++){
    if(j===n&&(q%2?sz:sx)===0)continue
    let a=(q+j/n)*PI*.5,dx=Math.cos(a),dz=Math.sin(a)
    points.push([cx+r*dx,cz+r*dz,dx,dz])
   }
  }
  return (y,dr,radial,up)=>points.map(([px,pz,dx,dz])=>[px+dx*dr,y,pz+dz*dr,radial*dx,up,radial*dz])
 }
 function triangle(a,b,c,kind) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2]
  const dir=(y*k-z*j)*a[3]+(z*i-x*k)*a[4]+(x*j-y*i)*a[5]
  for(const p of dir<0?[a,c,b]:[a,b,c]) {
   vertices.push(p[0],p[1],p[2]);normals.push(p[3],p[4],p[5]);surfaces.push(kind)
  }
 }
 function band(a,b,kind) {
  for(let i=0;i<a.length;i++) {
   const j=(i+1)%a.length
   triangle(a[i],b[i],b[j],kind);triangle(a[i],b[j],a[j],kind)
  }
 }
 function web(outline,openings,kind){
  const project=ring=>ring.map(p=>new T.Vector2(p[0],p[2]))
  const v=[outline,...openings].flat()
  const triangles=T.ShapeUtils.triangulateShape(project(outline),openings.map(project))
  for(const [a,b,c] of triangles)triangle(v[a],v[b],v[c],kind)
 }
 // Rounded lead-ins have smoothly varying analytic normals. Chamfer highlights
 // therefore remain continuous even in a detail view at a grazing angle.
 function lead(curve,y,width,outer=1,side=1,kind=6){
  let top=curve(y,-outer*width,0,side),last=top
  for(let j=1;j<=5;j++){
   let a=j*PI/10
   let r=curve(y-side*width*(1-Math.cos(a)),outer*width*(Math.sin(a)-1),outer*Math.sin(a),side*Math.cos(a))
   band(last,r,kind);last=r
  }
  return [top,last]
 }
 const upper=[],lower=[]
 const perimeter=profile(0,0,44.7,24.7,5.3,22)
 const [cap,edge]=lead(perimeter,10,.57),[back,heel]=lead(perimeter,-10,.42,1,-1)
 band(edge,heel,1)
 function through(hole,level,rad,kind){
  const [lip,inner]=lead(hole,level,rad,-1),[exit,base]=lead(hole,-10,.24,-1,-1)
  band(inner,base,kind)
  lower.push(exit)
  return lip
 }
 upper.push(through(profile(0,0,0,0,21,68),10,.65,2))
 for(const sign of [-1,1]){
  // Each obround opens through a shallow, separately surfaced pocket.
  const rim=profile(sign*32,0,2,10,5.8,26)
  const [outline,side]=lead(rim,10,.21,-1)
  upper.push(outline)
  const seat=rim(9.32,0,-1,0)
  band(side,seat,5)
  const slot=through(profile(sign*32,0,0,7,4,28),9.32,.34,5)
  web(rim(9.32,0,0,1),[slot],3)
  for(const end of [-1,1]){
   const sink=profile(sign*41,end*21,0,0,4.15,25)
   const [mouth,wall]=lead(sink,10,.24,-1)
   upper.push(mouth)
   band(wall,sink(9.04,0,-1,0),4)
   const bolt=through(profile(sign*41,end*21,0,0,3.3,25),9.04,.18,4)
   band(sink(9.04,0,0,1),bolt,3)
  }
 }
 web(cap,upper,0)
 web(back,lower,7)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('process',new T.Float32BufferAttribute(surfaces,1))
 geo.computeBoundingSphere()
 return geo
}

const vertexShader=`
attribute float process;
varying vec3 partPt, worldPt, normalW;
varying float surface;
void main(){
  partPt=position;
  worldPt=(modelMatrix*vec4(position,1.)).xyz;
  normalW=normalize(mat3(modelMatrix)*normal);
  surface=process;
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPt,1.);
}
`
const common=`
float boxDistance(vec2 p,vec2 halfFlat,float radius){
 vec2 d=abs(p)-halfFlat;
 return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-radius;
}
float noiseHash(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
`
const aluminum=`
uniform float clock;
varying vec3 partPt,worldPt,normalW;
varying float surface;
`+common+`
float stripe(float x,float width,float softness){
 return 1.-smoothstep(width,width+softness,abs(x));
}
float machining(float a) {
 return sin(6.283185*a)*(1.-smoothstep(.21,.7,fwidth(a)));
}
vec3 lightBox(vec3 ray,vec3 p,float blur){
 // Vertical white softboxes, the wafer-thin warm strips and the dark
 // spaces between them are reflected along every turned radius.
 vec3 r=normalize(ray+p*.0039);
 float phase=clock*.28;
 float ax=atan(r.x,r.z)+.08*sin(phase);
 float rim=1.-smoothstep(.1,.9,r.y);
 vec3 v=vec3(.055,.060,.069);
 v+=vec3(.84,.92,1.)*rim*(.17*stripe(ax+1.53,.29,.14+blur)+.36*stripe(ax-.91,.07,.2+blur)+.39*stripe(ax+2.82,.1,.37+blur));
 v+=vec3(1.,.82,.68)*rim*(.37*stripe(ax+1.1,.025,.09+blur)+.79*stripe(ax-1.83,.01,.042+blur)+.21*stripe(ax-.44,.04,.12+blur));
 v+=vec3(.9,.95,1.)*.35*stripe(r.x+.73,.006,.044+blur);
 v+=vec3(.72,.86,1.)*.36*stripe(r.x-.42,.002,.066+blur);
 v+=vec3(.9,.91,1.)*.13*stripe(r.y+.35,.015,.09+blur);
 v+=vec3(.28,.3,.34)*smoothstep(.36,.94,r.y);
 v+=vec3(1.,.97,.91)*.76*stripe(r.z+.44,.036,.08+blur)*smoothstep(.22,.56,r.y);
 return v;
}
void main(){
 vec3 N=normalize(normalW),V=normalize(cameraPosition-worldPt);
 vec3 R=reflect(-V,N);
 vec2 p=partPt.xz;
 vec2 notch=vec2(abs(p.x)-32.,p.y);
 float dist=length(p);
 float bevel=1.-abs(N.y);
 float wall=step(.5,surface)*float(abs(N.y)<.12);
 float depth=smoothstep(-10.,10.,partPt.y);
 float rPocket=boxDistance(notch,vec2(2.,10.),5.8);
 float rHole=length(abs(p)-vec2(41.,21.));
 // End-mill scallops and turning marks are evaluated in part space. Pixel
 // derivatives taper the finest lines to avoid shimmer during inspection.
 float seat=1.-step(.35,abs(surface-3.));
 float outer=1.-step(.35,abs(surface-1.));
 float bevelled=1.-step(.35,abs(surface-6.));
 float t=dist;
 vec2 brush=normalize(p+vec2(.01));
 if(seat>.5){
  t=abs(p.y)>16.?rHole:rPocket;
  brush=normalize(notch-clamp(notch,vec2(-2.,-10.),vec2(2.,10.))+vec2(.002));
 }
 if(abs(N.y)<.95)t=partPt.y;
 float a=atan(brush.x,brush.y);
 float g=noiseHash(floor(vec2(t*22.,a*119.)));
 float lines=machining(t*5.92+.016*sin(a*7.)+.038*sin(t*.7))*.045
    +machining(t*10.51+g*.051)*.052+machining(t*2.19)*.019;
 float sweepLen=length(p+vec2(46.,-83.));
 float feed=machining(sweepLen*5.27)*.03+machining(sweepLen*2.43)*.018;
 float frosting=(noiseHash(floor(p*28.))-.5)*.103;
 float grain=(.075*machining(t*1.12)+.047*machining(t*.79)+.068*machining(sweepLen*1.56))*(1.-wall)+lines+frosting*(1.-wall)+feed*(1.-seat)*(1.-wall)+.033*(g-.5);
 vec3 lightDir=normalize(vec3(-.54+.18*sin(clock*.22),.94,-.63));
 vec2 axis=normalize(V.xz+lightDir.xz+vec2(.001));
 float shine=abs(dot(brush,axis));
 float ribbon=pow(shine,9.);
 float turn=sin(2.*a+1.42+.23*sin(clock*.32));
 vec3 cooler=vec3(.82,.91,1.),warmer=vec3(1.,.86,.73);
 float scan=p.x*.014+p.y*.01+V.x*.48+.14*sin(clock*.28);
 vec3 broad=vec3(.115,.124,.14)+vec3(.096,.092,.091)*stripe(scan+.54,.08,.43)
     +vec3(.135,.129,.115)*stripe(scan-.49,.025,.41);
 broad+=vec3(.052,.046,.038)*(turn+.5)+vec3(.18,.20,.23)*ribbon;
 broad+=.079*vec3(.96,.92,.91)*stripe(dot(p,vec2(-.011,.015))-.18+.093*cos(clock*.25),.03,.32);
 broad+=vec3(.23,.25,.28)*pow(1.-abs(dot(N,V)),3.);
 float flutes=sin(4.*a+1.+.22*sin(clock*.36)+.085*dist);
 broad*=1.+.19*flutes+.15*turn;
 broad+=.105*cooler*stripe(p.x*.017+p.y*.012-.11+.17*sin(clock*.31),.025,.26);
 broad*=1.+grain*(1.12+seat*.96);
 broad*=1.-seat*.14;
 float nearCorner=min(abs(abs(p.x)-50.),abs(abs(p.y)-30.));
 broad*=.89+.11*smoothstep(0.,2.,nearCorner);
 vec3 env=lightBox(R,worldPt,bevelled>.5?.035:.105);
 vec3 wallColor=env*(.19+.49*depth+.14*outer);
 // Directional gradients on flat side walls break up the uninterrupted stock.
 float x=partPt.x*.015+V.x*.5+.085*sin(clock*.31);
 vec3 silk=vec3(.034,.037,.043)+.105*cooler*stripe(x+.27,.012,.28)
     +.27*warmer*stripe(x+.589,.02,.24)+.134*warmer*stripe(x-.038,.02,.19)
     +.077*cooler*stripe(x-.554,.033,.17);
 wallColor=mix(wallColor,silk*(.52+.48*depth)+.124*env,outer*.87);
 wallColor*=1.+2.2*grain;
 wallColor*=.63+.37*smoothstep(-10.,-3.,partPt.y);
 if(surface>3.5&&surface<5.5)wallColor*=.42+.58*smoothstep(1.,10.,partPt.y);
 vec3 m=mix(broad,wallColor,smoothstep(.02,.75,bevel));
 if(bevelled>.5){
  float glint=pow(max(0.,dot(N,normalize(V+lightDir))),52.);
  m=mix(m,env*(1.5+grain)+vec3(.108,.114,.12)+1.15*glint,.87);
  m+=.42*vec3(1.,.98,.91)*stripe(N.y-.68,.03,.22);
  m*=.67+.33*depth;
 }
 if(surface>6.5)m*=.55;
 gl_FragColor=vec4(max(vec3(0.),m),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
const floorVertex=`
varying vec3 worldPt;
void main(){
 worldPt=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(worldPt,1.);
}
`
const floorFrag=`
varying vec3 worldPt;
uniform mat4 inverseRoot;
`+common+`
float ruler(vec2 p){
 vec2 gx=abs(fract(p-.5)-.5)/max(vec2(.00001),fwidth(p));
 return 1.-smoothstep(.12,.96,min(gx.x,gx.y));
}
float stock(vec2 v){
 float body=boxDistance(v,vec2(44.7,24.7),5.3);
 float optical=length(v)-21.;
 float mount=length(abs(v)-vec2(41.,21.))-3.3;
 float slot=boxDistance(vec2(abs(v.x)-32.,v.y),vec2(0.,7.),4.);
 return max(body,-min(optical,min(mount,slot)));
}
void main(){
 vec3 w=(inverseRoot*vec4(worldPt,1.)).xyz;
 vec2 p=w.xz;
 float dist=length(p);
 float darken=1.-smoothstep(30.,142.,dist);
 vec3 dark=vec3(.0063,.0086,.0111);
 float contact=stock(p);
 float outer=boxDistance(p,vec2(44.7,24.7),5.3);
 float broad=stock(p+vec2(-2.,-3.));
 float ambient=.21+.79*smoothstep(-3.,9.,contact);
 ambient*=.56+.44*smoothstep(1.,18.,broad);
 float key=exp(-length((p-vec2(-27.,32.))*vec2(.015,.016)));
 vec3 background=dark+darken*vec3(.011,.0145,.018)+vec3(.016,.019,.022)*key;
 float grid=ruler(p/4.)*.0078+ruler(p/20.)*.0075;
 float fade=1.-smoothstep(.6,1.0,length(fwidth(p/4.)));
 background+=vec3(.63,.89,1.)*grid*fade*darken;
 vec3 view=normalize((inverseRoot*vec4(cameraPosition,1.)).xyz-w);
 vec2 ray=-view.xz/max(.08,view.y);
 float rim1=1.-smoothstep(-6.,7.,stock(p+ray*5.));
 float rim2=1.-smoothstep(-9.,11.,stock(p+ray*14.));
 float haze=exp(-max(0.,contact)*.13)*(.026*rim1+.019*rim2)*smoothstep(-4.,2.,outer);
 background+=haze*vec3(.94,.95,1.);
 background*=ambient;
 background*=.92+.16*noiseHash(floor(p*22.));
 gl_FragColor=vec4(background,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`

export function createAdapter(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1.4,1,1600),root=new T.Group()
 scene.background=new T.Color(0x101416)
 scene.add(root)
 const radius=213,theta=.224,elevation=.813
 camera.position.set(Math.cos(elevation)*Math.sin(theta),Math.sin(elevation),Math.cos(elevation)*Math.cos(theta)).multiplyScalar(radius)
 camera.lookAt(0,0,0)
 camera.updateMatrixWorld()
 const clock={value:0},inverseRoot={value:new T.Matrix4()}
 const body=new T.Mesh(workpiece(),new T.ShaderMaterial({
  uniforms:{clock},vertexShader,fragmentShader:aluminum
 }))
 body.name='F-204   /   revision C'
 root.add(body)
 const stage=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.ShaderMaterial({
  uniforms:{inverseRoot},vertexShader:floorVertex,fragmentShader:floorFrag
 }))
 stage.rotation.x=-Math.PI/2;stage.position.y=-10.025;scene.add(stage)
 const anchors={
  slot:V(-36,9.32,2),rightSlot:V(36,9.32,2),hole:V(41,10,-21),nearHole:V(41,10,21),
  bore:V(-8,10,19.416),center:V(0,10,0),leftBack:V(-50,10,-30),rightBack:V(50,10,-30),
  rightFront:V(50,10,30),leftFront:V(-50,10,30),base:V(50,-10,30)
 }
 function update(time,dt){
  clock.value=time
  root.updateWorldMatrix(true,false)
  inverseRoot.value.copy(root.matrixWorld).invert()
 }
 return {scene,camera,root,anchors,update}
}
