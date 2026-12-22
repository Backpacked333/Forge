import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createHousing} from './housing7.js';

const {sin,cos,PI}=Math, tau=2*PI, V=(...x)=>new T.Vector3(...x);
const smooth=T.MathUtils.smootherstep, mix=T.MathUtils.lerp;
const sat=t=>Math.min(1,Math.max(0,t)),u=(t,a,b)=>sat((t-a)/(b-a));
const pinAngles=[20,140,260].map(n=>n*PI/180);
export function processStep(p){
  return p<.14?'clamp':p<.24?'approach':p<.54?'bore':p<.6?'exchange':p<.77?'dowel':p<.94?'probe':'release';
}
const contactStart=-PI/2;
function motion(p){
 const stage=processStep(p), d=3*u(p,.6,.77), index=Math.min(2,Math.floor(d)),f=d-index;
 const arc=u(p,.24,.54), probe=4*u(p,.82,.94), sample=Math.min(3,Math.floor(probe));
 let a=contactStart+arc*tau,r=42.5,y=76,tool=0,cut=false,check=false;
 if(p<.57){
   y=76-94*smooth(p,.14,.24)+150*smooth(p,.54,.568);
   r-=8*(1-smooth(p,.216,.24))+9*smooth(p,.54,.548);
   cut=stage==='bore';
 }else if(p<.795){
   tool=1; a=pinAngles[index];
   r=54; y=132-111*smooth(p,.578,.6)+111*smooth(p,.77,.792);
   if(!index){
     const v=smooth(p,.57,.60);
     a=mix(contactStart,pinAngles[0],v);r=mix(33.5,54,v)
   }
   // Traverse between holes after clearing the top face.
   if(index<2)a=mix(pinAngles[index],pinAngles[index+1],smooth(f,.70,1));
   y-=12*(smooth(f,.02,.37)-smooth(f,.47,.68));
   cut=y<15&&stage==='dowel';
 }else{
   tool=2;
   const w=probe-sample;
   a=(sample+smooth(w,.65,1)*(sample<3?1:0))*PI/2+PI*.25;
   r=35+11.5*(smooth(w,.02,.32)-smooth(w,.47,.63));
   y=132-133*smooth(p,.797,.82)+77*smooth(p,.94,.98);
   if(p<.82){a=mix(pinAngles[2],a,smooth(p,.795,.812));r=mix(54,35,smooth(p,.795,.812))}
   check=w>=.32&&w<=.47;
 }
 return {stage,a,r,x:r*cos(a),z:r*sin(a),y,tool,cut,check,arc,index,f,sample,probe}
}

