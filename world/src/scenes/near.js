import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {dress,surface} from '../engine/surfaces.js';
import {makeGlobe,toVec,toLatLon,RADIUS as R,rad} from './near_globe.js';
import {makeSets,mirror} from './near_sets.js';
import {route,placeMarks,dial,spark,pool,aurora,tag,res} from './near_lines.js';
import * as N from '../sim/near.js';

// Make it near. The part in the hand goes up through the roof with the visitor.
// They drop a stopped machine anywhere, answer the honest question first, then
// turn the Earth and watch a maker's lamp that doesn't move for three weeks.
// Every hour and kilometre comes from sim/near.js.
const V=T.Vector3,Q=T.Quaternion,{clamp,damp,smoothstep:ease,lerp}=T.MathUtils,Up=new V(0,1,0),swell=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
// Turn the Earth so that a place faces a direction, with north upwards.
const frame=n=>{const e=new V().crossVectors(Up,n);if(e.lengthSq()<1e-6)e.set(1,0,0);e.normalize();return new T.Matrix4().makeBasis(e,new V().crossVectors(n,e),n)};
const facing=(ll,el)=>new Q().setFromRotationMatrix(frame(new V(0,Math.sin(el*rad),Math.cos(el*rad))).multiply(frame(toVec(ll)).transpose()));
// A shot from h above the place that faces us, leaning back by lean degrees.
const over=(el,h,lean,fov=35,ahead=0,more={})=>{const c=new V(0,Math.sin(el*rad),Math.cos(el*rad)),s=new V(0,-c.z,c.y),p=c.clone().multiplyScalar(R),e=p.clone().addScaledVector(c,h*Math.cos(lean*rad)).addScaledVector(s,h*Math.sin(lean*rad));p.addScaledVector(s,-ahead);return shotOf(e.toArray(),p.toArray(),fov,{near:.05,far:900,free:true,...more})};
const S0=.3;

// What a finished world gives ordinary people. Imagined, every one.
const lives=[
 {id:'washer',at:[52.1,20.8],line:'A 14-year-old washer, fixed on Tuesday instead of thrown out.',name:'the kitchen',sun:[-.75,-.1,-.6]},
 {id:'farm',at:[39.5,-98.4],line:'The combine runs again before the rain.',name:'the farm',sun:[.82,.13,-.5]},
 {id:'ship',at:[37.4,25.2],line:'The island ferry sails on Friday.',name:'the ferry',sun:[-.62,.02,-.78]},
 {id:'camp',at:[-13.6,33.9],line:'The village pump gives water by evening.',name:'the village pump',sun:[.55,-.015,-.83]},
 {id:'clinic',at:[-12.4,-71.6],line:"The clinic's bed goes up and down again.",name:'the clinic',sun:[-.5,-.09,-.85]},
 {id:'bench',at:[19.2,74.4],line:'An inventor gets 14 tries this season, not 4.',name:"the inventor's bench",sun:[.7,-.12,-.7]},
 {id:'plant',at:[44.4,17.9],line:'A pump from 1981 gets a new part.',name:'the old pump',sun:[-.8,-.06,-.6]},
 {id:'chair',at:[14.7,121],line:"A wheelchair fitting made for one person's hand.",name:'the wheelchair',sun:[.35,-.05,-.93]}];
const situations={farm:'Farm: rain is due. The combine is stopped.',clinic:'Hospital: a small valve ran out.',ship:'Ship: a pump part broke, far from port.',camp:'Camp: a leaking pipe, and a long road.',plant:'Old pump: its maker has closed.'};

