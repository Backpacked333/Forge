// Selling the cell comes down to one number: how many nights in thirty somebody has
// to drive in. Eight small faults, each rare. Together they are not rare at all.
// N is nights between two events that need a person. Our own estimates. A fix makes its
// fault rarer, never impossible: `still` says why it can call all the same.
import {cellCase} from '../../../src/vision15.js';
export const list=[
 {id:'chip',name:'Chips under the part',n:10,fix:'Air jets blow every seat clean',still:'a chip the air jets missed'},
 {id:'nest',name:'Chips round the tool',n:12,fix:'A camera looks at every tool',still:'chips the camera missed'},
 {id:'cutter',name:'Broken cutter',n:15,fix:'A spare twin for every cutter',still:'the cutter broke, and so did its twin'},
 {id:'drop',name:'Dropped part',n:40,fix:'Fingers that feel the weight they hold',still:'it slipped, and the fingers felt it too late'},
 {id:'gate',name:'Gate switch',n:60,fix:'A switch that checks twice',still:'both checks of the gate failed'},
 {id:'air',name:'Air supply',n:200,fix:'A tank that holds an hour of air',still:'the air was off for over an hour'},
 {id:'probe',name:'Probe battery',n:365,fix:'A battery that warns early',still:'the battery died without a warning'},
 {id:'arm',name:'Robot arm',n:1000,fix:'A better robot arm',still:'the better arm stopped too'}];
export const nights=30,rarer=10,pass=2,best=['chip','nest','cutter'];
export const chance=(fixed=[],hard=1)=>list.map(f=>(f.id==='cutter'?hard:1)/(f.n*(fixed.includes(f.id)?rarer:1)));
export const clean=(fixed=[],hard=1)=>chance(fixed,hard).reduce((p,c)=>p*(1-c),1);
export const calls=(fixed=[],hard=1)=>nights*(1-clean(fixed,hard));
// One person on call, one call a night: how many cells they can look after.
export const cells=(fixed=[])=>1/(1-clean(fixed));
// A guide for shops counts eight ways to fail, each one night in twenty.
export const guide=nights*(1-.95**8);
// One month, night by night. The same luck every time, so that a fix can be compared
// with no fix. The seed was picked because its month is an ordinary one.
const seed=52928;
const luck=(n,i)=>{let s=(seed*7919+n*104729+i*1299709)|0;for(let k=0;k<3;k++){s=Math.imul(s^s>>>15,2246822519);s=Math.imul(s^s>>>13,3266489917);s^=s>>>16}return (s>>>0)/4294967296};
export function month(fixed=[]){const p=chance(fixed);return Array.from({length:nights},(_,n)=>{let hit=null;list.forEach((f,i)=>{const u=luck(n,i);if(!hit&&u<p[i])hit=f.id});return hit})}
export const count=m=>m.filter(Boolean).length;
// Money. The price, the hours and the fee come from the page before this one.
export const visit={cost:1500,lost:1950},fee=48000;
export const feeFor=fee*nights/365;                      // what a customer pays us to look after it for thirty nights
export const spent=perMonth=>perMonth*365/nights*visit.cost;
export const even=fee/(365/nights*visit.cost);          // calls in 30 nights that use up the fee
export function payback(perMonth){const c=cellCase(),p=perMonth/nights;return 1100000/(c.gain-250*p*visit.lost)*12}
// Two calls in thirty nights is thin evidence. The exact 95% range for the true number.
export function range(k=2){const upTo=(m,j)=>{let s=0,t=Math.exp(-m);for(let i=0;i<=j;i++){s+=t;t*=m/(i+1)}return s},solve=f=>{let a=0,b=60;for(let i=0;i<60;i++){const m=(a+b)/2;f(m)?a=m:b=m}return a};return [k?solve(m=>1-upTo(m,k-1)<.025):0,solve(m=>upTo(m,k)>.025)]}

// Their building, in metres: x along it, z from the back wall to the open side.
export const hall={x:32,z:18,col:.4,columns:[8,16,24].flatMap(x=>[5,13].map(z=>[x,z])),fire:{x:20,wide:2},dock:{z0:14.4,z1:18,x0:21},board:{x:32,z:2.2,reach:15},
 busy:[{x0:.8,x1:6.6,z0:5.8,z1:12.2,what:'lathes'},{x0:9.2,x1:15,z0:14.2,z1:17,what:'benches'},{x0:9,x1:13.4,z0:.6,z1:3.2,what:'racks'}]};
export const cell={long:14,deep:7,tonnes:23,kva:100,door:3};
export const box=(x,z,turned)=>{const w=(turned?cell.deep:cell.long)/2,d=(turned?cell.long:cell.deep)/2;return {x0:x-w,x1:x+w,z0:z-d,z1:z+d}};
const over=(a,b)=>a.x0<b.x1-1e-6&&a.x1>b.x0+1e-6&&a.z0<b.z1-1e-6&&a.z1>b.z0+1e-6;
// Does it fit here? If not, the first thing in the way, and where that thing is.
export function fits(x,z,turned){
 const b=box(x,z,turned),h=hall,c=h.col/2,no=(why,at)=>({ok:false,why,at});
 const f={x0:h.fire.x-h.fire.wide/2,x1:h.fire.x+h.fire.wide/2,z0:0,z1:h.dock.z0};if(over(b,f))return no('fire',f);
 for(const [i,j] of h.columns){const q={x0:i-c,x1:i+c,z0:j-c,z1:j+c};if(over(b,q))return no('column',q)}
 const d={x0:h.dock.x0-2,x1:h.x,z0:h.dock.z0,z1:h.dock.z1};if(over(b,d))return no('dock',d);
 const far=Math.hypot(Math.max(0,h.board.x-b.x1),Math.max(0,b.z0-h.board.z,h.board.z-b.z1));if(far>h.board.reach)return no('power',{x0:h.board.x-.5,x1:h.board.x,z0:h.board.z-.6,z1:h.board.z+.6});
 for(const q of h.busy)if(over(b,q))return no('busy',q);
 if(b.x0<.1||b.x1>h.x-.1||b.z0<.1||b.z1>h.z)return no('wall',b);
 return {ok:true}
}
export const spot={x:28.1,z:7.25,turned:true};
