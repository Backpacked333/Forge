import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createFloor7} from './floor7.js';

const V=(...xyz)=>new T.Vector3(...xyz);
const H=Math.PI/2,F=Math.PI*2, {smootherstep:ease,lerp}=T.MathUtils;
const ink=0x101a21,belt=0x1b2931,iron=0x33414c,edge=0x8697a2,pearl=0xd5e0e2,silver=0xb7c8d2,brass=0xd98f36,ochre=0xf8af30,blue=0x0d303c,cable=0x070c0f,sea=0x0d9c89;
const neon=new T.Color(.08,2.1,1.57),day=new T.Color(3.8,5.4,6),tube=new T.Color(5.6,6,5.7),caution=new T.Color(4.2,.72,.02);
const layout={C1:[-7.95,-6.4],C2:[-2.65,-6.4],C3:[2.65,-6.4],C4:[7.95,-6.4],Q1:[-6.85,0],L1:[0,0],Q2:[6.85,0],A1:[-6.85,6.4],A2:[0,6.4],T1:[6.85,6.4]};
const mat=(m,r)=>new T.MeshStandardMaterial({metalness:m,roughness:r});
const two=[-1,1];
function gritTexture(){
 const s=256,arr=new Uint8Array(s*s*4);
 let seed=129;
 for(let i=0;i<s*s;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const x=i%s,z=i/s|0;
   let c=201+((seed>>>24)-128)*.16+7*Math.sin(F*(x+z)/s*5)+5*Math.sin(F*(x-2*z)/s*16);
   c-=x===1||z===1?44:0;
   arr.fill(c,i*4,i*4+3);arr[i*4+3]=255
 }
 const map=new T.DataTexture(arr,s,s);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;return map
}
function sprite(){
 const d=new Uint8Array(64*64*4);
 for(let j=0;j<4096;j++){
    let r=((j%64-31.5)**2+((j>>6)-31.5)**2)/980;
    d.fill(255,j*4,j*4+3);d[4*j+3]=255*Math.max(0,1-r)**3;
 }
 const map=new T.DataTexture(d,64,64);map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
function hallBatch(root){
 const C=new T.BoxGeometry(),R=new RoundedBoxGeometry(1,1,1,1,.047),
   Y=new T.CylinderGeometry(.5,.5,1,10),D=new T.CylinderGeometry(.5,.5,1,20),P=new T.PlaneGeometry(),
   J=new T.TorusGeometry(.42,.08,5,21).rotateX(H);
 const paint=mat(.36,.4),metal=mat(.86,.24),emissive=new T.MeshBasicMaterial(),rubber=mat(.1,.65),
    glass=new T.MeshPhysicalMaterial({color:0xffffff,metalness:.4,roughness:.12,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
 const map=sprite(),shade=new T.MeshBasicMaterial({map,transparent:true,opacity:.9,depthWrite:false}),glint=new T.MeshBasicMaterial({map,transparent:true,opacity:.37,blending:T.AdditiveBlending,depthWrite:false});
 const piece=new T.Object3D(),color=new T.Color(),axis=V(0,1,0),up=V(0,1,0),batches=new Map();
 function add(g,m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const key=g.id+','+m.id;
   if(!batches.has(key))batches.set(key,{g,m,instances:[]});
   let data=batches.get(key).instances;
   piece.position.set(x,y,z);piece.scale.set(w,h,d);
   if(rx?.isQuaternion)piece.quaternion.copy(rx);
   else piece.rotation.set(rx,ry,rz);
   piece.updateMatrix();data.push([piece.matrix.clone(),color.set(c).clone()])
 }
 function compile(){
   for(let {g,m,instances:list} of batches.values()){
     if(!list.length)continue;
     const inst=new T.InstancedMesh(g,m,list.length);
     list.forEach(([q,c],i)=>{inst.setMatrixAt(i,q);inst.setColorAt(i,c)});
     root.add(inst);
   }
   batches.clear()
 }
 const box=(c,...a)=>add(C,paint,c,...a),round=(c,...a)=>add(R,paint,c,...a),steel=(c,...a)=>add(C,metal,c,...a),
     glow=(c,...a)=>add(C,emissive,c,...a),pane=(c,...a)=>add(P,glass,c,...a.slice(0,5),1,...a.slice(5)),
     cyl=(c,x,y,z,d,h,rx=0,rz=0)=>add(d>.13?D:Y,metal,c,x,y,z,d,h,d,rx,0,rz),
     hoop=(c,x,y,z,d,rx=0)=>add(J,metal,c,x,y,z,d,d,d,rx),shadow=(x,y,z,w,d)=>add(P,shade,0,x,y,z,w,d,1,-H),
     bloom=(c,x,y,z,w,d,rx=-H)=>add(P,glint,c,x,y,z,w,d,1,rx);
 function line(c,start,end,size,rod=false){
    axis.set(end[0]-start[0],end[1]-start[1],end[2]-start[2]);
    const len=axis.length();
    if(len<.001)return;
    add(rod?Y:C,rod?rubber:paint,c,(start[0]+end[0])/2,(start[1]+end[1])/2,(start[2]+end[2])/2,size,len,size,new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
 }
 return {box,round,steel,glow,pane,cyl,hoop,shadow,bloom,line,compile}
}
// Corrugated walls, utility mezzanines and an open crane runway. Roof bays above
// the camera are cut away for the overhead view. All dimensions are in metres.
function shell(root,roof){
 const {box,steel,glow,cyl,bloom,shadow,line,compile}=hallBatch(root);
 const floorMap=gritTexture();floorMap.repeat.set(27,26);
 const ground=new T.Mesh(new T.PlaneGeometry(108,104),new T.MeshStandardMaterial({color:0x52616c,metalness:.4,roughness:.41,map:floorMap}));
 ground.rotation.x=-H;ground.position.y=-.01;root.add(ground);
 for(let side of two){
   const z=side*47;
   box(iron,0,5.7,z,104,11.5,.32);
   for(let i=-49;i<=49;i++){
     box(edge,i,5.6,z-.2*side,.044,11.3,.086);
     if(i%2===0){
       glow(0xb3d9e8,i,7.6,z-.18*side,1.89,3.82,.039);
       for(let k of [6.7,8.36])box(ink,i,k,z-.21*side,2,.063,.07)
     }
   }
   box(iron,51*side,5.8,0,.38,11.6,94);
   for(let i=-45;i<=45;i+=2)glow(0xb2ccda,50.78*side,7.85,i,.05,4.31,1.92);
   for(let x of [-43,-29,-15,0,15,29,43]){
     box(belt,x,2.614,45.97*side,6,5.35,.66);
     for(let j=0;j<19;j++)box(edge,x,.124+j*.25,45.6*side,5.73,.243,.12);
     glow(day,x,5.54,45.66*side,4,.111,.172);
     for(let s of two)box(ochre,x+s*3.01,.72,45.47*side,.21,1.44,.2)
   }
   for(let i=-3;i<=3;i++)cyl(i===-2?0xb9372b:silver,side*14.13,6.24+i*.23,0,.168,92,H);
   box(iron,14.42*side,5.14,0,.4,.31,93);
   for(let z=-42;z<47;z+=12)for(let span of [14.47,38.2]){
     const x=span*side;
     if(span===14.47&&z===-6)continue;
     box(iron,x,5,z,.484,10,.49);
     for(let s of two)steel(edge,x+.257*s,5,z,.066,10,.66);
     box(ink,x,.24,z,.86,.48,.93);
     box(ochre,x,1,z,.69,1.54,.76);
     for(let h of [.57,.787,1.37,1.587])box(ink,x,h,z,.705,.09,.775);
     line(iron,[x,7.25,z],[x-3*side,9.99,z],.24);
     shadow(x,.001,z,3,3)
   }
   // Raised inspection walkway at the back of the machining row.
   let rz=side*13.25;
   for(let y of [4.32,4.57])box(iron,0,y,rz,86,.19,2.48);
   for(let s of two){
     let v=rz+s*1.145;
     for(let h of [4.77,5.18,5.73])box(ochre,0,h,v,86,h===4.77?.14:.045,.051);
     for(let x=-42;x<=42;x+=1.5)box(ochre,x,5.12,v,.046,1.148,.05);
     for(let x=-42;x<=42;x+=6){
       box(belt,x,2.15,v,.223,4.31,.22);
       line(edge,[x,2.95,v],[x+1.86,4.24,v],.136);
       glow(day,x+2.7,4.15,v,3.52,.046,.08);
     }
   }
   for(let x=-42;x<=42;x+=12){
     box(iron,x,4.41,rz,4.72,.49,2.5);
     for(let h of [4.31,4.5])box(edge,x,h,rz,4.69,.034,2.51)
   }
   for(let i=-3;i<=3;i++)cyl(i===-2?0x8aa0b2:i===1?brass:iron,0,3.93,rz+i*.276,.178,86,0,H);
   for(let lineX of [12.35,15.03,33.43,37.26]){
     box(ochre,side*lineX,0,0,.073,.012,88);
     for(let j=-43;j<43;j+=1.8)box(pearl,side*(lineX+.18),0,j,.055,.01,.68);
   }
   for(let x=-40;x<=40;x+=.46){
     if(Math.abs(x)>10&&Math.abs(x)<18)box(pearl,x,.003,9.44*side,.24,.02,1.79);
     if(Math.abs(x)<10)box(ochre,x,.003,10.63*side,.26,.021,.452,0,.56)
   }
   for(let x=-45;x<47;x+=4){
     bloom(0xd5effa,x,.008,side*11.8,6,1.2);
     bloom(0xe7ffff,x,4.065,side*11.93,4,1.46,0)
   }
 }
 compile();
 const b=hallBatch(roof);
 b.box(iron,0,11.78,0,105,.33,95);
 for(let x=-48;x<=48;x+=.5)b.box(belt,x,11.56,0,.109,.187,94);
 for(let z=-44;z<=44;z+=8){
   for(let h of [9.65,11.18]){
     b.box(edge,0,h,z,102,.108,.28);
     b.box(iron,0,h+.074,z,102,.196,.153)
   }
   for(let i=-50;i<50;i+=2)b.line(iron,[i,9.74+(i%4===0?0:1.29),z],[i+2,9.74+(i%4===0?1.29:0),z],.101);
   for(let x=-46;x<=46;x+=4){
     b.glow(0xc3e5f8,x,11.377,z+3.54,3.75,.069,3.08);
     b.box(ink,x,11.263,z+3.54,.096,.11,3.06);
     for(let dz of [-.65,.65])b.box(ink,x,11.27,z+3.54+dz,3.78,.11,.057);
     for(let k of two)b.box(iron,x+k*1.55,8.696,z,.031,1.8,.029);
     b.box(iron,x,7.81,z,3.65,.14,.303);
     for(let k of two)b.glow(tube,x,7.72,z+k*.082,3.56,.085,.071);
   }
 }
 for(let x of [-36,-24,-12,-4,4,12,24,36]){
   for(let y of [-.15,.15])b.box(belt,x,.04+y+8.6,0,.98,.04,90);
   for(let i=-2;i<=2;i++)b.cyl(i===0?0xcd5736:edge,x+i*.22,8.59,0,.135,89,H);
   for(let z=-43;z<=43;z+=1.5)b.box(edge,x,8.598,z,1.074,.386,.061)
 }
 for(let z of [-18,21]){
    for(let s of two){
      b.box(ochre,0,7.37,z+s*.63,47,.68,.674);
      b.box(iron,0,7,z+s*.63,47,.14,.71);
      for(let x=-23;x<24;x++)b.box(brass,x,7.37,z+s*.63,.07,.68,.722)
    }
    b.box(iron,4,7.615,z,3.56,1.02,2.51);b.box(ochre,4,6.75,z,1.291,.77,.632)
 }
 b.compile()
}

// Every active cell retains the original moving deck and its route. Frames,
// windows, isolation strips and HMI sit outside the working volume.
function enclose(root){
 const {box,steel,glow,cyl,round,pane,hoop,bloom,shadow,line,compile}=hallBatch(root);
 const names={C:'MACHINING',Q:'METROLOGY',L:'SHIM CUT',A:'ASSEMBLY',T:'FINAL TEST'};
 const canvas=typeof document!=='undefined'&&document.createElement;
 const signs=[];
 for(const [id,[x,z]] of Object.entries(layout)){
   const cnc=id[0]==='C',gauge=id[0]==='Q',bench=id[0]==='A'||id[0]==='T';
   const top=cnc?2.67:bench?2.443:2.547;
   const w=cnc?2.117:2.153;
   for(let s of two){
     let a=x+s*w;
     const shell=cnc?pearl:bench?iron:silver;
     // Panelized side walls and sight windows
     for(let j of [-1,1]){
       const v=z+j*1.443;
       box(shell,a,top/2+.221,v,.148,top-.391,.138);
       box(ink,a+.08*s,top/2+.221,v,.025,top-.391,.06);
       steel(silver,a-.088*s,top/2+.221,v,.032,top-.39,.09);
       for(let h of [.64,1.88,2.21])cyl(ink,a+s*.096,h,v,.052,.034,0,H)
     }
     for(let k of [top-.049,.797])box(shell,a,k,z,.149,k<1?.649:.125,2.84);
     pane(0x62a8b5,a,top/2+.515,z,2.746,top-1.101,0,H);
     box(ink,a,1.132,z,.16,.058,2.86);
     box(shell,a,1.407,z-1.151,.15,1.973,.531);
     for(let j=0;j<9;j++)box(ink,a+.079*s,.605+j*.047,z-.356,.021,.022,1.205);
     box(ink,a,top-.101,z,.29,.198,3.388);
     steel(silver,a,top-.028,z,.188,.041,3.357);
     glow(day,a-.13*s,top-.183,z,.068,.037,2.87);
     shadow(a,.005,z,1.45,4.758);
     // Loading gate hinge; side covers expose the work in cutaway.
     if(cnc||id==='L1'){
       let b=x+s*1.803;
       box(shell,b,1.374,z+1.52,.497,1.792,.123);
       for(let h of [.54,2.184])box(ink,b,h,z+1.61,.482,.067,.079);
       steel(iron,b,1.383,z+1.586,.411,1.311,.027);
       for(let h of [.601,2.108])box(silver,b,h,z+1.595,.195,.047,.043);
       box(ink,x+s*1.494,1.541,z+1.581,.057,1.82,.074);
       pane(0x52939a,x+s*.76,1.51,z+1.541,1.46,1.737);
       box(ochre,x+s*1.461,.805,z+1.606,.022,.314,.032)
     }
   }
   // Motor air filters, fog extractors, conduits on rear faces
   let rz=z-1.876;
   round(silver,x-1.5,1.171,rz,.96,1.951,.489);
   box(belt,x-.362,1.105,rz,.98,1.824,.351);
   for(let n=0;n<13;n++)box(ink,x-1.5,.913+n*.059,rz-.249,.721,.038,.019);
   for(let j=0;j<4;j++){
      let a=x+.34+j*.203;
      cyl(j===2?sea:iron,a,1.174,rz,.096,1.74);
      for(let y of [.487,1.719])cyl(edge,a,y,rz,.133,.122)
   }
   for(let j=0;j<2;j++){
      let a=x+1.335+j*.497;
      box(iron,a,1.149,rz,.464,1.371,.372);
      hoop(edge,a,1.449,rz-.219,.407,H)
   }
   box(ink,x,top-.093,z-1.512,4.369,.212,.236);
   glow(day,x,top-.189,z-1.418,3.697,.027,.065);
   box(iron,x,top-.081,z+1.541,4.37,.147,.115);
   round(pearl,x,top-.036,z+1.561,4.433,.256,.163);
   box(ink,x,top-.176,z+1.531,4.407,.063,.187);
   glow(day,x,top-.217,z+1.475,2.801,.027,.028);
   for(let j=-8;j<9;j++)box(iron,x-.516+j*.08,top+.083,z-1.521,.027,.089,.205);
   // HMI, key switches and mushroom stop
   const hx=x+1.873,hz=z+1.703;
   box(ink,hx,1.303,hz-.027,.548,.25,.102,-.36);
   for(let j=0;j<5;j++)for(let k=0;k<3;k++)box(j===4&&k===1?ochre:edge,hx-.201+j*.062,1.361-k*.061,hz+.062-.021*k,.041,.038,.054,-.36);
   cyl(ochre,hx+.147,1.329,hz+.036,.124,.079,H);cyl(0xb63128,hx+.147,1.329,hz+.083,.091,.059,H);
   for(let n=0;n<5;n++)box(ink,hx-.083+n*.046,1.951,hz-.035,.026,.028,.014);
   for(let j=0;j<4;j++)box(ink,x-1.942+j*.191,top-.017,z+1.655,.091,.152,.014,0,0,.427);
   signs.push([id,x,top-.028,z+1.647]);
   bloom(0x9bffff,x,.041,z+1.888,4,.957);
   if(!bench){
      const dark=cnc?0x195473:0x20624c;
      for(let j=0;j<5;j++){
         const sx=x+1.713+j*.076;
         glow(j%2?0xffffff:dark,sx,1.742,hz-.027,.014,.084,.077,-.4)
      }
   }
 }
 if(canvas){
    const img=document.createElement('canvas');img.width=1024;img.height=1280;
    const c=img.getContext('2d');
    for(let j=0;j<signs.length;j++){
      const id=signs[j][0];
      c.fillStyle='#c8d6de';c.fillRect(0,j*128,1024,128);
      c.fillStyle='#1b303b';c.fillRect(0,j*128,217,128);
      c.fillStyle='#03dec3';c.font='bold 103px monospace';c.fillText(id,43,j*128+104);
      c.fillStyle='#243842';c.font='bold 68px sans-serif';c.fillText(names[id[0]],249,j*128+89,535);
      c.fillStyle='#23343c';
      for(let x=817;x<1004;x+=7)c.fillRect(x,j*128+25,(x*j)%5+2,80)
    }
    const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    const m=new T.MeshBasicMaterial({map:tex});
    signs.forEach(([id,x,y,z],idx)=>{
      const geo=new T.PlaneGeometry(1.689,.211);
      for(let i=0;i<4;i++)geo.attributes.uv.setY(i,1-(idx+1-geo.attributes.uv.getY(i))*.1);
      const o=new T.Mesh(geo,m);o.position.set(x+.868,y,z);root.add(o)
    })
 }
 // Ground-mounted isolators and barrier mesh at the aisle edge.
 for(let side of two){
   const x=side*12.027;
   for(let i=-10;i<=10;i++){
     const gap=i===-4||i===-3||i===3||i===4;
     if(gap)continue;
     box(ochre,x,.76,i,.054,1.52,.064);
     box(ink,x,.077,i,.159,.14,.143);
     if(i===-5||i===2||i===10)continue;
     box(iron,x,1.479,i+.49,.064,.058,.967);
     box(iron,x,.27,i+.49,.064,.057,.967);
     for(let n=1;n<8;n++)box(belt,x,.867,i+n/8,.019,1.189,.014);
     for(let n=1;n<6;n++)box(iron,x,.27+n*.2,i+.49,.014,.014,.962)
   }
   for(let z of [4.87,-7.47,.58]){
     const a=x+.55*side;
     box(iron,a,.58,z,.725,1.16,.806);
     box(pearl,a,.65,z,.733,.923,.821);
     box(ink,a,.261,z-.411,.57,.099,.021);
     for(let h of [.88,.942,.994])box(iron,a,h,z+.414,.54,.022,.023);
     glow(neon,a,1.131,z+.414,.392,.04,.027);
     shadow(a,.01,z,1.95,1.97)
   }
 }
 compile()
}
// The neighboring rows have their own occupancy pattern and are scenery,
// never a source of extra available slots in the scheduler.
function district(root){
 const {box,steel,glow,cyl,shadow,bloom,compile}=hallBatch(root);
 for(let x=-45;x<46;x+=6)for(let z=-40;z<=40;z+=8){
   if(Math.abs(x)<16&&Math.abs(z)<16)continue;
   let s=z>0?-1:1,f=z+1.77*s,h=2.43+.461*Math.cos(2*x+z);
   box(belt,x,h*.5,z,4.8,h,3.46);
   box(iron,x,.432,z,4.931,.793,3.57);
   box(0x9daeb7,x,h-.239,z,4.93,.522,3.56);
   box(ink,x,h+.054,z,3.919,.178,2.758);
   for(let i of two){
      box(0x9ba9b1,x+i*1.92,h*.535,z,.921,h*.886,3.62);
      box(ink,x+i*.746,1.292,f,1.428,1.509,.087);
      box(0x245264,x+i*.746,1.291,f+.055*s,1.062,.95,.075);
      glow((x+z)%3?0x70d9de:0x8cbbd3,x+i*.755,1.724,f+.112*s,.955,.029,.018);
      box(iron,x+i*2.097,h-.374,f+.066*s,.418,.513,.136)
   }
   glow((x*z)%5===1?caution:neon,x-2.131,h+.262,f-.439*s,.13,.329,.114);
   glow(day,x,h-.199,f+.016*s,2.433,.059,.043);
   shadow(x,0,z,9,7);
   if(Math.abs(z)<25){
     for(let i=0;i<7;i++)box(ink,x-1.951,1.223+i*.079,f+.074*s,.543,.034,.052);
     for(let i of two){
       box(iron,x+i*.19,1.19,f+.105*s,.056,.43,.153);
       box(iron,x+i*1.294,h+.091,z+1.482*s,.127,.433,.178);
       box(edge,x+i*1.294,h+.315,z, .141,.072,3.125)
     }
     box(belt,x,2.738,z,.329,.289,3.51);
     box(iron,x+1.99,h+.213,z,.517,.466,1.447);
     for(let j=0;j<2;j++)cyl(silver,x+1.988,h+.457,z-.473+j*.711,.431,.034);
     bloom(0x3d9dc5,x,.007,z+2.12*s,3.581,1.951)
   }
 }
 compile()
}

// Twin linear manipulators. The loose ring leaves the staging socket only
// after the fingers close, and is released at the opposite socket.
function gantry(root){
 const {box,cyl,steel,glow,line,compile}=hallBatch(root);
 const z=-4.335;
 for(let s of two){
   const x=s*10.149;
   box(ink,x,.19,z,.508,.38,.514);
   box(silver,x,1.939,z,.289,3.88,.309);
   box(iron,x,1.924,z+.147,.151,3.737,.052);
   line(belt,[x,2.667,z],[x-s*1.089,3.62,z],.188);
   for(let i=0;i<3;i++)box(ochre,x,i*.102+.491,z,.32,.062,.336)
 }
 for(let s of two){
   box(belt,0,3.707,z+s*.292,21.08,.341,.227);
   steel(edge,0,3.844,z+s*.292,21.29,.144,.267);
   steel(silver,0,3.739,z+s*.432,21.061,.081,.065);
   glow(day,0,3.539,z+s*.29,20.12,.038,.055);
   for(let j=-23;j<24;j++)cyl(cable,j*.44,3.697,z+s*.402,.055,.064,H)
 }
 for(let j=-44;j<=44;j++)box(iron,j*.236,3.918,z,.068,.061,.743);
 for(let a of [-7.95,-2.65,2.65,7.95]){
   cyl(iron,a,.541,z,.636,.172);cyl(edge,a,.642,z,.544,.042);
   for(let s of two)box(ink,a,.598,z+s*.337,.518,.131,.074)
 }
 // A supported drag chain returns the moving cable bundle to a fixed trough.
 for(let s of two){
    box(ink,5.3*s,4.002,z-.356,9.172,.155,.279);
    for(let j=0;j<42;j++)box(edge,(.83+j*.214)*s,4.09,z-.356,.054,.025,.261)
 }
 compile();
 const travel=[];
 for(let i of two){
   const head=new T.Group();root.add(head);const b=hallBatch(head);
   b.round(iron,0,3.762,0,1.074,.544,1.028);
   b.round(pearl,0,3.698,.52,.891,.441,.126);
   b.glow(neon,0,3.751,.588,.589,.046,.019);
   b.box(ink,0,3.283,0,.729,.463,.724);
   b.cyl(silver,0,3.057,0,.558,.098);
   for(let s of two){
      b.box(iron,s*.327,4.218,0,.249,.516,.367);
      b.cyl(edge,s*.337,4.364,.199,.208,.071,H);
      for(let j=0;j<7;j++)b.box(ink,s*.327,4.009+j*.035,.19,.201,.014,.04)
   }
   b.cyl(ochre,0,3.293,0,.989,.044);
   b.compile();
   const moving=new T.Group();head.add(moving);
   const d=hallBatch(moving);
   d.cyl(iron,0,.508,0,.259,.326);
   d.cyl(silver,0,.384,0,.343,.07);
   d.box(ink,0,.293,0,.693,.162,.21);d.glow(neon,0,.299,.108,.344,.037,.014);
   for(let k=0;k<6;k++)d.cyl(k===5?ochre:edge,0,.495+k*.046,0,.327,.021);
   d.compile();
   const sleeves=[],fingers=[];
   for(let j=0;j<2;j++){
      let mesh=new T.Mesh(new T.CylinderGeometry(.197-j*.038,.197-j*.038,1,16),new T.MeshStandardMaterial({color:j?silver:iron,metalness:.8,roughness:.284}));
      head.add(mesh);sleeves.push(mesh);
      const grip=new T.Mesh(new T.BoxGeometry(.075,.294,.163),new T.MeshStandardMaterial({color:silver,metalness:.74}));
      moving.add(grip);fingers.push(grip)
   }
   const work=new T.Group();root.add(work);
   const ring=hallBatch(work);
   for(let k=0;k<5;k++)ring.hoop(k%2?edge:pearl,0,(k-2)*.034,0,.465);
   ring.compile();
   const chain=new T.InstancedMesh(new T.BoxGeometry(.13,.104,.16),new T.MeshStandardMaterial({color:iron,roughness:.43,metalness:.54}),82);
   chain.frustumCulled=false;root.add(chain);
   const pose=new T.Object3D();
   travel.push((t,down)=>{
      if(down) t=10.8*((i>0?.827:.827)-(i>0?.25:.09));
      let u=(t/10.8+(i>0?.25:.09))%1;
      const from=i*7.95,to=i*2.65;
      const x=lerp(from,to,ease(u,.23,.49)-ease(u,.73,.987));
      const phase=(u+.5)%.5;
      const h=2.182-1.414*(ease(phase,.0,.081)-ease(phase,.134,.228));
      const grasp=ease(u,.086,.133)-ease(u,.585,.629);
      head.position.set(x,0,z);moving.position.y=h;
      const lo=h+.636,hi=3.144,mid=(lo+hi)/2;
      sleeves.forEach((o,k)=>{let top=k?mid+.016:hi,bottom=k?lo:mid-.029;o.position.y=(top+bottom)/2;o.scale.y=top-bottom});
      fingers.forEach((o,k)=>o.position.set((k?1:-1)*(.352-.081*grasp),.096,0));
      work.visible=u<.745;
      work.position.set(u<.086?from:u>.61?to:x,u<.086||u>.61?.769:h,z);
      // Constant chain length apportioned between two runs and a fixed-radius half turn.
      const travelX=Math.abs(x),a=.91,rad=.214,limit=9.1,xt=(limit+travelX+a)/2;
      for(let k=0;k<75;k++){
         const y=4.131,arc=(limit+rad*Math.PI)*(k+.5)/75;
         if(arc<xt-a){
            pose.position.set((a+arc)*i,y,z-.388);
            pose.rotation.z=0
         }else if(arc<xt-a+Math.PI*rad){
            const theta=(arc-xt+a)/rad;
            pose.position.set((xt+rad*Math.sin(theta))*i,y+rad*(1-Math.cos(theta)),z-.388);
            pose.rotation.z=i*theta
         }else{
            pose.position.set((xt-(arc-(xt-a+Math.PI*rad)))*i,y+2*rad,z-.388);
            pose.rotation.z=0
         }
         pose.updateMatrix();chain.setMatrixAt(k,pose.matrix)
      }
      chain.count=75;chain.instanceMatrix.needsUpdate=true
   })
 }
 return (t,down)=>travel.forEach((f,j)=>f(t,down&&((layout[down][0]>0)===(j===1))))
}
function movers(root){
 const tracks=[];
 for(const s of two){
    const g=new T.Group();root.add(g);
    const p=hallBatch(g);
    p.round(iron,0,.239,0,1.556,.407,1.041);
    p.round(pearl,0,.462,0,1.537,.183,1.012);
    p.round(ink,0,.645,0,1.372,.197,.917);
    for(const f of two){
      p.glow(neon,0,.418,.514*f,1.322,.056,.032);
      for(const x of two){
         p.cyl(ink,x*.478,.162,.447*f,.323,.136,H);
         p.cyl(edge,x*.478,.162,.521*f,.134,.06,H)
      }
      for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)p.hoop(silver,i*.421,.753+j*.054,.223*f,.362)
    }
    p.shadow(0,.021,0,3.3,2.28);p.compile();
    tracks.push(t=>{g.position.set(s*((t*1.938+33)%88-44),0,s*11.252)})
 }
 return t=>tracks.forEach(m=>m(t))
}

export function createHall10(root){
 const main=createFloor7(root),roof=new T.Group();
 root.add(roof);
 const tiles=main.root.children.find(o=>o.material?.color.getHex()===0x121c25);
 if(tiles){
   const m=tiles.material;m.color.setHex(0x42505d);m.roughness=.34;m.map=gritTexture();m.needsUpdate=true
 }
 shell(root,roof);district(root);enclose(root);
 const tend=gantry(root),move=movers(root),shutter=interlock(root);
 let light=new T.PointLight(0xff832c,0,4.5,2);root.add(light);
 let scene=root;
 while(!scene.isScene&&scene.parent)scene=scene.parent;
 let old=scene.onBeforeRender;
 if(scene.isScene){
    scene.fog=new T.Fog(0x456171,20,75);
    scene.onBeforeRender=function(r,s,c){
      old?.call(this,r,s,c);
      const h=c.position.y;
      const dist=Math.hypot(c.position.z,c.position.x,c.position.y);
      roof.visible=h<6.71;
      if(!s.fog)return;
      s.fog.near=18+Math.max(0,dist-15)*.91;
      s.fog.far=s.fog.near+45;
    }
 }
 let time=0,phase=0,chart;
 function update(plan,minute,t,progress=undefined){
   chart=plan;time=t;phase=progress??(t%15)/15;
   const positions=main.update(plan,minute,t);
   move(t);
   const o=plan.outage;
   const down=o&&minute>=o.start&&minute<o.end;
   shutter(down?o.station:null,t);tend(t,down?o.station:null);
   if(down){
     const [x,z]=layout[o.station];
     light.position.set(x,1.49,z+1.269);
     light.intensity=2.1+2.8*(1+Math.sin(t*5));
   }else light.intensity=0;
   return positions
 }
 const anchors=Object.fromEntries(Object.entries(layout).map(([id,[x,z]])=>[id,V(x,2.89,z+.85)]));
 function view(mode='cinema'){
    const o=chart?.outage;
    const p=phase;
    if(mode==='overview')return {eye:V(2.8,31.3,20.6),target:V(0,.73,1.76)};
    if(mode==='bench')return {eye:V(-4.88+.77*Math.sin(time*.24),3.381,9.05),target:V(0,1.267,6.464)};
    if(mode==='aisle')return {eye:V(-9.02+2*Math.sin(time*.21),2.377,-2.687),target:V(-1.435,1.884,-4.631)};
    if(o||mode==='fault'){
        const x=layout[o?.station||'C4'][0];
        const next=layout[chart?.lots?.[o?.lot-1]?.tasks?.[0]?.station||o?.station||'C2'][0];
        const u=ease(p,.305,.49),v=ease(p,.66,1);
        let tx=lerp(x,next,u),sgn=Math.sign(x);
        let target=V(tx,1.71,-5.937+v*2.1);
        const eye=V(tx-4.073*sgn+u*6.881*sgn,3.272+1.45*u+9.77*v,-.131+2.7*u+9.734*v);
        return {eye,target}
    }
    const start=V(-8.27,2.718,-2.246),end=V(6.39,16.33,17.84);
    const target=V(-1.88,1.738,-5.543),aim=V(.357,.727,-1.48);
    const a=ease(p,.084,.993);
    const eye=start.lerp(end,a);
    eye.x+=2.932*Math.sin(Math.PI*p);
    eye.y+=2.921*Math.sin(Math.PI*p);
    target.lerp(aim,ease(p,.095,.85));
    return {eye,target}
 }
 return {update,view,root,anchors,dispose(){if(scene.isScene)scene.onBeforeRender=old;main.dispose()}}
}


// Physical lockout state on the failed mill. The shutter sits behind the
// infeed nest and drops no geometry over the shared carrier aisle.
function interlock(root){
 const g=new T.Group();g.visible=false;root.add(g);
 const b=hallBatch(g);
 b.box(ink,0,1.537,0,2.92,1.88,.084);
 for(let i=0;i<15;i++)b.box(iron,0,.66+.123*i,.046,2.871,.118,.024);
 for(let s of two){
    b.box(ochre,s*1.41,1.537,.063,.071,1.873,.056);
    b.glow(caution,s*1.352,1.537,.066,.016,1.846,.032);
    b.box(ink,0,1.537+s*.691,.07,2.681,.217,.033);
    for(let j=-8;j<=8;j++)b.box(ochre,j*.148,1.537+s*.691,.089,.067,.247,.009,0,0,-.582)
 }
 b.box(ink,0,1.537,.082,2.06,.461,.095);
 b.glow(caution,0,1.256,.094,1.92,.045,.044);
 b.compile();
 if(typeof document!=='undefined'&&document.createElement){
   const sheet=document.createElement('canvas');sheet.width=768;sheet.height=124;
   const c=sheet.getContext('2d');
   c.fillStyle='#121516';c.fillRect(0,0,768,124);
   c.fillStyle='#ffc361';c.textAlign='center';c.font='bold 88px monospace';c.fillText('SPINDLE LOCK',384,93);
   const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(1.925,.31),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,1.537,.135);
   g.add(sign)
 }
 const alarm=new T.Mesh(new T.CylinderGeometry(.107,.107,.242,12),new T.MeshBasicMaterial());
 alarm.position.set(-1.89,2.89,-.16);g.add(alarm);
 return (station,t)=>{
    g.visible=!!station;
    if(!station)return;
    const [x,z]=layout[station];g.position.set(x,0,z+1.687);
    alarm.material.color.copy(caution).multiplyScalar(.74+.59*Math.sin(t*5));
 }
}
