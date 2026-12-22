import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {mint,amber} from '../engine/forge.js';
import {makeRidge,rad,tau,nudge,narrow} from './ridge-land.js';
import {makeHub,seat,where} from './ridge-hub.js';
import {start,step,best,rpm,cruise,joinAt} from '../sim/rotor.js';
import {ready,sooner,lost,turbine,order,part as P} from '../sim/facts.js';

// Turning again. The new mount goes in, both sensors agree, and the visitor turns the
// blades into the wind. Then the same turbine beside one that still waits for its part.
const V=(...a)=>new T.Vector3(...a),{clamp,damp,smoothstep}=T.MathUtils,ease=t=>{t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},deg=v=>v.toFixed(1)+'°';
const days=Math.round(sooner),mwh=lost(ready.slow-ready.fast)/1000,homes=Math.round(mwh*1000/turbine.home),ours=ready.fast/24,theirs=ready.slow/24,last=20;
// The best blade angle for every speed, as a band on a small chart. Speed runs to the right, angle upwards.
const W=440,top=15,X=n=>8+n/top*(W-10),Y=(a,H)=>H-21-a/90*(H-33),half=8,band=H=>{const a=[],b=[];for(let n=0;n<=top+.01;n+=.5){a.push(`${X(n).toFixed(1)},${Y(best(n)+half,H).toFixed(1)}`);b.unshift(`${X(n).toFixed(1)},${Y(Math.max(0,best(n)-half),H).toFixed(1)}`)}return [...a,...b].join(' ')};
// A short window has room for a lower chart and one number less.
const short=()=>innerHeight<760,tight=()=>short()||innerWidth<innerHeight,high=()=>short()?74:104;
const chart=(bad,H)=>`<svg class="dots" viewBox="0 0 ${W} ${H}" role="img" aria-label="The best blade angle for each speed, and the blades now"><polygon points="${band(H)}" style="fill:#35dfc04d;stroke:#35dfc0;stroke-width:1"/><line x1="${X(0)}" x2="${X(top)}" y1="${H-21}" y2="${H-21}"/><line x1="${X(0)}" x2="${X(0)}" y1="4" y2="${H-21}"/><text x="${X(0)+8}" y="13">Edge-on</text><text x="${X(0)+8}" y="${H-26}">Flat</text><text x="${X(5)}" y="${Y(44,H)}" style="fill:#35dfc0">Best angle</text><text x="${X(top)}" y="${H-3}" text-anchor="end">Rotor speed</text><circle r="6" class="${bad?'bad':''}" style="transform:translate(calc(var(--x)*1px),calc(var(--y)*1px));stroke:#060e14;stroke-width:2"/></svg>`;
const pct=(a,b)=>`left:${(a/last*100).toFixed(2)}%;width:${((b-a)/last*100).toFixed(2)}%`,lanes=`<div class="lanes"><p>Ours<span><i class="bad" style="${pct(0,ours)}"></i><i style="${pct(ours,last)}"></i></span></p><p>Shop<span><i class="bad" style="${pct(0,theirs)}"></i><i style="${pct(theirs,last)}"></i></span></p><u></u></div>`;

