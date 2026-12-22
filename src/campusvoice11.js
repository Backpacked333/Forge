import {bays} from './dispatch.js';

// Speak the constraint behind the current shot. These are separate takes so
// changing a design, disrupting a line, or seeking can replace the whole cue.
export const campusScripts = {
  campus_home: "One missing part could cost a robotics team a weekend. How soon can Forge get it there?",
  campus_left: "The cable exits on the left. The team needs until noon to test that route. Which cuts could we safely make this morning?",
  campus_front: "Look at the front edge. Moving the cable exit here changes where we can clamp this part. Could work begin before the team decides?",
  campus_common: "Overlay the drawings. The bore and mounting holes line up. Preparing those first buys a hundred minutes. The team can decide at one instead of eleven twenty.",
  campus_wait: "Waiting leaves two hundred and eighty minutes of work after approval. A noon decision would miss pickup. Try preparing the shared body.",
  campus_offset: "Imagine the cutter pushing sideways. That load needs a solid path into the fixture. Moving the jaw off center preserves that path for either design.",
  campus_unsafe: "The front notch takes away the very surface the jaw needs. Block the cut. Move the jaw onto solid material.",
  campus_center: "This clamp works with a left exit. Choose a front exit and the jaw would close on empty space.",
  campus_mill: "Watch the table tip toward the cutter. The bore still serves both designs. The moment the tool opens the cable channel, this blank belongs to one revision.",
  campus_parallel: "Start the cover too late and the finished body waits. Start too early and shelves fill with parts nobody can assemble yet.",
  campus_measure: "The probe finds the reference face first. Now each hole has an address on that face. A hole could have exactly the right diameter and still miss the bolt.",
  campus_bad: "The locating pin slides right in. But somebody cut both exits. We also need to check for metal on the opposite side.",
  campus_good: "The unused wall is intact. This one passes.",
  campus_assemble: "Watch the cable opening as the cover seats. Once the screws are tight, that interface disappears. This is why we check before closing the assembly.",
  campus_explode: "Separate the layers. The adapter locates the motor, the cover protects the cable, and four screws hold the stack together.",
  campus_dispatch: "Imagine a repair five years later. The latest drawing shows the wrong cable exit. This serial number retrieves the revision inside the box.",
  campus_learn: "The part measures correctly until the jaws open. Try a different support on six spare blanks. Check them after release before proposing a change.",
  campus_plate: "Follow the plate underneath the print. After removing the part, return a clean, checked plate to the queue. That loop determines how long these printers run unattended.",
  campus_fixed: "Four plates are loaded and eight more are waiting. After twelve starts, a perfectly good printer has nowhere to put the next part.",
  campus_network: "A supplier cancels a month of production. Detroit, Austin and Phoenix can split the work. Each needs the right approvals, a free production window and a route to the customer. Try taking Austin offline.",
  campus_two: "Without Austin, Detroit and Phoenix can cover a thousand units together. Try raising demand.",
  campus_short: "Some units have no qualified route. Offer a later date, find another approved site, or agree on a smaller first shipment.",
  campus_floor: "A free machine only helps when the part can get there and back.",
  campus_tiles: "Two pallets can share a crossing, provided they arrive at different times.",
  campus_rail: "The gripper only needs to recognize one shape, the carrier beneath each part.",
  campus_robot: "A two handed robot can use a packing bench originally built for people.",
  campus_campus: "Copy the hall nine times. Can inspection and shipping still keep up?",
  campus_flow: "Start at assembly and work backwards. Whichever component arrives last sets the earliest possible start.",
  campus_manifold: "Trace the channels through the manifold. Printing forms the passages. Machining gives the seals a flat surface.",
  campus_sheet: "The sheet and inserts travel separately. Their first appointment together is the assembly bench.",
  campus_block: "One tile is blocked. Watch the load change lanes. Every new crossing needs a fresh reservation.",
  campus_reroute: "A machine is down. The replacement needs compatible tooling and a clear route for its next pallet.",
  campus_idle: "The original machine is unavailable. Compare waiting for it with handing the work to another qualified station.",
  campus_stock: "Match the blank to its material record before sending it to the mill.",
  campus_cnc: "The table tilts to expose another face without losing the original grip.",
  campus_laser: "The laser follows a flat outline. The edge still needs finishing.",
  campus_metal: "Each sweep lays down powder. The laser fuses only the current cross section.",
  campus_polymer: "These beds can print several covers in parallel.",
  campus_finish: "A burr under the probe could make a good part look oversized.",
  campus_inspect: "Check the fit before assembly.",
  campus_assembly: "Check the complete kit before joining the parts.",
  campus_ship: "Verify the carton and build record.",
  campus_service: "A robot can use the existing controls on an older machine.",
  campus_qa: "The robot checks the record. The calibrated probe measures the part.",
  campus_submit: "A supplier just dropped out. Pick a quantity. We have sixteen hours to deliver assembled robot wrists.",
  campus_mesh: "This check measures shape. The sample drawing adds fit requirements.",
  campus_analyze: "The bore locates the motor. Forty microns separate its smallest and largest acceptable diameters. Preserve that fit while adding a cable exit.",
  campus_bases: "These flanges already fit. Cutting just the cable notch saves thirty five minutes per tray.",
  campus_raw: "Raw blanks need the complete profile, bore and bolt pattern. Check the new finish time.",
  campus_rejected: "The bore is already too large. Cutting only widens it. Quarantine this stock and reserve fresh blanks.",
  campus_delay: "A machine booking before the blanks arrive is useless. Check the new finish time.",
  campus_program: "Each tray needs inspected flanges, printed covers and motor kits. Booking assembly against the last arrival leaves the bench available for other customers.",
  campus_before: "These nine halls already have customers. Inject the rush order.",
  campus_rush: "Keep active jobs in place. Split the new order into trays of twelve. Find openings for each complete route.",
  campus_queue: "Every prior booking stays put. The rush order takes the gaps. Compare the finish time with the adaptive plan.",
  campus_offline: "Losing a hall forces the other eight to bid again for each complete tray.",
  campus_reserve: "Book the whole route through assembly.",
  campus_adapt: "Twelve flanges already fit. Cut the new cable exits and preserve the motor seats.",
  campus_billet: "These blanks need the bore, four mounting holes and a cable exit.",
  campus_move: "The pallet has a reservation at inspection before it leaves the mill.",
  campus_moved: "This customer had a flexible booking. Moving it opens a slot for rush work.",
  campus_incoming: "These blanks came from a supplier. Each tray needs the full machining cycle.",
  campus_future: "The first shipment tells us how quickly production started. The last tells us whether we kept the promise.",
  campus_early: "The last carton clears before pickup. The time that remains is the margin for an unexpected delay.",
  campus_late: "The last tray misses pickup. Offer a partial shipment or book another truck.",
};

