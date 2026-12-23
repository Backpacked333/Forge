import assert from 'node:assert/strict';
import {steps,parts,timeline16,shotAt,minuteAt,truth16,walkScripts,clockText,leftText} from './walk16.js';
import {recordings} from './voice-map12.js';
import {scripts} from './guide11.js';
import {bays,tiles,makeSchedule,divide,siteLimit} from './dispatch.js';
import {buildSurge} from './surge.js';
import {simulate,defaults,clockAt} from './cell14.js';
import {wall} from './solver7.js';
import {options,compare,seats,tries} from './vision15.js';
import {places,share} from './near16.js';

// Every number a step shows has to come out of the simulation, and the words
// beside it have to agree. Steps read their figures from here.
const T=truth16(out=>divide(1000,out).qty),{sim:s,q}=T,g=q.report,by=Object.fromEntries(steps.map(b=>[b.key,b])),mm=n=>(n/1000).toFixed(3);
const all=b=>[b.title,b.text,b.how,b.hard,b.so,...(b.facts?.(T)||[]).map(x=>x.join(' '))].join(' ');
const says=(k,...v)=>{for(const x of v)assert.ok(all(by[k]).includes(String(x)),k+' should say '+x)};
const tells=(k,...v)=>{for(const x of v)assert.ok(walkScripts[by[k].voice].includes(String(x)),k+' narration should say '+x)};
const pick=(k,o,live)=>by[k].choice.show(o,T,live),shown=(k,o,live,...v)=>{const r=pick(k,o,live),t=[r.say,...r.facts.flat()].join(' ');for(const x of v)assert.ok(t.includes(String(x)),k+'/'+o+' should show '+x+': '+t);return r};
const [cut,probe]=q.original.tasks,final=q.finalLot.tasks,fix=q.chosen.extra;

// The order, from the promise to the truck.
says('stuck','24','two gearboxes',s.cfg.qty,wall(s.cfg.deadline));assert.equal(s.cfg.qty,48);tells('stuck','24','48','ten tonight');
assert.equal(s.normal.preforms,30);assert.equal(30*18/60,9);
const gears=s.normal.lots.map(l=>l.kitReady),delivery=Math.max(...gears);
says('gap',6*gears.filter(t=>!t).length+' sets are here',6*gears.filter(Boolean).length+' arrive at '+wall(delivery));
assert.ok(s.normal.lots.every(l=>l.tasks.find(t=>t.kind==='assemble').start>=l.kitReady));
says('stock','Thirty','9 minutes','27','18');tells('stock','27 minutes','Thirty','18');
assert.ok(s.raw.end>s.cfg.deadline);shown('stock','solid',null,wall(s.raw.end),'late','27 min');shown('stock','shelf',null,wall(s.normal.end),'10 min early','nine hours');
says('schedule',s.plans,wall(s.normal.end),'10 min');tells('schedule','240','Ten machines','eight lots','nine fifty');
says('route',tiles.length,bays.length,bays.length/2);
says('outage',wall(s.outage.start),s.outage.station,cut.station,wall(s.wait.end),wall(s.recovery.end));tells('outage','18:27','C4','C2','nine fifty');
assert.equal(s.changes.length,2);says('outage','Two bookings','Bookings changed 2');
// Other customers hold fixed slots in every plan, so moving this lot leaves them alone.
assert.ok(s.normal.busy.length>5);assert.deepEqual(s.normal.busy,s.recovery.busy);
for(const k of ['wait',...s.choices]){const r=shown('outage',k,null,wall(s[k].end),s[k].onTime+' of 48');assert.equal(r.tone==='good',s[k].onTime===48)}
says('grip',cut.station,q.physical);says('cut',wall(cut.end));says('wash',cut.station,q.gauge,probe.start-cut.end+' min');

