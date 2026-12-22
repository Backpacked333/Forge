import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pad,track,bulb,mint,amber} from '../engine/forge.js';
import {dress,surface} from '../engine/surfaces.js';
import {makeScreen} from './software-screen.js';
import {spring,shown,rise} from '../sim/software.js';
// One vise, the machinist's own, and FORGE's screen beside it. Three parts take their turn
// in the vise, and the parts that come after them arrive beside it. The vise is the one from
// Hold in plain graphite, the parts are machined metal, the path of the cutter is mint and
// trouble is amber. One unit is 100 mm: parts and files are in metres or mm and scaled here.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,TAU=Math.PI*2,U=10,MM=.01;
// Heights: the jaws end at top, the ways between them at bed. seat: where each part sits.
export const top=1.0,bed=.775,seat=[.935,top-.024,bed],slats=.6,foot=.38,off=1.025,next=3.95;
const steel=dress(new T.MeshStandardMaterial({color:0x98a3aa,metalness:.9,roughness:.33}),{wear:.3,tint:.06,brush:.35,scale:.4,key:'sw-steel'}),graphite=dress(new T.MeshStandardMaterial({color:0x4a5862,metalness:.35,roughness:.5}),{wear:.3,tint:.12,bump:.1,scale:.35,key:'sw-graphite'}),dark=new T.MeshStandardMaterial({color:0x1b252c,metalness:.4,roughness:.5}),enamel=new T.MeshStandardMaterial({color:0xe9f0f2,roughness:.32,metalness:.05}),glow=bulb(mint,1.25),hot=bulb(amber,1.35);
const skin={cast:graphite,ground:steel,steel,bright:steel,dark,oxide:dark,plastic:dark};

