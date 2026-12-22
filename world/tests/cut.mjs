// The real path run over the real block has to leave the part in the drawing.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeStock,makeRun,blank} from '../src/sim/carve.js';
import {part} from '../src/sim/facts.js';
const ops=JSON.parse(readFileSync(new URL('../assets/path.json',import.meta.url))),S=makeStock(.4),run=makeRun(ops);
const all=4*blank.x*blank.y*(blank.top-blank.bottom);
for(const m of run.moves)if(m.cut)S.sweep(ops[m.op].tool,m.a[0],m.a[1],m.b[0],m.b[1],m.b[2],m.run||0);
let left=0,seat=0,bore=0,n=0;
for(let j=0;j<S.ny;j++)for(let i=0;i<S.nx;i++){const h=S.cell[(j*S.nx+i)*4],x=i*.4-blank.x,y=j*.4-blank.y,r=Math.hypot(x,y);left+=Math.max(0,h)*.16;if(r<24){n++;if(h<22)seat++;if(h<15)bore++}}
const wide=a=>2*Math.sqrt(a*.16/Math.PI);
console.log('left above the base',(left/1000).toFixed(1),'cm³; drawing',part.cm3);
assert.ok(Math.abs(left/1000-part.cm3)/part.cm3<.02,'the volume left is within 2% of the drawing');
console.log('seat',wide(seat).toFixed(2),'mm across, shoulder hole',wide(bore).toFixed(2));
assert.ok(Math.abs(wide(seat)-42)<.7,'the seat takes a 42 mm bearing');
assert.ok(wide(bore)<wide(seat)-1,'the bearing has a shoulder to stop on');
assert.equal(S.height(0,0)<0,true,'the bore goes right through');
assert.ok(Math.abs(S.removed-(all-0-[...Array(S.nx*S.ny).keys()].reduce((a,k)=>a+(S.cell[k*4]-blank.bottom)*.16,0)))/all<.02,'what was counted as chips matches what is missing');
// The estimate for a real first part is 13 minutes of cutting. The path drawn here has to be
// shorter: it takes the groove in one pass, not eight, skips repeat finishing passes, and stops before the part is turned over.
assert.ok(run.total/60>5&&run.total/60<13,'the path is shorter than the full 13 minutes of cutting: '+(run.total/60).toFixed(1)+' min');
console.log('Cut: '+(S.removed/1000).toFixed(0)+' cm³ of chips in '+(run.total/60).toFixed(1)+' minutes, one side, each surface once.');
