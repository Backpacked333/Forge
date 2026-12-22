import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,pool} from '../engine/forge.js';
import {model,json} from '../engine/load.js';
import {makePlans,seat,foot,top} from './software-plan.js';
import {makeMoney,at} from './software-money.js';
import {plans,shop,hours,week,mills,limit,fits,mark,sure,shown,bore,squeezed,needs,rise,sheet} from '../sim/software.js';
// Sell the thinking. The visitor is the machinist, at his own vise, and FORGE's screen stands
// beside it with a plan on it. One plan is right for a reason that can be seen, the next one
// looks right and is not. The machinist says why, the reason is saved, and the next thin
// parts arrive with it. That is what we sell. After that: who pays first, who pays later,
// and the test. Sums are in sim/software.js.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,ease=u=>smoothstep(u,0,1),usd=n=>'$'+n.toLocaleString('en-US'),mm=(v,n=3)=>v.toFixed(n)+' mm';
// Every beat: its line, its hint, where to look from, how long, and what follows. run: it
// goes on by itself. The others wait for the machinist, unless nobody touches anything.
// n is the part in the vise. Hands off the thin plate is left out: it is there for whoever
// approves the first plan by hand.
const beats={
 a1:{n:0,line:'You are the machinist. Is this plan safe to cut?',hint:'Our software wrote it. Press the part to approve, the jaws to object.',shot:'one',sec:8.5,next:'y1',ask:1},
 g1:{n:0,line:'The jaws only touch a spare strip. It gets cut off later.',hint:'Nothing presses on the part itself.',shot:'grip',sec:6,next:'y1',ask:1},
 y1:{n:0,line:'Approved. The jaws only hold metal that gets cut away.',hint:'The glowing strip is spare. Nothing presses on the part itself.',shot:'grip',sec:5,next:'a3',run:1},
 a2:{n:1,line:'A thin plate. This plan says: laser it, never clamp it.',hint:'Press the plate to approve it. Or try the vise and see why.',shot:'two',sec:5.5,next:'v2',ask:1},
 v2:{n:1,line:'In a vise, three millimetres of metal bends like a ruler.',hint:'So the plan lays it flat and presses on nothing.',shot:'two',sec:6,next:'y2',ask:1},
 y2:{n:1,line:'Approved. Two minutes on a laser, over an hour on a mill.',hint:"By the planner's own estimate.",shot:'two',sec:4.5,next:'a3',run:1},
 a3:{n:2,line:'A gearbox housing with a thin wall. Is this one safe?',hint:'Same vise, same grip. Approve it, or question the jaws.',shot:'three',sec:5.5,next:'s3',ask:1},
 s3:{n:2,line:'The jaws squash the wall. Let go, and the bore springs oval.',hint:'This is what the plan would have done on your mill.',shot:'over',sec:9.2,next:'w3',run:1},
 w3:{n:2,line:'Why did it fail? Your answer goes into the planner.',hint:'Try the squeeze first. Is there one that works?',shot:'over',sec:3.4,next:'r3'},
 r3:{n:2,line:'So the plan is drawn again, held from the inside.',hint:'Bore first, while the metal is thick. Then grip it evenly from inside.',shot:'three',sec:6.2,next:'l3',ask:1},
 l3:{n:2,line:'Your reason is saved. The next thin part arrives already held from inside.',hint:'That is what we sell: a plan that remembers what a machinist knows.',shot:'learn',sec:10,next:'shop'},
 shop:{line:`First to pay: a small shop. ${week} hours of planning a week becomes ${shop.after}.`,hint:'Our estimate: 4 hours a design, 7 in 10 saved, at $75 an hour.',shot:'shop',sec:7.5,next:'four'},
 four:{line:'Later: one maker, four plants, the same plan in all of them.',hint:'Each dot is a part. Plant 3 spreads too wide, so it stops.',shot:'four',sec:7.5,next:'test'},
 test:{line:`The test: ${mark.pass} of ${mark.of} plans approved with no change.`,hint:'It would show that a machinist trusts the plan, not that it runs alone.',shot:'test',sec:99}
},plan=k=>/\d$/.test(k),setOf=k=>plan(k)?'plan':k;
export async function make(ctx){
 const [kit,part,hold,path,loops]=await Promise.all([model('software.glb'),model('part.glb'),model('hold.glb'),json('path.json'),json('software-kerf.json')]);
 const S=stage(ctx,{grid:.5,fade:15,fog:.013,sun:2.7,env:1.3,floor:0x1c2a33}),sc=S.scene,D=ctx.sound,upright=innerWidth<innerHeight,narrow=upright,short=!upright&&innerHeight<560,R=makePlans(kit,part,hold,path,loops,narrow),M=makeMoney(narrow);sc.add(R.root,M.root);const under=pool(5,4,0x9fd8e6,.13);sc.add(under);
 const st={b:'',t:0,clock:0,last:'a1',ok:[0,0,0],part:0,on:1,open:0,swap:0,slat:0,force:4000,why:0,vise:0,press:0,mix:0,want:1,designs:10,four:0,limit,test:0,yes:mark.pass,slip:0,fade:1,move:null,mine:0,wired:0,seen:[]};
 // Where to stand. The eye is in front and above, and the picture sits right of the words.
 const see=(x,y,z,turn,high,far,o={})=>shotOf([x+far*Math.sin(turn)*Math.cos(high),y+far*Math.sin(high),z+far*Math.cos(turn)*Math.cos(high)],[x,y,z],32,{up:.3,tall:!upright?1.3:innerWidth>760?.95:.7,shift:[.08,short?-.03:.005],...o});
 const shots=narrow?{one:see(.35,1.15,-.2,-.3,.5,7.8),grip:see(.4,1.2,-.1,-.28,.42,7.2),two:see(.35,1.1,-.2,-.3,.56,8),three:see(.35,1.15,-.2,-.3,.5,7.8),over:see(.4,1.35,-.35,-.2,.8,7.6),learn:see(innerWidth>760?1.25:.95,1.05,0,-.12,.5,innerWidth>760?9.6:8.8)}
  :{one:see(1.05,1.2,-.2,-.3,.46,8.7),grip:see(.95,1.36,-.15,-.26,.38,7.5),two:see(1.05,1.15,-.2,-.3,.52,8.9),three:see(1.05,1.2,-.2,-.3,.46,8.5),over:see(.9,1.42,-.55,-.2,.72,8.7),learn:see(2.06,1.05,-.1,-.1,.44,11.3)};
 Object.assign(shots,{shop:see(at.shop.x+(narrow?.05:.55),1.05,.1,-.2,.42,12.6,{up:.34,...narrow&&{tall:innerWidth>760?1:.85}}),four:see(at.four.x+.1,.2,.95,-.1,.78,21.5,{tall:!upright?1.3:innerWidth>760?1.3:1.05,up:.32}),test:narrow?see(at.test.x+.1,.3,-1.3,-.16,.82,15.4,{up:.3}):see(at.test.x+1.15,.5,.1,-.2,.82,15.2)});
 const B=()=>beats[st.b],say=(a,b='')=>ctx.say(a,b),fresh=()=>Object.assign(st,{ok:[0,0,0],swap:0,slat:0,vise:0,press:0,why:0,force:4000,clock:0,wired:0});
 // The set changes first, then the words. Another part comes down into the vise and is
 // named as it lands. Another set comes up out of a short dark. Nothing flies past in between.
 function to(b){const was=st.b;if(!was||ctx.still)return begin(b);
  if(setOf(b)!==setOf(was)||b==='a1')st.move={b,t:0,dark:1};else if(beats[b].n!==beats[was].n)st.move={b,t:0};else{st.move=null;begin(b)}}
 function begin(b){const was=st.b,q=beats[b];if(b==='a1')fresh();st.b=b;st.t=0;if(plan(b)){st.last=b;if(ctx.still||!was||setOf(was)!=='plan')st.part=q.n,st.on=1}
  if(!was||setOf(b)!==setOf(was)||b==='a1')ctx.eye.cut(shots[q.shot]);else if(beats[was].shot!==q.shot)ctx.eye.go(shots[q.shot],b==='l3'?2.6:2);
  if(b==='s3'){st.force=4000;if(!ctx.still)D.play('clamp2',{gain:.2})}if(b==='w3')st.why=0;if(b==='shop'){st.mix=0;st.want=1}if(b==='four')st.four=0;if(b==='test')st.test=0;
  if(b==='y1'||b==='y2'||b==='l3'){st.ok[q.n]||=.001;D.play('latch1',{gain:.2});D.hit([[523,.4,.3],[784,.5,.2]],{gain:.1})}if(b==='r3')D.play('air',{gain:.06,rate:1.1});
  say(q.line,q.hint)}
 const start=()=>{st.mine=0;to('a1')};
 // What the machinist can do. A move that is under way is finished first.
 const free=f=>()=>{if(!st.move)f()},approve=free(()=>{st.mine=1;if(st.b==='a1'||st.b==='g1')to('y1');else if(st.b==='a2'||st.b==='v2')to('y2');else if(st.b==='a3'){to('s3');ctx.hint('Approved, so here is what would happen on the mill.')}else if(st.b==='r3')to('l3')}),
  doubt=free(()=>{st.mine=1;if(st.b==='a1')to('g1');else if(st.b==='a2')to('v2');else if(st.b==='a3'){to('s3');ctx.hint('Good eye. Here is what would happen on the mill.')}}),
  blame=()=>{const F=needs+100;st.force=st.force>F-300?1000:4000;st.t=0;D.tick({gain:.1});say('No single squeeze does both jobs. Soft slips, hard bends.',short?'Clamping twice also works.':'Clamping again, lightly, also works. An even grip from inside is steadier.')},
  // The answer is written on the screen, the light carries it there, then the plan changes.
  because=()=>{if(st.b!=='w3'||st.why)return;st.why=.001;st.t=0;say(beats.w3.line,short?'':'Your reason goes in, and the planner starts again.');D.hit([[523,.4,.3],[784,.5,.2]],{gain:.12})};
 const next={w3:because,l3:()=>to('shop'),shop:()=>to('four'),four:()=>to('test')},main=()=>(next[st.b]||approve)();
 const view=()=>setOf(st.move?.b||st.b),Q=()=>squeezed(st.force),ways=R.later;
 return {scene:sc,shots,R,start:'one',limits:{x:.7,y:.3,zoom:.4},st,length:98,
  look:()=>({exposure:1.28*st.fade,bloom:.07,aperture:.004,maxBlur:.005,vignette:.22}),
  hero:()=>plan(st.b)?V(0,1,0):at[st.b]?.clone()||V(),
  back:{how:`FORGE would propose how to hold and cut a part. A machinist approves it or says what is wrong, and the reason changes the next plan. The squeezed bore is a thin ring formula with one guess in it, drawn ${shown} times too big.`,
   hard:"One bad plan can wreck a machine, so a machinist would check the early ones. We never see the cut itself: without results, the learning stops. And there is rarely one right answer. This housing could also be clamped twice, hard, then lightly.",
   worth:`One small shop would get about ${shop.hours.toLocaleString('en-US')} expert hours back a year, worth about ${usd(shop.value)}. We would charge a fifth of that, ${usd(shop.price)}. Every figure here is our own estimate.`},
  controls:[
   {id:'squeeze',type:'range',label:'Squeeze',min:.5,max:6,step:.5,get:()=>st.force/1000,set:v=>{st.force=v*1000;st.t=0},text:()=>(st.force/1000).toFixed(1)+' kN',when:()=>st.b==='w3'&&!st.why},
   {id:'designs',type:'range',label:'New designs a week',min:4,max:14,step:1,get:()=>st.designs,set:v=>{st.designs=v;st.t=0;const h=hours(v);say(`First to pay: a small shop. ${h.before} hours of planning a week becomes ${Math.round(h.after)}.`,h.before>week?`One programmer has ${week} hours. Without us, the rest of the work waits.`:beats.shop.hint)},text:()=>st.designs+' designs',when:()=>st.b==='shop'},
   {id:'limit',type:'range',label:'Limit on the part',min:.005,max:.05,step:.005,get:()=>st.limit,set:v=>{st.limit=v;st.t=0;const f=fits(v),n=f.filter(Boolean).length;ctx.hint(n===4?'A loose limit. All four plants can keep it.':n===3?beats.four.hint:`A tighter limit. Only ${n} of 4 plants can keep it.`)},text:()=>mm(st.limit),when:()=>st.b==='four'},
   {id:'yes',type:'range',label:'Approved with no change',min:60,max:100,step:1,get:()=>st.yes,set:v=>{st.yes=v;v<mark.pass?say(`${v} of ${mark.of} is not enough. We need ${mark.pass}.`,'We would stop and read every reason a machinist gave.'):say(beats.test.line,beats.test.hint)},text:()=>st.yes+' plans',when:()=>st.b==='test'&&st.test>=1},
   {id:'go',type:'button',tone:'main',label:'Approve',text:()=>({w3:'The wall is thin',l3:'What it saves',shop:'Later customers',four:'The test'})[st.b]||'Approve',run:main,when:()=>B()?.ask||next[st.b]&&!(st.b==='w3'&&st.why)},
   {id:'no',type:'button',label:'Check the grip',text:()=>({a1:'Check the grip',a2:'Try the vise',a3:'Question the jaws',w3:'The squeeze was wrong'})[st.b],run:()=>st.b==='w3'?blame():doubt(),when:()=>['a1','a2','a3'].includes(st.b)||st.b==='w3'&&!st.why},
   {id:'us',type:'button',label:'Without us',text:()=>st.want?'Without us':'With us',run(){st.want=st.want?0:1;st.t=0},when:()=>st.b==='shop'},
   {id:'again',type:'button',label:'Check again',run:start,when:()=>st.b==='l3'}],
  views:{list:[['plan','Plan'],['shop','Shop'],['four','Four plants'],['test','The test']],get:view,set:v=>{if(v!==view()){if(v==='plan'&&st.last==='l3')st.last='a1';to(v==='plan'?st.last:v)}}},
  rows(){const b=st.b,q=B();if(!q)return [];
   if(q.n===0)return [['Hold','Jaws on a spare strip'],['Cut','On a mill, from one side'],['Time',plans[0].minutes+' minutes for one part']];
   if(q.n===1)return b==='v2'?[['Hold','Jaws on the edges','bad'],['Push the jaws',`${sheet.close} mm further`],['The middle rises',Math.round(rise())+' mm','bad']]:[['Hold','Flat on slats'],['Cut','With a laser'],['Time',plans[1].minutes+' minutes for one part']];
   if(b==='a3'||b==='s3'&&st.t<1)return [['Hold','Jaws on the outside'],['Cut','On a mill, from both sides'],['Time',plans[2].minutes+' minutes for one part']];
   if(b==='s3'||b==='w3'){const k=Q(),bad=k.oval;return [...(b==='s3'?[['Squeeze',(st.force/1000).toFixed(1)+' kN']]:[]),['Holds the rough cut',k.slips?`No, that needs ${(needs/1000).toFixed(1)} kN`:'Yes',k.slips?'bad':'good'],['Bore when let go',b==='s3'&&st.t<4.9?'Still clamped':`${k.narrow.toFixed(3)} to ${mm(k.wide)}`,b==='s3'&&st.t<4.9?'':bad?'bad':'good'],['Bore should be',`${bore.size}.000, give or take ${bore.allow.toFixed(3)}`]].slice(0,short&&b==='w3'?2:4)}
   if(b==='r3')return [['Hold','From inside the bore','good'],['Bore when let go','Round','good'],['Time',`${plans[2].minutes+plans[2].extra} minutes, ${plans[2].extra} more than before`]];
   if(b==='l3')return [['Saved from you','Thin wall: hold from inside','good'],['Used on',short||upright?'Every thin part after':'Every thin part after this','good']];
   if(b==='shop'){const h=hours(st.designs);return [['Worth to the shop',usd(Math.round(h.value/1000)*1000)+' a year'],['We would charge',usd(Math.round(h.price/1000)*1000)+' a year']].slice(short?1:0)}
   if(b==='four'){const f=fits(st.limit),n=f.filter(Boolean).length;return [['Widest spread, plant 3',mm(mills[2].spread),f[2]?'':'bad'],['Plants running',`${n} of 4`,n===4?'good':'']].slice(short?1:0)}
   const k=st.test<1?Math.round(st.test*mark.of):mark.of,[a,z]=sure(st.yes),done=st.test>=1;return [...(done?[]:[['Plans checked',`${k} of ${mark.of}`]]),['Approved unchanged',done?`${st.yes}. We need ${mark.pass}`:'Counting',done?(st.yes>=mark.pass?'good':'bad'):''],['So the true share is',done?`${Math.round(a*100)} to ${Math.round(z*100)} in 100`:'Not known yet'],['Still unknown','If it can run alone','bad']]},
  pins(){const b=st.b,p=(x,y,z,text,kind='',up=24)=>({at:V(x,y,z),text,kind,up}),scr=(text,kind='good')=>({at:R.screen.localToWorld(V(.1,.86,.48)),text,kind,up:-40});if(st.move)return [];
   if(b==='a1')return [scr('Our software'),p(.12,seat[0]+.42,.1,'Cutter path','good',44),p(-.95,.62,.6,'Your vise','',-34)];
   if(b==='g1'||b==='y1')return [p(-.1,seat[0]+.05,.58,'Spare strip','good',-46),p(-.1,seat[0]+.38,0,'The part','',40)];
   if(b==='a2'||b==='y2')return st.vise>.05?[]:[scr('Our software'),p(1.1,.6,.9,'Slats','',-40),p(-.75,.66,-.3,'Laser path','good',36)];
   if(b==='v2')return st.press>.6?[p(0,seat[1]+.2,-.2,'Bends','bad',30)]:[];
   if(b==='a3')return [p(-.42,seat[2]+.42,.35,'Thin wall','',40),scr('Our software')];
   if(b==='s3'||b==='w3'){if(b==='s3'&&st.t<1.2||st.why)return [];if(b==='w3'&&Q().slips&&!Q().oval)return [p(.3,seat[2]+.45,-.3,'Slips','bad',30)];const loose=b==='w3'||st.t>5.1;return loose?[p(-.485*.7,seat[2]+.43,.485*.7,`Drawn ${shown} times too big`,'bad',-40),p(0,seat[2]+.43,-.485,'Should be round','good',30)]:[p(-.53,seat[2]+.4,.1,'Squashed in','bad',34),...(st.t>1.9?[p(.1,seat[2]+.3,.43,'Bore cut round','',-60)]:[])]}
   if(b==='r3')return st.swap>.9?[p(0,foot+.8,.1,'Holds from inside','good',46)]:[];
   if(b==='l3'){const l=st.seen;return [...(l[0]?[{at:V(ways[0][0],.1,ways[0][1]+.6),text:'This one came right',kind:'good',up:-30}]:[]),{at:V(-.1,1.15,.2),text:'You fixed this one',up:34}]}
   const o=(k,x,y,z,text,kind='',up=26)=>({at:V(x,y,z).add(at[k]),text,kind,up});
   if(b==='shop'){const h=hours(st.designs),x=clamp(Math.floor(h.before/8/2),1,4)-2;return st.mix>.95?[o('shop',-2,1.2,1,`${Math.round(h.after)} hours left`),o('shop',x+.6,1.95,1,`${Math.round(h.saved)} hours given back`,'good')]:st.mix<.05?[o('shop',.86,1.95,1,`${h.before} hours of planning`,h.before>week?'bad':'')]:[]}
   if(b==='four'&&st.four>.9)return [0,1,2,3].map(i=>({at:M.mark(i,V()),text:'Plant '+(i+1)+(fits(st.limit)[i]||upright?'':', stopped'),kind:fits(st.limit)[i]?'':'bad',up:0}));
   if(b==='test')return [o('test',...M.judge.toArray(),'Their machinist','',20)];
   return []},
  enter(){st.paid=false;st.b='';st.move=null;st.fade=1;start()},
  press(p){const b=st.b;if(!plan(b)||st.move)return;const on=(...l)=>p.ray.intersectObjects(l.filter(o=>o.visible),true).some(h=>h.object.visible);if(on(R.screen))return B()?.ask||next[b]?main():0;const part=[R.one,R.two,R.three][B().n];
   if(B().ask){if(on(part))approve();else if(on(R.mill,R.laser))doubt()}else if(b==='w3'&&on(part,R.mill))because()},
  hover(p){return plan(st.b)&&(B().ask||next[st.b])&&p.ray.intersectObjects([R.screen,R.mill,R.laser,R.one,R.two,R.three].filter(o=>o.visible),true).some(h=>h.object.visible)?'pointer':''},
  update(dt){
   const fast=ctx.still;st.t+=dt;st.clock+=dt;const q=B(),b=st.b,t=st.t,toward=(v,w,s)=>fast?w:v<w?Math.min(w,v+dt/s):Math.max(w,v-dt/s);
   if(b==='w3'&&st.why){st.why+=dt;if(st.why>(fast?.1:2.6))to('r3')}
   else if(!st.move&&t>q.sec&&q.next&&(q.run||ctx.idle()>13)){if(b==='w3')because();else to(b==='y1'&&st.mine?'a2':q.next)}
   const m=st.move;if(m){m.t+=dt;if(m.dark){st.fade=Math.max(0,1-m.t/.2);if(m.t>.24){st.move=null;begin(m.b)}}else{const n=beats[m.b].n;if(st.part!==n){st.on=toward(st.on,0,.45);if(st.on<=0)st.part=n}else{st.on=toward(st.on,1,.75);if(st.on>.5){st.move=null;begin(m.b)}}}}
   else{st.fade=toward(st.fade,1,.35);st.on=toward(st.on,1,.75)}
   const on=plan(st.b);R.root.visible=on;for(const k in at)M.show(k,k===st.b);
   if(on){const s=st.b,n=st.part;for(let i=0;i<3;i++)if(st.ok[i]>0)st.ok[i]=toward(st.ok[i],1,1);
    const loop=(i,s,rest)=>fast||st.ok[i]>.4?R.end[i]+1:((st.clock%(s+rest))/s)*R.end[i],open=1-smoothstep(st.on,.5,1),now=loop(n,[9,7,6][n],2);
    st.slat=toward(st.slat,(st.move&&!st.move.dark?beats[st.move.b].n:n)===1&&st.vise<.01?1:0,.8);st.swap=toward(st.swap,s==='r3'||s==='l3'?1:0,1.5);R.stand(n,st.on,n===1?1-smoothstep(st.vise,0,.5):st.slat,st.swap);
    if(n===0)R.first(now,st.ok[0],s==='g1'||s==='y1'?.6+.4*Math.sin(st.clock*4):0,open);
    st.vise=toward(st.vise,s==='v2'&&!st.move?1:0,1.5);st.press=toward(st.press,s==='v2'&&st.vise>=1?1:0,.6);if(n===1)R.second(now,st.ok[1],st.vise,ease(st.press),open);
    let note='',tone='',hold=1;const k=Q();
    if(n===2){const share=st.force/4000;let o={swap:st.swap,open};
     // Pressed in, cut round while pressed, then let go.
     if(s==='s3'){const press=ease(clamp((st.t-.2)/1.1,0,1)),cutting=clamp((st.t-1.7)/2.8,0,1),let_=ease(clamp((st.t-4.9)/.35,0,1)),ring=st.t>4.9&&!fast?Math.exp(-(st.t-4.9)*3.5)*Math.sin((st.t-4.9)*34)*.35:0;o={...o,open:let_*.5,outside:press*(1-let_),inside:press*(1-cutting)-let_*(1+ring),push:press*(1-let_),hurt:press*(cutting<1||let_<.5?.9:.75),cut:cutting>0&&cutting<1?cutting:-1,lines:smoothstep(st.t,.3,.9)};if(cutting>0&&cutting<1&&Math.random()<dt*9)D.tick({gain:.03});if(st.t>4.9&&st.t-dt<=4.9)D.ring?.({gain:.12})}
     if(s==='w3'){st.out=lerp(st.out||1,share,fast?1:Math.min(1,dt*6));st.slip=lerp(st.slip,k.slips&&!k.oval?.16:k.slips?.06*Math.max(0,Math.sin(st.clock*3)):0,Math.min(1,dt*5));o={...o,open:.12,inside:-st.out,hurt:k.oval?clamp(st.out*.75,.35,1):0,wrong:1,good:!k.oval,lines:1,slip:st.slip}}else st.slip=0;
     if(s==='r3')o.inside=-(1-smoothstep(st.swap,0,.5)),o.hurt=o.lines=st.swap<.5?1-st.swap*2:0;hold=smoothstep(st.swap,.6,1);R.third(now,st.ok[2],o)}
    // What the screen says: the plan, then the machinist's word on it.
    if(st.move)note='';else if(s==='y1'||s==='y2')note='Approved',tone='ok';else if(s==='s3'&&st.t>4.9)note='Bore springs oval',tone='bad';else if(s==='w3')note=st.why?'Because the wall is thin':'Why did it fail?',tone=st.why?'ok':'ask';else if(s==='r3')note=st.swap>.3?'Held from inside':'Drawing it again',tone=st.swap>.3?'inside':'bad';else if(B().ask)note='Safe to cut?',tone='ask';
    if(s==='s3'&&st.t<=4.9)tone='';if(s==='w3'&&!st.why)tone='bad';
    R.screen.draw(st.clock,{part:n,now,note,tone,open:hold,rule:s==='l3'?1:0,typed:s==='w3'&&st.why?clamp(st.why/1.1,0,1):1});
    // The line of light: from the screen to the cutter, and back when the machinist answers.
    const lit=!st.move&&!(s==='s3'||s==='l3'||s==='w3'&&!st.why)&&!(s==='r3'&&st.swap<.3);st.wired=lit?toward(st.wired,1,.9):0;const low=n===1&&st.vise<.5;R.wire.flow(st.clock,low?0:s==='w3'&&st.why?1:ease(st.wired),{back:s==='w3'});R.wireLow.flow(st.clock,low?ease(st.wired):0);
    st.seen=R.after(s==='l3'&&!st.move?fast?99:st.t:-1,st.clock)}
   if(st.b==='shop'){if(st.t>1.6||st.want===0||st.mix>0)st.mix=toward(st.mix,st.want,1.5);M.shop(st.clock,st.mix,st.designs)}
   if(st.b==='four'){st.four=toward(st.four,1,3);M.four(st.clock,st.four,st.limit)}
   if(st.b==='test'){const was=st.test;st.test=toward(st.test,st.t>.9||fast?1:0,4);M.test(st.test,st.yes,st.clock);if(was<1&&st.test<1&&Math.floor(st.test*25)>Math.floor(was*25))D.tick({gain:.05});
    // Passing the test is the first of the two things the factory needs.
    if(st.test>=1&&st.yes>=mark.pass&&!st.paid&&st.t>5){st.paid=true;ctx.store.keys={...ctx.store.keys,plan:true};ctx.stamp('Proof 1 of 2: a plan a machinist will sign.');ctx.done()}}
   const g=ctx.eye.now.at;S.ground.userData.uniforms.uMid.value.set(g.x,g.z);under.position.x=g.x;under.position.z=g.z;R.lens(ctx.eye.cam,innerHeight);S.tick()}
 }
}
