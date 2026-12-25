import {installAudio} from './audio11.js';
import {makeUI} from './order7.js';
import {consoleUI} from './part-console.js';
import {makeProductionUI} from './production.js';
import {installFloor} from './floor-ui.js';
import {createWorld} from './render.js';
import {chapters,details,total,pad,time} from './film.js';
import {icon} from './icons.js';
import {makeVision} from './vision-ui15.js';
import {cellUI} from './cell-ui14.js';
import {makeWalk} from './walk-ui16.js';
import {clockAt} from './cell14.js';
import {divide,siteLimit} from './dispatch.js';
const $=id=>document.getElementById(id),set=(id,fn)=>$(id).onclick=fn, show=(id,v)=>$(id).textContent=v,html=(id,v)=>$(id).innerHTML=v;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let world,at=0,play=false,exploring=false,t=0,finished=false,rate=1,stopped=false,elapsed=0,frameId,opening=true,filter='auto',quality=1;
let recoveryUI,rescueMode=false,floorUI,prodUI,producing=false,partUI,single=false,overnight,celling=false,vision,visioning=false,cameFrom='',walk,walking=false,keep=false;
const state={trace:true,volume:1000,chapter:'home',phase:0,rev:'B',bad:true,safe:true,recycle:true,common:true,explode:false,outage:false,clean:false,baseline:false,sites:3};
// The previews of the concept tour always show the plan as it starts, not a visitor's changes.
const plain={...state};
let ui={};let firstTime=0,latest=0,frames=[],clock=0;
const scene=() => chapters[at];
const title=(id,name)=>{let o=$(id);o.title=name;o.setAttribute('aria-label',name)};
const idx=key=>chapters.findIndex(c=>c.id===key);
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
const audio=installAudio();
function toggleSound(){audio.toggle()}
const tabKey=(id,key)=>$(id).querySelector('[aria-pressed=true]')?.getAttribute(key)?.split('.')[1];
function soundFrame(){
 if(visioning)return {mode:'vision',cue:vision.cue,job:{},modal:'',page:'',scene:'vision',chapter:'',progress:0,playing:false,rate:1,time:t,at,state,dt:0,duration:0,spatial:null};
 const mode=rescueMode?'order':single?'cad':producing?'production':celling?'cell':exploring?'explore':at===13?'network':'tour';
 const job=exploring?world.plant().S:rescueMode||single||producing||celling?state.job:{};
 const z=exploring?job.shot||job.plan:null;
 const progress=z?Math.min(1,Math.max(0,(job.t-z.start)/Math.max(.01,z.end-z.start))):rescueMode||single||producing||celling?job.p:state.phase;
 const chapter=state.chapter;
 const shot=rescueMode?job.shot.key:single?job.phase:producing?job.mode:celling?job.scene:exploring?job.lens+'/'+(job.focus?.id||'')+'/'+(job.shot?.start??'-'):chapter;
 const modal=['svDialog','pxDialog','logic','plantDialog','panel'].find(k=>$(k)?.open)||'';
 const page=modal==='svDialog'?tabKey(modal,'data-led'):modal==='pxDialog'?tabKey(modal,'data-px'):modal?$(modal).dataset.page:'';
 const playing=exploring||single||producing||celling||rescueMode?!!job.playing:play;
 // Settings opened over the walkthrough hold its line where it is.
 const tale=walking&&(!modal||modal==='panel')?walk.frame:null;
 if(tale)return {mode,job,modal:'',page:'',scene:'walk/'+tale.key+'/'+tale.take,chapter,progress:progress||0,playing:tale.busy&&!modal,rate:1,time:t,at,state,dt:state.delta,spatial:world.spatialAudio,story:tale};
 return {mode,job,modal,page,scene:mode+'/'+shot,chapter,progress:progress||0,playing,rate:job.speed||rate,time:t,at,state,dt:state.delta,
     duration:scene().duration,spatial:world.spatialAudio}
}
 const allocate=()=>divide(state.volume,state.outage);
 function liveCapacity(){
 let {qty,missing}=allocate();
 return '<label class="quantity" for="qty">Monthly demand <strong>'+state.volume.toLocaleString('en-US')+'</strong></label><input type="range" id="qty" min="500" max="2000" step="50" value="'+state.volume+'"><div id="alloc">'+drawList(['Detroit','Austin','Phoenix'].map((name,i)=>[name,qty[i]+' / '+(i===1&&state.outage?0:siteLimit)]))+'</div><p class="'+(missing?'fail':'')+'">'+(missing?missing+' units still need a qualified route. Renegotiate the deadline or add approved capacity.':'All units fit the monthly site limits. Confirm materials and transport before release.')+'</p>'
 }
