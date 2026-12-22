import * as T from 'three';
import {group,V,mesh,B} from './parts.js';

// Parallel fabrication streams meet at the assembly bench. These are process
// dependencies floating over the floor, not robot commands or travel paths.
export function buildFlow(scene){
 const root=group();scene.add(root);const paths=[];
 function arc(coords,color='#20ffe0',n=5) {
   let curve=new T.CatmullRomCurve3(coords.map(a=>V(...a)),false);
   const radius=.017;
   let body=new T.MeshBasicMaterial({color,transparent:true,opacity:.78,toneMapped:false,depthWrite:false});
   mesh(root,new T.TubeGeometry(curve,84,radius,6,false),body);
   const glow=body.clone();glow.opacity=.16;
   mesh(root,new T.TubeGeometry(curve,84,.06,6,false),glow);
   let balls=Array.from({length:n},()=>{
      const ball=mesh(root,new T.SphereGeometry(.063,10,8),B(0xd9fffb));
      mesh(ball,new T.SphereGeometry(.11,10,6),glow);return ball
   });
   paths.push({curve,balls})
 }
 arc([[-3.35,1.44,-2.5],[-3.25,1.58,-1.25],[-1.35,1.79,-.49],[-.7,1.72,.07]]);
 arc([[.8,1.69,.33],[2.23,1.9,.18],[3.18,1.7,-.58],[3.87,1.23,-.56]]);
 arc([[2.12,1.36,-3.32],[2.35,1.75,-1.74],[3.32,1.96,.58],[3.9,1.31,1.48]],'#6bbcff');
 arc([[4.45,1.3,-.56],[4.04,1.77,.48],[4.38,1.34,1.37]],'#20ffe0',3);
 arc([[4.02,1.06,1.72],[2.36,1.4,2.55],[-.6,1.48,2.7],[-3.68,1.41,2.54],[-5.07,1.23,1.86]],'#20ffe0',7);
 return {root,update(t){
 for(let {curve,balls} of paths)balls.forEach((ball,i)=>curve.getPointAt((t*.16+i/balls.length)%1,ball.position))
 }}
}
