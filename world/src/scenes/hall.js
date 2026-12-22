import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {model} from '../engine/load.js';
import {surface,dress} from '../engine/surfaces.js';
import {makeHall,makeCrowd,oneMill,bays,fuse,fused,lit,hallSurface} from './hallset.js';
import {flow,step,start,asked,darkYear,money,passes,test} from '../sim/hall.js';

// Sell the part. We run the hall ourselves: a hundred new designs a week land at
// the door, and each one waits twice, for a first part and for a cell. The visitor
// hangs cells and first-part mills on the crane until the pile stops growing.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp,WEEK=30,CELLS=4,MILLS=3;
const spots={cell:bays.slice(0,CELLS).map(b=>V(b.x,0,b.z)),mill:[0,1,2].map(i=>V(-2+i*2.5,0,-9.8))},home={cell:V(9.6,0,bays[4].z),mill:V(2.2,0,2.6)},belt=.675;
// A cardboard packet in 50 triangles: a box with its edges taken off, tape and a label.
function packetShape(w=.42,h=.2,d=.32,c=.006){const pos=[],nor=[],col=[],mr=[],ix=[],q=(n,a,...p)=>{const k=pos.length/3;for(const v of p){pos.push(...v);nor.push(...n);col.push(...a[0]);mr.push(...a[1])}for(let i=2;i<p.length;i++)ix.push(k,k+i-1,k+i)},card=[[.36,.205,.095],[0,.86]],tape=[[.30,.19,.085],[0,.32]],label=[[.78,.77,.72],[0,.6]],H=[w/2,h/2,d/2],P=(s,ax)=>H.map((v,i)=>s[i]*(i===ax?v:v-c)).map((v,i)=>i===1?v+h/2:v);
 const face=(...p)=>{const a=p[0],b=p[1],e=p[2],n=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).cross(new T.Vector3().fromArray(e).sub(new T.Vector3().fromArray(a))).normalize(),m=p.reduce((s,v)=>s.add(new T.Vector3().fromArray(v)),new T.Vector3()).divideScalar(p.length).sub(new T.Vector3(0,h/2,0));if(n.dot(m)<0){p.reverse();n.negate()}q(n.toArray(),card,...p)};
 for(let a=0;a<3;a++){const b=(a+1)%3,e=(a+2)%3,S=(i,j,k)=>{const s=[0,0,0];s[a]=i;s[b]=j;s[e]=k;return s};for(const i of [1,-1]){face(P(S(i,1,1),a),P(S(i,-1,1),a),P(S(i,-1,-1),a),P(S(i,1,-1),a));for(const j of [1,-1])face(P(S(i,j,1),a),P(S(i,j,1),b),P(S(i,j,-1),b),P(S(i,j,-1),a))}}
 for(const x of [1,-1])for(const y of [1,-1])for(const z of [1,-1])face(P([x,y,z],0),P([x,y,z],1),P([x,y,z],2));
 const y=h+.0006,r=(x0,x1,z0,z1,m,yy=y)=>q([0,1,0],m,[x0,yy,z1],[x1,yy,z1],[x1,yy,z0],[x0,yy,z0]);r(-w/2+c,w/2-c,-.025,.025,tape);r(.03,.17,-.13,-.035,label,y+.0004);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('mr',new T.Float32BufferAttribute(mr,2));g.setIndex(ix);return g}
