// The argument for FORGE, and the arithmetic behind it. No page code here.
//
// Every number on the vision page comes from one of three places: a source
// listed below, the app's own planner and simulator, or an assumption that the
// page shows and lets you change. Nothing here claims work already done.
import {simulate,snapshot,clockAt} from './cell14.js';
import {shopCost,forgeCost,costPerPart,markup} from './rates15.js';
export {shopCost,forgeCost,costPerPart,markup};

export const sources={
 idle:{text:'The average manufacturer’s machines run 28% of the hours they are scheduled for.',by:'MachineMetrics, which sells machine monitoring, 2022',url:'https://www.machinemetrics.com/blog/machine-utilization'},
 queue:{text:'Waiting in line is often 80% or more of the time it takes to make something.',by:'Kaizen Institute',url:'https://kaizen.com/insights/reduce-wip-manufacturing-lead-time/'},
 people:{text:'The US needs about 30,400 new machinists and toolmakers a year just to replace those who leave.',by:'US Bureau of Labor Statistics, 2025 to 2035',url:'https://www.bls.gov/ooh/production/machinists-and-tool-and-die-makers.htm'}
};

// 1. What a wait costs: how many times a team can try something in 90 days.
export const quarter=90,designDays=5;
export const tries=wait=>Math.floor(quarter/(wait+designDays));

// 2. Where the time goes. One order of twenty brackets in an ordinary shop,
// in working days. A step done by software or left to run has no queue in front
// of it and works around the clock. The mill is the same one, and no faster.
export const steps=[
 {key:'quote',doing:'Pricing',name:'Price it',who:'Estimator',wait:2,work:1,auto:.1},
 {key:'plan',doing:'Planning',name:'Plan the cuts',who:'Programmer',wait:1.5,work:1,auto:.1},
 {key:'hold',doing:'Holding',name:'Hold it',who:'Machinist',wait:2,work:4,auto:1},
 {key:'program',doing:'Programming',name:'Program it',who:'Programmer',wait:2,work:2,auto:.3},
 {key:'cut',doing:'Cutting',name:'Cut it',who:'Operator',wait:2,work:15.3,auto:15.3},
 {key:'check',doing:'Checking',name:'Check it',who:'Inspector',wait:1.5,work:3,auto:.4},
 {key:'ship',name:'Ship it',who:'Shipping',wait:.5,work:.5,fixed:true}
];
export function lead(auto=[]){
 const rows=steps.map(s=>{const on=!s.fixed&&auto.includes(s.key);return {...s,on,waitDays:on?0:s.wait,workDays:on?s.auto/24:s.work/8}});
 const waiting=rows.reduce((a,r)=>a+r.waitDays,0),working=rows.reduce((a,r)=>a+r.workDays,0);
 return {rows,waiting,working,days:waiting+working}
}

