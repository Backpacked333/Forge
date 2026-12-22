import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Lens geometry is modelled in millimetres. XY in the manufacturing drawing
// becomes XZ here. The opening in the cable side faces the observer.
const PI=Math.PI,TAU=PI*2, half=PI/2;
const V=(...a)=>new T.Vector3(...a);
const {smoothstep:sm,lerp:mix,clamp}=T.MathUtils;
const circle=(r,theta)=>[r*Math.sin(theta),r*Math.cos(theta)];
const positions=Array.from({length:4},(_,i)=>circle(49,PI/4+half*i));
const standard=(color,metalness=.4,roughness=.37,params={})=>new T.MeshStandardMaterial({color,metalness,roughness,...params});
const basic=(color,alpha=1)=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1,side:T.DoubleSide});
function node(root,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);root.add(g);return g}
function add(g,geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o}
function box(g,m,w,h,d,x,y,z,r=0){return add(g,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
function cyl(g,m,r,h,y,x=0,z=0,n=80,base=r){return add(g,new T.CylinderGeometry(r,base,h,n),m,x,y,z)}
function ring(g,m,r,w,y,x=0,z=0,n=96){const o=add(g,new T.TorusGeometry(r,w,6,n),m,x,y,z);o.rotation.x=half;return o}
function turn(g,m,points,n=128){
 const path=points.map(([x,y])=>new T.Vector2(x,y));
 path.push(path[0]);return add(g,new T.LatheGeometry(path,n),m)
}
function cast(g,m,outline,y,h,bev=.3,n=24){
 const geo=new T.ExtrudeGeometry(outline,{depth:h-2*bev,bevelSize:bev,bevelOffset:-bev,bevelThickness:bev,bevelEnabled:bev>0,bevelSegments:3,curveSegments:n});
 const o=add(g,geo,m,0,y+bev,0);o.rotation.x=-half;return o
}
function holes(s,locations,r,n=0){
 for(const [x,z] of locations){
   const h=new T.Path();
   if(!n)h.absarc(x,-z,r,0,TAU,true);
   else for(let i=0;i<=n;i++){let [u,v]=circle(r,i*TAU/n);h[i===0?'moveTo':'lineTo'](x+u,-z+v)}
   s.holes.push(h)
 }
 return s
}
function disc(r){let s=new T.Shape();s.absarc(0,0,r,0,TAU,false);return s}
function section(notch){
 const a=Math.asin(8/60),s=new T.Shape();
 if(notch){
   s.absarc(0,0,60,-half+a,3*half-a,false);
   s.lineTo(-8,-52);s.absarc(-6,-52,2,PI,half,true);
   s.lineTo(6,-50);s.absarc(6,-52,2,half,0,true);
   s.lineTo(8,-Math.sqrt(3536));s.closePath()
 }else s.absarc(0,0,60,0,TAU,false);
 holes(s,[[0,0]],20);holes(s,positions,3.3);return s
}
function ink(size,paint){
 if(typeof document==='undefined')return new T.Texture();
 const el=document.createElement('canvas');el.width=el.height=size;
 paint(el.getContext('2d'),size);
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}
function stamp(root,size,height,paint){
 let map=ink(1024,paint);
 let o=add(root,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),0,height,0);
 o.rotation.x=-half;return o
}
function batch(g){
 const bag=new Map();
 for(let o of g.children.slice()){
   if(!o.isMesh||Array.isArray(o.material))continue;
   o.updateMatrix();
   const key=o.material;
   if(!bag.has(key))bag.set(key,[]);
   const shape=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   bag.get(key).push(shape.applyMatrix4(o.matrix));g.remove(o);
 }
 for(let [key,pieces] of bag)add(g,pieces.length===1?pieces[0]:mergeGeometries(pieces),key);
}
function lines(g,mat,segments){
 let obj=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments.flat().map(x=>V(...x))),mat);g.add(obj);return obj
}
const pathLine=(color,opacity=.8)=>new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false});

