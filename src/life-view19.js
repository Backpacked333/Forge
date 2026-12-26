// One small valley, drawn twice with the same camera, light and day. The left
// or upper picture is life now. The other is life after. One set of shapes
// serves both: before each picture, everything that differs is set for its world.
import * as T from 'three';
import {harvest,harvestFrom,rain} from './life19.js';

// Where each place stands, and how high its label floats.
export const spots={farm:[-7.6,4.2,.9],wind:[-7.4,-5.2,3.2],hospital:[-1.4,-5,1.9],lab:[3,-5.2,1.4],bakery:[-3.2,1.7,1.4],bus:[1.4,2,1.2],shop:[-2.6,-1.6,1.3],water:[-1.6,6,1.9],ferry:[6.9,3.6,1],student:[2.2,5.9,1.2],hall:[7.4,-5.1,1.5]};
const ROAD=0,river=z=>6.6+Math.sin(z*.34+.7)*.75;

export function makeLife(canvas,onPick,still){
 const rend=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 rend.toneMapping=T.ACESFilmicToneMapping;rend.toneMappingExposure=1.12;rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFSoftShadowMap;rend.setScissorTest(true);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,1,140),map=new T.Group();scene.add(map);
 scene.add(new T.HemisphereLight(0xcfe2ff,0x4a4336,1.5));
 const sun=new T.DirectionalLight(0xffd9a8,3);sun.position.set(-9,11,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.04;sun.shadow.radius=4;Object.assign(sun.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:40});scene.add(sun);

 const mats={},mat=(c,o={})=>mats[c+JSON.stringify(o)]||=new T.MeshStandardMaterial({color:c,roughness:.85,...o}),cube=new T.BoxGeometry(1,1,1);
 const put=(g,m,x,y,z,to=map)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o};
 const box=(w,h,d,c,x,y,z,to=map)=>{const o=put(cube,typeof c==='number'?mat(c):c,x,y+h/2,z,to);o.scale.set(w,h,d);return o};
 const rod=(r,h,c,x,y,z,to=map,r2=r)=>put(new T.CylinderGeometry(r2,r,h,20),typeof c==='number'?mat(c):c,x,y+h/2,z,to);
 const group=(x,z,to=map)=>{const g=new T.Group();g.position.set(x,0,z);to.add(g);return g};
 // A gable roof, its ridge along x.
 const roof=(w,h,d,c,x,y,z,to)=>{const s=new T.Shape([[-d/2,0],[d/2,0],[0,h]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);return put(g,mat(c),x,y,z,to)};
 // Windows of one place share a material, so its lights go out together.
 const glow={},lit=k=>glow[k]||=new T.MeshStandardMaterial({color:0x1b2226,emissive:0xffc672,emissiveIntensity:1.5,roughness:.4});
 const WALL=0xe6e0d3,DARK=0x3a4246;

 // Land: a slab with rounded corners, a river, two roads.
 {const w=10.4,d=8.2,r=1.4,s=new T.Shape();s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.quadraticCurveTo(w,-d,w,-d+r);s.lineTo(w,d-r);s.quadraticCurveTo(w,d,w-r,d);s.lineTo(-w+r,d);s.quadraticCurveTo(-w,d,-w,d-r);s.lineTo(-w,-d+r);s.quadraticCurveTo(-w,-d,-w+r,-d);
  const g=new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:3});g.rotateX(Math.PI/2);g.translate(0,-.12,0);put(g,[mat(0x6f8159),mat(0x57483a)],0,0,0)}
 const ribbon=(half,c,y,from,to,at,o)=>{const p=[],n=60,i=[];for(let k=0;k<=n;k++){const t=from+(to-from)*k/n,[x,z,nx,nz]=at(t);p.push(x-nx*half,y,z-nz*half,x+nx*half,y,z+nz*half);if(k<n)i.push(2*k,2*k+2,2*k+1,2*k+1,2*k+2,2*k+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();const m=put(g,mat(c,{side:T.DoubleSide,...o}),0,0,0);m.castShadow=false};
 ribbon(1.02,0x9c9070,.012,-8.2,8.2,z=>[river(z),z,1,0]);ribbon(.86,0x3f7f97,.025,-8.25,8.25,z=>[river(z),z,1,0],{roughness:.25,metalness:.1});
 const tar=0x4b5052;box(20.6,.02,.62,tar,0,.005,ROAD);box(.5,.02,13.4,tar,0,.005,.4);box(6.6,.02,.42,tar,-4.4,.005,-3.5);box(3.6,.02,.42,tar,1.8,.005,-3.5);box(8,.02,.42,tar,-4,.005,3.5);box(.5,.02,3.6,tar,8.4,.005,-1.8);box(5.4,.02,.42,tar,3,.005,3.6);
 for(let x=-10;x<10.2;x+=.8)box(.34,.024,.04,0xd9d5c7,x,.006,ROAD).castShadow=false;
 box(2.3,.14,.84,0x9aa0a0,river(0),.03,ROAD);for(const z of [-.42,.42])box(2.3,.16,.05,0xc9cbc6,river(0),.17,z);

 // Trees, kept off the roads, the river and the places.
 {const near=(x,z)=>Object.values(spots).some(([a,b])=>Math.hypot(x-a,(z-b)*1.1)<1.95)||Math.abs(x-river(z))<1.35||Math.abs(z)<.75||Math.abs(x)<.6||Math.abs(z+3.5)<.5||Math.abs(z-3.55)<.5||x>7.7&&z<0&&x<9;
  const list=[];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<900&&list.length<120;i++){const x=(rnd()-.5)*19.4,z=(rnd()-.5)*15;if(!near(x,z))list.push([x,z,.6+rnd()*.7])}
  const g=new T.IcosahedronGeometry(.3,1),tree=new T.InstancedMesh(g,mat(0x4a6847,{flatShading:true}),list.length),stem=new T.InstancedMesh(new T.CylinderGeometry(.04,.05,.3,6),mat(0x5a4735),list.length),m=new T.Matrix4();
  list.forEach(([x,z,s],i)=>{tree.setMatrixAt(i,m.makeScale(s,s*1.2,s).setPosition(x,.2+.36*s,z));stem.setMatrixAt(i,m.makeScale(1,1,1).setPosition(x,.15,z))});tree.castShadow=stem.castShadow=tree.receiveShadow=true;map.add(tree,stem)}

 const act={};// what each place does on a given day, in the world being drawn
 // Farm: rows of crop that fall as the harvester passes.
 {const g=group(spots.farm[0],spots.farm[1]),rows=10,crop=mat(0xd6a63f),cut=mat(0xa8925a),lost=mat(0x776548),strips=[];
  box(4.3,.03,3.1,0x8a774c,.1,0,.05,g);for(let i=0;i<rows;i++)strips.push(box(3.9,.2,.22,crop,.1,.02,-1.3+i*.3,g));
  box(.9,.7,.8,0x9c4437,-1.7,0,-2.05,g);roof(1,.42,.96,0x4d3a35,-1.7,.7,-2.05,g);box(.22,.3,.02,lit('farm'),-1.7,.1,-1.64,g);rod(.24,1,0xb9beba,-1,0,-2.1,g);put(new T.SphereGeometry(.24,16,8,0,7,0,1.6),mat(0xd7dad6),-1,1,-2.1,g);
  const h=group(0,0,g);box(.5,.3,.36,0xc8452f,0,.12,0,h);box(.22,.2,.3,0x2a3134,.1,.42,0,h);box(.12,.14,.62,0xe0b23d,.34,.04,0,h);for(const [x,z] of [[-.14,-.2],[-.14,.2],[.14,-.2],[.14,.2]]){const w=rod(.1,.06,0x22272a,x,0,z,h);w.rotation.x=Math.PI/2;w.position.y=.1}
  act.farm=(day,run,p)=>{const n=harvest(run,day)*rows;strips.forEach((s,i)=>{const done=i<Math.floor(n),wet=!done&&day>=rain;s.material=done?cut:wet?lost:crop;s.scale.y=done?.05:wet?.1:.2;s.position.y=.02+s.scale.y/2});
   const row=Math.min(rows-1,Math.floor(n)),t=n>=rows?1:n%1,back=row%2;h.position.set(day<harvestFrom?-1.75:.1+(back?1:-1)*(1.9-3.8*t),.02,-1.3+row*.3);h.rotation.y=back?Math.PI:0}}
 // Wind: three turbines on a rise.
 {const g=group(spots.wind[0],spots.wind[1]),hill=put(new T.SphereGeometry(2.4,32,12,0,7,0,1.2),mat(0x7d8f63),0,-1.98,0,g),hubs=[];hill.scale.set(1,1,.8);
  [[-1.1,.1,2.3],[.15,-.55,2.7],[1.2,.35,2.2]].forEach(([x,z,h])=>{rod(.07,h,0xf0f0ea,x,.1,z,g,.04);const hub=group(x,z+.12,g);hub.position.y=h+.1;put(new T.SphereGeometry(.08,12,8),mat(0xe8e8e2),0,0,0,hub);for(let i=0;i<3;i++){const arm=new T.Group();arm.rotation.z=i*Math.PI*2/3;hub.add(arm);box(.07,.92,.03,0xfafaf4,0,.05,0,arm)}hubs.push(hub)});
  act.wind=(day,run,p)=>hubs.forEach((h,i)=>h.rotation.z=(day-p.lost)*5.2+i)}
 // Hospital, lab, bakery, homes.
 {const g=group(spots.hospital[0],spots.hospital[1]);box(2.5,.95,1.15,WALL,0,0,0,g);box(1,1.45,.95,0xf3efe6,-.5,0,-.05,g);for(let i=0;i<7;i++)for(const y of [.2,.56])if(i!==1&&i!==2)box(.2,.2,.02,lit('hospital'),-1.05+i*.35,y,.58,g);for(const y of [.35,.75,1.1])box(.7,.16,.02,lit('hospital'),-.5,y,.43,g);const red=mat(0xd2473a);box(.34,.1,.04,red,-.5,1.57,.3,g);box(.1,.34,.04,red,-.5,1.45,.3,g)}
 const robots=[];{const g=group(spots.lab[0],spots.lab[1]);box(2.1,.8,1.1,0x9fb0b5,-.1,0,-.35,g);box(2.2,.06,1.2,DARK,-.1,.8,-.35,g);box(1.7,.34,.02,lit('lab'),-.1,.26,.21,g);
  for(let i=0;i<14;i++){const r=group(-1.15+(i%7)*.37,.62+Math.floor(i/7)*.36,g);box(.22,.07,.12,0x2fd3b4,0,.13,0,r);for(const [x,z] of [[-.08,-.05],[-.08,.05],[.08,-.05],[.08,.05]])box(.025,.13,.025,0xe8ecec,x,0,z,r);robots.push(r)}}
 act.lab=(day,run,p)=>robots.forEach((r,i)=>r.visible=i<p.tries);
 const puffs=[];{const g=group(spots.bakery[0],spots.bakery[1]);box(1.7,.85,1.1,0xd8b48a,0,0,0,g);roof(1.8,.45,1.24,0x7b4a3a,0,.85,0,g);for(let i=0;i<4;i++)box(.24,.3,.02,lit('bakery'),-.6+i*.4,.25,.56,g);box(.18,.8,.18,0x8d5b48,.5,.9,-.2,g);for(let i=0;i<4;i++){const m=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.6,roughness:1}),s=put(new T.SphereGeometry(.16,12,8),m,.5,1.8,-.2,g);s.castShadow=false;puffs.push(s)}
  const cell=act.cellBox=group(1.2,.1,g);box(.5,.5,.8,0x223036,0,0,0,cell);box(.02,.26,.6,new T.MeshBasicMaterial({color:0x35dfc0}),.26,.12,0,cell)}
 act.bakery=(day,run,p)=>{puffs.forEach((s,i)=>{const t=((day-p.lost)*.9+i/4)%1;s.visible=!p.stopped;s.position.y=1.75+t*.95;s.scale.setScalar(.5+t);s.material.opacity=.55*(1-t)});act.cellBox.visible=run.stage===2};
 // The old shop: parts wait on its shelf, one box for each place that is waiting.
 const bins=[];{const g=group(spots.shop[0],spots.shop[1]);box(1.8,.75,1.05,0x8f8a80,0,0,-.1,g);roof(1.9,.36,1.16,0x5b5f60,0,.75,-.1,g);for(let i=0;i<3;i++)box(.34,.24,.02,lit('shop'),-.55+i*.55,.28,.44,g);for(let i=0;i<9;i++)bins.push(box(.17,.17,.17,0xc4803c,-.72+(i%5)*.23,.02+Math.floor(i/5)*.18,.66,g))}
 act.shop=(day,run,p,s)=>bins.forEach((b,i)=>b.visible=i<(run.stage>3?0:s.stopped+(run.stage<3?2:0)));
 // Bus: a loop on the main road and the lane behind the bakery.
 {const g=group(spots.bus[0],spots.bus[1]);box(1.5,.6,.8,0xaeb6b5,.2,0,.2,g);box(1.6,.06,.95,0x41616b,.2,.6,.22,g);for(let i=0;i<3;i++)box(.3,.3,.02,lit('bus'),-.25+i*.45,.12,.61,g);
  const b=new T.Group();map.add(b);box(.66,.3,.25,0xe2b23a,0,.07,0,b);box(.56,.12,.262,0x263238,0,.2,0,b);
  const loop=[[0,.14],[-8.8,.14],[-8.8,.14],[0,.14],[0,3.5],[4.6,3.5],[0,3.5],[0,.14]],len=loop.map((p,i)=>i?Math.hypot(p[0]-loop[i-1][0],p[1]-loop[i-1][1]):0),total=len.reduce((a,v)=>a+v);
  act.bus=(day,run,p)=>{if(p.stopped){b.position.set(spots.bus[0]+.1,0,1.25);b.rotation.y=0;return}let d=(day-p.lost)*7%total,i=1;while(d>len[i])d-=len[i++];const a=loop[i-1],c=loop[i],t=len[i]?d/len[i]:0;b.position.set(a[0]+(c[0]-a[0])*t,0,a[1]+(c[1]-a[1])*t);b.rotation.y=Math.abs(c[1]-a[1])>.1?Math.PI/2:0}}
 // Water works: a tank, and a jet that stops with the pump.
 {const g=group(spots.water[0],spots.water[1]),blue=mat(0x8fd0e6,{transparent:true,opacity:.8,roughness:.1}),jets=[];rod(.5,.6,0xc8cdca,-.75,.75,0,g);for(const [x,z] of [[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]])rod(.04,.8,0x7d8788,-.75+x,0,z,g);put(new T.ConeGeometry(.56,.28,24),mat(0x5b7f8b),-.75,1.49,0,g);rod(.72,.12,0xb5b8b0,.65,0,.1,g);rod(.62,.02,blue,.65,.12,.1,g);for(let i=0;i<12;i++)jets.push(put(new T.SphereGeometry(.055,8,6),blue,0,0,0,g));box(.5,.4,.4,WALL,.6,0,-1,g);box(.2,.2,.02,lit('water'),.6,.12,-.79,g);
  act.water=(day,run,p)=>jets.forEach((j,i)=>{const t=(day*1.6+i/12)%1,a=i*2.1;j.visible=!p.stopped;j.position.set(.65+Math.cos(a)*t*.42,.14+3*t*(1-t),.1+Math.sin(a)*t*.42)})}
 // Ferry: back and forth over the river, or tied up.
 {const z=spots.ferry[1],x=river(z),b=group(x,z);box(.95,.14,.5,0xf2f2ec,0,.04,0,b);box(.4,.26,.32,0xd9573f,-.12,.18,0,b);box(.34,.1,.33,lit('ferry'),-.12,.28,0,b);for(const s of [-1,1])box(.5,.07,.6,0x7a6248,x+s*1.25,.02,z);
  act.ferry=(day,run,p)=>{b.position.x=p.stopped?x-.62:x+Math.sin((day-p.lost)*3.1)*.36}}
 // The student's street.
 const hands=[];{const g=group(spots.student[0],spots.student[1]);[[-1,.1,0xc98f6b],[0,-.25,0xddd3bf],[1.05,.15,0x9fb0a0]].forEach(([x,z,c],i)=>{box(.72,.55,.62,c,x,0,z,g);roof(.82,.36,.74,0x5b4640,x,.55,z,g);box(.16,.2,.02,lit(i===1?'student':'home'),x-.16,.2,z+.32,g);box(.16,.2,.02,lit(i===1?'student':'home'),x+.16,.2,z+.32,g)});for(let i=0;i<14;i++)hands.push(box(.11,.17,.11,0x2fd3b4,-.98+(i%7)*.33,.01,.72+Math.floor(i/7)*.27,g))}
 act.student=(day,run,p)=>hands.forEach((r,i)=>r.visible=i<p.tries);
 // The hall. Until it is built, this is an empty field.
 {const g=act.hall=group(spots.hall[0]+.9,spots.hall[1]);const teal=new T.MeshBasicMaterial({color:0x35dfc0});box(3,.85,1.9,0xeef1ef,0,0,0,g);for(let i=0;i<5;i++){const s=roof(.56,.3,1.9,0xcfd8d8,-1.2+i*.6,.85,0,g);s.scale.set(1,1,1)}box(3.02,.07,1.92,teal,0,.7,0,g);for(let i=0;i<4;i++)box(.4,.36,.03,lit('hall'),-1.05+i*.7,.05,.96,g);
  const f=act.field=group(spots.hall[0]+.9,spots.hall[1]);box(3,.02,1.9,0x7f8d62,0,0,0,f);for(const x of [-1.5,1.5])for(const z of [-.95,0,.95])box(.05,.3,.05,0x7a6248,x,0,z,f)}
 // Vans bring parts for the last stretch of each wait.
 const vans=Array.from({length:4},()=>{const v=new T.Group();map.add(v);box(.42,.24,.22,0xf4f6f5,0,.05,0,v);box(.13,.16,.2,0x35dfc0,.26,.05,0,v);return v});
 const pathTo=(k,near)=>{const [x,z]=spots[k],from=near?[[8.4,-3.9],[8.4,ROAD-.14]]:[[-10.2,ROAD-.14]],lane=z<-2?-3.5:z>2.6?3.55:ROAD-.14;return lane===ROAD-.14?[...from,[x,lane],[x,lane+Math.sign(z)*.5]]:[...from,[0,ROAD-.14],[0,lane],[x,lane]]};
 const along=(pts,t)=>{const l=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));let d=t*l.reduce((a,b)=>a+b),i=0;while(i<l.length-1&&d>l[i])d-=l[i++];const a=pts[i],b=pts[i+1],u=l[i]?Math.min(1,d/l[i]):0;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(-(b[1]-a[1]),b[0]-a[0])]};
 function deliver(day,run){
  let n=0;const near=run.stage===4;
  for(const p of Object.values(run.places)){const ends=[...p.down.map(d=>d[1]),...p.tries],last=Math.min(.9,p.wait*.6);for(const e of ends)if(day>e-last&&day<e&&n<vans.length){const [x,z,a]=along(pathTo(p.key,near),1-(e-day)/last),v=vans[n++];v.visible=true;v.position.set(x,0,z);v.rotation.y=a}}
  for(;n<vans.length;n++)vans[n].visible=false
 }
 // Rings on the ground: red where work has stopped, green around the chosen place.
 const ring=(c,r)=>{const m=put(new T.RingGeometry(r,r+.1,56).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.95,toneMapped:false}),0,.05,0);m.castShadow=m.receiveShadow=false;return m};
 const reds=Object.fromEntries(Object.keys(spots).map(k=>{const m=ring(0xff5a43,1.55);m.position.set(spots[k][0],.05,spots[k][1]);if(k==='farm')m.scale.setScalar(1.5);return [k,m]})),pick=ring(0x35dfc0,1.75);

 function world(w){
  const {run,snap,day}=w;act.hall.visible=run.stage===4;act.field.visible=run.stage!==4;
  for(const k in spots){const p=snap.each[k];if(p)act[k]?.(day,run,p,snap);reds[k].visible=!!p?.stopped;if(glow[k]&&p){glow[k].emissiveIntensity=p.stopped?0:1.5}}
  deliver(day,run)
 }
 // The camera rests on the whole valley, or leans in to one place.
 const eye={x:0,y:0,z:0,far:1},goal={x:0,y:0,z:0,far:1},v=new T.Vector3();let worlds=null,rects=[],key='';
 function aim(k,now){key=k;const s=spots[k];Object.assign(goal,s?{x:s[0]*.86,y:.35,z:s[1]*.8,far:.4}:{x:-.75,y:.4,z:.1,far:1});pick.visible=!!s;if(s){pick.position.set(s[0],.045,s[1]);pick.scale.setScalar(k==='farm'?1.62:1)}if(now||still)Object.assign(eye,goal)}
 aim('',true);
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;const r=Math.min(1.75,devicePixelRatio);
  if(canvas.width!==Math.floor(w*r)||canvas.height!==Math.floor(h*r)){rend.setPixelRatio(r);rend.setSize(w,h,false)}
  rects=w>h*1.15?[[0,0,w/2,h],[w/2,0,w/2,h]]:[[0,0,w,h/2],[0,h/2,w,h/2]];return true
 }
 function draw(next){
  worlds=next||worlds;if(!worlds||!size())return false;
  let moving=false;for(const k in eye){const d=goal[k]-eye[k];if(Math.abs(d)>.002){eye[k]+=d*.11;moving=true}else eye[k]=goal[k]}
  const [,,w,h]=rects[0],H=canvas.clientHeight,fit=Math.max(37,37*1.5/(w/h))*eye.far;
  camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(eye.x+fit*.18,eye.y+fit*.6,eye.z+fit*.78);camera.lookAt(eye.x,eye.y,eye.z);camera.updateMatrixWorld();
  worlds.forEach((o,i)=>{const [x,y,a,b]=rects[i];rend.setViewport(x,H-y-b,a,b);rend.setScissor(x,H-y-b,a,b);world(o);rend.render(scene,camera)});
  return moving
 }
 // Where a place's label belongs, in pixels, in picture 0 or 1.
 function spot(k,i){const [x,z,y]=spots[k],[l,t,w,h]=rects[i]||[0,0,0,0];v.set(x,y,z).project(camera);return [l+(v.x+1)/2*w,t+(1-v.y)/2*h,Math.abs(v.x)<.97&&Math.abs(v.y)<.95]}
 canvas.addEventListener('click',e=>{const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=null,near=70;for(const i of [0,1])for(const k in spots){if(k==='hall')continue;const [a,c]=spot(k,i),d=Math.hypot(a-x,c+14-y);if(d<near){near=d;best=k}}onPick(best||'')});
 return {draw,aim,spot,get key(){return key}}
}
