import * as T from 'three';
import {surface,dress,room} from '../engine/surfaces.js';
import {model,light} from '../engine/load.js';
import {packed,makeSky,rad,tau} from './ridge-land.js';
import {ring as gears,readings} from '../sim/rotor.js';
// Inside the hub of the old turbine, shared by It stopped and Turning again.
// One unit is one metre and the hub's centre is the origin. The hatch in the nose
// is towards +z. Blade B leaves up to the left, C up to the right, A straight down.
// At each blade a frame: x along the gear ring, y out along the blade, z to the hatch.
export const stations={B:150,C:30,A:270},reader=.814,plateAt=.90;
export const frame=n=>{const a=stations[n]*rad,b=new T.Vector3(Math.cos(a),Math.sin(a),0),x=new T.Vector3(b.y,-b.x,0);return new T.Matrix4().makeBasis(x,b,new T.Vector3(0,0,1))};
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp;
const segs={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'};
// A small hand meter: black figures on a lit grey glass, the kind with bars.
export function meter(label,unit='deg'){
 const c=document.createElement('canvas');c.width=512;c.height=204;const g=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.flipY=false;let was='';
 const bars={a:[12,0,76,0],b:[88,12,0,64],c:[88,88,0,64],d:[12,164,76,0],e:[0,88,0,64],f:[0,12,0,64],g:[12,82,76,0]};
 const glyph=(ch,x,y,k,col)=>{for(const s of 'abcdefg'){const [px,py,w,h]=bars[s],on=(segs[ch]||'').includes(s);g.fillStyle=on?col:'rgba(20,28,22,.035)';const t=21;g.beginPath();if(w){g.moveTo(x+(px-3)*k,y+py*k);g.lineTo(x+(px+t*.42)*k,y+(py-t/2)*k);g.lineTo(x+(px+w-t*.42)*k,y+(py-t/2)*k);g.lineTo(x+(px+w+3)*k,y+py*k);g.lineTo(x+(px+w-t*.42)*k,y+(py+t/2)*k);g.lineTo(x+(px+t*.42)*k,y+(py+t/2)*k)}else{g.moveTo(x+px*k,y+(py-3)*k);g.lineTo(x+(px+t/2)*k,y+(py+t*.42)*k);g.lineTo(x+(px+t/2)*k,y+(py+h-t*.42)*k);g.lineTo(x+px*k,y+(py+h+3)*k);g.lineTo(x+(px-t/2)*k,y+(py+h-t*.42)*k);g.lineTo(x+(px-t/2)*k,y+(py+t*.42)*k)}g.closePath();g.fill()}};
 const M={tex,value:0,set(v,mood=0){M.value=v;const text=v.toFixed(1),key=text+mood;if(key===was)return;was=key;g.fillStyle=mood===2?'#e8a03a':mood===1?'#cfd8b8':'#b9c6b4';g.fillRect(0,0,512,204);const q=g.createLinearGradient(0,0,0,204);q.addColorStop(0,'rgba(255,255,255,.16)');q.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=q;g.fillRect(0,0,512,204);
  g.fillStyle='#161c17';g.font='700 34px Manrope,Arial';g.textAlign='left';g.fillText(label,22,42);g.font='600 30px Manrope,Arial';g.textAlign='right';g.fillText(unit,492,42);let x=455;const k=.78;for(const ch of [...text].reverse()){if(ch==='.'){x-=30*k;g.fillStyle='#161c17';g.beginPath();g.arc(x+13*k,62+160*k,11.5,0,7);g.fill();continue}x-=100*k;glyph(ch,x,62,k,'#0d120e');x-=27*k}tex.needsUpdate=true}};M.set(90);return M
}
export async function makeHub(ctx,{sky:name,nose,glow,peak,gain,ease=.09,sat=1.2,sun=[0,0,0],air,hills=1,lamp=1,lightUp=1}){
 const [hub,part,lm,sky]=await Promise.all([packed('ridge-hub.bin'),model('part.glb'),light(`ridge-hub-${name}.webp`).catch(()=>null),makeSky(name,{glow:glow-(nose-180),peak,gain,ease,sat,sun,air:[0,60,0,1]})]);
 const sc=new T.Scene(),P=hub.parts,S={scene:sc,sky,parts:P};ctx.room.grime.value??=ctx.grime;sky.uni.hills.value=hills;sc.add(sky.dome);
 // The shared bump helper can divide by nothing on a face seen exactly edge-on, which
 // leaves black specks. This keeps the plain normal there.
 const safe=(m,o=m)=>{const f=o.onBeforeCompile,k=o.customProgramCacheKey;m.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('return normalize(abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2));','vec3 k=abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2);float L=length(k);return L>0.&&L<1e20?k/L:n;')};m.customProgramCacheKey=()=>k.call(o)+'safe';return m},safely=new Map(),surf=(n,e)=>{const k=n+JSON.stringify(e||0);if(!safely.has(k)){const a=surface(n,e||{});const c=safe(a.clone(),a);if(n==='glassfibre')c.side=T.DoubleSide;safely.set(k,c)}return safely.get(k)};
 const meshes=o=>{const l=[];o?.traverse(x=>x.isMesh&&l.push(x));return l},plain=n=>{n=n.split('.')[0];return surf(n,n==='steel'?{wear:.2,brush:.15}:n==='oxide'?{wear:.2}:0)};
 const lit=new Map(),litOf=n=>{n=n.split('.')[0];if(!lm)return plain(n);if(!lit.has(n)){const a=plain(n),m=a.clone();m.onBeforeCompile=a.onBeforeCompile;m.customProgramCacheKey=a.customProgramCacheKey;m.lightMap=lm;m.lightMapIntensity=.785*lightUp;lit.set(n,m)}return lit.get(n)};
 const quiet=/grease|plastic|rubber|brass|glassfibre|paintwhite|dark|yellow|fabric|pot/;
 const use=(n,to=sc,{baked=false}={})=>{const o=P[n].clone(true);o.traverse(m=>{if(!m.isMesh)return;m.material=baked?litOf(m.material.name):plain(m.material.name);m.castShadow=!baked||!quiet.test(m.material.name);m.receiveShadow=true});o.position.set(0,0,0);o.quaternion.identity();to.add(o);if(baked)part2(o);return o};
 // Only what stands near the two places of work throws a shadow. The rest is in the baked light already.
 const spots=[[-.80,.47,-.80,.62],[.80,.47,-.80,.5]],part2=o=>{o.updateMatrixWorld(true);const list=[];o.traverse(m=>m.isMesh&&m.castShadow&&list.push(m));const v=new T.Vector3();for(const m of list){const g=m.geometry,p=g.attributes.position,I=g.index.array,near=[],far=[];for(let i=0;i<I.length;i+=3){v.fromBufferAttribute(p,I[i]).applyMatrix4(m.matrixWorld);const close=spots.some(([x,y,z,r])=>(v.x-x)**2+(v.y-y)**2+(v.z-z)**2<r*r);(close?near:far).push(I[i],I[i+1],I[i+2])}
  if(!far.length)continue;const cut=ix=>{const q=new T.BufferGeometry();Object.assign(q.attributes,g.attributes);q.setIndex(ix);q.boundingSphere=g.boundingSphere;return q};if(!near.length){m.castShadow=false;continue}const f=new T.Mesh(cut(far),m.material);f.receiveShadow=true;f.position.copy(m.position);f.quaternion.copy(m.quaternion);f.scale.copy(m.scale);m.parent.add(f);m.geometry=cut(near)}};
 S.room=use('room',sc,{baked:true});
 // The ring turns with blade B. Its teeth drive the small gears.
 const axis=V(Math.cos(150*rad),Math.sin(150*rad),0);S.turner=new T.Group();sc.add(S.turner);use('ring',S.turner,{baked:true});
 const at={};for(const n of 'BCA'){at[n]=new T.Group();at[n].applyMatrix4(frame(n));sc.add(at[n])}S.at=at;
 const B=at.B,pinA=24.5*rad;S.pinion=new T.Group();S.pinion.position.set(.816*Math.sin(pinA),0,-.816*Math.cos(pinA));B.add(S.pinion);use('pinion',S.pinion);
 S.reader=new T.Group();S.reader.position.set(0,plateAt,-reader);B.add(S.reader);const back=new T.Group();back.position.y=-plateAt;S.reader.add(back);S.star=use('star',back);use('reader',back);
 // The part, face to the visitor. Its own y points at the middle of the hub.
 const old=surf('machined',{wear:.7,tint:.45,rough:.33}),fresh=surf('machined'),fract=surface('fracture');
 S.scan={value:new T.Vector4(0,0,0,0)};
 const good=surface('machined',{wear:.5,tint:.25,rough:.3}).clone();dress(good,{marks:1,wear:.5,tint:.25,scale:9,key:'scan',uniforms:{scan:S.scan},fragmentHead:'uniform vec4 scan;',fragment:`{float k=vOwn.x*1000.-scan.x,w=max(fwidth(vOwn.x)*1000.,.22);float line=exp(-k*k/(w*w*2.));float passed=smoothstep(.0,-1.,k)*step(.5,scan.y);float mesh=max(1.-smoothstep(0.,.18,abs(fract(vOwn.x*1000./4.+.5)-.5)*4.-fwidth(vOwn.x)*500.),0.);totalEmissiveRadiance+=scan.y*(vec3(1.,.80,.52)*line*22.+vec3(1.,.72,.40)*passed*mesh*.55*scan.z);}`});
 safe(good);
 const partOf=(name,mat,to)=>{const o=part.parts[name].clone(true);o.traverse(m=>{if(!m.isMesh)return;m.material=mat||surface(m.material.name);m.castShadow=m.receiveShadow=true});to.add(o);return o};
 const seat=n=>{const g=new T.Group();g.position.set(0,plateAt,-reader);g.rotation.x=Math.PI;at[n].add(g);return g};
 const bearing=to=>{const g=new T.Group();g.position.y=.016;to.add(g);for(const k of ['outer','inner','cage',...Array.from({length:9},(_,i)=>'ball'+i)])partOf(k,null,g);return g};
 S.seatB=seat('B');S.seatC=seat('C');S.bearB=bearing(S.seatB);S.bearC=bearing(S.seatC);S.goodC=partOf('mount',good,S.seatC);partOf('mount',old,seat('A'));
 const screw=P.screw,screwsOf=to=>[[41,29],[-41,-29],[41,-29],[-41,29]].map(([x,z])=>{const o=screw.clone(true);o.traverse(m=>{if(m.isMesh){m.material=plain(m.material.name);m.castShadow=m.receiveShadow=true}});o.position.set(x/1000,0,z/1000);o.home=o.position.clone();to.add(o);return o});
 S.screwsC=screwsOf(S.seatC);S.screwsB=screwsOf(S.seatB);const pin=new T.CylinderGeometry(.00296,.0027,.026,20);for(const g of [S.seatB,S.seatC])for(const x of [-.049,.049]){const o=new T.Mesh(pin,surface('bright'));o.position.set(x,.004,0);o.castShadow=true;g.add(o)}
 // The cracked one. The crack is a real cut, and it can open a hair.
 S.open={value:0};S.oldMount=new T.Group();S.seatB.add(S.oldMount);
 {const o=partOf('cracked',null,S.oldMount);o.traverse(m=>{if(!m.isMesh)return;const g=m.geometry=m.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,a=33*rad,s=new Float32Array(p.count),key=i=>Math.round(p.getX(i)*2e5)+','+Math.round(p.getY(i)*2e5)+','+Math.round(p.getZ(i)*2e5),wall=new Map();
   const perp=i=>-Math.sin(a)*p.getX(i)-Math.cos(a)*p.getZ(i),along=i=>Math.cos(a)*p.getX(i)-Math.sin(a)*p.getZ(i),nq=i=>-Math.sin(a)*n.getX(i)-Math.cos(a)*n.getZ(i),near=i=>Math.abs(perp(i))<.0033&&along(i)>.016;
   for(let i=0;i<p.count;i++)if(near(i)&&Math.abs(nq(i))>.6){s[i]=-Math.sign(nq(i));wall.set(key(i),s[i])}for(let i=0;i<p.count;i++)if(!s[i])s[i]=near(i)&&wall.get(key(i))||Math.sign(perp(i))||1;
   g.setAttribute('side',new T.BufferAttribute(s,1));const c=m.material.name==='fracture'?fract.clone():old.clone();
   dress(c,{marks:1,wear:.7,tint:.45,scale:9,key:'cracked',uniforms:{open:S.open},vertexHead:'attribute float side;uniform float open;varying float vWall;',fragmentHead:'varying float vWall;',
    vertex:`vec3 transformed=position;{float a=atan(-position.z,position.x)-.57596;a=mod(a+3.14159265,6.2831853)-3.14159265;float k=1.-abs(a)/3.14159265;if(length(position.xz)<.001)k=0.;transformed.xz+=side*open*.5*k*vec2(-.54464,-.83867);float q=dot(position.xz,vec2(-.54464,-.83867));vWall=step(abs(q),.0033)*step(.016,dot(position.xz,vec2(.83867,-.54464)))*step(.6,abs(dot(normal.xz,vec2(-.54464,-.83867))));}`,
    // The broken face is two-tone: dark and smooth where it crept, bright and rough where it let go.
    fragment:`if(vWall>.98){float r=dot(vOwn.xz,vec2(.83867,-.54464))*1000.,late=smoothstep(47.,50.,r+2.*g1.r);metalnessFactor=mix(.35,.9,late);diffuseColor.rgb=mix(vec3(.10,.085,.07)*(1.+.35*sin(r*2.2+vOwn.y*260.)),vec3(.62,.62,.61),late);roughnessFactor=mix(.5,.75,late);}
     // A dark hairline of grease has crept out along the crack.
     float q=dot(vOwn.xz,vec2(-.54464,-.83867))*1000.,al=dot(vOwn.xz,vec2(.83867,-.54464))*1000.;float creep=exp(-q*q*.16)*step(16.,al)*step(.5,abs(vOwnN.y));diffuseColor.rgb*=1.-.55*creep*(.5+g2.r);roughnessFactor=mix(roughnessFactor,.25,creep*.5);`});m.material=safe(c);m.castShadow=true})}
 S.newMount=new T.Group();S.newMount.visible=false;partOf('mount',fresh,S.newMount);S.seatB.add(S.newMount);
 // Two hand meters clipped side by side, one on each sensor's cable.
 S.meters=['MOTOR','BLADE'].map((t,i)=>{const g=new T.Group(),m=meter(t);use('readout',g);const o=P.glass.clone(true);o.traverse(x=>{if(x.isMesh){x.material=new T.MeshStandardMaterial({color:0x050505,roughness:.12,emissive:0xffffff,emissiveMap:m.tex,emissiveIntensity:.62});x.castShadow=false;m.mat=x.material}});o.position.set(0,0,0);g.add(o);sc.add(g);g.meter=m;return g});
 // They ride on a bendy arm with a magnet foot on the bracket.
 {const arm=new T.CatmullRomCurve3([[-.925,.195,-.945],[-.885,.17,-.88],[-.80,.14,-.74],[-.765,.22,-.60],[-.765,.36,-.545],[-.765,.46,-.545]].map(p=>V(...p))),o=new T.Mesh(new T.TubeGeometry(arm,60,.0062,10),surface('dark')),f=new T.Mesh(new T.CylinderGeometry(.022,.022,.02,32),surface('steel'));f.position.set(-.927,.196,-.95);f.quaternion.setFromUnitVectors(V(0,1,0),axis.clone().negate());for(const m of [o,f]){m.castShadow=m.receiveShadow=true;sc.add(m)}
  S.meters.forEach((g,i)=>{g.position.set(-.75,.5-i*.087,-.522);g.lookAt(-.05,.26,-.12)})}
 // Red lamp, and the beam that throws the shadows.
 S.alarm=new T.Group();S.alarm.position.set(-.2,.82,-1.112);S.alarm.rotation.x=Math.PI/2;B.add(S.alarm);{const o=use('alarm',S.alarm);S.alarmM=surface('alarm').clone();S.alarmM.emissive=new T.Color(0xff1a08);S.alarmM.emissiveIntensity=0;o.traverse(m=>{if(m.isMesh){m.material=S.alarmM;m.castShadow=false}})}
 S.red=new T.PointLight(0xff2410,0,2.4,2);S.red.position.set(-.2,.80,-1.02);B.add(S.red);
 const torch=S.torch=new T.SpotLight(0xfff2e0,4.77*lamp,0,30*rad,.6,2);torch.position.set(.30,.62,.62);torch.target.position.set(-.866,.5,-.7);torch.castShadow=true;torch.shadow.mapSize.setScalar(ctx.small?1024:2048);torch.shadow.camera.near=.2;torch.shadow.camera.far=3;torch.shadow.bias=-.0004;torch.shadow.normalBias=.0012;torch.shadow.radius=3.2;torch.shadow.autoUpdate=false;torch.shadow.needsUpdate=true;sc.add(torch,torch.target);
 // FORGE's own lamp: small, warm, and always pointing at what it is looking at.
 const warm=S.warm=new T.SpotLight(0xffb566,0,0,9*rad,.7,2);warm.position.set(.15,-.15,.35);sc.add(warm,warm.target);
 // The hatch, hinged on the right. Angle 0 is shut.
 S.door=new T.Group();S.door.position.set(.352,0,2.42);{const d=P.door.clone(true);d.position.set(-.352,0,0);d.quaternion.identity();d.traverse(m=>{if(m.isMesh){m.material=plain(m.material.name).clone();m.material.onBeforeCompile=plain(m.material.name).onBeforeCompile;m.material.side=T.DoubleSide}});S.door.add(d)}S.door.rotation.y=2.1;sc.add(S.door);
 if(!lm){const a=new T.HemisphereLight(0x8a93a8,0x2a211a,.35);sc.add(a);S.fill=a}
 // Dust, only where the beam crosses it.
 {const n=ctx.small?60:160,p=new Float32Array(n*3);for(let i=0;i<n;i++){const t=Math.random();p[i*3]=.3-1.1*t+(Math.random()-.5)*.6*t;p[i*3+1]=.62-.1*t+(Math.random()-.5)*.6*t;p[i*3+2]=.62-1.2*t+(Math.random()-.5)*.6*t}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:room.clock,power:{value:.5}},vertexShader:'uniform float clock;varying float a;void main(){vec3 p=position+.02*vec3(sin(clock*.21+position.y*40.),sin(clock*.17+position.x*50.),cos(clock*.19+position.z*30.));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(2.2/-q.z,1.,5.);a=smoothstep(.1,.35,-q.z)*(.4+.6*sin(clock*.9+position.x*90.));}',fragmentShader:'varying float a;uniform float power;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vec3(1.,.93,.82)*max(0.,a)*power*exp(-r*r*3.),1.);}'});S.dust=new T.Points(g,m);S.dust.frustumCulled=false;sc.add(S.dust)}
 // Poses everything from one number: how far the visitor has turned the blade.
 let last='';
 S.pose=(d,{cracked=true,loose=0,parked=90}={})=>{const r=readings(d,cracked),tilt=Math.max(r.tilt,loose*8)*.6*rad*(d<0?1:1);S.r=r;S.turner.quaternion.setFromAxisAngle(axis,-d*rad);S.pinion.rotation.y=-6.286*rad-d*rad*gears.teeth/14;
  S.reader.rotation.x=tilt;S.star.rotation.y=-12*rad-r.blade*rad*gears.ratio;S.bearB.rotation.x=tilt*.0;const key=d.toFixed(3)+tilt.toFixed(3)+cracked;if(key!==last){last=key;torch.shadow.needsUpdate=true}return r};
 // What the metal in here reflects: this room, drawn once from its middle.
 S.surround=()=>{// A lamp's face is small and very bright, and metal lives on it.
  const card=new T.Mesh(new T.CircleGeometry(.36,32),new T.MeshBasicMaterial({color:new T.Color(7,6.6,6),side:T.DoubleSide})),card2=new T.Mesh(new T.PlaneGeometry(.9,.16),new T.MeshBasicMaterial({color:new T.Color(2.2,2.7,3.6),side:T.DoubleSide}));card.position.set(.45,.75,.72);card.lookAt(0,0,0);card2.position.set(.1,-.55,.95);card2.lookAt(0,0,0);sc.add(card,card2);
  const g=new T.PMREMGenerator(ctx.rend),keep=S.dust.visible;S.dust.visible=false;for(let i=0;i<2;i++){torch.shadow.needsUpdate=true;const e=g.fromScene(sc,0,.05,30).texture;S.env?.dispose?.();S.env=e;sc.environment=e}sc.remove(card,card2);g.dispose();S.dust.visible=keep;torch.shadow.needsUpdate=true};
 S.point=(o,v=V())=>{o.updateWorldMatrix(true,false);return v.setFromMatrixPosition(o.matrixWorld)};
 S.pose(0);S.surround();return S
}
