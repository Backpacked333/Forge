import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {shotOf} from '../engine/camera.js';
import {surface,dress} from '../engine/surfaces.js';
import {model} from '../engine/load.js';
import {makeShop,L,U,bench,feetCode} from './weeks-shop.js';
import {names,tracks,end,where,finished,worked,clockOf,dayOf,weekend,open,dust,turnsAt,hourAt,fastest,coast,counted,cutMinutes,parts} from '../sim/weeks.js';
// Three weeks. One order for one shop. The visitor drags the sun; the block only
// moves when somebody has time for it. Then the same order again, nobody waiting.
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,ease=t=>t*t*(3-2*t),V=(...a)=>new T.Vector3(...a),pick=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
const lane=i=>-6.4+3.1*i,label=['PRICE','PLAN','HOLD','PROGRAM','CUT','CHECK','SHIP'],days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const waits=['It is waiting for a price.','It is waiting for someone to plan it.','It is waiting for someone to decide how to hold it.','It is waiting for a programmer.','It is waiting for a free mill.','It is waiting to be measured.','It is waiting for the van.'];
const place=stop=>stop===4.5?V(lane(4)+7.5,13.6,11):stop===7?V(lane(6),bench.top+.16,-1.35):V(lane(stop),bench.top,.9);
const stops=[0,1,2,3,4,4.5,5,6,7];

