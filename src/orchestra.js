import * as T from 'three';
import {createLens} from './cad-lens.js';
import {createAtlas} from './atlas.js';
import {createFleetParts} from './fleet-parts.js';
import {createTransit,getTransfers} from './transit.js';
import {createDock} from './loadout.js';
import {createOwnPart} from './own-part12.js';
import {bays} from './dispatch.js';
import {createGrounds,dusk} from './grounds13.js';
import {V,M,B,box,group,mesh,shade,canvas} from './parts.js';
export const hallOrigin=h=>V((h%3-1)*42,0,(Math.floor(h/3)-1)*34);
export function centerOf(n){
 const b=bays[n%18];return hallOrigin(Math.floor(n/18)).add(V(b.x,1.26,b.z))
}
export function createOrchestra(make){


 const stage=make(0x080e13),factory=make(dusk.sky),dock=make(0x17212b);
 let model,atlas,grounds,fleet,transit,own,shipment,custom,deckFrame,fromPos,lastFrame,lastKey='',elapsed=0,fx=[],oldTime=0;
 const ramp=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 stage.environmentIntensity=.84;factory.environmentIntensity=.5;factory.userData.look={haze:.95,dark:0,tint:dusk.tint,reach:.95};dock.environmentIntensity=.75;
 const cad=group();stage.add(cad);
 const glowTex=canvas(512,512,(ctx,w,h)=>{
   let g=ctx.createRadialGradient(w*.53,h*.5,0,w*.5,h*.5,w*.55);
   g.addColorStop(0,'#435962');g.addColorStop(.36,'#23363f');g.addColorStop(.85,'#0a1117');g.addColorStop(1,'#06090d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 });
 const backdrop=mesh(stage,new T.PlaneGeometry(36,25),new T.MeshBasicMaterial({map:glowTex,depthWrite:false,toneMapped:false}));
 backdrop.renderOrder=-5;
 const framer=new T.Group();factory.add(framer);
 const scan=mesh(framer,new T.PlaneGeometry(142,7),new T.MeshBasicMaterial({color:0x13ffce,transparent:true,opacity:.19,side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));scan.rotation.x=-Math.PI/2;scan.renderOrder=12;
 const picking=new T.Raycaster();
 function warm(){
   if(atlas)return;
   atlas=createAtlas(factory);grounds=createGrounds(factory);fleet=createFleetParts(factory);transit=createTransit(factory);own=createOwnPart(factory);
   for(let i=0;i<9;i++){
     let root=group();factory.add(root);root.position.copy(hallOrigin(i));let mat=new T.MeshBasicMaterial({color:0x18fad8,transparent:true,opacity:.6,toneMapped:false,depthWrite:false});
     for(let s of [-1,1]){
        box(root,mat,20*s,.35,1,.21,.16,29.7);box(root,mat,0,.35,s*14.8+1,40.1,.16,.21)
     }
     fx.push({root,mat})
   }
 }
 function cast(x,y,camera,width,height,focus){
    picking.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera);
    let pt=picking.ray.intersectPlane(new T.Plane(V(0,1,0),-1.21),V());
    if(!pt)return -1;
    let ix=Math.round(pt.x/42),iz=Math.round((pt.z-1)/34);
    if(Math.max(Math.abs(ix),Math.abs(iz))>1)return -1;
    let h=(iz+1)*3+ix+1;
    if(focus<0)return h;
    return bays.find(b=>Math.abs(pt.x-42*ix-b.x)<2.85&&Math.abs(pt.z-34*iz-b.z)<2.55)?.i+h*18
 }
 function modelIn(geo){
    if(custom){stage.remove(custom);custom.geometry.dispose();custom.material.dispose()}
    custom=geo?mesh(stage,geo,M(0xc5dedf,.61,.31,{side:T.DoubleSide})):null
 }
 function render(S,camera,control,free,w,h,dt,clean){
    const mode=S.mode,phone=w<=680&&w/h<1,aspect=w/h,live=mode==='production',exit=mode==='dispatch',customMode=mode==='mesh';
    let sc=live?factory:exit?dock:stage,zoom=0,cam,target,dx=clean?0:phone?0:live?.126:.169,dy=clean?0:phone?-.16:-.014;
    let fov=live?37:37.6,extent,dir=V(.39,.74,1).normalize(),t=S.clock,focus=S.focus,selection=S.selected;
    let channel=live?'hall'+focus+':'+(S.leg&&S.minute>(S.leg.start+S.leg.end)*.5?S.leg.to:selection):exit?'dock':customMode?'mesh':'cad';
    if(live){
       warm();
       const all=focus<0,one=selection>=0;
       let time=S.minute;grounds.update(t);
       S.sample.transfers=getTransfers(time,S.plan);atlas.update(time,S.sample,focus);
       fleet.update(time,S.sample,focus,selection);
       S.carts=transit.update(time,S.plan,focus,S.tracking?S.own?'own':S.trace:S.shot?.lot??-1)||[];
       S.mine=own.update(time,S.sample,S.plan.part,S.carts,centerOf,t);
       let reveal=S.released&&S.releaseAge<4.4;
       scan.visible=reveal&&S.releaseAge<2.4;scan.position.set(0,3.4,lerp(-55,56,S.releaseAge/2.4));
       for(let [i,{root,mat}] of fx.entries()){
          let down=i===S.offline;
          mat.color.setHex(down?0xff9653:0x0df3d4);
          mat.opacity=down?.94:reveal?.55+.4*Math.cos(S.releaseAge*4.8-i*.44):.43;
          root.visible=down||S.released&&(reveal||S.hallLoad[i]>0)
       }
       const pitch=one?.94:all?1.03:.84;
       let angle=one?-.44:all?-.22:-.265;
       if(phone&&!one)angle=-.108;
       if(!reduced)angle+=.029*Math.sin(t*.24);
       dir=V(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch));
       target=one?centerOf(selection):all?V(0,1,1.7):hallOrigin(focus).add(V(0,1,1.56));
       extent=one?Math.max(9.0,8.35/aspect):all?Math.max(148,215/aspect):Math.max(49.2,70/aspect);
       if(phone){extent=(one?7.48:all?151:49.7)/aspect;dy=clean?0:-.165}
       if(clean&&!phone)extent*=.92;
       if(S.leg&&one){
          const move=S.carts.find(c=>c.move===S.leg);
          if(move){
             let u=(time-S.leg.start)/(S.leg.end-S.leg.start);
             let f=ramp(u,0,.17)*(1-ramp(u,.84,1));
             target.copy(centerOf(u<.5?S.leg.from:S.leg.to)).lerp(V(move.x,move.y+.55,move.z),f);
             extent*=1+f*.42
          }
       }
    }else if(exit){
       shipment??=createDock(dock);shipment.update(S.p,t);
       let q=T.MathUtils.smootherstep(S.p,.31,.79),run=9.6*Math.pow(T.MathUtils.clamp((S.p-.648)/.352,0,1),1.64);
       dir=V(-6+10*q,2.65,11).normalize();target=V(-1.25+1.4*q+run*.78,1.6,0);
       extent=phone?11.8/aspect:Math.max(7.35,15.8/aspect)
    }else{
       model??=createLens(cad);cad.visible=!customMode;if(custom)custom.visible=customMode;
       if(customMode&&custom)custom.rotation.y=t*.165;
       else model.update(mode,S.p,t,S.useBases);
       target=V(0,0,0);
       extent=phone?Math.max(5,4.5/aspect):Math.max(5.5,7.53/aspect);
       if(mode==='program'||mode==='stock')extent*=1.07;
       if(phone&&!clean){
         if(mode==='stock'){dy=-.192;extent*=1.09}
         if(mode==='submit'||mode==='program'){dy=-.18;extent*=1.06}
         if(w/h>.54)extent*=1+(w/h-.54)*1.4
       }
    }
    zoom=extent*.5/Math.tan(fov*Math.PI/360);
    cam=target.clone().addScaledVector(dir,zoom);
    if(lastKey!==channel){
      fromPos=lastFrame;
      elapsed=!reduced&&lastKey.startsWith('hall')&&live&&!(S.leg&&channel==='hall'+focus+':'+S.leg.to)?0:1;
      lastKey=channel;
    }
    if(!free&&elapsed<1&&fromPos){
       elapsed=Math.min(1,elapsed+dt*1.03);
       let k=elapsed**3*(10+elapsed*(-15+elapsed*6));
       const spread=fromPos.aim.distanceTo(target);
       let lastD=fromPos.eye.distanceTo(fromPos.aim);
       target.lerp(fromPos.aim,1-k);
       let length=Math.exp(lerp(Math.log(lastD),Math.log(zoom),k));
       let head=fromPos.eye.clone().sub(fromPos.aim).normalize().lerp(dir,k).normalize();
       cam.copy(target).addScaledVector(head,length);cam.y+=Math.sin(k*Math.PI)*Math.min(spread*.5,18)
    }
    if(!free){camera.position.copy(cam);camera.lookAt(target);control.target.copy(target)}
    else elapsed=1;
    control.maxDistance=live?1700:exit?84:41;
    control.minDistance=live?2.2:exit?2:1.23;
    control.enablePan=live;control.screenSpacePanning=false;
    control.minPolarAngle=.015;control.maxPolarAngle=live||exit?1.48:3.08;control.enableRotate=true;
    control.update();
    let dist=camera.position.distanceTo(control.target);
    camera.near=live?Math.max(.07,dist*.002):.012;camera.far=live?Math.max(325,dist+400):225;camera.fov=fov;
    camera.setViewOffset(aspect*1000,1000,-dx*aspect*1000,-dy*1000,aspect*1000,1000);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(!exit&&!live){
       backdrop.quaternion.copy(camera.quaternion);
       backdrop.position.copy(camera.position).addScaledVector(camera.getWorldDirection(V()),dist+9);
       backdrop.scale.setScalar((dist+9)*.085)
    }
    lastFrame={eye:camera.position.clone(),aim:control.target.clone()};S.settled=elapsed>=.92;
    return {sc,dist,live,cast:(x,y,f)=>cast(x,y,camera,w,h,f)}
 }
 return {render,modelIn,warm}

}
