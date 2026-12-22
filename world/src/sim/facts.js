// The numbers every scene shares. The order, the shop and the business figures
// come from the same files as the Vision and Phase 1 pages, so they can't drift.
import {lead,steps} from '../../../src/vision15.js';
const all=['quote','plan','hold','program','cut','check'];
export const part={x:110,y:86,z:28,cm3:111.7,grams:302,seat:[42,42.025],aim:42.012,bearing:{inner:20,outer:42,wide:12,least:41.989,most:42}};
export const ticks=25;

// Monday 08:00 is hour 0. A working day runs from 08:00 to 17:00 with an hour off.
export const slow=lead([]),fast=lead(all);
export function workingHour(days){const d=Math.floor(days+1e-9),h=(days-d)*8,clock=h<=4?h:h+1;return (Math.floor(d/5)*7+d%5)*24+clock}
export const ready={slow:workingHour(slow.days),fast:fast.days*24};
export const sooner=(ready.slow-ready.fast)/24;
const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const say=h=>{const m=Math.round(h*60)+480,d=Math.floor(m/1440);return {day:names[d%7],week:Math.floor(d/7),clock:String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),date:d}};
export {steps};

// An older two megawatt turbine. It averages a quarter of its rating over a year.
export const turbine={rated:2000,share:.25,rotor:90,hub:80,rpm:13.4,wind:9,home:10791};
export const perHour=turbine.rated*turbine.share; // kWh
export const lost=hours=>perHour*hours;
export const order={turbines:6,blades:3,spare:2,get qty(){return this.turbines*this.blades+this.spare}};
export const sun={lat:50,decl:-18.5,noon:12.08};
// Height and compass direction of the sun at a clock hour, in degrees.
export function sunAt(hour){const r=Math.PI/180,H=15*(hour-sun.noon)*r,a=sun.lat*r,d=sun.decl*r,s=Math.sin(a)*Math.sin(d)+Math.cos(a)*Math.cos(d)*Math.cos(H),el=Math.asin(s),az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(a)-Math.tan(d)*Math.cos(a));return {el:el/r,az:180+az/r}}
