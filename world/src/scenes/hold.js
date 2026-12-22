import * as T from 'three';
import {dress,room} from '../engine/surfaces.js';
import {shotOf} from '../engine/camera.js';
import {model} from '../engine/load.js';
import {bulb,pad,words,mint,amber} from '../engine/forge.js';
import {makeInside,MM} from './inside.js';
import {makeFloor,makeSparks,skinOf,skins,at as station} from './holdfloor.js';
import {checks,seatAt,plan,bites,squeezes,cut as push} from '../sim/grip.js';

// Hold it. One block in one vise: set how deep the jaws bite and how hard they
// squeeze, then let the cutter push. A bad grip slides, tips, gets in the way or
// bends the part. Then all 400 grips are cut on one floor. The sums are in sim/grip.js.
const {clamp,lerp}=T.MathUtils,tau=Math.PI*2,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},V=(...a)=>new T.Vector3(...a);
const turnOf=F=>F/22*tau,screwY=-.5,drum0=.14,Named={slides:'Slid',tips:'Tipped',hits:'Hit the jaws',springs:'Bent',holds:'Held'};
const say={slides:['It slid. Squeeze harder.','The cutter pushed it along the jaws.','It slid out'],tips:['It tipped. Bite deeper.','The jaws only held the bottom edge.','It tipped over'],hits:['The cutter hit the jaw. Bite less.','The block sat too low in the vise.','The cutter hit the jaw'],springs:['It bent. Squeeze less.','The hole springs oval. Drawn 1,000 times too far.','Sprung oval'],holds:['This one holds.','It did not move, and the hole stayed round.','Held']};
// Four questions before the cut. As the cut goes on, each gets its answer, and nothing after the first failure was ever tried.
const asks=['Slides','Tips','Cutter hits the jaws','Bends'],order=['slides','tips','hits','springs'],share=k=>(Math.floor(k*10)/10).toFixed(1),mm=k=>(k/1000).toFixed(3)+' mm',kg=Math.round(push.side/9.81),
 strong=k=>k>=1?`No, could take ${share(k)} times the push`:k<.1?'Yes, it had no hold at all':`Yes, could take only ${share(k)} of the push`;
const answers=c=>[strong(c.slide),strong(c.tip),c.clear>0?`No, missed them by ${c.clear} mm`:'Yes, they stood in the way',c.bend>c.may?`Yes, ${mm(c.bend)} out of round`:`No, only ${mm(c.bend)} out of round`];

