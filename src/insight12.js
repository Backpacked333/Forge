// Second layer of the guide. The scripts in *voice11.js open a view. These
// lines go on to explain what is on screen right now: the station, the part in
// the fixture, whose work it is, and what the current choices did to the plan.
import {cellDeeper} from './cellvoice14.js';
import {bays} from './dispatch.js';
import {variantFor} from './fleet-parts.js';

export const insightScripts={
 // Stations. Three takes each, from how it works to what can go wrong.
 k_cnc_1:"Five axes means the cutter moves in three directions while the table tilts and turns underneath it. One grip can expose five sides of a block. Every grip we avoid is one less chance to lose the origin.",
 k_cnc_2:"Listen for the change in pitch when the tool meets metal. The spindle holds its speed, the load climbs, and coolant carries the heat away with the chips. A worn cutter usually shows up as load before it shows up as a bad part.",
 k_cnc_3:"The cutting itself is only part of the booking. Loading, probing the blank, changing tools and clearing chips all happen inside the same reservation. A schedule that counts only spindle time is late before it starts.",
 k_laser_1:"The beam melts a line narrower than a pencil mark, and a jet of gas blows the melt out through the bottom. Nothing touches the sheet, so there is no cutting force to clamp against.",
 k_laser_2:"Parts are packed onto the sheet like pieces of a puzzle. Tighter packing wastes less metal, but every neighbor adds heat. The cutting order spreads that heat around so the sheet stays flat.",
 k_laser_3:"The first moment is the hardest. The beam has to pierce solid metal before it can travel. That splash lands in scrap, a short distance away from the edge we want to keep.",
 k_metal_1:"Each layer is thinner than a sheet of paper. A blade spreads the powder, the laser draws one slice, the bed drops, and it starts again. A part the height of a coffee cup can need thousands of passes.",
 k_metal_2:"The chamber is filled with inert gas. Hot steel would react with ordinary air, so the machine waits for the oxygen to drop before the laser is allowed to fire.",
 k_metal_3:"A print comes off the machine welded to its plate. Someone still has to cut it free, remove the supports and machine the faces that seal. That is why this station books time downstream before it starts.",
 k_polymer_1:"These machines are slow and patient. One operator could never justify watching a single bed all day, but a wall of them, each finishing at a different moment, keeps one handling arm busy.",
 k_polymer_2:"Plastic shrinks as it cools. The first layer decides whether a part holds its shape, because that is the layer gripping the plate while everything above it pulls inward.",
 k_polymer_3:"Printing suits the parts that change most often. There is no mold to pay for and no fixture to build. The next cover can have a different cable exit, and the machine will not notice.",
 k_finish_1:"Every cut leaves a burr, a thin curl of metal along the edge. It can slice a cable, hold a part off its datum, or break loose inside a gearbox. This station exists to remove it.",
 k_finish_2:"Wash, blow dry, then inspect. In that order. Coolant left in a blind hole can hold the probe away from the wall, and the gauge would report a hole that is too small.",
 k_finish_3:"Finishing is where schedules quietly slip. It takes little time per part, it looks simple, and almost every route in the building passes through it.",
 k_inspect_1:"The probe is a ruby ball on a thin stem. It touches the surface, the stem deflects, and the machine records where it was. A few dozen touches rebuild the shape well enough to compare it with the drawing.",
 k_inspect_2:"Temperature matters here. Aluminum grows as it warms, so a part straight off the mill can measure large and still be correct. Let it settle to the temperature of the gauge, then trust the number.",
 k_inspect_3:"Two results leave this station. One is about the part. The other is about the process that made it. A slow drift across fifty good parts is the warning that the fifty first will fail.",
 k_assembly_1:"This bench is a meeting point. A machined body, a printed cover and a bag of screws arrive by different routes. If any one of them is missing, the other two are inventory.",
 k_assembly_2:"Watch the order of the screws. They go in across from each other, lightly at first, then to full torque. Tighten one side all the way and the cover pulls the joint crooked.",
 k_assembly_3:"Closing the cover hides everything underneath it. So the record has to be complete before the last screw. After this point, checking means taking the unit apart.",
 k_ship_1:"A dispatch bay releases responsibility as well as cartons. Before this one leaves, the count, the revision, the material lots and the inspection results all have to agree.",
 k_ship_2:"The truck is the only fixed time in the building. Everything upstream was scheduled backwards from this door.",
 k_ship_3:"A carton that misses its truck isn't lost, but the promise is. That is why the plan keeps a margin in front of the pickup, and why the last tray matters more than the average one.",
 k_stock_1:"Every route starts here. The tower holds blanks, sheet, powder and fasteners, and each bin carries a material certificate. Metal without its paperwork can't be used, however good it looks.",
 k_stock_2:"Stock is time you bought earlier. A shelf of prepared blanks costs money every day it sits there, and it repays all of it on the day a customer calls in a hurry.",
 k_stock_3:"Reserving material is different from having it. The moment a job is planned, its blanks are locked. Otherwise two orders would both look possible, right up until one of them wasn't.",

 // Halls, on the campus of nine.
 h_0:"This is hall one, in the corner of the grid. Eighteen stations, nine rail hands, and the same layout as every other hall. A job that starts here tries to finish here, because leaving the hall costs time.",
 h_1:"Hall two. It shares its layout with its neighbors, so a fixture qualified here only needs a first article to run next door.",
 h_2:"Hall three. Look at how the mix of work differs from the hall beside it. Identical buildings, different customers, and neither one waits for the other.",
 h_3:"Hall four. When another hall goes down, this is one of the places its work can go. The plan already knows which gaps here are large enough to take it.",
 h_4:"Hall five, the center of the campus. Position doesn't earn it any priority. Work lands here only when this hall can offer the earliest complete route.",
 h_5:"Hall six. Follow the floor lanes between the stations. They carry far more parts than the machines hold, because most of a part's life is spent moving or waiting.",
 h_6:"Hall seven. At any moment a few of these stations are idle. Some of that is waste. Some of it is the slack that lets a rush order in without breaking a promise.",
 h_7:"Hall eight. Each pair of stations shares one overhead hand. Two machines finishing in the same minute have to take turns, and the planner sees that before it happens.",
 h_8:"Hall nine, the far corner. It was the last to be copied, and it still had to prove itself with its own first parts before it could take a customer's order.",

 // Whose work is in the station.
 x_rush:"This tray belongs to the rush order. Twelve wrists travel together under one lot number, so one failed check holds twelve parts and not the whole order.",
 x_other:"This isn't the rush order. Another customer booked this station first, and the plan was built to leave that booking alone.",
 x_idle:"Nothing is running here at this moment. The gap is real, but a gap is only useful if the part that needs it can arrive in time, and has somewhere to go afterwards.",
 x_down:"This hall is offline. Its machines are fine, and that hardly matters. Nothing can move in or out, so every lot that was headed here has been placed somewhere else.",
 x_base:"These flanges were machined weeks ago to a common design. Only the cable notch is new. That head start is why the first trays finish so early.",
 x_blank:"These came off the shelf as plain billets. They need the full program, from facing to the last hole, so they hold the mill much longer than a prepared flange.",
 x_supplier:"This metal arrived during the order. The mill was booked for the hour it was due, and not a minute before. Early capacity without material would have been wasted.",

 // Part families in the batch fixtures.
 p7_hub:"Look for the bearing hubs in this fixture. The bore in the middle is the feature that matters. Everything else is measured from its center line.",
 p7_pulley:"There are drive pulleys in this batch. If the groove isn't centered on the bore, the belt climbs and falls once every turn, and you would hear it before you saw it.",
 p7_casing:"These are pump casings. The curved chamber sets the flow, and the flat face seals it. A scratch across that face is a leak, even if every dimension is right.",
 p7_spider:"You can see spider couplings here. Their arms take up small misalignments between two shafts, so the spacing between arms matters more than their exact length.",
 p7_bracket:"These are clevis brackets. A pin passes through both ears, so the two holes have to line up with each other. Cutting them in one pass is the simplest way to guarantee it.",
 p7_shaft:"Stepped shafts. Each shoulder stops a bearing or a gear. All those diameters have to share one axis, so the part is turned without ever letting go of it.",
 p7_manifold:"These are flow manifolds. The channels you can't see are the reason they exist. A probe can't follow them, so a part like this also needs a pressure test.",
 p7_fan:"Impellers. The blades overlap, so the tool has to reach in at an angle. A tiny difference in weight between blades becomes vibration at full speed.",
 p7_plate:"Mounting plates look easy. The trap is flatness. Release a thin plate from the vise and it can spring into a shallow curve that no hole measurement will show.",
 p7_panel:"Vent panels. Dozens of identical openings, and the edge between any two of them is thin. Cut them in a scattered order and the heat never builds up in one place.",
 p7_frame:"These frames have four ports. Four sides need machining, which is exactly the case for a tilting table. One grip, four faces, one shared origin.",
 p7_clip:"Retaining clips. They work by bending, so the grain of the material counts. The same shape cut the other way across the sheet could crack on first use.",
 p7_cap:"Sensor caps. Small, light and easy to make. The seat has to protect a connector for years, so the fit is tested on every lot.",
 p7_rack:"These are chassis rails. They are long for their thickness, so they get supported in several places. Otherwise the cutter would push the middle away and leave it thick.",
 p7_module:"Control modules. The housing is simple, but it carries an assembled board. Static, dust and torque all become part of the work instructions.",
 p7_duct:"Duct transitions change from one shape to another along their length. There is hardly a flat surface to hold, so the fixture has to match the part.",
 p7_angle:"Angle brackets. Two faces and one corner, and the corner has to be square. If it isn't, every machine bolted to it inherits the error.",
 p7_wrist:"These are the wrist adapters. The bore locates the motor to within forty microns, and four holes clamp it. The notch on the edge is the cable exit that differs between revisions.",
 p7_cover:"These are the printed covers. They carry no load, so they can be made of plastic, and they can start while the metal bodies are still being cut.",
 p7_kit:"These are hardware kits. Screws and seals, counted and bagged. The cheapest items in the order can still stop it, so they get a reservation like everything else.",
 p7_motor:"These wrists are complete. Motor, body, cover and screws, matched to one lot. From here on, the only questions left are proof and transport.",

 // The rush order: quantity, choices, and what the plan makes of them.
 q_1200:"You've chosen twelve hundred units. That's a hundred trays of twelve. The prepared flanges cover most of them, so the mills have a light load.",
 q_2400:"You've chosen twenty four hundred units. That's two hundred trays. The prepared flanges cover less than half, so solid blanks and purchased metal have to follow close behind.",
 q_4800:"You've chosen forty eight hundred units. That's four hundred trays through nine halls. At this size the question stops being whether a machine is free, and becomes which station fills up first.",
 e_wide:"The current plan finishes with hours in hand. That margin is worth protecting. It pays for a failed part, a late delivery, or a second hall going down.",
 e_ok:"The current plan makes the pickup, and the margin is modest. One late delivery could use it up, so the last few trays are the ones to watch.",
 e_near:"The current plan just misses the pickup. Prepared flanges, an earlier delivery, or a slightly smaller first shipment could each bring it back.",
 e_far:"The current plan misses the pickup by hours. No amount of shuffling closes a gap that size. The honest answer is a smaller first shipment, or a second truck.",
 c_fixed:"You're looking at the fixed queue. Nobody else's work moves, so the new order gets whatever is left over. It is the fairest plan, and usually the slowest.",
 c_adapt:"You're looking at the adaptive plan. It moves only work that hasn't started and has time to spare. Switch to the fixed queue and compare the finish times. That difference is what planning is worth.",
 c_wide:"From this height you can see the whole campus. One hundred and sixty two stations. The bright trays carry the rush order, and everything else belongs to customers who were here first.",
 c_mix:"Look closely at any fixture. The parts in it aren't identical. One batch can hold several variants, as long as they share a grip, a tool set and a route.",
 c_track:"You're following a single tray. Notice how little of its journey is spent being cut. Most of the clock goes to moving, waiting, and proving that the last step went right.",
 c_leg:"This leg was booked at both ends. The hand that lifts the tray and the hand that receives it each have a reserved moment. If either were busy, the tray would never have left.",

 // The part from the CAD lab, on the shared floor.
 y_wide:"The amber marker is your part, the one you planned in the CAD lab. It kept its reservations, and every tray in the rush order was routed around it.",
 y_stock:"This is your part, before it is a part. The material you chose has been matched to the job number. The order around it is thousands of units. Yours is one, and it holds its place.",
 y_cnc:"That's your geometry on the table. The blank disappears as the cutter moves across, and what's left is the shape you uploaded. The machine and the start time are the ones the CAD lab reserved.",
 y_laser:"Your profile is being cut from the sheet. This is the same cell and the same start time you saw in the CAD lab, now with the rest of the factory running around it.",
 y_print:"Your part is growing a layer at a time. Printing takes longer than cutting, so this step sets the pace for everything that follows it.",
 y_finish:"Your part is being cleaned and finished. Powder and loose edges have to go before the probe can touch it.",
 y_inspect:"Your part is on the gauge. The features found in your model are the ones being checked here. If it fails, it stops here and gives up its place at packing.",
 y_ship:"Your part has reached dispatch. One piece, in one carton, with the same record a tray of twelve would carry.",
 y_move:"Your part is on the move. It rides the same carriers as everyone else's work. A single prototype takes one place on the floor, the same as a tray worth thousands.",
 y_wait:"Your part is waiting for its next slot. That time was agreed in the CAD lab, and arriving early doesn't change it.",
 y_done:"Your part is finished. Go back to the CAD lab, change the material or disable the hall it used, and the floor will replan around the new version.",
 y_held:"Your part failed its repeat check, so it is held here. The packing slot it would have used has been given back.",

 // Explore: the hall-scale model.
 v_floor:"Eighteen stations share this floor. Heavy machines stay where they are, and the parts do all the traveling. That way a new route is a software change, and nobody has to move a mill.",
 v_wrist:"The job on the floor is a robot wrist. Follow three branches at once: an aluminum body, a printed cover, and a kit of fasteners. The slowest one decides when assembly can start.",
 v_manifold:"The job on the floor is a cooling manifold. It has only one branch, so nothing can overlap. Print, clean, finish, mill, inspect, ship. Every delay lands directly on the finish time.",
 v_sensor:"The job on the floor is a sensor enclosure. Laser cutting is so fast that the sheet spends longer in finishing and inspection than it did under the beam.",
 v_lots:"There's more than one lot in play now. The second doesn't wait for the first to finish. It follows a step behind, using each station as soon as it clears.",
 v_fault:"You've taken a machine away. Look at what doesn't change. The other jobs keep their bookings, and only the affected part looks for a new route.",
 v_tile:"You've blocked a single tile. On a conveyor line that would stop everything behind it. Here the floor is a grid, so the load goes around.",
 v_done:"That lot has shipped. Change the product, add another lot, or break something, and run it again. The same floor will produce a different schedule.",
 v_tiles_2:"Each tile is a small powered module that can push in four directions. If one fails, a technician can lift it out and drop in a spare, while traffic flows around the hole.",
 v_tiles_3:"Traffic is planned in time as well as space. Two carriers may use the same tile a second apart. The planner books the crossing for each of them before either one sets off.",
 v_rail_2:"One hand serves two stations. That halves the number of arms, and it makes the handoff the thing to schedule. The hand can be the bottleneck even when both machines are free.",
 v_rail_3:"The gripper never touches the part. It holds the carrier, which has the same handles whether it's carrying a gearbox housing or a single bracket.",
 v_robot_2:"The robot is here for the work that refuses to be standard. Flaps, labels, cables, old control panels. Anything that repeats exactly should be given to a simpler machine.",
 v_robot_3:"Look at the workstation. The bench, the reach and the handles all suit a person. If the robot is down for service, someone can step in and the line keeps moving.",
 v_campus_2:"Nine copies don't give you nine times the output for free. Material has to be delivered nine times faster, and inspection has to agree with itself in nine different rooms.",
 v_flow_2:"The bars show work, and the gaps show waiting. Shorten a bar that nobody is waiting for and the finish time stays exactly where it was.",
 v_aisle_2:"Down here you get a sense of scale. Machines stand on fixed foundations, the lanes run between them, and the rail passes overhead, so people, parts and tools each have their own level.",

 // CAD lab.
 l_al:"The material is aluminum. It cuts quickly, it conducts heat away from the tool, and it's light. It is also soft, so the clamps can mark it if they press too hard.",
 l_ss:"The material is stainless steel. It resists corrosion, and it resists the cutter too. Expect slower cuts, more heat, and a longer booking for the same shape.",
 l_pa:"The material is nylon. It's tough, a little flexible, and it takes on moisture from the air. That's fine for covers and guides. It's a poor choice for a tight bearing seat.",
 l_routes:"Four processes were considered for this part. Any that were ruled out have a stated reason, such as size, material or shape. Change the material and watch which routes come back.",
 l_cnc:"Milling wins when faces have to be flat and holes have to be true. The price is metal that ends up as chips, and a fixture for every new grip.",
 l_laser:"This part is flat and has a constant thickness. That makes it a laser job. There's no fixture to design, and a new part can start as soon as there's room on a sheet.",
 l_metal:"Printing in steel suits shapes a cutter can't reach. It is slow, and the mating faces still need machining. Use it for the geometry, never for speed.",
 l_polymer:"Nylon printing needs no supports and no tooling. For a single part it's hard to beat. At a thousand parts, a mold would start to look sensible.",
 l_slot:"Look at the labels on the halls. Each one is a complete offer: material, machine, inspection and dispatch. The winner is the earliest finish, and that is often not the earliest start.",
 l_floor:"Here's something to try. Choose follow it on the production floor. This part keeps the slots you see here, and you can watch it travel among thousands of others.",
 l_offline:"You've disabled the hall that won. The next offer isn't a guess. Every hall was priced the first time, and the plan simply runs the comparison again without it.",
 l_program:"A program is more than a tool path. It names the fixture, the tools, the speeds, the points to probe, and what to do if a reading is wrong.",
 l_make_cnc:"The wide passes remove most of the metal, and accuracy hardly matters yet. The last pass takes a thin, even layer, because an even layer bends the tool by an even amount.",
 l_make_laser:"See how the beam enters from the side of each contour and never on the line itself. That keeps the pierce mark in the scrap.",
 l_make_print:"The model you loaded was sliced into the layers you're watching. Overhangs are the difficult part, because each new layer needs something underneath it.",
 l_inspect:"The limits came from the drawing, before the part was made. That order matters. Choosing a limit after you've seen the reading is just another way of saying yes.",
 l_defect:"In this run the part really is wrong. A second scan is allowed, because the first might be a mistake. Scanning again and again until it passes is not.",
 l_drift:"In this run the part is fine and the gauge isn't. Scrapping a good part would cost money. Trusting a bad gauge would cost every part after it.",
 l_ship:"The record is short, but it answers the question a customer asks years later. What exactly did you send me, and how do you know it was right?",

 // The gearbox order, one level deeper.
 g_order:"A few dozen gearboxes sounds like a small order. But each one needs a housing, a shim cut to match, an assembly and a load test, and there is only one machine that can run the load test.",
 g_design:"This is a planetary drive. Three small gears share the load, so the whole thing can be compact. The cost is precision. If the housing is off center, one gear does the work of three.",
 g_stock:"A preform is a bet placed earlier. Someone decided which features most customers would share, and cut only those. The rest was left as extra metal.",
 g_floor:"The load tester runs one unit at a time, and nothing can go around it. In a line like this, an hour lost at that station is an hour lost for the whole order.",
 g_outage:"Notice what the plan protects. Work that's already clamped stays put. Only the trays that haven't started are free to move, and only to a mill that can hold the same tolerance.",
 g_cut:"Aluminum warms as it's cut, and warm metal is bigger metal. The finishing pass is light, so the bore is cut close to the temperature at which it'll be measured.",
 g_unload:"The door opens, the hand goes in, and the mill can take its next part. Keeping those seconds short matters more over a year than a slightly faster cut.",
 g_clean:"Cleaning looks like housekeeping. Here it's part of the measurement. The gauge can see a few microns, and a single chip is a hundred times thicker than that.",
 g_master:"The reference ring has its own certificate. It doesn't come from this factory, and it never gets cut. When a machine and the ring disagree, the ring wins.",
 g_scan:"Eight diameters, sixteen touches. One reading would give a size. Eight of them give a shape, and shape is what tells you why a bore is wrong.",
 g_cross:"This check costs a few seconds and it changes the question. Without it, a low reading means the part is bad. With it, a low reading means the part is bad and the gauge is good.",
 g_decide:"Undersize is the kind of mistake you can fix, because the metal is still there. Good programs aim slightly to that side on purpose.",
 g_routing:"The repair has to be fitted into a schedule that's already full. The best mill is the one that gets the tray back to assembly first, and that includes its trip to the gauge.",
 g_back:"Five good housings are waiting on one. The tray could have been split, but then two sets of records would travel separately, and somebody would have to join them again.",
 g_locate:"Unclamp a part and you lose its position. The probe finds it again to within a few microns. Skip this step and a perfect cut would land in the wrong place.",
 g_recut:"This cut is thinner than a human hair. At that depth the tool can rub without cutting, so speed and sharpness matter more than power.",
 g_verify:"The spindle probe and the inspection gauge are separate instruments. If the same machine cut the part and also approved it, a single error could hide in both.",
 g_spring:"The jaws squeeze the ring slightly out of round. The mill then cuts a perfect circle into a squeezed part. Let go, and the circle relaxes into an oval.",
 g_verdict:"The release limit sits inside the drawing limit. The space between them covers what the gauge can't be sure about. A part in that space may be good, but we can't prove it.",
 g_fit:"There's no single correct shim. Bearings, covers and housings each vary by a few microns, and the differences add up. Measuring the stack and matching the shim cancels them out.",
 g_assembly:"Five turns in, one turn out. Speed goes down, and torque goes up by nearly the same factor. That trade is the reason the robot can use a small, fast motor.",
 g_bench:"Every earlier check looked at a part. This one looks at the product. It's the first time the gears carry a load, and the first time all the small errors act together.",
 g_ship:"Six drives to a case, and every serial number is listed. If a bearing lot is recalled next year, this list turns a search through every robot into a short phone call.",
 g_block:"Stopping looks expensive. But a housing that fails twice is telling you the process isn't understood. The next cut would be a guess.",
 g_isolate:"The rejected body is kept, and not thrown away. Its measurements and its cutting record are the best evidence anyone has for why it happened.",

 // Tour chapters.
 t_home:"What you're seeing is a model of an idea: one planner that understands the drawing, the machines and the clock. Every step in this tour is a decision that planner would have to get right.",
 t_order:"There's one real decision in this order, and it's which way the cable leaves the part. Everything else is identical. A good plan finds the work that doesn't depend on the answer.",
 t_plan:"This idea has a name in manufacturing. Postponement. Do the shared work first, and leave the choice that splits the product until the last possible moment.",
 t_setup:"Workholding is the least visible part of machining, and it causes the most trouble. A part that moves by the width of a hair during the cut is scrap, no matter how good the program was.",
 t_mill:"Up to now, changing your mind was free. Once this channel is cut, a change costs a new blank and everything that was done to it. That's why the release happens here, and not earlier.",
 t_print:"The screws are bought, the cover is printed and the body is milled. Making everything in house would be slower. The skill is in knowing which parts deserve a machine.",
 t_measure:"A hole can be the right size and still be in the wrong place. The probe measures both, from the same corner the designer used when the drawing was made.",
 t_gate:"The test pin asks one question. Does it fit? A better test asks what a wrong part would look like, and then makes sure at least one check would catch it.",
 t_assembly:"Everything that arrives here has already been approved, so the assembler never has to judge a part. If something doesn't fit, that is news, and it goes back upstream.",
 t_ship:"Friday at five was the promise. The work finished earlier, and the difference was kept as reserve. Reserve that you don't use is still doing its job.",
 t_learn:"The idea came from a machinist, and the test keeps their name on it. A factory that records only the change, and forgets who noticed the problem, stops hearing about problems.",
 t_upgrade:"The printer was never the limit. The limit was a stack of metal plates. It is worth asking what the plate stack is in any process that seems too slow.",
 t_plant:"Follow any one pallet and it looks simple. Follow all of them and you're watching hundreds of small agreements about who gets which space, and when.",
 t_network:"Each site keeps its own offsets, its own operators and its own first article. What travels between them is the method: the drawing, the fixture, the limits and the known failures.",
 t_austin:"Austin is offline, so its share has moved to Detroit and Phoenix. Look at how little headroom is left. The network can absorb one loss. A second one would reach the customer straight away.",
};

