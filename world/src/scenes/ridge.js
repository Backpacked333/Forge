import * as T from 'three';
import {makeSky,makeLand,rad,tau,bearing} from './ridge-land.js';
import {makeHub} from './ridge-hub.js';
import {makeRail} from './ridge-rail.js';
import {surface} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {trip,spinBack,ring as gears} from '../sim/rotor.js';
import {order} from '../sim/facts.js';

// It stopped. One shot: through a hole in a cracked part, out over a ridge at
// dusk, into the hub of the turbine that stopped, and back to the same hole.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,smooth=T.MathUtils.smoothstep,nose=290,name=['no','one','two','three','four','five','six','seven','eight'];
export async function make(ctx){
 const {eye,sound:snd}=ctx,rail=makeRail(ctx),look={exposure:0,occlusion:0,aperture:.012,maxBlur:.012,vignette:.34,bloom:.06,contrast:1.12,saturation:1.12};
 const sky=await makeSky('dusk',{glow:300,peak:217.6,gain:.21,ease:.09,sat:1.25,air:[.00015,140,.00003,1],mist:[.55,.6,.75]});
 const land=await makeLand(ctx,{sky}),hub=await makeHub(ctx,{sky:'dusk',nose,glow:300,peak:217.6,gain:.21,sat:1.25,lightUp:2.1}),part=await model('part.glb');
 const {H}=land,yaw=Math.PI-nose*rad,n=bearing(nose),side=V(-n.z,0,n.x),hubAt=()=>land.H.hub;land.yaw(yaw);H.pitch=90*rad;H.angle=Math.PI-.42;
 const st={at:'hole',told:0,t:0,inside:false,d:0,want:0,apart:0,tripped:false,lift:0,pull:0,scan:0,swept:0,bolts:0,open:0,seen:0,lean:null,leanT:0,exp:0,wantExp:1,blink:0,hold:0,outline:0,done:false,focus:9};
 // The hole. A hundred times life size and a hundred times as far, so the ridge
 // behind it keeps its depth. Nobody can tell.
 const from=V(520,58,395),aim=V(215,108,-60),f=aim.clone().sub(from).normalize(),K=100,gate=new T.Group(),inHole=-4,g0=f.clone().applyAxisAngle(V(0,1,0),-5*rad).add(V(0,.078,0)).normalize();
 gate.position.copy(from).addScaledVector(f,inHole);gate.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(V(0,0,0),g0,V(0,1,0)));land.scene.add(gate);
 {const o=part.parts.cracked.clone(true),m=surface('machined',{wear:.45,tint:.4,rough:.27,scale:24,markScale:90});o.traverse(x=>{if(x.isMesh)x.material=/fract/.test(x.material.name)?surface('fracture'):m});const g=new T.Group();g.rotation.set(Math.PI/2,.10,0);g.scale.setScalar(K);g.add(o);o.position.y=-.028;gate.add(g);
  const wall=new T.Mesh(new T.RingGeometry(1.74,90,96),new T.MeshBasicMaterial({color:0}));wall.position.z=-2.84;gate.add(wall)}
 // A low light skims the metal, so every mark the cutter left shows.
 const skim=new T.SpotLight(0xffd9b0,0,60,.7,.8,2);skim.position.set(-9,6.5,3.2);skim.target.position.set(1,-.6,-1);gate.add(skim,skim.target);const cool=new T.PointLight(0x9fb8e0,0,40,2);cool.position.set(9,-5,5);gate.add(cool);
 const at=(z,off=[0,0])=>gate.localToWorld(V(off[0],off[1],z)).toArray();gate.updateMatrixWorld(true);
 const far=[1.2,22000],near=[.02,60];
 const holeKey={eye:at(6.7,[.25,-.1]),look:at(-40),fov:42,arm:6.7,wide:26},findKey={eye:from.toArray(),look:aim.toArray(),fov:42,arm:40,wide:31};
 // Hub places. Work looks at blade B, good looks at blade C, out looks through the hatch.
 const tall=innerWidth<innerHeight,work={eye:[-.045,.27,-.19],look:tall?[-.79,.44,-.735]:[-.765,.452,-.755],fov:35,arm:.78,wide:41},close={eye:[-.27,.33,-.38],look:[-.80,.452,-.785],fov:38,arm:.55,wide:33},goodKey={eye:[.40,.36,-.45],look:[.815,.455,-.835],fov:35,arm:.5,wide:27},endKey={eye:[.0,.0,.92],look:[0,.0,2.4],fov:33,arm:.335,wide:20};
 const rings=[...land.farOnes.map((t,i)=>({t,i})),{t:land.hero,hero:true}];
 // Sound ----------------------------------------------------------------------
 const wind=snd.hiss({freq:380,q:.4}),gust=snd.hiss({freq:900,q:.8}),pass=snd.hiss({freq:240,q:1.1}),hollow=snd.note({freq:58,partials:[[1,.6],[1.5,.22],[2.02,.16],[3.1,.05]]}),whirr=snd.loop('motor',{gain:0}),creak=snd.note({freq:92,partials:[[1,.5],[2.7,.3],[4.1,.2]],type:'triangle'});
 const go=k=>{st.at=k;st.t=0;st.told=0};
 const say=(a,b='')=>ctx.say(a,b);

 // Acts -------------------------------------------------------------------------
 function through(){if(st.at!=='hole')return;go('through');say('');snd.play('hiss1',{gain:.05,rate:.6});st.focus=600;
  rail.play([{t:1.25,eye:at(.4),look:at(-60),fov:46,arm:8,wide:28,pace:1.1},{t:3.2,...findKey}],{marks:[[1.7,()=>{gate.visible=false}]],then:()=>{go('find');say('One of these has stopped. Find it.','Press a turbine')}})}
 function pick(r){if(st.at!=='find')return;
  if(!r.hero){st.lean=r;st.leanT=2.4;say('This one is working. Keep looking.','Look for blades that stand still');snd.play('hiss2',{gain:.03,rate:.45});return}
  go('fly');st.lean=null;say('Its blades are turned edge-on, so the wind slips past.');snd.hit([[92,1.4,1],[138,.9,.4]],{gain:.12,snap:.05});
  const h=hubAt(),p=(a,s,u)=>h.clone().addScaledVector(n,a).addScaledVector(side,s).add(V(0,u,0)).toArray();
  rail.play([{t:2.3,eye:[265,205,215],look:h.toArray(),fov:36,arm:40,wide:22},{t:4.3,eye:p(26,-52,10),look:p(0,0,2),fov:34,arm:30,wide:26},{t:6.6,eye:p(24,-7,3),look:p(0,0,1),fov:34,arm:20,wide:30,pace:.55},{t:9.0,eye:p(5.2,-.05,.50),look:p(0,0,.06),fov:36,arm:3,wide:22,pace:.9},{t:10.2,eye:p(2.85,0,.25),look:p(-2,0,-.17),fov:40,arm:1,wide:22}],
   {marks:[[.1,()=>rail.range(1.5,22000)],[5.0,()=>say('It stopped itself. Why?')],[7.4,()=>{st.hatch=1;snd.play('latch1',{gain:.16,rate:.8})}],[8.2,()=>rail.range(.4,22000)],[9.7,()=>st.wantExp=0]],then:enterHub})}
 function enterHub(){st.inside=true;go('enter');st.exp=0;st.wantExp=1;say('');rail.hold({eye:[0,0,1.9],look:[-.12,.12,-1],fov:46,arm:.6,wide:30},near);st.focusNow=1.6;
  rail.play([{t:1.5,eye:[.10,.10,.75],look:[-.42,.30,-.9],fov:42,arm:.6,wide:32},{t:3.4,...work}],{then:()=>{go('turn');say('Two sensors read this blade. Turn it and watch both.','Drag the big gear ring')}})}
 function trips(){st.tripped=true;go('trip');snd.play('snap1',{gain:.35});snd.hit([[1400,.05,1],[620,.09,.7],[210,.12,.5]],{gain:.3,snap:.8});say("The blade moved. This sensor says it didn't.")}
 function toLift(){go('lift');say('One cracked mount. Lift it out.','Drag the mount towards you');rail.play([{t:1.8,...close}]);hub.screwsB.forEach((s,i)=>{s.out=-.35-i*.26});st.want=st.d=0}
 function lifted(){go('held');say('This is the ring you looked through.');snd.play('release1',{gain:.16});rail.play([{t:2.6,eye:[.02,.20,-.02],look:[-.40,.34,-.52],fov:33,arm:.5,wide:24}],{then:()=>0})}
 function toGood(){go('swing');say("The next blade's mount is still good. Measure it.",'Drag the line of light across');rail.play([{t:1.3,eye:[.05,.22,.0],look:[.25,.34,-.9],fov:36,arm:.5,wide:26},{t:2.8,...goodKey}],{then:()=>go('measure')});snd.play('latch2',{gain:.1})}
 function measured(){go('shape');say('We have the shape. Not how tight the bearing must sit.');snd.ring({gain:.12});st.outWant=1}
 function toEnd(){go('end');rail.play([{t:1.4,eye:[.12,.12,-.16],look:[.7,.12,1.1],fov:35,arm:.4,wide:22},{t:3.6,...endKey}],{then:()=>{go('made');say(`${name[order.turbines][0].toUpperCase()+name[order.turbines].slice(1)} old turbines, ${name[order.blades]} blades each, ${name[order.spare]} spares. Make ${order.qty}.`)}})}

 // What the visitor holds -----------------------------------------------------------
 const ray=new T.Ray(),plane=new T.Plane(),q=V(),axis=V(Math.cos(150*rad),Math.sin(150*rad),0),ux=V(axis.y,-axis.x,0),uz=V(0,0,1);
 const angleAt=p=>{ray.copy(p.ray.ray);plane.setFromNormalAndCoplanarPoint(axis,q.copy(axis).multiplyScalar(.985));const hit=ray.intersectPlane(plane,V());return hit?Math.atan2(hit.dot(ux),-hit.dot(uz)):null}; // angle round the ring from its back
 const onPart=p=>{const s=screen(hub.point(hub.seatB)),r=innerHeight*.17;return Math.hypot(p.px-s[0],p.py-s[1])<r};
 const screen=v=>{q.copy(v).project(eye.cam);return [(q.x*.5+.5)*innerWidth,(.5-q.y*.5)*innerHeight,q.z]};
 function nearest(p){let best=null,bd=1e9;for(const r of rings){const c=land.hubOf(r.t,yaw,V()),s=screen(c),e=screen(c.clone().add(V(0,45,0)));if(s[2]>1)continue;const R=Math.abs(e[1]-s[1]),foot=screen(c.clone().add(V(0,-79,0)));let d=Math.hypot(p.px-s[0],p.py-s[1])-R;const onMast=Math.abs(p.px-s[0])<12&&p.py>s[1]&&p.py<foot[1];if(onMast)d=Math.min(d,0);if(d<bd){bd=d;best=r}}return bd<30?best:null}
 const heldPose={p:V(),q:new T.Quaternion()},m4=new T.Matrix4(),e3=new T.Euler();
 // Poses the mount by hand, relative to the camera: right, up, ahead, and turned.
 function hand(r,u,a,rx,ry,rz){const c=eye.cam,e=c.matrixWorld.elements;heldPose.p.set(e[12]+e[0]*r+e[4]*u-e[8]*a,e[13]+e[1]*r+e[5]*u-e[9]*a,e[14]+e[2]*r+e[6]*u-e[10]*a);heldPose.q.copy(c.quaternion).multiply(new T.Quaternion().setFromEuler(e3.set(rx+Math.PI/2,ry,rz,'YXZ')));return heldPose}
 const seatP=V(),seatQ=new T.Quaternion(),mount=hub.oldMount;hub.seatB.getWorldPosition(seatP);hub.seatB.getWorldQuaternion(seatQ);hub.scene.attach(mount);
 // Its measured shape, as fine lines of light in the air.
 const ghost=new T.Group();{const e=new T.EdgesGeometry(part.parts.mount.geometry??part.parts.mount.children[0].geometry,28),mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:0},front:{value:-60}},vertexShader:'varying float x;void main(){x=position.x*1000.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float power,front;varying float x;void main(){float k=step(x,front);gl_FragColor=vec4(vec3(1.,.74,.42)*power*k*(1.+3.*exp(-abs(x-front)*.35)),1.);}'});ghost.add(new T.LineSegments(e,mat));ghost.mat=mat;ghost.visible=false;hub.scene.add(ghost)}
 const goodP=hub.point(hub.seatC),goodQ=hub.seatC.getWorldQuaternion(new T.Quaternion());

 const S={
  get scene(){return st.inside?hub.scene:land.scene},shots:{},start:'',limits:{x:.35,y:.2,zoom:.25},look:()=>look,
  hero:()=>st.inside?mount.position:at(0)&&gate.position,focus:()=>st.focusNow,
  back:{how:'One sensor counts turns of the motor. The other rides on the blade\'s own gear ring. If they disagree, the turbine takes the safe choice and turns all three blades edge-on. That is why this one stopped itself.',
   hard:'Measuring a good part gives you its size, not the limits it was made to. A bearing seat that is 0.03 mm out can look perfect and still fail. Someone has to decide how tight it must sit.',
   worth:'In one study of 373 turbines, blade-angle systems caused more failures than anything else, 22% of them. Most were not this part. This is an older design. Some newer turbines can carry on with one sensor.',links:[['The study of 373 turbines','https://strathprints.strath.ac.uk/84315/']]},
  controls:[{id:'through',label:'Go through the hole',run:through},{id:'find',label:'Go to the stopped turbine',run:()=>{if(st.at==='hole')through();else pick({hero:true})}},{id:'ring',type:'range',label:'Turn the blade',min:0,max:8,step:.2,get:()=>+st.want.toFixed(1),set:v=>{if(st.at==='turn')st.want=v},text:()=>`Motor says ${(90-st.d).toFixed(1)}, blade sensor says ${(90-hub.r.blade).toFixed(1)}`},{id:'lift',label:'Lift out the cracked mount',run:()=>{if(st.at==='lift')st.auto=1}},{id:'measure',type:'range',label:'Measure the good mount',min:0,max:100,step:2,get:()=>Math.round(st.scan*100),set:v=>{if(st.at==='measure'){st.byHand=1;st.scan=Math.max(st.scan,v/100)}}}],
  st,hub,land,rail,
  async enter(){eye.hand.x=eye.hand.y=0;rail.hold(holeKey,far);st.focus=st.focusNow=7;snd.when(()=>0);if(ctx.still)st.exp=1},
  // Test hooks: jump to a moment.
  jump(k){gate.visible=false;st.exp=st.wantExp=1;if(k>=1&&k<2){rail.hold(findKey,far);go('find');say('One of these has stopped. Find it.','Press a turbine')}
   if(k>=2){H.angle=Math.PI;enterHub();rail.stop();rail.hold(work,near);st.exp=1;go('turn');say('Two sensors read this blade. Turn it and watch both.','Drag the big gear ring')}if(k>=3){st.tripped=true;toLift();rail.stop();rail.hold(close,near)}if(k>=4){for(const s of hub.screwsB)s.out=2;st.lift=1;lifted();rail.stop();toGood();rail.stop();rail.hold(goodKey,near);go('measure');st.hold=st.swing=1}if(k>=5){st.scan=1;measured();toEnd();rail.stop();rail.hold(endKey,near);go('made');say('Six old turbines, three blades each, two spares. Make 20.')}},
  grab(p){
   if(st.at==='turn'){const a=angleAt(p);if(a===null)return null;let was=a;st.held=1;return {move(p){const b=angleAt(p);if(b===null)return;let k=b-was;if(k>Math.PI)k-=tau;if(k<-Math.PI)k+=tau;was=b;st.want=clamp(st.want-clamp(k,-.2,.2)/rad,-9,9)},up(){st.held=0}}}
   if(st.at==='lift'&&onPart(p)&&hub.screwsB.every(s=>s.out>=1)){st.held=1;return {move(p){st.lift=clamp(st.lift+(Math.abs(p.dx)+Math.abs(p.dy))/innerHeight*2.4,0,1)},up(p){st.held=0;if(p.tap||st.lift>.22)st.auto=1}}}
   if(st.at==='measure'){const set=p=>{const s0=screen(goodP.clone().add(V(-.055,0,0).applyQuaternion(goodQ))),s1=screen(goodP.clone().add(V(.055,0,0).applyQuaternion(goodQ))),dx=s1[0]-s0[0],dy=s1[1]-s0[1];const u=((p.px-s0[0])*dx+(p.py-s0[1])*dy)/(dx*dx+dy*dy);if(u>st.scan-.05&&u<st.scan+.6)st.scan=clamp(Math.max(st.scan,u),0,1);else st.scan=clamp(st.scan+Math.hypot(p.dx||0,p.dy||0)/innerHeight*1.2,0,1)};st.byHand=1;set(p);return {move:set}}
   return null},
  press(p){if(st.at==='hole')through();else if(st.at==='find'){const r=nearest(p);if(r)pick(r)}else if(st.at==='held')st.t=9;else if(st.at==='shape')st.t=9},
  hover(p){if(st.at==='hole')return 'pointer';if(st.at==='find')return nearest(p)?'pointer':'grab';if(st.at==='lift')return onPart(p)?'grab':'';return ''},
  key(e){if(e.key==='Enter'||e.key===' '){if(st.at==='hole')through();else if(st.at==='find')pick({hero:true});else if(st.at==='lift')st.auto=1;else if(st.at==='held'||st.at==='shape')st.t=9;else return false;return true}
   if(st.at==='turn'&&/ArrowUp|ArrowDown/.test(e.key)){st.want=clamp(st.want+(e.key==='ArrowUp'?.4:-.4),-9,9);return true}if(st.at==='measure'&&/ArrowUp|ArrowDown/.test(e.key)){st.byHand=1;st.scan=clamp(st.scan+.08,0,1);return true}return false},
  exit(){land.S=null},
  dispose(){hub.scene.traverse(o=>o.geometry?.dispose?.());hub.env?.dispose?.();land.env?.dispose?.()},
  update(dt,time){
   st.t+=dt;const idle=Math.min(ctx.idle(),st.t+(ctx.film?7:0)),k=st.at;st.exp=damp(st.exp,st.wantExp,st.wantExp?k==='hole'?1.6:3.2:7,dt);rail.update(dt);
   if(!st.inside){
    // Outdoors ---------------------------------------------------------------
    H.angle+=k==='fly'||k==='find'?(Math.PI-H.angle)*dt*.10:dt*.012;land.update(dt,time);
    if(k==='hole'){skim.intensity=260*smooth(st.t,.2,2.2)*(1+.25*Math.sin(st.t*.7));cool.intensity=9*smooth(st.t,.5,3);skim.position.x=-9+st.t*.9;
     if(st.t>2&&st.told<1){st.told=1;say('A wind turbine has stopped.')}if(st.t>4.9&&st.told<2){st.told=2;say('The reason is the size of your hand.')}if(st.t>7.4&&st.told<3){st.told=3;say('You are looking through it.','Press to go through')}
     st.focus=st.t<5.6?7.2:700;if(st.t>(ctx.film?10.5:13)&&idle>4)through()}
    if(k==='find'){if(st.leanT>0){st.leanT-=dt}const r=st.leanT>0&&st.lean?land.hubOf(st.lean.t,yaw,V()):null,to=r?r.clone().lerp(aim,.35):aim;rail.drift(from,to,1.6,dt);rail.cur.fov=damp(rail.cur.fov,r?30:42,1.6,dt);
     if(idle>8&&st.told<1){st.told=1;ctx.hint('Look for the one that does not turn')}if(idle>14)pick({hero:true})}
    if(st.hatch){st.hatch=Math.min(2,st.hatch+dt*.9);H.door.rotation.y=-1.9*smooth(st.hatch,1,2)}
    st.focus=k==='hole'?st.focus:k==='through'?600:k==='find'?600:Math.max(3,eye.cam.position.distanceTo(hubAt()));
    look.exposure=(k==='hole'?.86:1)*st.exp;look.aperture=k==='hole'||k==='through'?.012:.004;look.occlusion=0;look.maxBlur=.014;
    // Each blade that goes by is a soft breath of air, louder when you lean in.
    const w=st.lean&&st.leanT>0?1:k==='find'?.35:.15,ph=land.F.spin[st.lean?.i??0]*3/tau%1,open=k==='hole'?.35:1;pass.set({gain:.05*w*open*Math.pow(.5+.5*Math.cos(ph*tau),4),freq:190+130*ph},.05);wind.set({gain:.05*open*st.exp,freq:360+80*Math.sin(time*.4)});gust.set({gain:.012*open*(1+Math.sin(time*.5))});hollow.set({gain:k==='fly'?.02:0});
   }else indoors(dt,time,k,idle);
   st.focusNow=damp(st.focusNow||st.focus,st.focus,k==='hole'?2.2:5,dt)
  }
 };
 function indoors(dt,time,k,idle){
  wind.set({gain:.012,freq:210});gust.set({gain:.0});pass.set({gain:0});hollow.set({gain:.03+.012*Math.sin(time*.8),freq:58+1.5*Math.sin(time*.31)});
  // The blade is heavy: it follows the hand, a little late.
  if(k==='turn'){if(idle>8)ctx.hint('Drag the big gear ring, or press the up arrow');if(idle>14&&!st.held)st.want=Math.min(5.2,st.want+dt*1.1);st.v=((st.want-st.d)*7)*clamp(dt*9,0,1)+(st.v||0)*(1-clamp(dt*9,0,1));st.d+=st.v*dt}
  if(k==='trip'){if(st.t>1.1){st.d-=Math.sign(st.d)*Math.min(Math.abs(st.d),spinBack*dt);st.want=st.d}if(st.t>2.9&&st.told<1){st.told=1;say("The blades are also the brakes. It won't run on a guess.")}if(st.t>6.6)toLift()}
  const loose=st.tripped?1:0,r=hub.pose(st.d,{loose});if(r.click!==st.click){if(st.click!==undefined&&Math.abs(st.d)>.1){snd.play(r.click&1?'metal1':'metal2',{gain:.10,rate:1.5+Math.random()*.3});st.kick=1}st.click=r.click}st.kick=damp(st.kick||0,0,9,dt);hub.star.rotation.y+=st.kick*.05;
  const moving=Math.abs(st.v||0)*(k==='turn'?1:0);creak.set({gain:Math.min(.05,moving*.008),freq:70+moving*5});whirr.set({gain:k==='trip'&&st.t>1.1&&Math.abs(st.d)>.01?.22:0,rate:1.25});if(k==='trip'&&st.t>1.1&&Math.abs(st.d)<.01&&!st.stopHit){st.stopHit=1;snd.thud({gain:.3})}
  st.blade=st.tripped?Math.sign(st.d||1)*Math.max(gears.ratio?1.2:0,Math.min(Math.abs(r.blade),1.5)):r.blade;const apart=Math.abs(st.d-st.blade),mood=st.tripped?(Math.sin(time*9)>0?2:1):apart>.5?2:1;
  hub.meters[0].meter.set(90-st.d+(moving>.2?(Math.random()-.5)*.04:0),st.tripped?1:mood>1?1:1);hub.meters[1].meter.set(90-st.blade,st.at==='turn'||st.at==='trip'?mood:1);
  if(k==='turn'){st.apart=r.apart>trip.apart?st.apart+dt:0;if(st.apart>trip.wait)trips()}
  const on=st.tripped&&(k==='trip'||k==='lift')?(Math.sin(time*6.5)>-.2?1:.08):0;hub.alarmM.emissiveIntensity=damp(hub.alarmM.emissiveIntensity,on*7,18,dt);hub.red.intensity=hub.alarmM.emissiveIntensity*.032;
  // Bolts run out one after another, then the mount comes away.
  if(k==='lift'){for(const s of hub.screwsB){const was=s.out;s.out+=dt*1.35;if(was<0&&s.out>=0)snd.play('tool1',{gain:.10,rate:1.2+Math.random()*.15});if(was<1&&s.out>=1)snd.play('metal3',{gain:.05,rate:1.6})}
   if(idle>8&&!st.auto)ctx.hint('Drag the mount, or press it');if(idle>14&&hub.screwsB[3].out>1)st.auto=1;if(st.auto&&hub.screwsB[3].out>1)st.lift=Math.min(1,st.lift+dt*.75);if(st.lift>=1){st.auto=0;lifted()}}
  for(const s of hub.screwsB){const u=clamp(s.out??0,0,1.6);s.position.copy(s.home);s.position.y+=.034*Math.min(1,u)+(u>1?.5*(u-1)*(u-1):0);s.rotation.y=u*14;s.visible=u<1.5}
  // The mount: on its pins, then in the hand.
  const l=smooth(st.lift,0,1),out=V(0,1,0).applyQuaternion(seatQ);
  if(k==='lift'||k==='turn'||k==='trip'||k==='enter'){mount.position.copy(seatP).addScaledVector(out,l*.13);mount.quaternion.copy(seatQ);st.hold=0}
  else{st.hold=Math.min(1,st.hold+dt/1.5);const e=st.hold*st.hold*(3-2*st.hold),endK=k==='end'?smooth(st.t,1.2,3.2):k==='made'?1:0,swing=k==='swing'||k==='measure'||k==='shape'?1:0;st.swing=damp(st.swing||0,swing,3,dt);
   const small=innerWidth<innerHeight,bob=Math.sin(time*.7)*.0012,a=hand(.012,bob,.27,.30+.05*Math.sin(time*.5),-.35+st.t*(k==='held'?.10:0),.15);const p1=a.p.clone(),q1=a.q.clone(),b=hand(small?-.045:-.142,small?-.085:.004,.33,.45,.45,.1),p2=b.p.clone(),q2=b.q.clone();
   p1.lerp(p2,st.swing);q1.slerp(q2,st.swing);if(endK){const c=hand(0,bob+.0+(small?.02:.004),.335,.0+.035*Math.sin(time*.43),.05*Math.sin(time*.37)+.02,.0);p1.lerp(c.p,endK);q1.slerp(c.q,endK)}
   mount.position.copy(seatP).addScaledVector(out,.13).lerp(p1,e);mount.quaternion.copy(seatQ).slerp(q1,e)}
  st.open=damp(st.open,k==='turn'?r.gap-.3:k==='trip'||k==='lift'?.55+.5*l:k==='enter'?0:1.15,6,dt);hub.open.value=st.open/1000;
  if(k==='held'&&st.t>3.4)toGood();
  // Measuring: the lamp turns to the good mount and a line of light crosses it.
  const w=hub.warm,onGood=k==='swing'||k==='measure'||k==='shape';st.lamp=damp(st.lamp||0,onGood?1:0,3,dt);w.intensity=1.5*st.lamp;w.target.position.copy(goodP);w.position.set(.30,.12,-.05);
  if(k==='measure'){if(st.t>1.2&&(!st.byHand||idle>4))st.scan=Math.min(1,st.scan+dt/3.4);if(st.scan>=1)measured();else if(Math.random()<dt*14)snd.tick({gain:.035})}
  const s=hub.scan.value;s.set(-56+112*st.scan,onGood&&k!=='swing'&&!(k==='shape'&&st.t>1.5)?1:damp(s.y,0,4,dt),1,0);
  ghost.visible=st.scan>.01;if(ghost.visible){const g=k==='measure'?0:k==='shape'?smooth(st.t,.2,1.8):1,j=k==='end'||k==='made'?1:0;ghost.position.copy(goodP).addScaledVector(V(0,1,0).applyQuaternion(goodQ),.002+.075*g);ghost.quaternion.copy(goodQ);if(g>0&&k==='shape')ghost.rotateY(Math.sin(st.t*.9)*.12*g);
   st.home=damp(st.home||0,k==='end'||k==='made'||(k==='shape'&&st.t>2.6)?1:0,2.6,dt);ghost.position.lerp(mount.position,st.home);ghost.quaternion.slerp(mount.quaternion,st.home);ghost.mat.uniforms.front.value=-56+112*st.scan;ghost.mat.uniforms.power.value=damp(ghost.mat.uniforms.power.value,k==='made'?.0:k==='measure'?.55:.8,2.5,dt)}
  if(k==='shape'&&st.t>5)toEnd();
  if(k==='made'&&st.t>1.3&&!st.done){st.done=true;ctx.stamp(`Mount cracked. Make ${order.qty}.`);ctx.done()}
  const c=eye.cam.position.distanceTo(rail.cur.eye)>4?rail.cur.eye:eye.cam.position;st.focus=k==='enter'?1.4:k==='turn'||k==='trip'?c.distanceTo(seatP):k==='lift'?c.distanceTo(mount.position):k==='measure'||k==='swing'?c.distanceTo(goodP):k==='shape'?c.distanceTo(ghost.position):Math.max(.2,c.distanceTo(mount.position));
  look.exposure=1.25*st.exp;look.occlusion=1;look.aperture=k==='end'||k==='made'?.006:.011;look.maxBlur=.012;hub.dust.material.uniforms.power.value=.35
 }
 land.scene.updateMatrixWorld(true);await ctx.rend.compileAsync(hub.scene,eye.cam).catch(()=>0);return S
}
