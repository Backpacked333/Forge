// An unattended machining cell, one night at a time. Two to four mills share a
// robot on a rail, a gauge and a cart. Time is in minutes after 17:00.
//
// The run is causal: a mill that stops, or a design that changes, at minute t
// never alters anything finished before t. The page relies on that to let you
// interfere with a night that is already under way.
import {forgeCost,costPerPart,markup} from './rates15.js';
export const night=900,day=1440,bin=12;
export const times={pick:.3,swap:.55,load:.35,gauge:.6,place:.25,tool:1.5,approve:12,reopen:3};
export const materials={
 al:{name:'6061 aluminium',density:2.7,price:8,wear:.00011,life:560},
 ss:{name:'316L stainless',density:7.99,price:11,wear:.00026,life:250}
};
// A tighter limit needs a slower last pass, which also repeats better.
export const limits=[{tol:.05,pace:1,spread:.0045},{tol:.025,pace:1.12,spread:.0033},{tol:.01,pace:1.34,spread:.0021}];
export const stationX=0,millX=i=>4.6+i*4.5;
const travel=(a,b)=>a===b?0:.05+Math.abs(a-b)*.02;
const busy=[0,95,150,60];
const round=(v,n=3)=>Number(v.toFixed(n));
const signed=v=>(v<0?'−':'+')+Math.abs(v).toFixed(3)+' mm';
export function clockAt(t){const m=((Math.floor(t+1e-6)+1020)%day+day)%day;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function dayAt(t){return Math.floor((t+1020)/day)}

function noise(a,b){
 let s=(a+1)*374761393^(b+1)*668265263;const next=()=>{s=Math.imul(s^s>>>15,2246822519);s=Math.imul(s^s>>>13,3266489917);s^=s>>>16;return (s>>>0)/4294967296};
 next();const u=Math.max(1e-6,next()),v=next();
 return Math.max(-2.6,Math.min(2.6,Math.sqrt(-2*Math.log(u))*Math.cos(6.2831853*v)))
}
// When someone can clear a stopped mill: at half past eight if it stopped in the
// night, or 45 minutes later if people are on site.
const repaired=t=>{const m=t%day;return m<night?t-m+night+30:t+45};

export const defaults={cycle:18,qty:100,mills:3,metal:'al',limit:0,rush:false,control:true,probe:false,switches:[],inside:true,target:34,measure:'bore',stops:[],change:null,grams:400};

export function simulate(options){
 const o={...defaults,...options},metal=materials[o.metal],limit=limits[o.limit],tol=limit.tol;
 const cut=round(o.cycle*limit.pace,2),sign=o.inside?-1:1,change=o.change;
 const active=change?change.at+times.approve:Infinity,recut=change?(change.delta>0)===o.inside:false;
 const recutTime=round(Math.max(2,cut*.28),2);
 const mills=Array.from({length:o.mills},(_,i)=>({i,x:millX(i),free:o.rush?0:busy[i],tool:0,offset:0,said:0,n:0,cut:null,last:null,stops:o.stops.filter(s=>s.mill===i).map(s=>({...s}))}));
 const parts=[],tasks=[],segments=[],events=[],carts=[],offsets=[];
 const log=(t,kind,title,why,extra={})=>events.push({t:round(t,2),kind,title,why,...extra});
 const name=i=>'Mill '+(i+1);

 // What the cell knows about a part at time t.
 const state=(p,t)=>p.lostAt!=null?(t<p.lostAt?'cutting':'lost'):p.known==null||t<p.known?'cutting':p.ok?(p.recutAt!=null&&t>=p.recutAt?'recut':'good'):'bad';
 function tally(t){
  const c={A:{good:0,cutting:0,bad:0,lost:0,recut:0},B:{good:0,cutting:0,bad:0,lost:0,recut:0}};
  for(const p of parts)if(p.load<=t+1e-6)c[p.rev][state(p,t)]++;
  return c
 }
 // Correction can be switched off and on again during the night.
 const correcting=t=>o.switches.reduce((on,s)=>s.at<=t?s.on:on,o.control);
 // Decide what to load at time t: a new part, a finished one to recut, or nothing.
 function decide(t){
  const c=tally(t);
  if(t<active-1e-6){
   if(change&&t>=change.at&&!recut)return null;
   return o.qty-c.A.good-c.A.cutting>0?{rev:'A'}:null
  }
  const missing=o.qty-c.B.good-c.B.cutting;
  if(missing<=0)return null;
  if(recut){
   const from=parts.find(p=>p.rev==='A'&&state(p,t)==='good');
   if(from)return {rev:'B',from};
   if(missing-c.A.cutting<=0)return null
  }
  return {rev:'B'}
 }
 function stopped(m,until){
  const s=m.stops.find(s=>!s.done&&s.at<until);
  if(!s)return false;
  s.done=true;const at=Math.max(s.at,m.cut?m.cut.start:0),up=repaired(at);
  if(m.cut){
   const p=m.cut;p.lostAt=at;segments.find(q=>q.part===p.id&&q.mill===m.i&&q.kind==='cut').end=at;m.cut=null;
  }
  const other=segments.find(q=>q.mill===m.i&&q.kind==='other'&&q.end>at);if(other)other.end=Math.max(other.start,at);
  segments.push({mill:m.i,kind:'down',start:at,end:up});m.free=up;m.tool=0;m.offset=m.said=0;
  log(at,'stop',name(m.i)+' stops itself','The spindle load jumped, which means a broken cutter. The mill retracts and waits for a person at '+clockAt(up)+'. The other mills take its share.',{mill:m.i});
  return true
 }

 log(-52,'person','An engineer approves the program','The cell proposes the cuts. A person checks the fixture, the clamps and the tool list before anything runs alone.');
 log(-9,'person','The first part is signed off','It was cut slowly with someone watching. The night only repeats what has already worked once.');
 for(const m of mills)if(!o.rush&&busy[m.i])segments.push({mill:m.i,kind:'other',start:-60,end:busy[m.i]});
 if(o.rush)log(0,'plan','Your order goes first','Another customer’s parts were due on these mills. They have spare days, so they wait and still leave on time.');
 else if(o.mills>1)log(0,'plan','Work starts on '+mills.filter(m=>!m.free).map(m=>name(m.i)).join(' and '),'The other mills finish another customer’s parts first, then join in.');
 if(change){
  log(change.at,'change','Version B arrives','The '+o.measure+' changes from '+o.target+' to '+round(o.target+change.delta,2)+' mm. '+(recut?'Finished parts can still be cut to the new size, so the mills keep going.':'Metal cannot be put back, so the cell stops loading parts nobody will want.'));
  log(active,'person','The engineer on call approves the change','Only the '+o.measure+' moved. The fixture, the clamps and every other cut stay as they were.')
 }

 // The cutter maker's figure counts as one reading. Real ones soon outweigh it.
 const fit={x:cut*cut,y:cut*cut*sign*metal.wear*.6},learned=()=>fit.y/fit.x;
 let free=0,at=stationX,blanks=0,done=0,guard=0,goodAt=null;
 while(guard++<6000){
  let best=null;
  for(const m of mills){
   let ready,ts;
   if(m.cut&&stopped(m,m.cut.end)){}
   if(m.cut){
    ready=m.cut.end;const lead=times.pick+travel(at,stationX)+travel(stationX,m.x);
    ts=Math.max(ready,free+lead);best=!best||ts<best.ts?{m,ts,lead,start:Math.max(free,ts-lead)}:best;continue
   }
   const lead=times.pick+travel(at,stationX)+travel(stationX,m.x);
   ts=Math.max(m.free,free+lead,lead);
   if(stopped(m,ts))ts=Math.max(m.free,free+lead);
   // Nothing to load now may become something later: an approval or a lost part.
   const news=[ts,active,...parts.filter(p=>p.lostAt>ts-lead).map(p=>p.lostAt)].filter(t=>t<Infinity&&t>=ts-lead).sort((a,b)=>a-b);
   for(const t of news){const when=t===ts?ts:Math.max(ts,t+lead);if(decide(when)){if(!best||when<best.ts)best={m,ts:when,lead,start:Math.max(free,when-lead)};break}}
  }
  if(!best)break;
  const {m,ts,start}=best,old=m.cut,next=decide(ts);
  const task={mill:m.i,start,pick:start+travel(at,stationX),from:at,ts,swapped:ts+(old&&next?times.swap:times.load),out:old?old.id:null,load:null};
  task.picked=task.pick+times.pick;
  if(next){
   const id=parts.length+1,time=next.from?recutTime:cut;
   if(!next.from){if(blanks%bin===0)carts.push({t:task.pick,kind:'bring'});blanks++}
   const p={id,rev:next.rev,mill:m.i,load:ts,known:null,ok:null,from:next.from?.id??null};
   if(next.from)next.from.recutAt=ts;
   let begin=task.swapped;
   if(m.tool+time>metal.life){
    segments.push({mill:m.i,kind:'tool',start:begin,end:begin+times.tool});
    log(begin,'tool',name(m.i)+' changes its cutter','After '+Math.round(m.tool)+' minutes of cutting it is close to worn out. A fresh one is already in the magazine.',{mill:m.i});
    begin+=times.tool;m.tool=0;m.offset=m.said=0
   }
   m.tool+=time;m.n++;
   if(correcting(ts)){
    // One wear rate, learned from every reading on every mill, aims each cut.
    const aim=round(-learned()*m.tool),step=round(aim-m.said);
    m.offset=aim;
    if(Math.abs(step)>Math.max(tol*.3,.012)){
     m.said=aim;offsets.push({t:ts,mill:m.i,step,to:aim});
     log(ts,'offset',name(m.i)+' corrects itself by '+signed(step),'Its cutter is wearing, so parts drift '+(o.inside?'small':'large')+'. Moving the tool path keeps the next ones inside ±'+tol+' mm.',{mill:m.i})
    }
   }
   p.start=begin;p.end=begin+time;p.tool=m.tool;p.offset=m.offset;p.raw=sign*metal.wear*m.tool+noise(m.i,m.n)*limit.spread;p.dev=round(p.raw+p.offset,4);
   segments.push({mill:m.i,kind:'cut',start:begin,end:p.end,part:id,rev:p.rev,recut:!!next.from});
   // With a probe in the mill, metal that is still there can come off before the
   // jaws open. A part cut too far is past saving.
   if(o.probe&&sign*p.dev>tol){
    segments.push({mill:m.i,kind:'fix',start:p.end,end:p.end+times.reopen,part:id});
    p.found=p.dev;p.end+=times.reopen;p.dev=round(noise(m.i+o.mills,m.n)*limit.spread/2,4);
    log(p.end,'reopen','Part '+id+' is saved before it leaves the jaws','The probe found '+signed(p.found)+' from target. There was still metal to take, so '+name(m.i)+' made one more light pass.',{mill:m.i,part:id})
   }
   parts.push(p);task.load=id;m.cut=p;
  }else m.cut=null;
  m.free=task.swapped;
  if(old){
   task.gauge=task.swapped+travel(m.x,stationX);task.measured=task.gauge+times.gauge;task.end=task.measured+times.place;at=stationX;
   old.known=task.measured;old.ok=Math.abs(old.dev)<=tol;m.last=old;
   if(!old.ok)log(old.known,'bad','Part '+old.id+' is out of limits','It measures '+signed(old.dev)+' from target and the limit is ±'+tol+' mm. It goes in the red tray and the cell makes another.',{mill:m.i,part:old.id});
   if(old.ok&&++done%bin===0)carts.push({t:task.end,kind:'take'});
   fit.x+=old.tool*old.tool;fit.y+=old.tool*old.raw;
  }else{task.end=task.swapped;at=m.x}
  free=task.end;tasks.push(task);
 }
 const rev=change&&change.at<Infinity?'B':'A';
 const good=parts.filter(p=>p.rev===rev&&p.ok&&p.lostAt==null).sort((a,b)=>a.known-b.known);
 goodAt=good.length>=o.qty?good[o.qty-1].known:free;
 log(goodAt,'done','Every part is measured and packed',o.qty+' good parts, each with its own reading. Nobody had to be here.');
 // The other customer's work follows yours when you jump the queue.
 if(o.rush)for(const m of mills)if(busy[m.i]){const end=Math.max(0,...segments.filter(s=>s.mill===m.i).map(s=>s.end));segments.push({mill:m.i,kind:'other',start:end+2,end:end+2+busy[m.i]})}
 events.sort((a,b)=>a.t-b.t);
 const cutting=segments.filter(s=>s.kind==='cut').reduce((n,s)=>n+Math.max(0,Math.min(s.end,goodAt)-s.start),0);
 const robot=tasks.reduce((n,k)=>n+k.end-k.start,0);
 const run={options:o,cut,tol,parts,tasks,segments,events,carts,offsets,rev,active,recut,recutTime,finish:goodAt,
  span:Math.max(night,Math.ceil(goodAt/30)*30),scrap:parts.filter(p=>p.ok===false).length,lost:parts.filter(p=>p.lostAt!=null).length,
  spindle:cutting/(goodAt*o.mills),robot:robot/goodAt,state,tally};
 run.byMorning=good.filter(p=>p.known<=night).length;
 return run
}

// Everything the page shows at one moment of the run.
export function snapshot(run,t){
 const c=run.tally(t),o=run.options,rev=t>=run.active?'B':'A',now=run.segments.filter(s=>s.start<=t&&s.end>t);
 const mills=Array.from({length:o.mills},(_,i)=>{
  const s=now.find(q=>q.mill===i),last=run.parts.filter(p=>p.mill===i&&p.known!=null&&p.known<=t).at(-1);
  const offset=run.offsets.filter(q=>q.mill===i&&q.t<=t).at(-1);
  return {i,kind:s?s.kind:'wait',phase:s?(t-s.start)/(s.end-s.start):0,part:s?.part??null,rev:s?.rev,recut:s?.recut,last,offset:offset?.to??0,until:s?.end}
 });
 const task=run.tasks.find(k=>k.start<=t&&k.end>t)||null;
 return {rev,good:c[rev].good,made:c.A.good+c.B.good+c.A.recut,waiting:rev==='B'&&run.recut?c.A.good:0,leftover:rev==='B'&&!run.recut?c.A.good:0,bad:c.A.bad+c.B.bad,lost:c.A.lost+c.B.lost,mills,task,event:run.events.filter(e=>e.t<=t).at(-1)}
}

// Where the robot is and what it holds at time t. The scene draws exactly this.
export function robotAt(run,t){
 let k=null,prev=null;
 for(const q of run.tasks){if(q.start>t)break;prev=k;k=q}
 if(!k)return {x:stationX,act:'wait',u:0,task:null,new:null,old:null};
 const mx=millX(k.mill),mix=(a,b,u)=>a+(b-a)*(u*u*(3-2*u)),u=(a,b)=>b>a?Math.min(1,Math.max(0,(t-a)/(b-a))):1;
 const recut=k.load&&run.parts[k.load-1].from!=null;
 if(t<k.pick)return {x:mix(k.from,stationX,u(k.start,k.pick)),act:'move',u:u(k.start,k.pick),task:k,new:null,old:null};
 if(t<k.picked)return {x:stationX,act:k.load?'pick':'wait',u:u(k.pick,k.picked),task:k,new:k.load,recut,old:null};
 const drive=k.ts;
 if(t<drive){const go=Math.min(drive,k.picked+travel(stationX,mx));return {x:mix(stationX,mx,u(k.picked,go)),act:t<go?'move':'ready',u:u(k.picked,go),task:k,new:k.load,recut,old:null,mill:k.mill}}
 if(t<k.swapped)return {x:mx,act:k.out&&k.load?'swap':k.out?'unload':'load',u:u(k.ts,k.swapped),task:k,new:k.load,recut,old:k.out,mill:k.mill};
 if(!k.out)return {x:mx,act:'wait',u:0,task:null,new:null,old:null};
 if(t<k.gauge)return {x:mix(mx,stationX,u(k.swapped,k.gauge)),act:'move',u:u(k.swapped,k.gauge),task:k,new:null,old:k.out};
 if(t<k.measured)return {x:stationX,act:'gauge',u:u(k.gauge,k.measured),task:k,new:null,old:k.out};
 if(t<k.end)return {x:stationX,act:'place',u:u(k.measured,k.end),task:k,new:null,old:k.out};
 return {x:stationX,act:'wait',u:0,task:null,new:null,old:null}
}

// A rough price, and the same work done by people in the day only.
export function quote(run){
 const o=run.options,material=o.grams/1000*materials[o.metal].price;
 const each=markup*costPerPart(o.qty,{...forgeCost,cut:run.cut,material})*(o.rush?1.2:1);
 const perDay=Math.floor(540/(run.cut+3))*o.mills,days=Math.ceil(o.qty/perDay);
 const left=o.qty-(days-1)*perDay,staffed=night+(days-1)*day+Math.ceil(left/o.mills)*(run.cut+3);
 return {each,staffed}
}
// What limits the pace: the mills, or the one robot that serves them.
export function pace(run){
 const o=run.options,trip=times.pick+times.swap+times.gauge+times.place+2*travel(stationX,millX((o.mills-1)/2));
 const byMills=60*o.mills/(run.cut+times.swap),byRobot=60/trip;
 return {trip,perHour:Math.min(byMills,byRobot),limit:byRobot<byMills?'robot':'mills',room:Math.floor(byRobot/(60/(run.cut+times.swap)))}
}
