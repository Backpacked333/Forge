// Linear HDR to display, with depth-based contact shadows, reflected floor light
// and selective optical defocus for the tracking camera.
import * as T from 'three'
export function finish(rr){
 if(!rr.extensions.has('EXT_color_buffer_float'))return null
 const board=new T.WebGLRenderTarget(32,32,{type:T.HalfFloatType,depthBuffer:true,samples:0,depthTexture:new T.DepthTexture(32,32,T.UnsignedIntType)})
 const u={src:{value:board.texture},deep:{value:board.depthTexture},res:{value:new T.Vector2()},proj:{value:new T.Matrix4()},ip:{value:new T.Matrix4()},eyeToWorld:{value:new T.Matrix4()},lens:{value:new T.Vector4()}}
 const pass=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 uvP;void main(){uvP=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D src,deep;uniform mat4 ip,proj,eyeToWorld;uniform vec2 res;uniform vec4 lens;varying vec2 uvP;
 vec3 pos(vec2 s){vec4 v=ip*vec4(2.*s-1.,texture2D(deep,s).r*2.-1.,1.);return v.xyz/v.w;}
 vec3 nz(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
 vec3 radiance(vec2 uv){return min(vec3(10.),texture2D(src,uv).rgb);}
 void main(){
 vec2 uv=uvP,dp=1./res;vec3 color=radiance(uv),p=pos(uv);
 vec3 dx=nz(pos(uv+vec2(dp.x,0.))-p,p-pos(uv-vec2(dp.x,0.)));
 vec3 dy=nz(pos(uv+vec2(0.,dp.y))-p,p-pos(uv-vec2(0.,dp.y)));
 vec3 norm=normalize(cross(dx,dy)+vec3(1.e-14));
 float z=max(.21,-p.z),ps=clamp(.2*proj[1][1]*res.y/z,4.,95.);
 float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
 vec2 d=vec2(cos(offset),sin(offset));float occ=0.;vec3 glow=vec3(0.);
 mat2 rot=mat2(-.73736888,.67549029,-.67549029,-.73736888);
 int ns=int(lens.z);
 if(z<95.){
 for(int i=0;i<24;i++){
  if(i>=ns)break;
  float a=(float(i)+.5)/lens.z;
  vec2 tap=uv+dp*d*(1.45+a*a*ps);
  vec3 delta=pos(tap)-p;float dis=length(delta);
  float vis=max(0.,(dot(norm,delta)-.0035)/max(.002,dis)-.057);
  occ+=vis*(1.-smoothstep(.014,.71,dis));
  if(i<8)glow+=clamp(radiance(uv+d*dp*(float(i)*res.y*.00186+1.))-1.12,0.,3.7);
  d=rot*d;
 }}
 float atten=clamp(1.-occ*2.92/lens.z,.32,1.);
 vec3 wp=(eyeToWorld*vec4(p,1.)).xyz;
 if(lens.w>.5&&abs(wp.y)<.008&&abs(wp.x)<15.49&&abs(wp.z)<9.99&&z<52.){
  vec3 up=vec3(eyeToWorld[0].y,eyeToWorld[1].y,eyeToWorld[2].y);
  vec3 ray=reflect(normalize(p),up);
  float fade=.185*(1.-.65*abs(dot(up,normalize(p))));
  for(int j=0;j<16;j++){
   float f=float(j)+.5;float stepD=.065+f*.095+f*f*.017;
   vec3 pp=p+ray*stepD;
   vec4 st=proj*vec4(pp,1.);
   vec2 q=st.xy/st.w*.5+.5;
   if(any(lessThan(q,vec2(.003)))||any(greaterThan(q,vec2(.997))))break;
   float depth=pos(q).z-pp.z;
   if(depth>-.012&&depth<.17+.043*f){
    vec2 b=dp*min(7.,.6+stepD*1.85);
    vec3 ref=radiance(q)*.34+.165*(radiance(q+b)+radiance(q-b)+radiance(q+vec2(-b.x,b.y))+radiance(q+vec2(b.x,-b.y)));
    color=mix(color,min(vec3(1.7),ref),fade*(1.-smoothstep(1.,5.,stepD)));break;
   }
  }
 }
 color*=atten;
 // Circle of confusion is computed from the distance of the orbit target.
 float blur=lens.y*clamp(1.36*abs(z-lens.x)/max(.4,z)-.19,0.,1.)*res.y*.0084;
 if(blur>.6){
   vec3 acc=color;float amount=1.;
   for(int i=0;i<16;i++){
    vec2 q=uv+dp*d*blur*sqrt((float(i)+.5)*.0625);
    float weight=1.-smoothstep(.02,.32,(z+pos(q).z)/z);
    acc+=weight*radiance(q)*atten;amount+=weight;d=rot*d;
   }
   color=mix(color,acc/amount,smoothstep(.6,2.,blur));
 }
 color+=glow*.018;
 color=mix(vec3(dot(color,vec3(.25,.65,.10))),color,1.067);
 gl_FragColor=vec4(max(color,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=clamp((gl_FragColor.rgb-.42)*1.072+.423,0.,1.);
 }`})
 const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,.01,3);c.position.z=1
 s.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
 return (scene,camera,focus,amount,level,isFloor)=>{
  rr.getDrawingBufferSize(u.res.value);let [w,h]=[u.res.value.x,u.res.value.y]
  const samples=w*h>4350000?0:Math.min(w*h>2350000?2:4,rr.capabilities.maxSamples)
  if(board.samples!==samples){board.dispose();board.samples=samples}
  if(board.width!==w||board.height!==h)board.setSize(w,h)
  u.lens.value.set(focus,amount,level===2?24:12,isFloor?1:0)
  u.eyeToWorld.value.copy(camera.matrixWorld);u.proj.value.copy(camera.projectionMatrix);u.ip.value.copy(camera.projectionMatrixInverse)
  rr.setRenderTarget(board);rr.render(scene,camera);rr.setRenderTarget(null);rr.render(s,c)
 }
}
