// Life now and life after. One valley, lived twice through the same 90 days,
// with the same breakdowns. The only thing that differs is how long a part takes,
// and that comes from the same seven steps as the rest of the Vision page.
import {steps,lead,quarter,designDays,softwareCase,cellCase,factoryCase} from './vision15.js';
import {share} from './near16.js';

export const span=quarter;
// Steps that wait for people only move on working days, five in every seven.
// Steps that run by themselves, and the truck, don't stop for the weekend.
export const wait=auto=>lead(auto).rows.reduce((n,r)=>n+(r.waitDays+r.workDays)*(r.on||r.fixed?1:7/5),0);
const all=steps.filter(s=>!s.fixed).map(s=>s.key);

// How far along FORGE is. `auto` names the steps that no longer wait for anyone.
export const stages=[
 {key:'today',name:'Today',auto:[],says:'Every part waits its turn, at every step.'},
 {key:'software',name:'Software',auto:['quote','plan','program'],says:'The old shop prices and plans in minutes. The part still waits for the mill, so everyone gains a little.'},
 {key:'cell',name:'Cells',auto:['plan','hold','program','cut','check'],says:'The bakery’s owner puts a cell in their own building, and it makes their parts overnight. The rest of the valley still has only the software.'},
 {key:'hall',name:'First factory',auto:all,says:'One hall, a night’s drive away. It serves people who need speed. The hospital, the ferry, the turbines and the water works need years of proof first.'},
 {key:'near',name:'Everywhere',auto:all,says:'A proven hall on the edge of every valley like this one. A part takes about a day, for everyone.'}
];
export const waits=stages.map(s=>wait(s.auto));

// `at` lists the days something breaks. `from` is the first stage that serves
// this place in about a day. The two with an idea aren't broken. They go round
// and round: draw it, wait for it, learn from it.
export const places=[
 {key:'farm',name:'Farm',who:'The farmer',at:[12],from:3,event:'A housing on the harvester cracks, four days into the harvest.',
  today:'The maker stopped selling that part years ago. A shop can copy it, once it reaches the front of the queue. The rain gets there first.',
  after:'The farmer scans the broken one in the field and sends it. The new housing is at the gate the next day, and the crop is in before the rain.'},
 {key:'hospital',name:'Hospital',who:'The nurse',at:[20,64],from:4,event:'A bracket on the scanner table fails.',
  today:'The scanner is fine, but nobody can lie on it. Patients are driven to the next city for weeks, all for one piece of metal.',
  after:'That bracket was made, checked and approved long ago. The nearest hall makes another one overnight, and it arrives with its record.'},
 {key:'bakery',name:'Bakery',who:'The baker',at:[16,58],from:3,event:'A worn part stops the bread line.',
  today:'Bread comes in from another town, at a loss. So the owner keeps a room full of spare parts, and it is never the right one that breaks.',
  after:'There is no spare room. The part is kept as a file, and it becomes metal on the night it is needed.'},
 {key:'bus',name:'Bus depot',who:'The driver',at:[5,40,71],from:3,event:'The door hinge on an old bus snaps.',
  today:'The bus is 19 years old and otherwise sound. It sits in the yard for want of a hinge, and its route is cut.',
  after:'Old things stay in use, because any part can be made again. The route misses a day.'},
 {key:'wind',name:'Wind turbines',who:'The technician',at:[28],from:4,event:'A bracket inside the turbine cracks.',
  today:'The wind blows for weeks and the blades stand still. The technician drives out twice, once to measure and once to fit.',
  after:'The broken bracket is matched to its proven plan. The technician fits the new one the next afternoon.'},
 {key:'water',name:'Water works',who:'The engineer',at:[35],from:4,event:'The wheel inside a pump wears through.',
  today:'The spare pump takes over, with nothing behind it. For weeks the whole valley is one fault away from dry taps.',
  after:'The spare pump is needed for one day.'},
 {key:'ferry',name:'Ferry',who:'The skipper',at:[48],from:4,event:'A coupling on the drive shaft breaks.',
  today:'The crossing closes. It is an hour round by road, for school, for work and for everything the village sells.',
  after:'The coupling comes on the next evening’s van, with proof that it can take the load.'},
 {key:'lab',name:'Robot team',who:'The robot team',idea:true,from:3,event:'They have an idea for a better leg.',
  today:'Five days to draw it, three weeks to hold it. By then the money for this version is nearly gone, so they settle for one that works well enough.',
  after:'They hold Monday’s idea on Tuesday. They can afford to be wrong ten times, and that is how the good one gets found.'},
 {key:'student',name:'Student',who:'The student',idea:true,from:3,event:'A student draws a hand for a friend who was born without one.',
  today:'Shops don’t want an order for one. The hand stays a drawing, or it gets made in plastic and breaks.',
  after:'One part is an ordinary order. Each version fits a little better, and nobody asks who they work for.'},
 {key:'shop',name:'Machine shop',who:'The machinist',from:9,event:'Nothing breaks here. This is where everyone’s part is waiting.',
  today:'The day goes on loading blocks, standing by and explaining why orders are late. What the machinist knows leaves on the day they retire.',
  after:'The machines load themselves. The machinist decides how the hard parts are held, and every hall learns from it. Fewer people would stand by a machine, and a plan like this owes them a straight answer.'}
];
export const placeOf=k=>places.find(p=>p.key===k);
// Days until a part reaches this place at this stage.
export function waitAt(p,stage){
 if(!stage)return waits[0];
 if(stage>=p.from)return waits[stage];
 return stage===2&&p.key==='bakery'?waits[2]:waits[1]
}
export const rain=30,harvestFrom=8,harvestDays=14;

