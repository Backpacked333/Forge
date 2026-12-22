import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {mint,amber} from '../engine/forge.js';
import {makeRidge,rad,tau,narrow,aside} from './ridge-land.js';
import {makeHub,seat,where} from './ridge-hub.js';
import {trip,spinBack} from '../sim/rotor.js';
import {order,part as P,perHour,turbine} from '../sim/facts.js';

// It stopped. Through the hole of one small part, out over a ridge with six turbines,
// into the hub of the one that stands still, and back out with an order for twenty.
const V=(...a)=>new T.Vector3(...a),{clamp,damp,smoothstep,lerp}=T.MathUtils,ease=t=>{t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},homes=Math.round(perHour*8766/turbine.home/50)*50,looking='The reason is the part you are looking through.',deg=v=>v.toFixed(1)+'°';
export async function make(ctx){
 const L=await makeRidge(ctx),B=await makeHub(L),{sc,hero}=L,{A,B:G}=B,{eye,sound:snd}=ctx,far=9000;
 hero.pitch=90*rad;sc.updateMatrixWorld(true);B.hue(A.sensorLed,mint);
 const st={at:'hole',t:0,d:0,want:0,v:0,apart:0,lift:0,scan:0,roll:0,made:0,crack:0,done:false,pick:null,pickT:0,seen:'hole',near:0,lens:0,gone:0};

 // Where the camera stands. Inside the hub a place is given in the station's own plane.
 const inHub=(s,e,a,fov,m)=>({eye:B.at(s,...e),at:B.at(s,...a),fov,far,up:.31,tall:.68,under:true,...m}),[sx,sy,sz]=seat;
 const local={work:[[.40,.39,1.32],[.585,.478,0],33],near:[[sx-.1,sy+.09,.68],[sx+.012,sy+.004,sz],27],held:[[sx-.05,sy+.05,.74],[sx,sy+.01,.3],27],bare:[[sx-.08,sy+.07,.72],[sx+.024,sy+.004,.2],27],good:[[sx+.09,sy+.08,.66],[sx+.008,sy+.004,sz],27]};
 // The start is far enough back that the way to the ridge leads through the hole, on a tall screen too.
 const ridge=aside(shotOf([-104,26,318],[74,-16,-60],34,{far,up:.24,tall:1.35}),eye),aim=V(62,-26,-60),dir=aim.clone().sub(ridge.eye).normalize(),near=ridge.eye.clone().addScaledVector(dir,-330).add(V(0,14,0)),start=near.clone().addScaledVector(dir,-500*narrow());dir.copy(aim).sub(start).normalize();
 const shots={ridge,nose:shotOf([-17,3,31],[0,-1,0],36,{far,up:.28,tall:.8,shift:[.09,0]}),hole:{eye:start.clone(),at:start.clone().addScaledVector(dir,20.5),fov:34,far,up:.25,tall:.66,near:.5,shift:[.035,0]},work:inHub(A,...local.work),near:inHub(A,...local.near,{near:.02}),held:inHub(A,...local.held),bare:inHub(A,...local.bare),good:inHub(G,...local.good),
  order:{eye:near.clone().add(V(-26,16,34)),at:near.clone().addScaledVector(dir,420).add(V(34,66,0)),fov:32,far,up:.3,tall:.5,near:.5}};

 // The part, a hundred times its size and that much nearer, so the ridge shows through it.
 const gate=new T.Group(),plate=B.mount('cracked');plate.scale.setScalar(100);plate.rotation.x=Math.PI/2;plate.position.z=-1.4;gate.add(plate);gate.position.copy(start).addScaledVector(dir,20.5);gate.lookAt(start);sc.add(gate);const gateAt=(x,y,z)=>gate.localToWorld(V(x,y,z));
 // The first picture stands so close that the hole is only a round window with one turbine in it. Then it backs
 // away, and the window turns out to be the part. The hole stays in the middle of the picture all the way.
 const peek=V(30,-20,-20).sub(gate.position).normalize(),opening={s:6.2,f(k){const u=ease((k-.40)/.60),d=lerp(9.2,20.5,u)+.4*Math.sin(Math.PI*k);st.near=1-u;return {...shots.hole,eye:V().lerpVectors(peek,dir,u).normalize().multiplyScalar(-d).add(gate.position),at:gate.position,fov:lerp(20,34,u),near:.3,shift:shots.hole.shift}},then(){st.path=null;st.near=0;eye.cut(shots.hole)}};
 // The part nobody has, drawn in amber where it should be.
 const missing=(()=>{const g=B.part.parts.mount.geometry,o=new T.Group(),line=new T.LineBasicMaterial({color:new T.Color(amber).multiplyScalar(1.5),transparent:true}),skin=new T.MeshBasicMaterial({color:amber,transparent:true,depthWrite:false});o.add(new T.LineSegments(new T.EdgesGeometry(g,30),line),new T.Mesh(g,skin));for(const c of o.children)c.userData.shadow=false;o.set=k=>{o.visible=k>.01;line.opacity=k;skin.opacity=.07*k};A.hold.add(o);o.set(0);return o})();
 // The order: eighteen for the blades in threes, and two spares, drawn but not made yet.
 const sheet=(()=>{const n=order.qty,edges=new T.EdgesGeometry(B.part.parts.mount.geometry,30),g=new T.InstancedBufferGeometry();g.setAttribute('position',edges.attributes.position);g.instanceCount=n;const at=new Float32Array(n*3);
  for(let i=0;i<n;i++){const c=Math.min(order.turbines,Math.floor(i/order.blades)),r=i-c*order.blades;at.set([(c-order.turbines/2)*14.2+(c===order.turbines?3.2:0),(1-r)*11.4,i],i*3)}
  g.setAttribute('spot',new T.InstancedBufferAttribute(at,3));const u={made:{value:0},tint:{value:new T.Color(mint)},clock:{value:0}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute vec3 spot;uniform float made;varying float k;varying float h;void main(){k=clamp((made-spot.z)*1.2,0.,1.);vec3 p=vec3(position.x,-position.z,position.y)*mix(82.,100.,k);h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(spot.xy,(1.-k)*9.),1.);}',fragmentShader:'uniform vec3 tint;varying float k,h;void main(){gl_FragColor=vec4(tint*(1.3+2.*(1.-k)*k),k*mix(.35,.95,step(.013,h)));}'});
  const o=new T.Group(),lines=new T.LineSegments(g,m),fill=new T.InstancedMesh(B.part.parts.mount.geometry,new T.MeshStandardMaterial({color:mint,emissive:mint,emissiveIntensity:.10,metalness:.1,roughness:.4,transparent:true,opacity:.13,depthWrite:false}),n),d=new T.Object3D();lines.frustumCulled=fill.frustumCulled=false;lines.userData.shadow=fill.userData.shadow=false;fill.count=0;
  d.rotation.x=Math.PI/2;d.scale.setScalar(99);for(let i=0;i<n;i++){d.position.set(at[i*3],at[i*3+1],0);d.updateMatrix();fill.setMatrixAt(i,d.matrix)}o.add(lines,fill);o.position.copy(shots.order.eye).lerp(shots.order.at,.36).add(V(15.7,13.4,0));o.scale.setScalar(.88);o.lookAt(shots.order.eye);o.home=o.position.clone();o.right=V(1,0,0).applyQuaternion(o.quaternion);sc.add(o);o.visible=false;return Object.assign(o,{u,fill,at})})();

 const sunFrom=sc.userData.sun.dir.clone(),rimFrom=L.rim.position.clone(),axis=V(0,0,1);

 // Sound ----------------------------------------------------------------------------
 const wind=snd.hiss({freq:380,q:.4}),blades=snd.hiss({freq:240,q:1.1}),hum=snd.note({freq:58,partials:[[1,.6],[1.5,.22],[2.02,.16]]}),motor=snd.loop('motor',{gain:0});
 const say=(a,b='')=>ctx.say(a,b),go=(k,shot,s=2.4)=>{st.at=k;st.t=0;if(shot){st.path=null;eye.go(shots[shot],s);st.seen=shot}};
 // Hands off, the next thing happens after n seconds of this one.
 const auto=n=>st.t>n&&(ctx.film||ctx.idle()>12);

 // The acts, in order ------------------------------------------------------------------
 function hole(first){Object.assign(st,{pick:null,near:0});gate.visible=true;go('hole');st.path=first&&!ctx.still?{...opening,k:0}:null;eye.cut(st.path?opening.f(0):shots.hole);st.seen='part';say('A wind turbine has stopped.',st.path?'The wind is good, and so are its blades.':looking)}
 // Straight through the hole and on to the ridge.
 function through(){if(st.at!=='hole')return;const from=st.path?opening.f(st.path.k):shots.hole;go('through');const T=narrow(),back=(s,t)=>s.eye.clone().sub(s.at).multiplyScalar(1+T*t).add(s.at),a=back(from,from.tall),b=back(ridge,ridge.tall),x=from.shift[0],fov=from.fov,ahead=a.clone().addScaledVector(V().copy(from.at).sub(from.eye).normalize(),aim.distanceTo(a));st.path={s:3.4,f(k){const u=ease(k),e=Math.pow(k,1.8);return {...ridge,near:.3,eye:V().lerpVectors(a,b,e),at:V().copy(ahead).lerp(ridge.at,smoothstep(k,.45,1)),fov:lerp(fov,34,u),up:lerp(shots.hole.up,ridge.up,u),tall:0,shift:[lerp(x,ridge.shift[0],u),0]}},then:find};snd.play('hiss1',{gain:.05,rate:.6})}
 function find(){st.path=null;st.near=0;gate.visible=false;go('find');st.seen='ridge';eye.cut(ridge);say('Five turn. One stands still.','Press the one with the amber light.')}
 function pick(M){if(st.at!=='find')return;if(M.i){st.pick=M;st.pickT=2.4;ctx.hint('That one works. Its light is mint.');snd.play('hiss2',{gain:.03,rate:.45});return}
  Object.assign(st,{back:null,d:0,want:0,byHand:0});B.hue(A.sensorLed,mint);go('fly','nose',3.1);say('Its blades are edge-on, so the wind slips past.','It stopped itself. The reason is inside.');snd.hit([[92,1.4,1],[138,.9,.4]],{gain:.12,snap:.05})}
 function turn(){go('turn');st.seen='work';say('Two sensors follow this blade. They must agree.','Drag the big ring. Watch both numbers.')}
 function trips(){go('trip');st.crack=1;snd.play('snap1',{gain:.35});snd.hit([[1400,.05,1],[620,.09,.7],[210,.12,.5]],{gain:.3,snap:.8});say('The motor moved the blade. The other sensor missed it.','Now the turbine cannot tell where its blade is.');B.hue(A.sensorLed,amber,1.3)}
 function toLift(){st.crack=1;B.hue(A.sensorLed,amber,1.3);go('lift','near',2);say('One cracked mount. Lift it out.','Drag the mount towards you.');A.out=0;st.auto=0;st.lift=0}
 function lifted(){st.crack=1;go('held','held',1.8);say('This held the small gear against the ring.','It cracked, and the gear slipped.');snd.play('release1',{gain:.16})}
 // Why nobody simply buys another. What is missing stands in its place as an amber outline.
 function why(){st.crack=1;go('why','bare',2);say('You can\'t buy a new one. The maker stopped selling it.','There is no drawing either.');snd.hit([[196,.7,.5],[147,.9,.4]],{gain:.1})}
 // Round to the next blade: the same place in the hub, a third of a turn on.
 function toGood(){go('swing');say('The next blade still has a good one. Measure it.','Drag the line of light across.');const a=local.bare,b=local.good,mix=(p,q,k)=>V(...p).lerp(V(...q),k),z=V(0,0,1);st.path={s:2.8,f(k){const u=ease(k),r=u*tau/3,mid=Math.sin(Math.PI*u);st.roll=r;const e=mix(a[0],b[0],u),t=mix(a[1],b[1],u);e.z+=.85*mid;e.multiplyScalar(1-.35*mid);t.multiplyScalar(1-.75*mid);return {...shots.good,eye:B.at(A,e.x,e.y,e.z).applyAxisAngle(z,r),at:B.at(A,t.x,t.y,t.z).applyAxisAngle(z,r)}},then(){st.path=null;eye.cut(shots.good);st.seen='good';st.roll=tau/3;go('measure')}};snd.play('latch2',{gain:.1})}
 function measured(){go('shape');say('Now we have its size. Not how tight it must be.','That question comes back when we make it.');snd.ring({gain:.12})}
 // Backs out of the hub with its eye on the turbine, until all six stand in the picture.
 function toOrder(){const inside=place()==='hub'&&!ctx.still;if(place()==='hub')st.back='shape';sheet.scale.setScalar(.88*clamp(innerWidth/innerHeight/1.78,narrow()?.88:.8,1));sheet.position.copy(sheet.home).addScaledVector(sheet.right,-6*narrow());go('order',inside?null:'order',3.6);if(inside)backOut();st.made=0;gate.visible=false;say(`Six old turbines, three blades each, two spares. Make ${order.qty}.`,`The other ${order.turbines*order.blades-1} are as old. Too few for a big factory.`)}

 function backOut(){const tall=narrow(),full=s=>s.eye.clone().sub(s.at).multiplyScalar(1+tall*s.tall).add(s.at),o=shots.order,a=eye.now.eye.clone(),a0=eye.now.at.clone(),b=full(o),ra=a.length(),rb=b.length(),da=a.clone().normalize(),turnBy=new T.Quaternion().setFromUnitVectors(da,b.clone().normalize()),none=new T.Quaternion(),q=new T.Quaternion(),from={fov:eye.now.fov,up:.31,x:0};
  st.path={s:3.3,f(k){const e=k*k*(3-2*k),r=Math.exp(lerp(Math.log(ra),Math.log(rb),e));q.copy(none).slerp(turnBy,smoothstep(e,0,.6));return {eye:da.clone().applyQuaternion(q).multiplyScalar(r),at:a0.clone().multiplyScalar(1-smoothstep(e,.04,.3)).lerp(o.at,Math.pow(smoothstep(e,.6,1),1.5)),fov:lerp(from.fov,o.fov,e),far,near:Math.min(.5,r*.02),up:lerp(from.up,o.up,e),tall:0,under:true}},then(){st.path=null;eye.cut(o)}};st.seen='order'}

 // Changing places by hand. Each one picks up where it was left.
 const place=()=>'hole order through'.includes(st.at)?'part':'find fly'.includes(st.at)?'ridge':'hub';
 function stand(v){if(v===place())return;if(st.at==='swing'||st.at==='through')return;if(place()==='hub')st.back=st.at;if(st.at==='order')st.ordered=1;st.path=null;st.near=0;
  if(v==='part'){if(st.ordered)toOrder();else hole();return}
  if(v==='ridge'){gate.visible=false;go('find','ridge',3);say('Five turn. One stands still.','Press the one with the amber light.');return}
  gate.visible=false;const k=st.back||'turn';if(k==='turn'||k==='trip'){st.want=st.d=0;B.hue(A.sensorLed,mint);eye.go(shots.work,3.4);turn()}else if(k==='lift')toLift();else if(k==='held')lifted();else if(k==='why')why();else{st.scan=0;eye.go(shots.good,3);st.seen='good';go('measure');say('The next blade still has a good one. Measure it.','Drag the line of light across.')}}

 // The hand ---------------------------------------------------------------------------
 const flat=new T.Plane(),hit=V(),q=V(),screen=v=>{q.copy(v).project(eye.cam);return [(q.x*.5+.5)*innerWidth,(.5-q.y*.5)*innerHeight,q.z]};
 const ringAngle=p=>{flat.setFromNormalAndCoplanarPoint(V(-1,0,0),V(1.02,0,0));if(!p.ray.ray.intersectPlane(flat,hit))return null;A.root.worldToLocal(hit);return Math.atan2(hit.y,hit.x)};
 const onMount=(p,s)=>{const [x,y]=screen(B.at(s,sx,sy,sz+.02));return Math.hypot(p.px-x,p.py-y)<innerHeight*.24};
 const across=p=>{const a=screen(B.at(G,sx-.055,sy,sz+.028)),b=screen(B.at(G,sx+.055,sy,sz+.028)),dx=b[0]-a[0],dy=b[1]-a[1];return ((p.px-a[0])*dx+(p.py-a[1])*dy)/(dx*dx+dy*dy)};
 const nearest=p=>{let best=null,bd=34;for(const M of L.list){const a=screen(M.hubAt),e=screen(q.copy(M.hubAt).add(V(0,45,0))),f=screen(q.copy(M.hubAt).add(V(0,-79,0))),r=Math.abs(e[1]-a[1]);let d=Math.hypot(p.px-a[0],p.py-a[1])-r;if(Math.abs(p.px-a[0])<16&&p.py>a[1]&&p.py<f[1])d=0;if(d<bd){bd=d;best=M}}return best};
 const pull=v=>{st.want=clamp(v,-8,8);st.byHand=1},sweep=v=>{if(st.at==='measure'){st.byHand=1;st.scan=clamp(Math.max(st.scan,v),0,1)}};
 const rev=()=>Math.abs(st.d),blade=()=>st.at==='turn'?Math.abs(st.r?.blade||0):1.2,done=()=>smoothstep(st.scan,.05,.98);
 return {scene:sc,shots,start:'hole',limits:{x:.3,y:.18,zoom:.25},st,L,B,length:100,go:{hole,through,find,pick,turn,trips,toLift,lifted,why,toGood,measured,toOrder},
  look:()=>({exposure:1.14,bloom:.075,aperture:lerp(.0004,.006,st.lens),maxBlur:lerp(.004,.011,st.near),vignette:.3,occlusion:lerp(.4,1,st.lens)}),
  hero:()=>place()==='hub'?B.at(A,...seat):st.at==='order'?sheet.position:gate.position,
  focus:c=>place()==='hub'&&L.hero?c.position.distanceTo(st.at==='measure'||st.at==='shape'||st.roll>1?B.at(G,...seat):B.at(A,sx,sy,'held why'.includes(st.at)?.3:.08)):st.at==='hole'?40*Math.pow(16,st.near):300,
  back:{how:"One sensor counts turns of the motor. The other rides on the blade's own gear ring. If they disagree, the turbine takes the safe choice and turns all three blades edge-on. That is why this one stopped itself.",
   hard:'Measuring a good part gives you its size, not the limits it was made to. A bearing seat that is 0.03 mm out can look perfect and still fail. Someone has to decide how tight it must sit.',
   worth:'In one study of 373 turbines, blade-angle systems caused more failures than anything else, 22% of them. Most were not this part. The homes figure is our estimate, from a turbine that averages a quarter of its rating.',links:[['The study of 373 turbines','https://strathprints.strath.ac.uk/84315/']]},
  views:{list:[['ridge','Ridge'],['hub','Hub'],['part','Part']],get:place,set:stand},
  controls:[{id:'through',type:'button',label:'Go through it',run:through,tone:'main',when:()=>st.at==='hole'},{id:'find',type:'button',label:'Go to the stopped one',run:()=>pick(hero),tone:'main',when:()=>st.at==='find'},
   {id:'ring',type:'range',label:'Turn the blade',min:0,max:8,step:.1,get:()=>+Math.abs(st.want).toFixed(1),set:pull,text:()=>deg(rev()),when:()=>st.at==='turn'},
   {id:'lift',type:'button',label:'Lift it out',run:()=>{st.auto=1},tone:'main',when:()=>st.at==='lift'},{id:'why',type:'button',label:'Buy a new one',run:why,tone:'main',when:()=>st.at==='held'},{id:'good',type:'button',label:'Go to the next blade',run:toGood,tone:'main',when:()=>st.at==='why'},
   {id:'measure',type:'range',label:'Line of light',min:0,max:P.x,step:1,get:()=>Math.round(st.scan*P.x),set:v=>sweep(v/P.x),text:()=>Math.round(st.scan*P.x)+' mm',when:()=>st.at==='measure'},{id:'order',type:'button',label:'See the order',run:toOrder,tone:'main',when:()=>st.at==='shape'}],
  rows(){const k=st.at;
   if(k==='hole'||k==='through')return [['Turning',`${order.turbines-1} of ${order.turbines}`,'good'],['Stopped',1,'bad'],['Lost (our estimate)',`Power for ${homes} homes`,'bad']];
   if(k==='find'||k==='fly')return [['Wind',`${turbine.wind} m/s, plenty`],['Turning',`${order.turbines-1} of ${order.turbines}`,'good'],['Stopped',k==='fly'?'By itself, to be safe':1,'bad']];
   if(k==='turn'||k==='trip'||k==='lift'){const m=90-rev(),b=90-blade(),off=Math.abs(m-b);return k==='lift'?[['Motor says',deg(90-(st.top||5))],['Blade sensor says',deg(90-1.2),'bad'],['Can it run?','Not on a guess','bad']]:[['Motor says',deg(m)],['Blade sensor says',deg(b),off>trip.apart?'bad':''],['Apart by',deg(off),off>trip.apart?'bad':off<.05?'good':'']]}
   if(k==='held')return [['Size',`${P.x} by ${P.y} mm`],['Weight',`${P.grams} g`],['Crack','Hole to corner','bad']];
   if(k==='why')return [['New from the maker','Not any more','bad'],['Drawing','None','bad'],['On the next blade','A good one','good']];
   if(k==='order')return [['Old turbines',order.turbines],['Blades each',order.blades],['Spares',order.spare],['Parts to make',Math.round(st.made),'good']];
   const u=st.scan,row=(n,v,at)=>[n,u>=at?v:'Measuring',u>=at?'good':''];return [row('Width',P.x+' mm',.99),row('Height',P.y+' mm',.8),row('Hole',Math.round(P.aim)+' mm',.7),['How tight?',k==='shape'?'Nobody has said':'Not asked yet',k==='shape'?'bad':'']].slice(0,k==='measure'&&innerHeight<560?3:4)},
  pins(){const k=st.at,low=innerHeight<560&&!narrow(),mid=innerHeight<700&&!narrow();
   if(k==='hole')return st.near>.05?[]:[...(st.crack>.9&&!low?[{at:gateAt(4.6,2.9,0),text:'Cracked',kind:'bad',up:26}]:[]),{at:gateAt(-1.2,2.72,0),text:`This part, ${P.x} mm wide`,up:low?-26:30}];
   if(k==='find')return [{at:V(0,3.6,-6),text:'Stopped',kind:'bad',up:46},...(st.pick?[{at:V(0,4,-5).add(st.pick.hubAt),text:'Turning',kind:'good',up:34}]:[])];
   if(k==='turn'&&st.t<2.2&&eye.moving)return [];if(k==='turn'||k==='trip')return [{at:B.at(A,...seatOf()),text:'Counts the motor',up:mid?-.19*innerHeight:22},{at:B.at(A,sx,sy-.03,sz+.03),text:'Follows the blade',kind:k==='trip'?'bad':'',up:narrow()?70:-64}];
   if(k==='lift')return [{at:B.at(A,sx+.043,sy+.03,sz+.028),text:'Cracked',kind:'bad',up:54}];if(k==='why')return st.t<1.2?[]:[{at:B.at(A,sx-.03,sy+.043,sz+.014),text:'No spare to buy',kind:'bad',up:50}];if(k==='held')return [{at:crackTip(),text:'Cracked',kind:'bad',up:54}];
   if(k==='measure'||k==='shape')return [{at:B.at(G,sx+.045,sy+.036,sz+.028),text:'Good mount',kind:'good',up:44}];
   if(k==='order')return st.made<order.qty-.5?[]:[[14.2*2.5+sheet.at[0],`${order.turbines*order.blades} for the blades`,low,-17],[sheet.at[(order.qty-1)*3],`${order.spare} spares`,!narrow(),-6]].map(([x,text,under,y])=>({at:sheet.localToWorld(V(x,under?y:17,0)),text,kind:'good',up:under?-34:22}));
   return []},
  enter(){hole(true)},exit(){eye.cam.up.set(0,1,0)},
  jump(k){st.path=null;st.near=0;({1:find,2:()=>{eye.cut(shots.work);turn()},3:()=>{st.top=5;toLift()},4:lifted,5:why,6:toGood,7:toOrder}[k]||hole)()},
  grab(p){
   if(st.at==='turn'){let was=ringAngle(p);if(was===null)return null;st.held=1;return {move(p){const b=ringAngle(p);if(b===null)return;let k=b-was;if(k>Math.PI)k-=tau;if(k<-Math.PI)k+=tau;was=b;pull(st.want-clamp(k,-.2,.2)/rad)},up(){st.held=0}}}
   if(st.at==='lift'&&onMount(p,A)){st.held=1;return {move(p){if(A.out>=1)st.lift=clamp(st.lift+(Math.abs(p.dx)+Math.abs(p.dy))/innerHeight*2.4,0,1)},up(p){st.held=0;if(p.tap||st.lift>.15)st.auto=1}}}
   if(st.at==='measure'&&onMount(p,G)){const set=p=>{const u=across(p);sweep(u>st.scan&&u<st.scan+.7?u:st.scan+Math.hypot(p.dx||0,p.dy||0)/innerHeight*1.2)};set(p);return {move:set}}
   return null},
  press(p){if(st.at==='hole')through();else if(st.at==='find'){const M=nearest(p);if(M)pick(M)}else if(st.at==='held'&&st.t>1)why();else if(st.at==='why'&&st.t>1)toGood();else if(st.at==='shape'&&st.t>1)toOrder()},
  hover(p){return st.at==='hole'?'pointer':st.at==='find'?nearest(p)?'pointer':'':st.at==='turn'?'grab':st.at==='lift'&&onMount(p,A)?'grab':st.at==='measure'&&onMount(p,G)?'ew-resize':''},
  key(e){const k=e.key,on=k==='Enter'||k===' ';if(on){if(st.at==='hole')through();else if(st.at==='find')pick(hero);else if(st.at==='lift')st.auto=1;else if(st.at==='held')why();else if(st.at==='why')toGood();else if(st.at==='shape')toOrder();else return false;return true}
   const v=k==='ArrowUp'?1:k==='ArrowDown'?-1:0;if(v&&st.at==='turn'){pull(st.want+v*.4);return true}if(v&&st.at==='measure'){sweep(st.scan+.08);return true}return false},
  update(dt,time){
   st.t+=dt;const k=st.at,inside=place()==='hub'||k==='fly';
   if(st.path){st.path.k=Math.min(1,(st.path.k||0)+(ctx.still?1:dt/st.path.s));const o=st.path;eye.cut(o.f(o.k));if(o.k>=1)o.then()}
   if(k!=='swing')st.roll=damp(st.roll,k==='measure'||k==='shape'?tau/3:0,k==='order'?4:2.2,dt);eye.cam.up.set(-Math.sin(st.roll),Math.cos(st.roll),0);
   // The light goes round with the camera, so the good mount is lit just as the cracked one was.
   sc.userData.sun.dir.copy(sunFrom).applyAxisAngle(axis,st.roll);L.rim.position.copy(rimFrom).applyAxisAngle(axis,st.roll);sc.environmentRotation.z=st.roll;
   if(k==='hole'){if(st.path&&st.t>3.4&&st.t-dt<=3.4)ctx.hint(looking);if(st.t>5.9&&st.crack<1){if(!st.crack)snd.hit([[900,.05,.6],[2100,.03,.4]],{gain:.12,snap:.5});st.crack=Math.min(1,st.crack+dt*1.2)}if(auto(ctx.film?9.9:12.5))through()}
   if(k==='find'){if(st.pickT>0&&(st.pickT-=dt)<=0)st.pick=null;if(auto(5.4))pick(hero)}
   if(k==='fly'){if(st.t>3.9&&st.seen==='nose'){eye.go(shots.work,3);st.seen='work'}if(st.t>5.5)turn()}
   if(k==='held'&&auto(4.6))why();if(k==='why'&&auto(5.2))toGood();
   // The blade is heavy, so it follows the hand a little late.
   if(k==='turn'){if(auto(3.9)&&!st.held)st.want=Math.min(5.4,st.want+dt*1.5);const f=clamp(dt*9,0,1);st.v=(st.want-st.d)*7*f+st.v*(1-f);st.d+=st.v*dt;st.apart=st.r&&st.r.apart>trip.apart?st.apart+dt:0;if(st.apart>trip.wait+.5){st.top=rev();trips()}}
   if(k==='trip'&&auto(5.4)||k==='trip'&&st.t>9)toLift();
   if(k!=='turn'&&k!=='trip'&&st.d)st.d-=Math.sign(st.d)*Math.min(Math.abs(st.d),spinBack*dt);
   st.r=B.pose(st.d,{loose:k==='turn'?0:1});if(k==='turn'&&st.r.click!==st.click){if(st.click!==undefined&&rev()>.1)snd.play(st.r.click&1?'metal1':'metal2',{gain:.1,rate:1.5});st.click=st.r.click}
   // Four screws run out, then the mount comes away.
   if(k==='lift'){const was=A.out;A.out=Math.min(1,A.out+dt*.42);if(was===0)snd.play('tool1',{gain:.1,rate:1.2});if(auto(9.3))st.auto=1;if(st.auto&&A.out>=1)st.lift=Math.min(1,st.lift+dt*.8);if(st.lift>=1)lifted()}
   const gone='lift held why swing measure shape order'.includes(k)||A.out>0&&k!=='turn'&&k!=='trip'&&A.out<=1&&st.back&&!'turn trip'.includes(st.back)?A.out:0;A.screws.forEach((s,i)=>{const u=clamp(gone*2.2-i*.4,0,1);s.position.copy(s.home);s.position.y+=.05*u*u;s.rotation.y=u*12;s.visible=u<.98});
   const l=ease('turn trip fly find hole through'.includes(k)&&!(st.back&&!'turn trip lift'.includes(st.back))?0:k==='lift'?st.lift:1),show=k==='held',w=ease(st.gone);st.gone=clamp(st.gone+(k==='why'||k==='swing'?dt/1.5:-dt*2),0,1);missing.set(k==='why'?smoothstep(st.t,1.1,1.9)*(.8+.2*Math.sin(st.t*3)):0);A.body.position.set(-.004*l+.1*w,.21*l-.05*w,-.012*l+.038*w);A.body.rotation.set((.16+(show?.10*Math.sin(st.t*.8):0))*l,(.2+(show?.12*Math.sin(st.t*.6):0))*l,.05*l);A.body.visible=!'measure shape'.includes(k);
   B.crack.value=st.crack*(k==='turn'?0:1);B.open.value=k==='turn'?st.r.gap/1000-.0003:.0022;
   // Measuring the good one.
   if(k==='measure'){if(auto(1.4))st.scan=Math.min(1,st.scan+dt/4);else if(ctx.idle()>8&&st.t>8)ctx.hint('Drag across the part, or use the slider.');if(st.scan>=1)measured();else if(st.scan>0&&Math.random()<dt*14)snd.tick({gain:.03})}
   const lit=k==='measure'||k==='shape'?1:0;B.scan.value.set(-58+116*st.scan,damp(B.scan.value.y,lit,6,dt));if(k==='shape'&&(auto(4.6)))toOrder();
   // The order appears one part at a time.
   sheet.visible=k==='order';if(k==='order'){if(st.t>2.2)st.made=Math.min(order.qty,st.made+dt*5.5);const n=Math.floor(st.made);if(n!==st.n){st.n=n;if(n)snd.tick({gain:.06})}sheet.u.made.value=st.made;sheet.fill.count=n;if(st.made>=order.qty&&!st.done){st.done=true;ctx.stamp(`Mount cracked. Make ${order.qty}.`);ctx.done()}}
   if(k!=='hole'&&k!=='through'&&k!=='find')gate.visible=false;st.lens=damp(st.lens,place()==='hub'?1:0,2.4,dt);
   L.update(dt);B.root.visible=eye.cam.position.length()<16;sc.environmentIntensity=k==='hole'||k==='through'?1.7:1.1;L.tick();
   wind.set({gain:inside&&k!=='fly'?.012:.05,freq:360+80*Math.sin(time*.4)});blades.set({gain:inside&&k!=='fly'?0:.03*Math.pow(.5+.5*Math.cos(L.list[1].angle*3),4),freq:240});hum.set({gain:inside?.022:0});motor.set({gain:k==='turn'?Math.min(.16,Math.abs(st.v)*.05):0,rate:1.2})}
 }
 function seatOf(){return [Math.cos(where.motor)*.76,Math.sin(where.motor)*.76+.05,.34]}
 function crackTip(){A.body.updateWorldMatrix(true,false);return A.body.localToWorld(V(.042,.028,-.03))}
}