// 3. The loop. Each step takes in exactly what the one before it gave out.
export const loop=[
 {key:'read',name:'Read',image:'part',seat:'software',title:'Find what matters.',
  text:'A customer sends a 3D file. FORGE finds what is really in it: a 42 mm seat for a bearing, four bolt holes, two small holes and a thin groove. The seat has to land between 42.000 and 42.025 mm. Too small and the bearing won’t go in. Too big and it spins. FORGE suggests a limit for each size, and the customer confirms the ones that matter.',
  out:'The sizes that matter, each with an agreed limit',today:'An engineer studies the drawing and emails questions back.',hard:'A 3D file rarely says which surfaces matter. That sits in a separate drawing, or in someone’s head.'},
 {key:'plan',name:'Plan',image:'glass',seat:'machining',title:'Choose the order.',
  text:'The part is already inside the block. The question is what to remove first. Every feature here opens upward, so one side takes almost every cut. Then the part turns over once to clean the underside. It moves a little each time it is picked up, so fewer turns mean a truer part.',
  out:'Which side comes first, and what must stay clear',today:'A programmer works it out from memory.',hard:'Many orders would work. Few are quick, safe and accurate at once.'},
 {key:'hold',name:'Hold',image:'hold',seat:'machining',title:'Decide how to hold it.',
  text:'The top must stay clear, so the jaws grip a strip of spare metal along the bottom, below the part itself. Grip too hard and the part bends. Grip too lightly and it moves. With the order and the grip settled, FORGE writes the program and runs the whole job in simulation. A crash should happen on a screen.',
  out:'A grip, and a program that has passed simulation',today:'A machinist cuts custom jaws. A programmer writes every tool path.',hard:'Every new shape needs its own answer, and a wrong one ruins the part or the machine. Most automation stops here.'},
 {key:'cut',name:'Cut',image:'cut',seat:'robotics',title:'Cut it, unattended.',
  text:'A person watches the first part of each new design, cut slowly during the day. After that a robot loads each block, day or night, and nobody stands by. The heavy cuts come first and take away most of the metal. The bearing seat comes last, once the metal has settled. The same program takes off the sharp edges. The strip in the jaws is still there, so the part isn’t finished yet.',
  out:'The top finished, still in the jaws',today:'Someone stands by for the first part, and often for all of them.',hard:'Tools break, chips pile up and metal moves. With nobody there, the machine has to notice.'},
 {key:'check',name:'Check',image:'check',seat:'machining',title:'Measure before letting go.',
  text:'Once the part leaves the jaws, it can never go back in exactly the same place. So a probe measures the bearing seat while it is still held, when a hole that is slightly too small can still be opened. Then the robot turns the part over, the mill cuts away the spare strip, and a separate gauge measures the finished part.',
  out:'A finished part, and its real sizes',today:'An inspector checks a few finished parts later.',hard:'A clamped part can measure right and spring when it is released. And the machine that cut a part shouldn’t be the only one to judge it.'},
 {key:'correct',name:'Correct',image:'wear',seat:'robotics',title:'Fix the next one.',
  text:'This part passed. Now use what it taught. The cutter wears a little with every part, so each hole comes out slightly smaller than the last. FORGE sees the trend and moves the path before a part goes wrong. If a reading makes no sense, it stops and asks a person.',
  out:'A part that passed, and a better path for the next one',today:'An operator types in a correction once they notice.',hard:'Slow wear needs a nudge. A sudden fault needs a stop. The system has to tell them apart.'},
 {key:'ship',name:'Ship and remember',image:'ship',seat:'software',title:'Ship it and remember.',
  text:'The part leaves with its own record: the metal, the program and every size. FORGE keeps the shape, the grip and the result. The next part like it starts with an answer instead of a blank page.',
  out:'A good part, and a plan worth reusing',today:'What worked stays in someone’s head.',hard:'Knowing when a new part is close enough to trust the old answer.'}
];
export const into=i=>i?loop[i-1].out:'A design file and a quantity';

// 4. What memory is worth. Expert minutes needed for the nth new design when
// each doubling of experience removes a fixed share of the work.
export const firstDesign=240;
export const minutesFor=(n,saving=.2)=>firstDesign*n**Math.log2(1-saving);

