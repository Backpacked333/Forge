import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pad,track,words,bulb,mint,amber} from '../engine/forge.js';
import {graphite} from './doors-model.js';
import {spring,shown,rise} from '../sim/software.js';
// Three plans in a row, and the part that comes after them. The part is white, the path
// of the cutter is mint, trouble is amber, and the machinist's own vise is graphite.
// One unit is 100 mm: parts and files are in metres or mm and are scaled here.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,TAU=Math.PI*2,U=10,MM=.01;
export const bed=.38,top=1.0,seat=[top-.075,top-.022,top-.25],slats=.6,X=[0,7,14,17.7];
const steel=new T.MeshStandardMaterial({color:0xaebac2,metalness:.75,roughness:.34}),dark=new T.MeshStandardMaterial({color:0x26323a,metalness:.35,roughness:.5}),enamel=new T.MeshStandardMaterial({color:0xe9f0f2,roughness:.32,metalness:.05});
const white=()=>new T.MeshStandardMaterial({color:0xe4ebee,roughness:.36,metalness:.08}),glow=bulb(mint,1.25),hot=bulb(amber,1.35);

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
// A white part that can be pushed out of shape and blushes amber where it is.
function soft(u,vertex,tint){const m=white();m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);const head='uniform float outer,inner,bow,hurt;varying vec3 vAt;\n';s.vertexShader=head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;'+vertex);s.fragmentShader=head+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float k='+tint+';diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.36,.07),clamp(k,0.,1.));}')};m.customProgramCacheKey=()=>vertex+tint;return m}

