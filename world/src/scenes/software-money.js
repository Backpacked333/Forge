import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {pad,track,words,bulb,mint,amber} from '../engine/forge.js';
import {machine,still} from '../engine/plant.js';
import {canvas} from '../../../src/parts.js';
import {crowd,desk} from './doors-model.js';
import {hours,week,limit,mills,parts,fits,mark} from '../sim/software.js';
// What the plan is worth. The hours of one shop's week as blocks, one maker's four plants
// on one plan, and the hundred plans that would tell us whether people trust it.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V(),O=V(),C=new T.Color();
export const at={shop:V(60,0,0),four:V(100,0,0),test:V(140,0,0)},K=42;   // K: how big a millimetre is drawn on the plants' targets
const set=(o,i,x,y,z,k=1,turn=0)=>{M.compose(O.set(x,y,z),Q.setFromEuler(E.set(turn,0,0)),S.setScalar(Math.max(k,1e-5)));o.setMatrixAt(i,M);o.instanceMatrix.needsUpdate=true};
const lots=(g,geo,m,n)=>{const o=new T.InstancedMesh(geo,m,n);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;g.add(o);for(let i=0;i<n;i++){set(o,i,0,-9,0,0);o.setColorAt(i,C.setHex(0xffffff))}return o};
export function makeMoney(narrow){
 const root=new T.Group(),G={};for(const k in at){const g=G[k]=new T.Group();g.position.copy(at[k]);root.add(g)}
 const cnc=machine('cnc'),person=machine('person'),group=(...l)=>{const g=new T.Group();for(const [m,x,z,t=0] of l)g.add(still(m,x,z,t));return g};
 // 1. One small shop, and one week of planning in it. A block is an hour, a stack is a day.
 const theirs=crowd(group([cnc,-2.6,0],[cnc,2.6,0],[person,.1,2.6,.3]),1,{theirs:true}),table=desk();theirs.place(0,1.35,-3,.6);table.position.set(-1.75,0,-1.35);table.rotation.y=.3;table.scale.setScalar(.95);G.shop.add(theirs,table);
 const block=new RoundedBoxGeometry(.66,.2,.66,2,.025),solid=lots(G.shop,block,new T.MeshStandardMaterial({color:0xffffff,roughness:.38,metalness:.06}),64),free=lots(G.shop,block,new T.MeshBasicMaterial({color:mint,transparent:true,opacity:.17,depthWrite:false}),64),rim=lots(G.shop,new T.ShapeGeometry((()=>{const s=new T.Shape([[-.33,-.33],[.33,-.33],[.33,.33],[-.33,.33]].map(p=>new T.Vector2(...p)));s.holes.push(new T.Path([[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]].map(p=>new T.Vector2(...p))));return s})()).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(mint).multiplyScalar(1.1)}),64);free.castShadow=rim.castShadow=free.receiveShadow=false;free.userData.shadow=rim.userData.shadow=false;
 const dayX=i=>(i-2)*.86,over=words('Too much',{h:.28,color:'#ffa14a'});['Mon','Tue','Wed','Thu','Fri'].forEach((s,i)=>{const w=words(s,{h:.26,color:'#c9d8de'});w.position.set(dayX(i),.02,1.6);G.shop.add(w)});over.position.set(dayX(5.5)+.12,.02,1.6);G.shop.add(over);const floor=pad(4.5,1.5,{line:.04,r:.16,fill:.1});floor.position.set(0,0,1);G.shop.add(floor);
 // 2. Four plants of one maker. In front of each mill, where its parts land: the ring is the limit.
 const spot=[-4.95,-1.65,1.65,4.95].map(x=>[x,0]),one=desk(),four=crowd(group([cnc,0,0]),4,{theirs:true}),zone=spot.map(([x,z],i)=>{four.place(i,x,z-1.05,.56);const p=pad(3.1,5,{line:.05,r:.25,fill:.12});p.position.set(x,0,z);G.four.add(p);return p});one.scale.setScalar(.82);one.position.set(0,0,3.75);G.four.add(four,one);
 const aim=spot.map(([x,z])=>V(x,.03,z+1.25)),disc=aim.map(p=>{const o=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.02,56),new T.MeshStandardMaterial({color:0x101a20,roughness:.7}));o.position.copy(p);G.four.add(o);return o}),ring=aim.map(p=>{const o=new T.Mesh(new T.RingGeometry(.955,1,64).rotateX(-Math.PI/2),bulb(0xdfeaee,1));o.position.copy(p).setY(.05);o.userData.shadow=false;G.four.add(o);return o}),n=26,dots=lots(G.four,new T.CylinderGeometry(.05,.05,.03,14),new T.MeshBasicMaterial({color:0xffffff}),4*n);dots.castShadow=false;
 // The one plan, on its way to each of them.
 const half=.9,wires=spot.map(([x])=>{const lane=Math.abs(x)>3?3.45:3.1,t=track([V(Math.sign(x)*.5,.03,lane),V(x-Math.sign(x)*.05,.03,lane),V(x,.03,lane-.05),V(x,.03,2.5)],{width:.1,bright:1.3});G.four.add(t);return t}),stop=new T.Mesh(new T.OctahedronGeometry(.16),bulb(amber,1.4));G.four.add(stop);
 // 3. A hundred plans, each a small drawing, handed to a machinist one after another. The
 // machinist is theirs, the screen the plans come from is ours.
 const drawn=canvas(128,128,c=>{c.fillStyle='#fff';c.fillRect(0,0,128,128);c.strokeStyle='#8a979e';c.lineWidth=6;c.beginPath();c.roundRect(26,32,76,64,12);c.stroke();c.beginPath();c.arc(64,64,15,0,7);c.stroke()});drawn.userData.once=true;
 const tiles=lots(G.test,new RoundedBoxGeometry(.46,.07,.46,2,.02),new T.MeshStandardMaterial({color:0xffffff,map:drawn,roughness:.42,metalness:.05}),100),tray=pad(5.9,5.9,{line:.05,r:.25,fill:.14}),judge=crowd(group([person,0,0]),1,{theirs:true}),source=desk();G.test.add(tray,judge,source);const [jx,jz]=narrow?[1.5,-3.45]:[3.75,2.45];judge.place(0,jx,jz,1.3,narrow?-.3:-1.25);source.position.set(narrow?-.9:4.05,0,narrow?-3.7:.1);source.rotation.y=narrow?-.1:-.45;source.scale.setScalar(1.05);
 // Which of the hundred would be changed: spread about, always the same ones.
 const shuffle=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
 const turn=Array.from({length:100},(_,i)=>i).sort((a,b)=>shuffle(a)-shuffle(b)),rank=[];turn.forEach((q,i)=>rank[q]=i);
 const show=(k,on)=>G[k].visible=on;
 return {root,G,show,floor,table,source,judge:V(jx,2.4,jz),
  // with: 0 is the shop without us, 1 with. designs: new ones a week.
  shop(t,mix,designs){table.draw(t);const h=hours(designs),keep=Math.round(h.after);for(let i=0;i<64;i++){const d=Math.floor(i/8),y=.13+(i%8)*.225,there=i<h.before,late=i>=week,go=there&&i>=keep?smoothstep(mix*1.5-(i-keep)/64*.6,0,.7):0,x=dayX(d)+(d>4?.12:0),up=Math.sin(Math.PI*go)*.35;
    set(solid,i,x,there?y+up:-9,1,there?1-go:0);set(free,i,x,go>.02?y+up:-9,1,go);set(rim,i,x,go>.02?y+up+.102:-9,1,go);solid.setColorAt(i,C.setHex(late?0xffa14a:0xdde6ea))}solid.instanceColor.needsUpdate=true;over.visible=h.before>week&&mix<.5;floor.set(mint,mix)},
  four(t,k,l){one.draw(t);const ok=fits(l);let all=1;mills.forEach((m,i)=>{const go=clamp(k*1.6-i*.15,0,1),land=clamp((k-.35)*2.2-i*.12,0,1),good=ok[i];wires[i].tint(good||land<.6?mint:amber).done(!good&&land>=.6?half:go);zone[i].set(good?mint:amber,land>.6?1:0);ring[i].scale.setScalar(l/2*K);disc[i].scale.setScalar(1);
    parts(i,n).forEach(([x,z],j)=>{const r=m.spread/2*K,on=land*n>j,out=Math.hypot(x,z)*m.spread>l+1e-6;set(dots,i*n+j,aim[i].x+x*r,on?.06:-9,aim[i].z+z*r,on?1:0);dots.setColorAt(i*n+j,C.setHex(out?amber:mint))});if(!good){wires[i].at(half,stop.position);stop.position.y+=.16;all=0}});dots.instanceColor.needsUpdate=true;stop.visible=!all&&k>.9;stop.rotation.y=t*1.5},
  // The front of a plant's mill, for its label.
  mark:(i,out)=>out.set(spot[i][0],.95,spot[i][1]+.05).add(at.four),
  test(k,yes,t=0){source.draw(t);const done=k*100;for(let i=0;i<100;i++){const x=(i%10-4.5)*.54,z=(Math.floor(i/10)-4.5)*.54,u=clamp(done-i,0,1),ok=rank[i]<yes;set(tiles,i,x,.06+Math.sin(Math.PI*u)*.28+(u>=1&&!ok?.1:0),z,1,(1-u)*Math.PI);tiles.setColorAt(i,C.setHex(u<.5?0x4a5a64:ok?0x2ccdb1:0xf2953f))}tiles.instanceColor.needsUpdate=true;tray.set(yes>=mark.pass?mint:amber,k>=1?1:0)}
 }
}
