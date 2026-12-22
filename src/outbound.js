import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI=Math.PI,H=PI/2,S=[-1,1],e=(n,a,b)=>T.MathUtils.smoothstep(n,a,b);
const white=0xe5ecec, fog=0xc1cdd0, steel=0x91a4ae, silver=0xd9e1e3, iron=0x637884, dark=0x27353d,
      black=0x111a20, teal=0x00c9b1, mint=0x62ffe4, gold=0xf5ac33, box=0xc69056, board=0xe1ae73, tape=0xe6c595;
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.18});
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.275,metalness:.755});
const special=[silver,steel,iron];
const hiddenDark=0x14222a;
const mapColors=new Map();
function color(n){
  if(!mapColors.has(n))mapColors.set(n,new T.Color(n));
  return mapColors.get(n);
}
let letters;
function signage(){
  if(letters||typeof document==='undefined')return letters;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  if(!c?.fillText||!c?.save||!c?.translate)return;
  const dk='#172830',wt='#f6faf8',aqua='#28e3bf',sun='#ffb623';
  const rec=(x,y,w,h,cx=dk)=>{c.fillStyle=cx;c.fillRect(x,y,w,h)};
  const txt=(s,x,y,h,cl=dk,width=477)=>{
    c.fillStyle=cl;c.font='bold '+h+'px Arial';c.fillText(s,x,y,width);
  };
  function tile(i,background,f){
    c.save();c.translate((i%2)*512,(i>>1)*128);
    if(background)rec(0,0,512,128,background);f();c.restore();
  }
  function bars(x,y,w,h){for(let i=0,n=7;i<w-6;){n=(17*n+31)%251;rec(x+i,y,2+n%5,h);i+=6+n%7}}
  tile(0,null,()=>txt('FORGE',11,104,116,wt,487));
  tile(1,null,()=>txt('FORGE',11,104,116,dk,487));
  tile(2,dk,()=>{txt('MATERIALS',21,93,82,wt);rec(0,0,9,128,aqua)});
  tile(3,dk,()=>{txt('DISPATCH',25,96,88,wt);rec(0,0,9,128,aqua)});
  tile(4,wt,()=>{txt('AL  6061',13,88,63);bars(292,14,202,73);txt('T6    •    BAR STOCK',295,116,20)});
  tile(5,wt,()=>{txt('SS   304',13,88,63);bars(292,14,202,73);txt('ROUND     /     304',295,116,20)});
  tile(6,dk,()=>{txt('TOOL BANK',18,93,79,wt);rec(0,0,9,128,aqua)});
  tile(7,wt,()=>{txt('OUTBOUND',12,49,41);txt('01 OF 01',13,103,41);bars(265,15,223,70);txt('F R G   0 0 6 7 3 1',275,112,20)});
  tile(8,dk,()=>{txt('VERIFY',22,91,78,wt);txt('01',379,91,78,aqua)});
  tile(9,sun,()=>{txt('MOVING LIFT',21,90,68);rec(0,0,12,128)});
  tile(10,dk,()=>{txt('AUTO',21,84,66,aqua);for(let k=0;k<8;k++)rec(258+29*k,22,23,85,k<5?aqua:'#42616a')});
  tile(11,dk,()=>{for(let k=0;k<7;k++)for(let y=0;y<128;y++){const x=k*80+14-y*.42;if(x>=0&&x<476)rec(x,y,36,1,sun)}});
  tile(12,dk,()=>{txt('LABEL',17,95,87,wt);txt('01',372,95,83,aqua)});
  tile(13,wt,()=>{rec(10,12,105,104);txt('F',35,97,91,wt);txt('PRIORITY',133,66,57);txt('EXPRESS    /    SIGNATURE',135,102,22)});
  tile(14,dk,()=>{txt('PACK',19,95,87,wt);txt('01',373,95,83,aqua)});
  tile(15,dk,()=>{txt('A',14,96,91,wt);bars(129,22,348,74);rec(123,27,348,8,aqua)});
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return letters=new T.MeshStandardMaterial({map,roughness:.74,alphaTest:.47});
}