// 6. Phase 1: the same loop, sold three ways.
export function softwareCase({shops=100,designs=10,hours=4}={}){
 const saved=.7,rate=75,share=.2,yearly=designs*50*hours*saved;
 return {yearly,value:yearly*rate,price:yearly*rate*share,revenue:yearly*rate*share*shops}
}
// Three small five-axis mills, a robot on a rail, a gauge, fencing and installation.
export const cellCost=800000;
export function cellCase({price=1100000,extra=80,margin=90,build=cellCost}={}){
 const mills=3,running=.6,service=48000,hours=mills*extra*50*running,gain=hours*margin-service;
 return {hours,gain,months:gain>0?price/gain*12:Infinity,service,keep:price-build}
}
// Our own factory, for a year. Each cell is paid off over five years.
export const yearly={years:5,cell:140000,crew:75000,base:1300000,prover:160000};
export function factoryCase({cells=4,running=.5,batch=10,cut=40,build=cellCost,add=.45}={}){
 // Metal, packing, cutters at $12 for each cutting hour, and planning.
 const mills=3,week=168*50,variable=8+3+cut*.2+30/batch,change=forgeCost.setup*60*Math.min(mills,batch)/batch;
 const price=(1+add)*costPerPart(batch,{...forgeCost,cut}),hours=cells*mills*week,perHour=60/(cut+change);
 const fixed=cells*(build/yearly.years+yearly.cell+yearly.crew)+yearly.base,parts=hours*running*perHour;
 return {price,parts,orders:parts/batch/50,first:cells*build+yearly.prover,revenue:parts*price,profit:parts*(price-variable)-fixed,even:fixed/(hours*perHour*(price-variable)),fixed}
}

export const options=[
 {key:'software',name:'Software',line:'Sell the thinking.',image:'screen',go:'Try the desk',
  pitch:'A shop keeps its machines and its people. FORGE reads each new design, plans it, prices it and writes the program. A machinist approves.',
  first:{who:'Job shops with more requests than programmers',why:'They lose work because quotes take days. They could start without installing anything on the machine.'},
  later:{who:'Manufacturers with hundreds of machines',why:'They need every site to make a part the same way, and to show why each decision was made.',adds:'one standard plan for every site, and a log of who approved each change.'},
  build:[['Reader','Turns a 3D file into sizes and limits','software'],['Planner','Chooses sides, order, tools and grip','machining'],['Pricer','Turns the plan into a price and a date','software'],['Translator','Writes for each brand of machine','software']],
  good:'Little money needed first. Many shops means many kinds of part.',risk:'We never see the cut. Unless the shop tells us, we never learn whether the part came out right.',
  proves:'A machinist will trust a plan they didn’t make.',open:'Whether it can run with nobody there.',
  test:'Plan 100 real parts from five shops. Count how many a machinist approves without a change.',pass:'80 of 100 approved unchanged',next:'The planner goes into a cell of our own, where it can see its results.'},
 {key:'cell',name:'Cells',line:'Sell the machine that makes.',image:'day',shot:'grip',go:'Run the night',
  pitch:'A customer buys a complete cell: mills, a robot, a gauge and the software. It works the nights and weekends when their building is empty.',
  first:{who:'Factories with steady parts and no night shift',why:'They already have the orders. They can’t hire the people to run a second shift.'},
  later:{who:'Medical and aerospace manufacturers',why:'They have to keep production in their own building, hold tighter limits and prove every part.',adds:'a controlled record for every part, and approval before anything in the process changes.'},
  build:[['Loading','A robot that places any block the same way, fenced or watched by scanners so people stay safe','robotics'],['Holding','Jaws and plates that suit many shapes','machining'],['Watching','Notices a broken tool and stops safely','robotics'],['Remote help','One expert looks after many cells','software']],
  good:'The customer pays for the machines, and we see every cut.',risk:'Every building is different, and each one needs its own safety sign-off. Site visits eat the margin, and big purchases take months to sell.',
  proves:'It runs through the night without a call.',open:'Whether it can take a design it has never seen.',
  test:'Run one cell for 30 nights. Count how often someone has to drive in.',pass:'twice or less in 30 nights',next:'A few cells under our own roof, taking any design that arrives.'},
 {key:'factory',name:'Factory',line:'Sell the part.',image:'hall',go:'Plan the week',
  pitch:'The customer never sees a machine. They send a design, get a price and a date, and the part arrives. We own everything in between.',
  first:{who:'Teams building robots and new hardware',why:'They need 1 to 50 parts, change the design every week, and lose far more by waiting than by paying.'},
  later:{who:'Companies building aircraft and satellites',why:'They need the same part, right every time, for twenty years. They only buy from suppliers who can prove it.',adds:'a certified quality system, metal traced to its source, and cells set aside for long contracts.'},
  build:[['Ordering','A price and a date in minutes','software'],['Cells','Our own, running day and night','robotics'],['Finishing','Removing sharp edges, washing, coating and packing','machining'],['Quality','A record that travels with each part','machining']],
  good:'We own every step, all of the learning and the whole price.',risk:'It needs the most money first, and we carry every mistake.',
  proves:'The whole loop works, from a design to a box.',open:'Whether it can be copied.',
  test:'Take 50 real orders from ten teams. Count how many ship on the promised day.',pass:'45 of 50 on the promised day',next:'A second building that starts with everything the first one learned.'}
];
// Who does each step of the loop. 2: FORGE. 1: FORGE proposes, the customer does it. 0: the customer.
export const cover={software:[2,2,1,1,0,1,1],cell:[2,2,2,2,2,2,1],factory:[2,2,2,2,2,2,2]};
export const compare=[
 ['The customer pays for','A plan they can trust','More hours from one building','A part in a box'],
 ['Money needed first','Least','Middle. Customers fund the machines','Most. We buy the machines'],
 ['Time to a first customer','Shortest','Longest. Big purchases are slow','Middle. One small shop can start'],
 ['What each part teaches us','The plan, if results come back','The cut, on parts we don’t choose','Everything, on every design'],
 ['Share of the final price','Smallest','Middle','All of it'],
 ['Hardest part','Earning a machinist’s trust','Nights with no phone call','Doing all of it at once']
];

