import * as T from 'three';
// A camera on a heavy arm. It glides between named shots, leans a little with
// the pointer, and lets the visitor swing it by hand within limits.
const V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,damp=T.MathUtils.damp;
export function makeCamera(){
 const cam=new T.PerspectiveCamera(35,1,.05,200),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const now={eye:V(0,1,5),at:V(),fov:35,focus:0},from={eye:V(),at:V(),fov:35},hand={x:0,y:0,vx:0,vy:0,held:false},lean={x:0,y:0},want={x:0,y:0};let shot={eye:V(0,1,5),at:V(),fov:35},k=1,dur=1,limits={x:.6,y:.35,zoom:.3},zoom=0,wantZoom=0;
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,off=V(),sph=new T.Spherical(),A=new T.Spherical(),B=new T.Spherical(),va=V(),vb=V();
 let push=0;
 const C={cam,now,hand,push:0,words:.37,get moving(){return k<1},get shot(){return shot},
  cut(s){shot=s;k=1;hand.x=hand.y=hand.vx=hand.vy=0;zoom=wantZoom=0;now.eye.copy(s.eye);now.at.copy(s.at);now.fov=s.fov},
  go(s,seconds=2.4){if(still||seconds<=0)return C.cut(s);from.eye.copy(now.eye);from.at.copy(now.at);from.fov=now.fov;shot=s;k=0;dur=seconds},
  limit(l){limits={x:.6,y:.35,zoom:.3,...l}},
  drag(dx,dy){hand.vx=-dx*2.2;hand.vy=-dy*1.6;hand.x+=hand.vx;hand.y+=hand.vy},
  zoom(d){wantZoom=clamp(wantZoom+d,-limits.zoom,limits.zoom)},
  point(x,y){want.x=x;want.y=y},
  // Shots are framed for a wide screen; a tall one steps back and looks lower.
  update(dt,aspect){
   if(k<1)k=Math.min(1,k+dt/dur);const e=ease(k);
   if(k<1){va.copy(from.eye).sub(from.at);vb.copy(shot.eye).sub(shot.at);A.setFromVector3(va);B.setFromVector3(vb);let dth=B.theta-A.theta;if(dth>Math.PI)dth-=2*Math.PI;if(dth<-Math.PI)dth+=2*Math.PI;
    now.at.lerpVectors(from.at,shot.at,e);sph.set(Math.exp(T.MathUtils.lerp(Math.log(A.radius),Math.log(B.radius),e)),A.phi+(B.phi-A.phi)*e,A.theta+dth*e);now.eye.setFromSpherical(sph).add(now.at);now.fov=T.MathUtils.lerp(from.fov,shot.fov,e)}
   else{now.eye.copy(shot.eye);now.at.copy(shot.at);now.fov=shot.fov}
   if(!hand.held){hand.x+=hand.vx*=Math.exp(-dt*5);hand.y+=hand.vy*=Math.exp(-dt*5);const pull=Math.exp(-dt*(shot.free?0:.35));hand.x*=pull;hand.y*=pull}
   hand.x=clamp(hand.x,-limits.x,limits.x);hand.y=clamp(hand.y,-limits.y,limits.y);zoom=damp(zoom,wantZoom,6,dt);
   lean.x=damp(lean.x,still?0:want.x,2.2,dt);lean.y=damp(lean.y,still?0:want.y,2.2,dt);
   off.copy(now.eye).sub(now.at);sph.setFromVector3(off);sph.theta+=hand.x-lean.x*.05;sph.phi=clamp(sph.phi+hand.y-lean.y*.03,.08,shot.under?3:1.56);
   const tall=clamp((1.45-aspect)/1,0,1);sph.radius*=(1+zoom)*(1+tall*(shot.tall??.75));
   cam.position.setFromSpherical(sph).add(now.at);// Words down the left side: a narrow window gives them more of the picture, so step aside and widen.
   const more=C.words?clamp(C.words-.37,0,.14):0;cam.fov=now.fov*(1+tall*.18)*(1+more*1.6);cam.aspect=aspect;cam.near=shot.near??Math.max(.01,sph.radius*.02);cam.far=shot.far??sph.radius*60;
   cam.lookAt(now.at);
   // Leave room for the words on the left: shift the picture instead of turning the lens.
   push=damp(push,C.push,5,dt);const sx=-push+(C.words?.105+(shot.shift?.[0]??0)+more*.55:0),sy=(shot.shift?.[1]??0)+(C.words?0:tall*((shot.up??0)-.12));cam.setViewOffset(1000*aspect,1000,-sx*1000*aspect,sy*1000,1000*aspect,1000);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   now.focus=damp(now.focus||sph.radius,shot.focus?.()??sph.radius,5,dt)
  }};
 return C
}
export const shotOf=(eye,at,fov=35,more={})=>({eye:new T.Vector3(...eye),at:new T.Vector3(...at),fov,...more});
