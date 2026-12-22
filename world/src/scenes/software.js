import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,pool} from '../engine/forge.js';
import {model,json} from '../engine/load.js';
import {makePlans,X,seat,bed,top} from './software-plan.js';
import {makeMoney,at} from './software-money.js';
import {plans,shop,hours,week,mills,limit,fits,mark,sure,shown,bore,squeezed,needs,most,rise,sheet} from '../sim/software.js';
// Sell the thinking. The visitor is the machinist who checks FORGE's plan. Two plans are
// right for reasons that can be seen, the third looks right and is not. The reason given
// for the third is what we sell: the next thin part arrives with it. After that, who pays
// first, who pays later, and the test. Sums are in sim/software.js.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,ease=u=>smoothstep(u,0,1),usd=n=>'$'+n.toLocaleString('en-US'),mm=(v,n=3)=>v.toFixed(n)+' mm';
const how='Press the part to approve it. Press the jaws if they look wrong.';
// Every beat: its line, its hint, where to look from, how long, and what follows. run: it
// goes on by itself. The others wait for the machinist, unless nobody touches anything.
const beats={
 a1:{n:0,line:'You are the machinist. Is this plan safe to cut?',hint:how,shot:'one',sec:9,next:'y1',ask:1},
 g1:{n:0,line:'The jaws only touch a spare strip. It gets cut off later.',hint:'Nothing presses on the part itself.',shot:'grip',sec:6,next:'y1',ask:1},
 y1:{n:0,line:'Approved. The jaws only hold metal that gets cut away.',hint:'',shot:'grip',sec:5,next:'a2',run:1},
 a2:{n:1,line:'A thin plate. This plan says: laser it, never clamp it.',hint:'Press the plate to approve it. Or try the vise and see why.',shot:'two',sec:5.5,next:'v2',ask:1},
 v2:{n:1,line:'In a vise, three millimetres of metal bends like a ruler.',hint:'So the plan lays it flat and presses on nothing.',shot:'two',sec:6,next:'y2',ask:1},
 y2:{n:1,line:'Approved. About a minute on a laser, over an hour on a mill.',hint:'',shot:'two',sec:4.5,next:'a3',run:1},
 a3:{n:2,line:'A gearbox housing with a thin wall. Is this one safe?',hint:how,shot:'three',sec:5,next:'s3',ask:1},
 s3:{n:2,line:'The jaws squash the wall. Let go, and the bore springs oval.',hint:'',shot:'over',sec:10,next:'w3',run:1},
 w3:{n:2,line:'Why did it fail? Your answer goes into the planner.',hint:'Try the squeeze first. Is there one that works?',shot:'over',sec:7,next:'r3'},
 r3:{n:2,line:'So the plan is drawn again, held from the inside.',hint:'Bore first, while the metal is thick. Then grip it evenly from inside. Six minutes more.',shot:'three',sec:6.5,next:'l3',ask:1},
 l3:{n:3,line:'Your reason is saved. The next thin part arrives already held from inside.',hint:'That is what we sell: a plan that remembers what a machinist knows.',shot:'learn',sec:9,next:'shop'},
 shop:{line:`First to pay: a small shop. ${week} hours of planning a week becomes ${shop.after}.`,hint:'Our estimate: 4 hours a design, 7 in 10 of them saved, $75 an hour.',shot:'shop',sec:7,next:'four'},
 four:{line:'Later: one maker, four plants, the same plan in all of them.',hint:'Each dot is a part. The ring is the limit. Plant 3 spreads too wide, so it is stopped.',shot:'four',sec:7,next:'test'},
 test:{line:`The test: ${mark.pass} of ${mark.of} plans approved with no change.`,hint:'It would show that a machinist trusts the plan. Not that it can run alone.',shot:'test',sec:99}
},plan=k=>/\d$/.test(k);
export async function make(ctx){
 const [kit,part,path,loops]=await Promise.all([model('software.glb'),model('part.glb'),json('path.json'),json('software-kerf.json')]);
 const S=stage(ctx,{grid:.5,fade:15,fog:.013,sun:2.7,env:1.2,floor:0x1c2a33}),sc=S.scene,D=ctx.sound,upright=innerWidth<innerHeight,short=!upright&&innerHeight<560,R=makePlans(kit,part,path,loops),M=makeMoney();sc.add(R.root,M.root);const under=pool(5,4,0x9fd8e6,.13);sc.add(under);
 const st={b:'',t:0,clock:0,last:'a1',ok:[0,0,0],swap:0,force:4000,out:0,next:0,vise:0,press:0,mix:0,want:1,designs:10,four:0,limit,test:0,yes:mark.pass,slip:0};
 // Where to stand. The eye is in front and above, and the picture sits right of the words,
 // which take a larger share of a narrow window.
 const up=.3,tight=!upright&&innerWidth<1180,see=(x,y,z,turn,high,far,o={})=>(tight&&(far*=1.14),shotOf([x+far*Math.sin(turn)*Math.cos(high),y+far*Math.sin(high),z+far*Math.cos(turn)*Math.cos(high)],[x,y,z],32,{up,tall:.7,shift:[tight?.135:.1,.005],...o}));
 const shots={one:see(0,.72,.1,-.34,.56,7.4),grip:see(0,.84,.1,-.3,.4,5.6),two:see(X[1],.7,.1,-.34,.62,7.7),three:see(X[2],.78,.1,-.34,.62,7),over:see(X[2],.95,0,-.2,.98,5.9),learn:see((X[2]+X[3])/2-.1,.5,.75,-.14,.62,9,{tall:1.15}),
  shop:see(at.shop.x+.72,1.05,.1,-.2,.42,12.4,{tall:.85,up:.34}),four:see(at.four.x+.1,.2,.95,-.1,.78,21.5,{tall:1.05,up:.32}),test:see(at.test.x,.1,.2,-.24,.92,13,{tall:.75,up:.31})};
 const B=()=>beats[st.b],say=(a,b='')=>ctx.say(a,b);
 function to(b,s=2.2){const was=st.b,q=beats[b];st.b=b;st.t=0;if(plan(b))st.last=b;if(!was||beats[was].shot!==q.shot)ctx.eye[was?'go':'cut'](shots[q.shot],plan(b)===plan(was||b)?s:0);
  if(b==='s3'){st.force=4000;if(!ctx.still)D.play('clamp2',{gain:.2})}if(b==='shop'){st.mix=0;st.want=1}if(b==='four')st.four=0;if(b==='test'){st.test=0}
  if(b==='y1'||b==='y2'||b==='l3'){st.ok[q.n>2?2:q.n]||=.001;D.play('latch1',{gain:.2});D.hit([[523,.4,.3],[784,.5,.2]],{gain:.1})}if(b==='r3')D.play('air',{gain:.06,rate:1.1});
  say(q.line,q.hint)}
 const start=()=>{Object.assign(st,{ok:[0,0,0],swap:0,vise:0,press:0,out:0,next:0,force:4000,clock:0});to('a1')};
 // What the machinist can do.
 const approve=()=>{if(st.b==='a1'||st.b==='g1')to('y1');else if(st.b==='a2'||st.b==='v2')to('y2');else if(st.b==='a3'){to('s3');ctx.hint('Approved, so here is what would happen on the mill.')}else if(st.b==='r3'){to('l3')}},
  doubt=()=>{if(st.b==='a1')to('g1');else if(st.b==='a2')to('v2');else if(st.b==='a3'){to('s3');ctx.hint('Good eye. Here is what would happen on the mill.')}},
  blame=()=>{const F=needs+100;st.force=st.force>F-300?1000:4000;D.tick({gain:.1});say('No squeeze works. A soft one slips, a hard one bends.',`The cut needs ${(needs/1000).toFixed(1)} kN. The wall can take ${(most/1000).toFixed(1)} kN.`)},
  because=()=>{D.hit([[523,.4,.3],[784,.5,.2]],{gain:.12});to('r3')};
 const view=()=>plan(st.b)?'plan':st.b,Q=()=>squeezed(st.force);
 const css=document.createElement('style');css.textContent='[data-scene=software] #c-go{background:var(--accent);color:#04231d}[data-scene=software] #c-go:hover{background:#7bf3dc}[data-scene=software]:not(.done):has(#c-go) #next{background:#ffffff1c;color:inherit}';document.head.append(css);
 return {scene:sc,shots,start:'one',limits:{x:.7,y:.3,zoom:.4},st,length:92,
  look:()=>({exposure:1.28,bloom:.07,aperture:.004,maxBlur:.005,vignette:.22}),
  hero:()=>plan(st.b)?V(X[B()?.n||0],1,0):at[st.b]?.clone()||V(),
  back:{how:`FORGE would propose how to hold and cut a part. A machinist approves it or says what is wrong, and the reason changes the next plan. The squeezed bore is a thin ring formula with one guess in it, drawn ${shown} times too big.`,
   hard:"One bad plan can wreck a machine, so a machinist would check the early ones by hand. We also never see the cut itself. If results don't come back, the learning stops.",
   worth:`One small shop would get about ${shop.hours.toLocaleString('en-US')} expert hours back a year, worth about ${usd(shop.value)}. We would charge a fifth of that, ${usd(shop.price)}. Every figure here is our own estimate.`},
  controls:[
   {id:'squeeze',type:'range',label:'Squeeze',min:.5,max:6,step:.5,get:()=>st.force/1000,set:v=>{st.force=v*1000;st.t=0},text:()=>(st.force/1000).toFixed(1)+' kN',when:()=>st.b==='w3'},
   {id:'designs',type:'range',label:'New designs a week',min:4,max:14,step:1,get:()=>st.designs,set:v=>{st.designs=v;st.t=0;const h=hours(v);say(`First to pay: a small shop. ${h.before} hours of planning a week becomes ${Math.round(h.after)}.`,h.before>week?`One programmer has ${week} hours. Without us, the rest of the work waits.`:beats.shop.hint)},text:()=>st.designs+' designs',when:()=>st.b==='shop'},
   {id:'limit',type:'range',label:'Limit on the part',min:.005,max:.05,step:.005,get:()=>st.limit,set:v=>{st.limit=v;st.t=0;const f=fits(v),n=f.filter(Boolean).length;ctx.hint(n===4?'A loose limit. All four plants can keep it.':n===3?beats.four.hint:`A tighter limit. Only ${n} of 4 plants can keep it.`)},text:()=>mm(st.limit),when:()=>st.b==='four'},
   {id:'yes',type:'range',label:'Approved with no change',min:60,max:100,step:1,get:()=>st.yes,set:v=>{st.yes=v;v<mark.pass?say(`${v} of ${mark.of} is not enough. We need ${mark.pass}.`,'We would stop and read every reason a machinist gave.'):say(beats.test.line,beats.test.hint)},text:()=>st.yes+' plans',when:()=>st.b==='test'&&st.test>=1},
   {id:'go',type:'button',label:'Approve',text:()=>({w3:'The wall is thin',l3:'What it saves',shop:'Later customers',four:'The test'})[st.b]||'Approve',run(){({w3:because,l3:()=>to('shop'),shop:()=>to('four'),four:()=>to('test')}[st.b]||approve)()},when:()=>B()?.ask||['w3','l3','shop','four'].includes(st.b)},
   {id:'no',type:'button',label:'Check the grip',text:()=>({a1:'Check the grip',a2:'Try the vise',a3:'Question the jaws',w3:'The squeeze was wrong'})[st.b],run:()=>st.b==='w3'?blame():doubt(),when:()=>['a1','a2','a3','w3'].includes(st.b)},
   {id:'us',type:'button',label:'Without us',text:()=>st.want?'Without us':'With us',run(){st.want=st.want?0:1;st.t=0},when:()=>st.b==='shop'},
   {id:'again',type:'button',label:'Check again',run:start,when:()=>st.b==='l3'}],
  views:{list:[['plan','Plan'],['shop','Shop'],['four','Four plants'],['test','The test']],get:view,set:v=>{if(v!==view())to(v==='plan'?st.last:v)}},
  rows(){const b=st.b,q=B();if(!q)return [];
   if(q.n===0)return [['Hold','Jaws on a spare strip'],['Cut','On a mill, from one side'],['Time',plans[0].minutes+' minutes a part']];
   if(q.n===1)return b==='v2'?[['Hold','Jaws on the edges','bad'],['Push the jaws',`${sheet.close} mm further`],['The middle rises',Math.round(rise())+' mm','bad']]:[['Hold','Flat on slats'],['Cut','With a laser'],['Time',plans[1].minutes+' minutes a part']];
   if(b==='a3'||b==='s3'&&st.t<1)return [['Hold','Jaws on the outside'],['Cut','On a mill, from both sides'],['Time',plans[2].minutes+' minutes a part']];
   if(b==='s3'||b==='w3'){const k=Q(),bad=k.oval;return [...(b==='s3'?[['Squeeze',(st.force/1000).toFixed(1)+' kN']]:[]),['Does it hold the cut?',k.slips?'No, it slips':'Yes',k.slips?'bad':'good'],['Bore when let go',b==='s3'&&st.t<6.3?'Still clamped':`${k.narrow.toFixed(3)} to ${mm(k.wide)}`,b==='s3'&&st.t<6.3?'':bad?'bad':'good'],['Bore should be',`${bore.size}.000, give or take ${bore.allow.toFixed(3)}`]].slice(0,short&&b==='w3'?2:4)}
   if(b==='r3')return [['Hold','From inside the bore','good'],['Bore when let go','Round','good'],['Time',`${plans[2].minutes} + ${plans[2].extra} minutes a part`]];
   if(b==='l3')return [['Saved from you','Thin wall: hold from inside','good'],['Used on','The next thin part','good']];
   if(b==='shop'){const h=hours(st.designs);return [['Worth to the shop',usd(Math.round(h.value/1000)*1000)+' a year'],['We would charge',usd(Math.round(h.price/1000)*1000)+' a year']].slice(short?1:0)}
   if(b==='four'){const f=fits(st.limit),n=f.filter(Boolean).length;return [['Widest spread, plant 3',mm(mills[2].spread),f[2]?'':'bad'],['Plants running',`${n} of 4`,n===4?'good':'']].slice(short?1:0)}
   const k=st.test<1?Math.round(st.test*mark.of):mark.of,[a,z]=sure(st.yes),done=st.test>=1;return [...(done?[]:[['Plans checked',`${k} of ${mark.of}`]]),['Approved unchanged',done?`${st.yes}. We need ${mark.pass}`:'Counting',done?(st.yes>=mark.pass?'good':'bad'):''],['So the true share is',done?`${Math.round(a*100)} to ${Math.round(z*100)} in 100`:'Not known yet'],['Still unknown','If it can run alone','bad']]},
  pins(){const b=st.b,n=B()?.n,p=(x,y,z,text,kind='',up=24)=>({at:V(X[n]+x,y,z),text,kind,up});
   if(b==='a1')return [p(-.62,top,-.3,'Jaw'),p(.2,seat[0]+.4,0,'Cutter path','good',34)];
   if(b==='g1'||b==='y1')return [p(.1,seat[0]+.06,.47,'Spare strip','good',-46),p(0,seat[0]+.38,0,'The part','',40)];
   if(b==='a2'||b==='y2')return st.vise>.05?[]:[p(1.1,.6,.9,'Slats','',-40),p(-.75,.66,-.3,'Laser path','good',36)];
   if(b==='v2')return st.press>.6?[p(0,seat[1]+.2,-.2,'Bends','bad',30)]:[];
   if(b==='a3')return [p(-.42,seat[2]+.42,.35,'Thin wall','',34)];
   if(b==='s3'||b==='w3'){if(b==='s3'&&st.t<1.2)return [];if(b==='w3'&&Q().slips&&!Q().oval)return [p(.3,seat[2]+.45,-.3,'Slips','bad',30)];const free=b==='w3'||st.t>6.6;return free?[p(0,seat[2]+.43,-.485,'Should be round','good',34),p(.52,seat[2]+.43,0,`Drawn ${shown} times too big`,'bad',30)]:[p(-.53,seat[2]+.4,.1,'Squashed in','bad',34),...(st.t>2.2?[p(.1,seat[2]+.3,.43,'Bore cut round','',-60)]:[])]}
   if(b==='r3')return st.swap>.9?[p(0,bed+.8,.1,'Holds from inside','good',46)]:[];
   if(b==='l3')return st.next>.95?[{at:V(X[2],1.2,0),text:'You fixed this one',up:30},{at:V(X[3],1.45,0),text:'This one came right',kind:'good',up:30}]:[{at:V(X[2],1.2,0),text:'You fixed this one',up:30}];
   const o=(k,x,y,z,text,kind='',up=26)=>({at:V(x,y,z).add(at[k]),text,kind,up});
   if(b==='shop'){const h=hours(st.designs),x=clamp(Math.floor(h.before/8/2),1,4)-2;return st.mix>.95?[o('shop',-2,1.2,1,`${Math.round(h.after)} hours left`),o('shop',x+.6,1.95,1,`${Math.round(h.saved)} hours given back`,'good')]:st.mix<.05?[o('shop',-1,1.95,1,`${h.before} hours of planning`,h.before>week?'bad':'')]:[]}
   if(b==='four'&&st.four>.9)return [0,1,2,3].map(i=>({at:M.mark(i,V()),text:'Plant '+(i+1)+(fits(st.limit)[i]||upright?'':', stopped'),kind:fits(st.limit)[i]?'':'bad',up:0}));
   return []},
  enter(){st.paid=false;start()},dispose(){css.remove()},
  press(p){const b=st.b,n=B()?.n;if(B()?.ask){const hit=p.ray.intersectObject([R.one,R.two,R.three][n],true).length;if(hit)return approve();if(p.ray.intersectObject(R.site[n],true).some(h=>h.object.visible&&h.point.y>.1))doubt();return}
   if(b==='w3'&&p.ray.intersectObject(R.site[2],true).some(h=>h.object.visible&&h.point.y>.1))because()},
  hover(p){const q=B();return (q?.ask||st.b==='w3')&&p.ray.intersectObject(R.site[q.n],true).some(h=>h.object.visible&&h.point.y>.1)?'pointer':''},
  update(dt){
   const fast=ctx.still;st.t+=dt;st.clock+=dt;const q=B(),b=st.b,t=st.t,toward=(v,w,s)=>fast?w:v<w?Math.min(w,v+dt/s):Math.max(w,v-dt/s);
   if(t>q.sec&&q.next&&(q.run||ctx.idle()>13))to(b==='s3'&&ctx.film?'r3':q.next);
   const n=plan(st.b)?B().n:-1;R.root.visible=n>=0;for(const k in at)M.show(k,k===st.b);
   if(n>=0){for(let i=0;i<3;i++)if(st.ok[i]>0)st.ok[i]=toward(st.ok[i],1,1);R.site.forEach((g,i)=>g.visible=Math.abs(i-n)<2||i===3&&n===2);
    const loop=(i,s,rest)=>fast||st.ok[i]>.4?R.end[i]+1:((st.clock%(s+rest))/s)*R.end[i];
    if(R.site[0].visible)R.first(loop(0,9,2),st.ok[0],st.b==='g1'||st.b==='y1'?.6+.4*Math.sin(st.clock*4):0);
    st.vise=toward(st.vise,st.b==='v2'?1:0,1.5);st.press=toward(st.press,st.b==='v2'&&st.vise>=1?1:0,.6);if(R.site[1].visible)R.second(loop(1,7,2),st.ok[1],st.vise,ease(st.press));
    if(R.site[2].visible){const s=st.b,k=Q(),share=st.force/4000;st.swap=toward(st.swap,s==='r3'||s==='l3'?1:0,2);let o={swap:st.swap,open:s==='a3'?.5+.5*Math.cos(Math.min(1,st.t/1.2)*Math.PI):0};
     // Pressed in, cut round while pressed, then let go.
     if(s==='s3'){const press=ease(clamp((st.t-.3)/1.3,0,1)),cutting=clamp((st.t-2.2)/3.6,0,1),free=ease(clamp((st.t-6.3)/.35,0,1)),ring=st.t>6.3&&!fast?Math.exp(-(st.t-6.3)*3.5)*Math.sin((st.t-6.3)*34)*.35:0;o={...o,open:free*.5,outside:press*(1-free),inside:press*(1-cutting)-free*(1+ring),push:press*(1-free),hurt:press*(cutting<1||free<.5?.9:.75),cut:cutting>0&&cutting<1?cutting:-1,lines:smoothstep(st.t,.3,.9)};if(cutting>0&&cutting<1&&Math.random()<dt*9)D.tick({gain:.03});if(st.t>6.3&&st.t-dt<=6.3)D.ring?.({gain:.12})}
     if(s==='w3'){st.out=lerp(st.out||1,share,fast?1:Math.min(1,dt*6));st.slip=lerp(st.slip,k.slips&&!k.oval?.16:k.slips?.06*Math.max(0,Math.sin(st.clock*3)):0,Math.min(1,dt*5));o={...o,open:.12,inside:-st.out,hurt:k.oval?clamp(st.out*.75,.35,1):0,wrong:1,good:!k.oval,lines:1,slip:st.slip}}else st.slip=0;
     if(s==='r3')o.inside=-(1-smoothstep(st.swap,0,.5)),o.hurt=o.lines=st.swap<.5?1-st.swap*2:0;R.third(loop(2,6,2),st.ok[2],o)}
    st.next=toward(st.next,st.b==='l3'&&st.t>2.4?1:0,2.2);R.fourth(st.next,st.b==='l3'?clamp((st.t-.5)/3.2,0,1):0)}
   if(st.b==='shop'){if(st.t>1.6||st.want===0||st.mix>0)st.mix=toward(st.mix,st.want,1.5);M.shop(st.clock,st.mix,st.designs)}
   if(st.b==='four'){st.four=toward(st.four,1,3);M.four(st.clock,st.four,st.limit)}
   if(st.b==='test'){const was=st.test;st.test=toward(st.test,1,4.5);M.test(st.test,st.yes);if(was<1&&st.test<1&&Math.floor(st.test*25)>Math.floor(was*25))D.tick({gain:.05});
    // Passing the test is the first of the two things the factory needs.
    if(st.test>=1&&st.yes>=mark.pass&&!st.paid&&st.t>5){st.paid=true;ctx.store.keys={...ctx.store.keys,plan:true};ctx.stamp('Proof 1 of 2: a plan a machinist will sign.');ctx.done()}}
   const g=ctx.eye.now.at;S.ground.userData.uniforms.uMid.value.set(g.x,g.z);under.position.x=g.x;under.position.z=g.z;R.lens(ctx.eye.cam,innerHeight);S.tick()}
 }
}
