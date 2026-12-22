import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {room} from '../engine/surfaces.js';
import {makeSet,drawn} from './night-set.js';
import {melt,metal,wetGlass} from './night-cell.js';
import {runNight,look as moment,clockAt,rate,van,faults,call,chip as chipSize,tilt,landing,mounts} from '../sim/night.js';
import {plan,armAt,holds,thread,place,seconds} from '../sim/moves.js';
import {turn as turnBy} from '../sim/arm.js';
import {sunAt} from '../sim/facts.js';
// The night. Nobody is there. The clock runs fast while the robot stands still and
// slows for whatever the visitor breaks. Each break ends one of three ways: it fixes
// itself, it carries on with less, or it stops and waits for a person.
const {clamp,lerp,damp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),MIN=1/60,W=(x,y,z)=>V(x,z,-y);
const keysOf=[[-18,[.010,.015,.032],[.017,.022,.038]],[-9,[.012,.020,.050],[.034,.030,.046]],[-4,[.018,.034,.085],[.62,.23,.075]],[-.5,[.09,.14,.26],[1.5,.62,.22]],[3,[.30,.42,.62],[2.3,1.25,.56]],[8,[.62,.80,1.05],[2.7,2.0,1.3]]];
const skyAt=el=>{let i=0;while(i<keysOf.length-2&&el>keysOf[i+1][0])i++;const a=keysOf[i],b=keysOf[i+1],u=clamp((el-a[0])/(b[0]-a[0]),0,1);return [1,2].map(k=>a[k].map((v,n)=>Math.exp(lerp(Math.log(v),Math.log(b[k][n]),u))))};
const words={
 chip:'A chip under the next part',cutter:'Snap a cutter',tray:'Drop the part on its own base',floor:'Drop the part on clear floor',rail:'Drop the part on the rail',mill:'Press a mill\'s red button',air:'Shut the air valve',gate:'Open the safety gate',lamp:'Switch the lamp'};
