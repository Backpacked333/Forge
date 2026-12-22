// What the probe reads, what could have caused it, and how far to move the cutter.
// Sizes in millimetres. "Aside" means on the radius, which is half as much.
import {part} from './facts.js';
const [low,high]=part.seat,round=(v,n=3)=>+v.toFixed(n);
export const aim=(low+high)/2,reading=41.98,boss=54,grow=23.2e-6; // aluminium, for each degree
export const short=round(aim-reading,4),aside=short/2;            // 0.0325 across, 0.01625 on each side
export const hair=.07,feed=.08;                                   // a scalp hair; the cutter moves this far for each tooth
// Height of the ridges side milling leaves: the arc of the cutter against the curve of the wall.
export const ridge=(r=5,R=21,f=feed)=>f*f/8*(1/r-1/R);
export const thinner=round(hair/aside,1);                         // the mistake is this many times thinner than a hair

// Where one more touch could go, and what each cause would make it read.
export const places={same:{name:'the same spot',size:aim},low:{name:'lower in the seat',size:aim},boss:{name:'the outside of the ring',size:boss}};
export const hot=round((1-reading/aim)/grow,1);                    // degrees above the gauge it would take to shrink this much
export const causes={
 cutter:{name:'Small cutter',read:p=>places[p].size+(p==='boss'?short:-short)},       // holes small, outsides big
 heat:{name:'Warm metal',read:p=>places[p].size*(1-grow*hot)},                         // everything cools smaller
 chip:{name:'Bad reading',read:p=>places[p].size}                                      // a chip under one touch: the next is true
};
export const reads=p=>Object.fromEntries(Object.entries(causes).map(([k,c])=>[k,round(c.read(p),4)]));
// How much a touch would tell us: the smallest difference between any two answers, over the probe's 0.001.
export const tells=p=>{const v=Object.values(reads(p));let m=Infinity;for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)m=Math.min(m,Math.abs(v[i]-v[j]));return Math.round(m*1000)};
export const best=Object.keys(places).sort((a,b)=>tells(b)-tells(a))[0];
// Which causes still fit after touching a place and reading a size.
export const fits=(p,size,left=Object.keys(causes),noise=.002)=>left.filter(k=>Math.abs(causes[k].read(p)-size)<=noise);

// Moving the cutter out by m on the radius makes the hole 2m wider.
export const after=move=>round(reading+2*move,3);
export const judge=move=>{const size=after(move);return {size,kind:size<low?'small':size>high?'scrap':'good'}};
export const window=[round((low-reading)/2,4),round((high-reading)/2,4)]; // 0.010 to 0.0225 a side
export const good=round(Math.round(aside*1000)/1000,3);            // 0.016: the nearest step the machine can take
export const ticksLeft=size=>Math.max(0,Math.round(Math.min(size-low,high-size)*1000));

// The cutter wears, so the seat shrinks a little with every part (an assumption).
// Each part is aimed before it is cut. The next move is half of the last error, so
// noise isn't chased, plus what the errors say the cutter loses each time.
export const wear=.0035;
export function follow(parts,{learn=true,start=after(good),each=wear,noise=0,seed=7}={}){
 let s=seed,out=[],move=0,rate=0;const rnd=()=>{s=s*16807%2147483647;return s/2147483647*2-1};
 for(let i=0;i<parts;i++){const size=start-each*i+move+rnd()*noise,off=start-size;out.push(round(size,4));if(learn){rate+=.5*off;move+=.5*off+rate}}
 return out
}
