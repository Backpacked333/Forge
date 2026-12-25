// The repair demo makes up its damage. What it works out has to be right anyway.
import './test-reader.mjs';
import assert from 'node:assert/strict';
import {readCAD} from './cad-reader.js';
import {run,readSheet,damage,scan,align,measure,pose,move,rebuild,plan,inspect,faults,newSheet,stl,solid,distance,sheet,drilled} from './repair18.js';
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} should be near ${b}`),state=(r,k)=>r.rows.find(q=>q.key===k).state;

// The sheet: twelve sizes, and limits that need not be even.
const spec=readSheet();
assert.equal(spec.rows.length,12);assert.equal(spec.head.rev,'B   1994-03-08'.replace(/\s{2,}/,'  '));assert.match(spec.head.material,/6061/);assert.equal(spec.notes.length,2);
assert.deepEqual([spec.of.A.value,spec.of.A.low,spec.of.A.high,spec.of.A.round],[25,25,25.021,true]);near(spec.of.C.low,119.95,1e-9);assert.equal(spec.of.L.extra,'THRU, TAP M6');
assert.equal(readSheet(sheet.replace('120.00  ','131.50  ')).of.C.value,131.5);

// The arm is a closed solid, and its distance rule agrees with its triangles.
const base=run(),t=solid(base.paper),d=distance(base.paper),edges=new Map();
for(let p=0;p<t.length;p+=9){
 const v=[0,3,6].map(o=>[t[p+o],t[p+o+1],t[p+o+2]]),c=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3);near(d(...c),0,.03,'surface at '+c);
 for(let i=0;i<3;i++){const [a,b]=[v[i],v[(i+1)%3]].map(q=>q.map(x=>x.toFixed(4)).join());const k=a<b?a+'|'+b:b+'|'+a;edges.set(k,(edges.get(k)||0)+(a<b?1:-1))}
}
assert.ok([...edges.values()].every(v=>v===0),'the arm is not closed');

// Whatever the damage, the good surfaces read true and each fault gets its reason.
for(const at of [72,84,98])for(const worn of [0,.12,.4]){
 const r=run({at,worn}),of=k=>r.found[k]?.value,label=`${at}/${worn}`;
 near(of('A'),25+worn,.03,label+' bore');for(const [k,v] of [['D',12],['E',38],['F',28],['J',drilled],['K',46],['L',5],['M',62],['half',26],['hub',52]])near(of(k),v,.04,`${label} ${k}`);
 for(const k of 'BCGH'){assert.equal(state(r,k),'lost');assert.equal(of(k),undefined)}
 assert.equal(state(r,'A'),worn?'worn':'same');assert.equal(state(r,'J'),'changed');for(const k of 'DEFKLM')assert.equal(state(r,k),'same',label+k);
 if(worn)near(r.found.A.unworn,25,.03,label+' unworn');
 // The new part never depends on how bad the old one was.
 assert.deepEqual(rebuild(r.rows),{...base.paper,spring:drilled});assert.deepEqual(rebuild(r.rows,{follow:'paper'}),base.paper);
 assert.deepEqual(faults(r.rows,rebuild(r.rows,{copy:true})).map(q=>q.key).includes('A'),worn>0)
}
// The line-up undoes the turn and shift the scan was given.
{
 const part=damage({at:84,worn:.4}),c=scan(part),fit=align(c,base.paper),tilt=pose([.21,-.16,.34],[6.5,-4,3]);
 for(const p of [[0,0,0],[120,0,0],[60,13,12]])near(Math.hypot(...move(fit.m,move(tilt,p)).map((v,k)=>v-p[k])),0,.02,'line-up');
 assert.ok(fit.path.length>5&&fit.rms<.015);assert.ok(measure(c,fit,base.paper).A)
}

// The plan is the ordinary one, at the pace the strictest size needs.
for(const follow of ['part','paper']){
 const s=rebuild(base.rows,{follow}),p=plan(s,spec),l=inspect(base.rows,s,{follow});
 assert.equal(p.verdict,'yes');assert.equal(p.limit,2);assert.ok(p.each>50&&p.each<600);assert.deepEqual(p.steps.map(q=>q.key),['hold','top','under']);
 assert.equal(l.length,12);assert.ok(l.every(q=>q.ok));assert.deepEqual(l.filter(q=>q.recut).map(q=>q.key),['A']);near(l.find(q=>q.key==='J').got,follow==='part'?8.5:6,.1)
}
// The new sheet can be read back, and gives the sizes that were cut.
{
 const s=rebuild(base.rows),text=newSheet(spec,base.rows,s),next=readSheet(text);
 assert.equal(next.of.J.value,8.5);assert.match(text,/WAS 6\.00/);assert.equal(next.of.N.value,26);assert.equal(next.of.P.value,52);assert.equal(next.rows.length,14);assert.match(text,/NOT FOR PRODUCTION/);
 assert.doesNotMatch(newSheet(spec,base.rows,rebuild(base.rows,{follow:'paper'})),/WAS/);
 const m=await readCAD(stl(s));assert.ok(m.closed);assert.deepEqual(m.dims.map(v=>+v.toFixed(2)),[162,52,28])
}
console.log('Repair demo: sheet, line-up, measuring, reasons and rebuild agree.');
