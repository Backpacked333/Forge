// FORGE mechanical sound score. Every cue is derived from a position on
// the model's own timeline. There are no audio timers to outlive a seek.
import {Vector3} from 'three';
import {bays} from './dispatch.js';
import {robotAt} from './cell14.js';
const V=(x,y,z)=>new Vector3(x,y,z);
const clamp=n=>Math.min(1,Math.max(0,n));
const remap=(p,a,b)=>clamp((p-a)/(b-a));
const ramp=(p,a,b)=>{const x=remap(p,a,b);return x*x*(3-2*x)};
const windowAt=(p,a,b,d=.025)=>ramp(p,a,a+d)*(1-ramp(p,b-d,b));
// Relative speed of the smoothstep rail trajectories.
function velocity(p,...spans){
 let v=0;
 for(let i=0;i<spans.length;i+=2){const u=remap(p,spans[i],spans[i+1]);v=Math.max(v,16*u*u*(1-u)*(1-u))}
 return v
}
const turn=Math.PI*2;
export const MAX_VOICES=11;
const floor={C1:[-7.95,-6.4],C2:[-2.65,-6.4],C3:[2.65,-6.4],C4:[7.95,-6.4],Q1:[-6.85,0],L1:[0,0],Q2:[6.85,0],A1:[-6.85,6.4],A2:[0,6.4],T1:[6.85,6.4]};
const hallPoint=station=>floor[station]?V(floor[station][0],1.58,floor[station][1]):undefined;
const bayPoint=(b,h=4)=>V((h%3-1)*42+b.x,1.2,(Math.floor(h/3)-1)*34+b.z);
const stationKind={cnc:'spindle',laser:'laser',metal:'laser',polymer:'printer',finish:'wash',assembly:'motor',inspect:'rail',ship:'belt',stock:'rail'};
const bots=bays.filter(b=>['ship','stock','inspect'].includes(b.kind));
const wave=(t,h=1)=>.5+.5*Math.sin(t*turn*h);
// bench.js route of three datum, four bore and three secondary touches.
const tourContacts=(()=>{
 let n=0;
 const pts=[],touch=(travel,dwell,ret)=>{pts.push(n+travel+.08);n+=travel+.08+dwell+ret};
 for(let i=0;i<3;i++)touch(.86,.22,.33);
 n+=1.15;for(let i=0;i<4;i++)touch(.45,.26,.33);
 n+=.5;for(let i=0;i<3;i++)touch(1.37,.24,.66);
 return pts.map(m=>m/(n+.8))
})();