// The four example files. Shape, process and milling minutes are what the planner
// under “Your part” finds. Grams are the block you buy, not the finished part.
export const requests=[
 {key:'BM-110',name:'Bearing mount',from:'Pump maker',qty:50,metal:'Aluminium',size:'110 × 86 × 28 mm',found:['Bearing seat, 42 mm','4 bolt holes','2 small holes','Thin groove'],way:'Mill, two sides',minutes:40,grams:838,rate:8,note:'Everything opens from the top, so one side takes almost every cut. Loading it and turning it over add about 6 minutes.',ask:null,
  plan:[['Clear the outside and the pocket','Heavy cuts first, while nothing is finished yet.'],['Drill the bolt holes and small holes','From the same side, so they line up with the seat.'],['Bore the bearing seat','Last, once the metal has settled.'],['Turn over and clear the underside','Only spare metal is left there.']]},
 {key:'LP-240',name:'Mounting plate',from:'Machine builder',qty:20,metal:'Stainless steel',size:'240 × 142 × 3 mm',found:['Opening, 62 mm','14 holes in three sizes','Flat, 3 mm thick'],way:'Laser, one pass',minutes:2,grams:881,rate:11,note:'Don’t mill this one. A laser cuts it in about two minutes. A mill would need over an hour.',ask:null,
  plan:[['Cut the holes and the opening','Inside first, while the sheet still holds the plate still.'],['Cut the outline','Last, because after this the plate is loose.'],['Brush the edges','A laser leaves a thin burr underneath.']]},
 {key:'AX-76',name:'Impeller',from:'Drone team',qty:4,metal:'Aluminium',size:'76 × 76 × 24 mm',found:['Curved blades','Bore, 8 mm','24% hidden from above'],way:'Mill, tilting table',minutes:55,grams:449,rate:8,note:'A straight cutter can’t see a quarter of this shape, so the planner won’t clear it alone. The table would have to tilt.',
  ask:{q:'The tool passes close to a blade. Slow down there, or use a thinner tool?',a:['Slow down','Thinner tool'],add:[9,4],then:['The stiff tool stays true. It costs 9 more minutes a part.','It clears the blade easily, but a thin tool bends, so it takes a lighter last pass. It costs 4 more minutes a part.']},
  plan:[['Bore the centre','Everything else is measured from it.'],['Clear between the blades','Leave a little metal, so the blades stay stiff.'],['Finish each blade with the table tilted','Tilting reaches the quarter a straight cutter can’t.']]},
 {key:'RX-5',name:'Gearbox housing',from:'Robot maker',qty:12,metal:'Aluminium',size:'118 × 118 × 41 mm',found:['Bore, 97 mm','Bore, 32 mm','21 small blind holes','2 grooves'],way:'Mill, two sides',minutes:88,grams:1856,rate:8,note:'The wall around the big bore is thin, so how it is held decides whether it stays round.',
  ask:{q:'Hold it from the outside, or from inside the bore?',a:['Outside','Inside'],add:[0,6],then:['No extra time, but the jaws press on the thin wall. It may spring back slightly oval.','A plug supports the wall while the outside is cut, so it stays round. It costs 6 more minutes a part.']},
  plan:[['Rough both sides of the thin wall','Take the heavy cuts before finishing either side.'],['Drill the 21 small holes','While there is still metal around them.'],['Cut the two grooves','Now that the faces are flat.'],['Finish both bores in one grip','So they stay in line with each other.']]}
];
// The same mount for a company with four plants. One plan, four machines.
export const allowed=.025;
export const plants=[
 {name:'Plant 1',machine:'Five-axis mill',way:'One grip, then a flip',minutes:40,spread:.01,ok:true},
 {name:'Plant 2',machine:'Three-axis mill',way:'One grip, then a flip',minutes:52,spread:.012,ok:true},
 {name:'Plant 3',machine:'Older three-axis mill',way:'One grip, then a flip',minutes:66,spread:.04,ok:false},
 {name:'Plant 4',machine:'Mill-turn',way:'Turned and milled in one machine',minutes:35,spread:.008,ok:true}
];
// A job shop's price once FORGE does the planning. The shop still sets up the
// machine and attends it, so it charges more than our own factory would.
export const requestPrice=(r,extra=0)=>markup*costPerPart(r.qty,{...shopCost,plan:forgeCost.plan,cut:r.minutes+extra,material:r.grams/1000*r.rate});
export const byHand=4; // hours to price, plan and program one new part, assumed

