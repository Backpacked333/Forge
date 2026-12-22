// The fixture generator and holdout set contain synthetic single parts only.
// Labels describe generator family, independent of dimensions and materials.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {classifyForm,extractForm,formInfo} from './form-model.js';
import assert from 'node:assert/strict';
let seed=43812;
function random(){seed=Math.imul(1664525,seed)+1013904223|0;return(seed>>>0)/4294967296}
const range=(a,b)=>a+random()*(b-a),int=(a,b)=>Math.floor(range(a,b+1)),TAU=2*Math.PI;
const V=(x,y)=>new T.Vector2(x,y);
function extrude(shape,depth,bevel=0){
 return new T.ExtrudeGeometry(shape,{depth,curveSegments:int(5,14),bevelEnabled:!!bevel,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel})
    .rotateX(-Math.PI/2).center()
}
function bore(s,x,y,r){
 const p=new T.Path();p.absarc(x,y,r,0,TAU,true);s.holes.push(p)
}
function plinth(){
 // Build the upper and lower surfaces separately around a raised annular boss.
 const w=range(.52,1.1),r=range(.26,.404),ri=range(.05,r*.74),base=range(.084,.31),boss=range(.12,.345);
 const fillet=range(.08,.29),holeR=range(.031,.088),n=int(7,16)*2;
 const pts=[];
 for(let top of [false,true]){
   const s=new T.Shape();
   s.moveTo(-w+fillet,-.5);s.lineTo(w-fillet,-.5);s.quadraticCurveTo(w,-.5,w,-.5+fillet);
   s.lineTo(w,.5-fillet);s.quadraticCurveTo(w,.5,w-fillet,.5);
   s.lineTo(-w+fillet,.5);s.quadraticCurveTo(-w,.5,-w,.5-fillet);
   s.lineTo(-w,-.5+fillet);s.quadraticCurveTo(-w,-.5,-w+fillet,-.5);
   bore(s,0,0,top?r:ri);
   for(let x of [-w+.113,w-.113])for(let y of [-.381,.381])bore(s,x,y,holeR);
   const g=new T.ExtrudeGeometry(s,{depth:base,curveSegments:n/2,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,-base,0);
   const a=g.getAttribute('position').array;
   for(let i=0;i<a.length;i+=9){
      const cap=Math.max(Math.abs(a[i+1]),Math.abs(a[i+4]),Math.abs(a[i+7]))<1e-6;
      if(top===cap)for(let k=0;k<9;k++)pts.push(a[i+k])
   }
   g.dispose()
 }
 const path=[[r,0],[r,boss],[ri,boss],[ri,0]].map(p=>V(...p));
 const bossGeo=new T.LatheGeometry(path,n).toNonIndexed();
 pts.push(...bossGeo.getAttribute('position').array);
 bossGeo.dispose();
 return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)).center();
}
function plateOrBlock(plate){
 if(!plate&&random()<.24)return plinth();
 const w=range(1,2.8),d=1,h=plate?range(.018,.20):range(.21,1.7);
 const r=random()<.65?range(0,.18):0,hw=w*.5;
 let g,s=new T.Shape(),form=int(0,10);
 if(form===0)return new T.BoxGeometry(w,h,d);
 if(form===1)return new RoundedBoxGeometry(w,h,d,int(1,3),Math.min(h*.14,range(.01,.125)));
 if(form===2){
   s.moveTo(-hw,-.5);s.lineTo(hw,-.5);s.lineTo(hw,-.22);s.lineTo(-hw*.1,-.22);
   s.lineTo(-hw*.1,.5);s.lineTo(-hw,.5);s.closePath();
   if(random()<.5)bore(s,hw*.63,-.36,.062);
 }else{
   s.moveTo(-hw+r,-.5);s.lineTo(hw-r,-.5);s.quadraticCurveTo(hw,-.5,hw,-.5+r);
   s.lineTo(hw,.5-r);s.quadraticCurveTo(hw,.5,hw-r,.5);
   if(form===3){
     s.lineTo(hw*.24,.5);s.lineTo(hw*.24,.21);s.lineTo(-hw*.24,.21);s.lineTo(-hw*.24,.5)
   }
   s.lineTo(-hw+r,.5);s.quadraticCurveTo(-hw,.5,-hw,.5-r);
   s.lineTo(-hw,-.5+r);s.quadraticCurveTo(-hw,-.5,-hw+r,-.5);s.closePath();
   if(form>3)bore(s,0,0,range(.06,.27));
   if(form>7)for(let px of [-1,1]){
     const n=int(2,6),rad=range(.016,.056);
     for(let i=1;i<=n;i++)bore(s,px*hw*.68,-.225+.45*i/(n+1),Math.min(rad,.195/(n+1)));
   }
   let hole=range(.024,.097);
   for(let x of [-.72*hw,.72*hw])for(let y of [-.31,.31])bore(s,x,y,hole)
 }
 g=extrude(s,h,random()<.25?Math.min(.006,h*.085):0);
 return g
}
function turned(){
 const h=range(.12,3),r=range(.5,1.35),form=int(0,5),n=int(18,66);
 if(!form)return new T.CylinderGeometry(r,r,h,n);
 if(form===1)return new T.CylinderGeometry(r,r*range(.55,1),h,n);
 if(form<4){
    const s=new T.Shape();s.absarc(0,0,r,0,TAU,false);
    bore(s,0,0,r*range(.1,.47));
    let a=int(3,10),u=range(.036,.101);
    for(let j=0;j<a;j++)bore(s,.763*r*Math.cos(j*TAU/a),.763*r*Math.sin(j*TAU/a),u*r);
    return extrude(s,h,random()<.3?.01:0)
 }
 const sh=range(.28,.74)*r,ri=range(.05,.85)*sh;
 const path=[[ri,0],[r,0],[r,h*.17],[sh,h*.17],[sh,h*.8],[r*.9,h*.8],[r*.9,h],[ri,h],[ri,0]].map(p=>V(...p));
 return new T.LatheGeometry(path,n).center()
}
function rotor(){
   // Vary radial fin density, body taper and angular twist on a hollow core.
   const s=new T.Shape(),n=int(5,18),h=range(.2,.85),twist=range(.13,1.05);
   const r=range(.215,.51),d=range(.03,.15),a=TAU/n;
   for(let i=0;i<n;i++){
      for(let [turn,R] of [[0,r],[.15,r],[.27,1],[.27+d,1],[.22+d,r]]){
         let theta=(i+turn)*a;
         s[i===0&&turn===0?'moveTo':'lineTo'](R*Math.cos(theta),R*Math.sin(theta))
      }
   }
   s.closePath();bore(s,0,0,r*range(.2,.84));
   const geom=new T.ExtrudeGeometry(s,{depth:h,steps:6,curveSegments:7,bevelEnabled:false}).rotateX(-Math.PI/2).center();
   const attr=geom.attributes.position,k=range(.036,.21);
   for(let i=0;i<attr.count;i++){
      let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),phi=y/h*twist,rr=1+k*y/h;
      attr.setXYZ(i,(Math.cos(phi)*x-Math.sin(phi)*z)*rr,y,(Math.cos(phi)*z+Math.sin(phi)*x)*rr)
   }
   return geom
}
function complex(){
 if(random()<.25)return rotor();
 const form=int(0,5);
 if(!form)return new T.TorusKnotGeometry(.83,range(.075,.38),48,int(6,12));
 if(form===1)return new T.TorusGeometry(1,range(.15,.52),int(9,18),32);
 if(form===2)return new T.IcosahedronGeometry(1,int(0,2)).scale(1,range(.49,1.26),range(.78,1.53));
 if(form===3)return new T.SphereGeometry(1,int(12,48),int(9,22)).scale(1,range(.72,1.38),range(.7,1.4));
 const geom=new T.BoxGeometry(1.8,1,1,8,8,8),attr=geom.getAttribute('position'),a=range(.5,2.4),b=range(.06,.32);
 for(let i=0;i<attr.count;i++){
   let x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
   attr.setXYZ(i,x,Math.cos(x*a)*y+Math.sin(x*a)*z+b*x*x,Math.cos(x*a)*z-Math.sin(x*a)*y)
 }
 return geom
}
function sample(key){
 const g=key==='complex'?complex():key==='round'?turned():plateOrBlock(key==='plate');
 if(random()<.65)g.rotateX(random()*TAU).rotateY(random()*TAU).rotateZ(random()*TAU);
 return g
}
const families=['plate','block','round','complex'];
if(process.argv.includes('--generate')){
 const count=+process.argv[3]||480;
 for(let key of families)for(let i=0;i<count;i++){
    const g=sample(key);console.log(JSON.stringify([key,extractForm(g,false)]));g.dispose();
 }
}else{
 const s=new T.Shape();s.absarc(0,0,1,0,TAU,false);bore(s,0,0,.33);
 for(let x of [-.55,.55])for(let z of [-.55,.55])bore(s,x,z,.09);
 const flange=extrude(s,.23);
 assert.equal(extractForm(flange).throughHoles,5);
 assert.equal(extractForm(flange).hidden,0);
 const fixtures=[[new T.BoxGeometry(2,.1,1),'plate'],[new T.BoxGeometry(1,1,1),'block'],
   [new T.CylinderGeometry(.8,.8,2,64),'round'],[flange,'round'],[new T.TorusKnotGeometry(),'complex']];
 for(let [g,label] of fixtures){
   for(let i=0;i<12;i++){
     let mesh=g.clone().rotateY(i*.217).rotateX(i*.119).rotateZ(i*.438).translate(.4,-.7,.83);
     if(i%2)mesh.scale(-1,1,1);
     const {key,scores,features}=classifyForm(mesh);
     for(let v of Object.values(features))assert.ok(Number.isFinite(v));
     assert.ok(Math.abs(1-Object.values(scores).reduce((s,u)=>s+u))<1e-6);
     assert.equal(key,label,'Pose '+i+' '+label+' '+JSON.stringify(features));mesh.dispose()
   }
 }
 seed=20426;
 const test={};
 for(const key of families){
    let hit=0,total=100;
    for(let i=0;i<total;i++){
       const g=sample(key);if(classifyForm(g).key===key)hit++;g.dispose()
    }
    test[key]=hit;assert.ok(hit>=80,key+' '+hit)
 }
 console.log('Local geometric family model · 60 fixture poses passed. Synthetic holdout and independent check /100',formInfo,test)
}
