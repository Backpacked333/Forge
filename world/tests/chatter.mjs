// The page plays a table. The table has to say what the time-step model says.
import assert from 'node:assert/strict';
import {mill,at,listen,rings,least,most} from '../src/sim/chatter.js';
for(const n of [8500,8900,9500,10500,11600,11900,12500,13500,14500,16000,17750]){const m=mill(n),t=at(n);assert.equal(m.loud,t.note>0,n+' turns a minute: the table and the model disagree')}
for(let n=least;n<=most;n+=50){const s=at(n);assert.ok(s.shake>=0&&Number.isFinite(s.note)&&Number.isFinite(s.wall))}
for(const from of [8300,9500,10500,12500,13500,14500]){const tries=listen(from),end=tries.at(-1);assert.equal(at(end).note,0,'listening from '+from+' ends quiet');assert.ok(tries.length<=5,'in a few tries');assert.ok(end>=least&&end<=most)}
assert.ok(Math.abs(rings(11800)-3)<.05,'three rings between teeth near 11,800');
console.log('Chatter: the table matches the model at 11 speeds, and listening always finds a quiet one.');
