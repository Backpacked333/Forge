// A small bench for one part. The cutter always comes from above, so the part
// moves instead: it tilts for its sides and turns over for its underside. It
// draws only when something changes, and has nothing to do with the factory.
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {environment} from './hall.js';

export const tint={top:'#35dfc0',side:'#7fb4ff',under:'#ffc46b',blocked:'#ff7a5c',found:'#ff5cc8'};
// The same colors, deeper, because the light on the bench washes them out.
const lit={top:0x0fae92,side:0x3f7fe0,under:0xe0942a,blocked:0xe23c1c};
const groups=[,'top','under','side','blocked'],bare=new T.Color(0x7f8a90);
const ease=t=>t<.5?4*t**3:1-(2-2*t)**3/2;

// The bench itself: light, floor, camera and the cutter. `tick` runs before each
// picture while something moves, and says whether to go on.
export function makeStage(canvas){
 const rend=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 rend.toneMapping=T.ACESFilmicToneMapping;rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,80),orbit=new OrbitControls(camera,canvas);
 scene.environment=environment(rend);scene.environmentIntensity=.62;
 const sun=new T.DirectionalLight(0xffffff,1.35);sun.position.set(3.5,7,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;sun.shadow.normalBias=.03;
 Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:16});scene.add(sun);
 const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.42}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 orbit.enablePan=false;orbit.enableZoom=false;orbit.minPolarAngle=.15;orbit.maxPolarAngle=1.5;
 const steel=new T.MeshStandardMaterial({color:0x59646a,metalness:.85,roughness:.38}),carbide=new T.MeshStandardMaterial({color:0xd6dcdf,metalness:1,roughness:.2});
 const tool=new T.Group();scene.add(tool);
 tool.add(new T.Mesh(new T.CylinderGeometry(.075,.075,.62,32),carbide),new T.Mesh(new T.CylinderGeometry(.2,.13,.42,40),steel));tool.children[0].position.y=.31;tool.children[1].position.y=.8;
 let queued=0;const stage={scene,camera,orbit,rend,tool,steel,tick:null,after:null,size:[1,1,1],draw,fit,look};
 function draw(){queued||=requestAnimationFrame(now=>{queued=0;const more=stage.tick?.(now);rend.render(scene,camera);stage.after?.();if(more)draw()})}
 orbit.addEventListener('change',draw);
 function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  rend.setPixelRatio(Math.min(2,devicePixelRatio));rend.setSize(w,h,false);camera.aspect=w/h;
  const r=Math.hypot(...stage.size)/2*1.12+.12,half=Math.atan(Math.tan(T.MathUtils.degToRad(15))*Math.min(1,camera.aspect));
  const away=camera.position.clone().sub(orbit.target);if(!away.lengthSq())away.set(.62,.6,1);
  camera.position.copy(orbit.target).add(away.setLength(r/Math.sin(half)));camera.updateProjectionMatrix();draw()
 }
 function look(x,y,z){camera.position.copy(orbit.target).add(new T.Vector3(x,y,z));fit();orbit.update()}
 new ResizeObserver(fit).observe(canvas);
 return stage
}