export const has=k=>Object.hasOwn(insightScripts,k);
const pick=(...keys)=>keys.filter(k=>k&&has(k));
const station=kind=>[1,2,3].map(n=>'k_'+kind+'_'+n);

function production(s){
 if(s.mode!=='production'){
   const size='q_'+s.qty,plan=s.plan,left=plan?960-plan.end:0;
   const end=plan&&'e_'+(left>=180?'wide':left>=0?'ok':left>-120?'near':'far');
   return ({submit:pick(size),stock:pick(size,end),program:pick(end,'c_mix'),dispatch:pick(end,'k_ship_3','k_ship_2'),analyze:pick('p7_wrist')})[s.mode]||[]
 }
 const plan=s.plan||{},part=plan.part;
 if(s.tracking&&s.own&&part){
   const op=part.ops.find(o=>o.start<=s.minute&&o.end>s.minute);
   if(op)return pick('y_'+(['metal','polymer'].includes(op.kind)?'print':op.kind),'l_'+part.metal,...(op.kind==='polymer'?[]:station(op.kind)));
   if(s.minute>=part.end)return pick(part.held?'y_held':'y_done');
   return pick(s.leg?'y_move':'y_wait',s.leg&&'c_leg')
 }
 if(s.selected>=0){
   const h=Math.floor(s.selected/18),kind=bays[s.selected%18].kind;
   if(s.offline===h)return pick('x_down','k_'+kind+'_1');
   const op=s.sample?.[s.selected];
   if(!op)return pick('x_idle',...station(kind),'h_'+h);
   if(op.own)return pick('y_'+(['metal','polymer'].includes(kind)?'print':kind),...station(kind));
   const who=op.hero?kind==='cnc'?'x_'+op.source:'x_rush':'x_other';
   // The first part of the nest names the family that is in the fixture.
   return pick(who,'p7_'+variantFor(op,0).shape,...station(kind),!s.tracking&&'h_'+h,'c_mix')
 }
 if(s.tracking)return pick(s.leg&&'c_leg','c_track');
 if(s.focus>=0)return s.offline===s.focus?pick('x_down'):pick('h_'+s.focus,'c_mix');
 const left=960-(plan.end||0);
 return pick(part&&'y_wide',s.compare?'c_fixed':s.released&&'c_adapt','c_wide',s.released&&'e_'+(left>=180?'wide':left>=0?'ok':left>-120?'near':'far'),'q_'+s.qty,'c_mix')
}
function explore(s){
 const k=s.lens,job=['v_wrist','v_manifold','v_sensor'][s.product];
 if(k==='robot')return pick('v_robot_2','v_robot_3',s.focus?.kind&&'k_'+s.focus.kind+'_1');
 if(['tiles','rail'].includes(k))return pick(s.issue==='tile'&&k==='tiles'&&'v_tile','v_'+k+'_2','v_'+k+'_3',job);
 if(k==='campus')return pick('v_campus_2','h_4','h_6');
 if(k==='flow')return pick('v_flow_2',job,s.issue==='machine'&&'v_fault');
 if(k==='aisle')return pick('v_aisle_2','v_floor');
 if(k==='floor')return pick(s.done&&'v_done',s.issue==='machine'?'v_fault':s.issue==='tile'&&'v_tile',job,s.lots>1&&'v_lots','v_floor');
 return has('k_'+k+'_1')?station(k):[]
}
function cad(s){
 const j=s.job;if(!j)return [];
 const m=j.method,printed=['metal','polymer'].includes(m),material='l_'+j.metal;
 switch(s.phase){
   case 'intake':case 'read':return pick(material);
   case 'plan':return j.hold?[]:pick('l_'+m,'l_routes',material);
   case 'source':return pick(material,'k_stock_3');
   case 'reserve':return pick(j.offline>=0&&'l_offline','l_slot',!j.hold&&'l_floor');
   case 'program':return pick('l_program');
   case 'load':return pick('k_stock_1');
   case 'make':return pick('l_make_'+(printed?'print':m),...(m==='polymer'?[]:station(m)));
   case 'move':return pick(printed?'k_finish_1':'v_rail_3');
   case 'inspect':return s.fault==='defect'&&s.qc?.held?pick('l_defect'):s.fault==='drift'&&s.qc?.approved?pick('l_drift'):pick('l_inspect','k_inspect_1','k_inspect_2');
   case 'pack':return pick('k_ship_1');
   case 'ship':return pick('l_ship',s.fault!=='defect'&&'l_floor');
 }
 return []
}
const again={wash2:'unload',clean2:'clean',seat2:'clean',deliver:'clean',align:'master',master2:'master',datum2:'scan',scan2:'scan',remake:'cut'};
function order(s){
 if(s.focus)return [];
 const k=s.shot?.key,action=s.q?.report?.action;
 if(k==='decide'&&action!=='recut')return [];
 return pick('g_'+(again[k]||k))
}
function tour(f){
 const k=f.mode==='network'?'network':f.chapter;
 return pick(k==='network'&&f.state?.outage&&'t_austin','t_'+k)
}
// Everything worth saying about this exact view, most specific first.
export function insight12(f){
 if(f.modal||!f.job)return [];
 const s=f.job;
 const list=f.mode==='production'?production(s):f.mode==='explore'?explore(s):f.mode==='cad'?cad(s):f.mode==='order'?order(s):f.mode==='cell'?cellDeeper(s):tour(f);
 return [...new Set(list)]
}