// One run of the 90 days. Overlapping breakdowns count once.
const runs={};
export function live(stage){
 return runs[stage]||={stage,places:Object.fromEntries(places.map(p=>{
  const w=waitAt(p,stage),down=[],tries=[];
  if(p.idea)for(let t=designDays+w;t<=span;t+=designDays+w)tries.push(t);
  else for(const a of p.at||[]){const last=down.at(-1);if(last&&a<last[1])last[1]=Math.max(last[1],a+w);else down.push([a,a+w])}
  return [p.key,{key:p.key,wait:w,down,tries}]
 }))}
}
const until=(down,day)=>down.reduce((n,[a,b])=>n+Math.max(0,Math.min(day,b)-a),0);
export function snap(run,day){
 const each=Object.fromEntries(Object.values(run.places).map(p=>{const now=p.down.find(([a,b])=>day>=a&&day<b);return [p.key,{stopped:!!now,since:now?day-now[0]:0,wait:p.wait,lost:until(p.down,day),tries:p.tries.filter(t=>t<=day).length}]}));
 const list=Object.values(each);
 return {each,stopped:list.filter(p=>p.stopped).length,lost:list.reduce((n,p)=>n+p.lost,0),tries:list.reduce((n,p)=>n+p.tries,0)}
}
// The harvest only moves while the harvester does, and it ends when the rain comes.
export const harvest=(run,day)=>{const end=Math.min(day,rain),went=Math.max(0,end-harvestFrom)-Math.max(0,until(run.places.farm.down,end)-until(run.places.farm.down,harvestFrom));return Math.min(1,went/harvestDays)};
export const days=v=>{const n=Math.round(v);return v<2?Math.round(v*24)+' hours':n+' days'};

// The road. Each stage has to earn the next one.
const drive=n=>Math.round(share[n-1]);
export const road=[
 {key:'hall',image:'day',when:'First',title:'Make it work once.',text:'Whichever way we start, it leads to a few cells under one roof. That is where the whole loop closes for the first time, on real parts for real people.',life:'A robot team, a farmer or a bakery gets a part in about a day.',gate:'100 different designs, at least 95 right the first time, none shipped wrong, and nobody at the machine after each first part.',open:['cell','Watch one cell work a night']},
 {key:'copy',image:'hall',when:'Then',title:'Copy what works.',text:'A hall of identical cells. A new cell knows on its first day what every other cell has learned.',life:'Prices fall, and the same part comes out the same every time. That is the proof a hospital needs.',gate:'A part proven in one cell comes out right the first time in another.',open:['explore','Walk the hall']},
 {key:'near',image:'ship',when:'Later',title:'Put it near everyone.',text:'Plain buildings close to the people who need parts. Send a design once, and the nearest hall that can make it does.',life:'The valley you just watched, wherever you live.',gate:'If one site goes dark, the others deliver on the same day.',open:['network','Run the network']}
];
export const moon={halls:100,share:drive(100),three:drive(3)};

// What it is worth to someone whose work stops, and to the company at each start.
export function worth({cost=4000,stops=3}={}){const [now,,,,then]=waits;return {today:cost*stops*now,after:cost*stops*then,saved:cost*stops*(now-then)}}
export function earns(){const s=softwareCase(),c=cellCase(),f=factoryCase();return {software:s.revenue,cell:c.keep,hall:f.revenue,profit:f.profit}}
