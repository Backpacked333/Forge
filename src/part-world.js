import * as T from 'three';
import {traceProgram} from './trace6.js';
import {V,group,box,mesh,B,M,canvas,shade} from './parts.js';
import {createFabrication} from './fabrication.js';
import {createInspection} from './inspection6.js';
import {createLine} from './transfer-line.js';
import {createDock} from './loadout.js';
import {campus} from './route6.js';
import {hallOrigin} from './orchestra.js';

const {lerp,smootherstep:smooth,clamp}=T.MathUtils;
function clearTree(root,shared){
 if(!root)return;
 let resources=new Set();
 root.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   if(o.isInstancedMesh)resources.add(o);
   if(o.material)for(let m of [o.material].flat()){
      resources.add(m);
      if(m.map&&m.map!==shared&&m.opacity===1&&m.map.userData.oneOff)resources.add(m.map)
   }
 });
 resources.forEach(r=>r.dispose());
 root.removeFromParent()
}
function technical(root,job){
 const a=group();root.add(a);
 let [x,y,z]=job.size.map(v=>v/2);
 const studioMetal=job.material.clone();
 studioMetal.color.multiplyScalar(.62);
 const metal=mesh(a,job.geometry,studioMetal);
 const designColor=studioMetal.color.clone();
 let trace;
 const startSurface=mesh(a,job.geometry,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{threshold:{value:-x}},
    vertexShader:`varying vec3 q;varying vec3 normalV;void main(){q=position;normalV=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 q;varying vec3 normalV;uniform float threshold;
      void main(){
        if(q.x>threshold)discard;
        float e=abs(dot(normalize(normalV),normalize(vec3(-.45,.62,.86))));
        float grid=pow(max(abs(cos(q.x*47.)),abs(cos(q.z*47.))),52.);
        gl_FragColor=vec4(vec3(.016,.14,.165)*(.24+e)+vec3(.023,.21,.18)*grid,1.);
      }`}));
 startSurface.visible=false;
 let edgeGeo=job.geometry.attributes.position.count<300000?new T.EdgesGeometry(job.geometry,23):new T.WireframeGeometry(job.geometry);
 const edges=new T.LineSegments(edgeGeo,new T.LineBasicMaterial({color:0x183a49,transparent:true,opacity:.34,depthWrite:false}));
 a.add(edges);
 const wire=new T.LineSegments(edgeGeo,new T.LineBasicMaterial({color:0x58efdc,transparent:true,opacity:.35,depthTest:false,depthWrite:false}));
 wire.renderOrder=4;a.add(wire);
 const sheen=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{cut:{value:0}},vertexShader:`varying vec3 q; void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float cut;varying vec3 q;void main(){float d=abs(q.x-cut);float a=exp(-d*125.)+.29*exp(-d*15.);gl_FragColor=vec4(.11,.98,.85,a*.83);}`});
 const band=mesh(a,job.geometry,sheen);band.renderOrder=6;
 const grid=new T.GridHelper(11,88,0x366373,0x24434c);grid.material.transparent=true;grid.material.opacity=.25;
 a.add(grid);grid.position.y=-y-.13;
 const sv=group();a.add(sv);
 let [sx,sy,sz]=job.stock;
 let stockMat=new T.MeshStandardMaterial({color:0x69a2c4,roughness:.33,metalness:.4,depthWrite:false,transparent:true,opacity:.22});
 const block=box(sv,stockMat,0,0,0,sx,sy,sz,.008);
 const cage=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sx,sy,sz)),new T.LineBasicMaterial({color:0x3bffda,transparent:true,opacity:.8}));
 sv.add(cage);
 let shadow=shade(a,0,-y-.108,0,3.2*x,3.8*z,.73);
 let drawing=group();a.add(drawing);
 let dims=[];
 function dimension(A,B,offset,v,axis){
   let pa=A.clone().add(offset),pb=B.clone().add(offset);
   let points=[A,pa,B,pb,pa,pb];let tip=offset.clone().normalize().multiplyScalar(.036);
   for(let q of [pa,pb])points.push(q.clone().add(tip),q.clone().sub(tip));
   const l=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x83efe2,transparent:true,opacity:.77,depthTest:false}));
   l.renderOrder=9;drawing.add(l);
   dims.push({axis,v,point:pa.clone().lerp(pb,.5)})
 }
 dimension(V(-x,-y,z),V(x,-y,z),V(0,0,.2),job.model.dims[0],'X');
 dimension(V(x,-y,z),V(x,-y,-z),V(.18,0,0),job.model.dims[1],'Y');
 dimension(V(-x,-y,-z),V(-x,y,-z),V(-.19,0,-.04),job.model.dims[2],'Z');
 const featureMarks=group();a.add(featureMarks);
 const activeRing=new T.RingGeometry(.96,1.04,80),fillRing=new T.RingGeometry(.01,1,72);
 const edgeMark=new T.MeshBasicMaterial({color:0x08ffce,side:T.DoubleSide,transparent:true,opacity:.98,depthWrite:false,depthTest:false,toneMapped:false});
 const fillMark=new T.MeshBasicMaterial({color:0x04c6b8,side:T.DoubleSide,transparent:true,opacity:.39,depthWrite:false,depthTest:false,toneMapped:false});
 let current=null,labels=[];
 function update(state){
    let {phase:s,p,t}=state;
    const intake=s==='read'&&p<.32;
    if(s==='program'&&!trace)trace=traceProgram(a,job);
    trace?.(state);
    const scanning=s==='read',source=s==='source',programme=s==='program',plan=s==='plan';
    grid.visible=true;
    studioMetal.color.copy(designColor).multiplyScalar(programme?.18:1);
    startSurface.visible=intake&&!state.wire;
    if(intake)startSurface.material.uniforms.threshold.value=lerp(-x-.01,x+.01,smooth(p,0,.30));
    const f=scanning&&!intake?job.model.evidence?.features[state.feature]:null;
    drawing.visible=s==='intake'||(scanning&&!intake&&!f)||plan;
    featureMarks.visible=!!f;
    if(f&&f!==current){
      current=f;labels=[];featureMarks.clear();
      for(const c of f.points){
        const r=f.diameter?.9*f.diameter/Math.max(...job.model.dims):.045;
        const normal={'X':V(1,0,0),'Y':V(0,0,-1),'Z':V(0,1,0)}[f.axis[1]];
        const p=V(...c);
        labels.push({point:p,feature:f.label});
        for(const [geo,m] of [[fillRing,fillMark],[activeRing,edgeMark]]){
          const o=mesh(featureMarks,geo,m,...c);o.renderOrder=m===fillMark?15:16;
          o.quaternion.setFromUnitVectors(V(0,0,1),normal);
          o.scale.setScalar(Math.max(r,.012));
        }
      }
    }
    sv.visible=source||programme;
    if(sv.visible){
      const raised=source?.55*Math.sin(Math.PI*p):0;
      sv.position.y=(sy/2-y)-raised*(.9+y);
      stockMat.opacity=source?.26:.078
    }
    wire.visible=state.wire||scanning||programme;
    wire.material.opacity=state.wire?.78:intake?.53:scanning?.42*(1-p)+.13:.17;
    band.visible=scanning;
    if(band.visible)sheen.uniforms.cut.value=lerp(-x-.04,x+.04,intake?smooth(p,0,.30):smooth(p,.32,.94));
    edges.material.opacity=state.wire?.05:scanning?.5:.2;
    metal.visible=!state.wire&&!intake;
    state.dims=f?labels:drawing.visible?dims:[]
 }
 return {update}
}
function createPartWorld(scene,orchestra){
 let job=null,studio,cell,dock,sheet,inspection,process,line,ship,atmos,prior,priorDir,priorTarget,priorExtent,active='',motion=0;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const sky=canvas(512,512,(c,w,h)=>{
   let g=c.createRadialGradient(w*.52,h*.46,.02,w*.52,h*.46,w*.61);
   g.addColorStop(0,'#40535d');g.addColorStop(.45,'#1b2d35');g.addColorStop(1,'#04090e');c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 function init(s){
   if(studio&&job===s.job)return;
   if(studio){
     for(let obj of [inspection,process,line])obj?.dispose?.();
     clearTree(studio,sky);clearTree(cell,sky);clearTree(dock,sky)
   }
   job=s.job;cell=dock=ship=inspection=process=line=null;
   studio=scene(0x060a0e,true);
   studio.environmentIntensity=.80;studio.userData.drawing=true;
   atmos=mesh(studio,new T.PlaneGeometry(36,25),new T.MeshBasicMaterial({map:sky,depthWrite:false,toneMapped:false}));
   atmos.renderOrder=-7;
   if(!job)return;
   const g=job.model.geometry.clone();g.scale(1.8/3.5,1.8/3.5,1.8/3.5);g.computeBoundingBox();
   job.geometry=g;
   job.material=job.metal==='pa'?M(0x8ca2b4,.14,.38,{side:T.DoubleSide}):M(job.metal==='ss'?0xa5abb6:0xb4bec8,job.metal==='ss'?.91:.78,.258,{side:T.DoubleSide});
   job.stockMaterial=M(0x7a8891,.72,.4);
   sheet=technical(studio,job);
 }
 function prepare(){
    if(cell)return;
    cell=scene(0x091116);cell.fog=new T.FogExp2(0x112630,.039);cell.environmentIntensity=.78;
    line=createLine(cell,job);process=createFabrication(cell,job);inspection=createInspection(cell,job);
 }
 const steps=['load','make','move','inspect','pack'];
 function render(s,cam,ctrl,free,w,h,dt,clean){
    init(s);
    if(!job){return {sc:studio,dist:5}}
    let {phase:name,p,t}=s;
    const phone=w<=680&&h>=w,aspect=w/h,i=steps.indexOf(name),wide=name==='reserve',exit=name==='ship',display=i<0&&!exit&&!wide;
    s.dims=[];s.map=null;
    let sc,dir,target,extent,dx=clean||phone?0:.18,dy=clean?0:phone?-.204:-.036;
    if(wide){
       const floor=campus();
       const time=-30+29*p,sample=floor.sample(time),halls=Array(9).fill(0);
       if(p>.54)halls[job.winner.h]=1;
       const s2={mode:'production',minute:time,plan:floor,sample,focus:-1,selected:-1,tracking:false,releaseAge:9,released:true,offline:job.offline,hallLoad:halls,clock:t};
       let view=orchestra().render(s2,cam,ctrl,free,w,h,dt,clean);
       if(!free){
         cam.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);
         cam.updateProjectionMatrix()
       }
       s.map=job.bids.map(b=>({h:b.h,point:hallOrigin(b.h).add(V(0,3,0)),end:b.end}));
       prior=null;active='reserve';
       return view
    }else if(display){
       sc=studio;sheet.update(s);
       let move=reduced?0:.13*Math.sin(t*.38);
       const elevation=name==='program'?.98:name==='plan'?.77:name==='source'?.54:.63;
       let az=name==='plan'?-.45:name==='program'?-.22:name==='source'?.42:-.51;
       dir=V(Math.sin(az+move)*Math.cos(elevation),Math.sin(elevation),Math.cos(az+move)*Math.cos(elevation));
       target=V(0,-.04,0);
       extent=Math.max(3.25,4.85/aspect)*Math.max(.9,Math.min(1.12,job.geometry.boundingSphere.radius));
       if(phone)extent=Math.max(2.94/aspect,5.1)*Math.max(.92,Math.min(1.13,job.geometry.boundingSphere.radius));
       if(name==='source')extent*=1.06;
    }else if(exit){
       if(!dock){dock=scene(0x12212c);dock.environmentIntensity=.74;ship=createDock(dock,job)}
       sc=dock;ship.update(p,t);
       const q=smooth(p,.19,.67),run=9.6*Math.pow(clamp((p-.648)/.352,0,1),1.64);
       dir=V(-7+11*q,3.35,11).normalize();target=V(-2.97+3.1*q+run*.88,1.54,0);
       extent=(phone?lerp(6.6,12,Math.max(q,.22))/aspect:Math.max(6.8,14.2/aspect)*lerp(.61,1.05,q));
    }else{
       prepare();sc=cell;
       line.update(name,p,t);
       process.update(i>1?1:i===1?p:0,t,i===1);
       inspection.update(i>3?1:i===3?p:0,t,i===3,i===3?s.qc:null);
       s.cuts={...s.cuts,profiles:process.profileCount,layers:process.layers,passes:process.passes};
       const y=job.size[1], a=job.method==='laser'||job.method==='cnc';
       let e=.76,az=-.44,x=line.position.x,ey=.16+y*.48,k=1;
       if(i===0){e=.52+.22*p;az=-.64+.27*p;ey=.32+(a?y*.46:0);k=1.22+.75*(1-smooth(p,0,.64))}
       if(i===1){e=.72+.22*Math.sin(Math.PI*p);az=-.45+.77*smooth(p,0,1);x=0;k=.83+.22*(1-smooth(p,.1,.4))+.18*smooth(p,.83,1)}
       if(i===2){e=.59;az=.3-.72*p;k=1.31;ey=.34+y*.46}
       if(i===3){e=.56+.17*Math.sin(Math.PI*p);az=-.4+.57*p;x=5;ey=y*.53+.29;k=1.04;
          const q=s.target,f=s.qc;
          e=.79+.2*Math.sin(Math.PI*p);k=.9;
          if(f?.reference){
             const value=f.standard?.value;
             if(f.card===1)s.dims=[-.5,.5].map(dx=>({point:V(5+dx,y+.1,0),feature:value?'Ref '+value.toFixed(3)+' mm':'Ref 50.000 mm'}))
          }else if(q&&(f?.scan??p)>.13){
             const ready=f?.gotRepeat||(!f?.log.verification&&f?.gotFirst);
             const text=ready?f.result.check.readings[0].value.toFixed(3)+' mm':'CAD '+q.target+' mm';
             const center=q.points[0]||[0,y/2,0];
             s.dims=[{point:V(5+center[0],center[1]+y/2,center[2]),feature:q.name+' · '+text}]
          }
       }
       if(i===4){e=.64-.18*p;az=.2-.6*p;k=1.3+.27*p;ey=.32+y*.47}
       dir=V(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));target=V(x,ey,0);
       extent=k*(phone?Math.max(3.55/aspect,6):Math.max(3.65,5.76/aspect));
    }
    if(active!==name){
       priorDir=prior?.dir;priorTarget=prior?.target;priorExtent=prior?.extent;
       motion=prior&&prior.sc===sc&&!reduced?0:1;
       active=name
    }
    if(motion<1&&priorDir){
       motion=Math.min(1,motion+dt*1.45);const r=smooth(motion,0,1);
       dir.lerp(priorDir,1-r).normalize();target.lerp(priorTarget,1-r);extent=lerp(priorExtent,extent,r)
    }
    prior={sc,dir,target,extent};
    if(clean)extent*=.88;
    const fov=34,dist=extent*.5/Math.tan(fov*Math.PI/360);
    if(!free){cam.position.copy(target).addScaledVector(dir,dist);cam.lookAt(target);ctrl.target.copy(target)}
    ctrl.enableRotate=true;ctrl.enablePan=true;ctrl.minPolarAngle=.045;ctrl.maxPolarAngle=display?3.08:1.48;
    ctrl.minDistance=.93;ctrl.maxDistance=display?26:72;ctrl.update();
    const focus=cam.position.distanceTo(ctrl.target);
    cam.fov=fov;cam.near=.016;cam.far=175;
    cam.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    if(display){
       atmos.position.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),focus+13);
       atmos.quaternion.copy(cam.quaternion);atmos.scale.setScalar((focus+13)*.093)
    }
    return {sc,dist:focus}
 }
 return {render}
}

export {createPartWorld};
