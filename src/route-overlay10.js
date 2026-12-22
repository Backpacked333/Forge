// Annotate the live hall with the proposed material flow. These are route
// graphics pinned to cell coordinates, not CNC motion or extra physical rails.
import * as T from 'three';
const V=(...p)=>new T.Vector3(...p);
const mint=0x70ffdd,amber=0xffb260;
export function createRecoveryOverlay(parent,anchors){
 const layer=new T.Group();
 parent.add(layer);
 const material=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthTest:false,depthWrite:false,toneMapped:false});
 function add(g,c,order){
    const o=new T.Mesh(g,c);o.renderOrder=order;o.frustumCulled=false;
    layer.add(o);return o
 }
 const ink=material(0x021419,.93),outline=material(mint,.24),stroke=material(mint);
 const paths=Array.from({length:3},()=>[add(new T.CylinderGeometry(1,1,1,8),ink,10),add(new T.CylinderGeometry(1,1,1,8),stroke,11)]);
 const rings=[0,1].map(()=>[add(new T.TorusGeometry(.64,.11,6,48),ink,12),add(new T.TorusGeometry(.64,.055,6,48),stroke,13),add(new T.TorusGeometry(.61,.025,4,48),outline,12)]);
 const dots=[add(new T.SphereGeometry(.56,24,12),outline,14),add(new T.SphereGeometry(.32,18,10),ink,15),add(new T.SphereGeometry(.22,18,10),material(0xffffff),16)];
 const dir=V(0,1,0),delta=V(),cursor=V(),route=[V(),V(),V(),V()];
 return function trace(q,progress){
    layer.visible=!!q;
    if(!q)return;
    const remake=q.report.action==='replace',to=anchors[q.repair];
    const from=remake?{x:to.x>0?10.54:-10.54,z:.85}:anchors[q.gauge];
    stroke.color.setHex(remake?amber:mint);
    outline.color.copy(stroke.color);
    const mid=(from.z+to.z)/2;
    route[0].set(from.x,2.4,from.z-.7);
    route[1].set(from.x,2.4,mid);
    route[2].set(to.x,2.4,mid);
    route[3].set(to.x,2.4,to.z+.45);
    const distance=Math.abs(to.x-from.x)+route[0].z-route[3].z;
    const clock=(progress*2)%1,travel=(remake?T.MathUtils.smootherstep(clock,.06,.91):T.MathUtils.smootherstep(clock<.5?clock*2:2-2*clock,.04,.96))*distance;
    let at=0;
    for(let i=0;i<3;i++){
      const a=route[i],b=route[i+1],d=delta.subVectors(b,a).length();
      delta.normalize();
      paths[i].forEach((o,j)=>{
         o.position.copy(a).lerp(b,.5);
         o.quaternion.setFromUnitVectors(dir,delta);
         const r=j?.065:.138;o.scale.set(r,d+.085,r)
      });
      if(travel>=at&&travel<=at+d+1e-6)cursor.copy(a).lerp(b,(travel-at)/d);
      at+=d
    }
    dots.forEach(o=>o.position.copy(cursor));
    rings.forEach((r,i)=>r.forEach((o,j)=>{
      o.position.copy(route[i*3]);o.rotation.x=-Math.PI/2;
      if(j===2)o.scale.setScalar(1.29+(progress*7%1)*1.33)
    }))
 }
}
