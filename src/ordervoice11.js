// FORGE • narrated RX-5 case. Each recording is tied to a physical shot
// or a discrete outcome. Only fixed, approved scripts are in this manifest.
export const orderScripts={
 o_intro:"Sixty microns. That's how far this bore is from its target. Six gearboxes are waiting on the answer to one question. Is the part wrong, or is the gauge lying?",
 o_larger:"The opening is already too large. Watch what happens to the part, the other five units in its tray, and the truck waiting at the dock.",
 o_good:"What would it take to trust this part? Follow the red tip as it builds the evidence to release a gearbox.",
 o_order:"A supplier just cancelled. Each robot needs two drives. The pickup time is fixed. Everything inside this factory can move.",
 o_design:"Follow the silver housing at the bottom. It keeps the outer gear fixed. If the seat doesn't fit, even a perfect set of gears is useless.",
 o_stock:"The catalog housing is nearly right. We can open the seat by half a millimeter on each side, then machine three locating holes. Every blank saves eighteen minutes on a mill.",
 o_noStock:"Take those blanks out of stock and every housing needs a roughing pass. The drawing hasn't changed. The amount of work competing for the same four mills has.",
 o_floor:"Read the floor from back to front. Mills feed two inspection stations. A laser cuts shims, then two benches assemble the drives. Every finished unit must pass through the single load tester on the right.",
 o_outage:"The spindle alarm locks out the mill. The cut hasn't started, so there's still time to move the tray.",
 o_recover:"An idle spindle isn't enough. The entire cut has to fit before the next reservation, with a path to inspection afterward.",
 o_wait:"Keeping the original mill sends the delay downstream. The new finish time includes the wait for each station that has to move.",
 o_cut:"The jaws grip the back of the housing. That leaves the cutter a clear path around the entire bore, and keeps the locating holes in the same setup.",
 o_cut2:"Watch the tool exchange. After the three blind holes, a spindle probe checks the seat. The part is still clamped, so this reading alone can't clear it.",
 o_unload:"Watch the fingers close before the chuck releases. The pallet carries the serial number and the record of this cut.",
 o_clean:"One chip under a support can tilt the entire part. Liquid flushes the face. An air knife clears the recesses.",
 o_deliver:"Three pads support the housing. The gripper moves away, leaving the bore open for inspection.",
 o_master:"First, a known ring. Four touches check the probe against a diameter of exactly one hundred millimeters.",
 o_align:"Three points define the top face. Now the probe has a depth reference.",
 o_scan:"Follow the ruby tip. At each depth we take eight touches. An opposing pair gives the distance between ball centers. Add the four millimeter tip diameter to get the bore size.",
 o_deep:"Now we're eighteen millimeters deeper. A bore can be wide at its mouth and tight at the bottom.",
 o_cross:"Back to the reference ring. If the gauge has drifted, the readings we just took are suspect.",
 o_decide:"The reference is good. All eight diameters are low. A circular pass takes thirty microns off each side. That opens the diameter by sixty.",
 o_drift:"The master ring didn't shrink. The gauge is reading low. Cancel the measurements, take the station out of service, and leave the housing untouched.",
 o_reject:"Cutting again would make the opening even wider. Quarantine this serial number, reserve a new billet, and keep the rest of the tray together.",
 o_pass:"Every pair clears the release margin and the second reference check agrees. The tray can move straight to fitting without another cut.",
 o_route:"The short trip back to the original mill can cost more time than crossing the hall. Look at the wait, then compare the final pickup times.",
 o_queued:"This choice puts the repair behind another reservation. The schedule now has to find room for a new inspection, assembly, and the load test.",
 o_stockRoute:"The replacement starts at the stock rack. Each option includes a complete machining cycle and a second inspection before the tray can move.",
 o_back:"Only the failed housing comes back to machining. Its five companions stay in the buffer. Their assembly reservation depends on this repair.",
 o_isolate:"The reject tray keeps this body out of circulation. The replacement gets a new, linked serial number.",
 o_remake:"Start again with solid stock. After roughing, the new body needs the same finished seat and locating holes. Keeping the original record lets us trace both parts back to the same order.",
 o_locate:"Moving the part changes its reference frame. The spindle probe finds the face, then touches opposite walls to recover the center.",
 o_recut:"Look at the cutting edge. The amber layer is magnified fifty times. One controlled pass removes that thin skin without touching the locating holes.",
 o_verify:"The spindle probe comes back in. A bad reading can stop the job here. A good one still needs independent confirmation.",
 o_spring:"When the jaws open, a thin wall can relax. Try changing the shift. One axis grows while the other shrinks.",
 o_springFail:"See how the opening stretches? The average hasn't moved. A test that checks only the average would let this housing through.",
 o_springGood:"At this setting every predicted diameter is inside the release margin. We still have to prove it at the gauge.",
 o_wash2:"The pallet leaves the mill again. Its original readings stay with it.",
 o_clean2:"A fresh cut means fresh chips. Clean the seat before it goes back on the pads.",
 o_seat2:"Same nest, same drawing, same inspection limits.",
 o_master2:"Verify the master again. The repeat must stand on its own.",
 o_reset:"After cleaning and requalification, the probe must prove it can read the reference again.",
 o_datum2:"Rebuild the plane from the actual seating position.",
 o_scan2:"The open circles are the first readings. The solid points are the repeat. Watch each pair land against the green band, first at the mouth and then deeper inside.",
 o_scanNew:"The open circles belong to the rejected body. The solid points show the new housing measured at the same eight positions.",
 o_scanGauge:"We haven't removed any metal. Compare the open circles with the repeat readings, now that the gauge has a valid reference.",
 o_verdict:"Every pair now clears the release margin. The inspection record unlocks the tray, and the next operation can begin.",
 o_fail:"The repeat still fails. The approved route allows one correction. There is no automatic second cut.",
 o_mean:"The mean looks fine. Follow the amber line. A single pair outside the release margin is enough to stop assembly.",
 o_block:"The tray is locked for engineering review. Other trays can keep moving while both scans and the cutting record are investigated.",
 o_fit:"Measure the gap between the bearing and the cover. Then subtract the thickness of the shim.",
 o_fitMiss:"That leaves too little clearance. A thinner shim gives the bearing room to move.",
 o_fitLoose:"Too much clearance. A thicker shim takes up the excess space.",
 o_fitOK:"This combination leaves enough clearance for the bearing without excessive play.",
 o_shim:"Cut the selected ring from foil and match it to this exact bearing stack.",
 o_assembly:"Seat the carrier, insert the matched shim, then close the cover. Watch the center gear. Five turns at the input should produce one at the output.",
 o_bench:"Two encoders count the shafts independently. The brake adds load. We want two hundred and forty input pulses for forty eight at the output.",
 o_reverse:"Now reverse it. Both directions have to give the same five to one ratio before release.",
 o_ship:"The scanner matches six serial numbers to each case. What leaves the factory is a working drive, with its material history, inspection results, and load test tied to the same order.",
 o_late:"Only trays that cleared testing before cutoff can go on this truck. The delayed units keep their own release times. A missed pickup never changes the acceptance rules.",
 o_otherlate:"This tray makes the truck. Other trays still need a later pickup. The dispatch count includes only the drives released in time."
};

