import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All dimensions in metres. A single cached set of rigid meshes is shared
// by the aisle modules. Only a small dress pack deforms on an active arm.
const V=T.Vector3, PI=Math.PI, TAU=2*PI;
const beamZ=2.63, pivotY=3.322, pulley=.726, link=1.472;
const white=0xe7eef4, pearl=0xb4c1cb, steel=0x93a5b3, alloy=0xcdd8e0,
      black=0x101820, dark=0x27343d, iron=0x44535e, teal=0x00cab3, led=0x2af8d7,
      amber=0xffba38, green=0x47ffb7;
const finishes=[
  // roughness, metallic response, self illumination
  [.315,.25,0],[.255,.84,0],[.343,.61,0],[.49,.085,0],[.22,.25,.67],
];
function makeMaterial(){
  function lookup(glow){
    const data=new Uint8Array(4*finishes.length);
    finishes.forEach(([r,m,e],i)=>data.set(glow?[255*e,255*e,255*e,255]:[0,255*r,255*m,255],4*i));
    const t=new T.DataTexture(data,finishes.length,1);t.needsUpdate=true;return t;
  }
  const lut=lookup(false);
  return new T.MeshStandardMaterial({
    vertexColors:true,metalness:1,roughness:1,metalnessMap:lut,roughnessMap:lut,
    emissive:0x19dfc8,emissiveMap:lookup(true)
  });
}
function markings(){
  if(typeof document==='undefined')return new T.MeshStandardMaterial({color:dark});
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const a=c.getContext('2d');if(!a)return new T.MeshStandardMaterial({color:dark});
  const light='#eef6fa',ink='#15252b',cyan='#00ccb4';
  function text(s,x,y,size,width,color=ink){
    a.font='900 '+size+'px Arial';a.fillStyle=color;a.fillText(s,x,y,width);
  }
  a.fillStyle=cyan;a.fillRect(7,18,25,87);
  text('FORGE',52,106,119,433);
  a.fillStyle=ink;a.fillRect(518,0,506,125);
  text('R  /  06',538,99,102,304,light);
  for(let i=0;i<27;i++){a.fillStyle=light;a.fillRect(864+5*i,27,2+Math.sin(13*i),72);}
  a.fillStyle=ink;a.fillRect(0,128,1024,126);
  for(let j=0;j<60;j++){
    a.fillStyle=j%10?light:cyan;
    a.fillRect(8+16.8*j,132,j%10?2:5,j%10?33:58);
    if(j%10===0)text(String(j/10).padStart(2,'0'),8+16.8*j,238,40,80,light);
  }
  a.fillStyle='#ffba38';a.fillRect(0,256,512,128);
  text('▲   KEEP CLEAR',12,351,85,475);
  a.fillStyle=ink;a.fillRect(514,256,510,128);
  text('AUTO  /  AXIS  X',532,352,74,477,light);
  a.fillStyle=ink;a.fillRect(0,384,1024,128);
  text('ROBOTIC   TRANSFER',28,484,90,954,light);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,roughness:.47,metalness:.16,alphaTest:.42,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
function paintGeometry(geo,color){
  const shade=new T.Color(color),count=geo.attributes.position.count;
  const response=color===white||color===teal?0:color===alloy||color===steel?1:color===black?3:color===led||color===green?4:2;
  const rgb=new Float32Array(3*count),uv=geo.attributes.uv;
  for(let j=0;j<count;j++){
    shade.toArray(rgb,3*j);uv.setXY(j,(response+.5)/finishes.length,.5);
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));return geo;
}
function buildTemplate(){
  const buckets=new Map(),materials=[makeMaterial(),markings()];
  function node(name,parent,x=0,y=0,z=0){
    const g=new T.Group();g.name=name;g.position.set(x,y,z);
    if(parent)parent.add(g);
    buckets.set(g,[[],[]]);return g;
  }
  function add(g,color,geo,x,y,z,rot){
    if(rot)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
    geo.translate(x,y,z);
    if(color!==null)paintGeometry(geo,color);
    buckets.get(g)[color===null?1:0].push(geo.index?geo.toNonIndexed():geo);
  }
  function box(g,c,x,y,z,w,h,d,r=0,rot=null){
    add(g,c,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,rot);
  }
  function cyl(g,c,x,y,z,r,h,axis='z',n=20,r2=r){
    add(g,c,new T.CylinderGeometry(r2,r,h,n),x,y,z,axis==='z'?[PI/2,0,0]:axis==='x'?[0,0,-PI/2]:null);
  }
  function bolt(g,x,y,z,r=.012){cyl(g,black,x,y,z,r,.009,'z',8);cyl(g,steel,x,y,z,r*.65,.013,'z',6);}
  function hose(g,c,r,points,n=12){
    add(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),n,r,6,false),0,0,0);
  }
  function label(g,x,y,z,w,h,id,rot=null){
    const [u,v,l]=[[0,0,1],[1,0,1],[0,1,2],[0,2,1],[1,2,1],[0,3,2]][id];
    const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(512*u+6+uv.getX(i)*(512*l-12))/1024,
      1-(128*v+3+(1-uv.getY(i))*122)/512);
    add(g,null,geo,x,y,z,rot);
  }
  const root=node('FORGE | overhead transfer');
  const car=node('carriage',root,0,pivotY,beamZ);
  const pitch=node('shoulder',car);
  const upper=node('upper',pitch);
  const fore=node('forearm',pitch);
  const wrist=node('wrist',pitch);
  const palm=node('grip',car);
  const left=node('jawL',palm),right=node('jawR',palm);
  const pallet=node('pallet',palm);

  // Foundation shoes, faceted box columns and braced overhead girder.
  for(const side of [-1,1]){
    const x=side*4.89;
    box(root,iron,x,.055,beamZ,.577,.11,.741,.03);
    box(root,black,x,.127,beamZ,.416,.068,.532,.015);
    box(root,pearl,x,1.92,beamZ,.353,3.535,.427,.039);
    box(root,dark,x,1.969,beamZ+.212,.194,3.4,.018);
    box(root,steel,x,1.966,beamZ+.225,.14,3.388,.016);
    box(root,black,x-side*.177,1.964,beamZ,.014,3.395,.23);
    box(root,iron,x,.469,beamZ,.403,.682,.483,.022);
    box(root,teal,x,.824,beamZ,.403,.039,.472);
    box(root,black,x,.859,beamZ,.388,.029,.46);
    box(root,iron,x,3.525,beamZ,.427,.238,.481,.026);
    box(root,iron,x-side*.36,3.461,beamZ,.198,.86,.238,0,[0,0,side*PI/4]);
    box(root,pearl,x-side*.36,3.461,beamZ+.121,.122,.773,.014,0,[0,0,side*PI/4]);
    for(const s of [-1,1]){
      cyl(root,steel,x+.219*s,.123,beamZ+.285,.036,.038,'y',6);
      cyl(root,steel,x+.219*s,.123,beamZ-.285,.036,.038,'y',6);
      bolt(root,x+.14*s,.733,beamZ+.244,.023);
      bolt(root,x+.14*s,.211,beamZ+.244,.023);
    }
    label(root,x,.53,beamZ+.244,.307,.077,3);
    box(root,dark,x,3.89,beamZ,.273,.555,.516,.031);
    box(root,black,x,3.91,beamZ+.263,.196,.357,.019);
    box(root,led,x,3.92,beamZ+.277,.039,.252,.01);
  }
  box(root,white,0,3.895,beamZ,9.785,.465,.406,.037);
  box(root,black,0,3.906,beamZ+.207,9.49,.273,.027);
  box(root,iron,0,3.902,beamZ+.226,9.42,.142,.022);
  box(root,teal,0,4.097,beamZ+.202,9.568,.022,.01);
  box(root,dark,0,3.654,beamZ,9.48,.078,.397);
  box(root,steel,0,3.603,beamZ,9.438,.046,.274);
  box(root,black,0,4.151,beamZ-.036,9.519,.048,.278);
  for(const y of [3.789,4.021]){
    box(root,alloy,0,y,beamZ+.233,9.472,.057,.044);
    box(root,steel,0,y,beamZ-.215,9.472,.071,.046);
    for(let j=-10;j<=10;j++)cyl(root,iron,j*.44,y,beamZ+.255,.012,.005,'z',6);
  }
  for(let i=-3;i<3;i++)label(root,1.5*i+.75,3.902,beamZ+.239,1.493,.125,2);
  for(const s of [-1,1]){
    box(root,black,4.286*s,3.903,beamZ+.255,.857,.152,.05);
    label(root,4.286*s,3.903,beamZ+.282,.799,.103,5);
    box(root,teal,3*s,3.702,beamZ+.218,.164,.061,.047);
    box(root,iron,3.758*s,3.941,beamZ+.033,.19,.508,.538,.022);
    box(root,amber,3.758*s,3.941,beamZ+.307,.093,.251,.011);
  }

  // Safety striping on the pylon covers, anchor gussets and access plates.
  for(const side of [-1,1]){
    const x=4.89*side;
    for(let j=-2;j<=2;j++){
      box(root,black,x+j*.063,.319,beamZ+.244,.042,.066,.01,0,[0,0,-.44]);
    }
    for(let j=-1;j<=1;j++)box(root,steel,x,.992+j*.042,beamZ+.235,.079,.015,.01);
    for(const s of [-1,1]){
      box(root,dark,x+s*.154,.192,beamZ+.257,.049,.222,.066,0,[.36,0,0]);
      box(root,dark,x+s*.154,.192,beamZ-.257,.049,.222,.066,0,[-.36,0,0]);
    }
    box(root,iron,x,2.393,beamZ+.237,.228,.437,.054,.023);
    box(root,dark,x,2.389,beamZ+.262,.187,.386,.028,.012);
    label(root,x,2.393,beamZ+.277,.306,.076,4,[0,0,PI/2]);
    for(const y of [2.231,2.557])bolt(root,x,y,beamZ+.276,.013);
  }
  // Linear servo carriage. Track bearings capture the rails on both faces.
  box(car,iron,0,.254,0,1.001,.183,.702,.041);
  box(car,black,0,.155,0,.765,.064,.534,.017);
  box(car,white,0,.169,0,.66,.185,.482,.054);
  for(const s of [-1,1]){
    box(car,dark,0,.579,s*.313,1.033,.563,.112,.028);
    box(car,white,0,.578,s*.391,.862,.598,.116,.031);
    for(const j of [-1,1]){
      box(car,steel,.417*j,.572,s*.258,.189,.385,.117,.017);
      box(car,black,.466*j,.538,s*.386,.094,.423,.065);
    }
  }
  box(car,black,0,.541,.445,.786,.304,.036,.016);
  box(car,white,0,.55,.466,.748,.248,.029,.012);
  label(car,0,.551,.482,.625,.154,0);
  label(car,0,.783,.451,.316,.076,1);
  for(let j=-3;j<=3;j++)box(car,dark,j*.057,.325,.451,.041,.048,.01);
  for(const x of [-.385,.385])for(const y of [.327,.832])bolt(car,x,y,.451,.017);
  box(car,black,0,.221,.346,.624,.061,.03);
  box(car,led,0,.221,.364,.513,.023,.012);
  box(car,dark,0,.875,0,.707,.071,.785,.018);
  box(car,black,0,.916,.057,.494,.026,.431);
  for(let j=-4;j<=4;j++)box(car,steel,j*.049,.932,.057,.022,.014,.394);
  for(const s of [-1,1]){
    box(car,iron,s*.246,.091,0,.121,.204,.391,.033);
    cyl(car,iron,s*.262,0,0,.159,.148,'x',24);
    cyl(car,steel,s*.338,0,0,.127,.029,'x',24);
    cyl(car,black,s*.356,0,0,.102,.022,'x',24);
    cyl(car,teal,s*.369,0,0,.081,.01,'x',20);
    cyl(car,pearl,s*.379,0,0,.068,.015,'x',20);
  }

  // Enclosed guide trough for the carriage energy chain.
  box(root,iron,0,3.801,beamZ-.548,8.216,.062,.26);
  box(root,black,0,3.839,beamZ-.548,8.155,.022,.206);
  for(let i=-4;i<=4;i++)box(root,dark,i,3.748,beamZ-.368,.116,.064,.526);
  box(root,steel,0,3.873,beamZ-.544,.111,.108,.166);
  box(car,dark,0,.818,-.46,.132,.112,.273,.018);
  label(car,.007,.542,-.452,.558,.145,0,[0,PI,0]);
  label(car,.007,.737,-.452,.307,.079,4,[0,PI,0]);
  // Mesh instancing keeps the entire bend to one draw.
  const plates=[
    paintGeometry(new T.BoxGeometry(.078,.065,.138),black),
    paintGeometry(new T.BoxGeometry(.047,.046,.156),iron),
    paintGeometry(new T.BoxGeometry(.043,.011,.083).translate(0,.035,0),steel)
  ];
  const chain=new T.InstancedMesh(mergeGeometries(plates),materials[0],54);
  chain.name='energyChain';chain.position.set(0,4.019,beamZ-.548);
  chain.boundingSphere=new T.Sphere(new V(),4.149);
  chain.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(chain);

  // Offset pitch links fold alongside each other when the carriage is parked.
  // Both links are the same length so a symmetric two-link solve is sufficient.
  function hub(g,x,z,r){
    cyl(g,white,x,0,z,r,.202,'z',28,r*.956);
    cyl(g,black,x,0,z+.106,r*.868,.02,'z',28);
    cyl(g,steel,x,0,z+.123,r*.823,.018,'z',28);
    cyl(g,teal,x,0,z+.135,r*.673,.012,'z',28);
    cyl(g,iron,x,0,z+.146,r*.555,.014,'z',24);
    cyl(g,alloy,x,0,z+.156,r*.371,.014,'z',24);
    for(let i=0;i<6;i++)cyl(g,dark,x+r*.747*Math.cos(TAU*i/6),r*.747*Math.sin(TAU*i/6),z+.135,.007,.007,'z',6);
  }
  cyl(pitch,dark,0,0,0,.173,.386,'x',24);
  hub(car,0,.162,.164);
  cyl(upper,iron,0,0,-.157,.177,.161,'z',24);
  cyl(upper,alloy,0,0,-.245,.141,.022,'z',24);
  cyl(upper,iron,-link,0,-.108,.151,.281,'z',24);
  cyl(upper,alloy,-link,0,-.25,.131,.032,'z',24);
  box(upper,white,-.775,0,-.139,1.535,.272,.217,.074);
  box(upper,iron,-.776,.012,-.032,1.095,.158,.024,.01);
  box(upper,pearl,-.776,.012,-.019,1.065,.139,.022,.01);
  box(upper,dark,-.764,0,-.252,1.111,.167,.035,.013);
  box(upper,teal,-.812,.077,-.272,.952,.015,.008);
  label(upper,-.736,.017,-.006,.395,.092,1);
  for(const x of [-.342,-1.162]){
    box(upper,dark,x,.125,-.15,.057,.131,.177,.013);
    box(upper,steel,x,.167,-.15,.041,.057,.166,.013);
    bolt(upper,x,0,-.007);
  }
  for(let i=-1;i<=1;i++)hose(upper,i===1?teal:black,.014,[
    [-.068,.084,-.131+.035*i],[-.191,.187,-.144+.035*i],[-.343,.169,-.151+.035*i],
    [-1.163,.169,-.151+.035*i],[-1.332,.168,-.129+.035*i],[-1.438,.094,-.092+.035*i]
  ],16);

  hub(fore,0,.103,.172);
  box(fore,white,.769,0,.115,1.487,.251,.198,.067);
  box(fore,dark,.744,.002,.209,1.098,.167,.034,.015);
  box(fore,white,.744,.002,.228,1.057,.145,.018,.008);
  label(fore,.752,.007,.239,.434,.108,0);
  for(const x of [.289,1.184])for(const y of [-.043,.043])bolt(fore,x,y,.238,.011);
  for(let i=0;i<6;i++)box(fore,iron,.356+i*.024,.007,.238,.012,.073,.006);
  box(fore,iron,.501,-.122,.115,.601,.079,.168,.029);
  box(fore,pearl,.493,-.166,.114,.533,.06,.152,.028);
  box(fore,dark,.261,-.168,.114,.054,.063,.15);
  box(fore,iron,1.103,-.132,.114,.053,.084,.144,.014);
  for(let i=0;i<2;i++)hose(fore,i?teal:black,i?.011:.019,[
    [.749,-.176,.114+i*.03],[.903,-.166,.114+i*.03],[1.101,-.15,.114+i*.03],
    [1.263,-.138,.114+i*.03],[1.396,-.056,.114+i*.03]
  ],12);
  // Nested wrist bearings allow the head to remain upright through a transfer.
  cyl(wrist,dark,0,0,0,.128,.404,'x',22);
  hub(wrist,0,.11,.141);
  cyl(wrist,iron,0,0,-.117,.135,.198,'z',22);
  cyl(wrist,pearl,0,0,-.228,.109,.03,'z',22);
  for(const side of [-1,1]){
    box(palm,pearl,.211*side,pulley-.118,0,.062,.369,.148,.026);
    cyl(palm,iron,.214*side,pulley,0,.098,.061,'x',20);
    cyl(palm,steel,.251*side,pulley,0,.071,.017,'x',20);
    cyl(palm,black,.263*side,pulley,0,.05,.01,'x',16);
  }
  box(palm,dark,0,.422,0,.517,.058,.269,.021);
  for(const i of [-1,1]){
    box(palm,iron,i*.211,.539,.074,.036,.147,.016);
    box(palm,teal,i*.211,.539,.084,.013,.107,.009);
    bolt(palm,i*.211,.471,.084,.009);
    bolt(palm,i*.211,.604,.084,.009);
    cyl(palm,teal,.269*i,pulley,0,.045,.006,'x',16);
    cyl(palm,steel,.274*i,pulley,0,.038,.008,'x',16);
  }
  cyl(palm,steel,0,.404,0,.166,.055,'y',28);
  cyl(palm,teal,0,.374,0,.157,.023,'y',28);
  // Vision module and dual slide gripper. Rubber jaw pads bear on the base
  // of the shuttle, leaving its machined faces untouched.
  box(palm,black,0,.325,0,.684,.093,.426,.023);
  box(palm,white,0,.343,0,.572,.086,.381,.023);
  box(palm,iron,0,.327,.219,.387,.08,.039,.012);
  box(palm,led,.037,.327,.242,.17,.014,.012);
  cyl(palm,black,-.114,.326,.245,.036,.038,'z',18);
  cyl(palm,teal,-.114,.326,.268,.024,.012,'z',18);
  cyl(palm,dark,-.114,.326,.277,.018,.011,'z',18);
  for(const side of [-1,1]){
    cyl(palm,steel,0,.288,.157*side,.021,.827,'x',14);
    box(palm,iron,0,.266,.157*side,.65,.029,.073);
  }
  for(const [jaw,side] of [[left,-1],[right,1]]){
    box(jaw,pearl,-.022*side,.29,0,.163,.096,.435,.023);
    box(jaw,black,.039*side,.266,0,.067,.094,.421,.011);
    box(jaw,teal,.074*side,.279,0,.009,.026,.368);
    for(const z of [-.162,.162]){
      box(jaw,iron,.035*side,.156,z,.049,.231,.087,.011);
      box(jaw,black,.008*side,.05,z,.016,.069,.098);
      box(jaw,steel,.048*side,.096,z,.028,.105,.063);
      cyl(jaw,black,.063*side,.087,z,.014,.01,'x',8);
    }
    hose(jaw,black,.012,[[-.115*side,.328,.155],[-.031*side,.414,.161],
      [.061*side,.398,.161],[.065*side,.322,.161]],10);
  }

  const scanner=node('status',palm);
  box(scanner,green,.037,.327,.25,.04,.023,.009);
  for(const side of [-1,1]){
    cyl(palm,black,.269*side,.402,0,.018,.037,'x',8);
    hose(palm,side===1?teal:black,.009,[[.278*side,.402,0],[.308*side,.435,0],
      [.308*side,.523,0],[.28*side,.61,0],[.247*side,.659,0]],10);
  }
  // Reusable pallet, origin at the centre of its underside.
  box(pallet,black,0,.03,0,.74,.06,.603,.014);
  box(pallet,iron,0,.068,0,.728,.022,.598,.007);
  box(pallet,steel,0,.084,0,.622,.017,.51);
  const billet=node('payload',pallet);
  box(billet,alloy,0,.165,0,.549,.145,.431,.024);
  box(pallet,led,.209,.034,.3025,.132,.015,.005);
  box(pallet,led,-.209,.034,-.3025,.132,.015,.005);
  for(const i of [-1,1])for(const j of [-1,1]){
    cyl(pallet,black,i*.324,.079,j*.249,.02,.011,'y',8);
    cyl(pallet,alloy,i*.324,.087,j*.249,.012,.009,'y',6);
    cyl(billet,steel,i*.215,.2379,j*.164,.027,.001,'y',16);
    cyl(billet,dark,i*.215,.2385,j*.164,.02,.001,'y',16);
  }
  for(const [parent,sets] of buckets){
    sets.forEach((items,i)=>{
      if(!items.length)return;
      const geo=items.length===1?items[0]:mergeGeometries(items);
      const mesh=new T.Mesh(geo,materials[i]);mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
    });
  }
  return root;
}