export async function make(ctx){
 const [shop,people,part]=await Promise.all([makeShop(ctx),model('weeks-people.glb'),model('part.glb')]),sc=shop.scene,{S,D}=shop;shop.dressed(people.scene);
 const own=(name,o)=>shop.lit(surface(name,{shop:2,...o})),flat=(w,h,draw,k=1)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const again=(...a)=>{g.save();draw(g,...a);g.restore();t.needsUpdate=true};again();return {t,again}};
 const paper=(map,o={})=>{const m=new T.MeshStandardMaterial({map,roughness:.85,...o});dress(m,{tint:.08,scale:.5,key:'paper'});return shop.lit(m)};

 // The bench: seven places, painted once and worn since.
 const mark=(text,w,h)=>{const {t}=flat(w*64,h*64,g=>{g.clearRect(0,0,w*64,h*64);g.fillStyle='#fff';g.font=`800 ${h*50}px "Plex",ui-monospace,monospace`;g.textAlign='center';g.textBaseline='middle';g.setTransform(1,0,0,1,0,0);const s=Math.min(1,(w*64*.94)/(g.measureText(text).width||1));g.translate(w*32,h*34);g.scale(s,1);g.fillText(text,0,0);g.globalCompositeOperation='destination-out';g.setTransform(1,0,0,1,0,0);for(let i=0;i<260;i++){g.globalAlpha=.25+.75*pick(i,3);g.beginPath();g.ellipse(pick(i,1)*w*64,pick(i,2)*h*64,1+pick(i,4)*3.2,.6+pick(i,5)*1.2,pick(i,6)*3,0,7);g.fill()}});return t};
 const paint=map=>{const m=new T.MeshStandardMaterial({color:0xd9d2bf,map,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false});dress(m,{key:'paint2'});return shop.lit(m)};
 {const post=new T.CylinderGeometry(.035,.035,.62,10),steel=own('steel',{scale:.8}),plate=new RoundedBoxGeometry(1.95,.52,.05,2,.02),rail=new T.Mesh(new T.CylinderGeometry(.075,.075,24.6,16),steel);rail.rotation.z=Math.PI/2;rail.position.set(4.1,bench.top+.72,-3.45);rail.castShadow=rail.receiveShadow=true;sc.add(rail);
  const signs=label.map((t,i)=>{const {t:map}=flat(390,104,g=>{g.fillStyle='#e8e4d6';g.fillRect(0,0,390,104);g.strokeStyle='#1c3a33';g.lineWidth=7;g.strokeRect(9,9,372,86);g.fillStyle='#16201d';g.font='800 56px Manrope,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,195,55);g.fillStyle='#5b2f16';for(let k=0;k<26;k++){const e=pick(i*31+k,1)>.5;g.globalAlpha=.75;g.beginPath();g.ellipse(e?pick(i*31+k,2)*390:(pick(i*31+k,3)>.5?390:0),e?(pick(i*31+k,4)>.5?104:0):pick(i*31+k,2)*104,2+pick(i*31+k,5)*7,1+pick(i*31+k,6)*5,0,0,7);g.fill()}});
   const m=new T.Mesh(plate,own('steel',{scale:.8})),f=new T.Mesh(new T.PlaneGeometry(1.9,.48),paper(map,{roughness:.3})),p=new T.Mesh(post,steel);f.position.z=.027;m.add(f);p.position.set(0,-.4,-.05);m.add(p);m.position.set(lane(i),bench.top+1.42,-3.42);m.rotation.x=-.07;m.traverse(o=>{o.castShadow=o.receiveShadow=true});sc.add(m);return m})}
 {const {t}=flat(16,512,g=>{g.fillStyle='#fff';g.fillRect(4,0,8,512);g.globalCompositeOperation='destination-out';for(let i=0;i<240;i++){g.globalAlpha=pick(i,9);g.fillRect(pick(i,1)*16,pick(i,2)*512,3+pick(i,3)*5,1+pick(i,4)*5)}}),lm=paint(t),lg=new T.PlaneGeometry(.09,6);for(let i=0;i<=7;i++){const m=new T.Mesh(lg,lm);m.rotation.x=-Math.PI/2;m.position.set(lane(i)-1.55,bench.top+.011,.1);m.receiveShadow=true;sc.add(m)}}

 // Our block, before and after, and nineteen others like it.
 const carry=new T.Group();sc.add(carry);
 const dusty={blockDust:{value:0}},rawM=shop.lit(surface('alu',{shop:3,rough:.38,wear:.2,tint:.05,brush:.9,scale:9,uniforms:dusty,key:'raw',fragmentHead:'uniform float blockDust;',
  fragment:/* glsl */`{vec3 a=abs(vOwnN);float saw=a.x>.7?vOwn.z:a.z>.7?vOwn.x:0.;if(saw!=0.){float w=sin((vOwn.y+saw*.06)*5200.)*.5+.5;roughnessFactor=mix(roughnessFactor,.62,.5+.3*w);diffuseColor.rgb*=.8+.12*w;}
   float up=smoothstep(.7,.97,normalize(vOwnN).y),d=clamp(blockDust*(.7+.6*g2.r)*(.75+.5*hash2(floor(vSpot.xz*42.))),0.,1.)*up;d*=.75+.4*smoothstep(.3,.7,g1.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.41,.36),d*.8);roughnessFactor=mix(roughnessFactor,.97,min(1.,d*1.3));metalnessFactor*=1.-d*.92;}`}));
 const raw=new T.Mesh(new RoundedBoxGeometry(.116,.037,.092,2,.0009).translate(0,.0185,0),rawM);raw.scale.setScalar(U);
 const chalk=(()=>{const {t}=flat(300,240,g=>{g.clearRect(0,0,300,240);g.strokeStyle=g.fillStyle='#fff';g.font='700 62px "Segoe Print","Bradley Hand","Marker Felt",Manrope,Arial';g.textAlign='center';g.rotate(-.05);g.fillText('BM-110',140,110);g.font='600 40px "Segoe Print","Bradley Hand","Marker Felt",Manrope,Arial';g.fillText('1 of 20',150,170);g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.globalAlpha=.7*pick(i,3);g.fillRect(pick(i,1)*300,pick(i,2)*240,2,1.4)}});const m=new T.Mesh(new T.PlaneGeometry(.075,.06),paint(t));m.material.color.setHex(0x16181c);m.rotation.x=-Math.PI/2;m.position.set(0,.0373,0);return m})();raw.add(chalk);
 const shiny=shop.lit(surface('machined',{shop:4})),done=new T.Mesh(part.parts.mount.geometry,shiny);done.scale.setScalar(U);done.position.y=.02;for(const m of [raw,done]){m.castShadow=m.receiveShadow=true;carry.add(m)}
 const few=new T.InstancedMesh(people.parts.mountLow.geometry,shop.lit(surface('machined',{shop:5,marks:0})),parts-1);few.castShadow=few.receiveShadow=true;few.frustumCulled=false;sc.add(few);
 // Other people's work, ahead of ours.
 const slots=[[-.86,-1.55],[.02,-1.75],[.88,-1.5],[-.8,-2.75],[.1,-2.85],[.92,-2.7],[-.4,-1.65,1],[.5,-2.8,1]],kinds=[[new RoundedBoxGeometry(.074,.042,.062,2,.0008).translate(0,.021,0),'alu'],[new RoundedBoxGeometry(.062,.058,.07,2,.0008).translate(0,.029,0),'steel'],[new T.CylinderGeometry(.034,.034,.05,40).translate(0,.025,0),'cast'],[new RoundedBoxGeometry(.08,.026,.066,2,.0008).translate(0,.013,0),'brass'],[new T.CylinderGeometry(.027,.027,.072,36).translate(0,.036,0),'bright']],tall=[.42,.58,.5,.26,.72];
 const others=kinds.map(([g,n])=>{const m=new T.InstancedMesh(g,own(n,{wear:.22,tint:.05}),56);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return m}),M4=new T.Matrix4(),qq=new T.Quaternion(),e3=new T.Euler(),one=V(U,U,U),v=V(),v2=V();let queueKey='';
 function queues(h,quick){
  const w=where(h,quick),n=label.map((_,i)=>{if(quick)return 0;if(i===w.i&&!w.done)return w.waits?Math.min(8,Math.ceil(7*(w.step.start-h)/(w.step.start-w.step.from))):0;return 3+Math.floor(5.9*pick(i,Math.floor(worked(h)/2.6+i*.37)))});const key=n.join();if(key===queueKey)return;queueKey=key;
  const used=kinds.map(()=>0);n.forEach((c,i)=>{for(let k=0;k<c;k++){const s=slots[k],a=Math.floor(pick(i*8+k,5)*4.999),up=s[2]?bench.top+Math.max(tall[Math.floor(pick(i*8,5)*4.999)],tall[Math.floor(pick(i*8+1,5)*4.999)],tall[Math.floor(pick(i*8+3,5)*4.999)],tall[Math.floor(pick(i*8+4,5)*4.999)]):bench.top;if(s[2]&&pick(i,k)<.4)continue;e3.set(0,(pick(i,k+20)-.5)*.7,0);M4.compose(v.set(lane(i)+s[0]+(pick(i,k+9)-.5)*.1,up,s[1]+(pick(k,i+4)-.5)*.12),qq.setFromEuler(e3),one);others[a].setMatrixAt(used[a]++,M4)}});
  others.forEach((m,i)=>{m.count=used[i];m.instanceMatrix.needsUpdate=true})
 }
 // The box they leave in.
 const box=new T.Group(),card=own('card',{scale:.6});{const b=(w,h,d,x,y,z,rx=0,rz=0)=>{const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.012),card);m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=m.receiveShadow=true;box.add(m)};const w=2.5,d=2.0,h=1.25,t=.035;b(w,t,d,0,.02,0);b(w,h,t,0,h/2,d/2);b(w,h,t,0,h/2,-d/2);b(t,h,d,w/2,h/2,0);b(t,h,d,-w/2,h/2,0);b(w,t,.8,0,h-.1,d/2+.37,.55);b(w,t,.8,0,h+.16,-d/2-.33,-.5);b(.75,t,d,w/2+.28,h-.22,0,0,-.75);b(.75,t,d,-w/2-.28,h-.22,0,0,.75)}box.position.set(lane(6),bench.top,-2.15);box.rotation.y=.05;sc.add(box);
 let fewKey='';function stack(n,boxed){const key=n+'/'+boxed;if(key===fewKey)return;fewKey=key;for(let i=0;i<parts-1;i++){const on=i<n;if(boxed)M4.compose(v.set(lane(6)-.72+(i%3)*.72,bench.top+.06+Math.floor(i/6)*.33,-2.6+Math.floor(i%6/3)*.9),qq.identity(),v2.setScalar(on?U*.62:0));else{e3.set(0,Math.PI/2+(pick(i,2)-.5)*.05,0);M4.compose(v.set(lane(4)-.92+(i%3)*.92,bench.top+Math.floor(i/6)*.285,-1.35-Math.floor(i%6/3)*1.2),qq.setFromEuler(e3),v2.setScalar(on?U:0))}few.setMatrixAt(i,M4)}few.instanceMatrix.needsUpdate=true}

 // The sheet that travels with the job: pencil for waiting, ink for work. The
 // second go is drawn over it in red.
 const board=shop.piece('board'),mm=4.6,PW=210,PH=297,rowY=i=>84+i*19.5,dayX=d=>46+d*10;
 const sheet=flat(PW,PH,(g,h=0,q=-1,note=0)=>{
  g.fillStyle='#efe7d3';g.fillRect(0,0,PW,PH);g.fillStyle='#8c7a5a12';for(let i=0;i<40;i++)g.fillRect(pick(i,1)*PW,pick(i,2)*PH,30*pick(i,3),20*pick(i,4));
  g.fillStyle='#26231f';g.font='700 13px Plex,monospace';g.fillText('BM-110',12,24);g.font='400 7.6px Plex,monospace';g.fillText('Bearing mount. Make 20.',12,35);g.textAlign='right';g.fillText('Traveller 1 of 1',PW-12,24);g.textAlign='left';g.fillRect(12,42,PW-24,.8);
  g.font='400 6.6px Plex,monospace';for(let w=0;w<3;w++){g.fillText('Week '+(w+1),dayX(w*5)+1,56);for(let d=0;d<5;d++)g.fillText('MTWTF'[d],dayX(w*5+d)+3,66)}g.strokeStyle='#26231f33';g.lineWidth=.4;for(let d=0;d<=15;d++){g.beginPath();g.moveTo(dayX(d),d%5?70:48);g.lineTo(dayX(d),rowY(7)-4);g.stroke()}
  const X=x=>{const c=x+8,d=Math.floor(c/24),wd=Math.floor(d/7)*5+Math.min(5,d%7),o=d%7<5?clamp((c%24-8)/9,0,1):0;return dayX(Math.min(15,wd+o))},Xq=x=>dayX(Math.max(0,(x+8)/24-1/3+ (0)));
  label.forEach((t,i)=>{const s=tracks[0][i],y=rowY(i);g.fillStyle='#26231f';g.font='600 7.4px Plex,monospace';g.fillText(t[0]+t.slice(1).toLowerCase(),12,y+5);g.strokeStyle='#26231f22';g.beginPath();g.moveTo(12,y+12);g.lineTo(PW-12,y+12);g.stroke();
   if(h>s.from){const a=X(s.from),b=X(Math.min(h,s.start));g.strokeStyle='#4a4a4eb0';g.lineWidth=.9;g.beginPath();for(let x=a;x<b;x+=2.1){g.moveTo(x,y+6.5);g.lineTo(Math.min(b,x+3),y-1.5)}g.stroke();g.beginPath();g.moveTo(a,y+7.4);g.lineTo(b,y+7.2);g.stroke()}
   if(h>s.start){const a=X(s.start),b=Math.max(a+1.1,X(Math.min(h,s.end)));g.fillStyle='#16203f';g.fillRect(a,y-3,b-a,11)}});
  if(q>=0)tracks[1].forEach((s,i)=>{const y=rowY(i);if(q>s.start){g.fillStyle='#c2281b';g.fillRect(Xq(s.start),y-3.4,Math.max(1.3,Xq(Math.min(q,s.end))-Xq(s.start)),11.8)}if(q>s.from&&s.start>s.from){g.fillStyle='#c2281b80';g.fillRect(Xq(s.from),y+1.6,Xq(Math.min(q,s.start))-Xq(s.from),1.3)}});
  const pen=(t,x,y,s,c)=>{g.fillStyle=c;g.font=`600 ${s}px "Segoe Print","Bradley Hand","Marker Felt",Manrope,Arial`;g.fillText(t,x,y)};
  if(note>0){pen(`Waited ${counted.waiting} days.`,14,238,11.5,'#33353c');pen(`Worked on ${counted.working} days.`,14,253,11.5,'#16203f');pen(`This one was cut for ${cutMinutes} minutes.`,14,268,11.5,'#16203f')}
  if(note>1)pen(`Again: ${Math.round(end[1])} hours.`,121,238,10.5,'#c2281b')
 },ctx.small?3:mm);
 const page=new T.Mesh(new T.PlaneGeometry(.212,.3),paper(sheet.t,{side:T.DoubleSide}));page.rotation.x=-Math.PI/2;page.position.set(0,.0052,.0075);page.receiveShadow=true;board.add(page);board.rotation.set(.13,.16,0,'YXZ');board.position.set(-10.1,bench.top+.24,1.5);sc.add(board);const wedge=new T.Mesh(new RoundedBoxGeometry(1.6,.42,.3,1,.02),own('wood',{scale:.4}));wedge.position.set(-10.3,bench.top+.21,.2);wedge.rotation.y=.16;wedge.castShadow=wedge.receiveShadow=true;sc.add(wedge);
 let sheetKey='';const sheetNow=()=>{const h=mode==='quick'||mode==='end'?end[0]:H,q=mode==='quick'||mode==='end'?H:-1,n=mode==='end'?2:mode==='slow'?0:1,k=[Math.round(worked(Math.max(0,h))*2),q<0?-1:Math.round(q*2),n].join();if(k!==sheetKey){sheetKey=k;sheet.again(h,q,n)}};
 // The calendar on the pier.
 const cal=flat(200,250,(g,d=0)=>{g.fillStyle='#ece6d6';g.fillRect(0,0,200,250);g.fillStyle='#8d1d14';g.fillRect(0,0,200,52);g.fillStyle='#fff';g.textAlign='center';g.font='700 27px Manrope,Arial';g.fillText(days[d%7],100,35);g.fillStyle=d%7>4?'#8d1d14':'#1c1a18';g.font='800 122px Manrope,Arial';g.fillText(d+5,100,172);g.font='600 22px Manrope,Arial';g.fillStyle='#56504a';g.fillText('Week '+(Math.floor(d/7)+1),100,222)},1.5),calM=new T.Mesh(new T.PlaneGeometry(3.4,4.25),paper(cal.t));calM.position.set(16,22.6,-51.88);sc.add(calM);let calDay=0;

 // People. Nobody's face: a hand near us, and shapes against the windows that
 // come and go the way they do in a long exposure.
 const hand=shop.piece?people.parts.hand.clone(true):null;hand.scale.setScalar(U);hand.position.set(0,0,0);hand.traverse(o=>{o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
  // Draw the sleeve out and level, so its end stays below the picture.
  if(o.isMesh&&/sleeve/.test(o.material.name)){const g=o.geometry=o.geometry.clone(),p=g.attributes.position,ax=V(.075,.08,.457).normalize(),q=V();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const s=q.x*ax.x+q.y*ax.y+q.z*ax.z;if(s>.3)q.addScaledVector(ax,(s-.3)*.8);q.y-=Math.max(0,s-.15)*.27;p.setXYZ(i,q.x,q.y,q.z)}}});sc.add(hand);
 const ghost=(name,x,z,turn,size=1)=>{const g=people.parts[name].clone(true),o={value:0};g.position.set(x,0,z);g.rotation.set(0,turn,0);g.scale.setScalar(U*size);const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});depth.onBeforeCompile=s=>{s.uniforms.op=o;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float op;void main() {if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>op)discard;')};
  g.traverse(m=>{if(!m.isMesh)return;const k=shop.copy(m.material);k.transparent=true;k.side=T.DoubleSide;k.forceSinglePass=true;m.material=k;m.customDepthMaterial=depth;m.castShadow=m.receiveShadow=true;m.renderOrder=20});sc.add(g);shop.skip.push(g);
  return {g,o,want:0,at:V(x,0,z),set(v){o.value=v;g.visible=v>.012;if(g.visible)g.traverse(m=>{if(m.isMesh)m.material.opacity=v})}}};
 const panel=ghost('atPanel',41.8,-12.8,2.62),crank=ghost('atMill',-9.4,-24.6,Math.PI-.06),strides=[['walkA',-15.2,1,1],['walkB',-15.2,1,1],['walkB',-20.5,-1,.97],['walkA',-20.5,-1,1]].map(([n,z,way,s],i)=>Object.assign(ghost(n,0,z,way>0?Math.PI/2:-Math.PI/2,s),{way,z,i}));
 const walk=[{t:0,from:-34,go:0},{t:0,from:34,go:0}],coats=[['coatA',14.2],['coatB',16],['coatA',17.8]].map(([n,x],i)=>{const g=(people.parts[n]||people.parts[n+'001']).clone(true);g.position.set(x,18.9,-51.15);g.rotation.set(0,i===2?.5:0,0);g.scale.setScalar(U*(i===2?.95:1));sc.add(g);return g});
 function crowd(dt,h,quick){
  const on=open(h)&&!quick,s=Math.floor(clockT/5.5);panel.want=on&&pick(s,1)>.32||quick&&h>=0&&h<1.6&&!0?1:0;crank.want=on&&pick(Math.floor(clockT/7.3),2)>.3?1:0;
  for(const p of [panel,crank]){const v0=p.o.value,v1=v0+(p.want*.94-v0)*Math.min(1,dt*(ctx.still?60:2.6));if(Math.abs(v1-v0)>1e-4||!v1)p.set(v1)}
  // Each walker is two figures: one fades while the next, a step on, comes up.
  walk.forEach((w,k)=>{w.t+=dt;const len=68/6.9,pause=3.5+3*k,c=(w.t+k*4.2)%(len*.52+pause),n=c/.52,i=Math.floor(n),f=n-i,way=k?-1:1,a=strides[k*2],b=strides[k*2+1];w.go+=((on?1:0)-w.go)*Math.min(1,dt*4);
   for(const [p,m] of [[a,0],[b,1]]){const step=i%2===m?i:i+1,level=i%2===m?1-ease(clamp((f-.35)/.65,0,1)):ease(clamp(f/.65,0,1)),x=-34*way+step*6.9*way;p.g.position.x=x;p.g.rotation.y=way*Math.PI/2;const inside=clamp((34-Math.abs(x))/6,0,1);p.set(ctx.still?0:.93*level*w.go*inside*(n<len?1:0))}});
  const d=dayOf(h),here=on||quick&&clockOf(h)>7.9&&clockOf(h)<9.6;coats.forEach((c,i)=>{c.visible=here&&(i===1||pick(d,i+3)>.35)})
 }

 // Moving the block. A hand does it, one place at a time. It reaches in and
 // draws back along its own arm, so the sleeve never sweeps across the view.
 let seat=0,goes=null,near=0,H=0,mode='slow',clockT=0;const off=V(6.8,-.7,6.8),yaw=.62,pos=place(0).clone();
 const target=h=>{const w=where(h,mode!=='slow'&&mode!=='truth'&&mode!=='back');return w.done?7:w.milling?4.5:w.i};
 const cut=s=>s>=5||s===4.5&&goes?.back;
 function put(s){seat=s;goes=null;pos.copy(place(s))}
 function flow(dt,h){
  const want=target(h),a=stops.indexOf(seat),b=stops.indexOf(want),w=where(h,mode==='quick'),busy=!w.waits&&!w.done&&!w.milling&&seat===w.i&&(mode==='quick'||open(h));
  if(goes){goes.t+=dt/goes.d;const t=Math.min(1,goes.t),k=ease(t);pos.lerpVectors(goes.a,goes.b,k);pos.y+=Math.sin(Math.PI*k)*(goes.far?1.4:.75);pos.z+=Math.sin(Math.PI*k)*.35;if(t>=1){put(goes.to);if(seat!==4.5&&seat!==7)ctx.sound.thud({gain:.16,pan:.1}),ctx.sound.play('metal2',{gain:.05,rate:1.5});if(seat===7)ctx.sound.play('thump2',{gain:.12});if(seat===4.5)ctx.sound.play('latch2',{gain:.1,pan:.5})}}
  else if(b<a){if(ctx.still||a-b>2)put(want);else{const s=stops[a-1];put(s)}}
  else if(b>a){near=Math.min(1,near+dt*(seat===4.5?20:b-a>1?6:3.4));if(near>=1||ctx.still){const to=stops[a+1];if(ctx.still)put(to);else{goes={t:0,d:(b-a>1?.42:.62)*(to===4.5||seat===4.5?1.15:1),a:place(seat),b:place(to),to,far:to===4.5||seat===4.5,back:seat===4.5};if(seat!==4.5)ctx.sound.tick({gain:.08})}}}
  else near=clamp(near+(busy&&!ctx.still?1:-1)*dt*3,0,1);
  if(goes)near=1;
  carry.position.copy(pos);const g=seat===4.5&&!goes?0:near,e=1-ease(g);hand.visible=g>.01;hand.position.copy(pos).addScaledVector(off,e);hand.position.y+=Math.sin(Math.PI*e)*.7;
  carry.visible=seat!==4.5||!!goes;const fin=cut(seat);raw.visible=!fin;done.visible=fin;carry.rotation.y=(seat===7?.05:yaw)+(goes?Math.sin(Math.PI*Math.min(1,goes.t))*-.12:0);hand.rotation.y=carry.rotation.y
 }

 // The sun and the hand on it -------------------------------------------------
 const t0=turnsAt(0);let turns=t0,want=t0,v0=0,held=false,seen=-1,told='',toldAt=0,lastDay=0,auto=false,modeT=0,lampOn=false,finishedAt=0,touchedOnce=false,backFrom=0;
 const F={eye:V(),at:V(),fov:37,focus:()=>(seat===4.5&&!goes?v.set(lane(4),9.7,-1.4):v.copy(pos).setY(9.6)).distanceTo(ctx.eye.cam.position),tall:.62},track={x:lane(0),mill:0};
 // While the mill has the block we turn to the mill.
 const frameAt=(x,m=track.mill)=>{const s=ctx.small?1:0;F.eye.set(x+lerp(4.6-1.6*s,-1.6,m),12.5,9.6);F.at.set(x+lerp(1.7-1.9*s,6.4+1.2*s,m),lerp(8.6,8.9,m),-5.5)};frameAt(track.x);
 const shots={start:shotOf([12,16.2,21],[-7,12.2,-16],42,{tall:.35,focus:()=>v.set(-3,9.6,-1).distanceTo(ctx.eye.cam.position)}),work:F,sheet:shotOf([-8.8,14.7,6.5],[-11.3,9.2,2.05],34,{focus:()=>v.copy(board.position).distanceTo(ctx.eye.cam.position)-.4,tall:.75}),end:shotOf([lane(6)-1.5,14.8,11],[lane(6)+1.6,11,-10],36)};
 if(ctx.small)shots.sheet=shotOf([-8.1,14.7,6.5],[-10.45,9.2,1.75],33,{focus:shots.sheet.focus,tall:.62});
 const go=(m)=>{mode=m;modeT=0};
 // A line stays long enough to read, even if the block has already moved on.
 function tell(){
  const w=where(H,mode==='quick'),d=dayOf(H),line=mode==='quick'?(w.done?'':w.key==='x'?'':w.milling?'Same mill. Same speed.':w.i===6?w.waits?'It waits once, for the van.':'':w.i<4?'Again. This time nobody waits.':''):w.done?'':w.cutting?'Now it is being cut.':w.milling?'Then the other nineteen.':w.waits?waits[w.i]:!open(H)?'':['Somebody prices it.','Somebody plans it.','Somebody decides how to hold it.','Somebody writes the program.','','Somebody measures it.','It goes in the box.'][w.i];
  const c=clockOf(H),t=`${days[d%7]}${mode==='quick'?', '+String(Math.floor(c)).padStart(2,'0')+':'+(c%1<.5?'00':'30'):`, week ${Math.floor(d/7)+1}`}`,hint=!touchedOnce&&!auto?'Drag the sun across the sky.':t;
  if(mode==='slow'&&H<.8){if(hint!==seen)ctx.hint(hint);seen=hint;return}
  if(line&&line!==told&&clockT-toldAt>1.7){told=line;toldAt=clockT;ctx.say(line,hint)}else if(hint!==seen){ctx.hint(hint)}seen=hint
 }
 const speedAuto=()=>mode==='quick'?(target(H)!==seat||H<1.7?.03:.17):turns<3?.34:.62;
 function sun(dt){
  const top=turnsAt(end[mode==='quick'?1:0]);
  if(held)v0*=Math.exp(-dt*6);
  else if(mode==='slow'||mode==='quick'){const roll=mode==='quick'?speedAuto():auto?speedAuto():turns>2.9&&touchedOnce?.42:0;v0=ctx.still?0:coast(v0,dt,mode==='quick'?9:turns);if(v0<roll)v0+=(roll-v0)*Math.min(1,dt*1.6);if(mode==='quick'&&v0>.05&&target(H)!==seat&&H<2)v0=.05;want+=v0*dt}
  want=clamp(want,t0,top);const d=want-turns,most=fastest*dt;turns+=clamp(d,-most,most);if(!held&&Math.abs(d)>most)want=turns+Math.sign(d)*Math.min(Math.abs(d),.5);H=hourAt(turns);if(turns>=top-1e-6)H=end[mode==='quick'?1:0]
 }
 // Reduced motion: one jump to the next event instead of a rolling sky.
 let hop=0;function jump(dt){hop-=dt;if(hop>0||held)return;if(!(mode==='quick'||auto||turns>2.9&&touchedOnce))return;hop=1.5;const ev=tracks[mode==='quick'?1:0].flatMap(s=>[s.start,s.end]).find(x=>x>H+.02);if(ev!=null){H=ev+.01;turns=want=turnsAt(H)}else{H=end[mode==='quick'?1:0];turns=want=turnsAt(H)}}
 const snd={};
 function sounds(){const c=clockOf(H),day=clamp(light01(),0,1),on=open(H)&&mode!=='quick';snd.room.set({gain:.02+.02*day,freq:240+200*day});snd.shop.set({gain:on?.035:0});snd.mill.set({gain:S.cell>.5?.07:0,rate:1})}
 const light01=()=>S.sun;
 let cell=0,lamps=0,begun=true,bright=1; // bright: the eye opens a little to read the sheet in the late afternoon
 return {scene:sc,shots,start:'start',limits:{x:.12,y:.08,zoom:.2},shop,get H(){return H},get mode(){return mode},get turns(){return turns},
  look:()=>({exposure:S.exposure*bright,bloom:.045,occlusion:1,vignette:.42,contrast:1.16,saturation:1.1,aperture:.014,maxBlur:.009,shadows:[.96,1,1.06],lights:[1.03,1,.96]}),
  hero:()=>pos.clone().setY(pos.y+.2),
  back:{how:'The times are our assumptions for a small shop with one mill and a queue at every desk. The second run uses the same mill at the same speed. It decides at once and works through the night.',hard:'People are not slow. They are busy, and each choice needs someone who has seen a thousand parts. Removing the wait means carrying that judgment in software, knowing when it falls short, and having something load the mill at night.',worth:`In this example the wait is ${Math.round(counted.share*100)}% of the working time. A shop that saves only on cutting speed is working on the wrong number.`},
  controls:[{id:'sun',type:'range',label:'Move the sun',min:0,max:1,step:.002,get:()=>(turns-t0)/(turnsAt(end[mode==='quick'?1:0])-t0),set(x){touchedOnce=true;want=t0+x*(turnsAt(end[mode==='quick'?1:0])-t0);if(ctx.still)turns=want},text:()=>`${days[dayOf(H)%7]}, week ${Math.floor(dayOf(H)/7)+1}`},{id:'roll',type:'button',label:'Let the sun run',run(){touchedOnce=true;auto=true}}],
  enter(){shop.enter();shop.every.room=3;shop.lamp.color.setHex(0xffb978);shop.cu.thick.value=.0009;snd.room=ctx.sound.hiss({gain:.02,freq:300,q:.4,type:'lowpass'});snd.shop=ctx.sound.loop('plantR',{gain:0,rate:.9});snd.mill=ctx.sound.loop('cut2',{gain:0,rate:.8,pan:.45});put(0);tell();ctx.say('Monday, 08:00. The new part goes on the bench.','Drag the sun across the sky.');told='';if(ctx.still)ctx.eye.cut(F);else begun=false},
  update(dt,time){
   clockT+=dt;modeT+=dt;const idle=ctx.idle();if(!begun&&clockT>1.6){begun=true;if(mode==='slow')ctx.eye.go(F,3.6)}bright+=((mode==='truth'?4:1)-bright)*Math.min(1,dt*2);if(mode==='slow'){if(idle>14)auto=true;else if(idle<1)auto=false;if(idle>8&&idle<14&&!held&&turns<2.9)ctx.hint('Drag the sun across the sky.')}
   if(mode==='slow'||mode==='quick'){if(ctx.still)jump(dt);sun(dt)}
   if(mode==='slow'&&H>=end[0]&&seat===7&&!goes){go('truth');ctx.eye.go(shots.sheet,2.6);told='';ctx.say(`Cut for ${cutMinutes} minutes. Ready in three weeks.`,'')}
   if(mode==='truth'&&modeT>(ctx.film?6:7.5)){go('back');backFrom=H;ctx.say('Now the same order again.','');ctx.eye.go(F,2.6)}
   if(mode==='back'){const c=ctx.still?1:ease(clamp(modeT/2.8,0,1)),a=clockOf(end[0]);H=c<1?lerp(a,8,c)-8:0;if(c>.35&&seat){put(0)}if(modeT>2.8&&!lampOn){lampOn=true;D.on=1;ctx.sound.play('latch1',{gain:.2})}if(modeT>4){go('quick');turns=want=t0;v0=0;H=0;ctx.say('Again. This time nobody waits.','Monday, 08:00');told='Again. This time nobody waits.';toldAt=clockT}}
   if(mode==='quick'&&H>=end[1]&&seat===7&&!goes){go('end');ctx.eye.go(shots.sheet,3);ctx.say(`${Math.round(end[1])} hours. Same mill, same speed.`,'Tuesday, 14:42');ctx.stamp(`Ready in ${Math.round(end[1])} hours, not three weeks.`);ctx.done()}
   const quick=mode==='quick'||mode==='end',h=H;flow(dt,h);queues(mode==='truth'?end[0]:h,quick||mode==='back'&&modeT>1);crowd(dt,mode==='truth'?h:mode==='back'?200:h,quick);
   // What the block says about the time: dust on it, dust round where it stood.
   dusty.blockDust.value=quick||mode==='back'?0:dust(h);L.dust.value+=((quick?.12:.62)-L.dust.value)*Math.min(1,dt*2);
   tracks[0].forEach((s,i)=>{const left=s.key==='cut'?s.start:s.end,q=L.feet.value[i];q.set(lane(i),.9,!quick&&h>left?Math.max(0,1-(h-left)/420):0,yaw)});
   const n=finished(h,quick)-1;stack(seat>=7&&!goes?parts-1:Math.max(0,n),seat>=7&&!goes);
   const w=where(h,quick),c=clockOf(h),mill=w.milling&&(quick||open(h));cell+=((mill&&seat===4.5?1:.0)-cell)*Math.min(1,dt*5);const dark=clamp(1-S.sun*1.6,0,1);lamps+=((mode==='truth'?1:(open(h)||goes)&&mode!=='quick'&&(c>7.9||goes)?.25+.75*dark:0)-lamps)*Math.min(1,dt*5);
   shop.hour(mode==='truth'?clockOf(end[0]):c,{lamps,cell:cell*(.93+.07*Math.sin(time*31)*Math.sin(time*17))});const read=mode==='end'&&modeT>.4||mode==='truth';D.at.copy(read?board.position:seat===4.5&&!goes?v.set(lane(4),9.4,-1.4):pos);D.at.y=9.5;D.power+=((read?330:900)-D.power)*Math.min(1,dt*3);const lx=D.at.x;if(!lampOn)shop.setLamp(14.6,-3.45,0,0,0,14.6);else shop.setLamp(lerp(shop.lampX,read?-6.6:Math.min(14.6,lx+2.6),Math.min(1,dt*4)),-3.45,0,0,0,lx);
   shop.update(dt,time);
   const dn=dayOf(h);if(dn!==calDay&&dn>=0){calDay=dn;cal.again(dn);if(mode==='slow')ctx.sound.tick({gain:.05})}
   sheetNow();if(mode==='slow'||mode==='quick')tell();
   const tx=seat===4.5&&!goes?lane(4):goes?goes.b.x:pos.x;track.x+=(clamp(tx,lane(0),lane(6))-track.x)*(ctx.still?1:1-Math.exp(-dt*1.7));track.mill+=((seat===4.5&&!goes?1:0)-track.mill)*(ctx.still?1:1-Math.exp(-dt*1.5));frameAt(track.x);sounds()
  },
  grab(){if(mode!=='slow'&&mode!=='quick')return null;held=true;touchedOnce=true;auto=false;let last=performance.now();return {move(p){const now=performance.now(),d=p.dx/innerWidth*(ctx.small?1.15:1.55);want+=d;v0=lerp(v0,d/Math.max(.008,(now-last)/1000),.35);last=now;if(ctx.still)turns=want=clamp(want,t0,turnsAt(end[mode==='quick'?1:0]))},up(){held=false;if(performance.now()-last>120)v0=0;v0=clamp(v0,-fastest,fastest)}}},
  hover:()=>'ew-resize',
  key(e){if(mode!=='slow'&&mode!=='quick')return false;if(e.key==='ArrowUp'||e.key===' '){touchedOnce=true;v0=Math.max(v0,.9);return true}if(e.key==='ArrowDown'){touchedOnce=true;v0=-.8;return true}return false},
  // For a quick look at any moment.
  jump(h,m='slow'){mode=m;modeT=0;bright=1;toldAt=-9;begun=true;H=h;turns=want=turnsAt(h);touchedOnce=true;if(m==='quick'||m==='end'){lampOn=true;D.on=D.now=1}else{lampOn=false;D.on=D.now=0}goes=null;near=0;put(target(h));track.x=clamp(seat===4.5?lane(4):pos.x,lane(0),lane(6));track.mill=+(seat===4.5)}
 }
}
