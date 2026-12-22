import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {surface,room} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import * as sim from '../sim/moon.js';
import {makeLand,makeEarth,moonAround,toSun,toEarth} from './moon-land.js';
import {makeMoonMill} from './moon-mill.js';
import {makeBench,K,tray} from './moon-bench.js';
// Where nothing can be delivered, and then the end of the whole walk.
// Three places share one camera. The Moon and the bench are one scene, because
// the Moon turns out to be a model on that bench. The mill is a second scene,
// seen through the workshop's window and on the screen of the desk, so the
// camera can pass through either without a cut.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,ease=t=>t<=0?0:t>=1?1:t*t*t*(t*(t*6-15)+10),mix=T.MathUtils.lerp;
const roverAt=V(1.5,0,.35),face0=Math.atan2(-.68,.73),shedAt=V(-2.35,1.05,-1.95),craneAt=V(.35,0,-.75);
const stuck=.62,facing=Math.atan2(toSun.x,toSun.z);          // which way the panel looks: stuck, and at the Sun
const minutes=s=>s.toFixed(1);
export async function make(ctx){
 const still=ctx.still,small=ctx.small,rend=ctx.rend;
 const [land,earth,out,mill,bench]=await Promise.all([makeLand(ctx),makeEarth(),model('moon-out.glb'),makeMoonMill(ctx),makeBench(ctx)]);
 const A=new T.Scene();A.background=new T.Color(0);const moon=new T.Group();A.add(moon,bench.G);moon.add(land.disc,land.land,land.rocks,earth.mesh);
 // The Sun: one hard white light. Its edge is as sharp as the real one's.
 const sun=new T.SpotLight(0xfffaf2,7,0,.2,0,0);sun.position.copy(toSun).multiplyScalar(90);sun.target.position.set(-.3,.6,-.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);sun.shadow.camera.near=78;sun.shadow.camera.far=104;sun.shadow.bias=-.0003;sun.shadow.normalBias=.004;sun.shadow.radius=.41;A.add(sun,sun.target);
 // The shadow map covers only what the camera is looking at, so its edges stay sharp up close.
 const sunWide=a=>{sun.angle=a},aimShadow=()=>{const d=live.eye.distanceTo(live.at),h=clamp(d*Math.tan(live.fov*Math.PI/360)*2.5,.9,4.7),k=1-(h-.9)/3.8;sun.target.position.set(mix(-.3,live.at.x,k),mix(.6,live.at.y,k),mix(-.2,live.at.z,k));sun.shadow.focus=Math.min(1,Math.atan(h/90)/sun.angle);const n=sun.target.position.x*7.3+sun.target.position.y*3.1+sun.target.position.z+h*11+sun.angle*50+sailYaw*17+drive*29+craneAtNow*13+(mount.visible?.5:0);if(Math.abs(n-sunWas)>1e-4){sunWas=n;sun.shadow.needsUpdate=true}},sunNow=()=>{sunWas=1e9};A.add(bench.lamp,bench.lamp.target,bench.glow,bench.fill);
 // Outside things ------------------------------------------------------------
 const around=moonAround(rend),O=out.parts,skin={};
 const over={foil:surface('gold',{color:0xc9a566,rough:.2,wear:.2,scale:9}),silver:surface('bright',{color:0xd8d9da,rough:.18}),cells:surface('screen',{color:0x070b1c,rough:.13}),bag:surface('fabric',{color:0x8d877c,scale:9}),shell:surface('white',{color:0xd6d4cc,wear:.3,scale:2}),beacon:surface('lamp',{glow:4,glowColor:0xff4020}),headlamp:surface('lamp',{glow:.05,glowColor:0xfff2dc}),orange:surface('arm',{color:0xd8671a}),lens:surface('lens'),ground:surface('ground',{tint:.02,wear:.12,brush:.1,scale:14}),alu:surface('alu',{tint:.02,wear:.08,brush:.08,scale:14}),steel:surface('steel',{tint:.02,wear:.08,brush:.08,scale:14})};
 function outside(o){o.traverse(m=>{if(!m.isMesh)return;const s=over[m.material.name]||surface(m.material.name),k=skin[m.material.name]??=(()=>{const n=s.clone();n.onBeforeCompile=s.onBeforeCompile;n.customProgramCacheKey=s.customProgramCacheKey;n.envMap=around;n.envMapIntensity=1.15;return n})();m.material=k;m.castShadow=m.receiveShadow=true});return o}
 const own=n=>{const o=O[n].clone(true);o.position.set(0,0,0);return outside(o)};
 const shed=new T.Group();shed.position.copy(shedAt);shed.add(own('shed'),own('bags'));moon.add(shed);
 const dish=own('dish');dish.position.set(-.35,1.5,-3.1);dish.rotation.y=.05;moon.add(dish);const rad=own('radiator');rad.position.set(-5.1,-.02,-3.6);rad.rotation.y=.62;moon.add(rad);
 const crane=own('crane');crane.position.copy(craneAt);moon.add(crane);
 const masts=[[14,-46],[25,-60],[-30,-74]].map(([x,z])=>{const m=new T.Group(),b=own('sail');b.scale.setScalar(2.4);b.position.y=5.2;m.add(b);const q=new T.Mesh(new T.CylinderGeometry(.06,.09,7,10),skin.alu);q.position.y=3.4;m.add(q);m.position.set(x,-3.2,z);m.rotation.y=facing;m.traverse(q=>{q.castShadow=false});moon.add(m);return m});
 const rover=new T.Group(),body=own('rover');rover.add(body);moon.add(rover);const wheels=[[-.62,-.66],[.62,-.66],[-.62,.66],[.62,.66]].map(([x,z],i)=>{const w=own('wheel');w.position.set(x,.252,z);if(i%2)w.rotation.y=Math.PI;rover.add(w);return w});
 const sail=own('sail');sail.position.set(0,1.08,.12);rover.add(sail);
 // The post, and the part at its foot: the same BM-110 as in the first scene.
 const post=new T.Mesh(new T.CylinderGeometry(.0098,.0098,.32,24),skin.bright);post.position.set(0,.9,.12);post.castShadow=true;rover.add(post);
 const P=(await model('part.glb')).parts,mount=new T.Group();for(const n of ['mount','outer','inner','cage',...Array.from({length:9},(_,i)=>'ball'+i)])mount.add(P[n].clone(true));outside(mount);mount.traverse(m=>{if(!m.isMesh)return;const s=m.material,n=s.clone();n.onBeforeCompile=s.onBeforeCompile;n.customProgramCacheKey=s.customProgramCacheKey;n.envMap=mill.scene.environment;n.envMapIntensity=.9;m.material=n});mount.position.set(0,.7605,.12);rover.add(mount);
 for(const [x,z] of [[-.045,-.033],[.045,-.033],[-.045,.033],[.045,.033]]){const b=new T.Mesh(new T.CylinderGeometry(.0065,.0065,.012,20),skin.oxide??skin.dark);b.position.set(x,.792-.008,.12+z);b.castShadow=true;rover.add(b)}
 let drive=0;const heading=V(Math.sin(face0),0,Math.cos(face0));
 function setRover(){rover.position.copy(roverAt).addScaledVector(heading,drive);const p=rover.position,h=(f,s)=>land.height(p.x+heading.x*f+heading.z*s,p.z+heading.z*f-heading.x*s),a=h(.66,-.62),b=h(.66,.62),c=h(-.66,-.62),d=h(-.66,.62);p.y=(a+b+c+d)/4-.012;rover.rotation.set(-((a+b)-(c+d))/2/1.32,face0,((a+c)-(b+d))/2/1.24*-1,'YXZ');for(const w of wheels)w.rotation.x=(w.rotation.y?-1:1)*drive/.262}
 land.U.lane.value.set(roverAt.x,-roverAt.z,heading.x,-heading.z);setRover();
 crane.position.y=land.height(craneAt.x,craneAt.z)-.02;land.addRocks([0,1,2,3].map(i=>O['rock'+i].geometry),[0,1,2,3].map(i=>O['pebble'+i].geometry));
 // The window. Through it is the mill's own scene, seen from where you stand.
 const rtW=small?800:1280,rt=new T.WebGLRenderTarget(rtW,rtW*9/16,{type:T.HalfFloatType,samples:4}),pcam=new T.PerspectiveCamera(),mcam=new T.PerspectiveCamera(30,16/9,.3,60);
 const paneU={map:{value:rt.texture},res:{value:new T.Vector2()},on:{value:1},env:{value:.02},far:{value:1}};
 const pane=new T.Mesh(new T.CircleGeometry(.435,72),new T.ShaderMaterial({uniforms:paneU,vertexShader:'varying vec3 vP,vN;void main(){vec4 q=modelMatrix*vec4(position,1.);vP=q.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:/* glsl */`uniform sampler2D map;uniform vec2 res;uniform float on,env,far;varying vec3 vP,vN;void main(){vec3 V=normalize(vP-cameraPosition),r=reflect(V,vN);float f=.04+.96*pow(1.-abs(dot(V,vN)),5.);vec3 c=texture2D(map,gl_FragCoord.xy/res).rgb;c*=mix(vec3(1.),vec3(1.75,1.12,.66),far);c+=f*mix(vec3(0.),vec3(.34,.33,.31),smoothstep(.02,-.02,r.y))*on;gl_FragColor=vec4(c,1.);}`}));pane.position.set(0,.27,1.02);shed.add(pane);
 bench.screen.material.uniforms.map.value=rt.texture;
 const warmAt=shedAt.clone().add(V(0,.27,1.1));land.U.warmAt.value.copy(warmAt);
 const dummy=new T.Mesh(new T.BoxGeometry(1.16,.37,.92),surface('alu'));dummy.position.y=.105;mill.scene.add(dummy);const far_=d=>{const f=d>1.5,go=['fit','undo','open'].includes(phase);mill.M.stock.visible=mill.M.chips.visible=!f&&!go;dummy.visible=f&&!go;if(mill.M.foot)mill.M.foot.visible=!go};
 bench.part.traverse(m=>{if(m.isMesh)m.material.envMap=mill.scene.environment});
 function drawMill(cam,w,h){if(rt.width!==w||rt.height!==h)rt.setSize(w,h);const t=rend.getRenderTarget(),b=room.boxed.value;mill.begin();rend.setRenderTarget(rt);rend.render(mill.scene,cam);rend.setRenderTarget(t);room.boxed.value=b}
 // Camera ----------------------------------------------------------------------
 // One shot whose numbers move. legs are lists of places to pass through.
 const live={eye:V(.9,1.1,7.2),at:V(-.1,.95,0),fov:30,near:.12,far:14000,tall:.75,shift:[0,0],focus:null},shot=(eye,at,fov,o={})=>({eye:V(...eye),at:V(...at),fov,...o});
 const onRover=(x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),face0).add(V(roverAt.x,rover.position.y,roverAt.z)).toArray();
 const W=(x,y,z)=>bench.world(x,y,z).toArray();
 const shots={
  wide:shot([1.1,1.16,8.7],[.2,1.12,0],36,{tall:1.1}),wide2:shot([.95,1.08,7.8],[.17,1.1,0],37,{tall:1.2}),
  rover:shot([.1,1.02,4.1],[1.2,1.0,.45],31),joint:shot(onRover(-.02,1.2,1.0),onRover(.0,.845,.12),27,{near:.05}),
  both:shot([-.3,1.22,7.5],[-.2,1.12,-.3],35,{tall:.2}),
  window:shot([-2.0,1.42,1.5],[-2.35,1.28,-.9],32),
  sail:shot([-1.0,.78,5.7],[.72,1.34,.2],34),
  desk:{eye:V(...W(.065,-1.12,.39)),at:V(...W(.035,.02,.118)),fov:32,near:.4,far:260,tall:1.25},
  screen:{eye:V(...W(.02,-.96,.4)),at:V(...W(.03,.02,.082)),fov:32,near:.4,far:260,tall:1.4},
  final:{eye:V(...W(.0,-1.62,.44)),at:V(...W(0,.1,.073)),fov:36,near:1,far:260,tall:1.05},
  part:{eye:V(...W(.12,-.33,.245)),at:V(...W(0,-.012,.006)),fov:24,near:.4,far:260,tall:.5},
  robots:{eye:V(...W(-.31,-.45,.29)),at:V(...W(-.5,.03,.062)),fov:35,near:.4,far:260,tall:.75},
  machining:{eye:V(...W(.36,-.33,.27)),at:V(...W(.485,.025,.02)),fov:33,near:.4,far:260,tall:.8},
  software:{eye:V(...W(.15,-.215,.33)),at:V(...W(.08,.25,.08)),fov:45,near:.4,far:260,tall:.6},
  // In the mill's own units.
  watch:{eye:V(1.35,2.7,4.4),at:V(.02,.02,-.02),fov:30,near:.15,far:60},
  near:{eye:V(-1.75,1.12,2.25),at:V(-.36,.24,.12),fov:29,near:.08,far:60,tall:.5},
  save:{eye:V(-1.48,1.04,2.02),at:V(.05,.05,.03),fov:32,near:.08,far:60,tall:.5},
  build:{eye:V(1.6,1.75,2.7),at:V(0,.1,0),fov:27,near:.08,far:60,tall:.5},
  probe:{eye:V(1.05,.95,2.05),at:V(.42,.12,-.35),fov:30,near:.08,far:60,tall:.4}
 };
 // A phone is held upright, so some of them stand somewhere else.
 const upright={save:{eye:V(-1.75,1.3,2.55),at:V(-.02,-.06,.1),fov:34,near:.08,far:60,tall:.5},wide:shot([0,1.35,7.6],[-.15,1.32,0],56,{tall:0}),wide2:shot([-.05,1.25,7.1],[-.15,1.3,0],58,{tall:0}),probe:{eye:V(-.8,1.4,2.5),at:V(.58,.12,-.39),fov:30,near:.08,far:60,tall:.1},final:{eye:V(...W(.0,-1.62,.56)),at:V(...W(0,.1,-.09)),fov:36,near:1,far:260,tall:1.12},desk:{...shots.desk,at:V(...W(.012,.02,.07))},screen:{...shots.screen,at:V(...W(.012,.02,.05))}},pick=k=>tallNow()>.5&&upright[k]||shots[k];
 let sunWas=1e9,lampWas=1e9;
 let space='A',leg=null,aspect=16/9;const focusAt=V();
 const put=s=>{live.eye.copy(s.eye);live.at.copy(s.at);live.fov=s.fov;live.near=s.near??.12;live.far=s.far??14000;live.tall=s.tall??.75;live.focus=null;live.shift=s.shift??[0,0];leg=null};
 const curve=(P,k,key,o)=>{const n=P.length-1,x=k*n,i=Math.min(n-1,Math.floor(x)),f=x-i,a=P[Math.max(0,i-1)][key],b=P[i][key],c=P[i+1][key],d=P[Math.min(n,i+2)][key],h=(p,q,r,s)=>.5*(2*q+(r-p)*f+(2*p-5*q+4*r-s)*f*f+(3*q-p-3*r+s)*f*f*f);return o.set(h(a.x,b.x,c.x,d.x),h(a.y,b.y,c.y,d.y),h(a.z,b.z,c.z,d.z))};
 function fly(list,secs,then,{ease:e=ease}={}){list=[].concat(list);if(still){put(list.at(-1));then?.();return}leg={P:[{eye:live.eye.clone(),at:live.at.clone(),fov:live.fov},...list],t:0,secs,then,e};const s=list.at(-1);live.far=Math.max(s.far??14000,live.far);live.tallTo=s.tall??.75;live.tall0=live.tall;live.near=Math.min(live.near,s.near??.12)}
 function moveCam(dt){if(!leg)return;leg.t+=dt;const k=Math.min(1,leg.t/leg.secs),x=leg.e(k),n=leg.P.length-1,i=Math.min(n-1,Math.floor(x*n));curve(leg.P,x,'eye',live.eye);curve(leg.P,x,'at',live.at);live.fov=mix(leg.P[i].fov,leg.P[i+1].fov,x*n-i);live.tall=mix(live.tall0,live.tallTo,x);if(k>=1){const s=leg.P.at(-1),f=leg.then;live.far=s.far??14000;live.near=s.near??.12;leg=null;f?.()}}
 // Reach place n of a path at time ts[n], without stopping there.
 const timed=ts=>{const n=ts.length,d=ts.slice(1).map((t,i)=>1/(t-ts[i])),m=ts.map((_,i)=>i===0||i===n-1?0:2/(1/d[i-1]+1/d[i]));return k=>{const t=ts[0]+k*(ts[n-1]-ts[0]);let i=0;while(i<n-2&&t>ts[i+1])i++;const h=ts[i+1]-ts[i],u=(t-ts[i])/h;return ((2*u**3-3*u*u+1)*i+(u**3-2*u*u+u)*h*m[i]+(3*u*u-2*u**3)*(i+1)+(u**3-u*u)*h*m[i+1])/(n-1)}};
 const inMill=v=>v.clone().sub(shedAt).multiplyScalar(10),outMill=v=>v.clone().multiplyScalar(.1).add(shedAt);
 const tallNow=()=>clamp(1.45-aspect,0,1);
 // In front of the desk's screen, so that it fills the view to the edges.
 function atScreen(){const f=mcam.fov*Math.PI/360,h=.242*K,w=.43*K,t=tallNow(),a=aspect,d=Math.min(h/2/Math.tan(f),w/2/Math.tan(f)/a)*(1-t*.22),c=bench.world(bench.mon[0],bench.mon[1]-.0085,bench.mon[2]);return {eye:c.clone().add(V(0,0,d)),at:c,fov:mcam.fov/(1+t*.18),near:.4,far:260,tall:0}}
 function watchLike(){const f=mcam.fov*Math.PI/360,wide=aspect>16/9;return {...shots.watch,fov:(wide?2*Math.atan(Math.tan(f)*16/9/aspect)*180/Math.PI:mcam.fov)/(1+tallNow()*.18),tall:0}}
 mcam.position.copy(shots.watch.eye);mcam.lookAt(shots.watch.at);mcam.updateMatrixWorld();mcam.updateProjectionMatrix();
 const gouge={eye:V(.78,1.75,1.62),at:V(.02,.2,.02)};let peer=0;
 function lookIn(dt){const w=(phase==='verdict'&&since()>.9)?1:0;peer+=(w-peer)*Math.min(1,dt*(w?1.6:9));mcam.position.lerpVectors(shots.watch.eye,gouge.eye,peer);focusAt.lerpVectors(shots.watch.at,gouge.at,peer);mcam.lookAt(focusAt);mcam.updateMatrixWorld()}
 // The state of the story ---------------------------------------------------------
 let phase='',T0=0,time=0,line='',tries=0,result=null,auto=0,breakAt=sim.breaks[0],press=0,mode='earth',shown=0,held=false,struggle=9,slow=1,run=0,home=false,ended=false,place=null,seen=new Set(),nav=null,unT=-1,knobAt=-1,knobTo=-1,stopDown=0,flash=0,sailYaw=stuck,lamps=0,craneTo=0,craneAtNow=0,rolled=0,roll=false,cutter='rough',tz=34,spill=0,puffed=0,lookAt=6.5,third=Infinity,scriptStep=0;
 const S=ctx.sound;let hum=null,cutS=null,tone=null,air=null,pad=null;
 const say=(t,h='')=>{line=t;ctx.say(t,h)};
 // Labels in the mill: how far each one ran on, standing on the rule.
 const tab=(txt,c)=>{const q=document.createElement('canvas');q.width=320;q.height=150;const g=q.getContext('2d');g.fillStyle=c;g.beginPath();g.roundRect(4,4,312,104,14);g.fill();g.beginPath();g.moveTo(140,106);g.lineTo(180,106);g.lineTo(160,148);g.fill();g.font='700 58px Manrope,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c==='#e9e2d0'?'#1c1a16':'#fff4ec';g.fillText(txt,160,58);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(.2,.094),new T.MeshBasicMaterial({map:t,transparent:true,color:new T.Color(.8,.8,.8)}));m.position.y=.1;return m};
 let tabs=[];const clearTabs=()=>{for(const m of tabs){mill.scene.remove(m);m.material.map.dispose();m.material.dispose()}tabs=[]},addTab=(mm,txt,c)=>{const m=tab(txt,c);m.position.set(-.54+mm*.01,.108,.5);m.rotation.x=-.2;mill.scene.add(m);tabs.push(m);return m};
 const hits={rover:V(1.5,1.1,.35),shed:V(-2.35,1.2,-1.4)};
 const near=(p,c,r)=>p.ray.ray.distanceToPoint(c)<r,hitIn=(p,o)=>p.ray.intersectObject(o,true)[0];
 function sounds(){hum=S.loop('spindle',{gain:0,rate:.8});cutS=S.loop('cut',{gain:0,rate:.9});tone=S.note({freq:55,gain:0,partials:[[1,1],[2,.35],[3,.12]]});air=S.hiss({gain:0,freq:240,q:.5,type:'lowpass'});pad=S.note({freq:110,gain:0,partials:[[1,.6],[1.5,.4],[2,.25],[3,.1]]})}
 const quiet=()=>{hum?.set({gain:0});cutS?.set({gain:0});tone?.set({gain:0});air?.set({gain:0});pad?.set({gain:0})};
 // Which place is being drawn ----------------------------------------------------
 function show(what){moon.visible=what==='moon'||what==='both';bench.G.visible=what!=='moon';bench.desk.visible=what==='desk';bench.seats.visible=bench.part.visible=what==='final';bench.tray.visible=what==='both';sun.shadow.autoUpdate=false;sunNow();lampWas=1e9;if(!moon.visible)sun.intensity=0;bench.lamp.shadow.autoUpdate=false}
 const go=(p,...a)=>{phase=p;T0=time;auto=0;scriptStep=0;PH[p].enter?.(...a)};
 const since=()=>time-T0;
 const tired=(h,a)=>{const i=ctx.idle();return i>a?2:i>h?1:0};
 // Things that happen --------------------------------------------------------------
 const PH={
  arrive:{enter(){space='A';show('moon');sun.intensity=7;sunWide(.2);land.U.reach.value=2e4;put(pick('wide'));fly(pick('wide2'),11,null,{ease:t=>t});say('');quiet();tone.set({gain:.012})},
   tick(){const t=since();if(t>3.6&&scriptStep<1){scriptStep=1;say('Nothing can be delivered here. One rover has stopped.','Press the rover')}
    if(t>3.6&&(ctx.idle()>9||t>16))go('need')}},
  need:{enter(){fly(shots.rover,3.2);struggle=-1.6;lookAt=6.5;say('Its panel must face the Sun. The cold has seized one bearing.','Press the mast')},
   tick(){const t=since();if(t>lookAt&&scriptStep<1){scriptStep=1;fly(shots.both,3);say('It needs one new part. The small mill over there can make it.','Press the lit window')}if(t>lookAt+(ctx.film?3.4:4)&&tired(8,7)>1||t>lookAt+14)go('push')}},
  push:{enter(){say('You will run the mill. From Earth.');const s=shots.window;fly([shot([-1.35,1.32,2.9],[-2.2,1.26,-.9],31),s,shot([-2.33,1.36,-.62],[-2.35,1.2,-1.95],31)],4.6,()=>{const e=inMill(live.eye),a=inMill(live.at);space='B';mill.begin();put({eye:e,at:a,fov:live.fov,near:.1,far:60});fly([{eye:V(.7,2.7,8.6),at:V(0,.4,0),fov:31},watchLike()],still?0:2.6,toDesk,{ease:t=>1-Math.pow(1-t,3)})})}},
  desk:{enter(again){space='A';show('desk');bench.R.want=.6;bench.L.want=1700;bench.L.to.set(.08,.0,.1);reset();if(again)fly(pick('desk'),1.2);say('Run the mill from Earth. Press STOP when the cutter breaks.','The red button, or the space bar')},tick:tickDesk},
  verdict:{enter(){puffed=0},tick(){const t=since();if(t>.8&&!puffed){puffed=1;mill.blow();S.play('hiss2',{gain:.05})}if(t>4.2&&scriptStep<1){scriptStep=1;fly(pick('desk'),1.8);say('Nobody on Earth is fast enough. Let the mill decide.','Turn the knob to MOON, or press the red button to try again')}
    if(scriptStep&&t>(ctx.film?6.6:7)&&tired(8,8)>1)give()}},
  hand:{enter(){say('This message goes once. After that, the mill thinks for itself.')},tick(){const t=since();leg||0;const p=sim.pulse(t-.45);bench.send(p.leg,p.at);if(t>.45+sim.there&&scriptStep<1){scriptStep=1;S.tick({gain:.12});flash=1;mill.lamp.userData.want=1}if(t>.45+sim.back&&scriptStep<2){scriptStep=2;fly(atScreen(),still?0:1.9,()=>{space='B';put(watchLike());go('self')})}}},
  self:{enter(){puffed=0;mill.blank();mill.read('watching','its own cutting force');mill.bits('rough');clearTabs();const mm=result?Math.round(Math.min(116,result.mm)):112;addTab(Math.min(114,mm),(result?'You ':'Earth ')+mm,'#8f2a1c');breakAt=sim.breaks[1];run=breakAt-(still?.8:1.9);mill.to(run);slow=1;fly(shots.near,still?0:1.7);say('Same cut. The same tooth breaks.')},tick:tickSelf},
  make:{enter(){clearTabs();mill.read('cutting','watching itself');say('Now it changes the cutter and finishes the part. Nobody tells it to.');mill.M.restart();const n=still?46:0;for(const m of mill.M.run.moves)m.done=0;mill.M.jump(mill.M.before(4));mill.M.R.speed=1;fly([{eye:V(-.3,1.9,3.1),at:V(0,.1,0),fov:28},shots.build],still?0:8.5)},tick:tickMake},
  size:{enter(){mill.bits('probe');mill.blow();S.play('hiss1',{gain:.1});fly(pick('probe'),still?0:2.2);tz=60;say('It measures 42.054. That is 0.054 mm too big, on purpose.')},tick:tickSize},
  fit:{enter(){leaveMill()},tick:tickFit},
  undo:{enter(){unT=0;say('');show('both');bench.R.want=0;bench.R.on=0;bench.L.want=0;bench.L.power=0;for(const n of bench.names)bench.small[n].want=1;quiet();pad.set({gain:.03,freq:98});
    const s=(x,y,z,ax,ay,az,f=32)=>({eye:V(...W(x,y,z)),at:V(...W(ax,ay,az)),fov:f,near:.3,far:14000});
    fly([shot([-1.1,2.6,7.6],[.2,.7,-.2],33),shot([-3.2,7.4,14.2],[-.9,-.4,-.3],33),s(.69,-.62,.36,.62,.15,.065),s(.36,-.56,.33,.30,.15,.035),s(.05,-.52,.25,.0,.14,.045),s(-.2,-.50,.22,-.27,.13,.06),s(-.42,-.66,.26,-.5,.14,.125),{...shots.part,near:.3}],still?0:17.6,null,{ease:timed([0,2.4,5.3,8.1,10,11.8,13.6,15.4,17.6])});if(still){unT=4.4;put(shot([-3.2,7.4,14.2],[-.9,-.4,-.3],33))}},tick:tickUndo},
  open:{enter(){home=true;bench.dawn(0);show('final');bench.stand(-.38,.26);for(const n of bench.names){bench.small[n].want=bench.small[n].on=0}bench.L.to.set(0,.01,0);bench.L.want=2150;put(shots.part);bench.seats.visible=still;S.play('latch1',{gain:.2});say('It starts with one part nobody can get.')},tick(){const t=since();if(scriptStep>0)bench.dawn(ease((t-3)/10));if(t>3.4&&scriptStep<1){scriptStep=1;bench.R.want=1;bench.L.want=2900;bench.seats.visible=true;fly(pick('final'),still?0:5.2)}if(t>7.2&&scriptStep<2){scriptStep=2;say('Three people make it real. These places are open.','Touch a place');ended=true;ctx.done();links()}
    // Nobody touches anything: the lamp visits each place by itself.
    if(scriptStep>1&&t>third+(still?6:7)){third=Infinity;return visit(null)}
    if(scriptStep>1&&t>11&&ctx.idle()>8){const i=Math.floor((t-11)/6.5)%4,k=['robots','machining','software',null][i];if(k!==place)visit(k)}}}
 };
 function reset(){mill.blank();mill.bits('rough');mill.begin();mill.end();run=0;breakAt=sim.breaks[ctx.film||Math.random()<.5?0:1];press=0;result=null;mode='run';knobTo=-1;slow=1;shown=0;auto=0;tz=34;clearTabs();mill.lamp.userData.want=.55}
 function toDesk(){const s=atScreen();space='A';show('desk');bench.R.on=.6;bench.L.power=1700;bench.stand(-.47,.15);put(s);go('desk');fly(pick('desk'),still?0:3)}
 function hitStop(){if(phase==='verdict'&&scriptStep){tries++;S.play('release1',{gain:.16});go('desk',true);return}if(phase!=='desk'||press||since()<.6)return;press=time;stopDown=1;S.thud({gain:.34});S.play('clamp1',{gain:.12});result=sim.late(breakAt,run)}
 function give(){if(!['verdict','desk'].includes(phase)||knobTo>0)return;knobTo=1;S.play('latch2',{gain:.24});S.tick();setTimeout(()=>{},0);go('hand')}
 function tickDesk(dt){
  // What the screen shows is already 1.28 seconds old; so is your timing.
  const t=since();if(t>.9){run+=dt;mill.J.stop=result?result.stopAt:Infinity;mill.J.broke=breakAt;const was=mill.J.limp;mill.to(run);if(mill.J.limp&&!was&&!still){flash=.6;S.play('snap1',{gain:.26})}}
  const gone=run>breakAt,over=run>=(result?.stopAt??Infinity);
  if(!press&&(ctx.film||ctx.idle()>8||t>14)&&run>breakAt+sim.quick)hitStop();
  if(!press&&run>breakAt+3)hitStop();
  if(result){const p=sim.pulse(run-(result.stopAt-sim.back));bench.send(p.leg,p.at);if(p.leg===-1&&!result.there){result.there=1;S.tick({gain:.1,pan:-.3})}
   if(scriptStep<1&&run>result.stopAt-sim.back+.35){scriptStep=1;fly(pick('screen'),still?0:2.4);say('Your message is on its way. The cutter is not waiting.')}}
  if(over){bench.send(0);const mm=Math.round(Math.min(116,result.mm));S.thud({gain:.2});mode='stopped';
   if(result.good)say('You stopped a good part. The tooth had not broken yet.','Press the red button to try again');else say(result.mm>116?'Your STOP took 1.3 seconds to arrive. The cutter ran right through.':result.early?`You pressed early, and still too late. The cutter ran on ${mm} mm.`:`Your STOP took 1.3 seconds to arrive. The cutter ran on ${mm} mm.`);addTabDesk(mm);go('verdict')}
 }
 const addTabDesk=mm=>{if(mm>0)addTab(Math.min(114,mm),mm+' mm','#8f2a1c')};
 function tickSelf(dt){
  const t=since();slow=run>breakAt-.03&&run<breakAt+sim.onSpot?.055:1;if(scriptStep<1){run=Math.min(run+dt*slow,breakAt+sim.onSpot);mill.J.broke=breakAt;const was=mill.J.limp;mill.to(run);if(mill.J.limp&&!was)S.play('snap1',{gain:.2,rate:.6});
   if(run>=breakAt+sim.onSpot-1e-6){scriptStep=1;T0=time;mode='held';mill.read('stopped','1.6 mm after the break');S.play('brake1',{gain:.14});fly(pick('save'),still?0:1.6);say('It felt the break and stopped by itself. 1.6 mm.');addTab(sim.nick,'1.6 mm','#e9e2d0')}}
  else{if(t>2.5&&!puffed){puffed=1;mill.blow();S.play('hiss1',{gain:.1})}if(t>4.9)go('make')}}
 function tickMake(dt){const M=mill.M,t=since();
  // The rest of the part at about thirty times the speed it would really take.
  M.R.speed+=(38-M.R.speed)*Math.min(1,dt*1.1);if(still)M.R.speed=400;const end=M.run.total;if(M.time<end){M.advance(dt*M.R.speed);M.upload()}else if(t>4)return go('size');if(t>11.5){M.jump(end);M.upload();return go('size')}
  mill.bits(M.opNow<0?'rough':M.ops[M.opNow].tool)}
 function tickSize(dt){const t=since();tz=mix(60,18,ease((t-.8)/1.5));mill.read(t<2.6?'. . .':'42.054',t<2.6?'measuring':'mm across, at 20 °C');if(t>2.6&&scriptStep<1){scriptStep=1;S.ring({gain:.08})}
  if(t>5.2){const k=ease((t-5.6)/3),d=mix(20,sim.cold,k),gap=Math.max(0,sim.slack(sim.aim[0],d));if(scriptStep<2){scriptStep=2;say('Outside it gets to 100 below. The cold closes it to a perfect fit.')}mill.read((d<0?'−':'')+Math.abs(Math.round(d))+' °C',gap<.0005?'no room left: it fits':gap.toFixed(3)+' mm of room',k>.99?'#ffd9a6':'#cfe2ff')}
  if(t>10.6)go('fit')}
 function leaveMill(){mill.read('42.054','mm across, at 20 °C');fly([{eye:V(.4,1.9,5.2),at:V(0,.7,0),fov:31},{eye:V(.35,2.7,11.6),at:V(0,1.4,0),fov:31}],still?0:2.2,()=>{space='A';mill.end();show('moon');sun.intensity=7;sailYaw=stuck;craneTo=0;const e=outMill(live.eye),a=outMill(live.at);put({eye:e,at:a,fov:live.fov});fly([shot([-1.1,1.5,2.7],[-.6,1.1,-.3],31),shots.joint],still?0:3,()=>{scriptStep=1;T0=time;say('Fitted. Now try the mast again.','Press the mast')});say('')})}
 function tickFit(dt){const t=since();if(scriptStep===1&&(t>1.2&&craneTo===0)){craneTo=1;S.play('release2',{gain:.05})}
  if(scriptStep===1&&(ctx.film?t>2.4:ctx.idle()>8||t>13))turnMast();
  if(scriptStep===2){const k=ease(t/4.6);sailYaw=mix(stuck,facing-face0,k);if(k>=1){scriptStep=3;T0=time;lamps=1;S.play('latch1',{gain:.1});say('Same loop. Different machine. Nobody had to be fast.');ctx.stamp('42.054 for the cold. Made on the Moon.')}}
  if(scriptStep===3&&t>1.4)roll=true;if(scriptStep===3&&t>5.4)go('undo')}
 function turnMast(){if(scriptStep!==1)return;scriptStep=2;T0=time;fly(shots.sail,still?0:4.4);S.note&&tone.set({gain:.05,freq:46});say('')}
 function tickUndo(dt){unT+=dt;const t=unT;
  // Sunlight draws in from the hills to a lamp's pool on the tray, then goes out.
  const pull=ease(t/4.4),r=Math.exp(mix(Math.log(9000),Math.log(6.6),pull));land.U.reach.value=t>5.9?mix(6.6,.2,ease((t-5.9)/.9)):r;land.U.edge.value=mix(.35,.07,pull);earth.U.on.value=1-ease((t-1.2)/1.6);earth.mesh.visible=t<3;for(const m of masts)m.visible=t<2.2;land.land.visible=t<4.6;
  sun.intensity=7*(1-ease((t-5.9)/.8));sunWide(Math.max(.055,.2*(1-pull*.72)));land.U.warm.value=.5*(1-ease((t-6)/.6));paneU.on.value=1-ease((t-6)/.6);land.U.beam.value=lamps*1.2*(1-ease((t-6)/.5));
  if(t>3.2&&scriptStep<1){scriptStep=1;say('None of this exists yet.')}
  if(t>6.9&&moon.visible){moon.visible=false;bench.tray.visible=false;if(still)put({eye:V(...W(.03,-1.02,.44)),at:V(...W(.03,.15,.05)),fov:42,near:.3,far:260})}
  const off=[8.9,10.7,12.4,14.1,16.1];bench.names.forEach((n,i)=>{const s=bench.small[n];if(t>off[i]&&s.want){s.want=0;S.play('latch'+(1+i%2),{gain:.12,rate:1-.05*i});S.hit([[88-6*i,.5,.6]],{gain:.12,snap:0});pad.set({gain:.03*(1-(i+1)/5),freq:98})}});
  // The model still lit throws a little light on the wood round it.
  const k0=t>6.6?bench.names.findIndex(n=>bench.small[n].want):-1;spill=0;if(k0>=0){const [x,y]=bench.small[bench.names[k0]].at;bench.glow.position.copy(bench.world(x+.02,y-.075,.085));bench.glow.color.set([0x9fc0ff,0xffd2a0,0xcfe0ff,0xff9a50,0xffe2c0][k0]);spill=[16,14,22,18,12][k0]}
  const spin=t<14.2?1:Math.max(0,1-(t-14.2)/1.8);bench.rotor.rotation.z-=dt*1.6*spin*spin;
  if(t>=17.6){spill=0;go('open')}}
 // The end ------------------------------------------------------------------------
 const said={robots:['Year one: the robot loads parts it has never seen. All night. Alone.','For someone who has built robots that work'],machining:['Year one: teach it to hold and cut the way you would.','For someone who has cut metal and run a shop'],software:['Year one: make it know when it is not sure, and ask.','For someone who has built software that decides']};
 function visit(k){place=k;S.play('tool'+(k==='robots'?1:2),{gain:.05});if(!k){bench.L.to.set(0,.01,0);bench.L.want=2900;fly(pick('final'),still?0:2.2);if(seen.size===3){bench.wind.want=1;pad.set({gain:.03,freq:147});say('With all three, that turbine could turn again.','FORGE is an idea today. The places are open')}else say('FORGE is an idea today. Three places are open.','Touch a place, or read the plan');return}
  const [x,y]=bench.places[k];bench.L.to.set(x,.02,-y);bench.L.want=k==='software'?2000:2400;fly(shots[k],still?0:2.1);say(...said[k]);seen.add(k);third=seen.size===3&&!bench.wind.want?since():Infinity}
 function links(){if(nav||typeof document==='undefined')return;const m=document.querySelector('main');if(!m)return;nav=document.createElement('nav');nav.setAttribute('aria-label','Where to go now');nav.style.cssText='display:flex;flex-wrap:wrap;gap:'+(small?'4px 15px':'10px 22px')+';margin-top:14px;pointer-events:auto;font-size:'+(small?14.5:16)+'px;font-weight:650';
  const a=(t,h)=>{const e=document.createElement(h?'a':'button');e.textContent=t;if(h)e.href=h;else{e.type='button';e.onclick=()=>ctx.go('ridge')}e.style.cssText='min-height:44px;display:inline-flex;align-items:center;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px;color:#f4f3ef';nav.append(e)};a('Read the plan','../#vision');a('See the first step','../#phase1');a('Begin again');m.append(nav)}
 // Hands ---------------------------------------------------------------------------
 function press_(p){
  if(phase==='arrive'){if(near(p,hits.shed,1.3)&&since()>3.6)return go('push');if(since()>1)return go('need')}
  if(phase==='need'){if(near(p,hits.shed,1.4))return go('push');if(near(p,V(1.5,1.3,.4),1)){if(struggle>0&&struggle<1.6)return;struggle=-.001;if(!scriptStep){say('Stuck. The cold shrank the seat tight round its bearing.');lookAt=since()+3}return}return go('push')}
  if(phase==='desk'||phase==='verdict'){if(hitIn(p,bench.knob)||near(p,bench.knob.getWorldPosition(V()),.5)){if(phase==='verdict')give();else if(mode==='run'&&!press){ctx.hint('First try it yourself. Press STOP when the cutter breaks')}return}if(hitIn(p,bench.box))return hitStop();return}
  if(phase==='fit'&&scriptStep===1&&near(p,V(1.5,1.1,.4),.8))return turnMast();
  if(phase==='open'&&ended){let best=null,d=.3*K;for(const k in bench.places){const [x,y]=bench.places[k],q=p.ray.ray.distanceToPoint(bench.world(x,y,.03));if(q<d){d=q;best=k}}visit(best===place?null:best)}
 }
 const cursor=p=>{if(phase==='arrive'||phase==='need')return near(p,hits.shed,1.2)||near(p,V(1.5,1.2,.4),1)?'pointer':null;if(phase==='desk'||phase==='verdict')return hitIn(p,bench.box)?'pointer':null;if(phase==='fit')return near(p,V(1.5,1.1,.4),.8)?'pointer':null;if(ended){for(const k in bench.places){const [x,y]=bench.places[k];if(p.ray.ray.distanceToPoint(bench.world(x,y,.03))<.22*K)return 'pointer'}}return null};
 // Every frame ----------------------------------------------------------------------
 let rtAge=0,half=false;const view=new T.Frustum(),viewM=new T.Matrix4(),paneBall=new T.Sphere();
 function update(dt,clock){
  time+=dt;moveCam(dt);PH[phase].tick?.(dt);if(moon.visible){aimShadow();mount.visible=live.eye.distanceTo(rover.position)<3.4}
  // The mill, wherever it is being watched from.
  if(bench.desk.visible)lookIn(dt);const J=mill.J,inside=['push','desk','verdict','hand','self','make','size','fit'].includes(phase)||phase==='arrive'||phase==='need';
  if(inside){const want=mill.lamp.userData.want??.55;mill.lamp.intensity+=(want*(bench.desk.visible&&space==='A'?165:200)-mill.lamp.intensity)*Math.min(1,dt*3);
   if(phase==='make'){const p=mill.M.tip;mill.stand(p[0],p[1],p[2],dt,1);mill.M.spin.visible=true}
   else if(phase==='size')mill.stand(20.9,0,tz,dt,0);
   else{const limp=J.limp&&run<J.stop&&!(phase==='self'&&scriptStep>0),stopped=(phase==='self'&&scriptStep>0)||mode==='stopped';const lift=phase==='self'&&scriptStep>0?ease((since()-2.4)/1.3)*46:phase==='verdict'?ease((since()-.5)/1.2)*60:0;mill.stand(J.x,J.y,J.z+lift,dt*(phase==='self'?Math.max(.12,slow):1),stopped?0:1,J.limp?1:0)}
   const e0=phase==='push'||phase==='desk'?.3:phase==='verdict'||phase==='hand'?.6:1;mill.scene.environmentIntensity+=(e0-mill.scene.environmentIntensity)*Math.min(1,dt*2.5);
   mill.chips(dt*(phase==='self'&&slow<1?.1:1));mill.M.update(dt)}
  // Monitor: the count runs while the message is in the air.
  if(phase==='desk'||phase==='verdict'||phase==='hand'){const mm=run>breakAt?Math.min(116,(Math.min(run,result?.stopAt??1e9)-breakAt)*sim.feed):0;bench.caption(phase==='hand'?'Deciding on the Moon':'From the Moon, 1.3 s ago',mm>0?`Ran on ${mm.toFixed(0)} mm`:'Cutting',mm>0)}
  knobAt+=(knobTo-knobAt)*Math.min(1,dt*9);bench.knob.rotation.y=-knobAt*.85;stopDown+=((press&&mode!=='stopped'?1:0)-stopDown)*Math.min(1,dt*22);bench.stop.position.y=.034+.069-stopDown*.007;
  bench.glow.intensity+=((bench.dot.visible?26:spill)-bench.glow.intensity)*Math.min(1,dt*(phase==='undo'?26:14));
  // The rover strains against its bearing, gives up, and later turns freely.
  if(struggle<3){if(struggle<0&&struggle+dt>=0&&phase==='need'){S.play('rail',{gain:.05,rate:.5});S.hit([[52,.5,1],[77,.3,.5]],{gain:.2,snap:.05})}struggle+=dt;const s=struggle;sailYaw=stuck+(s>0&&s<1.6&&phase!=='fit'?(.035*Math.min(1,s*3)*(1-ease((s-1.1)/.4))+(still?0:.004*Math.sin(s*70)*(s<1.1))):0)}sail.rotation.y=sailYaw;post.rotation.y=sailYaw;
  craneAtNow+=(craneTo-craneAtNow)*Math.min(1,dt*.9);crane.rotation.y=1.02+craneAtNow*1.1;
  if(roll&&drive<1.5){rolled=Math.min(1,rolled+dt*.8);drive=Math.min(1.5,drive+dt*.34*ease(rolled));setRover();land.U.rolled.value.set(-.66,drive-.66+.02,0,0)}
  const on=lamps*(1-(phase==='undo'?ease((unT-6)/.5):0));skin.headlamp.emissiveIntensity+=((on?26*on:.05)-skin.headlamp.emissiveIntensity)*Math.min(1,dt*5);if(phase!=='undo')land.U.beam.value+=(on*1.2-land.U.beam.value)*Math.min(1,dt*4);land.U.lensAt.value.copy(rover.position).add(V(0,.66,0)).addScaledVector(heading,.75);land.U.beamTo.value.set(heading.x,-.28,heading.z).normalize();
  if(phase==='fit'&&space==='A'){const l=bench.lamp,on=scriptStep<3?1:1-ease(since()/3);l.position.copy(V(-.3,.72,.75).applyAxisAngle(V(0,1,0),face0).add(V(roverAt.x,rover.position.y+.76,roverAt.z)));l.target.position.copy(V(0,.77,.12).applyAxisAngle(V(0,1,0),face0).add(V(roverAt.x,rover.position.y,roverAt.z)));l.angle=.3;l.shadow.camera.near=.15;l.shadow.camera.far=4;l.shadow.autoUpdate=true;l.shadow.normalBias=.0015;l.intensity=9*on}else if(moon.visible&&!bench.G.visible)bench.lamp.intensity=bench.fill.intensity=0;
  if(bench.G.visible){const l=bench.lamp;l.angle=.96;l.shadow.camera.near=3;l.shadow.camera.far=70;l.shadow.normalBias=.03;const wide=phase==='open'?ease((since()-3.4)/3):1;l.shadow.focus=still?(phase==='open'&&!scriptStep?.3:1):mix(.3,1,wide);l.shadow.autoUpdate=false;const n=bench.L.now.x*31+bench.L.now.z*17+bench.L.yaw*5+l.shadow.focus*3+(bench.seats.visible?1:0)+bench.stop.position.y*40;if(l.intensity>1&&(Math.abs(n-lampWas)>1e-5||clock%8.2<.5)){lampWas=n;l.shadow.needsUpdate=true}bench.horizon(live.eye.y);bench.update(dt,clock)}
  // Sound follows what is seen, and only what could be heard.
  const millHeard=space==='B'?1:phase==='desk'||phase==='verdict'?.45:0,cutting=(phase==='desk'&&mode==='run')||(phase==='self'&&scriptStep<1)||phase==='make';
  hum?.set({gain:.09*millHeard*(cutting?1:.2),rate:.8*(slow<1?.35:1)});cutS?.set({gain:cutting?millHeard*(J.limp?.16*(.55+.45*Math.sign(Math.sin(time*46))):.07):0,rate:J.limp?.6:.95});air?.set({gain:phase==='desk'||phase==='verdict'||phase==='hand'?.03:home?.018:0});
 }
 function focus(cam){aspect=cam.aspect;
  // Draw the other scene now, when this frame's camera is final.
  if(space==='A'&&moon.visible&&paneU.on.value>0){const p=pane.getWorldPosition(focusAt),d=p.distanceTo(cam.position);paneU.far.value=ease((d-1.2)/2.6);if(phase==='push'||phase==='fit')land.disc.visible=land.land.visible=land.rocks.visible=rover.visible=d>.95;
   if((d<4.2||rtAge--<=0)&&view.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)).intersectsSphere(paneBall.set(p,.46))){rtAge=20;pcam.copy(cam);pcam.position.copy(inMill(cam.position));pcam.near=d<1?.12:4;pcam.far=240;pcam.updateProjectionMatrix();pcam.updateMatrixWorld();far_(d);const w=rend.domElement.width,h=rend.domElement.height,s=Math.min(1,rtW/w);drawMill(pcam,Math.round(w*s),Math.round(h*s))}paneU.res.value.set(rend.domElement.width,rend.domElement.height)}
  // The picture on the desk comes at half the frame rate, as such pictures do.
  if(space==='A'&&bench.desk.visible&&bench.G.visible&&(half=!half)){mill.M.stock.visible=mill.M.chips.visible=true;dummy.visible=false;const w=small&&cam.position.z-bench.screen.getWorldPosition(focusAt).z<12?1600:rtW;drawMill(mcam,w,w*9/16)}
  if(space==='B'||bench.desk.visible){mill.M.stock.visible=mill.M.chips.visible=true;dummy.visible=false}
  if(space==='B')mill.begin();else room.boxed.value=0;
  return live.focus??undefined}
 const lookEnd={exposure:1.16,bloom:.08,occlusion:.9,vignette:.36,contrast:1.06,saturation:1.05,aperture:.006,maxBlur:.006,shadows:[.95,.99,1.08],lights:[1.03,1,.96]};
 const lookMoon={exposure:1.02,bloom:.045,occlusion:.55,vignette:.3,grain:1.1,contrast:1.13,saturation:1.05,aperture:.0025,maxBlur:.004,shadows:[.97,.99,1.05],lights:[1.01,1,.985]},lookDesk={exposure:1.05,bloom:.07,occlusion:.9,vignette:.42,contrast:1.08,saturation:1.05,aperture:.006,maxBlur:.006,shadows:[.94,.99,1.1],lights:[1.03,1,.96]},lookMill={exposure:1.05,bloom:.06,occlusion:1,vignette:.36,contrast:1.07,saturation:1.04,aperture:.014,maxBlur:.009,shadows:[.98,1,1.04],lights:[1.02,1,.97]};
 const look=()=>space==='B'?lookMill:moon.visible&&!(phase==='undo'&&unT>3.5)?lookMoon:phase==='open'?lookEnd:lookDesk;
 const S0={get scene(){return space==='B'?mill.scene:A},shots:{start:live,...shots},start:'start',limits:{x:.35,y:.16,zoom:.22},look,focus,
  hero:()=>space==='B'?V(0,.1,0):moon.visible?rover.position.clone().add(V(0,.9,0)):bench.world(0,0,.02),
  length:140,back:{how:'The mill would sit in a sealed drum of dry gas, so grease, chips and coolant behave much as on Earth. It starts from a block already close to shape, because every kilogram is flown in. It watches its own cutter, and stops itself.',
   hard:'Stopping is easy. Deciding what to do next is not. Outside the drum there is no air, so heat leaves only through the cold jaws. Moon dust ruins seals. A mill light enough to fly shakes more. None of this is solved.',
   worth:'The Space Station kept about 13,000 kg of spares on board, and was expected to need about 450 kg a year. You cannot pack every spare for the Moon. You could pack metal and send files.',
   links:[['Read the plan','../#vision'],['See the first step','../#phase1'],['The Moon in numbers','https://science.nasa.gov/moon/facts']]},
  controls:[{id:'mast',type:'button',label:"Press the rover's mast",run(){if(phase==='arrive')go('need');else if(phase==='need')press_({ray:{ray:{distanceToPoint:c=>c.x>0?0:9}}});else if(phase==='fit')turnMast()}},{id:'window',type:'button',label:'Go to the workshop window',run(){if(phase==='arrive'||phase==='need')go('push')}},{id:'stop',type:'button',label:'Press STOP, or try again',run:hitStop},{id:'knob',type:'button',label:'Let the mill on the Moon decide',run:give},
   ...['robots','machining','software'].map(k=>({id:k,type:'button',label:`Look at the open place: ${k}`,run(){if(ended)visit(k)}})),{id:'plan',type:'button',label:'Read the plan',run(){location.href='../#vision'}},{id:'again',type:'button',label:'Begin again',run(){ctx.go('ridge')}}],
  enter(){sounds();mill.blank();mill.bits('rough');mill.lamp.userData.want=.55;mill.lamp.intensity=140;mill.to(.4);ctx.eye.cut(live);go('arrive')},update,
  exit(){rt.dispose();nav?.remove();nav=null;room.boxed.value=0;ended=false},
  dispose(){around.dispose();for(const s of [A,mill.scene])s.traverse(o=>{for(const m of [o.material].flat())if(m&&m.isShaderMaterial)m.dispose()})},
  press:press_,hover:cursor,key(e){if(e.key===' '||e.key==='Enter'){if(phase==='desk'||phase==='verdict'){hitStop();return true}if(phase==='arrive')go('need');else if(phase==='need')go('push');else if(phase==='fit')turnMast();else return false;return true}if(e.key.toLowerCase()==='m'&&phase==='verdict'){give();return true}if(ended&&'123'.includes(e.key)){visit(['robots','machining','software'][+e.key-1]);return true}if(e.key==='Escape'&&ended&&place){visit(null);return true}return false},
  // For looking at one moment on its own.
  jump(t){const n=['arrive','need','desk','hand','self','make','size','fit','undo','open'][Math.floor(t)]||'arrive';at(n)},at,phase:()=>phase,peek:()=>({phase,scriptStep,run,breakAt,result,mode,t:since(),idle:ctx.idle()}),shotsList:shots,live,mill,bench,land,get T(){return since()}};
 function at(n){leg=null;scriptStep=0;if(n==='desk')return toDesk();if(['self','make','size'].includes(n)){space='B';put(shots.near);mill.lamp.userData.want=1;mill.lamp.intensity=260;go(n);return}if(n==='fit'){space='B';put(shots.probe);go('fit');return}if(n==='undo'){space='A';lamps=1;sailYaw=facing-face0;put(shots.sail);go('undo');return}if(n==='open'){space='A';go('open');bench.L.power=2150;return}go(n)}
 // Get the second scene's programs ready too, so nothing stalls at the window.
 show('both');bench.G.visible=true;try{await rend.compileAsync(mill.scene,mcam);await rend.compileAsync(A,mcam)}catch{}show('moon');
 return S0
}