// Measure, decide, cut again, measure again.
says('ruler',mm(g.initialMaster));assert.equal(g.initialMaster-100000,1);
says('scan',mm(g.before.avg),'0 of 8','60 microns');assert.equal(97000-g.before.avg,60);assert.ok(g.before.high-g.before.low<=4);assert.equal(g.before.pass.length,8);
says('decide',mm(g.lastMaster),g.radial+' µm');assert.equal(g.action,'recut');
shown('decide','small',null,mm(g.before.avg));
const large=T.faults.large.report,drift=T.faults.drift.report;
shown('decide','large',null,mm(large.before.avg),mm(large.lastMaster));assert.ok(large.before.avg>97020&&large.action!=='recut');
shown('decide','drift',null,mm(drift.before.avg),mm(drift.lastMaster));assert.ok(drift.lastMaster<99996,'the ring reads small');
says('recut',q.repair,wall(fix[0].start),mm(g.radial),'48 of 48');assert.equal(q.options.length,4);assert.equal(q.options.filter(o=>o.plan.onTime===48).length,1);
for(const o of q.options){const r=shown('recut',o.mill,null,o.queue+' min',o.plan.onTime+' of 48');assert.equal(r.tone==='good',o.mill===q.repair)}
says('retest',mm(g.after.avg),'8 of 8');assert.ok(g.approved);tells('retest','97.001','16');

// Build, test and ship.
const f=s.fits[0];says('fit',f.gap,f.shim,f.clearance,s.fits.filter(x=>x.fail).length+' of these 48');assert.equal(new Set(s.fits.map(x=>x.shim)).size,5);
for(const [k,tone] of [['150','good'],['200','warn'],['250','warn']]){const r=shown('fit',k,null,f.gap-k+' µm');assert.equal(r.tone,tone)}
assert.equal(f.gap,190);says('test',wall(final[4].end));says('ship',wall(q.result.end),q.result.onTime+' of 48');assert.equal(q.result.end,470);
for(const [k,t] of [['grip',cut],['cut',cut],['ruler',probe],['scan',probe],['recut',fix[0]]])assert.ok(by[k].minute>=t.start-1&&by[k].minute<=t.end,k+' is shown while its machine is running');

// The hall: a broken tile and a stopped machine.
const hall=o=>{const get=optimize=>makeSchedule({product:0,lots:1,optimize,...o}),active=get(true),wait=o.issue==='machine'?get(false):active,was=active.closed&&active.reference.primary[0].ops.find(x=>x.b===active.closed);return {plan:active,active,wait,match:was&&active.primary[0].ops.find(x=>x.b.kind===was.b.kind)}};
const tile=hall({issue:'tile'}),shut=hall({issue:'machine'}),clear=hall({issue:'none'});
shown('route','tile',tile,'Tiles out 1');shown('route','none',clear,'Tiles out 0');assert.ok(tile.plan.broken);
const before=p=>JSON.stringify(p.jobs.slice(0,27).map(j=>j.ops.map(o=>[o.b.id,o.start,o.end])));assert.equal(before(clear.plan),before(tile.plan));assert.equal(before(clear.plan),before(shut.plan));
assert.notEqual(JSON.stringify(clear.plan.jobs.slice(27).map(j=>j.ops.map(o=>o.start))),JSON.stringify(tile.plan.jobs.slice(27).map(j=>j.ops.map(o=>o.start))));says('route','plans the later jobs again','already booked keep their slots');
assert.ok(tile.plan.span>=tile.plan.reference.span&&tile.plan.span-tile.plan.reference.span<12);
shown('factory','machine',shut,shut.plan.closed.id,shut.match.b.id);assert.notEqual(shut.plan.closed.id,shut.match.b.id);assert.ok(shut.wait.span>shut.active.span);
shown('factory','none',clear,bays.length);

