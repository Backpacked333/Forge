// The Moon, in numbers: how late a message is, what a cutter does meanwhile, and
// what the cold does to a seat. No drawing code.
import {part} from './facts.js';
export const light=299792.458;           // km a second, by definition
export const far=384400;                 // km, average. https://science.nasa.gov/moon/facts
export const range=[357000,407000];      // km. https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
export const there=far/light,back=2*there;  // 1.282 s one way, 2.564 s there and back
export const earth=12742,moon=3475;      // km across
export const wide=2*Math.atan(earth/2/far)*180/Math.PI; // how big the Earth looks from there, in degrees

// The rail on the desk: everything a billion times smaller, light included.
export const scale=1e9,mm=km=>km*1e6/scale;
export const rail={earth:mm(earth),moon:mm(moon),gap:mm(far),light:mm(light)};
// A message sent at 0. It goes out, then the picture of what it did comes home.
export function pulse(t){if(t<0||t>=back)return {leg:0,at:t<0?0:1,home:t>=back};return t<there?{leg:1,at:t/there}:{leg:-1,at:2-t/there}}

// The cut. Two teeth, 12,000 turns a minute, a tenth of a millimetre a tooth (assumed).
export const cutter={teeth:2,rpm:12000,bite:.1};
export const feed=cutter.teeth*cutter.rpm*cutter.bite/60; // 40 mm a second
export const quick=.23;                  // s, an ordinary human reaction to something expected
export const onSpot=.04;                 // s, noticing within a turn and braking, on the machine itself (assumed)
// How far the cutter ploughs on, for a person this quick, 2.564 s away.
export const plough=react=>Math.max(0,feed*(back+react));
export const nick=feed*onSpot;           // 1.6 mm
export const turns=react=>(back+react)*cutter.rpm/60;
// One try. Both times are read off the same clock in front of the visitor.
export function late(brokeAt,pressAt){const stopAt=pressAt+back,mm=Math.max(0,feed*(stopAt-brokeAt));return {stopAt,mm,early:pressAt<brokeAt,good:stopAt<=brokeAt,react:pressAt-brokeAt}}

// The work: light passes, all the same way, stepping across the block. mm.
export const row={from:-60,to:60,ys:[-19,-10,-1,8,17,26],up:.3,z:27.7,deep:19.5,r:5};
const long=(row.to-row.from)/feed,each=long+row.up;
export const breaks=[1,2].map(k=>k*each+(-54-row.from)/feed); // 3.45 s or 6.75 s: always early in a pass
// Where the cutter is t seconds in. Between passes it lifts and hurries back.
export function where(t){const k=Math.min(row.ys.length-1,Math.floor(t/each)),u=t-k*each,y=row.ys[k];if(u<long)return {pass:k,x:row.from+u*feed,y,down:true};const q=Math.min(1,(u-long)/row.up),n=row.ys[Math.min(k+1,row.ys.length-1)];return {pass:k,x:row.to+(row.from-row.to)*q,y:y+(n-y)*q,down:false}}

// Cold. Aluminium shrinks about twice as much as the steel bearing inside it.
// Average growth per degree between 20 C and T, for 6061 and for bearing steel.
const alu=T=>T<-20?22e-6:22.8e-6,steel=T=>T<-20?11.3e-6:11.8e-6;
export const closes=T=>-part.seat[0]*(alu(T)-steel(T))*(T-20); // mm the seat closes on its bearing
export const cold=-100;                  // C, what the mission says this joint gets down to (assumed)
export const aim=[part.seat[0]+closes(cold),part.seat[1]+closes(cold)]; // cut it this big in the warm
// Slack between seat and bearing at temperature T. Below zero it squeezes.
export const slack=(seat,T,outer=part.bearing.most)=>seat-outer-closes(T);

// The Sun goes round once in 29.53 days, so a panel that can't turn loses it.
export const day=29.53;
export const share=days=>Math.max(0,Math.cos(2*Math.PI*days/day));
export const dark=day/4;                 // 7.4 days until a stuck panel is edge-on

// Weight and freight. A million dollars a kilogram is a 2019 planning figure.
export const pull=1.62;                  // m/s2
export const freight=1e6*part.grams/1000;
