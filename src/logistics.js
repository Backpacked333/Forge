import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const H=Math.PI/2, sides=[-1,1], V=THREE.Vector3;
const smooth=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
const material=(color,metalness=.25,roughness=.36,emissive=0,emissiveIntensity=0)=>
  new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
const porcelain=material(0xe9eeee,.26,.29), white=material(0xc5d0d5,.38,.35),
  alu=material(0xc5ced2,.77,.265), polished=material(0xdce5e7,.87,.19),
  dark=material(0x25313a,.42,.36), steel=material(0x677a84,.59,.37),
  graphite=material(0x171d22,.21,.38), rubber=material(0x0a0e12,.03,.7),
  teal=material(0x00bda6,.31,.3), red=material(0xd92d23), yellow=material(0xffad23),
  light=material(0xcfffff,.06,.23,0xcaffff,1.75), signal=material(0x00cfb5,.08,.27,0x00efbb,1.9),
  stock=[material(0x718591,.17,.48),material(0x93a7b0,.19,.43),material(0x546975,.19,.5)];
let ink;

// Shared atlas for the in-mould marks, thermal stock tags and carrier waybill.
function labels(){
  if(ink || typeof document==='undefined') return ink;
  const c=document.createElement('canvas'); c.width=c.height=2048;
  const g=c.getContext('2d');
  if(!g?.fillText || !g?.save || !g?.translate) return;
  const d='#132029',w='#f8fcfb',m='#19e1bf',gold='#ffb621';
  const fill=(x,y,a,b,color=d)=>{g.fillStyle=color;g.fillRect(x,y,a,b)};
  function txt(str,x,y,h,color=d,max=485){
    g.fillStyle=color;g.font='bold '+h+'px Arial, sans-serif';g.fillText(str,x,y,max);
  }
  function bars(x,y,a,b,n=44){
    let i=0;
    while(i<a-6){
      n=(n*127+37)%257;
      const width=1+n%6;
      fill(x+i,y,width,b); i+=width+2+n%4;
    }
  }
  function code(x,y,s){
    for(let j=0;j<19;j++)for(let k=0;k<19;k++)
      if(k===0||j===18||(k===18?j%2:j===0?k%2:(j*241+k*83+j*k*103)%43<22))
        fill(x+s*k,y+j*s,s+.15,s+.15);
  }
  function tile(i,bg,fn){
    g.save();g.translate((i%4)*512,Math.floor(i/4)*256);
    if(bg)fill(0,0,512,256,bg);fn();g.restore();
  }
  tile(0,null,()=>{txt('FORGE',6,194,178,d,499)});
  tile(1,null,()=>{txt('FORGE',6,194,178,w,499)});
  tile(2,w,()=>{
    fill(0,0,81,81);txt('F',18,66,70,w);txt('FORGE   /   PRIORITY',96,38,30);
    txt('EXPRESS     01     •     SIGNATURE REQUIRED',96,66,15);fill(0,81,512,5);
    txt('UNIT   037',16,136,46);txt('SEALED      /      01 OF 01',17,163,21);
    bars(16,178,348,55);txt('F R G   0 4 6 7 1 2 8 9',17,249,13);code(386,106,5.7);
    txt('TRACK   4671289',385,238,14);
  });
  tile(3,w,()=>{
    txt('PACKING LIST',17,45,37);fill(17,56,475,4);
    txt('PRECISION MOTION     /     LOT  467',18,87,20);
    txt('LINE         DESCRIPTION                           STATUS',17,121,16);
    fill(17,132,475,2);txt('01               Q1 WRIST ASSEMBLY                QC PASS',17,161,16);
    fill(17,179,475,2);bars(17,193,272,42,7);txt('VERIFIED',352,221,23);
  });
  tile(4,gold,()=>{txt('CAUTION',17,86,81);fill(16,101,478,9);txt('MOVING LIFT',17,168,57);txt('KEEP HANDS CLEAR',17,227,41)});
  tile(5,d,()=>{
    for(let j=0;j<5;j++)for(let y=0;y<256;y++){
      const x=j*112+58-y*.38,start=Math.max(0,x);
      fill(start,y,Math.min(512,x+53)-start,1,gold);
    }
  });
  tile(6,null,()=>{txt('AUTOMATED',13,111,89,w);txt('STORAGE',12,222,111,w)});
  tile(7,d,()=>{
    txt('FORGE',22,54,44,w);txt('AS / RS     01',318,49,24,m);
    fill(20,71,472,3,'#475965');txt('RACK  A',21,110,23,w);
    for(let i=0;i<30;i++)fill(21+(i%5)*38,123+Math.floor(i/5)*18,32,13,i===6?m:'#46707b');
    txt('ONLINE',253,162,48,m);txt('AUTO   /   REMOTE',253,214,22,w);
  });
  tile(8,null,()=>{txt('OUTBOUND',9,124,99,w);fill(13,151,401,18,m);txt('01',424,190,69,w)});
  tile(9,d,()=>{txt('AMR    /    07',24,111,88,w);fill(25,139,457,6,m);txt('AUTONOMOUS TRANSFER',27,211,34,w)});
  tile(10,null,()=>{txt('ID  CHECK',14,165,94,w)});
  tile(11,w,()=>{txt('F  /  TRANSFER',16,68,56);fill(16,85,475,6);bars(16,107,313,76);code(356,105,7);txt('SERIAL    03451',17,232,32)});
  tile(12,null,()=>{txt('A',6,217,241,w,184);txt('01',214,218,224,w,280)});
  tile(13,null,()=>{txt('LIFT     01',14,168,98,d)});
  tile(14,null,()=>{txt('QC',8,184,171,w);txt('PASS',278,165,85,w,216)});
  tile(15,d,()=>{txt('F  /  DISPATCH',18,105,73,w);fill(19,132,472,5,m);txt('POWERED ROLLERS',20,211,43,w)});
  for(let i=0;i<32;i++){
    g.save();g.translate((i%4)*512,1024+Math.floor(i/4)*128);
    fill(0,0,512,128,w);
    if(i<30){
      txt('A'+(1+i%5)+' – 0'+(1+Math.floor(i/5)),13,88,72,d,208);
      bars(246,15,253,69,i+16);txt('STOCK     '+(10521+i*13),250,113,21);
    }else{
      const rev=i===30?'A':'B';
      fill(0,0,132,128,d);txt('Q1',13,91,80,w,109);txt('REV   '+rev,147,91,76,d,209);code(390,15,5.2);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=6;
  ink=new THREE.MeshStandardMaterial({map,roughness:.62,alphaTest:.42});
  return ink;
}

// Geometry is accumulated in rig-local coordinates. A moving assembly costs
// one draw per finish, independent of the number of fasteners or mouldings.
function rig(parent,name){
  const group=new THREE.Group();group.name=name;parent?.add(group);
  const byMaterial=new Map(), print=labels();
  function add(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(geo.index)geo=geo.toNonIndexed();
    if(rx||ry||rz)geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')));
    if(x||y||z)geo.translate(x,y,z);
    if(!byMaterial.has(mat))byMaterial.set(mat,[]);
    byMaterial.get(mat).push(geo);
  }
  function box(m,x,y,z,w,h,d,r=0,rz=0,rx=0,ry=0){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
  }
  function cyl(m,x,y,z,r,h,axis='y',n=16){
    add(new THREE.CylinderGeometry(r,r,h,n),m,x,y,z,axis==='z'?H:0,0,axis==='x'?H:0);
  }
  function hose(m,r,points,n=16){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
    add(new THREE.TubeGeometry(path,n,r,7,false),m);
  }
  function tag(i,x,y,z,w,h,yaw=0,tilt=0){
    if(!print)return;
    const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    const ty=i<16?256:128,top=i<16?Math.floor(i/4)*256:1024+Math.floor((i-16)/4)*128;
    for(let j=0;j<4;j++)uv.setXY(j,((i%4)*512+3+506*uv.getX(j))/2048,1-(top+ty-3-(ty-6)*uv.getY(j))/2048);
    add(geo,print,x,y,z,tilt,yaw);
  }
  function finish(){
    for(const [mat,geos] of byMaterial){
      const geo=mergeGeometries(geos);
      const mesh=new THREE.Mesh(geo,mat); mesh.castShadow=mat!==print&&!mat.transparent;
      mesh.receiveShadow=!mat.transparent;group.add(mesh);
    }
    byMaterial.clear();return group;
  }
  return {group,box,cyl,hose,tag,finish,add};
}

// A small vertex-alpha contact patch holds the rubber isolators to the
// floor even in the hall's low-resolution reflection pass.
const contactMaterial=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
function contact(group,patches){
  const geos=[];
  for(const [x,z,w,d,opacity] of patches){
    const geo=new THREE.PlaneGeometry(w,d,16,16),vertices=geo.attributes.position;
    const rgba=new Float32Array(vertices.count*4);
    for(let i=0;i<vertices.count;i++){
      const a=2*vertices.getX(i)/w,b=2*vertices.getY(i)/d;
      const dist=Math.pow(a**4+b**4,.25);
      rgba[i*4+3]=opacity*(1-smooth(dist,.35,1));
    }
    geo.setAttribute('color',new THREE.BufferAttribute(rgba,4));
    geo.rotateX(-H);geo.translate(x,.011,z);
    geos.push(geo);
  }
  const mesh=new THREE.Mesh(mergeGeometries(geos),contactMaterial);
  mesh.name='Contact';group.add(mesh);
}

function rack(a){
  const {box:b,cyl:c,tag:l,hose}=a;
  b(dark,0,1.59,-1.294,5.04,3.04,.07);
  b(graphite,0,.086,-.94,5.09,.172,.8,.015);
  b(steel,0,.12,-.539,5.05,.024,.012);
  for(let i=0;i<=5;i++){
    const x=i-2.5;
    for(const z of [-1.235,-.602]){
      b(alu,x,1.618,z,.07,2.96,.091);
      for(const dx of [-.017,.017])b(dark,x+dx,1.618,z+.046,.006,2.96,.002);
      b(steel,x,.185,z,.088,.088,.1,.006);
    }
    for(let j=0;j<6;j++){
      const y=.22+.47*j;
      b(steel,x,y-.02,-.939,.066,.047,.65);
      for(let k=0;k<3;k++)b(dark,x,y+.094*k,-.554,.011,.031,.003);
      c(polished,x,y-.015,-.55,.012,.011,'z',6);
    }
  }
  for(let j=0;j<6;j++){
    const y=.22+.47*j;
    b(steel,0,y-.028,-.937,4.99,.055,.636);
    b(alu,0,y-.027,-.609,5.04,.054,.025);
    b(dark,0,y-.015,-.593,5.04,.008,.008);
    for(let i=0;i<5;i++){
      const x=i-2,z=-.96;
      for(const s of sides)b(dark,x+s*.312,y+.008,z,.055,.016,.607);
      if((i===1&&j===4)||(i===3&&j===1)||(i===0&&j===5)||(i===4&&j===3))continue;
      const mat=stock[(i*7+j*11+i*j*5)%3];
      b(mat,x,y+.179,z,.811,.318,.532,.022);
      b(dark,x,y+.026,z,.784,.021,.514);
      b(mat,x,y+.319,z,.866,.047,.581,.008);
      b(steel,x,y+.349,z,.848,.015,.56);
      b(mat,x,y+.284,z,.846,.014,.562);
      b(mat,x,y+.064,z,.831,.018,.55);
      for(const dx of [-.374,-.323,-.24,.24,.323,.374])
        b(mat,x+dx,y+.166,z+.273,.016,.257,.022);
      b(graphite,x,y+.236,z+.267,.186,.05,.009,.004);
      b(steel,x,y+.218,z+.274,.173,.009,.015);
      b(white,x,y+.132,z+.268,.215,.075,.011);
      l(16+j*5+i,x,y+.132,z+.275,.205,.065);
      b((i+2*j)%5===0?yellow:teal,x+.157,y+.132,z+.269,.042,.063,.008);
    }
  }
  for(const s of sides){
    b(porcelain,2.552*s,1.625,-.929,.07,2.986,.764,.016);
    b(steel,2.588*s,.262,-.932,.006,.014,.72);
    for(let k=0;k<12;k++)b(dark,2.589*s,2.73-k*.022,-.971,.008,.009,.39);
    l(0,2.589*s,1.75,-.918,.54,.216,s*H);
    b(teal,s*2.547,1.59,-.543,.069,2.865,.015);
  }
  b(porcelain,0,3.177,-.908,5.17,.299,.831,.028);
  b(dark,0,3.17,-.483,5.094,.232,.035,.012);
  b(teal,-2.494,3.17,-.46,.046,.23,.014);
  l(1,-1.99,3.17,-.462,.762,.236);
  l(6,1.529,3.17,-.462,.532,.206);
  l(12,2.163,3.17,-.462,.46,.205);
  b(steel,0,3.335,-.921,4.97,.027,.65,.008);
  for(const x of [-1.5,-.5]){
    b(dark,x,1.535,-.135,.111,3.06,.228,.01);
    b(alu,x,1.531,-.125,.129,3.04,.134,.007);
    b(graphite,x,1.531,-.049,.063,2.982,.018);
    c(polished,x,1.53,-.031,.022,2.977);
    b(graphite,x,1.55,-.24,.069,3.016,.045);
    for(const y of [.078,3.012]){
      b(steel,x,y,-.334,.18,.114,.573,.009);
      c(dark,x,y,-.109,.075,.132,'x');
    }
    b(steel,x,.029,-.22,.225,.056,.518,.009);
    for(const s of sides)c(alu,x+s*.084,.061,-.011,.016,.018,'y',6);
    b(teal,x-.05,1.536,-.052,.012,2.902,.013);
  }
  b(porcelain,-1,3.138,-.163,1.243,.23,.58,.021);
  l(13,-1,3.14,.13,.489,.172);
  b(light,-1,3.021,.022,.82,.011,.052);
  hose(rubber,.021,[[-1.55,3.006,-.287],[-1.644,3.089,-.359],[-1.68,3.21,-.482]]);
}

function lift(root){
  const {box:b,cyl:c,tag:l,finish}=rig(root,'Vertical shuttle • transfer bed');
  b(dark,0,-.122,0,.9,.124,.651,.014);
  for(const s of sides){
    b(steel,s*.436,-.062,0,.043,.116,.714,.009);
    b(alu,s*.498,-.097,0,.125,.241,.218,.013);
    b(teal,s*.498,-.087,.115,.129,.113,.024,.006);
    for(const u of sides)c(dark,s*.498,-.087+u*.078,.115,.012,.018,'z',6);
    c(dark,s*.5,-.125,-.116,.077,.12,'x');
    b(graphite,s*.294,-.03,0,.116,.059,.69,.011);
    for(let i=0;i<23;i++)b(steel,s*.294,-.002,-.325+i*.029,.086,.004,.007);
    b(alu,s*.196,-.053,0,.05,.063,.689);
    b(steel,s*.19,-.113,.355,.113,.088,.059,.014);
    c(polished,s*.19,-.113,.386,.019,.011,'z');
  }
  for(let i=0;i<9;i++)c(alu,0,-.036,-.31+i*.0775,.035,.33,'x',18);
  b(white,0,-.134,.333,.863,.113,.04,.008);
  l(4,0,-.131,.355,.181,.091);
  for(const s of sides)l(5,.317*s,-.133,.355,.21,.085);
  return finish();
}

function conveyor(a){
  const {box:b,cyl:c,tag:l,hose}=a;
  const z=.68;
  // Jacking feet, T-slots, hollow rails and an under-deck motor.
  for(const x of [-1.357,-.263,1.03,2.368]){
    for(const s of sides){
      const v=z+s*.318;
      c(rubber,x,.016,v,.073,.032);
      c(steel,x,.041,v,.053,.02);
      c(polished,x,.077,v,.018,.089);
      c(dark,x,.068,v,.028,.016,'y',6);
      b(alu,x,.389,v,.08,.573,.078,.004);
      for(const dx of [-.021,.021])b(steel,x+dx,.389,v+.039,.009,.569,.003);
      b(dark,x,.141,v,.086,.07,.088,.006);
      b(steel,x,.609,v,.122,.107,.097,.005);
      for(const dx of [-.035,.035])c(polished,x+dx,.609,v+.051,.01,.011,'z',6);
    }
    b(steel,x,.236,z,.049,.056,.596);
    b(alu,x,.66,z,.08,.065,.716);
  }
  b(dark,.501,.454,.526,3.855,.115,.12,.006);
  b(steel,.501,.485,.591,3.85,.013,.016);
  b(graphite,.499,.682,z,3.953,.058,.691,.005);
  for(const s of sides){
    b(alu,.499,.727,z+.366*s,3.991,.141,.062,.009);
    b(steel,.499,.686,z+.399*s,3.973,.012,.006);
    b(dark,.499,.777,z+.398*s,3.973,.009,.004);
    for(const x of [-1.47,2.468])b(graphite,x,.736,z+.366*s,.079,.162,.079,.007);
    for(const x of [-1.32,-.48,.14,1.032,1.787,2.278]){
      if(s===-1&&x<-.5)continue;
      b(steel,x,.819,z+.402*s,.031,.144,.026,.004);
      c(polished,x,.78,z+.417*s,.009,.017,'z',6);
      b(dark,x,.876,z+.368*s,.055,.052,.07,.005);
    }
    const left=s<0?-.498:-1.445;
    b(alu,(left+2.453)/2,.881,z+s*.333,2.453-left,.045,.033,.006);
    b(dark,(left+2.453)/2,.886,z+s*.314,2.453-left,.011,.008);
  }
  const roll=[];
  for(let i=0;i<50;i++){
    const x=-1.436+.079*i;
    // Narrower rollers leave room for the pop-up transfer belts.
    const radius=i>=2&&i<=9?.024:.036;
    const y=.82-radius;
    c(alu,x,y,z,radius,.637,'z',20);
    for(const s of sides){
      c(steel,x,y,z+s*.321,radius-.003,.016,'z');
      c(polished,x,y,z+s*.334,.016,.013,'z',10);
    }
    c(dark,x,.769,1.082,.013,.01,'z',10);
    c(alu,x,.769,1.088,.007,.008,'z',6);
    roll.push({x,y,radius});
  }
  b(steel,2.09,.552,.684,.294,.206,.314,.026);
  c(dark,2.09,.565,.883,.093,.205,'z',20);
  for(let i=0;i<7;i++)c(steel,2.09,.565,.826+.021*i,.098,.009,'z',20);
  c(alu,2.09,.565,.987,.08,.023,'z');
  c(graphite,2.09,.565,1.003,.051,.012,'z');
  hose(rubber,.011,[[2.09,.49,.887],[1.973,.382,.888],[1.802,.365,.73],[1.689,.411,.551]]);
  for(const s of sides){
    b(steel,2.45,.835,z+s*.194,.073,.09,.101,.009);
    b(rubber,2.405,.851,z+s*.194,.022,.06,.085,.006);
  }
  b(graphite,1.342,.633,1.088,.524,.198,.031,.008);
  l(8,1.342,.633,1.106,.453,.164);
  l(15,-.137,.716,1.083,.283,.058);
  l(5,2.377,.719,1.082,.197,.05);
  // Bridge the gap between the moving lift and the cross-transfer belts.
  for(let i=0;i<2;i++)c(alu,-1,.797,.236+i*.049,.023,.802,'x',16);
  for(const s of sides)b(steel,-1+.392*s,.751,.258,.036,.123,.121,.005);
  return roll;
}

function scanner(a){
  const {box:b,cyl:c,tag:l,hose}=a;
  const x=.52;
  for(const s of sides){
    const z=.68+s*.445;
    b(dark,x,1.012,z,.067,.725,.083,.008);
    b(alu,x,1.011,z+.042*s,.042,.717,.025);
    b(white,x,.74,z,.13,.175,.119,.008);
    b(graphite,x,1.004,z-.056*s,.121,.169,.073,.014);
    b(signal,x,1.011,z-.094*s,.081,.008,.005);
    for(const dx of [-.039,.039]){
      c(steel,x+dx,.731,z+.063*s,.012,.011,'z',6);
      b(steel,x+dx,1.369,z,.016,.066,.099);
    }
    b(porcelain,x,1.34,z,.148,.172,.126,.009);
    b(teal,x,1.289,z+s*.066,.144,.022,.008);
  }
  b(porcelain,x,1.398,.68,.172,.131,.994,.016);
  b(graphite,x,1.314,.68,.151,.083,.362,.011);
  b(dark,x,1.277,.68,.097,.034,.247,.014);
  b(signal,x,1.258,.68,.009,.009,.203);
  b(dark,x,1.401,1.182,.159,.09,.016,.006);
  l(10,x,1.401,1.191,.151,.072);
  l(0,x+.088,1.4,.68,.262,.088,H);
  hose(rubber,.011,[[.53,1.352,.184],[.534,1.396,.118],[.463,1.315,.092],[.447,1.012,.127],[.455,.686,.192],[.54,.493,.508]]);
  for(const sign of sides){
    b(dark,x+sign*.257,.944,1.032,.049,.176,.084,.007);
    b(signal,x+sign*.257,1.029,1.032,.033,.009,.026);
  }
}

function consolePanel(a){
  const {box:b,cyl:c,tag:l,hose}=a;
  const x=-2.078;
  b(dark,x,.054,.385,.688,.108,.827,.023);
  b(porcelain,x,.676,.349,.618,1.213,.698,.037);
  b(dark,x,.705,.697,.543,1.07,.021,.014);
  b(white,x,.606,.711,.509,.826,.013,.006);
  for(let i=0;i<9;i++)b(steel,x,.318+i*.018,.721,.334,.007,.007);
  b(steel,x+.212,.916,.729,.027,.122,.023,.006);
  l(0,x,.718,.721,.32,.117);
  b(graphite,x,1.435,.618,.723,.523,.131,.032);
  b(steel,x,1.435,.682,.665,.469,.029,.011);
  b(rubber,x,1.443,.703,.637,.424,.026,.014);
  l(7,x,1.444,.718,.588,.356);
  b(alu,x,1.119,.72,.611,.129,.122,.012);
  c(yellow,x+.2,1.121,.792,.058,.024,'z',24);
  c(rubber,x+.2,1.121,.819,.028,.049,'z');
  c(red,x+.2,1.121,.848,.044,.034,'z',24);
  for(let i=0;i<4;i++){
    const dx=x-.215+i*.089;
    c(dark,dx,1.121,.786,.027,.022,'z');
    c([signal,light,graphite,yellow][i],dx,1.121,.8,.018,.014,'z');
  }
  c(steel,x-.231,1.55,.177,.024,.614);
  c(graphite,x-.231,1.861,.177,.059,.063);
  for(let i=0;i<3;i++){
    c([signal,material(0x82491c),material(0x631e16)][i],x-.231,1.932+i*.086,.177,.05,.078,'y',20);
    c(dark,x-.231,1.976+i*.086,.052,.012);
  }
  for(let i=0;i<2;i++)hose(rubber,.012,[[x+.216+i*.036,1.381,.566],[x+.232+i*.043,1.322,.405],[x+.166+i*.042,1.242,.252]]);
  hose(rubber,.016,[[-1.78,.227,.412],[-1.684,.169,.511],[-1.614,.098,.611],[-1.474,.133,.683],[-1.371,.332,.728]]);
}

function shipment(root){
  const {box:b,cyl:c,tag:l,hose,finish}=rig(root,'Sealed flight case • outbound');
  const shell=material(0x24292e,.106,.44),edge=material(0x141a20,.12,.52);
  // Fine, reproducible mould texture for the final macro shot.
  const grain=new Uint8Array(256*256);
  let seed=37;
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grain[i]=seed>>>24;
  }
  const grainMap=new THREE.DataTexture(grain,256,256,THREE.RedFormat);
  grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;
  grainMap.magFilter=THREE.LinearFilter;grainMap.minFilter=THREE.LinearMipmapLinearFilter;
  grainMap.repeat.set(2,2);grainMap.generateMipmaps=true;grainMap.needsUpdate=true;
  shell.bumpMap=grainMap;shell.bumpScale=.000095;
  edge.bumpMap=grainMap;edge.bumpScale=.000065;
  b(shell,0,.118,0,.772,.206,.481,.032);
  b(edge,0,.033,0,.771,.047,.487,.017);
  b(edge,0,.207,0,.797,.031,.5,.009);
  b(rubber,0,.226,0,.782,.009,.493,.004);
  for(const v of sides)b(rubber,0,.007,.206*v,.716,.014,.063,.004);
  b(edge,0,.243,0,.797,.025,.5,.008);
  b(shell,0,.275,0,.779,.078,.49,.023);
  b(edge,0,.307,0,.659,.021,.403,.008);
  b(shell,0,.318,0,.627,.007,.376,.003);
  for(const s of sides){
    for(const v of sides){
      const x=s*.354,z=v*.206;
      b(rubber,x,.011,z,.091,.022,.09,.009);
      b(edge,x,.123,z,.102,.206,.097,.017);
      b(edge,x,.273,z,.101,.085,.097,.015);
      b(edge,x,.317,z,.089,.021,.086,.007);
      c(steel,x,.327,z,.011,.003,'y',8);
      c(rubber,x,.329,z,.005,.003,'y',6);
      b(edge,s*.344,.134,v*.249,.022,.175,.021,.009);
      b(edge,s*.186,.122,v*.241,.028,.156,.024,.009);
      b(edge,s*.389,.121,v*.124,.028,.168,.029,.008);
      b(shell,s*.352,.312,v*.086,.045,.029,.132,.007);
      b(shell,s*.199,.311,v*.217,.202,.027,.028,.008);
      b(steel,s*.246,.224,v*.252,.083,.116,.014,.005);
    }
    // Stainless catch, keeper, recessed rivets and knurled release tab.
    const x=.247*s;
    b(alu,x,.225,.263,.074,.11,.016,.006);
    b(graphite,x,.225,.275,.05,.059,.011,.004);
    c(polished,x,.256,.28,.009,.065,'x');
    b(steel,x,.214,.284,.043,.072,.013,.004,-.013*s,.14);
    b(alu,x,.196,.294,.046,.018,.009,.004);
    for(const v of sides){
      c(dark,x+.028*v,.269,.273,.0045,.005,'z',8);
      c(dark,x+.028*v,.185,.273,.0045,.005,'z',8);
    }
    c(dark,x,.226,-.259,.021,.103,'x');
    c(alu,x,.226,-.259,.013,.125,'x');
    b(edge,x,.111,.245,.09,.087,.018,.009);
    b(shell,x,.106,.255,.062,.052,.012,.005);
    b(dark,s*.394,.129,0,.022,.104,.203,.01);
    b(rubber,s*.407,.134,0,.009,.071,.154,.004);
    b(edge,s*.41,.152,0,.021,.036,.202,.009);
    b(steel,s*.109,.162,.249,.053,.064,.022,.005);
    c(polished,s*.109,.162,.268,.014,.021,'z',14);
    c(rubber,s*.109,.162,.28,.006,.005,'z',6);
    b(edge,s*.119,.123,.277,.028,.087,.019,.008,-s*.12);
    b(teal,s*.133,.08,.278,.013,.018,.016,.004);
  }
  hose(edge,.016,[[-.124,.131,.275],[-.119,.085,.279],[-.096,.077,.28],[.095,.077,.28],[.119,.085,.279],[.124,.131,.275]]);
  b(rubber,0,.076,.28,.191,.036,.042,.013);
  for(let i=-5;i<=5;i++)b(edge,i*.015,.077,.299,.006,.026,.006,.002);
  b(graphite,0,.259,.254,.241,.053,.009,.004);
  l(1,0,.258,.259,.143,.048);
  b(teal,-.168,.227,.256,.033,.124,.006,.002);
  b(teal,-.168,.291,.247,.034,.024,.009,.002);
  b(teal,-.168,.305,.24,.034,.019,.011,.002);
  b(teal,-.168,.319,.217,.034,.006,.05);
  l(11,.387,.058,0,.144,.035,H);
  l(2,.121,.322,0,.319,.177,0,-H);
  l(3,.123,.322,.121,.317,.058,0,-H);
  l(1,-.159,.322,-.055,.23,.08,0,-H);
  b(teal,-.162,.323,.113,.116,.002,.047);
  l(14,-.162,.3245,.113,.098,.036,0,-H);
  return finish();
}

export function buildLogistics(makePart){
  const main=rig(null,'FORGE • store and dispatch');
  const root=main.group;
  rack(main); consolePanel(main);
  const locations=conveyor(main); scanner(main);
  const hoist=lift(root), parcel=shipment(root);
  const revs=[46,47].map(tile=>{
    const badge=rig(parcel,'Q1 revision tag');
    badge.tag(tile,-.162,.3225,.03,.209,.052,0,-H);
    return badge.finish();
  });
  const drive=rig(root,'Pop-up belts');
  for(const i of [2,4,6,8]) {
    const x=locations[i].x+.0395;
    drive.box(rubber,x,0,.593,.027,.035,.634,.008);
    drive.box(steel,x,-.047,.592,.028,.064,.636,.009);
    for(let j=0;j<23;j++)drive.box(dark,x,.017,.313+.025*j,.024,.003,.006);
  }
  const belts=drive.finish();
  // Belt cassette at the dispatch slot. The belt cleats feed the skid
  // strips onto the lift, then stay clear of its vertical travel.
  const guide=rig(root,'Rack extraction drive');
  for(const s of sides){
    main.box(rubber,-1+s*.236,2.106,-.919,.077,.016,.664,.006);
    for(let j=0;j<20;j++)guide.box(steel,s*.236,0,.031*j,.062,.0025,.007);
  }
  const cleats=guide.finish();
  // One shared transform per roller for the longitudinal reflection band.
  const band=new THREE.CylinderGeometry(.03613,.03613,.614,2,1,true,0,.196);
  band.rotateX(H);
  const bands=new THREE.InstancedMesh(band,polished,locations.length);
  bands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(bands);
  const mx=new THREE.Matrix4(),scale=new V();
  const beam=rig(root,'ID reader • projected line');
  beam.box(signal,0,0,0,.005,.001,.345);
  const scan=beam.finish();
  const led=material(0x00d2ac,.02,.22,0x04efbd,1.4);
  main.box(led,.52,1.471,.68,.021,.017,.771,.005);
  main.finish();
  const patches=[[-2.076,.385,.985,1.23,.62],[0,-.837,5.18,1.08,.7]];
  for(const x of [-1.357,-.263,1.03,2.368])for(const s of sides)patches.push([x,.68+s*.318,.34,.34,.59]);
  for(const x of [-1.5,-.5])patches.push([x,-.22,.41,.84,.6]);
  contact(root,patches);
  const focus=[1.96,1,.68];
  function update(t,s={}){
    const completed=s.chapter==='scale'||s.chapter==='learn'||s.chapter==='upgrade'||s.chapter==='network';
    const p=s.chapter==='ship'?(s.phase??0):completed?1:0;
    const extract=smooth(p,0,.13), lower=smooth(p,.14,.31);
    const advance=smooth(p,.32,.44), right=smooth(p,.45,.81);
    const liftY=2.116-1.296*lower+.715*smooth(p,.63,.92);
    const rise=.021*(smooth(p,.306,.329)-smooth(p,.434,.45));
    hoist.position.set(-1,liftY,-.14);
    cleats.position.set(-1,2.115,-1.24+(.82*extract)%.031);
    belts.position.y=.802+rise;
    const cx=-1+2.96*right;
    parcel.position.set(cx,2.116-1.296*lower+rise*smooth(advance,.1,.68),-.96+.82*extract+.82*advance);
    revs[0].visible=s.rev!=='B';revs[1].visible=!revs[0].visible;
    scan.visible=Math.abs(cx-.52)<.308;scan.position.set(.52,1.146,.68);
    led.emissiveIntensity=scan.visible?3.8:1.1+.3*Math.cos(t*3);
    for(let i=0;i<locations.length;i++){
      const {x,y,radius:r}=locations[i];
      mx.makeRotationZ(-2.96*right/r).scale(scale.set(r/.036,r/.036,1));
      mx.setPosition(x,y,.68); bands.setMatrixAt(i,mx);
    }
    bands.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {root,focus,update};
}

// Differential-drive mobile platform. The transport shell is a bevelled
// octagonal casting, leaving the perimeter bumper and laser windows exposed.
export function buildCart(){
  const amr=rig(null,'FORGE • AMR 07');
  const {group:root,box:b,cyl:c,tag:l,hose}=amr;
  const running=material(0x00dbb8,.1,.24,0x00eabe,1.6);
  function body(m,y,w,d,h,cut,bevel){
    const x=w*.5-bevel, z=d*.5-bevel;
    const profile=new THREE.Shape();
    profile.moveTo(-x+cut,-z);
    for(const [u,v] of [[x-cut,-z],[x,-z+cut],[x,z-cut],[x-cut,z],[-x+cut,z],[-x,z-cut],[-x,-z+cut]])profile.lineTo(u,v);
    profile.closePath();
    const shape=new THREE.ExtrudeGeometry(profile,{depth:h-2*bevel,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,steps:1});
    shape.rotateX(-H);shape.translate(0,y-h*.5+bevel,0);
    amr.add(shape,m);
  }
  body(rubber,.097,.648,.925,.091,.093,.013);
  body(teal,.154,.683,.969,.073,.108,.013);
  body(graphite,.202,.684,.964,.046,.104,.008);
  body(porcelain,.276,.698,.989,.118,.107,.018);
  body(steel,.339,.642,.896,.026,.084,.005);
  body(dark,.354,.594,.79,.026,.04,.006);
  for(const s of sides){
    c(rubber,s*.295,.097,0,.097,.071,'x',24);
    c(steel,s*.331,.097,0,.073,.015,'x',18);
    c(dark,s*.34,.097,0,.046,.009,'x');
    c(alu,s*.347,.097,0,.024,.006,'x');
    for(const v of sides){
      c(rubber,.177*s,.051,.321*v,.051,.054,'x');
      b(steel,.177*s,.078,.321*v,.079,.052,.089,.012);
      b(running,.343*s,.202,.293*v,.006,.017,.117,.003);
      b(steel,s*.246,.395,v*.307,.067,.088,.076,.01);
      b(teal,s*.259,.424,v*.307,.061,.038,.095,.008);
      c(polished,s*.288,.393,v*.307,.011,.013,'x',6);
      b(light,.156*s,.282,.494*v,.086,.016,.006,.003);
      c(steel,s*.344,.278,v*.266,.009,.01,'x',6);
    }
    for(let i=0;i<8;i++)b(steel,s*.3488,.276,-.219+i*.013,.002,.033,.005);
    l(0,s*.3497,.278,.061,.191,.069,s*H);
    b(graphite,0,.201,.47*s,.247,.086,.039,.017);
    b(rubber,0,.2,.49*s,.205,.06,.012,.006);
    for(const dx of [-.069,.069]){
      c(steel,dx,.198,.495*s,.019,.007,'z');
      c(graphite,dx,.198,.499*s,.014,.002,'z');
    }
    b(running,0,.201,.497*s,.072,.011,.005,.002);
    l(9,0,.28,s*.495,.168,.071,s>0?0:Math.PI);
    c(yellow,s*.215,.341,-.393,.042,.021,'y',22);
    c(red,s*.215,.36,-.393,.029,.021,'y',22);
  }
  b(alu,0,.376,0,.571,.038,.715,.009);
  b(steel,0,.41,0,.493,.041,.615,.014);
  // Returned steel tote with pressed flutes, clasp hardware and a fitted lid.
  b(white,0,.547,0,.506,.272,.627,.018);
  b(alu,0,.437,0,.519,.031,.643,.009);
  b(alu,0,.669,0,.538,.037,.659,.009);
  b(rubber,0,.694,0,.518,.014,.64,.004);
  b(alu,0,.714,0,.535,.031,.656,.009);
  b(white,0,.731,0,.474,.014,.594,.005);
  for(const s of sides){
    for(let i=-3;i<=3;i++)b(alu,.252*s,.548,i*.08,.019,.163,.022,.008);
    b(steel,s*.255,.571,0,.023,.117,.227,.009);
    b(dark,s*.268,.587,0,.011,.06,.15,.005);
    hose(alu,.011,[[.275*s,.584,-.071],[.288*s,.532,-.068],[.291*s,.524,0],[.288*s,.532,.068],[.275*s,.584,.071]]);
    for(const v of sides){
      b(steel,.22*s,.548,v*.312,.023,.195,.017,.006);
      b(steel,.166*s,.669,v*.33,.052,.084,.015,.005);
      b(alu,.166*s,.655,v*.339,.039,.066,.009,.004);
      c(steel,.166*s,.677,v*.347,.008,.043,'x');
      c(steel,.166*s,.639,v*.346,.005,.005,'z',8);
    }
    for(const x of [.134,.188])b(alu,x*s,.738,0,.021,.013,.508,.006);
    l(11,0,.554,.316*s,.229,.099,s<0?Math.PI:0);
  }
  l(11,0,.739,.054,.225,.12,0,-H);
  amr.finish();
  contact(root,[[0,0,.699,.994,.88]]);
  const wheel=rig(root,'Drive hubs');
  for(const sign of sides){
    for(let i=0;i<6;i++){
      const theta=i*Math.PI/3;
      wheel.cyl(alu,sign*.345,.034*Math.sin(theta),.034*Math.cos(theta),.005,.005,'x',6);
      wheel.box(graphite,sign*.339,.058*Math.sin(theta),.058*Math.cos(theta),.003,.015,.021,.001,0,-theta);
    }
    wheel.box(teal,sign*.346,.035,0,.004,.012,.008,.002);
  }
  const hubs=wheel.finish();hubs.position.y=.097;
  const heading=new V();
  function update(t,s){
    running.emissiveIntensity=1.6+.85*Math.sin(t*4.8);
    heading.set(0,0,1).applyQuaternion(root.quaternion);
    hubs.rotation.x=root.position.dot(heading)/.097;
  }
  return {root,update};
}