// Two nights in the cell, with the simulator that the live 3D view uses. The
// limit adds a third to the cutting time, which makes 30 minutes into 40.
export const nights={
 first:{cycle:30,qty:50,mills:3,metal:'al',limit:2,probe:true,grams:838,target:42,label:'50 aluminium mounts'},
 later:{cycle:44,qty:30,mills:3,metal:'ss',limit:2,probe:true,grams:2481,target:42,label:'30 stainless steel mounts'}
};
export const faultAt=480; // 01:00
export function night(who,fault=''){
 const run=simulate({...nights[who],stops:fault==='mill'?[{mill:1,at:faultAt}]:[]});
 // One robot serves every mill. When it stops, each mill finishes the part it
 // holds and waits, and nothing more reaches the gauge.
 return fault==='robot'?{...run,halted:faultAt,segments:run.segments.filter(s=>s.start<faultAt)}:run
}
export function nightAt(run,t){
 const now=snapshot(run,t);if(!run.halted||t<run.halted)return now;
 return {...snapshot(run,run.halted),mills:now.mills.map(m=>m.kind==='wait'?{...m,kind:'idle'}:m)}
}
export {clockAt};

// One week in our own factory. Hours after Monday 08:00, three mills to a cell.
// A new design can't go straight into the night. Its first part is cut in the
// day, on a mill of its own, with a person watching. Large customers order parts
// that have been made before, so only a new order needs that.
export const weeks={
 first:{cells:2,orders:[['Leg brackets','Robot maker',24,40,20],['Camera mounts','Drone team',30,25,28],['Hinge blocks','Lab',12,90,26],['Pump housings','Water start-up',16,88,40],['Test fixtures','Battery start-up',18,65,46],['Gear covers','Robot maker',40,30,52],['Sensor plates','University',50,12,58],['Bearing mounts','Pump maker',50,40,70],['Arm links','Robot maker',36,55,78],['Heat sinks','Chip team',45,28,84],['Motor plates','E-bike team',40,42,94],['Valve bodies','Water start-up',28,65,100],['Wheel hubs','Robot maker',24,70,108],['Clamps','Machine builder',50,24,112],['Mounting arms','Camera maker',40,45,110],['Sensor housings','Lab',45,45,116]]},
 later:{cells:4,proven:true,add:.2,orders:[['Wing fittings','Aircraft maker',340,55,106],['Satellite panels','Space company',36,240,96],['Hip implants','Medical company',440,42,108],['Actuator housings','Aircraft maker',210,88,110],['Seat brackets','Aircraft maker',260,40,112]]}
};
export const rushAt=30,rush=['Urgent brackets','Robot maker',8,40,48];
export const downAt=34,downFor=24;
const setup=forgeCost.setup;
export const shift=9,proving=1;
function prove(list){
 const wait=[...list],done=[];let t=0;
 while(wait.length){
  if(t%24+proving>shift){t=(Math.floor(t/24)+1)*24;continue}
  const open=wait.filter(o=>o.asked<=t);
  if(!open.length){t=Math.min(...wait.map(o=>o.asked));continue}
  const o=open.reduce((a,b)=>b.due<a.due?b:a);wait.splice(wait.indexOf(o),1);
  done.push({id:o.id,start:t,end:t+=proving});o.ready=t
 }
 return done
}
export function week(who,{urgent=false,down=false}={}){
 const {cells,orders,proven}=weeks[who],bars=[],free=Array(cells).fill(0);
 const all=orders.map(([name,from,qty,mins,due],i)=>({id:i,name,from,qty,mins,due,left:qty,asked:0,ready:0}));
 if(urgent)all.push({id:all.length,name:rush[0],from:rush[1],qty:rush[2],mins:rush[3],due:rush[4],left:rush[2],asked:rushAt,ready:rushAt,rush:true});
 const proofs=prove(all.filter(o=>!proven||o.rush));
 const queue=[...all],broken=down?1:-1;let blocked=down;
 while(queue.length){
  // The next free cell takes whatever is due soonest and already ordered.
  const c=free.indexOf(Math.min(...free)),t=free[c];
  if(c===broken&&t>=downAt&&t<downAt+downFor){free[c]=downAt+downFor;continue}
  const open=queue.filter(o=>o.ready<=t+1e-9);
  if(!open.length){free[c]=Math.min(...queue.map(o=>o.ready));continue}
  const o=open.reduce((a,b)=>b.due<a.due?b:a);queue.splice(queue.indexOf(o),1);
  const each=o.mins/60/3;let end=t+setup+o.left*each;
  if(blocked&&c===broken&&t<downAt&&end>downAt){
   // Parts finished before the stop count. The rest go to the next free cell.
   const done=Math.max(0,Math.floor((downAt-t-setup)/each));blocked=false;
   if(done)bars.push({cell:c,id:o.id,start:t,end:downAt,qty:done,part:true});
   queue.push({...o,left:o.left-done,ready:downAt});free[c]=downAt+downFor;continue
  }
  bars.push({cell:c,id:o.id,start:t,end,qty:o.left});free[c]=end
 }
 const result=all.map(o=>{const own=bars.filter(b=>b.id===o.id),done=Math.max(...own.map(b=>b.end));return {...o,done,late:done>o.due}});
 const busy=bars.reduce((a,b)=>a+Math.min(120,b.end)-Math.min(120,b.start),0);
 return {cells,bars,proofs,orders:result,late:result.filter(o=>o.late).length,running:busy/(cells*120),down:down?{cell:1,start:downAt,end:downAt+downFor}:null}
}
const names=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
// Rounded up to the hour, because a part that is done at 19:49 isn't done at 19:00.
export const when=h=>{const H=Math.ceil(h-1e-9)+8;return names[Math.floor(H/24)%7]+' '+String(H%24).padStart(2,'0')+':00'};

