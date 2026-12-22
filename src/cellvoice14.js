// What the guide says in the overnight cell, and when each line is true.
export const cellScripts={
 cell_order:"Place the order at five, and the parts are ready when you come in. That only works if the cell can handle a night without calling anyone.",
 cell_people:"People still do the thinking. An engineer designs the fixture, approves the program and signs off the first part. The night only repeats what has already worked.",
 cell_limit:"A tighter limit is slower for a reason. The last pass removes less metal, and the cell has to watch its cutters more closely.",
 cell_share:"One robot can serve several mills, because each cut takes far longer than the robot's round trip.",
 cell_night:"The building is empty now. The robot only has work when a mill finishes, so it spends most of the night waiting.",
 cell_trip:"Watch the order of moves. New block down, finished part out, new block in. The mill stands still for about thirty seconds.",
 cell_cut:"The block starts out bigger than the part. The cutter takes it down in layers until only your shape is left.",
 cell_gauge:"Every part stops here before it reaches the tray. The camera compares it with the drawing, and the reading stays with that part.",
 cell_drift:"The faint dots show what would have happened. Each cut wears the tool a little, so the size creeps. The cell sees the trend and moves the path first.",
 cell_off:"Now it only measures. The gauge still catches bad parts, but by then the metal and the time are gone.",
 cell_stop:"A cutter broke. The mill felt the load change and stopped itself. Until someone can clear it, the other mills take its share.",
 cell_recut:"The design changed in the middle of the run. This time the finished parts can be saved. One more cut brings them to the new size.",
 cell_remake:"The design changed, and this time the finished parts cannot follow it. You cannot put metal back. They stay as version A, and the count starts again.",
 cell_tool:"Cutters wear out at a rate the cell can predict. It swaps in a fresh one before the old one starts to cost parts.",
 cell_done:"That is the whole order, cut, measured and packed. A day shift could use the same mills. It would just leave them standing still all night."
};
// news is the last thing the viewer did to the night: stop, recut or remake.
export function cellCue({job:s}){
 if(!s?.scene||s.scene==='order')return 'cell_order';
 if(s.scene==='done')return 'cell_done';
 if(s.news)return 'cell_'+s.news;
 if(s.tab==='quality')return s.correcting===false?'cell_off':'cell_drift';
 return {robot:'cell_trip',mill:'cell_cut',gauge:'cell_gauge'}[s.view]||'cell_night'
}
export function cellDeeper(s){
 const o=s.run?.options,shared=!s.robotLimited;
 if(!o||s.scene==='done')return [];
 if(s.scene==='order')return ['cell_people',o.limit>0&&'cell_limit',shared&&'cell_share'].filter(Boolean);
 if(s.news||s.tab==='quality')return [];
 const changed=s.run.events.some(e=>e.kind==='tool'&&e.t<=s.t);
 return [changed&&s.view!=='gauge'&&'cell_tool',shared&&['cell','robot'].includes(s.view)&&'cell_share'].filter(Boolean)
}
