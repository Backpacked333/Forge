// Sell the thinking: the three plans, why a thin ring comes out oval, how sure
// a test of a hundred plans can be, and what the hours are worth. No drawing.
import {softwareCase} from '../../../src/vision15.js';
import {cutMinutes} from './weeks.js';
import {cut as push} from './grip.js';
export const plans=[
 {key:'BM-110',name:'Bearing mount',minutes:cutMinutes,right:'approve'},
 {key:'LP-240',name:'Mounting plate',minutes:2,right:'approve'},
 {key:'RX-5',name:'Gearbox housing',minutes:88,right:'refuse',extra:6}
];
// A free ring squeezed between two flat jaws gets narrower by 0.149 F R^3 / E I
// (thin ring formula, Roark). The floor of the housing holds most of that back:
// we let a tenth through, which is a guess, and lands on 0.03 mm.
export const ring={force:4000,radius:53.5,wall:9.2,tall:33,E:70000,floor:.1};
export function squash({force,radius,wall,tall,E,floor}=ring){const I=tall*wall**3/12;return .149*force*radius**3/(E*I)/2*floor}
// The jaws push the ring in along one line. The bore is cut round while it is
// squeezed. Let go, and the bore springs back the other way. Drawn `shown` times too big.
export const spring=squash(),shown=250;
export const oval=(angle,d=spring,times=1)=>d*times*Math.cos(2*angle);
// Could a gentler squeeze save it? The rough cut pushes sideways with 905 N (the same cut
// as in Hold) and steel on aluminium grips with 0.15 of the squeeze, once on each side.
// The bore may be 97.000 mm, 0.020 more or less, so each side may move half of that.
export const cut={push:push.side,last:push.finish,friction:.15},bore={size:97,allow:.020},needs=cut.push/(2*cut.friction),may=bore.allow/2;
export function squeezed(force){const moves=squash({...ring,force});return {moves,slips:force<needs,oval:moves>may,wide:bore.size+2*moves,narrow:bore.size-2*moves}}
export const most=ring.force*may/spring;   // the hardest squeeze that still leaves the bore round enough
// No single squeeze does both. Two do: hard for the rough cut, then clamped again lightly
// for the last cuts, which push far less. The page says so, because a machinist knows it.
export const light=cut.last/(2*cut.friction);
// A thin sheet squeezed at its edges bows up. Push the edges `close` mm nearer and the
// middle rises by the root of 3/8 of width times close (a shallow arc of the same length).
export const sheet={wide:142,thick:3,close:4},rise=({wide,close}=sheet)=>Math.sqrt(.375*wide*close);
// What matters for the 3 mm plate is time. A laser follows every edge once and stops to pierce.
export function laserSeconds(loops,{feed=3000,pierce:hole=.8}={}){let mm=0;for(const l of loops)for(let i=0;i<l.length;i+=2){const j=(i+2)%l.length;mm+=Math.hypot(l[j]-l[i],l[j+1]-l[i+1])}return {mm,seconds:mm/feed*60+loops.length*hole}}
// A shop with one programmer. Each new design takes 4 hours to plan; 7 in 10 of those are saved.
export const week=40,perDesign=4;
export function hours(designs=10){const c=softwareCase({shops:1,designs,hours:perDesign});return {before:designs*perDesign,after:designs*perDesign-c.yearly/50,saved:c.yearly/50,yearly:c.yearly,value:c.value,price:c.price}}
const c=hours();
export const shop={before:c.before,after:Math.round(c.after),hours:c.yearly,value:c.value,price:c.price};
// Four mills, the same plan. The spread of each must fit inside the limit.
export const limit=.025,mills=[.010,.012,.040,.008].map((spread,i)=>({name:'Plant '+(i+1),spread,fits:spread<=limit}));
export const fits=(l=limit)=>mills.map(m=>m.spread<=l);
// Where the parts from one mill land, as a share of half its spread. Always the same parts.
export const parts=(plant,n=26)=>Array.from({length:n},(_,i)=>{const a=(i*2.39996+plant*1.7)%(2*Math.PI),r=i===0?1:Math.sqrt((i+.5)/n)*.96;return [Math.cos(a)*r,Math.sin(a)*r]});
// Pass mark, and how sure 80 out of 100 would make us (exact 95% range).
export const mark={pass:80,of:100};
const choose=(n,k)=>{let s=0;for(let i=1;i<=k;i++)s+=Math.log((n-k+i)/i);return s};
const atLeast=(k,n,p)=>{let s=0;for(let i=k;i<=n;i++)s+=Math.exp(choose(n,i)+i*Math.log(p)+(n-i)*Math.log(1-p));return s};
export function sure(k=mark.pass,n=mark.of){const find=f=>{let a=1e-6,b=1-1e-6;for(let i=0;i<60;i++){const m=(a+b)/2;f(m)?b=m:a=m}return (a+b)/2};return [find(p=>atLeast(k,n,p)>.025),k===n?1:find(p=>1-atLeast(k+1,n,p)<.025)]}