let template;
function model(){return template??=buildTemplate();}
export function makeRailPallet(){return model().getObjectByName('pallet').clone();}

// Carrier, jaws and load have independent geometry. One merged mesh per
// family is reused by all shuttles, including the two gripper handoffs.
const loads=new Map();
function buildPayload(kind){
  // Model the actual sections in millimetres on the carrier's 92.5 mm deck.
  const parts=[],sides=[-1,1];
  function add(c,g,x,y,z){
    g.translate(x,y+92.5,z).scale(.001,.001,.001);
    parts.push(paintGeometry(g.index?g.toNonIndexed():g,c));
  }
  function block(c,x,y,z,w,h,d,r=0){
    add(c,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z);
  }
  function disk(c,x,y,z,r,h,n=16){
    add(c,new T.CylinderGeometry(r,r,h,n),x,y,z);
  }
  function profile(rz,c,x=0,z=0,n=36){
    add(c,new T.LatheGeometry(rz.map(([r,y])=>new T.Vector2(r,y)),n),x,0,z);
  }
  function shape(points){return new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))}
  function hole(s,x,z,r){
    const p=new T.Path();p.absarc(x,-z,r,0,TAU,true);s.holes.push(p);
  }
  function extrude(c,s,y,h,x=0,z=0,n=5){
    add(c,new T.ExtrudeGeometry(s,{depth:h,curveSegments:n,bevelEnabled:false}).rotateX(-PI/2),x,y,z);
  }
  function bed(w,d){
    block(black,0,6,0,w,12,d,5);
    for(const a of sides){
      block(iron,a*(w/2-6),14,0,12,13,d-12,2);
      block(steel,0,14,a*(d/2-6),w-25,13,12,2);
      block(teal,a*(w/2-6),21,0,8,1,78);
    }
  }
  if(kind==='wrist'){
    bed(434,434);
    profile([[62,12],[181,12],[188,19],[188,51],[178,56],[62,56],[62,12]],steel);
    const ring=new T.Shape();ring.absarc(0,0,178,0,TAU,false);hole(ring,0,0,62);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,x=145*Math.sin(a),z=145*Math.cos(a);
      hole(ring,x,z,12);disk(iron,x,56.5,z,11.8,1,14);
      profile([[12,95.8],[16,95.8],[16,96.25],[12,96.25],[12,95.8]],steel,x,z,16);
    }
    extrude(alloy,ring,56,40,0,0,14);
    profile([[62,96],[122,96],[119,104],[114,108],[68,108],[62,102],[62,96]],alloy);
    for(const a of sides)for(const d of sides){
      block(iron,a*141,34,d*141,30,44,30,4);
      disk(steel,a*141,59,d*141,10,6,6);
    }
  }else if(kind==='polymer'){
    bed(504,314);
    const p=shape([[-37,-30],[37,-30],[45,-22],[45,22],[37,30],[-37,30],[-45,22],[-45,-22]]);
    hole(p,0,0,14);for(const a of sides)for(const d of sides)hole(p,34*a,20*d,3.3);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=(i-1.5)*114,z=(j-1)*91;
      extrude(teal,p,12,23,x,z,4);
      profile([[14,35],[21,35],[21,40],[20,41],[14,41],[14,35]],0x66e6d6,x,z,20);
      for(const a of sides)for(const d of sides)block(0x008b7f,x+a*26,36.6,z+d*8,11,3.2,3.5);
    }
  }else if(kind==='sheet'){
    bed(406,406);
    const p=shape([[-89,-156],[89,-156],[89,-110],[155,-110],[155,110],[89,110],[89,156],[-89,156],[-89,110],[-155,110],[-155,-110],[-89,-110]]);
    hole(p,0,0,54);for(const a of sides)hole(p,104*a,0,15);
    for(let i=0;i<6;i++)extrude(i%2?alloy:iron,p,12+i*7,7,0,0,8);
    for(const a of sides)for(const d of sides){
      disk(steel,a*115,38,d*128,18,52);
      disk(black,a*115,65,d*128,10,2,6);
    }
  }else if(kind==='metal'){
    bed(496,318);
    const p=shape([[-83,-129],[83,-129],[103,-109],[103,109],[83,129],[-83,129],[-103,109],[-103,-109]]);
    for(const a of sides)for(const d of sides)hole(p,85*a,110*d,6.5);
    for(const a of sides)extrude(steel,p,12,53,113*a,0);
    p.holes.push(shape([[-73,-99],[74,-99],[74,-14],[-36,-14],[-36,26],[74,26],[74,101],[-73,101],[-73,71],[44,71],[44,56],[-64,56],[-64,-44],[45,-44],[45,-69],[-73,-69]]));
    for(const a of sides){
      extrude(alloy,p,65,29,113*a,0);
      for(const d of sides){
        const x=113*a-52,z=86*d;
        disk(black,x,65.5,z,11,1);
        profile([[12,65],[14,65],[14,69],[12,69],[12,65]],0xc6884b,x,z,16);
      }
    }
  }else if(kind==='kit'){
    bed(510,374);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=(i-1.5)*115,z=(j-1)*108;
      disk(iron,x,20,z,36,16);
      disk(steel,x,31,z,32,6);
      disk(0xd8994d,x,53,z,20,38);
      disk(alloy,x,83,z,28,22,6);
      disk(black,x,94.4,z,13,1,6);
      disk(iron,x,95,z,9,.6,6);
    }
    for(let i=-1;i<=1;i++)block(steel,i*115,21,0,6,18,345);
  }else if(kind==='complete'){
    block(0xb99162,0,62,0,474,124,362,5);
    block(0xd6ae7a,0,125,0,474,4,358);
    block(0xe2c595,0,127.8,0,474,1.6,56);
    for(const a of sides)block(0xe2c595,a*237.7,98,0,1.4,59,56);
    block(iron,0,129.8,0,474,2.4,3);
    block(white,112,128,-97,169,2,91);
    for(let i=0;i<24;i++)block(black,43+i*6,129.5,-109,i%4===0?4:2,1,42);
    for(let i=0;i<3;i++)block(dark,74+14*i,129.5,-82+i*9,65+28*i,1,4);
    for(let i=0;i<3;i++)block(dark,-140,128,-120+21*i,76-i*17,2,10);
    block(teal,-191,128,-99,13,2,53);
  }else return model().getObjectByName('payload').children[0].geometry;
  return mergeGeometries(parts);
}
export function setPayload(pallet,kind='blank'){
  if(pallet.userData.payload===kind)return;
  if(!loads.has(kind))loads.set(kind,buildPayload(kind));
  pallet.getObjectByName('payload').children[0].geometry=loads.get(kind);
  pallet.userData.payload=kind;
}