export function createLens(scene){
 const root=node(scene);root.scale.setScalar(.03);
 const assembly=node(root),flange=node(assembly),motor=node(assembly),cover=node(assembly),screws=[];
 const finish=ink(1024,(c,n)=>{
   c.fillStyle='#fff';c.fillRect(0,0,n,n);
   for(let i=1;i<737;i++){
     c.beginPath();c.strokeStyle='rgba(80,99,109,'+(.014+.078*(.5+.5*Math.sin(77*i)))+')';c.lineWidth=.59+Math.cos(i*47)*.29;
     c.arc(n/2,n/2,i,0,TAU);c.stroke()
   }
 });
 finish.wrapS=finish.wrapT=T.RepeatWrapping;finish.repeat.set(1/124,1/124);finish.offset.set(.5,.5);
 const steel=standard(0xced9e3,.82,.225),edge=standard(0x9aaab7,.92,.205),grey=standard(0x596773,.86,.34),body=standard(0x222d33,.62,.27),black=standard(0x0b1218,.4,.39),pit=standard(0x010508,.07,.62);
 const brush=standard(0xe5edf4,.8,.295,{map:finish,bumpMap:finish,bumpScale:.018});
 const rubber=standard(0x041e21,.19,.48),resin=standard(0x03756d,.165,.355),aqua=standard(0x0dbea6,.4,.25),bronze=standard(0xc28c50,.77,.21);
 const led=basic(0x0fffd0),mint=basic(0x89fff0),amber=basic(0xffb469);
 const deck=cast(flange,[brush,steel],section(true),-10,20,.32,48);
 // Alignment marks, turned witness rings and inspection code on the adapter.
 for(let r of [20.8,21.3,22.5,39.8,40.6,56.5,57,58.4]){
   if(r<50)ring(flange,r===40.6?grey:edge,r,.084,10);
   else{
     let off=Math.asin(9/r);
     const a=add(flange,new T.TorusGeometry(r,.1,5,136,TAU-2*off),grey,0,10,0);
     a.rotation.order='YXZ';a.rotation.x=half;a.rotation.y=-half-off
   }
 }
 for(let [x,z] of positions){
   ring(flange,grey,5.98,.106,10.01,x,z,40);
   ring(flange,edge,6.4,.095,10.01,x,z,40)
 }
 for(let i=0;i<120;i++){
   let a=TAU*i/120;if(i<4||i>116||i%30===15)continue;
   let big=i%5===0,[x,z]=circle(big?54.15:55.18,a);
   box(flange,big?body:grey,big?.32:.166,.033,big?3.58:1.56,x,10.013,z).rotation.y=a
 }
 stamp(flange,120,10.042,(c,n)=>{
    c.translate(n/2,n/2);c.scale(n/120,n/120);c.fillStyle='#24333b';
    c.textAlign='center';c.font='bold 3.6px Arial';c.rotate(-.444);c.fillText('WR-204',0,48.8);c.rotate(.88);
    c.font='bold 3.4px Arial';c.fillText('6061-T6',0,48.8);
    c.rotate(1.135);c.font='bold 4.2px Arial';c.fillText('FORGE',0,49);
    c.rotate(PI);for(let i=0;i<15;i++)for(let j=0;j<15;j++)if(i===0||j===14||((i*7+3*j+i*j*13)%17)<8)c.fillRect(-4.6+.61*i,43.1+.61*j,.625,.625)
 });
 batch(flange);
 // Annular motor, indexed cooling ribs, commutator band and joint cover.
 turn(motor,body,[[17,-49],[38,-49],[41,-46],[41,-42],[45.9,-41],[45.9,-13],[40,-11],[17,-11]]);
 turn(motor,grey,[[19,-52],[34,-52],[35,-51],[35,-48],[17,-48],[17,-50]]);
 turn(motor,black,[[19,-18],[53,-18],[54.1,-17],[54.1,-12],[53,-11],[19,-11]]);
 turn(motor,edge,[[20.4,-11.6],[53.5,-11.6],[53.95,-11.1],[53.95,-10.42],[53.48,-10],[20.4,-10]]);
 for(let [r,y,d,m] of [[52.5,-18.24,.5,black],[51.8,-19.28,1.26,aqua],[52.5,-21.04,1.8,black],[51.6,-40.6,2.3,grey],[49.7,-43.1,2.7,black],[45.4,-45.5,2.1,body],[39.2,-48.5,2.2,steel]]){
    turn(motor,m,[[r-10,y-d/2],[r-.35,y-d/2],[r,y-d/2+.21],[r,y+d/2-.21],[r-.35,y+d/2],[r-10,y+d/2]],80)
 }
 for(let i=0;i<72;i++){
   let a=i*TAU/72,[x,z]=circle(48.3,a);
   box(motor,i%6===0?grey:body,1.8,17,5.8,x,-30.8,z,.26).rotation.y=a;
   if(i%6===0)box(motor,black,2.6,3.35,1.44,53.5*Math.sin(a),-14.5,53.5*Math.cos(a),.25).rotation.y=a
 }
 ring(motor,bronze,46.3,.5,-29);ring(motor,bronze,46.3,.4,-32);
 ring(motor,led,52.01,.22,-19.23);
 batch(motor);
 turn(cover,rubber,[[16,10],[37,10],[37.9,10.55],[37.9,12.27],[37.22,12.74],[16,12.74]]);
 turn(cover,aqua,[[17,12.55],[37.62,12.55],[37.78,12.93],[37.78,14],[37.36,14.44],[17,14.44]]);
 turn(cover,resin,[[17,14],[37.55,14],[37.55,15.66],[37.2,16.5],[34.38,26.94],[33.97,27.7],[33.18,28.2],[32.2,28.36],[17,28.36]]);
 turn(cover,black,[[10,17],[19,17],[19,28.4],[18.6,29],[10,29]]);
 ring(cover,led,36.93,.18,17.64);
 for(let i=0;i<80;i++){
   let a=i*TAU/80,[x,z]=circle(35.8,a);
   if(i%10!==0){let b=box(cover,rubber,1.22,7.9,1.02,x,21.49,z,.4);
   b.rotation.order='YXZ';b.rotation.y=a;b.rotation.x=-.26}
 }
 for(let r of [20.2,21,30.6,32.5])ring(cover,r===30.6?aqua:rubber,r,.135,28.32);
 for(let i=0;i<6;i++){
   let a=i*TAU/6+PI/6,[x,z]=circle(25.9,a);
   cyl(cover,rubber,1.53,.24,28.43,x,z,24);cyl(cover,grey,1.23,.3,28.57,x,z,18);cyl(cover,pit,.67,.08,28.747,x,z,6)
 }
 turn(cover,edge,[[9.4,26],[17.4,26],[17.4,28.9],[17,29.4],[9.4,29.4]]);
 turn(cover,steel,[[9.3,28.26],[14.8,28.26],[14.8,30.9],[14.3,31.4],[9.3,31.4]]);
 cyl(cover,black,9.46,5.11,28.86);
 ring(cover,led,10.65,.34,31.48);
 for(let i=0;i<10;i++){let [x,z]=circle(13.07,i*TAU/10);cyl(cover,body,.56,.055,31.46,x,z,14)}
 stamp(cover,65,28.445,(c,n)=>{
   c.translate(n/2,n/2);c.scale(n/65,n/65);c.fillStyle='#abfff1';c.textAlign='center';
   c.font='bold 3.7px Arial';c.fillText('FORGE',0,26.7);c.rotate(PI);
   c.font='bold 2.8px Arial';c.fillText('WR-204',0,26.7)
 });
 batch(cover);
 const screw=node(assembly);
 cyl(screw,grey,2.65,25, -2.5,0,0,28);
 for(let i=0;i<16;i++)cyl(screw,steel,3,.624,-14.6+i,0,0,16,2.64);
 cyl(screw,edge,3,8.85,5.55,0,0,32);
 ring(screw,body,4.86,.44,10.55,0,0,36);
 cast(screw,steel,holes(disc(4.85),[[0,0]],2.91,6),10.4,6,.19,18);
 cyl(screw,pit,2.95,1,15.37,0,0,6);
 for(let i=0;i<36;i++){const [x,z]=circle(4.98,TAU*i/36);box(screw,grey,.19,3.9,.134,x,13.5,z).rotation.y=TAU*i/36}
 batch(screw);
 for(let [x,z] of positions){const ob=screws.length?screw.clone():screw;ob.position.set(x,0,z);if(screws.length)assembly.add(ob);screws.push(ob)}


 // Feature overlays follow the adapter exactly, including the machined side slot.
 const drawing=node(assembly),bore=node(drawing),boltSet=node(drawing),slot=node(drawing),scanning=node(drawing);
 const cool=basic(0x26ffdf,.23),cold=basic(0x62bdff,.17),blue=basic(0x6cc4ff);
 cyl(bore,cool,19.8,33,1);
 for(let y of [-15,10.4,17])ring(bore,led,20.1,.214,y);
 for(const [x,z] of positions){
   cyl(boltSet,cold,3.27,36,1,x,z,30);
   for(let y of [-17,10.4,19])ring(boltSet,blue,3.38,.24,y,x,z,32)
 }
 for(let i=0;i<64;i++){
   let a=TAU*i/64;
   const [x,z]=circle(49,a);box(boltSet,blue,2.21,.12,.17,x,10.125,z).rotation.y=a
 }
 const notchPath=[[-8,59.46],[-8,52]];
 for(let j=0;j<=12;j++){let a=half*j/12;notchPath.push([-6-2*Math.cos(a),52-2*Math.sin(a)])}
 for(let j=0;j<=12;j++){let a=half*j/12;notchPath.push([6+2*Math.sin(a),52-2*Math.cos(a)])}
 notchPath.push([8,59.46]);
 for(let y of [10.42,-10.32]){
   const curve=new T.CatmullRomCurve3(notchPath.map(([x,z])=>V(x,y,z)));
   add(slot,new T.TubeGeometry(curve,48,.39,6,false),amber);
 }
 for(let x of [-8,8])cyl(slot,amber,.32,20.56,0,x,59.42,8);
 const marks=pathLine(0xbce4ef,.76);
 lines(bore,marks,[
    [[-60,10,0],[-60,10,-71]],[[60,10,0],[60,10,-71]],[[-60,10,-68],[60,10,-68]],
    [[-62,10,-66],[-58,10,-70]],[[58,10,-66],[62,10,-70]],
    [[-20,18,0],[20,18,0]],[[-22,18,2],[-18,18,-2]],[[18,18,2],[22,18,-2]]
 ]);
 lines(slot,pathLine(0xffbf71),[[[-8,11,55],[-8,11,69]],[[8,11,55],[8,11,69]],[[-8,11,66],[8,11,66]],[[-9.7,11,67.7],[-6.3,11,64.3]],[[6.3,11,67.7],[9.7,11,64.3]]]);
 batch(bore);batch(boltSet);batch(slot);
 const railMat=basic(0x14e9ce,.12);
 box(scanning,railMat,.13,32,129,0,.13,0);
 box(scanning,mint,.23,.26,129,0,10.55,0);
 const beads=[];
 for(let y=-16;y<17;y+=2)for(let z=-64;z<=64;z+=2)beads.push(0,y,z);
 let beadsGeo=new T.BufferGeometry();beadsGeo.setAttribute('position',new T.Float32BufferAttribute(beads,3));
 scanning.add(new T.Points(beadsGeo,new T.PointsMaterial({size:1.28,color:0x11ffcd,transparent:true,opacity:.68,depthWrite:false,sizeAttenuation:false})));
 let wire=new T.LineSegments(new T.EdgesGeometry(deck.geometry,20),pathLine(0x4efff6));
 wire.rotation.copy(deck.rotation);wire.position.copy(deck.position);drawing.add(wire);
 // Stock alternatives below the target. The guide spans show existing pilot alignment.
 const stock=node(assembly),pre=node(stock),raw=node(stock),registration=node(stock);
 cast(pre,[brush,edge],section(false),-10,20,.32,44);
 ring(pre,led,20.4,.24,10.15);
 for(let [x,z] of positions)ring(pre,blue,3.6,.218,10.1,x,z,32);
 cast(raw,[brush,grey],disc(62),-12,24,.25,52);
 ring(raw,amber,61.8,.26,12);
 ring(raw,amber,20,.165,12.18);
 for(let [x,z] of positions)ring(raw,amber,3.35,.194,12.17,x,z,34);
 for(let a of [-1,1])for(let j=0;j<9;j++)cyl(registration,led,.094,1.98,11.22+3*j,a*20,0,7);
 batch(pre);batch(raw);batch(registration);
 // Path annotations are illustrative and stay separate from machine programs.
 const program=node(assembly),spindle=node(program),cutter=node(spindle),sweep=node(program),guides=node(assembly);
 const traces=[
    Array.from({length:145},(_,i)=>circle(18,i*TAU/144)),
    [[-6,64],[-6,52],[6,52],[6,64]]
 ];
 const curves=traces.map((tr,i)=>{
   let path=new T.CatmullRomCurve3(tr.map(([x,z])=>V(x,10.76,z)),false,'catmullrom',i===0?.5:0);
   let line=add(sweep,new T.TubeGeometry(path,144,.318,6,false),i===0?led:amber);
   return {path,line}
 });
 cyl(cutter,steel,2,23,11.5,0,0,36);
 for(let k=0;k<3;k++){
   let points=[];for(let j=0;j<36;j++){let a=TAU*k/3+j*.13;points.push(V(1.94*Math.cos(a),.42+j*.412,1.94*Math.sin(a)))}
   add(cutter,new T.TubeGeometry(new T.CatmullRomCurve3(points),36,.23,4,false),grey)
 }
 for(let [r,R,y,d,m] of [[5,2.8,24,4,grey],[7,5,27,2,edge],[7,7,31,6,body],[8,8,34.5,1,led],[9,8,36,2,grey],[9,9,43,12,steel],[10,9,50,2,grey],[10,10,53,4,body]])cyl(cutter,m,r,d,y,0,0,48,R);
 batch(cutter);
 const contact=ring(spindle,mint,2.28,.265,0);
 for(let [x,z] of positions)for(let i=0;i<10;i++)cyl(guides,led,.13,1.9,11+i*4,x,z,6);
 batch(guides);
 function pose(d,m=0){ // d is the exploded offset, m is the cap release.
   motor.position.y=-16*d;cover.position.y=19*d+10*m;
   for(let [i,s] of screws.entries()){s.position.y=38*d;s.rotation.y=.08*i}
   guides.visible=d>.37;guides.scale.y=Math.max(.1,d);guides.position.y=10*(1-d);
   assembly.position.y=9*(1-d)+3*d
 }
 function update(stage,p=0,t=0,useBases=true){
   p=clamp(p,0,1);
   const idle=Math.sin(.342*t),analyze=stage==='analyze',source=stage==='stock',cut=stage==='program',join=cut&&p>.54;
   drawing.visible=analyze||source||cut&&!join;
   program.visible=cut&&!join;stock.visible=source;pre.visible=!!useBases;raw.visible=!useBases;
   const together=stage==='submit'||stage==='delivered'||join;
   motor.visible=cover.visible=together;screws.forEach(s=>s.visible=together);
   pose(0);
   root.rotation.y=.015+.19*idle;root.rotation.x=-.105;
   root.scale.setScalar(.0295);root.position.y=0;
   if(!together)assembly.position.y=0;
   if(drawing.visible){
     wire.visible=true;wire.material.opacity=.23;
     bore.visible=analyze&&p>.11;slot.visible=source||analyze&&p>.52||cut&&p>.27;
     boltSet.visible=analyze&&p>.28;
     scanning.visible=analyze&&p<.96;scanning.position.x=mix(-68,68,sm(p,0,.92));
     if(analyze){wire.material.opacity=.9-.67*sm(p,.03,.85);root.rotation.x=-.35-.14*sm(p,.04,.86);root.rotation.y=-.26+.52*sm(p,0,.93)}
     if(source){
       let split=sm(p,0,.34);stock.position.y=-29-21*split;
       assembly.position.y=15+10*split;root.rotation.x=.058;
       registration.visible=useBases&&split>.85;wire.material.opacity=.34
     }
     if(cut&&!join){
        let i=useBases||p>=.27?1:0;
        let f=clamp(i===0?p/.27:useBases?p/.54:(p-.27)/.27,0,1);
        let progress=sm(f,.155,.842);
        let drop=sm(f,0,.155)*(1-sm(f,.84,1));
        for(let j=0;j<2;j++){
          curves[j].line.visible=(!useBases||j===1)&&j<=i;
          curves[j].line.geometry.setDrawRange(0,j===i?Math.round(progress*144)*36:144*36)
        }
        let at=curves[i].path.getPointAt(progress);
        spindle.position.set(at.x,mix(14,-10.7,drop),at.z);cutter.rotation.y=15*t;
        contact.visible=drop>.182;contact.position.y=10.64-spindle.position.y;
        assembly.position.y=-7.5;root.rotation.y=-.15+.17*idle;root.rotation.x=-.255
     }
   }
   if(stage==='submit'){
      pose(.51+.11*Math.sin(t*.7)+.23*sm(p,0,.76));root.rotation.y=.036+.38*Math.sin(.263*t);
      root.rotation.x=-.14+.06*Math.sin(.31*t);
   }else if(join){
      let f=sm(p,.55,.97),op=sm(p,.55,.635);
      pose(1-f);
      motor.position.y=-16*(1-sm(p,.55,.72));cover.position.y=19*(1-sm(p,.698,.826));
      for(let [i,s] of screws.entries()){
        let k=sm(p,.777+(i%2)*.052,.928+(i%2)*.052);
        s.position.y=38*(1-k);s.rotation.y=.08*i+TAU*4*k;
      }
      root.rotation.x=-.16-.074*op;
   }else if(stage==='delivered'){
      root.rotation.y=.154+.44*Math.sin(.396*t);root.rotation.x=-.18-.125*Math.sin(.31*t)
   }
 }
 update('submit',0,0,true);
 return {update,root}
}

