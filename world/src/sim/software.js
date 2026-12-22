// Sell the thinking: the three plans, why a thin ring comes out oval, how sure
// a test of a hundred plans can be, and what the hours are worth. No drawing.
import {softwareCase} from '../../../src/vision15.js';
export const plans=[
 {key:'BM-110',name:'Bearing mount',minutes:40,right:'approve'},
 {key:'LP-240',name:'Mounting plate',minutes:2,right:'approve'},
 {key:'RX-5',name:'Gearbox housing',minutes:88,right:'refuse',extra:6}
];
// A free ring squeezed between two flat jaws gets narrower by 0.149 F R^3 / E I
// (thin ring formula, Roark). The floor of the housing holds most of that back:
// we let a tenth through, which is a guess, and lands on 0.03 mm.
export const ring={force:4000,radius:53.5,wall:9.2,tall:33,E:70000,floor:.1};
export function squash({force,radius,wall,tall,E,floor}=ring){const I=tall*wall**3/12;return .149*force*radius**3/(E*I)/2*floor}
// The jaws push the ring in along one line. The bore is cut round while it is
// squeezed. Let go, and the bore springs back the other way.
export const spring=squash(),shown=250;
export const oval=(angle,d=spring,times=1)=>d*times*Math.cos(2*angle);
// Sag of the 3 mm plate if a vise pushed on its edges is not worked out here;
// what matters is time. A laser follows every edge once and stops to pierce.
export function laserSeconds(loops,{feed=3000,pierce:hole=.8}={}){let mm=0;for(const l of loops)for(let i=0;i<l.length;i+=2){const j=(i+2)%l.length;mm+=Math.hypot(l[j]-l[i],l[j+1]-l[i+1])}return {mm,seconds:mm/feed*60+loops.length*hole}}
// A shop with one programmer: 40 hours of planning a week, of which 12 are left.
const c=softwareCase({shops:1});
export const shop={before:40,after:Math.round(40-c.yearly/50),hours:c.yearly,value:c.value,price:c.price};
// Four mills, the same plan. The spread of each must fit inside the limit.
export const limit=.025,mills=[.010,.012,.040,.008].map((spread,i)=>({name:'Plant '+(i+1),spread,fits:spread<limit}));
// Pass mark, and how sure 80 out of 100 would make us (exact 95% range).
export const mark={pass:80,of:100};
const choose=(n,k)=>{let s=0;for(let i=1;i<=k;i++)s+=Math.log((n-k+i)/i);return s};
const atLeast=(k,n,p)=>{let s=0;for(let i=k;i<=n;i++)s+=Math.exp(choose(n,i)+i*Math.log(p)+(n-i)*Math.log(1-p));return s};
export function sure(k=mark.pass,n=mark.of){const find=f=>{let a=1e-6,b=1-1e-6;for(let i=0;i<60;i++){const m=(a+b)/2;f(m)?b=m:a=m}return (a+b)/2};return [find(p=>atLeast(k,n,p)>.025),find(p=>1-atLeast(k+1,n,p)<.025)]}
