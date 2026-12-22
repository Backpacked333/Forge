// The argument has to hold together: each step starts from what the last one
// produced, and every number on the page follows from what the page shows.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {sources,tries,steps,lead,loop,into,minutesFor,costPerPart,shopCost,forgeCost,softwareCase,cellCase,factoryCase,options,cover,compare,requests,requestPrice,nights,night,nightAt,faultAt,clockAt,plants,allowed,proving,shift,week,when,buyers,phases,seats} from './vision15.js';
import {photo} from './vision-kit15.js';
import {visionScripts} from './visionvoice15.js';
const near=(a,b,e=.01)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),a+' is not close to '+b);
const roles=seats.map(s=>s.key);

// The loop: seven steps, in order, each fed by the one before it.
assert.deepEqual(loop.map(l=>l.key),['read','plan','hold','cut','check','correct','ship']);
loop.forEach((l,i)=>{
  assert.equal(into(i),i?loop[i-1].out:'A design file and a quantity');
  for(const k of ['title','text','out','today','hard'])assert.ok(l[k].length>8,l.key+' has no '+k);
  assert.ok(roles.includes(l.seat));assert.ok(visionScripts['v_loop_'+l.key]);
});
for(const r of roles)assert.ok(loop.some(l=>l.seat===r),r+' owns no step');

// The wait. Handing over one step helps a little. Handing over all of them is different in kind.
const base=lead(),all=lead(steps.filter(s=>!s.fixed).map(s=>s.key));
near(base.days,14.85);assert.ok(base.waiting/base.days>.7);assert.equal(Math.round(all.days*24),31);
for(const s of steps.filter(s=>!s.fixed)){const one=lead([s.key]);assert.ok(one.days<base.days&&one.days>base.days*.7,s.key)}
assert.equal(tries(21),3);assert.equal(tries(1),15);
assert.ok(minutesFor(100)<60&&minutesFor(1)===240);

// Small orders are where the two shops differ. Large ones nearly meet.
const gap=n=>costPerPart(n,shopCost)/costPerPart(n,forgeCost);
assert.ok(gap(1)>4&&gap(10)>1.6&&gap(500)<1.3);
for(let n=1;n<500;n++)assert.ok(costPerPart(n+1,shopCost)<costPerPart(n,shopCost)&&costPerPart(n,forgeCost)<costPerPart(n,shopCost));

// The three businesses. Each responds to its own levers in the right direction.
const a=softwareCase();near(a.price,a.value*.2);near(a.revenue,a.price*100);assert.ok(softwareCase({hours:6}).price>a.price&&softwareCase({hours:2}).price<a.price);
assert.ok(cellCase({extra:100}).months<cellCase().months&&cellCase({extra:1}).months===Infinity);
const f=factoryCase();near(f.revenue,f.price*f.parts);near(factoryCase({running:f.even}).profit,0,1);assert.ok(factoryCase({running:.1}).profit<0&&f.profit>0);
assert.deepEqual(options.map(o=>o.key),['software','cell','factory']);
for(const o of options){
  assert.equal(cover[o.key].length,loop.length);assert.ok(visionScripts['v_'+o.key]);
  for(const w of ['first','later'])assert.ok(o[w].who&&o[w].why);
  for(const k of ['pitch','good','risk','proves','open','test','next'])assert.ok(o[k],o.key+' '+k);
  for(const b of o.build)assert.ok(roles.includes(b[2]))
}
const share=k=>cover[k].reduce((x,y)=>x+y,0);assert.ok(share('software')<share('cell')&&share('cell')<share('factory'));
for(const row of compare)assert.equal(row.length,4);
for(const r of requests)assert.ok(requestPrice(r)>0&&requestPrice(r,10)>requestPrice(r));

