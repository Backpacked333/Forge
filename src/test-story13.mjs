import assert from 'node:assert/strict';
import {beats,acts,truth,timeline13,minuteAt} from './story13.js';
import {bays,tiles} from './dispatch.js';
const {sim:s,q,wall,usd,clock}=truth(),by=Object.fromEntries(beats.map(b=>[b.key,b]));
const says=(k,...v)=>{for(const x of v)assert.ok([by[k].text,by[k].how,...by[k].facts.flat()].join(' ').includes(String(x)),k+' should say '+x)};
const g=q.report,mm=n=>(n/1000).toFixed(3),[cut,probe]=q.original.tasks,final=q.finalLot.tasks,fix=q.chosen.extra;
says('call',s.cfg.qty,s.cfg.qty/2,wall(s.cfg.deadline));
assert.ok(s.raw.end>s.cfg.deadline&&wall(s.raw.end).startsWith('01:'));
assert.equal(s.normal.preforms,30);says('stock','Thirty','18');assert.equal(18*30/60,9);
says('schedule',s.plans,wall(s.normal.end),usd(s.normal.cost),'eight lots');
assert.equal(s.cfg.deadline-s.normal.end,10);
says('route',tiles.length,bays.length);
says('outage',wall(s.outage.start),s.outage.station,cut.station,s.changes.length??s.changes,wall(s.wait.end).slice(0,5),wall(s.recovery.end));
assert.equal(probe.start-s.normal.lots[0].tasks[1].start,15);
assert.equal(q.original.tasks[2].start,s.normal.lots[0].tasks[2].start);
says('cut',wall(cut.end));says('wash',cut.station,q.gauge);assert.equal(probe.start-cut.end,4);
says('ruler',mm(g.initialMaster));says('scan',mm(g.before.avg));assert.equal(g.before.pass.filter(Boolean).length,0);
assert.ok(g.before.high-g.before.low<=4);assert.equal(97000-g.before.avg,60);
says('decide',mm(g.lastMaster),g.radial+' µm');assert.equal(g.action,'recut');
says('recut',q.repair+', '+wall(fix[0].start),q.options.find(o=>o.mill==='C2').plan.onTime+' of 48',mm(g.radial));
assert.equal(q.options.filter(o=>o.plan.onTime===48).length,1);
assert.equal(q.options.length,4);
says('retest',mm(g.after.avg));assert.ok(g.approved);
const f=s.fits[0];says('fit',f.gap,f.shim,f.clearance,s.fits.filter(x=>x.fail).length+' of the 48');assert.equal(new Set(s.fits.map(x=>x.shim)).size,5);
says('assembly',final[3].station+', '+wall(final[3].start));says('test',wall(final[4].end));
says('ship',wall(q.result.end),q.result.onTime+' of 48',usd(q.result.cost));
// The factory clock never runs backward, and each act has something in it.
const line=timeline13();let last=-1;
for(const b of line)for(const u of [0,.5,1]){const m=minuteAt(line,b.n,u);if(m!==null){assert.ok(m>=last,b.key+' clock');last=m}}
assert.ok(last<=480);
acts.forEach((_,i)=>assert.ok(beats.filter(b=>b.act===i).length>=3));
for(let i=1;i<beats.length;i++)assert.ok(beats[i].act>=beats[i-1].act);
assert.equal(new Set(beats.map(b=>b.key)).size,beats.length);
for(const b of beats){assert.equal(b.facts.length,3);assert.ok(b.text.length<330&&b.how.length<360,b.key+' '+b.text.length+' '+b.how.length)}
// Grip, cut and scan must show the time that lot is really in that machine.
for(const [k,shot] of [['grip','cut'],['cut','cut'],['ruler','master'],['scan','scan']])assert.ok(by[k].minute>=Math.floor(clock(q,shot,0))&&by[k].minute<=clock(q,shot,1),k);
console.log(beats.length+' story beats agree with the simulation, '+Math.round(line.at(-1).end/6)/10+' min silent');
