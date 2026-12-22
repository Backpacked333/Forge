// Three weeks: where one order is at any hour, how far the sun has got, and
// where its light lands. Hours count from Monday 08:00. No drawing code here.
import {lead,steps as all} from '../../../src/vision15.js';
import {slow,fast,ready,workingHour,sunAt} from './facts.js';
export const names=all.map(s=>s.key),cutMinutes=46,parts=20;
export const counted={waiting:slow.waiting,working:slow.working,days:slow.days,share:slow.waiting/slow.days,cut:cutMinutes/60/(slow.days*8)};

// Each step: it waits from `from` to `start`, someone works on it until `end`.
export function track(quick=false){
 let d=0;const at=quick?x=>x*24:workingHour;
 return (quick?fast:slow).rows.map(r=>{const from=at(d),start=at((d+=r.waitDays)+1e-6),end=at(d+=r.workDays);return {key:r.key,name:r.name,who:r.who,from,start,end,waitDays:r.waitDays,workDays:r.workDays}})
}
export const tracks=[track(),track(true)],end=[ready.slow,ready.fast];
// What is happening to the block at hour h: which step, and whether it waits.
export function where(h,quick=false){const t=tracks[+quick];let i=t.findIndex(s=>h<s.end-1e-9);if(i<0)return {i:t.length,done:true,waits:false,cutting:false};const s=t[i];return {i,step:s,waits:h<s.start,done:false,milling:s.key==='cut'&&h>=s.start,cutting:s.key==='cut'&&h>=s.start&&h<s.start+cutMinutes/60}}
// Finished parts so far: one every 46 minutes while the mill runs. The ordinary
// shop's mill only runs in working hours, so its hours are counted that way.
export function finished(h,quick=false){const s=tracks[+quick][4];if(h<=s.start)return 0;if(h>=s.end)return parts;if(quick)return Math.floor((h-s.start)*60/cutMinutes+1e-6);return Math.min(parts,Math.floor((worked(h)-worked(s.start))*60/cutMinutes+1e-6))}
export function worked(h){const clock=h+8,d=Math.floor(clock/24),c=clock-d*24,w=Math.floor(d/7)*5+Math.min(5,d%7),on=d%7<5?Math.max(0,Math.min(4,c-8))+Math.max(0,Math.min(4,c-13)):0;return w*8+on}
export const clockOf=h=>((h+8)%24+24)%24,dayOf=h=>Math.floor((h+8)/24),weekend=h=>dayOf(h)%7>4;
export const open=h=>{const c=clockOf(h);return !weekend(h)&&c>=8&&c<17&&!(c>=12&&c<13)};

// Dust settles while nobody touches the block. A hand takes most of it off.
export function dust(h){const t=tracks[0];let last=0,left=0;for(const s of t)for(const x of [s.start,s.end])if(x<=h){left=Math.min(1,left+(x-last)/240)*.3;last=x}return Math.min(1,left+(h-last)/240)}

// The sun. One full drag is one day. The hand gets 80% of its travel in
// daylight, so the light moves with the hand and the night goes by quickly.
const clock=[0,7.1,16.9,24],turn=[0,.1,.9,1],mix=(v,a,b)=>{let i=a.findIndex((x,k)=>k&&v<=x);if(i<0)i=a.length-1;return b[i-1]+(v-a[i-1])/(a[i]-a[i-1])*(b[i]-b[i-1])};
export const turnsAt=h=>{const c=h+8,d=Math.floor(c/24);return d+mix(c-d*24,clock,turn)};
export const hourAt=t=>{const d=Math.floor(t);return d*24+mix(t-d,turn,clock)-8};
// Let go and it keeps rolling. For the first three days it is light and stops
// soon; after that it has weight. Never more than 1.5 days a second, because
// faster would flash.
export const fastest=1.5;
export function coast(v,dt,day){const slowdown=day<2.7?.35:3.5;return Math.max(-fastest,Math.min(fastest,v))*Math.exp(-dt/slowdown)}

// The shop faces 15 degrees east of south, so the
// sun comes straight in when the day starts. X runs along the windows to the
// west, Y up, Z back into the room. This is the way to the sun.
export const facing=165;
export function sunDir(c){const {el,az}=sunAt(c),e=el*Math.PI/180,a=(az-facing)*Math.PI/180;return [Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)]}
// The window wall, in metres. models/weeks_shop.py builds the same one.
export const wall={pitch:3.2,half:1.2,sill:1.05,spring:3.9,rise:.35,face:5.2,glass:5.5,bays:5,cols:6,rows:7};
// Does the sun reach this point at this hour? The page does the same sum for
// every pixel and every speck of dust, with soft edges.
export function sunlit(x,y,z,c){
 const s=sunDir(c);if(s[1]<=0||s[2]>=0)return false;
 for(const face of [wall.face,wall.glass]){const k=(-face-z)/s[2];if(k<0)continue;const X=x+s[0]*k,Y=y+s[1]*k,b=Math.round(X/wall.pitch),l=X-b*wall.pitch;
  if(Math.abs(b)>(wall.bays-1)/2||Math.abs(l)>wall.half||Y<wall.sill)return false;const R=(wall.half**2+wall.rise**2)/(2*wall.rise);if(Y>wall.spring+wall.rise-R+Math.sqrt(R*R-l*l))return false}
 return true
}
// How strong the sun and the sky are, and their colour, at a clock hour.
export function light(c){
 const {el}=sunAt(c),up=Math.max(0,Math.min(1,(el+1)/6)),day=Math.max(0,Math.min(1,(el+7)/14)),s=up*up*(3-2*up),low=Math.exp(-Math.max(0,el)/5.5);
 return {el,sun:s*(1-.35*low),red:low,sky:.004+Math.pow(day,2.2),dusk:Math.exp(-(((el+1.5)/4.5)**2))}
}