// Give every line of the tool path its moment, with quick hops between lines, and
// remember where the tool is at any time. lines: [{p:[x,y,z,...],speed}]
function timed(lines,{speed=5.2,hop=.2,over=.6}={}){
 const marks=[],out=[];let t=0,last=null;
 for(const l of lines){const p=l.p,n=p.length/3,when=new Float32Array(n),v=l.speed||speed;
  if(last){if(Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])<.12)t+=.04;else{marks.push([t+hop*.3,last[0],over,last[2]],[t+hop*.7,p[0],over,p[2]]);t+=hop}}else marks.push([t-.8,p[0],over+.5,p[2]]);
  for(let i=0;i<n;i++){if(i)t+=Math.hypot(p[i*3]-p[i*3-3],p[i*3+1]-p[i*3-2],p[i*3+2]-p[i*3-1])/v;when[i]=t;marks.push([t,p[i*3],p[i*3+1],p[i*3+2]])}
  last=p.slice(-3);out.push({p,when})}
 marks.push([t+.5,last[0],over+.5,last[2]]);let near=0;
 return {lines:out,end:t,where(x,to){if(marks[near][0]>x)near=0;while(near<marks.length-2&&marks[near+1][0]<x)near++;const a=marks[near],b=marks[near+1],k=clamp((x-a[0])/Math.max(1e-6,b[0]-a[0]),0,1);return to.set(lerp(a[1],b[1],k),lerp(a[2],b[2],k),lerp(a[3],b[3],k))}}
}
// The path as a ribbon that always faces the lens, never thinner than a pixel.
const pixel={value:.001};
function thread(path,wide=.011){
 const pos=[],dir=[],edge=[],idx=[];
 for(const {p,when} of path.lines)for(let i=0;i<p.length/3-1;i++){const a=i*3,b=a+3,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],l=Math.hypot(dx,dy,dz)||1,k=pos.length/3;for(const [e,w] of [[a,when[i]],[b,when[i+1]]])for(const s of [-1,1]){pos.push(p[e],p[e+1],p[e+2]);dir.push(dx/l,dy/l,dz/l);edge.push(s,w)}idx.push(k,k+1,k+2,k+1,k+3,k+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('along',new T.Float32BufferAttribute(dir,3));g.setAttribute('edge',new T.Float32BufferAttribute(edge,2));g.setIndex(idx);
 const u={now:{value:-1},wide:{value:wide},pixel,fade:{value:1},lit:{value:new T.Color(mint)}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 along;attribute vec2 edge;uniform float wide,pixel;varying float w;void main(){vec4 p=modelMatrix*vec4(position,1.);vec3 d=normalize(mat3(modelMatrix)*along),e=normalize(cameraPosition-p.xyz);p.xyz+=normalize(cross(d,e)+1e-6)*edge.x*max(wide*.5,distance(p.xyz,cameraPosition)*pixel*.7)+e*.006;w=edge.y;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying float w;uniform float now,fade;uniform vec3 lit;void main(){float age=now-w;if(age<0.||fade<.01)discard;float hot=exp(-age*2.4);gl_FragColor=vec4(lit*(.95+1.1*hot)+vec3(.5)*hot,fade*(.5+.5*hot));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
 m.frustumCulled=false;m.renderOrder=4;m.userData.shadow=false;m.userData.u=u;return m
}
// Machined metal: bright, and turned or brushed. A soft one can be pushed out of shape and
// blushes amber where it is.
const metal=(o={},color=0xd2d6d9,rough=.27)=>dress(new T.MeshStandardMaterial({color,metalness:.92,roughness:rough}),{wear:.25,tint:.05,scale:9,key:'sw-metal',...o});
const turned='{float side=1.-smoothstep(.2,.6,abs(vOwnN.y));normal=ripple(normal,mix(length(vAt.xz),vAt.y,side)*1600.,.0000035,roughnessFactor,faceDirection);}';
const soft=(uniforms,vertex,tint,lathe)=>metal({uniforms,key:'sw-soft'+lathe,vertexHead:'uniform float outer,inner,bow;varying vec3 vAt;',vertex:'#include <begin_vertex>\nvAt=position;'+vertex,fragmentHead:'uniform float hurt;varying vec3 vAt;',fragment:(lathe?turned:'')+`{float k=clamp(${tint},0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.4,.08),k);metalnessFactor*=1.-.55*k;}`});
const lathe=(list,m)=>new T.Mesh(new T.LatheGeometry(list.map(([a,b])=>new T.Vector2(a,b)),96),m);

export function makePlans(kit,part,hold,path,loops,narrow){
 const root=new T.Group(),P=kit.parts,J=hold.parts,mill=new T.Group(),laser=new T.Group(),box=(g,m,x,y,z,w,h,d,r=.03)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,h/2.1,w/2.1,d/2.1)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};root.add(mill,laser);
 const geo=n=>P[n].geometry||P[n].children[0].geometry,put=(g,n,m)=>{const o=new T.Mesh(n.isBufferGeometry?n:geo(n),m);o.scale.setScalar(U);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 const own=n=>{const o=J[n].clone(true);o.position.set(0,0,0);o.scale.setScalar(U);o.traverse(q=>{if(q.isMesh){q.material=skin[q.material.name.split('.')[0]]||graphite;q.castShadow=q.receiveShadow=true}});return o};
 const zone=pad(3.9,2.9,{line:.035,r:.2,fill:.16}).set(mint,0);zone.position.x=.1;root.add(zone);
 // The machinist's mill table, and on it the vise from Hold. Both jaws move, so the part
 // stays in the middle.
 for(const z of [-.76,0,.76])box(mill,graphite,0,.15,z,3.3,.3,.66,.02);box(mill,dark,0,.1,0,3.26,.16,2.1,.02);box(mill,graphite,0,.485,0,2.16,.36,1.18,.03);box(mill,steel,0,.715,0,2.1,.12,1,.012);
 const jaws=[-1,1].map(s=>{const j=new T.Group(),o=own('jaw');o.rotation.y=-s*Math.PI/2;o.position.y=off;j.add(o);mill.add(j);
  const a=new T.Mesh(new T.CylinderGeometry(.045,.045,.4,14).rotateZ(Math.PI/2).translate(s*.38,0,0),hot),b=new T.Mesh(new T.ConeGeometry(.13,.24,22).rotateZ(s*Math.PI/2).translate(s*.12,0,0),hot),arrow=new T.Group();arrow.add(a,b);arrow.position.set(s*.4,1.2,0);arrow.visible=false;arrow.userData.shadow=a.userData.shadow=b.userData.shadow=false;j.add(arrow);return {s,j,arrow}}),rests=[-1,1].map(s=>box(mill,steel,0,0,s*.36,1,1,.09,.01));
 const crank=new T.Group();crank.add(own('crank'),own('collar'));crank.rotation.y=Math.PI/2;crank.position.set(1.08,off-.5,0);mill.add(crank);
 // gap between the jaws, how high the part sits, and how hard they push (0 hides the arrows).
 const vise=(gap,high,push=0)=>{for(const {s,j,arrow} of jaws){j.position.x=s*gap/2;arrow.visible=push>.02;arrow.scale.setScalar(.55+.5*push);arrow.position.x=s*(.16+.1*(1-push))}for(const r of rests){r.visible=high>bed+.03;r.scale.set(gap-.06,Math.max(.01,high-bed),1);r.position.y=(high+bed)/2}crank.children[0].rotation.z=gap*9};
 const tip=g=>{const o=P.tip.clone(true);o.traverse(q=>{if(q.isMesh){q.material=/carbide|bright/.test(q.material.name)?steel:enamel;q.castShadow=true}});o.scale.setScalar(U);g.add(o);return o};
 // 1. A mount that still stands on the strip it is held by, turned the way Hold grips it.
 const stripM=metal({key:'sw-strip'},0x8d999f,.44);stripM.emissive.setHex(mint);stripM.emissiveIntensity=0;const one=new T.Group();one.rotation.y=Math.PI/2;root.add(one);box(one,stripM,0,.045,0,1.16,.09,.92,.008);put(one,part.parts.mount.geometry,surface('machined')).position.y=.09;
 const path1=timed(path.filter(o=>o.tool!=='face').flatMap(o=>{const y=.09+o.z*MM,speed={rough:7.4,fine:3.4,chamfer:3.4,drill8:1.6,drill5:1.6}[o.tool]||4;return o.lines.map(l=>{const p=[];if(/^drill/.test(o.tool))p.push(l[0]*MM,.42,-l[1]*MM,l[0]*MM,y,-l[1]*MM);else for(let i=0;i<l.length;i+=2)p.push(l[i]*MM,y+.004,-l[i+1]*MM);return {p,speed}})}),{over:.52}),wire1=thread(path1,.008),tip1=tip(one);one.add(wire1);
 // 2. A thin plate on a laser's slats. The vise is the place it should not go.
 const two=new T.Group(),bend={outer:{value:0},inner:{value:0},bow:{value:0},hurt:{value:0}};root.add(two);{for(const s of [-1,1]){box(laser,graphite,0,.3,s*.98,3,.6,.12);box(laser,graphite,s*1.44,.3,0,.12,.6,1.9)}for(let i=0;i<13;i++)box(laser,steel,-1.26+i*.21,.5,0,.022,.19,1.86,.004)}
 put(two,'plate',soft(bend,'transformed.y+=bow*(1.-(position.z*position.z)/.00504);','hurt*(1.-smoothstep(.0,.068,abs(vAt.z)))',''));const path2=timed(loops.map(l=>{const p=[];for(let i=0;i<=l.length/2;i++){const k=(i*2)%l.length;p.push(l[k]*MM,.034,-l[k+1]*MM)}return {p,speed:3}}),{hop:.16,over:.12}),wire2=thread(path2,.013);two.add(wire2);
 const beam=new T.Group();laser.add(beam);{const c=new T.Mesh(new T.CylinderGeometry(.13,.035,.22,24).translate(0,.17,0),steel),d=new T.Mesh(new T.CylinderGeometry(.17,.17,.62,28).translate(0,.59,0),enamel),e=new T.Mesh(new T.CylinderGeometry(.174,.174,.03,28).translate(0,.4,0),glow),f=new T.Mesh(new T.SphereGeometry(.03,12,8),bulb(0xffffff,2.2));beam.add(c,d,e,f);c.castShadow=d.castShadow=true}
 // 3. The thin wall. It is squeezed by one amount outside and one inside, because the
 // bore is cut round while the outside is still pressed in.
 const three=new T.Group(),ring={outer:{value:0},inner:{value:0},bow:{value:0},hurt:{value:0}},big=spring*shown*.001;root.add(three);
 put(three,'housing',soft(ring,`{float r=length(position.xz);if(r>.0455&&r<.062){float c=(position.z*position.z-position.x*position.x)/(r*r),up=smoothstep(.004,.036,position.y),k=smoothstep(.0485,.0565,r);transformed.xz+=position.xz/r*mix(inner,outer,k)*c*up;}}`,'hurt*smoothstep(.25,1.,abs(vAt.x*vAt.x-vAt.z*vAt.z)/dot(vAt.xz,vAt.xz))*smoothstep(.004,.02,vAt.y)*smoothstep(.044,.047,length(vAt.xz))','ring'));
 const circle=(r,y,turns=1,down=0,n=72)=>{const p=[];for(let i=0;i<=n*turns;i++){const a=i/n*TAU+2.4;p.push(Math.cos(a)*r,y-down*i/(n*turns),Math.sin(a)*r)}return p},path3=timed([{p:circle(.565,.436),speed:3},{p:circle(.515,.436),speed:3},{p:circle(.462,.41,6,.26),speed:4.4},{p:circle(.462,.436),speed:2.2}],{over:.7}),wire3=thread(path3,.013),tip3=tip(three);three.add(wire3);
 // Held from inside, the bore is done and the cutter goes round the outside.
 const path5=timed([{p:circle(.66,.43,5,.32),speed:4.4},{p:circle(.515,.436),speed:3}],{over:.7}),wire5=thread(path5,.013);three.add(wire5);
 const hoop=(m,w)=>{const o=new T.Mesh(new T.TorusGeometry(.485,w,8,140).rotateX(Math.PI/2),m);o.position.y=.43;o.userData.shadow=false;three.add(o);return o},should=hoop(glow,.009),is=hoop(hot,.012);
 // What holds it from inside: a white foot, and a mint plug that opens out in the bore.
 const green=new T.MeshStandardMaterial({color:mint,roughness:.35,metalness:.1,emissive:mint,emissiveIntensity:.35});
 function plug(g,k=1,high=1){const o=new T.Group();g.add(o);const base=new T.Mesh(new T.CylinderGeometry(.82*k,.88*k,foot,48),enamel),line=new T.Mesh(new T.CylinderGeometry(.845*k,.845*k,.03,48),glow);base.position.y=foot/2;line.position.y=foot-.07;base.castShadow=base.receiveShadow=true;const m=P.mandrel.clone(true);m.traverse(q=>{if(q.isMesh){q.material=q.material.name==='oxide'?green:steel;q.castShadow=true}});m.scale.set(U*k,U*high,U*k);m.position.y=foot;o.add(base,line,m);return o}
 const inside=plug(root);
 // 4. The parts that come after it, all thin, all different. Each arrives held from inside.
 const later=narrow?[[2.45,1.1]]:[[next,.25],[2.2,1.25],[next+1.25,-1.4]],thin=[
  [.68,1.55,.39,[[.0325,0],[.055,0],[.056,.001],[.056,.0085],[.055,.0095],[.0385,.0095],[.0372,.011],[.0368,.020],[.0368,.0675],[.036,.0688],[.0332,.0688],[.0325,.068],[.0325,0]]],
  [.9,.95,.36,[[.0435,0],[.050,0],[.0505,.0006],[.0505,.004],[.0480,.006],[.0480,.026],[.056,.0285],[.0565,.0295],[.0565,.034],[.0555,.035],[.0445,.035],[.0435,.034],[.0435,0]]],
  [.6,1.25,.38,[[.0285,0],[.044,0],[.0446,.0008],[.0446,.0065],[.0436,.0075],[.0322,.0075],[.0316,.009],[.0316,.044],[.0375,.0475],[.038,.0485],[.038,.0525],[.037,.0535],[.0293,.0535],[.0285,.0525],[.0285,0]]]
 ].slice(0,later.length).map(([k,high,y,list],i)=>{const g=new T.Group(),o=lathe(list,metal({key:'sw-turned',brush:.2,fragment:turned.replaceAll('vAt','vOwn')},0xe2e6e9,.3));plug(g,k,high);o.scale.setScalar(U);o.position.y=foot+y-.02;o.castShadow=o.receiveShadow=true;g.add(o);const p=pad(1.9*k+.75,1.9*k+.75,{line:.04,r:.2,fill:.3});p.position.set(later[i][0],0,later[i][1]);g.visible=false;root.add(g,p);return {g,p,at:later[i]}});
 // FORGE's screen stands beside the vise. What it knows leaves as a line of light: to the
 // cutter, and later to every thin part that comes.
 const screen=makeScreen([path1,path2,path3,path5],loops),home=narrow?[1.5,-1.75,-.3,.95]:[2.5,-1.15,-.4,1.02];screen.position.set(home[0],0,home[1]);screen.rotation.y=home[2];screen.scale.setScalar(home[3]);root.add(screen);screen.updateMatrixWorld(true);
 const from=(x,y)=>screen.localToWorld(V(x,y,-.04)),arc=(a,b,h)=>new T.CubicBezierCurve3(a,a.clone().lerp(b,.28).setY(Math.max(a.y,b.y)+h),a.clone().lerp(b,.72).setY(Math.max(a.y,b.y)+h),b),beamOf=(a,b,h,w=.045)=>{const t=track(null,{curve:arc(a,b,h),flat:false,width:w,bright:1.25}),dots=[0,1].map(()=>{const o=new T.Mesh(new T.SphereGeometry(.062,14,10),glow);o.userData.shadow=false;root.add(o);return o});root.add(t);return {t,dots,flow(clock,done,{back=false,color=mint}={}){t.visible=done>.005;t.trim(true).tint(color).done(done);dots.forEach((d,i)=>{const u=(clock*.42+i*.5)%1;d.visible=done>=1;d.material=color===mint?glow:hot;t.at(back?1-u:u,d.position)})}}};
 const [wire,wireLow]=[V(.36,1.21,-.3),V(.62,slats+.06,-.3)].map(b=>narrow?beamOf(from(-.6,.86).add(V(0,0,.45)),b,.22):beamOf(from(-.93,1.72),b,.5)),wires=thin.map(({at:[x,z]},i)=>i===1?beamOf(from(.1,.86).add(V(0,0,.5)),V(x,1.3,z-.3),.3,.04):beamOf(from(i?.75:.3,2.24),V(x,i?1.45:1.75,z),.35+.12*i,.04));
 const run=(p,w,o,now)=>{w.userData.u.now.value=now;if(o){o.visible=now<p.end+.45;p.where(clamp(now,0,p.end+.5),o.position);o.rotation.y=now*22}};
 let u3=0;
 return {root,mill,laser,one,two,three,inside,screen,thin,wire,wireLow,end:[path1.end,path2.end,path3.end],later,
  lens(cam,h){pixel.value=2*Math.tan(cam.fov*Math.PI/360)/h},
  // Which part is here, and how far it has come down into its place. table: the mill and its
  // vise (0), the slats of the laser (1), or neither, for a part that is held from inside (2).
  stand(part,on,slat,swap){const lift=(1-smoothstep(on,0,1))*2.7;[one,two,three].forEach((g,i)=>{g.visible=i===part&&on>.01;g.userData.lift=lift});laser.position.y=-(1-smoothstep(slat,0,1))*.85;laser.visible=slat>.01;mill.position.y=-Math.max(smoothstep(slat,0,1),smoothstep(swap,0,.6))*1.75;mill.visible=slat<.99&&swap<.62;inside.visible=part===2&&swap>.4;u3=smoothstep(swap,0,1)},
  // Each plan plays its own path, over and over, until somebody decides. ok: how far it is approved.
  first(now,ok,pulse,open){run(path1,wire1,tip1,now);one.position.y=seat[0]+one.userData.lift;wire1.userData.u.fade.value=1-ok;stripM.emissiveIntensity=pulse*.75;zone.set(mint,ok);vise(.92+.5*open,seat[0])},
  // k: from the slats (0) to the vise (1). press: how far it is bowed.
  second(now,ok,k,press,open){const u=smoothstep(k,0,1),lift=Math.sin(Math.PI*u)*.9;run(path2,wire2,null,now);wire2.userData.u.fade.value=(1-ok)*(1-smoothstep(k,0,.25));beam.visible=k<.02&&two.userData.lift<.02&&now<path2.end+.4;if(beam.visible){path2.where(clamp(now,0,path2.end+.5),beam.position);beam.position.y+=slats+.02}
   two.position.y=lerp(slats,seat[1],u)+lift+two.userData.lift;two.rotation.y=u*Math.PI/2;if(mill.visible)vise(lerp(1.75,1.42-.04*press,smoothstep(k,.75,1)),seat[1]-.002,press);bend.bow.value=rise()*.001*press;bend.hurt.value=press*.85;zone.set(press>.1?amber:mint,Math.max(ok,press))},
  // gap: jaws open 0..1. outside, inside: share of the spring, + is squeezed. swap: held from inside.
  third(now,ok,{open=0,wrong=0,good=false,outside=0,inside:inn=0,push=0,hurt=0,cut=-1,slip=0,swap=0,lines=0}){const u=u3,late=u>.5;run(late?path5:path3,late?wire5:wire3,tip3,now*(late?path5.end/path3.end:1));wire3.visible=!late;wire5.visible=late;(late?wire5:wire3).userData.u.fade.value=(1-ok)*(1-lines)*(1-Math.sin(Math.PI*u));if(cut>=0){tip3.visible=true;const a=cut*TAU*5;tip3.position.set(Math.cos(a)*.43,.12,Math.sin(a)*.43);tip3.rotation.y=cut*260}else if(lines||swap>0&&swap<1)tip3.visible=false;
   ring.outer.value=big*outside;ring.inner.value=big*inn;ring.hurt.value=hurt;three.position.set(slip,lerp(seat[2],foot+.34,u)+Math.sin(Math.PI*u)*.5+three.userData.lift,0);three.rotation.y=slip*.5;if(mill.visible)vise(1.18+.34*open-2*big*U*Math.max(0,outside)*.9,seat[2],push);inside.position.y=-(1-smoothstep(swap,.45,1))*1.15;
   should.visible=is.visible=lines>.02;const e=big*inn*U/.485;is.scale.set(1-e,1,1+e);is.visible&&=!good&&Math.abs(inn)>.02;zone.set(hurt>.1||wrong?amber:mint,Math.max(ok,hurt,wrong))},
  // t: seconds since the rule was saved. Each part's line fills, its place lights, it arrives.
  after(t,clock){thin.forEach(({g,p,at:[x,z]},i)=>{const s=t<0?-1:t-(i?3.4+i*1.1:.5),go=clamp(s/1,0,1),come=smoothstep(clamp((s-.5)/1.5,0,1),0,1);wires[i].flow(clock+i*.2,go);p.visible=s>-.2;p.set(mint,smoothstep(s,.7,1.2));g.visible=come>.005;g.position.set(x+(1-come)*3.4,0,z-(1-come)*.6)});return thin.map((_,i)=>t-(i?3.4+i*1.1:.5)>1.9)}
 }
}
