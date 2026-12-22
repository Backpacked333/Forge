// One night with nobody there. The run is the cell simulator the rest of the site
// uses (src/cell14.js), with what a visitor can do to it added: a chip under a
// part, a broken cutter, a dropped part, a mill stopped, no air, an open gate.
// Minutes after 17:00. What happens at minute t never changes anything before t.
import {materials,limits,millX,stationX,snapshot,robotAt,clockAt} from '../../../src/cell14.js';
import {order} from './facts.js';
export {clockAt};
export const preset={cycle:30,qty:50,mills:3,metal:'al',limit:2,probe:true,grams:838,target:42,inside:true,rush:false,change:null,swap:.8};
export const van=930,dawn=800,mounts=order.qty-1;            // 08:30, 06:20, and the nineteen still to make
export const times={pick:.3,load:.35,gauge:.6,place:.25,tool:1.5,reopen:3};
export const call={drive:75};                                // minutes to dress, drive in and clear one thing
// How each fault ends. mins is what it costs the robot or the mill.
export const faults={
 chip:{ends:'fixed',mins:.7,name:'A chip under the part'},
 cutter:{ends:'fixed',mins:2.5,name:'A broken cutter'},
 tray:{ends:'fixed',mins:4,name:'A part dropped on its own base'},
 floor:{ends:'less',mins:2,name:'A part dropped on clear floor'},
 mill:{ends:'less',name:'A whole mill'},
 rail:{ends:'waits',name:'A part lost on the rail'},
 air:{ends:'waits',name:'No air'},
 gate:{ends:'waits',name:'An open gate'}
};
export const stillStops=['rail','air','gate'];
const travel=(a,b)=>a===b?0:.05+Math.abs(a-b)*.02,busy=[0,95,150,60],round=(v,n=3)=>Number(v.toFixed(n));
function noise(a,b){let s=(a+1)*374761393^(b+1)*668265263;const next=()=>{s=Math.imul(s^s>>>15,2246822519);s=Math.imul(s^s>>>13,3266489917);s^=s>>>16;return (s>>>0)/4294967296};next();const u=Math.max(1e-6,next()),v=next();return Math.max(-2.6,Math.min(2.6,Math.sqrt(-2*Math.log(u))*Math.cos(6.2831853*v)))}