// 7. Who buys, and why in this order.
export const buyers=[
 {key:'first',image:'robo',when:'First',who:'Teams who need parts tomorrow',eg:'Robot makers, labs, machine builders, repair crews',buy:'They buy speed.',why:'Orders are small, so trying a new supplier is a small risk. A late part costs them more than an expensive one.',gives:'New shapes every day. That variety is what teaches the loop.'},
 {key:'next',image:'ship',when:'Then',who:'Companies who need parts every month',eg:'Energy, farm machinery, industrial equipment',buy:'They buy reliability.',why:'They need the same part on the same day, from a supplier with a certified quality system.',gives:'Steady orders that keep the machines running through the night.'},
 {key:'last',image:'space',when:'Ultimately',who:'Companies who can’t afford a bad part',eg:'Aircraft, spacecraft, medical implants, defense',buy:'They buy proof.',why:'They ask where the metal came from, how each size was checked, and whether you did it the same way last time. Winning them takes years.',gives:'Long contracts, and a standard few suppliers can meet.'}
];

// 8. Where it goes. We move on when the test passes, not on a date.
export const phases=[
 {key:'1',image:'day',name:'Phase 1',title:'Make it work once.',text:'It starts with one of three first tests. Software and cells both lead to a cell under our own roof, and that is where the loop closes, on real parts for a real customer.',gate:'100 different designs for real customers. At least 95 right the first time, none shipped wrong, and nobody at the machine after each first part.'},
 {key:'2',image:'hall',name:'Phase 2',title:'Copy what works.',text:'A hall of identical cells. A new cell knows on its first day what every other cell has learned.',gate:'A part proven in one cell comes out right the first time in another.',open:['explore','Walk the hall']},
 {key:'3',image:'site',name:'Phase 3',title:'Put it near everyone.',text:'Plain buildings close to the people who need parts. Send a design once, and the nearest site that can make it does.',gate:'If one site goes dark, the others deliver on the same day.',open:['network','Run the network']}
];

