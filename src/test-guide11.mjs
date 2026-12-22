import assert from 'node:assert/strict';
import {statSync,readdirSync} from 'node:fs';
import {solve7} from './solver7.js';
import {resolve10,path10} from './cycle10.js';
import {cue11,continuation11,scripts,available11,nextCue11,segments11} from './guide11.js';
import {recordings} from './voice-map12.js';
assert.deepEqual(Object.keys(scripts).sort(),Object.keys(recordings).sort());
assert.deepEqual(readdirSync('assets/voice').sort(),Object.values(recordings).map(r=>r[0]).sort());
for(const [key,[file,d,ends]] of Object.entries(recordings)){
  assert.ok(statSync('assets/voice/'+file).size>4000&&d>1);
  const spans=segments11(scripts[key],ends);
  assert.equal(ends.length,spans.length,key);
  for(let i=0;i<ends.length;i++)assert.ok(ends[i]>(ends[i-1]||0),key+' captions run backwards');
  // Nobody reads faster or slower than this without a cut or a stumble.
  const pace=scripts[key].length/d;assert.ok(pace>8&&pace<21,key+' pace '+pace.toFixed(1));
  assert.equal(spans.at(-1).end,1);
  assert.equal(spans.map(c=>c.label).join(' '),scripts[key].replace(/\s+/g,' ').trim());
}
let count=0;
function check(f,expected){
   const key=cue11(f);
   assert.ok(recordings[key],JSON.stringify([f.mode,f.page,f.job?.phase,f.job?.shot?.key,f.chapter,key]));
   if(expected)assert.equal(key,expected);
   if(f.playing)assert.ok(available11(f)>=0);
   count++
}
const sim=solve7();
for(const fault of ['small','repeat','pass','large','drift']){
  for(const pin of ['auto','C1','C2','C3','C4']){
    const q=resolve10(sim.recovery,0,fault,pin),path=path10(q.report);
    for(const shot of path)for(let n=0;n<=20;n++){
      const p=n/20;
      const f={mode:'order',job:{path,q,sim,p,serial:0,shot,auto:true,pin,policy:'recovery'},state:{},playing:true,progress:p};
      check(f);
      if(shot.key==='decide'&&pin==='auto')assert.equal(cue11(f),({small:'o_decide',repeat:'o_decide',large:'o_reject',pass:'o_pass',drift:'o_drift'})[fault]);
      if(nextCue11(f))assert.ok(recordings[nextCue11(f)]);
    }
  }
}
for(const page of 'options design stock schedule quality proof faults'.split(' '))check({modal:'svDialog',page});
for(const page of 'flow geometry route stock calendar packet quality about'.split(' '))check({modal:'pxDialog',page});
for(const chapter of 'home order plan setup mill print measure gate assembly ship learn upgrade plant network'.split(' '))check({mode:chapter==='network'?'network':'tour',chapter});
for(const lens of 'floor tiles rail robot cnc inspect stock assembly laser ship metal'.split(' '))check({mode:'explore',job:{lens}});
for(const mode of 'submit analyze stock program production dispatch'.split(' '))check({mode:'production',job:{mode,released:true}});
for(const method of ['laser','cnc','metal','polymer']){
  for(const [step,phase] of 'intake read plan source reserve program load make move inspect pack ship'.split(' ').entries()){
    for(const p of [.1,.5,.9])check({mode:'cad',progress:p,playing:true,state:{},job:{phase,p,step,qc:{},job:{method}}});
  }
}
for(const page of 'mix analysis materials instructions trade manifest lots model'.split(' '))check({modal:'logic',page},'p_'+page);
for(const page of 'trial robot capacity parallel passport probing about'.split(' '))check({modal:'panel',page},'p_'+page);
for(const lens of ['cnc','laser','stock','polymer','metal','ship','floor','tiles','robot','inspect','finish','assembly','rail','campus']){
  const f={mode:'explore',job:{lens}};
  assert.ok(recordings[continuation11(f,cue11(f))],lens)
}
check({mode:'explore',job:{lens:'tiles',product:0,follow:true,leg:{dest:{kind:'cnc'}}}},'f_toMill');
check({mode:'order',job:{serial:1,sim,shot:{key:'decide'},q:resolve10(sim.recovery,1,'small')}},'p_size');
console.log('Narrator',Object.keys(scripts).length,'recordings and',count,'view states passed');