// The thin annulus is the actual half-millimetre radial allowance. Each
// column is contiguous in the buffer so scrubbing never accumulates error.
function allowance(){
 const n=720,arr=[];
 const profile=[[48,-18],[48,14.5],[48.5,15],[49,15],[48.5,14.5],[48.5,-18]];
 function col(i){const a=contactStart+tau*i/n;return profile.map(([r,y])=>[r*cos(a),y,r*sin(a)])}
 for(let i=0;i<n;i++){
   const a=col(i),b=col(i+1);
   for(let j=0;j<5;j++)arr.push(...a[j],...b[j],...b[j+1],...a[j],...b[j+1],...a[j+1]);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();
 return {g,select:t=>{let start=30*Math.round(n*t);g.setDrawRange(start,30*n-start)}}
}
// Three helical cutting edges. Position of the tip is the nominal end plane.
function flute(r,h,turn,n){
 const g=new T.BufferGeometry(),a=[],steps=72;
 function edge(k,i,inside){
    const angle=k*tau/n+turn*tau*i/steps+(inside?.68:0);
    return [cos(angle)*r*(inside?.58:1),h*i/steps,sin(angle)*r*(inside?.58:1)]
 }
 for(let k=0;k<n;k++)for(let i=0;i<steps;i++)for(const s of [-1,1]){
    const A=edge(k,i,false),B=edge(k,i+1,false),C=edge(k,i,true),D=edge(k,i+1,true);
    const offset=s<0?-1.2:0;
    for(let v of [C,D]){let x=v[0],z=v[2];v[0]=x*cos(offset)-z*sin(offset);v[2]=x*sin(offset)+z*cos(offset)}
    a.push(...A,...B,...D,...A,...D,...C)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();return g
}
function plate(p,text,x,y,z,w,h){
 if(typeof document==='undefined'||!document.createElement)return;
 const c=document.createElement('canvas');c.width=512;c.height=96;
 const ctx=c.getContext('2d');ctx.fillStyle='#0b121b';ctx.fillRect(0,0,512,96);
 ctx.fillStyle='#3cdbc4';ctx.fillRect(0,0,9,96);
 ctx.font='bold 56px monospace';ctx.fillStyle='#c6d7e4';ctx.textAlign='center';ctx.fillText(text,260,68,469);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.userData.oneOff=true;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));o.position.set(x,y,z);p.add(o);
 return o
}
export function createProcess7(parent){
 const mat=(color,metalness=.66,roughness=.34,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts});
 const gun=mat(0x354550),coal=mat(0x14212b,.41,.42),ebony=mat(0x071018,.25,.41),inox=mat(0x85959f,.84,.31),nickel=mat(0xa4abb3,.82,.25),
    gold=mat(0xa98040,.74,.24),edge=mat(0xe0cb9b,.75,.21,{side:T.DoubleSide}),polish=mat(0xc5d3da,.93,.16),
    bare=mat(0x6b8699,.74,.34,{side:T.DoubleSide}),paint=mat(0xb3c1c9,.33,.32),
    turquoise=mat(0x00ad96,.49,.34),
    mint=new T.MeshBasicMaterial({color:new T.Color(.05,2,1.48)}),
    lamp=new T.MeshBasicMaterial({color:new T.Color(2.7,3.1,3.4)}),
    amber=new T.MeshBasicMaterial({color:new T.Color(3,1.04,.065)}),
    ruby=mat(0xee0040,.27,.14,{emissive:0x8c002b});
 const node=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const root=node(parent);root.name='RX-5 finishing cell';
 const body=node(root),axes=node(root),deck=node(root);
 function put(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
 function box(p,m,x,y,z,w,h,d,b=0){return put(p,b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),m,x,y,z)}
 function cyl(p,m,x,y,z,r,h,n=40,top=r){return put(p,new T.CylinderGeometry(top,r,h,n),m,x,y,z)}
 function rim(p,m,x,y,z,r,d,n=112){return put(p,new T.TorusGeometry(r,d,6,n),m,x,y,z).rotateX(PI/2)}
 function bolt(p,x,y,z,r=3){
    cyl(p,ebony,x,y+.05,z,r*1.21,.31,20);
    cyl(p,inox,x,y+.46,z,r,.8,20);
    cyl(p,ebony,x,y+.90,z,r*.53,.1,6);
 }
 function merge(g){
   const byMaterial=new Map();
   for(const item of g.children.slice()){
     if(!item.isMesh||item.material.map)continue;
     item.updateMatrix();
     const copy=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone();
     copy.applyMatrix4(item.matrix);copy.deleteAttribute('uv');
     if(!byMaterial.has(item.material))byMaterial.set(item.material,[]);
     byMaterial.get(item.material).push(copy);
     g.remove(item);item.geometry.dispose()
   }
   for(const [m,geos] of byMaterial){
     const q=mergeGeometries(geos);put(g,q,m);
     for(const temp of geos)temp.dispose()
   }
 }
 // Stainless way covers, baffles and a ribbed bed in a sealed enclosure.
 box(deck,ebony,0,-129,0,1080,66,960);
 for(let i=-12;i<=12;i++){
   let x=i*32;
   box(deck,gun,x,-93,0,29,36,775,1.1);
   box(deck,inox,x,-73,0,30,5,775,.45);
   for(let s of [-1,1])box(deck,gun,x+12*s,-70.49,0,.4,.04,765)
 }
 for(let s of [-1,1]){
   box(deck,coal,432*s,82,0,24,531,930,3);
   box(deck,gun,408*s,88,0,24,504,834,1.8);
   box(deck,turquoise,394*s,48,0,4,3,832);
   for(let j=0;j<5;j++){
     box(deck,coal,s*391,202,-320+j*160,8,28,138,1);
     box(deck,lamp,s*386,202,-320+j*160,3,16,122,1);
   }
   for(let i=0;i<13;i++){
     box(deck,coal,s*191,-54,-359+i*57,42,6,45,1.2);
     for(let j=0;j<6;j++)box(deck,inox,s*191,-50,-375+i*57+j*6,39,2,2,.32)
   }
 }
 for(let i=0;i<18;i++){
   box(deck,i%2?gun:coal,0,-106+i*28,-348+i*.81,833,28,20,1.1);
   box(deck,inox,0,-99+i*28,-337+i*.81,817,2.2,3,.52)
 }
 for(let x of [-250,250]){
   box(deck,ebony,x,75,-290,74,455,36,3);
   box(deck,inox,x,67,-266,66,455,13,1);
   box(deck,lamp,x,70,-258,23,390,5);
 }
 // Indexed scroll chuck and radial tracks. Top plate y=-34. Work rests on 3 pads at -26.
 cyl(deck,ebony,0,-64,0,145,13,112);
 cyl(deck,gun,0,-55,0,142,6,112);
 cyl(deck,coal,0,-49,0,131,12,112);
 cyl(deck,inox,0,-39,0,127,10,112);
 cyl(deck,gun,0,-33,0,55,3,112);
 cyl(deck,ebony,0,-31,0,29,1,80);
 for(let r of [32,38,44,51,56,61,67,80,90,103,115,123,126]){
   rim(deck,ebony,0,r<=51?-31.45:-34,0,r,.23);
   rim(deck,polish,0,r<=51?-31.45:-34,0,r-.6,.13)
 }
 for(let i=0;i<72;i++){
   const a=i*tau/72;
   box(deck,gun,119*cos(a),-33.83,119*sin(a),i%3===0?6:3,.24,.54).rotation.y=-a;
   if(i%6===0)bolt(deck,108*cos(a),-33.84,108*sin(a),3.65);
 }
 const jaws=[];
 for(let i=0;i<3;i++){
   const a=(i+.5)*tau/3-.38;
   const base=node(deck);base.rotation.y=-a;
   box(base,ebony,87,-33,0,82,2.1,35,.56);
   for(const s of [-1,1]){
     box(base,polish,88,-31.4,13*s,74,1.2,4.5);
     box(base,gun,88,-31.1,9.9*s,74,.6,1);
   }
   box(base,inox,50,-28.5,0,11,5,20,.9);
   box(base,ebony,50,-26.1,0,6,.21,17);
   const j=node(base);jaws.push(j);
   box(j,gun,87,-28,0,55,6,28,.87);
   box(j,coal,86,-22,0,56,8,31,1.1);
   box(j,gun,89,-16,0,47,6,28,1.3);
   box(j,nickel,75,-13,0,21,2.6,28,.64);
   for(let k=0;k<2;k++)bolt(j,79+19*k,k?-13:-11.69,0,4.3);
   for(let k=0;k<8;k++)box(j,ebony,92+2.8*k,-12.98,10,1,.4,5);
   box(j,mint,107,-12.9,0,2,.14,7);
   // The jaw nose is an arc cut to the part's rear 59 mm radius.
   const jaw=new T.Shape();
   jaw.moveTo(71,-15);jaw.lineTo(71,15);
   for(let k=15;k>=-15;k--)jaw.lineTo(Math.sqrt(59*59-k*k),k);
   jaw.closePath();
   const nose=new T.ExtrudeGeometry(jaw,{depth:5.6,bevelEnabled:false}).rotateX(-PI/2);
   put(j,nose,nickel,0,-24.92,0);
   for(let k of [-1,1])bolt(j,63,-19.3,10*k,2.1);
   merge(j);merge(base)
 }
 plate(deck,'FORGE  |  RX5',0,-33.7,101,52,10)?.rotateX(-PI/2);
 merge(deck);

 // A common semi-finished shell. The annular skin and three dowel plugs
 // close only the surfaces that are different between stock and final CAD.
 const housing=createHousing('final');body.add(housing);
 const skin=allowance();put(body,skin.g,bare);
 const plugs=pinAngles.map((a,i)=>{
   const plug=node(body,54*cos(a),9,54*sin(a));
   cyl(plug,bare,0,2.925,0,1.5,5.85,32);
   cyl(plug,bare,0,5.93,0,1.5,.16,32,1.65);
   return plug
 });
 const carriage=node(axes),toolchanger=node(axes);
 const tools=[0,1,2].map(k=>{
   let tool=node(axes);
   // Automatic interchangeable short taper and drawbar seats
   cyl(tool,gun,0,47,0,13,7,60);
   cyl(tool,nickel,0,44,0,12.1,1.4,60);
   cyl(tool,ebony,0,48,0,13.1,.92,60);
   cyl(tool,polish,0,51,0,14,2,60);
   cyl(tool,k===2?mint:gold,0,46,0,13.08,.64,48);
   if(k===2){
      cyl(tool,ebony,0,35,0,11,15,48);
      cyl(tool,inox,0,25,0,5,7,40,11);
      cyl(tool,paint,0,19.5,0,4,5);
      cyl(tool,ebony,0,18.6,0,4.09,.87);
      cyl(tool,paint,0,9.4,0,.75,17.6,24);
      cyl(tool,polish,0,3,0,1,4,24);
      put(tool,new T.SphereGeometry(2,30,16),ruby);
      for(let i=0;i<6;i++){
        let a=i*tau/6;
        put(tool,new T.SphereGeometry(1.32,10,6),mint,10.8*cos(a),33,10.8*sin(a));
      }
   }else{
      const r=k===0?6:1.5,h=k===0?35.3:12;
      cyl(tool,inox,0,k===0?41:36,0,k===0?8:7,k===0?5:15,56,k===0?12:11);
      if(k===1){
        cyl(tool,coal,0,26.5,0,7.8,6,10);
        cyl(tool,polish,0,23.6,0,5.4,.6,30);
      }
      cyl(tool,nickel,0,h/2+.2,0,r*.64,h,36);
      put(tool,flute(r,h,k===0?.61:.86,k===0?3:2),edge);
      const height=k===0?6:13;
      cyl(tool,polish,0,h+height/2,0,r,height,30);
      for(let q=0;q<3;q++){
        let a=q*tau/3;
        box(tool,gold,r*.55*cos(a),.20,r*.55*sin(a),r*.89,.4,r*.25,.05).rotation.y=-a;
      }
   }
   merge(tool);return tool
 });
 // Fixed nose, coolant block, drive body and moving Z ways.
 for(let [y,h,r,m] of [[54,4,17,coal],[57,4,19,polish],[65,13,20,gun],[71,1.8,21,nickel],[76,8,22,ebony],[81,1.6,22.3,mint],[92,20,24,nickel],[112,21,25,coal],[146,54,31,paint],[174,4,31,ebony],[191,30,29,inox],[220,34,33,gun]]){
   cyl(carriage,m,0,y,0,r,h,60)
 }
 for(let k=0;k<12;k++){
   const a=tau*k/12;
   box(carriage,ebony,24*cos(a),94,24*sin(a),1.9,12,3.25,.41).rotation.y=-a;
   cyl(carriage,gun,17*cos(a),55,17*sin(a),1.12,2,8)
 }
 plate(carriage,'FORGE',0,128,31.13,17,4);
 for(let s of [-1,1]){
   // Flexible air lines follow the spindle nose, ending above the rim.
   const points=[V(23*s,116,-11),V(35*s,104,-19),V(36*s,79,-16),V(22*s,65,-6),V(14*s,56,0)];
   let curve=new T.CatmullRomCurve3(points);
   put(carriage,new T.TubeGeometry(curve,32,2.45,8,false),coal);
   for(let i=1;i<18;i++){
     const v=i/18,location=curve.getPointAt(v);
     cyl(carriage,gun,...location.toArray(),3.21,1.9,10).quaternion.setFromUnitVectors(V(0,1,0),curve.getTangentAt(v))
   }
   const nozzle=cyl(carriage,gold,15.1*s,54,-3,1.5,7,12,3);
   nozzle.rotation.z=-s*.45;
 }
 box(carriage,coal,0,195,-83,86,162,108,4);
 for(let s of [-1,1]){
   box(carriage,gun,s*36,193,-29,11,152,15,1.4);
   box(carriage,inox,s*36,193,-21,5,136,2,.8);
 }
 merge(carriage);
 // Taper exchange temporarily retracts above the opening, out of camera.
 box(toolchanger,coal,0,222,-145,148,470,46,5);
 for(let s of [-1,1]){
   box(toolchanger,inox,45*s,222,-120,13,459,9,1.6);
   box(toolchanger,gun,45*s,222,-113,11,455,4,1.2);
   for(let k=0;k<17;k++)bolt(toolchanger,45*s,k*27, -113,2)
 }
 box(toolchanger,gun,0,245,-188,779,93,52,4);
 box(toolchanger,inox,0,215,-161,759,12,3);
 box(toolchanger,coal,0,232,-160,759,7,4);
 for(let i=0;i<8;i++)box(toolchanger,ebony,0,24+7*i,-112,60,5,5,1);
 merge(toolchanger);
 // The bore probe's four contact witnesses persist until the cycle ends.
 const witnesses=Array.from({length:4},(_,i)=>{
   const a=PI*.25+i*PI/2,x=48.34*cos(a),z=48.34*sin(a);
   const spot=node(root,x,-1,z);spot.rotation.y=PI/2-a;
   put(spot,new T.TorusGeometry(3,.18,5,36),mint);
   box(spot,mint,0,0,0,2.6,.20,.20);box(spot,mint,0,0,0,.20,2.6,.20);
   return spot
 });
 // Separate visible chip ribbons and settled curls from the same circular engagement.
 const ribbonPts=Array.from({length:14},(_,i)=>V(.52*cos(i*.7),i*.071,.52*sin(i*.7)));
 const ribbon=new T.TubeGeometry(new T.CatmullRomCurve3(ribbonPts),14,.119,3,false);
 const chips=new T.InstancedMesh(ribbon,polish,110),dust=new T.InstancedMesh(new T.BoxGeometry(.25,.12,.48),nickel,90);
 root.add(chips,dust);chips.frustumCulled=dust.frustumCulled=false;
 const sample=new T.Object3D();
 const frac=x=>x-Math.floor(x),rand=i=>frac(sin(i*39.43+15)*9234.85);
 for(let k=0;k<90;k++){
   let a=tau*rand(k+11),r=71+54*rand(k+37);
   sample.position.set(r*cos(a),-33.13,r*sin(a));sample.rotation.set(rand(k+18),k,rand(k));sample.scale.setScalar(.52+rand(k+51));
   sample.updateMatrix();dust.setMatrixAt(k,sample.matrix)
 }
 const spot=put(root,new T.SphereGeometry(1.4,16,10),amber);
 const tip=V();
 function update(p,t,{billet=false}={}){
   const m=motion(sat(p));
   body.position.y=17*(1-smooth(p,0,.064));
   for(const jaw of jaws)jaw.position.x=10*(1-smooth(p,.060,.128)+smooth(p,.958,.987));
   skin.select(m.arc);
   for(let i=0;i<3;i++){
      let depth=i<m.index?6:i>m.index?0:6*smooth(m.f,.02,.37);
      plugs[i].visible=depth<5.999;
      plugs[i].scale.y=Math.max(.0001,(6-depth)/6)
   }
   tip.set(m.x,m.y,m.z);
   carriage.position.copy(tip);
   toolchanger.position.set(m.x,0,m.z-23);
   for(let i=0;i<tools.length;i++){
     let g=tools[i];g.visible=i===m.tool;
     if(!g.visible)continue;
     g.position.copy(tip);
     g.rotation.y=i===2?0:p*1954;
   }
   for(let i=0;i<4;i++)witnesses[i].visible=m.probe>i+.33&&p<.982;
   spot.visible=m.check;spot.position.copy(tip);
   // Sample the previous cut location so swarf trails the actual tool.
   dust.visible=p>.24;
   let count=0;
   for(let i=0;i<110;i++){
     const age=frac(p*57.6+rand(i+76)),past=p-age*.014;
     if(past<.24||past>.77)continue;
     let q=motion(past);if(!q.cut)continue;
     const theta=q.a+PI+.8*(rand(i*16)-.5);
     const reach=age*(12+32*rand(i*17+2))*(q.tool?.33:1);
     const height=q.tool?8:28;
     sample.position.set((q.r+(q.tool?0:5.8))*cos(q.a)+reach*cos(theta),
       q.tool?15+age*height*(2-2*age):10+age*(height+38*rand(i))*(2-2.5*age),
       (q.r+(q.tool?0:5.8))*sin(q.a)+reach*sin(theta));
     sample.rotation.set(i*.33+age*16,age*5,i*76+age*9);
     sample.scale.setScalar((.65+.85*rand(i*22))*(q.tool?.45:1)*(1-smooth(age,.7,1)));
     sample.updateMatrix();chips.setMatrixAt(count++,sample.matrix);
   }
   chips.count=count;chips.visible=count>0;chips.instanceMatrix.needsUpdate=true;
   return m
 }

 function view(p){
   const m=motion(p),bore=smooth(p,.14,.27)-smooth(p,.492,.565),
     dowel=smooth(p,.565,.625)-smooth(p,.74,.81),gauge=smooth(p,.785,.84)-smooth(p,.921,.99);
   // Ease into the cutting edge, retaining context for both tool changes.
   const target=V(0,5+10*(1-smooth(p,0,.10)),0);
   const pass=m.arc*tau+contactStart;
   const phi=pinAngles[0]+(tau/3)*(smooth(p,.625,.667)+smooth(p,.682,.724));
   const contact=PI*.25+tau*.75*smooth(p,.825,.926);
   target.x=33*bore*cos(pass)+13*dowel*cos(phi)+8*gauge*cos(contact);
   target.z=33*bore*sin(pass)+13*dowel*sin(phi)+8*gauge*sin(contact);
   target.y+=9*dowel-4*gauge;
   const turn=-.55+.79*smooth(p,0,.5)-.23*smooth(p,.5,.825)-.36*smooth(p,.93,1);
   const elevation=.61+.23*smooth(p,0,.22)+.07*bore-.27*bore*Math.pow(Math.max(0,sin(pass)),4)+.08*dowel+.06*gauge-.15*smooth(p,.92,1);
   const distance=364-72*smooth(p,0,.2)-103*bore-38*dowel-71*gauge+39*smooth(p,.93,1);
   const eye=V(sin(turn)*cos(elevation),sin(elevation),cos(turn)*cos(elevation)).multiplyScalar(distance).add(target);
   return {eye,target}
 }
 update(0,0);
 return {root,view,update,tip,step:processStep}
}

