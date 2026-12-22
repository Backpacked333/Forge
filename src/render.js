import {createStudio} from './studio7.js';
import {createPartWorld} from './part-world.js';
import {createOrchestra} from './orchestra.js';
import * as T from 'three';
import {createWorks} from './works.js';
import {buildFlow} from './flow.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildMill} from './mill.js';
import {buildArm} from './arm.js';
import {buildPrint} from './print.js';
import {buildBench} from './bench.js';
import {buildCart,buildLogistics} from './logistics.js';
import {buildNetwork} from './network.js';
import {V,makePart,buildLab} from './parts.js';
import {environment,buildHall} from './hall.js';

const ease=(p,a=0,b=1)=>T.MathUtils.smoothstep(p,a,b),mix=T.MathUtils.lerp;
function makePost(rend){
 let rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),samples:Math.min(4,rend.capabilities.maxSamples)}),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),world=new T.Scene();
 let u={technical:{value:0},image:{value:rt.texture},dep:{value:rt.depthTexture},clip:{value:new T.Vector2()},res:{value:new T.Vector2()},focus:{value:0},fov:{value:0}};
 let mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:String.raw`
 varying vec2 v;
 uniform sampler2D image,dep;
 uniform vec2 clip,res;
 uniform float fov,focus,technical;
 float z(vec2 q){return (clip.x*clip.y)/(clip.y-texture2D(dep,q).r*(clip.y-clip.x));}
 float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec3 c=texture2D(image,v).rgb;
 float depth=z(v);
 float px=depth*fov/res.y;
 vec2 vx=vec2(1./res.x,0.),vy=vec2(0.,1./res.y);
 float l=depth-z(v-vx),r=z(v+vx)-depth,b=depth-z(v-vy),t=z(v+vy)-depth;
 vec2 slope=vec2(abs(l)<abs(r)?l:r,abs(b)<abs(t)?b:t);
 vec3 n=normalize(vec3(slope/px,1.));
 float jitter=random(gl_FragCoord.xy);
 float a=jitter*6.283185;
 vec2 dir=vec2(sin(a),cos(a));
 float occ=0.;vec3 glow=vec3(0.);
 float coc=(1.-technical)*min(.0055,abs(1.-depth/focus)*.005);
 vec3 bokeh=vec3(0.);
 for(int i=0;i<14;i++){
   float f=(float(i)+jitter)/14.;
   float rad=1.3+f*f*res.y*.031;
   vec2 d=dir*rad;
   bokeh+=texture2D(image,v+dir*sqrt(f)*coc*res.y/res).rgb;
   vec2 q=v+d/res;
   float dz=depth-z(q);
   vec3 delta=vec3(d*px,dz);
   float len=length(delta);
   occ+=max(0.,dot(n,delta/len)-.09)*(1.-smoothstep(.008,.054,len/depth));
   glow+=clamp(texture2D(image,q).rgb-vec3(1.35),vec3(0.),vec3(4.))*(1.-f*.63);
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 c=mix(c,bokeh/14.,smoothstep(.0006,.0038,coc)*.94);
 c*=exp(-occ*.23)*mix(1.,.38,smoothstep(.18,.92,depth/focus-1.));
 c+=glow*.0076;
 c*=1.-.27*dot(v-.5,v-.5);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=clamp((gl_FragColor.rgb-.37)*1.065+.37+(jitter-.5)*.011,0.,1.);
 }`});
 world.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 return function render(scene,camera,focus){u.focus.value=focus;u.technical.value=scene.userData.drawing?1:0;
 let {width:w,height:h}=rend.domElement;rt.setSize(w,h);u.res.value.set(w,h);u.clip.value.set(camera.near,camera.far);u.fov.value=2*Math.tan(camera.fov*.00872665);
 rend.setRenderTarget(rt);rend.render(scene,camera);rend.setRenderTarget(null);rend.render(world,cam)
 }
}