export function score11(frame={}){
 const {mode,state={},playing=true}=frame,j=frame.job||{};
 const p=clamp(frame.progress??j?.p??state.phase??0), t=j?.clock??j?.t??frame.time??0;
 const voices=[],events=[],score={voices,events,room:.44};
 if(!playing)return score;
 // Stable layer names allow long mechanical loops to survive moving shots.
 function voice(kind,level,speed,load,pan=0,point,id=kind){
   if(level<.002||voices.length>=MAX_VOICES)return;
   voices.push({kind,id,level:clamp(level),speed:clamp(speed),load:clamp(load),pan:Math.max(-1,Math.min(1,pan)),point})
 }
 function cue(kind,at,level=.32,pan=0,pitch=1,point,id=kind+'@'+at){
   const event={id,kind,level,pan,pitch,point};
   if(at!=null)event.at=at;
   events.push(event)
 }
 function cues(rows){for(const row of rows)cue(...row)}
 function axis(speed,load=.28,pan=0,point){
   voice('rail',.35*Math.sqrt(speed),.1+.78*speed,load,pan,point)
 }
 function spindle(speed,load,pan,point,fluid=false){
   voice('spindle',speed*(.38+load*.11),.16+.73*speed,load,pan,point);
   voice('cut',load*.45,.76*speed,load,pan,point);
   if(fluid)voice('wash',load*.17,.72,load,pan*.6,point)
 }
 function press(level,pan=0,point){voice('pump',level*.235,.38+level*.33,level,pan,point)}
 function inspection(phase,r,report,k){
   score.room=.2;
   const master=phase==='reference',face=phase==='datum',n=master?4:face?3:16;
   const interval=master?.16:face?.26:.052;
   const point=r.point;
   const speed=velocity(r.u??0,0,.32,.47,.7,.68,1);
   const long=master?velocity(p,0,.084,.084,.16,.8,.91,.91,1):face?velocity(p,0,.12,.9,1):velocity(p,0,.052,.468,.536,.952,1);
   axis(Math.max(speed*.43,long*.87),.14,.12,point);
   voice('pump',.095,.21,.22,-.55);
   for(let i=0;i<n;i++){
     // Use planned contacts rather than rendering-frame coincidences.
     const angle=master?i*turn/4:face?(60+120*i)*Math.PI/180:i*turn/8;
     const radius=master?48:face?54:46.5;
     const start=master?.16:face?.12:i<8?.052:.536;
     const target=V(radius*Math.cos(angle)-(master?169:0),face?17:master?0:i<8?8:-10,radius*Math.sin(angle));
     cue('tap',start+interval*(i%8+.32),master?.32:.28,.52*Math.cos(angle),master?1.05:face?.91:i<8?1:.94,target)
   }
   if(master)cue(k==='cross'&&report.action==='remeasure'?'reject':'chirp',.791,.24,.05);
   if(face)cue('chirp',.891,.16,-.05,1.14)
 }
 function handoff(phase,r){
   const part=r.part,unload=phase==='unload',back=phase==='return',hold=phase==='isolate';
   if(phase==='clean'){
     const shift=velocity(p,0,.229,.78,1);
     const flush=windowAt(p,.278,.57,.034),air=windowAt(p,.589,.787);
     voice('belt',.41*shift,.22+.57*shift,.64,-.63+p*1.26,part);
     voice('wash',.62*flush,.55+.23*flush,.83,.27,part);
     voice('wash',.42*air,.96,.19,.48-remap(p,.6,.78),V(0,55,105*(remap(p,.62,.77)-.5)),'knife');
     press(windowAt(p,.207,.78,.052),-.55,V(0,12,-140));
     axis(velocity(p,.206,.27,.579,.639,.772,.83)*.6,.26,.2);
     cues([['latch',.227,.34,-.4],['snap',.269,.27,.2],['hiss',.28,.43,.3],['release',.559,.24,-.34],['burst',.605,.53,.16],['hiss',.696,.34,-.28,1.12],['snap',.781,.3,.35],['brake',.982,.29,.36]]);
     return
   }
   const at=unload?.263:.173,from=unload?-620:back||hold?620:300,to=unload?-300:back?-620:hold?960:620;
   const x=part?.x??from,head=V(x,r.up??98,0),start=V(from,6,0),dest=V(to,6,0);
   const transit=velocity(p,unload?.53:.373,.717);
   const sweep=back?.68-1.36*remap(p,.373,.717):-.48+.96*remap(p,.373,.717);
   axis(Math.max(transit,(back?.81:.63)*velocity(p,unload?.097:.017,at,unload?.393:.242,unload?.535:.379,.712,.839,.9,1)),.17+.56*(r.grip??0),sweep,head);
   const guard=unload?velocity(p,0,.128,.757,.97):back?velocity(p,.408,.566,.894,1):hold?velocity(p,.914,1):0;
   voice('motor',guard*.33,.2+.63*guard,.64,-.46,hold?dest:V(-620,114,25));
   if(unload)cues([['lock',.119,.37,-.28,.82,start],['release',.344,.45,-.15,1,start],['chirp',.926,.26,.24,1,dest],['thump',.96,.31,-.46,.88,start]]);
   if(back)cues([['lock',.56,.27,-.53,.9,dest],['clamp',.864,.51,-.32,.91,dest],['latch',.977,.35,-.43,1,dest]]);
   if(hold)cues([['reject',.063,.32],['lock',.987,.53,.44,.82,dest]]);
   cues([['hiss',at,.29,-.19,1.08,start],['clamp',at+.049,.42,-.17,1.05,start],['metal',.832,.47,.19,.93,dest],['release',.889,.32,.16,1.12,dest]])
 }
 function hall(chart,minute,routing){
   score.room=.82;
   const o=chart?.outage,down=o&&minute>=o.start&&minute<o.end;
   if(j.shot.key==='outage')cue('alarm',.035,.51,.45,1,hallPoint(o?.station));
   const live=(chart?.ops||[]).filter(a=>a.start<=minute&&a.end>minute&&(!down||o.station!==a.station));
   if(routing){
      const selected=j.q?.repair;
      cue('chirp',.082,.23,.32,1.04,hallPoint(selected));
      const target=hallPoint(selected),source=hallPoint(j.q?.gauge);
      if(target&&source&&j.q?.report.action==='recut'){
        const x=1-Math.abs((p*4)%2-1);voice('rail',.17,.31+.35*Math.sin(x*Math.PI),.3,0,source.lerp(target,x),'preview')
      }
   }
   if(j.camera==='bench')live.sort((a,b)=>+(b.station==='T1')-+(a.station==='T1'));
   const focus=live.find(a=>a.lot===j.lot);
   if(focus&&j.camera!=='bench')live.unshift(...live.splice(live.indexOf(focus),1));
   for(const a of live.slice(0,7)){
      const pos=hallPoint(a.station),kind={C:'spindle',Q:'rail',L:'laser',A:'gear',T:'motor'}[a.station[0]];
      if(kind)voice(kind,a===focus?.37:.17,.45+.2*wave(t+a.lot,.18),.49,(pos?.x??0)/10,pos,'rx'+a.station)
   }
   const truck=(t*1.938+33)%88-44;
   voice('truck',.32*Math.exp(-Math.abs(truck)*.071),.59,.49,truck/22,V(truck,.6,11.25),'logistics');
   voice('belt',.22,.42,.56,-.32,V(-5,1,2));
 }


 function order(){
   const {key:k,phase,model}=j.shot||{},r=j.reading||{},g=j.q?.report||{};
   if(k==='hero'){
     score.room=.2;voice('pump',.11,.21,.12,-.25);
     axis(.54*velocity(r.u??0,0,.32,.47,.7,.68,1),.14,.24,r.point);
     if(r.contact)cue('tap',null,.34,.21,1.03,r.point,'probe'+r.index);
     return
   }
   if(k==='floor'||k==='outage')return hall(j.current,j.minute,false);
   if(k==='routing')return hall(j.q?.chosen?.plan,j.q?.chosen?.at,true);
   if(model==='handoff')return handoff(phase,r);
   if(model==='cell'){
      const tool=j.tool||{},tip=tool.x==null?undefined:V(tool.x,tool.y,tool.z);
      const s=windowAt(p,.14,.57,.07)+windowAt(p,.579,.793,.021);
      const cut=tool.cut?(tool.tool===1?.7:.94):0;
      spindle(s,cut,(tool.x||0)/90,tip,true);
      axis(velocity(p,.14,.24,.54,.57,.578,.60,.77,.792,.797,.82,.94,.98),.36,-.11,tip);
      cues([['metal',.061,.43],['clamp',.125,.48,-.24],['tool',.57,.54,.24],['tool',.795,.46,.26,1.12],['release',.962,.33,-.17]]);
      for(let i=0;i<4;i++)cue('tap',.82+(i+.32)*.03,.26,.47*Math.cos((i+.5)*Math.PI*.5),1.07,tip)
   }else if(k==='decide'||k==='verdict'){
      score.room=.2;
      cue((k==='decide'?g.action==='pass':g.approved)?'pass':'reject',.028,.31,0);
   }else if(model==='gauge')inspection(phase,r,g,k);
   else if(k==='locate'||k==='verify'){
      const locate=k==='locate',a=locate?.37:.34,b=locate?.71:.80;
      if(locate)cues([['metal',.089,.43],['clamp',.172,.46,.25],['tap',.252,.3,-.16],['tool',.937,.43,.21]]);
      else {
        cue('tool',.125,.47,-.22);
        if(g.fault!=='small')cue('release',.955,.39,.13)
      }
      const u=remap(p,a,b)*4,frac=u-Math.floor(u);
      axis(Math.max(velocity(p,0,.21,.292,a,b,locate?.8:.915)*.87,velocity(frac,0,.3,.49,.65,.66,1)*.62),.31,.07,r.probe);
      for(let i=0;i<4;i++)cue('tap',a+(b-a)*(i+.30)/4,.29,.4*Math.sin(i*Math.PI/2),.94,r.probe)
   }else if(k==='recut'){
      const speed=windowAt(p,.018,.921,.12);
      spindle(speed*.86,r.cutting?.53+.19*(r.viewDetail||0):0,.17,r.point);
      axis(velocity(p,0,.18,.845,1)*.65,.34,-.27);
      voice('pump',.18,.46,.5,-.3);
      cue('brake',.864,.25,.13,.81)
   }else if(k==='spring'){
      axis(velocity(p,0,.29),.42,-.31,r.point);
      cues([['hiss',.018,.33,-.18],['release',.192,.46,.16],['metal',.26,.2,-.23,1.09]])
   }else if(k==='fit'){
      score.room=.23;
      axis(.63*velocity(p,0,.078,.1,.185,.221,.295,.30,.352,.415,.48,.575,.611,.816,.90),.19,.22);
      cues([['tap',.076,.25,.23],['tap',.183,.25,.24],['metal',.401,.27,-.2,1.23],['snap',.475,.31,.03],['release',.59,.25,.12],['metal',.799,.25,-.1,1.21],['snap',.896,.34,.07]]);
      if(j.fit?.reading!=null)cue(j.fit.accepted?'pass':'reject',j.fit.trial?.501:.919,.23)
   }else if(k==='assembly'){
      const v=velocity(p,.68,1);
      axis(.77*velocity(p,.045,.67),.39,-.22);
      voice('gear',.42*v,.71*v,.24,.03);
      cues([['metal',.432,.33,-.19],['snap',.572,.35,.19],['lock',.652,.46,.02]])
   }else if(k==='bench'){
      const f=windowAt(p,.25,.56,.0533),b=windowAt(p,.61,.86,.043),rot=f+b;
      const load=(r.torque||0)/8,rate=.72*f+.88*b;
      voice('motor',rot*(.33+load*.16),rate,load,-.43,V(-142,0,0));
      voice('gear',rot*(.29+load*.2),rate*.9,load,.08,V(0,0,0));
      voice('pump',.27*load,.39+.26*load,.72,.56,V(161,0,0));
      axis(.69*velocity(p,.009,.098,.102,.193,.176,.237,.891,.946,.909,.954,.954,.999),.47,.05);
      cues([['clamp',.098,.44],['metal',.184,.32,-.28],['lock',.235,.38,.26],['brake',.533,.27,.43],['brake',.835,.31,.46],['latch',.9,.32,-.27],['release',.956,.34,.18]]);
      if(r.complete)cue('pass',.89,.34)
   }else if(k==='ship'){
      const s=j.ship||{},stage=s.stage;
      const conveyor=stage==='Convey'||stage==='Read label'||stage==='Dispatch';
      if(conveyor)voice('belt',.38,.69,.58,.23);
      if(stage==='Seal case')axis(.59,.42,-.23);
      const kind={'Nest drives':'metal','Seal case':'thump','Read label':'chirp',Dispatched:'pass'}[stage];
      if(kind)cue(kind,null,.26,conveyor?.32:-.3,1,undefined,kind+'-'+s.lot)
   }else if(k==='design'||k==='order'){
      score.room=.21;
      if(!j.focus||j.focus==='carrier'||j.focus==='gears')voice('gear',k==='order'?.085:.15,k==='design'?.31:.14,.14,.05);
      if(k==='design')cue('metal',.466,.16,.16,1.18)
   }else if(k==='stock')cue('chirp',.715,.2,.19);
 }
 function dock(){
   score.room=.62;
   const drive=remap(p,.648,1);
   voice('belt',.37*windowAt(p,.012,.411,.047),.62,.6,-.47+p);
   axis(.93*velocity(p,.428,.628),.71,-.37,V(-2.38,1.97,0));
   voice('truck',.55*clamp(drive*6),.18+.81*drive,.32+.58*drive,-.1+drive*.83,V(9.6*Math.pow(drive,1.64),1,0));
   cues([['chirp',.114,.24,-.43],['chirp',.214,.21,-.43],['thump',.402,.43,-.1],['latch',.624,.52,-.31],['brake',.646,.23,.21]])
 }
 function cad(){
   const k=j.phase,method=j.job?.method;
   if(k==='load'||k==='move'||k==='pack'){
      const pack=k==='pack',load=k==='load';
      const u=pack?ramp(p,0,.44)+ramp(p,.8,1):load?ramp(p,.049,.934):ramp(p,.029,.941);
      const speed=pack?velocity(p,0,.44,.8,1):load?velocity(p,.049,.934):velocity(p,.029,.941);
      const where=V((pack?5:load?-5:0)+u*5,1,0);
      voice('belt',.46*Math.sqrt(speed),.17+.58*speed,.45,-.43+.81*u/(pack?2:1),where);
      if(pack){
         axis(velocity(p,.50,.696,.72,.897),.53,.1,V(10,2,0));
         cues([['thump',.433,.3],['hiss',.494,.32,.23],['thump',.687,.41,-.18],['lock',.768,.39,.16]])
      }else {
         if(load&&['cnc','laser'].includes(method))cue('chirp',.115,.23,-.23);
         cue('latch',.918,.41,.21)
      }
   }else if(k==='make'){
      const u=remap(p,.085,.892),cut=windowAt(p,.084,.894,.012);
      const travel=u/.716*(j.cuts?.passes||10),x=travel%1;
      const pan=u<.716?-.67*Math.cos(travel*Math.PI):.51*Math.sin(u*turn*4);
      if(method==='cnc'){
         const strength=j.job?.metal==='ss'?1:.82;
         spindle(windowAt(p,.026,.96,.057),cut*strength*(u<.716?1-.65*ramp(x,.81,.93):.57),pan);
         axis(.73*velocity(x,0,.88,.88,1),.4,pan)
      }else if(method==='laser'){
         voice('laser',cut*.47,.83,.83,pan);
         press(cut,-.44);cue('burst',.086,.37,.27)
      }else if(method){
         const layer=u*(j.cuts?.layers||14),z=wave(layer);
         voice('pump',.22,.35,.87,-.52);
         voice('laser',cut*(.23+.12*z),method==='metal'?.89:.54,.57,.1);
         axis(cut*(.2+.58*z),.27,Math.cos(layer*turn)*.49)
      }
      if(method==='cnc'||method==='laser')cues([['clamp',.061,.46,-.21],['release',.912,.33,.21]])
   }else if(k==='inspect'){
      const q=j.qc||{},u=q.scan??p;
      score.room=.28;
      axis(.8*velocity(u,.03,.8,.81,1),.28,.34,V(5+(u-.5)*2,2,0));
      if(j.fault&&j.fault!=='normal'){
         cues([['reject',.16,.31],['snap',.223,.27,-.28],['chirp',.36,.21,-.34],['chirp',.64,.21,-.34],['release',.672,.27,.21]]);
         if(j.fault==='drift'){press(windowAt(p,.37,.48));cue('burst',.387,.36,.26)}
      }
      if(q.approved||q.held)cue(q.approved?'pass':'reject',q.gotRepeat?.88:q.held?.64:.80,.34)
   }else if(k==='ship')dock();
   else if(k==='reserve'){score.room=.79;voice('motor',.16,.42,.61,-.46);voice('rail',.17,.19+.48*wave(t,.33),.4,.32);cue('chirp',.54,.19)}
   else if(k==='read'||k==='program'){score.room=.16;cue('chirp',.83,.17,.23,1.04)}
 }


 // Detail stations work with two clocks. Explore presents a dedicated
 // 0..1 shot. Production runs on the campus clock and may visit the same
 // station several times; identify the active reservation separately.
 function station(kind,u,where,op){
   const followed=j.own&&j.plan?.part||j.plan?.lots?.[j.trace];
   const time=(a)=>op?clamp((op.start+a*(op.end-op.start)-(j.tracking?followed?.start||0:0))/Math.max(1,j.tracking?(followed?.end||1)-(followed?.start||0):j.plan?.end||1)):a;
   const hit=(sound,a,level,pan=0,tune=1)=>cue(sound,time(a),level,pan,tune,where);
   const at=wave(u,4);
   if(kind==='cnc'){
      spindle(.85+.08*at,.68+.24*wave(u,2),Math.cos(u*turn*1.5)*.42,where,true);
      axis(.48*at,.34,-.26,where)
   }else if(kind==='assembly'){
      axis(.83*velocity(u,0,.08,.11,.25,.25,.32,.36,.55,.37,.54,.89,1),.44,.26,where);
      hit('clamp',.11,.33,-.38);hit('metal',.32,.37);
      for(let i=0;i<4;i++){
         const lo=.54+.087*i;
         hit('snap',lo+.059,.28,i===0||i===3?.23:-.23,.98+i*.028);
         if(u>=lo&&u<lo+.087)voice('motor',.34*windowAt(u,lo+.023,lo+.075,.008),.82,.64,.22,where)
      }
   }else if(kind==='inspect'){
      const f=(u-.38)/.14;
      const movement=u<.38?velocity(u,.05,.38):velocity(f-Math.floor(f),0,.3,.3,.62,.736,1);
      axis(movement*.76,.21,-.32+u*.54,where);
      hit('chirp',.37,.17);
      for(let i=0;i<4;i++)hit('tap',.467+.14*i,.28,.37-i*.24,.96+.012*i)
   }else if(kind==='finish'){
      axis(.36+.24*at,.37,.17,where);voice('wash',.61*windowAt(u,.31,.435),.73,.9,.08,where);
      hit('clamp',.11,.34,-.42);hit('burst',.31,.46);hit('release',.88,.31,.4)
   }else if(kind==='ship'){
      axis(.7*velocity(u,.01,.205,.284,.423,.857,.995),.59,.19,where);
      voice('belt',.37*velocity(u,.431,.852),.61,.51,-.36,where);
      hit('thump',.236,.46);hit('snap',.412,.28);hit('latch',.85,.35)
   }else if(kind==='stock'){
      voice('belt',.22,.37,.42,-.42,where);
      axis(.24+.52*at,.43,.32,where);
   }else if(kind==='metal'&&!op){
      // The metal bed exposes six separate sections, then the recoater
      // makes two sweeps. The powder mechanism has its own eight-second clock.
      const clock=(j.flowTime??frame.time??0)+j.focus.i*2.74,f=clock%8/8;
      const scan=f/.675*6,sector=Math.floor(scan),local=scan-sector;
      const expose=f<.675&&local<.966,swipe=velocity(f,.688,.852,.863,.996);
      const beam=where.clone().add(V(-.35+(Math.floor(sector/2)-1)*.245,0,.4+(sector%2?.169:-.169)));
      press(.87,-.38,where);
      if(expose)voice('laser',.275+.043*wave(local,3),.78,.66,.17,beam);
      rolling('snap',clock,8,.854,.048,.18,.44,where);
      axis(.93*swipe,.44,-.75+1.5*(ramp(f,.688,.852)-ramp(f,.863,.996)),where)
   }else if(kind==='polymer'&&!op){
      // Six individual extrusion tools shuttle between paired covers.
      const clock=(j.flowTime??frame.time??0)+j.focus.i*2.74;
      for(let i=0;i<3;i++){
        const f=(clock*(.982+i*.029)+i*.387)%1,cross=velocity(f,.82,1);
        const pos=where.clone().add(V((i-1)*1.445,-.38,.56));
        voice(i===1?'printer':'rail',.12+.16*cross,.19+.28*wave(f,2)+.31*cross,.3,.55*(i-1),pos,'crossbar'+i)
      }
      press(.48,.33,where)
   }else if(kind==='laser'||kind==='metal'||kind==='polymer'){
      press(.83,-.39,where);
      voice(kind==='polymer'?'motor':'laser',kind==='laser'?.42:.22,.52+at*.25,.52,.32,where);
      axis(.59*at,.24,.49-at,where)
   }
 }
 // A looping mechanism is independent of the camera shot's clock. Keep
 // its contact cue alive for a short interval, with a unique ID per cycle.
 function rolling(kind,clock,period,phase,width,level,pan,point){
    const cycle=clock/period;
    if(cycle%1>=phase&&cycle%1<phase+width)
      cue(kind,null,level,pan,1,point,kind+'-'+phase+'-'+Math.floor(cycle))
 }
 function robot(focus,clock,point){
    const pack=focus?.kind==='ship',service=focus?.kind==='stock';
    const f=clock+1.88*Math.max(0,bots.indexOf(focus));
    const period=pack?7.8:service?5.75:6.65,u=f%period/period;
    let speed;
    if(pack){
       const box=point?.clone().add(V(1.65,.03,.75));
       speed=velocity(u,.058,.207,.221,.407,.283,.723,.635,.79,.804,.954);
       rolling('clamp',f,7.8,.207,.041,.19,-.12,box);
       rolling('thump',f,7.8,.789,.041,.32,.14,box);
       rolling('release',f,7.8,.91,.041,.15,.08,box);
       point=box
    }else if(service){
       const touch=(f%1.92)/1.92;
       point=point?.clone().add(V(-1.82,.07,1.47));
       speed=Math.max(velocity(u,.09,.29,.75,.95),.44*velocity(touch,.1,.33,.55,.82));
       if(u>.28&&u<.77)rolling('snap',f,1.92,.33,.123,.21,.18,point)
    }else{
       speed=velocity(u,.26,.38,.68,.86);
       point=point?.clone().add(V(focus?.id==='Q2'?1.93:-1.93,.04,1.66));
       rolling('chirp',f,6.65,.683,.042,.12,-.04,point)
    }
    axis(.04+.71*speed,.29,.06,point);
    voice('motor',.085+.116*speed,.26+.29*speed,.27,-.35,point)
 }
 function explore(){
   const {lens:k,focus,status=[],moving=[],leg}=j;
   score.room=k==='campus'?.89:.69;
   const current=focus&&status[focus.i],point=focus&&bayPoint(focus);
   if(current?.mode==='fault')cue('alarm',.034,.41,0,1,point);
   else if(k==='rail'){
      const out=j.shot?.start===leg?.at;
      const z=(out?1.98:4)+(out?2.02:-2.02)*ramp(p,.42,.62);
      const hand=point?.clone().add(V(0,0,z));
      axis(velocity(p,0,.102,.042,.157,.18,.42,.42,.62,.62,.78,.806,.948,.897,1),p>.18&&p<.78?.73:.36,.74*p-.37,hand);
      press(windowAt(p,.157,.81,.016),.25,hand);
      cues([['chirp',.096,.21],['clamp',.178,.39,-.14,1,hand],['metal',.777,.38,.17,.9,hand],['release',.804,.25,.12,1,hand]])
   }else if(k==='robot'){
      robot(focus,j.flowTime??frame.time??p*13,point)
   }else if(current?.mode==='running')station(focus.kind,current.phase,point);
   const active=moving.find(m=>m.leg===leg)||moving[0];
   if(active?.pos){
      const loc=V(...active.pos);
      voice('belt',k==='tiles'?.49:.192,.45+.11*wave(t,.37),.62,.19,loc,'tile-belt');
      if(k==='tiles'){
         const n=(leg?.path?.length||0)-1;
         for(let i=1;i<n;i+=Math.max(1,Math.ceil(n/15)))cue('snap',i/n,.113,.02,1.08,loc)
      }
   }
   if(j.plan?.closed&&j.t>=j.plan.downFrom&&j.t<j.plan.downUntil&&!focus)cue('alarm',null,.23,.3,1,bayPoint(j.plan.closed),'trip-'+j.plan.closed.id);
   // Every running bay is heard from where it stands, two of a kind at most.
   const chosen=[];
   for(let i=0;i<status.length&&chosen.length<(focus?6:8);i++){
      const b=bays[i],r=status[i];
      if(!b||!r||r.mode!=='running'||b===focus||chosen.filter(c=>c===b.kind).length>1)continue;
      chosen.push(b.kind);
      const level=focus?.075:k==='campus'?.11:.15;
      voice(stationKind[b.kind],level,.27+.48*wave(r.phase,2),.49,b.x/18,bayPoint(b),'hall-'+b.id)
   }
 }
 function production(){
   if(j.mode==='dispatch')return dock();
   if(j.mode!=='production'){score.room=.17;if(j.mode==='analyze')cue('chirp',.86,.2);return}
   score.room=j.focus<0?.87:.68;
   const sample=j.sample||[],op=sample[j.selected];
   if(j.leg){
      const cart=j.carts?.find(c=>c.move===j.leg);
      const u=remap(j.minute,j.leg.start,j.leg.end),point=cart?V(cart.x,cart.y,cart.z):undefined;
      voice('belt',.43*windowAt(u,.025,.975),.52,.68,.88*u-.44,point);
      axis(velocity(u,0,.19,.825,1),.54,.25,point);
      if(u<.08||u>.89)cue(u<.08?'release':'clamp',null,.36,.11,.93,point,'leg'+j.leg.start+(u<.08?'start':'finish'))
   }else if(op){
      const m=bays[op.n%18],point=bayPoint(m,Math.floor(op.n/18));
      station(m.kind,remap(j.minute,op.start,op.end),point,op)
   }
   if(j.released&&j.releaseAge<2.4){
      voice('rail',.28,.84,.53,-.81+j.releaseAge*.68,undefined,'surge');
      if(j.releaseAge<.52)cue('chirp',null,.32,.1,1,undefined,'submission')
   }
   // From above, one machine speaks for each hall. Inside a hall, up to eight
   // stations do. Neighbors differ in kind so the ear can tell them apart.
   const seen=new Set(),n=j.focus<0?0:j.focus*18,end=j.focus<0?sample.length:n+18;
   for(let i=n;i<end&&seen.size<(op?6:9);i++){
      const h=Math.floor(i/18),at=j.focus<0?h*18+(i%18+h*5)%18:i;
      const run=sample[at];if(!run||run===op)continue;
      const b=bays[at%18],key=j.focus<0?h:at;
      if(seen.has(key)||j.offline===h)continue;
      seen.add(key);
      voice(stationKind[b.kind],op?.075:.15,.38+.27*wave((j.clock||0)+at,.26),.57,b.x/18,bayPoint(b,h),'wing'+key)
   }
 }
 function tour(){
   const k=frame.chapter||state.chapter;
   score.room=.51;
   if(k==='network'||mode==='network'){score.room=.13;return}
   if(k==='mill'){
      const contact=windowAt(p,.34,.518,.011)+windowAt(p,.624,.832,.016);
      spindle(windowAt(p,.09,.966,.11),contact,-.18,V(-3.45,1.23,-3.7),true);
      axis(velocity(p,.022,.22,.215,.31,.515,.588,.843,.949),.62,-.4);
      cues([['lock',.218,.38,-.25],['burst',.342,.33,-.31],['burst',.625,.34,-.27],['brake',.928,.27]])
   }else if(k==='print'||k==='upgrade'){
      const q=k==='print'?.032+.45*p:.192+.824*p;
      voice('laser',q<.48?.32:.067,.68+.13*wave(t),.41,.23,V(2.4,1.7,-4.2));
      press(.83,-.26);
      if(k==='upgrade'){
         axis(velocity(q,.55,.655,.662,.695,.7,.805,.805,.91,.915,.973),.45,.25);
         for(const [a,b] of [['latch',.651],['hiss',.695],['release',.804],['metal',.915]])cue(a,(b-.192)/.824,.32,.19)
      }
   }else if(k==='measure'){
      score.room=.23;
      let speed=.64;
      for(const a of tourContacts){
         cue('tap',a,.28,.13,.97,V(4.4,1.1,-.59));if(p>=a-.006&&p<a+.016)speed=.013
      }
      axis(speed,.21,.17);press(.34,-.49)
   }else if(k==='assembly'&&!state.explode){
      axis(velocity(p,.33,.50,.5,.71)*.66,.39,.12);
      voice('motor',.32*windowAt(p,.808,.991),.74,.69,.28);
      cues([['metal',.491,.36],['latch',.708,.38]]);
      for(const n of [0,.025,.05,.08])cue('snap',.894+n,.245,n<.04?-.3:.28)
   }else if(k==='ship'){
      axis(velocity(p,0,.13,.14,.31,.63,.92),.78,-.43);
      voice('belt',.38*windowAt(p,.309,.81),.55,.42,-.6+1.31*remap(p,.45,.81));
      cues([['metal',.301,.32,-.36],['latch',.443,.26,-.25],['chirp',.634,.34,.21],['thump',.817,.43,.5]])
   }else if(k==='plant'){
      score.room=.76;
      const u=remap(p,.42,.61);
      voice('belt',.21+.23*windowAt(p,.22,.42),.52,.57,-.48+.96*remap(p,.22,.42));
      axis(velocity(u,0,.157,.18,.42,.42,.62,.62,.78,.806,.948),.47,.37);
      cues([['clamp',.42+.19*.18,.39],['metal',.42+.19*.78,.33],['release',.42+.19*.805,.26]]);
      if(p>=.61&&p<.804){
         const b=bots.find(b=>b.kind==='ship');robot(b,p*36,bayPoint(b))
      }
      for(const i of [1,3,4,9,13,15,17]){const b=bays[i];voice(stationKind[b.kind],.12,.4+.3*wave(t+i,.21),.5,b.x/18,bayPoint(b),'bay-'+b.id)}
      press(.63,.39)
   }else if(k==='home'||k==='learn'){
      const x=((t*.47+4)%33)-16;
      voice('truck',.22,.47,.43,x/16,V(x,.58,0));
      voice('motor',.2,.46+.2*wave(t,.19),.41,-.33,V(0,1.37,0))
   }else if(k==='gate'){
      if(state.bad)cue('reject',.51,.31);
   }else if(k==='setup')cue('clamp',.812,.36)
 }
 // The overnight cell: each mill, the robot on its rail and the gauge.
 function cell(){
   score.room=.55;
   if(!j.run||!j.snap||j.scene==='order'||j.scene==='done')return;
   const r=robotAt(j.run,j.t),arm=j.arm,task=r.task,near=j.view==='mill'?j.focus:-1;
   for(const m of j.snap.mills){
      const point=j.points[m.i],close=near<0?.62:near===m.i?1:.3;
      if(m.kind==='cut'){
         const bite=.5+.34*wave(j.clock+m.i*1.7,.23);
         voice('spindle',.34*close,.62+.1*wave(j.clock+m.i,.11),bite,(m.i-1)*.5,point,'spindle'+m.i);
         if(near===m.i||near<0&&m.i<2)voice('cut',.24*close*bite,.7,bite,(m.i-1)*.5,point,'cut'+m.i);
         if(near===m.i)voice('wash',.13,.7,bite,0,point)
      }else if(m.kind==='other')voice('spindle',.12*close,.5,.35,(m.i-1)*.5,point,'spindle'+m.i);
      else if(m.kind==='tool')cue('tool',null,.4*close,(m.i-1)*.5,1,point,'tool'+m.i+Math.round(m.until));
      else if(m.kind==='down')cue('alarm',null,.4,(m.i-1)*.5,1,point,'down'+m.i+Math.round(m.until))
   }
   if(!task||j.pace==='skim')return;
   const beat=(name,kind,from,level)=>{if(r.u>=from&&r.u<from+.3)cue(kind,null,level,0,1,arm,name+task.start)};
   if(r.act==='move')voice('rail',.2+.2*Math.sin(Math.PI*r.u),.35+.45*Math.sin(Math.PI*r.u),.5,0,arm);
   else if(r.act!=='wait'&&r.act!=='ready')voice('motor',.22,.4+.2*wave(j.clock,.6),.4,0,arm);
   if(r.act==='pick')beat('pick','clamp',.5,.3);
   if(['swap','load','unload'].includes(r.act)){beat('open','hiss',0,.3);beat('grip','clamp',.35,.36);beat('shut','lock',.7,.34)}
   if(r.act==='gauge')beat('read','chirp',.5,.24);
   if(r.act==='place')beat('place','metal',.6,.26)
 }
 if(mode==='order')order();
 else if(mode==='cell')cell();
 else if(mode==='production')production();
 else if(mode==='cad')cad();
 else if(mode==='explore')explore();
 else tour();
 return score
}

