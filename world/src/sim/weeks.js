// Three weeks: where one order is at any hour, and what every hour was spent on.
// Hours count from Monday 08:00. No drawing code here.
import {steps} from '../../../src/vision15.js';
import {slow,fast,ready,workingHour} from './facts.js';
export const cutMinutes=46,parts=20;
export const counted={waiting:slow.waiting,working:slow.working,days:slow.days,share:slow.waiting/slow.days};

// Each step: it waits from `from` to `start`, someone works on it until `end`.
const lay=(rows,at)=>{let d=0;return rows.map(r=>{const from=at(d),start=at((d+=r.waitDays)+1e-6),end=at(d+=r.workDays);return {key:r.key,name:r.name,who:r.who,from,start,end,waitDays:r.waitDays,workDays:r.workDays}})};
// Three runs of the same order: an ordinary shop, that shop with a mill twice as
// fast, and a place where the software decides at once and works through the night.
const quicker=slow.rows.map(r=>r.key==='cut'?{...r,workDays:r.workDays/2}:r);
export const runs={slow:lay(slow.rows,workingHour),faster:lay(quicker,workingHour),forge:lay(fast.rows,x=>x*24)};
export const end={slow:ready.slow,forge:ready.fast,faster:workingHour(quicker.reduce((a,r)=>a+r.waitDays+r.workDays,0))};

export const clockOf=h=>((h+8)%24+24)%24,dayOf=h=>Math.floor((h+8)/24);
export const open=h=>{const c=clockOf(h);return dayOf(h)%7<5&&c>=8&&c<17&&!(c>=12&&c<13)};
// Hours of open time up to hour h.
export function worked(h){const d=dayOf(h),c=clockOf(h),w=Math.floor(d/7)*5+Math.min(5,d%7),on=d%7<5?Math.max(0,Math.min(4,c-8))+Math.max(0,Math.min(4,c-13)):0;return w*8+on}

// What is happening to the order at hour h: which step, and whether it waits.
export function where(h,run='slow'){const t=runs[run],i=t.findIndex(s=>h<s.end-1e-9);if(i<0)return {i:t.length,step:null,done:true,waits:false,cutting:false};const s=t[i];return {i,step:s,done:false,waits:h<s.start,cutting:s.key==='cut'&&h>=s.start&&h<s.start+cutMinutes/60}}

// The same run as stretches of time in which somebody worked on it, or nobody did.
// An ordinary shop stops for lunch, nights and weekends in the middle of a job too.
export function stretches(run='slow'){
 const out=[],put=(from,to,on)=>{if(to-from<1e-6)return;const l=out.at(-1);if(l&&l.on===on)l.to=to;else out.push({from,to,on})};
 for(const s of runs[run]){put(s.from,s.start,false);if(run==='forge'){put(s.start,s.end,true);continue}
  for(let a=s.start;a<s.end-1e-9;){const next=Math.min(s.end,Math.floor(a+1e-9)+1);put(a,next,open(a+1e-6));a=next}}
 return out
}
const all={};
export function spent(h,run='slow'){let on=0,off=0;for(const s of all[run]??=stretches(run)){const l=Math.min(h,s.to)-s.from;if(l>0)s.on?on+=l:off+=l}return {on,off}}

// Why it waits: other people's orders are in front of it. We assume each takes
// that person half a working day, so two days of waiting is four orders.
export function ahead(h,run='slow'){const w=where(h,run);return w.done||!w.waits||run==='forge'?0:Math.max(0,Math.ceil((worked(w.step.start)-worked(h))/4-1e-4))}
export {steps};