// The two copies of each bank share immutable rigid batches. Positions,
// indicator colours and cutaway state remain independent per station.
const geometryCache=new Map();
function assembly(parent,name,indicator){
  const root=new T.Group();root.name=name;parent?.add(root);
  const batch=new Map(),print=signage();
  const key=name+(print?' / marked':' / bare'),cached=geometryCache.get(key);
  function put(geo,finish,x,y,z,ry=0,rx=0,rz=0){
    const mat=finish===print?print:finish===mint?indicator:special.includes(finish)?metal:paint;
    if(geo.index)geo=geo.toNonIndexed();
    if(ry||rx||rz)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')));
    geo.translate(x,y,z);
    if(mat===paint||mat===metal){
      const rgb=color(finish),colors=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<colors.length;i+=3){colors[i]=rgb.r;colors[i+1]=rgb.g;colors[i+2]=rgb.b}
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
    }
    if(!batch.has(mat))batch.set(mat,[]);
    batch.get(mat).push(geo);
  }
  function b(m,x,y,z,w,h,d,r=0,yaw=0,roll=0,pitch=0){
    if(cached)return;
    put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,yaw,pitch,roll);
  }
  function c(m,x,y,z,r,h,axis='y',n=10){
    if(cached)return;
    put(new T.CylinderGeometry(r,r,h,n),m,x,y,z,0,axis==='z'?H:0,axis==='x'?H:0);
  }
  function line(m,r,coords){
    if(cached)return;
    const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    put(new T.TubeGeometry(path,coords.length*2,r,r<.006?4:6,false),m,0,0,0);
  }
  function l(id,x,y,z,w,h,yaw=0,pitch=0){
    if(!print||cached)return;
    const p=new T.PlaneGeometry(w,h),uv=p.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,((id%2)*512+3+506*uv.getX(i))/1024,1-((id>>1)*128+125-122*uv.getY(i))/1024);
    put(p,print,x,y,z,yaw,pitch);
  }
  function finish(){
    const pieces=cached||Array.from(batch,([m,set])=>[m===indicator?null:m,mergeGeometries(set)]);
    if(!cached)geometryCache.set(key,pieces);
    for(const [shared,geo] of pieces){
      const m=shared||indicator;
      const o=new T.Mesh(geo,m);
      o.receiveShadow=true;o.castShadow=m!==print&&m!==indicator;root.add(o);
    }
    batch.clear();return root;
  }
  return {root,b,c,l,line,finish};
}

function lightStack(a,x,y,z){
  const {b,c}=a;
  c(steel,x,y+.117,z,.022,.234);
  for(let i=0;i<3;i++)c([mint,0xa5732a,0x883d37][i],x,y+.282+.088*i,z,.051,.08);
  c(black,x,y+.506,z,.054,.024);
}
function control(a,x,y,z){
  const {b,c,l}=a;
  b(dark,x,y,z,.43,.245,.096,.019);
  l(10,x,y+.034,z+.049,.371,.118);
  c(gold,x+.141,y-.07,z+.053,.04,.021,'z',12);
  c(0xcb3526,x+.141,y-.07,z+.076,.029,.035,'z',12);
  for(let i=0;i<3;i++)c([mint,fog,teal][i],x-.152+.079*i,y-.07,z+.057,.02,.021,'z');
}

