import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {room} from '../engine/surfaces.js';
import {neutral} from '../engine/brand.js';
import {model} from '../engine/load.js';
import {gridFloor,hall} from '../engine/forge.js';
import {seats} from '../../../src/vision15.js';
import * as sim from '../sim/moon.js';
import {makeLand,makeEarth,toSun} from './moon-land.js';
import {makeOutside,roverAt,face0,homeAt,jammed,facing} from './moon-out.js';
import {makeMoonMill} from './moon-mill.js';
import {makeHall,seatAt} from './moon-hall.js';

// Where nothing can be delivered, and then the end of the whole walk. A rover's bearing
// has seized. A FORGE mill stands next to it, but whoever runs it from Earth hears of
// trouble 1.3 seconds late and answers 1.3 seconds later still. So the mill decides for
// itself. Three places to stand: outside, in the mill, and in the control room on Earth.
// Then the honest part: none of it exists, and three people are missing. sim/moon.js.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(u*6-15)+10)},s1=n=>n.toFixed(1),mm=n=>`${Math.round(n)} mm`;
const seen=Math.round(sim.feed*sim.there),perfect=Math.round(sim.plough(0)),big=(sim.aim[0]-sim.part.seat[0]).toFixed(3);
const lines={
 arrive:['Nothing can be delivered here. One rover has stopped.','Its panel no longer turns with the Sun.'],
 stuck:['Its panel must follow the Sun. The cold has seized one bearing.','At 100 below, its mount shrank and gripped the bearing.'],
 next:['It needs one new part. There is a mill next door.','A small FORGE mill and some metal. Nobody is there to run it.'],
 run:['Run it from Earth. Press STOP when the cutter breaks.','Press the amber button, or the space bar.'],
 sent:['Your STOP is on its way. The cutter is not waiting.','1.3 seconds to get there. 1.3 more to see what it did.'],
 many:['Nobody on Earth is fast enough. Let the mill decide.',`A perfect press still costs ${perfect} mm. The messages alone take ${s1(sim.back)} seconds.`],
 hand:['One last message: from now on, decide for yourself.','After this, nobody on Earth has to be awake.'],
 self:['Same cut. The same cutter breaks.','The break is slowed down 18 times.'],
 held:[`It felt the break and stopped by itself. ${s1(sim.nick)} mm.`,'The amber line is what the same break cost from Earth.'],
 make:['It changes the cutter and finishes the part. Nobody tells it to.','Sped up. The path is a real one.'],
 size:[`The seat measures ${sim.aim[0].toFixed(3)} mm. That is ${big} too big, on purpose.`,'The bearing has to go in warm and work in the cold.'],
 cold:['Outside it is 100 below. The cold closes it to a perfect fit.','Drag it. The gap is drawn 100 times too big.'],
 wrong:['Cut as on Earth, it squeezes the bearing and jams.','That is what stopped the rover.'],
 fitted:['The arm has fitted it. Now try the mast again.','Press the rover, or the button.'],
 free:['Same loop. Different machine. Nobody had to be fast.','It felt the trouble, measured it, put it right and carried on.'],
 none:['None of this exists yet.','No rover, no mill on the Moon. This is where it could lead.'],
 team:['It starts with one part nobody can get, and three people.','FORGE is an idea today. The three lit places are open.'],
 last:['Which of the three is yours?','FORGE is an idea today. The three lit places are open.']
};
const jobs={robotics:['Robotics','One arm, one mill, ten shapes','128 more hours in a week'],machining:['Machining','Cut the ten hardest of 100 parts','Rules software can follow'],software:['Software','Predict how to hold a new part','Minutes of attention, not hours']};
export async function make(ctx){
 const {rend,small,still,eye,sound:D}=ctx,[land,earth,mill]=await Promise.all([makeLand(),makeEarth(),makeMoonMill(ctx)]);
 // Outside ------------------------------------------------------------------------
 const A=new T.Scene();A.background=new T.Color(0x03070b);A.environment=hall(rend);A.environmentIntensity=.55;A.add(land.disc,land.land,land.rocks,earth.mesh);
 const out=await makeOutside(ctx,land),{parts:rocks}=await model('moon-out.glb');A.add(out.G);land.addRocks([0,1,2,3].map(i=>rocks['rock'+i].geometry),[0,1,2,3].map(i=>rocks['pebble'+i].geometry));
 const sun=new T.SpotLight(0xf6faff,4.4,0,.2,0,0);sun.position.copy(toSun).multiplyScalar(90);sun.target.position.set(-.3,.9,-1);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);sun.shadow.camera.near=76;sun.shadow.camera.far=106;sun.shadow.bias=-.0003;sun.shadow.normalBias=.006;sun.shadow.radius=.5;sun.shadow.focus=.36;const sky=new T.HemisphereLight(0xcfe6f6,0x8ea3ae,.42),rim=new T.DirectionalLight(0xbfe6f0,.7);rim.position.set(5,5,-6);A.add(sun,sun.target,sky,rim);
 // The FORGE floor waits under the dust until the dust is gone.
 const floor=gridFloor({grid:1,fade:26});floor.position.y=-.05;floor.visible=false;A.add(floor);
 // The control room and the end, with the mill's picture on a big screen ---------------
 const rw=small?800:1280,rt=new T.WebGLRenderTarget(rw,rw*9/16,{type:T.HalfFloatType,samples:4}),cam2=new T.PerspectiveCamera(30,16/9,.15,60),H=await makeHall(ctx,rt.texture);
 const p3=V(),st={phase:'arrive',t:0,step:0,view:'outside',mine:false,run:0,broke:sim.breaks[0],result:null,mode:'cut',tries:0,temp:20,earthly:false,byHand:false,yaw:jammed,strain:9,slow:1,z:34,free:0,roll:0,gone:0,team:0,look:null,seen:new Set(),alone:false,done:false,dim:1,hush:0,clock:0,toured:false};
 // Shots. Every place has a few; the story picks one, and a hand can always pick another place.
 // In a narrow window the words reach further across, so the picture moves over.
 const over=(x=0,more=.055)=>({get 0(){return x+(innerWidth<1000?more:0)},1:0}),low=()=>innerHeight<700;
 const far={near:.12,far:14000,shift:over()},at=(x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),face0).add(roverAt),arr=v=>v.toArray(),inA=(e,a,f,o)=>shotOf(e,a,f,{up:.3,tall:.6,...far,...o}),inB=(e,a,f,o)=>shotOf(e,a,f,{up:.2,tall:.35,near:.08,far:60,shift:over(),...o}),inC=(e,a,f,o)=>shotOf(e,a,f,{up:.3,tall:.9,near:.2,far:260,shift:over(),...o});
 const shots={
  wide:inA([1.6,1.9,10.2],[.35,1.75,-1],36),wide2:inA([1.3,1.8,9.2],[.35,1.7,-1],36),rover:inA([1.6,3.1,6.7],[1.65,1.45,.2],34,{tall:.72,up:.27}),joint:inA(arr(at(.95,1.45,.4)),arr(at(0,.86,.12)),24,{near:.05}),home:inA([-.75,2.1,4.2],[-1.85,2.12,-2.6],38),both:inA([.6,2,8.4],[.1,1.7,-1],36),sail:inA([-1.2,1.5,6.6],[1.2,1.55,.1],34,{tall:.72,up:.27}),none:inA([1.9,3,11.8],[.35,1.4,-1],36),
  watch:inB([1.35,2.7,4.4],[.02,.12,-.02],30),near:inB([.75,1.35,2.6],[-.12,.22,.05],30),save:inB([1.0,1.85,2.5],[.0,.1,.12],32),build:inB([1.6,1.75,2.7],[0,.1,0],30),probe:inB([1.1,1.45,2.05],[.02,.2,0],30),cold:inB([.45,1.75,1.75],[0,.18,0],28,{tall:.4,up:.34}),
  signal:inC([.3,2.75,9.4],[.1,1.95,-1],38,{shift:over(.045)}),order:inC([.2,2.4,8],[.1,1.75,-1],38,{shift:over(.075,.02)}),
  team:inC([0,6,15],[0,1.1,-.2],36,{shift:over(.062,.008),tall:1.25}),robotics:inC([-7,2.7,5.6],[-3.9,1.05,-.4],36),machining:inC([3.1,2.9,5],[.1,1.1,-3.2],36),software:inC([1.6,2.6,6.6],[4,1.5,-.4],36)};
 const spaceOf={outside:'A',mill:'B',signal:'C',team:'C'};let space='A',swap=null;
 // The shot each place shows when somebody walks into it at this moment.
 const stand={outside:()=>({arrive:'wide2',stuck:'rover',next:'home',fit:st.step>1?'sail':'joint',free:'sail',none:'none'})[st.phase]||'both',mill:()=>({run:'watch',late:'save',hand:'save',self:st.step?'save':'near',make:'build',size:st.step>1?'cold':'probe'})[st.phase]||'build',signal:()=>'signal',team:()=>st.look||'team'};
 // Go to a place. Between places the picture dips to dark, inside one the camera glides.
 function show(view,shot,secs=2.4,from=null){
  const to=spaceOf[view],s=shots[shot],into=()=>{space=to;H.show(view==='team'?'team':'control');if(from&&!still){eye.cut(shots[from]);eye.go(s,secs)}else eye.cut(s);if(to==='B')mill.begin();else room.boxed.value=0};st.view=view;
  if(to!==space||(to==='C'&&(view==='team')!==H.team.visible)){if(still)into();else swap=into}else eye.go(s,still?0:secs)}
 const cut=(view,shot,secs,from)=>{if(!st.mine||st.view===view)show(view,shot,secs,from)};
 const say=k=>ctx.say(lines[k][0],k==='run'&&small?'Press the amber button.':lines[k][1]),go=p=>{const was=st.view;st.phase=p;st.t=0;st.step=0;if(PH[p].home!==was)st.mine=false;PH[p].enter?.()},calm=n=>ctx.idle()>n,step=(n,t)=>st.step===n-1&&st.t>=t&&(st.step=n);
 // Sound ---------------------------------------------------------------------------
 const hum=D.loop('spindle',{gain:0,rate:.8}),bite=D.loop('cut',{gain:0,rate:.9}),bed=D.note({freq:55,gain:0,partials:[[1,1],[2,.35],[3,.12]]}),good=()=>{D.hit([[523,1.2,.3],[784,1.4,.24]],{gain:.12})};
 // The steps ------------------------------------------------------------------------
 const PH={
  arrive:{home:'outside',enter(){st.yaw=jammed;st.free=st.roll=st.gone=st.team=0;st.alone=false;st.look=null;out.free(false);out.fitted(false);out.drive(0);show('outside','wide2',7,'wide');say('arrive')},tick(){if(st.t>6.2&&calm(6))go('stuck')}},
  stuck:{home:'outside',enter(){cut('outside','rover',2.6);say('stuck');st.strain=-1.6},tick(){if(step(1,4.2)){cut('outside','joint',2.2);st.strain=-1.2}if(st.t>9&&calm(6))go('next')}},
  next:{home:'outside',enter(){cut('outside','home',2.8);say('next')},tick(){if(st.t>5.2&&calm(5))go('run')}},
  run:{home:'signal',enter(){cut('signal','signal',2.4,'order');say('run');mill.blank();mill.bits('rough');mill.fit(0,0);H.order(null);Object.assign(st,{run:0,result:null,mode:'cut',alone:false,z:34,pressed:0,slow:1,broke:sim.breaks[ctx.film||st.tries%2===0?0:1]})},
   tick(dt){if(st.t>1)st.run+=dt;const r=st.result;mill.J.broke=st.broke;mill.J.stop=r?r.stopAt:Infinity;const was=mill.J.limp;mill.to(st.run);if(mill.J.limp&&!was)D.play('snap1',{gain:.26});
    if(!r&&st.run>st.broke+(ctx.film||calm(6)?sim.quick:3))press();
    if(r){const go_=st.run-r.pressed;H.order(go_<sim.there?go_/sim.there:null);if(go_>=sim.there&&!r.there){r.there=1;D.tick({gain:.14})}if(go_>.45&&step(1,0))say('sent')}
    if(r&&st.run>=r.stopAt){st.mode='stopped';D.thud({gain:.2});go('late')}}},
  late:{home:'signal',enter(){H.order(null);const r=st.result,n=Math.round(Math.min(sim.across,r.mm));st.cost=n;mill.far.done(n/sim.across);
    if(r.good)ctx.say('You stopped a good part. The cutter had not broken yet.','Try again, and wait for the break.');else ctx.say(r.mm>=sim.across?'Your STOP took 1.3 seconds to arrive. The cutter ran right through.':`Your STOP took 1.3 seconds to arrive. The cutter ran on ${n} mm.`,r.early?'You pressed before you saw it break. Still too late.':`It had already cut ${seen} mm before you saw it break.`)},
   tick(){if(step(1,.8)){mill.blow();D.play('hiss2',{gain:.05})}if(step(2,4.4))say('many');
    // A press with no human delay at all, played over and over: the news, the STOP, and what the cutter does meanwhile.
    if(st.step>1){const u=((st.t-5)%4.4)/sim.there;st.show=clamp(u,0,2)*seen;H.order(u<0||u>2?null:u%1,u<1);mill.far.done(st.show/sim.across)}if(st.step>1&&st.t>15.3&&calm(8))go('hand')}},
  hand:{home:'signal',enter(){st.show=0;mill.far.done(st.cost/sim.across);cut('signal','order',2);say('hand');st.alone=true;D.play('latch2',{gain:.24})},tick(){const u=(st.t-.5)/sim.there;H.order(u>=0&&u<=1?u:null);if(u>1&&step(1,0)){D.tick({gain:.16});good()}if(st.t>3.4)go('self')}},
  self:{home:'mill',enter(){st.alone=true;st.mode='cut';cut('mill','near',2.2);mill.blank();mill.bits('rough');mill.fit(0,0);mill.far.done((st.cost||Math.round(sim.plough(sim.quick)))/sim.across);st.z=34;st.broke=sim.breaks[1];st.run=st.broke-(still?.8:2.6);mill.to(st.run);say('self')},
   tick(dt){st.slow=st.run>st.broke-.03&&st.run<st.broke+sim.onSpot?.055:1;if(st.step<1){st.run=Math.min(st.run+dt*st.slow,st.broke+sim.onSpot);mill.J.broke=st.broke;const was=mill.J.limp;mill.to(st.run);if(mill.J.limp&&!was)D.play('snap1',{gain:.2,rate:.6});
     if(st.run>=st.broke+sim.onSpot-1e-6){st.step=1;st.t=0;st.mode='stopped';mill.near.done(sim.nick/sim.across);D.play('brake1',{gain:.14});good();cut('mill','save',1.8);say('held')}}
    else{if(step(2,2.6)){mill.blow();D.play('hiss1',{gain:.1})}if(st.t>5.6&&calm(5))go('make')}}},
  make:{home:'mill',enter(){say('make');for(const t of [mill.scar,mill.far,mill.near])t.done(0);const M=mill.M;M.restart();M.jump(M.before(4));M.R.speed=1;cut('mill','build',7)},
   tick(dt){const M=mill.M,end=M.run.total;M.R.speed+=(44-M.R.speed)*Math.min(1,dt*1.3);if(still)M.R.speed=400;if(M.time<end){M.advance(dt*M.R.speed);M.upload()}if(st.t>9.5||(M.time>=end&&st.t>4)){M.jump(end);M.upload();return go('size')}mill.bits(M.opNow<0?'rough':M.ops[M.opNow].tool)}},
  size:{home:'mill',enter(){for(const t of [mill.scar,mill.far,mill.near])t.done(0);if(mill.M.time<mill.M.run.total){mill.M.jump(mill.M.run.total);mill.M.upload()}mill.bits('probe');mill.blow();D.play('hiss1',{gain:.1});cut('mill','probe',2.2);st.z=60;st.temp=20;st.earthly=st.byHand=false;st.down=0;say('size')},
   tick(dt){if(step(1,2.4))D.ring({gain:.08});st.z=st.t<3.8?lerp(60,18,ease((st.t-.7)/1.5)):lerp(18,96,ease((st.t-3.8)/1));if(step(2,4.6)){cut('mill','cold',1.8);D.play('latch1',{gain:.12})}if(st.step>1){st.down=ease((st.t-4.6)/1.2);if(step(3,6)){say('cold')}if(st.t>6.4&&!st.byHand&&st.temp>sim.cold){st.temp=Math.max(sim.cold,st.temp-dt*42);if(st.temp<=sim.cold)good()}}
    if(st.step>2&&st.t>12.6&&calm(7)){if(st.earthly)return seat(false);go('fit')}}},
  fit:{home:'outside',enter(){cut('outside','joint',.1);st.yaw=jammed;out.fitted(true);say('fitted')},tick(){if(st.step<1&&st.t>2.6&&(ctx.film||calm(7)))turn();if(st.step===1&&step(2,0)){cut('outside','sail',3.2)}if(st.step>1){st.free=clamp((st.t-.4)/3.4,0,1);st.yaw=lerp(jammed,facing,ease(st.free));if(st.free>=1)go('free')}}},
  free:{home:'outside',enter(){st.yaw=facing;st.free=1;out.free(true);D.play('latch1',{gain:.1});good();say('free');cut('outside','sail',2);ctx.stamp(`${sim.aim[0].toFixed(3)} for the cold. Made on the Moon.`)},tick(dt){if(st.t>2)st.roll=Math.min(1.5,st.roll+dt*.3*ease((st.t-2)/1.5));if(st.t>10.2&&calm(7))go('none')}},
  none:{home:'outside',enter(){st.yaw=facing;st.free=1;cut('outside','none',11);say('none');D.play('hiss2',{gain:.04})},tick(){st.gone=clamp((st.t-.6)/4.2,0,1);if(st.t>11.4&&calm(7))go('team')}},
  team:{home:'team',enter(){st.look=null;st.t=0;st.toured=false;show('team','team',3,null);say('team');good()},tick(){st.team=clamp(st.t/3,0,1);if(st.t>2.4&&!st.done){st.done=true;ctx.done()}
    // Nobody touches anything: each place is visited once.
    if(!st.toured&&st.t>9&&calm(8)){const i=Math.floor((st.t-9)/7),k=['robotics','machining','software'][i]??null;if(k!==st.look){visit(k);if(!k){st.toured=true;say('last')}}}}}
 };
 function press(){if(st.phase!=='run'||st.result||st.t<1.1)return;st.pressed=1;st.tries++;D.thud({gain:.34});D.play('clamp1',{gain:.12});st.result={...sim.late(st.broke,st.run),pressed:st.run}}
 function seat(earthly){st.earthly=earthly;if(earthly){st.byHand=true;st.temp=sim.cold;D.thud({gain:.2});say('wrong')}else{D.ring({gain:.08});say('cold')}st.t=Math.max(7,Math.min(st.t,8))}
 function turn(){if(st.phase!=='fit'||st.step)return;st.step=1;st.t=0;D.note&&bed.set({gain:.05,freq:46});D.play('rail',{gain:.05,rate:.6})}
 function visit(k){st.look=k;D.tick({gain:.08});eye.go(shots[k||'team'],still?0:2.2);if(!k)return say('team');const s=seats.find(q=>q.key===k);st.seen.add(k);ctx.say(s.title,`${s.name}. You would own ${s.own[0].toLowerCase()}${s.own.slice(1)}`)}
 const next=()=>({arrive:'stuck',stuck:'next',next:'run'})[st.phase],room3=()=>sim.slack(st.earthly?sim.part.seat[0]:sim.aim[0],st.temp),share=()=>Math.max(0,Math.cos(facing-st.yaw)),lost=`${Math.round(100*sim.share(sim.since(jammed-facing)))}%`;
 // Where a point of the mill (its own units) is, for a label: in the mill itself, or on the screen.
 const pinAt=(x,y,z)=>{const p=V(x,y,z);if(space!=='C')return p;p.project(cam2);return H.onScreen(p.x/2+.5,p.y/2+.5)};
 const list=[['outside','Outside'],['mill','Mill'],['signal','Signal']],list2=[['team','All'],...Object.entries(jobs).map(([k,j])=>[k,j[0]])],atEnd=()=>st.phase==='team';
 // Going on is the main thing to do at the end, so it wears the main colour.
 const css=document.createElement('style');css.textContent='[data-scene=moon] :is(#c-stop,#c-self,#c-plan){background:var(--accent);color:#04231d}[data-scene=moon] :is(#c-self,#c-plan):hover{background:#7bf3dc}[data-scene=moon] #c-stop{background:var(--warn);color:#2b1603}';document.head.append(css);
 const looks={A:{exposure:1.12,bloom:.05,occlusion:.6,vignette:.2,grain:.6,contrast:1.06,aperture:.002,maxBlur:.003},B:{exposure:1.3,bloom:.05,occlusion:.9,vignette:.24,aperture:.012,maxBlur:.007},C:{exposure:1.3,bloom:.07,aperture:.003,maxBlur:.004,vignette:.2}};
 const S0={get scene(){return space==='A'?A:space==='B'?mill.scene:H.scene},shots,start:'wide',limits:{x:.5,y:.2,zoom:.35},st,go,mill,H,out,land,A,length:110,
  look:()=>({...looks[space],exposure:looks[space].exposure*(.02+.98*st.dim)}),
  hero:()=>space==='B'?V(0,.1,0):space==='C'?H.hero():out.rover.position.clone().setY(1),
  back:{how:'The mill would sit in a sealed drum of dry gas, so grease, chips and coolant behave much as on Earth. It starts from a block close to shape, because every kilogram is flown in. It feels its own cutter, and stops itself.',
   hard:'Stopping is easy. Deciding what to do next is not. Outside the drum there is no air, so heat leaves only through the cold jaws. Moon dust ruins seals. A mill light enough to fly shakes more. None of this is solved.',
   worth:'The Space Station kept about 13,000 kg of spares on board, and was expected to need about 450 kg a year. You cannot pack every spare for the Moon. You could pack metal and send files.',
   links:[['Read the plan','../#vision'],['See the first step','../#phase1'],['The Moon in numbers','https://science.nasa.gov/moon/facts']]},
  controls:[
   {id:'cold',type:'range',label:'Temperature outside',min:sim.cold,max:20,step:1,get:()=>Math.round(st.temp),set:v=>{st.byHand=true;st.temp=v;st.t=Math.max(7,Math.min(st.t,8))},text:()=>`${Math.round(st.temp)} °C`.replace('-','−'),when:()=>st.phase==='size'&&st.step>2},
   {id:'on',type:'button',label:'Go on',text:()=>({arrive:'Look closer',stuck:'Make a new one',next:'Run the mill'})[st.phase]||'Go on',run:()=>go(next()),when:()=>!!next()},
   {id:'stop',type:'button',label:'STOP',run:press,when:()=>st.phase==='run'&&!st.result},
   {id:'self',type:'button',label:'Let the mill decide',run:()=>go('hand'),when:()=>st.phase==='late'},{id:'again',type:'button',label:'Try again',run:()=>go('run'),when:()=>st.phase==='late'},
   {id:'earth',type:'button',label:'Cut it as on Earth',text:()=>st.earthly?'Cut it for the cold':'Cut it as on Earth',run:()=>seat(!st.earthly),when:()=>st.phase==='size'&&st.step>2},{id:'fit',type:'button',label:'Fit it',run:()=>go('fit'),when:()=>st.phase==='size'&&st.step>2&&!st.earthly},
   {id:'turn',type:'button',label:'Turn the mast',run:turn,when:()=>st.phase==='fit'&&!st.step},
   {id:'plan',type:'button',label:'Read the plan',run(){location.href='../#vision'},when:atEnd},{id:'walk',type:'button',label:'Start the walk again',run(){ctx.go('ridge')},when:atEnd},{id:'moon',type:'button',label:'Back to the Moon',run:()=>go('arrive'),when:()=>atEnd()&&!small}],
  views:{get list(){return atEnd()?list2:list},get:()=>atEnd()?st.look||'team':st.view,set(v){if(atEnd()){st.toured=true;visit(v==='team'?null:v);return}if(v===st.view)return;st.mine=true;show(v,stand[v](),2)}},
  rows(){const p=st.phase;
   if(p==='arrive')return [['Distance from Earth',`${sim.far.toLocaleString('en-US')} km`],['Flying in one mount, estimated',`About $${(Math.round(sim.freight/5e4)*5e4).toLocaleString('en-US')}`]];
   if(p==='stuck'||p==='next')return [low()?0:['Stuck for',`${s1(sim.since(jammed-facing))} days`],['Sunlight on the panel',lost,'bad'],['No sunlight in',`${s1(sim.dark-sim.since(jammed-facing))} days`,'bad']].filter(Boolean);
   if(p==='run'||p==='late'||p==='hand'){const r=st.result,n=p==='run'?Math.min(sim.across,Math.max(0,(Math.min(st.run,r?.stopAt??1e9)-st.broke)*sim.feed)):st.cost;return [['News arrives after',`${s1(sim.there)} s`],['Your STOP arrives after',`${s1(sim.there)} s`],['The cutter ran on',n>0?mm(n):'Not broken yet',n>0?'bad':'']]}
   if(p==='self'||p==='make')return [['News arrives after','No wait'],['Its own STOP arrives after',`${sim.onSpot} s`],['The cutter ran on',p==='self'&&!st.step?'Not broken yet':`${s1(sim.nick)} mm`,p==='self'&&!st.step?'':'good']];
   if(p==='size'){const g=room3(),fine=Math.abs(g)<.0008;return [['Seat, cut in the warm',`${(st.earthly?sim.part.seat[0]:sim.aim[0]).toFixed(3)} mm`],low()?0:['Bearing',`${sim.part.bearing.most.toFixed(3)} mm`],...(st.step>1?[[g<-.0008?'Squeezed by':'Room left',`${Math.abs(g).toFixed(3)} mm`,g<-.0008?'bad':fine?'good':'']]:[])].filter(Boolean)}
   if(p==='fit'||p==='free'||p==='none')return p==='none'?[]:[['Sunlight on the panel',`${Math.round(share()*100)}%`,share()>.99?'good':'bad'],['Help from Earth',p==='free'?'One message':'One message'],['The cutter ran on',`${s1(sim.nick)} mm`,'good']];
   if(st.look)return [['First job',jobs[st.look][1]],['What it opens',jobs[st.look][2]]];
   return seats.map(s=>[s.name,'Open','good'])},
  // Where the lost length came from: each wait starts where the one before it ended.
  panel(){const r=st.result;if(st.phase!=='late'||!r||r.early||r.good||low())return null;const l=sim.legs(r.react),all=l.news+l.you+l.stop,bar=(n,a,b)=>`<p>${n}<span><i class="down" style="left:${a/all*100}%;width:${Math.max(1.5,b/all*100)}%"></i></span></p>`;return {html:`<div class="lanes">${bar('News',0,l.news)}${bar('You',l.news,l.you)}${bar('STOP',l.news+l.you,l.stop)}</div>`}},
  pins(){const p=st.phase;if(st.dim<.7)return [];
   if(space==='A'){if(st.gone>.05)return [];const top=V(homeAt.x+.1,3.95,homeAt.z);
    if(p==='arrive')return [{at:top,text:'FORGE mill',kind:'good',up:26},{at:out.rover.localToWorld(V(0,2.75,.12)),text:'Rover, stopped',kind:'bad',up:22}];
    if(p==='stuck')return st.view==='outside'&&st.step?[{at:out.rover.localToWorld(V(.026,.79,.12)),text:'Seized',kind:'bad',up:64}]:[{at:out.tip(1,V()),text:'The Sun',kind:'good',up:18},...(small?[]:[{at:out.rover.localToWorld(V(0,2.75,.12)),text:`${lost} of the Sun`,kind:'bad',up:20}])];
    if(p==='run'||p==='late'||p==='hand')return [{at:top,text:'The cutter is in here',up:26}];
    if(p==='fit'&&!st.step&&eye.shot===shots.joint)return [{at:out.rover.localToWorld(V(.026,.79,.12)),text:'New mount',kind:'good',up:64}];
    if((p==='fit'||p==='free')&&!small)return [{at:out.rover.localToWorld(V(0,2.75,.12)),text:`${Math.round(share()*100)}% of the Sun`,kind:share()>.99?'good':'bad',up:20}];return []}
   if(space==='B'||space==='C'&&!atEnd()){const l=[],J=mill.J;
    if(space==='C'){l.push({at:H.earth,text:'Earth',up:p==='run'?20:20},{at:H.moon,text:'Moon',up:20,off:innerWidth>760&&innerWidth<1000});const u=p==='late'&&st.step>1?((st.t-5)%4.4)/sim.there-1:st.result&&p==='run'?(st.run-st.result.pressed)/sim.there:p==='hand'?(st.t-.5)/sim.there:-1;if(u>.12&&u<.88)l.push({at:H.at(u),text:p==='hand'?'AUTO':'STOP',kind:'good',up:20})}
    if((p==='run'||p==='late'||p==='hand')&&J.bad>1)l.push({at:pinAt(-.54+J.bad*.01,sim.row.deep*.01,mill.scarY),text:p==='run'?'Broken':p==='late'&&st.step>1?`Perfect press: ${mm(st.show||0)}`:mm(st.cost),kind:'bad',up:space==='C'?46:60});
    if(space==='B'&&p==='self'&&st.step)l.push({at:V(-.54+sim.nick*.01,.29,.33),text:`Itself: ${s1(sim.nick)} mm`,kind:'good',up:70},{at:V(-.54+(st.cost||112)*.01,.29,.4),text:`From Earth: ${st.cost||112} mm`,kind:'bad',up:46});
    if(space==='B'&&p==='size')if(st.step>=1&&st.t<4.4)l.push({at:V(.21,.27,0),text:`${sim.aim[0].toFixed(3)} mm`,kind:'good',up:50});else if(st.down>.99){const g=room3();l.push({at:V(.2,.3,-.05),text:Math.abs(g)<.0008?'Fits':g<0?`Squeezed ${Math.abs(g).toFixed(3)} mm`:`${g.toFixed(3)} mm of room`,kind:Math.abs(g)<.0008?'good':'bad',up:50})}
    return l}
   if(atEnd()&&st.team>.6)return [...(st.look?[]:[{at:H.part.clone().setY(1.75),text:'One part',up:16}]),...Object.keys(jobs).filter(k=>!st.look||k===st.look).map(k=>({at:H.spots[k].ring.getWorldPosition(V()).setY(st.look?1.25:1.75),text:st.look?'Open place':jobs[k][0],kind:'good',up:18}))];
   return []},
  enter({from}={}){eye.cut(shots.wide);go('arrive')},
  exit(){room.boxed.value=0},
  dispose(){css.remove();rt.dispose();out.dispose();for(const s of [A,mill.scene,H.scene])s.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat())if(m?.isShaderMaterial)m.dispose()})},
  press(p){const near=(c,r)=>p.ray.ray.distanceToPoint(c)<r;
   if(space==='A'){if(st.phase==='arrive')return go(near(V(homeAt.x,2,homeAt.z+1),1.5)?'next':'stuck');if(st.phase==='stuck'){if(near(V(homeAt.x,2,homeAt.z+1),1.5))return go('next');if(st.strain>1.6||st.strain<-1)st.strain=-.001;return}if(st.phase==='next')return go('run');if(st.phase==='fit')return turn();return}
   if(space==='C'&&!atEnd()){if(p.ray.intersectObjects(H.hit)[0]||near(H.knob.getWorldPosition(V()),.45)){if(st.phase==='run')return press();if(st.phase==='late'&&st.step>1)return go('run')}return}
   if(atEnd()){st.toured=true;let best=null,d=2.1;for(const k in seatAt){const q=p.ray.ray.distanceToPoint(p3.copy(seatAt[k]).setY(1));if(q<d){d=q;best=k}}if(best!==st.look)visit(best)}},
  hover(p){const near=(c,r)=>p.ray.ray.distanceToPoint(c)<r;if(space==='A')return ['arrive','stuck','next','fit'].includes(st.phase)&&(near(out.rover.position.clone().setY(1.4),1.2)||near(V(homeAt.x,2,homeAt.z+1),1.5))?'pointer':'';if(space==='C')return atEnd()?Object.values(seatAt).some(v=>near(p3.copy(v).setY(1),2.1))?'pointer':'':near(H.knob.getWorldPosition(V()),.45)?'pointer':'';return ''},
  key(e){if(e.key!==' '&&e.key!=='Enter')return false;if(st.phase==='run'){press();return true}if(st.phase==='late'){go('run');return true}if(next()){go(next());return true}if(st.phase==='fit'){turn();return true}return false},
  // Called once a frame, when the camera is final: the big screen's picture is drawn here.
  focus(cam){if(space==='C'&&H.control.visible){const s=shots[st.phase==='late'||st.phase==='hand'?'save':'watch'];cam2.position.lerp(s.eye,st.fast?1:.12);st.aim=(st.aim??s.at.clone()).lerp(s.at,st.fast?1:.12);st.fast=0;cam2.lookAt(st.aim);cam2.updateMatrixWorld();const t=rend.getRenderTarget();mill.begin();rend.setRenderTarget(rt);rend.render(mill.scene,cam2);rend.setRenderTarget(t);room.boxed.value=0}return undefined},
  update(dt,time){
   st.clock+=dt;st.t+=dt;if(swap){st.dim=Math.max(0,st.dim-dt/.22);if(!st.dim){swap();swap=null}}else st.dim=Math.min(1,st.dim+dt/.4);
   PH[st.phase].tick(dt);const p=st.phase,t=st.clock;
   // Outside. The panel strains against its bearing, gives up, and later turns.
   if(st.strain<3){if(st.strain<0&&st.strain+dt>=0&&p==='stuck'){D.play('rail',{gain:.05,rate:.5});D.hit([[52,.5,1],[77,.3,.5]],{gain:.2,snap:.05})}st.strain+=dt;const s=st.strain;if(p==='stuck')st.yaw=jammed-(s>0&&s<1.6?.05*Math.min(1,s*3)*(1-ease((s-1.1)/.4))+(still?0:.004*Math.sin(s*70)*(s<1.1)):0)}
   out.turn(st.yaw);out.aims(p==='stuck'&&!st.step||p==='fit'&&st.step>1||p==='free');if(Math.abs(out.driven-st.roll)>1e-5)out.drive(st.roll);if(space==='A'){out.mill.update(t,{phase:(t*.05)%1,mode:p==='arrive'||p==='stuck'||p==='next'?'idle':'running'});const k=p==='fit'?st.step>1?ease(st.t/2.4):0:['free','none'].includes(p)?1:.0,busy=p==='fit'||p==='free'||p==='none';out.arm.update(0,{pose:busy?[lerp(1.5,1.2,k),lerp(1.35,1.9,k),lerp(-.78,.9,k),0,0,0]:[1.25,1.75,.95+.05*Math.sin(t*.4),0,0,0]});
    const msg=p==='run'&&st.result?(st.run-st.result.pressed)/sim.there:p==='hand'?(st.t-.5)/sim.there:-1;out.ray.visible=['run','late','hand'].includes(p);out.message(msg>=0&&msg<=1?msg:null);
    // The light draws in, the dust goes, and what is left is a drawing on the FORGE floor.
    st.hush+=((st.view==='outside'&&[shots.rover,shots.sail].includes(eye.shot)?1:0)-st.hush)*Math.min(1,dt*2.5);const g=st.gone,U=land.U;U.reach.value=g>0?Math.exp(lerp(Math.log(9000),Math.log(3),ease(g*1.25))):2e4;U.edge.value=lerp(.12,.5,Math.min(1,g*2));U.lamp.value=(1-ease(g*1.6))*(1-.75*st.hush);const dusk=ease(g*1.3);sun.intensity=4.4*(1-dusk);sky.intensity=.42*(1-dusk);rim.intensity=.7*(1-dusk);A.environmentIntensity=.55*(1-dusk);earth.U.on.value=1-ease(g*2);const solid=g<.8;land.disc.visible=land.land.visible=land.rocks.visible=out.G.visible=solid;floor.visible=g>=.8;floor.userData.uniforms.uFade.value=lerp(3,34,ease((g-.8)*5));out.hush(st.hush);out.lamp.intensity*=1-dusk;out.fadeOut(ease((g-.25)/.5));
    const h=lerp(6.6,3.2,ease((9-eye.cam.position.distanceTo(p3.set(1,1,0)))/6));sun.shadow.focus=Math.min(1,Math.atan(h/90)/sun.angle)}
   // In the mill, from wherever it is being watched.
   const J=mill.J,watched=space==='B'||space==='C'&&H.control.visible;if(watched){
    if(p==='make'){const q=mill.M.tip;mill.stand(q[0],q[1],q[2],dt,1)}else if(p==='size'){mill.stand(20.9,0,st.z,dt,0);mill.fit(room3(),st.down||0)}
    else{const stopped=st.mode==='stopped',up=p==='self'&&stopped?ease((st.t-1.6)/1.3)*50:p==='late'||p==='hand'?(p==='hand'?70:ease((st.t-.5)/1.2)*70):0;mill.stand(J.x,J.y,J.z+up,dt*(p==='self'?Math.max(.12,st.slow):1),stopped||!['run','self'].includes(p)?0:1,J.limp?1:0)}
    mill.chips(dt*(p==='self'&&st.slow<1?.1:1));mill.M.update(dt)}
   if(space==='C'){H.stream(st.run,p==='run'?st.broke:st.result?st.broke:1e9,st.result?.stopAt??1e9,p==='run');H.update(dt,t,{pressed:p==='run'&&st.result&&st.run-st.result.pressed<.6,alone:st.alone,places:st.team,look:st.look})}
   const heard=space==='B'?1:space==='C'&&!atEnd()?.45:0,cutting=p==='run'&&st.mode==='cut'&&st.t>1||p==='self'&&!st.step||p==='make';hum.set({gain:.09*heard*(cutting?1:.2),rate:.8*(st.slow<1&&p==='self'?.35:1)});bite.set({gain:cutting?heard*(J.limp?.16*(.55+.45*Math.sign(Math.sin(t*46))):.07):0,rate:J.limp?.6:.95});if(!(p==='fit'&&st.step>1))bed.set({gain:space==='A'?.012:0,freq:55})}
 };
 // Build every program now, so nothing stalls at a change of place.
 cam2.position.copy(shots.watch.eye);st.fast=1;out.fadeOut(.5);floor.visible=true;for(const s of [mill.scene,H.scene,A]){neutral(s)();try{await rend.compileAsync(s,cam2)}catch{}}out.fadeOut(0);floor.visible=false;H.show('control');mill.blank();mill.bits('rough');
 return S0
}