// done is a list of {kind, at, mill, called}. at is clock time; a pause before it is
// taken off to get working time, which is what the simulator counts in.
export function runNight(done=[]){
 const o={...preset},metal=materials[o.metal],limit=limits[o.limit],tol=limit.tol,cut=round(o.cycle*limit.pace,2),sign=-1,pauses=[];
 const work=t=>pauses.reduce((n,p)=>n-Math.max(0,Math.min(t,p.at+p.mins)-p.at),t);
 const list=[...done].sort((a,b)=>a.at-b.at).map(f=>{const wait=f.called?call.drive:Math.max(0,van-f.at),at=work(f.at);if(f.kind==='air'||f.kind==='gate')pauses.push({at:f.at,mins:wait,kind:f.kind});return {...f,work:at,wait}});
 const of=(...k)=>list.filter(f=>k.includes(f.kind)).map(f=>({...f}));
 const chips=of('chip'),snaps=of('cutter'),drops=of('tray','floor','rail'),stops=of('mill');
 const mills=Array.from({length:o.mills},(_,i)=>({i,x:millX(i),free:busy[i],tool:0,offset:0,said:0,n:0,cut:null,stops:stops.filter(s=>s.mill===i)}));
 const parts=[],tasks=[],segments=[],offsets=[],events=[],log=(t,kind,title,extra={})=>events.push({t:round(t,2),kind,title,why:'',...extra});
 const state=(p,t)=>p.lostAt!=null?(t<p.lostAt?'cutting':'lost'):p.known==null||t<p.known?'cutting':p.ok?'good':'bad';
 const count=(t,f=()=>1)=>{let n=0;for(const p of parts)if(p.load<=t+1e-6&&f(p)){const s=state(p,t);if(s==='good'||s==='cutting')n++}return n};
 const down=(i,t)=>stops.some(s=>s.mill===i&&s.work<=t);
 function stopped(m,until){
  const s=m.stops.find(s=>!s.done&&s.work<until);if(!s)return false;s.done=true;
  const at=Math.max(s.work,m.cut?m.cut.start:0);if(m.cut){m.cut.lostAt=at;segments.find(q=>q.part===m.cut.id&&q.kind==='cut').end=at;m.cut=null}
  const other=segments.find(q=>q.mill===m.i&&q.kind==='other'&&q.end>at);if(other)other.end=Math.max(other.start,at);
  segments.push({mill:m.i,kind:'down',start:at,end:van});m.free=van;m.tool=m.offset=m.said=0;log(at,'stop','Mill '+(m.i+1)+' is off',{mill:m.i});return true
 }
 for(const m of mills)if(busy[m.i])segments.push({mill:m.i,kind:'other',start:-60,end:busy[m.i]});
 const fit={x:cut*cut,y:cut*cut*sign*metal.wear*.6};let free=0,at=stationX,guard=0;
 while(guard++<4000){
  let best=null;
  for(const m of mills){
   if(m.cut)stopped(m,m.cut.end);
   const lead=times.pick+travel(at,stationX)+travel(stationX,m.x);let ts;
   if(m.cut)ts=Math.max(m.cut.end,free+lead);
   else{ts=Math.max(m.free,free+lead,lead);if(stopped(m,ts))ts=Math.max(m.free,free+lead);
    const news=[ts,...parts.filter(p=>p.lostAt>ts-lead).map(p=>p.lostAt)].filter(t=>t>=ts-lead).sort((a,b)=>a-b),t=news.find(t=>count(t)<o.qty);if(t===undefined)continue;if(t!==ts)ts=Math.max(ts,t+lead)}
   if(!best||ts<best.ts)best={m,ts,lead,start:Math.max(free,ts-lead)}
  }
  if(!best)break;
  // The robot is held up before it sets off, or with a part in its hand.
  const idle=drops.find(d=>!d.done&&d.work<best.start);if(idle){idle.done=1;const mins=idle.kind==='rail'?idle.wait:faults[idle.kind].mins;free=Math.max(free,idle.work+mins);continue}
  const {m,start,lead}=best,old=m.cut,next=count(best.ts)<o.qty;let ts=best.ts,halt=null;
  const held=drops.find(d=>!d.done&&d.work<ts);
  if(held){held.done=1;const mins=held.kind==='rail'?held.wait:faults[held.kind].mins;halt={at:held.work,mins,kind:held.kind};ts+=mins}
  const task={mill:m.i,start,pick:start+travel(at,stationX),from:at,ts,halt,swapped:ts+(old&&next?o.swap:times.load),out:old?old.id:null,load:null};task.picked=task.pick+times.pick;
  const chip=old&&next&&chips.find(c=>!c.done&&c.work<=ts+.01&&(c.mill==null||c.mill===m.i));if(chip){chip.done=1;task.chip={again:faults.chip.mins};task.swapped+=faults.chip.mins}
  if(next){
   const id=parts.length+1,need=mounts-count(ts,p=>p.mount),left=o.qty-count(ts),p={id,rev:'A',mill:m.i,load:ts,known:null,ok:null,from:null,mount:need>0&&(m.i===0||down(0,ts)||left<=need)};
   let begin=task.swapped;
   if(m.tool+cut>metal.life){segments.push({mill:m.i,kind:'tool',start:begin,end:begin+times.tool});log(begin,'tool','Mill '+(m.i+1)+' changes its cutter',{mill:m.i});begin+=times.tool;m.tool=m.offset=m.said=0}
   m.tool+=cut;m.n++;
   const aim=round(-(fit.y/fit.x)*m.tool),step=round(aim-m.said);m.offset=aim;
   if(Math.abs(step)>Math.max(tol*.3,.012)){m.said=aim;offsets.push({t:ts,mill:m.i,step,to:aim});log(ts,'offset','Mill '+(m.i+1)+' corrects itself',{mill:m.i})}
   p.start=begin;p.end=begin+cut;p.tool=m.tool;p.offset=m.offset;p.raw=sign*metal.wear*m.tool+noise(m.i,m.n)*limit.spread;p.dev=round(p.raw+p.offset,4);
   const seg={mill:m.i,kind:'cut',start:begin,end:p.end,part:id,rev:'A'};segments.push(seg);
   if(sign*p.dev>tol){segments.push({mill:m.i,kind:'fix',start:p.end,end:p.end+times.reopen,part:id});p.end+=times.reopen;p.dev=round(noise(m.i+o.mills,m.n)*limit.spread/2,4);log(p.end,'reopen','A part is saved before it leaves the jaws',{mill:m.i,part:id})}
   // The cutter snaps: the block is spoiled, and the twin starts on the next one.
   const snap=snaps.find(c=>!c.done&&c.mill===m.i&&c.work>=begin-.01&&c.work<p.end);if(snap){snap.done=1;p.end=seg.end=snap.work+faults.cutter.mins;p.snapped=snap.work;p.dev=9}
   parts.push(p);task.load=id;m.cut=p
  }else m.cut=null;
  m.free=task.swapped;
  if(old){task.gauge=task.swapped+travel(m.x,stationX);task.measured=task.gauge+times.gauge;task.end=task.measured+times.place;at=stationX;old.known=task.measured;old.ok=Math.abs(old.dev)<=tol;if(!old.ok)log(old.known,'bad','Part '+old.id+' is out',{part:old.id});fit.x+=old.tool*old.tool;if(old.dev<9)fit.y+=old.tool*old.raw;else fit.x-=old.tool*old.tool}
  else{task.end=task.swapped;at=m.x}
  free=task.end;tasks.push(task)
 }
 const good=parts.filter(p=>p.ok&&p.lostAt==null).sort((a,b)=>a.known-b.known),clock=w=>{let t=w;for(const p of pauses)if(t>=p.at)t+=p.mins;return t},last=good[o.qty-1]?.known??free;
 // Nobody came, so the night ended where it stopped.
 const over=list.find(f=>!f.called&&faults[f.kind].ends==='waits');
 const tally=t=>{const c={good:0,cutting:0,bad:0,lost:0,recut:0};for(const p of parts)if(p.load<=t+1e-6)c[state(p,t)]++;return {A:c,B:{good:0,cutting:0,bad:0,lost:0,recut:0}}};
 const R={options:o,cut,tol,parts,tasks,segments,events,offsets,rev:'A',active:Infinity,recut:false,tally,state,pauses,list,work,clock,stoppedAt:over?.at??null,finish:clock(last),scrap:parts.filter(p=>p.ok===false).length,lost:parts.filter(p=>p.lostAt!=null).length,
  spindle:segments.filter(s=>s.kind==='cut').reduce((n,s)=>n+Math.max(0,Math.min(s.end,last)-s.start),0)/(last*o.mills),robot:tasks.reduce((n,k)=>n+k.end-k.start,0)/last};
 // Good parts at clock time t, and how many of them are our mounts. Number 1 was made by day.
 R.goodBy=t=>{const w=work(t);return good.filter(p=>p.known<=w+1e-9).length};R.mountsBy=t=>{const w=work(t);return 1+good.filter(p=>p.mount&&p.known<=w+1e-9).length};
 return R
}
// Everything at one moment of the clock.
export function look(run,t){const w=run.work(t),s=snapshot(run,w);s.w=w;s.frozen=run.pauses.find(p=>t>=p.at&&t<p.at+p.mins)||null;s.robot=robotAt(run,w);return s}
// The clock runs quickly while the robot stands still and slows when it moves, so a
// night takes about 75 seconds and every trip can still be seen.
export const pace={still:26,trip:3.1};
export function rate(run,w){for(const k of run.tasks){if(w<k.start-.6)break;if(w<k.end+.1)return pace.trip}return pace.still}
export function filmLength(run){let t=0,w=0;while(w<run.work(van)){w+=rate(run,w)/60;t+=1/60}return t}