export async function make(ctx){
 const [G,M]=await Promise.all([makeGlobe(ctx),makeSets(ctx)]);await Promise.all([document.fonts?.load('700 80px Manrope').catch(()=>{}),document.fonts?.load('600 40px Plex').catch(()=>{})]);
 const sc=new T.Scene(),world=new T.Group(),ground=G.group,eye=ctx.eye;sc.background=new T.Color(0);G.add(world);sc.add(world);
 {const e=new T.Scene();e.background=new T.Color(.05,.05,.06);const p=new T.PMREMGenerator(ctx.rend);sc.environment=p.fromScene(e).texture;p.dispose()}
 const on=(ll,r=1,out=new V())=>toVec(ll,R*r,out);
 // Stand something on the Earth with its front to the south, which is always towards the eye.
 const stand=(o,v,scale=S0,yaw=0,lift=0)=>{const n=v.clone().normalize(),e=new V().crossVectors(Up,n);if(e.lengthSq()<1e-7)e.set(1,0,0);e.normalize();o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(e,n,new V().crossVectors(e,n)));if(yaw)o.rotateY(yaw);o.position.copy(n).multiplyScalar(R*1.0004+lift);o.scale.setScalar(scale);return o};
 const heading=(o,p,q,up,scale)=>{const x=q.clone().sub(p).normalize(),z=new V().crossVectors(x,up).normalize();o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,new V().crossVectors(z,x),z));o.position.copy(p);o.scale.setScalar(scale)};
 const between=(a,b,t,out=new V())=>{const w=a.angleTo(b);if(w<1e-5)return out.copy(a);const s=Math.sin(w);return out.copy(a).multiplyScalar(Math.sin((1-t)*w)/s).addScaledVector(b,Math.sin(t*w)/s)};

 // The hall we leave, and the town round it ------------------------------------
 const hall=new T.Group(),night=new T.ShaderMaterial({uniforms:{noise:G.U.noise,k:{value:1}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec3 p;uniform sampler2D noise;uniform float k;void main(){float d=length(p.xz);vec3 c=vec3(.0050,.0056,.0075)*(.5+texture2D(noise,p.xz/45.).r);
   // Main roads, side streets between them, a lamp every thirty metres, dark roofs, a few lit rooms.
   vec2 w=p.xz+(vec2(texture2D(noise,p.zx/3800.).r,texture2D(noise,p.xz/3800.+.3).r)-.5)*170.;float away=smoothstep(30.,52.,max(abs(p.x),abs(p.z+15.)*.7)),town=texture2D(noise,p.xz/2100.).b,dens=(.06+.94*smoothstep(.36,.62,town+.1))*away,fw=(fwidth(w.x)+fwidth(w.y))*.5;
   for(int i=0;i<2;i++){vec2 cell=i<1?vec2(96.,64.):vec2(384.,320.),g=abs(fract(w/cell+.5)-.5)*cell;float gap=i<1?32.:24.,off=i<1?3.2:7.5,r=(i<1?.42:.6)+fw*.5,s=(i<1?7.:10.)+fw,big=i<1?1.:1.7;
    vec2 a=vec2(g.x-off,abs(fract(w.y/gap+.25)-.5)*gap),b=vec2(abs(fract(w.x/gap+.25)-.5)*gap,g.y-off);float core=(exp(-dot(a,a)/(r*r))+exp(-dot(b,b)/(r*r)))*min(1.,.55/(r*r))*11.,pool=(exp(-dot(a,a)/(s*s))+exp(-dot(b,b)/(s*s)))*50./(s*s);c+=vec3(1.,.5,.19)*(core+pool*.2)*(i<1?dens:.35+.65*dens)*away*big;}
   vec2 h=floor(w/vec2(11.,8.4)),f=fract(w/vec2(11.,8.4))-.5;float n=fract(sin(dot(h,vec2(12.98,78.2)))*43758.5),n2=fract(n*57.31),room=.5/(1.+fw*.5);f.x-=n2*.5-.25;
   c+=vec3(.010,.0105,.012)*step(max(abs(f.x),abs(f.y)),.3+.1*n2)*step(.45,n)*exp(-fw*.5)*(.4+n);c+=mix(vec3(1.,.6,.28),vec3(.8,.9,1.),step(.95,n))*step(.86,n)*exp(-dot(f,f)*150./(1.+fw*.6))*1.1*room*dens;
   float haze=1.-exp(-d/900.);gl_FragColor=vec4(mix(c,vec3(.035,.037,.06),haze),1.);}`}),dome=new T.Mesh(new T.SphereGeometry(840,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{noise:G.U.noise},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;uniform sampler2D noise;void main(){vec3 d=normalize(p);float h=max(0.,d.y),e=.5+.5*dot(normalize(d.xz+1e-5),vec2(.35,-.94));vec3 c=mix(vec3(.035,.037,.06),vec3(.006,.010,.025),smoothstep(0.,.35,h));c+=vec3(1.,.36,.09)*.6*exp(-h*17.)*pow(e,4.)+vec3(.06,.09,.2)*exp(-h*6.)*e;float cl=texture2D(noise,d.xz/(d.y+.12)*.09).r;c+=vec3(.42,.17,.11)*smoothstep(.5,.8,cl)*exp(-h*6.)*e*.3*smoothstep(.02,.1,h);gl_FragColor=vec4(c,1.);}`}));
 {const g=new T.Mesh(new T.PlaneGeometry(1700,1700).rotateX(-Math.PI/2),night);g.position.y=-.16;hall.add(M.hall,g,dome);dome.renderOrder=-9}
 sc.add(hall);world.visible=false;

 // The hand. It hangs from the camera, so it is put in place at the last moment. --
 const hand=new T.Group(),lagged=new T.Group();lagged.add(M.hand);hand.add(lagged);sc.add(hand);
 const sun=new T.DirectionalLight(0xffffff,0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-.26,right:.26,top:.26,bottom:-.26,near:.2,far:2});sun.shadow.bias=-.0006;sun.shadow.normalBias=.0006;sun.shadow.radius=2.2;
 const wrist=new T.SpotLight(0xffb070,.05,.8,1.1,1,2);wrist.position.set(-.13,.1,.09);wrist.target.position.set(.01,-.03,0);M.hand.add(wrist,wrist.target);sc.add(sun,sun.target);
 const paper=tag(),cardM=new T.MeshStandardMaterial({map:paper.map,roughness:.9,side:T.DoubleSide});cardM.emissive.set(0xffffff);cardM.emissiveMap=paper.map;cardM.emissiveIntensity=.1;dress(cardM,{bump:.15,scale:9,key:'neartag'});
 const slip=new T.Group(),card=new T.Mesh(new T.BoxGeometry(.108,.072,.0008),[surface('card'),surface('card'),surface('card'),surface('card'),cardM,surface('card')]);card.position.y=-.068;card.castShadow=card.receiveShadow=true;const string=new T.Mesh(new T.CylinderGeometry(.0006,.0006,.04,6),surface('card'));string.position.y=-.018;slip.add(card,string);slip.position.set(0,-.028,.0085);M.hand.add(slip);
 const pose={x:.02,y:.2,d:.52,rx:.12,ry:-.38,rz:0},want={...pose},sway={x:0,y:0,vx:0,vy:0,tx:0,tv:0},last=new Q(),dq=new Q(),euler=new T.Euler(),lit={sun:0,inside:1},handAt=new V(),handQ=new Q();
 const rest={hero:{x:.07,y:.2,d:.52,rx:.1,ry:-.42,rz:0},work:{x:-.6,y:.3,d:.74,rx:.3,ry:.16,rz:1.28},near:{x:-.68,y:.34,d:.78,rx:.34,ry:.16,rz:1.3},away:{x:-1.7,y:.3,d:.8,rx:.3,ry:.2,rz:1.3},show:{x:-.4,y:.24,d:.5,rx:.24,ry:.1,rz:1.2}};
 const phone={hero:{x:-.08,y:.14,d:.98},work:{x:-.4,y:.5,d:1.22},near:{x:-.46,y:.52,d:1.3},away:{x:-2.2,y:.5,d:1.4},show:{x:-.1,y:.36,d:.95}};
 const hold=name=>Object.assign(want,rest[name],eye.cam.aspect<.9?phone[name]:{});
 const place3=new T.Matrix4(),hq=new Q();
 sc.onBeforeRender=(r,s,cam)=>{if(cam!==eye.cam)return;const p=cam.projectionMatrix.elements,d=pose.d;handAt.set((pose.x+p[8])*d/p[0],(pose.y+p[9])*d/p[5],-d).applyMatrix4(cam.matrixWorld);hq.setFromEuler(euler.set(pose.rx+sway.y,pose.ry+sway.x,pose.rz));handQ.copy(cam.quaternion).multiply(hq);
  hand.position.copy(handAt);hand.quaternion.copy(handQ);hand.updateMatrixWorld(true);const dir=lit.inside>.5?tmp.set(.45,.8,.55):tmp.copy(G.sunW);sun.position.copy(handAt).add(dir.normalize());sun.target.position.copy(handAt);sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
  mirror.earthDir.value.copy(handAt).multiplyScalar(-1).normalize();const far=handAt.length();mirror.earthCos.value=Math.sqrt(Math.max(0,1-R*R/(far*far)));mirror.sunW.value.copy(G.sunW)};
 const tmp=new V(),tmp2=new V(),tmp3=new V();

 // What stands on the Earth -----------------------------------------------------
 const things=new T.Group();ground.add(things);
 const works=stand(M.thing('works'),on(N.maker),.0225),clockRing=dial(21);stand(clockRing,on(N.maker),.66,0,.022);const amber=spark([1,.5,.12],.75);amber.position.copy(on(N.maker,1.012));
 const shop=M.thing('shop'),shopRing=dial(8,[1,.78,.5]),shopSpark=spark([1,.74,.46],.5),marks=placeMarks(N.places.map(p=>toVec(p)));
 const shelf=M.thing('shelf'),box=M.thing('box'),van=M.thing('van'),plane=M.thing('plane'),plane2=M.thing('plane'),crate=M.thing('box');
 const pinSpark=spark([1,.1,.03],.95),pinRing=dial(1,[1,.16,.05]);pinRing.u.level.value=1;
 const lineOld=route({color:[1,.5,.16],width:1.3,lift:.02}),lineNew=route({color:[1,.86,.68],width:1.5,lift:.02}),lineRoad=route({color:[1,.8,.55],width:2,lift:0}),file=route({color:[.95,.97,1],width:1.1}),proof=route({color:[1,.72,.4],width:1.4});
 const lights={red:spark([1,.05,.03],.16),green:spark([.1,1,.25],.16),red2:spark([1,.05,.03],.16),green2:spark([.1,1,.25],.16),head:spark([1,.93,.8],.2)};
 things.add(works,clockRing,amber,shop,shopRing,shopSpark,marks.dots,marks.rings,shelf,box,van,plane,plane2,crate,pinSpark,pinRing,lineOld,lineNew,lineRoad,...Object.values(lights));world.add(file,proof);
 const wire=new T.LineSegments(new T.EdgesGeometry(M.partG,28),new T.LineBasicMaterial({color:new T.Color(1.6,1.7,1.9),transparent:true,blending:T.AdditiveBlending,depthWrite:false})),metal=new T.Mesh(M.partG,M.part.material);wire.frustumCulled=false;wire.renderOrder=9;world.add(wire,metal);
 // The number that rides home.
 const numT=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='700 104px Plex,monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText('42.011',256,68);const t=new T.CanvasTexture(c);t.anisotropy=8;return t})(),number=new T.Mesh(new T.PlaneGeometry(1,.25),new T.MeshBasicMaterial({map:numT,color:new T.Color(1.9,1.35,.8),transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));number.renderOrder=10;world.add(number);
 const homes=lives.map(l=>{const s=M.place(l.id);const v=on(l.at);stand(s.root,v);things.add(s.root);const h=spark([1,.5,.17],.7);h.position.copy(on(l.at,1.014));things.add(h);return {...l,s,h,v,glow:0}});
 // The ice, and the machine that has to be there first.
 const poleAt=[-89.99,0],ice=M.place('pole');stand(ice.root,on(poleAt));things.add(ice.root);const iceSpark=spark([1,.1,.03],.8);iceSpark.position.copy(on(poleAt,1.014));things.add(iceSpark);
 const curtain=aurora(G.U.noise.value);things.add(curtain);stand(curtain,on(poleAt),1);curtain.position.setLength(R*.999);
 const mill=new T.Group(),millLamp=new T.Mesh(M.geo.mill_beacon,new T.MeshBasicMaterial({color:0xffffff}));millLamp.position.copy(M.beaconAt);mill.add(M.thing('mill'),millLamp);const millRing=dial(8,[1,.8,.55]);world.add(mill,millRing);
 const spill=pool(),spill2=pool();things.add(spill,spill2);
 for(const o of [shop,shopRing,shopSpark,shelf,box,van,plane,plane2,crate,wire,metal,number,mill,millRing,file,proof,lineOld,lineNew,lineRoad,...Object.values(lights)])o.visible=false;
 const pins={},pinSet=kind=>pins[kind]??=(()=>{const s=M.place(kind==='ice'?'pole':kind);s.root.visible=false;things.add(s.root);return s})();for(const k of ['clinic'])pinSet(k);

 // Where we are looking from ----------------------------------------------------
 const shots={hall:shotOf([0,1.55,1.1],[0,2.7,-9],38,{near:.05,far:900}),orbit:shotOf([0,9,24.5],[0,8.2,0],35,{near:.05,far:900}),globe:shotOf([0,7.6,24.6],[0,5.5,0],35,{near:.05,far:900,tall:.5}),pair:shotOf([0,9.4,26.5],[0,5.6,0],35,{near:.05,far:900,tall:.9,shift:[.115,.05]}),mid:over(38,8.6,38,35,.9,{shift:[.09,.03]}),close:over(44,2.8,66,35,.5,{tall:.72,shift:[.07,.02]}),road:over(44,2.5,62,35,.36,{tall:.9,shift:[.05,.02]}),dive:over(82,1.62,75,34,.1,{tall:.85}),field:over(82,1.4,76,34,.06,{tall:.85}),ice:over(82,1.7,75,36,.06,{tall:.85})};
 const st={phase:'rise',t:0,q:facing([44,16],38),sun:new V(),c:[44,16],vc:[0,0],free:false,tw:0,tv:0,h:0,v:0,n:1,shown:1,pin:null,opened:new Set(),open:null,spared:false,seen:0,stamped:false,auto:false,holding:0,beat:{},film:0};
 const from={q:new Q(),s:new V()},to={q:new Q(),s:new V()};let k=1,dur=1;const live=new Q();
 // Move the Earth, the sun and the camera together. sun is a direction in the world.
 function view({at,el,shot,sun:s,keep,day},secs=2.4){if(ctx.still)secs=0;from.q.copy(st.q);from.s.copy(st.sun);to.q.copy(at?facing(at,el):st.q);to.s.copy(s?tmp.set(...s).normalize().applyQuaternion(tmpQ.copy(to.q).invert()):st.sun);if(keep)to.s.copy(st.sun);if(day)to.s.copy(day);k=secs>0?0:1;dur=secs||1;if(k===1){st.q.copy(to.q);st.sun.copy(to.s)}st.free=false;if(at)st.c=[...at];st.el=el??st.el;eye.go(shot,secs)}
 const tmpQ=new Q(),dawn=[.55,.35,-.75];
 const setEarth=()=>{ground.quaternion.copy(st.q);if(st.tw)ground.quaternion.premultiply(tmpQ.setFromAxisAngle(Up,st.tw));ground.updateMatrixWorld(true)};
 const wpos=(v,out)=>out.copy(v).applyMatrix4(ground.matrixWorld);
 const phase=(p)=>{st.phase=p;st.t=0;st.beat={};st.holding=0};
 const once=(id,at=0)=>{if(st.t<at||st.beat[id])return false;st.beat[id]=1;return true};

 // Sound ------------------------------------------------------------------------
 const snd={};function noise(){const s=ctx.sound;snd.wind=s.hiss({gain:.0,freq:240,q:.5,type:'lowpass'});snd.high=s.hiss({gain:0,freq:900,q:1.4});snd.hum=s.loop('plantL',{gain:0});snd.plane=s.note({freq:88,gain:0,partials:[[1,.6],[1.503,.34],[2.01,.2],[3.02,.09]],type:'triangle'});snd.road=s.hiss({gain:0,freq:320,q:.8})}
 const rise2=()=>{ctx.sound.hit([[392,1.1,.6],[784,.5,.12]],{gain:.12,snap:0});ctx.sound.hit([[587,1.5,.6],[1174,.6,.1]],{gain:.12,snap:0,delay:.22})};
 const tock=(g=.05)=>ctx.sound.hit([[1150,.035,.5],[620,.05,.6]],{gain:g,snap:.25});

 // The story --------------------------------------------------------------------
 const kindOf=([la,lo])=>la<-62?'ice':G.water(la,lo)?'ship':G.lamps(la,lo)>.24?'clinic':G.height(la,lo)>.2||la<0&&G.lamps(la,lo)<.1?'camp':G.lamps(la,lo)>.12?'plant':'farm';
 const pushed=(a,ll,least)=>{const v=toVec(ll),w=a.angleTo(v);if(w>=least)return v;const side=w>1e-4?v:tmp3.copy(a).addScaledVector(new V().crossVectors(Up,a).normalize(),-.1).normalize();return new V().crossVectors(a,side).normalize().multiplyScalar(1).cross(a).normalize().multiplyScalar(Math.sin(least)).addScaledVector(a,Math.cos(least)).normalize()};
 const days=h=>Math.max(1,Math.round(h/24)),lasts=h=>h<36?Math.round(h)+' hours':days(h)+' days',oldDays=()=>days(st.old.old.total);
 function drop(ll){
  const kind=kindOf(ll);if(kind==='ice'){goIce();return}
  if(st.pin)st.pin.s.root.visible=false;const s=pinSet(kind);s.reset();s.root.visible=true;const v=toVec(ll);if(kind==='ship'){s.root.children[0].visible=s.m.car.visible=false} // out at sea there is no quay
  stand(s.root,v);st.pin={ll,kind,s,v,born:0,ship:kind==='ship'};
  stand(pinRing,v,1.3,0,.02);G.U.clear.value[0].set(v.x,v.y,v.z,.05);st.old=N.race(ll,1,{kind});
  // The shelf stands beside the machine, on the side away from the words.
  const e=new V().crossVectors(Up,v).normalize(),so=new V().crossVectors(e,v);const sv=v.clone().multiplyScalar(R).addScaledVector(e,.56).addScaledVector(so,.1).normalize();stand(shelf,sv,.155,-.38);shelf.visible=true;box.visible=false;st.shelfAt=sv;st.spared=false;st.gap=1;
  st.h=0;st.v=0;setMode(1);
  ctx.sound.thud({gain:.22});phase('shelf');view({at:ll,el:44,shot:shots.close,sun:st.sunClose||[.62,.1,-.76]},2.6);hold('near');ctx.say(situations[kind],'')
 }
 // Which place would make it, and what the last leg looks like.
 function setMode(n){st.n=n;const p=st.pin,r=st.now=N.race(p.ll,n,{kind:p.kind});st.shopV=pushed(p.v,r.file.at,.072);if(n===1){const m=toVec(N.maker);if(m.angleTo(st.shopV)<.115)st.shopV=pushed(m,r.file.at,.115)}
  stand(shop,st.shopV,.021,-.25);stand(shopRing,st.shopV,.36,0,.022);shopSpark.position.copy(st.shopV).multiplyScalar(R*1.015);lineNew.between(st.shopV,p.v);lineRoad.between(st.shopV,p.v);lineOld.between(toVec(N.maker),p.v)}
 const pairView=()=>{const a=toVec(N.maker),b=st.pin.v,w=a.angleTo(b)/rad;let m=between(a,b,w>95?.57:.5).normalize();const c=toLatLon(m);c[0]=clamp(c[0],-30,52);return {at:c,el:w>95?30:34,shot:w>62?shots.pair:shots.mid,keep:true}};
 function startRace(){if(st.phase!=='shelf')return;phase('race');st.h=0;st.v=0;view(pairView(),2.8);hold('work');ctx.say(`Ordinary way: ${days(st.old.old.wait)} days to make it, ${days(st.old.old.leg)} to ${st.pin.ship?'bring':'fly'} it.`,'Drag to turn the Earth. Each turn is a day.');ctx.sound.hit([[260,.12,.5]],{gain:.08})}
 function spare(yes){if(st.phase!=='shelf')return;if(!yes)return startRace();if(st.spared)return;st.spared=true;st.t2=0;box.visible=true;ctx.sound.play('thump2',{gain:.22,rate:1.2});ctx.say("Then buy that one. You don't need us.",'')}
 function startGrow(){phase('grow');view({...pairView(),keep:false,sun:[.8,.16,-.58]},3);ctx.say('Imagined places. None of them exists yet.','Hold the Earth to add more.')}
 function finishGrow(){if(st.phase!=='grow')return;st.n=Math.max(st.n,Math.round(st.shown));setMode(Math.round(st.n));phase('again');st.h=0;const r=st.now.file,road=r.by==='road';{const el=44,mid=toLatLon(between(st.pin.v,st.shopV,.5));tmp.set(.66,.13,-.74).normalize().applyQuaternion(tmpQ.copy(facing(mid,el)).invert()).applyAxisAngle(Up,r.total*15*rad);const day=tmp.clone();view({at:mid,el,shot:road?shots.road:r.km<3000?shots.mid:shots.pair,day},2.6)};hold('near');st.pin.s.on=0;ctx.say(road?(st.n>=100?'A hundred: most towns get it the same day.':'Close enough to drive. Hours, not weeks.'):'Still a flight from here. This map is not finished.','')}
 function sendProof(){phase('proof');hold('near');ctx.say('The file goes out. The proof comes back.','')}
 function goFree(first){phase('free');st.seen=st.opened.size;view({at:[clamp(st.c[0],-18,30),st.c[1]],el:26,shot:shots.globe,keep:!first,sun:first?[-.72,.22,-.55]:null},3);hold('near');st.free=true;ctx.say(st.opened.size?'':'Now give everyone a shop nearby.','Press a lit window. Drag to find more.')}
 function open(i){if(!'free open'.includes(st.phase)||homes[i]===st.open)return;const h=homes[i];if(st.open)st.open.s.on=0;st.open=h;h.s.reset();phase('open');st.opened.add(h.id);G.U.clear.value[1].set(...toVec(h.at).toArray(),.07);view({at:h.at,el:82,shot:'farm ship camp'.includes(h.id)?shots.field:shots.dive,sun:h.sun},2.6);hold('away');ctx.say('','');ctx.sound.hit([[520,.3,.4]],{gain:.05,snap:0})}
 function shut(){if(!st.open)return;st.open.s.on=0;st.open=null;goFree()}
 function goIce(){if(st.open){st.open.s.on=0;st.open=null}phase('ice');st.free=false;ice.reset();st.placed=0;mill.visible=true;st.mill=null;millRing.visible=false;view({at:poleAt,el:82,shot:shots.ice,sun:[.5,-.42,-.76]},3.2);hold('away');ctx.say('Now the place nobody can reach.','');st.ice=0}
 function setMill(){if(st.phase!=='ice'||st.placed)return;st.placed=1;st.t2=0;ctx.sound.thud({gain:.3});ctx.sound.play('thump1',{gain:.2});ctx.hint('')}
 const end=()=>{if(!st.done||!ctx.film){st.done=1;ctx.done()}};

 // Hands ------------------------------------------------------------------------
 const sphere=new T.Sphere(new V(),R),hitAt=p=>{const h=p.ray.ray.intersectSphere(sphere,tmp);return h?ground.worldToLocal(h.clone()):null};
 const onShelf=p=>{if(!shelf.visible)return false;wpos(tmp2.copy(st.shelfAt).multiplyScalar(R*1.017),tmp3).project(eye.cam);return Math.hypot((tmp3.x-p.x)*eye.cam.aspect,tmp3.y-p.y)<.27};
 const nearWindow=p=>{let b=-1,m=.075;homes.forEach((h,i)=>{wpos(tmp2.copy(h.v).multiplyScalar(1.012),tmp3);if(tmp3.clone().normalize().dot(tmp.copy(eye.cam.position).sub(tmp3).normalize())<.05)return;tmp3.project(eye.cam);const d=Math.hypot((tmp3.x-p.x)*eye.cam.aspect,tmp3.y-p.y);if(d<m){m=d;b=i}});return b};
 function press(p){
  if(st.phase==='rise'){st.skip=true;return}
  if(st.phase==='place'){const h=hitAt(p);if(h)drop(toLatLon(h));return}
  if(st.phase==='shelf'){if(onShelf(p))spare(true);else if(!st.spared)startRace();return}
  if(st.phase==='free'){const i=nearWindow(p);if(i>=0)return open(i);const h=hitAt(p);if(h){const l=toLatLon(h);if(l[0]<-62)goIce();else drop(l)}return}
  if(st.phase==='open')return shut();
  if(st.phase==='ice'&&st.ice){if(ice.on&&st.t3>1.5){st.c=[...homes[0].at];goFree(true)}else setMill()}
 }
 function grab(p){
  const held={sx:p.px,sy:p.py,on:true};st.held=held;st.holding=0;st.moved=0;
  if(st.phase==='ice'&&st.ice&&!st.placed){st.drag=true}
  return {move(q){st.moved+=Math.abs(q.dx)+Math.abs(q.dy);const w=innerWidth,dx=q.dx/w,dy=q.dy/innerHeight;
    if(st.drag){const h=q.ray.ray.intersectSphere(sphere,tmp);if(h)st.mill=h.clone();return}
    if(st.phase==='place'||st.phase==='free'){st.free=true;st.vc[1]=-dx*140*Math.min(1,innerWidth/900+.3);st.vc[0]=dy*70;st.c[1]+=st.vc[1];st.c[0]=clamp(st.c[0]+st.vc[0],-62,70);st.vc[1]*=22;st.vc[0]*=22;sway.vx+=dx*2;return}
    if(st.phase==='shelf'&&st.moved>16&&!st.spared)startRace();
    if(st.phase==='race'||st.phase==='shelf'){st.v=clamp(st.v+Math.max(0,dx)*150,0,95);st.tv+=dx*5;sway.vx+=dx*3;return}
    if(st.phase==='open'&&st.moved>90){shut();return}
    st.tv+=dx*4},
   up(q){st.held=null;if(st.drag){st.drag=false;if(st.moved<8||st.mill&&st.mill.distanceTo(millSpot())<.5)setMill();return}if(q.tap&&st.phase!=='grow')press(q);if(st.phase==='grow'&&st.shown>=9.5)finishGrow()}}
 }
 const millSpot=()=>wpos(tmp2.copy(on(poleAt)).add(tmp3.set(0,0,0)),new V()).add(new V(.13,0,.27));
 const hover=p=>{if(st.phase==='place')return hitAt(p)?'crosshair':'grab';if(st.phase==='shelf')return onShelf(p)?'pointer':'grab';if(st.phase==='free')return nearWindow(p)>=0?'pointer':'grab';return st.phase==='grow'?'pointer':'grab'};

 // One frame --------------------------------------------------------------------
 let shownOld='',lastDay=-1,lastPlace=1,flown=0;
 function update(dt,time){
  st.t+=dt;const idle=ctx.idle(),auto=st.auto=idle>14||ctx.film,P=st.phase,t=st.t;if(ctx.film)st.film+=dt;res.value.set(ctx.rend.domElement.width,ctx.rend.domElement.height);
  const day0=st.h;
  // Up through the roof, then through the cloud, and out.
  if(P==='rise'){
   if(st.skip||ctx.still){leaveHall();eye.cut(shots.orbit);st.skip=false;arrive();}
   else{const y=t<1.5?0:Math.pow((t-1.5)/3.7,2.6)*118,pull=ease(t,.55,2.1);M.leafL.position.x=-1.78*pull;M.leafR.position.x=1.78*pull;M.hallU.open.value=pull;
    if(once('slide',.5)){ctx.sound.play('rail',{gain:.2,rate:.7});ctx.sound.play('motor',{gain:.1,rate:.8})}if(once('stop',2.1))ctx.sound.play('thump3',{gain:.16});if(once('say',2.7))ctx.say('Now say shops like this stood all over the world.');
    if(t<5.35){const tip=ease(y,3,34),e=shots.hall;eye.now.eye.set(0,1.55+y,1.1+y*.05);e.eye.set(0,1.55+y,1.1+y*.05);e.at.set(0,1.55+y+lerp(1.2,-4.6,tip)+.6*Math.sin(Math.min(1,t/1.5)*1.57)*(1-tip),-9)}
    else if(once('out')){leaveHall();st.sun.copy(tmp.set(...dawn).normalize().applyQuaternion(tmpQ.copy(st.q).invert()));eye.cut(shotOf([0,10.5,2.6],[0,9.55,-2.4],38,{near:.05,far:900}));eye.go(shots.orbit,5.2)}
    if(t>8.6){arrive()}}
  }
  if(P==='place'){
   if(once('down',ctx.still?0:1.8)&&!st.held){const c=[...st.c];view({at:c,el:34,shot:shots.globe,keep:true},ctx.still?0:3);st.free=false;hold('work')}
   if(idle>8&&once('hint',4))ctx.hint('Press anywhere on the Earth.');if(auto&&t>(ctx.film?3.6:3))drop([45.54,9.93]);
  }
  if(st.pin)st.pin.born+=dt;if(P==='shelf'){
   if(once('ask',2.9))ctx.say('Is there a spare on a shelf nearby?','Press the shelf if there is. Turn the Earth if not.');
   if(st.spared){st.t2+=dt;const d=ease(st.t2,.7,2.3);if(st.t2>.7)box.visible=st.t2<.9;van.visible=st.t2>.7&&st.t2<4.6;between(st.shelfAt,st.pin.v,d*.62,tmp).normalize();heading(van,tmp.clone().multiplyScalar(R*1.0006),st.pin.v.clone().multiplyScalar(R),tmp.clone(),.021);if(st.t2>2.3&&!st.pin.s.on){st.pin.s.on=1;rise2()}
    if(st.t2>(ctx.film?4.4:5.4)){st.spared=false;st.pin.s.on=0;box.visible=van.visible=false;st.t=3;st.beat.ask=st.beat.asked=1;ctx.say('Now say the shelf is empty.','Drag to turn the Earth and let time pass.')}}
   else if(auto&&!st.beat.asked&&t>(ctx.film?5:6))spare(true);else if(auto&&st.beat.asked&&t>(ctx.film?5.2:5))startRace();
   if(idle>8&&once('hint2',9))ctx.hint('Press the shelf, or drag the Earth.')}
  // The race. An hour is an hour for the sun, the maker's ring and the part.
  if(P==='race'){const o=st.old.old,f=st.now.file;
   if(auto&&t>2.6){const w=(st.h<o.wait*.02+f.total?26:st.h<o.wait-60?70:30)*(ctx.film?1.5:1);st.v=damp(st.v,w,1.6,dt)}else if(!st.held)st.v*=Math.exp(-dt*.55);
   if(t>1.5||ctx.still)st.h=Math.min(o.total===Infinity?o.wait+240:o.total+2,st.h+st.v*dt);
   if(st.h>=f.total&&!st.pin.s.on){st.pin.s.on=1;rise2();ctx.say(`One factory: ${oldDays()} days becomes ${f.total<36?lasts(f.total):days(f.total)}.`,'Keep turning. The other one is still being made.')}
   if(st.h>=o.wait&&once('late'))ctx.say('The plane was never the slow part.','');
   if(st.h>=o.total&&once('both')){ctx.sound.thud({gain:.12});st.over=0}if(st.beat.both){st.over+=dt;if(st.over>(ctx.film?1.1:1.9))startGrow()}
   if(idle>8&&once('hint3',9))ctx.hint('Drag to the right. The sun goes round once a day.')}
  if(P==='grow'){const go=st.held&&st.moved<14||auto&&t>1.6||st.adding>0;if(go){st.holding+=dt;if(st.holding>.3||auto||st.adding>0){st.shown=Math.min(100,Math.max(1,st.shown)*Math.exp(dt*(ctx.film?1.6:auto?1.15:1.0)));if(st.adding>0){st.adding-=dt;}}}
   const n=Math.floor(st.shown+.001);if(n!==lastPlace){for(let i=lastPlace;i<Math.min(n,lastPlace+3);i++)ctx.sound.hit([[820+((i*37)%11)*44,.09,.5]],{gain:.05,snap:.15,pan:((i*29)%17)/9-.95,delay:(i-lastPlace)*.02});lastPlace=n;setMode(n)}
   if(idle>8&&once('hint4',6))ctx.hint('Press and hold. Up to a hundred places.');if(st.shown>=99.9&&once('full')){st.shown=100;setMode(100);finishGrow()}}
  if(P==='again'){const f=st.now.file;if(t>2.4||ctx.still)st.h=Math.min(f.total,st.h+dt*(f.total<30?ctx.film?3.4:2.6:26));if(st.h>=f.total&&!st.pin.s.on){st.pin.s.on=1;rise2();st.t2=0}if(st.pin.s.on){st.t2+=dt;if(st.t2>(ctx.film?1.5:2.4))sendProof()}}
  if(P==='proof'){if(once('home',2.35)){hold('show');ctx.sound.hit([[170,.12,.8],[90,.16,1]],{gain:.3,snap:.6});ctx.say('42.011 mm. Measured before it left.','');if(!st.stamped){st.stamped=true;ctx.stamp('Same file, made near, proof sent back.')}}
   if(t>4.2&&!ctx.film&&!st.done)end();if(t>(ctx.film?4.9:6))goFree(true)}
  if(P==='free'){if(idle>8&&once('hint5',6))ctx.hint('Each lit window is an imagined day in a real kind of place.');const left=homes.map((h,i)=>i).filter(i=>!st.opened.has(homes[i].id));if(auto&&t>(ctx.film?2.6:4)){if(st.opened.size<(ctx.film?3:8)&&left.length)open(ctx.film?[0,3,7][st.opened.size]:left[0]);else goIce()}else if(st.opened.size>=3&&once('call',4))ctx.hint('One light is still red, at the far south.')}
  if(P==='open'){if(once('wake',1.7)){st.open.s.on=1;ctx.say(st.open.line,ctx.film?'':ctx.small?'Press to go back.':'Press to go back. Arrow keys: the next one.');rise2()}if(ctx.film&&t>5.6){const n=[0,3,7][st.opened.size];n==null?goIce():open(n)}else if(auto&&!ctx.film&&t>9)shut()}
  if(P==='ice')iceStep(dt,time,auto,idle);

  // Turn the Earth.
  if(k<1){k=Math.min(1,k+dt/dur);const e=swell(k);st.q.slerpQuaternions(from.q,to.q,e);tmp.copy(from.s).lerp(to.s,e);if(tmp.lengthSq()<.02)tmp.x+=.2;st.sun.copy(tmp.normalize())}
  else if((P==='place'||P==='free')&&(st.free||st.vc[0]||st.vc[1])){if(!st.held){st.c[0]=clamp(st.c[0]+st.vc[0]*dt,-62,70);st.c[1]+=st.vc[1]*dt;const f=Math.exp(-dt*1.9);st.vc[0]*=f;st.vc[1]*=f;if(P==='free'&&idle>4&&!ctx.still)st.c[1]-=dt*1.2}st.q.copy(facing(st.c,st.el??34))}
  st.tv+=-st.tw*60*dt;st.tv*=Math.exp(-dt*9);st.tw=clamp(st.tw+st.tv*dt,-.12,.12);setEarth();
  // Hours move the sun westwards round the Earth's own axis.
  const dh=(P==='race'||P==='again')?st.h-day0:0;if(dh)st.sun.applyAxisAngle(Up,-dh*15*rad);const speed=dt?dh/dt:0;G.U.wideDay.value=damp(G.U.wideDay.value,clamp(speed/60*.42,0,.7),8,dt);G.U.lights.value=1-.35*G.U.wideDay.value;
  st.d=P==='shelf'&&!st.spared?0:st.d;

  // Things on the ground.
  const racing=P==='race',old=st.old?.old,f=st.now?.file,again=P==='again',pinOn=st.pin&&!'place rise open ice'.includes(P);
  const showOld=racing||P==='grow'&&t<2;amber.u.level.value=damp(amber.u.level.value,racing?1.1+.25*Math.sin(time*2.2):'place shelf grow'.includes(P)?.5:.0,3,dt);clockRing.u.level.value=damp(clockRing.u.level.value,racing?1:P==='grow'?.35:0,3,dt);if(racing)clockRing.u.done.value=Math.min(21,st.h/old.wait*21);clockRing.visible=clockRing.u.level.value>.01;clockRing.u.shade.value=shopRing.u.shade.value=.4;works.visible=!'open ice rise'.includes(P);
  const ot=racing&&old.leg<1e8?clamp((st.h-old.wait)/old.leg,0,1):0;fly(plane,lights.red,lights.green,toVec(N.maker),st.pin?.v,ot,racing&&ot>0&&ot<1,time);lineOld.u.head.value=0;lineOld.show(0,showOld?(racing?ot:1):0,showOld?.5*(P==='grow'?1-t/2:1):0);
  const made=f?clamp(st.h/f.make,0,1):0,ft=f&&(racing||again)&&f.leg<1e8?clamp((st.h-f.make)/f.leg,0,1):0,byRoad=f?.by==='road',active=racing||again;
  shop.visible=shopSpark.visible=pinOn&&P!=='shelf'&&!'free'.includes(P)&&(!racing||t>1.3||ctx.still);shopSpark.u.level.value=damp(shopSpark.u.level.value,active&&made>0&&made<1?1.5+.5*Math.sin(time*10):.8,6,dt);shopRing.visible=shop.visible&&active;shopRing.u.done.value=made*8;shopRing.u.level.value=ft>0?.4:1;
  if(st.pin){fly(plane2,lights.red2,lights.green2,st.shopV,st.pin.v,ft,active&&!byRoad&&ft>0&&ft<1,time);lineNew.show(0,active&&!byRoad?ft:P==='grow'&&!byRoad?1:0,P==='grow'?.55:.9);lineRoad.show(0,active&&byRoad?ft:P==='grow'&&byRoad?1:0,1);
   if(P!=='shelf'){van.visible=active&&byRoad&&ft>0&&ft<1;if(van.visible){between(st.shopV,st.pin.v,ft*.86,tmp).normalize();heading(van,tmp.clone().multiplyScalar(R*1.0006),st.pin.v.clone().multiplyScalar(R),tmp.clone(),.021)}}
   lights.head.visible=van.visible;if(van.visible){lights.head.position.copy(van.position).addScaledVector(tmp2.copy(st.pin.v).multiplyScalar(R).sub(van.position).normalize(),.07).setLength(R*1.0035);lights.head.u.level.value=1.2}}
  shelf.visible=P==='shelf'||st.gap>.01&&racing;st.gap=damp(st.gap??0,P==='shelf'?1:0,P==='shelf'?9:3,dt);if(shelf.visible)shelf.scale.setScalar(.155*Math.max(.001,st.gap*ease(P==='shelf'?t:9,1.6,2.3)));if(box.visible&&st.shelfAt){shelf.updateMatrixWorld();box.position.set(.3,.852+.25*Math.max(0,1-st.t2*5)*Math.max(0,1-st.t2*5),0).applyMatrix4(shelf.matrix);box.quaternion.copy(shelf.quaternion);box.scale.setScalar(.155)}
  marks.u.count.value=damp(marks.u.count.value,'grow again proof'.includes(P)?st.shown:P==='free'||P==='open'?st.shown:0,P==='grow'?14:3,dt);marks.u.pick.value=f&&P==='grow'?f.i:-1;marks.u.clock.value=time;marks.u.rim.value=damp(marks.u.rim.value,P==='free'?.3:1,2,dt);marks.u.work.value=1;marks.u.level.value=damp(marks.u.level.value,P==='open'||P==='ice'?0:P==='free'?.4:1,3,dt);marks.dots.visible=marks.rings.visible=marks.u.level.value>.01&&marks.u.count.value>.01;
  if(st.pin){const s=st.pin.s,b=st.pin.born;s.root.visible=pinOn;const fall=ctx.still?1:clamp(b/.42,0,1),squash=b<.42?0:Math.exp(-(b-.42)*7)*Math.sin((b-.42)*26)*.12;s.root.scale.set(S0*(1+squash*.6),S0*(1-squash),S0*(1+squash*.6));s.root.position.copy(st.pin.v).multiplyScalar(R*1.0004+(1-fall*fall)*1.6);s.beat=1;const alive=s.on;pinSpark.position.setFromMatrixPosition(s.m.beacon.matrixWorld);ground.worldToLocal(pinSpark.position);pinSpark.visible=pinRing.visible=pinOn;pinSpark.u.color.value.set(1,alive?.86:.1,alive?.62:.03);const beat=Math.pow(.5+.5*Math.sin(time*3.3),3);pinSpark.u.level.value=damp(pinSpark.u.level.value,(alive?.3:.12+.6*beat)*(eye.cam.position.length()>16?2.2:.7),12,dt);pinRing.u.pulse.value=alive?-1:ctx.still?.42:(time*3.3/6.2832+.75)%1;if(P!=='shelf')b||0}
  homes.forEach((h,i)=>{const o=st.open===h;h.glow=damp(h.glow,P==='free'?1:0,o?6:2,dt);h.h.u.level.value=h.glow*(.5+.1*Math.sin(time*1.7+i*2));h.h.visible=h.glow>.01;h.s.root.visible=P==='free'||o||h.glow>.02;h.s.lit=damp(h.s.lit,o?.16:.9,o?4:2,dt);h.s.root.scale.setScalar(S0*(o?1:Math.max(.02,h.glow*1.35)));if(o||h.s.root.visible)h.s.run(dt,time)});
  if(st.pin?.s.root.visible)st.pin.s.run(dt,time);iceSpark.u.level.value=damp(iceSpark.u.level.value,P==='free'?.4+1.4*Math.pow(.5+.5*Math.sin(time*3.3),3):0,8,dt);iceSpark.visible=iceSpark.u.level.value>.01;ice.root.visible=P==='ice'||P==='free';if(ice.root.visible)ice.run(dt,time);
  {const o=st.open?.s||(P==='ice'?ice:null);if(o){stand(spill2,o.root.position,.85,0,-.002);spill2.u.color.value.set(...(P==='ice'?[.8,.75,.7]:[1,.62,.3]))}spill2.u.level.value=damp(spill2.u.level.value,o?.16+.16*o.on:0,3,dt);if(st.pin)stand(spill,st.pin.v,.8,0,-.002);spill.u.level.value=damp(spill.u.level.value,pinOn?.08+.14*st.pin.s.on:0,3,dt);spill.visible=spill.u.level.value>.004;spill2.visible=spill2.u.level.value>.004}
  curtain.u.clock.value=time;curtain.u.level.value=damp(curtain.u.level.value,P==='ice'?1-(st.summer||0):0,1.2,dt);curtain.visible=curtain.u.level.value>.01;if(P!=='ice'){mill.visible=millRing.visible=false}
  {const near=clamp((eye.cam.position.length()-R-1)/7,0,1),z=lerp(.2,1,near);for(const [o,w] of [[pinSpark,.95],[shopSpark,.5],[amber,.75],[lights.head,.24]])o.u.size.value=w*z;marks.u.size.value=lerp(.7,1,near)}
  // Sun on each small thing, from where it stands.
  sunOn(M.plain.u,things.position,P==='ice'?ice.root:st.open?st.open.s.root:st.pin?st.pin.s.root:works);if(st.pin)sunOn(st.pin.s.u,null,st.pin.s.root);if(ice.root.visible)sunOn(ice.u,null,ice.root);homes.forEach(h=>h.s.root.visible&&sunOn(h.s.u,null,h.s.root));

  sending(dt,time,P,f);
  // The tag says where both ways have got to.
  if(P==='rise'||P==='place'||P==='shelf')paper.draw('BM-110',['Proven once','Ready to send']);
  else if(racing){const d=Math.max(1,Math.ceil(st.h/24-1e-6));paper.draw('Day '+d,[old.leg>1e8&&st.h>old.wait?'Old way: no planes':st.h<old.wait?'Old way: being made':st.h<old.total?'Old way: in the air':'Old way: arrived',st.h<f.make?'File: being made':st.h<f.total?'File: '+(byRoad?'on the road':'in the air'):'File: running again']);if(d!==lastDay){lastDay=d;if(st.v<60||d%2)tock(.045)}}
  else if(P==='grow')paper.draw(`${st.n} place${st.n>1?'s':''}`,[oldDays()+' days to '+lasts(f.total),byRoad?'Last leg: a drive':'Last leg: a flight']);
  else if(again)paper.draw(N.sayTime(Math.max(1,st.h)),[st.h<f.make?'File: being made':st.h<f.total?'File: '+(byRoad?'on the road':'in the air'):'File: running again',`Old way: ${oldDays()} days`]);
  else if(P==='proof'&&st.beat.home)paper.draw('BM-110',[],'42.011');
  hands(dt,time);sounds(dt,P,speed,ot,ft,byRoad);
  // Air, stars and glare follow what the eye would do.
  tmp.copy(eye.cam.position).normalize();const bright=ease(tmp.dot(G.sunW),-.25,.7);G.seen.value=damp(G.seen.value,lerp(1,.1,bright),2,dt);G.U.aurora.value=1;if(world.visible)G.update(dt,time,eye.cam,st.sun);
  for(const m of [M.hand])m.visible=pose.x>-1.45
 }
 function sunOn(u,_,o){tmp.setFromMatrixPosition(o.matrixWorld).normalize();const mu=tmp.dot(G.sunW),a=ease(mu,-.03,.14),b=ease(mu,-.16,.3);u.sunDir.value.copy(G.sunW);u.sunCol.value.set(5.2*a,(2.6+2.2*b)*a,(1.2+3.1*b)*a);u.skyCol.value.set(.035+.42*b,.045+.6*b,.075+.95*b)}
 const leaveHall=()=>{hall.visible=false;world.visible=true;lit.inside=0};
 function arrive(){phase('place');st.free=true;st.el=38;if(ctx.still)st.sun.copy(tmp.set(...dawn).normalize().applyQuaternion(tmpQ.copy(st.q).invert()));ctx.say('Put a stopped machine anywhere.','Press the Earth. Drag to turn it.');hold('hero')}
 // A plane, its two lamps, and the bend of its road.
 function fly(o,r,g,a,b,t,show,time){o.visible=r.visible=g.visible=show;if(!show)return;const p=between(a,b,t,new V()).normalize(),q=between(a,b,Math.min(1,t+.01),new V()).normalize(),h=s=>R*(1.0012+.02*4*s*(1-s));const P1=p.clone().multiplyScalar(h(t)+.03),P2=q.clone().multiplyScalar(h(Math.min(1,t+.01))+.03);heading(o,P1,t>.985?P1.clone().add(P1.clone().sub(between(a,b,t-.01,new V()).normalize().multiplyScalar(h(t-.01)+.03))):P2,p,.019);
  const side=new V(0,0,1).applyQuaternion(o.quaternion);r.position.copy(P1).addScaledVector(side,-.3);g.position.copy(P1).addScaledVector(side,.3);const w=time*1.6%1;r.u.level.value=w<.16?1.7:.25;g.u.level.value=w>.5&&w<.66?1.6:.25}

 // The file, and the proof on its way home: drawn from the hand to the shop.
 const A=new V(),B=new V(),C=new V();
 function sending(dt,time,P,f){
  const go=P==='race'?st.t-.9:P==='again'?st.t-1.2:P==='ice'?st.t-2.6:-1,back=P==='proof'?st.t-.35:-1;file.visible=proof.visible=wire.visible=metal.visible=number.visible=false;if(go<0&&back<0)return;
  A.copy(handAt).addScaledVector(tmp.set(0,-.01,0),1);if(P==='ice')millOr(B);else wpos(tmp2.copy(st.shopV).multiplyScalar(R*1.012),B);C.copy(A).lerp(B,.55).addScaledVector(tmp.copy(B).normalize(),A.distanceTo(B)*.2);
  if(go>=0){file.between(A,B,C).show(0,1,.62*ease(go,0,.04)*(1-ease(go,1.6,3)));const q=clamp(go/.5,0,1),e=q*q*(3-2*q);bez(A,C,B,e,wire.position);const s=lerp(1,P==='ice'?.62:P==='race'?5.2:1.7,e);wire.scale.setScalar(s);wire.quaternion.copy(handQ).slerp(tmpQ.copy(eye.cam.quaternion),e);wire.rotateY(e*.5);const stay=P==='ice'?1:1-ease(go,1.3,1.9);wire.material.color.setRGB(1.5,1.7,2).multiplyScalar((P==='ice'?.5+.5*Math.sin(time*3)*.6:1)*stay);wire.visible=go<(P==='ice'?1e3:1.9)&&!(P==='ice'&&st.ready);
   // At the far end the outline fills with metal.
   if(P!=='ice'&&go>.5&&go<2){metal.visible=true;metal.position.copy(wire.position);metal.quaternion.copy(wire.quaternion);const z=ease(go,.5,1.15)*stay;metal.scale.set(s*Math.min(1,stay*3+.001),s*Math.min(1,stay*3+.001),Math.max(.001,s*z))}
   if(once('gone',go>=0?0:99))flown=0}
  if(back>=0){const q=clamp(back/1.9,0,1),e=q*q*(3-2*q);proof.between(B,A,C).show(0,Math.max(.001,e),.5*(1-ease(back,2.6,4)));proof.u.head.value=q<1?1:0;A.addScaledVector(tmp.set(0,-.07,0).applyQuaternion(eye.cam.quaternion),1);C.copy(A).lerp(B,.6).addScaledVector(tmp.copy(B).normalize(),A.distanceTo(B)*.06);bez(B,C,A,e,number.position);const w=number.position.distanceTo(eye.cam.position)*lerp(.2,.09,e);number.visible=q<1;number.scale.setScalar(w);number.quaternion.copy(eye.cam.quaternion);number.position.addScaledVector(tmp.set(0,1,0).applyQuaternion(eye.cam.quaternion),w*.2)}
 }
 const bez=(a,c,b,t,out)=>out.copy(a).multiplyScalar((1-t)*(1-t)).addScaledVector(c,2*t*(1-t)).addScaledVector(b,t*t),millOr=out=>out.copy(millSpot()).add(tmp.set(0,.13,0));

 // The ice. First the plane that has to turn back, then the machine that is already there.
 function iceStep(dt,time,auto,idle){const t=st.t;st.summer=damp(st.summer||0,st.drag||st.placed===1&&st.t2<.8?1:0,2.2,dt);
  if(once('red',1.2))ctx.sound.hit([[196,.9,.5]],{gain:.07,snap:0});
  // It comes over the horizon, slows, and its lamps go out one after the other.
  const p=clamp((t-2.8)/3.6,0,1);plane2.visible=lights.red2.visible=lights.green2.visible=false;if(p>0&&p<1&&!st.placed){const s=1-Math.pow(1-p,2.2),x=lerp(2.6,1.02,s),y=.42+.18*Math.sin(p*3)-.30*ease(p,.6,1),a=tmp.set(x,R+y-.05*x*x,-.4-.9*s),d=tmp2.set(-1,-.35*ease(p,.6,1),-.5).normalize();heading(plane2,ground.worldToLocal(a.clone()),ground.worldToLocal(a.clone().add(d)),tmp3.copy(Up).applyQuaternion(tmpQ.copy(ground.quaternion).invert()).clone(),.0085);plane2.visible=true;for(const [l,k2,off] of [[lights.red2,-.14,.74],[lights.green2,.14,.86]]){l.visible=p<off;l.position.copy(plane2.position).addScaledVector(tmp3.set(0,0,1).applyQuaternion(plane2.quaternion),k2*.9);l.u.level.value=(Math.sin(time*(9-6*p))>0?1.4:.3)}}
  if(once('none',4.3)){ctx.say('No planes until November.','');st.ice=1}if(once('ask2',6.2)&&!st.placed)ctx.hint('Drag the machine onto the ice, before winter.');if(idle>8&&st.ice&&!st.placed&&once('hint6',9))ctx.hint('Drag the machine onto the ice.');
  // The mill waits on its sledge at the front of the picture.
  const spot=millSpot(),wait=wpos(on(poleAt),B).add(tmp3.set(eye.cam.aspect<.9?.15:.42,0,.66));if(!st.millNow)st.millNow=wait.clone();const aim=st.placed?spot:st.drag&&st.mill?st.mill:wait;if(auto&&st.ice&&t>(ctx.film?5.6:7)&&!st.placed){st.autoDrag=(st.autoDrag||0)+dt;st.millNow.lerp(tmp.copy(spot),1-Math.exp(-dt*2.2));st.summer=Math.min(1,st.summer+dt*1.5);if(st.autoDrag>1.9)setMill()}else st.millNow.lerp(aim,1-Math.exp(-dt*(st.drag?9:5)));
  const n=tmp.copy(st.millNow).normalize();mill.position.copy(n).multiplyScalar(R*1.0004+(st.drag||st.autoDrag&&!st.placed?.05:0));const x=tmp2.set(1,0,0).addScaledVector(n,-n.x).normalize();mill.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,new V().crossVectors(x,n)));mill.rotateY(-.32);mill.scale.setScalar(.062);
  // Summer light while it goes in; then the night comes back, and it works.
  const w=st.summer;st.sun.copy(tmp3.set(.62,lerp(-.42,.2,w),-.74).normalize().applyQuaternion(tmpQ.copy(to.q).invert()));if(k<1)to.s.copy(st.sun);
  if(st.placed){st.t2+=dt;const m=clamp((st.t2-1.5)/(ctx.film?1.7:2.6),0,1);millRing.visible=st.t2>1&&w<.6;millRing.position.copy(mill.position).setLength(R*1.0016);millRing.quaternion.copy(mill.quaternion);millRing.scale.setScalar(.17);millRing.u.done.value=m*8;st.ready=m>0;millLamp.material.color.setRGB(m<1?5*(.3+.7*Math.pow(.5+.5*Math.sin(time*6),2)):4.6,m<1?2.6*(.3+.7*Math.pow(.5+.5*Math.sin(time*6),2)):4.4,m<1?.9:4);if(m>=1&&!ice.on){ice.on=1;rise2();ctx.say('So they keep a machine shop there.','');st.t3=0}if(ice.on){st.t3+=dt;if(st.t3>2.2)end()}}
  else{millLamp.material.color.setRGB(.5,.45,.4)}
 }

 // Weight in the arm: it trails the camera a little and settles.
 function hands(dt,time){const still=ctx.still,f=still?1e3:2.1;for(const q in pose)pose[q]=damp(pose[q],want[q],f,dt);
  dq.copy(last).invert().multiply(eye.cam.quaternion);last.copy(eye.cam.quaternion);if(!still){sway.vx+=clamp(dq.y,-.05,.05)*3.2;sway.vy+=clamp(dq.x,-.05,.05)*3.2}for(const [p,v] of [['x','vx'],['y','vy']]){sway[v]+=-sway[p]*46*dt;sway[v]*=Math.exp(-dt*7);sway[p]=clamp(sway[p]+sway[v]*dt,-.2,.2)}
  sway.tv+=(-sway.tx*70-sway.vx*9)*dt;sway.tv*=Math.exp(-dt*1.6);sway.tx=clamp(sway.tx+sway.tv*dt,-.5,.5);{const c=Math.cos(pose.rz),s=Math.sin(pose.rz);slip.position.set(-.028*s,-.028*c,.0085)}// Whatever the wrist does, the tag hangs straight down and faces us.
  slip.quaternion.setFromEuler(euler.set(pose.rx+sway.y,pose.ry+sway.x,pose.rz)).invert().multiply(tmpQ.setFromEuler(euler.set(-.04+(still?0:Math.sin(time*.9)*.01),.13,sway.tx+(still?0:Math.sin(time*1.3)*.012))));
  const race=st.phase==='race'?1:0;lit.day=damp(lit.day??0,world.visible?G.sunSeen:0,6,dt);sun.intensity=lit.inside?2.2:5.2*G.sunSeen*(1-.6*G.U.wideDay.value*race);if(lit.inside)sun.color.setRGB(1,.86,.68);else sun.color.setRGB(G.sunHue.x,G.sunHue.y,G.sunHue.z);wrist.intensity=damp(wrist.intensity,st.phase==='rise'?.07:.17,3,dt);mirror.inside.value=lit.inside;mirror.dayK.value=1}
 function sounds(dt,P,speed,ot,ft,byRoad){if(!snd.wind)return;const outside=world.visible;snd.hum.set({gain:outside?0:.12*clamp(1-(st.t-2)/3,0,1)});snd.wind.set({gain:P==='rise'?(st.t>2?.05+.09*clamp((st.t-2)/2.5,0,1):.01):P==='ice'?.07:.035,freq:P==='rise'?300+st.t*70:P==='ice'?420:200});snd.high.set({gain:P==='ice'?.035*(1+.5*Math.sin(st.t*.7)):0,freq:760+260*Math.sin(st.t*.43)});
  const p=P==='ice'?clamp((st.t-2.8)/3.6,0,1):0,far=P==='ice'?(p>0&&p<1?.05*Math.sin(p*3.14):0):(ot>0&&ot<1||ft>0&&ft<1&&!byRoad)?.028:0;snd.plane.set({gain:far,freq:P==='ice'?104*(1-.55*p):88},.2);snd.road.set({gain:van.visible?.03:0})}

 // The page ---------------------------------------------------------------------
 const jump={rise(){},orbit(){leaveHall();eye.cut(shots.orbit);arrive()},place(){jump.orbit();view({at:st.c,el:34,shot:shots.globe,keep:true},0);st.beat.down=1;hold('work')},shelf(ll=[45.54,9.93]){jump.place();drop(ll)},race(h=0,ll){jump.shelf(ll);startRace();st.h=h;st.t=3},grow(n=1,ll){jump.race(0,ll);st.pin.s.on=1;startGrow();st.shown=n;setMode(n);lastPlace=n},again(n=100,ll){jump.grow(n,ll);finishGrow()},proof(){jump.again();to.s.applyAxisAngle(Up,-st.now.file.total*15*rad);st.h=st.now.file.total;st.pin.s.on=1;sendProof()},free(){jump.proof();goFree(true)},open(i=0){jump.free();open(i)},ice(){jump.free();goIce()}};
 const settle=()=>{for(const q in pose)pose[q]=want[q];if(k<1){k=1;st.q.copy(to.q);st.sun.copy(to.s)}eye.cut(eye.shot)};
 return {scene:sc,shots,start:'hall',limits:{x:.16,y:.1,zoom:.22},st,G,M,go:(n,...a)=>{jump[n](...a);settle()},settle,view,shotsOf:over,press:null,grab,hover,
  look:()=>{const P=st.phase,dive=P==='open'||P==='ice',c=P==='rise'&&!ctx.still?Math.exp(-Math.pow((st.t-5.35)/.42,2)):0;return {occlusion:world.visible&&!dive?.0:.85,aperture:dive?.0022:0,maxBlur:.007,exposure:lit.inside?1.25:1.08,bloom:.07,vignette:.34,fog:c*3.2,fogColor:[.26,.24,.28],grain:.8}},
  focus:()=>st.phase==='open'||st.phase==='ice'?1.35:undefined,hero:()=>handAt.clone(),
  back:{how:'What travels is more than a shape. It is the limits, the grip, the cutting plan and the check, already proven on a first part. The second shop repeats the recipe and sends back every measured size.',hard:"The owner must allow it, the metal must match, and two machines must measure alike. Some parts also need heat treatment or a sign-off that a mill can't give. We have not built this.",worth:'Most where a spare is missing and the wait is costly. Nothing when a spare is on a shelf down the road. A hundred places would put 83% of city people within 400 km of one.',links:[['The night lights (NASA)','https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/'],['Clouds: Solar System Scope, CC BY 4.0','https://www.solarsystemscope.com/textures/'],['Cities: GeoNames, CC BY 4.0','https://www.geonames.org']]},
  controls:[{id:'drop',label:'Stop a machine at a hospital in Italy',run:()=>{if(st.phase==='rise')st.skip=true;else if('place free'.includes(st.phase))drop([45.54,9.93])}},{id:'far',label:'Stop a ship in mid Atlantic',run:()=>{if('place free'.includes(st.phase))drop([35,-45])}},{id:'yes',label:'There is a spare on the shelf',run:()=>spare(true)},{id:'no',label:'The shelf is empty',run:()=>spare(false)},{id:'days',label:'Let days pass',type:'range',min:0,max:25,step:1,get:()=>Math.min(25,Math.floor(st.h/24)),set:v=>{if(st.phase==='shelf')startRace();if(st.phase==='race'){st.t=Math.max(st.t,1.6);st.h=Math.max(st.h,v*24+1)}},text:()=>'Day '+Math.floor(st.h/24)},{id:'places',label:'Number of places',type:'range',min:1,max:100,step:1,get:()=>Math.round(st.shown),set:v=>{if(st.phase==='grow'){st.shown=v;setMode(v);lastPlace=v;if(v>=100)finishGrow()}},text:()=>`${Math.round(st.shown)} imagined places`},{id:'send',label:'Send the file now',run:()=>finishGrow()},
   ...homes.map((h,i)=>({id:'see-'+h.id,label:'Look in at '+h.name,run:()=>open(i)})),{id:'ice',label:'Go to the South Pole in winter',run:()=>{if(st.stamped||'free place'.includes(st.phase))goIce()}},{id:'mill',label:'Put the machine on the ice',run:()=>{st.ice&&setMill()}}],
  key(e){const a={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,0],ArrowDown:[-1,0]}[e.key];if(a){if(st.phase==='place'||st.phase==='free'){st.free=true;st.vc[0]+=a[0]*14;st.vc[1]+=a[1]*22;return true}if(st.phase==='shelf'&&a[1]>0){startRace();return true}if(st.phase==='race'&&a[1]>0){st.v=clamp(st.v+14,0,95);st.tv+=.5;return true}if(st.phase==='open'&&a[1]){const i=homes.indexOf(st.open);open((i+a[1]+8)%8);return true}if(st.phase==='grow'&&(a[1]>0||a[0]>0)){st.adding=.45;return true}return false}
   if(e.key==='Enter'||e.key===' '){if(st.phase==='rise')st.skip=true;else if(st.phase==='place')drop([...st.c]);else if(st.phase==='shelf')spare(true);else if(st.phase==='grow'){if(st.shown>=9.5)finishGrow();else st.adding=1.2}else if(st.phase==='open')shut();else if(st.phase==='free'){const i=homes.findIndex(h=>!st.opened.has(h.id));i<0?goIce():open(i)}else if(st.phase==='ice')st.ice&&setMill();return true}return false},
  enter(){noise();Object.assign(pose,want,rest.hero,eye.cam.aspect<.9?phone.hero:{});hold('hero');st.c=[44,16];st.q.copy(facing(st.c,38));st.sun.copy(tmp.set(...dawn).normalize().applyQuaternion(tmpQ.copy(st.q).invert()));last.copy(eye.cam.quaternion)},
  update,exit(){},dispose(){G.dispose();M.dispose();numT.dispose();paper.map.dispose();sc.traverse(o=>{if(o.material?.isShaderMaterial)o.material.dispose()});sc.environment?.dispose()}}
}