export function orderCue(f){
 const s=f.job;
 if(!s?.q)return '';
 const {p,q,shot:{key:k},serial,sim}=s;
 const r=q.report,d=r.action,fit=sim.fits[serial],tray=q.finalLot;
 const direct=s.focus&&({case:'d_bearing',gears:'d_gears',carrier:'d_carrier',lid:'d_lid',shim:'d_shim'})[s.focus];
 if(direct)return direct;
 if(s.camera==='macro'&&!s.playing&&['scan','scan2'].includes(k))return 'd_face';
 if(k==='hero')return d==='pass'?'o_good':d==='replace'?'o_larger':r.before.avg===96940?'o_intro':'d_high';
 if(k==='stock'&&!sim.normal.preforms)return 'o_noStock';
 if(k==='outage')return s.mode!=='wait'?'o_recover':s.auto?'o_outage':'o_wait';
 if(k==='cut'&&p>=.55)return 'o_cut2';
 if(k==='scan'&&p>=.595)return 'o_deep';
 if(k==='decide'||k==='routing'){
   if(d==='recut'&&s.pin!=='auto'&&serial===0&&s.policy==='recovery'&&sim.cfg.qty===48&&sim.cfg.deadline===480&&sim.cfg.bases===30&&!sim.cfg.late){
     const mills={C1:[0,470],C2:[50,515],C3:[24,489],C4:[88,553]};
     const check=mills[q.repair];
     if(check&&check[0]===q.chosen.attempts[0]?.wait&&check[1]===q.chosen.lot.end)return 'd_'+q.repair.toLowerCase()
   }
   if(k==='decide'&&d==='recut'&&r.radial!==30)return 'p_size';
   if(k==='decide')return ({recut:'o_decide',pass:'o_pass',replace:'o_reject',remeasure:'o_drift'})[d];
   return d==='replace'?'o_stockRoute':q.chosen.attempts[0]?.wait?'o_queued':q.repair===q.mill?'d_cut':'o_route'
 }
 if(k==='spring')return r.oval===0?'o_spring':r.approved?'o_springGood':'o_springFail';
 if(k==='master2'&&d==='remeasure')return 'o_reset';
 if(k==='scan2')return d==='remeasure'?'o_scanGauge':d==='replace'?'o_scanNew':'o_scan2';
 if(k==='verdict'&&!r.approved)return r.oval?'o_mean':'o_fail';
 if(k==='fit'){
    if(p<.3)return 'o_fit';
    if(p>=.65)return 'o_shim';
    const gap=fit.gap-s.trial;
    return gap<30?'o_fitMiss':gap>70?'o_fitLoose':'o_fitOK'
 }
 if(k==='bench'&&p>.565)return 'o_reverse';
 if(k==='ship'&&q.result.onTime<q.result.qty)return tray.end>q.result.deadline?'o_late':'o_otherlate';
 return orderScripts['o_'+k]?'o_'+k:''
}
