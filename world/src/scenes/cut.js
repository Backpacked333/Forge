import * as T from 'three';
import {dress,room} from '../engine/surfaces.js';
import {shotOf} from '../engine/camera.js';
import {makeInside,MM} from './inside.js';
import {at as hear,listen,least,most,step,spacing} from '../sim/chatter.js';

// Cut it. First the block is cleared, then the one surface that matters is cut
// by ear: the cutter screams, the wall ripples, and the visitor turns the speed
// until it goes quiet. Speeds and notes come from sim/chatter.js.
const N=4096,seatOp=47,resume=32,tau=Math.PI*2,clamp=T.MathUtils.clamp;
export async function make(ctx){
 const M=await makeInside(ctx),{scene:sc,S,R,L}=M,C=M.bits.rough;
 // The seat wall and the rim remember every speed. One row of numbers a degree-tenth:
 // shake, wave phase, tooth phase, cut or not. A second row holds the ripple.
 const rec=new Float32Array(N*4*2),recT=new T.DataTexture(rec,N,2,T.RGBAFormat,T.FloatType);recT.magFilter=recT.minFilter=T.NearestFilter;recT.wrapS=T.RepeatWrapping;recT.needsUpdate=true;
 const seat=new T.Group();seat.position.y=16*MM;sc.add(seat);
 const uni={rec:{value:recT},head:{value:0}},pick='vec4 recAt(float a,float row){return texelFetch(rec,ivec2(int(mod(a*'+(N/tau).toFixed(5)+','+N+'.)),int(row)),0);}';
 const wallG=(()=>{const n=720,p=[],ix=[],own=[];const rows=[[0,0],[.06,0],[.12,0],[.12,1]];for(let i=0;i<=n;i++)for(const [y,o] of rows){const a=i/n*tau;p.push(Math.cos(a),y,-Math.sin(a));own.push(a,o)}for(let i=0;i<n;i++)for(let r=0;r<rows.length-1;r++){const a=i*rows.length+r,b=a+rows.length;ix.push(a,a+1,b,b,a+1,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('polar',new T.Float32BufferAttribute(own,2));g.setIndex(ix);g.computeVertexNormals();return g})();
 const wallM=new T.MeshStandardMaterial({color:0xd3d6d8,metalness:1,roughness:.1,side:T.DoubleSide});
 dress(wallM,{wear:.1,tint:.03,scale:.8,key:'seat',uniforms:uni,flatOwn:true,vertexHead:'attribute vec2 polar;uniform highp sampler2D rec;varying vec2 vPolar;varying float vUp;'+pick,
  vertex:`vec4 c=recAt(polar.x,0.);float rr=polar.y>.5?.2125:mix(.2072,.2098,c.w);vec3 transformed=vec3(position.x*rr,position.y,position.z*rr);vPolar=vec2(polar.x,position.y);vUp=polar.y;`,
  fragmentHead:'varying vec2 vPolar;varying float vUp;uniform highp sampler2D rec;'+pick,
  fragment:`if(vUp<.001){vec4 c=recAt(vPolar.x,0.),d=recAt(vPolar.x,1.);vec3 inw=normalize((viewMatrix*vec4(-cos(vPolar.x),0.,sin(vPolar.x),0.)).xyz);normal=inw;
    float rr=roughnessFactor,amp=d.y;float p=d.x+vPolar.y*100./5.1;if(amp>0.)normal=ripple(normal,p,amp,rr,1.);normal=ripple(normal,p*.37+vPolar.y*61.,amp*.5,rr,1.);
    // Rough stock left from the first pass: dull, with the big cutter's lines.
    rr=mix(rr+d.z,.46,1.-c.w);diffuseColor.rgb*=mix(1.,.7,1.-c.w);roughnessFactor=rr;}else{normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);roughnessFactor=.3;}`});
 const wall=new T.Mesh(wallG,wallM);wall.receiveShadow=true;wall.frustumCulled=false;seat.add(wall);
 // The rim works as a chart. Each line is the cutter's own ring, 50 times too big.
 const rimM=new T.MeshStandardMaterial({color:0xc6c9cb,metalness:1,roughness:.3});
 dress(rimM,{wear:.2,tint:.04,scale:2,key:'rim',uniforms:uni,flatOwn:true,fragmentHead:'uniform highp sampler2D rec;uniform float head;vec3 gInk=vec3(0.);'+pick,lit:'totalEmissiveRadiance+=gInk*1.5;',
  fragment:`{float a=atan(-vOwn.z,vOwn.x);if(a<0.)a+=6.283185;float r=length(vOwn.xz)*100.;vec4 c=recAt(a,0.);
    normal=ripple(normal,(r-21.)/.42,.00004,roughnessFactor,faceDirection);
    if(c.w>.5){float h=min(2.,c.x*.034),y=24.-h*cos(6.283185*c.y),s=h*6.283185*recAt(a,1.).w,e=abs(r-y)/sqrt(1.+s*s),px=fwidth(r)*.7,ink=1.-smoothstep(.12-px,.12+px,e);
     float tk=abs(fract(c.z+.5)-.5)*11.6;ink=max(ink,(1.-smoothstep(.13-px,.13+px,tk))*step(25.7,r)*step(r,26.9));
     float age=fract((head-a)/6.283185);ink*=1.-.75*smoothstep(.55,1.,age);float loud=smoothstep(1.,14.,c.x);diffuseColor.rgb*=1.-ink;gInk=mix(vec3(.02,.9,.66),vec3(1.3,.36,.05),loud)*ink;}}`});
 const rim=new T.Mesh(new T.RingGeometry(.2125,.2695,220,1).rotateX(-Math.PI/2),rimM);rim.position.y=.1206;rim.receiveShadow=true;seat.add(rim);
 // The speed ring on the spindle nose, with the scale engraved on it.
 const dialT=(()=>{const c=document.createElement('canvas');c.width=4096;c.height=256;const g=c.getContext('2d');g.fillStyle='#15171a';g.fillRect(0,0,4096,256);g.fillStyle=g.strokeStyle='#dff7f1';g.textAlign='center';g.font='600 104px Manrope,Arial';for(let v=least;v<=most;v+=250){const x=(v-least)/(most-least)*3700+198,big=v%1000===0;g.fillRect(x-(big?5:3),0,big?10:5,big?78:44);if(big)g.fillText(v/1000,x,188)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
 const dial=new T.Group();M.head.add(dial);const dialM=new T.MeshStandardMaterial({map:dialT,metalness:.2,roughness:.42});dress(dialM,{wear:.25,scale:6,key:'dial'});
 const collar=new T.Mesh(new T.CylinderGeometry(.33,.33,.17,96,1,true),dialM);collar.castShadow=true;dial.add(collar);
 const mark=new T.Mesh(new T.ConeGeometry(.022,.05,3),new T.MeshStandardMaterial({color:0,emissive:0x35dfc0,emissiveIntensity:1.6}));mark.rotation.z=Math.PI;M.head.add(mark);
 for(const y of [-.09,.09]){const o=new T.Mesh(new T.TorusGeometry(.33,.012,10,96).rotateX(Math.PI/2),M.holder.material||wallM);o.position.y=y;o.castShadow=true;dial.add(o)}

 const st={part:'clear',rpm:10500,want:10500,theta:1.2,wave:0,tooth:0,last:-1,hold:0,turned:false,auto:0,tries:[],ear:0,slow:0,seen:{}};let H=hear(st.rpm);
 // Sound: the teeth going by, the scream, air and chips.
 const snd=ctx.sound,teeth=snd.note({partials:[[1,.5],[2,.3],[3,.22],[4,.12],[5,.08],[6,.05]],type:'sine'}),scream=snd.note({partials:[[1,1],[1.0016,.6]],type:'triangle'}),side=[snd.note({}),snd.note({}),snd.note({}),snd.note({})],air=snd.hiss({freq:2600,q:.5}),hum=snd.loop('spindle',{gain:0}),rough=snd.loop('cut',{gain:0});
 function voice(){
  const seatOn=st.part==='seat',f=st.rpm/20,a=seatOn&&st.cut?H.shake:0,g=a>1.5?Math.min(.34,.05+.2*Math.pow(a/60,.6)):0,fc=H.note||1880,k=st.slow?.45:1;
  teeth.set({freq:f*k,gain:seatOn&&st.cut?.035:.0});scream.set({freq:fc*k,gain:g*.5},g?.04:.09);side.forEach((n,i)=>n.set({freq:Math.abs(fc+[f,-f,2*f,-2*f][i])*k,gain:g*[.16,.2,.06,.08][i]},g?.04:.09));
  air.set({gain:seatOn?.02:.035});hum.set({gain:.12,rate:.6+st.rpm/20000});rough.set({gain:st.part==='clear'&&R.playing?.32:st.part==='end'?.2:0,rate:1})
 }
 function speed(n,byHand){n=clamp(Math.round(n/step)*step,least,most);if(n===st.want)return;st.want=n;if(byHand){st.turned=true;st.ear=0;L.on=0;st.hold=0}snd.tick({gain:.07});H=hear(n)}
 // The cutter goes round the seat and writes down what happens.
 function circle(dt){
  const w=st.slow?.05:tau/3.4,dth=-w*dt,a0=st.theta;st.theta+=dth;const n=Math.max(1,Math.ceil(Math.abs(dth)*N/tau)+1),rip=spacing(st.rpm,H.note||0);
  if(!st.cut)return;let lo=N,hi=0;
  for(let i=0;i<n;i++){const a=a0+dth*(i+1)/n,k=((Math.floor(a/tau*N)%N)+N)%N,dT=Math.abs(dth)/n*13/tau;st.tooth+=dT;st.wave+=dT*H.rings;st.run=(st.run||0)+Math.abs(dth)/n*21/Math.max(.24,rip);
   const o=k*4;rec[o]=H.shake;rec[o+1]=st.wave%1;rec[o+2]=st.tooth%1;rec[o+3]=1;const p=(N+k)*4;rec[p]=st.run%64;rec[p+1]=H.shake>1.5?.000035+.0000022*Math.min(120,H.shake):0;rec[p+2]=H.shake>1.5?.05+Math.min(.12,H.shake/900):0;rec[p+3]=H.rings*13/tau/24}
  recT.needsUpdate=true;uni.head.value=((st.theta%tau)+tau)%tau;
  const r=15,x=Math.cos(st.theta)*r,y=Math.sin(st.theta)*r,j=Math.min(1.1,H.shake*.011);M.tip=[x+(Math.random()-.5)*j,y+(Math.random()-.5)*j,16.05];
  st.owed=(st.owed||0)+dt*(st.slow?6:ctx.small?34:80);while(st.owed>1){st.owed--;M.throwChip([x,y,17+Math.random()*9],Math.sin(st.theta),-Math.cos(st.theta),6)}
 }
 // On a tall screen the words sit under the picture, so the part moves up and the camera stays inside the mill.
 const up=.19,shots={
  wide:shotOf([2.6,2.1,4.4],[0,.3,0],34,{shift:[.07,.02],up,tall:-.12}),low:shotOf([-1.15,.62,1.45],[.05,.14,0],32,{shift:[.05,0],up,tall:.2}),
  seat:shotOf([.34,1.06,1.06],[0,.3,0],38,{shift:[.04,-.09],up:.28,tall:.35}),end:shotOf([-.72,.86,1.72],[0,.1,0],29,{shift:[.06,-.03],up,tall:.4})};
 const show=v=>{seat.visible=v;dial.visible=mark.visible=v;if(v){C.scale.set(12,12.6,12)}};show(false);
 function begin(){
  // Everything but the last ring of metal in the seat, and the fine work after it.
  st.part='seat';st.scream=0;M.jump(M.before(resume));for(let a=0;a<64;a++){const p=k=>[16*Math.cos(tau*k/64),16*Math.sin(tau*k/64)],u=p(a),v=p(a+1);S.sweep('rough',...u,...v,16)}
  R.playing=false;show(true);R.clear=.3;M.opNow=4;st.cut=true;ctx.eye.limit({x:.5,y:.3,zoom:.35});ctx.eye.go(shots.seat,2.6);
  ctx.say('Now the seat. Listen to it.','Turn the ring on the spindle until it goes quiet.')
 }
 function finish(){
  if(st.part==='end')return;st.part='end';show(false);R.clear=0;st.cut=false;L.on=0;M.jump(M.before(resume));
  for(let a=0;a<64;a++){const p=k=>[16*Math.cos(tau*k/64),16*Math.sin(tau*k/64)],u=p(a),v=p(a+1);S.sweep('rough',...u,...v,16)}
  R.speed=26;R.playing=true;ctx.eye.go(shots.end,3);ctx.say('Half the block is chips already. Is the seat the right size?','Next, measure it before letting go.');ctx.done()
 }
 // FORGE does what the visitor did, by ear: three tries.
 function forge(){st.turned=true;st.tries=listen(10500);st.ear=1;st.wait=0;st.hold=0;L.on=1;speed(st.tries[0]);ctx.say('FORGE listens to the note.','It works out which speed puts the teeth in step.')}
 const lines={
  loud:['Each tooth cuts the wave the last tooth left.','Keep turning. The rim draws the shaking 50 times too big.'],
  slower:['Slower made it louder.','Try the other way.'],
  trap:['Quiet, but the cutter bends. The seat is 0.05 mm too big.','Find a quiet speed that cuts to size.'],
  right:['Three rings between teeth. In step.','The wall turns to mirror.'],
  small:['Quiet, but only in a narrow gap.','There is a faster quiet speed.']};
 const tell=k=>{if(st.said!==k){st.said=k;ctx.say(...lines[k])}};
 return {scene:sc,shots,start:'wide',limits:{x:.7,y:.35,zoom:.35},M,st,R,S,look:()=>({aperture:st.part==='seat'?.022:.03,maxBlur:.014,exposure:st.part==='end'?.86:1.12,bloom:.04}),
  hero:()=>new T.Vector3(0,.15,0),
  back:{how:'The cutter bends and rings like a tuning fork. If the ring is out of step with the teeth, each tooth cuts a thicker and a thinner chip, and that shakes it more. The cell hears the note, works out the speed that fits, and tries again.',
   hard:'The note changes with every cutter, holder and length sticking out, and a thin wall rings too. Quiet isn’t enough either. One quiet speed here pushes the wall 0.025 mm out of place. Sound, size and time have to agree.',
   worth:'Shops often slow everything down to be safe. Starting at the right speed gives a better wall in less time, and the cell keeps what it heard for the next job with that cutter.'},
  rows(){if(st.part!=='seat')return [['Block',st.part==='end'?'Half cut away':'Clearing'],['Seat','Not cut yet']];const loud=H.shake>1.5;return [['Cutter',loud?'Screaming':'Quiet',loud?'bad':'good'],['Rings between teeth',H.rings.toFixed(2),Math.abs(H.rings-Math.round(H.rings))<.06?'good':''],['Wall pushed out by',`${(Math.abs(H.wall)/1000).toFixed(3)} mm`,Math.abs(H.wall)>25?'bad':'']]},
  controls:[{id:'speed',type:'range',label:'Spindle speed, turns a minute',min:least,max:most,step,get:()=>st.want,set:v=>{if(st.part!=='seat')begin();speed(v,true)},text:()=>st.want.toLocaleString('en-US')},
   {id:'forge',type:'button',label:'Let FORGE listen',run(){if(st.part!=='seat')begin();forge()}},{id:'finish',type:'button',label:'Finish the part',run:finish}],
  enter(){M.enter();M.restart();R.speed=ctx.still?200:34;R.playing=true;R.wave=0;st.part='clear';ctx.say('Big cutters clear most of the metal first.','Sped up. The path is a real one, worked out from the part.');if(!ctx.still)ctx.eye.go(shots.low,9)},
  jump(t){if(t<0){begin();return}M.jump(t)},begin,finish,forge,speed,
  grab(p){
   if(st.part!=='seat')return null;const on=p.ray.intersectObjects([collar,M.spindle,M.holder],true)[0];
   if(on){const from=st.want,x=p.px;return {move:q=>speed(from+(q.px-x)*(ctx.small?17:9),true)}}
   if(p.ray.intersectObject(C,true)[0]){st.slow=1;ctx.hint('Slowed 300 times. The scream is really this fast.');return {up(){st.slow=0}}}
   return null},
  hover(p){return st.part==='seat'&&p.ray.intersectObjects([collar,M.spindle,M.holder],true)[0]?'ew-resize':''},
  key(e){if(st.part!=='seat')return false;const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d){speed(st.want+d*(e.shiftKey?500:100),true);return true}if(e.key==='Enter'){forge();return true}return false},
  press(){if(st.part==='clear')begin()},
  focus:cam=>cam.position.distanceTo(st.part==='seat'?v.set(0,.24,-.12):v.set(clamp(M.tip[0]*MM*.7,-.4,.4),.2,clamp(-M.tip[1]*MM*.7,-.2,.42))),
  update(dt){
   st.rpm+=(st.want-st.rpm)*Math.min(1,dt*9);
   if(st.part!=='seat'&&R.playing){M.advance(dt*R.speed);if(st.part==='clear'&&M.time>=M.before(resume)-.5)begin();if(st.part==='end'&&M.time>=M.run.total-1)R.playing=false}
   if(st.part==='seat'){
    circle(dt);const quiet=H.shake<1.5&&Math.abs(st.rpm-st.want)<60;st.hold=quiet?st.hold+dt:0;
    dial.rotation.y=-((st.rpm-least)/(most-least)*3700+198)/4096*tau;const face=Math.atan2(ctx.eye.cam.position.x-M.head.position.x,ctx.eye.cam.position.z-M.head.position.z);dial.rotation.y+=face-Math.PI/2+Math.PI/2;mark.position.set(Math.sin(face)*.345,dial.position.y+.13,Math.cos(face)*.345);
    if(st.ear){st.wait+=dt;if(st.wait>1.9){st.wait=0;if(st.ear<st.tries.length)speed(st.tries[st.ear++]);}L.at.set(M.tip[0]*MM,.24,-M.tip[1]*MM)}
    if(st.turned&&!st.ear&&!quiet)tell(st.want<10000&&H.shake>45?'slower':'loud');
    if(st.hold>1.1){if(H.wall<-15)tell('trap');else if(st.want<9100)tell('small');else{if(st.said!=='right'){tell('right');ctx.stamp(`Cut quietly, ${(Math.round(st.want/50)*50).toLocaleString('en-US')} turns a minute`);ctx.store.speed=st.want;ctx.done();if(st.ear)ctx.say('FORGE listened three times, on metal it was removing anyway.','Now it knows the speed for this cutter.')}st.good=(st.good||0)+dt;if(st.good>7)finish()}}
    else if(!quiet)st.good=0;
    st.scream=(st.scream||0)+dt;if(!st.turned&&!st.ear&&ctx.idle()>13&&st.scream>8)forge() // hear it first
   }
   voice();M.pose(dt*(st.slow?.03:1));dial.position.y=.62;M.chipsOn(Math.min(dt,.033)*(st.slow?.12:1));M.upload();M.update(dt)
  }}
}
const v=new T.Vector3();