function stockBank(main,rig){
  const {root,b,c,l}=main;
  const roof=rig('Crown and cable trays'),mast=rig('Bridge crane'),carrier=rig('Lift truck'),load=rig('Transfer cassette'),turret=rig('Tool carousel');
  const driveX=rig('Travel chain'),driveY=rig('Lift belts');
  const xslot=i=>(i-2)*.833,yslot=j=>.225+.465*j;
  b(black,0,.089,-1.795,4.43,.178,.896,.019);
  b(hiddenDark,0,2.054,-2.216,4.39,3.895,.075);
  for(let i=0;i<=5;i++){
    const x=xslot(i-.5);
    for(const z of [-2.129,-1.421]){
      b(steel,x,2.048,z,.061,3.89,.076);
      b(dark,x,2.043,z+.039,.023,3.871,.004);
    }
    b(iron,x,2.05,-1.81,.029,3.89,.663);
  }
  function tote(a,x,y,z,n){
    const body=[0x667e89,0x97a8b1,0x56707c][n%3];
    a.b(body,x,y+.085,z,.728,.166,.615);
    a.b(dark,x,y+.013,z,.718,.026,.61);
    a.b(body,x,y+.16,z,.756,.037,.647);
    a.b(black,x,y+.119,z+.31,.149,.027,.009);
    for(const v of S){
      a.b(body,x+v*.308,y+.089,z+.31,.018,.142,.018);
      a.b(dark,x+v*.259,y+.09,z+.31,.009,.103,.009);
      a.b(fog,x+v*.109,y+.063,z+.312,.009,.064,.01);
    }
    a.l(n%4===1?5:4,x,y+.065,z+.31,.211,.052);
    a.b(n%4===1?gold:teal,x+.21,y+.08,z+.31,.042,.071,.01);
    if(n%4===1){
      for(const v of [-1,0,1])a.c(steel,x+v*.185,y+.26,z,.084,.58,'z',10);
    }else{
      for(let j=0;j<(n%3===2?1:2);j++)
        a.b(n%3===1?steel:silver,x,y+.219+j*.09,z,.636,.081,.568);
      for(const v of S)a.b(iron,x+v*.193,y+(n%3===2?.261:.351),z,.039,.009,.565);
    }
  }
  for(let j=0;j<8;j++){
    const y=yslot(j);
    b(iron,0,y-.025,-1.798,4.191,.045,.765);
    b(steel,0,y-.031,-1.404,4.219,.056,.029);
    for(let i=0;i<5;i++){
      const n=i+5*j;
      for(const v of S)b(dark,xslot(i)+.31*v,y-.001,-1.784,.062,.013,.649);
      if([2,14,21,30,38].includes(n))continue;
      tote(main,xslot(i),y,-1.797,n);
    }
  }
  for(const k of S){
    b(white,k*2.176,2.06,-1.812,.127,3.989,.885,.022);
    b(teal,k*2.177,2.119,-1.362,.118,3.761,.016);
    l(1,k*2.241,2.154,-1.807,.69,.205,k*H);
    b(steel,k*2.142,2.012,-.574,.095,4.003,.096);
    b(iron,k*2.142,3.987,-.765,.114,.091,.477);
    b(iron,k*2.135,.049,-1.044,.205,.098,1.096);
    b(white,k*2.136,4.068,-1.53,.185,.184,1.39);
  }
  b(steel,0,.144,-.91,4.362,.114,.146);
  b(dark,0,.181,-.828,4.35,.029,.021);
  b(iron,0,4.003,-.93,4.374,.122,.177);
  b(black,0,3.996,-.811,4.192,.06,.083);
  for(let k=0;k<63;k++)driveX.b(0x596a72,-2.026+.065*k,3.994,-.764,.056,.077,.034);
  for(const k of S){
    for(let j=0;j<8;j++)c(silver,k*2.169,yslot(j)+.13,-1.342,.017,.027,'z',6);
    c(iron,k*2.088,4.001,-.801,.079,.097,'z',14);
    c(silver,k*2.088,4.001,-.731,.043,.042,'z',8);
  }
  roof.b(white,0,4.147,-1.483,4.469,.211,1.561,.021);
  roof.b(dark,0,4.155,-.693,4.385,.17,.021);
  roof.l(0,-1.686,4.157,-.681,.693,.155);
  roof.l(2,1.574,4.157,-.68,.679,.154);
  roof.b(teal,0,4.055,-.68,4.393,.026,.029);
  roof.b(iron,0,4.28,-1.905,4.256,.053,.43);
  for(let i=0;i<13;i++)roof.b(black,-1.929+i*.319,4.314,-1.909,.025,.017,.387);
  roof.l(1,0,4.255,-1.183,1.199,.319,0,-H);
  for(const v of S){
    const x=v*.434;
    mast.b(steel,x,2.09,-.868,.067,3.807,.161);
    mast.b(black,x,2.09,-.781,.027,3.778,.027);
    mast.b(teal,x+.019*v,2.09,-.78,.014,3.792,.023);
    for(let k=0;k<55;k++)driveY.b(0x64737b,x,.326+k*.065,-.761,.029,.032,.017);
    for(const y of [.236,3.919]){
      mast.b(iron,x,y,-.911,.145,.126,.233);
      mast.c(dark,x,y,-.786,.077,.052,'z',12);
      mast.c(silver,x,y,-.751,.042,.051,'z',8);
    }
    carrier.b(white,x,-.111,-.822,.116,.267,.243);
    carrier.b(teal,x,-.087,-.691,.114,.105,.019);
    for(const n of S)carrier.c(iron,x,-.107+n*.09,-.691,.016,.022,'z',6);
    carrier.b(iron,x*.74,-.091,-.88,.116,.129,.747);
    carrier.b(black,x*.74,-.022,-.88,.095,.043,.741);
  }
  mast.b(white,0,3.872,-.867,.805,.163,.17);
  mast.b(dark,0,3.864,-.771,.498,.138,.036);
  mast.l(0,0,3.864,-.75,.39,.105);
  mast.b(dark,0,.257,-.89,.919,.116,.213);
  for(let i=0;i<9;i++)carrier.c(silver,0,-.038,-1.217+i*.084,.037,.534,'x',10);
  carrier.b(white,0,-.114,-.492,.783,.122,.066);
  carrier.l(9,0,-.115,-.457,.296,.093);
  tote(load,0,0,0,30);

  // Receiving port aligned with the robot nest down the aisle.
  b(dark,0,.433,.52,.887,.816,1.714,.025);
  b(white,0,.526,.52,.931,.646,1.712,.023);
  b(iron,0,.855,.52,1.017,.073,1.846);
  for(let j=0;j<21;j++)c(steel,0,.91,-.365+j*.087,.039,.917,'x',10);
  for(const v of S)b(white,v*.474,.898,.538,.059,.114,1.839);
  for(const v of S){
    b(steel,v*.464,1.002,.894,.087,.171,.209);
    b(dark,v*.421,1.019,.894,.014,.121,.178);
    b(mint,v*.464,1.092,.894,.04,.013,.095);
    for(let k=0;k<12;k++)c(iron,v*(.442-.019*k),.691,1.391,.007,.028,'z',6);
  }
  b(teal,0,.8,1.392,.847,.049,.033);
  l(1,0,.565,1.38,.537,.139);

  // Exchangeable tool pot carousel on the left, billet feeder on the right.
  for(const v of S){
    const x=v*1.541;
    b(dark,x,.077,.538,1.229,.154,1.543);
    b(white,x,.618,.54,1.269,.987,1.581,.032);
    b(steel,x,1.121,.54,1.301,.061,1.603);
    b(dark,x,.692,1.334,1.13,.628,.032);
    b(fog,x,.687,1.355,1.085,.575,.022);
    for(let k=0;k<6;k++)b(iron,x,.498+k*.036,1.371,.655,.014,.014);
    b(teal,x,.938,1.372,.938,.035,.016);
  }
  l(6,-1.54,.786,1.37,.584,.138);
  l(2,1.54,.786,1.37,.584,.138);
  c(dark,-1.48,1.198,.487,.593,.091,'y',28);
  turret.c(steel,0,.029,0,.549,.058,'y',28);
  turret.c(black,0,.084,0,.238,.101,'y',18);
  turret.c(white,0,.158,0,.201,.052,'y',18);
  turret.l(1,0,.185,0,.287,.084,0,-H);
  for(let k=0;k<12;k++){
    const x=.408*Math.cos(k*PI/6),z=.408*Math.sin(k*PI/6);
    turret.c(black,x,.097,z,.092,.083);
    turret.c(steel,x,.167,z,.067,.073);
    turret.c(k%3===0?gold:iron,x,.223,z,.047,.059);
    const r=.018+.009*(k%3),height=.131+.039*(k%3);
    turret.c(silver,x,.299,z,r,height);
    // Opposed helical reliefs and the relief ring of each cutter.
    for(const face of S){
      const pts=[];
      for(let i=0;i<6;i++){
        const t=i*.64;
        pts.push([x+face*r*Math.cos(t),.268+i*(.299+height*.5-.27)/5,z+face*r*Math.sin(t)]);
      }
      turret.line(dark,.004,pts);
    }
    turret.c(steel,x,.237,z,.051,.009);
  }
  turret.root.position.set(-1.48,1.244,.487);
  for(let j=0;j<5;j++){
    const x=1.545+(j-2)*.219;
    b(dark,x,1.213,.503,.197,.128,1.278);
    c(j>2?iron:silver,x,1.365,.503,.091,1.313,'z',14);
    c(black,x,1.365,1.16,.042,.005,'z',12);
  }
  for(const z of [.125,.955])b(iron,1.545,1.465,z,1.095,.029,.084);
  b(steel,2.027,1.538,.11,.052,.861,.054);
  control(main,1.943,1.901,.143);lightStack(main,-2.058,1.15,-.106);
  main.line(black,.012,[[1.78,1.883,.12],[1.878,1.773,-.025],[2.07,1.62,.018],[2.123,1.128,.126]]);
  for(const r of [roof,mast,carrier,load,turret,driveX,driveY])r.finish();
  return function update(p,s){
    // Full retrieval, presentation and return cycle. Reversible when seeking.
    const u=Math.min(p,1-p)*2;
    const x=xslot(0)*(1-e(u,.19,.69));
    const y=yslot(6)+(.95-yslot(6))*e(u,.229,.721);
    const z=-1.797+.917*e(u,.008,.184)+1.674*e(u,.73,.974);
    mast.root.position.x=x;
    driveX.root.position.x=x%.065;
    driveY.root.position.set(x,y%.065,0);
    carrier.root.position.set(x,y,0);load.root.position.set(x,y,z);
    turret.root.rotation.y=PI*2*e(p,.07,.93);
    roof.root.visible=!s.cutaway;
  };
}

