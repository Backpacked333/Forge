import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {shotOf} from '../engine/camera.js';
import {surface,dress} from '../engine/surfaces.js';
import {model,json} from '../engine/load.js';
import {makeShop,L,U,bench} from './weeks-shop.js';
import {plans,shop as money,mills,limit,mark,sure,spring,shown} from '../sim/software.js';
// Sell the thinking. The visitor is the machinist: three plans arrive as clay on
// the real vise. Push one down to say yes. Touch what is wrong to say no.
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,V=(...a)=>new T.Vector3(...a),ease=t=>t*t*(3-2*t),out=t=>1-Math.pow(1-t,3),TAU=Math.PI*2,pick=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
const VX=2,VZ=.35,PLATE=bench.top+.12,BED=PLATE+.82,SEAT=BED+.2,JAW=PLATE+1.27,GX=6.75,GZ=.1,SLAT=bench.top+.56,KX=VX-3.3;
export async function make(ctx){
 const [shop,kit,part,tools,loops]=await Promise.all([makeShop(ctx),model('software.glb'),model('part.glb'),model('tools.glb'),json('software-kerf.json')]),sc=shop.scene,{D}=shop,S=ctx.sound,P=kit.parts;
 const lit=(name,o)=>shop.lit(surface(name,{shop:8,...o}));
 const extra={cast2:()=>lit('alu',{rough:.46,bump:.35,wear:.4,tint:.12,scale:7}),stainless:()=>lit('steel',{color:0xb3b6b8,rough:.27}),clay:null};
 // Pale clay that turns to metal from the bottom up, when a plan becomes a part.
 const clays=new Set();
 function clay(name,o={},shape={}){const fill={value:-9},m=surface(name,{shop:'c'+clays.size,...o,uniforms:{fill,...shape.uniforms},key:'clay'+(shape.key||''),vertexHead:shape.head||'',vertex:shape.vertex||'',fragmentHead:'uniform float fill;',
  fragment:/* glsl */`{float edge=vSpot.y+(g1.r-.5)*.12,k=smoothstep(fill-.012,fill+.012,edge);vec3 body=vec3(.66,.61,.53)*(.9+.2*g2.r);
   float thumb=g2.g*.6+g1.r*.4;diffuseColor.rgb=mix(diffuseColor.rgb,body,k);roughnessFactor=mix(roughnessFactor,.86+.1*thumb,k);metalnessFactor*=1.-k;if(k>.01)normal=normalize(mix(normal,bend(normal,vec2(dFdx(thumb),dFdy(thumb))*.004,faceDirection),k));}`});
  shop.lit(m);m.userData.fill=fill;clays.add(m);return m}
 const dressed=(o,mat)=>{o.traverse(m=>{if(!m.isMesh)return;const n=m.material.name.split('.')[0];m.material=mat||(extra[n]?extra[n]():shop.mats(n));m.castShadow=m.receiveShadow=true});return o};
 const put=(n,x,y,z,mat)=>{const o=dressed(P[n].clone(true),mat);o.scale.setScalar(U);o.position.set(x,y,z);sc.add(o);return o};
 const canvas=(w,h,draw,k=1)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const again=(...a)=>{g.save();g.clearRect(0,0,w,h);draw(g,...a);g.restore();t.needsUpdate=true};again();return {t,again}};
 const paper=(map,o={})=>{const m=new T.MeshStandardMaterial({map,roughness:.85,...o});dress(m,{tint:.08,scale:.5,key:'paper'});return shop.lit(m)};
 const chalkM=(map,color=0xe9e5da)=>{const m=new T.MeshStandardMaterial({color,map,transparent:true,roughness:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});dress(m,{key:'chalk'});return shop.lit(m)};
 const hand='"Segoe Print","Bradley Hand","Marker Felt",Manrope,Arial';
 // Chalk is broken up by the grain of what it is drawn on.
 const rub=(g,w,h,n=500)=>{g.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){g.globalAlpha=.75*pick(i,3);g.fillRect(pick(i,1)*w,pick(i,2)*h,1+pick(i,4)*2.4,1)}g.globalCompositeOperation='source-over';g.globalAlpha=1};

 // The vise ------------------------------------------------------------------
 put('viseBody',VX,PLATE,VZ);const jaw=put('viseJaw',VX,PLATE,VZ),screw=put('viseScrew',VX,PLATE,VZ),handle=put('viseHandle',VX,PLATE+.5,VZ+3.3),rails=put('parallels',VX,BED,VZ);
 let gap=1.6;const setGap=w=>{gap=w;const z=VZ+w-.72;jaw.position.z=z;screw.position.z=z-.3;handle.position.z=z+3.0;handle.rotation.z=-w*9;rails.position.z=VZ-.72+w/2;rails.scale.z=U*Math.min(1,w/.86)};
 const middle=w=>VZ-.72+w/2;setGap(1.6);
 // Chalk arrows on top of the jaws: this is where it squeezes.
 const arrow=canvas(120,60,g=>{g.strokeStyle='#fff';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(16,31);g.lineTo(100,29);g.moveTo(78,12);g.lineTo(102,29);g.lineTo(80,49);g.stroke();rub(g,120,60,240)}).t,arrows=[1,-1].map(s=>{const m=new T.Mesh(new T.PlaneGeometry(.52,.26),chalkM(arrow));m.rotation.set(-Math.PI/2,0,s*Math.PI/2);if(s>0){m.position.set(0,.1275,.2/U*0+.026);jaw.add(m);m.scale.setScalar(1/U);m.position.y=.12715}else{m.position.set(VX,PLATE+1.2715,VZ-.72-.29);sc.add(m)}m.receiveShadow=true;return m});arrows[0].position.set(0,.12715,.03);

 // The three plans, in clay ----------------------------------------------------
 const wireM=shop.lit(surface('brass',{shop:8,color:0xa8875c,rough:.5,scale:.8}));
 const wire=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.02),m=new T.Mesh(new T.TubeGeometry(c,Math.min(1500,pts.length*4),.011,7),wireM);m.castShadow=true;return m};
 const one=new T.Group(),two=new T.Group(),three=new T.Group(),all=[one,two,three];for(const g of all){g.visible=false;sc.add(g)}
 // 1. Bearing mount on its strip of spare metal.
 const mountM=clay('machined',{marks:1}),stripM=clay('alu',{rough:.4});{const strip=new T.Mesh(new RoundedBoxGeometry(.116,.009,.092,2,.0008).translate(0,.0045,0),stripM),m=new T.Mesh(part.parts.mount.geometry,mountM);m.position.y=.09;m.scale.setScalar(U);strip.scale.setScalar(U);one.add(strip,m);for(const q of [strip,m])q.castShadow=q.receiveShadow=true;
  const pts=[[-1.35,1.6,-.6],[-1.1,.62,-.55]];for(let i=0;i<8;i++){const z=-.5+i*.143,a=i%2?1:-1;pts.push([-.68*-a,.4,z],[.68*-a,.4,z])}for(let i=0;i<=54;i++){const a=i/54*TAU*3+.6;pts.push([Math.cos(a)*.39,.41-.075*i/54*3,Math.sin(a)*.39])}for(let i=0;i<=60;i++){const a=i/60*TAU*3+.6,r=.17;pts.push([Math.cos(a)*r,.36-.2*i/60,Math.sin(a)*r])}pts.push([.05,.8,0],[.1,1.7,-.1]);one.add(wire(pts))}
 // 2. Mounting plate. Flat clay, and a wire round every edge a laser would cut.
 const bow={value:0},plateM=clay('steel',{color:0xb3b6b8,rough:.27,wear:.2},{uniforms:{bow},key:'bow',head:'uniform float bow;',vertex:'vec3 transformed=position;transformed.y+=bow*(.0051-position.z*position.z)*6.;'}),plate=new T.Mesh(P.plate.geometry,plateM);plate.scale.setScalar(U);plate.castShadow=plate.receiveShadow=true;two.add(plate);
 const kerfs=new T.Group();two.add(kerfs);let run=0;const spots=[];{const pos=[],at=[];for(const l of loops){const n=l.length/2;let px=0,pz=0;for(let i=0;i<=n;i++){const k=(i%n)*2,x=l[k]*.01,z=-l[k+1]*.01;if(i){run+=Math.hypot(x-px,z-pz);pos.push(px,.031,pz,x,.031,z);at.push(run-Math.hypot(x-px,z-pz),run);spots.push([run,x,z])}else spots.push([run,x,z,1]);px=x;pz=z}}
  const c2=loops.map(l=>{const n=l.length/2,q=[];for(let i=0;i<=n;i++)q.push([l[(i%n)*2]*.01,.055,-l[(i%n)*2+1]*.01]);return q});for(const q of c2){const c=new T.CatmullRomCurve3(q.slice(0,-1).map(p=>V(...p)),true,'catmullrom',.02),m=new T.Mesh(new T.TubeGeometry(c,Math.min(600,q.length*2),.008,6,true),wireM);m.castShadow=true;kerfs.add(m)}
  const g=new T.BufferGeometry(),quad=[],side=[],when=[],idx=[];for(let i=0;i<pos.length/6;i++){const [a,b,c,d,e,f]=pos.slice(i*6,i*6+6),l=Math.hypot(d-a,f-c)||1,nx=-(f-c)/l,nz=(d-a)/l,k=quad.length/3;for(const [x,z,s,w] of [[a,c,-1,at[i*2]],[a,c,1,at[i*2]],[d,f,-1,at[i*2+1]],[d,f,1,at[i*2+1]]]){quad.push(x+nx*s*.016,.0315,z+nz*s*.016);side.push(s);when.push(w)}idx.push(k,k+1,k+2,k+1,k+3,k+2)}
  g.setAttribute('position',new T.Float32BufferAttribute(quad,3));g.setAttribute('side',new T.Float32BufferAttribute(side,1));g.setAttribute('when',new T.Float32BufferAttribute(when,1));g.setIndex(idx);
  const hot=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{now:{value:-1}},vertexShader:'attribute float side,when;varying float s,w;void main(){s=side;w=when;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float s,w;uniform float now;void main(){float age=now-w;if(age<0.)discard;float h=exp(-age*1.9),k=1.-s*s;vec3 c=vec3(9.,2.6,.5)*h*h*3.+vec3(.9,.12,.02)*h;gl_FragColor=vec4(c*k+vec3(.012,.011,.01),k*(.85*max(h,.55)));}'}));hot.renderOrder=5;two.add(hot);two.userData.hot=hot.material.uniforms.now}
 // 3. Gearbox housing. Its thin wall can be squeezed out of round, and the bore
 // cut round inside it, each by its own amount.
 const outer={value:0},inner={value:0},wallV=/* glsl */`vec3 transformed=position;{float r=length(position.xz);if(r>.0455&&r<.062){float c=(position.x*position.x-position.z*position.z)/(r*r),up=smoothstep(.004,.036,position.y),k=smoothstep(.0485,.0565,r);transformed.xz+=position.xz/r*mix(inner,outer,k)*c*up;}}`;
 const houseM=clay('machined',{rough:.27,wear:.25,tint:.05,scale:9,marks:0},{uniforms:{outer,inner},key:'oval',head:'uniform float outer,inner;',vertex:wallV}),house=new T.Mesh(P.housing.geometry,houseM);house.scale.setScalar(U);house.castShadow=house.receiveShadow=true;three.add(house);
 const path3=new T.Group();three.add(path3);{const pts=[[-.9,1.5,-.3],[-.5,.75,-.2]];for(let i=0;i<=120;i++){const a=i/120*TAU*4+2.6;pts.push([Math.cos(a)*.455,.47-.3*i/120,Math.sin(a)*.455])}pts.push([.1,.6,.1],[.2,1.4,.2]);path3.add(wire(pts));const p2=[];for(let i=0;i<=64;i++){const a=i/64*TAU;p2.push([Math.cos(a)*.535,.445,Math.sin(a)*.535])}path3.add(wire(p2))}
 const mandM=clay('oxide',{color:0x4a4d50,metal:.8}),mand=put('mandrel',VX,BED-.02,VZ,mandM);mand.visible=false;
 // What the bore should be: one chalk line, perfectly round.
 const round=new T.Mesh(new T.TorusGeometry(.485,.007,6,120).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xfff6e2}));round.position.y=.425;round.visible=false;three.add(round);
 // The cutter that bores it, and the laser that cuts the plate.
 const borer=new T.Group();for(const n of ['holder','mill10']){const o=dressed(tools.parts[n].clone(true));o.scale.setScalar(U);o.position.set(0,0,0);if(n==='holder')o.position.y=.2;borer.add(o)}borer.visible=false;sc.add(borer);
 const grate=put('grate',GX,bench.top,GZ),nozzle=put('nozzle',GX,SLAT+6,GZ);nozzle.visible=false;const spark=new T.Mesh(new T.SphereGeometry(.035,12,8),new T.MeshBasicMaterial({color:0}));spark.material.color.setRGB(40,30,18);spark.visible=false;sc.add(spark);
 // Little bright drops that fall through the slats.
 const drops=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(180*3),3)),new T.PointsMaterial({color:0xffffff,size:.05,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));drops.material.color.setRGB(14,6,1.6);drops.frustumCulled=false;drops.visible=false;sc.add(drops);const fly=Array.from({length:180},()=>({life:0,v:V(),p:V(0,-9,0)}));
 const scrap=put('scrap',10.3,bench.top,-.2);scrap.rotation.y=.25;

 // Paper: what the plan says --------------------------------------------------
 const slip=canvas(300,210,(g,p=0,held='')=>{g.fillStyle='#efe7d3';g.fillRect(0,0,300,210);g.fillStyle='#c2281b';g.fillRect(0,0,300,5);g.fillStyle='#26231f';g.font='700 21px Plex,monospace';g.fillText(plans[p].key,18,40);g.textAlign='right';g.font='400 13px Plex,monospace';g.fillText(`Plan ${p+1} of 3`,282,38);g.textAlign='left';g.fillText(plans[p].name,18,60);g.fillRect(18,72,264,1);g.font='600 15.5px Plex,monospace';const rows=[['Hold','jaws on the spare strip'],['Hold','lay it on the slats'],['Hold',held?'from inside the bore':'jaws on the outside']][p],cut=['Mill, one side','Laser, do not mill','Mill, both sides'][p];g.fillText(rows[0],18,102);g.fillText('Cut',18,130);g.fillText('Time',18,158);g.font='400 15.5px Plex,monospace';g.fillText(rows[1],72,102);g.fillText(cut,72,130);g.fillText(p===2?(held?'88 + 6 minutes':'88 minutes'):plans[p].minutes+' minutes',72,158);if(held){g.strokeStyle='#c2281b';g.lineWidth=2;g.beginPath();g.moveTo(70,107);g.lineTo(272,105);g.stroke()}g.fillStyle='#26231f88';g.font='400 12px Plex,monospace';g.fillText('Signed',18,194);g.fillRect(72,195,140,.8)},3);
 const slipO=new T.Mesh(new T.PlaneGeometry(2.1,1.47),paper(slip.t,{side:T.DoubleSide}));slipO.rotation.set(-.3,.3,0,'YXZ');slipO.position.set(VX-2.2,bench.top+.76,-2.2);slipO.castShadow=slipO.receiveShadow=true;sc.add(slipO);const peg=new T.Mesh(new RoundedBoxGeometry(1.2,.7,.5,2,.04),lit('wood',{scale:.4}));peg.position.set(VX-2.25,bench.top+.35,-2.62);peg.rotation.set(-.3,.3,0,'YXZ');peg.castShadow=peg.receiveShadow=true;sc.add(peg);
 const label=canvas(330,90,(g,a='',b='')=>{g.fillStyle='#efe7d3';g.fillRect(0,0,330,90);g.fillStyle='#26231f';g.font='700 25px Plex,monospace';g.fillText(a,16,38);g.font='400 18px Plex,monospace';g.fillText(b,16,68)},2),labelO=new T.Mesh(new T.PlaneGeometry(1.65,.45),paper(label.t,{side:T.DoubleSide,emissive:0x8a8a8a,emissiveMap:label.t}));labelO.visible=false;labelO.castShadow=true;sc.add(labelO);
 // The chalk ring that marks what was wrong.
 const ringC=canvas(256,256,g=>{g.strokeStyle='#fff';g.lineWidth=13;g.lineCap='round';g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU*1.12-1.9,r=104+7*Math.sin(a*1.7+1);g[i?'lineTo':'moveTo'](128+Math.cos(a)*r,128+Math.sin(a)*r*.93)}g.stroke();rub(g,256,256,900)}).t,ringO=new T.Mesh(new T.PlaneGeometry(.62,.62),chalkM(ringC,0xffe9c4));ringO.material.polygonOffsetFactor=-6;ringO.visible=false;sc.add(ringO);shop.skip.push(ringO);
 // The reason, stamped in brass and hung on the rail for next time.
 const words=canvas(440,200,g=>{g.fillStyle='#6d5024';g.globalAlpha=.0;g.fillRect(0,0,440,200);g.globalAlpha=1;g.fillStyle='#1d1407';g.font='800 40px Plex,monospace';g.textAlign='center';g.fillText('THIN WALL',238,66);g.fillText('HOLD FROM',238,114);g.fillText('INSIDE',238,162);},1.5),tag=put('tag',VX+3,bench.top+.03,2.2);{const m=new T.Mesh(new T.PlaneGeometry(.082,.0373),chalkM(words.t,0xffffff));m.rotation.x=-Math.PI/2;m.position.set(.002,.00172,0);m.material.color.setHex(0x3a2a10);tag.traverse(o=>{if(o.isMesh){o.material=shop.copy(o.material);o.material.emissive?.setRGB(.17,.108,.036)}});tag.add(m)}tag.visible=false;
 {const rail=new T.Mesh(new T.CylinderGeometry(.075,.075,24.6,16),lit('steel',{scale:.8}));rail.rotation.z=Math.PI/2;rail.position.set(4.1,bench.top+.72,-3.45);rail.castShadow=rail.receiveShadow=true;sc.add(rail)}
 const hook=V(VX-1.7,bench.top+.98,-3.36);

 // Hours: forty blocks, ten jobs of four. Then who pays, and the test ----------
 const hoursX=-7.6,cube=new T.InstancedMesh(new RoundedBoxGeometry(.05,.034,.046,2,.0008).translate(0,.017,0),lit('alu',{rough:.36,wear:.2,tint:.04,scale:9}),40),cubes=Array.from({length:40},(_,i)=>({x:hoursX+(i%10)*.62+(pick(i,1)-.5)*.05,y:bench.top+Math.floor(i/10)*.34,z:-1.2+(pick(i,2)-.5)*.05,r:(pick(i,3)-.5)*.16,t:-1}));cube.castShadow=cube.receiveShadow=true;cube.frustumCulled=false;cube.visible=false;sc.add(cube);
 const slate=canvas(420,250,(g,n=40)=>{g.fillStyle='#20262a';g.fillRect(0,0,420,250);for(let i=0;i<60;i++){g.fillStyle=`rgba(230,230,220,${.05*pick(i,1)})`;g.fillRect(pick(i,2)*420,pick(i,3)*250,120*pick(i,4),14*pick(i,5))}g.fillStyle='#f0ede2';g.font=`700 128px ${hand}`;g.textAlign='center';g.fillText(n,210,138);g.font=`600 34px ${hand}`;g.fillText('hours of planning',210,190);g.fillText('a week',210,228);g.globalCompositeOperation='destination-out';g.globalCompositeOperation='source-over'},1.6),stand=(tex,w,h,x,z,ry=0,frame='wood')=>{const o=new T.Group(),b=new T.Mesh(new RoundedBoxGeometry(w+.16,h+.16,.07,2,.02),lit(frame,{scale:.4})),f=new T.Mesh(new T.PlaneGeometry(w,h),paper(tex,{roughness:.9}));f.position.z=.037;o.add(b,f);o.position.set(x,bench.top+(h+.16)/2*.98,z);o.rotation.set(-.16,ry,0,'YXZ');o.traverse(q=>{q.castShadow=q.receiveShadow=true});sc.add(o);return o};
 const slateO=stand(slate.t,2.6,1.55,hoursX-2.1,-1.5,.3);slateO.visible=false;
 const bill=canvas(420,330,g=>{g.fillStyle='#efe7d3';g.fillRect(0,0,420,330);g.fillStyle='#26231f';g.font='700 27px Plex,monospace';g.fillText('One small shop',24,48);g.fillRect(24,64,372,1.5);g.font='400 21px Plex,monospace';const row=(a,b,y,w=400)=>{g.font=`${w} 21px Plex,monospace`;g.textAlign='left';g.fillText(a,24,y);g.textAlign='right';g.fillText(b,396,y);g.textAlign='left'};row('Hours back a year',money.hours.toLocaleString('en-US'),104);row('At $75 an hour','$'+money.value.toLocaleString('en-US'),142);g.fillRect(24,164,372,1);row('We would charge','$'+money.price.toLocaleString('en-US'),204,700);g.font='400 17px Plex,monospace';g.fillStyle='#26231fb0';g.fillText('A fifth of what it is worth.',24,238);g.fillText('Our estimate, not a price list.',24,264)},2),billO=stand(bill.t,2.1,1.65,hoursX+4.1,1.1,.02);billO.visible=false;
 // Four mills in clay, each with the spread it was measured at.
 const four=mills.map((m,i)=>{const o=put('clayMill',9.0+i*1.62,bench.top,-.9,lit('white',{color:0xb9ab95,rough:.92,bump:.5,wear:.2,tint:.12,scale:7}));o.rotation.y=-.32;const c=canvas(220,120,g=>{g.fillStyle='#20262a';g.fillRect(0,0,220,120);g.fillStyle='#f0ede2';g.textAlign='center';g.font=`600 27px ${hand}`;g.fillText(m.name,110,38);g.fillStyle=m.fits?'#f0ede2':'#ff8a70';g.font=`700 45px ${hand}`;g.fillText(m.spread.toFixed(3),110,92)},1.6),s=stand(c.t,1.1,.6,9.0+i*1.62-.05,.55,-.2);const p=new T.Mesh(new RoundedBoxGeometry(.6,.05,.42,2,.01),paper(slip.t));p.castShadow=true;sc.add(p);o.visible=s.visible=p.visible=false;return {m,o,s,p,x:o.position.x}});
 // One hundred plans nobody showed it before.
 const marks=Array.from({length:mark.of},(_,i)=>i).sort((a,b)=>pick(a,17)-pick(b,17)).slice(0,mark.of-mark.pass),test=canvas(420,540,(g,n=0)=>{g.fillStyle='#efe7d3';g.fillRect(0,0,420,540);g.fillStyle='#26231f';g.font='700 25px Plex,monospace';g.fillText('100 plans, read blind',26,46);g.font='400 17px Plex,monospace';g.fillText('Would you cut it without a change?',26,74);for(let i=0;i<100;i++){const x=28+(i%10)*37,y=96+Math.floor(i/10)*36;g.strokeStyle='#26231f77';g.lineWidth=1.4;g.strokeRect(x,y,25,25);if(i<n){const no=marks.includes(i);g.strokeStyle=no?'#c2281b':'#16203f';g.lineWidth=3.6;g.lineCap='round';g.beginPath();if(no){g.moveTo(x+5,y+6);g.lineTo(x+20,y+20);g.moveTo(x+20,y+5);g.lineTo(x+5,y+21)}else{g.moveTo(x+4,y+14);g.lineTo(x+10,y+21);g.lineTo(x+25,y+1)}g.stroke()}}g.fillStyle='#26231f';g.font='700 22px Plex,monospace';if(n){const bad=marks.filter(m=>m<n).length;g.fillText(`Example: ${n-bad} yes, ${bad} no`,26,494)}g.font='400 16px Plex,monospace';g.fillText(`Pass mark: ${mark.pass}`,26,520)},1.8),testO=stand(test.t,2.35,3.02,VX-5.6,.2,.22);testO.visible=false;
 const key=put('key',KX+.4,bench.top+.05,2.35);{const c=canvas(330,46,g=>{g.fillStyle='#000';g.font='800 31px Manrope,Arial';g.textBaseline='middle';g.fillText('TRUSTED PLAN',4,25)},2),m=new T.Mesh(new T.PlaneGeometry(.062,.0086),chalkM(c.t,0x1a1c1e));m.rotation.x=-Math.PI/2;m.position.set(.0725,.00338,0);key.add(m);const n=canvas(80,80,g=>{g.fillStyle='#000';g.font='800 70px Manrope,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('1',40,44)},2),q=new T.Mesh(new T.PlaneGeometry(.02,.02),chalkM(n.t,0x1a1c1e));q.rotation.x=-Math.PI/2;q.position.set(.0095,.00415,0);key.add(q)}key.visible=false;

 // The act --------------------------------------------------------------------
 const face=()=>({focus:null});const pt=V();const F=(x,y,z)=>()=>pt.set(x,y,z).distanceTo(ctx.eye.cam.position);
 const shots={start:shotOf([VX-4.6,13.6,10.4],[VX+1.6,11.0,-5],33,{focus:F(VX,10.7,.2),tall:.5}),vise:shotOf([VX-2.95,12.75,6.0],[VX+.34,10.42,-1.1],31.5,{focus:()=>sub==='learn'&&t>.3&&t<3.4?tag.position.distanceTo(ctx.eye.cam.position):F(VX,10.75,.1)(),tall:.5}),grate:shotOf([GX-2.7,12.6,5.9],[GX+.55,9.75,-1.0],32,{focus:F(GX,9.85,.1),tall:.75}),over:shotOf([VX-1.7,14.5,3.9],[VX+.25,10.6,-.25],30,{focus:F(VX,10.9,.1),tall:.55}),hours:shotOf([hoursX+.3,12.1,8.2],[hoursX+1.5,9.9,-1.6],38,{focus:F(hoursX+2,9.9,-.8),tall:.6}),bill:shotOf([hoursX+2.5,11.9,6.9],[hoursX+3.35,9.95,-.2],36,{focus:F(hoursX+4.1,10,1.1),tall:.4}),four:shotOf([9.7,12.6,7.6],[11.2,9.35,-1.2],36,{focus:F(11.3,9.8,.3),tall:.75}),test:shotOf([VX-5.4,11.9,6.9],[VX-6.5,10.35,0],34,{focus:F(VX-5.6,10.7,.4),tall:.35}),key:shotOf([VX-3.6,11.6,6.2],[VX-2.75,10.15,1.4],28,{focus:()=>key.getWorldPosition(pt).distanceTo(ctx.eye.cam.position),tall:.4})};
 // A phone is narrow: stand straight in front of the wide things.
 if(ctx.small){shots.bill=shotOf([hoursX+3.4,11.8,6.9],[hoursX+4.15,9.85,.9],36,{focus:F(hoursX+4.1,10,1.1),tall:.45});shots.four=shotOf([10.6,13,8.6],[11.75,9.4,-1.1],36,{focus:F(11.3,9.8,.3),tall:1.15});shots.hours=shotOf([hoursX+.2,12.3,8.6],[hoursX+1.2,9.8,-1.6],38,{focus:F(hoursX+2,9.9,-.8),tall:1.2});shots.test=shotOf([VX-4.9,11.9,6.9],[VX-5.5,10.05,0],34,{focus:F(VX-5.6,10.7,.4),tall:.62})}
 let step=0,sub='',t=0,depth=0,target=0,push=0,held=false,kerf=-1,tool=0,heldInside=false,wrongs=0,after=null,auto=0,hoursLeft=40,ticks=0,lampAt=V(VX,10.6,0),front=0,shake=0;const lift=[1.15,1.05,1.2],flyer={on:false,p:V(),v:V(),r:V()};const saw=S.loop('laser',{gain:0}),bore=S.loop('cut',{gain:0,rate:1.1}),room=S.hiss({gain:.018,freq:320,q:.4,type:'lowpass'}),far=S.loop('plantR',{gain:.018,rate:.9});
 const at=(s,n=0)=>{sub=s;t=0;if(n)after=n},cam=(n,s=2.4)=>ctx.eye.go(shots[n],s);
 const ask=['You are the machinist. Is this plan safe to cut?','A thin plate. This plan says: do not mill it.','A gearbox housing. Is this one safe?'],how='Push it down to approve. Or touch what looks wrong.';
 // Put a paper next to the part as the camera sees it, so it never covers the part or the card.
 const across=V(),beside=(o,h,right,up)=>{const m=ctx.eye.cam.matrixWorld;o.position.copy(h).addScaledVector(across.setFromMatrixColumn(m,0),right).addScaledVector(across.setFromMatrixColumn(m,1),up);o.scale.setScalar(ctx.small?.72:1)};
 function bring(p){step=p;at('arrive');auto=0;depth=target=0;push=0;wrongs=0;all.forEach((g,i)=>g.visible=i===p);slipO.visible=peg.visible=scrap.visible=grate.visible=true;slip.again(p,p===2&&heldInside?'in':'');ringO.visible=labelO.visible=round.visible=false;bow.value=outer.value=inner.value=0;for(const m of clays)m.userData.fill.value=-9;path3.visible=kerfs.visible=true;if(two.userData.hot)two.userData.hot.value=-1;kerf=-1;flyer.on=nozzle.visible=spark.visible=false;for(const f of fly)f.life=0;sparks(0,false);saw.set({gain:0});bore.set({gain:0});borer.visible=false;three.rotation.set(0,0,0);
  if(p===0){setGap(1.16)}if(p===1){setGap(1.5);mand.visible=false}if(p===2&&!heldInside){setGap(1.42);rails.visible=true;mand.visible=false}
  cam(p===1?'grate':'vise',p?2.2:3);ctx.say(ask[p],how);S.play('air',{gain:.05,rate:1.2})}
 const widths=[.92,0,1.18];
 const home=()=>step===1?V(GX,SLAT,GZ):V(VX,step===2&&heldInside?BED+.32:SEAT,middle(step===0?.92:1.18));
 function approve(){if(sub!=='ask')return;at('click');depth=target=1;S.play(step===1?'metal1':'latch1',{gain:.28});S.thud({gain:.3});ctx.stamp&&0;if(step===0)ctx.say('Good. The jaws hold metal that gets cut away.','');if(step===1)ctx.say('A laser needs about a minute. A mill, over an hour.','');if(step===2)ctx.say(heldInside?'Held from inside, the wall stays round.':'The jaws close on the wall.','')}
 function refuse(p){if(sub!=='ask')return;wrongs++;
  if(step===2&&!heldInside){const hit=touch(p),wall=hit&&hit.point.y>three.position.y+.12&&Math.hypot(hit.point.x-three.position.x,hit.point.z-three.position.z)>.44;if(wall||!p){const n=wall?hit.point.clone().sub(three.position).setY(0).normalize():V(-.45,0,.89).normalize();ringO.position.copy(three.position).addScaledVector(n,.605).setY(three.position.y+.27);ringO.lookAt(ringO.position.clone().add(n));ringO.visible=true;at('seen');S.tick({gain:.14});ctx.say('You saw it. The jaws squash the thin wall.','');return}ctx.say('Close. Look where the jaws press.',how);S.tick({gain:.08});return}
  if(step===1){at('bend');ctx.say('Try it in the vise, then. Three millimetres bends like a ruler.','');return}
  S.tick({gain:.08});shake=.3;ctx.say(step===0?'That is fine. The jaws only touch spare metal.':'That grip holds. The jaws never touch the wall.','Push it down to approve.')}
 function touch(p){if(!p)return null;const g=all[step];return p.ray.intersectObject(step===2?house:step===1?plate:one,true).find(h=>h.object.visible)}
 const over=p=>{const b=home();pt.copy(b).setY(b.y+.6).project(ctx.eye.cam);return Math.hypot((p.x-pt.x)*ctx.eye.cam.aspect,p.y-pt.y)<.62};

 function moves(dt,time){
  t+=dt;const g=all[step],h=home();
  if(step<3){
   // Clay floats a little above where it would sit, and gives under the hand.
   if(sub==='arrive'){const k=out(clamp(t/1.1,0,1));g.position.copy(h);g.position.y+=lift[step]+(1-k)*2.6;g.rotation.y=(1-k)*.5+(step===0?0:0);if(t>1.25)at('ask')}
   if(sub==='ask'){const idle=ctx.idle();if(idle>8&&idle<14)ctx.hint('Push it down to approve. Or touch what looks wrong.');if(idle>14&&!held){auto+=dt;if(step===2&&!heldInside){if(auto>3.4)refuse(null)}else if(auto>2.2)target=Math.min(1,target+dt*.45)}else auto=0;
    if(!held&&idle<14)target+=(0-target)*Math.min(1,dt*5);depth+=(target-depth)*Math.min(1,dt*16);const res=depth<.7?depth:.7+(depth-.7)*.8;g.position.copy(h);g.position.y+=lift[step]*(1-res)+(ctx.still?0:Math.sin(time*1.3)*.018*(1-depth));g.rotation.y=0;g.rotation.z=shake>0?Math.sin(time*50)*.02*shake:0;shake=Math.max(0,shake-dt);if(depth>.93)approve()}
   if(sub==='click')clicked(dt,time,g,h);
   if(sub==='seen')redraw(dt,g,h);
   if(sub==='bend')bends(dt,time,g,h);
   if(sub==='fail')fails(dt,time,g,h)
  }else tellMoney(dt,time)
 }
 const fillUp=(m,a,b,k)=>{m.userData.fill.value=k<=0?-9:lerp(a,b,k)};
 function clicked(dt,time,g,h){
  g.position.copy(h);if(!ctx.still)g.position.y+=Math.max(0,.05*Math.exp(-t*14)*Math.sin(t*60));
  if(step===1){const k=clamp((t-.5)/.9,0,1);fillUp(plateM,h.y-.1,h.y+.2,k);kerfs.visible=k<1;kerfs.position.y=-k*.03;const T0=1.5,long=5.2;if(t>T0-1.1&&t<T0+long+1.6){nozzle.visible=true;const run1=clamp((t-T0)/long,0,1)*run,s=spots.findIndex(q=>q[0]>=run1),a=spots[Math.max(0,s)]||spots.at(-1);const down=ease(clamp((t-T0+1.1)/1,0,1))*(1-ease(clamp((t-T0-long)/1.2,0,1)));nozzle.position.set(h.x+a[1],h.y+.075+(1-down)*7,h.z+a[2]);const on=t>T0&&t<T0+long;two.userData.hot.value=on||t>T0?run1+Math.max(0,t-T0-long)*2:-1;spark.visible=on;spark.position.set(h.x+a[1],h.y+.035,h.z+a[2]);saw.set({gain:on?.1:0});kerf=on?1:-1;sparks(dt,on,spark.position)}else{nozzle.visible=false;spark.visible=false;saw.set({gain:0});kerf=-1;sparks(dt,false,spark.position)}if(t>T0+long+2.4)bring(2);return}
  if(step===0||heldInside){const w=widths[step===0?0:2],close=ease(clamp(t/.32,0,1));if(step===0)setGap(lerp(1.16,.92,close));const k=clamp((t-.55)/1.5,0,1);if(step===0){fillUp(mountM,h.y-.05,h.y+.55,k);fillUp(stripM,h.y-.05,h.y+.55,k)}else{fillUp(houseM,h.y-.05,h.y+.6,k);fillUp(mandM,BED-.1,BED+.6,k);path3.visible=k<1}one.children[2].visible=step===0?k<.9:one.children[2].visible;if(t>.3&&t-dt<=.3)S.play('clamp1',{gain:.2});if(t>(step===0?3.6:3.2)){if(step===0)bring(1);else{three.visible=true;at('learn');step=2;S.play('metal3',{gain:.1});ctx.say('Your reason is saved. The next plan will know it.','');sub='learn'}}return}
  // The wrong yes: it goes in like a right one.
  const sq=ease(clamp((t-.1)/.8,0,1));setGap(lerp(1.42,1.18-.012*sq,clamp(t/.3,0,1)));if(t>.32&&t-dt<=.32)S.play('clamp2',{gain:.26});if(t>1.1){at('fail');cam('over',1.6);path3.visible=false}
 }
 const big=spring*shown*.001;  // metres in the model: 0.03 mm drawn 250 times
 function fails(dt,time,g,h){
  g.position.copy(h);const k1=ease(clamp(t/1.2,0,1)),fill=clamp((t-.2)/1.2,0,1);fillUp(houseM,h.y-.05,h.y+.6,fill);
  const c0=2.3,c1=5.4,cutting=clamp((t-c0)/(c1-c0),0,1),open=ease(clamp((t-6.0)/.5,0,1)),jig=ctx.still?0:Math.exp(-(t-6.0)*5)*Math.sin((t-6)*44)*(t>6?1:0);
  // Squeezed along the jaws: narrow that way, wide the other way.
  outer.value=big*k1*(1-open);inner.value=t<c1?big*k1*(1-cutting):-big*open*(1+.35*jig);
  borer.visible=t>c0-1.1&&t<c1+1;if(borer.visible){const a=(t-c0)*TAU*1.55,d=ease(clamp((t-c0+1.1)/1.1,0,1))*(1-ease(clamp((t-c1)/.8,0,1)));borer.position.set(h.x+Math.cos(a)*.43,h.y+.12+(1-d)*3.4,h.z+Math.sin(a)*.43);borer.rotation.y=time*30}bore.set({gain:cutting>0&&cutting<1?.12:0});
  setGap(1.168+.32*open);if(t>6&&t-dt<=6){S.play('release1',{gain:.22});S.ring({gain:.05})}
  if(t>1.2&&t<c0&&ctx.film!==9)ctx.say('Look down the bore. The wall bows in.','');if(t>c0&&t<6)ctx.say('Cut round, while it is squeezed.','');
  round.visible=t>6.7;if(t>6.7){if(t-dt<=6.7){label.again('0.03 mm out of round',`Drawn ${shown} times too big`);labelO.visible=true;ctx.say('Let go, and it springs oval. Scrap.','')}beside(labelO,h,ctx.small?0:1.46,ctx.small?1.1:.42);labelO.quaternion.copy(ctx.eye.cam.quaternion)}
  // Into the bin with it.
  if(t>10.2){round.visible=labelO.visible=false;if(!flyer.on){flyer.on=true;flyer.p.copy(h);flyer.v.set(8.8,8.2,-.6);cam('grate',1.4);S.play('air',{gain:.08})}const u=t-10.2;three.position.set(h.x+9.2*u*.9,h.y+7.4*u-9.6*u*u,h.z-.6*u);three.rotation.set(u*2.2,0,-u*3.4);if(three.position.y<bench.top+1.1&&u>.4){three.visible=false;at('again');S.play('metal2',{gain:.4,rate:.8});S.ring({gain:.22});S.play('thump3',{gain:.3})}}
 }
 function redraw(dt,g,h){
  // The plan is drawn again: jaws let go, and three segments push out from inside.
  const a=home();if(t<1.5){g.position.copy(a);g.position.y+=lift[2]*(1-depth);return}ringO.visible=t<1.9;if(t-dt<1.5){S.play('release2',{gain:.12});ctx.say('So the plan is drawn again, held from inside.','')}
  const k=ease(clamp((t-1.6)/1.1,0,1)),m=ease(clamp((t-2.0)/1.2,0,1));setGap(lerp(1.42,1.32,k));rails.visible=false;mand.visible=t>2;mand.position.set(VX,BED-.02+(1-m)*1.6,middle(1.32));for(const x of [mandM])x.userData.fill.value=-9;g.position.set(VX,SEAT+lift[2]+k*.55,middle(lerp(1.18,1.32,k)));
  if(t>3.5){heldInside=true;depth=target=0;slip.again(2,'in');S.tick({gain:.1});widths[2]=1.32;ctx.say('Six minutes more a part. Is it safe now?','Push it down to approve.');auto=0;at('ask')}
 }
 function bends(dt,time,g,h){
  // Two jaws on the edges of a thin sheet.
  const v0=V(VX,JAW-.12,middle(1.42)),a=ease(clamp(t/1.2,0,1)),b=ease(clamp((t-3.8)/1.1,0,1)),k=a*(1-b),sq=ease(clamp((t-1.25)/.9,0,1))*(1-ease(clamp((t-3.5)/.3,0,1)));if(t-dt<=0)cam('vise',1.3);if(t>3.7&&t-dt<=3.7)cam('grate',1.4);
  g.position.lerpVectors(pt.copy(h).setY(h.y+lift[1]),v0,k);g.position.y+=Math.sin(Math.PI*k)*.8*(1-k);setGap(lerp(1.5,1.375,sq));bow.value=sq*(.98+(ctx.still?0:.03*Math.sin(time*70)*(t>2.2&&t<3.4?1:0)))*.62;if(t>1.3&&t-dt<=1.3)S.play('clamp1',{gain:.2});if(t>2.2&&t-dt<=2.2)S.hit([[190,.5,.6],[310,.4,.4],[523,.3,.2]],{gain:.16,snap:.1});kerfs.visible=k<.02;
  if(t>5){bow.value=0;ctx.say('So lay it on the slats instead.','Push it down to approve.');depth=target=0;at('ask')}
 }
 const sparks=(dt,on,p)=>{drops.visible=on||fly.some(f=>f.life>0);const a=drops.geometry.attributes.position;fly.forEach((f,i)=>{if(f.life<=0&&on&&Math.random()<dt*(ctx.small?5:11)){f.life=.25+Math.random()*.4;f.p.copy(p);const q=Math.random()*TAU,s=.6+Math.random()*2.2;f.v.set(Math.cos(q)*s,Math.random()<.72?-2-Math.random()*2:1+Math.random()*1.8,Math.sin(q)*s)}if(f.life>0){f.life-=dt;f.v.y-=16*dt;f.p.addScaledVector(f.v,dt);if(f.p.y<bench.top+.05){f.p.y=bench.top+.05;f.v.y*=-.3}}else f.p.y=-50;a.setXYZ(i,f.p.x,f.p.y,f.p.z)});a.needsUpdate=true};
 const M4=new T.Matrix4(),Q=new T.Quaternion(),E3=new T.Euler(),sv=V();
 function hours(dt){cubes.forEach((c,i)=>{if(c.t>=0)c.t+=dt*1.5;const u=clamp(c.t,0,1),gone=u>=1;E3.set(u*2,c.r+u*3,u);sv.setScalar(gone?0:U);M4.compose(pt.set(c.x+u*u*13,c.y+Math.sin(u*Math.PI)*2.1,c.z-u*2.5),Q.setFromEuler(E3),sv);cube.setMatrixAt(i,M4)});cube.instanceMatrix.needsUpdate=true}
 const beats=['hours','bill','four','test','key'];let beat=0,st_key=false;
 function next(b){beat=b;at(beats[b]);const n=beats[b];slipO.visible=peg.visible=scrap.visible=grate.visible=false;billO.visible=b===1;cam(n==='hours'?'hours':n,2.6);
  if(n==='hours'){cube.visible=slateO.visible=true;hours(0);ctx.say('A small shop: 40 hours of planning a week.','')}
  if(n==='bill'){ctx.say('First to pay: a small shop with one programmer.',`About ${money.hours.toLocaleString('en-US')} hours back a year.`)}
  if(n==='four'){for(const f of four)f.o.visible=f.s.visible=f.p.visible=true;ctx.say('In the end: one maker, many plants, four different mills.','')}
  if(n==='test'){testO.visible=true;const [a,b2]=sure();ctx.say(`The test we must pass: ${mark.pass} of ${mark.of} plans approved unchanged.`,`That would put the true rate between ${Math.round(a*100)} and ${Math.round(b2*100)} percent.`)}
  if(n==='key'){key.visible=true;ctx.say('Key 1 of 2: a plan people trust.','');S.ring({gain:.06})}}
 function tellMoney(dt,time){
  const n=sub,film=ctx.film?.85:1;
  if(n==='hours'){hours(dt);if(t>2.6){const want=Math.min(40-money.after,Math.floor((t-2.6)*11));for(let i=39;i>=40-want;i--)if(cubes[i].t<0){cubes[i].t=0;S.tick({gain:.05,pan:.2})}const left=40-want;if(left!==hoursLeft){hoursLeft=left;slate.again(left)}if(left===money.after&&t>5.6&&t-dt<=5.6)ctx.say(`${money.before} hours of planning a week becomes ${money.after}.`,'')}if(t>9*film)next(1)}
  if(n==='bill'&&t>6.5*film)next(2);
  if(n==='four'){four.forEach((f,i)=>{const k=ease(clamp((t-1-i*.8)/.7,0,1));f.p.position.set(f.x,bench.top+2.6-1.18*k,-.9);f.p.rotation.set(0,-.32,0);if(k>=1&&!f.set){f.set=1;S.play(f.m.fits?'latch2':'thump1',{gain:.14})}if(!f.m.fits&&k>=1&&!ctx.still){const q=Math.exp(-Math.max(0,t-1-i*.8-.7)*.55)*.03;f.o.position.x=f.x+Math.sin(time*63)*q;f.p.position.x=f.x+Math.sin(time*63)*q*1.4;f.p.position.y+=.05+Math.abs(Math.sin(time*41))*q}});if(t>4.6&&t-dt<=4.6)ctx.say('Same plan, four mills. Plant\u00a03 cannot keep the promise.',`Its spread is ${mills[2].spread} mm. The limit is ${limit}.`);if(t>10*film)next(3)}
  if(n==='test'){const w=Math.min(100,Math.floor(Math.max(0,t-1)*24));if(w!==ticks){ticks=w;test.again(w);if(w%4===0)S.tick({gain:.03})}if(t>9*film)next(4)}
  if(n==='key'){const k=out(clamp(t/1.6,0,1));key.position.set(lerp(KX+.4,KX,k),lerp(bench.top+.05,bench.top+1.12,k),lerp(2.35,2.75,k));key.rotation.set(lerp(0,1.05,k),lerp(0,.1,k)+(ctx.still?0:Math.sin(time*.8)*.06),0);if(t>1.5&&!st_key){st_key=true;ctx.store.keys={...ctx.store.keys,plan:true};ctx.stamp('Key 1: a plan a machinist will sign.');ctx.done()}}
 }
 // Between the plans and the money: the tag goes up on the rail.
 const facing=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2-.12,0,.05)),hung=new T.Quaternion().setFromEuler(new T.Euler(1.45,.05,0));
 function learn(dt){const k=ease(clamp((t-.2)/1.0,0,1)),u=ease(clamp((t-2.7)/1.3,0,1));tag.visible=true;const a=pt.set(VX-1.2,bench.top+2.45,3.0);tag.position.set(lerp(a.x+1.4*(1-k),hook.x,u),lerp(a.y+(1-k)*-.8,hook.y-.12,u)+Math.sin(Math.PI*u)*1.0,lerp(a.z,hook.z,u));tag.quaternion.copy(ctx.eye.cam.quaternion).multiply(facing).slerp(hung,u);if(t>.2&&t-dt<=.2)S.hit([[2100,.5,.5],[3300,.35,.3],[5100,.2,.2]],{gain:.16});if(t>4&&t-dt<=4)S.ring({gain:.05});if(t>4.9){step=3;next(0)}}

 const mouse=()=>sub==='ask';
 return {scene:sc,shots,start:'start',limits:{x:.28,y:.16,zoom:.3},shop,get step(){return step},get sub(){return sub},
  look:()=>({exposure:shop.S.exposure*1.02,bloom:.03,vignette:.42,contrast:1.16,saturation:1.1,aperture:.024,maxBlur:.013,shadows:[.96,1,1.05],lights:[1.03,1,.96]}),
  hero:()=>step<3?home().setY(home().y+.4):key.position.clone(),
  back:{how:'FORGE would propose how to hold and cut the part. A machinist approves it or points at what is wrong, and that reason changes the next plan. The squeezed bore is a thin ring formula with one guess in it, drawn '+shown+' times too big.',hard:'One bad plan can wreck a spindle, so the machinist will check the next ten by hand. We also never see the cut, and if results don’t come back the learning stops.',worth:`One shop gets about ${money.hours.toLocaleString('en-US')} expert hours back a year, worth about $${money.value.toLocaleString('en-US')}. At a fifth of that, we would charge $${money.price.toLocaleString('en-US')}. All of it is our estimate.`},
  controls:[{id:'yes',type:'button',label:'Push the plan down to approve it',run(){if(sub==='ask'){depth=.9;target=1;approve()}}},{id:'no',type:'button',label:'Touch what looks wrong',run(){refuse(null)}},{id:'on',type:'button',label:'Go on',run(){if(step>2&&beat<4)next(beat+1)}}],
  enter(){shop.enter();shop.every.room=60;shop.cu.thick.value=.00036;shop.hour(10.45,{lamps:.2,warm:.3});D.on=1;D.power=125;shop.lamp.color.setHex(0xffcf9e);bring(0);ctx.eye.cut(shots.start);if(ctx.still)ctx.eye.cut(shots.vise);else cam('vise',3.6)},
  update(dt,time){
   if(sub==='learn')learn(dt),t+=dt;else if(sub==='again'){t+=dt;if(t>.9){ctx.say('Try that one again. Touch what was wrong.','');bring(2);ctx.say('Try that one again. What was wrong with it?','Touch the part of the plan that spoils it.')}}else moves(dt,time);
   shop.hour(10.45+.04*Math.sin(time*.03),{lamps:.2,warm:.3});const h=step<3?home():beat===0?V(hoursX+2.4,9.6,-1):beat===1?V(hoursX+3.2,9.9,.9):beat===2?V(11.4,9.6,-.4):beat===3?V(VX-5.6,10.4,.3):V(KX+.4,10,2.7);D.at.copy(h).setY(h.y+.3);const want=clamp(h.x+2.9,-6,15);front+=((step>2?1:0)-front)*Math.min(1,dt*1.6);const lx=lerp(shop.lampX,want,Math.min(1,dt*2.2));shop.setLamp(lx,-3.45,lerp(lx-2,h.x+lerp(.9,1.5,front),.9),lerp(14.35,14.3,front),lerp(-1.2,Math.min(5.4,h.z+4.2),front));shop.update(dt,time);
   if(kerf>0){shop.inside.position.copy(spark.position).setY(spark.position.y+.25);shop.inside.intensity=26+14*Math.random()*(ctx.still?0:1);shop.inside.color.setRGB(1,.62,.3)}else shop.inside.intensity=0;
   L.dust.value=.22;for(const q of L.feet.value)q.z=0;room.set({gain:.02})
  },
  grab(p){if(!mouse()||!over(p))return null;held=true;let y0=p.py,moved=0;return {move(q){moved+=Math.abs(q.dx)+Math.abs(q.dy);if(moved>6)target=clamp((q.py-y0)/(innerHeight*(step===1?.17:.2)),-.12,1.05)},up(q){held=false;if(q.tap&&sub==='ask')refuse(q)}}},
  press(){if(step>2&&beat<4&&t>1.5)next(beat+1)},
  hover:p=>mouse()&&over(p)?'grab':step>2&&beat<4?'pointer':'',
  key(e){if(sub==='ask'){if(e.key==='ArrowDown'||e.key==='Enter'){target=Math.min(1.05,target+.34);auto=0;return true}if(e.key==='x'||e.key==='Backspace'){refuse(null);return true}}else if(step>2&&beat<4&&(e.key==='Enter'||e.key===' ')){next(beat+1);return true}return false},
  jump(k){if(k>=3){step=3;all.forEach((g,i)=>g.visible=i===2);heldInside=true;setGap(1.32);rails.visible=false;mand.visible=true;mand.position.set(VX,BED-.02,middle(1.32));three.position.copy(V(VX,BED+.32,middle(1.32)));houseM.userData.fill.value=mandM.userData.fill.value=99;path3.visible=false;next(k-3)}else bring(k)},approve,refuse
 }
}