export function createWorld(canvas,manual){
 let rend=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
 rend.toneMapping=T.ACESFilmicToneMapping;rend.toneMappingExposure=1.05;
 let rich=rend.extensions.has('EXT_color_buffer_float'),post=rich?makePost(rend):null,small=innerWidth<720,scale=1;
 let env=environment(rend);
 function scene(color,lab=false){
   let sc=new T.Scene();sc.environment=env;sc.environmentIntensity=lab?.99:.77;sc.background=new T.Color(color);
   sc.add(new T.HemisphereLight(0xe6f5ff,0x8e9ba0,.54));
   for(let [xyz,p,tint] of [[[-4,7,3],1.93,0xfff8ed],[[3,4,-5],2.65,0xc8e8ff],[[4,1,3],.49,0xafcfdf]]){
   let l=new T.DirectionalLight(tint,p);l.position.set(...xyz);sc.add(l)}
   return sc
 }
 let works=null,plantScene=scene(0x11232c);plantScene.environmentIntensity=.73;
 function plant(){return works??=createWorks(plantScene)}
 let factory=scene(0x233744),lab=scene(0x080d11,true),space=new T.Scene();
 space.background=new T.Color(0x03070a);
 factory.fog=new T.FogExp2(0x203843,.046);lab.environmentIntensity=.77;lab.fog=new T.FogExp2(0x060e14,2.25);
 let flow=buildFlow(factory),hall=buildHall(factory),arm=buildArm(makePart),mill=buildMill(makePart),print=buildPrint(makePart),bench=buildBench(makePart,print.cover),log=buildLogistics(makePart),cart=buildCart(),cart2=buildCart(),net=buildNetwork(),test=buildLab();
 let units=[arm,mill,print,bench,log,cart,cart2];let set=(obj,x,y,z,yaw=0)=>{factory.add(obj.root);obj.root.position.set(x,y,z);obj.root.rotation.y=yaw};
 set(arm,0,.055,0);set(mill,-3.38,0,-3.91,.15);set(print,2.2,0,-4.2,-.09);set(bench,4.63,0,.34,-1.29);set(log,-6.4,0,.38,1.31);
 set(cart,-2.5,0,3.28,Math.PI/2);set(cart2,-1,0,-6.52,-Math.PI/2);space.add(net.root);lab.add(test.root);
 // Second handling station on the neighboring line.
 const twin=arm.root.clone();twin.rotation.y=-2.34;twin.position.set(-4,.05,6.95);factory.add(twin);
 let camera=new T.PerspectiveCamera(39,1,.02,80),control=new OrbitControls(camera,canvas);
 control.enableDamping=true;control.dampingFactor=.095;control.enablePan=false;control.zoomSpeed=.94;
 control.addEventListener('start',()=>{if(!free){free=true;manual()}});
 let free=false,w,h,flight=null,lastPose,active='home',dpr=1;
 function resize(){w=innerWidth;h=innerHeight;small=w<=680&&h>=w;dpr=Math.min(devicePixelRatio,small?1.9:1.65,Math.sqrt(3600000/w/h))*scale;rend.setSize(Math.round(w*dpr),Math.round(h*dpr),false)}
 resize();window.addEventListener('resize',resize);
 const pins3D=[
 ['home','Handling robot',[0,1.37,0]],['mill','CNC mill',[-3.45,2.39,-3.7]],['print','Print bank',[2.4,2.28,-4.2]],['measure','Inspection',[4.4,1.65,-.59]],['assembly','Assembly',[4.48,1.29,1.4]],['ship','Dispatch',[-6.15,2.33,.6]]
 ];
 let proj=V();
 function project(a){proj.copy(a).project(camera);return [(proj.x+1)*w/2,(1-proj.y)*h/2,proj.z>1||proj.z<0]}
 function positions(key){
 if(key==='explore')return [];
 if(key==='explore')return pins3D.map(([id,title,pt])=>[id,title,...project(V(...pt))]);
 if(key==='network')return net.pins.map((a,i)=>{
 let data=project(a.position),center=V(1.1,0,0); if(a.position.clone().sub(center).dot(camera.position.clone().sub(a.position))<0)data[2]=true;return ['site'+i,a.name,...data]});
 return []
 }
 let studio7,orchestra=null,customView=null;
 function production(){return orchestra??=createOrchestra(scene)}
 function frame(t,s,thumb=false){
 let k=s.chapter,p=s.phase,room=factory,f=39,dx=thumb?0:small?0:.174,dy=thumb?0:small?-.145:-.035,eye,aim,look,aspect=thumb?1.85:w/h,close=false;
 if(k==='rx'&&!thumb){
   studio7??=createStudio(scene);
   const v=studio7.render(s.job,camera,control,free,w,h,s.delta||0,s.clean);
   active=k;lastPose=null;flight=null;rend.toneMappingExposure=({gears:.63,stock:.65,ship:.98,floor:.90,gauge:.76,bench:.82,repair:.77,handoff:.89})[v.key]??.83;
   if(rich&&scale>.67)post(v.sc,camera,v.dist);else rend.render(v.sc,camera);
   return
 }
 if(k==='part'&&!thumb){
   customView??=createPartWorld(scene,production);
   let {sc,dist}=customView.render(s.job,camera,control,free,w,h,s.delta||0,s.clean);
   active=k;lastPose=null;flight=null;rend.toneMappingExposure=.94;
   if(rich&&scale>.67)post(sc,camera,dist);else rend.render(sc,camera);
   return
 }
 if(k==='mass'&&!thumb){
    let m=production(),{sc,live,dist,cast}=m.render(s.job,camera,control,free,w,h,s.delta||0,s.clean);
    m.cast=cast;active=k;lastPose=null;flight=null;
    rend.toneMappingExposure=live?.91:.94;
    if(rich&&scale>.67)post(sc,camera,dist);else rend.render(sc,camera);
    return
 }
 if(k==='explore'||k==='plant'){
    let sceneModel=plant();
    let dist=sceneModel.render({camera,control,free,w:thumb?185:w,h:thumb?100:h,dt:thumb?0:s.delta||0,guide:k==='plant',p,thumb,clean:s.clean,reset:()=>free=false});
    if(!thumb){active=k;lastPose=null}
    rend.toneMappingExposure=.89;
    if(rich&&!thumb&&scale>.67)post(plantScene,camera,dist);else rend.render(plantScene,camera);
    return
 }
 control.enablePan=false;
 if(k==='network'){room=space;net.update(t,s)}
 else if(['order','plan','setup','gate'].includes(k)){room=lab;test.update(t,s)}
 else{
 cart.root.position.x=((t*.47+4)%33)-16;cart2.root.position.x=14-((t*.62+8)%30);
 for(let unit of units)unit.update(t,s);
 }
 function view(unit,a,b){let root=unit?.root;eye=V(...a);aim=V(...b);if(root){root.localToWorld(eye);root.localToWorld(aim)}}
 function blend(unit,a,b,c,d,q=p){view(unit,a.map((v,i)=>mix(v,c[i],q)),b.map((v,i)=>mix(v,d[i],q)))}
 function path(unit,list){
   let i=1;while(i<list.length-1&&p>list[i][0])i++;
   let [l,a,b]=list[i-1],[r,c,d]=list[i];let u=(p-l)/(r-l);u=mix(u,ease(u),.78);
   // Log-space camera distance makes a move from metres to millimetres read naturally.
   let ta=V(...b),tb=V(...d),aa=V(...a).sub(ta),bb=V(...c).sub(tb),len=Math.exp(mix(Math.log(aa.length()),Math.log(bb.length()),u));
   let v=aa.normalize().lerp(bb.normalize(),u).normalize().multiplyScalar(len),target=ta.lerp(tb,u);view(unit,v.add(target).toArray(),target.toArray())
 }
 switch(k){
 case 'home':{
   let q=t*.115;
   f=38;dx=thumb?0:small?.025:aspect<1.26?.217:.174;
   let x=-1.55+.42*Math.sin(q);
   view(null,[x,1.66+.11*Math.cos(q*.8),5.62+.085*Math.sin(q*.7)],[.385,1.375,0]);
   if(!thumb&&small){eye.set(-1.34,1.75,5.8);f=2*Math.atan(.346*Math.max(9.65,4.98/aspect)/5.8)*180/Math.PI;dy=-.194}
   if(!thumb&&p>.065){
      let focus=arm.focus(),aft=focus.clone().add(V(-.155,.112,.367)),q=ease(p,.065,.94);
      let offset=eye.clone().sub(aim),dir=aft.clone().sub(focus),len=Math.exp(mix(Math.log(offset.length()),Math.log(dir.length()),q));
      aim.lerp(focus,1-Math.pow(1-q,2.55));eye.copy(aim).add(offset.normalize().lerp(dir.normalize(),q).normalize().multiplyScalar(len))
   }
   break}
 case 'explore':dx=0;dy=0;f=49;view(null,[.44,8.18,11.32],[-.63,.84,-.7]);break;
 case 'order':case 'plan':case 'gate':case 'setup':{
    let yaw=k==='order'?-.68+p*.96:k==='plan'?.6-p*.92:k==='gate'?-.33+.56*p:.64-p*.94;
    let distance=(k==='order'?.183:k==='plan'?.174:.198)+.007*Math.cos(p*5);
    let tilt=(k==='setup'?.85:.73)+.35*Math.sin(p*3.14);
    view(null,[Math.sin(yaw)*Math.cos(tilt)*distance,.014+Math.sin(tilt)*distance,Math.cos(yaw)*Math.cos(tilt)*distance],[0,k==='gate'?.026:.014,0]);break}
 case 'mill':{
    let left=s.rev==='A',goal=left?[-.03,1.233,.18]:[0,1.233,.197],pos=left?[-.127,1.282,.271]:[-.054,1.282,.32];
    path(mill,[[0,[-1.23,1.83,5.15],[0,1.38,0]],[.203,[.34,1.56,1.56],[0,1.3,.18]],[.34,[.085,1.30,.31],[0,1.24,.18]],[.50,[.017,1.285,.31],[0,1.24,.18]],[.644,pos,goal],[.823,[pos[0]-.023,1.299,pos[2]+.01],goal],[1,[-.16,1.48,.54],[0,1.23,.18]]]);break}
 case 'print':path(print,[[0,[-2.33,2.21,5.5],[0,1.28,0]],[.29,[-.44,1.56,.99],[-.555,1.25,-.04]],[.48,[-.442,1.307,.16],[-.555,1.249,-.04]],[.91,[-.603,1.334,.125],[-.555,1.25,-.04]],[1,[-.66,1.41,.29],[-.555,1.255,-.04]]]);break;
 case 'measure':path(bench,[[0,[-1.75,1.76,2.51],[-.99,1.29,.07]],[.24,[-1.135,1.104,.374],bench.focus],[.76,[-.933,1.073,.337],bench.focus],[1,[-.87,1.21,.491],bench.focus]]);break;
 case 'assembly':{
    let v=bench.getAssemblyFocus(),d=s.explode?1.12:1.12-.30*ease(p,.88,.995);
    view(bench,[v[0]+(.165-.066*p)*d,v[1]+(.104+.038*p)*d,v[2]+.358*d],v);f=40;break}
 case 'ship':path(log,[[0,[2.6,2.91,5.13],[0,1.45,0]],[.21,[.07,2.46,3.52],[-.8,1.69,.06]],[.43,[-.29,1.72,2.68],[-.87,1,.45]],[.65,[1.06,1.58,2.32],[.61,1,.68]],[.86,[2.85,1.61,1.91],log.focus],[1,[2.32,1.55,1.69],log.focus]]);break;
 case 'learn':blend(mill,[.27,1.55,.73],[0,1.22,.18],[-.22,1.327,.37],[0,1.22,.18]);break;
 case 'upgrade':path(print,[[0,[-1.61,1.65,4.25],[0,1.21,0]],[.38,[.48,1.84,2.23],[-.42,1.13,.5]],[.67,[.13,1.59,1.81],[-.47,1.13,.55]],[1,[-1.37,1.31,2.3],[-.45,1.12,.31]]]);break;
 case 'network':dx=thumb?-.093:small?-.20:(aspect<1.28?.14:.052);if(!thumb&&!small&&aspect<1.28)f=55;dy=thumb?0:small?-.15:-.03;view(null,[0,0,7.6],[0,0,0]);break
 }
 let dist=eye.distanceTo(aim);close=room===factory&&dist<.92;
 if(!thumb&&small){
   if(k==='network'){eye.z=10.1;dx=-.15;dy=-.21}
   else if(k==='explore'){eye.set(.08,16.3,13.9);f=2*Math.atan(.41/aspect)*180/Math.PI;dy=-.05}
   else if(k!=='home'){f=2*Math.atan(Math.tan(f*Math.PI/360)*Math.max(1.66,(k==='assembly'?1.19:1.065)/aspect))*180/Math.PI;dy=-.176}
 }else if(!thumb&&aspect<1.47&&k!=='network'){
   let factor=Math.max(1,(k==='home'?1.48:k==='assembly'?1.76:1.5)/aspect);f=2*Math.atan(Math.tan(f*Math.PI/360)*factor)*180/Math.PI;
 }
 if(k==='assembly'&&!small&&!thumb&&aspect>=1.47)f=Math.max(40,2*Math.atan(.364*1.88/aspect)*180/Math.PI);
 if(k==='order'&&!thumb)f+=3.8;if(k==='plan'&&!thumb)f+=6.2;
 if(thumb){f=k==='network'?39:k==='home'?33:k==='setup'?51:f*.93;dx=k==='network'?-.16:0;dy=0}
 if(!thumb&&s.clean&&k!=='network'){dx=0;dy=0}
 if(!thumb&&lastPose&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    let eligible=['explore','home','mill','print','measure','ship','upgrade'];
    if(active!==k&&room===factory&&lastPose.room===factory&&(active==='explore'||k==='explore')&&eligible.includes(active)&&eligible.includes(k)&&lastPose.dist>1.1&&dist>1.1&&!s.clean){
      flight={...lastPose,time:performance.now(),to:k}
    }
    if(flight&&(free||k!==flight.to))flight=null;
    if(flight){
      let a=ease((performance.now()-flight.time)/1330);
      eye.lerp(flight.eye,1-a);eye.y+=1.05*Math.sin(a*Math.PI);
      aim.lerp(flight.aim,1-a);dx=mix(flight.dx,dx,a);dy=mix(flight.dy,dy,a);f=mix(flight.f,f,a);dist=eye.distanceTo(aim);
      if(a>=1)flight=null
    }
 }
 if(!thumb&&free&&active===k){
 control.maxPolarAngle=room===space?Math.PI:room===lab?1.54:Math.PI/2+Math.asin(Math.min(.4,Math.max(.002,(control.target.y-.19)/control.getDistance())));
 control.update();dist=control.getDistance();close=room===factory&&dist<.92}
 else{dist=eye.distanceTo(aim);camera.position.copy(eye);camera.lookAt(aim);
 if(!thumb){control.target.copy(aim);control.minDistance=room===space?5.25:Math.max(.062,dist*.24);control.maxDistance=flight?50:room===space?12:room===lab?.49:k==='explore'?46:Math.min(16,dist*3.8);
 control.maxPolarAngle=room===space?Math.PI:room===lab?1.52:Math.min(1.77,Math.PI/2+Math.asin(Math.min(1,(aim.y-.12)/Math.max(.2,control.getDistance()))));control.minPolarAngle=.03;control.enableRotate=true;control.update()}}
 camera.aspect=aspect;camera.fov=f;camera.near=dist<1?.002:dist<4?.01:.055;camera.far=room===space?500:room===lab?2:close?18:85;
 camera.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(room===factory){
 let reflect=rich&&!small&&!thumb&&!close&&['home','explore','ship','upgrade'].includes(k)&&scale>.72;
 hall.floor.visible=reflect;hall.normal.visible=!reflect;hall.distant.visible=!close;
 for(let u of units){u.root.visible=!close||u.root.position.distanceTo(camera.position)<3.1}
 twin.visible=!close&&k!=='explore';
 hall.hiddenShadows.visible=camera.position.y<3.7&&k!=='explore'; hall.ceiling.visible=camera.position.y<4&&k!=='explore';
 hall.distant.visible=!close&&camera.position.y<4&&k!=='explore';
 if(camera.position.y>3.7)hall.distant.visible=false;
 hall.signs.forEach(s=>s.visible=camera.position.y<4&&k!=='explore');
 factory.fog.density=k==='explore'?.024:.046;
 flow.root.visible=k==='explore'&&s.trace;if(flow.root.visible)flow.update(t);
 }
 if(!thumb){active=k;lastPose={eye:camera.position.clone(),aim:control.target.clone(),dx,dy,room,dist,f}}
 rend.toneMappingExposure=room===lab?1.05:room===space?1:.99;
 if(rich&&room!==space&&!thumb&&scale>.67)post(room,camera,dist);else rend.render(room,camera);
 }
 function snap(s,output){
 let saved=camera.clone(),a=rend.getSize(new T.Vector2()),x=output.width,y=output.height;
 rend.setSize(x,y,false);frame(4,s,true);output.getContext('2d').drawImage(canvas,0,0,x,y);rend.setSize(a.x,a.y,false);camera.copy(saved)
 }
 // Position sound relative to the real orbit camera. Never infer depth
 // from the off-axis frustum used to leave space for the interface.
 const auralPoint=new T.Vector3();let refDistance=0;
 function spatialAudio(point){
    const distance=camera.position.distanceTo(control.target);
    if(!free||!refDistance)refDistance=distance;
    auralPoint.copy(point).applyMatrix4(camera.matrixWorldInverse);
    const dist=auralPoint.length(),pan=auralPoint.x/Math.max(.01,Math.hypot(auralPoint.x,auralPoint.z));
    // Pan, relative distance, whether it is behind the camera, and height.
    return [Math.tanh(pan*2.6),dist/Math.max(.01,refDistance)+(auralPoint.z>0?.42:0),auralPoint.z>0,auralPoint.y/Math.max(.01,dist)]
 }
 return {spatialAudio,frame,positions,snap,production,plant,project,reset(){free=false;control.enableDamping=false;control.update();control.enableDamping=true},setQuality(v){scale=v;resize()},get free(){return free},get small(){return small}}
}