export async function make(ctx){
 const {small,still,sound:snd}=ctx,keys=ctx.store.keys||{},have={plan:!!keys.plan,alone:!!keys.alone},guess={plan:false,alone:false};
 // On a phone the spare machines wait in the aisle, where they can be seen and reached.
 if(small){home.cell.set(9.6,0,2.6);home.mill.set(.8,0,1.2)}else{home.cell.set(9.6,0,bays[4].z);home.mill.set(2.2,0,2.6)}
 const [H,P,crowd,mills]=await Promise.all([makeHall(ctx),model('hall-props.glb'),makeCrowd(CELLS+2),makeCrowd(MILLS+2,{only:oneMill})]),sc=H.scene;
 crowd.count(CELLS+2);mills.count(MILLS+2);sc.add(crowd.root,mills.root);const metal=fused(),part=n=>{const m=new T.Mesh(fuse(P.parts[n]),metal);m.castShadow=m.receiveShadow=true;return m};
 // Packets --------------------------------------------------------------------
 const MOST=420,FLY=150,pg=packetShape(),packM=fused({key:'pack',wear:.2,scale:5,tint:.2,vertexHead:'attribute vec2 look;varying vec2 vLook;',vertex:'vLook=look;',fragmentHead:'varying vec2 vLook;',
  // A late order turns yellow. A design we have cut before wears a green band.
  fragment:`{float card=step(.02,diffuseColor.r-diffuseColor.b)*step(diffuseColor.r,.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.56,.03)*(.75+.5*g2.r),vLook.x*card);float band=smoothstep(.052,.05,abs(vOwn.x+.08));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.36,.27),band*vLook.y);}`});
 const packs=n=>{const g=pg.clone(),look=new T.InstancedBufferAttribute(new Float32Array(n*2),2);look.setUsage(T.DynamicDrawUsage);g.setAttribute('look',look);const m=new T.InstancedMesh(g,packM,n);m.count=0;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;sc.add(m);return {m,look}},heap=packs(MOST),heap2=packs(MOST),fly=packs(FLY);
 const noise=i=>{const x=Math.sin(i*127.1+3.3)*43758.5453;return x-Math.floor(x)},M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),one=V(1,1,1),tmp=V(),up=V(0,1,0);
 // Three pallets by the door, filled layer by layer the way a tired person fills them.
 const slotAt=(i,x0,z0,nx,nz,o=V())=>{const per=nx*nz,l=Math.floor(i/per),k=i%per,j=noise(l*7+1)>.5?per-1-k:k;return o.set(x0+(j%nx)*.475+(noise(i)-.5)*.045+(l%2)*.03,l*.203+.001,z0+Math.floor(j/nx)*.375+(noise(i+50)-.5)*.045)};
 const doorSlot=(i,o)=>slotAt(i,-11.9,-11.5,9,9,o),cellSlot=(i,o)=>slotAt(i,5.2,-2.6,9,6,o),turnOf=i=>(noise(i+9)-.5)*.16+(noise(i+77)>.93?.35:0);
 const sit=(set,i,p,turn)=>{E.set(0,turn,0);M.compose(p,Q.setFromEuler(E),one);set.m.setMatrixAt(i,M)};for(let i=0;i<MOST;i++){sit(heap,i,doorSlot(i,tmp),turnOf(i));sit(heap2,i,cellSlot(i,tmp),turnOf(i+900))}
 // The line: rollers from the dock past the first-part mills, then along the bays.
 const feed=new T.InstancedMesh(fuse(P.parts.roller),metal,CELLS+MILLS),roll=new T.InstancedMesh(fuse(P.parts.roller),metal,28);{let n=0;const put=(x,z,t)=>{M.compose(tmp.set(x,0,z),Q.setFromAxisAngle(up,t),one);roll.setMatrixAt(n++,M)};for(let x=-7;x<=3;x+=2)put(x,-7,0);put(4.3,-6.1,Math.PI/2);put(4.3,-4.4,Math.PI/2);for(let x=5.6;x<44;x+=2)put(x,-3.35,0);roll.count=n;feed.castShadow=feed.receiveShadow=true;feed.frustumCulled=false;sc.add(feed);roll.castShadow=roll.receiveShadow=true;roll.frustumCulled=false;sc.add(roll)}
 // Things in the air or on the rollers, each following its own short path.
 const live=[];function send(path,secs,look,done){if(live.length>=FLY)return done?.();const L=[0];for(let i=1;i<path.length;i++)L.push(L[i-1]+path[i].distanceTo(path[i-1]));live.push({path,L,t:0,secs,look,done,turn:(Math.random()-.5)*.3})}
 function moveAll(dt){for(let i=live.length-1;i>=0;i--){const f=live[i];f.t+=dt/f.secs;if(f.t>=1){live.splice(i,1);f.done?.()}}
  live.forEach((f,i)=>{const s=f.t*f.L.at(-1);let k=1;while(k<f.L.length-1&&f.L[k]<s)k++;const a=f.path[k-1],b=f.path[k],u=(s-f.L[k-1])/(f.L[k]-f.L[k-1]||1);tmp.lerpVectors(a,b,u);if(Math.abs(a.y-b.y)>.05)tmp.y=Math.max(a.y,b.y)*0+T.MathUtils.lerp(a.y,b.y,u)+Math.sin(Math.PI*u)*.35;sit(fly,i,tmp,f.turn+(Math.abs(a.z-b.z)>1?1.57:0));fly.look.setXY(i,f.look[0],f.look[1])});fly.m.count=live.length;fly.m.instanceMatrix.needsUpdate=true;fly.look.needsUpdate=true}
 // Crane ---------------------------------------------------------------------
 const crane=new T.Group(),bridge=part('crane_bridge'),trolley=part('crane_trolley'),hook=part('crane_hook'),bar=part('spreader');crane.add(bridge,trolley,hook,bar);sc.add(crane);
 const ropeM=lit(surface('oxide')),rod=(r,n)=>{const m=new T.InstancedMesh(new T.CylinderGeometry(r,r,1,6).translate(0,.5,0),ropeM,n);m.castShadow=true;m.frustumCulled=false;sc.add(m);return m},ropes=rod(.012,4),slings=rod(.02,4),A=V(),B=V(),line=(m,i,a,b)=>{const d=B.subVectors(b,a),l=d.length()||1e-6;Q.setFromUnitVectors(up,d.multiplyScalar(1/l));M.compose(a,Q,tmp.set(1,l,1));m.setMatrixAt(i,M);m.instanceMatrix.needsUpdate=true};
 const C={at:home.cell.clone(),want:home.cell.clone(),lift:0,wantLift:0,v:V(),sway:V(),what:null,from:null,phase:'wait',next:null,speed:0};
 const eyes={cell:[[-3.5,-1.5,-6,-1],[3.5,-1.5,5.7,-1],[3.5,1.5,5.7,1],[-3.5,1.5,-6,1]],mill:[[-.85,.2],[.85,.2],[.85,-1.55],[-.85,-1.55]]};
 // What stands where. The last two slots of each crowd are the one waiting and the one on the hook.
 const floor={cell:Array(CELLS).fill(0),mill:Array(MILLS).fill(0)},drop={cell:Array(CELLS).fill(0),mill:Array(MILLS).fill(0)},stock={cell:1,mill:1},run=Array(CELLS).fill(0),arm=Array(CELLS+2).fill(0);floor.mill[0]=1;
 const crowds={cell:crowd,mill:mills},N={cell:CELLS,mill:MILLS};
 function stand(){let n=0;const lay=(x,z)=>{M.compose(tmp.set(x,0,z),Q.setFromAxisAngle(up,Math.PI/2),one);feed.setMatrixAt(n++,M)};for(let i=0;i<MILLS;i++)if(floor.mill[i])lay(spots.mill[i].x,-7.95);for(let i=0;i<CELLS;i++)if(floor.cell[i])lay(spots.cell[i].x-4.4,-4.35);feed.count=n;feed.instanceMatrix.needsUpdate=true;
  for(const k of ['cell','mill']){const G=crowds[k];for(let i=0;i<N[k];i++){const p=spots[k][i];G.put(i,p.x,p.z,0,floor[k][i]?0:-40);}
   const w=home[k];G.put(N[k],w.x+(1-stock[k])*22,w.z,turned[k],0);
   if(C.what===k)G.put(N[k]+1,C.at.x+C.sway.x,C.at.z+C.sway.z,C.from==='stock'?turned[k]*(1-turnK):0,C.lift);else G.put(N[k]+1,0,0,0,-40)}
 }
 let turnK=1;const turned={cell:Math.PI,mill:-.95};
 function moveCrane(dt){
  const far=Math.hypot(C.want.x-C.at.x,C.want.z-C.at.z),old=A.copy(C.at);const rate=C.phase==='hand'?9:C.phase==='home'?2.2:5;C.at.x=damp(C.at.x,C.want.x,rate,dt);C.at.z=damp(C.at.z,C.want.z,rate,dt);const vx=(C.at.x-old.x)/Math.max(dt,1e-3),vz=(C.at.z-old.z)/Math.max(dt,1e-3);
  // The load hangs on ropes: it lags, then swings back.
  const ax=(vx-C.v.x),az=(vz-C.v.z);C.v.set(vx,0,vz);C.sx=(C.sx||0)+(-C.sway.x*7-(C.sx||0)*1.6-ax*(still?0:1.2))*dt;C.sz=(C.sz||0)+(-C.sway.z*7-(C.sz||0)*1.6-az*(still?0:1.2))*dt;C.sway.x=clamp(C.sway.x+C.sx*dt,-.7,.7);C.sway.z=clamp(C.sway.z+C.sz*dt,-.7,.7);
  C.speed=Math.hypot(vx,vz);C.lift=C.phase==='down'?Math.max(0,C.lift-dt*(2.2+C.lift)):damp(C.lift,C.wantLift,6,dt);turnK=damp(turnK,C.what?1:turnK,3,dt);
  if(C.phase==='go'&&far<.12&&Math.abs(C.sway.x)+Math.abs(C.sway.z)<.35)C.phase='down';
  if(C.phase==='down'&&C.lift<=.002)land();
  const top=C.what==='mill'?4.1+C.lift:C.what==='cell'?5.6+C.lift:C.hung||6.2,hx=C.at.x+C.sway.x*.8,hz=C.at.z+C.sway.z*.8;C.hung=damp(C.hung||6.2,top,C.what?14:3,dt);bridge.position.x=C.at.x;trolley.position.set(C.at.x,0,-0+C.at.z);hook.position.set(hx,C.hung,hz);bar.visible=C.what==='cell';bar.position.copy(hook.position).y-=.1;
  for(let i=0;i<4;i++){A.set(C.at.x+(i<2?-.12:.12),9.2,C.at.z+(i%2?.1:-.1));line(ropes,i,B.clone().set(hx+(i<2?-.12:.12),C.hung+.85,hz+(i%2?.06:-.06)),A)}
  slings.visible=!!C.what;if(C.what){const g=eyes[C.what],lx=C.at.x+C.sway.x,lz=C.at.z+C.sway.z;for(let i=0;i<4;i++){const e=C.what==='mill'&&C.from==='stock'?((a,t)=>[a[0]*Math.cos(t)+a[1]*Math.sin(t),a[1]*Math.cos(t)-a[0]*Math.sin(t)])(g[i],turned.mill*(1-turnK)):g[i];if(C.what==='cell')line(slings,i,V(lx+e[2],C.lift+.3,lz+e[3]*.24),V(bar.position.x+e[0],bar.position.y-.86,bar.position.z+e[1]));else line(slings,i,V(lx+e[0],C.lift+2.44,lz+e[1]),V(hx,C.hung,hz))}}
 }
 const near=(k,p)=>{let b=-1,d=k==='cell'?9:small?5:4.2;spots[k].forEach((s,i)=>{if(floor[k][i])return;const q=Math.hypot((s.x-p.x)*(k==='cell'?.6:1),(s.z-p.z)*.8);if(q<d){d=q;b=i}});return b};
 function take(k,from){ // onto the hook: 'stock', or the number of a place
  if(C.what||from==='stock'&&stock[k]<.9||S.phase!=='run')return false;const p=from==='stock'?home[k]:spots[k][from];C.what=k;C.from=from;C.phase='hand';C.at.copy(p);C.want.copy(p);C.sway.set(0,0,0);C.lift=0;C.wantLift=1.5;turnK=from==='stock'?0:1;if(from==='stock')stock[k]=0;else{floor[k][from]=0;run[from]=0;changed()}
  snd.play('latch1',{gain:.5});snd.play('metal2',{gain:.22,delay:.08});return true}
 function release(i){C.next=i;C.phase='go';if(i>=0)C.want.copy(spots[C.what][i]);else C.want.set(C.what==='cell'?52:30,0,C.what==='cell'?1:2.6);if(still&&i>=0){C.at.copy(C.want);C.sway.set(0,0,0);C.lift=.2;C.phase='down'}}
 function land(){const k=C.what,i=C.next;if(i>=0){floor[k][i]=1;dust(spots[k][i],k==='cell'?6:1.2);snd.thud({gain:.6});snd.play('thump2',{gain:.5});snd.play('metal3',{gain:.2,delay:.05});shake=still?0:1}C.what=null;C.phase='home';C.wantLift=0;C.want.copy(home.cell);changed()}
 let shake=0;
 // Dust pushed out from under a heavy thing.
 const DN=90,dg=new T.BufferGeometry(),dp=new Float32Array(DN*3),dv=[],da=new Float32Array(DN);dg.setAttribute('position',new T.BufferAttribute(dp,3));dg.setAttribute('a',new T.BufferAttribute(da,1));const dm=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:innerHeight}},vertexShader:'attribute float a;varying float v;uniform float h;void main(){v=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=h*(1.5-a)*.55/-p.z;}',fragmentShader:'varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.58,.52),max(0.,1.-d*d)*v*.085);}'}));dm.frustumCulled=false;sc.add(dm);for(let i=0;i<DN;i++)dv.push(V());
 function dust(p,w){for(let i=0;i<DN;i++){const s=i/DN*8,x=((s*2)%2-1)*w,side=s%4<2?1:-1;dp.set([p.x+x,.12,p.z+side*(w>3?2.3:1.1)*(noise(i)*.2+.9)-(w>3?.6:.9)],i*3);dv[i].set((noise(i+3)-.5)*1.4,.25+noise(i+5)*.4,side*(.6+noise(i+6)*1.4));da[i]=1}}
 function dustOn(dt){let any=0;for(let i=0;i<DN;i++)if(da[i]>0){any=1;da[i]=Math.max(0,da[i]-dt*.8);const v=dv[i],k=Math.exp(-dt*2.4);v.multiplyScalar(k);dp[i*3]+=v.x*dt;dp[i*3+1]+=v.y*dt;dp[i*3+2]+=v.z*dt}dm.visible=!!any;dg.attributes.position.needsUpdate=dg.attributes.a.needsUpdate=true}
 // Places painted on the floor that light up while something hangs above.
 const glowU={at:{value:V()},on:{value:0},kind:{value:0},free:{value:new T.Vector4()}},glowM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:glowU,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec2 v;varying vec3 w;uniform vec3 at;uniform float on;void main(){vec2 s=1./fwidth(v),e=min(v,1.-v)*s;float px=min(e.x,e.y);vec2 m=min(v,1.-v)/vec2(length(dFdx(v))/length(dFdx(w))+1e-6,length(dFdy(v))/length(dFdy(w))+1e-6);float d=min(m.x,m.y);float line=smoothstep(.0,.03,d)*(1.-smoothstep(.12,.16,d)),fill=.06+.05*exp(-length(w.xz-at.xz)*.25);gl_FragColor=vec4(vec3(1.,.55,.16)*(line*1.4+fill)*on,1.);}'});
 const pads={cell:[],mill:[]};for(const k of ['cell','mill'])spots[k].forEach((p,i)=>{const m=new T.Mesh(new T.PlaneGeometry(k==='cell'?14.2:2.3,k==='cell'?6.3:3.4).rotateX(-Math.PI/2),glowM);m.position.set(p.x+(k==='cell'?-.4:0),.012,p.z-(k==='cell'?.75:.62));m.visible=false;sc.add(m);pads[k].push(m)});
 // The board on the wall ------------------------------------------------------
 const board=part('board');board.position.set(.4,5.0,-12.9);board.scale.setScalar(1.55);sc.add(board);const bc=document.createElement('canvas');bc.width=1536;bc.height=672;const bq=bc.getContext('2d'),bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;bt.anisotropy=8;
 const face=new T.Mesh(new T.PlaneGeometry(4.6,2.012),new T.MeshBasicMaterial({map:bt,toneMapped:false}));face.position.copy(board.position).add(V(0,0,-.0));face.scale.setScalar(1.55);if(small){for(const m of [board,face]){m.position.set(6,7.1,-3.9);m.rotation.y=-Math.PI/2;m.scale.setScalar(1.45)}for(const z of [-6.4,-1.4])sc.add(Object.assign(new T.Mesh(new T.CylinderGeometry(.012,.012,2.6,6).translate(6.03,9.7,z),hallSurface('charcoal'))))}face.material.color.setScalar(1.25);sc.add(face);let bWas='',flip={};
 function drawBoard(now){const f=S.f,ink='#f3eee2',rows=[['New a week',String(asked),ink],['First part passed',String(Math.round(f.passed)),ink],['Sent out',String(Math.round(f.made)),ink],['Waiting now',String(Math.round(S.s.door+S.s.buffer)),f.grows>.5?'#ffb338':ink],['A year, estimate',S.opened?money(f.profit):'...',f.profit<0?'#ff8a5c':'#7be0b9']],key=JSON.stringify(rows);if(key===bWas)return;bWas=key;
  bq.fillStyle='#0d0f10';bq.fillRect(0,0,1536,672);rows.forEach(([a,b,c],i)=>{const y=i*128+70;bq.font='600 72px Manrope,Arial';bq.textAlign='left';bq.textBaseline='middle';bq.fillStyle='#b9b6ac';bq.fillText(a,48,y);
   const cs=[...b],w=70;cs.forEach((ch,j)=>{const x=1488-(cs.length-j)*w;bq.fillStyle='#1c1f21';bq.beginPath();bq.roundRect(x+3,y-52,w-6,104,8);bq.fill();bq.fillStyle='#25292b';bq.beginPath();bq.roundRect(x+3,y-52,w-6,51,8);bq.fill();bq.fillStyle=c;bq.font='700 88px Manrope,Arial';bq.textAlign='center';bq.fillText(ch,x+w/2,y+5);bq.fillStyle='#0d0f10';bq.fillRect(x+3,y-1.5,w-6,3)})});bt.needsUpdate=true;if(now)snd.tick({gain:.08})}
 // A tag on the fence of a cell that earns nothing.
 const tagC=document.createElement('canvas');tagC.width=768;tagC.height=384;{const q=tagC.getContext('2d');q.fillStyle='#e9e4d6';q.fillRect(0,0,768,384);q.fillStyle='#b3261a';q.fillRect(0,0,768,22);q.fillStyle='#16181a';q.textAlign='center';q.font='600 62px Manrope,Arial';q.fillText('No work for this cell',384,128);q.font='800 128px Manrope,Arial';q.fillText('$'+Math.round(darkYear/1000)+',000',384,258);q.font='600 56px Manrope,Arial';q.fillText('a year all the same',384,336)}
 const tagT=new T.CanvasTexture(tagC);tagT.colorSpace=T.SRGBColorSpace;tagT.anisotropy=8;const tags=spots.cell.map(p=>{const m=new T.Mesh(new T.PlaneGeometry(2.6,1.3),new T.MeshBasicMaterial({map:tagT,toneMapped:false}));m.material.color.setScalar(.8);m.position.set(p.x-1.6,1.32,p.z+2.42);m.scale.setScalar(0);sc.add(m);return m});
 // The lock ---------------------------------------------------------------------
 const LOCK=V(-12.4,1.46,5.7),lock=new T.Group(),plate=part('lock');lock.position.copy(LOCK);lock.rotation.y=-.86;lock.add(plate);const post=new T.Mesh(new T.BoxGeometry(.09,1.62,.05),hallSurface('charcoal'));post.position.set(0,-.72,-.056);lock.add(post);sc.add(lock);
 const words=(t,x,y,w=.13)=>{const c=document.createElement('canvas');c.width=512;c.height=96;const q=c.getContext('2d');q.fillStyle='#15181a';q.textAlign='center';q.font='700 60px Manrope,Arial';q.fillText(t,256,68);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(w,w*96/512),lit(new T.MeshStandardMaterial({map:tx,transparent:true,roughness:.5})));m.material.onBeforeCompile=()=>{};m.position.set(x,y,.0034);lock.add(m);return m};
 const slot=['plan','alone'].map((k,i)=>{const x=i?.075:-.075,g=new T.Group();g.position.set(x,0,.0032);const barrel=part('barrel'),brass=fuse(P.parts.key),key=new T.Mesh(brass,metal);key.castShadow=true;const plain=brass.clone(),c=plain.attributes.color;for(let j=0;j<c.count;j++)c.setXYZ(j,.62,.64,.66);const key2=new T.Mesh(plain,metal);g.add(barrel,key,key2);lock.add(g);key.visible=key2.visible=false;const t=document.createElement('i');words(i?'A night alone':'A right plan',x,-.056,.125);
  const lamp=new T.Mesh(new T.SphereGeometry(.0046,20,12),new T.MeshBasicMaterial({color:0x221a10,toneMapped:false}));lamp.position.set(x,.048,.002);lock.add(lamp);return {k,g,barrel,key,key2,lamp,maybe:(()=>{const m=words('supposed',x,.075,.075);m.visible=false;return m})(),at:0,turn:0,box:new T.Box3().setFromCenterAndSize(V(x,0,.03),V(.11,.15,.12))}});
 const lockLamp=new T.PointLight(0xffc890,0,3.2,2);lockLamp.position.set(.30,.42,.36);lock.add(lockLamp);
 H.reflects(crowd.root,mills.root,heap.m,heap2.m,fly.m,roll,feed);H.sun.shadow.autoUpdate=false;let sunT=0;
 // Shots ----------------------------------------------------------------------
 const out=V(-Math.sin(.86),0,Math.cos(.86)),side=V(Math.cos(.86),0,Math.sin(.86)),from=(d,s,u)=>LOCK.clone().addScaledVector(out,d).addScaledVector(side,s).add(V(0,u,0)).toArray(),onLock=(s,u)=>LOCK.clone().addScaledVector(side,s).add(V(0,u,0)).toArray();
 const shots={
  lock:shotOf(from(.40,-.36,.10),onLock(small?0:.055,small?-.03:-.012),32,{tall:.5,near:.02,far:200,focus:()=>ctx.eye.cam.position.distanceTo(LOCK)}),
  wide:small?shotOf([-19.2,9.8,-2.4],[8,-.6,-3.9],66,{tall:0,far:140,near:.2,focus:()=>24}):shotOf([-16.9,6.1,9.0],[2.3,1.1,-4.2],47,{far:140,near:.2}),
  firsts:small?shotOf([-6.5,3.1,-1.2],[0,1.1,-9.4],50,{tall:0,far:120,near:.1}):shotOf([-6.6,2.5,-3.4],[.6,1.35,-9.8],38,{far:120,near:.1}),
  dark:small?shotOf([13,4.2,5.2],[22,1.3,-6.6],50,{tall:0,far:120,near:.1}):shotOf([14.6,2.5,.6],[23,1.5,-6.0],40,{far:120,near:.1}),
  late:small?shotOf([-15.6,2.7,-5.2],[-10.4,.7,-10.2],50,{tall:0,near:.1,far:90}):shotOf([-15.4,2.1,-6.2],[-9.9,.85,-10.4],36,{near:.1,far:90}),
  cell:shotOf([3.6,2.1,-1.8],[11.6,1.35,-8.4],38,{tall:.2,near:.1,far:90}),
  shelf:shotOf([-13.9,1.75,-12.35],[-16.2,1.22,-13.45],42,{tall:.2,near:.05,far:60}),
  bench:shotOf([-6.4,1.75,-6.6],[-4.5,1.02,-8.8],36,{tall:.3,near:.05,far:80})};
 // The story --------------------------------------------------------------------
 const S={phase:'lock',t:0,s:start(0),f:null,o:{},opened:false,calm:0,placed:0,beat:-1,beatT:0,warn:{},fail:''};const open=k=>have[k]||guess[k];
 function changed(){const o=S.o={cells:floor.cell.reduce((a,b)=>a+b,0),provers:floor.mill.reduce((a,b)=>a+b,0),repeats:S.repeats||0,plan:open('plan'),alone:open('alone')};S.f=flow({...o,provers:o.provers});if(!o.provers){S.f.passed=0;S.f.ready=asked*o.repeats;S.f.made=Math.min(S.f.ready,o.cells*68);S.f.grows=asked-S.f.made;S.f.limit='first'}
  let k=0;for(let i=0;i<CELLS;i++)run[i]=floor.cell[i]?S.f.busy[k++]||0:0;S.calm=0;if(S.phase!=='lock')lights();talk()}
 function lights(){H.want.A=S.phase==='lock'&&S.t<.2?0:open('plan')?.8:0;const on=open('alone');for(let i=0;i<8;i++)H.want.bay[i]=!on?0:i<4&&floor.cell[i]?(run[i]>.05?1:.28):i===4?.6:.12;H.want.day=.36}
 function talk(){if(S.phase!=='run')return;const {cells:c,provers:p}=S.o,f=S.f,dark=f.dark;
  if(!open('plan')&&!S.warn.p){S.warn.p=1;ctx.say('No light over first parts yet. The right plan is still unproven.','One person plans and watches: about 13 first parts a week, we assume.');return}
  if(!c&&!p)return ctx.say('Nothing runs yet. The packets keep coming.','Drag a cell or a first-part mill into place');
  if(!c)return ctx.say('A hundred new designs a week. How many cells?','Drag a cell from the right into a bay');
  if(f.grows<.5){if(dark)return ctx.say(`Nothing waits, but ${dark===1?'one cell stands':dark+' cells stand'} dark. Each costs $${Math.round(darkYear/1000)},000 a year.`,'Lift out what you do not need');return}
  if(f.limit==='cells')return ctx.say('First parts pass now. The packets pile up before the cells instead.','Drag in another cell');
  if(c===1)return ctx.say('The cell keeps up with all it gets. Still they pile up.',`${Math.round(f.passed)} first parts pass a week. ${asked} designs arrive.`);
  if(p===1&&dark)return ctx.say(`${dark===1?'The second cell stands':'Extra cells stand'} dark. ${dark===1?'It':'Each'} still costs $${Math.round(darkYear/1000)},000 a year.`,'So what is the packet pile waiting for?');
  ctx.say('More first-part mills, but the pile still grows.',`${Math.round(f.made)} go out. ${asked} come in.`)}
 const beats=[
  ['firsts','This design came back. Its first part is already proven.','It skips the slow step and goes straight to a cell.',5.6],
  ['late','We own the building, the machines and every late part.','That is what this choice asks of us.',5.4],
  ['cell','And we see every cut. What it teaches stays here.','That is why it could pay.',5.4],
  ['wide','First customers: hardware teams who need one to fifty parts this week.','In the end: aircraft and space companies, who buy proof.',6.6],
  ['shelf',`The first test: ${test.orders} orders, ${test.pass} out on the promised day.`,'Not run yet. The shelf is empty.',6]];
 function beat(i){S.beat=i;S.beatT=0;const b=beats[i];if(!b)return;ctx.eye.go(shots[b[0]],still?0:2.8);ctx.say(b[1],b[2]);if(b[0]==='shelf'){lockLamp.position.copy(lock.worldToLocal(V(-15.1,2.5,-12.2)));lockLamp.distance=6;S.shelf=1}if(i===0){S.repeats=.5;S.keep=1;changed0()}if(i===beats.length-1)ctx.done()}
 const changed0=()=>{S.o.repeats=.5;S.f=flow({...S.o})};
 function win(){S.phase='won';S.t=0;ctx.say('The pile has stopped growing.',`${S.o.cells} cells, ${S.o.provers} first-part mills: about ${money(S.f.profit)} a year, before sales, design and scrap.`);ctx.stamp('100 new designs a week, none left waiting');snd.play('snap1',{gain:.4});S.stacked=S.s.door+S.s.buffer}
 function toRun(){S.phase='run';S.t=0;ctx.eye.go(shots.wide,still?0:4.2);changed();lights()}
 function suppose(k){if(open(k)||S.phase!=='lock')return;guess[k]=true;const s=slot.find(q=>q.k===k);s.want=1;s.t0=S.t}
 // Hands ------------------------------------------------------------------------
 const bx=new T.Box3(),hp=V(),plane=new T.Plane(up,0),size={cell:[V(-7.4,0,-3.7),V(6.6,3,2.4)],mill:[V(-1.05,0,-1.95),V(1.05,2.9,.9)]};
 function under(p){let best=null,far=1e9;const test=(k,from,at,flip)=>{const [a,b]=size[k];bx.min.copy(a);bx.max.copy(b);if(flip){bx.min.set(-b.x,a.y,-b.z);bx.max.set(-a.x,b.y,-a.z)}bx.translate(at);if(p.ray.ray.intersectBox(bx,hp)){const d=hp.distanceTo(p.ray.ray.origin);if(d<far){far=d;best={k,from}}}};
  for(const k of ['mill','cell']){spots[k].forEach((s,i)=>floor[k][i]&&test(k,i,s));if(stock[k]>.9)test(k,'stock',home[k],k==='cell')}return best}
 const onFloor=p=>p.ray.ray.intersectPlane(plane,hp)?hp:null,lockAt=p=>{const r=p.ray.ray.clone().applyMatrix4(new T.Matrix4().copy(lock.matrixWorld).invert());return slot.find(s=>r.intersectsBox(s.box))};
 function putDown(k,n){if(S.phase!=='run')return;const i=near(k,spots[k].find((_,j)=>!floor[k][j])||V(99,0,99));if(i<0||!take(k,'stock'))return;C.wantLift=1.5;S.auto={i,t:0}}
 function lift(k){if(S.phase!=='run'||C.what)return;const i=floor[k].lastIndexOf(1);if(i>=0&&take(k,i))S.auto={i:-1,t:0}}
 const back={how:'People send a design, we send the part. Every new design waits twice: for a first part that a person watches, then for a cell. A repeat waits once.',
  hard:'We rent the building and own every late part. A second first-part mill and its two people cost about $182,000 a year (our assumption). An idle cell costs about $375,000.',
  worth:'The learning stays with us: which cuts fail, on which metal. First buyers need one to fifty parts this week. Later, aircraft and space companies pay for proof. No customers yet.',links:[]};
 let hum=null,air=null,gear=null;
 return {scene:sc,shots,start:'lock',limits:{x:.4,y:.2,zoom:.25},back,H,S,C,floor,take,release,suppose,beat,putDown,
  look:()=>S.phase==='lock'?{exposure:1.02,bloom:.06,aperture:.02,maxBlur:.016,vignette:.4,contrast:1.08}:{exposure:1.02,bloom:.06,aperture:small?.004:.007,maxBlur:.0035,vignette:.42,contrast:1.16,saturation:1.07,shadows:[.95,1,1.05],lights:[1.03,1,.96]},
  hero:()=>S.phase==='lock'?LOCK:V(0,1.4,-9),
  controls:[
   {id:'plan',label:'Suppose the plan is proven',run:()=>suppose('plan')},{id:'alone',label:'Suppose the night alone is proven',run:()=>suppose('alone')},{id:'in',label:'Look round the hall',run:()=>S.phase==='lock'&&toRun()},
   {id:'cell',label:'Set down a cell',run:()=>putDown('cell')},{id:'mill',label:'Set down a first-part mill',run:()=>putDown('mill')},{id:'uncell',label:'Lift out a cell',run:()=>lift('cell')},{id:'unmill',label:'Lift out a first-part mill',run:()=>lift('mill')}],
  enter(){H.enter();H.U.wallDim.value=1;S.t=0;for(const k in have)if(have[k]){const s=slot.find(q=>q.k===k);s.want=1;s.t0=k==='plan'?.7:1.7}H.want.A=0;H.want.bay.fill(0);H.want.day=.3;changed();H.snap();H.sun.shadow.needsUpdate=true;stand();
   const n=+have.plan+have.alone;ctx.say(n===2?'Both proofs are in. The hall opens.':n?'One proof is in. The other lock is still empty.':'Two proofs open this hall. We have neither yet.',n===2?'':'Press an empty lock to suppose its proof');
   air=snd.hiss({gain:.02,freq:220,q:.4});hum=snd.loop('plantL',{gain:.0});gear=snd.loop('rail',{gain:0})},
  grab(p){if(S.phase==='lock'){const s=lockAt(p);if(s){suppose(s.k);return {}}return null}
   if(S.phase!=='run')return null;const h=under(p);if(!h||!take(h.k,h.from))return null;S.touched=1;const s=onFloor(p),off=s?V(C.at.x-s.x,0,C.at.z-s.z):V();
   return {move(q){const f=onFloor(q);if(!f||C.phase!=='hand')return;C.want.set(clamp(f.x+off.x,-14,50),0,clamp(f.z+off.z,-10.4,8))},up(q){if(C.phase!=='hand')return;const i=near(C.what,C.want);if(i>=0)release(i);else if(h.from==='stock'){C.want.copy(home[C.what]);C.phase='go';C.next=-2}else release(-1)}}},
  hover(p){return S.phase==='lock'?(lockAt(p)?'pointer':'grab'):S.phase==='run'&&under(p)?'grab':''},
  press(p){if(S.phase==='won'||S.phase==='tale'){if(S.beat<beats.length-1)beat(S.beat+1)}},
  key(e){if(e.key==='Enter'){if(S.phase==='lock'){const s=slot.find(q=>!open(q.k));s?suppose(s.k):toRun();return true}if(S.phase!=='run'&&S.beat<beats.length-1){beat(S.beat+1);return true}}return false},
  update(dt,time){
   S.t+=dt;
   // Keys slide in, turn, and a bank of lamps comes on for each.
   if(S.phase==='lock'){const idle=ctx.idle();
    for(const s of slot){if(s.want&&S.t>s.t0){const u=S.t-s.t0;if(!s.on){s.on=1;snd.play('latch2',{gain:.5})}s.at=still?1:clamp(u/.45,0,1);s.turn=still?1:clamp((u-.6)/.35,0,1);if(s.turn>=1&&!s.done){s.done=1;snd.play('lock1',{gain:.8});snd.thud({gain:.5,delay:.12});s.k==='plan'?H.want.A=.8:H.want.bay.fill(.7);H.want.day=.36;s.maybe.visible=!have[s.k];s.lamp.material.color.setRGB(...(have[s.k]?[2.4,1.4,.4]:[1,1.05,1.1]))}}
     const own=have[s.k];s.key.visible=!!s.want&&own&&S.t>s.t0;s.key2.visible=!!s.want&&!own&&S.t>s.t0;const e=1-(1-s.at)**3,z=(1-e)*.05-.003,r=-(s.turn*s.turn*(3-2*s.turn))*Math.PI/2;s.key.position.z=s.key2.position.z=z;s.key.rotation.z=s.key2.rotation.z=s.barrel.rotation.z=r}
    lockLamp.intensity=damp(lockLamp.intensity,1.9,3,dt);
    if(slot.every(s=>s.done)&&S.t>Math.max(...slot.map(s=>s.t0))+2.1)toRun();else if(slot.some(s=>!s.want)&&idle>14&&S.t>14){const s=slot.find(q=>!q.want);if(!slot.some(q=>q.want&&!q.done))suppose(s.k)}
    else if(idle>8&&S.t>8&&!S.warn.l&&slot.some(s=>!s.want)){S.warn.l=1;ctx.hint('Press an empty lock to suppose its proof')}}
   else lockLamp.intensity=damp(lockLamp.intensity,S.shelf?9:0,2.5,dt);
   // A week passes every half minute.
   if(S.phase!=='lock'){const was={...S.s},o={...S.o,provers:Math.max(1e-6,S.o.provers)};let h=dt*168/WEEK;while(h>0){step(S.s,Math.min(h,.5),o);h-=.5}
    const D=k=>Math.floor(S.s[k])-Math.floor(was[k]),busyM=floor.mill.map((b,i)=>b?i:-1).filter(i=>i>=0),busyC=run.map((r,i)=>r>.02?i:-1).filter(i=>i>=0),rep=S.o.repeats>0;
    for(let i=0;i<Math.min(4,D('came'));i++){const n=Math.min(MOST-1,Math.floor(S.s.door)+i),g=rep&&Math.random()<S.o.repeats;
     if(g)send([V(-10.4,.03,-14.1),V(-10,.06,-12.1),V(-7.8,belt,-7),V(4.3,belt,-7),V(4.3,belt,-3.4)],4.6,[0,1]);
     else send([V(-10.4+(Math.random()-.5)*2.6,.03,-14.1),V(-10.4+(Math.random()-.5)*1.6,.06,-12.1),doorSlot(n,V())],.9,[0,0])} // they slide in over the plate, then hop onto the pile
    for(let i=0;i<Math.min(3,D('passed'));i++)if(busyM.length){const m=busyM[(S.turnM=(S.turnM||0)+1)%busyM.length],x=spots.mill[m].x,n=Math.max(0,Math.min(MOST-1,Math.floor(S.s.door)));
     send([doorSlot(n,V()).add(V(0,.05,0)),V(-7.8,belt,-7),V(x,belt,-7),V(x,belt,-8.75)],3.4,[0,0]);send([V(x+.12,belt,-8.75),V(x+.12,belt,-7),V(4.3,belt,-7),V(4.3,belt,-3.4)],3.2,[0,0])}
    for(let i=0;i<Math.min(3,D('made'));i++)if(busyC.length){const c=busyC[(S.turnC=(S.turnC||0)+1)%busyC.length],b=spots.cell[c];send([V(4.3,belt,-3.4),V(b.x-4.4,belt,-3.4),V(b.x-4.4,belt,-5.2)],1.2+(b.x-4)/9,[0,0]);send([V(b.x-4.2,belt,-5.2),V(b.x-4.2,belt,-3.4),V(43,belt,-3.4)],(43-b.x)/6,[0,.0])}
    const nd=Math.min(MOST,Math.floor(S.s.door)),nb=Math.min(MOST,Math.floor(S.s.buffer));heap.m.count=nd;heap2.m.count=nb;
    // How long the lowest packets have lain there, in weeks.
    const age=S.s.t/168;for(const [q,n,a] of [[heap,nd,S.born||=new Float32Array(MOST).fill(-1)],[heap2,nb,S.born2||=new Float32Array(MOST).fill(-1)]]){for(let i=0;i<MOST;i++){if(i<n){if(a[i]<0)a[i]=age}else a[i]=-1;q.look.array[i*2]=i<n?clamp((age-a[i]-.75)*1.5,0,1):0}q.look.needsUpdate=true}
   }
   moveAll(dt);moveCrane(dt);for(const k of ['cell','mill'])if(!C.what||C.what!==k||C.phase!=='hand')stock[k]=C.what===k?stock[k]:Math.min(1,stock[k]+dt*.9);
   if(S.auto){S.auto.t+=dt;if(S.auto.t>.55){const a=S.auto;S.auto=null;release(a.i)}}
   // Arms run up and down their rails. A dark cell stands still.
   for(let i=0;i<CELLS+2;i++){const r=i<CELLS?run[i]:0;arm[i]+=dt*(r>.02?.55+.5*r:0);const u=arm[i]+i*2.3,w=Math.sin(u*.9)+.45*Math.sin(u*2.17+1);crowd.run(i,r>.02&&open('alone')?.25+.75*r:0,still?-.3-i*.6:clamp(-2-w*2.9,-6,1.8))}
   for(let i=0;i<MILLS+2;i++)mills.run(i,i<MILLS&&floor.mill[i]?1:0,0);stand();
   tags.forEach((m,i)=>{const on=floor.cell[i]&&run[i]<.05&&S.o.cells>0&&S.phase!=='lock'?1:0;m.scale.setScalar(damp(m.scale.x,on,7,dt));m.visible=m.scale.x>.02});
   glowU.at.value.copy(C.at);glowU.on.value=damp(glowU.on.value,C.what&&C.phase!=='home'?1:0,7,dt);for(const k of ['cell','mill'])pads[k].forEach((m,i)=>m.visible=glowU.on.value>.02&&(C.what?C.what===k:false)&&!floor[k][i]);
   dustOn(dt);S.boardT=(S.boardT||0)-dt;if(S.boardT<0){S.boardT=.5;S.opened=S.phase!=='lock';drawBoard(S.phase!=='lock')}
   if(shake>0){shake=Math.max(0,shake-dt*3);ctx.eye.now.at.y+=Math.sin(time*70)*shake*shake*.02}
   // The first cell that stands idle gets a short visit, so its price is seen on it.
   if(S.phase==='run'&&!S.warn.d&&!C.what&&S.o.cells&&S.f.dark){const i=run.findIndex((r,j)=>floor.cell[j]&&r<.05);S.darkT=(S.darkT||0)+dt;if(i>=0&&S.darkT>1.4){S.warn.d=1;const x=spots.cell[i].x,q=shots.dark;q.eye.x=x-(small?13:12.4);q.at.x=x-(small?4:3.6);ctx.eye.go(q,still?0:2.4);S.away=6.4}}else S.darkT=0;
   if(S.away>0&&((S.away-=dt)<=0||C.what)){S.away=0;if(S.phase==='run')ctx.eye.go(shots.wide,still?0:2.2)}
   // Has the pile stopped? Wait half a week to be sure.
   if(S.phase==='run'){const idle=ctx.idle();if(S.f.grows<.5&&S.o.cells&&!S.f.dark&&!C.what){S.calm+=dt;if(S.calm>2.4)win()}
    else if(!C.what&&idle>14&&S.t>9){S.t=5;const f=S.f;if(!S.o.cells||f.limit==='cells')putDown('cell');else if(f.dark&&(S.o.provers>=2||S.o.cells>2))lift('cell');else if(f.limit==='first'&&S.o.provers<2)putDown('mill');else if(!f.dark&&S.o.cells<2)putDown('cell')}
    else if(idle>8&&!S.nudge&&S.t>6&&!C.what){S.nudge=1;const f=S.f;if(S.o.cells>=1&&S.o.provers<2&&f.limit==='first')ctx.say('Each waits for a first part. Someone watches that for an hour.','Drag in the second first-part mill, front right')}
    else if(idle<2)S.nudge=0}
   if(S.phase==='won'&&S.t>5.2){S.phase='tale';beat(0)}
   if(S.phase==='tale'){S.beatT+=dt;if(S.beat<beats.length-1&&S.beatT>beats[S.beat][3]+2.2)beat(S.beat+1)}
   gear?.set({gain:clamp(C.speed*.05,0,.22),rate:.7+C.speed*.03});hum?.set({gain:.05*(run.filter(r=>r>.02).length+.4*S.o.provers)/2*(S.phase==='lock'?0:1)});
   if(sunT--<0){sunT=5;H.sun.shadow.needsUpdate=true}H.update(dt,ctx.eye.cam)},
  exit(){hum?.set({gain:0});gear?.set({gain:0});air?.set({gain:0})},dispose(){H.dispose()}}
}
