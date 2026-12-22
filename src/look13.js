import * as T from 'three';
// The picture pipeline: cast shadows that follow the camera, half-resolution
// contact shading, a five-step bloom and one grading pass. Everything scales
// with the viewing distance, so a 60 µm error and a nine-hall campus share it.
const quadVertex='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const depthRead='uniform sampler2D dep;uniform vec2 clip;float z(vec2 q){return (clip.x*clip.y)/(clip.y-texture2D(dep,q).r*(clip.y-clip.x));}';
const defaults={haze:0,dark:.3,bloom:.055,occlusion:1,tint:new T.Color(0x0c161d)};

export function makePost(rend){
 const half={type:T.HalfFloatType,depthBuffer:false},levels=5;
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),samples:Math.min(4,rend.capabilities.maxSamples)});
 const ao=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),down=[],up=[];
 for(let i=0;i<levels;i++){down.push(new T.WebGLRenderTarget(1,1,half));if(i<levels-1)up.push(new T.WebGLRenderTarget(1,1,half))}
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene();
 quad.frustumCulled=false;stage.add(quad);
 const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader:quadVertex,fragmentShader,depthTest:false,depthWrite:false});
 const lens={dep:{value:rt.depthTexture},clip:{value:new T.Vector2()},fov:{value:1},res:{value:new T.Vector2()}};
 const contact=pass({...lens},String.raw`
 varying vec2 v;uniform vec2 res;uniform float fov;${depthRead}
 float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  float depth=z(v),px=depth*fov/res.y;
  vec2 vx=vec2(1./res.x,0.),vy=vec2(0.,1./res.y);
  float l=depth-z(v-vx),r=z(v+vx)-depth,b=depth-z(v-vy),t=z(v+vy)-depth;
  vec3 n=normalize(vec3(vec2(abs(l)<abs(r)?l:r,abs(b)<abs(t)?b:t)/px,1.));
  float jitter=random(gl_FragCoord.xy),a=jitter*6.283185,fine=0.,wide=0.;
  vec2 dir=vec2(sin(a),cos(a));
  for(int i=0;i<16;i++){
   float f=(float(i)+jitter)/16.;
   vec2 d=dir*(1.+f*f*res.y*.052);
   float dz=depth-z(v+d/res);
   vec3 delta=vec3(d*px,dz);float len=length(delta);
   float o=max(0.,dot(n,delta/len)-.1);
   fine+=o*(1.-smoothstep(.006,.045,len/depth));
   wide+=o*(1.-smoothstep(.03,.13,len/depth));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  gl_FragColor=vec4(exp(-(fine*.2+wide*.085)),0.,0.,1.);
 }`);
 const shrink=pass({image:{value:null},texel:{value:new T.Vector2()},first:{value:0}},String.raw`
 varying vec2 v;uniform sampler2D image;uniform vec2 texel;uniform float first;
 vec3 tap(float x,float y){vec3 c=min(texture2D(image,v+vec2(x,y)*texel).rgb,vec3(24.));
  if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.7,4.2,l);c/=1.+l*.09;}return c;}
 void main(){vec3 c=tap(0.,0.)*.25;
  c+=(tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.))*.125;
  c+=(tap(-2.,0.)+tap(2.,0.)+tap(0.,-2.)+tap(0.,2.))*.0625;
  gl_FragColor=vec4(c,1.);}`);
 const grow=pass({image:{value:null},base:{value:null},texel:{value:new T.Vector2()}},String.raw`
 varying vec2 v;uniform sampler2D image,base;uniform vec2 texel;
 vec3 tap(float x,float y){return texture2D(image,v+vec2(x,y)*texel).rgb;}
 void main(){vec3 c=tap(0.,0.)*4.+(tap(-1.,0.)+tap(1.,0.)+tap(0.,-1.)+tap(0.,1.))*2.+tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.);
  gl_FragColor=vec4(texture2D(base,v).rgb+c*.0625*.92,1.);}`);
 const grade=pass({...lens,image:{value:rt.texture},shade:{value:ao.texture},halo:{value:null},focus:{value:1},technical:{value:0},haze:{value:0},dark:{value:0},bloom:{value:0},occlusion:{value:1},tint:{value:new T.Color()}},String.raw`
 varying vec2 v;uniform sampler2D image,shade,halo;uniform vec2 res;uniform float fov,focus,technical,haze,dark,bloom,occlusion;uniform vec3 tint;${depthRead}
 float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  float depth=z(v),jitter=random(gl_FragCoord.xy),far=max(0.,depth/focus-1.);
  vec3 c=texture2D(image,v).rgb;
  float coc=(1.-technical)*min(.0055,abs(1.-depth/focus)*.005);
  if(coc>.0006){
   vec3 b=vec3(0.);float a=jitter*6.283185;vec2 dir=vec2(sin(a),cos(a));
   float sum=.0001;
   // Weight each sample down by its own brightness, so one lamp or glint inside
   // the blur becomes a soft patch and not a scatter of white dots.
   for(int i=0;i<18;i++){vec3 k=min(texture2D(image,v+dir*sqrt((float(i)+jitter)/18.)*coc*res.y/res).rgb,vec3(6.));float q=1./(1.+max(k.r,max(k.g,k.b)));b+=k*q;sum+=q;dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;}
   c=mix(c,b/sum,smoothstep(.0006,.0038,coc)*.94);
  }
  // Depth-aware gather keeps the half-resolution shading off silhouettes.
  float s=0.,w=.0001;
  for(int i=0;i<4;i++)for(int j=0;j<4;j++){
   vec2 q=v+(vec2(float(i),float(j))-1.5)*2./res;
   float k=exp(-abs(z(q)-depth)/depth*90.);s+=texture2D(shade,q).r*k;w+=k;
  }
  c*=mix(1.,s/w,occlusion);
  c*=mix(1.,1.-dark,smoothstep(.18,.95,far));
  c=mix(c,tint,haze*(1.-exp(-far*far*.9)));
  c+=texture2D(halo,v).rgb*bloom;
  vec2 e=v-.5;c*=1.-.34*dot(e,e);
  // Cool shadows, neutral middles, slightly warm highlights.
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,1.09)*mix(vec3(.95,1.,1.075),vec3(1.025,1.,.965),smoothstep(.02,.75,l));
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.36)*1.085+.36+(jitter-.5)*.009,0.,1.);
 }`);
 let width=0,height=0;
 function size(w,h){
  if(w===width&&h===height)return;width=w;height=h;rt.setSize(w,h);
  const a=Math.max(1,w>>1),b=Math.max(1,h>>1);ao.setSize(a,b);
  for(let i=0;i<levels;i++){const x=Math.max(2,w>>(i+1)),y=Math.max(2,h>>(i+1));down[i].setSize(x,y);up[i]?.setSize(x,y)}
 }
 function draw(m,target){quad.material=m;rend.setRenderTarget(target);rend.render(stage,cam)}
 return function render(scene,camera,focus){
  const {width:w,height:h}=rend.domElement,look={...defaults,...scene.userData.look};size(w,h);
  lens.clip.value.set(camera.near,camera.far);lens.fov.value=2*Math.tan(camera.fov*.00872665);
  rend.setRenderTarget(rt);rend.render(scene,camera);
  const auto=rend.shadowMap.autoUpdate;rend.shadowMap.autoUpdate=false;
  lens.res.value.set(ao.width,ao.height);draw(contact,ao);
  let from=rt;
  for(let i=0;i<levels;i++){shrink.uniforms.image.value=from.texture;shrink.uniforms.texel.value.set(1/from.width,1/from.height);shrink.uniforms.first.value=i?0:1;draw(shrink,down[i]);from=down[i]}
  for(let i=levels-2;i>=0;i--){grow.uniforms.image.value=from.texture;grow.uniforms.base.value=down[i].texture;grow.uniforms.texel.value.set(1/from.width,1/from.height);draw(grow,up[i]);from=up[i]}
  const u=grade.uniforms;lens.res.value.set(w,h);u.halo.value=from.texture;u.focus.value=focus;u.technical.value=scene.userData.drawing?1:0;
  for(const k of ['haze','dark','bloom','occlusion'])u[k].value=look[k];u.tint.value.copy(look.tint);
  draw(grade,null);rend.shadowMap.autoUpdate=auto
 }
}

