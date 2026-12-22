import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as N from '../src/sim/near.js';
import {slow,fast} from '../src/sim/facts.js';
const near=(a,b,by,what)=>assert(Math.abs(a-b)<=by,`${what}: ${a} is not ${b}`),days=(pin,n,o)=>N.race(pin,n,o).file.total/24;
near(N.wait/24,20.8,.1,'ordinary wait in days');
// Checked against quoted door-to-door times, Shanghai to Los Angeles.
const la=[34,-118.2];near(N.fly(N.apart(N.maker,la))/24,4.1,.1,'by air');near(N.seaDays(N.sail('SHA','LAX').km),35,.6,'by sea');near(N.sail('SHA','RTM').km/1.852,10308,5,'Shanghai to Rotterdam in nautical miles');near(N.sail('SHA','RTM',['SUZ','PAN']).km/1.852/14.7/24,39.7,.2,'round the Cape');
near(N.race(la,1).old.total/24,24.9,.1,'ordinary to Los Angeles');
for(const [what,pin,old,want] of [['farm',[47.5,-99],24.8,[4.4,4,3.4,3.4]],['hospital',[45.54,9.93],24.8,[4.3,3.4,.4,.4]],['camp',[27.79,85.9],24.5,[4,.7,.7,.7]],['old plant',[45.94,15.52],24.8,[4.3,3.4,.7,.7]],['Los Angeles',la,24.9,[4.4,4,.5,.5]],['Suva',[-18.1,178.4],24.7,[4.3,4.2,4.2,4]]]){
 near(N.race(pin,1).old.total/24,old,.1,what+' the ordinary way');[1,10,30,100].forEach((n,i)=>near(days(pin,n),want[i],.06,`${what} with ${n} places`));
 for(let n=1,last=1e9;n<=100;n++){const t=days(pin,n);assert(t<=last+1e-9,'another place never makes it slower');last=t}}
near(N.making(N.apart(N.maker,[45.54,9.93])),.84,.005,'share of the wait that is making');
assert(N.fileMs(20000)<=150,'the file is there in under a sixth of a second');
// A ship has to make port. A pole in winter gets nothing, unless the machine is there.
const mid=[35,-45],s=N.race(mid,100,{kind:'ship'});near(N.port(mid).km,1766,150,'mid Atlantic to the Azores');near(s.file.sail/24,2.6,.2,'days to harbour');assert(s.file.total>=s.file.sail);
assert.equal(N.race([-90,0],100,{day:172}).file.total,Infinity);assert.equal(N.race([-90,0],100,{day:172}).old.total,Infinity);assert.equal(N.race([-90,0],100,{day:172,here:true}).file.total,8);assert(N.race([-90,0],100,{day:330}).file.total<200);
assert.equal(N.places.length,100);assert.deepEqual(N.places[0],[30.9,117.8]);assert.equal(N.towns.length,100);assert(N.towns.every(Boolean));
// What a visitor sees when nothing is touched: Rome, from one place to a hundred.
[[1,'4 days'],[10,'3 days'],[30,'18 hours'],[100,'12 hours']].forEach(([n,want])=>assert.equal(N.sayTime(N.race([41.9,12.5],n).file.total),want,`Rome with ${n} places`));assert.equal(N.towns[N.nearest([41.9,12.5]).i],'Naples');
// Most of the ordinary wait is waiting. The far side of the Earth is served from Stuttgart.
assert(N.still>N.wait*.7&&N.still<N.wait);assert.equal(N.from([41.9,12.5]),N.maker);assert.equal(N.from([-34.6,-58.4]),N.maker2);assert.equal(N.from([35,-45]),N.maker);
assert(N.proof.got>=N.proof.want[0]&&N.proof.got<=N.proof.want[1],'the measured size is inside its limits');
// More places always reach more people, and each one brings no more than the one before.
assert.equal(N.share.length,100);N.share.forEach((v,i)=>assert(v<=100&&(!i||v>N.share[i-1]&&v-N.share[i-1]<=(N.share[i-2]===undefined?N.share[0]:N.share[i-1]-N.share[i-2])+.16),'share '+i));
assert.equal(N.tries(slow.days),4);assert.equal(N.tries(fast.days),14);
// The cover picks the crowd first, then what is left.
const c=N.cover([[0,0,10],[0,1,10],[0,30,15],[40,90,3]],400,3);assert.deepEqual(c.chosen.map(x=>x[2]),[10,15,3]);near(c.share[0],20/38,1e-9,'first share');near(c.share[2],1,1e-9,'last share');
// The whole sum again, where the city list is at hand.
const list=process.env.CITIES||'/tmp/forge/w3/ship/npm/node_modules/all-the-cities';
if(existsSync(list)){const all=createRequire(import.meta.url)(list).filter(x=>x.population>=20000&&/^PPL(C|A\d?|)?$/.test(x.featureCode||'PPL')),shut=new Set(['KP','SY','IR','RU','BY','CU']),r=N.cover(all.map(x=>[x.loc.coordinates[1],x.loc.coordinates[0],x.population,x.country]),400,100,x=>x[2]>=300000&&!shut.has(x[3]));
 assert.equal(all.length,18840);r.share.forEach((v,i)=>near(v*100,N.share[i],.06,`${i+1} places`));r.chosen.forEach((x,i)=>assert(N.apart(x,N.places[i])<12,'place '+i));console.log('Whole cover worked out again: it matches')}
console.log('Make it near: the sums hold');
