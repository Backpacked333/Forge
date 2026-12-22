import * as T from 'three';
import {surface,dress,dressAll,room} from '../engine/surfaces.js';
import {shotOf} from '../engine/camera.js';
import {model} from '../engine/load.js';
import {makeInside,MM} from './inside.js';
import {makeFloor,makeSpray,at as station} from './holdfloor.js';
import {makeTicks} from './ticks.js';
import {makeTumble} from '../sim/tumble.js';
import {happens,oval,spent,safe,seatAt,plan,ticks} from '../sim/grip.js';

// Hold it. Slide the block down between the jaws, turn the handle, let the cutter
// go. A bad grip throws the block, hits the jaw, or looks perfect until the jaws
// open. Then all 400 grips are cut on one floor. The sums are in sim/grip.js.
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,tau=Math.PI*2,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},V=(...a)=>new T.Vector3(...a);
const turnOf=F=>F/22*tau,screwY=-.5,drum0=.14;
export async function make(ctx){
 const [M,kit,parts]=await Promise.all([makeInside(ctx),model('hold.glb'),model('part.glb')]),K=kit.parts,{scene:mill,S,R,L}=M;
 // Two scenes can ask for the inside of the mill at once, so keep a copy of our own.
 const box=M.box.clone(true);mill.remove(M.box);mill.add(box);box.getObjectByName('jawL').visible=box.getObjectByName('jawR').visible=false;
 const F=await makeFloor(ctx,K);
 // The vise ---------------------------------------------------------------
 const own=n=>{const o=K[n].clone(true);o.position.set(0,0,0);o.scale.setScalar(10);dressAll(o);return o};
 const back=new T.Group(),front=new T.Group(),plain=own('jaw'),cut=own('jawCut');back.add(own('jaw'));front.add(plain,cut);front.rotation.y=Math.PI;cut.visible=false;mill.add(back,front);
 const bars=[own('parallel'),own('parallel')];mill.add(...bars);
 const handle=new T.Group(),drum=new T.Group(),arrow=own('arrow');handle.position.set(0,screwY,1.08);handle.add(drum,arrow);drum.add(own('crank'),own('collar'));mill.add(handle);
 const scaleT=(()=>{const c=document.createElement('canvas');c.width=4096;c.height=512;const g=c.getContext('2d');g.fillStyle='#14161a';g.fillRect(0,0,4096,512);g.fillStyle='#f2efe6';g.textAlign='center';g.font='600 176px Manrope,Arial';for(let k=0;k<=20;k++){const x=(k+.5)/22*4096,big=k%2===0;g.fillRect(x-(big?6:4),0,big?12:8,big?150:92);if(big)g.fillText(k,x,330)}g.font='600 96px Manrope,Arial';g.fillText('kN',21.5/22*4096,330);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
 const band=new T.Mesh(new T.CylinderGeometry(.208,.208,.224,96,1,true).rotateX(Math.PI/2),dress(new T.MeshStandardMaterial({map:scaleT,metalness:.2,roughness:.42}),{wear:.25,scale:6,key:'force'}));band.position.z=.285;band.castShadow=true;drum.add(band);
 // The block: the real one the cutter eats, on the strip that gets thrown away.
 const block=new T.Group();mill.add(block);block.add(M.stock,M.foot);M.foot.visible=false;
 const turned={value:new T.Matrix4()},dressStock=M.metal.onBeforeCompile;M.metal.onBeforeCompile=s=>{dressStock(s);s.uniforms.turned=turned;s.fragmentShader=s.fragmentShader.replaceAll('viewMatrix*vec4(','viewMatrix*turned*vec4(').replace('#include <common>','#include <common>\nuniform mat4 turned;')};M.metal.customProgramCacheKey=()=>'stock that can fall';
 const strip=new T.Mesh(new T.BoxGeometry(1.1612,.0795,.9212),dress(new T.MeshStandardMaterial({color:0xb09c80,metalness:1,roughness:.5}),{wear:.3,tint:.12,brush:.7,scale:.9,key:'strip'}));strip.position.y=-.0503;strip.castShadow=strip.receiveShadow=true;
 const line=new T.Mesh(new T.BoxGeometry(1.1622,.0022,.9222),new T.MeshStandardMaterial({color:0x101214,roughness:.7}));line.position.y=-.0104;block.add(strip,line);
 // A heat number, punched into the end by the mill that rolled the bar.
 const stampT=(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='700 74px Plex,monospace';g.fillStyle='#0b0c0d';let x=10;for(const ch of '6061  H4 7719'){g.save();g.translate(x,84+Math.sin(x)*3);g.rotate(Math.sin(x*3)*.05);g.fillText(ch,0,0);g.restore();x+=39}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
 const mark=new T.Mesh(new T.PlaneGeometry(.36,.09),new T.MeshStandardMaterial({map:stampT,transparent:true,roughness:.8,opacity:.82,polygonOffset:true,polygonOffsetFactor:-2}));mark.rotation.y=-Math.PI/2;mark.position.set(-.5822,.17,.2);block.add(mark);
 // The grip it picks is the real vise again, set down on the floor for the close-up.
 const pick=new T.Group();{const a=own('jaw'),b=own('jaw'),w=.46;a.position.z=-w;b.position.z=w;b.rotation.y=Math.PI;const h=handle.clone(true),m=parts.parts.mount.clone(true);m.position.set(0,0,0);m.scale.setScalar(10);dressAll(m);m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});pick.add(a,b,h,m,strip.clone(),line.clone(),...bars.map((o,i)=>{const b=o.clone(true);b.position.set(0,-.09,i?.3:-.3);b.scale.y=8;return b}));pick.visible=false;F.scene.add(pick)}
 // The seat, drawn 1,000 times too far out of round, beside a true circle.
 const loop=(r,w,h,mat)=>{const n=180,p=new Float32Array((n+1)*4*3),ix=[];for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;ix.push(a,a+4,b,b,a+4,b+4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix);const m=new T.Mesh(g,mat);m.castShadow=true;m.frustumCulled=false;m.shape=f=>{for(let i=0;i<=n;i++){const t=i/n*tau,R=r+f(t);[[R-w,0],[R-w,h],[R,h],[R,0]].forEach(([q,y],k)=>p.set([Math.cos(t)*q,y,-Math.sin(t)*q],(i*4+k)*3))}g.attributes.position.needsUpdate=true;g.computeVertexNormals()};m.shape(()=>0);return m};
 const seat=new T.Group();seat.position.y=.283;seat.visible=false;block.add(seat);const true0=loop(.2125,.0035,.004,new T.MeshStandardMaterial({color:0x0c0d0f,roughness:.6})),ringM=surface('brass',{rough:.2,wear:.1}),free=loop(.21,.012,.05,ringM);seat.add(true0,free);
 // The 25 ticks from the reading bench: what the squeeze costs is struck off here.
 const ring=makeTicks({spent:0});ring.position.y=.2835;ring.glow=2;ring.visible=false;block.add(ring);
 // The window at the front, and the star the block leaves in it.
 const starT=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),q=(n,k)=>{const s=Math.sin(n*12.9+k*78.2)*43758.5;return s-Math.floor(s)};g.translate(512,512);g.strokeStyle='#fff';const rays=26;for(let i=0;i<rays;i++){const a=(i+q(i,1)*.7)/rays*tau,l=150+q(i,2)**2*330;let x=0,y=0,A=a;g.lineWidth=3.4;g.beginPath();g.moveTo(0,0);for(let d=0;d<l;d+=22){A=a+(q(i,d)-.5)*.35;x+=Math.cos(A)*22;y+=Math.sin(A)*22;g.lineTo(x,y)}g.stroke()}for(let k=0;k<7;k++){const r=26+k*k*6+k*18;g.lineWidth=2;for(let i=0;i<rays;i++)if(q(i,k+40)<.78-k*.07){const a=i/rays*tau,b=(i+1)/rays*tau;g.beginPath();g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(b)*r*(.94+q(i,k)*.12),Math.sin(b)*r);g.stroke()}}const f=g.createRadialGradient(0,0,0,0,0,60);f.addColorStop(0,'#fffd');f.addColorStop(1,'#fff0');g.fillStyle=f;g.fillRect(-60,-60,120,120);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 const star=new T.Mesh(new T.PlaneGeometry(3.4,3.4),new T.MeshBasicMaterial({map:starT,transparent:true,depthWrite:false,side:T.DoubleSide,color:0xd8dde0}));star.visible=false;star.position.z=5.56;mill.add(star);
 const sparks=makeSpray(420,{spark:true,size:.013});mill.add(sparks.mesh);const flash=new T.PointLight(0xff9a3c,0,9,2);mill.add(flash);
 const bit=M.bits.rough.clone(true);bit.scale.set(10,4,10);bit.visible=false;mill.add(bit);
 // What a thrown block can hit in here.
 const inMill=(x,y,z,o)=>{o.d=-1;o.x=o.z=0;o.y=1;const top=h=>{if(h-y>o.d&&h-y<.9){o.d=h-y;o.x=o.z=0;o.y=1}},ax=Math.abs(x);
  top(-4.5+Math.max(0,ax-3.4)*.78);if(ax<.62&&Math.abs(z)<1.1)top(-.03);if(Math.hypot(x,z)<1.5)top(-1.02);if(ax>2.05&&ax<2.55&&Math.abs(z)<.8)top(.55);
  const wall=(d,nx,nz)=>{if(d>0){o.d=Math.min(d,.6);o.x=nx;o.y=0;o.z=nz}};wall(z-5.5,0,-1);wall(-4.4-z,0,1);wall(ax-6,x>0?-1:1,0)};
 const tum=makeTumble(1,[.58,.19,.46],inMill,{bounce:.34});

 const st={part:'set',b:2.5,F:5,shownB:2.5,shownF:5,tries:0,t:0,said:'',ends:'',ease:false,slow:1,fade:0,film:0,moved:false};
 let where='mill',clock=0,tf=0,beat=0;const path=[];
 const D=ctx.sound,hum=D.loop('spindle',{gain:0}),cutting=D.loop('cut',{gain:0}),squeal=D.note({partials:[[1,1],[1.51,.4],[2.26,.25]],type:'triangle'}),drop=D.hiss({freq:900,q:.4}),hail=D.hiss({freq:3400,q:.6}),air=D.loop('plantL',{gain:.03});
 const shots={
  set:shotOf([-2.35,1.28,2.95],[.02,.03,.5],36,{shift:[.05,.01],tall:.5}),grab:shotOf([-1.5,.5,1.75],[0,-.03,.2],33,{shift:[.05,0],tall:.5}),run:shotOf([-1.72,.98,1.55],[0,.08,0],34,{shift:[.05,-.01],tall:.45}),
  seat:shotOf([-.62,1.32,1.02],[0,.12,.02],34,{shift:[.05,-.02],tall:.45}),jaw:shotOf([-1.12,.62,1.78],[-.06,-.0,.4],32,{shift:[.05,0],tall:.4}),ease:shotOf([-1.1,1.25,2.35],[0,-.05,.42],35,{shift:[.05,0],tall:.5}),
  low:shotOf([0,0,0],[0,0,1],30),high:shotOf([1.5,62,60],[-1.5,0,3.5],36,{shift:[.03,-.02],tall:.62}),isle:shotOf([4,40,38],[4,0,4],33,{shift:[.05,0],tall:.6}),one:shotOf([0,0,0],[0,0,1],30)};
 // On a phone the words take the bottom quarter, so lift the handle clear of them.
 if(innerWidth<innerHeight){shots.set.at.set(-.06,-.34,.5);shots.set.eye.multiplyScalar(1.1).y-=.2;shots.ease.at.set(-.1,-.42,.5);shots.ease.eye.multiplyScalar(1.3).y-=.2}
 const chase=shotOf([0,0,1],[0,0,0],36,{shift:[.02,0],tall:.4});
 const hover=[14,-8,58],first=()=>M.run.moves[M.at].a;
 const offY=()=>(plan.bite-st.shownB)*MM;
 const said=(...a)=>{if(st.said!==a[0]){st.said=a[0];ctx.say(...a)}else ctx.hint(a[1]||'')};
 const reading=()=>`Bite ${st.b} mm. Squeeze ${st.F} kN.`;
 function bite(b,hand){b=clamp(Math.round(b*2)/2,.5,10);if(b===st.b||!(st.part==='set'))return;st.b=b;if(hand)st.moved=true;D.hit([[1300,.03,.5],[620,.05,.4]],{gain:.09,snap:.4});ctx.hint(reading())}
 function squeeze(n,hand){const easing=st.part==='ease';n=clamp(Math.round(n),easing?plan.finish:1,easing?plan.rough:20);if(n===st.F||!(st.part==='set'||easing))return;st.F=n;if(hand)st.moved=true;D.hit([[340+n*22,.07,.6],[1900,.03,.3]],{gain:.08+n*.004,snap:.5});if(!easing)ctx.hint(reading());else{ring.set(spent(st.b,n));ctx.hint(`Squeeze ${n} kN. Lost to springing: ${spent(st.b,n)} of ${ticks} ticks.`)}}
 function resetBlock(){block.position.set(0,offY(),0);block.quaternion.identity();turned.value.identity();cut.visible=false;plain.visible=true;star.visible=bit.visible=false;seat.visible=ring.visible=false;ring.set(0,true);st.openBy=0;M.bits.rough.position.y=0;M.head.visible=true}
 function set(line=true){st.part='set';st.t=0;st.thrown=st.back=st.after=false;path.length=0;R.playing=false;R.clear=0;L.on=0;resetBlock();M.jump(M.before(1));M.tip=[...hover];M.opNow=1;if(line)said('The cutter pushes sideways as hard as a grown person leaning on it.','Slide the block. Turn the handle. Then tap the cutter.');ctx.eye.limit({x:.45,y:.3,zoom:.35})}
 // Let the cutter go.
 function go(){if(st.part!=='set')return;st.part='cut';st.t=0;st.tries++;st.ends=happens(st.b,st.F);R.playing=true;st.down=0;R.clear=.35;hum.set({gain:.14,rate:.9});ctx.eye.go(shots.run,1.6);said('Cutting.',reading())}
 const world=new T.Vector3();
 function giveWay(){
  // First it creeps, slowed down so the eye can follow. Then it is gone.
  st.part='gone';st.t=0;R.playing=false;path.length=0;const from=[M.tip[0],M.tip[1]];for(let i=0;i<12;i++)S.sweep('rough',from[0]+i*3-10,from[1]+i*i*.12,from[0]+i*3-7,from[1]+(i+1)*(i+1)*.12,17-i*.35);
  chase.eye.copy(ctx.eye.now.eye);chase.at.copy(ctx.eye.now.at);chase.fov=ctx.eye.now.fov;st.away=chase.eye.clone().sub(block.position);if(ctx.still)ctx.eye.cut(shots.set);else ctx.eye.cut(chase);D.play('metal2',{gain:.3,rate:.7});squeal.set({freq:760,gain:.12},.02)
 }
 function crash(){
  st.part='crash';st.t=0;R.playing=false;cut.visible=true;plain.visible=false;M.bits.rough.position.y=.17;const z=front.position.z-.02;bit.visible=true;bit.position.set(0,.02,z);bit.v=V(-6,13,9);flash.position.set(0,.2,z+.1);flash.intensity=60;
  for(let k=0;k<(ctx.small?150:380);k++){const a=Math.random()*tau,s=5+Math.random()*24;sparks.send(0,-.02,z,Math.cos(a)*s,2+Math.random()*19,Math.abs(Math.sin(a))*s*.8,clock+Math.random()**2*.4,{life:.35+Math.random()*.7})}
  D.hit([[2900,.5,.9],[4310,.3,.6],[6120,.16,.4],[180,.12,.8]],{gain:.34,snap:1});D.play('metal3',{gain:.3});ctx.eye.go(shots.jaw,ctx.still?0:.5);said('The cutter hit the jaw. Bite less.','Hard steel wins. The tip has snapped off.')
 }
 const seatShape=k=>free.shape(t=>seatAt(t,st.b,st.F)*.01*k);
 function reveal(){st.part='open';st.t=0;st.openBy=0;R.playing=false;R.clear=0;seat.visible=ring.visible=true;ring.set(0,true);free.shape(()=>0);M.tip=[-20,40,150];ctx.eye.go(shots.seat,1.8);said('A clean, quiet cut.','Now open the jaws.')}
 function after(){const good=st.ends==='holds',n=spent(st.b,st.F);ring.set(n);
  if(!good){said('It looked perfect until the jaws let go.',`The seat sprang back oval: ${n} of its ${ticks} ticks gone. Drawn 1,000 times too big.`)}
  else said(safe(st.b,st.F)?'It held, with room to spare.':'It held. Only just.',`Letting go moved the seat by ${n} of its ${ticks} ticks.`);D.hit([[523,1.6,.5],[good?784:739,1.4,.3]],{gain:.1,snap:0})}
 const next=()=>{if(st.ends==='holds'||st.tries>=3)toFloor();else set(false)};
 // The floor ---------------------------------------------------------------
 const near=(p,eye,at,fov)=>{shots[p].eye.copy(eye);shots[p].at.copy(at);shots[p].fov=fov};
 function toFloor(){if(st.part==='out'||where==='floor')return;st.part='out';st.t=0;hum.set({gain:0});cutting.set({gain:0});squeal.set({gain:0})}
 function openFloor(){
  where='floor';st.part='floor';tf=0;beat=0;F.broken=null;F.reset();F.open=-1;F.cut=false;room.boxed.value=1;room.boxLo.value.set(-65,0,-85);room.boxHi.value.set(70,79,85);room.probe.value.set(2,5,0);
  const i=clamp(Math.round((st.b-.5)*2),2,16),j=clamp(Math.round(st.F-1),2,12),p=station({i,j});near('low',p.clone().add(V(4.2,1.7,6.4)),p.clone().add(V(-2.4,1.5,-6)),34);const q=station(F.pick);near('one',q.clone().add(V(-2.05,1.75,2.75)),q.clone().add(V(-.12,-.12,.12)),33);pick.visible=false;pick.position.copy(q);pick.children[2].children[0].rotation.z=turnOf(plan.rough)+drum0;
  ctx.eye.limit({x:.35,y:.25,zoom:.3});ctx.eye.cut(shots.low);said('Here are 400 ways to hold it.','Bite goes across the floor. Squeeze goes back.');D.play('latch2',{gain:.35,rate:.6});D.hit([[58,.5,1],[116,.3,.4]],{gain:.3,snap:.3})
 }
 const beats=[
  [1.6,()=>ctx.eye.go(shots.high,ctx.still?0:4.6)],
  [5.9,()=>{F.start();D.play('spindle2',{gain:.25});said('All 400, cut at the same moment.','Too little grip is on the left and at the front.')}],
  [7.1,()=>{F.cut=false}],[10.9,()=>{F.open=0;D.play('clamp1',{gain:.35,rate:.8});D.play('clamp2',{gain:.25,rate:.7,delay:.12})}],
  [11.6,()=>{F.light('all');said(`${F.holds.length} are left standing.`,'The rest slid, tipped, hit the jaw, or sprang oval when it opened.');ctx.eye.go(shots.isle,ctx.still?0:4)}],
  [16.2,()=>{F.light('safe');said('A dirty jaw or a slippery one would lose most of those.','With half the friction, 13 still hold.')}],
  [20.4,()=>{F.light('one');st.swap=.25;said('FORGE takes the one with the most room to spare.',`Bite ${plan.bite} mm. Squeeze ${plan.rough} kN.`);ctx.eye.go(shots.one,ctx.still?0:4.2)}],
  [26,()=>{st.part='back';st.t=0}]];
 function skip(){if(st.part!=='floor')return;const b=beats[beat];if(b)tf=Math.max(tf,b[0]-.05)}
 // Back in the mill for the trick --------------------------------------------
 function startEase(){
  where='mill';st.part='ease';st.t=0;st.b=st.shownB=plan.bite;st.F=plan.rough;st.shownF=plan.rough;M.enter();resetBlock();M.jump(M.before(32));for(let a=0;a<64;a++){const p=k=>[16*Math.cos(tau*k/64),16*Math.sin(tau*k/64)];S.sweep('rough',...p(a),...p(a+1),16)}
  R.playing=false;M.tip=[-30,34,120];M.opNow=4;seat.visible=ring.visible=true;ring.set(spent(plan.bite,plan.rough),true);seatShape(1);st.eased=false;st.moved=false;L.on=1;L.at.set(0,.2,0);ctx.eye.limit({x:.45,y:.3,zoom:.35});ctx.eye.cut(shots.ease);said('Hard for the rough cuts. Now ease the handle to 4.','The last cuts push six times less.');D.play('clamp1',{gain:.25})
 }
 function finish(){if(st.part!=='ease')return;st.part='last';st.t=0;M.jump(M.before(47)-.2);M.opNow=47;R.speed=2.2;R.playing=true;R.clear=.3;ctx.eye.go(shots.seat,2.2);hum.set({gain:.1,rate:1});said('Half the squeeze, so the seat stays round.',`Lost: ${spent(plan.bite,plan.finish)} of ${ticks} ticks. ${ticks-spent(plan.bite,plan.finish)} are left for everything else.`)}
 function sealed(){st.part='end';ctx.stamp(`Grip: ${plan.bite} mm deep, ${plan.rough} kN, then ${plan.finish} kN`);ctx.store.grip={...plan,spent:spent(plan.bite,plan.finish)};ctx.done();hum.set({gain:.05,rate:.6});cutting.set({gain:0})}

 function film(){st.film++;if(st.film===1)go();else if(st.film<4){st.b=4;st.F=14;ctx.hint(reading());st.auto=1.6}else toFloor()}
 const hits=(p,...o)=>p.ray.intersectObjects(o,true)[0],c0=new T.Vector3();
 const G={get scene(){return where==='floor'?F.scene:mill},shots,start:'set',limits:{x:.45,y:.3,zoom:.35},M,F,st,
  look:()=>where==='floor'?{exposure:(1.95-.45*(st.dusk||0))*st.fade,aperture:.012,maxBlur:.008,bloom:.07,vignette:.42,contrast:1.1,fog:.0011,fogColor:[.05,.055,.065]}:{exposure:1.12*st.fade,aperture:.026,maxBlur:.013,bloom:.05},
  hero:()=>where==='floor'?station(F.pick):block.position.clone().add(world.set(0,.15,0)),
  back:{how:'For every bite and squeeze it asks four things. Will it slide? Will it tip? Will the cutter hit the jaws? Will it spring out of round? Then it keeps the grip with the most room to spare. This page does the same 400 sums.',
   hard:'Friction is the weak number. It changes with coolant, saw marks and wear, so the sum assumes the worst and the cell has to notice the first small slip. Thin parts with nothing flat to grip need a special holder, and a person still chooses it.',
   worth:'Somebody must decide how to hold a new part before any metal is cut. In our example that waits two days and takes four hours. If software gets it right the first time, a one-off part stops waiting.'},
  controls:[{id:'bite',type:'range',label:'Bite, millimetres',min:.5,max:10,step:.5,get:()=>st.b,set:v=>bite(v,true),text:()=>`${st.b} millimetres`},{id:'squeeze',type:'range',label:'Squeeze, kilonewtons',min:1,max:20,step:1,get:()=>st.F,set:v=>squeeze(v,true),text:()=>`${st.F} kilonewtons`},
   {id:'cut',type:'button',label:'Let the cutter go',run(){if(st.part==='set')go();else if(st.part==='ease'&&st.F===plan.finish)finish()}},{id:'all',type:'button',label:'Try all 400 grips',run(){if(where==='mill')toFloor();else skip()}}],
  enter(){where='mill';M.enter();st.fade=1;st.b=st.shownB=2.5;st.F=st.shownF=5;st.tries=st.film=0;st.said='';set();if(!ctx.still){ctx.eye.cut(shots.grab);ctx.eye.go(shots.set,3)}else ctx.eye.cut(shots.set)},
  // For pictures and tests.
  try(b,f){set(false);st.b=st.shownB=b;st.F=st.shownF=f;go()},set,go,toFloor,openFloor,startEase,finish,squeeze,bite,jump(t){if(t<0){openFloor();tf=-t}},get tf(){return tf},
  grab(p){
   if(where==='floor')return null;const h=hits(p,handle);
   if(h&&(st.part==='set'||st.part==='ease')){let hold=st.F;const mid=()=>{c0.set(0,screwY,1.4).project(ctx.eye.cam);return [(c0.x*.5+.5)*innerWidth,(.5-c0.y*.5)*innerHeight]};let [cx,cy]=mid(),a=Math.atan2(p.py-cy,p.px-cx);
    return {move:q=>{[cx,cy]=mid();const dx=q.px-cx,dy=q.py-cy,r=Math.hypot(dx,dy);if(r<14)return;const n=Math.atan2(dy,dx);let d=n-a;if(d>Math.PI)d-=tau;if(d<-Math.PI)d+=tau;a=n;hold=clamp(hold+d/tau*24/(1+hold*.03)*Math.min(1,r/60),.5,20.5);squeeze(hold,true)},up(){if(st.part==='ease'&&st.F===plan.finish)finish()}}}
   if(st.part==='set'&&hits(p,M.stock,strip)){let y=p.py,b=st.b;return {move:q=>{b=clamp(b+(q.py-y)/(ctx.small?15:22),.5,10);y=q.py;bite(b,true)}}}
   if(st.part==='set'&&hits(p,M.head)){const y=p.py;let gone=false;return {move:q=>{if(!gone&&q.py-y>26){gone=true;go()}},up(){if(!gone)go()}}}
   return null},
  press(p){if(where==='floor')skip();else if(st.part==='open'&&st.t<1)st.t=1;else if(st.part==='set'&&hits(p,M.head))go()},
  hover(p){if(where==='floor')return 'pointer';if(st.part==='set'||st.part==='ease'){if(hits(p,handle))return 'grab';if(st.part==='set'){if(hits(p,M.stock,strip))return 'ns-resize';if(hits(p,M.head))return 'pointer'}}return ''},
  key(e){const k=e.key;if(k==='ArrowUp'||k==='ArrowDown'){bite(st.b+(k==='ArrowDown'?.5:-.5),true);return st.part==='set'}if(st.part==='set'||st.part==='ease'){if(k==='+'||k==='='||k===']'){squeeze(st.F+1,true);return true}if(k==='-'||k==='['){squeeze(st.F-1,true);return true}}
   if(k==='Enter'){if(where==='floor')skip();else if(st.part==='set')go();else if(st.part==='ease'&&st.F===plan.finish)finish();return true}return false},
  focus:cam=>where==='floor'?(tf<1.7||tf>21?cam.position.distanceTo(station(F.pick))*(tf<1.7?0:1)+(tf<1.7?6.5:0):Math.max(10,cam.position.y/Math.max(.2,-cam.getWorldDirection(world).y))):st.part==='gone'?cam.position.distanceTo(star.visible?star.position:block.position):cam.position.distanceTo(st.part==='set'?world.set(-.35,.05,.5):st.part==='ease'?world.set(0,-.2,.9):world.set(0,.15,.1)),
  update(dt){
   clock+=dt;st.t+=dt;ring.update(dt);sparks.now.value=clock;flash.intensity*=Math.exp(-dt*16);
   if(where==='floor')return floor(dt);
   st.shownB+=(st.b-st.shownB)*Math.min(1,dt*11);st.shownF+=(st.F-st.shownF)*Math.min(1,dt*10);
   if(st.part!=='gone'){block.position.y=offY();}
   const open=st.openBy||0;back.position.z=-.46;front.position.z=.46+open+(20-st.shownF)*.0004;drum.rotation.z=turnOf(st.shownF)+drum0+open*20;
   for(const [i,b] of bars.entries()){b.position.set(0,-.09+offY(),i?.3:-.3);b.scale.y=10*Math.max(.15,(.16+offY())/.2)}
   if(st.part==='cut')cutRun(dt);else if(st.part==='gone')fall(dt);else if(st.part==='crash'){bit.v.y-=70*dt;bit.position.addScaledVector(bit.v,dt);bit.rotation.x+=dt*21;bit.rotation.z+=dt*13;if(st.t>3.6)next()}
   else if(st.part==='open'){
    if(st.t>1.5&&!st.openBy){st.openBy=.001;D.play('release1',{gain:.4,rate:.8});D.hit([[96,.2,1],[320,.1,.5]],{gain:.2,snap:.5})}
    if(st.openBy){st.openBy=Math.min(.055,st.openBy+dt*.16);const t=st.t-1.75,k=t<0?0:1-Math.exp(-t*4.2)*Math.cos(t*16);seatShape(k);if(t>.5&&!st.after){st.after=true;after()}if(t>5.2){st.after=false;next()}}}
   else if(st.part==='ease'){seatShape(clamp(1,0,1)*st.shownF/st.F*1);if(ctx.idle()>13&&st.t>9){st.auto=(st.auto||0)-dt;if(st.auto<=0){st.auto=.75;if(st.F>plan.finish)squeeze(st.F-1);else finish()}}else if(st.F===plan.finish&&st.moved&&st.t>1&&ctx.idle()>1.2)finish()}
   else if(st.part==='last'){free.shape(t=>seatAt(t,st.b,st.shownF)*.01);if(R.playing){M.advance(dt*R.speed);if(M.time>=M.run.total-1.5)R.playing=false}if(st.t>4.4)sealed()}
   else if(st.part==='out'){st.fade=Math.max(0,1-st.t/.4);if(st.t>.5)openFloor()}
   else if(st.part==='set'){if(st.auto>0){st.auto-=dt;if(st.auto<=0)go()}else if(ctx.idle()>13&&st.t>(st.film?3:13))film();else if(ctx.idle()>7&&st.t>8&&st.film===0&&!st.moved)ctx.hint('Drag the block down for more bite. Pull the handle round to squeeze.')}
   if(!['out'].includes(st.part))st.fade=Math.min(1,st.fade+dt*3);
   const k=st.part==='gone'?st.slow:1;M.pose(dt*k);if(st.part!=='gone')M.head.position.y+=offY();if(!R.playing&&(st.part==='set'||st.part==='ease'))M.spin.rotation.y=.4;M.chipsOn(Math.min(dt,.033)*k);M.upload();M.update(dt)},
  dispose(){F.dispose();F.scene.traverse(o=>o.geometry?.dispose())}};
 // The stroke that runs down the front face, where a jaw set too high stands in the way.
 const front9=M.run.moves.find(m=>m.op===9&&m.a[1]<-45&&m.b[1]<-45&&m.b[2]<1&&m.a[0]*m.b[0]<0),half9=front9.a[0]/(front9.a[0]-front9.b[0]),jawAt={t:front9.t+front9.dur*half9,b:front9.a.map((v,i)=>lerp(v,front9.b[i],half9))};
 function cutRun(dt){
  const fine=st.ends==='holds'||st.ends==='springs';
  // Down to the first line before anything moves sideways.
  if(st.down<1){st.down=Math.min(1,st.down+dt/.55);const k=ease(st.down),a=first();M.tip=hover.map((v,i)=>lerp(v,i<2?a[i]:Math.min(a[2],30),k));M.opNow=1;cutting.set({gain:.1*k});return}
  if(!fine&&st.ends!=='hits'){M.advance(dt*9);cutting.set({gain:.2});if(M.time>M.before(1)+6)giveWay()}
  else{const end=fine?M.run.total-1.2:M.run.total;const left=jawAt.t-5-M.time;M.advance(fine?dt*clamp(20+st.t*42,0,ctx.still?400:96):left<=0?dt*5.5:Math.min(left+.01,dt*(clamp(18+st.t*26,0,74)+Math.max(0,st.t-1.5)*160)));cutting.set({gain:.26,rate:.9});if(st.ends==='hits'&&M.time>=jawAt.t){M.tip=[...jawAt.b];crash()}else if(M.time>=end){hum.set({gain:.05,rate:.6});cutting.set({gain:0});reveal()}}
  if(st.part!=='cut')cutting.set({gain:0},.05)
 }
 const way=()=>st.ends==='tips';
 function fall(dt){
  const t=st.t,creep=.75;
  if(t<creep){const k=ease(t/creep);if(way()){const a=k*.15;block.rotation.set(-a,k*.05,0);block.position.set(k*.02,offY()+k*.035,.46-Math.cos(a)*.46)}else{block.position.x=k*.07;block.rotation.y=-k*.36;block.position.y=offY()+k*.012}st.slow=.12;M.tip=[M.tip[0]+dt*4,M.tip[1],M.tip[2]]}
  else if(!st.thrown){st.thrown=true;st.hit=0;tum.set(0,block.position.x,block.position.y+.1,block.position.z);block.getWorldQuaternion(q0);tum.q.set([q0.x,q0.y,q0.z,q0.w],0);if(way())tum.throw(0,[-15,15,33],[-11,3,2]);else tum.throw(0,[17,7,3],[1,-15,-2]);squeal.set({gain:0},.03);hum.set({gain:.03,rate:.45},.5);D.play('burst1',{gain:.35});said(way()?'It tipped. Bite deeper.':'It slid. Squeeze harder.',reading());D.play('thump1',{gain:.3})}
  else if(t<creep+2.5){
   const speed=t<creep+.55?.36:1;st.slow=speed;tum.hits[0]=0;tum.step(dt*speed);block.quaternion.set(tum.q[0],tum.q[1],tum.q[2],tum.q[3]);block.position.set(tum.p[0],tum.p[1],tum.p[2]).sub(world.set(0,.1,0).applyQuaternion(block.quaternion));path.push([block.position.clone(),block.quaternion.clone(),chase.eye.clone(),chase.at.clone()]);
   const h=tum.hits[0];if(h>4&&clock-(st.lastHit||0)>.07){st.lastHit=clock;const glass=tum.p[2]>4.6&&!star.visible;if(glass){star.visible=true;star.position.x=tum.p[0];star.position.y=tum.p[1];star.rotation.z=1;st.shake=ctx.still?0:1;D.hit([[1430,.5,.5],[2310,.35,.4],[3870,.2,.3],[90,.25,1]],{gain:.36,snap:1.2})}else D.hit([[210,.12,.8],[820,.3,.4],[1740,.25,.25]],{gain:Math.min(.32,h*.014),snap:.6});if(!glass)st.shake=ctx.still?0:Math.min(.6,h*.03)}
  }else{ // Run it all backwards, fast.
   if(!st.back){st.back=true;D.hit([[300,.3,.4]],{gain:.08,snap:.2})}const drop=Math.max(1,Math.round(path.length*dt/.6));for(let i=0;i<drop&&path.length>1;i++)path.pop();const f=path[path.length-1];if(f){block.position.copy(f[0]);block.quaternion.copy(f[1]);if(!ctx.still){chase.eye.copy(f[2]);chase.at.copy(f[3]);chase.tall=lerp(chase.tall,.4,.35)}}if(path.length<=1){st.thrown=st.back=false;path.length=0;ctx.eye.go(shots.set,ctx.still?0:1.1);next();return}}
  turned.value.makeRotationFromQuaternion(block.quaternion);
  if(!ctx.still&&!st.back){ // The camera goes with the block, and swings round to see where it is heading.
   const p=block.position,f=st.thrown?ease((t-creep)/.8):0,o=st.away;st.shake=(st.shake||0)*Math.exp(-dt*7);
   // Once the glass has cracked, stay with the crack and let the block drop away.
   if(star.visible)v1.set(star.position.x+.5,.62,star.position.z-.3),world.set(star.position.x+1.5,1.3,.9);
   else{v1.set(p.x,Math.max(p.y,-1.2),p.z);if(way())world.set(p.x+lerp(o.x,.9,f),p.y+lerp(o.y,.5,f),p.z+lerp(o.z,-3.1,f)+Math.sin(f*Math.PI)*.4);else{const over=clamp((p.x-1.2)/1.2,0,1);world.set(p.x+lerp(o.x,-2.1+over*1.2,f),Math.max(p.y,-.9)+lerp(o.y,1.2+over*1.7,f),p.z+lerp(o.z,1.7,f))}}
   // A phone sees a narrow slice, so it has to stand further back from a flying block.
   chase.tall=star.visible?.4:lerp(.4,1,f);const k=star.visible?5:st.thrown?14:5;chase.at.lerp(v1,1-Math.exp(-dt*k));chase.eye.lerp(world,1-Math.exp(-dt*Math.max(3,k-3)));const s=st.shake*.05;chase.at.x+=(Math.random()-.5)*s;chase.at.y+=(Math.random()-.5)*s}
 }
 const q0=new T.Quaternion(),v1=new T.Vector3();
 function floor(dt){
  if(st.part==='back'){st.fade=Math.max(0,1-st.t/.45);if(st.t>.55){startEase();return}}else st.fade=Math.min(1,st.fade+dt*2.2);
  if(st.swap>0&&(st.swap-=dt)<=0)F.solo(pick.visible=true);
  tf+=dt;while(beat<beats.length&&tf>=beats[beat][0]&&st.part==='floor')beats[beat++][1]();
  const down=ease((tf-3.4)/2.6),up=ease((tf-7.05)/1.25);F.railY=lerp(46,0,down)+up*70;F.update(dt,clock);
  // The sun goes in. The lamp stays on what is still standing.
  const dusk=st.dusk=ease((tf-11.4)/2);F.sun.intensity=lerp(6.6,.55,dusk);F.lamp.intensity=dusk*42000*(1+1.1*ease((tf-20.9)/2.5))*(tf>16.2&&tf<16.7?1-Math.sin((tf-16.2)/.5*Math.PI):tf>20.4&&tf<20.9?1-Math.sin((tf-20.4)/.5*Math.PI):1);F.scene.environmentIntensity=lerp(1.7,.4,dusk)+.55*ease((tf-20.9)/2.5);
  drop.set({gain:.1*down*(1-down)*4+.12*up*(1-up)*4});const loud=F.t>0&&F.t<3?Math.sin(Math.min(1,F.t/2.8)*Math.PI):0;hail.set({gain:loud*.09});hum.set({gain:down*(1-up)*.16,rate:.6+down*.5});cutting.set({gain:F.cut?.24:0});
  let n=0;for(const g of F.events)if(n++<3)D.hit([[260+Math.random()*500,.09,.6],[1200+Math.random()*2600,.16,.4]],{gain:.05+Math.random()*.06,pan:clamp((g.i-9.5)/10,-1,1),snap:.7,delay:.15+Math.random()*.5});
 }
 try{await ctx.rend.compileAsync(F.scene,ctx.eye.cam)}catch{}
 return G
}
