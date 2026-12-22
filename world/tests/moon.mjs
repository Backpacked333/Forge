import assert from 'node:assert/strict';
import * as M from '../src/sim/moon.js';
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m||''} ${a} is not ${b}`);
// Light.
near(M.there,1.282,.0005,'one way');near(M.back,2.564,.001,'there and back');
// The line in the control room keeps one scale: the gap is 30 Earths, and a light on it takes the real time to cross.
const L=M.line(5.6);near(L.gap/L.earth,30.2,.05);near(L.earth/L.moon,3.67,.01);near(L.gap/L.speed,M.there,1e-9);near(L.earth,.1856,.0005);
// The plough mark.
near(M.feed,40,1e-9);near(M.plough(M.quick),112,.5);near(M.plough(0),102.6,.1);near(M.nick,1.6,1e-9);
// The lost length is two messages and one person, and the messages alone beat a perfect press.
for(const q of [0,M.quick,1]){const l=M.legs(q);near(l.news+l.you+l.stop,M.plough(q),1e-9)}near(M.legs(0).news,51.3,.05);assert.ok(M.plough(0)/M.nick>60);
// One try: a typical press, a perfect guess, one that is too early, and one early enough to save the part.
let t=M.late(3.45,3.68);near(t.mm,111.8,.2);assert.equal(t.early,false);near(M.late(3.45,3.45).mm,102.6,.1);t=M.late(6.75,5.75);assert.ok(t.early&&!t.good);near(t.mm,62.6,.1);assert.equal(M.late(6.75,4).good,true);assert.equal(M.late(6.75,4).mm,0);
// Nobody can win by being quick.
for(let r=0;r<1;r+=.05)assert.ok(M.late(3.45,3.45+r).mm>=102.5);
// It always breaks between 3 and 7 seconds in, early in a pass, with the seat ahead of it.
for(const b of M.breaks){assert.ok(b>3&&b<7);const p=M.where(b);assert.ok(p.down);near(p.x,-54,1e-6);assert.ok(Math.abs(p.y)<16,'the pass must cross the seat')}
near(M.where(0).x,-60,1e-9);assert.equal(M.where(3.1).down,false);near(M.where(3.3).y,M.row.ys[1],1e-6);
// Cold.
near(M.closes(54),-.0157,.0005);near(M.closes(0),.009,.0005);near(M.closes(-20),.0185,.0005);near(M.closes(-50),.0315,.0005);near(M.closes(-100),.054,.0005);
near(M.aim[0],42.054,.0005);near(M.aim[1],42.079,.0005);
assert.ok(M.slack(42,-100)<-.05,'an Earth seat jams');assert.ok(M.slack(42.025,-100,41.989)<0,'even the loosest one');near(M.slack(M.aim[0],-100),0,1e-9);near(M.slack(M.aim[0],20),.054,.0005);
// The Sun.
near(M.since(2*Math.PI),M.day,1e-9);near(M.share(M.since(.8)),Math.cos(.8),1e-9);near(M.share(1),.98,.005);near(M.share(3),.80,.005);near(M.share(5),.48,.01);near(M.share(7),.08,.005);near(M.dark,7.4,.02);near(M.freight,302000,1);
console.log('The Moon: '+M.back.toFixed(3)+' s there and back, '+M.plough(M.quick).toFixed(0)+' mm from Earth, '+M.nick.toFixed(1)+' mm on the spot, seat '+M.aim[0].toFixed(3));