export async function make(ctx){
 const set=await makeSet(ctx),{sc,P,N,known,A,B,mills,robot}=set,snd=ctx.sound,still=ctx.still,small=ctx.small;
 const st={mode:'open',t:0,w:0,done:[],act:null,lampOn:true,lampSeen:false,since:0,tried:new Set(),lead:0,holding:null,drop:null,seen:0,auto:[],over:false,phone:0,sun:0,open:0,gate:0,valve:0,air:1,first:true};
 let run=runNight(),trips=plan(run),speed=0;

 // Parts --------------------------------------------------------------------
 const geo={block:melt(P.block,known),half:melt(P.half,known),mount:melt(P.mount,known),other:melt(P.other,known)},partM=metal({wear:.25,scale:9,key:'part'}),touch={value:0},heldM=metal({touch,wear:.25,scale:9,key:'held'}),low=.0145;
 const many=(g,n)=>{const m=new T.InstancedMesh(g,partM,n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return m},o3=new T.Object3D(),m4=new T.Matrix4(),drop0=new T.Matrix4().makeTranslation(0,-low,0);
 const rack=many(geo.block,50),stand=many(geo.mount,20),cart=many(geo.other,36);rack.castShadow=false;set.unseen.push(rack,cart,set.chain);
 // A part held at p by a hand turned R, both in the arm's own axes.
 const poseOf=(p,R,to)=>{const f=v=>[v[0],v[2],-v[1]],c=k=>f([R[k],R[k+3],R[k+6]]),x=c(0),y=c(2),z=c(1).map(v=>-v);return to.set(x[0],y[0],z[0],p[0],x[1],y[1],z[1],p[2],x[2],y[2],z[2],-p[1],0,0,0,1).multiply(drop0)};
 const front=[-1,0,0,0,0,-1,0,-1,0].map((v,i)=>[-1,0,0, 0,0,-1, 0,-1,0][i]),flat=[1,0,0,0,1,0,0,0,1];
 const loose=()=>{const g=new T.Group(),m=new T.Mesh(geo.block,heldM);m.position.y=-low;m.castShadow=m.receiveShadow=true;g.add(m);g.m=m;g.visible=false;return g};
 const inA=loose(),inB=loose(),onTray=loose(),onGauge=loose();robot.hands.a.add(inA);robot.hands.b.add(inB);robot.J.carriage.add(onTray);onTray.position.set(.27,.516,-.245);sc.add(onGauge);onGauge.position.copy(W(...place.gauge));
 const inVise=mills.map(m=>[-1,1].map(s=>{const g=loose();g.position.set(s*place.vise,place.pz+low,0);m.g.add(g);g.m.material=metal({inside:m.shine,wear:.25,key:'cut'});g.m.material.envMap=set.S.inside;return g}));
 const dress=(g,what,flip=0)=>{g.visible=!!what;if(!what)return;g.m.geometry=geo[what];g.rotation.z=flip?Math.PI:0;g.m.position.y=-low};
 // The part the visitor may take out of the robot's hand.
 const fly=loose();sc.add(fly);
 const curl=new T.Mesh(melt(P.curl,known),metal({side:T.DoubleSide,wear:.1,key:'curl'}));curl.scale.setScalar(.9);curl.visible=false;sc.add(curl);
 const stub=new T.Mesh(melt(P.snapped,known),partM);stub.visible=false;sc.add(stub);
 let seats=[],carts=[];
 function lay(){
  seats=[{t:-1}];carts=[];for(const k of trips){if(k.laid==null)continue;const p=run.parts[k.task.out-1];if(!p.ok)continue;(p.mount?seats:carts).push({t:k.laid,p:p.seat})}
  stand.userData.n=cart.userData.n=rack.userData.n=-1
 }
 const none=new T.Matrix4().makeScale(0,0,0);
 function fill(){
  let n=0;for(const s of seats)if(s.t<=st.w&&n<20)n++;if(n!==stand.userData.n){const up=n>stand.userData.n&&stand.userData.n>0;stand.userData.n=n;for(let i=0;i<20;i++)stand.setMatrixAt(i,i<n?poseOf(place.seat(i),front,m4):none);stand.count=n;stand.instanceMatrix.needsUpdate=true;if(up&&st.mode==='film')snd.ring({gain:.035,pan:.3})}
  n=0;for(const s of carts)if(s.t<=st.w)n++;if(n!==cart.userData.n){cart.userData.n=n;for(let i=0;i<36;i++){if(i<n){const c=i%8,y=Math.floor(i/8);o3.position.copy(W(4.80+(c%4)*.155,-1.13+(c>3?.10:-.10),.61+y*.032));o3.rotation.set(0,(i*7%5-2)*.04,0);o3.updateMatrix();cart.setMatrixAt(i,o3.matrix)}else cart.setMatrixAt(i,none)}cart.count=n;cart.instanceMatrix.needsUpdate=true}
  const gone=trips.filter(k=>k.picked!=null&&k.picked<=st.w).length;if(gone!==rack.userData.n){rack.userData.n=gone;for(let i=0;i<50;i++)rack.setMatrixAt(i,i<gone?none:poseOf(place.slot(i+1),flat,m4));rack.instanceMatrix.needsUpdate=true}
 }
 // The tag on part 1: the visitor's own, with the size they measured.
 const tagT=drawn(256,150,(g,w,h)=>{g.fillStyle='#e9dfc6';g.fillRect(0,0,w,h);g.fillStyle='#8a6a3a44';g.fillRect(0,h-16,w,16);g.fillStyle='#24201a';g.font='700 34px Plex,monospace';g.fillText('No. 1',18,48);g.font='700 58px Plex,monospace';g.fillText('42.012',18,112);g.beginPath();g.arc(w-28,28,10,0,7);g.fillStyle='#7d6c4c';g.fill()});
 const tag=new T.Mesh(new T.PlaneGeometry(.052,.030),new T.MeshStandardMaterial({map:tagT,roughness:.9,side:T.DoubleSide}));tag.position.copy(W(place.seat(0)[0]+.004,place.seat(0)[1]-.034,.783));tag.rotation.set(-.12,.05,-.09);tag.castShadow=true;sc.add(tag);

 // The thread of light ------------------------------------------------------
 const TN=130,TM=64,tg=new T.BufferGeometry(),tp=new Float32Array(TM*TN*6),tq=new Float32Array(TM*TN*6),tt=new Float32Array(TM*TN*2),ts=new Float32Array(TM*TN*2),ti=[];
 for(let k=0;k<TM;k++)for(let i=0;i<TN;i++){const a=(k*TN+i)*2;ts[a]=-1;ts[a+1]=1;tt[a]=tt[a+1]=1e9;if(i<TN-1)ti.push(a,a+1,a+2,a+1,a+3,a+2)}
 for(const [n,a,s] of [['position',tp,3],['ahead',tq,3],['at',tt,1],['side',ts,1]])tg.setAttribute(n,new T.BufferAttribute(a,s));tg.setIndex(ti);
 const tu={now:{value:0},px:{value:.001},level:{value:1}},threadM=new T.ShaderMaterial({uniforms:tu,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'attribute vec3 ahead;attribute float at,side;uniform float px,now;varying float vS,vAge,vK;void main(){vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(ahead,1.);vec2 d=normalize((b.xy/-b.z)-(a.xy/-a.z)+1e-6);float w=max(.0026,px*-a.z*1.35);vK=min(1.,.0026/(px*-a.z*1.35)*.7+.3)*smoothstep(.7,2.4,-a.z);a.xy+=vec2(-d.y,d.x)*side*w;vS=side;vAge=now-at;gl_Position=projectionMatrix*a;}',
  fragmentShader:'uniform float level;varying float vS,vAge,vK;void main(){if(vAge<0.||vAge>1e6)discard;float c=exp(-vS*vS*5.);float k=.030+.30*exp(-vAge*.030)+2.8*exp(-vAge*1.5);gl_FragColor=vec4(vec3(1.,.55,.20)*c*k*3.1*level*vK,1.);}'});
 const threads=new T.Mesh(tg,threadM);threads.frustumCulled=false;threads.renderOrder=2;sc.add(threads);const drawnTrip=new Map();
 function spin(){ // Work out each trip's line only when it is needed.
  trips.forEach((k,n)=>{if(n>=TM||k.task.start>st.w+.2||drawnTrip.get(n)===k)return;drawnTrip.set(n,k);const q=thread(run,k,TN-1);for(let i=0;i<TN;i++){const a=(n*TN+i)*2,p=q[i],b=q[Math.min(TN-1,i+1)],c=q[Math.max(0,i-1)];for(const e of [0,1]){tp.set([p[0],p[2],-p[1]],(a+e)*3);tq.set([p[0]+b[0]-c[0],p[2]+b[2]-c[2],-p[1]-b[1]+c[1]],(a+e)*3);tt[a+e]=p[3]}}
   for(const x of ['position','ahead','at']){const t=tg.attributes[x];t.needsUpdate=true}});
 }
 function rewrite(){run=runNight(st.done);trips=plan(run);for(const [n] of drawnTrip)if(!trips[n]){tt.fill(1e9,n*TN*2,(n+1)*TN*2);drawnTrip.delete(n)}for(const [n,k] of drawnTrip)if(trips[n]&&trips[n].task.start>st.w){tt.fill(1e9,n*TN*2,(n+1)*TN*2);drawnTrip.delete(n)}tg.attributes.at.needsUpdate=true;lay()}
 lay();

 // Drops, chips and sparks. One cloud of points for all of them.
 const PN=small?160:420,pg=new T.BufferGeometry(),pp=new Float32Array(PN*3),pc=new Float32Array(PN*4),pv=new Float32Array(PN*3),pl=new Float32Array(PN*2);pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('tint',new T.BufferAttribute(pc,4));let pi=0;
 const pu={tall:{value:700}},dots=new T.Points(pg,new T.ShaderMaterial({uniforms:pu,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 tint;uniform float tall;varying vec4 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(tint.a*tall/-p.z,1.,26.);}',fragmentShader:'varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;gl_FragColor=vec4(c.rgb*(1.-d),1.);}'}));dots.frustumCulled=false;sc.add(dots);set.unseen.push(dots);
 const puff=(at,dir,n,{speed=2,wide=.5,tint=[1,1,1],size=.004,life=.6}={})=>{for(let i=0;i<n;i++){const k=pi++%PN,s=speed*(.4+Math.random()*.8);pp.set([at.x,at.y,at.z],k*3);pv.set([(dir.x+(Math.random()-.5)*wide)*s,(dir.y+(Math.random()-.5)*wide)*s,(dir.z+(Math.random()-.5)*wide)*s],k*3);pc.set([...tint,size*(.5+Math.random())],k*4);pl.set([life*(.5+Math.random()),life],k*2)}};
 function fall(dt){let any=0;for(let k=0;k<PN;k++){if(pl[k*2]<=0){if(pc[k*4+3]){pc[k*4+3]=0;any=1}continue}any=1;pl[k*2]-=dt;pv[k*3+1]-=9.8*dt;for(let a=0;a<3;a++)pp[k*3+a]+=pv[k*3+a]*dt;const f=Math.exp(-dt*3);pc[k*4]*=f;pc[k*4+1]*=f;pc[k*4+2]*=f}if(any){pg.attributes.position.needsUpdate=pg.attributes.tint.needsUpdate=true}}

 // The wrist lamp's beam, just visible in damp air.
 const beam=new T.Mesh(new T.ConeGeometry(.62,2.3,40,1,true).translate(0,-1.15,0).rotateX(Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{k:{value:1}},vertexShader:'varying vec3 n,e;varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;d=-position.z/2.3;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float k;varying vec3 n,e;varying float d;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(vec3(1.,.6,.26)*k*f*.085*pow(1.-d,2.4)*smoothstep(0.,.05,d),1.);}'}));beam.position.copy(robot.J.lens.position);robot.J.grip.add(beam);beam.frustumCulled=false;set.unseen.push(beam);

 // One in the morning, somewhere else -----------------------------------------
 const bed=new T.Group();bed.position.set(0,-40,0);sc.add(bed);const bedM=metal({wear:.3,scale:5,key:'plain'});for(const n of ['bedside','bed']){const m=new T.Mesh(melt(N[n],known),bedM);m.castShadow=m.receiveShadow=true;bed.add(m)}
 const phone=new T.Group();phone.position.copy(N.phone.position);phone.quaternion.copy(N.phone.quaternion);phone.add(new T.Mesh(melt(N.phone,known),bedM));bed.add(phone);
 const why={rail:['A part is lost','on the rail.'],air:['The air is off.','Every jaw still holds.'],gate:['The gate is open.','']};
 const phoneT=drawn(560,1180,(g,w,h,time='01:00',f='rail',picked=0)=>{const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,'#10202b');d.addColorStop(1,'#05090d');g.fillStyle=d;g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#eef4f8';g.font='300 168px Manrope,Arial';g.fillText(time,w/2,250);
  g.fillStyle='#e9eef233';g.beginPath();g.roundRect(34,330,w-68,330,38);g.fill();g.textAlign='left';g.fillStyle='#ffb45c';g.font='700 40px Manrope,Arial';g.fillText('The cell has stopped',72,402);g.fillStyle='#f3f6f8';g.font='500 42px Manrope,Arial';why[f].forEach((t,i)=>g.fillText(t,72,474+i*56));g.fillStyle='#c9d3da';g.font='500 34px Manrope,Arial';g.fillText('It will not restart itself.',72,612);
  g.textAlign='center';for(const [x,c,a,k] of [[w*.27,'#3a444c','Leave it',0],[w*.73,'#1f9a57','Go in',1]]){g.fillStyle=c;g.beginPath();g.arc(x,900,92,0,7);g.fill();g.fillStyle='#fff';g.font='600 40px Manrope,Arial';g.fillText(a,x,1062);g.save();g.translate(x,900);g.strokeStyle='#fff';g.lineWidth=11;g.lineCap='round';g.beginPath();if(k){g.arc(0,0,38,-2.2,.9)}else{g.moveTo(-26,-26);g.lineTo(26,26);g.moveTo(26,-26);g.lineTo(-26,26)}g.stroke();g.restore()}});
 const phoneM=new T.MeshBasicMaterial({map:phoneT}),screen=new T.Mesh(new T.PlaneGeometry(.0688,.1465).rotateX(-Math.PI/2),phoneM);screen.position.y=.00862;phone.add(screen);

 // The end: what still stops it, written on a clipboard -----------------------
 const clip=new T.Group();clip.add(new T.Mesh(melt(N.clip,known),set.plain));const listT=drawn(720,990,(g,w,h,o={})=>{g.fillStyle='#efe9da';g.fillRect(0,0,w,h);g.fillStyle='#22201b';g.font='700 54px Manrope,Arial';g.fillText('What still stops it',54,170);g.font='500 44px Manrope,Arial';['A part lost on the rail','No air','An open gate'].forEach((t,i)=>{const y=262+i*78;g.strokeStyle='#22201b';g.lineWidth=4;g.strokeRect(58,y-34,38,38);if(o.tried?.has(['rail','air','gate'][i])){g.strokeStyle='#b5371f';g.lineWidth=8;g.beginPath();g.moveTo(62,y-20);g.lineTo(76,y-2);g.lineTo(104,y-46);g.stroke()}g.fillText(t,120,y)});
  g.fillStyle='#22201baa';g.fillRect(54,500,w-108,2);g.fillStyle='#22201b';g.font='700 46px Manrope,Arial';g.fillText('Tonight',54,580);g.font='500 42px Manrope,Arial';(o.lines||[]).forEach((t,i)=>g.fillText(t,54,646+i*62))});
 const sheet=new T.Mesh(new T.PlaneGeometry(.206,.283).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:listT,roughness:.85}));sheet.position.set(0,.0058,.008);clip.add(sheet);clip.position.set(3.635,.945,1.05);clip.rotation.set(1.12,.46,0,'YXZ');clip.visible=false;sc.add(clip);clip.traverse(o=>{o.castShadow=o.receiveShadow=true});

 // Things a hand can touch, with a shape a finger can hit. -------------------
 const touchables=[],hit=(id,at,size,name,mill)=>{const m=new T.Mesh(size.length?new T.BoxGeometry(...size):new T.SphereGeometry(size,10,8));m.position.copy(at);m.visible=false;m.userData={id,name,mill};touchables.push(m);sc.add(m);m.updateMatrixWorld();return m};
 hit('lamp',V(-7.28,2.55,.64),.34,'The lamp');hit('air',V(2.12,1.62,-.86),.20,'The air valve');hit('gate',V(-7.35,1.15,.64),[.5,2.2,1.5],'The safety gate');
 mills.forEach((m,i)=>{hit('mill',V(place.mills[i]+.91,1.315,-.67),.15,'The red button',i);hit('cutter',V(place.mills[i],1.44,-.86),[.98,1.14,.2],'The cutter, behind the glass',i)});
 hit('chip',V(1.75,.46,1.42),[.74,.34,.56],'Wet chips');const hand=hit('robot',V(),.30,'The robot\'s hand'),body=hit('robot',V(),[.6,1.6,.6],'The robot');
 const pick=p=>{const h=p.ray.intersectObjects(touchables.filter(o=>o!==body||st.mode==='film'),false);if(!h.length)return null;h.sort((a,b)=>(a.object.userData.id==='robot'?-.2:0)+a.distance-b.distance);return h[0].object.userData};

 // Where the camera stands ---------------------------------------------------
 const toSeat=i=>ctx.eye.cam.position.distanceTo(W(...place.seat(i)));
 const shots={
  open:shotOf([3.12,.985,1.84],[2.80,.858,1.28],32,{shift:[-.02,.03],tall:.30,near:.03,far:80,focus:()=>toSeat(0)}),
  wide:shotOf([7.5,1.42,5.1],[2.5,1.0,.55],33,{shift:[.0,.02],tall:.28,near:.08,far:90,focus:()=>7.9}),
  dawn:small?shotOf([4.40,1.30,2.55],[3.02,.93,.90],36,{shift:[0,.02],tall:.30,near:.05,far:90,focus:()=>toSeat(7)}):shotOf([4.52,1.24,2.46],[1.22,.86,.42],37,{shift:[.0,.01],tall:.35,near:.05,far:90,focus:()=>toSeat(5)*.93}),
  list:shotOf([3.95,1.21,1.69],[small?3.61:3.58,.94,1.06],small?30:27,{shift:[.0,.04],tall:.25,near:.03,far:90}),
  phone:shotOf([.03,-38.98,.62],[-.02,-39.40,.06],30,{shift:[.05,.02],tall:.25,near:.02,far:20}),
  gate:shotOf([-3.7,1.75,2.95],[-7.0,1.0,.55],36,{shift:[.05,.0],near:.05,far:60,tall:.4}),
  valve:shotOf([2.72,1.74,.20],[2.16,1.44,-.86],33,{shift:[.02,0],near:.03,far:60}),
  lamp:shotOf([-9.5,1.62,2.35],[-4.9,1.58,.12],42,{shift:[.0,0],near:.05,far:60})};
 const inside=i=>shotOf([place.mills[i]+.0,1.215,-1.845],[place.mills[i]+.118,1.10,-1.55],38,{shift:[.02,.0],near:.02,far:60,tall:.35}),glassShot=i=>shotOf([place.mills[i]+.70,1.58,.42],[place.mills[i]+.20,1.46,-1.3],31,{shift:[.0,0],near:.03,far:60}),stopShot=i=>shotOf([place.mills[i]+1.18,1.52,.12],[place.mills[i]+.66,1.36,-.8],34,{shift:[.0,0],near:.03,far:60});
 const follow=x=>{return shotOf([x-2.15,1.50,2.35],[x-.30,.80,-.05],40,{shift:[.0,.02],near:.04,far:70})};
 let armNow=null,H=null;
 const say=(a,b='')=>ctx.say(a,b),home=(s=2.2)=>ctx.eye.go(shots.wide,s);

 // What the visitor does ------------------------------------------------------
 const busy=()=>st.act||st.mode!=='film';
 function commit(f){st.done.push({...f,at:st.t});st.tried.add(f.kind);st.since=0;rewrite();return run}
 const beats=(list,o={})=>{st.act={e:0,list:list.slice(),...o}};
 const back=(s=2)=>{st.act=null;st.torch=null;st.holding=null;home(s);st.mode='film'};
 function cause(id,mill=null){
  if(st.mode==='phone'||st.mode==='end'||st.act&&id!=='lamp')return;st.lead=0;st.torch=null;
  if(st.mode==='open')start();
  if(id==='lamp'){st.lampOn=!st.lampOn;snd.play('latch1',{gain:.2});if(!st.lampSeen){st.lampSeen=true;ctx.eye.go(shots.lamp,1.4);say('It doesn\'t need the light.','Nothing in the cell has slowed down.');beats([[2.8,()=>back()]],{pace:run.finish>st.t?rate(run,st.w):6})}else say(st.lampOn?'The lamp is on again.':'It doesn\'t need the light.');return}
  if(st.t>run.finish-30&&id!=='gate'&&id!=='air'&&id!=='mill')return say('The night\'s work is nearly done.','Wait for the van.');
  if(id==='chip'){const r=runNight([...st.done,{kind:'chip',at:st.t}]),k=r.tasks.find(k=>k.chip&&k.ts>st.w);if(!k)return say('No more parts to load tonight.');commit({kind:'chip'});const m=k.mill,s0=run.clock(k.ts)+19*MIN;curl.visible=true;st.curl={mill:m,from:V(1.75,.6,1.42),u:0,k:run.tasks.find(q=>q.chip&&q.ts>st.w)};
   snd.tick({gain:.09});say('A wet chip, under the next part.','Watch where the part comes down.');beats([['clock',s0,()=>{ctx.eye.go(inside(m),1.5);st.act.pace=2.4*MIN}],['clock',s0+6.6*MIN,()=>{say('Air should not escape here. A chip is holding the part up.',`${chipSize.thick} mm at one end. Drawn 25 times bigger.`);st.act.pace=1.15*MIN;st.hiss=1}],['clock',s0+11.2*MIN,()=>{say('Lift. Blow. Set it down again.');st.act.pace=8*MIN;st.hiss=0}],['clock',s0+43*MIN,()=>{st.act.pace=3*MIN}],['clock',s0+49*MIN,()=>{say('No air escapes now. It fixed that itself.','Try something else.');st.act.pace=4*MIN}],['clock',s0+66*MIN,()=>back()]],{pace:null});return}
  if(id==='cutter'){let i=mill;const live=n=>run.segments.find(s=>s.kind==='cut'&&s.mill===n&&s.start+3<st.w&&s.end>st.w+4&&!run.parts[s.part-1].snapped);if(i==null)i=[1,0,2].find(live)??0;if(!live(i))return say('That mill isn\'t cutting just now.','Try another window.');
   ctx.eye.go(glassShot(i),1.2);beats([[1.1,()=>{commit({kind:'cutter',mill:i});st.snap={mill:i,u:0};const at=V(place.mills[i]+.1,1.17,-1.55);puff(at,V(0,.4,.6),small?24:60,{speed:2.4,wide:1.6,tint:[5,2.4,.9],size:.006,life:.35});snd.hit([[3150,.5,.8],[5120,.35,.5],[7900,.2,.3]],{gain:.3,snap:.6});st.act.pace=.9*MIN;say('The cutter snapped. Its twin takes over.','That block is lost. A piece may be stuck in it.')}],[4.2,()=>{st.act.pace=34*MIN;st.snap.u=1}],[7.2,()=>{st.snap=null;say('One more block, no more time.','The other mills never noticed.')}],[8.6,()=>back()]],{pace:.9*MIN});return}
  if(id==='mill'){const i=mill??1;if(run.list.some(f=>f.kind==='mill'&&f.mill===i))return say('That mill is already off.');ctx.eye.go(stopShot(i),1.2);st.torch=V(place.mills[i]+.80,1.36,-.75);beats([[1.0,()=>{st.push={i,u:1};snd.thud({gain:.3});snd.play('brake1',{gain:.16});commit({kind:'mill',mill:i});const n=run.list.filter(f=>f.kind==='mill').length;if(n>2){say('Three mills off. The night is over.','Nothing left to give the work to.')}else say(n>1?'Two mills down. One takes it all.':'One mill down. The other two take its work.',`${run.goodBy(van)} of 50 by the van. Mounts come first: ${run.mountsBy(van)} of 20.`)}],[5.0,()=>back()]],{pace:.02});return}
  if(id==='air'){ctx.eye.go(shots.valve,1.2);st.torch=V(2.14,1.5,-.86);beats([[1.1,()=>{st.valve=1;snd.play('hiss2',{gain:.3,rate:.7});snd.play('release1',{gain:.2});commit({kind:'air'});say('No air. Every jaw still holds.','But nothing can open, so everything waits.')}],[4.6,()=>ring()]],{pace:0});return}
  if(id==='gate'){ctx.eye.go(shots.gate,1.3);beats([[1.2,()=>{st.gate=1;snd.play('latch2',{gain:.3});snd.play('brake1',{gain:.25});commit({kind:'gate'});say('A person opened this. Only a person may restart it.','Closing it again would change nothing.')}],[4.8,()=>ring()]],{pace:0});return}
  // The part in the robot's hand. If its hands are empty, wait for the next trip.
  if(['robot','tray','floor','rail'].includes(id)){const s=armNow;
   const turned=k=>{let t=k.picked;while(t<k.task.ts-.02&&armAt(run,trips,t).q[0]<.76)t+=.004;return t+.008};const k=trips.find(k=>k.task.load&&k.task.ts>st.w+.05&&!k.task.halt&&turned(k)>st.w);if(!k)return say('Its hands stay empty now.','The last block is already cut.');
   const tw=turned(k),at=run.clock(tw);if(st.t<at-.02)say('Its hands are empty. Wait for the next block.');st.want=id==='robot'?null:id;
   beats([['clock',Math.max(at,st.t),()=>{st.holding={k};st.act.pace=.12*MIN;ctx.eye.go(follow(armAt(run,trips,tw).x),1.2);st.torch=handAt;say('Take the block out of its hand.','Let go over its base, the floor, or the rail.');st.act.e=0;if(st.want)st.act.list=[[1.5,()=>letGo(st.want)]]}]],{pace:null});return}
 }
 // Where the hand is, and a part taken from it.
 const handAt=V();
 function letGo(where){const x=armNow.x,to={tray:[x-.28,.02],floor:[x-1.0,-1.0],rail:[x-.62,.14]}[where];robot.hands.a.getWorldPosition(fly.position);robot.hands.a.getWorldQuaternion(fly.quaternion);dropped(fly.position.clone(),to)}
 function dropped(from,to){
  const x=armNow.x,at=to?V(to[0],from.y,to[1]):from.clone(),kind=landing(at.x,at.z,x),floor=kind==='tray'?.37:kind==='rail'&&Math.abs(at.z)<.36?.235:.02;if(kind==='tray')at.set(x+(at.x-x>.1?.29:-.28),at.y,clamp(at.z,-.22,.10));st.holding=null;fly.visible=true;dress(fly,'block');fly.position.copy(from);
  st.drop={kind,dx:at.x-x,from:from.clone(),to:at,vy:0,floor,u:0,n:0,roll:(Math.random()-.5)*5,rest:false};commit({kind});st.fallen=st.done.at(-1);st.fallen.work0=run.work(st.fallen.at);st.act={e:0,pace:MIN,list:[[1.7,()=>{
   if(kind==='tray')say('It fell on its own base, where its camera can see.','Into the red tub, then on with the next.');else if(kind==='floor')say('It knows where that is. It drives past.','One block lost. No time to pick it up.');else say('It dropped the part, and can\'t see where it went.')}],
   ...(kind==='rail'?[[4.4,()=>say('It could drive on. It might crush something. So it waits.','The mills finish what they have, then stop too.')],[8.2,()=>ring()]]:[[4.8,()=>back()]])]}
 }
 function ring(){const f=st.done.at(-1);st.mode='phone';st.act=st.torch=null;st.phone=0;st.ringing=true;const t=st.phoneAt=st.t;phoneT.redraw(clockAt(t),f.kind);bed.visible=true;ctx.eye.cut(shots.phone);const n=runNight([...st.done.slice(0,-1),{...f,called:false}]);st.left={good:n.goodBy(van),mounts:n.mountsBy(van)};say(`${clockAt(t)}. Someone's phone rings.`,'Go in, or leave it until morning?')}
 function answer(go){if(st.mode!=='phone'||!st.ringing)return;st.ringing=false;snd.tick({gain:.12});const f=st.done.at(-1);
  if(go){f.called=true;st.calls=(st.calls||0)+1;rewrite();const end=f.at+call.drive;st.mode='film';ctx.eye.cut(shots.wide);say('Seventy-five minutes to dress and drive in.','One minute\'s work when you get there.');beats([['clock',end-3,()=>{st.act.pace=.9;st.gate=1;snd.play('latch1',{gain:.2})}],['clock',end,()=>{st.gate=0;st.valve=0;fly.visible=false;snd.play('latch2',{gain:.25});say('Cleared by a person. It carries on.',`All ${run.goodBy(van)} by ${clockAt(run.finish)}. One lost night\'s sleep.`);st.act.pace=.6;st.act.stop=st.act.e+2.2;st.act.list=[[st.act.e+2.4,()=>back(1.6)]]}]],{pace:26})}
  else{st.mode='film';ctx.eye.cut(shots.wide);st.short=true;say('Nobody comes. Everything waits.','');beats([['clock',van-.01,()=>{st.act=null;finish()}]],{pace:46})}
 }
 // Morning.
 function finish(){
  if(st.mode==='end')return;st.mode='end';st.act=null;const g=run.goodBy(van),m=run.mountsBy(van);st.t=van;st.over=true;const won=m>=20;st.won=won;
  const tried=[...st.tried],fixed=tried.filter(k=>faults[k]?.ends==='fixed').length,out=[`${m} of 20 mounts. ${g} of 50 parts.`,tried.length?`You tried ${tried.length} of 8.`:'You tried nothing.',tried.length?`It dealt with ${tried.filter(k=>faults[k].ends!=='waits').length} alone.`:'',st.calls?`${st.calls} call${st.calls>1?'s':''} in the night.`:'Nobody was called.'].filter(Boolean);listT.redraw({tried:st.tried,lines:out});clip.visible=true;
  ctx.eye.go(shots.dawn,2.8);
  if(won){say(g>=50?st.calls?'Twenty good mounts. And one lost night\'s sleep.':'Twenty good mounts. Nobody was there.':`Twenty good mounts. ${50-g} other parts will be late.`,'08:30. The van is here.');ctx.stamp('20 good by morning');snd.play('truck',{gain:.16})}
  else say(`${m} of 20 mounts. The van leaves short.`,'Press anywhere to go back to the phone.');
  ctx.done();st.read=0
 }
 // A look at the clipboard, and back to the morning.
 function read(on){st.read=on?2:3;ctx.eye.go(on?shots.list:shots.dawn,1.6);if(on){snd.play('snap1',{gain:.08});say('Three things still need a person.','A tick is one you tried.')}}
 function rewind(){if(!st.over)return;const waits=!st.won&&[...st.done].reverse().find(f=>faults[f.kind].ends==='waits'&&!f.called);st.over=false;st.short=false;clip.visible=false;snd.play('snap1',{gain:.15});
  if(waits){st.done=st.done.slice(0,st.done.indexOf(waits)+1);st.t=waits.at;rewrite();st.w=run.work(st.t);st.mode='film';ring();ctx.say('Back to the phone. This time?','Go in, or leave it.')}
  else{st.done=[];st.tried.clear();st.calls=0;st.t=0;st.gate=st.valve=0;fly.visible=false;rewrite();st.w=0;st.mode='film';home();say('17:00 again. Try to stop it.','Touch anything in the cell.')}}
 function start(){if(st.mode!=='open')return;st.mode='film';home(4.2);st.since=0;setTimeout(()=>{if(st.mode==='film'&&!st.act)say('Try to stop it.','Touch anything in the cell.')},still?600:3600)}

 // Sound ----------------------------------------------------------------------
 const hum=mills.map((m,i)=>snd.note({partials:[[1,.5],[2,.22],[3,.10],[.5,.3]],type:'sine',freq:[600,604.5,594][i]/2,pan:[.15,-.25,-.6][i]})),wash=mills.map((m,i)=>snd.loop('wash',{pan:[.15,-.25,-.6][i]})),railS=snd.loop('rail',{}),room0=snd.loop('plantL',{gain:.0}),leak=snd.hiss({freq:5200,q:1.4,type:'bandpass'}),blast=snd.hiss({freq:1900,q:.4}),buzz=snd.note({freq:148,partials:[[1,.7],[2,.5],[3,.35],[5,.2]],type:'square'});
 let lastX=0,buzzed=0;
 function voice(dt){const film=st.mode==='film'||st.mode==='open'||st.mode==='end',near=st.act&&st.act.pace!=null&&st.act.pace<.2;
  mills.forEach((m,i)=>{const c=m.cut||0,far=[1,.75,.5][i];hum[i].set({gain:film?c*.016*far:0,freq:[600,604.5,594][i]/2*(st.snap?.mill===i&&!st.snap.u?1.32:1)},st.air<.5?1.4:.12);wash[i].set({gain:film?m.wash*.05*far:0})});
  railS.set({gain:film?clamp(Math.abs(armNow.x-lastX)/Math.max(dt,.001)*.02,0,.12)*(near?1:.4):0,rate:near?1:1.35});lastX=armNow.x;room0.set({gain:film?.05:.0});leak.set({gain:H?.leak&&near?.09:0},.05);blast.set({gain:H?.blast&&near?.10:0},.03);
  const on=st.mode==='phone'&&st.ringing&&st.phone%2.4<1.1;buzz.set({gain:on?.035:0},.01);if(on&&buzzed<=0){buzzed=.12;snd.hit([[92,.09,.6],[210,.05,.4]],{gain:.09,snap:.15})}buzzed-=dt}

 // Every frame ----------------------------------------------------------------
 const tint={white:[.92,.98,1],amber:[1,.42,.07]},lev=[0,1,2].map(()=>({v:1,a:0,cut:1})),look0={exposure:1.25,bloom:.10,vignette:.42,grain:1.1,contrast:1.10,saturation:1.06,shadows:[.93,1,1.09],lights:[1.03,1,.95],fog:.012,fogColor:[.004,.006,.011],aperture:.008,maxBlur:.008};
 const doorU=[0,0,0];let roof=1,clunk=0,frame=0;const hold={},dirV=V(),posV=V();
 function update(dt,time){
  frame++;st.since+=dt;const auto=ctx.film||false,idle=ctx.idle();
  st.boost=damp(st.boost??1,st.mode==='film'&&!st.act?3:1,3,dt);
  // The clock.
  let go=0;if(st.mode==='open'){go=0}else if(st.mode==='film'){const w=run.work(st.t);go=rate(run,w)*(auto?1.5:1)*(st.t>run.finish+4&&st.t<van?1.25:1);if(st.first){if(rate(run,w)>10)st.first=false;else go=Math.min(go,8*MIN)}if(st.t<1.2&&!st.act)go=Math.min(go,.9)}
  if(st.act){const a=st.act;a.e+=dt;if(a.pace!=null)go=a.pace;const next=a.list[0];
   if(next){const due=next[0]==='clock';if(due&&a.pace==null){const gap=next[1]-st.t;go=Math.min(Math.max(rate(run,st.w),gap/1.6),Math.max(gap/dt,0));}
    if(due){if(st.t+go*dt>=next[1]-1e-6){st.t=Math.max(st.t,Math.min(next[1],st.t+go*dt));go=0;a.list.shift();next[2]()}}else if(a.e>=next[0]){a.list.shift();next[1]()}}}
  if(st.holding)go=0;speed=go;if(st.mode!=='phone'&&st.mode!=='end')st.t=Math.min(van,st.t+go*dt);st.w=run.work(st.t);
  if(st.mode==='film'&&!st.act&&st.t>=van-1e-6)finish();
  // The scene acts itself out if nobody does.
  if(st.mode==='open'){st.lead+=dt;if(st.lead>(still?2.5:6.2)||auto&&st.lead>4.4)start();if(st.lead>3.1&&st.part!==1){st.part=1;say('Nineteen more mounts by morning, plus work for others.')}}
  else if(st.mode==='film'&&!st.act&&st.t<run.finish-60){st.lead+=dt;const want=[['chip',90],['cutter',250],['rail',440]].find(([k,t])=>!st.tried.has(k)&&st.t>t);if(idle>14&&want&&st.lead>2.5)cause(want[0]);else if(idle>8&&idle<8.2)ctx.hint('Touch the chips, a window, a red button, the valve.')}
  if(st.mode==='end'&&st.won&&st.read<2){st.read+=dt/6;if(st.read>=1)read(true)}
  if(st.mode==='phone'){st.phone+=dt;if(st.ringing&&st.phone>7&&idle>7)answer(true)}
  // The robot, and what it holds.
  const wNow=st.w;armNow=armAt(run,trips,wNow);const s=armNow;H=holds(run,trips,wNow);if(st.holding){dress(inA,'block');inA.visible=!st.holding.out;touch.value=st.holding.out?.2:1.5+.8*Math.sin(time*4)}else{touch.value=0;dress(inA,H.a&&!st.drop?.midair&&'block')}
  dress(inB,H.b&&(H.b.half?'half':kindOf(H.b.id)),H.b&&!H.b.half);dress(onTray,H.tray&&kindOf(H.tray.id),1);dress(onGauge,H.gauge&&kindOf(H.gauge.id),1);
  robot.pose(s);set.chain.lay(s.x);
  // Mills.
  const M=moment(run,st.t),frozen=M.frozen||ending()&&st.short;H.leak=0;H.blast=0;st.air=damp(st.air,st.valve?0:1,st.valve?1.3:3,dt);
  mills.forEach((m,i)=>{
   const h=H.mills[i],seg=run.segments.find(q=>q.mill===i&&q.start<=wNow&&q.end>wNow&&q.kind!=='down'),off=run.list.some(f=>f.kind==='mill'&&f.mill===i&&f.work<=wNow),cutting=!!seg&&!frozen&&(seg.kind!=='tool'),L=lev[i],swapping=trips.some(k=>k.task.mill===i&&wNow>k.task.ts-.2&&wNow<k.task.swapped+.05);
   const over=wNow>run.work(run.finish)&&!seg;const v=off?0:cutting||swapping?1:over?.0:.30,a=off?1:cutting||swapping?0:1,k=st.act?4:st.mode==='film'?9:4;L.v=damp(L.v,v,k,dt);L.a=damp(L.a,a,k,dt);L.cut=damp(L.cut,cutting?1:0,6,dt);m.cut=L.cut;m.wash=L.cut*(seg?.kind==='cut'||seg?.kind==='other'?1:0);
   const flick=1-.05*L.cut*(.5+.5*Math.sin(time*7.3+i*2)*Math.sin(time*11.1+i)),col=tint.white.map((c,n)=>lerp(c,tint.amber[n],L.a)),lv=L.v*flick;
   A[i].setRGB(col[0]*lv*1.02,col[1]*lv*1.0,col[2]*lv*.96).multiplyScalar(2.6);set.near[i].color.setRGB(...col);set.near[i].intensity=lv*4.2;
   doorU[i]=h.door;m.set({door:h.door,lamp:lv*st.boost,tint:col,flow:m.wash,wet:.35+.65*L.cut,spin:m.cut*40,dt});m.sign.color.setRGB(...(off?[.9,.05,.02]:cutting?[.10,1.3,.75]:[1.6,.75,.12]).map(c=>c*(off?.6:1)));
   // The head works over one vise and then the other.
   const u=seg?.part?clamp((wNow-seg.start)/(seg.end-seg.start),0,1):.4,side=u<.77?-1:1,rest=cutting?0:1;m.up=damp(m.up??0,rest,5,dt);const ph=time*1.7+i*2.1,sn=st.snap?.mill===i;m.head.position.x=lerp(side*place.vise+(cutting?.034*Math.sin(ph*1.3):0),0,m.up);m.head.position.z=cutting?.026*Math.sin(ph*.83):.18*m.up;m.head.position.y=P.mill_head.position.y+m.up*.26+(cutting?.004*Math.sin(ph*.4):0)+(sn?.12*Math.min(1,st.act?.e*.4||0):0);
   m.stub.visible=sn&&!st.snap.u;m.whole.visible=!m.stub.visible;
   // Parts in the jaws.
   const [one,two]=inVise[i],cut=seg?.part===undefined?1:u;dress(one,h.one==='cut'?'half':h.one==='block'?(cut>.5&&cutting?'half':'block'):seg&&seg.kind!=='tool'?(cut>.5?'half':'block'):'block');if(off)dress(one,'block');dress(two,h.two==='done'?whose(i,wNow):h.two==='half'?(cut>.96&&seg?.part?whose(i,wNow):'half'):null,1);one.visible=h.one!=null||!run.tasks.some(k=>k.mill===i&&k.ts<=wNow&&k.ts+3>wNow);
   for(const [n,z] of [['jaw1f',1],['jaw1b',-1]])m.jaws[n].position.z=P[n].position.z+z*.006*h.jaw1;for(const [n,z] of [['jaw2f',1],['jaw2b',-1]])m.jaws[n].position.z=P[n].position.z+z*.006*h.jaw2;
   two.rotation.x=0;if(st.curl?.k&&st.curl.mill===i&&h.leak){two.rotation.z=Math.PI+tilt().rad*25;two.position.y=place.pz+low+.0026;H.leak=1;if(frame%2===0)puff(V(place.mills[i]+place.vise+.035,1.102,-1.52),V(.7,.25,.9),2,{speed:1.1,wide:.35,tint:[.5,.55,.6],size:.0016,life:.25})}else two.position.y=place.pz+low;
   if(h.air&&st.act&&st.act.pace!=null){H.blast=1;if(st.act.pace<.4)puff(V(place.mills[i]+place.vise,1.2,-1.55),V((Math.random()-.5)*.8,-.5,.4),3,{speed:2.6,wide:1.2,tint:[.8,.85,.9],size:.0022,life:.3})}
   m.stop.position.z=P.mill_stop.position.z-(st.push?.i===i?.010*Math.min(1,st.push.u):off?.006:0);
  });
  if(st.push){st.push.u-=dt*1.4;if(st.push.u<=0)st.push=null}
  // A curl of metal, flicked from the skip into the mill.
  if(st.curl){const c=st.curl,k=c.k,e=k?(wNow-k.ts)*60:-99;if(c.u<1){c.u=Math.min(1,c.u+dt*1.5);const to=V(place.mills[c.mill]+.1,1.5,-.8);curl.position.lerpVectors(c.from,to,c.u);curl.position.y+=Math.sin(c.u*Math.PI)*.7;curl.rotation.set(c.u*9,c.u*7,c.u*5);curl.scale.setScalar(2.2)}
   else if(k){const x=place.mills[c.mill]+place.vise+.026;curl.scale.setScalar(1.0);curl.visible=e>9&&e<44;if(e<38){curl.position.set(x,1.103,-1.548);curl.rotation.set(.3,.5,1.2)}else{curl.position.x-=dt*1.2;curl.position.y+=dt*.5;curl.position.z+=dt*.8;curl.rotation.x+=dt*22}if(e>70){curl.visible=false;st.curl=null}}}
  if(st.snap){const c=st.snap;c.f=(c.f||0)+dt;stub.visible=!c.u&&c.f<4;stub.position.set(place.mills[c.mill]-.115+c.f*.12,Math.max(1.075,1.15+c.f*.5-4.9*c.f*c.f*.5),-1.5+Math.min(c.f,.3)*.3);stub.rotation.set(1.3+Math.min(c.f,.8)*6,c.f<.8?c.f*5:4,0)}else stub.visible=false;
  // A part in the air.
  if(st.drop){const d=st.drop;d.u+=dt;if(!d.rest){fly.visible=true;d.vy-=9.8*dt;const y=fly.position.y+d.vy*dt,k=1-Math.exp(-dt*6);fly.position.x+=(d.to.x-fly.position.x)*k;fly.position.z+=(d.to.z-fly.position.z)*k;fly.rotation.x+=d.roll*dt;fly.rotation.z+=d.roll*.6*dt;
     if(y<=d.floor+low){fly.position.y=d.floor+low;d.n++;const g=Math.min(.4,.1+Math.abs(d.vy)*.07);if(d.kind==='rail')snd.play('metal'+(1+d.n%3),{gain:g});else snd.thud({gain:g});if(d.kind!=='floor')snd.ring({gain:g*.35});puff(fly.position,V(0,.4,0),d.n<2?10:4,{speed:1,wide:2.4,tint:[.5,.5,.55],size:.002,life:.3});d.vy=-d.vy*.32;d.roll*=-.4;if(d.n>2||Math.abs(d.vy)<.3){d.rest=true;fly.rotation.set(0,fly.rotation.y+.5,0)}}else fly.position.y=y}
    if(d.kind==='tray'){if(d.rest){fly.position.x=s.x+d.dx;if(st.w>st.fallen.work0+3)fly.visible=false}}
    if(d.rest&&!st.act)st.drop=null}
  // Threads, stock, the good ones.
  spin();tu.now.value=wNow;tu.px.value=2*Math.tan(ctx.eye.cam.fov*Math.PI/360)/innerHeight;tu.level.value=damp(tu.level.value,st.mode==='end'?.28:st.act&&st.act.pace!=null&&st.act.pace<.2?.2:1,3,dt);fill();
  // Light by the hour.
  const hour=17+st.t/60,[hi,lo]=skyAt(sunAt(hour%24).el);set.sky.hi.value.setRGB(...hi);set.sky.lo.value.setRGB(...lo);set.sky.stars.value=clamp((-9-sunAt(hour%24).el)/6,0,1)*.6;
  const moonUp=clamp((-4-sunAt(hour%24).el)/8,0,1);B[0].setRGB(...hi.map((v,n)=>(v*.6+lo[n]*.4)+[.21,.30,.50][n]*moonUp));set.moon.intensity=st.mode==='phone'?0:.9*moonUp;
  const lit=st.mode==='open'&&st.lead<(still?.1:2.3);if(!lit&&clunk<2&&st.lead>(clunk?2.6:2.3)){clunk++;snd.play('thump'+clunk,{gain:.22});}roof=damp(roof,lit?1:0,lit?30:9,dt);const r2=damp(set.r2??1,clunk>1?0:1,9,dt);set.r2=r2;B[1].setRGB(1.0,.93,.80).multiplyScalar(.26*(roof+r2));set.roof[0].color.setRGB(1,.93,.8).multiplyScalar(roof*9);set.roof[1].color.setRGB(1,.93,.8).multiplyScalar(r2*9);
  const lampV=damp(set.lampV??1,st.lampOn?1:0,10,dt);set.lampV=lampV;set.gateLamp.color.setRGB(1,.62,.30).multiplyScalar(.02+9*lampV);
  // The roller door goes up for the van.
  st.open=damp(st.open,st.t>van-14&&st.mode!=='phone'?1:0,st.mode==='end'?1.6:2.2,dt);set.roller.position.y=st.open*3.72;set.roller.scale.y=1;set.out.visible=set.van.visible=st.open>.01;const day=clamp((sunAt(hour%24).el+3)/9,0,1);B[2].setRGB(lo[0]*.75,lo[1]*.78,lo[2]*.85).multiplyScalar(st.open*.8);set.sunDisc.material.color.setRGB(60,34,14).multiplyScalar(day*st.open);set.tail.color.setRGB(3.2,.10,.04);
  // The lamp on the wrist by night; the same light is the sun when the door is up.
  const sun=st.open>.35&&day>.4,L=set.wrist;if(sun){L.position.set(-36,3.5,6.8);L.target.position.set(1.5,.55,.6);L.angle=.115;L.penumbra=.12;L.distance=0;L.decay=0;L.color.setRGB(1,.60,.28);L.intensity=damp(L.intensity>30?0:L.intensity,7.5*(st.open-.35)/.65,3,dt);L.shadow.camera.near=18;L.shadow.camera.far=60}
  else{robot.lampAt(L.position);robot.lampDir(dirV);L.target.position.copy(L.position).add(dirV);L.angle=.66;L.penumbra=.9;L.distance=12;L.decay=1.5;L.color.setRGB(1,.62,.29);const nigh=clamp(ctx.eye.cam.position.distanceTo(L.position)/2.6,.07,ctx.eye.cam.position.z<-.75&&st.mode==='film'?.09:1);L.intensity=(st.mode==='open'?18:34)*nigh;set.nigh=nigh;L.shadow.camera.near=.10;L.shadow.camera.far=12}
  // At rest in the morning nothing moves, so its shadow is drawn once.
  const fixed=ending()&&st.open>.996;if(fixed!==set.fixed){set.fixed=fixed;L.shadow.autoUpdate=!fixed;L.shadow.needsUpdate=true}
  L.target.updateMatrixWorld();robot.J.lens.material.color.setRGB(1,.62,.29).multiplyScalar(sun?1:26*Math.max(.12,set.nigh??1));beam.material.uniforms.k.value=sun?0:1;
  // The gate, the valve and its needle, the probe.
  set.gate.rotation.y=damp(set.gate.rotation.y,st.gate*-1.15,4,dt);set.valve.rotation.z=damp(set.valve.rotation.z,st.valve*-Math.PI/2,7,dt);set.needle.rotation.z=(1-st.air)*2.55-.0;const g=H.gauge?.02:0;set.probe.position.y=damp(set.probe.position.y,P.gauge_pin.getWorldPosition(posV).y-(H.gauge?.13+.02*Math.sin(time*5):0),5,dt);
  // The bedside: a dark room and one bright screen.
  if(st.mode==='phone'){const l=set.near[0];l.position.set(-.03,-39.33,.10);l.color.setRGB(.62,.86,1);l.intensity=.10+.03*Math.sin(time*9)*(st.ringing?1:0);l.distance=3;const g=set.gateSpot;g.position.set(1.6,-38.2,1.6);g.target.position.set(.1,-39.5,.05);g.color.setRGB(.35,.5,1);g.intensity=1.0;g.angle=.6;phoneM.color.setScalar(1.5);if(st.ringing&&!still){const b=st.phone%2.4<1.1;phone.rotation.y=.297+(b?Math.sin(time*150)*.006:0);phone.position.x=N.phone.position.x+(b?Math.sin(time*170)*.0006:0)}}
  else{const l=set.near[0],e=ending()&&st.open>.5;if(e){l.position.set(3.0,1.8,2.6);l.color.setRGB(1,.84,.64);st.glow=damp(st.glow||0,st.read===2?9:3.8,1.5,dt);l.intensity=st.glow*st.open;l.distance=6}else{l.position.set(place.mills[0],1.45,-.70);l.distance=5.5}const g=set.gateSpot;g.position.set(-7.25,2.42,.64);g.target.position.set(-6.5,0,.75);g.color.setRGB(1,.62,.30);g.intensity=16*lampV;g.angle=1;g.penumbra=1;
   // A hand torch, held by whoever is looking, for the things that stand in the dark.
   if(st.torch&&st.act){const c=ctx.eye.cam;posV.set(.42,.34,.05).applyMatrix4(c.matrixWorld);g.position.copy(posV);g.target.position.copy(st.torch);const d=posV.distanceTo(st.torch);g.color.setRGB(1,.80,.56);g.angle=.36;st.beam=damp(st.beam||0,1,3,dt);g.intensity=5.5*d*d*st.beam}else st.beam=0;
   // While the roof lamps are on, one of them hangs over the stand.
   if(st.mode==='open'&&roof+r2>.03){g.position.set(2.2,3.6,2.5);g.target.position.set(2.8,.85,1.3);g.color.setRGB(1,.92,.78);g.angle=.5;g.penumbra=1;g.intensity=26*(roof+r2)}}
  set.gateSpot.target.updateMatrixWorld();
  if(frame%8===1)set.around();
  const shown=clockAt(st.t);if(shown!==set.time){set.time=shown;set.clockT.redraw(shown,frozen&&st.t<van?'#ff4a22':'#ffb45c')}
  // What a finger could touch follows the arm.
  robot.hands.a.getWorldPosition(handAt);hand.position.copy(handAt);body.position.set(s.x,1.0,0);hand.updateMatrixWorld();body.updateMatrixWorld();
  const near=hold.id;set.robotTouch.value=damp(set.robotTouch.value,near==='robot'&&!st.act?.16:0,10,dt);set.valveTouch.value=damp(set.valveTouch.value,near==='air'?1:0,10,dt);set.gateTouch.value=damp(set.gateTouch.value,near==='gate'?1:0,10,dt);mills.forEach((m,i)=>{m.stopTouch.value=damp(m.stopTouch.value,near==='mill'&&hold.mill===i?1:0,10,dt)});set.heapTouch.value=damp(set.heapTouch.value,near==='chip'?.5:0,10,dt);
  pu.tall.value=ctx.rend.domElement.height*1.2;fall(dt);voice(dt)
 }
 const kindOf=id=>run.parts[id-1]?.mount?'mount':'other',whose=(i,w)=>{const k=run.tasks.filter(k=>k.mill===i&&k.out&&k.swapped>w)[0];return k?kindOf(k.out):i?'other':'mount'};
 set.heapTouch={value:0};set.heap.material=metal({touch:set.heapTouch,side:T.DoubleSide,wear:.2,key:'heap'});
 const pl0=new T.Plane(),pl1=new T.Plane(V(0,1,0)),at=V();
 const ending=()=>st.mode==='end';
 const S={scene:sc,shots,start:'open',limits:{x:.42,y:.16,zoom:.3},st,set,cause,answer,rewind,letGo,
  get look(){return st.mode==='phone'?{...look0,exposure:1.25,fog:0,aperture:.022,maxBlur:.014,vignette:.5}:ending()?{...look0,aperture:.005,exposure:.86,bloom:.11,fog:.012,fogColor:[.09,.055,.03],shadows:[1,.99,1.02],contrast:1.08}:st.mode==='open'?{...look0,aperture:.03,maxBlur:.014}:look0},
  hero(){return st.mode==='open'||ending()?W(...place.seat(0)):null},
  focus(cam){set.front.visible=cam.position.z<2.3;if(st.mode!=='phone'&&cam.position.z>-.3)set.mirror(cam);return undefined},
  back:{how:'Every step ends with a check the next step can trust: part seated, tool whole, seat measured. A failed check gets one more try. Fail again, and the cell stops using that vise, tool or mill, and gives the work to the others.',hard:'The arm is the reliable part. What stops cells is a wet chip, a tangled tool, or a part that isn\'t where it should be. Safe recovery means knowing what you don\'t know, and stopping. Three things still need a person.',worth:'A shop with one shift uses about 40 of the 168 hours in a week. The rest is only worth having if nobody has to drive in. One call at 01:00 is a night shift by another name.'},
  controls:[...['chip','cutter','tray','floor','rail','mill','air','gate','lamp'].map(k=>({id:k,label:words[k],run:()=>cause(k)})),{id:'pick',label:'Answer the phone and go in',run:()=>answer(true)},{id:'leave',label:'Leave the phone until morning',run:()=>answer(false)},{id:'list',label:'Read what still stops it',run:()=>ending()&&read(true)},{id:'rewind',label:'Turn the clock back',run:rewind}],
  enter(){set.enter();say('Everyone has gone home.');bed.visible=true},exit(){},update,dispose(){set.dispose()},
  hover(p){Object.assign(hold,{id:null,mill:null});if(st.mode==='phone'){return p.ray.intersectObject(screen).length?'pointer':null}if(st.mode==='end')return !st.won||st.read===2||p.ray.intersectObjects([set.clock,sheet]).length?'pointer':null;if(st.act&&!st.holding)return null;const q=pick(p);if(!q)return null;hold.id=q.id;hold.mill=q.mill;if(st.mode==='film'&&!st.holding&&hold.last!==q.name){hold.last=q.name;ctx.hint(q.name)}return st.holding&&q.id==='robot'?'grab':'pointer'},
  grab(p){if(!st.holding||st.want)return null;const q=pick(p);if(q?.id!=='robot')return null;const n=ctx.eye.cam.getWorldDirection(V()).negate();pl0.setFromNormalAndCoplanarPoint(n,handAt);st.holding.out=true;fly.visible=true;dress(fly,'block');fly.position.copy(handAt);robot.hands.a.getWorldQuaternion(fly.quaternion);snd.tick({gain:.1});
   // The block follows the finger. Near the floor it slides out over the ground.
   const floorP=new T.Plane(V(0,1,0),-.9),mv=p=>{if(p.ray.ray.intersectPlane(p.y<-.1?floorP:pl0,at)){at.y=clamp(at.y,.5,1.7);at.x=clamp(at.x,armNow.x-2.2,armNow.x+2.4);at.z=clamp(at.z,-.7,2.1);fly.position.lerp(at,.6)}};mv(p);
   // It lands on whatever is under the finger: the base, the rail, or else the floor.
   const under=p=>{for(const [y,ok] of [[.36,a=>landing(a.x,a.z,armNow.x)==='tray'],[.235,a=>Math.abs(a.z)<.32],[.02,()=>true]]){pl1.constant=-y;if(p.ray.ray.intersectPlane(pl1,at)&&ok(at))return [clamp(at.x,armNow.x-2.4,armNow.x+2.6),clamp(at.z,-1.9,1.35)]}return null};
   return {move:mv,up(p){mv(p);dropped(fly.position.clone(),under(p))}}},
  press(p){if(st.mode==='open'){start();return}if(st.mode==='phone'){const h=p.ray.intersectObject(screen)[0];if(h){answer(h.uv.x>.5)}return}if(st.mode==='end'){if(!st.won||p.ray.intersectObject(set.clock).length)rewind();else if(st.read===2||p.ray.intersectObject(sheet).length)read(st.read!==2);return}const q=pick(p);if(q)cause(q.id,q.mill)},
  // For pictures and tests: go straight to a minute of the night.
  jump(t){st.mode='film';st.first=false;st.lead=9;clunk=2;st.t=t;ctx.eye.cut(shots.wide);rewrite();st.w=run.work(t);ctx.say('')}};
 return S
}