// A chip under one end of the part, as it is on the real pad.
export const chip={thick:.25,under:110,deep:11.3,check:.03};
export function tilt({thick=chip.thick,under=chip.under,deep=chip.deep}={}){const a=thick/under;return {rad:a,deg:a*180/Math.PI,lean:a*deep,shaft:a*100}}
export const swarf={kg:(preset.grams-350)*preset.qty/1000,get litres(){return this.kg/2.7*10}};

// Where a dropped part ends up decides everything. The robot can
// turn its own camera on the base it stands on, and on clear floor. On the rail, or
// under a mill or a stand, nobody can say where the part is, so nothing may move.
// x along the rail, z out from it.
export function landing(x,z,carriage){
 if(Math.abs(x-carriage)<.42&&Math.abs(z)<.39)return 'tray';
 if(z>-.42&&z<.62&&x>-6.4&&x<6.1)return 'rail';
 const hidden=[[2.6,3.6,.9,1.42],[4,4.44,.9,1.36],[4.7,5.4,.88,1.38],[1.4,2.1,1.15,1.7],[2.3,3.2,-1.7,-1],[3.4,5.15,-1.42,-1]];
 return z<-.80&&[1,-2.1,-5.2].some(m=>Math.abs(x-m)<1.04)||hidden.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)?'rail':'floor'
}
