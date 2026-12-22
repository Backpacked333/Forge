import * as T from 'three';
import {makeSky,makeLand,rad,tau,bearing} from './ridge-land.js';
import {makeHub} from './ridge-hub.js';
import {makeRail} from './ridge-rail.js';
import {surface,dress} from '../engine/surfaces.js';
import {start,step,best,rpm,cruise} from '../sim/rotor.js';
import {ready,sooner,lost,turbine,order} from '../sim/facts.js';

// Turning again. The new mount goes in, both sensors agree, and the visitor
// turns the blades into the wind. Then the same turbine, still waiting.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,smooth=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp,nose=138,sunAz=130,sunUp=14,days=sooner,mwh=lost(ready.slow-ready.fast)/1000,homes=Math.round(mwh*1000/turbine.home);
export async function make(ctx){
 const {eye,sound:snd}=ctx,rail=makeRail(ctx),look={exposure:0,occlusion:0,aperture:.004,maxBlur:.012,vignette:.28,bloom:.07,contrast:1.1,saturation:1.1};
 const day=[3.5,2.45,1.5],skyOf=glow=>({glow,peak:220.3,gain:.62,ease:.10,sat:1.15,sun:[2.6,1.5,.7],lift:[4.7,sunUp],height:sunUp});
 const sky=await makeSky('dawn',{...skyOf(sunAz),air:[.00016,150,.00003,1],mist:[.62,.66,.74]}),west=V(-258,0,-196),eyeC=V(470,0,322),clear=(x,z)=>{const dx=x-eyeC.x,dz=z-eyeC.z,L=Math.hypot(dx,dz);if(L<26)return true;const a=Math.atan2(dx,-dz)/rad,t=Math.atan2(-eyeC.x,eyeC.z)/rad;return L<430&&a>t-24&&a<t+30},tall=innerWidth<innerHeight,home=Math.atan2(-eyeC.x,eyeC.z-40),box=V(),boxTurn=((off,d)=>{const t=home+off*rad,r=-t,x=eyeC.x+Math.sin(t)*d,z=eyeC.z-Math.cos(t)*d;box.set(x+.57*Math.cos(r)-.8765*Math.sin(r),0,z-.57*Math.sin(r)-.8765*Math.cos(r));return r})(tall?8:43,tall?2.6:2.35);
 const land=await makeLand(ctx,{sky,sun:{color:day},clear,close:[eyeC.x,eyeC.z,150],windows:.22,lamps:.0,grass:[{x:west.x,z:west.z,r:17,n:4200,h:.36},{x:eyeC.x-4,z:eyeC.z-3,r:12,n:2600,h:.24}]}),hub=await makeHub(ctx,{sky:'dawn',nose,...skyOf(sunAz),lamp:.35,hills:1,lightUp:1.3});
 const {H,F}=land,yaw=Math.PI-nose*rad,n=bearing(nose),side=V(-n.z,0,n.x);land.yaw(yaw);H.angle=Math.PI;H.pitch=90*rad;H.scale();H.rotor.traverse(m=>{if(m.isMesh&&/^oxide|^steel/.test(m.material.name))m.castShadow=false});sky.uni.sunDisc.value=1;
 const h=land.H.hub,p=(a,s,u)=>h.clone().addScaledVector(n,a).addScaledVector(side,s).add(V(0,u,0)).toArray();
 // One sun for the things that are built. It throws the shadows near the hub.
 const sun=new T.DirectionalLight(new T.Color(...day),1.05);sun.castShadow=true;sun.shadow.mapSize.setScalar(ctx.small?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:10,far:190});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=2.5;land.scene.add(sun,sun.target);
 const aimSun=(v,at,k=1)=>{sun.target.position.copy(at);sun.position.copy(at).addScaledVector(v,100);sun.intensity=1.05*k};aimSun(sky.uni.sunDir.value,h);
 // The sun comes in through the hatch, straight onto the new part.
 const inDir=V(-.27,.12,-1).normalize(),beam=new T.SpotLight(0xffb878,30*400,0,.0172,.06,2);beam.position.set(0,0,2.42).addScaledVector(inDir,-20);beam.target.position.set(0,0,2.42).addScaledVector(inDir,3);beam.castShadow=true;beam.shadow.mapSize.setScalar(ctx.small?1024:2048);beam.shadow.camera.near=19;beam.shadow.camera.far=26;beam.shadow.bias=-.0002;beam.shadow.radius=1.5;beam.shadow.autoUpdate=false;hub.scene.add(beam,beam.target);
 hub.torch.castShadow=false;hub.oldMount.visible=false;hub.newMount.visible=true;const mount=hub.newMount,seatP=V(),seatQ=new T.Quaternion();hub.seatB.getWorldPosition(seatP);hub.seatB.getWorldQuaternion(seatQ);hub.scene.attach(mount);const outward=V(0,1,0).applyQuaternion(seatQ);
 for(const s of hub.screwsB)s.out=1.6;
 // The paper tag on its wire. Three things had to be true before this went up the tower.
 const tag=new T.Group(),paper=(()=>{const c=document.createElement('canvas');c.width=512;c.height=760;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;let was=-1;return {t,draw(k){if(k===was)return;was=k;g.fillStyle='#e6dcc2';g.fillRect(0,0,512,760);g.strokeStyle='#8a7c5e';g.lineWidth=3;g.strokeRect(26,26,460,708);g.fillStyle='#2c2a26';g.beginPath();g.arc(256,70,20,0,7);g.fill();g.font='700 64px "IBM Plex Mono",monospace';g.textAlign='left';g.fillText('BM-110',58,176);g.font='500 38px "IBM Plex Mono",monospace';g.fillText('1 of 20',58,226);g.fillRect(58,254,396,3);
  ['Metal proven','Every size','Signed off'].forEach((w,i)=>{const y=344+i*118;g.fillStyle='#2c2a26';g.font='500 44px "IBM Plex Mono",monospace';g.fillText(w,132,y);g.strokeStyle='#6b6048';g.lineWidth=4;g.strokeRect(60,y-40,48,48);if(k>i){g.strokeStyle='#1d3f8f';g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(68,y-18);g.lineTo(82,y);g.lineTo(114,y-52);g.stroke()}});
  if(k>2){g.strokeStyle='#1d3f8f';g.lineWidth=5;g.beginPath();g.moveTo(140,680);for(let i=0;i<=60;i++){const u=i/60;g.lineTo(140+u*270,672+Math.sin(u*19)*26*(1-u*.7)+Math.sin(u*43)*7)}g.stroke()}t.needsUpdate=true}}})();paper.draw(0);
 {const m=new T.MeshStandardMaterial({map:paper.t,roughness:.9,side:T.DoubleSide});dress(m,{tint:.12,bump:.1,scale:9,key:'tag'});const g=new T.PlaneGeometry(.058,.086,8,12);g.translate(0,-.036,0);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.sin(q.getX(i)*30)*.0016+Math.pow(q.getY(i)*12,2)*.0022);g.computeVertexNormals();const o=new T.Mesh(g,m);o.position.set(tall?0:.036,tall?-.040:-.030,.002);o.castShadow=o.receiveShadow=true;const wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tall?[V(.002,.004,-.004),V(-.004,-.016,.003),V(0,-.040,.003)]:[V(-.001,.001,-.006),V(.006,.004,.004),V(.022,-.002,.007),V(.034,-.016,.005),V(.036,-.030,.003)]),16,.0006,6),surface('steel'));tag.add(o,wire);if(tall)tag.scale.setScalar(.8);hub.scene.add(tag)}
 const loose=[];
 const sim=start(),st={at:'show',t:0,told:0,inside:true,near:0,exp:0,wantExp:1,focus:.4,focusNow:.4,lit:0,run:0,struggle:0,auto:0,joined:false,days:0,out:0,done:false,shake:0};
 const range=[.02,60],far=[.5,22000];
 const showKey={eye:[.06,.18,-.02],look:[-.46,.30,-.62],fov:33,arm:.45,wide:23},work={eye:[-.10,.29,-.23],look:tall?[-.79,.44,-.75]:[-.765,.455,-.77],fov:34,arm:.7,wide:41},seatKey={eye:[-.30,.35,-.40],look:[-.785,.455,-.79],fov:37,arm:.5,wide:36};
 const go=k=>{st.at=k;st.t=0;st.told=0},say=(a,b='')=>ctx.say(a,b);
 // Sound --------------------------------------------------------------------------
 const wind=snd.hiss({freq:380,q:.4}),swish=snd.hiss({freq:260,q:1}),swish2=snd.hiss({freq:420,q:.8}),groan=snd.note({freq:41,partials:[[1,.6],[1.03,.5],[2.1,.3],[3.2,.18],[4.7,.1]],type:'triangle'}),hollow=snd.note({freq:58,partials:[[1,.6],[1.5,.22],[2.02,.16]]}),hum=snd.note({freq:50,partials:[[2,.5],[4,.22],[6,.12],[8,.05]]}),motor=snd.loop('motor',{gain:0}),swell=snd.note({freq:98,partials:[[1,.5],[1.5,.4],[2,.32],[3,.18],[4,.1]]});

 // Things that stand in the last picture ---------------------------------------------
 const {height}=land,extra=new T.Group();land.scene.add(extra);
 const kiosk=land.own('kiosk',extra);box.y=height(box.x,box.z);kiosk.position.copy(box);eyeC.y=box.y+(tall?1.5:.98);kiosk.rotation.y=boxTurn;
 const dials=(()=>{const c=document.createElement('canvas');c.width=768;c.height=436;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;let was='';
  const reel=(x,y,w,hh,v,red)=>{g.save();g.beginPath();g.rect(x,y,w,hh);g.clip();g.fillStyle=red?'#8e1c12':'#101214';g.fillRect(x,y,w,hh);g.fillStyle='#f3efe4';g.font=`700 ${hh*.86}px Manrope,Arial`;g.textAlign='center';const d=Math.floor(v),f=v-d;for(const k of [0,1])g.fillText((d+k)%10,x+w/2,y+hh*.80+(k-f)*hh);const s=g.createLinearGradient(0,y,0,y+hh);s.addColorStop(0,'rgba(0,0,0,.75)');s.addColorStop(.3,'rgba(0,0,0,0)');s.addColorStop(.7,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=s;g.fillRect(x,y,w,hh);g.restore()};
  // Like a car's old counter: a wheel only moves while the one to its right goes from 9 to 0.
  const row=(v,digits,x,y,w,hh)=>{let carry=0;for(let i=0;i<digits;i++){const unit=Math.pow(10,i-1),raw=v/unit,d=Math.floor(raw+1e-6)%10,f=i?carry:raw-Math.floor(raw);reel(x+(digits-1-i)*(w+6)+(i?0:30),y,w,hh,d+f,i===0);carry=d===9?Math.max(0,(i?carry:raw-Math.floor(raw))):0;if(i===0)carry=d===9?raw-Math.floor(raw):0}};
  return {t,draw(d,m){const key=d.toFixed(2)+m.toFixed(2);if(key===was)return;was=key;g.fillStyle='#c9ccc6';g.fillRect(0,0,768,436);g.fillStyle='#24282a';g.font='700 40px Manrope,Arial';g.textAlign='left';g.fillText('DAYS',40,62);g.fillText('MEGAWATT HOURS',40,262);row(d,3,416,30,92,150);row(m,4,318,276,92,140);g.fillStyle='#14181a';for(const y of [168,404]){g.beginPath();g.arc(416+2*98+12,y,12,0,7);g.fill()}t.needsUpdate=true}}})();dials.draw(0,0);
 {const o=new T.Mesh(new T.PlaneGeometry(.58,.329),land.airy(dress(new T.MeshStandardMaterial({map:dials.t,roughness:.16,emissive:0xffffff,emissiveMap:dials.t,emissiveIntensity:.28}),{key:'dials',scale:3})));o.position.set(-.57,1.36,.8765);kiosk.add(o);kiosk.traverse(x=>{if(x.isMesh)x.castShadow=x.receiveShadow=true})}
 // The line down the hill, on wooden poles. The power runs along it.
 const line=[];{const a=V(...[land.hero[0]+3,0,land.hero[1]+4]),b=V(eyeC.x+Math.sin(home+(tall?-13:27)*rad)*24,0,eyeC.z-Math.cos(home+(tall?-13:27)*rad)*24),N=15;for(let i=0;i<=N;i++){const u=i/N,x=lerp(a.x,b.x,u)+Math.sin(u*Math.PI)*22,z=lerp(a.z,b.z,u)-Math.sin(u*Math.PI)*16;line.push(V(x,height(x,z),z))}
  const post=new T.InstancedMesh(new T.CylinderGeometry(.10,.15,9.4,10),land.skin('timber'),N),arm=new T.InstancedMesh(new T.BoxGeometry(1.7,.12,.12),land.skin('timber'),N),pot=new T.InstancedMesh(new T.CylinderGeometry(.045,.07,.2,10),land.skin('white'),N*2),m=new T.Matrix4(),q=new T.Quaternion(),one=V(1,1,1);const dir=b.clone().sub(a).setY(0).normalize(),across=V(-dir.z,0,dir.x);q.setFromAxisAngle(V(0,1,0),Math.atan2(-across.z,across.x));
  line.slice(1).forEach((v,i)=>{post.setMatrixAt(i,m.compose(v.clone().add(V(0,4.4,0)),q,one));arm.setMatrixAt(i,m.compose(v.clone().add(V(0,8.7,0)),q,one));for(const s of [0,1])pot.setMatrixAt(i*2+s,m.compose(v.clone().add(V(0,8.86,0)).addScaledVector(across,s?.7:-.7),q,one))});for(const o of [post,arm,pot]){o.frustumCulled=false;extra.add(o)}
  // Wires hang between them, and stay at least a hair wide however far they are.
  const P=[],A=[],I=[];let len=0,prev=null;for(const s of [-.7,.7]){len=0;prev=null;const pts=[];for(let i=0;i<line.length;i++){const top=i?8.95:3.2,t0=line[i].clone().add(V(0,top,0)).addScaledVector(across,s);if(i===line.length-1)break;const t1=line[i+1].clone().add(V(0,8.95,0)).addScaledVector(across,s);for(let k=0;k<10;k++){const u=k/10;pts.push(t0.clone().lerp(t1,u).add(V(0,-1.3*4*u*(1-u),0)))}if(i===line.length-2){pts.push(t1);pts.push(line[i+1].clone().add(V(.14*(s>0?1:-1),8.2,.1)));pts.push(line[i+1].clone().add(V(.14*(s>0?1:-1),0,.1)))}}
    pts.forEach((v,i)=>{const w=pts[Math.min(i+1,pts.length-1)],u=pts[Math.max(0,i-1)];if(prev)len+=prev.distanceTo(v);prev=v;const o=P.length/3;for(const d of [-1,1]){P.push(v.x,v.y,v.z);A.push(w.x-u.x,w.y-u.y,w.z-u.z,d,len)}if(i)I.push(o-2,o-1,o,o,o-1,o+1)});st.lineLen=len}
  const g=new T.BufferGeometry(),ib=new T.InterleavedBuffer(new Float32Array(A),5);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('way',new T.InterleavedBufferAttribute(ib,3,0));g.setAttribute('edge',new T.InterleavedBufferAttribute(ib,2,3));g.setIndex(I);
  const w=st.wire=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{reach:{value:0},glow:{value:0},clock:{value:0},px:{value:V(1280,720,0)}},vertexShader:'attribute vec3 way;attribute vec2 edge;uniform vec3 px;uniform float glow;varying float L;varying float e;void main(){vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(position+normalize(way),1.);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*px.xy+1e-6),n=vec2(-d.y,d.x);float w=max(.012*px.y/a.w,.55)+glow*clamp(.03*px.y/a.w,1.1,2.6);a.xy+=n*edge.x*w/px.xy*2.*a.w;L=edge.y;e=edge.x;gl_Position=a;}',fragmentShader:'uniform float reach,glow,clock;varying float L,e;void main(){float on=smoothstep(reach+6.,reach-14.,L)*glow,run=.55+.45*pow(.5+.5*sin(L*.09-clock*9.),3.);float core=1.-abs(e);vec3 c=mix(vec3(.03,.032,.036),vec3(2.4,1.45,.62)*run,on);gl_FragColor=vec4(c,mix(.85,core*core*1.6+.25,on));}'});const o=new T.Mesh(g,w);o.frustumCulled=false;extra.add(o)}
 // The same turbine, still waiting for its part. Pale, see-through, edge-on.
 const twin=(()=>{const g=new T.Group(),z=-118,x=land.hero[0]-22,pale=new T.ShaderMaterial({transparent:true,uniforms:{...sky.uni,power:{value:0}},vertexShader:'varying vec3 P,N;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 P,N;uniform float power;void main(){vec3 v=normalize(cameraPosition-P);float f=1.-abs(dot(v,normalize(N)));gl_FragColor=vec4(vec3(.92,1.,1.12)*(1.25+.7*f),power*(.70+.30*f*f));}'});
  // The light copy used for turbines far away is enough here.
  const put=(n,to)=>{const o=land.parts[n].clone(true);o.traverse(m=>{if(m.isMesh){m.material=pale;m.castShadow=m.receiveShadow=false;m.renderOrder=3;m.frustumCulled=false}});o.position.set(0,0,0);o.quaternion.identity();to.add(o);return o},t=[x,z,height(x,z)-.4],base=new T.Group(),r=new T.Group();
  base.position.set(t[0],t[2],t[1]);base.rotation.y=yaw;g.add(base);put('farTower',base);put('farBody',base).position.y=77.4;land.hubOf(t,yaw,r.position);r.rotation.set(-5*rad,yaw,.22,'YXZ');g.add(r);put('farHub',r);for(let k=0;k<3;k++){const b=new T.Group();b.rotation.z=-k*tau/3;r.add(b);put('farBlade',b).rotation.y=-Math.PI/2}
  g.pale=pale;g.visible=false;land.scene.add(g);return g})();

 // Morning mist in thin streams. They bend together while the blades grip the wind and
 // break up when they do not, so the visitor can see why.
 const mist=(()=>{const N=ctx.small?110:230,M=26,A=[],B=[],I=[];for(let i=0;i<N;i++){const r=2.6+15*Math.random(),a=Math.random()*tau,ph=Math.random(),w=.5+Math.random();for(let j=0;j<M;j++){const o=(i*M+j)*2;for(const e of [-1,1]){A.push(r*Math.sin(a),r*Math.cos(a),e);B.push(ph,j/(M-1),w,Math.random()*0+i)}if(j)I.push(o-2,o-1,o,o,o-1,o+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.setAttribute('of',new T.Float32BufferAttribute(B,4));g.setIndex(I);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{run:{value:0},clock:{value:0},grip:{value:0},stall:{value:0},power:{value:0},px:{value:V()},hub:{value:h.clone()},fore:{value:n.clone()},side:{value:side.clone()},tint:{value:V(1.5,1.25,1.0)}},
   vertexShader:`attribute vec4 of;uniform float run,clock,grip,stall;uniform vec3 px,hub,fore,side;varying float A,e;
   vec3 at(float a){float back=max(0.,-a),near=smoothstep(7.,0.,back)*step(a,0.)+step(0.,a);vec2 q=position.xy;float R=length(q);vec2 tg=vec2(-q.y,q.x)/R;float turn=grip*min(back,9.)*.16;q+=tg*turn*2.2;q*=1.+.05*grip*smoothstep(0.,8.,back);
    float w=stall*smoothstep(0.,5.,back);float p=back*(1.5+.5*sin(of.w*2.3))-clock*5.+of.w*3.1;vec3 k=1.25*vec3(sin(p),cos(p),sin(p*.6+of.w))+.22*vec3(sin(back*4.3-clock*9.+of.w),sin(back*3.7-clock*8.+of.w*2.),0.);
    q+=k.xy*w*.75;return hub+fore*(a+1.2+k.z*w*.6)+side*q.x+vec3(0.,q.y,0.);}
   void main(){float len=6.5,span=34.,a=17.-mod(run+of.x*span,span)+of.y*len;vec3 P=at(a),Q=at(a-.12);vec4 u=projectionMatrix*viewMatrix*vec4(P,1.),v=projectionMatrix*viewMatrix*vec4(Q,1.);vec2 d=normalize((v.xy/v.w-u.xy/u.w)*px.xy+1e-5),s=vec2(-d.y,d.x);float wide=max(.13*of.z*px.y/u.w,1.2);u.xy+=s*position.z*wide/px.xy*2.*u.w;e=position.z;
    A=sin(3.14159*of.y)*smoothstep(-17.,-9.,a)*smoothstep(17.,11.,a)*(1.-.45*stall*step(a,0.));gl_Position=u;}`,
   fragmentShader:'uniform float power;uniform vec3 tint;varying float A,e;void main(){float c=1.-e*e;gl_FragColor=vec4(tint,A*c*c*power);}'});
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;o.visible=false;land.scene.add(o);o.uni=m.uniforms;return o})();

 // Acts -----------------------------------------------------------------------------
 function seated(){if(st.at!=='show')return;go('fit');st.near=1;snd.play('latch2',{gain:.22});snd.ring({gain:.16});say('Two pins, four bolts.');rail.play([{t:1.5,...seatKey},{t:4.0,...seatKey,eye:[-.30,.36,-.38]}]);hub.screwsB.forEach((s,i)=>{s.out=1.6;s.go=.9+i*.55})}
 function agree(){go('agree');rail.play([{t:1.8,...work}]);say('Both sensors agree.')}
 function leave(){go('leave');say('');rail.play([{t:1.7,eye:[.0,.02,.9],look:[-.05,.05,-1],fov:46,arm:.8,wide:30},{t:2.7,eye:[0,0,2.05],look:[0,.0,-1],fov:48,arm:.6,wide:30}],{marks:[[2.35,()=>st.wantExp=0]],then:outside})}
 function outside(){st.inside=false;go('brake');st.exp=0;st.wantExp=1;st.focusNow=4;rail.hold({eye:p(2.95,0,.27),look:p(0,0,0),fov:46,arm:2,wide:30},far);
  rail.play([{t:1.6,eye:p(5.6,-.5,.3),look:p(0,0,.02),fov:42,arm:4,wide:26},{t:3.6,eye:p(11.6,-4.4,-1.3),look:p(0,-.1,-.75),fov:38,arm:10,wide:30}],{marks:[[.5,()=>{st.shut=.01}],[2.5,()=>{snd.play('lock1',{gain:.2,rate:.7});snd.play('lock2',{gain:.18,rate:.65,delay:.35})}],[3.5,()=>{snd.play('brake1',{gain:.28});snd.play('release1',{gain:.2,rate:.7});say('Brake off. Nothing happens yet.')}]],then:()=>{go('wait')}})}
 function pitch(){go('pitch');say('Now turn the blades into the wind.','Drag down. Keep the red pointer on the warm marks')}
 function running(){go('run');say(`Turning. About ${Math.round(sim.kW/10)*10} kilowatts.`)}
 function meadow(){go('meadow');st.focusNow=9;say('');land.land.grass[0].visible=true;const g=V(west.x,height(west.x,west.z)+.62,west.z);st.meadow=g;rail.hold({eye:g.toArray(),look:[g.x+80,g.y+15,g.z+67],fov:38,arm:3,wide:30},[.15,22000]);rail.play([{t:7.5,eye:[g.x+2.2,g.y+.4,g.z+.6],look:[g.x+80,g.y+25,g.z+64],fov:34,arm:3,wide:30}],{then:()=>{if(!ctx.still)compare()}});st.exp=.25}
 function compare(){go('compare');st.focusNow=3.4;land.land.grass[0].visible=false;land.land.grass[1].visible=true;twin.visible=true;say(`The part came about ${Math.round(days)} days sooner.`);const e=eyeC.toArray(),to=lookC();rail.hold({eye:[e[0]+(tall?.1:.5),e[1]+.12,e[2]+(tall?.1:.45)],look:to,fov:42,arm:2.6,wide:tall?37:30},[.2,22000]);rail.play([{t:15,eye:e,look:to,fov:40,arm:2.6,wide:tall?36:30}]);st.exp=.3;st.days=0}
 const lookC=()=>{const t=Math.atan2(h.x-eyeC.x,-(h.z-eyeC.z))+(tall?4:19)*rad,u=Math.tan((tall?-.5:13.5)*rad)*100;return [eyeC.x+Math.sin(t)*100,eyeC.y+u,eyeC.z-Math.cos(t)*100]};

 const q=V(),screen=v=>{q.copy(v).project(eye.cam);return [(q.x*.5+.5)*innerWidth,(.5-q.y*.5)*innerHeight]},e3=new T.Euler(),handQ=new T.Quaternion();
 const hand=(r,u,a,rx,ry,rz)=>{const c=eye.cam,m=c.matrixWorld.elements;q.set(m[12]+m[0]*r+m[4]*u-m[8]*a,m[13]+m[1]*r+m[5]*u-m[9]*a,m[14]+m[2]*r+m[6]*u-m[10]*a);handQ.copy(c.quaternion).multiply(new T.Quaternion().setFromEuler(e3.set(rx+Math.PI/2,ry,rz,'YXZ')));return q};
 const S={
  get scene(){return st.inside?hub.scene:land.scene},shots:{},start:'',limits:{x:.3,y:.16,zoom:.25},look:()=>look,hero:()=>st.inside?mount.position:h,focus:()=>st.focusNow,st,sim,land,hub,rail,
  back:{how:'A stopped rotor needs a push. Blades turned part-way catch the wind best at low speed, and flat blades work best once it is moving fast. So the angle has to follow the speed. The start here plays at twice real speed.',
   hard:'Making the part is only one step. The metal needs a certificate, every size needs a record, and a qualified engineer must accept it for that turbine. The owner also needs the right to copy it, and someone has to climb.',
   worth:`About ${Math.round(mwh)} megawatt hours, if the turbine averages a quarter of its rating. At 2024 US wind prices that is roughly $2,000 to $8,000. Modest for one turbine. It gets stronger when one order fixes ${order.turbines===6?'six':order.turbines}.`},
  controls:[{id:'fit',label:'Fit the new mount',run:()=>{if(st.at==='show')st.auto=1}},{id:'pitch',type:'range',label:'Blade angle, 90 is edge-on, 0 is flat',min:0,max:90,step:1,get:()=>Math.round(sim.want),set:v=>{if(st.at==='wait')pitch();if(st.at==='pitch'){sim.want=v;st.byHand=1;st.show=0}},text:()=>`${Math.round(sim.angle)} degrees, rotor at ${rpm(sim.w).toFixed(1)} turns a minute`},{id:'show',label:'Show me how',run:()=>{if(st.at==='pitch')show()}},{id:'compare',label:'See what waiting costs',run:()=>{if(!st.inside&&st.at!=='compare'&&st.at!=='end'){fast();compare()}}}],
  enter(){st.exp=0;rail.hold(showKey,range);say('Metal proven. Every size measured. Signed off by an engineer.')},
  jump(k){st.exp=st.wantExp=1;if(k>=1){st.lit=3;go('show');st.near=0}if(k>=2){st.near=1;for(const s of hub.screwsB)s.out=0;st.loose=0;agree();rail.stop();rail.hold(work,range)}if(k>=3){outside();rail.stop();rail.hold({eye:p(11.6,-4.4,-1.3),look:p(0,-.1,-.75),fov:38,arm:10,wide:30},far);st.exp=1;st.shut=1;pitch()}if(k>=4)fast();if(k>=4&&k<5){running();st.t=1}if(k>=5&&k<6)meadow();if(k>=6)compare()},
  grab(pt){
   if(st.at==='show'&&st.t>1.2){const a=screen(mount.position),r=innerHeight*.30;if(Math.hypot(pt.px-a[0],pt.py-a[1])>r)return null;st.held=1;st.lit=3;const s0=[pt.px,pt.py],d0=(()=>{const s=screen(seatP);return Math.max(60,Math.hypot(s[0]-pt.px,s[1]-pt.py))})();return {move(o){const s=screen(seatP);st.pull=clamp(1-Math.hypot(s[0]-o.px,s[1]-o.py)/d0,0,1);if(Math.hypot(o.px-s0[0],o.py-s0[1])>innerHeight*.30)st.pull=1},up(o){st.held=0;if(o.tap||st.pull>.45)st.auto=1;else st.pull=0}}}
   if(st.at==='pitch'||st.at==='wait'){if(st.at==='wait'&&st.t>1)pitch();st.held=1;st.show=0;return {move(o){if(st.at!=='pitch')return;sim.want=clamp(sim.want-o.dy/innerHeight*150,0,90);st.byHand=1},up(){st.held=0}}}
   return null},
  press(){if(st.at==='run'&&st.t>1.5)meadow();else if(st.at==='agree')st.t=9},
  hover(pt){if(st.at==='pitch')return 'ns-resize';if(st.at==='show'){const a=screen(mount.position);return Math.hypot(pt.px-a[0],pt.py-a[1])<innerHeight*.3?'grab':''}return ''},
  key(e){if(st.at==='show'&&(e.key==='Enter'||e.key===' ')){st.auto=1;return true}if(st.at==='pitch'||st.at==='wait'){if(/ArrowDown|ArrowUp/.test(e.key)){if(st.at==='wait')pitch();sim.want=clamp(sim.want+(e.key==='ArrowDown'?-3:3),0,90);st.byHand=1;st.show=0;return true}if(e.key==='Enter'){show();return true}}return false},
  dispose(){hub.scene.traverse(o=>o.geometry?.dispose?.());hub.env?.dispose?.();land.env?.dispose?.();paper.t.dispose();dials.t.dispose()},
  update(dt,time){
   st.t+=dt;const k=st.at,idle=Math.min(ctx.idle(),st.t+(ctx.film?7:0));st.exp=damp(st.exp,st.wantExp,st.wantExp?2.6:8,dt);rail.update(dt);if(st.inside)indoors(dt,time,k,idle);else outdoors(dt,time,k,idle);st.focusNow=damp(st.focusNow,st.focus,5,dt)
  }
 };
 function show(){if(!st.show){st.show=1;say('Part-way first. Follow it down as the rotor speeds up.')}}
 function fast(){st.inside=false;for(let i=0;i<4000&&!(sim.joined&&rpm(sim.w)>cruise-.1);i++){sim.want=best(rpm(sim.w));step(sim,.02)}st.joined=true}
 function indoors(dt,time,k,idle){
  hollow.set({gain:.022,freq:64});wind.set({gain:.014,freq:260});
  if(k==='show'){const want=st.t>4.2?3:st.t>2.9?2:st.t>1.5?1:0;if(want>st.lit){st.lit=want;snd.play('tool2',{gain:.03,rate:2.2})}if(st.t>4.8&&!st.told){st.told=1;ctx.hint('Drag the new mount onto its pins')}if(idle>14||ctx.film&&st.t>7)st.auto=1;if(st.auto)st.pull=1}
  paper.draw(Math.max(0,Math.floor(st.lit)));
  st.near=damp(st.near,k==='show'?(st.pull||0):1,k==='show'?(st.held?14:3.2):8,dt);if(k==='show'&&st.near>.965)seated();
  const e=k==='show'?smooth(st.near,0,1):1,small=innerWidth<innerHeight,turnIn=.30*Math.sin(st.t*.5);hand(small?0:-.030,(small?.088:.045)+.0012*Math.sin(time*.8),small?.42:.37,.22,-.30+turnIn*(1-e)*.6,.06);const rise=Math.sin(Math.PI*Math.min(1,e))*.03;
  mount.position.copy(q).lerp(seatP,e).addScaledVector(outward,rise+.05*(1-e)*e*4*.4);mount.quaternion.copy(handQ).slerp(seatQ,smooth(e,.15,.92));
  // The tag hangs straight down from the nearest corner and swings a little.
  tag.visible=k==='show'||k==='fit'&&st.t<1.1;if(tag.visible){tag.position.set(.041,.0285,tall?.029:-.029).applyQuaternion(mount.quaternion).add(mount.position);const c=eye.cam;tag.rotation.set(0,Math.atan2(c.position.x-tag.position.x,c.position.z-tag.position.z)+.18*Math.sin(time*1.1),.10*Math.sin(time*1.7+st.near*6),'YXZ');if(k==='fit')tag.position.addScaledVector(V(.1,-.9,.5),st.t*st.t*.8)}
  let all=true;for(const s of hub.screwsB){if(k==='fit'&&st.t>s.go){if(s.out>1.5)snd.play('tool1',{gain:.12,rate:1.15+hub.screwsB.indexOf(s)*.09});const was=s.out;s.out=Math.max(0,s.out-dt*2.1);if(was>0&&s.out<=0){snd.play('tool2',{gain:.16,rate:1+hub.screwsB.indexOf(s)*.1});snd.tick({gain:.12})}}const u=clamp(s.out,0,1.6);s.position.copy(s.home);s.position.y+=.034*Math.min(1,u)+.5*Math.max(0,u-1)**2;s.rotation.y=u*14;s.visible=u<1.5;all&&=u<=0}
  if(k==='fit'&&all&&st.t>3.3){if(st.loose!==0){st.loose=0;st.dropAt=st.t;snd.play('latch1',{gain:.2});snd.hit([[520,.12,1],[1240,.06,.4]],{gain:.14})}if(st.t>st.dropAt+.9)agree()}
  st.lean=damp(st.lean??1,st.loose??1,9,dt);hub.pose(k==='agree'?st.wiggle||0:0,{cracked:false,loose:st.lean});
  // A small turn there and back proves it: both numbers move as one.
  if(k==='agree'){const u=clamp((st.t-1.2)/2.6,0,1);st.wiggle=5*Math.sin(Math.PI*u)**2;motor.set({gain:u>0&&u<1?.16:0,rate:1.2});if(st.t>4.9)leave()}else motor.set({gain:0});
  const w=st.wiggle||0,b=k==='agree'||k==='leave';hub.meters[0].meter.set(90-w,1);hub.meters[1].meter.set(st.loose===0?90-w:88.8,st.loose===0?1:Math.sin(time*7)>0?2:1);hub.alarmM.emissiveIntensity=damp(hub.alarmM.emissiveIntensity,st.loose===0?0:Math.sin(time*6.5)>-.2?3:.1,14,dt);hub.red.intensity=hub.alarmM.emissiveIntensity*.009;
  beam.shadow.needsUpdate=true;
  const c=eye.cam.position.distanceTo(rail.cur.eye)>4?rail.cur.eye:eye.cam.position;st.focus=k==='leave'?1.4:Math.max(.2,c.distanceTo(k==='show'?mount.position:seatP));look.exposure=1.15*st.exp;look.occlusion=1;look.aperture=.010;look.bloom=.07;hub.dust.material.uniforms.power.value=.5
 }
 const shudder=V();
 function outdoors(dt,time,k,idle){
  if(st.shut){st.shut=Math.min(1,st.shut+dt*.8);if(st.shut>=1&&!st.shutHit){st.shutHit=1;snd.play('lock1',{gain:.22})}H.door.rotation.y=-1.9*(1-smooth(st.shut,0,1))}else H.door.rotation.y=-1.9;
  const n1=rpm(sim.w);
  if(k==='wait'){if(st.t>2.2)pitch()}
  if(k==='pitch'){if(idle>8&&!st.show&&!st.byHand)ctx.hint('Drag down, or press the down arrow');if(idle>14)show();if(sim.angle<60||st.show)st.struggle+=dt;if(st.struggle>17&&!sim.joined&&!st.held&&!st.show)show();if(st.show)sim.want=best(n1);
   if(sim.stall>.55&&sim.angle<22&&n1<5&&!st.show&&st.told<1){st.told=1;say("Too flat, too soon. The wind can't get a grip.",'Drag back up to the warm marks')}
   if(st.told===1&&st.struggle>8&&!st.show&&sim.stall>.4){st.told=2;say('Part-way first. Follow it down as the rotor speeds up.')}
   if(sim.angle>38&&sim.angle<60&&n1>2.4&&!st.show&&st.told<3&&st.struggle>6){st.told=3;say('Part-way first. Follow it down as the rotor speeds up.')}}
  if(k!=='brake'){const m=k==='pitch'||k==='wait'?2:1;for(let i=0;i<2;i++)step(sim,dt*m/2);if(k==='wait'||k==='pitch'&&sim.angle>84)sim.w=Math.max(sim.w,.0)}
  if(k==='run'||k==='meadow'||k==='compare'||k==='end')sim.want=0;
  if(sim.joined&&!st.joined){st.joined=true;st.clunk=1;snd.thud({gain:.5});snd.play('thump1',{gain:.4,rate:.8});snd.hit([[46,.9,1],[93,.5,.5]],{gain:.4,snap:.2})}
  if(k==='pitch'&&sim.joined){st.run+=dt;if(sim.kW>972||st.run>5&&sim.kW>300)running()}if(k==='run'&&st.t>5)meadow();
  H.angle=Math.PI+sim.turned;H.pitch=sim.angle*rad;const load=(1-sim.angle/90)*clamp(sim.w/1.2,0,1);st.shake=ctx.still?0:sim.stall*clamp(1-sim.angle/40,0,1);H.flex.value=2.4*load+.35*st.shake*Math.sin(time*23);
  H.best.value=k==='pitch'||k==='wait'?best(n1):-1;land.update(dt,time);
  {const u=mist.uni,on=k==='wait'||k==='pitch'||k==='run'||k==='brake'&&st.t>2.4;u.power.value=damp(u.power.value,on?.34*(k==='run'?.4:1):0,2,dt);mist.visible=u.power.value>.004;u.run.value+=dt*(k==='pitch'||k==='wait'?12:9);u.clock.value=time;u.stall.value=damp(u.stall.value,sim.stall*clamp(1.2-sim.angle/50,0,1),5,dt);u.grip.value=damp(u.grip.value,clamp((90-sim.angle)/40,0,1)*(1-sim.stall),4,dt);u.px.value.set(ctx.rend.domElement.width,ctx.rend.domElement.height,0)}
  // The camera steps back as the rotor finds its speed.
  if((st.at==='pitch'||st.at==='run')&&!rail.busy){const u=smooth(n1,4.2,11.5),a=lerp(11.6,92,u),s=lerp(-4.4,-44,u),y=lerp(-1.3,-14,u);rail.drift(p(a,s,y),p(0,lerp(-.1,-3,u),lerp(-.75,-4,u)),1.1,dt);rail.cur.arm=lerp(10,60,u);rail.cur.fov=damp(rail.cur.fov,lerp(38,46,u),1,dt);rail.cur.wide=lerp(30,36,u);if(st.shake>.1)rail.shot.eye.add(shudder.set(0,Math.sin(time*31),Math.sin(time*27)).multiplyScalar(.012*st.shake))}
  if(st.shake>.05&&!ctx.still)eye.hand.y+=Math.sin(time*29)*.0006*st.shake;
  if(ctx.still&&k==='meadow'&&st.t>5)compare();
  // Sun, sky and the days going by -----------------------------------------------
  let el=sunUp,az=sunAz,power=1;
  if(k==='compare'){const T0=2.4,D=ctx.still?3:10,u=clamp((st.t-T0)/D,0,1),e=u<.5?2*u*u:1-2*(1-u)*(1-u),was=Math.floor(st.days);st.days=days*lerp(u,e,.35);if(!ctx.still&&u>0&&u<1){const c=(st.days+.10)%1;az=90+360*c;el=30*Math.sin(tau*c);power=smooth(el,-1,8);sky.uni.skyNight.value=.62*smooth(el,2,-14);sky.uni.clouds.value=st.days*4/days}else{sky.uni.skyNight.value=damp(sky.uni.skyNight.value,0,4,dt)}
   if(st.t>T0+3.6&&!st.told){st.told=1;say('The pale turbine is still waiting for the same part.')}
   if(Math.floor(st.days)>was)snd.tick({gain:.10});if(u>=1&&!st.stopHit){st.stopHit=1;snd.play('metal1',{gain:.3,rate:.8});snd.hit([[180,.08,1],[900,.04,.5]],{gain:.3,snap:.7});say(`About ${Math.round(mwh)} megawatt hours. A year of power for ${homes} American homes.`)}
   if(st.t>T0+D+4.6&&st.told<9){st.told=9;say('Same crew, same climb, same weather. Only the wait for the part changed.');ctx.stamp(`Running. About ${Math.round(days)} days sooner.`);ctx.done();st.done=true}
   st.wire.uniforms.glow.value=damp(st.wire.uniforms.glow.value,1,1.2,dt);st.wire.uniforms.reach.value=st.lineLen*1.02*smooth(st.t,.6,T0+2.4)+20;twin.pale.uniforms.power.value=damp(twin.pale.uniforms.power.value,1,1.5,dt);{const v=lost(st.days*24)/1000,r=st.rest=damp(st.rest||0,st.stopHit?1:0,9,dt),q=x=>lerp(x,Math.floor(x*10+.01)/10,r);dials.draw(q(st.days),q(v))}}
  st.wire.uniforms.clock.value=time;st.wire.uniforms.px.value.set(ctx.rend.domElement.width,ctx.rend.domElement.height,0);
  const back=k==='compare'&&st.t>12.4,sd=sky.uni.sunDir.value,to=bearing(az,Math.max(el,.5));if(k==='compare'&&!ctx.still){if(back)sd.lerp(to,1-Math.exp(-dt*2)).normalize();else sd.copy(to)}else sd.copy(to);st.power=back?damp(st.power,1,2,dt):power;
  land.sunUni.sunLight.value.set(...day).multiplyScalar(st.power);land.lampPower=k==='compare'?sky.uni.skyNight.value*1.4:0;land.panes.value=.22+.5*(k==='compare'?sky.uni.skyNight.value:0);if(k==='compare')sky.fresh();
  const near=k==='compare';aimSun(sd,near?box:h,st.power);sun.shadow.normalBias=near?.02:.05;
  // Sound: slow single breaths become a steady beat, then the whole ridge.
  const ph=(H.angle*3/tau)%1,beat=Math.pow(.5+.5*Math.cos(ph*tau),3),v=clamp(sim.w/1.4,0,1),dist=k==='meadow'?.9:k==='compare'?.35:lerp(.6,1,v);swish.set({gain:.22*v*dist*beat,freq:150+260*v},.04);swish2.set({gain:.09*v*v*dist*beat,freq:700+500*ph},.03);wind.set({gain:.05+.05*v,freq:330+90*Math.sin(time*.5)});hollow.set({gain:k==='wait'?.02:0});motor.set({gain:Math.abs(sim.want-sim.angle)>.3&&k==='pitch'?.10:0,rate:.9});
  groan.set({gain:.10*sim.stall*clamp(1-sim.angle/40,0,1)*(.7+.3*Math.sin(time*17)),freq:38+3*Math.sin(time*5)});hum.set({gain:sim.joined?.022+.03*clamp(sim.kW/980,0,1)*(k==='compare'?1.3:1):0,freq:50});const s=k==='run'?smooth(st.t,0,3):k==='meadow'?1:k==='compare'?(st.stopHit?Math.max(0,1-(st.t-12.4)*.12):1):0;swell.set({gain:.045*s,freq:98},.6);
  const c=eye.cam.position;st.focus=k==='compare'?(st.told>=9?120:3.4):k==='meadow'?9:c.distanceTo(h);look.contrast=k==='meadow'?1.24:1.1;look.exposure=(k==='meadow'?.60:.92)*st.exp;look.occlusion=k==='compare'?.6:.25;look.aperture=k==='compare'?.0024:k==='meadow'?.0022:.006;look.bloom=k==='meadow'?.11:.07
 }
 land.scene.updateMatrixWorld(true);await ctx.rend.compileAsync(land.scene,eye.cam).catch(()=>0);return S
}
