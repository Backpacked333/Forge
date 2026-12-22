import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const V=(...x)=>new T.Vector3(...x), group=()=>new T.Group(), M=(color,metalness=.27,roughness=.39,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts}), B=color=>new T.MeshBasicMaterial({color}), tau=2*Math.PI;
export function mesh(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
export const box=(g,m,x,y,z,w,h,d,r=0)=>mesh(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z);
export const cyl=(g,m,x,y,z,r,h,n=28)=>mesh(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
export function combine(g){let materials=new Map();for(let c of g.children.slice()){if(!c.isMesh||c.userData.keep)continue;c.updateMatrix();let geo=(c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone()).applyMatrix4(c.matrix);if(!materials.has(c.material))materials.set(c.material,[]);materials.get(c.material).push(geo);g.remove(c);c.geometry.dispose()}
for(let [m,a] of materials){let geo=a.length>1?mergeGeometries(a):a[0];if(geo)mesh(g,geo,m)}return g}
export function canvas(w,h,f){let c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
export function plate(g,txt,x,y,z,w,h,bg='#161f24',fg='#eef6fa',flat=false){
 const map=canvas(512,128,(c,a,b)=>{c.fillStyle=bg;c.fillRect(0,0,a,b);c.fillStyle=fg;c.font='bold 85px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,a*.5,b*.545,462)});
 let o=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z);if(flat)o.rotation.x=-Math.PI/2;return o}
let apo;export function shade(g,x,y,z,w,h,opacity=.85){
 apo??=canvas(256,256,c=>{let gr=c.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'#000');gr.addColorStop(.38,'#000e');gr.addColorStop(.72,'#0005');gr.addColorStop(1,'#0000');c.fillStyle=gr;c.fillRect(0,0,256,256)});
 let a=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:apo,opacity,transparent:true,depthWrite:false}),x,y,z);a.rotation.x=-Math.PI/2;return a}
