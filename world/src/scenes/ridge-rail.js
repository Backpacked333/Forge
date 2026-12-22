import * as T from 'three';
// One long flowing camera move, as a list of places to be and when. Used by It
// stopped and Turning again. Each key: {t, eye, look, fov, arm, wide}. arm is how
// far ahead the pivot sits when the visitor leans, wide is the angle that must
// still fit across a phone.
const clamp=T.MathUtils.clamp,V=a=>a.isVector3?a.clone():new T.Vector3(...a);
export function makeRail(ctx){
 const shot={eye:new T.Vector3(),at:new T.Vector3(0,0,-1),fov:40,near:.05,far:100,free:0,under:1,tall:0,shift:[0,0]},cur={eye:new T.Vector3(0,0,1),look:new T.Vector3(),fov:40,arm:1,wide:0},n=new T.Vector3();let run=null;
 const fields=['fov','arm','wide'],fill=k=>({t:0,fov:cur.fov,arm:cur.arm,wide:0,...k,eye:V(k.eye),look:V(k.look)});
 function put(){const a=innerWidth/innerHeight,tall=clamp((1.45-a)/1,0,1);let f=cur.fov;if(cur.wide&&a<1.5)f=Math.max(f,2*Math.atan(Math.tan(cur.wide*Math.PI/360)/a)*180/Math.PI);shot.fov=f/(1+tall*.18);shot.eye.copy(cur.eye);n.copy(cur.look).sub(cur.eye).normalize();shot.at.copy(cur.eye).addScaledVector(n,cur.arm)}
 // Smooth through every key, at rest at both ends.
 const mixv=(o,a,b,c,d,u,h,p,q)=>{const u2=u*u,u3=u2*u,h1=2*u3-3*u2+1,h2=u3-2*u2+u,h3=-2*u3+3*u2,h4=u3-u2;o.set(0,0,0).addScaledVector(a,h1).addScaledVector(b,h3).addScaledVector(c,h2*h).addScaledVector(d,h4*h)};
 const slope=(K,i,f)=>{if(i<=0||i>=K.length-1)return new T.Vector3();const a=K[i-1],b=K[i+1];return b[f].clone().sub(a[f]).divideScalar(b.t-a.t).multiplyScalar(K[i].pace??1)};
 function pose(K,t){let i=0;while(i<K.length-2&&t>K[i+1].t)i++;const a=K[i],b=K[i+1],h=b.t-a.t,u=clamp((t-a.t)/h,0,1);
  for(const f of ['eye','look'])mixv(cur[f],a[f],b[f],a['d'+f],b['d'+f],u,h);const e=u*u*(3-2*u);for(const f of fields)cur[f]=a[f]+(b[f]-a[f])*e}
 const R={shot,cur,get busy(){return !!run},get left(){return run?run.K.at(-1).t-run.t:0},
  hold(k,range){run=null;Object.assign(cur,fill(k));if(range)[shot.near,shot.far]=range;put();ctx.eye.cut(shot)},
  range(a,b){shot.near=a;shot.far=b},
  // Starts from wherever the camera is now.
  play(keys,{then,marks=[]}={}){const K=[fill({t:0,eye:cur.eye,look:cur.look,fov:cur.fov,arm:cur.arm,wide:cur.wide}),...keys.map(fill)];for(let i=0;i<K.length;i++){K[i].deye=slope(K,i,'eye');K[i].dlook=slope(K,i,'look')}run={K,t:0,then,marks:marks.map(m=>[...m])};if(ctx.still){const r=run;run=null;pose(K,K.at(-1).t);put();ctx.eye.cut(shot);for(const m of r.marks)m[1]();r.then?.()}},
  stop(){run=null},
  update(dt){if(run){const r=run;r.t+=dt;pose(r.K,Math.min(r.t,r.K.at(-1).t));for(const m of r.marks)if(!m.done&&r.t>=m[0]){m.done=1;m[1]()}const h=ctx.eye.hand;if(!h.held){const k=Math.exp(-dt*2.5);h.x*=k;h.y*=k}if(r.t>=r.K.at(-1).t&&run===r){run=null;r.then?.()}}put()},
  drift(eye,look,k,dt){if(run)return;const e=1-Math.exp(-dt*k);cur.eye.lerp(V(eye),e);cur.look.lerp(V(look),e)}
 };return R
}
