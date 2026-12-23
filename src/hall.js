import * as T from 'three';
import {V,M,B,mesh,cyl,group,box,plate,combine,shade,canvas} from './parts.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export function environment(renderer){
 const studio=new RoomEnvironment();
 let light=(x,y,z,w,h,p,tint=0xffffff)=>{
   let a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(p),side:T.DoubleSide}));a.position.set(x,y,z);a.lookAt(0,1,0);studio.add(a)};
 light(-2.7,2.1,1.8,.45,3.8,10);light(-3.5,3.6,1,1.7,2,4);light(1,4,-1.2,5,.4,8);light(1,4,-2,5,.38,8);
 light(2.7,1.8,-1.8,.9,3.7,9,0xd2ecff);light(2,2,3,1.4,3,.045);light(2.8,.6,1,.12,3,3.3,0xaaddff);light(.4,-.5,2,5,1.2,.07);
 const g=new T.PMREMGenerator(renderer);let env=g.fromScene(studio,.015).texture;
 g.dispose();studio.dispose();return env
}

export function concrete(){
 let grain=canvas(512,512,(c,w,h)=>{let d=c.getImageData(0,0,512,512),i=0;for(;i<d.data.length;i+=4){let a=125+Math.random()*40;d.data.set([a,a,a,255],i)}c.putImageData(d,0,0);for(let i=0;i<400;i++){c.fillStyle='rgba(30,30,30,'+(Math.random()*.1)+')';c.fillRect(Math.random()*512,Math.random()*512,1,Math.random()*40)}});
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.colorSpace=T.NoColorSpace;grain.anisotropy=8;
 let floor=new Reflector(new T.PlaneGeometry(70,60),{textureWidth:512,textureHeight:320,multisample:0,clipBias:.002,shader:{uniforms:{...Reflector.ReflectorShader.uniforms,noiseMap:{value:null}},vertexShader:'varying vec2 xz;\n'+Reflector.ReflectorShader.vertexShader.replace('vUv =','xz = position.xy; vUv ='),fragmentShader:
 'varying vec2 xz;uniform sampler2D noiseMap;\n'+Reflector.ReflectorShader.fragmentShader.replace(/vec4 base = [\s\S]*?#include <tonemapping_fragment>/,
 'vec2 uv=vUv.xy/vUv.w;float g=texture2D(noiseMap,xz*.55).r-.55,worn=texture2D(noiseMap,xz*.031).r+texture2D(noiseMap,xz*.0117).r-1.1;vec3 eye=cameraPosition-vec3(xz.x,0.,-xz.y);float away=length(eye),up=eye.y/away,spin=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 r=vec3(0.);for(int i=0;i<16;i++){float a=2.4*float(i)+spin,k=sqrt((float(i)+.5)*.0625);r+=min(texture2D(tDiffuse,uv+vec2(cos(a)*.0075,sin(a)*.026)*k+g*.009).rgb,vec3(3.))*.0625;}vec2 d=abs(fract(xz/3.+.5)-.5);float seam=1.-smoothstep(.0006,.0018,min(d.x,d.y));vec3 c=vec3(.082,.087,.09)*(1.+g*.55+worn*.9)+r*mix(.13,.62,pow(1.-clamp(up,0.,1.),3.))*(1.-clamp(worn*.9,-.25,.4));c*=1.-.45*seam;gl_FragColor=vec4(c,1.); \n#include <tonemapping_fragment>')}});
 floor.material.uniforms.noiseMap.value=grain;floor.rotation.x=-Math.PI/2;
 let normal=mesh(new T.Group(),new T.PlaneGeometry(70,60),M(0x3f4b55,.27,.4));normal.rotation.x=-Math.PI/2;normal.position.y=-.001;
 return {floor,normal}
}
export function buildHall(scene){
 let solid=group(),ceiling=group(),floorDetails=group(),distant=group();
 scene.add(solid,ceiling,floorDetails,distant);
 const {floor,normal}=concrete();scene.add(floor,normal);
 let paint=M(0x697884,.34),truss=M(0x3a4650,.52),dark=M(0x131e25,.4),rubber=M(0x091119,.14),alu=M(0xa3b2be,.8,.31),zinc=M(0x677883,.78,.26),wall=M(0x3f4c57,.24),pearl=M(0xc6ced1,.33),teal=M(0x05b49f,.35),haz=M(0xf19e31),led=B(0xb3efff),jade=B(0x03edce),cool=B(0xd7f3ff),white=B(0xffffff);white.color.multiplyScalar(5);cool.color.multiplyScalar(2.45);jade.color.multiplyScalar(1.6);
 // Roof trusses, transfer girders, forty-metre services and busbars
 box(ceiling,dark,0,8.31,0,56,.3,53);
 for(let i=-22;i<=22;i+=1)box(ceiling,truss,i,8.1,0,.064,.18,53);
 function beam(g,m,a,b,r=.04){let d=b.clone().sub(a),mid=a.clone().lerp(b,.5);let o=box(g,m,...mid.toArray(),r,d.length(),r);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
 for(let z=-23;z<24;z+=5.5){
 for(let y of [6.76,7.93])box(ceiling,paint,0,y,z,48,.13,.22);
 for(let i=-24;i<24;i+=1.5)beam(ceiling,truss,V(i,(i/1.5)%2?6.82:7.9,z),V(i+1.5,(i/1.5)%2?7.9:6.82,z),.085);
 for(let x of [-20,-9.6,9.6,20]){
 box(solid,truss,x,3.4,z,.32,6.8,.32);
 for(let s of [-1,1])box(solid,paint,x+s*.17,3.4,z,.036,6.8,.4);
 box(solid,teal,x,1.07,z,.395,.15,.435);
 beam(ceiling,paint,V(x,5.6,z),V(x-1.5,6.76,z),.12);beam(ceiling,paint,V(x,5.6,z),V(x+1.5,6.76,z),.12)
 }
 }
 for(let i=-19;i<=20;i+=4.1){
   box(ceiling,dark,i,6.35,0,.32,.16,49);
   for(let z=-22;z<23;z+=4.1){
   box(ceiling,alu,i,6.23,z,.29,.08,3.97);
   box(ceiling,white,i,6.18,z,.21,.033,3.85);
   box(ceiling,zinc,i,6.55,z,.05,.6,.06);
   }
   box(ceiling,truss,i+.45,6.36,0,.24,.14,51);
   box(ceiling,zinc,i+.45,6.28,0,.25,.035,51);
 }
 for(let x of [-9,-4.6,4.9,9.6]){
   cyl(ceiling,zinc,x,5.95,0,.32,48,20).rotation.x=1.571;
   for(let z=-24;z<=24;z+=1.5)cyl(ceiling,alu,x,5.95,z,.335,.038,20).rotation.x=1.571;
   for(let j=0;j<3;j++)cyl(ceiling,[teal,alu,dark][j],x+.49+j*.165,5.92,0,.059,48,10).rotation.x=1.571;
 }
 // Linear work lights low over each process row
 for(let z of [-16.3,-9.55,-3.7,6,12,18]){
 for(let a of [-1,1]){
   box(ceiling,truss,0,4.52,z+a*.6,38,.15,.16);
   for(let x=-16;x<19;x+=3.6){
     box(ceiling,alu,x,4.446,z+a*.6,3.47,.064,.16);
     box(ceiling,cool,x,4.4,z+a*.6,3.32,.043,.11);
     box(ceiling,paint,x,5.53,z+a*.6,.028,2,.029)
   }
 }
 }
 // Diffuse clerestory and mullions
 for(let z of [-23.5,23.5]){
   box(solid,wall,0,4,z,48,8,.25);
   for(let x=-21;x<23;x+=2.2){
    box(solid,dark,x,5.32,z-Math.sign(z)*.13,2.14,3.4,.145);
    for(let k=0;k<3;k++)box(solid,k===0?led:cool,x,4.35+k*1.06,z-Math.sign(z)*.22,2.02,.99,.048)
   }
 }
 for(let x of [-23.5,23.5]){
 box(solid,wall,x,4,0,.33,8,48);
 for(let z=-21;z<23;z+=1.7)box(solid,led,x-Math.sign(x)*.21,5.24,z,.05,2.7,1.56)}
 // Rows of enclosed CNC cells, service hatches, interlocks
 function bank(x,z,rot){
 let r=group();distant.add(r);r.position.set(x,0,z);r.rotation.y=rot;
 box(r,dark,0,1.34,0,3.65,2.64,2.3,.046);box(r,paint,0,.35,0,3.7,.5,2.4);
 box(r,pearl,0,2.39,.09,3.7,.58,2.33);box(r,pearl,0,.85,.09,3.7,.58,2.33);
 for(let i of [-1,1]){box(r,pearl,1.45*i,1.6,.08,.8,1.3,2.35);
 box(r,truss,i*.52,1.59,1.16,.97,.89,.074);box(r,rubber,i*.52,1.59,1.21,.91,.78,.04);
 box(r,alu,i*.12,1.58,1.25,.035,.56,.076)}
 box(r,teal,0,2.19,1.26,3.64,.033,.036);box(r,alu,0,2.83,-.45,1.75,.44,.76);
 box(r,dark,1.38,1.53,1.36,.51,.81,.14);box(r,led,1.38,1.63,1.44,.39,.29,.05);
 box(r,jade,-1.32,2.76,.71,.067,.18,.067);box(r,cool,-.14,2.079,1.29,1.58,.022,.033);
 for(let j=0;j<7;j++)box(r,dark,-1.44,.71+j*.04,1.26,.46,.024,.01);
 r.updateMatrixWorld(true);for(let c of r.children.slice())distant.attach(c);distant.remove(r);
 }
 for(let z of [-17.4,-10.4,10.4,17.4])for(let x=-18;x<19;x+=4.55)bank(x,z,z<0?0:Math.PI);
 for(let x of [-15,15])for(let z of [-5,0,5])bank(x,z,-Math.sign(x)*Math.PI/2);
 // Epoxy lane markings and cable trenches
 for(let z of [-6.84,-1.61,2.5,4.12,6.9])for(let x=-18;x<18;x+=4){
  box(floorDetails,pearl,x,.002,z,3.97,.002,.044);
  if(z===2.5||z===-1.61)box(floorDetails,teal,x,.002,z+.1,3.97,.003,.072);
 }
 for(let x of [-4.9,-2.9,2.7,6.3])for(let z=-16;z<18;z+=.88)if(z<-5||z>5)box(floorDetails,haz,x,.004,z,.044,.005,.42);
 for(let x of [-4.85,3.21])for(let z=-1;z<3;z+=.42)box(floorDetails,pearl,x,.002,z,.033,.002,.31);
 for(let k=-10;k<=10;k++){box(floorDetails,dark,k*.59,.004,-1.19,.572,.009,.19);for(let j=0;j<12;j++)box(floorDetails,paint,k*.59-.254+j*.046,.009,-1.19,.023,.002,.164)}
 // Hero tending fixture and pallet transfer station
 let station=group();scene.add(station);station.position.set(1.34,0,.18);
 for(let x of [-.42,.42])for(let z of [-.39,.39]){
    cyl(station,rubber,x,.034,z,.075,.068);box(station,zinc,x,.39,z,.079,.72,.08);
    for(let d of [-1,1])box(station,dark,x+d*.019,.39,z+.04,.009,.70,.002)
 }
 box(station,truss,0,.401,0,.81,.546,.78,.018);box(station,dark,0,.725,0,1.05,.13,1.02,.026);
 box(station,alu,0,.797,0,1.02,.028,.98,.007);
 for(let i=-8;i<=8;i++)box(station,zinc,i*.059,.829,0,.053,.038,.97,.004);
 for(let z of [-.25,.25])for(let x of [-.25,.25]){box(station,truss,x,.865,z,.28,.037,.23,.009);for(let a of [-1,1])box(station,alu,x+.094*a,.898,z,.048,.048,.14,.006)}
 box(station,jade,0,.769,.512,.93,.009,.004);box(station,teal,.38,.415,.39,.008,.5,.016);
 box(station,paint,0,.413,.396,.722,.49,.014,.006);
 for(let i=0;i<7;i++)box(station,dark,.172,.353+i*.025,.407,.269,.009,.015);
 plate(station,'P  /  01',-.17,.515,.407,.237,.073);
 plate(station,'PALLET   01',-.31,.718,.513,.31,.066);
 // Recessed platform detail under main arm
 cyl(solid,dark,0,.025,0,.515,.05,64);cyl(solid,alu,0,.05,0,.485,.012,64);
 for(let i=0;i<16;i++)cyl(solid,dark,.437*Math.sin(i*.3927),.06,.437*Math.cos(i*.3927),.018,.015,6);
 for(let g of [solid,ceiling,station,floorDetails,distant])combine(g);
 for(let [x,z,w,d] of [[0,0,2.8,2.2],[1.34,.18,2.4,2],[-3.38,-3.9,7,5],[2.2,-4.2,8,4.8],[4.63,.34,5,6.4],[-6.4,.38,5,8],[0,0,1.1,1.2]])shade(scene,x,.014,z,w,d);
 let hiddenShadows=group();scene.add(hiddenShadows);
 for(let z of [-17.4,-10.4,10.4,17.4])shade(hiddenShadows,0,.012,z,52,6);
 shade(hiddenShadows,-4,.012,6.9,2,2.1);
 const signs=[];for(let x of [-8.2,7.4]){
 let sign=group();signs.push(sign);scene.add(sign);sign.position.set(x,3.65,-6.5);box(sign,dark,0,0,0,3.44,.67,.1);
 plate(sign,x<0?'FABRICATION    /    01':'ASSEMBLY    /    02',0,0,.056,3.14,.44);box(sign,jade,-1.67,0,.051,.044,.66,.01)
 for(let a of [-1,1])box(sign,truss,a*1.43,1.3,0,.015,2.05,.015)
 }
 let logo=new T.TextureLoader().load('assets/forge.webp');logo.colorSpace=T.SRGBColorSpace;
 const logoMat=new T.MeshBasicMaterial({map:logo});
 for(let xpos of [-4.5,11.45,-13]){
 let sign=group();signs.push(sign);scene.add(sign);sign.position.set(xpos,3.52,-9.33);
 box(sign,dark,0,0,0,3.74,1.154,.2,.04);mesh(sign,new T.PlaneGeometry(3.5,1.17),logoMat,0,0,.11);
 for(let x of [-1.45,1.45])box(sign,dark,x,1.7,0,.036,2.5,.036)
 }
 return {floor,normal,distant,ceiling,signs,hiddenShadows}
}