// One shadowed key light per scene, re-fitted to whatever the camera looks at.
export function addSun(scene,tint=0xfff1de,power=2.5,direction=[-4,7,3]){
 const sun=new T.DirectionalLight(tint,power),dir=new T.Vector3(...direction).normalize();
 sun.shadow.mapSize.setScalar(2048);sun.shadow.radius=3.2;sun.shadow.bias=-.00035;
 sun.position.copy(dir);scene.add(sun,sun.target);scene.userData.sun={light:sun,dir,seen:0};return sun
}
const right=new T.Vector3(),upward=new T.Vector3(),centre=new T.Vector3(),axis=new T.Vector3(0,1,0);
export function castShadows(scene,camera,target,dist,on){
 const s=scene.userData.sun;if(!s)return;
 const {light,dir}=s;
 if(light.castShadow!==on)light.castShadow=on;
 // Pick up geometry that was added since the last look at this scene.
 if(!(s.seen++%90))scene.traverse(o=>{
  if(!o.isMesh||o.userData.lit)return;o.userData.lit=true;
  const m=Array.isArray(o.material)?o.material[0]:o.material,solid=!!m&&!m.transparent&&!m.isMeshBasicMaterial&&!m.isShaderMaterial;
  if(o.userData.shadow===undefined)o.castShadow=solid;else o.castShadow=o.userData.shadow;
  o.receiveShadow=!!m&&!m.isMeshBasicMaterial&&!m.isShaderMaterial
 });
 if(!on){light.position.copy(dir).multiplyScalar(dist).add(target);light.target.position.copy(target);light.target.updateMatrixWorld();return}
 const reach=scene.userData.look?.reach??1.02,extent=dist*Math.tan(camera.fov*.00872665)*reach*Math.max(1,Math.min(1.75,camera.aspect));
 const c=light.shadow.camera,step=2*extent/light.shadow.mapSize.x;
 // Move the map in whole texels so shadow edges do not crawl.
 right.crossVectors(axis,dir).normalize();upward.crossVectors(dir,right);centre.copy(target);
 const a=centre.dot(right),b=centre.dot(upward);
 centre.addScaledVector(right,Math.round(a/step)*step-a).addScaledVector(upward,Math.round(b/step)*step-b);
 light.position.copy(dir).multiplyScalar(extent*3).add(centre);light.target.position.copy(centre);light.target.updateMatrixWorld();
 if(Math.abs(c.right-extent)>extent*.004){c.left=c.bottom=-extent;c.right=c.top=extent;c.near=extent*.05;c.far=extent*7;light.shadow.normalBias=step*1.6;c.updateProjectionMatrix()}
}