// One cell, three sites, nine halls and a hundred imagined ones.
const night=(over={})=>simulate({...defaults,qty:60,...over}),calm=night(),loose=night({control:false});assert.ok(loose.scrap+loose.lost>calm.scrap+calm.lost,'without correction the cell loses metal');
shown('cell','control',{ready:clockAt(loose.finish),before:clockAt(calm.finish),scrap:loose.scrap+loose.lost},clockAt(loose.finish),'metal is lost');
const cutting=calm.tasks.find(k=>k.start>180).start+1,broken=night({stops:[{mill:0,at:cutting}]}),told=broken.events.find(e=>e.kind==='stop');
assert.ok(told.why.includes('waits for a person at 08:30')&&broken.finish>calm.finish);shown('cell','stop',{ready:clockAt(broken.finish),before:clockAt(calm.finish),scrap:broken.lost},'08:30','later');
assert.ok(night({change:{at:cutting,delta:.5}}).events.some(e=>e.title.includes('engineer on call')));shown('cell','design.0.5',{ready:'',before:'',scrap:0},'engineer on call');
assert.deepEqual(divide(1000,false),{qty:[400,350,250],missing:0});assert.equal(divide(1000,true).missing,0);assert.equal(divide(1000,true).qty[1],0);
says('network','400','350','250','a thousand');shown('network','off',null,'500','Dark','1,000');
assert.ok(2*siteLimit>=1000&&divide(1000,false).qty.every(n=>n<siteLimit),'any one site can go dark, and each has room to spare');
const surge=buildSurge({qty:2400});assert.equal(surge.lots.length,200);assert.equal(surge.lots.reduce((a,l)=>a+l.qty,0),2400);assert.equal(new Set(surge.lots.map(l=>l.hall)).size,9);
says('campus','2,400',bays.length*9,'200 batches of 12');assert.ok(surge.lots.every(l=>l.qty===12));
shown('campus','go',surge,'10 h 39 min','18 h 29 min','4 h 22 min');assert.deepEqual([surge.end,surge.baselineEnd,surge.maxDelay],[639,1109,262]);
// Work that has started keeps its slot in both plans. Work that is still waiting may move.
const going=e=>e.filter(x=>x.start<0).map(x=>[x.start,x.end,x.n].join()).sort().join('|');assert.equal(going(surge.events),going(surge.staticEvents));assert.ok(surge.committed>0&&surge.moved>0);
tells('campus','162','already have customers');
assert.equal(places.length,100);assert.equal(share.length,100);assert.ok(share.every((x,i)=>x>0&&x<100&&(!i||x>=share[i-1])),'more halls reach more people');says('beyond','100',Math.round(share[99])+'%');
for(const [k] of by.beyond.choice.list(T))shown('beyond',k,null,Math.round(share[k-1])+'%');

// The business steps use the Vision page's own words and sums.
assert.equal(tries(21),3);says('faster','3','21 days');shown('faster','7',null,tries(7));shown('faster','1',null,tries(1),'five times');assert.equal(tries(1)/tries(21),5);assert.ok(tries(7)/tries(21)>2);
for(const o of options)says({software:'software',cell:'cell',factory:'factory'}[o.key],o.first.who,o.later.who);
assert.ok(by.pick.table.rows.every(r=>compare.includes(r)&&r.length===4));assert.equal(by.seats.seats.length,seats.length);

// Every step reads well, leads somewhere and has a voice.
const key=new Set(steps.map(b=>b.key));assert.equal(key.size,steps.length);
steps.forEach((b,i)=>{
 assert.ok(i<1||b.part>=steps[i-1].part,b.key+' is out of order');
 assert.ok(b.text.length<230&&b.title.length<62&&b.how.length<360&&b.hard.length<170,b.key+' is too long');
 assert.ok(b.how&&b.hard&&b.try&&b.open&&b.shots.length,b.key+' is missing something');
 assert.ok(b.so||i===steps.length-1,b.key+' does not lead on');
 for(const [k] of b.jump||[])assert.ok(key.has(k));
 for(const [mode,,from=0,to=1] of b.shots){assert.ok(['explore','order','tour','cell','production','network'].includes(mode));assert.ok(from<to&&to<=1)}
 assert.ok(recordings[b.voice]&&scripts[b.voice],b.key+' has no recording');
 if(b.choice){const o=b.choice.list(T).map(x=>x[0]);assert.equal(new Set(o).size,o.length)}
 assert.ok(!/—|\bundefined\b|\bNaN\b/.test(all(b)),b.key)
});
parts.forEach((_,i)=>assert.ok(steps.filter(b=>b.part===i).length>=3));
for(const k of Object.keys(walkScripts))assert.ok(steps.some(b=>b.voice===k),k+' is never heard');

// The clock never runs backward, and the recording always fits inside its step.
const line=timeline16(recordings);let last=-1;
for(const b of line){
 assert.ok(b.duration>recordings[b.voice][1],b.key);
 for(const u of [0,.25,.5,.75,1]){const m=minuteAt(line,b.n,u);if(m!==null){assert.ok(m>=last,b.key+' clock');last=m}const {i,u:p}=shotAt(b,u);assert.ok(i<b.shots.length&&p>=0&&p<=1)}
}
assert.equal(last,470);assert.equal(clockText(last),'21:50');assert.equal(leftText(last),'10 min to the truck');
console.log(steps.length+' steps agree with the simulation, '+Math.round(line.at(-1).end/6)/10+' min with sound, '+Math.round(timeline16().at(-1).end/6)/10+' min without');
