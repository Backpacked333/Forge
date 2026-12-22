// Spoken scripts for the single-part simulator. The resolver reads exactly
// the same in-memory work order as part-console.js. No filenames, geometry
// or dimensions from local uploads are passed to a voice service.
export const cadScripts = {
  cad_mount: "The opening narrows from forty two millimeters to thirty four. That ledge decides where the bearing stops.",
  cad_plate: "Fifteen holes, four diameters, one sheet. Watch how cut order keeps the plate in place.",
  cad_impeller: "Look between the impeller blades. Try stainless steel, then aluminum. Which process can reach those hidden surfaces?",
  cad_housing: "Same housing as the gearbox order. How does the plan change when we need just one?",
  cad_local: "Your model stays on this device. Follow one feature from the drawing to inspection.",

  cad_revision: "One work order ties material to geometry.",
  cad_step: "A stepped bore creates three checks. Both diameters matter, and so does the depth of the shoulder.",
  cad_bore: "Each highlighted circle needs its own reading, even when several holes share a diameter.",
  cad_groove: "The outer diameter can pass while the groove is too narrow. Check the space between the walls.",
  cad_plane: "Could this flat locate the part? Check where the supports touch and where the clamps need room.",
  cad_occlusion: "Here, a straight approach from above misses hidden surfaces. Try another angle before committing to a setup.",
  cad_unknown: "The mesh gives us overall dimensions. Without a clear reference surface, the fixture still needs review.",

  cad_hold: "The planner stops here. Resolve the issue on screen before reserving material or machine time.",
  cad_provisional: "Tool access is uncertain. This estimate includes an engineering review before the cutter can run.",
  cad_plan_cnc: "Start with a solid blank. The mill needs room for both the cutter and the jaws.",
  cad_plan_laser: "The thickness stays constant. A laser can cut this profile straight through the sheet.",
  cad_plan_metal: "Building in steel brings hidden surfaces within reach. Removing supports adds time after the print.",
  cad_plan_polymer: "The nylon powder supports each new layer. The next question is how trapped powder gets out.",

  cad_blank: "This rack blank leaves extra metal for machining. Reserving it now keeps another job from claiming it.",
  cad_sheet: "A leftover sheet fits. Thickness is critical because the beam can only change the outline.",
  cad_powder: "The powder allowance exceeds the finished mass. Reserve enough of this lot before the build starts.",
  cad_supply: "No local match. Delivery now sets the earliest time this job can enter the factory.",
  cad_delay: "The material is delayed. Watch the next available machine slot shift as the planner rebuilds the schedule.",

  cad_reserve: "Nine halls compete for one part. An early start can lose if the inspection queue keeps the part waiting.",
  cad_outage: "That hall is offline. The replacement route needs a machine, a free rail, and a new inspection slot.",

  cad_program_cnc: "Picture the jaws closing. Leave room for the cutter to reach the work and the probe to check it.",
  cad_program_laser: "Cut the inner shapes first. Leave the perimeter attached so the sheet holds every hole in position until the last cut.",
  cad_program_add: "Each slice comes from the shape on screen. A cavity that closes over during the build needs a way to drain.",

  cad_load: "The carrier links this material lot to the work order.",
  cad_make_cnc: "Follow the cutter as it changes direction. Each sweep clears another strip of stock. Then it leaves that pattern and follows the contours of the part.",
  cad_make_laser: "Watch the beam between cuts. It switches off to cross metal that needs to stay intact. When the last contour closes, the surrounding sheet can fall away.",
  cad_make_metal: "The bright trace shows the laser melting steel powder. As the layers rise, watch the machine build the interior while it can still reach it from above.",
  cad_make_polymer: "The beam joins nylon grains within each slice. Loose powder supports the next layer. We hide that powder here so you can see the shape emerge.",
  cad_move: "The rail and receiving station both have a booking for this part.",
  cad_finish: "Before inspection, the printed part needs powder removal and finishing.",

  cad_scan: "The highlighted span comes from the model. Every simulated reading must fall inside its own limits.",
  cad_ok: "All checks pass.",
  cad_trial: "Watch the reading against the upper limit.",
  cad_high: "Too high. Check the scanner against a known distance.",
  cad_drift: "The reference reads high too. Discard the scan, recalibrate the instrument, then verify those same two marks.",
  cad_stable: "The reference passes. Check the marks a second time before putting the part back under the beam.",
  cad_repeat: "Measure the same feature again. Keep the original limits.",
  cad_quarantine: "The second scan confirms the defect. Hold the lot for engineering review.",

  cad_pack: "The case carries the same job number as the file that started this run.",
  cad_ship: "Trace this shipment backwards. The job record connects the inspection result to the machine, the material lot, and the original geometry."
};

const examples = ['cad_mount','cad_plate','cad_impeller','cad_housing'];
export function cadCue(f){
  const s=f?.job, j=s?.job;
  if(!j)return '';
  const p=s.p??f.progress??0, method=j.method;
  const printed=method==='metal'||method==='polymer';
  switch(s.phase){
    case 'intake':
      // A change of material can turn a sheet profile into a nylon print.
      if(s.example===1&&method!=='laser')return 'cad_local';
      return examples[s.example]||'cad_local';
    case 'read': {
      if(p<.32)return 'cad_revision';
      // The automatic camera cycles features too quickly to read all of them.
      // Describe the governing one until the viewer explicitly picks another.
      const features=j.model?.evidence?.features||[];
      const kind=features[s.manual?s.feature:0]?.kind;
      return kind&&cadScripts['cad_'+kind]?'cad_'+kind:'cad_unknown';
    }
    case 'plan':
      if(j.hold)return 'cad_hold';
      if(j.routes?.[0]?.provisional)return 'cad_provisional';
      return 'cad_plan_'+method;
    case 'source':
      if(j.shortage)return 'cad_delay';
      if(!j.supply?.initial)return 'cad_supply';
      return printed?'cad_powder':method==='laser'?'cad_sheet':'cad_blank';
    case 'reserve':return j.offline>=0?'cad_outage':'cad_reserve';
    case 'program':return printed?'cad_program_add':'cad_program_'+method;
    case 'load':return 'cad_load';
    case 'make':return 'cad_make_'+method;
    case 'move':return printed?'cad_finish':'cad_move';
    case 'inspect': {
      const q=s.qc;
      if(!q)return '';
      if(q.held)return 'cad_quarantine';
      if(q.approved)return 'cad_ok';
      if(!s.fault||s.fault==='normal')return 'cad_scan';
      if(q.stage==='Repeat scan')return 'cad_repeat';
      if(q.log?.reference)return q.log.reference.pass?'cad_stable':'cad_drift';
      return q.gotFirst?'cad_high':'cad_trial';
    }
    case 'pack':return 'cad_pack';
    case 'ship':return 'cad_ship';
    default:return '';
  }
}