export function buildOutbound(kind){
  const indicator=new T.MeshStandardMaterial({color:mint,emissive:teal,emissiveIntensity:1.4,roughness:.33});
  const rig=name=>assembly(null,name,indicator);
  const main=rig(kind==='stock'?'Material and tooling store':'Pack and dispatch');
  const child=name=>assembly(main.root,name,indicator);
  const motion=kind==='stock'?stockBank(main,child):shippingBank(main,child);
  const root=main.finish();
  let lastMode='',lastPhase=-1,lastCut=false;
  function update(t,s={}){
    const mode=s.mode??'idle',stopped=mode==='fault',setting=mode==='setup';
    if(lastMode!==mode){
      const tint=stopped?0xff3429:setting?0xffa230:mode==='idle'?0x75afd9:0x00edbb;
      indicator.color.setHex(tint);indicator.emissive.setHex(tint);
      indicator.emissiveIntensity=mode==='idle'?.12:1.5;
    }
    if(stopped)indicator.emissiveIntensity=1.1+.85*Math.sin(t*5);
    const phase=mode==='idle'?0:T.MathUtils.clamp(s.phase??0,0,1);
    if(phase!==lastPhase||lastCut!==!!s.cutaway)motion(phase,s);
    lastPhase=phase;lastMode=mode;lastCut=!!s.cutaway;
  }
  update(0);
  return {root,update};
}