function toggleFull(){
 if(document.fullscreenElement)document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>clean(!state.clean));
 else clean(!state.clean)
}
document.onfullscreenchange=()=>{html('full',icon(document.fullscreenElement?'small':'full'));title('full',document.fullscreenElement?'Exit fullscreen':'Fullscreen')};
function renderControls(){
 html('play',icon(finished?'reset':play?'pause':'play'));title('play',finished?'Replay walkthrough':play?'Pause':'Play');
 $('prev').disabled=at===0&&elapsed===0;$('next').disabled=at===chapters.length-1&&!finished;
 if($('start'))$('start').innerHTML=icon(play?'pause':'play')+(play?'Pause tour':elapsed>0?'Resume tour':'Start tour')
}
function timeline(){
 show('elapsed',time(elapsed));$('seek').value=elapsed;$('progress').style.width=100*elapsed/total+'%';
 $('seek').setAttribute('aria-valuetext',scene().title+' '+time(elapsed));
}
function fade(){
 if(reduced)return;
 dissolve();
 $('story').animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:520,easing:'ease-out'})
}
// One picture melts into the next. The last frame stays up until the new scene
// has drawn once, so a scene that takes a moment to prepare never flashes black.
let held=false;
function dissolve(){
 if(reduced||!world||visioning)return;
 const c=$('hold');c.getAnimations().forEach(a=>a.cancel());
 if(world.hold(c)){c.style.opacity=1;held=true}
}
function release(){
 held=false;const c=$('hold');c.style.opacity=0;c.animate([{opacity:1},{opacity:0}],{duration:620,easing:'cubic-bezier(.4,0,.3,1)'})
}
function reset(){
 world?.reset();document.body.classList.remove('free');
}
function manual(){
 if(rescueMode&&state.job)state.job.playing=false;
 if(!exploring&&!celling){play=false;stopped=true;renderControls()}
 document.body.classList.add('free')
}
function clean(v){if(visioning)return;state.clean=v;document.body.classList.toggle('clean',v)}
function scrollFilm(){
 let f=$('film');$('back').disabled=f.scrollLeft<3;$('forward').disabled=f.scrollWidth-f.clientWidth-f.scrollLeft<4
}
function chapterFocus(){
 let f=$('film'),a=f.children[at];for(let b of f.children)b.setAttribute('aria-current',String(a===b));
 let left=a.getBoundingClientRect().left-f.getBoundingClientRect().left+f.scrollLeft;if(left<f.scrollLeft-2||left+a.clientWidth>f.scrollLeft+f.clientWidth+2||!at){
 f.scrollTo({left:at===0?0:Math.max(0,left-(a.clientWidth+parseFloat(getComputedStyle(f).columnGap))*Math.floor(f.clientWidth/a.clientWidth/2)),behavior:'instant'})}
 scrollFilm()
}
function homeText(){
 return '<button class="primary" id="runOrder">'+icon('layers')+'Run an order</button><button id="start">'+icon('play')+'Start tour</button>'
}
function scenario(){
 let c=scene(),k=c.id,rev=state.rev,b=rev==='B';
 let info='',result='',fail=false,txt=c.desc,name=c.h;
 function choice(field,names,values=[false,true]){
   info+='<div class="switch">'+names.map((n,i)=>'<button data-choice="'+field+'" data-value="'+values[i]+'" aria-pressed="'+(state[field]===values[i])+'">'+n+'</button>').join('')+'</div>'
 }
 function tool(key,label,ic='layers'){info+='<button id="'+key+'">'+icon(ic)+label+'</button>'}
 switch(k){
 case 'home':info=homeText();break;
 case 'order':choice('rev',['A · Left','B · Front'],['A','B']);result='Q1-'+rev+' · 90 × 60 × 28 mm · Aluminum';break;
 case 'plan':
   choice('common',['From stock','Shared body']);result=state.common?'180 min left · Decide by 1:00 pm':'280 min left · Decide by 11:20 am';fail=!state.common;
   if(!state.common){name='Waiting costs<br>100 minutes';txt='Start from a blank after the decision and all 280 minutes of work still lie ahead. A noon design review would miss the reserved pickup window.'}break;
 case 'setup':
   choice('safe',['Centered','Offset']);fail=b&&!state.safe;result=fail?'Q1-B · No contact · Block program':state.safe?'Both designs retain clamp contact':'Q1-A fits · Q1-B would lose contact';
   if(!b)txt='This left exit clears a centered clamp. The front exit would remove its contact surface. Offset the clamp to keep both designs possible.';break;
 case 'mill':tool('again','Replay cut','reset');result='Q1-'+rev+' · '+(b?'Front':'Left')+' exit · 5-axis mill';break;
 case 'print':tool('parallel','Parallel jobs','layers');break;
 case 'measure':tool('probing','Probe record','focus');break;
 case 'gate':choice('bad',['Correct part','Double notch']);fail=state.bad;result=fail?'Tray fits · Extra cut detected · Hold':'Replacement fits · Wall intact · Pass';
 if(!fail){name='Check what<br>stays intact';txt='This part seats on the same pin. A second test verifies material at the unused exit. Switch to the double notch and watch what the pin misses.'}break;
 case 'assembly':tool('explode',state.explode?'Assemble':'Explode view');result='Q1-'+rev+' · Motor, adapter, cover, 4 screws';break;
 case 'ship':tool('passport','Build record','layers');result='Unit 037 · Q1-'+rev+' · Friday pickup';break;
 case 'learn':tool('trial','Run trial','play');result='6 blanks · 2 hours · 0 customer parts';break;
 case 'upgrade':choice('recycle',['Fixed queue','Plate return']);result=state.recycle?'Return enabled · Inspect before reuse':'4 loaded + 8 spare · 12 starts maximum';break;
 case 'plant':tool('insideFloor','Enter factory','cube');break;
 case 'network':{
   tool('outage',state.outage?'Restore Austin':'Take Austin offline','globe');tool('size','Demand','tune');
   txt=txt.replace('1,000',state.volume.toLocaleString('en-US'));let n=allocate();fail=!!n.missing;
   result=fail?n.missing+' units unallocated · Hold commitment':(state.outage?'2 sites':'3 sites')+' · '+state.volume.toLocaleString('en-US')+' / month allocated';
   if(fail){name='Know when to<br>say no';txt='The order exceeds the qualified capacity available this month. Bring a site back online, reduce the quantity or agree on a later delivery.'}
   break}
 }
 if(k!=='home')info+='<button id="details" class="link">'+icon('info')+'Details</button>';
 if(k==='network'&&finished)info+='<button id="finish" class="primary">'+icon('reset')+'Replay</button>';
 show('eyebrow',c.brow);html('head',name.replaceAll('<br>',' <br>')+'<span>.</span>');show('desc',txt);
 html('actions',info);show('result',result);$('result').classList.toggle('fail',fail);
 $('actions').querySelectorAll('[data-choice]').forEach(o=>o.onclick=()=>{
 let {choice,value}=o.dataset;state[choice]=value==='true'?true:value==='false'?false:value;
 if(k==='gate'||k==='setup'){setPhase(.7);play=false;stopped=true}
 if(k==='upgrade'&&state.recycle){setPhase(.31);play=true;stopped=false;reset()}
 scenario();renderControls();audio.chime()
 });
 if(!at){set('start',togglePlay);set('runOrder',launch)}
 else set('details',()=>drawer('detail'));
 if($('insideFloor'))set('insideFloor',explore);
 if($('again'))set('again',()=>go(at,true));
 if($('size'))set('size',()=>drawer('capacity'));if($('outage'))set('outage',()=>{state.outage=!state.outage;scenario();placePins();audio.chime()});
 if($('finish'))set('finish',()=>go(0,true));
 if($('explode'))set('explode',()=>{state.explode=!state.explode;setPhase(state.explode?.3:.34);play=!state.explode;stopped=state.explode;reset();scenario();renderControls()});
 for(let id of ['passport','parallel','probing','trial'])if($(id))set(id,()=>drawer(id))
}
const status=[
 ['Concept simulation',''],['Q1','Choose cable exit'],['Routes','Compare cutoffs'],['Setup','Check contact'],['Mill 01','Indexing table'],['Printer 02','Extruding cover'],['CMM 01','Probe cycle'],['Check','Tray and wall'],['Bench 01','Wrist assembly'],['Dispatch','Unit 037'],['Trial','Test fixture'],['Cell 02','Plate exchange'],['Factory 01','18 stations'],['Concept network','Monthly capacity']
];
function phaseLabel(){
 let [a,b]=status[at],p=state.phase;
 if(at===0&&p>.15)b='Q1-'+state.rev+' · Wrist adapter';
 if(at===4)b=p<.21?'Index table':p<.34?'Approach':p<.52?'Finish bore':p<.61?'Traverse':p<.84?'Cut notch':'Retract';
 if(state.chapter==='plant'){
   let i=p<.22?0:p<.42?1:p<.61?2:p<.804?3:4;
   b=['18 stations','Powered tiles','Rail hand','Humanoid packer','Nine halls'][i];
   if(ui.plantStep!==i){
      ui.plantStep=i;
      html('head',['A floor that <br>changes jobs','Route the <br>material','One arm, <br>two machines','Handle the <br>exceptions','Repeat what <br>works'][i]+'<span>.</span>');
      show('desc',[scene().desc,'Each pallet rides a bed of powered rollers. The planner reserves intersections in time so two jobs never claim the same tile.','An overhead arm travels between two machines. It lifts a standard carrier from the floor and seats it on the receiving table.','A humanoid can inspect an unfamiliar parcel at a conventional bench. Dedicated machines keep the predictable work.','Repeat the 18-station hall across a campus. Each new line still has to qualify its processes and prove it can deliver.'][i]);
   }
 }else ui.plantStep=-1;
 if(at===8)b=state.explode||p<.33?'Exploded view':p<.5?'Seat adapter':p<.71?'Fit cover':'Fasten assembly';
 if(at===9)b=p<.34?'Retrieve case':p<.56?'Roller transfer':p<.72?'Scan manifest':'Ready for pickup';
 if(at===11)b=!state.recycle?'Queue only':p<.42?'Build cover':p<.6?'Extract plate':p<.75?'Lift cover':'Return plate';
 let next=a+b;if(ui.label===next)return;ui.label=next;$('status').firstElementChild.textContent=a;$('status').lastElementChild.textContent=b
}
function placePins(){
 let pp=world.positions(state.chapter);
 if($('pins').children.length!==pp.length){
 html('pins',pp.map(([id,label])=>id.startsWith('site')?'<div class="pin site '+id+'">'+label+' <b></b></div>':'<button class="pin" data-id="'+id+'">'+label+icon('plus')+'</button>').join(''));
 for(let pin of $('pins').querySelectorAll('button'))pin.onclick=()=>{if(pin.dataset.id==='home'){go(0,false);drawer('robot')}else go(idx(pin.dataset.id),true)}
 }
 pp.forEach(([id,label,x,y,hide],i)=>{
 let el=$('pins').children[i],site=id.startsWith('site'),off=state.outage&&i===1;
 if(site){let val=allocate().qty;el.querySelector('b').textContent=off?'Offline':val[i];el.classList.toggle('off',off);
 y+=(i===1?1:-1)*(world.small?39:42);
 if(i===2&&world.small){x-=22;y-=25}
 }else {
 y-=world.small?35:46;
 if(world.small){if(id==='measure')y-=5;if(id==='assembly')y+=20;if(id==='ship')y+=26;if(id==='mill'||id==='print')y-=21}
 }
 el.style.visibility=(hide||x<0||y<0||x>innerWidth||y>innerHeight)?'hidden':'visible';
 el.style.left=Math.max(el.offsetWidth*.5+8,Math.min(innerWidth-el.offsetWidth*.5-8,x))+'px';el.style.top=y+'px'
 })
}
let linked=false,arriving=false,lost=false,wanted='',place=0;
const titles={'#walk':'walkthrough','#vision':'factories that run themselves','#phase1':'Phase 1','#part':'could we make it?','#repair':'fix a broken part','#order':'one order','#cad':'your part','#production':'production','#cell':'overnight cell','#explore':'factory floor','#network':'network','#tour':'tour'};
// Opening a link must not add a second entry to the browser's history.
const arrive=fn=>{arriving=true;try{fn()}finally{arriving=false}};
function nav(front=''){
 if(!keep&&walking){walking=false;state.reach=false;state.sites=3;giveBack();overnight.leave()}
 const reading=visioning;visioning=!!front;if(visioning){rescueMode=single=producing=exploring=celling=play=false;if(cameFrom!=='walk')cameFrom=''}
 const target=walking?'#walk'+(walk.S.begun?'/'+walk.frame.key:''):front==='phase1'?'#phase1/'+vision.option:front==='part'||front==='repair'?'#'+front:front?'#vision':rescueMode?'#order':single?'#cad':producing?'#production':celling?'#cell':exploring?'#explore':at===13?'#network':'#tour';
 const sub=!walking&&(producing&&['#batch','#surge'].includes(location.hash)||exploring&&['#flow','#campus','#aisle'].includes(location.hash));
 if(linked&&!sub&&location.hash!==target)try{
   // Every place is a page of its own, so Back goes to the last one. The tour runs into the network by itself.
   const same=arriving||walking&&location.hash.startsWith('#walk')||['#tour','#network'].includes(target)&&['#tour','#network'].includes(location.hash);
   // Leave a bookmark, so Back also finds the place on the page.
   if(reading&&!same)history.replaceState({top:place},'');
   history[same?'replaceState':'pushState'](null,'',target)
 }catch{}
 document.title='FORGE, '+titles[target.split('/')[0]];
 document.body.classList.toggle('rescue',rescueMode);document.body.classList.toggle('single',single);document.body.classList.toggle('producing',producing);document.body.classList.toggle('incell',celling);document.body.classList.toggle('home',!visioning&&!walking&&!at&&!exploring&&!producing&&!celling);document.body.classList.toggle('floor',exploring);document.body.classList.toggle('invision',visioning);document.body.classList.toggle('walking',walking);
 const factory=!visioning&&!walking&&(producing||exploring||celling||rescueMode||single||at===13);
 document.body.classList.toggle('infactory',factory);
 const tab=walking?'walkTab':front==='phase1'?'phaseTab':front?'visionTab':factory?'plantTab':'';
 for(let key of ['walkTab','visionTab','phaseTab','plantTab'])$(key).setAttribute('aria-current',String(key===tab));
 for(let key of ['cellTab','makeOne','rescue','produce','explore','network'])$(key).setAttribute('aria-current',String(key===(celling?'cellTab':single?'makeOne':rescueMode?'rescue':producing?'produce':exploring?'explore':'network')));
 $('frontBack').hidden=!cameFrom;show('frontBack',({phase1:'Back to Phase 1',part:'Back to the answer',repair:'Back to the repair',walk:'Back to the walkthrough'})[cameFrom]||'Back to Vision');
 if(factory){const n=$('where').querySelector('[aria-current=true]');$('where').scrollLeft=n.offsetLeft-($('where').clientWidth-n.offsetWidth)/2}
}
function setPhase(p){state.phase=Math.min(1,Math.max(0,p));elapsed=scene().start+scene().duration*state.phase;timeline()}
function go(i,on=true,p=0,transition=true){
 if(i<0||i>=chapters.length)return;
 rescueMode=false;
 if($('panel').open){ui.resume=false;$('panel').close()}
 if(transition)fade();reset();exploring=false;single=false;producing=false;celling=false;at=i;play=on;stopped=!on&&(p>0||at>0);finished=false;
 state.chapter=scene().id;state.explode=false;if(at===3&&p===0)state.safe=true;if(at===7&&p===0)state.bad=true;setPhase(p);html('pins','');nav();scenario();renderControls();chapterFocus();phaseLabel();
 if(transition){audio.chime();}
}
// Vision and Phase 1 are plain pages. The 3D factory is built the first time
// someone opens it, so the front page loads quickly on any phone.
function front(page='vision',option){
 // Show the page before it measures where it is.
 clean(false); document.body.classList.add('invision');$('loading').setAttribute('aria-hidden','true');$('loading').classList.add('done');vision.open(page,option,!arriving);reset();nav(page);vision.enter();if(page==='vision'&&option)vision.to(option,false);
 if(arriving&&history.state?.top)$('vision').scrollTop=history.state.top
}
let waiting=null;
function need(fn){
 if(lost)return fail();
 if(world)return fn();
 if(waiting){waiting=fn;return}
 waiting=fn;$('loading').classList.remove('done');$('loading').setAttribute('aria-hidden','false');opening=true;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(build()){const f=waiting;f();document.activeElement?.blur()}waiting=null}))
}
// Links from the pages into the running factory.
function visit(key,option){
 if(key==='walk')return takeWalk(option);
 if(key==='phase1'||key==='vision'||key==='part'||key==='repair')return front(key,option);
 const from=vision.S.page;wanted='#'+key;
 need(()=>{({cell:overnightCell,order:()=>launch(option),explore:()=>{explore();if(option)world.plant().select(option)},network:()=>go(13,true),produce:()=>produce('production'),cad:()=>makeOne(option?.file,false,option?.metal)})[key]();cameFrom=from;nav()})
}
// The walkthrough borrows each simulator's scene. `keep` holds its own words on
// screen while the simulator behind them changes.
function borrow(fn){keep=true;walking=true;try{fn()}finally{keep=false}}
// Whatever a visitor had set up in a simulator waits here, and goes back when they leave.
let lent=null;
function lend(mode){
 lent??={volume:state.volume,outage:state.outage,order:recoveryUI.save(),campus:prodUI.save()};
 if(mode==='explore'&&!lent.hall){const {product,issue,lots,optimized,speed}=world.plant().S;lent.hall={product,issue,lots,optimized};lent.speed=speed}
}
function giveBack(){
 if(!lent)return;
 const {volume,outage,order,campus,hall,speed}=lent;lent=null;
 Object.assign(state,{volume,outage});recoveryUI.restore(order);prodUI.restore(campus);
 if(hall){const p=world.plant();p.resetMotion();p.S.speed=speed;p.replan(hall)}
}
const same=(mode,view)=>mode==='explore'&&exploring||mode==='cell'&&celling||mode==='production'&&producing;
const walkHost={
 network:outage=>divide(1000,outage).qty,
 enter(b,[mode,view],from){
  // The concept tour borrows the hall as well. Let it hand that back first.
  if(mode==='explore'&&!exploring)world.plant().resetMotion();
  lend(mode);
  // Leave the last step's experiments behind, unless they are part of this one.
  if(b.n!==from){state.outage=false;recoveryUI.fresh();if(mode==='explore'){const s=world.plant().S;if(s.issue!=='none'||s.product||s.lots>1)world.plant().replan({issue:'none',product:0,lots:1})}}
  if(!same(mode,view))dissolve();
  borrow(()=>{
   cameFrom='';state.volume=1000;state.reach=view==='reach';state.sites=state.reach?100:3;
   if(mode==='explore'){if(!exploring)explore();else{reset();nav()}world.plant().select(view);Object.assign(world.plant().S,{speed:1,playing:true})}
   if(mode==='order')launch(view);
   if(mode==='cell'){if(!celling)overnightCell();else{reset();nav()}overnight.watch(view,b.n!==from)}
   if(mode==='production'){if(!producing||b.n!==from){prodUI.fresh();produce('production')}else nav();state.job.auto=false}
   if(mode==='network')go(13,false);
   if(mode==='tour')go(idx(view),false)
  });
  if(b.key==='three'||b.key==='software')overnight.prepare()
 },
 drive([mode,,from=0,to=1],u,dt,live){
  const p=from+(to-from)*u;
  if(mode==='order'){const j=state.job;j.playing=false;j.p=p;if(live)j.t+=dt;recoveryUI.tick(0)}
  if(mode==='cell')overnight.tick(live?dt:0);
  if(mode==='production'){prodUI.tick(live?dt:0);if(u>.42&&!state.job.released)inject()}
  if(mode==='network'||mode==='tour')state.phase=p
 },
 // The choices on a step press the same buttons the simulator has.
 choose(key,k){
  const plant=world.plant,hall=o=>{plant().replan(o);if(o.issue==='tile')plant().select('tiles');plant().S.routes=true;return plant().S};
  if(key==='stock')recoveryUI.press(k==='solid'?'block':'go.stock');
  if(key==='outage')recoveryUI.press('mode.'+k);
  if(key==='decide'){recoveryUI.press('fault.'+k);recoveryUI.press('go.decide')}
  if(key==='recut')recoveryUI.press('pin.'+k);
  if(key==='fit')recoveryUI.press('shim.'+k);
  if(key==='route'||key==='factory')return hall({issue:k});
  if(key==='cell'){if(!overnight.watching)return null;overnight.watch('cell',true);const before=overnight.S.run.finish;overnight.act(k);const r=overnight.S.run;return {ready:clockAt(r.finish),before:clockAt(before),scrap:r.scrap+r.lost}}
  if(key==='campus'){if(!state.job.released)inject();return state.job.plan}
  if(key==='network'){dissolve();state.outage=k==='off'}
  if(key==='beyond')state.sites=+k
 },
 open([key,option]){walk.S.playing=false;visit(key==='production'?'produce':key,option);cameFrom='walk';nav(visioning?vision.S.page:'')},
 sound(on){if(on!==audio.enabled)audio.toggle()},hush:audio.hold,reset
};
function inject(){borrow(()=>prodUI.release());state.job.auto=false}
function takeWalk(key){need(()=>{if(key===undefined&&walk.S.begun&&!walk.S.ended)walk.resume();else walk.open(key||'')})}
async function copyLink(button){
 const label=button.textContent;
 try{await navigator.clipboard.writeText(location.origin+location.pathname);button.textContent='Link copied'}catch{button.textContent=location.origin+location.pathname}
 setTimeout(()=>button.textContent=label,2600)
}
function launch(atShot){
   reset();play=false;stopped=false;exploring=producing=single=celling=false;rescueMode=true;nav();
   state.chapter='rx';state.phase=0;state.job=recoveryUI.enter(typeof atShot==='string'?atShot:'hero');fade();html('pins','')
}
function makeOne(file,keep=false,metal){
   rescueMode=false;
   reset();play=false;stopped=false;exploring=false;producing=false;celling=false;single=true;nav();
   state.chapter='part';state.phase=0;state.job=partUI.enter(file,keep,metal);fade();html('pins','')
}
function produce(mode='production'){
   rescueMode=false;
   single=false;
   reset();play=false;stopped=false;exploring=false;celling=false;producing=true;nav();
   state.chapter='mass';state.phase=0;state.job=prodUI.enter(mode);fade();html('pins','')
}
function overnightCell(){
 rescueMode=single=producing=exploring=false;
 reset();play=false;stopped=false;celling=true;nav();state.chapter='cell';state.phase=0;state.job=overnight.S;overnight.enter();fade();html('pins','')
}
function explore(){
 rescueMode=false;
 single=false;producing=false;celling=false;
 reset();play=false;stopped=false;exploring=true;nav();state.chapter='explore';state.phase=0;floorUI.enter();fade();html('pins','')
}
function togglePlay(){
 if(exploring){go(at,true,Math.max(0,(elapsed-scene().start)/scene().duration));return}
 if(finished){go(0,true);return}
 if(!play&&state.explode){state.explode=false;scenario()}
 if(!play)reset();play=!play;stopped=!play;if(!play)audio.hold();renderControls();
}
function findAt(v){let i=chapters.length-1;while(i>0&&chapters[i].start>v)i--;return i}
let seek=$('seek');seek.max=total;
seek.oninput=()=>{
 let value=+seek.value,i=findAt(value),p=(value-chapters[i].start)/chapters[i].duration;
 if(at!==i||finished||state.explode)go(i,play,p,false);else{reset();setPhase(p);stopped=!play}
 renderControls()
};
seek.onpointermove=e=>{let r=seek.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),v=x*total;
 $('tip').style.cssText='display:block;left:'+x*100+'%';show('tip',time(v)+'   '+chapters[findAt(v)].title)};
