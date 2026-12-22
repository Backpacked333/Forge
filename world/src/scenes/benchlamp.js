import * as T from 'three';
import {dress} from '../engine/surfaces.js';
// The warm work lamp, as a real one: a weighted foot, two arms on springs and a shade.
// It stands on the bench and leans over to look at things. One unit is ten centimetres.
//   const lamp=makeLamp(parts,{foot:[-3.55,-.08,-2.35]});scene.add(lamp.group);
//   lamp.look(from,at)      where the shade goes and what it looks at (Vector3 or arrays)
//   lamp.on=1;lamp.power=30 eases to full, in candela at this scale
//   lamp.update(dt);        parts come from read-bench.glb: lampBase, lampArm1, lampArm2, lampHead
const A1=2.7,A2=2.5,up=new T.Vector3(0,1,0);
export function makeLamp(parts,{foot=[-3.55,-.08,-2.35],small=false,color=0xffbf82,power=30}={}){
 const group=new T.Group(),own=n=>{const o=parts[n].clone(true);o.position.set(0,0,0);o.quaternion.identity();o.scale.setScalar(10);const g=new T.Group();g.add(o);group.add(g);return g};
 const base=own('lampBase'),a1=own('lampArm1'),a2=own('lampArm2'),head=own('lampHead');base.position.fromArray(foot);
 const glass=new T.MeshStandardMaterial({color:0,emissive:color,emissiveIntensity:0,roughness:.3}),inside=new T.MeshStandardMaterial({color:0xe8e0d0,roughness:.55,emissive:color,emissiveIntensity:0,side:T.DoubleSide}),shell=new T.MeshPhysicalMaterial({color:0x0f1717,roughness:.3,clearcoat:.7,clearcoatRoughness:.12});
 dress(shell,{wear:.4,tint:.2,scale:4});dress(inside,{tint:.1,scale:4});
 head.traverse(o=>{if(!o.isMesh)return;const n=o.material.name.split('.')[0];if(n==='bulb')o.material=glass;if(n==='inner')o.material=inside;o.castShadow=false});
 group.traverse(o=>{if(o.isMesh&&o.material.name.split('.')[0]==='enamel')o.material=shell});
 const light=new T.SpotLight(color,0,0,.86,.85,2);light.castShadow=true;light.shadow.mapSize.setScalar(small?1024:2048);light.shadow.camera.near=.35;light.shadow.camera.far=9;light.shadow.bias=-.0008;light.shadow.normalBias=.003;light.shadow.radius=4.5;group.add(light,light.target);
 const V=()=>new T.Vector3(),sh=V().fromArray(foot).add(new T.Vector3(0,.62,0)),pos=new T.Vector3(-1.5,2.6,-1),at=V(),toPos=pos.clone(),toAt=V(),vp=V(),va=V(),d=V(),flat=V(),el=V(),side=V(),x=V(),y=V(),m=new T.Matrix4(),aim=V();
 const put=(g,p,dir)=>{y.copy(dir).normalize();x.crossVectors(y,side).normalize();m.makeBasis(x,y,new T.Vector3().crossVectors(x,y));g.position.copy(p);g.quaternion.setFromRotationMatrix(m)};
 const spring=(p,v,to,dt,k,c)=>{v.addScaledVector(d.copy(to).sub(p),k*dt).multiplyScalar(Math.max(0,1-c*dt));p.addScaledVector(v,dt)};
 const L={group,light,on:0,power,level:0,pos,at,aim,get moving(){return vp.length()+va.length()>.06},
  look(from,to,now){const f=Array.isArray(from)?toPos.fromArray(from):toPos.copy(from);Array.isArray(to)?toAt.fromArray(to):toAt.copy(to);
   // Never further than the arms reach.
   d.copy(f).sub(sh);const far=A1+A2-.06;if(d.length()>far)toPos.copy(sh).addScaledVector(d.normalize(),far);if(now){pos.copy(toPos);at.copy(toAt);vp.set(0,0,0);va.set(0,0,0)}},
  update(dt){dt=Math.min(dt,.04);spring(pos,vp,toPos,dt,30,8.4);spring(at,va,toAt,dt,42,10);
   d.copy(pos).sub(sh);const len=Math.min(d.length(),A1+A2-.02);flat.set(d.x,0,d.z).normalize();side.crossVectors(flat,up).normalize();
   const e=Math.atan2(d.y,Math.hypot(d.x,d.z))+Math.acos(T.MathUtils.clamp((A1*A1+len*len-A2*A2)/(2*A1*len),-1,1));el.copy(sh).addScaledVector(flat,A1*Math.cos(e)).addScaledVector(up,A1*Math.sin(e));
   put(a1,sh,aim.copy(el).sub(sh));put(a2,el,aim.copy(pos).sub(el));aim.copy(at).sub(pos).normalize();put(head,pos,aim.clone().negate());
   L.level+=((L.on?1:0)-L.level)*Math.min(1,dt*5);const p=L.power*L.level;light.intensity=p;light.position.copy(pos).addScaledVector(aim,1.02);light.target.position.copy(pos).addScaledVector(aim,5);
   glass.emissiveIntensity=13*L.level;inside.emissiveIntensity=1.5*L.level}};
 return L
}
