// Our own hall, for a week or a year. A new design waits twice: once for a first
// part that a person watches, then for a cell. Prices, rents and wages are the
// ones on the Phase 1 page, so the two can't drift apart.
import {factoryCase,yearly,cellCost,forgeCost,shift,proving,byHand} from '../../../src/vision15.js';
export const asked=100,batch=10,weeks=50;
const one=factoryCase({cells:1,running:1,batch});
export const price=one.price,perCell=one.orders;            // orders of ten one full cell cuts in a week
const variable=(one.revenue-one.profit-one.fixed)/one.parts; // metal, cutters, packing and planning, for one part
export const watch=shift*7,hours=168;                        // someone stands at the first-part mill 9 hours a day
export const byHandMore=(byHand-forgeCost.plan)*forgeCost.planRate/batch;

// How many first parts one mill can pass in a week. With no trusted plan the same
// person writes it too: four more hours for each design (assumption).
export const passes=(provers=1,{plan=true}={})=>watch/(proving+(plan?0:byHand))*provers;
// A cell nobody trusts at night runs only while someone is there.
export const cuts=(cells=1,{alone=true}={})=>perCell*cells*(alone?1:watch/hours);

export const darkYear=cellCost/yearly.years+yearly.cell+yearly.crew;     // one cell, whether it works or not
export const proverYear=yearly.prover/yearly.years+2*yearly.crew;        // a second first-part mill and two people to share 63 hours (assumption)
export const yearOf=(done,cells,provers=1,{plan=true}={})=>done*batch*weeks*(price-variable-(plan?0:byHandMore))-yearly.base-cells*darkYear-Math.max(0,provers-1)*proverYear;

// Where a steady week settles. repeats is the share of orders seen before:
// they skip the first part and go straight to a cell.
export function flow({cells=0,provers=1,repeats=0,plan=true,alone=true}={}){
 const news=asked*(1-repeats),old=asked-news,passed=Math.min(news,passes(provers,{plan})),ready=passed+old,made=Math.min(ready,cuts(cells,{alone})),each=cuts(1,{alone});
 const busy=Array.from({length:cells},(_,i)=>Math.max(0,Math.min(1,(made-each*i)/each)));
 return {passed,ready,made,busy,atDoor:news-passed,atCells:ready-made,grows:asked-made,limit:news-passed>.5?'first':ready-made>.5?'cells':'',profit:yearOf(made,cells,provers,{plan}),dark:busy.filter(b=>b<.05).length}
}
// The same hall, an hour at a time. s: {t (hours), door, buffer, made}. The person
// goes home; the cells and the door don't. even: true spreads the person's hours over the
// day, for a clock that runs so fast that a day is a blink.
export const start=(door=0)=>({t:0,door,buffer:0,made:0,passed:0,came:0});
export function step(s,h,o){
 const {repeats=0,provers=1,cells=0,even=false}=o,day=s.t%24<shift,come=asked/hours*h,old=come*repeats;
 s.t+=h;s.came+=come;s.door+=come-old;
 const p=Math.min(s.door,even?passes(provers,o)/hours*h:day?passes(provers,o)/watch*h:0);s.door-=p;s.passed+=p;s.buffer+=p+old;
 const c=Math.min(s.buffer,cuts(cells,o)/hours*h);s.buffer-=c;s.made+=c;return s
}
// The first test: 50 orders, 45 out on the promised day. What that would tell us:
// the true rates that could give this result, with 95% confidence.
export const test={orders:50,pass:45};
const atMost=(k,n,p)=>{let a=0,c=(1-p)**n;for(let i=0;i<=k;i++){a+=c;c*=(n-i)/(i+1)*p/(1-p)}return a};
export function could(k=test.pass,n=test.orders){const find=f=>{let a=1e-9,b=1-1e-9;for(let i=0;i<60;i++){const m=(a+b)/2;f(m)?a=m:b=m}return a};return [find(p=>1-atMost(k-1,n,p)<.025),find(p=>atMost(k,n,p)>.025)]}
export const money=v=>(v<0?'−':'+')+'$'+(Math.abs(v)/1e6).toFixed(2)+'M';
