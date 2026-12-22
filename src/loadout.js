import * as T from 'three';
import {box, cyl, group, mesh, combine, shade, canvas, B, M} from './parts.js';

const ease = (x,a,b)=>T.MathUtils.smootherstep(x,a,b);
export function createDock(scene,job=null) {
  const rig=group(),van=group(),room=group(),belt=group(),door=group(),carton=group();
  scene.add(rig,room,belt);rig.add(van,door);
  const white=M(0xe1e9ed,.41,.25), steel=M(0x85939d,.75,.31), polished=M(0xcbd3d9,.84,.2),
    dark=M(0x16222a,.32,.37), rubber=M(0x0c0f13,.03,.7), seal=M(0x222b31,.24,.48),
    glass=M(0x163442,.63,.15), blue=M(0x0eb49f,.38,.24), cyan=B(0x10f4d6), amber=B(0xffaa3a),
    red=B(0xf5432d),lamp=B(0xcbefff),yellow=M(0xe3a139,.28,.45), cardboard=M(0xc39b68,.04,.8),
    tape=M(0xd1b78b,.15,.43), wall=M(0x35444e,.35,.5);
  lamp.color.multiplyScalar(2.6);
  function axis(g,m,x,y,z,r,h,dir='z',n=20){
    const c=cyl(g,m,x,y,z,r,h,n); if(dir==='z')c.rotation.x=Math.PI/2; if(dir==='x')c.rotation.z=Math.PI/2;return c
  }
  function profile(g,m,pts,z,d,r=.012){
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    shape.closePath();
    return mesh(g,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:r>0,bevelThickness:r,bevelSize:r,bevelSegments:2}),m,0,0,z)
  }
  const decal=(g,m,x,y,z,w,h,angle=0)=>{
    const o=mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=angle;return o
  };
  function sign(text,bg='#0c151a',fg='#ecf3f4',s=74){
    return new T.MeshBasicMaterial({map:canvas(768,128,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font='bold '+s+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h*.54,715)
    })})
  }
  const logo=new T.TextureLoader().load('assets/forge.webp');logo.colorSpace=T.SRGBColorSpace;logo.anisotropy=4;
  const branding=new T.MeshBasicMaterial({map:logo});
  const plate=sign('F G    2 0 4','#dce6ea','#1b262b',96),carrier=sign('01   /   ELECTRIC DELIVERY','#12202b','#e2e7ea',57);

  // Rolling chassis and independently rotating hubs. Cargo and cab share one wheelbase.
  box(van,dark,.42,.735,0,5.92,.21,1.48,.04);
  box(van,seal,.04,.506,0,2.62,.425,1.89,.065);
  for(let s of [-1,1]){
    box(van,steel,.06,.54,.946*s,2.39,.288,.033,.015);
    for(let i=0;i<11;i++)box(van,dark,-.974+i*.2,.54,.966*s,.009,.251,.012);
    box(van,blue,.04,.38,.966*s,2.46,.041,.065);
    box(van,dark,-2.236,.49,.89*s,.20,.56,.155);
    box(van,steel,-2.257,.369,0,.122,.141,2.141,.018);
  }
  let axle=group();
  axis(axle,rubber,0,0,0,.424,.315,'z',48);
  for(const j of [-1,0,1])axis(axle,seal,0,0,.094*j,.427,.078,'z',44);
  axis(axle,dark,0,0,.161,.355,.018,'z',40);
  axis(axle,steel,0,0,.169,.27,.027,'z',40);
  axis(axle,rubber,0,0,.183,.229,.013,'z',36);
  for(let i=0;i<10;i++){
    let a=i*Math.PI/5,c=Math.cos(a),s=Math.sin(a);
    box(axle,polished,.173*c,.173*s,.2,.133,.052,.018).rotation.z=a+.17;
    axis(axle,dark,.095*c,.095*s,.226,.014,.021,'z',6);
  }
  axis(axle,polished,0,0,.2,.126,.043,'z',30);
  axis(axle,dark,0,0,.226,.072,.025,'z',26);
  axis(axle,blue,0,0,.242,.052,.01,'z',26);
  combine(axle);
  const wheels=[];
  for(let x of [-1.536,2.681])for(let s of [-1,1]){
    const w=axle.clone();rig.add(w);w.position.set(x,.427,s*.889);w.rotation.y=s<0?Math.PI:0;wheels.push([w,s]);
    shade(rig,x,.011,s*.897,1.46,.89,1);
    const arch=mesh(van, new T.TorusGeometry(.492,.039,6,28,Math.PI),seal,x,.427,1.016*s);
    arch.scale.z=1.8;
  }
  shade(rig,.55,.004,0,9.08,4.15,.96);shade(rig,.55,.005,0,7.4,3,.91);

  // Open cargo body. Thin reflective ribs on the interior remain visible from the dock.
  box(van,dark,-.355,.944,0,4.07,.131,2.145,.021);
  box(van,steel,-.355,1.022,0,4.025,.038,2.123);
  box(van,white,-.355,3.18,0,4.089,.119,2.192,.037);
  box(van,white,1.652,2.072,0,.09,2.086,2.13);
  for(let s of [-1,1]){
    box(van,white,-.33,2.083,s*1.039,3.946,2.11,.093,.017);
    for(let x of [-2.306,1.63])box(van,polished,x,2.083,s*1.053,.078,2.16,.09);
    box(van,dark,-.319,2.212,s*1.092,3.887,1.462,.021);
    decal(van,branding,-.31,2.225,s*1.106,3.547,1.185,s===1?0:Math.PI);
    box(van,blue,-.324,1.483,s*1.103,3.89,.049,.029);
    for(let i=0;i<18;i++){
      const x=-2.214+.217*i;
      for(let y of [1.12,3.075])axis(van,steel,x,y,s*1.092,.012,.02,'z',7);
      if(i%4===0)box(van,amber,x,1.183,s*1.092,.09,.047,.028);
      if(i%2===0)box(van,steel,x,2.083,s*.984,.038,2.058,.032);
    }
    for(let y of [1.44,2.28])box(van,seal,-.337,y,s*.958,3.89,.088,.04);
    box(van,lamp,-.333,3.102,s*.707,3.75,.027,.07);
    box(van,dark,-2.346,2.065,s*1.007,.103,2.238,.142);
    box(van,red,-2.405,1.203,s*1.002,.025,.274,.089);
    box(van,amber,-2.405,1.406,s*1.002,.026,.097,.09);
    box(van,red,-2.405,3.036,s*1.002,.019,.113,.089);
  }
  box(van,seal,-2.39,3.076,0,.125,.192,2.15,.02);
  box(van,red,-2.462,3.083,0,.022,.028,.67);
  decal(van,plate,-2.413,.927,0,.52,.118,-Math.PI/2);
  // The segmented shutter rolls away above the opening.
  const lip=group(),slats=group();door.add(lip,slats);
  box(lip,seal,-2.344,0,0,.066,.0794,1.89);
  box(lip,yellow,-2.385,-.035,0,.017,.012,1.88);
  box(lip,dark,-2.418,.045,0,.043,.038,.41);
  for(let i=1;i<24;i++){
    box(slats,white,-2.344,.081*i,0,.066,.0794,1.89);
    box(slats,steel,-2.385,.081*i-.035,0,.017,.012,1.88);
  }
  combine(slats);
  for(let o of slats.children)o.frustumCulled=false;

  // Cab sheet metal wraps the wheel arch. Glazing follows the raked A pillar.
  const shell=[[1.79,.54],[1.79,2.39],[1.946,2.542],[2.765,2.542],[2.90,2.45],[3.42,1.56],[3.56,1.39],[3.61,1.12],[3.61,.61],[3.49,.478],[3.228,.478]];
  for(let i=0;i<=18;i++){
    const a=i*Math.PI/18;shell.push([2.681+.544*Math.cos(a),.427+.544*Math.sin(a)])
  }
  profile(van,white,shell,-.974,1.948,.018);
  box(van,white,2.29,2.587,0,1.055,.105,1.978,.044);
  box(van,dark,2.29,2.654,0,.68,.034,1.379,.014);
  box(van,glass,3.168,2.007,0,.063,1.078,1.843,.027).rotation.z=.528;
  for(let s of [-1,1]){
    profile(van,seal,[[1.873,1.46],[1.87,2.343],[1.957,2.423],[2.812,2.415],[3.318,1.501],[3.268,1.405]],s*.998,.018);
    profile(van,glass,[[1.936,1.515],[1.941,2.324],[2.769,2.336],[3.22,1.529]],s*1.036,.016);
    box(van,seal,2.202,1.937,s*1.065,.032,.85,.032);
    box(van,dark,1.956,1.33,s*1.007,.18,.044,.047,.013);
    box(van,dark,3.126,1.595,s*1.095,.044,.05,.316);
    box(van,dark,3.15,1.757,s*1.235,.135,.398,.231,.045);
    box(van,steel,3.075,1.776,s*1.235,.02,.306,.169,.009);
    box(van,amber,3.145,1.714,s*1.355,.086,.023,.017);
    box(van,dark,1.914,.497,s*.997,.362,.105,.208,.016);
    for(let x of [1.853,2.12])box(van,steel,x,1.013,s*.998,.009,.87,.007);
    decal(van,carrier,2.665,1.241,s*1.013,.899,.176,s===1?0:Math.PI);
    box(van,blue,2.674,1.095,s*1.019,1.488,.042,.018);
    box(van,dark,3.619,1.146,s*.713,.047,.188,.496,.014);
    box(van,lamp,3.651,1.163,s*.702,.03,.061,.416);
    box(van,amber,3.649,1.11,s*.909,.028,.03,.093);
    box(van,steel,3.252,1.874,s*.459,.041,.035,.822).rotation.x=.18;
  }
  box(van,dark,3.602,.687,0,.164,.276,2.007,.045);
  box(van,steel,3.68,.641,0,.038,.075,1.821);
  box(van,rubber,3.61,.949,0,.054,.287,1.198);
  for(let i=0;i<5;i++)box(van,steel,3.645,.814+i*.064,0,.023,.014,1.131);
  decal(van,plate,3.696,.722,0,.48,.11,Math.PI/2);
  axis(van,dark,3.611,1.316,0,.107,.06,'x',30);
  axis(van,cyan,3.65,1.316,0,.076,.023,'x',30);
  combine(van);

  // Accumulating gravity conveyor. A roller bridge inside the truck receives
  // the final three packages in single file against the staged parcel stack.
  for(let s of [-1,1]){
    box(belt,dark,-5.231,.891,.532*s,5.491,.22,.08);
    box(belt,steel,-5.231,1.012,.533*s,5.491,.036,.091);
    box(belt,blue,-5.231,.913,.576*s,5.47,.037,.014);
    for(let n=0;n<6;n++){
      const x=-2.612-1.04*n;
      box(belt,steel,x,.395,.499*s,.09,.79,.083);
      box(belt,dark,x,.064,.499*s,.164,.128,.138);
      box(belt,seal,x,.552,0,.069,.06,1.032);
      shade(room,x,.011,.499*s,.75,.49,.92);
    }
    box(belt,dark,-3.648,1.472,s*.564,.121,1.156,.138);
    box(belt,steel,-3.648,1.447,s*.564,.132,.297,.159);
    box(belt,cyan,-3.648,1.58,s*.564,.135,.051,.167);
  }
  box(belt,seal,-3.648,2.052,0,.241,.178,1.285,.028);
  box(belt,cyan,-3.648,1.957,0,.027,.018,1.094);
  const scan=box(room,cyan,-3.648,1.699,0,.018,.008,.785);
  for(let i=0;i<55;i++)axis(belt,i%2?steel:polished,-2.531-.1*i,.996,0,.045,1.03,'z',10);
  combine(belt);
  const barcodes=canvas(512,208,c=>{
    c.fillStyle='#edf1ef';c.fillRect(0,0,512,208);
    c.fillStyle='#13222d';c.font='bold 38px Arial';c.fillText(job?'FORGE  /  '+job.id:'FORGE   /   WR–204',20,48,465);
    for(let i=18;i<489;i+=6)c.fillRect(i,67,Math.sin(i*31)>0?5:2,92);
    c.font='24px monospace';c.fillText(job?'FIRST ARTICLE  /  01':'KIT   04    •    LOT CONTROL',20,189)
  });
  const label=new T.MeshBasicMaterial({map:barcodes});
  box(carton,job?white:cardboard,0,.32,0,.895,.64,.81,job?.044:.014);
  if(job){
    for(let s of [-1,1]){
      box(carton,blue,0,.158,.407*s,.86,.048,.006);
      box(carton,blue,.448*s,.158,0,.005,.048,.78);
      for(let side of [-1,1])box(carton,dark,.414*s,.32,side*.371,.072,.64,.074,.01)
    }
  }
  box(carton,job?steel:tape,0,.641,0,.897,.008,.118);
  for(let s of [-1,1]){
    box(carton,job?steel:tape,.448*s,.564,0,.005,.155,.115);
    box(carton,dark,.299*s,.323,0,.021,.649,.819);
    box(carton,dark,.299*s,.647,0,.019,.009,.82);
  }
  decal(carton,label,0,.363,.408,.446,.207);
  decal(carton,label,-.452,.339,0,.459,.213,-Math.PI/2);
  combine(carton);
  const packs=[];
  for(let i=0;i<(job?1:3);i++){let q=carton.clone();scene.add(q);packs.push(q)}
  if(!job)for(const part of carton.children){
    const stored=new T.InstancedMesh(part.geometry,part.material,6);
    rig.add(stored);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)
      stored.setMatrixAt(i*2+j,new T.Matrix4().makeTranslation(1.054,1.041+i*.655,-.435+.877*j));
  }
  // Warehouse facade, high windows, truck guides and painted dock perimeter.
  const pavement=canvas(1024,1024,(c,w,h)=>{
    c.fillStyle='#475765';c.fillRect(0,0,w,h);
    let im=c.getImageData(0,0,w,h);
    for(let i=0;i<im.data.length;i+=4){
      let noise=Math.random()*14-7;
      for(let j=0;j<3;j++)im.data[i+j]+=noise
    }
    c.putImageData(im,0,0);
    c.strokeStyle='#273740';c.lineWidth=3;c.strokeRect(0,0,w,h);
    c.strokeStyle='#8a96a0';c.lineWidth=1;c.strokeRect(2,2,w-4,h-4)
  });
  pavement.wrapS=pavement.wrapT=T.RepeatWrapping;pavement.repeat.set(16,14);
  const floor=mesh(room,new T.PlaneGeometry(58,51),M(0xccd4d7,.25,.49,{map:pavement,bumpMap:pavement,bumpScale:.004}),3,0,0);
  floor.rotation.x=-Math.PI/2;
  for(let s of [-1,1]){
    box(room,yellow,5,.004,1.727*s,16,.007,.062);
    box(room,white,5,.003,1.811*s,16,.005,.026);
    for(let i=0;i<6;i++)box(room,white,-.987+i*2.43,.004,2.798*s,1.19,.006,.093);
    for(let i=0;i<5;i++){
      let x=-8.06+i*1.112;
      axis(room,yellow,x,.465,1.225*s,.081,.931,'y');
      axis(room,seal,x,.771,1.225*s,.084,.123,'y');
      axis(room,dark,x,.058,1.225*s,.167,.117,'y');
      shade(room,x,.006,1.225*s,.83,.73,.95);
    }
  }
  for(let i=0;i<11;i++){
    let x=-11.2+i*2.8;
    box(room,wall,x,4.48,-5.78,2.772,8.944,.198);
    box(room,dark,x-1.383,4.34,-5.593,.144,8.671,.258);
    box(room,steel,x-1.383,4.33,-5.441,.163,8.64,.051);
    box(room,seal,x,5.118,-5.615,2.69,2.437,.212);
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      box(room,j===1?glass:steel,x+(j-1)*.878,4.536+1.181*k,-5.491,.814,1.127,.056);
      box(room,lamp,x+(j-1)*.878,5.957,-5.432,.765,.066,.06)
    }
    for(let j=0;j<18;j++)box(room,seal,x-1.26+j*.149,1.87,-5.669,.03,3.743,.073);
    box(room,dark,x,.31,-5.417,2.788,.62,.36);
    box(room,blue,x,.65,-5.407,2.785,.065,.339)
  }
  for(let k=-1;k<=1;k++){
    let x=6.24*k;
    box(room,dark,x,1.935,-5.244,4.173,3.873,.334);
    box(room,wall,x,1.81,-5.042,3.796,3.623,.096);
    for(let j=0;j<20;j++)box(room,seal,x,.102+j*.182,-4.985,3.782,.03,.036);
    for(let s of [-1,1]){
      box(room,yellow,x+s*1.947,.483,-4.874,.142,.963,.226);
      box(room,cyan,x+s*1.982,3.29,-5.016,.068,.571,.115);
    }
    box(room,lamp,x,3.811,-5.015,3.581,.065,.084);
    decal(room,sign('D I S P A T C H    /    0'+(k+2)),x,3.114,-4.92,2.55,.429)
  }
  for(let k=0;k<9;k++){
    const x=-12+3*k;
    box(room,seal,x,7.554,-.53,.263,.388,15.88);
    box(room,lamp,x,7.318,-.53,.148,.09,13.26)
  }
  // Keep transparent contact shadows out of the static geometry merge.
  const fixed=group();room.add(fixed);
  for(let o of room.children.slice())if(o.isMesh&&!o.material.transparent&&o!==scan)fixed.add(o);
  combine(fixed);
  function update(p,t){
    const a=T.MathUtils.clamp(p,0,1);
    const drive=9.6*Math.pow(T.MathUtils.clamp((a-.648)/.352,0,1),1.64);
    rig.position.x=drive;
    for(let [wheel,s] of wheels)wheel.rotation.z=-drive/.427*s;
    const drop=1-ease(a,.428,.628);
    door.position.y=1.083+1.97*drop;
    door.visible=door.position.y<3.024;
    const visibleSlats=T.MathUtils.clamp(Math.floor((3.024-door.position.y)/.081),0,23);
    for(const o of slats.children)o.geometry.setDrawRange(0,visibleSlats*36);
    scan.visible=false;
    for(let [i,q] of packs.entries()){
      const finish=.092-.935*i,u=T.MathUtils.clamp((a-.012)/.399,0,1);
      const step=u<.81?u/.905:(1-.19*(1-(u-.81)/.19)**2/(2*.905));
      const pos=finish-3.36*(1-step);
      q.position.set(pos+drive,1.042,0);
      if(Math.abs(pos+3.648)<.448)scan.visible=true
    }
  }
  update(0,0);
  return {update}
}
