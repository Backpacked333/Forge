// How a 6004 bearing sits in its seat. Sizes in millimetres, squeeze and play in
// thousandths of a millimetre. The squeeze sums are the usual thick-ring ones:
// a 42 mm steel ring, 37.42 mm inside, in an aluminium boss 54 mm across.
import {part} from './facts.js';
const [low,high]=part.seat,{least,most,wide}=part.bearing;
export const band={low,high,ticks:Math.round((high-low)*1000)};
export const demo=41.995;                       // the ring in the visitor's hand
export const reach={least:41.96,most:42.06,step:.001};
const um=mm=>Math.round(mm*1e6)/1e3;            // thousandths, without float dust
export const squeeze=(seat,ring=demo)=>um(ring-seat);      // more than 0: the ring is bigger than the hole
export const pressure=d=>Math.max(0,d)*.228;               // MPa between ring and seat
export const push=(d,depth=wide)=>Math.max(0,d)*49*Math.min(1,Math.max(0,depth)/wide); // newtons to go this deep, friction 0.15
export const ballGap=d=>12-.4*Math.max(0,d);               // what is left of a middling 0.012 mm gap
export const creep=(seat,ring=demo)=>360*Math.max(0,seat-ring)/ring; // degrees the ring walks for each turn of the load
// What the hand feels. Seconds of spin are tuned for a flick, not worked out.
export function feel(seat,ring=demo){
 const d=squeeze(seat,ring),play=-d;
 const kind=play>30?'loose':d>=10?'tight':d>0?'snug':'right';
 return {d,play,kind,gap:ballGap(d),force:push(d),spin:play>30?5:d>0?9*Math.exp(-d/4):9,wobble:play>30?(play-30)/2:0,creep:creep(seat,ring)}
}
// Every size a standard ring may be, one for each thousandth: twelve of them.
export const allowed=Array.from({length:Math.round((most-least)*1000)+1},(_,i)=>+(least+i/1000).toFixed(3));
// Which of them will not slide in by hand, and how loose the smallest is.
export const trial=seat=>({stuck:allowed.filter(r=>squeeze(seat,r)>0),play:um(seat-least),ok:um(seat-low)>=0&&um(high-seat)>=0});
export const inBand=seat=>trial(seat).ok;
// How far a hand's push gets a ring down a seat, 0 to 12 mm.
export const sinks=(d,newtons)=>d<=0?wide:Math.min(wide,wide*newtons/(49*d));
// Aluminium shrinks faster than steel. How much a seat closes on its ring, in thousandths.
export const cold=celsius=>low*(23.2-12.5)*1e-3*(20-celsius);
// Ball bearing motion: the cage and each ball for one turn of the inner ring.
const ball=6.35,middle=31;export const roll={cage:.5*(1-ball/middle),ball:.5*(middle/ball-ball/middle)};
// A flicked bearing slows by a steady drag and a drag that grows with speed, and stops after `seconds`.
export function slow(w,w0,seconds,dt){const k=2.2,b=k/seconds,a=w0*b/(Math.exp(k)-1);return Math.max(0,w-(a+b*w)*dt)}
