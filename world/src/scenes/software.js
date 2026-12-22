import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {shotOf} from '../engine/camera.js';
import {surface,dress} from '../engine/surfaces.js';
import {model,json} from '../engine/load.js';
import {makeShop,L,U,bench} from './weeks-shop.js';
import {arrows,glass,melt,melted as melts,thread,tick,timed} from './software-plan.js';
import {makeMoney,MX,RAIL} from './software-money.js';
import {plans,shop as money,mills,limit,mark,sure,spring,shown} from '../sim/software.js';
// Sell the thinking. The visitor is the machinist. A plan hangs over the vise as a
// thing you can walk round: the part, the block it comes from, the path of the tool
// and the jaws. Push it down to say yes. Touch what is wrong to say no.
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,V=(...a)=>new T.Vector3(...a),ease=t=>t*t*(3-2*t),out=t=>1-Math.pow(1-t,3),TAU=Math.PI*2,pick=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
// The strip stands on tall rails, so the jaws stop 1.5 mm below the part itself.
const VX=2,VZ=.35,PLATE=bench.top+.12,BED=PLATE+.82,JAW=PLATE+1.27,SEAT=JAW-.25,SEAT1=JAW-.075,GX=6.75,GZ=.1,SLAT=bench.top+.56,MM=.01;
export async function make(ctx){
 const [shop,kit,part,path,loops]=await Promise.all([makeShop(ctx),model('software.glb'),model('part.glb'),json('path.json'),json('software-kerf.json')]),sc=shop.scene,{D}=shop,S=ctx.sound,P=kit.parts;
 const lit=(name,o)=>shop.lit(surface(name,{shop:8,...o})),mood={hour:16.35,lamps:0,warm:0,power:170,thick:.0002,haze:.5,cone:.12,fill:9,lx:2.3,ly:3.7,lz:-1.7,aperture:.012};
 // The plan's own colour: a pale, crisp model that turns to metal from the bottom up.
 const pales=new Set();
 function pale(name,o={},shape={}){const fill={value:-9},m=surface(name,{shop:'c'+pales.size,...o,uniforms:{fill,...shape.uniforms},key:'pale'+(shape.key||''),vertexHead:shape.head||'',vertex:shape.vertex||'',fragmentHead:'uniform float fill;'+(shape.fhead||''),
  fragment:/* glsl */`{float edge=vSpot.y+(g1.r-.5)*.1,k=smoothstep(fill-.01,fill+.01,edge);vec3 body=vec3(.74,.725,.69)*(.97+.06*g2.r);${shape.stress||''}
   diffuseColor.rgb=mix(diffuseColor.rgb,body,k);roughnessFactor=mix(roughnessFactor,.40+.08*g1.g,k);metalnessFactor*=1.-k;float line=1.-smoothstep(0.,.03,abs(edge-fill));if(fill>-8.)totalEmissiveRadiance+=vec3(1.6,.62,.16)*line;}`});
  shop.lit(m);m.userData.fill=fill;pales.add(m);return m}
 const mixed=melts(shop,{}),dusty=melts(shop,{dust:.35,wear:.45,tint:.2,scale:5,key:'d'});
 const put=(n,x,y,z,mat=mixed)=>{const o=new T.Mesh(melt(P[n]),mat);o.scale.setScalar(U);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;sc.add(o);return o};
 const canvas=(w,h,draw,k=1)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const again=(...a)=>{g.save();g.clearRect(0,0,w,h);draw(g,...a);g.restore();t.needsUpdate=true};again();return {t,again}};
 const paper=(map,o={})=>{const m=new T.MeshStandardMaterial({map,roughness:.85,...o});dress(m,{tint:.08,scale:.5,key:'paper'});return shop.lit(m)};

 // The vise, real steel ---------------------------------------------------------
 const body=put('viseBody',VX,PLATE,VZ,dusty),jaw=put('viseJaw',VX,PLATE,VZ,dusty),screw=put('viseScrew',VX,PLATE,VZ),handle=put('viseHandle',VX,PLATE+.5,VZ+3.3),rails=put('parallels',VX,BED,VZ);
 let gap=1.6;const setGap=w=>{gap=w;const z=VZ+w-.72;jaw.position.z=z;screw.position.z=z-.3;handle.position.z=z+3.0;handle.rotation.z=-w*9;rails.position.z=VZ-.72+w/2;rails.scale.z=U*Math.min(1,w/.86)};
 const middle=w=>VZ-.72+w/2;setGap(1.6);

 // The plans ----------------------------------------------------------------------
 const lampAt=D.head,red=lit('red',{color:0xc23a22,rough:.32,wear:.15,scale:5}),one=new T.Group(),two=new T.Group(),three=new T.Group(),next4=new T.Group(),all=[one,two,three];for(const g of [...all,next4]){g.visible=false;sc.add(g)}
 const tool=(g,mat=mixed)=>{const o=new T.Mesh(melt(P.tip),mat);o.scale.setScalar(U);o.castShadow=true;g.add(o);return o};
 // Glass where the jaws would be, and red arrows where they push.
 const ghosts=(g,top,w)=>{const k=new T.Group(),tint=[.78,.88,1],a=glass(1.52,.45,.13,{tint}),b=glass(1.52,.45,.13,{tint}),y=top-.225,F=arrows([[-.44,top-.05,-w/2-.15,0],[.44,top-.05,-w/2-.15,0],[-.44,top-.05,w/2+.15,Math.PI],[.44,top-.05,w/2+.15,Math.PI]],red);k.add(a,b,F);g.add(k);k.userData.set=(open,push=0,back=0)=>{a.position.set(0,y,-w/2-.066-open);b.position.set(0,y,w/2+.066+open);a.userData.u.push.value=b.userData.u.push.value=push;F.position.z=0;F.userData.set(open+back)};k.userData.show=v=>{for(const q of [a,b])q.userData.u.show.value=v;F.scale.setScalar(1);F.visible=v>.5};k.userData.set(0);return k};
 // 1. Bearing mount on its strip of spare metal, with the path the mill really runs.
 const mountM=pale('machined',{marks:1}),stripM=pale('alu',{rough:.4}),strip=new T.Mesh(new RoundedBoxGeometry(.116,.009,.092,2,.0008).translate(0,.0045,0),stripM),mount=new T.Mesh(part.parts.mount.geometry,mountM);mount.position.y=.09;for(const q of [strip,mount]){q.scale.setScalar(U);q.castShadow=q.receiveShadow=true;one.add(q)}
 const levels=[],path1=(()=>{const ls=[];for(const o of path){if(o.tool==='face')continue;const y=.09+o.z*MM,first=ls.length;for(const l of o.lines){const p=[];if(/^drill/.test(o.tool)){p.push(l[0]*MM,.42,-l[1]*MM,l[0]*MM,y,-l[1]*MM)}else for(let i=0;i<l.length;i+=2)p.push(l[i]*MM,y+.004,-l[i+1]*MM);ls.push({p,size:{rough:1,corner:1,fine:.4,drill8:.8,drill5:.5,groove:.22,chamfer:.6}[o.tool]||1,speed:{rough:7.4,fine:3.4,chamfer:3.4,drill8:1.6,drill5:1.6}[o.tool]||4})}if(/boss|outside/.test(o.op)&&o.tool==='rough')levels.push([first,ls.length-1,y])}const q=timed(ls,{over:.52});for(const l of levels){l[0]=q.lines[l[0]].when[0];l[1]=q.lines[l[1]].when.at(-1)}return q})();
 const wire1=thread(path1,{lamp:lampAt}),block=glass(1.16,.38,.92,{tint:[.7,.88,1]}),tool1=tool(one),hold1=ghosts(one,.075,.92);block.position.y=.19;one.add(wire1,block);
 const run1=now=>{const s=path1.where(clamp(now,0,path1.end+.5),tool1.position);tool1.scale.setScalar(U*Math.max(.3,s||.6));tool1.rotation.y=now*22;tool1.visible=now<path1.end+.45;wire1.userData.u.now.value=now;let y=.38;for(const l of levels)if(now>l[0])y=lerp(y,l[2],ease(clamp((now-l[0])/Math.max(.1,l[1]-l[0]),0,1)));block.userData.u.top.value=y-.19};
 // 2. Mounting plate. A sheet, and a thread round every edge the laser would cut.
 const bow={value:0},plateM=pale('steel',{color:0xb3b6b8,rough:.27,wear:.2},{uniforms:{bow},key:'bow',head:'uniform float bow;',vertex:'vec3 transformed=position;transformed.y+=bow*(.0051-position.z*position.z)*6.;'}),plate=new T.Mesh(melt(P.plate),plateM);plate.scale.setScalar(U);plate.castShadow=plate.receiveShadow=true;two.add(plate);
 const path2=timed(loops.map(l=>{const p=[];for(let i=0;i<=l.length/2;i++){const k=(i*2)%l.length;p.push(l[k]*MM,.036,-l[k+1]*MM)}return {p,speed:3}}),{hop:.16,over:.12}),wire2=thread(path2,{lamp:lampAt,wide:.0085}),sheet=glass(2.62,.032,1.62,{tint:[.7,.88,1],body:.5});sheet.position.y=.016;two.add(wire2,sheet);
 let kerfLong=0;const kerfAt=[];const hot=(()=>{const quad=[],side=[],when=[],idx=[];for(const l of loops){const n=l.length/2;for(let i=0;i<=n;i++){const k=(i%n)*2,x=l[k]*MM,z=-l[k+1]*MM;if(i){const j=(i-1)*2,a=l[j]*MM,c=-l[j+1]*MM,d=Math.hypot(x-a,z-c)||1e-6,nx=-(z-c)/d,nz=(x-a)/d,v=quad.length/3;for(const [X,Z,s,w] of [[a,c,-1,kerfLong],[a,c,1,kerfLong],[x,z,-1,kerfLong+d],[x,z,1,kerfLong+d]]){quad.push(X+nx*s*.016,.0315,Z+nz*s*.016);side.push(s);when.push(w)}idx.push(v,v+1,v+2,v+1,v+3,v+2);kerfLong+=d}kerfAt.push([kerfLong,x,z])}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(quad,3));g.setAttribute('side',new T.Float32BufferAttribute(side,1));g.setAttribute('when',new T.Float32BufferAttribute(when,1));g.setIndex(idx);
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{now:{value:-1}},vertexShader:'attribute float side,when;varying float s,w;void main(){s=side;w=when;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float s,w;uniform float now;void main(){float age=now-w;if(age<0.)discard;float h=exp(-age*1.9),k=1.-s*s;vec3 c=vec3(9.,2.6,.5)*h*h*3.+vec3(.9,.12,.02)*h;gl_FragColor=vec4(c*k+vec3(.012,.011,.01),k*(.85*max(h,.55)));}'}));m.renderOrder=5;two.add(m);shop.skip.push(m);return m.material.uniforms.now})();
 // 3. Gearbox housing. The thin wall can be squeezed out of round, and the bore cut
 // round inside it, each by its own amount. Pressed metal blushes.
 const outer={value:0},inner={value:0},wallV=/* glsl */`vec3 transformed=position;{float r=length(position.xz);if(r>.0455&&r<.062){float c=(position.x*position.x-position.z*position.z)/(r*r),up=smoothstep(.004,.036,position.y),k=smoothstep(.0485,.0565,r);transformed.xz+=position.xz/r*mix(inner,outer,k)*c*up;}}`;
 const houseM=pale('machined',{rough:.27,wear:.25,tint:.05,scale:9,marks:0},{uniforms:{outer,inner},key:'oval',head:'uniform float outer,inner;',vertex:wallV,fhead:'uniform float outer;',stress:'{float r=length(vOwn.xz),c=(vOwn.z*vOwn.z-vOwn.x*vOwn.x)/(r*r),p=smoothstep(.35,1.,c)*smoothstep(0.,.011,outer)*smoothstep(.006,.024,vOwn.y)*step(.044,r);body=mix(body,vec3(.8,.09,.03),p*.86);}'}),house=new T.Mesh(P.housing.geometry||P.housing.children[0].geometry,houseM);house.scale.setScalar(U);house.castShadow=house.receiveShadow=true;three.add(house);
 const circle=(r,y,turns=1,down=0,n=72)=>{const p=[];for(let i=0;i<=n*turns;i++){const a=i/n*TAU+2.4;p.push(Math.cos(a)*r,y-down*i/(n*turns),Math.sin(a)*r)}return p};
 const path3=timed([{p:circle(.565,.436),speed:3},{p:circle(.515,.436),speed:3},{p:circle(.462,.41,6,.26),speed:4.4},{p:circle(.462,.436),speed:2.2}],{over:.7}),wire3=thread(path3,{lamp:lampAt,wide:.0085}),tool3=tool(three),hold3=ghosts(three,.25,1.18);three.add(wire3);
 const run=(path,wire,o,now,size=1)=>{const s=path.where(clamp(now,0,path.end+.5),o.position);o.visible=now<path.end+.45;o.rotation.y=now*22;wire.userData.u.now.value=now;return s};
 const mandM=pale('oxide',{color:0x4a4d50,metal:.8}),mand=put('mandrel',VX,BED-.02,VZ,mandM);mand.visible=false;
 // What the bore should be: one true circle, in light.
 const round=new T.Mesh(new T.TorusGeometry(.485,.0062,8,160).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0}));round.material.color.setRGB(7,6,4.4);round.position.y=.445;round.visible=false;three.add(round);shop.skip.push(round);
 // 4. The next thin part. It comes with the lesson already in it.
 const sleeveM=pale('machined',{rough:.27,wear:.25,tint:.05,scale:9,marks:0},{key:'next'}),rim=[[.0325,0],[.055,0],[.056,.001],[.056,.0085],[.055,.0095],[.0385,.0095],[.0372,.011],[.0368,.020],[.0368,.0675],[.036,.0688],[.0332,.0688],[.0325,.068],[.0325,0]].map(([a,b])=>new T.Vector2(a,b)),sleeve=new T.Mesh(new T.LatheGeometry(rim,84,.565,TAU*.74),sleeveM);for(const a of [.565,.565+TAU*.74]){const c=new T.Mesh(new T.ShapeGeometry(new T.Shape(rim.slice(0,-1))),lit('white',{color:0xc4552f,rough:.6}));c.material.side=T.DoubleSide;c.rotation.y=a-Math.PI/2;c.castShadow=true;sleeve.add(c)}sleeve.scale.setScalar(U);sleeve.castShadow=sleeve.receiveShadow=true;const mand4=new T.Mesh(mand.geometry,mandM);mand4.scale.set(U*.66,U*.95,U*.66);mand4.position.y=-.27;mand4.castShadow=mand4.receiveShadow=true;const path4=timed([{p:circle(.345,.70),speed:3},{p:circle(.388,.66,7,.5),speed:4.4},{p:circle(.47,.108),speed:3}],{over:.95}),wire4=thread(path4,{lamp:lampAt,wide:.0085}),tool4=tool(next4);next4.add(sleeve,mand4,wire4);
 const fan=(r,y)=>[.35,2.45,4.55].map(a=>[Math.sin(a)*r,y,Math.cos(a)*r,a]),push3=arrows(fan(.43,.24),red),push4=arrows(fan(.30,.42),red);three.add(push3);next4.add(push4);push3.visible=false;
 // Glass, thread and light take no part in shadows or air.
 for(const g of [...all,next4])g.traverse(o=>{if(o.material?.isShaderMaterial)shop.skip.push(o)});

 // The cutter that bores the real one, and the laser that cuts the plate.
 const borer=new T.Mesh(melt(P.cutter),mixed);borer.scale.setScalar(U);borer.castShadow=true;borer.visible=false;sc.add(borer);
 const grate=put('grate',GX,bench.top,GZ,dusty),nozzle=put('nozzle',GX,SLAT+6,GZ);nozzle.visible=false;const spark=new T.Mesh(new T.SphereGeometry(.035,12,8),new T.MeshBasicMaterial({color:0}));spark.material.color.setRGB(40,30,18);spark.visible=false;sc.add(spark);
 const small=new T.Mesh(nozzle.geometry,mixed);small.scale.setScalar(U*.55);two.add(small);
 // Little bright drops that fall through the slats.
 const drops=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(180*3),3)),new T.PointsMaterial({color:0xffffff,size:.05,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));drops.material.color.setRGB(14,6,1.6);drops.frustumCulled=false;drops.visible=false;sc.add(drops);shop.skip.push(drops);const fly=Array.from({length:180},()=>({life:0,v:V(),p:V(0,-9,0)}));
 const scrap=put('scrap',10.3,bench.top,-.2,dusty);scrap.rotation.y=.25;

 // Paper: what the plan says --------------------------------------------------
 const slip=canvas(300,196,(g,p=0,held='')=>{g.fillStyle='#efe7d3';g.fillRect(0,0,300,196);g.fillStyle='#c2281b';g.fillRect(0,0,300,5);g.fillStyle='#26231f';g.font='700 22px Plex,monospace';g.fillText(plans[p].key,18,40);g.textAlign='right';g.font='400 13px Plex,monospace';g.fillText(`Plan ${p+1} of 3`,282,38);g.textAlign='left';g.fillText(plans[p].name,18,60);g.fillRect(18,72,264,1);g.font='600 15.5px Plex,monospace';const row=[['Hold','jaws on the spare strip'],['Hold','lay it on the slats'],['Hold',held?'from inside the bore':'jaws on the outside']][p],cut=['Mill, one side','Laser, do not mill','Mill, both sides'][p];g.fillText(row[0],18,102);g.fillText('Cut',18,130);g.fillText('Time',18,158);g.font='400 15.5px Plex,monospace';if(held){g.fillStyle='#b3261a'}g.fillText(row[1],72,102);g.fillStyle='#26231f';g.fillText(cut,72,130);g.fillText(p===2?(held?'88 + 6 minutes':'88 minutes'):plans[p].minutes+' minutes',72,158);if(p===2&&!held){g.font='400 12px Plex,monospace';g.fillStyle='#26231fa0';g.fillText(`Squeeze drawn ${shown} times too big`,18,183)}},3);
 const slipO=new T.Mesh(new T.PlaneGeometry(1.75,1.143),paper(slip.t,{side:T.DoubleSide}));slipO.castShadow=slipO.receiveShadow=true;sc.add(slipO);
 // It hangs from a clip on a steel rod, beside the plan.
 const peg=new T.Group();{const rod=new T.Mesh(new T.CylinderGeometry(.03,.03,1,14).translate(0,.5,0),shop.mats('steel')),foot=new T.Mesh(new T.CylinderGeometry(.24,.26,.07,32).translate(0,.035,0),shop.mats('iron')),clip=new T.Mesh(new RoundedBoxGeometry(.42,.13,.09,2,.02),shop.mats('steel'));peg.add(rod,foot,clip);for(const q of peg.children)q.castShadow=q.receiveShadow=true;peg.userData={rod,clip};sc.add(peg)}
 const stand=(p,turn,wide=1.72)=>{const small=ctx.small,h=home(p).add(V(0,lift[p]+.12,0));if(small)h.add(V(-Math.cos(turn)*.26,1.28,Math.sin(turn)*.26-.6));else h.add(V(-Math.cos(turn)*wide,.05,Math.sin(turn)*wide-.15));slipO.scale.setScalar(small?.62:.74);slipO.rotation.set(-.12,turn+.1,0,'YXZ');slipO.position.copy(h);const top=slipO.scale.x*.56;peg.position.set(h.x-Math.sin(turn+.1)*.1,bench.top,h.z-Math.cos(turn+.1)*.1);peg.userData.rod.scale.y=h.y+top-bench.top;peg.userData.clip.position.y=h.y+top-bench.top;peg.userData.clip.rotation.y=turn+.1};
 const label=canvas(330,90,(g,a='',b='')=>{g.fillStyle='#efe7d3';g.fillRect(0,0,330,90);g.fillStyle='#26231f';g.font='700 25px Plex,monospace';g.fillText(a,16,38);g.font='400 18px Plex,monospace';g.fillText(b,16,68)},2),labelO=new T.Mesh(new T.PlaneGeometry(1.2,.327),paper(label.t,{side:T.DoubleSide,emissive:0x8a8a8a,emissiveMap:label.t}));labelO.visible=false;sc.add(labelO);
 // The chalk ring that marks what was wrong.
 const ringC=canvas(256,256,g=>{g.strokeStyle='#fff';g.lineWidth=11;g.lineCap='round';g.beginPath();for(let i=0;i<=60;i++){const a=i/60*TAU*1.12-1.9,r=104+7*Math.sin(a*1.7+1);g[i?'lineTo':'moveTo'](128+Math.cos(a)*r,128+Math.sin(a)*r*.93)}g.stroke();g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.globalAlpha=.75*pick(i,3);g.fillRect(pick(i,1)*256,pick(i,2)*256,1+pick(i,4)*2.4,1)}}).t,ringO=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.MeshBasicMaterial({map:ringC,transparent:true,depthWrite:false,depthTest:false}));ringO.material.color.setRGB(2.2,1.5,.8);ringO.renderOrder=9;ringO.visible=false;sc.add(ringO);shop.skip.push(ringO);
 const M=makeMoney(ctx,shop,P,{put,canvas,paper,melted:dusty}),{tag,key}=M;const little=new T.Group();{for(const o of tag.children){const c=new T.Mesh(o.geometry,o.material);c.castShadow=true;little.add(c)}little.scale.setScalar(U*.62);little.rotation.set(Math.PI/2,0,0);next4.add(little)}

 // The camera -------------------------------------------------------------------
 const pt=V(),F=(x,y,z)=>()=>pt.set(x,y,z).distanceTo(ctx.eye.cam.position),// `phone` moves the point looked at when the picture is tall and narrow.
  orbit=(x,y,z,turn,up,far,fov,o={})=>{if(ctx.small&&o.phone){x+=o.phone[0];y+=o.phone[1]||0;o={...o,tall:o.phone[2]??o.tall}}return shotOf([x+far*Math.sin(turn)*Math.cos(up),y+far*Math.sin(up),z+far*Math.cos(turn)*Math.cos(up)],[x,y,z],fov,o)};
 const hang=JAW+1.1,shots={start:orbit(VX+.25,hang-.35,-.2,-.62,.40,8.2,31,{focus:F(VX,hang,.1),tall:.5}),vise:orbit(VX+.06,hang-.40,-.1,-.50,.47,5.0,31,{focus:F(VX,hang+.05,.1),tall:.55}),thin:orbit(VX+.06,hang-.34,-.05,-.46,.74,4.9,31,{focus:F(VX,hang+.05,.1),tall:.55}),grate:orbit(GX+.18,SLAT+.55,-.1,-.42,.52,6.4,31,{focus:F(GX,SLAT+.6,.1),tall:.75}),over:orbit(VX+.12,JAW+.02,middle(1.18)+.12,-.35,1.02,3.7,31,{focus:F(VX,JAW+.1,-.05),tall:.55}),
  tag:orbit(VX-1.0,bench.top+2.5,2.6,-.12,.12,2.7,30,{focus:()=>tag.position.distanceTo(ctx.eye.cam.position),tall:.5}),rail:orbit(VX+.35,bench.top+2.05,-1.2,-.34,.24,6.0,32,{focus:()=>sub==='after'?next4.position.distanceTo(ctx.eye.cam.position):tag.position.distanceTo(ctx.eye.cam.position),tall:.5}),
  hours:orbit(MX-.75,bench.top+1.9,-1.4,-.20,.10,14.6,34,{focus:F(MX-1.6,bench.top+2.6,-2.9),phone:[-1.0,0,.98]}),bill:orbit(M.at.bill.x-.35,M.at.bill.y-.2,-2.8,.12,.10,5.2,33,{focus:F(M.at.bill.x,M.at.bill.y,-2.8),phone:[.62,0,.62]}),four:orbit(11.4,bench.top+.42,-.4,-.14,.36,10.1,33,{focus:F(11.2,bench.top+.8,.7),phone:[-.45,0,1.35]}),test:orbit(M.TS.x-.45,bench.top+1.2,.2,.14,.22,7,33,{focus:F(M.TS.x,bench.top+1.5,.3),phone:[.5,-.1,.55]}),key:orbit(VX-3.75,bench.top+1.36,2.4,-.2,.26,3.2,29,{focus:()=>key.getWorldPosition(pt).distanceTo(ctx.eye.cam.position),phone:[-.05,0,.95]})};
 let step=0,sub='',t=0,depth=0,target=0,held=false,kerf=-1,heldInside=false,auto=0,hoursLeft=40,ticks=0,shake=0,clock=0,squeeze=0,light={hour:mood.hour,lamps:0,lamp:1,fill:mood.fill};const lift=[1.02,1.0,1.08],flyer={on:false,p:V()};const saw=S.loop('laser',{gain:0}),bore=S.loop('cut',{gain:0,rate:1.1}),room=S.hiss({gain:.018,freq:320,q:.4,type:'lowpass'}),far=S.loop('plantR',{gain:.018,rate:.9});
 const at=s=>{sub=s;t=0},cam=(n,s=2.4)=>ctx.eye.go(shots[n],s);
 const ask=['You are the machinist. Is this plan safe to cut?','A thin plate. This plan says: do not mill it.','A gearbox housing. Is this one safe?'],how='Push it down to approve. Or touch what looks wrong.';
 const across=V(),beside=(o,h,right,up)=>{const m=ctx.eye.cam.matrixWorld;o.position.copy(h).addScaledVector(across.setFromMatrixColumn(m,0),right).addScaledVector(across.setFromMatrixColumn(m,1),up);o.scale.setScalar(ctx.small?.72:1)};
 const show=v=>{for(const o of [wire1,block,hold1,tool1,wire2,sheet,small,wire3,hold3,tool3])o.visible=v};
 const stepNow=()=>step;
 // The oil can and tins on the left of the bench make room for the programmer.
 const clear=[];for(const o of [...shop.parts.bench.children,...shop.rough.children])(o=>{if(!o.isMesh||!(o.material.name==='props'||o.name==='bench'))return;const g=o.geometry,p=g.attributes.position,ix=g.index.array,keep=[],v=V();o.updateWorldMatrix(true,false);for(let i=0;i<ix.length;i+=3){v.fromBufferAttribute(p,ix[i]).applyMatrix4(o.matrixWorld);if(!(v.x>-15.5&&v.x<-4.6&&v.y>bench.top+.02))keep.push(ix[i],ix[i+1],ix[i+2])}const k=g.clone();k.setIndex(keep);clear.push([o,g,k])})(o);const trim=on=>{for(const [o,g,k] of clear)o.geometry=on?k:g};
 function bring(p){step=p;at('arrive');auto=0;depth=target=0;clock=0;squeeze=0;trim(false);M.corner.visible=false;for(const o of [body,jaw,screw,handle])o.visible=true;all.forEach((g,i)=>g.visible=i===p);next4.visible=tag.visible=false;slipO.visible=peg.visible=scrap.visible=grate.visible=true;slip.again(p,p===2&&heldInside?'in':'');ringO.visible=labelO.visible=round.visible=false;bow.value=outer.value=inner.value=0;for(const m of pales)m.userData.fill.value=-9;show(true);hot.value=-1;kerf=-1;flyer.on=nozzle.visible=spark.visible=false;for(const f of fly)f.life=0;sparks(0,false);saw.set({gain:0});bore.set({gain:0});borer.visible=false;three.rotation.set(0,0,0);
  if(p===0)setGap(1.16);if(p===1){setGap(1.5);mand.visible=false}if(p===2&&!heldInside){setGap(1.42);mand.visible=false}rails.visible=!(p===2&&heldInside);rails.scale.y=U*(p===0?(SEAT1-BED)/.2:1);stand(p,[-.50,-.42,-.46][p],p===1?1.86:1.5);hold3.visible=!heldInside;
  cam(['vise','grate','thin'][p],p?2.2:3);ctx.say(ask[p],how);S.play('air',{gain:.05,rate:1.2})}
 const home=(step=stepNow())=>step===1?V(GX,SLAT,GZ):V(VX,step===2?(heldInside?BED+.32:SEAT):SEAT1,middle(step===0?.92:heldInside?1.32:1.18));
 function approve(){if(sub!=='ask')return;at('click');depth=target=1;S.play(step===1?'metal1':'latch1',{gain:.28});S.thud({gain:.3});if(step===0)ctx.say('Good. The jaws hold metal that gets cut away.','');if(step===1)ctx.say('A laser needs about a minute. A mill, over an hour.','');if(step===2)ctx.say(heldInside?'Held from inside, the wall stays round.':'The jaws close on the wall.','')}
 function refuse(p){if(sub!=='ask')return;
  if(step===2&&!heldInside){const hit=touch(p),wall=hit&&(hit.object!==house||hit.point.y>three.position.y+.1&&Math.hypot(hit.point.x-three.position.x,hit.point.z-three.position.z)>.42);if(wall||!p){const n=V(-.2,0,.98).normalize();ringO.position.copy(three.position).addScaledVector(n,.52).setY(three.position.y+.34);ringO.visible=true;at('seen');S.tick({gain:.14});ctx.say('You saw it. The jaws squash the thin wall.','');return}ctx.say('Close. Look where the jaws press.',how);S.tick({gain:.08});return}
  if(step===1){at('bend');ctx.say('Try it in the vise, then. Three millimetres bends like a ruler.','');return}
  S.tick({gain:.08});shake=.3;ctx.say(step===0?'That is fine. The jaws only touch spare metal.':'That grip holds. The jaws never touch the wall.','Push it down to approve.')}
 function touch(p){return p?p.ray.intersectObject(all[step],true).find(h=>h.object.visible):null}
 const over=p=>{const b=home();pt.copy(b).setY(b.y+.8).project(ctx.eye.cam);return Math.hypot((p.x-pt.x)*ctx.eye.cam.aspect,p.y-pt.y)<.75};

 // The plan plays itself, over and over, until somebody decides.
 function play(dt,time){
  clock+=dt;const c=ctx.still?99:clock;
  if(step===0){const long=path1.end+4;run1(ctx.still?path1.end+1:(1.2+c)%long);const k=ctx.still?0:.5-.5*Math.cos(time*2.2);hold1.userData.set(.02-.02*k,0,.05*(1-k))}
  if(step===1){const long=path2.end+3,now=ctx.still?path2.end+1:(.8+c)%long,s=path2.where(clamp(now,0,path2.end+.5),small.position);small.position.y+=.02;wire2.userData.u.now.value=now;small.visible=now<path2.end+.4}
  if(step===2){run(path3,wire3,tool3,ctx.still?path3.end+1:(.6+c)%(path3.end+5));
   // Before anyone answers, the jaws try it: in, hold, and out again.
   const u=ctx.still?1:heldInside?0:(c+.2)%3.6,k=ctx.still?1:ease(clamp(u/.9,0,1))*(1-ease(clamp((u-2.3)/.8,0,1)));squeeze=heldInside?0:k;outer.value=inner.value=big*squeeze;hold3.userData.set(.085*(1-k),.7*k,.06*(1-k));if(u>.3&&u-dt<=.3)S.tick({gain:.05})}
 }
 function moves(dt,time){
  t+=dt;const g=all[step],h=home();
  if(sub==='arrive'||sub==='ask'||sub==='seen')play(dt,time);
  if(sub==='arrive'){const k=out(clamp(t/1.1,0,1));g.position.copy(h);g.position.y+=lift[step]+(1-k)*2.6;g.rotation.y=(1-k)*.5;if(t>1.25)at('ask')}
  if(sub==='ask'){const idle=ctx.idle();if(idle>8&&idle<14)ctx.hint(how);if(idle>14&&!held){auto+=dt;if(step===2&&!heldInside){if(auto>3.4)refuse(null)}else if(auto>2.2)target=Math.min(1,target+dt*.45)}else auto=0;
   if(!held&&idle<14)target+=(0-target)*Math.min(1,dt*5);depth+=(target-depth)*Math.min(1,dt*16);const res=depth<.7?depth:.7+(depth-.7)*.8;g.position.copy(h);g.position.y+=lift[step]*(1-res)+(ctx.still?0:Math.sin(time*1.3)*.012*(1-depth));g.rotation.y=0;g.rotation.z=shake>0?Math.sin(time*50)*.02*shake:0;shake=Math.max(0,shake-dt);if(depth>.93)approve()}
  if(sub==='click')clicked(dt,time,g,h);
  if(sub==='seen')redraw(dt,g,h);
  if(sub==='bend')bends(dt,time,g,h);
  if(sub==='fail')fails(dt,time,g,h);
  // The clamp goes down inside the part it holds.
  if(step===2&&heldInside&&sub!=='fail')mand.position.set(g.position.x,g.position.y-.34,g.position.z);
  if(ringO.visible)ringO.quaternion.copy(ctx.eye.cam.quaternion)
 }
 const fillUp=(m,a,b,k)=>{m.userData.fill.value=k<=0?-9:lerp(a,b,k)};
 function clicked(dt,time,g,h){
  g.position.copy(h);if(!ctx.still)g.position.y+=Math.max(0,.05*Math.exp(-t*14)*Math.sin(t*60));
  if(step===1){show(false);const k=clamp((t-.5)/.9,0,1);fillUp(plateM,h.y-.1,h.y+.2,k);const T0=1.5,long=5.2;if(t>T0-1.1&&t<T0+long+1.6){nozzle.visible=true;const run=clamp((t-T0)/long,0,1)*kerfLong,a=kerfAt.find(q=>q[0]>=run)||kerfAt.at(-1);const down=ease(clamp((t-T0+1.1)/1,0,1))*(1-ease(clamp((t-T0-long)/1.2,0,1)));nozzle.position.set(h.x+a[1],h.y+.075+(1-down)*7,h.z+a[2]);const on=t>T0&&t<T0+long;hot.value=t>T0?run+Math.max(0,t-T0-long)*2:-1;spark.visible=on;spark.position.set(h.x+a[1],h.y+.035,h.z+a[2]);saw.set({gain:on?.1:0});kerf=on?1:-1;sparks(dt,on,spark.position)}else{nozzle.visible=spark.visible=false;saw.set({gain:0});kerf=-1;sparks(dt,false,spark.position)}if(t>T0+long+2.4)bring(2);return}
  if(step===0||heldInside){const close=ease(clamp(t/.32,0,1)),k=clamp((t-.55)/1.5,0,1);if(step===0)setGap(lerp(1.16,.92,close));hold1.visible=hold3.visible=tool1.visible=tool3.visible=false;block.visible=false;const w=step===0?wire1:wire3;w.userData.u.fade.value=1-k;w.visible=k<1;if(step===0){fillUp(mountM,h.y-.05,h.y+.45,k);fillUp(stripM,h.y-.05,h.y+.45,k)}else{fillUp(houseM,h.y-.05,h.y+.6,k);fillUp(mandM,BED-.1,BED+.6,k)}if(k>=1)for(const m of pales)if(m.userData.fill.value>-8)m.userData.fill.value=99;if(t>.3&&t-dt<=.3)S.play('clamp1',{gain:.2});if(t>3.6){wire1.userData.u.fade.value=wire3.userData.u.fade.value=1;if(step===0)bring(1);else learnNow()}return}
  // The wrong yes: it goes in like a right one.
  hold3.visible=tool3.visible=false;const sq=ease(clamp((t-.1)/.8,0,1));outer.value=inner.value=0;setGap(lerp(1.42,1.18-.012*sq,clamp(t/.3,0,1)));if(t>.32&&t-dt<=.32)S.play('clamp2',{gain:.26});if(t>.9){at('fail');cam('over',1.8);wire3.visible=false}
 }
 const big=spring*shown*.001;  // metres in the model: 0.03 mm, drawn hundreds of times too big
 const c0=3.4,c1=8.0,let0=8.9,bin=14.2;
 function fails(dt,time,g,h){
  g.position.copy(h);const k1=ease(clamp((t-.5)/1.5,0,1)),fill=clamp((t-.1)/1.2,0,1);fillUp(houseM,h.y-.05,h.y+.6,fill);if(fill>=1)houseM.userData.fill.value=99;
  const cutting=clamp((t-c0)/(c1-c0),0,1),open=ease(clamp((t-let0)/.6,0,1)),jig=ctx.still?0:Math.exp(-(t-let0)*4)*Math.sin((t-let0)*38)*(t>let0?1:0);
  // Squeezed along the jaws: narrow that way, wide the other way.
  outer.value=big*k1*(1-open);inner.value=t<c1?big*k1*(1-cutting):-big*open*(1+.3*jig);
  borer.visible=t>c0-1.1&&t<c1+1;if(borer.visible){const a=(t-c0)*TAU*1.2,d=ease(clamp((t-c0+1.1)/1.1,0,1))*(1-ease(clamp((t-c1)/.8,0,1)));borer.position.set(h.x+Math.cos(a)*.43,h.y+.12+(1-d)*3.4,h.z+Math.sin(a)*.43);borer.rotation.y=time*30}bore.set({gain:cutting>0&&cutting<1?.12:0});
  setGap(1.168+.32*open);if(t>let0&&t-dt<=let0){S.play('release1',{gain:.22});S.ring({gain:.05})}
  if(t>1.0&&t-dt<=1.0)ctx.say('Look down the bore. The wall bows in.','');if(t>c0&&t-dt<=c0)ctx.say('Cut round, while it is squeezed.','');
  // The true circle is there from the start of the squeeze, so nobody has to be told.
  round.visible=t>.7&&t<bin;round.material.color.setRGB(7,6,4.4).multiplyScalar((borer.visible?.45:1)*Math.min(1,(t-.7)*1.5));if(t>let0+.9){if(t-dt<=let0+.9){label.again('0.03 mm out of round',`Drawn ${shown} times too big`);labelO.visible=true;ctx.say('Let go, and it springs oval. Scrap.','')}beside(labelO,h,ctx.small?0:1.34,ctx.small?1.0:-.06);labelO.quaternion.copy(ctx.eye.cam.quaternion)}
  // Into the bin with it.
  if(t>bin){round.visible=labelO.visible=false;if(!flyer.on){flyer.on=true;flyer.p.copy(h);cam('grate',1.4);S.play('air',{gain:.08})}const u=t-bin;three.position.set(h.x+9.2*u*.9,h.y+7.4*u-9.6*u*u,h.z-.6*u);three.rotation.set(u*2.2,0,-u*3.4);if(three.position.y<bench.top+1.1&&u>.4){three.visible=false;at('again');S.play('metal2',{gain:.4,rate:.8});S.ring({gain:.22});S.play('thump3',{gain:.3})}}
 }
 function redraw(dt,g,h){
  // The plan is drawn again: jaws let go, and three segments push out from inside.
  g.position.copy(home());g.position.y+=lift[2]*(1-depth);depth*=.9;if(t<1.6)return;if(t-dt<1.6){S.play('release2',{gain:.12});ctx.say('So the plan is drawn again, held from inside.','')}ringO.visible=t<2;
  const k=ease(clamp((t-1.7)/1.0,0,1)),m=ease(clamp((t-2.2)/1.2,0,1));outer.value=inner.value=big*squeeze*(1-k);hold3.userData.set(.085+k*.9,.7*(1-k),k*.3);hold3.userData.show(1-k);setGap(lerp(1.42,1.32,k));rails.visible=false;mand.visible=t>2.2;mandM.userData.fill.value=-9;g.position.set(VX,SEAT+lift[2]+k*.1,middle(lerp(1.18,1.32,k)));mand.position.set(g.position.x,g.position.y-.34-(1-m)*1.4,g.position.z);
  if(t>3.9){heldInside=true;hold3.visible=false;hold3.userData.show(1);depth=target=0;slip.again(2,'in');S.tick({gain:.1});ctx.say('Six minutes more a part. Is it safe now?','Push it down to approve.');auto=0;clock=0;at('ask')}
 }
 function bends(dt,time,g,h){
  // Two jaws on the edges of a thin sheet.
  const v0=V(VX,JAW-.12,middle(1.42)),a=ease(clamp(t/1.2,0,1)),b=ease(clamp((t-3.8)/1.1,0,1)),k=a*(1-b),sq=ease(clamp((t-1.25)/.9,0,1))*(1-ease(clamp((t-3.5)/.3,0,1)));if(t-dt<=0)cam('vise',1.3);if(t>3.7&&t-dt<=3.7)cam('grate',1.4);show(false);
  g.position.lerpVectors(pt.copy(h).setY(h.y+lift[1]),v0,k);g.position.y+=Math.sin(Math.PI*k)*.8*(1-k);setGap(lerp(1.5,1.375,sq));bow.value=sq*(.98+(ctx.still?0:.03*Math.sin(time*70)*(t>2.2&&t<3.4?1:0)))*.62;if(t>1.3&&t-dt<=1.3)S.play('clamp1',{gain:.2});if(t>2.2&&t-dt<=2.2)S.hit([[190,.5,.6],[310,.4,.4],[523,.3,.2]],{gain:.16,snap:.1});
  if(t>5){bow.value=0;show(true);clock=0;ctx.say('So lay it on the slats instead.','Push it down to approve.');depth=target=0;at('ask')}
 }
 const sparks=(dt,on,p)=>{drops.visible=on||fly.some(f=>f.life>0);const a=drops.geometry.attributes.position;fly.forEach((f,i)=>{if(f.life<=0&&on&&Math.random()<dt*(ctx.small?5:11)){f.life=.25+Math.random()*.4;f.p.copy(p);const q=Math.random()*TAU,s=.6+Math.random()*2.2;f.v.set(Math.cos(q)*s,Math.random()<.72?-2-Math.random()*2:1+Math.random()*1.8,Math.sin(q)*s)}if(f.life>0){f.life-=dt;f.v.y-=16*dt;f.p.addScaledVector(f.v,dt);if(f.p.y<bench.top+.05){f.p.y=bench.top+.05;f.v.y*=-.3}}else f.p.y=-50;a.setXYZ(i,f.p.x,f.p.y,f.p.z)});a.needsUpdate=true};

 // The reason goes on the rail, and the next plan comes with it ------------------
 const front=new T.Quaternion(),tagA=V(),tagUp=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2-.16,0,.04));
 function learnNow(){at('learn');M.deep.value=0;cam('tag',1.7);ctx.say('Your reason is saved. The next plan will know it.','');slipO.visible=peg.visible=false}
 function learn(dt,time){t+=dt;const k=ease(clamp((t-.2)/1.1,0,1)),hit=1.75,u=ease(clamp((t-4.0)/1.3,0,1));tag.visible=t>.2;tagA.set(VX-1.0+(1-k)*.9,bench.top+2.5-(1-k)*1.2,2.6);const knock=t>hit&&!ctx.still?Math.exp(-(t-hit)*9)*Math.sin((t-hit)*60)*.03:0;tag.position.lerpVectors(tagA,M.home.p,u);tag.position.y+=Math.sin(Math.PI*u)*.7-knock;tag.position.z+=Math.sin(Math.PI*u)*.6;
  front.copy(ctx.eye.cam.quaternion).multiply(tagUp);tag.quaternion.copy(front).slerp(M.home.q,u);M.deep.value=clamp((t-hit)/.05,0,1);if(t>hit&&t-dt<=hit){S.hit([[2100,.5,.5],[3300,.35,.3],[5100,.2,.2]],{gain:.18});S.thud({gain:.25})}
  if(t>3.9&&t-dt<=3.9)cam('rail',1.8);if(t>5.2&&t-dt<=5.2){S.ring({gain:.05});M.knock()}
  if(t>5.6){at('after');next4.visible=true;three.visible=false;mand.visible=false;sleeveM.userData.fill.value=mandM.userData.fill.value=-9;setGap(1.32);clock=0;ctx.say('The next thin part. Already held from inside.','');S.play('air',{gain:.05,rate:1.2})}}
 function after(dt,time){t+=dt;clock+=dt;const k=out(clamp(t/1.2,0,1));next4.position.set(VX+.35,BED+1.55+(1-k)*2.4,-.35);next4.rotation.y=-.3+(1-k)*.7;run(path4,wire4,tool4,ctx.still?path4.end+1:.4+clock);little.position.set(.47,-.14,.36);little.rotation.set(Math.PI/2+.06,0,-.62);tag.position.copy(M.home.p);tag.quaternion.copy(M.home.q);if(t>6.2*(ctx.film?.8:1)){step=3;next4.visible=tag.visible=true;next(0)}}

 // Hours, who pays, four mills, the test and the key ------------------------------
 const beats=['hours','bill','four','test','key'];let beat=0,done=false;
 function next(b){beat=b;at(beats[b]);const n=beats[b];trim(b<2);slipO.visible=peg.visible=scrap.visible=grate.visible=false;M.corner.visible=b<2;for(const o of [body,jaw,screw,handle])o.visible=b>2;mand.visible=three.visible=b>2;M.rail.visible=b>1;tag.visible=b>1;M.four.visible=n==='four';M.testO.visible=n==='test';key.visible=n==='key';if(b)next4.visible=false;cam(n,b===1?2:2.8);
  if(n==='hours'){M.cards.reset();hoursLeft=40;M.chair(0);ctx.say('A small shop: 40 hours of planning a week.','')}
  if(n==='bill')ctx.say('First to pay: a small shop with one programmer.',`About ${money.hours.toLocaleString('en-US')} hours back a year. Our estimate.`);
  if(n==='four'){for(const m of mills)m.set=0;ctx.say('In the end: one maker, many plants, four different mills.','')}
  if(n==='test'){ticks=0;M.test.again(0);const [a,b2]=sure();ctx.say(`The test we must pass: ${mark.pass} of ${mark.of} plans approved unchanged.`,`That would put the true rate between ${Math.round(a*100)} and ${Math.round(b2*100)} percent.`)}
  if(n==='key'){ctx.say('Key 1 of 2: a plan people trust.','');S.ring({gain:.06})}}
 // Nine in the evening at the start of the beat, five in the afternoon at its end.
 const late=()=>sub==='hours'?1-ease(clamp((t-6.4)/3.2,0,1)):sub==='bill'?0:-1;
 function tellMoney(dt,time){
  t+=dt;const n=sub,film=ctx.film?.85:1;
  if(n==='hours'){if(t>2.8){const want=Math.min(40-money.after,Math.floor((t-2.8)*9));for(const c of M.cards.slots)if(c.t<0&&c.order<want){c.t=0;S.tick({gain:.05,pan:-.2})}const left=40-want;if(left!==hoursLeft){hoursLeft=left;M.cards.count(left)}if(t>6.3&&t-dt<=6.3)ctx.say(`${money.before} hours of planning a week becomes ${money.after}.`,'Our estimate. A person still checks every plan.')}M.cards.deal(dt);const k=late();M.clock(17+4*k);const c=ease(clamp((t-8.6)/1.8,0,1));M.chair(c);if(t>8.6&&t-dt<=8.6)S.play('latch2',{gain:.12});if(t>13*film)next(1)}
  if(n==='bill'&&t>6.5*film)next(2);
  if(n==='four'){M.setFour(t,time);if(t>4.6&&t-dt<=4.6)ctx.say('Same plan, four mills. Plant\u00a03 cannot keep the promise.',`Each dot is one part. Its spread is ${mills[2].spread} mm. The limit is ${limit}.`);if(t>11*film)next(3)}
  if(n==='test'){const w=Math.min(100,Math.floor(Math.max(0,t-1)*24));if(w!==ticks){ticks=w;M.test.again(w);if(w%4===0)S.tick({gain:.03})}if(t>9*film)next(4)}
  if(n==='key'){const k=out(clamp(t/1.6,0,1));key.position.set(VX-3.9,bench.top+lerp(.3,1.55,k),lerp(2.0,2.4,k));key.rotation.set(lerp(.2,1.12,k),lerp(-.5,-.12,k)+(ctx.still?0:Math.sin(time*.8)*.10),.06);if(t>1.5&&!done){done=true;ctx.store.keys={...ctx.store.keys,plan:true};ctx.stamp('Key 1: a plan a machinist will sign.');ctx.done()}}
 }

 const mouse=()=>sub==='ask',lx=V(),spotAt=()=>step<3?(sub==='learn'?tagA.lerpVectors(V(VX-1,bench.top+2.4,2.4),M.home.p,ease(clamp((t-4)/1.3,0,1))).clone():sub==='after'?next4.position.clone():home().add(V(0,sub==='ask'||sub==='arrive'||sub==='seen'?lift[step]*(1-depth):0,0))):beat===0?V(MX-.4,bench.top+2.1,-2.6):beat===1?M.at.bill.clone():beat===2?V(11.1,bench.top+.8,-.4):beat===3?V(M.TS.x,bench.top+1.5,.3):key.position.clone();
 return {scene:sc,shots,start:'start',limits:{x:.34,y:.2,zoom:.3},shop,mood,M,get step(){return step},get sub(){return sub},
  look:()=>({exposure:shop.S.exposure*1.0,bloom:.05,vignette:.42,contrast:1.14,saturation:1.08,aperture:mood.aperture,maxBlur:.012,shadows:[.96,1,1.05],lights:[1.03,1,.96]}),
  hero:()=>step<3?home().setY(home().y+.6):key.position.clone(),
  back:{how:'FORGE would propose how to hold and cut the part. A machinist approves it or points at what is wrong, and that reason changes the next plan. The squeezed bore is a thin ring formula with one guess in it, drawn '+shown+' times too big.',hard:'One bad plan can wreck a spindle, so the machinist will check the next ten by hand. We also never see the cut, and if results don’t come back the learning stops.',worth:`One shop gets about ${money.hours.toLocaleString('en-US')} expert hours back a year, worth about $${money.value.toLocaleString('en-US')}. At a fifth of that, we would charge $${money.price.toLocaleString('en-US')}. All of it is our estimate.`},
  controls:[{id:'yes',type:'button',label:'Push the plan down to approve it',run(){if(sub==='ask'){depth=.9;target=1;approve()}}},{id:'no',type:'button',label:'Touch what looks wrong',run(){refuse(null)}},{id:'on',type:'button',label:'Go on',run(){if(step>2&&beat<4)next(beat+1)}}],
  enter(){shop.enter();shop.headG.traverse(o=>{o.castShadow=false});shop.every.room=600;shop.every.near=2;D.on=1;shop.lamp.color.setHex(0xffdcb4);bring(0);ctx.eye.cut(ctx.still?shots.vise:shots.start);if(!ctx.still)cam('vise',4.2)},
  update(dt,time){
   if(sub==='learn')learn(dt,time);else if(sub==='after')after(dt,time);else if(sub==='again'){t+=dt;if(t>.9){bring(2);ctx.say('Try that one again. What was wrong with it?','Touch the part of the plan that spoils it.')}}else if(step>2)tellMoney(dt,time);else moves(dt,time);
   M.sway(time);tick(ctx.eye.cam,innerHeight);
   // The room: late afternoon while plans are judged, nine at night when the hours are counted.
   const n=late(),hour=n>=0?lerp(14.7,21,n):mood.hour,ease1=1-Math.exp(-dt*(n>=0&&t<.4?30:3));light.hour=n>=0?hour:lerp(light.hour,hour,ease1);light.lamps=lerp(light.lamps,n>=0?.34*n:mood.lamps,ease1);light.lamp=lerp(light.lamp,sub==='hours'?.06+.94*n:1,ease1);light.fill=lerp(light.fill,sub==='hours'?mood.fill+34*(1-n):sub==='after'||sub==='learn'?26:step>2?(beat===2?46:26):mood.fill,ease1);shop.hour(light.hour,{lamps:light.lamps,warm:n>=0?.55*(1-n):mood.warm});M.glow.color.setScalar(sub==='hours'?.02+1.5*clamp(n*3,0,1):.02);shop.cu.thick.value=mood.thick;shop.cu.haze.value=mood.haze;shop.cu.cone=mood.cone;
   const h=spotAt();D.power=mood.power*light.lamp*(step>2&&beat<1?1.5:sub==='fail'||sub==='click'&&step===2?.5:1);D.at.copy(h).setY(h.y+.1);const wide=step<3?0:[1.5,.5,2.2,.8,0][beat],k=Math.min(1,dt*2.2);lx.lerp(V(h.x+(step>2?(beat===0?.8:1.6):sub==='learn'?1.5:mood.lx),h.y+(step>2?3.2+wide*1.4:mood.ly),h.z+(step>2?2.4+wide*1.2:sub==='learn'?1.2:sub==='after'?1.4:mood.lz)),D.head.lengthSq()&&lx.lengthSq()?k:1);shop.setLamp(clamp(lx.x+1.6,-16.5,17),-3.45,lx.x,lx.y,lx.z);D.cone=.5+wide*.16;shop.update(dt,time);
   if(kerf>0){shop.inside.position.copy(spark.position).setY(spark.position.y+.25);shop.inside.intensity=26+14*Math.random()*(ctx.still?0:1);shop.inside.color.setRGB(1,.62,.3)}else{const c=ctx.eye.cam;shop.inside.position.setFromMatrixPosition(c.matrixWorld).addScaledVector(across.setFromMatrixColumn(c.matrixWorld,0),-2.6).addScaledVector(across.setFromMatrixColumn(c.matrixWorld,1),1.5);shop.inside.intensity=light.fill;shop.inside.color.setRGB(.72,.86,1)}
   L.dust.value=.22;for(const q of L.feet.value)q.z=0;room.set({gain:.02})
  },
  exit(){trim(false);shop.headG.traverse(o=>{if(o.isMesh)o.castShadow=true})},
  grab(p){if(!mouse()||!over(p))return null;held=true;let y0=p.py,moved=0;return {move(q){moved+=Math.abs(q.dx)+Math.abs(q.dy);if(moved>6)target=clamp((q.py-y0)/(innerHeight*(step===1?.2:.24)),-.12,1.05)},up(q){held=false;if(q.tap&&sub==='ask')refuse(q)}}},
  press(){if(step>2&&beat<4&&t>1.5)next(beat+1)},
  hover:p=>mouse()&&over(p)?'grab':step>2&&beat<4?'pointer':'',
  key(e){if(sub==='ask'){if(e.key==='ArrowDown'||e.key==='Enter'){target=Math.min(1.05,target+.34);auto=0;return true}if(e.key==='x'||e.key==='Backspace'){refuse(null);return true}}else if(step>2&&beat<4&&(e.key==='Enter'||e.key===' ')){next(beat+1);return true}return false},
  jump(k){if(k>=3){step=3;all.forEach((g,i)=>g.visible=i===2);heldInside=true;setGap(1.32);rails.visible=false;mand.visible=true;mand.position.set(VX,BED-.02,middle(1.32));three.position.copy(V(VX,BED+.32,middle(1.32)));houseM.userData.fill.value=mandM.userData.fill.value=99;show(false);tag.visible=true;tag.position.copy(M.home.p);tag.quaternion.copy(M.home.q);M.deep.value=1;next(k-3)}else{if(k<2)heldInside=false;bring(k)}},approve,refuse,learnNow(){step=2;heldInside=true;bring(2);learnNow()}
 }
}
