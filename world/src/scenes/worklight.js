import * as T from 'three';
// One light that leans over to look at things, the way a machinist's lamp does: it
// moves on springs, so it swings a little and settles. One unit is ten centimetres.
//   const lamp=workLight({power:26});scene.add(lamp.group);
//   lamp.look(from,at)      where it goes and what it looks at (Vector3 or arrays)
//   lamp.on=1;lamp.update(dt)
const reach=5.14,root=new T.Vector3(-3.55,.54,-2.35);
export function workLight({small=false,power=30}={}){
 const group=new T.Group(),light=new T.SpotLight(new T.Color(.6,.6,.6),0,0,.86,.85,2);light.castShadow=true;light.shadow.mapSize.setScalar(small?1024:2048);light.shadow.camera.near=.35;light.shadow.camera.far=9;light.shadow.bias=-.0008;light.shadow.normalBias=.003;light.shadow.radius=4.5;group.add(light,light.target);
 const V=()=>new T.Vector3(),pos=new T.Vector3(-1.5,2.6,-1),at=V(),toPos=pos.clone(),toAt=V(),vp=V(),va=V(),d=V(),aim=V();
 const spring=(p,v,to,dt,k,c)=>{v.addScaledVector(d.copy(to).sub(p),k*dt).multiplyScalar(Math.max(0,1-c*dt));p.addScaledVector(v,dt)},put=(v,from)=>Array.isArray(from)?v.fromArray(from):v.copy(from);
 const L={group,light,on:0,power,level:0,pos,at,aim,
  look(from,to,now){put(toPos,from);put(toAt,to);d.copy(toPos).sub(root);if(d.length()>reach)toPos.copy(root).addScaledVector(d.normalize(),reach);if(now){pos.copy(toPos);at.copy(toAt);vp.set(0,0,0);va.set(0,0,0)}},
  update(dt){dt=Math.min(dt,.04);spring(pos,vp,toPos,dt,30,8.4);spring(at,va,toAt,dt,42,10);aim.copy(at).sub(pos).normalize();
   L.level+=((L.on?1:0)-L.level)*Math.min(1,dt*5);light.intensity=L.power*L.level;light.position.copy(pos).addScaledVector(aim,1.02);light.target.position.copy(pos).addScaledVector(aim,5)}};
 return L
}