function shippingBank(main,rig){
  const {b,c,l}=main;
  const roof=rig('Overhead service covers'),press=rig('Print and apply');
  const trays=[rig('Carton erector'),rig('Case sealer'),rig('Dispatch chute')];
  const flaps=S.map(v=>assembly(trays[0].root,'Fold guide '+v));
  const arms=S.map(v=>rig('Folding ram '+v));
  const stamp=assembly(trays[1].root,'Printed dispatch ticket');
  const up=rig('Feed elevator'),down=rig('Dock elevator');
  // Rollers between the two elevators, with side guides and optical gates.
  b(dark,0,.078,-.393,1.021,.156,3.743,.022);
  for(const v of S){
    b(iron,.478*v,.457,-.393,.092,.727,3.661);
    b(white,.505*v,.483,-.393,.088,.491,3.717,.021);
    b(steel,.468*v,.863,-.393,.084,.156,3.709,.01);
    b(dark,.446*v,.992,-.393,.038,.042,3.66);
    for(let j=0;j<8;j++){
      const z=1.337-.493*j;
      b(steel,.49*v,.942,z,.066,.145,.043);
      b(teal,.511*v,.791,z,.019,.04,.266);
    }
    for(const z of [.499,-.535,-1.44]){
      b(dark,v*.438,1.11,z,.083,.301,.068,.008);
      b(mint,v*.438,1.259,z,.062,.016,.048);
    }
  }
  b(black,0,.807,-.504,.908,.081,2.154);
  for(let i=0;i<26;i++){
    const z=.526-.083*i;
    c(silver,0,.91,z,.04,.829,'x',12);
    for(const v of S)c(iron,.421*v,.91,z,.033,.024,'x',8);
  }
  for(const lift of [up,down]){
    lift.b(dark,0,-.068,0,.873,.062,.644);
    for(let i=-4;i<=4;i++)lift.c(steel,0,-.032,i*.07,.031,.838,'x');
    for(const v of S)lift.b(fog,.423*v,-.068,0,.032,.072,.639);
  }
  b(white,0,.522,1.431,1.049,.732,.078,.022);
  b(teal,0,.817,1.474,.992,.034,.012);
  l(1,0,.595,1.472,.633,.173);
  l(11,0,.263,1.473,.922,.065);

  function carton(a,x,y,z,open,sealed){
    const q=a.b;
    if(open){
      q(box,x,y+.014,z,.64,.028,.543);
      for(const v of S){
        q(box,x+v*.315,y+.18,z,.012,.36,.545);
        q(board,x,y+.18,z+v*.267,.629,.36,.014);
      }
      q(dark,x,y+.141,z,.615,.232,.511);
      q(fog,x,y+.261,z,.359,.051,.231);
      q(black,x,y+.289,z,.165,.019,.142);
      for(const v of S){
        q(teal,x+.144*v,y+.289,z,.029,.014,.154);
        for(const k of S)q(white,x+.231*v,y+.261,z+.141*k,.079,.076,.182);
      }
    }else{
      q(box,x,y+.178,z,.642,.356,.546,.009);
      q(board,x,y+.359,z,.64,.01,.541);
      q(box,x,y+.364,z,.011,.002,.538);
      q(tape,x,y+.366,z,.076,.004,.535);
      for(const v of S)q(tape,x,y+.287,z+.274*v,.076,.147,.004);
    }
    q(0x91643e,x,y+.014,z+.274,.619,.011,.003);
    for(const v of S)q(0xa07248,x+v*.303,y+.18,z+.274,.005,.324,.003);
    a.l(1,x-.161,y+.187,z+.276,.192,.059);
    a.l(7,x+.169,y+.105,z+.276,.181,.073);
    if(sealed)waybill(a,x,y,z);
  }
  function waybill(a,x,y,z){
    a.l(7,x,y+.37,z+.065,.296,.115,0,-H);
    a.l(13,x,y+.37,z-.054,.296,.119,0,-H);
  }
  for(let i=0;i<3;i++)carton(trays[i],0,0,0,!i,i===2);
  for(let i=0;i<2;i++){
    const flap=flaps[i],v=S[i];
    flap.root.position.set(.317*v,.358,0);
    flap.b(board,0,.157,0,.011,.314,.539);
    flap.b(0xb58147,-.006*v,.306,0,.002,.009,.526);
    const arm=arms[i];
    arm.root.position.set(.625*v,1.438,.987);
    arm.b(dark,.23,0,0,.46,.062,.069);
    arm.b(fog,.699,0,0,.548,.031,.044);
    arm.b(teal,.958,0,0,.064,.044,.263);
    arm.c(black,.953,0,0,.021,.307,'z',10);
  }
  waybill(stamp,0,0,0);

  // Pilot arms fold the lids. The shields over the two gantries lift away
  // together in cutaway mode, leaving the working cylinders visible.
  for(const v of S){
    const x=v*.625;
    for(const z of [.003,.979]){
      b(steel,x,.925,z,.069,1.752,.11);
      b(dark,x,1.143,z+.056,.028,1.296,.013);
      b(white,x,.116,z,.188,.232,.226,.014);
      b(iron,x,1.294,z,.121,.288,.158,.014);
    }
    b(iron,x,1.83,.492,.113,.116,1.12);
    b(teal,x,1.879,.496,.124,.024,.92);
    b(fog,x,2.006,.004,.14,.246,.214,.018);
    b(dark,x,1.435,.988,.176,.212,.344,.025);
    c(iron,x,1.438,1.169,.092,.033,'z',12);
    c(steel,x,1.438,1.196,.047,.038,'z',12);
    b(teal,x,1.438,1.216,.053,.012,.01);
  }
  b(steel,0,1.853,.983,1.33,.117,.132);
  b(mint,0,1.79,.986,.774,.014,.057);
  roof.b(white,0,1.914,.988,1.449,.18,.331,.019);
  roof.l(14,0,1.915,1.157,.533,.129);
  roof.l(1,0,2.006,.983,.558,.159,0,-H);
  b(steel,0,2.128,0,1.335,.106,.167);
  b(iron,0,2.028,0,.493,.164,.381,.025);
  roof.b(white,0,2.175,0,1.522,.271,.576,.021);
  roof.b(teal,0,2.072,.291,1.478,.042,.018);
  roof.l(12,0,2.193,.29,.526,.131);
  roof.l(1,0,2.313,0,.691,.207,0,-H);
  for(const v of S){
    c(black,.162*v,1.949,0,.059,.27);
    press.c(silver,.162*v,.342,0,.032,.48);
  }
  press.b(dark,0,.126,0,.453,.147,.386,.018);
  press.b(teal,0,.058,0,.411,.036,.346);
  press.b(iron,0,.027,0,.354,.047,.291,.01);
  press.b(fog,0,.003,0,.316,.006,.253);
  for(const v of S){
    c(dark,.415*v,1.927,0,.108,.245,'x',16);
    c(fog,.415*v,1.927,0,.119,.216,'x',24);
    c(steel,.415*v,1.927,0,.035,.314,'x',12);
    b(steel,.553*v,2.017,0,.037,.213,.062);
    main.line(black,.014,[[.616*v,1.761,.98],[.704*v,1.835,.768],[.761*v,1.91,.527],[.668*v,2.052,.133]]);
    main.line(black,.014,[[.638*v,.776,.919],[.733*v,.514,.772],[.705*v,.29,.633],[.469*v,.264,.611]]);
    c(steel,.625*v,.799,.987,.061,.102,'z',12);
    c(dark,.625*v,.799,1.051,.043,.044,'z',10);
    for(let k=0;k<6;k++)b(iron,.625*v,.723+.031*k,1.048,.099,.009,.017);
  }
  // Rear lane and loading portal, including the dock-edge sensor curtain.
  for(const v of S){
    b(white,.707*v,1.117,-1.964,.328,2.232,.594,.033);
    b(dark,.569*v,1.294,-1.649,.084,1.294,.04);
    for(let i=0;i<6;i++)b(mint,.569*v,.761+.192*i,-1.623,.043,.105,.021);
    b(dark,.763*v,1.039,-1.647,.129,.38,.06,.007);
    l(11,.758*v,1.038,-1.614,.11,.322);
    b(steel,.523*v,1.134,-1.107,.057,.621,.066);
  }
  b(white,0,1.497,-1.107,1.12,.115,.149,.011);
  b(dark,0,1.414,-1.107,.489,.056,.118);
  b(mint,0,1.378,-1.107,.404,.013,.042);
  b(iron,0,2.175,-1.96,1.719,.141,.484);
  roof.b(white,0,2.31,-1.925,1.82,.248,.72,.029);
  roof.b(dark,0,2.307,-1.556,1.758,.195,.028);
  roof.l(3,0,2.303,-1.539,.674,.179);
  roof.l(1,0,2.438,-1.934,.811,.228,0,-H);
  for(let k=0;k<3;k++)roof.b(teal,0,2.056-.087*k,-1.837,1.071,.024,.049);

  // Corrugated blank magazine and three reels of pressure-sensitive stock.
  b(dark,-1.494,.111,.463,1.429,.221,1.778,.021);
  b(white,-1.494,.662,.467,1.381,.96,1.741,.027);
  b(iron,-1.494,1.142,.467,1.439,.092,1.747);
  b(teal,-1.494,.974,1.342,1.267,.048,.031);
  l(1,-1.494,.711,1.341,.621,.182);
  for(let i=0;i<14;i++){
    const y=1.199+.034*i;
    b(i%3?box:board,-1.509,y,.434,1.127,.031,1.215);
    b(tape,-1.509,y,1.046,1.121,.007,.008);
    for(const v of S)b(0x955f3e,-1.509+.243*v,y,1.027,.011,.031,.045);
  }
  for(const v of S){
    for(const k of S){
      b(steel,-1.507+.584*v,1.439,.436+.575*k,.059,.68,.076);
      b(dark,-1.507+.584*v,1.793,.436+.575*k,.072,.038,.091);
    }
    b(0xba8354,-1.514+.272*v,1.661,.437,.008,.003,1.178);
  }
  b(dark,-1.541,.071,-1.312,1.269,.142,1.673);
  b(white,-1.541,.591,-1.312,1.195,.908,1.59,.021);
  b(steel,-1.541,1.071,-1.312,1.254,.063,1.628);
  for(let i=0;i<3;i++){
    const z=-1.863+.514*i;
    for(const v of S)b(iron,-1.548+.367*v,1.306,z,.053,.447,.213);
    c(i===2?board:fog,-1.548,1.408,z,.247,.639,'x',20);
    c(steel,-1.548,1.408,z,.071,.871,'x',12);
    for(const v of S)c(dark,-1.548+.342*v,1.408,z,.103,.036,'x',14);
  }
  lightStack(main,-2.111,1.141,1.213);
  b(steel,-1.923,1.421,1.26,.044,.569,.044);
  control(main,-1.866,1.671,1.314);
  // Outbound pallet, timber deck and sealed cartons staged for collection.
  for(const z of [-2.069,-1.429,-.799])b(0x986c44,1.545,.055,z,1.313,.11,.126);
  for(let i=0;i<7;i++)b(board,.946+.2*i,.132,-1.429,.172,.046,1.462);
  for(let layer=0;layer<3;layer++)for(const v of S)for(const k of S){
    if(layer===2&&k===1&&v===1)continue;
    carton(main,1.551+.331*v,.156+.367*layer,-1.43+.298*k,false,true);
  }
  for(const v of S){
    b(iron,1.549+.331*v,.201,-.823,.035,.117,.019);
    b(0xb48a5a,1.55+.511*v,.037,-1.433,.122,.055,1.456);
  }
  // Empty ESD mat shared with the humanoid's verification operation.
  for(const v of S)for(const k of S){
    const x=1.551+.553*v,z=.279+.477*k;
    c(black,x,.021,z,.061,.042);
    b(steel,x,.466,z,.066,.872,.066);
    b(iron,x,.836,z,.092,.126,.092);
  }
  b(iron,1.55,.891,.277,1.357,.085,1.124);
  b(white,1.55,.948,.277,1.384,.031,1.125,.009);
  b(0x344d56,1.55,.966,.29,1.287,.008,1.047);
  b(teal,1.55,.947,.844,1.362,.011,.013);
  l(8,1.55,.885,.841,.313,.075);
  b(steel,2.127,1.325,-.201,.033,.786,.033);
  b(steel,1.784,1.712,-.201,.726,.038,.045);
  b(dark,1.465,1.657,-.201,.164,.084,.137,.012);
  b(mint,1.465,1.611,-.201,.104,.013,.071);

  for(const r of [roof,press,...trays,...flaps,...arms,stamp,up,down])r.finish();
  return (p,s)=>{
    const step=e(p,.431,.852);
    const yFeed=.305+.645*e(p,.01,.205)-.645*e(p,.79,.998);
    const yDock=.29+.66*e(p,.097,.303)-.66*e(p,.857,.995);
    up.root.position.set(0,yFeed,.985);
    down.root.position.set(0,yDock,-1.97);
    for(let i=0;i<3;i++){
      trays[i].root.position.set(0,i===0&&p<.38?yFeed:i===2&&p>.85?yDock:.95,.985*(1-i-step));
    }
    for(let i=0;i<2;i++){
      const theta=H*e(p,.199+.026*i,.393+.026*i),v=S[i];
      flaps[i].root.rotation.z=v*theta;
      const arm=arms[i].root,slide=e(p,.123,.198)-e(p,.423,.526);
      const dx=v*(-.178+slide*(-.105-.242*Math.sin(theta)));
      const dy=.241+slide*(-.347+.242*Math.cos(theta));
      arm.rotation.z=Math.atan2(dy,dx);
      arm.scale.x=Math.hypot(dx,dy)/.953;
    }
    press.root.position.y=1.696-.376*(e(p,.044,.236)-e(p,.284,.423));
    stamp.root.visible=p>=.236;
    roof.root.visible=!s.cutaway;
  };
}
