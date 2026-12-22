import * as T from 'three';
// The lens and the film: contact shading, blur that behaves like a real lens,
// a soft glow round bright things, and one grade. Also holds the last picture of
// the scene before, so one place can turn into the next.
const head='varying vec2 v;',vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const depthRead='uniform sampler2D dep;uniform vec2 clip;float z(vec2 q){return clip.x*clip.y/(clip.y-texture2D(dep,q).r*(clip.y-clip.x));}\nfloat noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
export const look0={exposure:1,bloom:.05,occlusion:1,vignette:.32,grain:1,contrast:1.06,saturation:1.08,shadows:[.97,1,1.05],lights:[1.02,1,.975],fog:0,fogColor:[0,0,0],aperture:.02,maxBlur:.012};

export function makePost(rend){
 const half={type:T.HalfFloatType,depthBuffer:false},levels=6,cap=rend.capabilities.maxSamples;
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:Math.min(4,cap)});
 const ao=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),soft=new T.WebGLRenderTarget(1,1,half),pre=new T.WebGLRenderTarget(1,1,half),kept=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),down=[],up=[];
 for(let i=0;i<levels;i++){down.push(new T.WebGLRenderTarget(1,1,half));if(i<levels-1)up.push(new T.WebGLRenderTarget(1,1,half))}
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene();quad.frustumCulled=false;stage.add(quad);
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:head+fragmentShader,depthTest:false,depthWrite:false});
 const lens={dep:{value:rt.depthTexture},clip:{value:new T.Vector2()},fov:{value:1},res:{value:new T.Vector2()},focus:{value:1},aperture:{value:0},most:{value:.01}};
 const coc='uniform float focus,aperture,most;float coc(float d){return clamp((d-focus)/d*aperture,-most,most);}';
 const contact=pass({...lens},`uniform vec2 res;uniform float fov;${depthRead}
 void main(){float depth=z(v),px=depth*fov/res.y;vec2 vx=vec2(1./res.x,0.),vy=vec2(0.,1./res.y);
  float l=depth-z(v-vx),r=z(v+vx)-depth,b=depth-z(v-vy),t=z(v+vy)-depth;vec3 n=normalize(vec3(vec2(abs(l)<abs(r)?l:r,abs(b)<abs(t)?b:t)/px,1.));
  float jit=noise(gl_FragCoord.xy),a=jit*6.283185,fine=0.,wide=0.;vec2 dir=vec2(sin(a),cos(a));
  for(int i=0;i<16;i++){float f=(float(i)+jit)/16.;vec2 d=dir*(1.+f*f*res.y*.06);float dz=depth-z(v+d/res);vec3 e=vec3(d*px,dz);float len=length(e),o=max(0.,dot(n,e/len)-.1);
   fine+=o*(1.-smoothstep(.006,.05,len/depth));wide+=o*(1.-smoothstep(.03,.16,len/depth));dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;}
  gl_FragColor=vec4(exp(-(fine*.2+wide*.09)),0.,0.,1.);}`);
 // Half-size picture with the blur radius beside each pixel.
 const ready=pass({...lens,image:{value:rt.texture}},`uniform sampler2D image;${depthRead}${coc}
 void main(){float d=z(v);gl_FragColor=vec4(min(texture2D(image,v).rgb,vec3(40.)),coc(d));}`);
 const gather=pass({...lens,image:{value:pre.texture}},`uniform sampler2D image;uniform vec2 res;${depthRead}${coc}
 void main(){vec4 c=texture2D(image,v);float here=abs(c.a),tot=1.,front=0.,step0=most*res.y/9.4,turn=noise(gl_FragCoord.xy)*6.2832,n=0.;vec3 sum=c.rgb;vec2 asp=vec2(res.y/res.x,1.);
  float rad=step0;for(int i=0;i<64;i++){if(rad>most*res.y)break;float t=float(i)*2.39996+turn,r=rad/res.y;vec4 s=texture2D(image,v+vec2(cos(t),sin(t))*asp*r);
   float size=abs(s.a);if(s.a>c.a)size=min(size,here*2.);float m=smoothstep(r-step0/res.y*.6,r+step0/res.y*.6,size);sum+=mix(sum/tot,s.rgb,m);tot+=1.;n+=1.;if(s.a<c.a-.0004)front+=m;rad+=step0*step0*.62/rad*1.6;}
  gl_FragColor=vec4(sum/tot,clamp(front/max(1.,n)*3.,0.,1.));}`);
 const shrink=pass({image:{value:null},texel:{value:new T.Vector2()},first:{value:0}},`uniform sampler2D image;uniform vec2 texel;uniform float first;
 vec3 tap(float x,float y){vec3 c=min(texture2D(image,v+vec2(x,y)*texel).rgb,vec3(30.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.2,4.,l);c/=1.+l*.07;}return c;}
 void main(){vec3 c=tap(0.,0.)*.25+(tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.))*.125+(tap(-2.,0.)+tap(2.,0.)+tap(0.,-2.)+tap(0.,2.))*.0625;gl_FragColor=vec4(c,1.);}`);
 const grow=pass({image:{value:null},base:{value:null},texel:{value:new T.Vector2()}},`uniform sampler2D image,base;uniform vec2 texel;
 vec3 tap(float x,float y){return texture2D(image,v+vec2(x,y)*texel).rgb;}
 void main(){vec3 c=tap(0.,0.)*4.+(tap(-1.,0.)+tap(1.,0.)+tap(0.,-1.)+tap(0.,1.))*2.+tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.);gl_FragColor=vec4(texture2D(base,v).rgb+c*.0625,1.);}`);
 const g={image:{value:rt.texture},shade:{value:ao.texture},blurred:{value:soft.texture},halo:{value:null},past:{value:kept.texture},turn:{value:1},hub:{value:new T.Vector2(.5,.5)},time:{value:0},fogColor:{value:new T.Vector3()},shadows:{value:new T.Vector3()},lights:{value:new T.Vector3()}};
 for(const k of ['exposure','bloom','occlusion','vignette','grain','contrast','saturation','fog'])g[k]={value:0};
 const grade=pass({...lens,...g},`uniform sampler2D image,shade,blurred,halo,past;uniform vec2 res,hub;uniform float fov,turn,time,exposure,bloom,occlusion,vignette,grain,contrast,saturation,fog;uniform vec3 fogColor,shadows,lights;${depthRead}${coc}
 void main(){
  float depth=z(v);vec2 e=v-.5;
  vec3 c=vec3(texture2D(image,v+e*dot(e,e)*.0016).r,texture2D(image,v).g,texture2D(image,v-e*dot(e,e)*.0016).b);
  float s=.0001,w=.0001;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=v+(vec2(float(i),float(j))-1.5)*2./res;float k=exp(-abs(z(q)-depth)/depth*90.);s+=texture2D(shade,q).r*k;w+=k;}
  float o=mix(1.,s/w,occlusion);c*=o;
  if(fog>0.)c=mix(c,fogColor,1.-exp(-depth*fog));
  vec4 b=texture2D(blurred,v);float r=abs(coc(depth))*res.y;c=mix(c,b.rgb,max(smoothstep(.7,2.6,r),b.a));
  c=(c+texture2D(halo,v).rgb*bloom)*exposure;c*=1.-vignette*dot(e,e)*1.9;
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,saturation);c=(c-.42)*contrast+.42;c*=mix(shadows,lights,smoothstep(.05,.8,l));
  // One place becomes the next from the part outward.
  if(turn<1.){float d=length((v-hub)*vec2(res.x/res.y,1.)),reach=turn*2.1,n=.035*(noise(floor(gl_FragCoord.xy/3.))-.5);c=mix(c,texture2D(past,v).rgb,smoothstep(reach-.42,reach,d+n));}
  c+=(noise(gl_FragCoord.xy+fract(time)*61.)-.5)*.018*grain;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
 const flat=pass({image:{value:null}},'uniform sampler2D image;void main(){gl_FragColor=texture2D(image,v);}');
 let W=0,H=0;
 function size(w,h){if(w===W&&h===H)return;W=w;H=h;rt.setSize(w,h);kept.setSize(w,h);const a=Math.max(1,w>>1),b=Math.max(1,h>>1);ao.setSize(a,b);soft.setSize(a,b);pre.setSize(a,b);for(let i=0;i<levels;i++){const x=Math.max(2,w>>(i+1)),y=Math.max(2,h>>(i+1));down[i].setSize(x,y);up[i]?.setSize(x,y)}}
 const draw=(m,target)=>{quad.material=m;rend.setRenderTarget(target);rend.render(stage,cam)};
 let last=null;
 function render(scene,camera,{focus,look={},time=0,turn=1,hub,fine=true}){
  const L={...look0,...look},w=rend.domElement.width,h=rend.domElement.height;size(w,h);last={scene,camera,o:{focus,look,time,fine}};
  lens.clip.value.set(camera.near,camera.far);lens.fov.value=2*Math.tan(camera.fov*Math.PI/360);lens.focus.value=focus;lens.aperture.value=fine?L.aperture:0;lens.most.value=L.maxBlur;
  rend.setRenderTarget(rt);rend.render(scene,camera);const auto=rend.shadowMap.autoUpdate;rend.shadowMap.autoUpdate=false;
  lens.res.value.set(ao.width,ao.height);if(fine){draw(contact,ao);draw(ready,pre);draw(gather,soft)}
  let from=rt;for(let i=0;i<levels;i++){shrink.uniforms.image.value=from.texture;shrink.uniforms.texel.value.set(1/from.width,1/from.height);shrink.uniforms.first.value=i?0:1;draw(shrink,down[i]);from=down[i]}
  for(let i=levels-2;i>=0;i--){grow.uniforms.image.value=from.texture;grow.uniforms.base.value=down[i].texture;grow.uniforms.texel.value.set(1/from.width,1/from.height);draw(grow,up[i]);from=up[i]}
  const u=grade.uniforms;lens.res.value.set(w,h);u.halo.value=from.texture;u.turn.value=turn;if(hub)u.hub.value.copy(hub);u.time.value=time;
  for(const k of ['exposure','bloom','vignette','grain','contrast','saturation','fog'])u[k].value=L[k];u.occlusion.value=fine?L.occlusion:0;u.fogColor.value.fromArray(L.fogColor);u.shadows.value.fromArray(L.shadows);u.lights.value.fromArray(L.lights);
  u.past.value=render.keep?null:kept.texture;draw(grade,render.keep?kept:null);if(render.keep){render.keep=false;flat.uniforms.image.value=kept.texture;draw(flat,null)}
  rend.shadowMap.autoUpdate=auto;rend.setRenderTarget(null)
 }
 render.keep=false;render.target=rt;return render
}