let cache={};
function buildPart(rev){
 let g=group(),s=new T.Shape(),A=rev==='A'||rev==='AB',F=rev==='B'||rev==='AB';
 // Machined from common stock. Section drawn in mm, with a radius at each internal corner.
 s.moveTo(-40,-30);
 if(F){s.lineTo(-8,-30);s.lineTo(-8,-22);s.quadraticCurveTo(-8,-20,-6,-20);s.lineTo(6,-20);s.quadraticCurveTo(8,-20,8,-22);s.lineTo(8,-30)}
 s.lineTo(40,-30);s.quadraticCurveTo(45,-30,45,-25);s.lineTo(45,25);s.quadraticCurveTo(45,30,40,30);s.lineTo(-40,30);s.quadraticCurveTo(-45,30,-45,25);
 if(A){s.lineTo(-45,8);s.lineTo(-37,8);s.quadraticCurveTo(-35,8,-35,6);s.lineTo(-35,-6);s.quadraticCurveTo(-35,-8,-37,-8);s.lineTo(-45,-8)}
 s.lineTo(-45,-25);s.quadraticCurveTo(-45,-30,-40,-30);
 const bore=(x,y,r)=>{let p=new T.Path();p.absarc(x,y,r,0,tau,true);s.holes.push(p)};
 bore(0,0,12.32);
 let metal=M(0xdfebf5,.86,.25), side=M(0x9faebd,.72,.32), edge=M(0xd2dbe1,.94,.19),cut=M(0x333e47,.62,.38);
 let lines=canvas(512,512,(c,w,h)=>{for(let i=0;i<h;i++){c.fillStyle='hsl(210,4%,'+(91+Math.random()*8)+'%)';c.fillRect(0,i,w,1)}});
 lines.wrapS=lines.wrapT=T.RepeatWrapping;lines.repeat.set(.025,.026);metal.map=lines;
 for(let x of [-34,34])for(let y of [-20,20]){bore(x,y,5.84);
 let p=new T.Shape();p.absarc(0,0,5.87,0,tau,false);let b=new T.Path();b.absarc(0,0,3.3,0,tau,true);p.holes.push(b);
 let ge=new T.ExtrudeGeometry(p,{depth:23.78,bevelSize:.1,bevelThickness:.11,bevelSegments:2,curveSegments:15});mesh(g,ge,side,x,.11,-y).rotation.x=-Math.PI/2;}
 let shape=new T.ExtrudeGeometry(s,{depth:27.32,bevelEnabled:true,bevelThickness:.34,bevelSize:.34,bevelSegments:3,curveSegments:24});mesh(g,shape,[metal,side],0,.34,0).rotation.x=-Math.PI/2;
 for(let r of [12.45,12.72,13,13.24,13.5,14,14.25])mesh(g,new T.TorusGeometry(r,.036,4,96),edge,0,28,0).rotation.x=-Math.PI/2;
 // Laser mark, datamatrix and tool calibration marks
 plate(g,'Q1  /  '+(rev==='base'?'00':rev==='AB'?'X':rev),-23,28.016,11,12.5,3.1,'#00000000','#344654',true);
 for(let x=0;x<9;x++)for(let z=0;z<9;z++)if(z===8||!x||(x*7+z*3+x*z*3)%11<5)box(g,cut,19+x*.46,28.01,9+z*.46,.43,.024,.43);
 let c=group();for(let o of g.children.slice())if(o.material===cut||o.material===edge||o.material===side)c.add(o);g.add(combine(c));g.scale.setScalar(.001);
 return g
}
export function makePart(r='B'){if(!cache[r])cache[r]=buildPart(r);return cache[r].clone()}
export function buildLab(){
 const root=group(),carrier=group(),fixture=group(),puck=group(),parts={},pins={},clamps=[];
 let steel=M(0x9ea8b1,.84,.24),iron=M(0x27333b,.72,.38),base=M(0x475764,.73,.32),black=M(0x0e191f,.25,.46),aqua=M(0x07d6bf,.56,.25),copper=M(0xfb9e50,.45,.31),glow=B(0x39ffe2),red=B(0xff7654);
 let lines=canvas(1024,1024,c=>{c.fillStyle='#0b1218';c.fillRect(0,0,1024,1024);for(let i=0;i<1024;i+=32){c.fillStyle=i%128?'#132027':'#1c3039';c.fillRect(i,0,1.5,1024);c.fillRect(0,i,1024,1.5)}});
 lines.wrapS=lines.wrapT=T.RepeatWrapping;lines.repeat.set(6,6);
 let grid=mesh(root,new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:lines}),0,-.026,0);grid.rotation.x=-1.5708;
 shade(root,0,-.0258,0,.29,.23,.94);
 root.add(carrier,fixture,puck);
 for(let r of ['A','B','AB','base']){let a=makePart(r);parts[r]=a;carrier.add(a)}
 let mount=group();fixture.add(mount);
 box(mount,iron,0,-.0135,0,.152,.025,.106,.005);
 box(mount,base,0,-.006,0,.151,.009,.105,.003);
 box(mount,steel,0,-.002,0,.093,.004,.063,.001);
 for(let x of [-1,1])for(let z of [-1,1]){
    cyl(mount,black,x*.064,-.001,z*.04,.005,.001);
    cyl(mount,steel,x*.064,0,z*.04,.0039,.002);
    cyl(mount,black,x*.064,.001,z*.04,.002,.0002,6);
    box(mount,iron,x*.033,.0045,z*.0345,.016,.012,.006,.0008);
    cyl(mount,steel,x*.033,.0105,z*.0345,.0019,.0005);
 }
 for(let x of [-1,1])for(let k=0;k<11;k++)box(mount,k===0?glow:steel,x*(k*.004+.003),-.00134,-.046,.00025,.0004,k%5?.002:.004);
 for(let z of [-1,1])box(mount,black,0,-.013,z*.0529,.136,.002,.0002);
 plate(mount,'FORGE    /    Q1',0,-.0191,.0532,.048,.009);
 combine(mount);
 for(let i=0;i<2;i++){
 let jaw=group();fixture.add(jaw);clamps.push(jaw);
 box(jaw,steel,0,.008,0,.022,.02,.014,.0014);box(jaw,iron,0,.01,-.0045,.016,.014,.01,.001);box(jaw,aqua,0,.010,-.009,.013,.011,.002,.0005);
 cyl(jaw,black,0,.018,0,.004,.001);cyl(jaw,base,0,.0187,0,.003,.001,6);
 for(let n of [-1,1])box(jaw,black,n*.008,.01,.007,.001,.012,.001);combine(jaw)
 }
 for(let r of ['A','B']){
 let pin=group();puck.add(pin);pins[r]=pin;let x=r==='A'?-.04:0,z=r==='A'?0:.025;
 cyl(pin,copper,x,.008,z,.0038,.017);cyl(pin,glow,x,.0167,z,.0029,.0002);cyl(pin,black,x,.01685,z,.0012,.00015,6);
 }
 let warn=group(),ok=group();root.add(warn,ok);
 for(let [target,m] of [[warn,red],[ok,glow]]){
 let q=mesh(target,new T.TorusGeometry(.0072,.00032,6,80),m);q.rotation.x=-1.57;
 for(let x of [-1,1])for(let z of [-1,1]){box(target,m,x*.008,0,z*.009,.003,.00016,.00033);box(target,m,x*.0095,0,z*.0075,.00033,.00016,.003)}combine(target)}
 let shade2=shade(root,0,-.0257,0,.142,.117), shadow=shade(root,0,.00008,0,.124,.084);
 let rays=group();root.add(rays);let ll=new T.LineBasicMaterial({color:0x7799a2,transparent:true,opacity:.67});
 let draw=(...a)=>rays.add(new T.Line(new T.BufferGeometry().setFromPoints(a.map(v=>V(...v))),ll));
 draw([-.045,.029,-.03],[-.045,.029,-.045],[.045,.029,-.045],[.045,.029,-.03]);
 draw([.045,.029,.03],[.06,.029,.03],[.06,.029,-.03],[.045,.029,-.03]);
 for(let x of [-1,1]){draw([x*.045-.002,.029,-.043],[x*.045+.002,.029,-.047]);draw([.058,.029,x*.03+.002],[.062,.029,x*.03-.002])}
 plate(rays,'90 mm',0,.029,-.045,.024,.006,'#101a20','#b9dedf',true);let side=plate(rays,'60 mm',.060,.029,0,.022,.006,'#101a20','#b9dedf',true);side.rotation.order='YXZ';side.rotation.y=Math.PI/2;
 // Analytical overlays for the shared-stock plan.
 let blueprint=group();root.add(blueprint);
 let main=parts.base.children.find(c=>c.geometry?.type==='ExtrudeGeometry');
 const linesA=new T.LineBasicMaterial({color:0x19ebd4,transparent:true,opacity:.87}),linesB=new T.LineBasicMaterial({color:0x80e3fc,transparent:true,opacity:.6});
 let wire=new T.LineSegments(new T.EdgesGeometry(main.geometry,19),linesA);wire.rotation.copy(main.rotation);wire.scale.setScalar(.001);wire.position.y=.00034;blueprint.add(wire);
 let blank=box(blueprint,steel,0,.014,0,.098,.032,.068,.0006);let stock=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.099,.033,.069)),linesB);stock.position.y=.014;blueprint.add(stock);
 let drawBody=main.clone();drawBody.scale.setScalar(.001);drawBody.position.y=.00034;drawBody.material=new T.MeshPhysicalMaterial({color:0x059d97,roughness:.32,metalness:.25,transparent:true,opacity:.37,side:2,depthWrite:false});blueprint.add(drawBody);
 let through=group();blueprint.add(through);
 for(let [x,z,rad] of [[0,0,.012],[-.034,-.02,.0033],[-.034,.02,.0033],[.034,-.02,.0033],[.034,.02,.0033]]){
   const tool=new T.MeshBasicMaterial({color:0x78d8fa,transparent:true,opacity:.14,depthWrite:false});
   cyl(through,tool,x,.018,z,rad,.052,48);
   for(let y of [-.008,.044])mesh(through,new T.TorusGeometry(rad,.000105,6,48),aqua,x,y,z).rotation.x=-1.571;
 }
 let exit=group(),left=group();blueprint.add(exit,left);
 for(let [target,x,z,w,d] of [[exit,0,.025,.016,.010],[left,-.04,0,.010,.016]]){
   let ge=new T.BoxGeometry(w,.0285,d);mesh(target,ge,new T.MeshBasicMaterial({color:0xffa04b,transparent:true,opacity:.38,depthWrite:false}),x,.014,z);
   let line=new T.LineSegments(new T.EdgesGeometry(ge),new T.LineBasicMaterial({color:0xffc077}));line.position.set(x,.014,z);target.add(line)
 }
 let sweep=mesh(root,new T.PlaneGeometry(.104,.054),new T.MeshBasicMaterial({color:0x00e5cb,opacity:.09,transparent:true,depthWrite:false,side:2}));
 box(sweep,glow,0,.013,0,.1,.00024,.00025);
 return {root,update(t,s){
 let rev=s.rev,A=rev==='A',p=s.phase,key=s.chapter,check=key==='gate',setup=key==='setup',cad=key==='order',plan=key==='plan',r=check&&s.bad?'AB':plan&&s.common?'base':rev;
 for(let k in parts)parts[k].visible=k===r;
 blueprint.visible=plan;carrier.visible=!plan;
 stock.visible=plan;blank.visible=!s.common;drawBody.visible=through.visible=wire.visible=s.common;
 exit.visible=left.visible=s.common;exit.scale.y=left.scale.y=.96+.04*Math.sin(t*3);
 through.position.y=.003*Math.sin(t*1.64);
 rays.visible=cad;fixture.visible=check||setup;puck.visible=check;shadow.visible=fixture.visible;
 sweep.visible=plan;sweep.position.set(0,.016,.034*Math.sin(t*1.4));
 carrier.position.y=check?.036*(1-T.MathUtils.smoothstep(p,.08,.46)):setup?.017*(1-T.MathUtils.smoothstep(p,.03,.31)):.002+Math.sin(t*.65)*.0013;
 for(let j in pins)pins[j].visible=rev===j;
 for(let [i,jaw] of clamps.entries()){let k=(i===0?-1:1),wrong=setup&&!s.safe&&!A&&!i;let travel=.009*(1-T.MathUtils.smoothstep(p,.35,.64));
 jaw.visible=setup;jaw.position.set(i?.023:s.safe?-.021:0,.0001,-k*(.04+travel));jaw.rotation.y=i?Math.PI:0}
 let point=A?[0,.025]:[-.04,0];
 warn.visible=(check&&s.bad)||(setup&&!s.safe&&!A);
 ok.visible=(check&&!s.bad)||setup&&!warn.visible;
 for(let a of [warn,ok]){a.position.set(setup?(s.safe?-.021:0):point[0],.029+carrier.position.y+.0006*Math.sin(t*4),setup?.028:point[1]);a.scale.setScalar(1.03+.05*Math.sin(t*3))}
 }};
}

