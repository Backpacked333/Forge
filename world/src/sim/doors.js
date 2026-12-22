// Three ways to start, and what each one asks. The business sums come from the
// same file as the Vision page. The cheapest honest test of each one is an
// assumption, worked out here line by line, before any salaries.
import {softwareCase,cellCase,factoryCase,cellCost,yearly,options,compare} from '../../../src/vision15.js';
const review={plans:100,minutes:60,rate:75},hard={parts:10,each:1750};
const kit=[['One mill, second-hand',170000],['One arm and gripper',80000],['One gauge, fence and fitting',50000]];
const rented={orders:50,parts:10,minutes:44.5,rate:80,metal:22,hands:.75};
const hours=rented.orders*rented.parts*rented.minutes/60,pieces=rented.orders*rented.parts;
export const tests={
 software:[['A machinist checks 100 plans',review.plans*review.minutes/60*review.rate],['Cutting the ten hardest',hard.parts*hard.each]],
 cells:kit,
 hall:[[`${Math.round(hours)} hours on rented mills`,hours*rented.rate],['Metal, cutters and planning',pieces*rented.metal],['Loading, finishing and packing by hand',pieces*rented.hands*50]]
};
// What each sum buys, in a few words. The factory's first test rents its mills, which is why
// it costs less than building one cell.
export const buys={software:`${review.plans} plans checked`,cells:'one test cell',hall:`${rented.orders} orders on rented mills`};
export const cost=k=>tests[k].reduce((a,[,v])=>a+v,0);
export const round=v=>Math.round(v/5000)*5000;
export const full={cells:cellCost,hall:cellCost+yearly.prover};
export const money=v=>v>=1e6?`$${+(v/1e6).toFixed(1)} million`:`$${Math.round(v/1000)*1000}`.replace(/(\d)(?=(\d{3})+$)/g,'$1,');
const o=Object.fromEntries(options.map(q=>[q.key,q]));
export const pass={software:{of:100,need:80},cells:{of:30,need:28,calls:2},hall:{of:50,need:45}};
// How much money has to come before the first customer pays.
const upfront=compare.find(r=>r[0]==='Money needed first').slice(1);
const soft=softwareCase(),cell=cellCase(),fac=factoryCase({cells:1});
export const doors=[
 {id:'software',key:'plan',name:'Software',sell:'Sell the thinking.',keep:'They keep the mill, the people and the work.',
  first:['Small job shops','more requests than programmers'],last:['Makers with hundreds of machines','one plan for every site'],
  proof:'80 of 100 plans approved unchanged',hard:['We never see the cut','if shops send no results back, the learning stops'],
  sum:`One shop pays about ${money(soft.price)} a year, a fifth of the ${money(soft.value)} it saves.`,
  after:'Then a cell of our own, then the hall.',risk:'It asks first: will a machinist trust the plan?'},
 {id:'cells',key:'alone',name:'Cells',sell:'Sell the machine that makes.',keep:'It works their nights, in their building.',
  first:['Factories with no night shift','they already have the orders'],last:['Medical and aircraft makers','every part proven, nothing changed unsigned'],
  proof:'Two calls or fewer in 30 nights',hard:['Every building is different','and each needs its own safety sign-off'],
  sum:`A cell costs about ${money(cellCost)} to build and sells for ${money(1100000)}.`,
  after:'Then the hall, with the planner learning inside it.',risk:'It asks first: will it run with nobody there?'},
 {id:'hall',key:null,name:'Factory',sell:'Sell the part.',keep:'Everything between the file and the box is ours.',
  first:['Teams building robots','a few parts, a new design every week'],last:['Aircraft and satellite makers','the same part, right, for twenty years'],
  proof:'45 of 50 orders on the promised day',hard:['It takes the most money','and every mistake is ours'],
  sum:`One cell and a mill to prove first parts cost about ${money(full.hall)}.`,
  after:'Rented mills first, then one cell, then two.',risk:'It asks first: will anyone pay for the date?'}
].map((d,i)=>({...d,upfront:upfront[i]}));
export const by=id=>doors.find(d=>d.id===id);
export const stamp=id=>`You would start with ${{software:'software',cells:'cells',hall:'the factory'}[id]}.`;
// What the first two prove is what the factory needs. Without both, trying it costs the whole build.
export const open=(keys={})=>!!(keys.plan&&keys.alone);
export {o as options,soft,cell,fac};
