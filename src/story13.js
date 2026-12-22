// One order, told in the sequence the simulation actually runs it. Every time
// and measurement in the prose is checked against the solver in test-story13.
import {solve7,wall,usd} from './solver7.js';
import {resolve10,clock10} from './cycle10.js';

export const acts=[
 ['promise','The promise'],['plan','The plan'],['make','The making'],['prove','The proof'],['build','The build'],['scale','The scale']
];
const at=(h,m)=>(h-14)*60+m;
// scene: [mode, view, first and last position in that shot]. try: the hands-on
// version of the same moment, or `open` when that lives somewhere else.
export const beats=[
{key:'call',act:0,title:'Someone else’s part didn’t come.',minute:0,scene:['explore','aisle'],
 text:'It is two in the afternoon. A supplier has just cancelled, and 24 mobile robots are standing still without their gearboxes. The customer needs 48 of them on a truck at ten tonight. Everything you’ll see happens in those eight hours.',
 how:'A factory order starts as a promise with four parts: what to make, how many, how good, and by when. FORGE turns each one into something it can check. A drawing gives the shape and its limits. The deadline is fixed by the truck. The quantity decides how many machines have to share the work.',
 risk:'A yes that nobody checked. The supplier who cancelled had promised a date too.',
 facts:[['Needed','48 gearboxes'],['For','24 robots'],['Truck leaves','22:00']],try:'Walk the hall'},
{key:'product',act:0,title:'This is the gearbox.',minute:6,scene:['order','order',0,.72],
 text:'A small motor spins fast but pushes weakly. This gearbox trades speed for strength. Five turns go in, one slow and powerful turn comes out. It takes five groups of parts, and most of them are already on the shelf.',
 how:'It is a planetary gear set. The sun gear in the middle has 18 teeth. Three planets roll around it inside a fixed ring of 72. Divide 72 by 18, add one, and you get the ratio: five to one. The load is shared across three planets, so the box stays small.',
 risk:'If the ring sits off center by the width of a hair, one planet carries all the load and wears out first.',
 facts:[['Gearbox','RX-5 planetary'],['Ratio','5 to 1'],['Teeth','18 sun, 72 ring']],try:'Take it apart'},
{key:'gap',act:0,title:'One part is missing.',minute:12,scene:['order','design',.1,1],
 text:'Gears, bearings and screws are in stock. The aluminum housing that holds them is not. Its bore has to be 97 millimeters across, and the nearest one on the shelf is 96. That single millimeter is the whole job.',
 how:'The drawing allows the bore to be 20 microns over or under. A human hair is about 70. The bore grips the gear ring, so its size sets how true every gear runs. FORGE marks it as the critical feature, and every later step is planned around protecting it.',
 risk:'Treat every dimension as equally important and you spend the day measuring faces that touch nothing.',
 facts:[['Bore','97.000 mm'],['Allowed error','± 0.020 mm'],['On the shelf','96.000 mm']],try:'Review the design'},

{key:'stock',act:1,title:'Start from almost right.',minute:20,scene:['order','stock',0,1],
 text:'You could carve every housing from a solid block. That takes 27 minutes each, and the order would finish after one in the morning. Thirty of the near-miss housings are in the store. Opening those up takes nine minutes. The other 18 start from solid.',
 how:'The planner compares the finished shape with everything in the store and measures the metal that would have to come off. The stocked body has the right alloy and outer profile. It needs half a millimeter cut from the bore wall and three small locating holes. That saves nine hours of spindle time.',
 risk:'A body made of the wrong alloy looks identical. Each one is matched to its material certificate before it is used.',
 facts:[['From solid','27 min each'],['From stock','9 min each'],['Spindle time saved','9 hours']],try:'Change the stock'},
{key:'schedule',act:1,title:'Find ten minutes to spare.',minute:28,scene:['order','floor',0,.9],
 text:'Ten machines, eight lots of six, and other customers already booked in between. FORGE tries 240 ways to arrange the work without moving anyone else’s. The best one finishes at nine fifty. The truck leaves at ten.',
 how:'Each lot needs five bookings in order: cut, measure, cut a shim, assemble, test. A booking needs the machine, the part and the transfer to line up. Four mills run side by side, but there is only one test bench, so the plan works backward from that bench.',
 risk:'Speeding up the mills would not help. Work would only pile up in front of the test bench.',
 facts:[['Plans compared','240'],['Finish','21:50'],['Direct cost','$8,897']],try:'Open the schedule'},
{key:'route',act:1,title:'The floor carries the work.',minute:40,scene:['explore','tiles'],
 text:'Nobody pushes a cart. In the main hall, parts ride on pallets across powered tiles, and each tile can send a pallet straight on or sideways. The route is part of the booking, so two pallets never want the same tile at the same moment.',
 how:'Every tile has two sets of rollers set at right angles. The planner reserves each tile for the seconds a pallet will be on it, plus the one behind. If a tile fails, it searches the grid again for a clear path and moves only the pallets that were going to cross it.',
 risk:'A machine can be free and still wait, because the arm that loads it is busy next door.',
 facts:[['Tiles in one hall','320'],['Stations','18'],['Overhead arms','9']],try:'Follow a pallet'},
{key:'outage',act:1,title:'Then a machine stops.',minute:at(18,27),scene:['order','outage',.02,.98],
 text:'At 18:27 mill C4 raises a spindle alarm, with six housings about to be cut. Waiting for the repair means finishing after midnight. FORGE moves the lot to mill C2, changes 21 bookings, and still finishes at nine fifty.',
 how:'It freezes everything already running, then plans the rest again from that minute. A free gap on another mill is only useful if the cut fits inside it. The measuring slot can slide 15 minutes, because the laser after it had room. The laser booking does not move at all.',
 risk:'Rush one lot past the others and you save it by breaking someone else’s promise.',
 facts:[['Out of service','C4 for 3 hours'],['If we wait','00:09'],['Rerouted','21:50']],try:'Choose another mill'},

{key:'grip',act:2,title:'Hold it once.',minute:at(18,42),scene:['order','cut',0,.27],
 text:'This is housing RX-001. We’ll stay with it until it ships. Three jaws close on the rear rim, clear of every surface that matters. Each time a part is let go and gripped again, a little accuracy is lost. So the bore and the holes are cut in one grip.',
 how:'The jaws locate the part before they hold it. The rim sits against a hard stop, which fixes its height, and the three jaws close together, which fixes its center. From then on the machine knows where the metal is, and every cut is measured from that same starting point.',
 risk:'Grip too hard and a thin ring turns slightly triangular. It springs back when you let go.',
 facts:[['Machine','Mill C2'],['Housing','RX-001'],['Grips used','1']],try:'Run the cut'},
{key:'cut',act:2,title:'Take off half a millimeter.',minute:at(18,51),scene:['order','cut',.27,1],
 text:'The cutter circles inside the bore and opens the wall by half a millimeter. Then a smaller tool drills three holes that will locate the cover. Before the jaws open, a probe touches the bore in four places as a first check.',
 how:'A cutting tool bends away from the metal it is cutting. The deeper the cut, the more it bends. So the last pass is kept light and steady, to make the bend small and the same all the way around. The program also picks a speed that avoids setting the thin wall ringing.',
 risk:'Metal can be removed but never put back. Cut too much and this housing is scrap.',
 facts:[['Wall removed','0.50 mm'],['Locating holes','3 × 3 mm'],['Lot finishes','19:36']],try:'Watch every tool'},
{key:'ways',act:2,title:'Not everything is cut.',minute:at(19,2),scene:['explore','metal'],
 text:'While the mills run, the machines around them work on other orders in other ways. This one melts metal powder with a laser, a thin layer at a time, to build channels no cutter could reach. Others cut sheet or print plastic covers.',
 how:'The shape chooses the process. Tight round bores go to a mill. Hidden channels go to the powder printer, then to a mill for the sealing faces. Flat brackets are cut from sheet by laser. Plastic covers print six at a time. An order often needs several, and they all have to meet at one bench.',
 risk:'Printing a part that could have been bought. FORGE compares making, adapting and buying before it books a machine.',
 facts:[['For precise bores','Milling'],['For hidden channels','Metal printing'],['For flat parts','Laser cutting']],try:'See each machine'},
{key:'wash',act:2,title:'A chip can tell a lie.',minute:at(19,37),scene:['order','clean',0,1],
 text:'Before anyone trusts a measurement, the housing is washed. One chip of aluminum trapped underneath would tilt it, and a good bore would measure wrong. A robot rinses the face, clears the holes and blows everything dry.',
 how:'The gripper takes hold of the upper rim before the mill lets go, so the part is never loose. Its pallet carries the same number as its cutting record. Whatever the next station finds can be traced back to this tool, this minute and this program.',
 risk:'Six identical housings with their records swapped. Every one passes, and every record is wrong.',
 facts:[['From','Mill C2'],['To','Gauge Q1'],['Travel time','4 minutes']],try:'Move the part'},

{key:'ruler',act:3,title:'First, measure the ruler.',minute:at(19,40),scene:['order','master',0,1],
 text:'The gauge doesn’t start with our part. It starts with a steel ring known to be exactly 100 millimeters. If it can’t read that correctly, nothing else it says counts. It reads one micron high, which is well within its limit.',
 how:'The gauge moves a ruby ball on a thin stylus until it touches. It records where the ball was, then adds the size of the ball. Dirt, heat or a bent stylus would shift every reading by the same amount. The ring exposes that shift, because its size never changes.',
 risk:'An unchecked gauge can reject good parts all night, and everyone will blame the mill.',
 facts:[['Reference ring','100.000 mm'],['Gauge reads','100.001 mm'],['Limit','± 0.004 mm']],try:'Run the gauge'},
{key:'scan',act:3,title:'Sixty microns too small.',minute:at(19,46),scene:['order','scan',0,.985],
 text:'Now RX-001. The probe touches the bore 16 times, in opposite pairs at two depths. All eight pairs say the same thing. The bore is 96.94 millimeters. That’s 60 microns short, less than the width of a hair, and the gear ring will not fit.',
 how:'Two opposite touches give one diameter. Four pairs near the top and four lower down show more than size. If the pairs disagreed, the bore would be oval or tapered. These agree within four microns, so the hole is round and straight. It is simply too small.',
 risk:'Average only two touches and an oval bore can look perfect.',
 facts:[['Target','97.000 mm'],['Measured','96.940 mm'],['Pairs that pass','0 of 8']],try:'Inspect each touch'},
{key:'decide',act:3,title:'Fix it, scrap it, or doubt it?',minute:at(19,54),scene:['order','decide',0,1],
 text:'Three things could be true. The gauge may have drifted, the part may be ruined, or it may just need more cutting. The gauge checks its ring again and still reads true. The bore is small, so the metal is still there. This one can be saved.',
 how:'Each answer has its own rule. If the ring reads wrong, stop the gauge and leave the part alone. If the bore is too large, set the part aside and make another. If it is evenly small, with enough metal left for one pass, recut it. Anything unclear is held for a person.',
 risk:'Cutting again before checking the gauge. If the gauge was wrong, a good housing becomes scrap.',
 facts:[['Gauge recheck','100.001 mm'],['Missing cut','30 µm per wall'],['Lot 01','Locked']],try:'Make the call'},
{key:'recut',act:3,title:'Thirty microns, each side.',minute:at(20,1),scene:['order','recut',0,1],
 text:'Four mills could do it. Only C1 has a gap that keeps the whole order on time, so RX-001 goes there. The machine finds the center again by touch, then takes 30 microns off the wall. The five other housings in its lot wait beside it.',
 how:'The housing left its first grip, so its center has to be found again. The spindle probe touches opposite walls and splits the difference. A single-point tool then sweeps the bore. The band you see is magnified 50 times. At true scale you couldn’t see the cut at all.',
 risk:'A second repair on the same bore. After one failed fix, FORGE stops and asks an engineer.',
 facts:[['Reserved on','C1, 19:59'],['Via C2 instead','42 of 48 on time'],['Wall removed','0.030 mm']],try:'Compare the mills'},
{key:'retest',act:3,title:'Ask again, from the start.',minute:at(20,14),scene:['order','scan2',0,1],
 text:'The mill says the bore is right. The mill doesn’t get to decide. RX-001 is washed, seated and measured at the same 16 points on the independent gauge. The new average is 97.001. All eight pairs pass, and the lot is released.',
 how:'To pass, a reading has to be inside the drawing limit with four microns to spare. That margin covers what the gauge itself might be wrong by. Then the first and second scans are stored together, so anyone can later see what was wrong, what was done and how it was proved.',
 risk:'Letting the machine that made the cut also approve it. It would repeat its own mistake.',
 facts:[['First scan','96.940 mm'],['Second scan','97.001 mm'],['Pairs that pass','8 of 8']],open:['order','spring'],try:'Test a part that springs'},

{key:'fit',act:4,title:'No two are the same.',minute:at(20,22),scene:['order','fit',0,1],
 text:'Every good part is still slightly different. Stack a few together and the differences add up. Here they leave a gap of 190 microns above the bearing. A thin ring fills it, and a laser cuts that ring to suit this gearbox alone.',
 how:'The bearing needs 30 to 70 microns of free space. Less and it binds when it warms up. More and it rattles. With one standard ring, 32 of the 48 gearboxes would miss that window. So each stack is measured and given one of five thicknesses. RX-001 gets 150 microns.',
 risk:'Every part in tolerance, and an assembly that still jams.',
 facts:[['Gap measured','190 µm'],['Ring fitted','150 µm'],['Free space left','40 µm']],try:'Try the wrong ring'},
{key:'assembly',act:4,title:'Five groups become one.',minute:at(20,50),scene:['order','assembly',0,1],
 text:'Now the wait pays off. Gears, carrier, bearing, ring and cover close around the housing. The three holes drilled in that first grip line the cover up with the bore. Turn the input five times and the output turns once.',
 how:'Assembly is booked against the last part to arrive, not the first. Until every item is there, the kit waits in a buffer and the bench works on something else. Each serial number is scanned as it goes in, so the finished gearbox knows exactly what is inside it.',
 risk:'Starting with one item missing. The bench is blocked, and so is everything behind it.',
 facts:[['Bench','A1, 20:41'],['Ratio','5 to 1'],['Record','Every serial scanned']],try:'Assemble it yourself'},
{key:'test',act:4,title:'Make it work for a living.',minute:at(21,30),scene:['order','bench',0,1],
 text:'Dimensions are a prediction. This is the evidence. A motor drives the gearbox against a brake while two counters compare what goes in with what comes out. Forward, then backward, under load. It turns five to one both ways.',
 how:'The counter on the input should advance exactly five times faster than the one on the output. If a tooth skips or a coupling slips, the counts drift apart. The brake builds up to eight newton meters, roughly a firm pull on a wrench, because faults often hide until the load comes on.',
 risk:'Testing only one direction. A gearbox can run well forward and slip in reverse.',
 facts:[['Input to output','240 : 48'],['Brake load','8 N·m'],['Lot clears','21:42']],try:'Run the test'},
{key:'ship',act:4,title:'Ten minutes early.',minute:at(21,50),scene:['order','ship',0,1],
 text:'At nine fifty the last lot rolls out. Forty-eight gearboxes, including one that almost didn’t make it. Each carton carries its own history: its material, its machines, both scans and its test. The truck leaves at ten.',
 how:'Dispatch is a gate, not a formality. The scan at the door checks that the carton, the serial numbers and the test results belong together, and that nothing inside is still on hold. If one record is missing, the carton stays and the rest can go.',
 risk:'A perfect gearbox with no record. Nobody can prove it is good, so nobody can use it.',
 facts:[['Shipped','48 of 48'],['Released','21:50'],['Direct cost','$8,918']],try:'Load the truck'},

{key:'campus',act:5,title:'Now picture nine halls.',minute:null,scene:['production','production'],
 text:'That was 48 gearboxes. The same method runs a whole campus: 162 stations and more than a thousand parts in work at once. Drop in a rush order for 2,400 robot wrists, and it finds room among the jobs already there.',
 how:'Each hall is the same layout, so a lot can go wherever there is a gap. The order is split into 200 lots of 12. Planning reserves the machine, the arm and the lane for each one, and leaves every booking for existing customers where it was. Work crosses between halls only when that saves time.',
 risk:'Adding machines everywhere. If the limit is inspection, more mills only make the queue longer.',
 facts:[['Halls','9'],['Stations','162'],['Rush order','2,400 units']],try:'Run the campus'},
{key:'network',act:5,title:'And more than one city.',minute:null,scene:['network','network'],
 text:'One campus can still lose power. So the plan reaches further. Three sites share a monthly order of a thousand, and each has proved it can make the part. If one goes dark, the others take the work and the customer keeps one delivery date.',
 how:'Sending a file is easy. Proving a second site can use it is the real work. The fixtures, tools, material source and gauges are all part of the package, and a new site makes trial parts that are measured against the same limits. Only then does its capacity count.',
 risk:'Promising capacity that has never been tried. It tends to fail on the day you need it.',
 facts:[['Sites','3'],['Monthly order','1,000'],['One promise','One delivery date']],try:'Take a site offline'},
{key:'learn',act:5,title:'Tomorrow it knows more.',minute:null,scene:['tour','home',0,.03],
 text:'The gearboxes are gone, but the factory keeps what it learned. Which tool cut small. Which plan recovered fastest. Which check caught the fault. The next order starts from there. That is the whole idea: promise, plan, make, prove, remember.',
 how:'One small bore could be chance. A pattern across many parts is a reason to act. FORGE would compare the correction with the tool, its age and the machine, then test a change on trial pieces before it touches a customer’s order. A person approves the new setting.',
 risk:'A factory that corrects itself after every part. It chases noise and never settles.',
 facts:[['Promise kept','48 on time'],['Faults caught','1'],['Faults shipped','0']],open:['cad'],try:'Try your own part'}
];
export const storyScripts=Object.fromEntries(beats.flatMap(b=>[['s_'+b.key,b.text]]));

// Reading pace for silent playback. With sound on, the recording sets the time.
const words=t=>t.split(/\s+/).length;
export const length=(b,clip=0)=>Math.max(clip+1.6,words(b.text)/3.1+2.4);
export function timeline13(recordings={}){
 let t=0;
 return beats.map((b,n)=>{const d=length(b,recordings['s_'+b.key]?.[1]),r={...b,n,start:t,duration:d,end:t+d};t+=d;return r})
}
export function truth(){
 const sim=solve7(),q=resolve10(sim.recovery,(sim.outage.lot-1)*6,'small');
 return {sim,q,wall,usd,clock:clock10}
}
export const clockText=m=>m==null?'':wall(m);
export const leftText=(m,deadline=480)=>{if(m==null)return '';const d=deadline-m,h=Math.floor(d/60),r=d%60;return d<=0?'Truck away':(h?h+' h '+(r?r+' min ':''):r+' min ')+'to the truck'};
// Factory minute between this beat and the next, so the clock runs with the picture.
export function minuteAt(list,n,u){
 const a=list[n].minute,b=list[n+1]?.minute;
 if(a==null)return null;
 return b==null||b<a?a:Math.floor(a+(b-a)*Math.min(1,Math.max(0,u))*.92)
}
