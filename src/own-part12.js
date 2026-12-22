// One uploaded CAD part among the batches. It uses the real mesh from the CAD
// lab, enlarged like every other workpiece, and follows its own reservations.
import * as T from 'three';
const AMBER=0xffb45c,smooth=T.MathUtils.smoothstep;
const finish={al:[0xd3dee5,.72,.3],ss:[0xaebcc6,.86,.24],pa:[0xe9e4d6,.04,.62]};
export function createOwnPart(scene){
 const root=new T.Group();root.name='Your part';root.visible=false;scene.add(root);
 const skin=new T.MeshStandardMaterial({side:T.DoubleSide}),raw=new T.MeshStandardMaterial({color:0x8d9aa2,metalness:.62,roughness:.46});
 const part=new T.Mesh(new T.BufferGeometry(),skin),blank=new T.Mesh(new T.BoxGeometry(),raw);
 const ring=new T.Mesh(new T.RingGeometry(.95,1,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:AMBER,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));
 const beam=new T.Mesh(new T.CylinderGeometry(.045,.045,1,10),new T.MeshBasicMaterial({color:AMBER,transparent:true,opacity:.5,toneMapped:false,depthWrite:false}));
 root.add(part,blank,ring,beam);
 let held='';
 // Returns where the part is now, so the interface can pin a label to it.
 function update(time,sample,own,carts,centerOf,clock){
   root.visible=false;
   if(!own)return null;
   const op=own.ops.find(o=>o.start<=time&&o.end>time),cart=op?null:carts.find(c=>c.move.own);
   if(!op&&!cart)return null;
   const key=own.code+own.metal;
   if(held!==key||part.geometry!==own.geometry){
     held=key;part.geometry=own.geometry;
     const [color,metalness,roughness]=finish[own.metal];skin.color.setHex(color);skin.metalness=metalness;skin.roughness=roughness;
     own.geometry.computeBoundingBox();
   }
   root.visible=true;
   const reach=op?2.05:.66,box=own.geometry.boundingBox,size=box.getSize(new T.Vector3());
   const k=reach/Math.max(size.x,size.y,size.z),rel=1/Math.max(...own.size);
   const at=op?centerOf(op.n):new T.Vector3(cart.x,cart.y,cart.z),base=op?-.14:.215;
   root.position.copy(at);
   const made=own.ops.findIndex(o=>o.kind===own.method),step=op?own.ops.indexOf(op):own.ops.findLastIndex(o=>o.end<=time);
   const u=op?(time-op.start)/(op.end-op.start):1,additive=own.method==='metal'||own.method==='polymer';
   const progress=step<made?0:step===made&&op?smooth(u,.04,.94):1;
   const [sx,sy,sz]=own.stock.map(v=>v*rel*reach),high=size.y*k;
   part.visible=progress>0;blank.visible=progress<1&&(!additive||progress===0);
   const grow=additive?Math.max(.02,progress):1;
   part.scale.set(k,k*grow,k);
   part.position.set(-(box.min.x+box.max.x)*k/2,base-box.min.y*k*grow,-(box.min.z+box.max.z)*k/2);
   // Subtractive cells clear the blank from left to right. Powder jobs carry a
   // shallow tray of material until the first layer is down.
   const wide=Math.max(.001,sx*(1-progress)),tall=additive?.12*reach:Math.max(sy,high)*1.004;
   blank.scale.set(wide,tall,sz);blank.position.set(sx/2-wide/2,base+tall/2,0);
   const pulse=.5+.5*Math.sin(clock*3.1),r=(op?2.15:.74)*(1+.05*pulse);
   ring.scale.set(r,1,r);ring.position.y=op?-1.0:.05;ring.material.opacity=.55+.4*pulse;
   beam.position.y=op?6:4;beam.scale.set(1,op?7:5,1);beam.material.opacity=.2+.15*pulse;
   return {point:at.clone().add(new T.Vector3(0,op?2.6:1.5,0)),op,cart}
 }
 return {update,root}
}