export function makePlans(kit,part,path,loops){
 const root=new T.Group(),P=kit.parts,site=X.map(x=>{const g=new T.Group();g.position.x=x;root.add(g);return g}),box=(g,m,x,y,z,w,h,d,r=.03)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,h/2.1,w/2.1,d/2.1)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 const geo=n=>P[n].geometry||P[n].children[0].geometry,put=(g,n,m)=>{const o=new T.Mesh(n.isBufferGeometry?n:geo(n),m);o.scale.setScalar(U);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 const zones=site.map((g,i)=>{const z=pad(i===3?2.7:4.3,2.9,{line:.035,r:.2,fill:.16});g.add(z);return z.set(mint,0)});
 // The machinist's vise. Both jaws move, so the part stays in the middle.
 function vise(g){const v=new T.Group();g.add(v);box(v,dark,0,.13,0,3.5,.26,1.5,.05);box(v,graphite,0,.3,.5,3.3,.12,.34);box(v,graphite,0,.3,-.5,3.3,.12,.34);const screw=new T.Mesh(new T.CylinderGeometry(.09,.09,3.3,18).rotateZ(Math.PI/2),steel);screw.position.y=.3;v.add(screw);
  const jaws=[-1,1].map(s=>{const j=new T.Group();v.add(j);box(j,graphite,s*.36,.62,0,.56,.62,1.36,.05);box(j,graphite,s*.52,.46,0,.7,.3,1.2,.04);box(j,steel,s*.045,.76,0,.09,.48,1.44,.015);for(const z of [-.42,.42]){const b=new T.Mesh(new T.CylinderGeometry(.085,.085,.012,24),dark);b.position.set(s*.38,.934,z);j.add(b)}
   const a=new T.Mesh(new T.CylinderGeometry(.045,.045,.4,14).rotateZ(Math.PI/2).translate(s*.38,0,0),hot),b=new T.Mesh(new T.ConeGeometry(.13,.24,22).rotateZ(s*Math.PI/2).translate(s*.12,0,0),hot),arrow=new T.Group();arrow.add(a,b);arrow.position.set(s*.4,1.16,0);arrow.visible=false;arrow.userData.shadow=a.userData.shadow=b.userData.shadow=false;j.add(arrow);j.userData={s,arrow};return j});
  const rests=[-1,1].map(s=>box(v,steel,0,0,s*.36,1,1,.09,.01));
  // gap between the jaws, how high the part sits, and how hard they push (0 hides the arrows).
  return Object.assign(v,{set(gap,high,push=0){for(const j of jaws){const {s,arrow}=j.userData;j.position.x=s*gap/2;arrow.visible=push>.02;arrow.scale.setScalar(.55+.5*push);arrow.position.x=s*(.16+.1*(1-push))}for(const r of rests){r.visible=high>bed+.03;r.scale.set(Math.min(1.1,gap-.06),high-bed,1);r.position.y=(high+bed)/2}}})}
 const tip=g=>{const o=P.tip.clone(true);o.traverse(q=>{if(q.isMesh){q.material=/carbide|bright/.test(q.material.name)?steel:enamel;q.castShadow=true}});o.scale.setScalar(U);g.add(o);return o};
 // 1. A mount that still stands on the strip it is held by.
 const A=site[0],va=vise(A),stripM=new T.MeshStandardMaterial({color:0x8d9ba4,metalness:.4,roughness:.42,emissive:mint,emissiveIntensity:0}),one=new T.Group();A.add(one);one.position.y=seat[0];box(one,stripM,0,.045,0,1.16,.09,.92,.008);put(one,part.parts.mount.geometry,white()).position.y=.09;va.set(1.16,seat[0]);
 const path1=timed(path.filter(o=>o.tool!=='face').flatMap(o=>{const y=.09+o.z*MM,speed={rough:7.4,fine:3.4,chamfer:3.4,drill8:1.6,drill5:1.6}[o.tool]||4;return o.lines.map(l=>{const p=[];if(/^drill/.test(o.tool))p.push(l[0]*MM,.42,-l[1]*MM,l[0]*MM,y,-l[1]*MM);else for(let i=0;i<l.length;i+=2)p.push(l[i]*MM,y+.004,-l[i+1]*MM);return {p,speed}})}),{over:.52}),wire1=thread(path1,.008),tip1=tip(one);one.add(wire1);
 // 2. A thin plate on a laser's slats, and the vise it should not go in.
 const B=site[1],grate=new T.Group(),vb=vise(B),two=new T.Group(),bend={outer:{value:0},inner:{value:0},bow:{value:0},hurt:{value:0}};B.add(grate,two);{for(const s of [-1,1]){box(grate,graphite,0,.3,s*.98,3,.6,.12);box(grate,graphite,s*1.44,.3,0,.12,.6,1.9)}for(let i=0;i<13;i++)box(grate,steel,-1.26+i*.21,.5,0,.022,.19,1.86,.004)}
 put(two,'plate',soft(bend,'transformed.y+=bow*(1.-(position.z*position.z)/.00504);','hurt*(1.-smoothstep(.0,.068,abs(vAt.z)))'));const path2=timed(loops.map(l=>{const p=[];for(let i=0;i<=l.length/2;i++){const k=(i*2)%l.length;p.push(l[k]*MM,.034,-l[k+1]*MM)}return {p,speed:3}}),{hop:.16,over:.12}),wire2=thread(path2,.013);two.add(wire2);
 const beam=new T.Group();B.add(beam);{const c=new T.Mesh(new T.CylinderGeometry(.13,.035,.22,24).translate(0,.17,0),steel),d=new T.Mesh(new T.CylinderGeometry(.17,.17,.62,28).translate(0,.59,0),enamel),e=new T.Mesh(new T.CylinderGeometry(.174,.174,.03,28).translate(0,.4,0),glow),f=new T.Mesh(new T.SphereGeometry(.03,12,8),bulb(0xffffff,2.2));beam.add(c,d,e,f);c.castShadow=d.castShadow=true}
 // 3. The thin wall. It is squeezed by one amount outside and one inside, because the
 // bore is cut round while the outside is still pressed in.
 const C=site[2],vc=vise(C),three=new T.Group(),ring={outer:{value:0},inner:{value:0},bow:{value:0},hurt:{value:0}},big=spring*shown*.001;C.add(three);
 put(three,'housing',soft(ring,`{float r=length(position.xz);if(r>.0455&&r<.062){float c=(position.z*position.z-position.x*position.x)/(r*r),up=smoothstep(.004,.036,position.y),k=smoothstep(.0485,.0565,r);transformed.xz+=position.xz/r*mix(inner,outer,k)*c*up;}}`,'hurt*smoothstep(.25,1.,abs(vAt.x*vAt.x-vAt.z*vAt.z)/dot(vAt.xz,vAt.xz))*smoothstep(.004,.02,vAt.y)*smoothstep(.044,.047,length(vAt.xz))'));
 const circle=(r,y,turns=1,down=0,n=72)=>{const p=[];for(let i=0;i<=n*turns;i++){const a=i/n*TAU+2.4;p.push(Math.cos(a)*r,y-down*i/(n*turns),Math.sin(a)*r)}return p},path3=timed([{p:circle(.565,.436),speed:3},{p:circle(.515,.436),speed:3},{p:circle(.462,.41,6,.26),speed:4.4},{p:circle(.462,.436),speed:2.2}],{over:.7}),wire3=thread(path3,.013),tip3=tip(three);three.add(wire3);
 // Held from inside, the bore is done and the cutter goes round the outside.
 const path5=timed([{p:circle(.66,.43,5,.32),speed:4.4},{p:circle(.515,.436),speed:3}],{over:.7}),wire5=thread(path5,.013);three.add(wire5);
 const hoop=(m,w)=>{const o=new T.Mesh(new T.TorusGeometry(.485,w,8,140).rotateX(Math.PI/2),m);o.position.y=.43;o.userData.shadow=false;three.add(o);return o},should=hoop(glow,.009),is=hoop(hot,.012);
 // What holds it from inside: a white foot, and a mint plug that opens out in the bore.
 function plug(g,k=1){const o=new T.Group();g.add(o);const foot=new T.Mesh(new T.CylinderGeometry(.82*k,.88*k,bed,48),enamel),line=new T.Mesh(new T.CylinderGeometry(.845*k,.845*k,.03,48),glow);foot.position.y=bed/2;line.position.y=bed-.07;foot.castShadow=foot.receiveShadow=true;const m=P.mandrel.clone(true),green=new T.MeshStandardMaterial({color:mint,roughness:.35,metalness:.1,emissive:mint,emissiveIntensity:.35});m.traverse(q=>{if(q.isMesh){q.material=q.material.name==='oxide'?green:steel;q.castShadow=true}});m.scale.set(U*k,U,U*k);m.position.y=bed;o.add(foot,line,m);return o}
 const inside=plug(C);
 // 4. The next thin part. It arrives with the lesson already in it.
 const D=site[3],four=new T.Group();D.add(four);{const rim=[[.0325,0],[.055,0],[.056,.001],[.056,.0085],[.055,.0095],[.0385,.0095],[.0372,.011],[.0368,.020],[.0368,.0675],[.036,.0688],[.0332,.0688],[.0325,.068],[.0325,0]].map(([a,b])=>new T.Vector2(a,b)),m=plug(four,.68);put(four,new T.LatheGeometry(rim,84),white()).position.y=bed+.39;m.children[2].scale.y=U*1.55}
 // What was learned runs along the floor from the one to the next.
 const lesson=track([V(X[2]-.6,.02,1.8),V(X[3]+1.3,.02,1.8)],{width:.05,bright:1.1});root.add(lesson);const said=words('Thin wall: hold it from inside',{h:.36,color:'#7bf3dc',weight:650});said.position.set(X[2]-.6+said.userData.wide/2,.02,2.12);root.add(said);
 const run=(p,w,o,now)=>{w.userData.u.now.value=now;if(o){o.visible=now<p.end+.45;p.where(clamp(now,0,p.end+.5),o.position);o.rotation.y=now*22}};
 return {root,site,zones,one,two,three,four,end:[path1.end,path2.end,path3.end],
  lens(cam,h){pixel.value=2*Math.tan(cam.fov*Math.PI/360)/h},
  // Each plan plays its own path, over and over, until somebody decides. ok: how far it is approved.
  first(now,ok,pulse){run(path1,wire1,tip1,now);wire1.userData.u.fade.value=1-ok;stripM.emissiveIntensity=pulse*.75;zones[0].set(mint,ok)},
  // k: from the slats (0) to the vise (1). press: how far it is bowed.
  second(now,ok,k,press){const u=smoothstep(k,0,1),lift=Math.sin(Math.PI*u)*.7;run(path2,wire2,null,now);wire2.userData.u.fade.value=(1-ok)*(1-smoothstep(k,0,.25));beam.visible=k<.02&&now<path2.end+.4;if(beam.visible){path2.where(clamp(now,0,path2.end+.5),beam.position);beam.position.y+=slats+.02}
   two.position.y=lerp(slats,seat[1],u)+lift;two.rotation.y=u*Math.PI/2;grate.position.y=-u*.75;vb.visible=k>.01;vb.position.y=-(1-u)*1.25;vb.set(lerp(1.75,1.42-.04*press,smoothstep(k,.75,1)),seat[1]-.02,press);bend.bow.value=rise()*.001*press;bend.hurt.value=press*.85;zones[1].set(press>.1?amber:mint,Math.max(ok,press))},
  // gap: jaws open 0..1. outside, inside: share of the spring, + is squeezed. swap: held from inside.
  third(now,ok,{open=0,wrong=0,good=false,outside=0,inside:inn=0,push=0,hurt=0,cut=-1,slip=0,swap=0,lines=0}){const u=smoothstep(swap,0,1);const late=u>.5;run(late?path5:path3,late?wire5:wire3,tip3,now*(late?path5.end/path3.end:1));wire3.visible=!late;wire5.visible=late;(late?wire5:wire3).userData.u.fade.value=(1-ok)*(1-lines)*(1-Math.sin(Math.PI*u));if(cut>=0){tip3.visible=true;const a=cut*TAU*5;tip3.position.set(Math.cos(a)*.43,.12,Math.sin(a)*.43);tip3.rotation.y=cut*260}else if(lines||swap>0&&swap<1)tip3.visible=false;
   ring.outer.value=big*outside;ring.inner.value=big*inn;ring.hurt.value=hurt;three.position.set(slip,seat[2]+Math.sin(Math.PI*u)*.35-u*(seat[2]-bed-.34),0);three.rotation.y=slip*.5;vc.position.y=-smoothstep(swap,0,.55)*1.3;vc.visible=swap<.6;vc.set(1.18+.34*open-2*big*U*Math.max(0,outside)*.9,seat[2],push);inside.position.y=-(1-smoothstep(swap,.4,1))*1.15;inside.visible=swap>.35;
   should.visible=is.visible=lines>.02;const e=big*inn*U/.485;is.scale.set(1-e,1,1+e);is.visible&&=!good&&Math.abs(inn)>.02;zones[2].set(hurt>.1||wrong?amber:mint,Math.max(ok,hurt,wrong))},
  fourth(k,done){const u=smoothstep(k,0,1);four.position.x=(1-u)*5;four.visible=k>.01;zones[3].set(mint,done);zones[3].visible=four.visible;site[3].children.forEach(o=>{if(o!==four)o.visible=k>.01});lesson.visible=said.visible=done>.01||k>.01;lesson.done(done);said.material.opacity=smoothstep(done,.1,.6)}
 }
}