// The night photo runs on the live cell's simulator. A stopped mill costs time and no parts.
for(const who of ['first','later']){
  const qty=nights[who].qty,calm=night(who),hit=night(who,'mill'),good=r=>r.parts.filter(p=>p.ok).length;
  assert.equal(good(calm),qty);assert.equal(good(hit),qty);assert.ok(hit.finish>calm.finish);
  // The robot is the one thing all three mills share. When it stops, so does the count.
  const stuck=night(who,'robot'),then=nightAt(stuck,faultAt),dawn=nightAt(stuck,930);
  assert.ok(then.good>0&&then.good<qty);assert.equal(dawn.good,then.good);assert.ok(dawn.mills.every(m=>m.kind==='idle'));
  assert.equal(nightAt(stuck,faultAt-60).good,nightAt(calm,faultAt-60).good)
}
// The probe saves a seat that came out too small, so nothing is scrapped.
assert.equal(night('later').events.filter(e=>e.kind==='reopen').length,1);assert.equal(night('later').scrap,0);
// These times are spoken and printed on the page.
assert.equal(clockAt(night('first').finish),'05:57');assert.equal(clockAt(night('first','mill').finish),'08:26');
// One plant can't yet hold the limit, and the page says which.
assert.deepEqual(plants.filter(p=>p.spread>allowed).map(p=>p.name),['Plant 3']);
// The week: every part is made once, no cell does two things at a time, and nothing starts before it was ordered.
for(const who of ['first','later'])for(const urgent of [false,true])for(const down of [false,true]){
  const w=week(who,{urgent,down});
  for(const o of w.orders){const own=w.bars.filter(b=>b.id===o.id);assert.equal(own.reduce((n,b)=>n+b.qty,0),o.qty,o.name);for(const b of own)assert.ok(b.start>=o.ready-1e-9)}
  for(let c=0;c<w.cells;c++){const own=w.bars.filter(b=>b.cell===c).sort((x,y)=>x.start-y.start);own.forEach((b,i)=>{assert.ok(b.end>b.start&&(!i||b.start>=own[i-1].end-1e-9));if(w.down?.cell===c)assert.ok(b.end<=w.down.start+1e-9||b.start>=w.down.end-1e-9)})}
  if(who==='first')assert.equal(w.late,0);
  // Nobody runs a new design at night before a person has watched its first part.
  for(const b of w.proofs)assert.ok(b.start%24+proving<=shift&&w.orders[b.id].ready===b.end);
  assert.equal(w.proofs.length,(who==='first'?w.orders.length:0)+(who==='later'&&urgent?1:0));
}
// The lesson the page draws from it: slack absorbs a surprise and full machines do not.
assert.ok(week('later',{urgent:true}).late>0&&week('later').late===0&&week('first').running<week('later').running);
assert.equal(when(0),'Mon 08:00');assert.equal(when(24),'Tue 08:00');

for(const x of [...buyers,...phases,...seats,...loop,...options])for(const file of photo(x.shot||x.image,'').match(/assets\/vision\/[\w-]+\.webp/g))assert.ok(existsSync(file),file);
for(const file of ['tools','load','parts','stopmill','stoprobot'])assert.ok(existsSync(`assets/vision/${file}.webp`),file);
for(const k of ['v_software_later','v_cell_later'])assert.ok(visionScripts[k]);
// One schedule and one set of sums: the week on show makes what the money panel says it makes.
for(const who of ['first','later']){const w=week(who),qty=w.orders.reduce((n,o)=>n+o.qty,0),cut=w.orders.reduce((n,o)=>n+o.qty*o.mins,0)/qty,c=factoryCase({cells:w.cells,running:w.running*120/168,batch:qty/w.orders.length,cut});near(c.parts/50,qty,.02);near(c.orders,w.orders.length,.02);assert.ok(c.profit>0)}
for(const s of Object.values(sources))assert.ok(s.text&&s.by&&/^https:\/\//.test(s.url));
console.log('Vision passed',{steps:loop.length,options:options.length,lines:Object.keys(visionScripts).length});