export async function make(ctx){
 const [M,kit,parts]=await Promise.all([makeInside(ctx),model('hold.glb'),model('part.glb')]),K=kit.parts,{scene:mill,S,R}=M,D=ctx.sound;
 // Two scenes can ask for the inside of the mill at once, so keep a copy of our own.
 const box=M.box.clone(true);mill.remove(M.box);mill.add(box);box.getObjectByName('jawL').visible=box.getObjectByName('jawR').visible=false;M.warm.color.set(0xdcebf5);M.rake.intensity=48;
 const F=makeFloor(ctx,K);
 // The vise: white and graphite ---------------------------------------------
 const paint=o=>{o.traverse(q=>{if(q.isMesh){q.material=skinOf(q.material.name);q.castShadow=q.receiveShadow=true}});return o},own=n=>{const o=K[n].clone(true);o.position.set(0,0,0);o.scale.setScalar(10);return paint(o)};
 const back=new T.Group(),front=new T.Group(),plain=own('jaw'),cut=own('jawCut');back.add(own('jaw'));front.add(plain,cut);front.rotation.y=Math.PI;cut.visible=false;mill.add(back,front);
 const name=()=>{const w=words('FORGE',{h:.13,color:'#17242c',weight:800,flat:false});w.position.set(-.36,-.215,-.574);w.rotation.y=Math.PI;return w};front.add(name());
 const bars=[own('parallel'),own('parallel')];mill.add(...bars);
 const handle=new T.Group(),drum=new T.Group();handle.position.set(0,screwY,1.08);handle.add(drum);drum.add(own('crank'),own('collar'));mill.add(handle);
 // A mint line round the drum fills up as the squeeze goes on.
 const load={value:0},band=new T.Mesh(new T.CylinderGeometry(.21,.21,.2,96,1,true).rotateX(Math.PI/2),new T.ShaderMaterial({uniforms:{load,lit:{value:new T.Color(mint).multiplyScalar(1.4)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float load;uniform vec3 lit;void main(){float a=fract(atan(p.x,p.y)/6.2832+.5),t=step(.35,fract(a*20.));gl_FragColor=vec4(a<load&&t>.5&&abs(p.z)<.07?lit:vec3(.03,.045,.055),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));band.position.z=.285;handle.add(band);
 // The block: the real one the cutter eats, on the strip that gets cut off at the end.
 const block=new T.Group();mill.add(block);block.add(M.stock,M.foot);M.foot.visible=false;
 const turned={value:new T.Matrix4()},dressStock=M.metal.onBeforeCompile;M.metal.onBeforeCompile=s=>{dressStock(s);s.uniforms.turned=turned;s.fragmentShader=s.fragmentShader.replaceAll('viewMatrix*vec4(','viewMatrix*turned*vec4(').replace('#include <common>','#include <common>\nuniform mat4 turned;')};M.metal.customProgramCacheKey=()=>'stock that can fall';
 const strip=new T.Mesh(new T.BoxGeometry(1.1612,.0795,.9212),dress(new T.MeshStandardMaterial({color:0x8b999f,metalness:1,roughness:.44}),{wear:.12,brush:.5,scale:.9,key:'strip'}));strip.position.y=-.0503;strip.castShadow=strip.receiveShadow=true;
 const line=new T.Mesh(new T.BoxGeometry(1.1622,.0022,.9222),skins.graphite);line.position.y=-.0104;block.add(strip,line);
 // The metal's sides are drawn by its shader, so the hand takes hold of a plain box of the same size.
 const solid=new T.Mesh(new T.BoxGeometry(1.16,.39,.92).translate(0,.1,0),skins.graphite);solid.visible=false;block.add(solid);
 // The seat, drawn 1,000 times too far out of round, beside a true circle.
 const loop=(r,w,h,mat)=>{const n=180,p=new Float32Array((n+1)*4*3),ix=[];for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;ix.push(a,a+4,b,b,a+4,b+4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix);const m=new T.Mesh(g,mat);m.frustumCulled=false;m.shape=f=>{for(let i=0;i<=n;i++){const t=i/n*tau,R=r+f(t);[[R-w,0],[R-w,h],[R,h],[R,0]].forEach(([q,y],k)=>p.set([Math.cos(t)*q,y,-Math.sin(t)*q],(i*4+k)*3))}g.attributes.position.needsUpdate=true;g.computeVertexNormals()};m.shape(()=>0);return m};
 const seat=new T.Group(),good=bulb(mint,1.5),poor=bulb(amber,1.1),free=loop(.212,.018,.04,good);seat.position.y=.283;seat.visible=false;seat.add(loop(.2125,.005,.05,bulb(0xffffff,.8)),free);block.add(seat);
 // Arrows for the two forces: the cutter's push along the jaws, and the squeeze across them.
 const arrow=(color,k)=>{const g=new T.Group(),m=bulb(color,k),rod=new T.Mesh(new T.BoxGeometry(1,.035,.035).translate(-.5,0,0),m),tip=new T.Mesh(new T.ConeGeometry(.06,.14,20).rotateZ(-Math.PI/2).translate(.07,0,0),m);g.add(rod,tip);g.long=l=>{rod.scale.x=Math.max(.001,l);g.visible=l>.02};mill.add(g);return g};
 const shove=arrow(0xffffff,1.3),press=[arrow(mint,1.4),arrow(mint,1.4)];press[0].rotation.y=-Math.PI/2;press[1].rotation.y=Math.PI/2;
 const sparks=makeSparks(420,.013);mill.add(sparks.mesh);const flash=new T.PointLight(0xffa14a,0,9,2);mill.add(flash);
 const bit=M.bits.rough.clone(true);bit.scale.set(10,4,10);bit.visible=false;mill.add(bit);
 // The best of the 400, big enough to look at: the same vise with the finished part in it.
 const star=new T.Group();{const a=own('jaw'),b=own('jaw'),m=parts.parts.mount.clone(true),h=handle.clone(true),p=pad(2.3,3.3,{r:.3,line:.05,fill:.25});a.position.z=-.46;b.position.z=.46;b.rotation.y=Math.PI;b.add(name());m.position.set(0,.085,0);m.scale.setScalar(10);m.traverse(o=>{if(o.isMesh)o.material=skins.alu});const foot=own('viseA');p.position.y=-.72;star.add(a,b,m,h,strip.clone(),foot,p);star.visible=false;F.scene.add(star)}

 const st={part:'set',b:2.5,F:5,shownB:2.5,shownF:5,tries:0,t:0,said:'',ends:'',fade:1,openBy:0,k:0,sel:null,view:'one',to:null,oil:false};
 let where='mill',clock=0,tf=0,beat=0;
 const hum=D.loop('spindle',{gain:0}),cutting=D.loop('cut',{gain:0}),drop=D.hiss({freq:900,q:.4}),hail=D.hiss({freq:3400,q:.6});D.loop('plantL',{gain:.03});
 const tall=()=>ctx.eye.cam.aspect<.9;
 const far={wide:shotOf([-13.6,95,89.6],[-4,0,.4],37.3,{shift:[.02,.08],tall:.3}),high:shotOf([3.1,150,116],[-3.6,0,8],42,{up:.295,tall:.01}),near:shotOf([-9,70,66],[-1,0,1],37,{shift:[.13,.045],tall:.3}),best:shotOf([-36,19,92],[-24.5,4.5,49.5],33,{shift:[.07,.01],up:.3,tall:.45}),last:shotOf([0,17,118],[5,5.6,51],32,{up:.35,tall:.01}),tight:shotOf([6,110,85],[5,0,8],42,{up:.295,tall:.01})};
 const shots={set:shotOf([-2.35,1.28,2.95],[.02,.03,.5],36,{shift:[.085,.01],up:.35,tall:.5}),run:shotOf([-1.9,1.15,2],[0,.12,0],36,{shift:[.05,-.01],up:.3,tall:.45}),seat:shotOf([-.75,1.5,1.25],[0,.12,.02],38,{shift:[.1,-.055],up:.3,tall:.45}),jaw:shotOf([-1.2,.72,1.9],[-.06,-.0,.4],37,{shift:[.14,0],up:.3,tall:.4}),
  low:shotOf([0,0,0],[0,0,1],34,{shift:[.03,0]}),get high(){return tall()?far.high:far.wide},get isle(){return tall()?far.tight:far.near},get best(){return tall()?far.last:far.best}};
 const near=(p,eye,at,fov)=>{shots[p].eye.copy(eye);shots[p].at.copy(at);shots[p].fov=fov};
 const grip=()=>F.grips[(st.F-squeezes.from)*20+Math.round((st.b-bites.from)/bites.step)],sums=g=>checks(g.b,g.F,g.weak),offY=()=>(plan.bite-st.shownB)*MM,hover=[-34,-8,52];
 const tell=(a,b)=>{if(st.said!==a){st.said=a;ctx.say(a,b)}else ctx.hint(b||'')},go2=(n,s)=>ctx.eye.go(shots[n],ctx.still?0:s);
 function turn(b,f){b=clamp(Math.round(b*2)/2,bites.from,bites.to);f=clamp(Math.round(f),squeezes.from,squeezes.to);if(b===st.b&&f===st.F)return;const bit=b!==st.b;st.b=b;st.F=f;D.hit(bit?[[1300,.03,.5],[620,.05,.4]]:[[340+f*22,.07,.6],[1900,.03,.3]],{gain:.08,snap:.5});if(where==='floor'){if(F.t>0)st.sel=grip()}else if(st.part!=='set')set()}
 function resetBlock(){block.position.set(0,offY(),0);block.quaternion.identity();turned.value.identity();cut.visible=false;plain.visible=true;bit.visible=seat.visible=false;st.openBy=0;M.bits.rough.position.y=0}
 function set(){const from=st.part;st.part='set';st.t=0;st.k=0;R.playing=false;R.clear=0;resetBlock();M.jump(M.before(1));M.tip=[...hover];M.opNow=1;hum.set({gain:.03,rate:.45});cutting.set({gain:0});if(from!=='set')go2('set',1.2)}
 const first=()=>M.run.moves[M.at].a;
 function go(){if(where!=='mill')return;if(st.part!=='set')set();st.part='cut';st.t=0;st.tries++;st.ends=grip().ends;st.down=0;R.playing=true;R.clear=.35;hum.set({gain:.14,rate:.9});go2('run',1.4);ctx.hint(st.tries>1?'The same push again.':`The cutter pushes sideways like a ${kg} kg weight.`)}
 function shown(){st.part='shown';st.t=0;hum.set({gain:.04,rate:.6});cutting.set({gain:0},.05);const l=say[st.ends];tell(l[0],l[1])}
 function giveWay(){st.part='gone';st.t=0;st.k=0;const [x,y]=M.tip;for(let i=0;i<12;i++)S.sweep('rough',x+i*3-10,y+i*i*.12,x+i*3-7,y+(i+1)*(i+1)*.12,17-i*.35);D.play('metal2',{gain:.3,rate:.7});D.play('thump1',{gain:.25});cutting.set({gain:0},.05);go2('set',1);st.said2=0}
 function crash(){st.t=0;R.playing=false;cut.visible=true;plain.visible=false;M.bits.rough.position.y=.17;const z=front.position.z-.02;bit.visible=true;bit.position.set(0,.02,z);bit.v=V(-6,13,9);flash.position.set(0,.2,z+.1);flash.intensity=60;
  for(let k=0;k<(ctx.small?150:380);k++){const a=Math.random()*tau,s=5+Math.random()*24;sparks.send(0,-.02,z,Math.cos(a)*s,2+Math.random()*19,Math.abs(Math.sin(a))*s*.8,clock+Math.random()**2*.4,.35+Math.random()*.7)}
  D.hit([[2900,.5,.9],[4310,.3,.6],[180,.12,.8]],{gain:.3,snap:1});D.play('metal3',{gain:.3});go2('jaw',.6);shown()}
 function reveal(){st.part='open';st.t=0;st.openBy=0;R.playing=false;R.clear=0;seat.visible=true;free.material=good;free.shape(()=>0);M.tip=[-20,60,190];hum.set({gain:.04,rate:.6});cutting.set({gain:0});go2('seat',1.6);ctx.hint('Cut clean. Now the jaws open.')}
 const seatShape=k=>free.shape(t=>seatAt(t,st.b,st.F)*.01*k);
 // The floor ---------------------------------------------------------------
 function toFloor(){if(where==='floor'||st.to)return;st.to=openFloor;hum.set({gain:0});cutting.set({gain:0})}
 function toMill(){if(where==='mill'||st.to)return;st.to=()=>{where='mill';st.view='one';star.visible=false;M.enter();st.part='';set();ctx.eye.limit({x:.45,y:.3,zoom:.35});ctx.eye.cut(shots.set);tell('Your grip, in one vise.','Start the cut to see if it holds.')}}
 function openFloor(){where='floor';st.view='all';st.sel=null;st.oil=false;tf=0;beat=0;star.visible=false;room.boxed.value=0;F.reset();const p=station(grip());if(tall())near('low',p.clone().add(V(5,11,13)),p.clone().add(V(-1,0,-2)),36);else near('low',V(-36,4.5,43),V(-33.8,2.1,33.2),36);ctx.eye.limit({x:.35,y:.25,zoom:.3});ctx.eye.cut(shots.low);tell('Here are 400 ways to hold it.','Too loose and it moves. Too tight and it bends.');D.play('latch2',{gain:.3,rate:.6})}
 // The rows of vises run away beside the words, never under the numbers.
 const front0=V(),from0=station(F.pick);
 const beats=[[1.8,()=>go2('high',4.4)],[6,()=>{F.start();D.play('spindle2',{gain:.22});ctx.hint('The same cut pushes on all of them at once.')}],[7.2,()=>{F.cut=false}],[9.2,()=>{F.open=0;D.play('clamp1',{gain:.3,rate:.8});D.play('clamp2',{gain:.2,rate:.7,delay:.12})}],
  [10.4,()=>{F.lit=0;tell(`${F.holds.length} are left standing.`,'By our own sums. Amber failed, mint held.');D.hit([[523,1.6,.5],[784,1.4,.3]],{gain:.09,snap:0})}],
  [15.6,()=>go2('isle',5)],[21.6,()=>{st.sel=null;st.b=plan.bite;st.F=plan.rough;F.solo(true);star.visible=true;st.out=0;tall()?front0.set(4,0,50):front0.set(-23,0,50);go2('best',3.4);tell(`The best one has ${Math.round((F.pick.margin-1)*100)}% to spare.`,'Even with half the friction, it would hold.');ctx.stamp(`Grip: ${plan.bite} mm deep, ${plan.rough} kN.`)}],[25.6,()=>ctx.done()]];
 const over=()=>tf>10.4,bestShown=()=>star.visible;
 function skip(){const b=beats[beat];if(b)tf=Math.max(tf,b[0]-.05)}
 const c0=V(),mid=V(),hits=(p,...o)=>p.ray.intersectObjects(o,true)[0],plane=new T.Plane(V(0,1,0),0),cell=p=>{const q=p.ray.ray.intersectPlane(plane,c0);if(!q)return null;const i=Math.round(q.x/3.2+9.5),j=Math.round(9.5-q.z/3.2);return i>=0&&j>=0&&i<20&&j<20?F.grips[j*20+i]:null};
 // A white square round the one you picked.
 const mark=pad(3.1,3.1,{r:.3,line:.16,color:0xffffff,fill:.2});F.scene.add(mark);mark.visible=false;
 const regions=Object.fromEntries(['slides','tips','hits','springs'].map(k=>{const l=F.grips.filter(g=>g.ends===k),m=V();for(const g of l)m.add(station(g));return [k,m.divideScalar(l.length).setY(1.5)]}));
 const four=(g,known=4)=>{const v=answers(sums(g)),end=order.indexOf(g.ends),bad=end<0?4:end;return asks.map((a,i)=>i>=known?[a,'?']:i>bad?[Named[order[i]],'Never got that far']:[Named[order[i]],v[i],i===bad?'bad':'good'])};
 // How many of the four are answered by now.
 const known=()=>{const p=st.part;if(p==='shown')return 4;if(p==='gone')return st.k>.5?4:0;return (p==='cut'||p==='open')&&st.ends!=='slides'&&st.ends!=='tips'?M.time>=jawAt.t?3:st.t>2.6?2:st.t>1.8?1:0:0};

 // A phone or a low window has room for a line or two, so the worst news goes first.
 const fit=l=>{const n=innerWidth<innerHeight?2:innerHeight<700?1:4;return l.length<=n?l:[...l].sort((a,b)=>(b[2]==='bad')-(a[2]==='bad')).slice(0,n)},failed=F.grips.length-F.holds.length;

 // Before the 400 are cut there is no grip to pick, so the sliders wait.
 const useful=()=>where==='mill'||over();
 const G={get scene(){return where==='floor'?F.scene:mill},shots,start:'set',limits:{x:.45,y:.3,zoom:.35},length:95,M,F,st,
  look:()=>where==='floor'?{exposure:1.3*st.fade,aperture:tf<2?.003:0,maxBlur:.006,bloom:.09,vignette:.28}:{exposure:1.18*st.fade,aperture:.018,maxBlur:.01,bloom:.05},
  hero:()=>where==='floor'?(bestShown()?star.position:station(F.pick)):block.position.clone().add(mid.set(0,.15,0)),
  focus:cam=>where==='floor'?(tf<2?9:cam.position.distanceTo(bestShown()?star.position:c0.set(0,0,0))):cam.position.distanceTo(mid.set(0,.1,st.part==='set'?.3:0)),
  back:{how:'For every bite and squeeze it asks four things. Will it slide? Will it tip? Will the cutter hit the jaws? Will the part bend? Then it keeps the grip with the most room to spare. This page does the same 400 sums.',
   hard:'Friction is the weak number. It changes with coolant, saw marks and wear, so the sum assumes the worst and the cell has to notice the first small slip. Thin parts with nothing flat to grip still need a person.',
   worth:'Somebody must decide how to hold a new part before any metal is cut. In our example that waits two days and takes four hours. If software gets it right the first time, a one-off part stops waiting.'},
  controls:[{id:'bite',type:'range',label:'Bite',min:bites.from,max:bites.to,step:bites.step,get:()=>st.b,set:v=>turn(v,st.F),text:()=>`${st.b} mm`,when:useful},{id:'squeeze',type:'range',label:'Squeeze',min:squeezes.from,max:squeezes.to,step:1,get:()=>st.F,set:v=>turn(st.b,v),text:()=>`${st.F} kN`,when:useful},
   {id:'cut',type:'button',label:'Start the cut',text:()=>st.part==='set'?'Start the cut':'Cut it again',tone:()=>st.part==='set'?'main':'',run:go,when:()=>where==='mill'&&(st.part==='set'||st.part==='gone'||st.part==='shown')},{id:'all',type:'button',label:'Try all 400',tone:()=>st.part==='gone'||st.part==='shown'?'main':'',run:toFloor,when:()=>where==='mill'},
   {id:'mine',type:'button',label:'Try this one',run:toMill,when:()=>where==='floor'&&!!st.sel},{id:'oil',type:'button',label:'Oily jaws',text:()=>st.oil?'Dry jaws':'Oily jaws',run(){st.oil=!st.oil;F.oil=st.oil?1:0;ctx.hint(st.oil?`With half the friction, ${F.oiled} of the ${F.holds.length} still hold.`:'By our own sums. Amber failed, mint held.')},when:()=>where==='floor'&&over()},{id:'again',type:'button',label:'Cut them again',run(){st.oil=false;st.sel=null;star.visible=false;F.reset();tf=4.6;beat=1;st.said='';tell('Here are 400 ways to hold it.','The same cut pushes on all of them at once.');go2('high',1.5)},when:()=>where==='floor'&&bestShown()}],
  views:{list:[['one','One grip'],['all','All 400']],get:()=>st.view,set(v){if(v==='all')toFloor();else toMill()}},
  rows(){
   if(where==='mill'){const k=known();return !k&&fit([1,2]).length<2?[['Will it hold?','?']]:fit(four(grip(),k))}if(st.sel)return fit(four(st.sel));
   if(bestShown())return ((l)=>l.length>fit([1,2,3,4]).length?l.slice(0,1):l)([['Room to spare',`${Math.round((F.pick.margin-1)*100)}%`,'good'],['Still standing',String(F.holds.length)],['Tried',String(F.grips.length)]]);
   if(!over())return fit([['Grips to try',String(F.grips.length)],['Bites','20, up to 10 mm'],['Squeezes','20, up to 20 kN']]);if(fit([1,2,3,4]).length<4)return [['Failed',String(failed),'bad']];return ['slides','tips','hits','springs'].map(k=>[Named[k],String(F.count[k]),'bad'])},
  pins(){
   if(st.to)return [];
   if(where==='floor'){if(st.sel)return [{at:station(st.sel).setY(1.6),text:`${st.sel.b} mm, ${st.sel.F} kN: ${Named[st.sel.ends].toLowerCase()}`,kind:st.sel.ends==='holds'?'good':'bad',up:40}];if(bestShown())return st.out>.8?[{at:star.position.clone().add(c0.set(0,.45*star.scale.x,0)),text:`${plan.bite} mm deep, ${plan.rough} kN`,kind:'good',up:54}]:[];return over()?Object.entries(regions).map(([k,at])=>({at,text:Named[k],kind:'bad',up:22})):[]}
   if(st.part==='set'){const l=innerHeight<560?[]:[{at:V(-.58,-.05+offY(),.35),text:`Bite ${st.b} mm`,up:-34}];l.push({at:V(0,screwY+.2,1.4),text:`Squeeze ${st.F} kN`,up:30});if(shove.visible)l.push({at:shove.position.clone(),text:'Pushes sideways',up:36});return l}
   if(st.part==='gone'&&st.k>.5||st.part==='shown'){const at=st.ends==='hits'?V(0,.02,front.position.z):st.part==='gone'?block.position.clone().add(mid.set(0,.2,0)):V(.2,.33,-.05);return [{at,text:say[st.ends][2],kind:st.ends==='holds'?'good':'bad',up:36}]}return []},
  enter(){where='mill';M.enter();Object.assign(st,{part:'',view:'one',fade:1,b:2.5,shownB:2.5,F:5,shownF:5,tries:0,said:'',to:null,sel:null,oil:false});set();ctx.eye.cut(shots.set);tell('The vise has to hold.','How deep a bite? How hard a squeeze?')},
  // For pictures and tests.
  try(b,f){set();st.b=st.shownB=b;st.F=st.shownF=f;go()},set,go,toFloor,toMill,jump(t){if(where!=='floor'){openFloor()}for(let i=0;i<t*30;i++)G.update(1/30)},get tf(){return tf},
  grab(p){
   if(where==='floor')return null;const h=hits(p,handle);
   if(h){let hold=st.F;const m=()=>{c0.set(0,screwY,1.4).project(ctx.eye.cam);return [(c0.x*.5+.5)*innerWidth,(.5-c0.y*.5)*innerHeight]};let [cx,cy]=m(),a=Math.atan2(p.py-cy,p.px-cx);return {move:q=>{[cx,cy]=m();const dx=q.px-cx,dy=q.py-cy,r=Math.hypot(dx,dy);if(r<14)return;const n=Math.atan2(dy,dx);let d=n-a;if(d>Math.PI)d-=tau;if(d<-Math.PI)d+=tau;a=n;hold=clamp(hold+d/tau*24/(1+hold*.03)*Math.min(1,r/60),.5,20.5);turn(st.b,hold)}}}
   if(hits(p,solid)){let y=p.py,b=st.b;return {move:q=>{b=clamp(b+(q.py-y)/(ctx.small?15:22),.5,10);y=q.py;turn(b,st.F)}}}
   return null},
  press(p){if(where==='floor'){const g=over()&&cell(p);if(!g){if(!bestShown())skip();return}st.b=g.b;st.F=g.F;st.sel=g;D.tick?.({gain:.08})}else if(st.part==='set'&&hits(p,M.head))go()},
  hover(p){if(where==='floor')return over()&&cell(p)?'pointer':'';if(hits(p,handle))return 'grab';if(hits(p,solid))return 'ns-resize';return st.part==='set'&&hits(p,M.head)?'pointer':''},
  key(e){const k=e.key,d={ArrowUp:[-.5,0],ArrowDown:[.5,0],'+':[0,1],'=':[0,1],'-':[0,-1]}[k];if(d){turn(st.b+d[0],st.F+d[1]);return true}if(k==='Enter'){if(where==='floor')skip();else if(st.part==='set')go();else return false;return true}return false},
  update(dt){
   clock+=dt;st.t+=dt;sparks.now.value=clock;flash.intensity*=Math.exp(-dt*16);
   if(st.to){st.fade=Math.max(0,st.fade-dt*3.2);if(!st.fade){const f=st.to;st.to=null;f()}}else st.fade=Math.min(1,st.fade+dt*2.8);
   st.shownB+=(st.b-st.shownB)*Math.min(1,dt*9);st.shownF+=(st.F-st.shownF)*Math.min(1,dt*8);load.value=st.shownF/20;
   if(where==='floor')return floor(dt);
   const p=st.part,quiet=ctx.idle();if(p!=='gone')block.position.y=offY();
   back.position.z=-.46;front.position.z=.46+st.openBy+(20-st.shownF)*.0004;drum.rotation.z=turnOf(st.shownF)+drum0+st.openBy*20;for(const [i,b] of bars.entries()){b.position.set(0,-.09+offY(),i?.3:-.3);b.scale.y=10*Math.max(.15,(.16+offY())/.2)}
   if(p==='gone'&&st.k>.5&&!st.said2){st.said2=1;tell(...say[st.ends])}
   if(p==='cut')cutRun(dt);else if(p==='gone')fall(dt);
   else if(p==='open'){if(st.t>1.2){if(!st.openBy)D.play('release1',{gain:.35,rate:.8});st.openBy=Math.min(.055,st.openBy+dt*.16);const t=st.t-1.45,k=t<0?0:1-Math.exp(-t*4.2)*Math.cos(t*16);seatShape(k);if(t>.1&&st.ends==='springs')free.material=poor;if(t>.7)shown()}}
   if(bit.visible){bit.v.y-=70*dt;bit.position.addScaledVector(bit.v,dt);bit.rotation.x+=dt*21;bit.rotation.z+=dt*13}
   // Left alone it shows two grips that fail, and then tries them all.
   if(!st.to&&quiet>9){
    if(p==='set'&&st.auto){if((st.auto-=dt)<=0){st.auto=0;go()}}else if(p==='set'&&st.t>(st.tries?1.2:4.6)){if(!st.tries)go();else if(st.tries===1&&grip().ends==='tips'&&st.b===2.5){turn(4,14);tell('Then deeper, and much harder.','Bite 4 mm, squeeze 14 kN.');st.auto=1.8}else toFloor()}
    else if(p==='gone'&&st.t>5.4||p==='shown'&&st.t>6.4){if(st.tries<2)set();else toFloor()}}
   // The arrows: white for the push, mint for the squeeze.
   const show=p==='set'?1:p==='cut'&&!st.down?1:0,beatK=ctx.still?1:.82+.18*Math.sin(clock*4);st.arrows=(st.arrows??1)+(show-(st.arrows??1))*Math.min(1,dt*6);shove.long(.42*st.arrows*beatK);shove.position.set(M.tip[0]*MM+.62*beatK,M.tip[2]*MM+.12,-M.tip[1]*MM);
   for(const [i,a] of press.entries()){a.long(st.arrows*(.1+.032*st.shownF));a.position.set(-.3,.13,(i?-1:1)*.98)}
   M.pose(dt);if(p!=='gone')M.head.position.y+=offY();if(!R.playing&&p==='set')M.spin.rotation.y=.4;M.chipsOn(Math.min(dt,.033)*(p==='gone'?.25:1));M.upload();M.update(dt)},
  dispose(){for(const q of [mill,F.scene])q.traverse(o=>o.geometry?.dispose())}};
 // The stroke that runs down the front face, where a jaw set too high stands in the way.
 const front9=M.run.moves.find(m=>m.op===9&&m.a[1]<-45&&m.b[1]<-45&&m.b[2]<1&&m.a[0]*m.b[0]<0),half9=front9.a[0]/(front9.a[0]-front9.b[0]),jawAt={t:front9.t+front9.dur*half9,b:front9.a.map((v,i)=>lerp(v,front9.b[i],half9))};
 function cutRun(dt){
  const fine=st.ends==='holds'||st.ends==='springs';
  // Down to the first line before anything moves sideways.
  if(st.down<1){st.down=Math.min(1,st.down+dt/.55);const k=ease(st.down),a=first();M.tip=hover.map((v,i)=>lerp(v,i<2?a[i]:Math.min(a[2],30),k));M.opNow=1;cutting.set({gain:.1*k});return}
  if(!fine&&st.ends!=='hits'){M.advance(dt*9);cutting.set({gain:.2});if(M.time>M.before(1)+6)giveWay()}
  else{const end=fine?M.run.total-1.2:M.run.total,left=jawAt.t-5-M.time;M.advance(fine?dt*clamp(20+st.t*42,0,ctx.still?400:96):left<=0?dt*5.5:Math.min(left+.01,dt*(clamp(18+st.t*26,0,74)+Math.max(0,st.t-1.5)*160)));cutting.set({gain:.24,rate:.9});if(st.ends==='hits'&&M.time>=jawAt.t){M.tip=[...jawAt.b];crash()}else if(M.time>=end)reveal()}
 }
 // The block gives way, and time nearly stops so the eye can see how.
 const q0=new T.Euler();
 function fall(dt){
  const t=st.t;st.k=t<.5?ease(t/.5)*.12:Math.min(1,.12+.8*(1-Math.exp(-(t-.5)*3.2))+(t-.5)*.012);const k=st.k,j=(k-.12)/.88;M.tip=[M.tip[0]+dt*(t<.5?5:0),M.tip[1],M.tip[2]+dt*(t<.5?0:t<1.2?90:0)];if(t>.8)R.playing=false;
  if(st.ends==='tips'){const a=k*.86;q0.set(-a,k*.3,k*.1);block.position.set(k*.12,offY()+k*.12+Math.sin(a)*.3,.46-Math.cos(a)*.46+Math.max(0,j)*.06)}else{q0.set(-Math.max(0,j)*.16,-k*.75,Math.max(0,j)*.2);block.position.set(k*.78,offY()+Math.max(0,j)*.2,k*.12)}
  block.quaternion.setFromEuler(q0);turned.value.makeRotationFromQuaternion(block.quaternion)}
 function floor(dt){
  // Hold the clock while somebody is looking at one grip.
  if(!(st.sel&&ctx.idle()<14))tf+=dt;if(st.sel&&ctx.idle()>=14)st.sel=null;while(beat<beats.length&&tf>=beats[beat][0])beats[beat++][1]();
  const down=ease((tf-3.4)/2.5),up=ease((tf-7.2)/1.2);F.railY=lerp(46,0,down)+up*70;F.update(dt,clock);F.S.tick();F.warn.color.setHex(amber).multiplyScalar(star.visible?.45:.8);
  mark.visible=!!st.sel;if(st.sel)mark.position.copy(station(st.sel)).setY(.05);
  // The best one rises out of its square and comes to the front.
  if(star.visible){st.out=Math.min(1,(st.out||0)+dt/(ctx.still?.2:3.2));const k=ease(st.out);star.position.lerpVectors(from0,front0,k);star.scale.setScalar(lerp(1,6,k));star.position.y=.72*star.scale.x+Math.sin(k*Math.PI)*9;star.rotation.y=-.62*k}
  drop.set({gain:.08*down*(1-down)*4+.1*up*(1-up)*4});const loud=F.t>0&&F.t<3?Math.sin(Math.min(1,F.t/2.8)*Math.PI):0;hail.set({gain:loud*.07});hum.set({gain:down*(1-up)*.14,rate:.6+down*.5});cutting.set({gain:F.cut?.2:0});
  let n=0;for(const g of F.events)if(n++<3)D.hit([[260+Math.random()*500,.09,.6],[1200+Math.random()*2600,.16,.4]],{gain:.05+Math.random()*.05,pan:clamp((g.i-9.5)/10,-1,1),snap:.7,delay:.15+Math.random()*.5})}
 try{await ctx.rend.compileAsync(F.scene,ctx.eye.cam)}catch{}
 return G
}