export async function make(ctx){
 const L=await makeRidge(ctx,{twin:[-104,34]}),B=await makeHub(L,{first:'fresh'}),{sc,hero,twin}=L,{A}=B,{eye,sound:snd}=ctx,far=9000,[sx,sy,sz]=seat;
 let sim=start();hero.pitch=twin.pitch=90*rad;twin.angle=.5;sc.updateMatrixWorld(true);
 const st={at:'show',t:0,lift:1,auto:0,d:0,want:0,v:0,help:0,on:0,told:0,bad:0,struggle:0,days:ours,seen:'show',done:false,ours:1,shop:0};

 // Where the camera stands.
 const inHub=(e,a,fov,m)=>({eye:B.at(A,...e),at:B.at(A,...a),fov,far,up:.31,tall:.68,under:true,...m});
 const wide=(e,a,fov,up,tall,x=0)=>Object.assign(shotOf(e,a,fov),{far,up,tall,get shift(){return nudge(x)}});
 const shots={show:inHub([sx-.07,sy+.07,.80],[sx,sy+.004,.27],27),near:inHub([sx-.1,sy+.09,.68],[sx+.012,sy+.004,sz],27,{near:.02}),work:inHub([.40,.39,1.32],[.585,.478,0],33),nose:shotOf([-17,3,31],[0,-1,0],36,{far,up:.28,tall:.8}),
  front:wide([-66,-20,176],[10,-7,-4],38,.33,1.1),ridge:wide([-104,26,318],[74,-16,-60],34,.24,1.35),wait:wide([58,-4,331],[-52,-26,16],33,.27,1.05,.045)};

 // Arcs of light behind the blade tips. They grow with speed, so the rotor is seen to gather pace.
 const arcs=(M,z=0)=>{const len=1.35,u={k:{value:0},tint:{value:new T.Color(mint)}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float k;uniform vec3 tint;varying vec2 q;void main(){float a=atan(q.y,q.x)/${len.toFixed(2)},r=length(q);float s=pow(max(0.,1.-a/max(k,.02)),1.6)*step(0.,a);gl_FragColor=vec4(tint*1.5,s*k*(.75*smoothstep(44.2,45.2,r)+.055*smoothstep(20.,45.,r)));}`}),g=new T.RingGeometry(18,45.3,64,1,0,len);
  for(let i=0;i<3;i++){const o=new T.Mesh(g,m);o.rotation.z=i*tau/3;o.position.z=z;o.userData.shadow=false;M.rotor.add(o)}return u},trail=arcs(hero),trailB=arcs(twin);
 // The wind: thin pale lines that blow past the rotor.
 const air=(()=>{const n=ctx.small?46:80,p=new Float32Array(n*6),s=new Float32Array(n*4);for(let i=0;i<n;i++){const a=i*2.39996,r=62*Math.sqrt((i+.5)/n),o=(i*.618)%1;for(let e=0;e<2;e++){p.set([Math.cos(a)*r,Math.sin(a)*r,0],i*6+e*3);s.set([o,e],i*4+e*2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('s',new T.BufferAttribute(s,2));const u={t:{value:0},k:{value:0}},o=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute vec2 s;uniform float t;varying float a;void main(){float u=fract(s.x+t*.11);vec3 p=position;p.z=95.-200.*u+s.y*17.;a=sin(u*3.14159)*(1.-s.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;uniform float k;void main(){gl_FragColor=vec4(.62,.8,.86,a*k*.6);}'}));o.frustumCulled=false;o.userData.shadow=false;sc.add(o);return u})();

 // Sound ----------------------------------------------------------------------------
 const wind=snd.hiss({freq:380,q:.4}),swish=snd.hiss({freq:260,q:1}),groan=snd.note({freq:41,partials:[[1,.6],[1.03,.5],[2.1,.3],[3.2,.18],[4.7,.1]],type:'triangle'}),hollow=snd.note({freq:58,partials:[[1,.6],[1.5,.22],[2.02,.16]]}),hum=snd.note({freq:50,partials:[[2,.5],[4,.22],[6,.12],[8,.05]]}),motor=snd.loop('motor',{gain:0});
 const say=(a,b='')=>ctx.say(a,b),go=(k,shot,s=2.4)=>{st.at=k;st.t=0;if(shot){eye.go(shots[shot],s);st.seen=shot}};
 // Hands off, the next thing happens after n seconds of this one.
 const free=()=>ctx.film||ctx.idle()>12,auto=n=>st.t>n&&free(),still=()=>{sim=start();hero.angle=0;st.on=st.help=st.told=st.struggle=0;hero.set(amber)};

 // The acts, in order ------------------------------------------------------------------
 function show(cut){still();Object.assign(st,{lift:1,auto:0,d:0,want:0,lit:0});A.out=1;B.hue(A.sensorLed,amber,1.2);if(cut)eye.cut(shots.show);go('show',cut?null:'show',2.4);st.seen='show';say('The new mount is here, with its proof.','Drag it onto the shaft.')}
 function fit(){if(st.at!=='show')return;go('fit','near',1.8);st.lift=0;snd.play('latch2',{gain:.22});snd.ring({gain:.16});say('It slides on. Four screws hold it.','Same shape as before, made new.')}
 function agree(){go('agree','work',2.6);st.lift=A.out=st.byHand=0;say('Both sensors agree.','Try it yourself: drag the big ring.');B.hue(A.sensorLed,mint)}
 function leave(){go('leave','nose',2.8);st.want=0;say('The brake comes off. Now the wind has to do the work.');snd.play('brake1',{gain:.28});snd.play('release1',{gain:.2,rate:.7})}
 function pitch(){st.seen==='front'?go('pitch'):go('pitch','front',3);st.help=0;say(st.on?'Turn the blades edge-on, and it slows down again.':'Turn the blades into the wind.',st.on?'Drag up or down.':'Drag down. Keep the dot in the mint band.')}
 function running(){go('run','ridge',4.6);st.on=1;hero.set(mint);snd.hit([[196,1.6,.8],[294,1.4,.5],[392,1.2,.3]],{gain:.12,snap:.04});say(`Turning. About ${Math.round(sim.kW/10)*10} kilowatts.`,'All six are turning again.')}
 function compare(){settle();go('compare','wait',3.6);Object.assign(st,{days:ours,play:0,byHand:0,shop:0,end:0});say('Beside it, the same turbine, still waiting for an ordinary shop.','Drag sideways to move the days.')}
 function finish(){st.end=1;say('Same crew, same climb, same weather. Only the wait for the part changed.',`That is about a year of power for ${homes} homes.`);snd.ring({gain:.12});if(!st.done){st.done=true;ctx.stamp(`Running. About ${days} days sooner.`);ctx.done()}}
 // Jump to a turbine that already runs at its full speed for this wind.
 function settle(){if(st.on&&sim.kW>970)return;sim=start();for(let i=0;i<1200;i++){sim.want=best(rpm(sim.w));step(sim,1/30)}st.on=1;hero.set(mint);st.lift=0;A.out=0;B.hue(A.sensorLed,mint)}

 // Changing places by hand.
 const place=()=>'show fit agree'.includes(st.at)?'hub':'leave pitch'.includes(st.at)?'blades':st.at==='run'?'ridge':'wait';
 function stand(v){if(v===place())return;twin.set(amber,v==='wait'?1:0);
  if(v==='hub'){if(st.lift>0)show();else{still();st.d=st.want=0;agree()}}else if(v==='blades'){if(!st.on){st.lift=A.out=0;B.hue(A.sensorLed,mint)}pitch()}else if(v==='ridge'){settle();running()}else compare()}

 // The hand ---------------------------------------------------------------------------
 const flat=new T.Plane(),hit=V(),q=V(),ringAngle=p=>{flat.setFromNormalAndCoplanarPoint(V(-1,0,0),V(1.02,0,0));if(!p.ray.ray.intersectPlane(flat,hit))return null;A.root.worldToLocal(hit);return Math.atan2(hit.y,hit.x)};
 const pull=v=>{st.want=clamp(v,-8,8);st.byHand=1},angle=v=>{st.help=0;sim.want=clamp(v,0,90)},toDay=d=>{st.byHand=1;st.days=clamp(d,0,last)};
 const inBand=()=>Math.abs(sim.angle-best(rpm(sim.w)))<=half+1;
 return {scene:sc,shots,start:'show',limits:{x:.3,y:.18,zoom:.25},st,L,B,length:96,go:{show,fit,agree,leave,pitch,running,compare,settle},sim:()=>sim,
  look:()=>({exposure:1.14,bloom:.075,aperture:place()==='hub'?.006:.0004,maxBlur:.004,vignette:.3,occlusion:place()==='hub'?1:.4}),
  hero:()=>place()==='hub'?B.at(A,sx,sy,sz+.2*st.lift):V(0,0,0),
  focus:c=>place()==='hub'?c.position.distanceTo(B.at(A,sx,sy,st.at==='show'?.3:.08)):300,
  back:{how:'A stopped rotor needs a push. Blades turned part-way catch the wind best at low speed, and flat blades work best once it is moving fast. So the angle has to follow the speed. The start here plays at twice real speed.',
   hard:'Making the part is only one step. The metal needs a certificate, every size needs a record, and a qualified engineer must accept it for that turbine. The owner also needs the right to copy it, and someone has to climb.',
   worth:`About ${Math.round(mwh)} megawatt hours, if the turbine averages a quarter of its rating. At 2024 US wind prices that is roughly $2,000 to $8,000. Modest for one turbine. It gets stronger when one order fixes ${order.turbines===6?'six':order.turbines}.`},
  views:{list:[['hub','Hub'],['blades','Blades'],['ridge','Ridge'],['wait','Waiting']],get:place,set:stand},
  controls:[{id:'fit',type:'button',label:'Fit it',run:()=>{st.auto=1},when:()=>st.at==='show'},
   {id:'ring',type:'range',label:'Turn the blade',min:0,max:8,step:.1,get:()=>+Math.abs(st.want).toFixed(1),set:pull,text:()=>deg(Math.abs(st.d)),when:()=>st.at==='agree'},{id:'brake',type:'button',label:'Release the brake',run:leave,when:()=>st.at==='agree'},
   {id:'angle',type:'range',label:'Blade angle',min:0,max:90,step:1,get:()=>Math.round(sim.want),set:angle,text:()=>Math.round(sim.angle)+'°',when:()=>st.at==='pitch'},{id:'help',type:'button',label:'Show me how',run(){st.help=1;ctx.hint('Part-way first, then flatter as it speeds up.')},when:()=>st.at==='pitch'&&!st.on&&!st.help&&!short()},
   {id:'back',type:'button',label:'Back to the ridge',run:()=>stand('ridge'),when:()=>st.at==='pitch'&&!!st.on},{id:'wait',type:'button',label:'See what waiting costs',run:()=>stand('wait'),when:()=>st.at==='run'},
   {id:'days',type:'range',label:'Days since it stopped',min:0,max:last,step:.1,get:()=>+st.days.toFixed(1),set:toDay,text:()=>'Day '+st.days.toFixed(1),when:()=>st.at==='compare'}],
  rows(){const k=st.at;
   if(k==='show'||k==='fit')return [['Metal','Proven',st.lit>0?'good':''],['Sizes','Every one measured',st.lit>1?'good':''],['Signed off','By an engineer',st.lit>2?'good':'']];
   if(k==='agree'){const d=90-Math.abs(st.d);return [['Motor says',deg(d),'good'],['Blade sensor says',deg(90-Math.abs(st.r?.blade||0)),'good'],['Apart by',deg(st.r?.apart||0),'good']]}
   if(k==='compare'){const d=st.days,w=(a)=>d<a?['Waiting for its part','bad']:[`Turning since day ${a.toFixed(1)}`,'good'],[a,b]=[w(ours),w(theirs)];return [['Part from us',...a],['Ordinary shop',...b],['Energy not made',`${Math.round(lost(clamp(d,ours,theirs)*24-ready.fast)/1000)} MWh`,'bad']]}
   const n=rpm(sim.w),r=[['Rotor',`${n.toFixed(1)} turns a minute`,st.bad?'bad':st.on?'good':''],['Blades',`${Math.round(sim.angle)}°`,st.bad?'bad':inBand()?'good':''],['Power',`${Math.round(sim.kW)} kW`,sim.kW>100?'good':'']];if(k!=='run'&&tight())r.splice(1,1);return k==='run'?[...r,['Turbines turning',`${order.turbines} of ${order.turbines}`,'good']]:r},
  panel(){const k=st.at;if(k==='pitch'||k==='leave')return {html:chart(st.bad,high()),vars:{'--x':X(clamp(rpm(sim.w),0,top)).toFixed(1),'--y':Y(sim.angle,high()).toFixed(1)}};if(k==='compare'&&!short())return {html:lanes,vars:{'--t':(st.days/last).toFixed(4)}};return null},
  pins(){const k=st.at;
   if(k==='show')return [{at:partTop(),text:`New mount, ${P.grams} g`,kind:'good',up:24}];if(k==='agree')return [{at:B.at(A,Math.cos(where.motor)*.76,Math.sin(where.motor)*.76+.05,.34),text:'Counts the motor',up:22},{at:B.at(A,sx,sy-.03,sz+.03),text:'Follows the blade',kind:'good',up:narrow()?70:-64}];
   if(k==='pitch'&&st.bad)return [{at:V(0,3,2),text:'No grip',kind:'bad',up:40}];if(k==='run'&&st.t>4)return [{at:V(0,3.6,-6),text:'Turning',kind:'good',up:46}];
   if(k==='compare')return [{at:V(0,-64,-4),text:'Our part',kind:st.days<ours?'bad':'good',up:24},{at:V(0,-64,-4).add(twin.hubAt),text:'Ordinary shop',kind:st.days<theirs?'bad':'good',up:24}];return []},
  enter(){show(true)},exit(){},
  jump(k){({1:fit,2(){st.lift=A.out=0;agree()},3(){st.lift=A.out=0;pitch()},4(){settle();running()},5:compare}[k]||(()=>show(true)))()},
  grab(p){
   if(st.at==='show'){st.held=1;return {move(p){st.lift=clamp(st.lift-(Math.abs(p.dx)+Math.abs(p.dy))/innerHeight*2,0,1)},up(p){st.held=0;if(p.tap||st.lift<.85)st.auto=1}}}
   if(st.at==='agree'){let was=ringAngle(p);if(was===null)return null;return {move(p){const b=ringAngle(p);if(b===null)return;let k=b-was;if(k>Math.PI)k-=tau;if(k<-Math.PI)k+=tau;was=b;pull(st.want-clamp(k,-.2,.2)/rad)}}}
   if(st.at==='pitch')return {move(p){angle(sim.want-p.dy/innerHeight*130)}};
   if(st.at==='compare')return {move(p){toDay(st.days+p.dx/innerWidth*34)}};return null},
  press(){if(st.at==='run'&&st.t>5)stand('wait')},
  hover:()=>({show:'grab',agree:'grab',pitch:'ns-resize',compare:'ew-resize',run:'pointer'}[st.at]||''),
  key(e){const k=e.key,on=k==='Enter'||k===' ',v=k==='ArrowUp'?1:k==='ArrowDown'?-1:0;if(on){if(st.at==='show')st.auto=1;else if(st.at==='agree')leave();else if(st.at==='run')stand('wait');else return false;return true}
   if(v&&st.at==='agree'){pull(st.want+v*.4);return true}if(v&&st.at==='pitch'){angle(sim.want+v*3);return true}if(v&&st.at==='compare'){toDay(st.days+v*.5);return true}return false},
  update(dt,time){
   st.t+=dt;const k=st.at,inside=place()==='hub';
   // The proof lights up line by line, then the mount goes on and four screws run in.
   if(k==='show'){const n=st.t>4?3:st.t>2.6?2:st.t>1.2?1:0;if(n>st.lit){st.lit=n;snd.tick({gain:.12})}if(auto(7.6))st.auto=1;if(st.auto&&!st.held)st.lift=Math.max(0,st.lift-dt*.75);if(st.lift<=0)fit()}
   if(k==='fit'){st.lit=3;if(st.t>.8){const was=A.out;A.out=Math.max(0,A.out-dt*.45);if(was===1)snd.play('tool1',{gain:.12,rate:1.1})}if(A.out<=0&&!st.tight){st.tight=1;B.hue(A.sensorLed,mint);snd.play('lock1',{gain:.16})}if(st.t>4.4)agree()}else st.tight=0;
   const l=ease(st.lift),b=st.lift>=.99?1:0;A.body.position.set(-.004*l,.21*l,-.012*l);A.body.rotation.set((.16+b*.12*Math.sin(st.t*.8))*l,(.2+b*.16*Math.sin(st.t*.6))*l,.05*l);
   A.screws.forEach((s,i)=>{const u=clamp(A.out*2.2-i*.4,0,1);s.position.copy(s.home);s.position.y+=.05*u*u;s.rotation.y=u*12;s.visible=u<.98});
   // The motor turns the blade five degrees and back, and both sensors follow.
   if(k==='agree'){if(!st.byHand)st.want=st.t>2.4&&st.t<5.6?5:0;else if(auto(3)&&st.t>9)st.want=0;const f=clamp(dt*9,0,1);st.v=(st.want-st.d)*4*f+st.v*(1-f);st.d+=st.v*dt;if(auto(9))leave()}else st.d=damp(st.d,0,4,dt);
   st.r=B.pose(st.d,{cracked:false,loose:st.lift>0?1:0});
   if(k==='leave'){if(st.t>2.5&&st.seen==='nose'){eye.go(shots.front,3);st.seen='front'}if(st.t>4.6)pitch()}
   // The blades and the wind. Until it runs, time passes twice as fast here.
   if(k==='pitch'||k==='run'||k==='compare'){
    const n=rpm(sim.w);if(k==='pitch'&&!st.on&&(st.help||(ctx.film?st.t>1.6:st.t>8&&ctx.idle()>8)))sim.want=best(n);const before=sim.joined,speed=k==='pitch'&&!st.on?2:1;for(let i=0;i<speed*2;i++)step(sim,dt/2);
    if(k==='pitch'&&!st.on){
     st.bad=sim.stall>.45&&sim.angle<24?1:0;st.struggle=st.bad?st.struggle+dt:Math.max(0,st.struggle-dt);
     if(st.struggle>.7&&st.told!==1){st.told=1;say('Too flat, too soon. The wind slips off the blades.','Go back up into the mint band.')}
     if(st.told===1&&!st.struggle&&sim.angle>best(n)-half){st.told=2;say('Now it has grip. Follow the band down.','Flatter as it speeds up.')}
     st.steep=n>1.6&&sim.angle>best(n)+half+4?(st.steep||0)+dt:0;if(st.steep>4&&st.steep-dt<=4)ctx.hint('Too steep now. Go flatter, down into the mint band.')
     if(!before&&sim.joined){hero.set(mint);snd.play('lock2',{gain:.18,rate:.65});ctx.hint(`${joinAt} turns a minute. The generator joins in.`)}
     if(sim.kW>976)running()}
    else{st.bad=0;if(k==='pitch'&&sim.joined!==before)hero.set(sim.joined?mint:amber);if(k==='pitch'&&auto(14))stand('ridge')}}
   if(k==='run'){if(sim.angle>1)sim.want=0;if(auto(9.5))stand('wait')}
   // The days go by. One turns, the other waits for its part.
   if(k==='compare'){twin.root.visible=true;if(!st.byHand&&st.t>3.6&&st.days<last-.6){const was=Math.floor(st.days);st.days=Math.min(last-.6,st.days+dt*1.75);if(Math.floor(st.days)>was)snd.tick({gain:.08})}else if(st.byHand&&free()&&st.days<last-.6)st.days+=dt*2;
    const a=st.days>=ours,c=st.days>=theirs;if(a!==st.was?.[0]||c!==st.was?.[1]){hero.set(a?mint:amber);twin.set(c?mint:amber);if(st.was&&c)snd.play('release1',{gain:.14,rate:.8});st.was=[a,c]}st.ours=damp(st.ours,a?1:0,1.6,dt);st.shop=damp(st.shop,c?1:0,1.6,dt);if(c&&!st.end&&(st.over=(st.over||0)+dt)>1.2)finish()}
   else{st.was=null;st.over=0;st.ours=1;twin.root.visible=false}
   if(k==='compare'){hero.angle+=dt*st.ours*cruise*tau/60;hero.pitch=(1-st.ours)*90*rad;twin.angle+=dt*st.shop*cruise*tau/60;twin.pitch=(1-st.shop)*90*rad}else{hero.angle+=sim.turned-(st.turned??0);hero.pitch=sim.angle*rad}st.turned=sim.turned;
   const n=rpm(sim.w)/cruise,out=!inside;trail.k.value=out?k==='compare'?st.ours*.9:smoothstep(n,.02,1)*.9:0;trail.tint.value.setHex(st.bad?amber:mint);trailB.k.value=st.shop*.9;air.t.value=time;air.k.value=damp(air.k.value,k==='pitch'||k==='leave'?1:0,1.6,dt);
   L.update(dt);B.root.visible=eye.cam.position.length()<16;L.tick();
   const run=k==='compare'?st.ours:n;wind.set({gain:inside?.012:.05,freq:360+80*Math.sin(time*.4)});swish.set({gain:inside?0:.05*run*Math.pow(.5+.5*Math.cos(hero.angle*3),3),freq:240+160*run});groan.set({gain:st.bad?.05*sim.stall:0});hollow.set({gain:inside?.022:0});hum.set({gain:inside?0:.02*clamp(sim.kW/900,0,1)});motor.set({gain:k==='agree'?Math.min(.16,Math.abs(st.v)*.05):k==='pitch'&&Math.abs(sim.want-sim.angle)>.4?.05:0,rate:1.2})}
 };
 function partTop(){A.body.updateWorldMatrix(true,false);return A.body.localToWorld(V(-.01,.03,-.043))}
}
