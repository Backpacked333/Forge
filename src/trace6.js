import * as T from 'three';
import {makeProfile,slice} from './fabrication.js';

// Program view and the machine animation share the same section paths.
export function traceProgram(parent,job){
 const group=new T.Group();
 parent.add(group);
 const {sample,height,profile,layers,passes}=job.preview=makeProfile(job);
 const [W,H,D]=job.stock,h=job.size[1];
 const points=[];
 const ranges=[];
 function segment(x,y,z,u,v,w){points.push(x,y,z,u,v,w)}
 function sections(paths,y){
   for(const {points:p} of paths)for(let k=1;k<p.length;k++)segment(p[k-1][0],y,p[k-1][1],p[k][0],y,p[k][1]);
 }
 if(layers){
   const n=job.model.faces>60000?7:16;
   for(let i=0;i<n;i++){
     const Y=h*((i+.42)/n-.5);
     sections(slice(job.geometry,Y),Y);
     ranges.push(points.length/3)
   }
 }else if(passes){
   for(let i=0;i<passes;i++){
     let x=(i%2?-1:1)*W/2,z=D/2-(i+.5)*D/passes,y=H-h/2+.015;
     segment(-x,y,z,x,y,z);
     if(i+1<passes)segment(x,y,z,x,y,z-D/passes);
     ranges.push(points.length/3)
   }
 }
 const before=points.length/3;
 if(!layers)sections(sample,height);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const faint=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x77cee0,opacity:.25,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
 const trace=new T.LineSegments(geo.clone(),new T.LineBasicMaterial({color:0x25ffce,opacity:.96,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
 const focus=new T.Mesh(new T.SphereGeometry(.02,14,10),new T.MeshBasicMaterial({color:0xffbf4f,toneMapped:false,transparent:true,depthTest:false,depthWrite:false}));
 group.add(faint,trace,focus);faint.renderOrder=11;trace.renderOrder=12;focus.renderOrder=13;
 const info={profiles:sample.length,passes,layers,previewSections:layers?ranges.length:1};
 return function update(s){
    let t=T.MathUtils.clamp((s.p-.03)/.92,0,1),n=0;
    group.visible=s.phase==='program';
    if(!group.visible)return;
    s.cuts=info;
    if(layers){
      const i=Math.floor(t*ranges.length);
      n=i===0?0:ranges[i-1];
      const last=ranges[i]??n;
      n+=2*Math.floor((t*ranges.length-i)*(last-n)/2);
      s.traceLabel='Layer group  '+Math.min(i+1,ranges.length)+' / '+ranges.length;
    }else if(passes&&t<.42){
      const r=t/.42*passes,i=Math.floor(r);
      n=i>0?ranges[i-1]:0;
      focus.position.set((i%2?-1:1)*(r-i-.5)*W,H-h/2+.015,D/2-(i+.5)*D/passes);
      s.traceLabel='Roughing pass  '+(i+1)+' / '+passes;
    }else{
      const q=profile.point(passes?(t-.42)/.58:t);
      n=before+(q?.draw||0);
      if(q)focus.position.set(q.x,height+q.lift*.11,q.z);
      s.traceLabel=sample.length+' section '+(sample.length===1?'profile':'profiles');
    }
    if(layers&&n)focus.position.fromArray(points,(n-1)*3);
    focus.visible=points.length>0&&(!layers||n>0);
    trace.geometry.setDrawRange(0,t>=.999?points.length/3:n);
 }
}

