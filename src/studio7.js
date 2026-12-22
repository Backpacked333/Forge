import * as T from 'three';
import {createReducer} from './reducer7.js';
import {createProcess7} from './process7.js';
import {createRecoveryOverlay} from './route-overlay10.js';
import {createHall10} from './hall10.js';
import {createHandoff10} from './handoff10.js';
import {createGauge10} from './metrology10.js';
import {createRepair10} from './repair10.js';
import {createBench10} from './bench10.js';
import {createFit7} from './fit7.js';
import {createShipment7} from './shipment7.js';
import {createHousing} from './housing7.js';
import {V,M,box,mesh,group,shade,canvas} from './parts.js';
import {wall} from './solver7.js';
const {lerp,smootherstep:smooth,clamp}=T.MathUtils;
export function createStudio(scene){
 const slots={};
 const sky=canvas(640,640,(c,w,h)=>{
    let g=c.createRadialGradient(320,308,0,324,301,430);
    g.addColorStop(0,'#35444e');g.addColorStop(.46,'#15222b');g.addColorStop(.8,'#070f14');g.addColorStop(1,'#03070a');
    c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 let previous,elapsed=0,origin;
 function get(k){
    if(slots[k])return slots[k];
    const sc=scene(k==='gears'||k==='stock'?0x04080b:0x081018),root=group();
    sc.add(root);
    let model,back;
    sc.environmentIntensity=k==='gears'||k==='stock'?.56:k==='floor'||k==='ship'?1.35:1.2;
    if(k==='floor'){model=createHall10(root);model.traceRoute=createRecoveryOverlay(root,model.anchors)}
    if(k==='gauge')model=createGauge10(root);
    if(k==='handoff')model=createHandoff10(root);
    if(k==='repair')model=createRepair10(root);
    if(k==='bench')model=createBench10(root);
    if(k==='ship')model=createShipment7(root);
    if(k==='cell')model=createProcess7(root);
    if(k==='fit')model=createFit7(root);
    if(k==='gears'||k==='stock'){
       if(k==='gears')model=createReducer(root);
       if(k==='stock')model=stock(root);
       const r=new T.DirectionalLight(0x91c8ff,1.3);r.position.set(-3,2,-4);sc.add(r);
       let y=k==='stock'?-31:-117;
       const disc=new T.GridHelper(420,42,0x34525d,0x375557);
       disc.position.y=y;disc.material.transparent=true;disc.material.opacity=.24;sc.add(disc);
       shade(sc,0,y+.25,0,205,205,.89);
       back=mesh(sc,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:sky,toneMapped:false,depthWrite:false}));back.renderOrder=-9;
    }
    return slots[k]={sc,root,model,back}
 }
 function stock(root){
    let a=createHousing('base'),b=createHousing('final');
    root.add(a,b);
    // The plain round block the other housings start from.
    a.updateMatrixWorld(true);const size=new T.Box3().setFromObject(a),r0=Math.max(size.max.x,-size.min.x)+2.5,h0=size.max.y-size.min.y+5,block=group();
    mesh(block,new T.CylinderGeometry(r0,r0,h0,160),new T.MeshStandardMaterial({color:0x8f9aa1,metalness:.9,roughness:.46}),0,(size.max.y+size.min.y)/2,0);
    for(let i=1;i<9;i++){const saw=mesh(block,new T.TorusGeometry(r0*i/9,.05,4,120),new T.MeshStandardMaterial({color:0x66717a,metalness:.8,roughness:.5}),0,(size.max.y+size.min.y)/2+h0/2,0);saw.rotation.x=Math.PI/2}
    root.add(block);
    const extras=group();root.add(extras);
    const m=new T.MeshBasicMaterial({color:0x27ffe4,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide});
    const sleeve=mesh(extras,new T.CylinderGeometry(48.25,48.25,33,144,1,true),m,0,-1.5,0);
    let spots=[];
    for(let k=0;k<3;k++){
      const r=Math.PI*(20+120*k)/180,x=54*Math.cos(r),z=54*Math.sin(r);
      spots.push(mesh(extras,new T.CylinderGeometry(1.5,1.5,6,28),m,x,12,z))
    }
    return {update(p,force,whole){
       const diff=force===null?smooth(p,.17,.71):force;
       block.visible=!!whole;a.visible=diff<.31&&!whole;b.visible=diff>=.31&&!whole;
       extras.visible=diff>0&&diff<1;
       sleeve.position.y=-1.5+diff*48;
       spots.forEach(v=>v.position.y=12+diff*28);
       return diff
    }}
 }


 function render(s,cam,ctrl,free,w,h,dt,clean){
    const {i,p,t,sim}=s,phone=w<=680&&h>w,ratio=w/h,wide=ratio>1.55;
    const {shot,q}=s, routing=shot.model==='routing',key=routing?'floor':shot.model, sceneName=shot.key;
    const special=['floor','gauge','handoff','bench','repair'].includes(key);
    s.reading=null;
    const {sc,model,back}=get(key);
    const viewWidth=clean?w:phone?w:w*(w<1100?.58:.615);
    const viewHeight=clean?h:phone?h*.397:h-(h<700?152:215);
    const viewAsp=viewWidth/viewHeight;
    let eye,target,mark=[],focus,frameScale=1;
    const selected=s.sim.fits[s.serial];
    function label(id,a,text,side,y,tone=''){mark.push({id,a:a.clone(),text,side,y,tone})}
    if(key==='gears'){
       const hero=i===0,assembly=i===7;
       const show=hero?.58+.028*Math.sin(t*.57):assembly?.94*(1-smooth(p,.045,.67)):.65*(1-smooth(p,0,.49));
       const open=hero?0:assembly?0:smooth(p,.2,.49);
       const exp=s.override===null?show:s.override;
       const lift=s.override===null?open:(s.override===0?1:0);
       const angle=hero?.34*t:assembly?10*Math.PI*smooth(p,.68,1):t*1.63;
       s.turn=smooth(p,.68,1);model.update({explode:exp,open:lift,angle,assembly,gap:selected.gap/1000,shim:selected.shim/1000,focus:s.focus||''});
       const ang=(hero?-.60+.14*Math.sin(t*.16):assembly?-.78+.95*p:-.45+.78*p);
       const el=hero?.563:assembly?.47+.45*smooth(p,.29,.85):.54+.86*smooth(p,.22,.77);
       target=V(0,-2+6*exp,0);eye=V(Math.sin(ang)*Math.cos(el),Math.sin(el),Math.cos(ang)*Math.cos(el));
       const height=s.focus?164:hero?(phone?202:214):assembly?179+117*exp:174+116*exp;
       eye.multiplyScalar(Math.max(height,(s.focus?161:hero?172:176)/viewAsp)/.61146).add(target);
       model.root.updateMatrixWorld(true);
       const note=(id,v,side,y)=>label(id,model.root.localToWorld(model.anchors[id].clone()),v,side,y);
       if(!s.focus&&exp>.31){
         note('lid','Retainer',1,.14);
         note('carrier','Output carrier',-1,.34);
         note('gears','Planet set',1,.59);
         note('case','Housing',-1,.79);
       }else if(!s.focus&&lift>.65){
         note('sun','18T sun',-1,.32);note('ring','72T ring',-1,.76);note('planet','27T planet',1,.37);
       }
    }
    if(key==='stock'){
       const u=model.update(p,s.override,s.block);s.stockShown=u;
       target=V(0,0,0);eye=V(-.64+.55*p,1.3,1.19).normalize().multiplyScalar(Math.max(184,174/viewAsp)/.61146);
       if(s.block)label('bore',V(-50,8,30),'Solid block',-1,.21);else label('bore',V(-36,-1.5+u*48,30),u>.01&&u<.99?'0.50 mm wall':u===1?'Ø97 seat':'Ø96 seat',-1,.21);
       if(!s.block)label('dowels',V(50.74,13+28*u,18.47),u<.01?'Dowel site':'3 × Ø3 mm',1,.35);
    }
    if(key==='floor'&&routing){
       const opts=q.options,u=q.chosen;
       model.update(u.plan,u.at,t,p);
       model.traceRoute(q,p);
       const x=model.anchors[q.gauge].x*.05;
       target=V(x,1,-2.41);
       eye=V(-2.6+4.6*smooth(p,0,1),17.7,9.0);
       frameScale=Math.max(1,1.72/viewAsp);
       for(const option of opts){
          const id=option.mill,wait=option.attempts[0].wait;
          label(id,model.anchors[id].clone().add(V(0,.9,-.45)),id+' · '+(!wait?'Free':wait+'m'),0,0,option===u?'selected':wait?'fault':'live')
       }
       if(q.report.action==='replace')label('Billet',V(model.anchors[q.repair].x>0?9.8:-9.8,3,.1),'Billet',0,0,'fault');
       else label(q.gauge,model.anchors[q.gauge].clone().add(V(0,1,1.13)),q.gauge+' / '+q.physical,0,0,'busy');
    }else if(key==='floor'){
       model.traceRoute(null);
       const chart=s.current;
       s.locs=model.update(chart,s.minute,t,p);
       ({eye,target}=model.view(s.camera||'cinema'));frameScale=Math.max(1,1.28/viewAsp);
       for(let [id,a] of Object.entries(model.anchors)){
          const live=chart.ops.find(o=>o.station===id&&o.start<=s.minute&&o.end>s.minute);
          const other=chart.busy.some(o=>o.station===id&&o.start<=s.minute&&o.end>s.minute);
          const off=chart.outage?.station===id&&s.minute>=chart.outage.start&&s.minute<chart.outage.end;
          const chosen=i===4&&id===chart.lots[s.lot-1].tasks[0].station;
          if(s.camera!=='overview'&&i===4&&!id.startsWith('C'))continue;
          if(s.camera!=='overview'&&i===3&&p<.44&&!live)continue;
          label(id,a,id+(off?' · OFF':live?' / '+String(live.lot).padStart(2,'0'):''),0,0,off?'fault':chosen?'selected':live?'live':other?'busy':'')
       }
    }
    if(key==='gauge'){
       const g=q.report,hero=i===9,second=i===14,scan=second?g.after:g.before;
       const master=(sceneName==='cross'?g.lastMaster:sceneName==='master2'?g.finalMaster:g.initialMaster)/1000;
       const fp=hero?.431+.036*Math.sin(t*.92):i===12||sceneName==='verdict'?1:p;
       s.reading=model.update({phase:shot.phase,p:fp,t,diameters:scan.mm,master,hero,checks:scan.pass,verdict:scan.ok?'pass':g.action==='remeasure'?'repeat':'fail'});
       ({eye,target}=model.view(s.camera||(hero?'hero':'')));
       frameScale=Math.max(1,(hero?1.05:1.18)/viewAsp);
    }
    if(key==='handoff'||key==='repair'||key==='bench'){
       const moved=['wash2','clean2','seat2','block'].includes(sceneName)||key==='bench';
       s.reading=model.update({p,t,phase:shot.phase,mill:i===10||sceneName==='isolate'?q.mill:q.repair,gauge:q.gauge,
          serial:moved?q.newId:q.physical,before:q.report.before.avg/1000,after:q.report.clamped/1000,oval:q.report.oval,springOK:q.report.approved,retain:q.report.fault==='small',shim:selected.shim/1000,gap:selected.gap/1000});
       ({eye,target}=model.view());frameScale=Math.max(1,1.27/viewAsp)
    }
    if(key==='cell'){
       s.tool=model.update(p,t);
       ({eye,target}=model.view(p));frameScale=Math.max(1,1.13/viewAsp)
    }
    if(key==='fit'){
       s.fit=model.update({p,t,trialShim:s.trial/1000,gap:selected.gap/1000,shim:selected.shim/1000});
       ({eye,target}=model.view(p));frameScale=Math.max(1,1.19/viewAsp);
       label('cover',model.anchors.cover,'Cover',1,.21);
       label('bearing',model.anchors.bearing,'Outer race',-1,.76);
       label('gap',model.anchors.gap,p<.3?'Axial gap':'Shim',1,.55)
    }
    if(key==='ship'){
       s.ship=model.update(q.result,p,t);
       ({eye,target}=model.view(p));frameScale=Math.max(1,1.22/viewAsp);
    }
    const diff=eye.clone().sub(target);
    const factor=h/viewHeight*frameScale;
    if(!special)eye.copy(target).addScaledVector(diff,factor);
    if(!special&&!free&&previous?.sc===sc&&previous.i!==i&&dt){elapsed=0;origin=previous}
    if(origin&&origin.sc===sc&&elapsed<1&&!free){
       elapsed+=dt*1.17;
       let a=smooth(elapsed,0,1);
       eye.lerp(origin.eye,1-a);target.lerp(origin.target,1-a)
    }else origin=null;
    previous={eye:eye.clone(),target:target.clone(),sc,i};
    const dist=eye.distanceTo(target);
    ctrl.enablePan=true;ctrl.enableRotate=true;ctrl.minDistance=dist*.2;ctrl.maxDistance=dist*4;
    ctrl.minPolarAngle=.03;ctrl.maxPolarAngle=key==='gears'||key==='stock'?Math.PI-.02:1.73;
    if(!free){cam.position.copy(eye);ctrl.target.copy(target);cam.lookAt(target)}
    ctrl.update();
    const depth=cam.position.distanceTo(ctrl.target);
    cam.fov=special?T.MathUtils.radToDeg(2*Math.atan(.30573*factor)):34;cam.near=depth*.002;cam.far=Math.max(depth*30,90);
    let shiftX=clean||phone?0:(w-viewWidth)*.5,shiftY=clean?0:phone?-(h*.5-(h*.205+62)):-22;
    cam.setViewOffset(w,h,-shiftX,-shiftY,w,h);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    if(back){
       back.position.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),depth*2.4);
       back.quaternion.copy(cam.quaternion);back.scale.setScalar(depth*2.3)
    }
    s.view={mark,phone,viewWidth,viewHeight,centerY:h*.5+shiftY,centerX:w*.5+shiftX};
    return {sc,dist:depth,key}
 }
 return {render}

}
