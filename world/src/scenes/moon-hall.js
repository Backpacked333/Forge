import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {stage,pad,track,words,pool,bulb,mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {model,picture} from '../engine/load.js';
import {desk} from './doors-model.js';
import * as sim from '../sim/moon.js';
// Two things on one FORGE floor. First the control room on Earth: a big picture from
// the Moon, a console with STOP on it, and a line with the Earth and the Moon to scale,
// where every message is a light. Then the end of the walk: one part in the middle and
// three lit places round it for the people who would make it real. Metres.
const V=(...a)=>new T.Vector3(...a),{clamp}=T.MathUtils,tau=Math.PI*2;
export const seatAt={robotics:V(-3.45,0,.1),machining:V(0,0,-3),software:V(3.3,0,.1)};
export async function makeHall(ctx,view){
 const [map,{parts:P}]=await Promise.all([picture('moon-earth.webp'),model('part.glb')]);
 const S=stage(ctx,{grid:1,fade:34,fog:.011,sun:2.7,env:1.25,floor:0x1c2a33}),sc=S.scene,control=new T.Group(),team=new T.Group();sc.add(control,team);
 const std=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness}),white=std(0xe9f0f2,.05,.32),graphite=std(0x2a363e,.3,.45),dark=std(0x121c22,.4,.42),lit=bulb(mint,1.5);
 const box=(g,m,x,y,z,w,h,d,r=0)=>{const o=new T.Mesh(r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o},ball=(g,m,r,p,n=48)=>{const o=new T.Mesh(new T.SphereGeometry(r,n,n/2),m);o.position.copy(p);g.add(o);return o};
 // The picture from the Moon --------------------------------------------------
 const big=new T.Group();big.position.set(0,3.2,-2.5);big.scale.setScalar(.88);control.add(big);box(big,white,0,-.2,-.06,6.7,4.34,.2,.05);box(big,dark,0,.05,.045,6.5,3.72,.02);box(big,lit,0,-1.87,.052,6.5,.03,.02);const name=words('FORGE',{h:.36,flat:false,color:'#0d1b22',weight:800});name.position.set(0,-2.12,.045);big.add(name);
 const screen=new T.Mesh(new T.PlaneGeometry(6.4,3.6),new T.MeshBasicMaterial({map:view,color:new T.Color(1,1,1)}));screen.position.set(0,.05,.062);big.add(screen);for(const x of [-2.2,2.2]){box(control,graphite,x,.6,-2.62,.16,1.4,.12);box(control,graphite,x,.04,-2.5,.5,.08,1.1,.03)}
 // The line. The Earth, the Moon and the gap keep to one scale, and so does the light.
 const L=sim.line(5.6),y=.92,z0=-.35,E=V(L.gap/2,y,z0),Mo=V(-L.gap/2,y,z0),line=track([E,Mo],{width:.022,flat:false,rest:0x4b5f6a});control.add(line);
 const earth=ball(control,new T.MeshStandardMaterial({map,roughness:.7,metalness:0,emissive:0x2a5f9a,emissiveIntensity:.35}),L.earth/2,E);const moon=ball(control,new T.MeshStandardMaterial({color:0xcdd6da,roughness:.8,emissive:0x8b979d,emissiveIntensity:.4}),L.moon/2,Mo,24);
 for(const [p,r] of [[E,L.earth/2],[Mo,L.moon/2]]){const h=y-r-.012;box(control,graphite,p.x,h/2,p.z,.03,h,.03);const f=new T.Mesh(new T.CylinderGeometry(.16,.18,.04,32),graphite);f.position.set(p.x,.02,p.z);f.receiveShadow=true;control.add(f)}
 // The picture itself crosses as a stream of small lights. Amber ones carry bad news.
 const N=11,dots=new T.InstancedMesh(new T.SphereGeometry(.03,12,8),new T.MeshBasicMaterial(),N),one=new T.Object3D(),tint={plain:new T.Color(0x8fa7b3),bad:new T.Color(amber).multiplyScalar(1.15),good:new T.Color(mint).multiplyScalar(1.5)};for(let i=0;i<N;i++)dots.setColorAt(i,tint.plain);dots.frustumCulled=false;control.add(dots);
 const good=bulb(mint,2),bad=bulb(amber,1.2),stop=ball(control,good,.062,E,24),halo=pool(.9,.9,mint,.5);control.add(halo);stop.visible=halo.visible=false;
 // The console ------------------------------------------------------------------
 const con=new T.Group();con.position.set(1.15,0,1.55);con.rotation.y=.0;control.add(con);box(con,white,0,.36,0,1.25,.72,.42,.05);box(con,graphite,0,.03,.04,1.45,.06,.72,.02);const top=new T.Group();top.position.set(0,.8,.05);top.rotation.x=.62;con.add(top);box(top,white,0,0,0,1.75,.1,.86,.04);box(top,dark,0,.053,0,1.63,.012,.74);box(top,lit,0,.0,.434,1.6,.018,.008);
 const cap=new T.MeshStandardMaterial({color:0xffa14a,emissive:0xff7a10,emissiveIntensity:.35,roughness:.4}),collar=new T.Mesh(new T.CylinderGeometry(.25,.265,.05,48),white);collar.position.set(-.42,.08,-.08);collar.castShadow=true;top.add(collar);const knob=new T.Mesh(new T.CylinderGeometry(.19,.2,.12,48),cap);knob.position.set(-.42,.14,-.08);knob.castShadow=true;top.add(knob);
 const autoM=new T.MeshBasicMaterial({color:0x2a3a42}),auto=new T.Mesh(new T.TorusGeometry(.18,.03,12,64).rotateX(Math.PI/2),autoM),core=new T.Mesh(new T.CylinderGeometry(.1,.1,.03,40),autoM);auto.position.set(.42,.075,-.08);core.position.set(.42,.07,-.08);top.add(auto,core);
 const label=(t,x)=>{const o=words(t,{h:.17,color:'#ffffff',weight:750});o.position.set(x,.062,.26);top.add(o);return o},wStop=label('STOP',-.42),wAuto=label('AUTO',.42);let push=0,on=0;
 // The three places ---------------------------------------------------------------
 const plinth=new T.Group();plinth.position.set(0,0,2.5);team.add(plinth);const foot=pad(1.7,1.7,{r:.85,line:.05,fill:.4});plinth.add(foot);const col=new T.Mesh(new T.CylinderGeometry(.5,.58,.62,64),graphite);col.position.y=.31;col.castShadow=col.receiveShadow=true;plinth.add(col);const band=new T.Mesh(new T.TorusGeometry(.505,.016,8,96).rotateX(Math.PI/2),lit);band.position.y=.6;plinth.add(band);
 const part=P.mount.clone(true);part.traverse(o=>{if(o.isMesh){o.material=std(0xe6eef2,.35,.3);o.castShadow=o.receiveShadow=true}});part.scale.setScalar(11);part.rotation.x=.95;const hold=new T.Group();hold.position.y=1.32;hold.add(part);part.position.set(0,-.12,0);plinth.add(hold);
 const live={},spots={},ways={},zones={};const put=(k,o,x=0,z=0)=>{o.position.set(x,o.position.y,z);const g=spots[k].g;g.add(o)};
 for(const k in seatAt){const g=new T.Group();g.position.copy(seatAt[k]);g.rotation.y=k==='robotics'?.42:k==='software'?-.42:0;team.add(g);
  const zone=pad(3.8,4.2,{r:.35,line:.05,fill:.1});zone.set(0xcfdde2,.35);g.add(zone);zones[k]=zone;
  // The place itself: a lit ring to stand in, with nobody in it yet.
  const ring=pad(1.15,1.15,{r:.575,line:.075,fill:.75});ring.position.set(0,0,1.5);g.add(ring);const beam=new T.Mesh(new T.CylinderGeometry(.56,.56,1.7,64,1,true).translate(0,.85,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying float h;void main(){h=position.y/1.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform float k;void main(){gl_FragColor=vec4(vec3(.1,.8,.66)*.34*pow(1.-h,1.7)*k,1.);}'}));beam.position.copy(ring.position);g.add(beam);spots[k]={g,ring,beam,k:.6};
  const a=ring.getWorldPosition(V()),b=V(0,0,2.5),d=b.clone().sub(a);d.setLength(1);const A=a.addScaledVector(d,.62).setY(.02),B=b.addScaledVector(d,-.92).setY(.02);ways[k]=track([B,A],{width:.07,rest:0x3a4c56,bright:1.6});team.add(ways[k])}
 live.arm=machine('arm');put('robotics',live.arm.root,-.55,-.75);live.cart=machine('cart');put('robotics',live.cart.root,1.25,-.5);live.mill=machine('cnc');live.mill.root.scale.setScalar(.92);put('machining',live.mill.root,0,-.7);live.desk=desk();live.desk.scale.setScalar(1.35);put('software',live.desk,0,-.7);
 // The arm is thin and stands nearest the words, so it gets a lamp of its own.
 const lamp=new T.SpotLight(0xf6faff,0,0,.3,.9,0);lamp.position.set(-1.2,5.5,8);lamp.target.position.set(-3.9,1.1,-.6);sc.add(lamp,lamp.target);
 team.visible=false;
 const p3=V(),hit=[knob,collar];
 return {S,scene:sc,control,team,console:con,knob,hit,earth:E,moon:Mo,spots,plinth,part:V(0,2,2.5),
  show(k){control.visible=k==='control';team.visible=k==='team'},
  // One place at a time: what belongs to the others would only stand behind the words. The arm keeps the mill it serves.
  only(k){plinth.visible=!k;for(const n in spots){spots[n].g.visible=!k||n===k||k==='robotics'&&n==='machining';ways[n].visible=!k||n===k}},
  // Where a point of the mill's picture (0 to 1, from the lower left) hangs in the room.
  onScreen(u,v,out=V()){return out.set((u-.5)*6.4,(v-.5)*3.6,.08).add(screen.position).multiplyScalar(.88).add(big.position)},
  at(u,out=V()){return out.lerpVectors(E,Mo,u)},
  // run: seconds into the picture on the screen. Lights left the Moon `there` seconds before they arrive.
  stream(run,broke,stopped,live=true){for(let i=0;i<N;i++){const gap=sim.there/N,sent=Math.ceil((run+1e-6)/gap)*gap+i*gap,u=(sent-run)/sim.there;one.position.lerpVectors(E,Mo,clamp(u,0,1));one.scale.setScalar(live&&u<=1?sent>=stopped?1.1:sent>=broke?1.7:.62:0);one.updateMatrix();dots.setMatrixAt(i,one.matrix);dots.setColorAt(i,sent>=stopped?tint.good:sent>=broke?tint.bad:tint.plain)}dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true},
  // The order from Earth, u of the way there. null: nothing on the line.
  order(u,news=false){const v=u!==null;stop.material=news?bad:good;halo.material.color.set(news?amber:mint);stop.visible=halo.visible=v;line.done(v&&!news?clamp(u,0,1):0);if(!v)return;stop.position.lerpVectors(E,Mo,clamp(news?1-u:u,0,1));halo.position.copy(stop.position)},
  update(dt,t,{pressed,alone,places=0,look=null}={}){
   push+=((pressed?1:0)-push)*Math.min(1,dt*22);knob.position.y=.14-.045*push;on+=((alone?1:0)-on)*Math.min(1,dt*7);cap.emissiveIntensity=(.42+.14*Math.sin(t*3.2))*(1-on*.9);cap.color.setHex(on>.5?0x5c6a72:0xf08a2c);cap.emissive.setHex(on>.5?0x222c32:0xff7a10);autoM.color.set(0x35dfc0).multiplyScalar(.1+1.7*on);wStop.material.color.setScalar(1-.6*on);wAuto.material.color.setScalar(.55+.6*on);earth.rotation.y=t*.08;halo.lookAt(ctx.eye.cam.position);halo.rotateX(Math.PI/2);
   lamp.intensity=team.visible?look?1.2:3.2:0;
   if(team.visible){hold.rotation.y=.55*Math.sin(t*.6);live.arm.update(t*.7,{});live.mill.update(t,{phase:(t*.04)%1,mode:'running'});live.desk.draw(t);let i=0;for(const k in spots){const s=spots[k],open=clamp(places*1.6-.25*i++,0,1),want=look?look===k?.8:.25:.85+.15*Math.sin(t*2-i);s.k+=(want-s.k)*Math.min(1,dt*4);s.ring.set(mint,Math.min(1,s.k)*open);s.beam.material.uniforms.k.value=s.k*open;ways[k].done(clamp(places*1.5-.2*i,0,1));zones[k].set(look===k?mint:0xcfdde2,look===k?.9:.35)}}
   S.tick()},
  hero:()=>p3.set(0,1.2,2.5),dispose(){}}
}