const remap=(x,a,b)=>{
  x=T.MathUtils.clamp((x-a)/(b-a),0,1);
  return x*x*x*(10+x*(-15+6*x));
};
const lerp=T.MathUtils.lerp;

export function buildRail(){
  const root=model().clone();
  const [car,pitch,upper,fore,wrist,palm,left,right,load]=
    ['carriage','shoulder','upper','forearm','wrist','grip','jawL','jawR','pallet'].map(name=>root.getObjectByName(name));
  const chain=root.getObjectByName('energyChain');
  const scanner=root.getObjectByName('status');
  const bendHoses=makeHoses(pitch,chain.material);
  const matrix=new T.Matrix4();
  let previousY,previousZ,previousX;
  function drive(x){
    if(x===previousX)return;
    previousX=x;car.position.x=x;
    const radius=.125,step=.082,run=(chain.count*step-PI*radius+x)/2;
    for(let i=0;i<chain.count;i++){
      const d=(i+.5)*step-run;
      const angle=T.MathUtils.clamp(d/radius,0,PI);
      const u=d<0?d:d>PI*radius?PI*radius-d:Math.sin(angle)*radius;
      matrix.makeRotationZ(angle).setPosition(run+u,-radius*Math.cos(angle),0);
      chain.setMatrixAt(i,matrix);
    }
    chain.instanceMatrix.needsUpdate=true;
  }
  function pose(y,z){
    if(y===previousY&&z===previousZ)return;
    previousY=y;previousZ=z;
    const dy=pivotY-y-pulley,dz=z-beamZ,span=Math.hypot(dz,dy);
    const bend=Math.asin(Math.min(1,span/(2*link))),height=Math.cos(bend)*link;
    pitch.rotation.x=-Math.atan2(dz,dy);
    upper.rotation.z=bend;
    fore.position.set(-height,-span*.5,0);
    fore.rotation.z=-bend;
    bendHoses(height,span*.5,bend);
    wrist.position.y=-span;
    palm.position.set(0,y-pivotY,dz);
  }
  function update(t,s={}){
    drive(s.x??0);
    scanner.visible=!!s.active;scanner.position.x=.062*Math.sin(t*4.1);
    const p=T.MathUtils.clamp(s.phase??0,0,1),reverse=s.dir==='out';
    const startY=reverse ? .95 : .22, endY=reverse ? .22 : .95;
    const startZ=reverse?1.98:4,endZ=reverse?4:1.98;
    let y=2.05,z=2.65,gap=.444;
    if(s.active){
      if(p<.18){
        z=lerp(z,startZ,remap(p,0,.102));
        y=lerp(y,startY,remap(p,.042,.157));
      }else if(p<.42){
        z=startZ;y=lerp(startY,1.57,remap(p,.18,.42));
      }else if(p<.62){
        z=lerp(startZ,endZ,remap(p,.42,.62));y=1.57;
      }else if(p<.78){
        z=endZ;y=lerp(1.57,endY,remap(p,.62,.78));
      }else{
        y=lerp(endY,y,remap(p,.806,.948));
        z=lerp(endZ,z,remap(p,.897,1));
      }
      gap=lerp(.444,.37,remap(p,.157,.18)-remap(p,.78,.806));
    }
    left.position.x=-gap;right.position.x=gap;
    load.visible=!!(s.active&&s.load&&p>=.18&&p<.78);
    if(load.visible)setPayload(load,s.payload||'blank');
    pose(y,z);
  }
  update(0);
  return {root,update};
}