seek.onpointerleave=()=>{$('tip').style.display='none'};
function page(d){$('film').scrollBy({left:d*$('film').clientWidth*.84,behavior:reduced?'instant':'smooth'})}
set('back',()=>page(-1));set('forward',()=>page(1));$('film').onscroll=scrollFilm;
set('brand',()=>{front('vision');vision.to('cover')});set('walkTab',()=>{cameFrom='';takeWalk()});set('visionTab',()=>visioning&&vision.S.page==='vision'?vision.to('cover'):front('vision'));set('phaseTab',()=>front('phase1'));set('frontBack',()=>cameFrom==='walk'?need(()=>walk.resume()):front(cameFrom||'vision'));
set('trace',()=>{state.trace=!state.trace;show('trace',state.trace?'Hide routes':'Show routes');$('routekey').hidden=!state.trace});
for(const [id,fn] of Object.entries({plantTab:overnightCell,rescue:launch,makeOne:()=>makeOne(),produce:()=>produce(),explore,cellTab:overnightCell,network:()=>go(13,true)}))set(id,()=>{cameFrom='';need(fn)});set('sound',toggleSound);set('full',toggleFull);
set('more',()=>drawer('more'));set('play',togglePlay);set('prev',()=>go(Math.max(at-1,0),true));set('next',()=>go(finished?0:at+1,true));set('chapters',()=>drawer('chapters'));set('reset',()=>{reset();fade()});set('return',()=>clean(false));set('close',()=>$('panel').close());
set('speed',()=>{rate=rate===1?1.5:rate===1.5?2:rate===2?.5:1;show('speed',rate+'×')});
function drawList(list){return list.map(([key,value])=>'<div class="row stat"><span>'+key+'</span><em>'+value+'</em></div>').join('')}
function drawer(what){
 let modal=$('panel'),c=scene();modal.dataset.page=what;
 if(!modal.open){if(walking&&walk.frame.busy)audio.hold();ui.resume=play;play=false;stopped=true;renderControls()}
 let d=details[at],over=pad(at+1)+' / '+c.brow,body='',buttons={};
 function button(id,label,fn,ic='play'){buttons[id]=fn;return '<button class="action" id="'+id+'">'+icon(ic)+label+'</button>'}
 if(what==='capacity'){
   over='Concept network · Capacity';
   body='<h2>What can we promise?</h2><p>Change monthly demand. Each site has a limited number of qualified slots, including reserve capacity. These volumes are illustrative.</p><div id="capacity">'+liveCapacity()+'</div>'+button('interrupt',state.outage?'Restore Austin':'Take Austin offline',()=>{state.outage=!state.outage;scenario();drawer('capacity')},'globe')+'<hr><a class="past" href="planning/" target="_blank" rel="noopener">Open the original planning simulation</a>';
 }else if(what==='chapters'){
 over='Guided tour · '+time(total);
 body='<h2>Chapters</h2>'+chapters.map(o=>'<button class="row '+(o.index===at?'active':'')+'" data-ch="'+o.index+'"><span>'+pad(o.index+1)+'</span>'+o.title+'<span>'+time(o.start)+'</span></button>').join('')
 }else if(what==='more'){
 over='FORGE · Concept simulation';
 body='<h2>Display & controls</h2><p>Drag to orbit. Scroll or pinch to inspect a detail. Resume playback to return to the guided camera.</p>'+
 '<button class="row" id="tour">Concept tour<em>'+time(total)+'</em></button><button class="row" id="quality">Render quality<em>'+({auto:'Adaptive',full:'High',low:'Efficient'}[filter])+'</em></button><button class="row" id="cinema">Hide interface<em>H</em></button><button class="row" id="screen">Fullscreen<em>F</em></button><button class="row" id="sounds">Sound and narration<em>'+(audio.enabled?'On':'Off')+'</em></button><button class="row" id="about">About the concept'+icon('info')+'</button><a class="row past" href="planning/" target="_blank" rel="noopener">Original planning simulation<em>New tab</em></a><hr><p>Space plays or pauses. Left and right skip chapters. R resets the camera. Esc closes this panel.</p><small>Illustrative engineering model. Timelines, inspection readings, trials and sites are simulated. Geography by Natural Earth. Night lights from NASA Earth Observatory, Black Marble 2016.</small>';
if(visioning){
 over='FORGE';
 body='<h2>Display and sound</h2>'+(document.documentElement.requestFullscreen?'<button class="row" id="screen">Fullscreen<em>F</em></button>':'')+'<button class="row" id="sounds">Sound and narration<em>'+(audio.enabled?'On':'Off')+'</em></button><hr><p>This is research and ideation. The photos are concept images. The numbers come from our own simulations, or are marked as assumptions.</p>'
}
buttons.quality=()=>{filter=filter==='auto'?'full':filter==='full'?'low':'auto';quality=filter==='low'?.65:1;world.setQuality(quality);frames=[];drawer('more')};
 buttons.tour=()=>{ui.resume=false;modal.close();go(0,true)};
 buttons.cinema=()=>{modal.close();clean(true)};buttons.sounds=()=>{modal.close();audio.show()};
 buttons.screen=()=>{modal.close();toggleFull()};buttons.about=()=>drawer('about')
 }else if(what==='robot'){
 over='Handling robot · F60-32';body='<h2>Move the work.</h2><p>A six-axis arm carries the aluminum adapter between known interface points. Its wrist keeps a two-finger gripper aligned as the shoulder and elbow move.</p><h3>What changes between jobs?</h3><p>Finger profiles, grip force, pickup reference and clearance must suit the part. For unfamiliar shapes the cell would load qualified tooling, verify presence, then confirm seating before it lets go.</p>'+button('visit','See the fixture',()=>go(3,true))
 }else if(what==='trial'){
 over='Illustrative experiment · 02 h';body='<h2>Test a new support.</h2><p>Six blanks alternate between the original and proposed supports. Compare the wall error after release in micrometres. Lower is better.</p><div id="tests"></div><div id="trialResult"></div>';
 }else if(what==='parallel'||what==='probing'||what==='passport'){
 let parallel=what==='parallel',probe=what==='probing';over='Q1-'+state.rev+' · Simulated order';
 body='<h2>'+(parallel?'Three paths, one kit.':probe?'Inspection record.':'As built. Unit 037.')+'</h2>'+drawList(parallel?[['Aluminum body','CNC 01'],['Polymer cover','Printer 02'],['M6 screws × 4','Stock rack'],['Motor','Reserved'],['Join','Bench 01']]:probe?[['Datum A','Top face'],['Bore · target 24 mm','24.006 mm'],['Mounting holes','4 × Ø6.6 mm'],['Cable exit',state.rev==='A'?'Left':'Front'],['Unused wall','Check required']]:[['Configuration','Q1-'+state.rev],['Lot','Aluminum · 037'],['Cover','Polymer · 02'],['Pickup','Fri · 17:00'],['Inspection','Released part']])+'<p>'+(parallel?'Reserve the slowest path first and use its finish time to sequence the others.':probe?'A good bore reading tells us nothing about an extra notch. The next check inspects the opposite wall.':'Reorder against the installed configuration. A newer drawing may place the cable exit on the other side.')+'</p>'+button('visit',parallel?'See assembly':probe?'Test the tray':'Review revision',()=>go(parallel?8:probe?7:1,true))
 }else{
 if(what==='about'){d=details[0];over='FORGE · Concept simulation'}
 body='<h2>'+d[0]+'.</h2><p>'+d[1]+'</p><h3>'+d[2]+'</h3><p>'+d[3]+'</p><h3>'+d[4]+'</h3><p>'+d[5]+'</p>'+button('continue','Continue tour',()=>{ui.resume=true;modal.close()})+'<small>Concept simulation. Dimensions and operating scenarios illustrate a proposed design.</small>'
 }
 show('over',over);html('inside',body);for(let key in buttons)if($(key))set(key,buttons[key]);
 modal.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>go(+b.dataset.ch,true));
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 if($('qty'))$('qty').oninput=e=>{
   state.volume=+e.target.value;scenario();
   const div=document.createElement('div');div.innerHTML=liveCapacity();
   document.querySelector('.quantity strong').textContent=state.volume.toLocaleString('en-US');
   $('alloc').innerHTML=div.querySelector('#alloc').innerHTML;$('alloc').nextElementSibling.replaceWith(div.querySelector('p'))
 };
 if(what==='trial'){
 let counter=0,samples=[46,18,38,14,42,16];
 const run=()=>{if(!$('tests'))return;
 let i=counter++;$('tests').insertAdjacentHTML('beforeend','<div class="test"><b>'+(i%2?'New':'Original')+'</b><div style="background:'+(i%2?'var(--accent)':'#a1adb7')+';width:'+samples[i]*1.24+'%"></div>'+samples[i]+' µm</div>');
 if(counter<6)ui.timer=setTimeout(run,410);else html('trialResult','<h3>Mean error fell from 42 to 16 µm.</h3><p>Hold for confirmation. Three samples per setup justify a larger test on unseen parts. Quality must approve the new method before it enters production.</p>')};run()
 }
}
$('panel').onclose=()=>{clearTimeout(ui.timer);if(ui.resume&&!rescueMode&&!exploring&&!producing&&!celling&&!single&&!finished){reset();play=true;stopped=false;renderControls();}ui.resume=false};
$('panel').onclick=e=>{if(e.clientX<$('panel').getBoundingClientRect().left)$('panel').close()};
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.target.closest?.('#mix11'))return;
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&e.key.toLowerCase()==='m'&&!e.target.matches('input,textarea')){toggleSound();return}
 if($('svDialog').open||$('pxDialog').open||$('logic').open||$('plantDialog')?.open||$('panel').open||e.altKey||e.metaKey||e.ctrlKey||e.target===seek&&e.key.startsWith('Arrow'))return;
 if(e.key===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 if(visioning){
   if(['ArrowRight','ArrowLeft'].includes(e.key)&&!e.target.matches('input')&&vision.key(e.key,e.target))e.preventDefault();
   if(e.key==='f'){e.preventDefault();toggleFull()}
   return
 }
 if(walking&&[' ','ArrowRight','ArrowLeft'].includes(e.key)&&!e.target.matches('input')){if(e.key===' '&&e.target.matches('button:focus-visible'))return;e.preventDefault();walk.key(e.key);return}
 if(rescueMode&&[' ','ArrowRight','ArrowLeft','r'].includes(e.key)){if(!e.target.matches('input')){e.preventDefault();recoveryUI.key(e.key)}return}
 if(single&&[' ','ArrowRight','ArrowLeft','r'].includes(e.key)&&!e.target.matches('input')){e.preventDefault();partUI.key(e.key);return}
 if(producing&&[' ','ArrowRight','ArrowLeft','r'].includes(e.key)&&!e.target.matches('input')){e.preventDefault();prodUI.key(e.key);return}
 if(celling&&[' ','ArrowRight','ArrowLeft','r'].includes(e.key)&&!e.target.matches('input')){e.preventDefault();overnight.key(e.key);return}
 if(exploring&&[' ','ArrowRight','ArrowLeft','r'].includes(e.key)&&!e.target.matches('input')){
   e.preventDefault();floorUI.key(e.key);return
 }
 if(e.key===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 let run={' ':togglePlay,'ArrowLeft':()=>go(Math.max(0,at-1),true),'ArrowRight':()=>go(Math.min(at+1,13),true),r:reset,h:()=>clean(!state.clean),f:toggleFull,m:toggleSound,Escape:()=>{if(state.clean)clean(false);else if(world?.free)reset();else if(exploring&&!walking)go(at,false)}}[e.key];
 if(run){e.preventDefault();run()}
});
window.addEventListener('resize',()=>{if(world)chapterFocus()});
document.onvisibilitychange=()=>{latest=0;audio.visibility()};
function advance(ts){
 let dt=latest>0?Math.min(.14,(ts-latest)*.001):0;latest=ts;
 if(visioning||!world||lost){if(visioning&&audio.active){audio.pace(dt);audio.frame(soundFrame())}frameId=requestAnimationFrame(advance);return}
 const elapsedFrame=dt;dt=audio.pace(dt);
 if(play||single||exploring||producing||celling||walking||!stopped&&!reduced&&!at)t+=dt*(play?rate:1);
 if(play){
 elapsed+=dt*rate;
 if(elapsed>=total){setPhase(1);finished=true;play=false;stopped=true;scenario();renderControls()}
 else if(elapsed>=scene().start+scene().duration)go(at+1,true);
 else state.phase=(elapsed-scene().start)/scene().duration;
 if(at===7&&state.bad&&state.phase>.795){state.bad=false;scenario();audio.chime()}
 if(at===3&&!state.safe&&state.phase>.81){state.safe=true;scenario()}
 timeline();phaseLabel()
 }
 // Each preview builds a different scene and can hold up the picture, so they are
 // only drawn while the strip that holds them is on the screen.
 const previews=clock<chapters.length&&!!$('film').offsetParent;
 if(previews&&ts>firstTime+150&&ts-ui.capture>74){
 let c=chapters[clock],out=$('film').children[clock].querySelector('canvas');ui.capture=ts;
 world.snap({...plain,chapter:c.id,phase:c.thumb,explode:false,clean:false},out);
 clock++;
 }
 state.delta=$('panel').open||$('pxDialog').open||$('logic').open?0:dt;
 if(walking)walk.tick(state.delta);else if(rescueMode)recoveryUI.tick(state.delta);else if(single)partUI.tick(state.delta);else if(producing)prodUI.tick(state.delta);else if(celling)overnight.tick(state.delta);
 if(exploring)world.plant().S.raised=walking;
 // A new size clears the picture, so it is set just before the next one is drawn.
 if(filter==='auto'&&!previews&&dt>0&&ts>firstTime+5000&&(!stopped||exploring||producing||celling||rescueMode||walking)){
 frames.push(elapsedFrame);
 if(frames.length>=90){let mean=frames.reduce((x,y)=>x+y,0)/frames.length;
 if(mean>.036&&quality>.68){quality=Math.max(.65,quality-.16);world.setQuality(quality)}
 else if(mean<.018&&quality<1){quality=Math.min(1,quality+.07);world.setQuality(quality)}frames=[]}
 }
 world.frame(t,state);if(held)release();
 if(walking){walk.paint();if(rescueMode)recoveryUI.paint();else placePins()}
 else if(rescueMode)recoveryUI.paint();else if(single)partUI.paint();else if(producing)prodUI.paint();else if(celling)overnight.paint();else if(exploring)floorUI.paint();else placePins();
 if(opening){opening=false;$('loading').setAttribute('aria-hidden','true');firstTime=ts;requestAnimationFrame(()=>$('loading').classList.add('done'))}
 if(audio.active)audio.frame(soundFrame());
 frameId=requestAnimationFrame(advance)
}
function fail(){
 $('loading').classList.remove('done');
 html('message','3D view unavailable<br><br><button class="action" id="leave">Back to the page</button> <button class="action" id="retry">Retry 3D</button> <button class="action" id="read">Read the tour</button>');
 $('loading').setAttribute('aria-hidden','false');set('leave',()=>front(vision.S.page));
 set('retry',()=>{if(visioning&&wanted)history.replaceState(null,'',wanted);location.reload()});set('read',()=>{show('over','FORGE / Text walkthrough');html('inside',details.map((a,i)=>'<h3>'+pad(i+1)+' · '+a[0]+'</h3><p>'+a[1]+'</p><p>'+a[3]+'</p><p>'+a[5]+'</p>').join(''));$('panel').showModal()})
}
function build(){
 try{
 world=createWorld($('scene'),manual);ui.capture=0;
 recoveryUI=makeUI({world,reset,fade,lab:makeOne});
 partUI=consoleUI({world,reset,fade,batch:()=>produce('submit'),floor:()=>produce('part'),chime:()=>audio.chime(),overnight:overnightCell});
 overnight=cellUI({world,reset,fade,chime:()=>audio.chime(),part:()=>partUI.model(),choosePart:()=>makeOne(undefined,true)});
 prodUI=makeProductionUI({makeOne,part:()=>partUI.order(),lab:()=>makeOne(undefined,true),world,icon,reset,fade,explore,audio:()=>audio.chime()});
 walk=makeWalk({host:walkHost});
 floorUI=installFloor({launch,world,reset,icon,audio:()=>audio.chime(),jump:go,clean,hide:()=>state.clean});
 $('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(!visioning)fail()});
 $('scene').addEventListener('webglcontextrestored',()=>lost=false);
 show('total',time(total));html('film',chapters.map(c=>'<button aria-label="'+pad(c.index+1)+' '+c.title+'"><canvas width="368" height="200"></canvas><span>'+pad(c.index+1)+'</span><b>'+c.title+'</b></button>').join(''));
 Array.from($('film').children).forEach((b,i)=>b.onclick=()=>go(i,true));
 html('ticks',chapters.slice(1).map(c=>'<b style="left:'+c.start/total*100+'%"></b>').join(''));
 const was=linked;linked=false;go(0,false,0,false);linked=was;
 $('fMass').onclick=()=>produce();
 return true
 }catch(e){world=null;console.error(e);fail();return false}
}
function boot(){
 vision=makeVision({root:$('vision'),go:visit,copy:copyLink});
 function deepLink(){
   const [route,option]=location.hash.split('/');
   if(['','#vision'].includes(route))front('vision');
   else if(['#walk','#story'].includes(route))need(()=>arrive(()=>walk.open(option||'')));
   else if(route==='#phase1')front('phase1',option);
   else if(route==='#part'||route==='#repair')front(route.slice(1));
   else need(()=>arrive(factoryLink))
 }
 function factoryLink(){
   const route=location.hash;
   if(['#order','#recovery'].includes(route))launch();
   if(['#factory','#measure','#rework','#handoff','#bench','#brief','#spring'].includes(route))launch(({'#spring':'spring','#factory':'floor','#measure':'master','#rework':'decide','#handoff':'unload','#bench':'bench','#brief':'order'})[route]);
   if(location.hash==='#cad')makeOne();
   if(location.hash==='#cell')overnightCell();
   if(location.hash==='#tour')go(0,false);
   if(location.hash==='#network')go(13,true);
   if(['#batch','#production','#surge'].includes(location.hash))produce(location.hash==='#batch'?'submit':location.hash==='#surge'?'surge':'production');
   if(['#explore','#flow','#campus','#aisle'].includes(location.hash)){explore();if(location.hash!=='#explore')world.plant().select(location.hash.slice(1))}
 }
 // A link such as #explore also matches a button's id, and the browser would focus it.
 linked=true;arrive(deepLink);if(!visioning)document.activeElement?.blur();
 window.addEventListener('hashchange',()=>{cameFrom=visioning?vision.S.page:'';arrive(deepLink);if(!visioning)document.activeElement?.blur()});
 // Remember how far down the page was, so Back returns to the same place.
 let saving;$('vision').addEventListener('scroll',()=>{place=$('vision').scrollTop;clearTimeout(saving);saving=setTimeout(()=>{if(visioning)history.replaceState({top:$('vision').scrollTop},'')},120)},{passive:true});
 if(visioning){opening=false;$('loading').setAttribute('aria-hidden','true');$('loading').classList.add('done')}
 advance(performance.now())
}
requestAnimationFrame(()=>requestAnimationFrame(boot))