// 9. The people.
export const seats=[
 {key:'robotics',image:'grip',name:'Robotics and automation',title:'Make the night boring.',own:'The cell: loading, turning parts over, sensing, and recovering when something goes wrong.',
  hard:'A robot can repeat one motion a million times. It struggles with a part it has never seen, wet with coolant, with a chip stuck underneath.',start:'One mill, one arm, ten different shapes. Find out what breaks.',unlock:'A shop with one shift uses 40 of the 168 hours in a week. You open the other 128.',you:'You have made a machine run unattended, and you know why it stopped.',go:['cell','Stop a mill at midnight']},
 {key:'machining',image:'caliper',name:'Machining and operations',title:'Decide what good means.',own:'The process: how parts are held and checked, what they cost, and when to say no.',
  hard:'The best machinists know what will go wrong before the first cut. Almost none of it is written down.',start:'Take 100 real parts and cut the ten hardest. Write down every decision and the reason for it.',unlock:'The rest of the team can only automate what you can explain.',you:'You have run a floor, and you have opinions about how it should have been run.',go:['order','Follow one hard order']},
 {key:'software',image:'screen',name:'Software and AI',title:'Turn judgment into software.',own:'The reader, the software behind the planner, and the memory that improves with every part.',
  hard:'Many plans would work. One bad one breaks a very expensive machine. The model has to propose, physics has to check, and the system has to know when to ask.',start:'Predict one thing well: how to hold a part it has never seen.',unlock:'A new design costs minutes of attention instead of hours.',you:'You want your model’s mistakes to be made of metal, because then they can be measured.',go:['cad','Open your own design']}
];