// A compact flexible dress pack wraps around the outside of the elbow.
// Control points move in the common pitch plane. Updating the two hose
// sections in place avoids allocations when scrubbing the timeline.
function makeHoses(pitch,material){
  const geo=new T.BufferGeometry(),steps=23,sides=7,rings=steps+1;
  const count=2*rings*sides;
  const p=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const n=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(count*2),2);
  const c=new T.BufferAttribute(new Float32Array(count*3),3);
  const ids=[],cos=[],sin=[];
  for(let j=0;j<sides;j++){cos.push(Math.cos(TAU*j/sides));sin.push(Math.sin(TAU*j/sides));}
  for(let h=0;h<2;h++){
    const color=new T.Color(h?teal:black);
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const a=(h*rings+i)*sides+j,b=(h*rings+i)*sides+(j+1)%sides;
      uv.setXY(a,h ? .1 : .7,.5);c.setXYZ(a,color.r,color.g,color.b);
      if(i<steps)ids.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  geo.setAttribute('position',p);geo.setAttribute('normal',n);
  geo.setAttribute('color',c);geo.setAttribute('uv',uv);geo.setIndex(ids);
  geo.boundingSphere=new T.Sphere(new V(),.47);
  const mesh=new T.Mesh(geo,material);
  mesh.castShadow=true;mesh.receiveShadow=true;pitch.add(mesh);
  const ctrl=Array.from({length:7},()=>new V());
  const spline=new T.CatmullRomCurve3(ctrl),pts=Array.from({length:rings},()=>new V());
  const normal=new V(),cross=new V(),tangent=new V();
  return (width,drop,bend)=>{
    mesh.position.set(-width,-drop,0);
    const cs=Math.cos(bend),sn=Math.sin(bend),reach=.2+.137*Math.max(0,sn-.22);
    ctrl[0].set(.234*cs-.144*sn,.234*sn+.144*cs,-.153);
    ctrl[1].set(.12*cs-.2*sn,.12*sn+.2*cs,-.141);
    ctrl[2].set(-reach*.72,.177,-.102);
    ctrl[3].set(-reach,0,-.027);
    ctrl[4].set(-reach*.72,-.177,.028);
    ctrl[5].set(.12*cs-.2*sn,-.12*sn-.2*cs,.087);
    ctrl[6].set(.264*cs-.172*sn,-.264*sn-.172*cs,.109);
    for(let i=0;i<rings;i++)spline.getPoint(i/steps,pts[i]);
    normal.set(0,0,1);
    for(let i=0;i<rings;i++){
      tangent.subVectors(pts[Math.min(i+1,steps)],pts[Math.max(i-1,0)]).normalize();
      cross.crossVectors(tangent,normal).normalize();normal.crossVectors(cross,tangent);
      for(let h=0;h<2;h++)for(let j=0;j<sides;j++){
        const a=(h*rings+i)*sides+j,r=h ? .009 : .018;
        const x=cos[j]*normal.x+sin[j]*cross.x,y=cos[j]*normal.y+sin[j]*cross.y,z=cos[j]*normal.z+sin[j]*cross.z;
        p.setXYZ(a,pts[i].x+x*r+h*.028*normal.x,pts[i].y+y*r+h*.028*normal.y,pts[i].z+z*r+h*.028*normal.z);
        n.setXYZ(a,x,y,z);
      }
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}