const plantViews = ['floor','tiles','rail','robot','campus'];
const shotLabels = {
  'Reserve a cell':'reserve', 'Adapt a preform':'adapt', 'Mill the flange':'billet',
  'Change stations':'move', 'Check the bore':'inspect', 'Print the covers':'polymer',
  'Join three streams':'assembly', 'Route to packing':'tiles', 'Release twelve':'ship',
  'Make room':'moved', 'Use incoming stock':'incoming', 'Hold the pallet':''
};
function tourCue(k,s,p) {
  switch(k) {
    case 'home':return 'home';
    case 'order':return s.rev==='A'?'left':'front';
    case 'plan':return s.common===false?'wait':'common';
    case 'setup':return s.safe===false?(s.rev==='A'?'center':'unsafe'):'offset';
    case 'mill':return 'mill';
    case 'print':return 'parallel';
    case 'measure':return 'measure';
    case 'gate':return s.bad===false?'good':'bad';
    case 'assembly':return s.explode?'explode':'assemble';
    case 'ship':return 'dispatch';
    case 'learn':return 'learn';
    case 'upgrade':return s.recycle===false?'fixed':'plate';
    // The five close-ups in the plant chapter use the camera cut points.
    case 'plant':return plantViews[p<.22?0:p<.42?1:p<.61?2:p<.804?3:4];
    // Limits in app.js, summed after the work is reassigned.
    case 'network':return s.volume>(s.outage?1000:1350)?'short':s.outage?'two':'network';
  }
}
function exploreCue(s) {
  const k=s.lens;
  if(k==='robot')return s.focus?.kind==='inspect'?'qa':s.focus?.kind==='stock'?'service':'robot';
  if(k==='aisle')return ['robot','rail','finish'][s.lane]||'floor';
  if(k==='flow')return ['flow','manifold','sheet'][s.product]||'flow';
  if(k==='floor'){
    if(s.done)return 'ship';
    if(s.issue==='machine')return s.optimized?'reroute':'idle';
    if(s.issue==='tile')return 'block';
  }
  if(k==='tiles'&&s.issue==='tile'&&s.leg===s.highlight)return 'block';
  return k;
}
function productionCue(s,p) {
  switch(s.mode){
    case 'analyze':case 'program':case 'mesh':case 'submit':return s.mode;
    case 'stock':
      if(s.rejected)return 'rejected';
      if(s.delay>0&&s.plan?.material?.buy>0)return 'delay';
      return s.useBases?'bases':'raw';
    case 'dispatch':return s.plan?.end<=960?'early':'late';
    case 'production':break;
    default:return '';
  }
  // The camera can visit another customer's reassigned work. Prefer that
  // reservation over any summary of the campus that's still on screen.
  if(s.shot&&Object.hasOwn(shotLabels,s.shot.headline))return shotLabels[s.shot.headline];
  if(s.tracking&&s.leg)return s.leg.branch==='Body'?'move':'tiles';
  if(s.selected>=0){
    const op=s.sample?.[s.selected];
    const kind=bays[s.selected % bays.length]?.kind;
    if(kind==='cnc'&&op?.hero)return op.source==='base'?'adapt':'billet';
    if(kind==='stock'&&op?.hero)return 'flow';
    return kind;
  }
  if(s.tracking)return '';
  if(s.focus>=0)return 'floor';
  if(!s.released)return 'before';
  if(p>=1)return s.plan?.end<=960?'early':'late';
  if(s.compare)return 'queue';
  if(s.offline>=0)return 'offline';
  if(p>.61)return 'future';
  // Prevent a wide establishing shot between guided visits from restarting
  // the introduction. On free playback the entire campus stays in view.
  if(s.auto&&s.score&&s.minute>=s.score.first)return '';
  return 'rush';
}
export function campusCue(f){
  const {mode,job={},state={},progress=0}=f;
  const line=mode==='explore'?exploreCue(job):
    mode==='production'?productionCue(job,progress):
    mode==='network'||mode==='tour'?tourCue(mode==='network'?'network':f.chapter||state.chapter,state,progress):'';
  return line&&Object.hasOwn(campusScripts,'campus_'+line)?'campus_'+line:'';
}
