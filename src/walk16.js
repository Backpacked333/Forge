// The guided walkthrough: one order, then how it could start for real, then
// what it could become. Every picture is a scene of the simulators. Every step
// ends with the question it leaves open, and the next step answers it.
// Numbers come from the solver, or from the Vision page's own arithmetic.
import {solve7,wall} from './solver7.js';
import {resolve10,clock10,mm} from './cycle10.js';
import {bays,tiles} from './dispatch.js';
import {lead,tries,options,compare,seats} from './vision15.js';
import {places,share} from './near16.js';

// Name on the page, and the short one under the timeline.
export const parts=[['The problem','Problem'],['Plan it','Plan'],['Make it','Make'],['Check it','Check'],['Build it','Build'],['Where to start','Start'],['What it becomes','Future']];
const at=(h,m)=>(h-14)*60+m;
const option=Object.fromEntries(options.map(o=>[o.key,o])),way=(k,test)=>[['First customers',option[k].first.who],['Later',option[k].later.who],['First test',test]];
// The hall's schedule counts half minutes.
const span=v=>{const m=Math.round(v/2);return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
const hours=m=>Math.floor(m/60)+' h '+Math.round(m%60)+' min';
const late=(end,deadline)=>end<=deadline?`${deadline-end} min early`:`${Math.floor((end-deadline)/60)} h ${(end-deadline)%60} min late`;

// shots: [mode, view, first and last position, share of the step]. A step with
// more than one shot follows the part from one place to the next.
export const steps=[
{key:'stuck',part:0,voice:'s_call',minute:0,shots:[['explore','aisle']],
 title:'24 robots stand still, waiting for one part.',
 text:'Each robot needs two gearboxes, and the supplier has just cancelled. It is two in the afternoon. The truck leaves at ten.',
 facts:({sim:s})=>[['Needed',s.cfg.qty+' gearboxes'],['For',s.cfg.qty/2+' robots'],['Truck leaves',wall(s.cfg.deadline)]],
 how:'An order is a promise with four parts: what to make, how many, how good, and by when. FORGE turns each one into something it can check. The drawing gives the shape and its limits. The truck gives the deadline.',
 hard:'Saying yes before anyone has checked. The supplier who cancelled had promised a date too.',
 so:'What exactly is missing?',open:['explore','aisle'],try:'Walk the hall'},
{key:'gap',part:0,voice:'s_gap',minute:8,shots:[['order','order',0,.72,.5],['order','design',.1,1,.5]],
 title:'The gears are here. The housing that holds them is not.',
 text:'Its hole has to be 97 mm across. The nearest housing on the shelf has a 96 mm hole. That one millimeter is the whole job.',
 facts:()=>[['Hole needed','97.000 mm'],['Allowed error','± 0.020 mm'],['On the shelf','96.000 mm']],
 how:'The hole grips the ring of teeth, so its size decides how true every gear runs. The drawing allows 20 microns either way. A human hair is about 70. FORGE marks this hole as the size that matters most and plans every later step around it.',
 hard:'A 3D file rarely says which size matters. That is often on a separate drawing, or in someone’s head.',
 so:'Any good shop can cut that. So why does it take weeks?',open:['order','design'],try:'Take it apart'},
{key:'slow',part:0,voice:'v_now',minute:14,shots:[['tour','mill',0,.4]],
 title:'The cutting takes hours. The waiting takes weeks.',
 text:'First someone has to price it, plan it, work out how to hold it, write the program and check the first one. The part waits for each of them. FORGE is our plan to make those decisions in minutes.',
 facts:()=>{const l=lead();return [['An ordinary shop',Math.round(l.days)+' working days'],['Spent waiting',l.waiting+' of them'],['These are','Our estimates']]},
 how:'We took one order of 20 parts through seven steps of a small shop. At each step it waits for the one person who can do it. Handing over a single step barely helps, because the part just waits at the next one.',
 hard:'This next order is the easier kind, because its gears are already proven. A design nobody has seen before is the hard version, and the one we have to prove.',
 so:'Follow one order, from two o’clock to ten. What do we cut it from?',open:['vision','problem'],try:'See the estimate'},

{key:'stock',part:1,voice:'s_stock',minute:20,shots:[['order','stock',0,1]],
 title:'First, don’t start from a solid block.',
 text:'Thirty housings on the shelf are almost right. Opening one up takes 9 minutes, not 27. The other 18 have to start from solid.',
 facts:({sim:s})=>[['From the shelf','9 min each'],['From solid','27 min each'],['All from solid',late(s.raw.end,s.cfg.deadline)]],
 choice:{ask:'Try it both ways',at:['order','stock',.1,1],list:()=>[['solid','All from solid'],['shelf','Use the shelf']],
  show(k,{sim:s}){const solid=k==='solid',r=solid?s.raw:s.normal;return {tone:solid?'warn':'good',say:solid?'Every housing starts as a plain block. The mills work three times as long on each one, and the truck has gone by the time they finish.':'Thirty housings only need the last half millimeter taken off. That saves nine hours of cutting.',facts:[['Order done',wall(r.end)],['Against the truck',late(r.end,s.cfg.deadline)],['Cutting each one',solid?'27 min':'9 or 27 min']]}}},
 how:'FORGE compares the finished shape with everything in the store and measures the metal that would have to come off. The green shows it: half a millimeter from the wall, and three small holes.',
 hard:'A housing made of the wrong metal looks identical. Each one has to match its certificate before it is used.',
 so:'48 housings, five steps each. Who does what, and when?',open:['order','stock'],try:'Change the stock'},
{key:'schedule',part:1,voice:'s_schedule',minute:28,shots:[['order','floor',0,.9]],
 title:'Then fit every step in before ten.',
 text:'Each batch of six needs a mill, a gauge, a laser, a bench and a test stand, in that order. FORGE compares 240 plans and leaves other customers’ work where it is.',
 facts:({sim:s})=>[['Plans compared',String(s.plans)],['Done at',wall(s.normal.end)],['To spare',s.cfg.deadline-s.normal.end+' min']],
 how:'A booking needs the machine, the part and the arm that moves it to be free at the same moment. Four mills run side by side, but there is only one test stand, so the plan works backward from that.',
 hard:'Rushing the wrong machine. Once the shelf housings are used, faster mills would not help. Work would only pile up in front of the test stand.',
 so:'A plan also has to move the parts.',open:['order','floor'],try:'Open the schedule'},
{key:'route',part:1,voice:'s_route',minute:40,shots:[['explore','tiles',0,1,.55],['explore','rail',0,1,.45]],
 title:'The floor itself carries the parts.',
 text:'Powered tiles take each pallet to its machine, and an overhead arm lifts it in. Every tile is booked in advance, so two pallets never meet.',
 facts:()=>[['Tiles in one hall',String(tiles.length)],['Stations',String(bays.length)],['Overhead arms',String(bays.length/2)]],
 choice:{ask:'Get in the way',at:['explore','tiles'],list:()=>[['none','Clear floor'],['tile','Break a tile']],
  show(k,T,live){const lost=live.plan.span-(live.plan.reference?.span??live.plan.span);return k==='tile'?{tone:'good',say:'The pallet takes a different path. The jobs booked before it all keep their slots.',facts:[['Tiles out','1'],['Time lost',span(lost)],['Earlier jobs moved','0']]}:{tone:'good',say:'Every tile is free when its pallet arrives.',facts:[['Tiles out','0'],['Time lost','None'],['Earlier jobs moved','0']]}}},
 how:'Each tile has two sets of rollers at right angles, so it can send a pallet straight on or sideways. If one fails, FORGE looks for another clear path and moves only the pallets that were going to cross it.',
 hard:'A machine can be free and still wait, because the arm that loads it is busy next door.',
 so:'Everything is booked. Then something breaks.',open:['explore','tiles'],try:'Follow a pallet'},
{key:'outage',part:1,voice:'s_outage',minute:at(18,27),shots:[['order','outage',.02,.98]],
 title:'18:27. A mill stops.',
 text:'Six housings were about to be cut on mill C4. Waiting for the repair would miss the truck. FORGE moves them to C2. Two bookings change, and nobody else’s work moves.',
 facts:({sim:s})=>[['If we wait',wall(s.wait.end)],['Moved to C2',wall(s.recovery.end)],['Bookings changed',String(s.changes.length)]],
 choice:{ask:'You decide',at:['order','outage',.3,.98],time:11,list:({sim:s})=>[['wait','Wait for the repair'],...s.choices.map(id=>[id,'Move to '+id])],
  show(k,{sim:s}){const r=s[k],good=r.onTime===s.cfg.qty;
   return {tone:good?'good':'warn',say:k==='wait'?`The mill is back after three hours. Those six housings reach every later step too late, and the order misses its truck.`:good?`${k} has a gap that is long enough, and the later steps still line up.`:`${k} already has other work booked. The six housings wait there too.`,
    facts:[['Order done',wall(r.end)],['Against the truck',late(r.end,s.cfg.deadline)],['On time',r.onTime+' of '+s.cfg.qty]]}}},
 how:'FORGE freezes everything already running and plans the rest again from that minute. A free gap on another mill only helps if the cut fits inside it.',
 hard:'Rushing one batch past the others. You save it by breaking someone else’s promise.',
 so:'The plan survives. Now follow one housing through it.',open:['order','outage'],try:'Change the plan'},

{key:'grip',part:2,voice:'s_grip',minute:at(18,42),shots:[['order','cut',0,.27]],
 title:'Hold it once, and hold it true.',
 text:'This is housing RX-001. Three jaws grip the rim at the back, clear of every surface that matters. Letting go and gripping again loses accuracy, so everything important is cut in one grip.',
 facts:({q})=>[['Machine','Mill '+q.original.tasks[0].station],['Housing',q.physical],['Grips','1']],
 how:'The rim sits against a hard stop, which fixes its height. The three jaws close together, which fixes its center. From then on the mill knows where the metal is, and every cut is measured from that one starting point.',
 hard:'Every new shape needs its own answer. Grip a thin ring too hard and it bends, then springs back when you let go. Most automation stops here.',
 so:'It can’t move. Now it can be cut.',open:['order','cut'],try:'Run the cut'},
{key:'cut',part:2,voice:'s_cut',minute:at(18,51),shots:[['order','cut',.27,1]],
 title:'Take half a millimeter off the wall.',
 text:'The cutter circles inside the hole. A smaller tool then drills three holes that will line up the cover. Before the jaws open, a probe touches the wall as a first check.',
 facts:({q})=>[['Off the wall','0.50 mm'],['Locating holes','3'],['Batch done',wall(q.original.tasks[0].end)]],
 how:'FORGE writes the tool path and runs it in simulation before the mill moves. On a new design, a person watches the first part. A cutting tool bends away from the metal, and a deeper cut bends it more. So the last pass is light and steady, to keep that bend small and even.',
 hard:'Metal can be taken off but never put back. Cut too much and this housing is scrap.',
 so:'The mill thinks the size is right. But it can’t mark its own work.',open:['order','cut'],try:'Watch every tool'},
{key:'wash',part:2,voice:'s_wash',minute:at(19,37),shots:[['order','unload',.15,1,.3],['order','clean',0,1,.4],['order','deliver',0,1,.3]],
 title:'Wash it before you measure it.',
 text:'One chip trapped underneath would tilt the housing, and a good hole would measure wrong. A robot rinses it, dries it and seats it on the gauge.',
 facts:({q})=>[['From','Mill '+q.original.tasks[0].station],['To','Gauge '+q.gauge],['Travel',q.original.tasks[1].start-q.original.tasks[0].end+' min']],
 how:'The gripper takes hold before the mill lets go, so the housing is never loose. Its pallet carries the same number as its cutting record, so whatever the gauge finds can be traced to this tool and this minute.',
 hard:'Six identical housings with their records swapped. Every one passes, and every record is wrong.',
 so:'One thing to check before the part: the gauge.',open:['order','clean'],try:'Move the part'},

{key:'ruler',part:3,voice:'s_ruler',minute:at(19,40),shots:[['order','master',0,1]],
 title:'Check the gauge before you trust it.',
 text:'The gauge first measures a steel ring that is known to be exactly 100 mm. If it gets that wrong, nothing else it says counts. It is one micron off, well inside its limit.',
 facts:({q})=>[['The ring is','100.000 mm'],['The gauge says',mm(q.report.initialMaster)+' mm'],['Limit','± 0.004 mm']],
 how:'The gauge moves a small ruby ball until it touches, records where the ball was and adds the ball’s size. A worn or dirty tip would shift every reading. The ring shows that shift, because its size is certified at 20 °C.',
 hard:'Heat. Aluminum grows about 2 microns per degree across this hole. A housing 10 degrees too warm reads over 20 microns too big, which is the whole allowance.',
 so:'The gauge is right. Now the part.',open:['order','master'],try:'Run the gauge'},
{key:'scan',part:3,voice:'s_scan',minute:at(19,46),shots:[['order','scan',0,.985]],
 title:'The hole is 60 microns too small.',
 text:'The probe touches the wall 16 times, in pairs. Every pair agrees: 96.94 mm, not 97. That is less than the width of a hair, and the ring of teeth won’t go in.',
 facts:({q})=>[['Target','97.000 mm'],['Measured',mm(q.report.before.avg)+' mm'],['Pairs that pass',q.report.before.pass.filter(Boolean).length+' of 8']],
 how:'Two opposite touches give one width. Four pairs near the top and four lower down show more than size. These agree within four microns, so the hole isn’t oval and doesn’t narrow with depth. It is evenly too small.',
 hard:'Pairs can still be fooled. Three jaws can leave a slightly three-cornered hole that measures the same width all the way round. Finding that takes more than pairs.',
 so:'Scrap it, fix it, or doubt the gauge?',open:['order','scan'],try:'Inspect each touch'},
{key:'decide',part:3,voice:'s_decide',minute:at(19,54),shots:[['order','cross',0,1,.4],['order','decide',0,1,.6]],
 title:'A bad part needs a reason, not a guess.',
 text:'The gauge measures its ring again and still reads true. So the hole really is too small, and there is metal left to take. This one can be saved. The other five in its batch are good, and wait for it.',
 facts:({q})=>[['Ring, again',mm(q.report.lastMaster)+' mm'],['Still to cut',q.report.radial+' µm a side'],['Batch','Locked']],
 choice:{ask:'What if it was wrong another way?',at:['order','decide',0,1],list:()=>[['small','Too small'],['large','Too big'],['drift','The gauge is off']],
  show(k,{faults}){const r=faults[k].report;return {
   small:{tone:'good',say:'Metal is still there. Take off a little more, then measure again.',facts:[['Measured',mm(r.before.avg)+' mm'],['Ring reads',mm(r.lastMaster)+' mm'],['Decision','Cut again']]},
   large:{tone:'warn',say:'Metal can’t be put back. Set this housing aside and make a new one.',facts:[['Measured',mm(r.before.avg)+' mm'],['Ring reads',mm(r.lastMaster)+' mm'],['Decision','Replace it']]},
   drift:{tone:'warn',say:'The ring reads small too, so the gauge moved and the housing may be fine. Leave the part alone and measure again.',facts:[['Measured',mm(r.before.avg)+' mm'],['Ring reads',mm(r.lastMaster)+' mm'],['Decision','Fix the gauge']]}}[k]}},
 how:'Each answer has its own rule. If the ring reads wrong, stop the gauge. If the hole is too big, make another. If it is evenly small and there is metal left, cut it again. Anything unclear waits for a person.',
 hard:'Fixing the part doesn’t explain it. Someone still has to find out why one housing in six came out small, and why the mill’s own probe missed it.',
 so:'It can be saved. Which mill has time?',open:['order','decide'],try:'Make the call'},
{key:'recut',part:3,voice:'s_recut',minute:at(20,1),shots:[['order','routing',.1,.9,.34],['order','locate',.2,1,.2],['order','recut',0,1,.46]],
 title:'Cut it again, where there is time.',
 text:'Only mill C1 has a gap that keeps the whole order on time. It finds the center again by touch, then takes 30 microns off the wall.',
 facts:({q})=>[['On mill',q.repair+', '+wall(q.chosen.extra[0].start)],['Off the wall',mm(q.report.radial)+' mm'],['Order on time',q.result.onTime+' of 48']],
 choice:{ask:'Try another mill',at:['order','routing',.1,.9],list:({q})=>q.options.map(o=>o.mill).sort().map(m=>[m,m]),
  show(k,{q,sim}){const o=q.options.find(o=>o.mill===k),good=o.plan.onTime===48;return {tone:good?'good':'warn',say:good?`${k} is free as soon as the housing arrives.`:`${k} is ${k===sim.outage.station?'still being repaired':'busy'}, so the housing waits ${o.queue} minutes, and the rest of its batch waits with it.`,facts:[['Wait at '+k,o.queue+' min'],['Batch ready',wall(o.lot.end)],['On time',o.plan.onTime+' of 48']]}}},
 how:'The housing left its first grip, so its center has to be found again. The probe touches opposite walls and splits the difference. The colored band is magnified 50 times. At its real size you could not see the cut at all.',
 hard:'A second repair on the same hole. After one failed fix, FORGE stops and asks an engineer.',
 so:'Fixed, says the mill. So ask the gauge again.',open:['order','routing'],try:'Compare the mills'},
{key:'retest',part:3,voice:'s_retest',minute:at(20,14),shots:[['order','scan2',0,1,.7],['order','verdict',0,1,.3]],
 title:'Same gauge, same 16 touches. It passes.',
 text:'The mill doesn’t get to decide. The housing is washed, seated and measured from the start. All eight pairs are inside the limit, and its batch is released.',
 facts:({q})=>[['First time',mm(q.report.before.avg)+' mm'],['Now',mm(q.report.after.avg)+' mm'],['Pairs that pass',q.report.after.pass.filter(Boolean).length+' of 8']],
 how:'To pass, a reading must be inside the limit with four microns to spare. That margin covers what the gauge itself might be wrong by. Both measurements are kept, so anyone can later see what was wrong and how it was fixed.',
 hard:'Letting the machine that made the cut also approve it. It would repeat its own mistake.',
 so:'A good housing. Now everything else has to fit inside.',open:['order','spring'],try:'Test one that springs back'},

{key:'fit',part:4,voice:'s_fit',minute:at(20,22),shots:[['order','fit',0,1]],
 title:'Every good part is still slightly different.',
 text:'Stack them up and the differences leave a gap above the bearing. Too tight and it binds. Too loose and it rattles. So a laser cuts a thin ring for this gearbox alone.',
 facts:({sim:s})=>{const f=s.fits[0];return [['Gap measured',f.gap+' µm'],['Ring fitted',f.shim+' µm'],['Room left',f.clearance+' µm']]},
 choice:{ask:'Try a ring yourself',at:['order','fit',.3,.513],time:3.4,list:()=>[150,200,250].map(n=>[String(n),n+' µm']),
  show(k,{sim:s}){const f=s.fits[0],left=f.gap-k,good=left>=30&&left<=70;return {tone:good?'good':'warn',say:good?'It fits, with room for the bearing to warm up.':left<0?'The ring is thicker than the gap. The cover can’t close.':left<30?'Too tight. It would bind as it warms up.':'Too loose. It would rattle.',facts:[['Ring',k+' µm'],['Room left',left+' µm'],['Has to be','30 to 70 µm']]}}},
 how:'The laser cuts the outline of the ring. Its thickness comes from the sheet, so FORGE keeps five thicknesses and picks the one that leaves 30 to 70 microns. With a single standard sheet, 32 of these 48 gearboxes would miss that window.',
 hard:'Every part inside its limit, and a gearbox that still jams.',
 so:'It fits. But does it work?',open:['order','fit'],try:'Try all five rings'},
{key:'test',part:4,voice:'s_test',minute:at(21,28),shots:[['order','assembly',0,.75,.35],['order','bench',0,1,.65]],
 title:'Close it, then make it work.',
 text:'A motor drives the gearbox against a brake. Two counters compare what goes in with what comes out: five turns to one, forward and back, under load.',
 facts:({q})=>[['In and out','240 : 48'],['Brake','8 N·m'],['Batch done',wall(q.finalLot.tasks[4].end)]],
 how:'If a tooth skips or something slips, the two counts drift apart. The brake builds up to eight newton meters, roughly a firm pull on a wrench, because faults often hide until the load comes on.',
 hard:'A turn count only proves that nothing skipped. Noise, heat and play in the teeth need their own checks, and this simulation leaves them out.',
 so:'Passed. That is one of 48.',open:['order','bench'],try:'Run the test'},
{key:'ship',part:4,voice:'s_ship',minute:at(21,50),shots:[['order','ship',0,1]],
 title:'48 of 48, ten minutes early.',
 text:'That includes the one that was nearly scrap. Each box carries its own record: its metal, its machines, every measurement and its test.',
 facts:({q})=>[['Shipped',q.result.onTime+' of 48'],['Out at',wall(q.result.end)],['Faults shipped','0']],
 how:'The scan at the door checks that the box, the numbers and the test results belong together, and that nothing inside is on hold. FORGE keeps the shape, the grip, the settings and the result, so the next housing like this one starts from an answer that worked.',
 hard:'A perfect gearbox with no record. Nobody can prove it is good, so nobody can use it.',
 so:'That was a simulation. How could it start for real?',open:['order','ship'],try:'Load the truck'},

{key:'three',part:5,voice:'w_three',minute:null,shots:[['explore','floor']],
 title:'Three ways to start.',
 text:'What you just saw is one loop: decide, make, check, remember. The next part like this one starts from what worked. We could sell the thinking, the machine, or the finished part.',
 jump:[['software','Software','Sell the thinking'],['cell','Cells','Sell the machine'],['factory','Factory','Sell the part']],
 how:'All three run the same loop. They differ in who owns the machines, who the first customer is, how much money it takes, and what each part teaches us.',
 hard:'Doing all three at once. A small team gets one first try.',
 so:'Take them one at a time, starting with the one that needs the least money.',open:['phase1','software'],try:'Open Phase 1'},
{key:'software',part:5,voice:'w_software',minute:null,shots:[['tour','plan',0,1,.55],['tour','setup',0,1,.45]],
 title:'Software: sell the thinking.',
 text:'A shop keeps its machines and its people. FORGE reads each new design, plans it, prices it and writes the program. A machinist approves it.',
 rows:true,facts:()=>way('software','80 of 100 plans approved unchanged'),how:'A design arrives as a 3D file. FORGE finds the sizes that matter, picks the cuts and the grip, and writes the program for the shop’s own mill. A machinist checks it before anything runs. Shops lose work today because quotes take days. This needs little money first, and many shops means many kinds of part.',
 hard:'We never see the cut. A machinist’s corrections teach the plan, but only the shop can tell us whether the part came out right.',
 so:'It proves people trust the plan. It can’t prove the night runs by itself.',open:['phase1','software'],try:'Plan four real requests'},
{key:'cell',part:5,voice:'w_night',minute:null,shots:[['cell','cell',0,1,.4],['cell','robot',0,1,.6]],
 title:'Cells: sell the machine.',
 text:'A customer buys a finished cell: mills, a robot, a gauge and the software. It works the nights, when their building is empty.',
 rows:true,facts:()=>way('cell','Called out twice or less in 30 nights'),
 choice:{ask:'It is night. Try to stop it',list:()=>[['stop','Break a cutter'],['design.0.5','Change the design'],['control','Stop correcting']],at:['cell','cell'],
  show(k,T,live){const n=live.scrap,lost=n?n+(n>1?' parts':' part'):'None';
   return {tone:k==='design.0.5'?'good':'warn',say:k==='stop'?'The mill feels the break, stops itself and waits for someone at 08:30. The other two take over its work. The order finishes later, but nobody has to come in at night.'
     :k==='control'?'The cutter wears a little on every part. With nobody correcting for it, sizes drift all night'+(n?' until good metal is lost.':'.')
     :'An engineer on call approves the new version. Then the cell recuts the finished parts that still have metal to spare, and carries on.',
    facts:[['Ready',live.ready],['Undisturbed',live.before],['Scrapped',lost]]}}}, how:'By day, people load the carts and approve the first part. At night a robot feeds the mills, a gauge measures every part and the cell corrects for wear. Its buyers have the orders but can’t hire a second shift. They pay for the machines, and we see every cut.',
 hard:option.cell.risk,
 so:'It proves the night. But the customer picks the parts.',open:['cell'],try:'Plan your own night'},
{key:'factory',part:5,voice:'w_factory',minute:null,shots:[['explore','aisle',0,1,.5],['explore','robot',0,1,.5]],
 title:'Factory: sell the part.',
 text:'The customer never sees a machine. They send a design and get a price, a date and the part. We own every step, and every mistake.',
 rows:true,facts:()=>way('factory','45 of 50 orders on the promised day'),
 choice:{ask:'Something breaks',at:['explore','floor'],list:()=>[['none','All running'],['machine','Stop a machine']],
  show(k,T,live){return k==='machine'?{tone:'good',say:`${live.plan.closed.id} stops, and ${live.match.b.id} takes its work. The jobs booked before this one all keep their slots.`,facts:[['Stopped',live.plan.closed.id],['Work moved to',live.match.b.id],['Saved by moving it',span(live.wait.span-live.active.span)]]}:{tone:'good',say:'Every order moves through the same hall, and each one has its slots booked in advance.',facts:[['Stations','18'],['Orders already booked','27 jobs'],['Stopped','None']]}}},
 how:'A design arrives and gets a price and a date in minutes. Our own cells cut, wash, measure and pack it. The first customers need 1 to 50 parts, change the design every week, and lose far more by waiting than by paying. We keep the whole price and everything we learn.',
 hard:option.factory.risk,
 so:'Each one proves something the next one needs. Which comes first?',open:['phase1','factory'],try:'Run a week of orders'},
{key:'pick',part:5,voice:'w_pick',minute:null,shots:[['explore','flow']],
 title:'We haven’t chosen. That is the team’s first job.',
 text:'',table:{head:['','Software','Cells','Factory'],rows:[0,1,3,5].map(i=>compare[i])},
 how:'The first two can lead into the third. Software earns trust in the plan. Cells earn a night with nobody there. A factory needs both.',
 hard:'Picking the one that sounds biggest. The best first step is the one that teaches the most for the least money.',
 so:'Say it works once. What does that change?',open:['phase1','compare'],try:'Compare all three'},

{key:'faster',part:6,voice:'v_why',minute:null,shots:[['tour','assembly',0,1]],
 title:'When a part takes a day, people try more.',
 text:'Say a robot team takes five days to draw a better bracket, then waits three weeks to hold it. Every wait is a version they never got to try.',
 facts:()=>[['Wait today','21 days'],['Versions in 90 days',String(tries(21))],['These are','Our assumptions']],
 choice:{ask:'Shorten the wait',list:()=>[['21','3 weeks'],['7','1 week'],['1','1 day']],
  show(k){const n=tries(+k);return {tone:n>tries(21)?'good':'',say:k==='21'?'Most of the season is spent waiting.':k==='7'?'More than twice as many tries, with the same team.':'The same team, the same idea, and five times as many chances to get it right.',facts:[['Wait',k==='1'?'1 day':k+' days'],['Versions in 90 days',String(n)],['Design time','5 days each']]}}},
 how:'We assume five days of design before each version. Then the only thing that changes is the wait. It helps robots, medical devices, farm machines, and anyone whose old machine needs a part nobody sells any more.',
 hard:'A fast part that is wrong. Speed only counts if every part comes with proof.',
 so:'Then copy the hall that does it.',open:['vision','why'],try:'See the reasoning'},
{key:'campus',part:6,voice:'s_campus',minute:null,shots:[['production','production']],
 title:'One hall becomes nine.',
 text:'Every hall has the same layout, so work goes wherever there is a gap. Drop in a rush order for 2,400 robot wrists, and FORGE plans all nine halls again around it.',
 facts:()=>[['Halls','9'],['Stations',String(bays.length*9)],['Rush order','2,400 units']],
 choice:{ask:'Watch it fit in',at:['production','production'],list:()=>[['go','Drop in the rush order']],
  show(k,T,live){return {tone:'good',say:'Work that has started is never touched. Jobs with time to spare give way, and the rush order leaves hours sooner.',facts:[['Rush order done in',hours(live.end)],['If nobody gave way',hours(live.baselineEnd)],['Longest delay to others',hours(live.maxDelay)]]}}},
 how:'The order is split into 200 batches of 12, and each one gets a machine, an arm and a lane. Jobs already on a machine stay put. Everything still waiting is planned again. What one hall learns about a part, all nine know.',
 hard:'The jobs that give way are someone’s too. This plan only works if those customers agreed to a delivery window with some slack in it.',
 so:'But one place can still lose its power.',open:['production'],try:'Run the campus'},
{key:'network',part:6,voice:'s_network',minute:null,shots:[['network','network']],
 title:'One promise, more than one city.',
 text:'Three sites share an order of a thousand a month, and each has proved it can make the part. If one goes dark, the others take its work.',
 facts:({network})=>network(false).map((n,i)=>[['Detroit','Austin','Phoenix'][i],n+' a month']),
 choice:{ask:'Cut the power',list:()=>[['on','All three running'],['off','Austin goes dark']],
  show(k,{network}){const n=network(k==='off'),sum=n.reduce((a,b)=>a+b,0);return {tone:'good',say:k==='off'?`Detroit and Phoenix take on Austin’s share. All ${sum.toLocaleString('en-US')} still ship.`:'Each site carries part of the order, with some room to spare.',facts:['Detroit','Austin','Phoenix'].map((c,i)=>[c,n[i]?n[i]+' a month':'Dark'])}}},
 how:'Sending a file is easy. Proving that a second site can use it is the real work. The grips, tools, metal and gauges travel too, and each new site makes trial parts against the same limits before it counts.',
 hard:'Promising capacity that has never been tried. It tends to fail on the day you need it.',
 so:'Why stop at three?',open:['network'],try:'Change the demand'},
{key:'beyond',part:6,voice:'w_near',minute:null,shots:[['network','reach',0,1]],
 title:'Send the design, not the box.',
 text:'A proven part is a recipe: the plan, the grip, the settings and the limits. Send that to a hall near whoever needs it, and nothing has to cross an ocean.',
 facts:()=>[['Imagined halls',String(places.length)],['City people within a day’s drive',Math.round(share.at(-1))+'%'],['Built so far','None']],
 choice:{ask:'How many halls?',list:()=>[['3','3'],['25','25'],['100','100']],
  show(k){const s=Math.round(share[k-1]);return {tone:+k>3?'good':'',say:`Our arithmetic: ${k} halls would put ${s}% of the people who live in cities within a day’s drive of one.`,facts:[['Halls',k],['Within a day’s drive',s+'%'],['Built so far','None']]}}},
 how:'We placed each hall where it brings the most city people within 400 km by road. It ignores borders and seas. It is arithmetic, not a plan. A hospital, a farm or a ship gets its part from the nearest one.',
 hard:'Trust. A part made far away has to be exactly as good as the first one, and you have to be able to prove it.',
 so:'And who would build all those halls?',open:['vision','after'],try:'See the three phases'},
{key:'itself',part:6,voice:'w_itself',minute:null,shots:[['order','assembly',.55,1,.3],['tour','home',0,.06,.7]],
 title:'A factory that helps build the next one.',
 text:'Robot joints turn on gearboxes too, finer ones than the one you followed. A factory that learns to make those could make part of the next factory. Motors, bearings and chips would still be bought.',
 facts:()=>[['Could make','Housings, plates, grips'],['Still buys','Motors, bearings, chips'],['Today','An idea']],
 how:'Every hall is made of parts: frames, plates, housings and grips. If a hall can cut its own, the next one should cost a little less, and the design of the factory can improve the way any other part does.',
 hard:'The bought parts set the pace. A new hall is only as quick as its slowest delivery.',
 so:'None of this exists yet. It starts with a few people.',open:['explore','campus'],try:'See the nine halls'},
{key:'seats',part:6,voice:'v_team',minute:null,shots:[['explore','floor']],
 title:'Three people start this.',
 text:'The goal is easy to say: finish a design today, hold the part tomorrow. Nothing is built yet, and these are the first three jobs. If one of them is yours, tell the person who sent you this link.',seats:seats.map(s=>[s.name,s.title,s.start]),
 how:'Each first task is small enough to start in a garage or a rented shop, and each one decides whether the rest is possible.',
 hard:'None of the three works alone. A robot without a process makes scrap quickly. A plan without a robot is a document.',
 so:'',open:['vision','team'],try:'Read about each role'}
];
// What the narrator says at each step, word for word as recorded.
export const walkScripts={
 s_call:"It is two in the afternoon. A supplier has just cancelled, and 24 mobile robots are standing still without their gearboxes. The customer needs 48 of them on a truck at ten tonight. Everything you’ll see happens in those eight hours.",
 s_gap:"Gears, bearings and screws are in stock. The aluminum housing that holds them is not. Its bore has to be 97 millimeters across, and the nearest one on the shelf is 96. That single millimeter is the whole job.",
 s_stock:"You could carve every housing from a solid block. That takes 27 minutes each, and the order would finish after one in the morning. Thirty of the near-miss housings are in the store. Opening those up takes nine minutes. The other 18 start from solid.",
 s_schedule:"Ten machines, eight lots of six, and other customers already booked in between. FORGE tries 240 ways to arrange the work without moving anyone else’s. The best one finishes at nine fifty. The truck leaves at ten.",
 s_route:"Nobody pushes a cart. In the main hall, parts ride on pallets across powered tiles, and each tile can send a pallet straight on or sideways. The route is part of the booking, so two pallets never want the same tile at the same moment.",
 s_outage:"At 18:27 mill C4 raises a spindle alarm, with six housings about to be cut. Waiting for the repair means finishing after midnight. FORGE moves the lot to mill C2, and still finishes at nine fifty.",
 s_grip:"This is housing RX-001. We’ll stay with it until it ships. Three jaws close on the rear rim, clear of every surface that matters. Each time a part is let go and gripped again, a little accuracy is lost. So the bore and the holes are cut in one grip.",
 s_cut:"The cutter circles inside the bore and opens the wall by half a millimeter. Then a smaller tool drills three holes that will locate the cover. Before the jaws open, a probe touches the bore in four places as a first check.",
 s_wash:"Before anyone trusts a measurement, the housing is washed. One chip of aluminum trapped underneath would tilt it, and a good bore would measure wrong. A robot rinses the face, clears the holes and blows everything dry.",
 s_ruler:"The gauge doesn’t start with our part. It starts with a steel ring known to be exactly 100 millimeters. If it can’t read that correctly, nothing else it says counts. It reads one micron high, which is well within its limit.",
 s_scan:"Now RX-001. The probe touches the bore 16 times, in opposite pairs at two depths. All eight pairs say the same thing. The bore is 96.94 millimeters. That’s 60 microns short, less than the width of a hair, and the gear ring will not fit.",
 s_decide:"Three things could be true. The gauge may have drifted, the part may be ruined, or it may just need more cutting. The gauge checks its ring again and still reads true. The bore is small, so the metal is still there. This one can be saved.",
 s_recut:"Four mills could do it. Only C1 has a gap that keeps the whole order on time, so RX-001 goes there. The machine finds the center again by touch, then takes 30 microns off the wall. The five other housings in its lot wait beside it.",
 s_retest:"The mill says the bore is right. The mill doesn’t get to decide. RX-001 is washed, seated and measured at the same 16 points on the independent gauge. The new average is 97.001. All eight pairs pass, and the lot is released.",
 s_fit:"Every good part is still slightly different. Stack a few together and the differences add up. Here they leave a gap of 190 microns above the bearing. A thin ring fills it, and a laser cuts that ring to suit this gearbox alone.",
 s_test:"Dimensions are a prediction. This is the evidence. A motor drives the gearbox against a brake while two counters compare what goes in with what comes out. Forward, then backward, under load. It turns five to one both ways.",
 s_ship:"At nine fifty the last lot rolls out. Forty-eight gearboxes, including one that almost didn’t make it. Each carton carries its own history: its material, its machines, both scans and its test. The truck leaves at ten.",
 s_campus:"That was 48 gearboxes. The same method runs a whole campus: 162 stations and more than a thousand parts in work at once. Drop in a rush order for 2,400 robot wrists, and it finds room among the jobs already there.",
 s_network:"One campus can still lose power. So the plan reaches further. Three sites share a monthly order of a thousand, and each has proved it can make the part. If one goes dark, the others take the work and the customer keeps one delivery date.",
 w_three:"Everything you have just seen is a simulation. So how could it really start? There are three ways to start. Sell the thinking, sell the machine, or sell the finished part.",
 w_software:"Start with the thinking. A shop keeps its own machines and its own people. A design arrives, and the software plans it, prices it and writes the program. A machinist checks the plan, and every correction teaches it something.",
 w_night:"Everyone has gone home. From here on, anything that goes wrong has to be noticed, and put right, by the machine itself. Try to stop it.",
 w_factory:"Or we own the whole thing. A customer sends a design, and gets a price, a date and a finished part. Every step is ours, and so is every mistake. It needs the most money, and it teaches us the most.",
 w_pick:"The first two each prove one thing the factory needs. A plan people trust, and a night with nobody there. Neither is proven yet. We haven’t chosen. That is the founding team’s first job.",
 w_near:"Now imagine a shop like this within reach of almost everyone. A proven part is really a recipe, and a recipe travels faster than a box.",
 w_itself:"Look at the joints in this arm. They turn on gearboxes too. So a factory that can make gearboxes could make part of the next factory. The motors and the chips, we would still buy. None of this exists yet. It starts with a few people."
};

// Reading pace for silent playback. With sound on, the recording sets the time.
const words=t=>t?t.split(/\s+/).length:0;
export const length=(b,clip=0)=>Math.max(clip+1.4,words(b.title+' '+b.text)/2.9+3.2,b.table||b.seats?15:0);
export function timeline16(recordings={}){
 let t=0;
 return steps.map((b,n)=>{const d=length(b,recordings[b.voice]?.[1]),r={...b,n,start:t,duration:d,end:t+d};t+=d;return r})
}
// Which shot is on, and how far into it.
export function shotAt(b,u){
 const list=b.shots,all=list.reduce((a,s)=>a+(s[4]??1),0);let from=0;
 for(let i=0;i<list.length;i++){const w=(list[i][4]??1)/all;if(u<from+w||i===list.length-1)return {i,shot:list[i],u:Math.min(1,Math.max(0,(u-from)/w))};from+=w}
}
export function truth16(network){
 const sim=solve7(),serial=(sim.outage.lot-1)*6,q=resolve10(sim.recovery,serial,'small');
 return {sim,q,network,clock:clock10,faults:Object.fromEntries(['small','large','drift'].map(f=>[f,resolve10(sim.recovery,serial,f)]))}
}
export const clockText=m=>m==null?'':wall(m);
export const leftText=(m,deadline=480)=>{if(m==null)return '';const d=deadline-m,h=Math.floor(d/60),r=d%60;return d<=0?'Truck away':(h?h+' h '+(r?r+' min ':''):r+' min ')+'to the truck'};
// Factory minute between this step and the next, so the clock runs with the picture.
export function minuteAt(list,n,u){
 const a=list[n].minute,b=list[n+1]?.minute;
 if(a==null)return null;
 return b==null||b<a?a:Math.floor(a+(b-a)*Math.min(1,Math.max(0,u))*.92)
}