export function makeView(canvas,still){
 const stage=makeStage(canvas),{scene,orbit,tool,steel,draw}=stage,turn=new T.Group(),jaws=new T.Group();scene.add(turn,jaws);
 let part=null,block=null,marks=null,frame=null,colors=null,faces=null,step='hold',spin=null,lean=new T.Vector3(0,1,0);

 stage.tick=now=>{if(spin)advance(now);return !!spin};
 function clear(g){for(const o of [...g.children]){g.remove(o);o.geometry.dispose()}}
 // Rest the part on the bench, whichever way it is turned.
 function settle(){
  turn.position.y=0;turn.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(step==='hold'&&block?block:part,true),rest=step==='hold'?.34:.02;
  turn.position.y=rest-box.min.y;tool.position.set(0,box.max.y-box.min.y+rest+.12,0);
  orbit.target.set(0,(box.max.y-box.min.y)/2+rest,0)
 }
 function pose(k){
  if(k==='under')return new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI);
  if(k==='side')return new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(lean,new T.Vector3(0,1,0)),lean.y>.3?1:.62);
  return new T.Quaternion()
 }
 function advance(now){
  spin.at??=now;const p=Math.min(1,(now-spin.at)/760);
  turn.quaternion.slerpQuaternions(spin.from,spin.to,ease(p));settle();orbit.update();
  if(p===1){spin=null;tool.visible=!!tint[step]}
 }
 function paint(){
  if(!faces)return;
  const pick=Object.fromEntries(Object.entries(lit).map(([k,c])=>[k,new T.Color(c)]));
  for(let f=0;f<faces.length;f++){
   const g=groups[faces[f]],c=g===step||g==='blocked'?pick[g]:bare;
   for(let v=0;v<3;v++)c.toArray(colors.array,9*f+3*v)
  }
  colors.needsUpdate=true
 }
 function show(model,reach,plan){
  unmark();
  if(part){turn.remove(part);part.geometry.dispose();part.material.dispose()}
  clear(jaws);if(block){turn.remove(block);block.geometry.dispose();block.material.dispose();block=null}
  const g=model.geometry.clone(),k=3.5/Math.max(...model.dims),fr=reach?.frame;
  faces=reach?.faces||null;
  frame=null;if(fr){
   // The file's X, Y, Z, turned so that the side to cut first faces up.
   const to=v=>[v[0],v[2],-v[1]],m=new T.Matrix4().makeBasis(new T.Vector3(...to(fr.right)),new T.Vector3(...to(fr.up)),new T.Vector3(...to(fr.back.map(x=>-x)))).transpose();
   g.applyMatrix4(m);frame=p=>new T.Vector3(...to(p)).multiplyScalar(k).applyMatrix4(m)
  }
  colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3);
  if(!faces)for(let i=0;i<colors.count;i++)bare.toArray(colors.array,3*i);
  g.setAttribute('color',colors);
  part=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.4,side:T.DoubleSide}));part.castShadow=part.receiveShadow=true;turn.add(part);
  g.computeBoundingBox();stage.size=g.boundingBox.getSize(new T.Vector3()).toArray();
  if(plan?.block){
   const [w,d,h]=plan.block.map(v=>v*k);stage.size=[w,h,d];
   block=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:0xcfd8dc,transparent:true,opacity:.24,metalness:.1,roughness:.3,depthWrite:false}));
   block.add(new T.LineSegments(new T.EdgesGeometry(block.geometry),new T.LineBasicMaterial({color:0xdfe8ea,transparent:true,opacity:.75})));turn.add(block);
   const grip=Math.min(.2,h*.22),tall=.34+grip;
   for(const s of [-1,1]){const j=new T.Mesh(plan.jaws?new T.BoxGeometry(w*.72,tall,.3):new T.BoxGeometry(w*.16,.1,.34),steel);
    j.position.set(0,plan.jaws?tall/2:.34+h+.05,s*(d/2+(plan.jaws?.15:0)));j.castShadow=j.receiveShadow=true;jaws.add(j)}
  }
  lean.set(0,1,0);
  if(fr&&reach.sides[0]){const d=reach.sides[0].d,on=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];lean.set(on(fr.right),on(fr.up),-on(fr.back)).normalize()}
  orbit.target.set(0,0,0);focus(plan?.steps.length?'hold':'',true);
  stage.look(.62,.62,1)
 }
 function unmark(){
  if(!marks)return;turn.remove(marks);marks.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});marks=null;
  part.material.transparent=false;part.material.depthWrite=true;part.material.opacity=1;part.material.needsUpdate=true;part.castShadow=true
 }
 // Something a check found. The part turns to glass, so it can't hide inside.
 function mark({faces,lines}){
  if(!part||!frame)return;
  focus('mark');marks=new T.Group();turn.add(marks);
  const glow=new T.MeshBasicMaterial({color:tint.found,side:T.DoubleSide,toneMapped:false});
  if(faces?.length){
   const from=part.geometry.attributes.position.array,to=new Float32Array(faces.length*9);faces.forEach((f,i)=>to.set(from.subarray(9*f,9*f+9),9*i));
   marks.add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(to,3)),glow))
  }
  for(const [a,b] of lines||[]){
   const p=frame(a),q=frame(b),d=q.clone().sub(p),rod=new T.Mesh(new T.CylinderGeometry(.028,.028,d.length()+.02,10),glow);
   rod.position.copy(p).add(q).multiplyScalar(.5);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());marks.add(rod)
  }
  const m=part.material;m.transparent=true;m.depthWrite=false;m.opacity=.3;m.needsUpdate=true;part.castShadow=false;draw()
 }
 function focus(k,now=false){
  unmark();step=k;if(!part)return;
  const held=k==='hold';if(block)block.visible=held;jaws.visible=held;tool.visible=false;
  paint();const to=pose(k);
  if(now||still||turn.quaternion.angleTo(to)<.01){spin=null;turn.quaternion.copy(to);settle();tool.visible=!!tint[k];orbit.update()}
  else spin={from:turn.quaternion.clone(),to};
  draw()
 }
 return {show,focus,mark}
}
