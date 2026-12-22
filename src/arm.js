import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI=Math.PI, TAU=2*PI, V=THREE.Vector3;
const metal=(color,metalness,roughness,other={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...other});
const axis={x:[0,0,-PI/2],y:[0,0,0],z:[PI/2,0,0]};

// Cross sections of the castings are variable-radius rounded rectangles, lofted
// along the linkage. Each station supplies x, half-height, half-depth, fillet,
// and optional y and z offsets for asymmetric motor housings.
function casting(stations){
  const points=[],normals=[],uv=[],idx=[],corners=6,n=4*corners;
  for(const [x,h,d,r,y=0,z=0] of stations){
    for(let j=0;j<n;j++){
      const corner=Math.floor(j/corners),a=PI/2*(corner+(j%corners)/(corners-1));
      const c=Math.cos(a),s=Math.sin(a);
      points.push(new V(x,y+(corner===0||corner===3?h-r:r-h)+r*c,z+(corner<2?d-r:r-d)+r*s));
      normals.push(new V(0,c,s));
      uv.push(x,j/n);
    }
  }
  const p=[],nor=[],t=new V();
  for(let k=0;k<points.length;k++){
    const i=Math.floor(k/n),j=i*n+(k+1)%n;
    t.subVectors(points[k+(i===stations.length-1?0:n)],points[k-(i===0?0:n)]);
    const normal=normals[k];
    normal.x=-normal.dot(t)/t.x;
    p.push(...points[k].toArray()); nor.push(...normal.normalize().toArray());
    if(i>0) idx.push(k-n,j-n,k,j-n,j,k);
  }
  for(const sign of [-1,1]){
    const start=p.length/3;
    for(let j=0;j<n;j++){
      const a=points[sign<0?j:points.length-1-j];
      p.push(a.x,a.y,a.z); nor.push(sign,0,0);uv.push(a.y,a.z);
    }
    for(let j=2;j<n;j++)idx.push(start,start+j,start+j-1);
  }
  const g=new THREE.BufferGeometry();
  for(const [key,data,size] of [['position',p,3],['normal',nor,3],['uv',uv,2]])
    g.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  g.setIndex(idx);return g;
}

function markings(){
  if(typeof document==='undefined')return metal(0x26303a,.15,.5);
  const a=document.createElement('canvas');
  a.width=1024;a.height=1024;
  const c=a.getContext('2d');
  const ink='#17242e',aqua='#00b9a6';
  function print(s,x,y,px,fill=ink,font='Arial'){
    c.fillStyle=fill;c.font='900 '+px+'px '+font;c.fillText(s,x,y);
  }
  function polygon(col,...points){
    c.fillStyle=col;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
  }
  function symbol(x,y,size){
    // Reverse the metallic cloud-and-robot emblem for printing on light paint.
    c.save();c.translate(x,y);c.scale(size/402,size/402);
    c.strokeStyle=ink;c.lineWidth=30;c.lineJoin='round';
    c.beginPath();c.moveTo(227,247);c.lineTo(70,247);
    c.bezierCurveTo(-6,247,-4,145,62,139);
    c.bezierCurveTo(64,7,216,-26,279,86);
    c.bezierCurveTo(412,67,416,247,312,247);
    c.lineTo(285,247);c.stroke();
    polygon(ink,[90,238],[104,198],[146,104],[171,111],[139,198],[159,238]);
    polygon(ink,[146,101],[167,85],[300,130],[300,161],[264,161],[264,143]);
    for(const [cx,cy,r] of [[128,214,29],[159,100,26],[281,137,19]]){
      c.fillStyle=ink;c.beginPath();c.arc(cx,cy,r,0,TAU);c.fill();
      if(cx<200){c.fillStyle=aqua;c.beginPath();c.arc(cx,cy,11,0,TAU);c.fill();}
    }
    c.fillStyle=ink;c.fillRect(262,168,38,17);
    polygon(ink,[268,192],[295,192],[287,208],[275,208]);
    polygon(aqua,[275,208],[287,208],[254,273],[289,273],[214,332],[244,288],[213,288]);
    c.restore();
  }
  symbol(12,30,238);print('FORGE',269,199,203);
  symbol(565,304,212);
  c.fillStyle=ink;c.fillRect(0,256,510,255);
  print('F  6  0   /   3  2',23,337,57,'white','monospace');
  print('INDUSTRIAL  ROBOT',22,402,41,'#b8c8d0','monospace');
  c.fillStyle=aqua;c.fillRect(24,440,144,26);
  for(let x=220;x<483;x+=6){c.fillStyle='white';c.fillRect(x,435,Math.sin(x*73)*1.6+3,42);}
  c.fillStyle='#edf1f1';c.fillRect(0,512,512,256);c.fillStyle='#ffbc03';c.fillRect(0,512,512,87);
  print('WARNING',146,582,65);
  polygon(ink,[38,585],[81,521],[124,585]);print('!',72,579,44,'#ffbc03');
  print('CRUSH HAZARD',18,661,49);print('KEEP CLEAR OF',20,707,37);
  print('MOVING PARTS',20,747,37);
  polygon(ink,[541,750],[676,525],[811,750]);
  polygon('#ffc400',[564,737],[676,551],[788,737]);
  print('!',646,716,145);
  c.fillStyle=ink;c.fillRect(0,768,1024,256);
  print('FORGE    /    F60-32',30,844,68,'white','monospace');
  print('SIX AXIS   /   HANDLING SERIES',32,914,45,'#deeaeb','monospace');
  print('SERIAL   025-36-1146  /  CELL 01',32,981,44,'#deeaeb','monospace');
  const map=new THREE.CanvasTexture(a);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return metal(0xffffff,.08,.48,{map,alphaTest:.32,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
}

export function buildArm(makePart){
  function joint(parent,name,x=0,y=0,z=0){
    const g=new THREE.Group();g.name=name;g.position.set(x,y,z);if(parent)parent.add(g);return g;
  }
  const H=.86,A=1.436,B=1.798;
  const root=joint(null,'FORGE F60-32');
  const base=joint(root,'J1 | turntable');
  const shoulder=joint(base,'J2 | shoulder',0,H,-.135);
  const elbow=joint(shoulder,'J3 | elbow',A,0,.29);
  const roll=joint(elbow,'J4 | forearm',1.09);
  const wrist=joint(roll,'J5 | wrist',B-1.09);
  const tool=joint(wrist,'J6 | tool changer',0,-.19);
  const paint=metal(0xe7edf1,.23,.284),ash=metal(0xabb8c3,.49,.34),
    iron=metal(0x34404a,.52,.33),steel=metal(0xb9c4cf,.79,.246),
    rubber=metal(0x121920,.12,.45),teal=metal(0x00cbb3,.38,.26,{emissive:0x00463e,emissiveIntensity:.55}),
    decal=markings();
  const buckets=new Map();
  function add(g,m,geo,x,y,z,rot){
    if(rot)geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    geo.translate(x,y,z);
    if(!buckets.has(g))buckets.set(g,new Map());
    const mats=buckets.get(g);
    if(!mats.has(m))mats.set(m,[]);
    mats.get(m).push(geo.index?geo.toNonIndexed():geo);
  }
  function box(g,m,x,y,z,w,h,d,r=0,rot){
    add(g,m,r?new RoundedBoxGeometry(w,h,d,r>.012?3:1,r):new THREE.BoxGeometry(w,h,d),x,y,z,rot);
  }
  function disc(g,m,dir,x,y,z,r,h,b=0,N=48,r2=r){
    let geo;
    if(b){
      const l=-h*.5,u=h*.5;
      const p=[[0,l],[r-b,l],[r-b*.3,l+.3*b],[r,l+b],[r2,u-b],[r2-.3*b,u-.3*b],[r2-b,u],[0,u]];
      geo=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),N);
    }else geo=new THREE.CylinderGeometry(r2,r,h,N);
    add(g,m,geo,x,y,z,axis[dir]);
  }
  function sign(g,index,x,y,z,w,h,rot){
    const [left,top,dw,dh]=[[3,6,1016,243],[4,260,500,247],[554,268,235,236],[3,516,506,244],[526,515,296,246],[4,772,1016,247]][index];
    const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(left+uv.getX(i)*dw)/1024,1-(top+(1-uv.getY(i))*dh)/1024);
    add(g,decal,geo,x,y,z,rot);
  }
  function bolt(g,x,y,z,r=.01,dir='z',side=1){
    const D=axis[dir],u=dir==='x'?side*r:0,v=dir==='y'?side*r:0,w=dir==='z'?side*r:0;
    add(g,rubber,new THREE.CylinderGeometry(r*1.29,r*1.29,r*.23,12),x,y,z,D);
    add(g,steel,new THREE.CylinderGeometry(r,r,r*.63,12),x+.31*u,y+.31*v,z+.31*w,D);
    add(g,rubber,new THREE.CylinderGeometry(.53*r,.53*r,.076*r,6),x+.63*u,y+.63*v,z+.63*w,D);
  }
  function ring(g,x,y,z,r,n,size,side=1){
    for(let i=0;i<n;i++){const a=TAU*(.5+i)/n;bolt(g,x+r*Math.cos(a),y+r*Math.sin(a),z,size,'z',side);}
  }
  function pipe(g,m,r,points,n=32){
    add(g,m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new V(...p))),n,r,10,false),0,0,0);
  }
  function shell(g,m,sections,x=0,y=0,z=0,rot=null){add(g,m,casting(sections),x,y,z,rot);}
  const Y=(m,y,r,h,b=0,r2=r,g=root)=>disc(g,m,'y',0,y,0,r,h,b,64,r2);
  // Bolted steel pedestal, removable drive cabinet, and axis-one race.
  box(root,iron,0,.027,0,.838,.054,.816,.014);
  box(root,iron,0,.151,0,.666,.219,.634,.044);
  box(root,rubber,0,.152,.318,.48,.161,.016,.008);
  box(root,ash,0,.152,.329,.469,.15,.014,.006);
  sign(root,5,-.075,.151,.337,.252,.063);sign(root,3,.132,.152,.337,.124,.064);
  box(root,steel,0,.269,0,.748,.037,.731,.014);
  for(const i of [-1,1])for(const j of [-1,1]){
    for(const k of [0,1]){
      const x=i*(k?.262:.374),z=j*(k?.364:.25);
      disc(root,steel,'y',x,.063,z,.029,.018,0,20);
      disc(root,iron,'y',x,.082,z,.023,.023,0,6);
    }
    bolt(root,i*.217,.152+j*.057,.336,.008);
    box(root,iron,.331*i,.149,.236*j,.062,.198,.052,.008);
  }
  Y(rubber,.291,.34,.018);Y(paint,.335,.349,.079,.008,.318);
  for(let i=0;i<12;i++)bolt(root,.315*Math.cos(i*PI/6),.371,.315*Math.sin(i*PI/6),.012,'y');
  Y(iron,.393,.304,.044,.005);Y(steel,.415,.298,.013);
  Y(rubber,.438,.291,.038);Y(teal,.438,.293,.012);
  Y(paint,.496,.326,.095,.014,.301,base);
  shell(base,paint,[[.509,.238,.239,.144,.001,.021],[.536,.262,.247,.138,0,.028],
    [.607,.245,.217,.101,.006,.065],[.743,.224,.173,.095,.012,.109],
    [.856,.21,.166,.107,0,.116],[.958,.159,.159,.101,0,.113],
    [1.015,.098,.117,.075,0,.102]],0,0,0,[0,0,PI/2]);
  const J=(g,m,x,y,z,r,h,b=0,n=52,r2=r)=>disc(g,m,'z',x,y,z,r,h,b,n,r2);
  J(base,paint,0,H,.14,.241,.304,.034);
  J(base,ash,0,H,.293,.207,.022,.005);
  J(base,rubber,0,H,.305,.179,.015);
  J(base,paint,0,H,.333,.17,.058,.015,56,.151);
  ring(base,0,H,.304,.193,12,.01);
  J(base,iron,0,H,.364,.124,.022,.005);
  J(base,teal,0,H,.376,.109,.008);
  J(base,rubber,0,H,.384,.097,.011,.004);
  J(base,ash,0,H,.39,.084,.014,.004);
  sign(base,2,0,H,.398,.09,.09);
  box(base,iron,.001,.602,.291,.175,.043,.023,.008);
  box(base,teal,0,.602,.304,.131,.012,.004,.002);
  // Offset shoulder and tapered aluminium upper arm. The two linkages meet
  // on different sides of the elbow bearing to allow a tight folded pose.
  J(shoulder,iron,0,0,.12,.234,.056,.009);
  J(shoulder,steel,0,0,.091,.244,.018,.004);
  J(shoulder,paint,0,0,-.055,.266,.278,.032);
  J(shoulder,rubber,0,0,-.195,.221,.024);
  J(shoulder,ash,0,0,-.215,.206,.036,.008);
  J(shoulder,iron,0,0,-.263,.164,.074,.019);
  J(shoulder,paint,0,0,-.306,.15,.046,.009);
  ring(shoulder,0,0,-.234,.185,12,.011,-1);
  shell(shoulder,paint,[[.015,.246,.129,.092,0,-.051],[.158,.237,.148,.087,-.006,-.036],
    [.266,.218,.143,.076,-.007,-.021],[.377,.191,.135,.072,-.004,-.011],
    [.558,.172,.127,.061,.001,0],[.993,.154,.122,.062,.007,0],
    [1.158,.162,.126,.059,.01,0],[1.308,.196,.124,.074,.012,-.007],
    [1.447,.188,.111,.087,.012,-.013]]);
  for(const s of [1,-1]){
    const z=s>0?.123:-.133;
    shell(shoulder,iron,[[.351,.105,.009,.007],[.414,.134,.011,.008],[.481,.135,.011,.008],
      [1.058,.112,.011,.008],[1.152,.105,.011,.008],[1.202,.066,.009,.008]],0,.001,z);
    shell(shoulder,ash,[[.36,.101,.016,.013],[.42,.129,.021,.018],[.483,.13,.023,.019],
      [1.051,.106,.023,.018],[1.145,.1,.021,.017],[1.193,.063,.014,.012]],0,.001,z+.009*s);
    for(const i of [-1,1]){
      bolt(shoulder,.438,.094*i,z+.03*s,.008,'z',s);
      bolt(shoulder,1.113,.07*i,z+.03*s,.008,'z',s);
    }
  }
  sign(shoulder,0,.816,.008,.156,.474,.115);
  sign(shoulder,3,.52,0,.156,.118,.059,[0,0,-PI/2]);
  sign(shoulder,1,.78,0,-.166,.239,.119,[0,PI,0]);
  // Spring compensator, retaining yoke, and feedback leads.
  box(shoulder,ash,.903,.168,-.032,.16,.12,.156,.02);
  J(shoulder,iron,.903,.235,-.032,.069,.17,.008);
  J(shoulder,steel,.903,.235,.055,.049,.017,.004);
  bolt(shoulder,.903,.235,.065,.02);
  for(let i=0;i<3;i++){
    const z=-.152-i*.019;
    pipe(shoulder,i===2?teal:rubber,i===2?.008:.013,[
      [.182,.156,z+.024],[.284,.143,z],[.45,.089,z-.027],
      [.65,.078,z-.027],[1.09,.078,z-.027],[1.26,.092,z],[1.348,.1,z+.036]]);
  }
  for(const x of [.456,.768,1.086])box(shoulder,iron,x,.084,-.187,.035,.09,.108,.009);
  J(shoulder,paint,A,0,-.029,.222,.247,.028);
  J(shoulder,iron,A,0,-.15,.192,.021);
  J(shoulder,ash,A,0,-.19,.177,.073,.019);
  ring(shoulder,A,0,-.227,.139,10,.011,-1);
  J(shoulder,rubber,A,0,.108,.211,.031);
  J(shoulder,steel,A,0,.121,.203,.016,.004);

  // Elbow gearbox, counterweight, drive enclosure and service cover.
  J(elbow,iron,0,0,-.15,.205,.039,.006);
  shell(elbow,paint,[[-.389,.091,.104,.061,.006,0],[-.373,.134,.136,.083,.009,0],
    [-.322,.157,.148,.086,.014,0],[-.214,.18,.15,.087,.017,0],
    [-.09,.192,.145,.09,.013,0],[.216,.181,.135,.082,.012,0],
    [.337,.164,.137,.079,.007,0],[.804,.139,.13,.067,.004,0],
    [.922,.135,.126,.073,.001,0],[.972,.115,.111,.088,0,0]]);
  J(elbow,paint,0,0,.033,.226,.346,.03);
  J(elbow,rubber,0,0,.212,.195,.019);
  J(elbow,ash,0,0,.224,.19,.022,.005);
  J(elbow,paint,0,0,.248,.157,.05,.014);
  ring(elbow,0,0,.235,.172,12,.0085);
  J(elbow,iron,0,0,.273,.119,.012,.003);
  J(elbow,teal,0,0,.282,.106,.009);
  J(elbow,rubber,0,0,.289,.096,.01,.003);
  J(elbow,paint,0,0,.299,.089,.02,.008);
  sign(elbow,2,0,0,.31,.102,.102);
  box(elbow,rubber,-.381,0,0,.046,.23,.221,.02);
  box(elbow,ash,-.399,0,0,.02,.222,.21,.009);
  for(let i=-4;i<=4;i++)box(elbow,iron,-.41,i*.019,0,.005,.008,.136);
  sign(elbow,4,-.276,.016,.151,.093,.081);
  // Low-profile servo on top of the counterweight.
  box(elbow,iron,.402,.165,-.05,.446,.061,.185,.023);
  box(elbow,ash,.384,.225,-.05,.411,.104,.166,.041);
  box(elbow,rubber,.202,.223,-.05,.024,.098,.148,.011);
  for(let i=0;i<8;i++)box(elbow,iron,.262+.017*i,.224,.033,.007,.046,.004,.002);
  for(const side of [-1,1]){
    box(elbow,iron,.56,.005,.132*side,.626,.216,.021,.01);
    box(elbow,paint,.56,.005,.142*side,.613,.208,.024,.011);
    for(const x of [.283,.835])for(const y of [-.071,.081])bolt(elbow,x,y,.154*side,.007,'z',side);
  }
  sign(elbow,0,.56,.013,.155,.442,.106);
  sign(elbow,5,.566,.002,-.155,.35,.087,[0,PI,0]);
  sign(elbow,1,.562,-.069,.155,.094,.047);
  const X=(g,m,x,r,h,b=0,r2=r,n=48)=>disc(g,m,'x',x,0,0,r,h,b,n,r2);
  X(elbow,ash,.928,.145,.071,.011,.141);
  X(elbow,rubber,.975,.139,.028);
  X(elbow,paint,1.029,.143,.086,.01,.137);
  X(elbow,iron,1.077,.127,.028,.004);
  X(roll,steel,.005,.128,.02,.004);
  X(roll,rubber,.026,.123,.028);
  X(roll,teal,.031,.124,.013);
  X(roll,paint,.178,.129,.272,.022,.101,56);
  X(roll,iron,.316,.095,.026,.004);
  X(roll,steel,.347,.094,.05,.005,.094);
  X(roll,rubber,.378,.084,.023);
  X(roll,paint,.43,.096,.092,.013,.099);
  // Wrist yoke embracing the pitch spindle. The tool can rotate freely
  // in the space between the two cheeks.
  const P=B-1.09;
  box(roll,paint,.493,0,0,.102,.172,.219,.027);
  for(const s of [-1,1]){
    shell(roll,paint,[[.45,.077,.028,.022],[.513,.096,.036,.024],[P-.05,.095,.031,.021],
      [P,.096,.029,.02]],0,0,.092*s);
    J(roll,paint,P,0,.097*s,.105,.065,.014);
    J(roll,iron,P,0,.132*s,.085,.011);
    J(roll,ash,P,0,.142*s,.078,.015,.005);
    J(roll,rubber,P,0,.151*s,.052,.009);
    J(roll,steel,P,0,.156*s,.043,.009,.003);
    ring(roll,P,0,.15*s,.065,8,.006,s);
  }
  sign(roll,4,.56,0,.128,.064,.055);
  J(wrist,iron,0,0,0,.089,.137,.012);
  disc(wrist,paint,'y',0,-.103,0,.081,.123,.013,44,.07);
  disc(wrist,rubber,'y',0,-.168,0,.08,.026);
  disc(wrist,steel,'y',0,-.184,0,.078,.02,.004);
  // Etched witness marks along the rotary scales and flange index.
  for(let i=-8;i<=8;i++){
    const a=i*PI/36,major=i%4===0;
    box(roll,iron,.348,.094*Math.sin(a),.094*Math.cos(a),major?.023:.011,.002,.002,0,[-a,0,0]);
  }
  for(const [g,x,y,z,r] of [[base,0,H,.398,.081],[elbow,0,0,.31,.084],[roll,P,0,.161,.04]]){
    for(let i=-3;i<=3;i++){
      const angle=i*.118;
      box(g,i===0?teal:iron,x+r*Math.sin(angle),y+r*Math.cos(angle)-.004,z,
        i===0?.003:.0018,i===0?.012:.006,.001,0,[0,0,-angle]);
    }
  }
  for(const i of [-1,1]){
    bolt(roll,.51,.057*i,.129,.0055);bolt(roll,.511,.057*i,-.129,.0055,'z',-1);
    bolt(elbow,.537,.224+.027*i,.033,.006);
    bolt(elbow,.425,.224+.027*i,.033,.006);
  }
  // Kinematic tool plate and parallel electric gripper.
  const T=(m,y,r,h,b=0)=>disc(tool,m,'y',0,y,0,r,h,b,40);
  T(iron,-.016,.084,.03,.005);
  T(teal,-.036,.079,.012);
  T(steel,-.052,.081,.021,.003);
  T(rubber,-.067,.064,.015);
  box(tool,iron,0,-.119,0,.189,.095,.109,.012);
  box(tool,ash,0,-.118,.054,.173,.072,.01,.004);
  box(tool,rubber,0,-.171,0,.18,.018,.097,.005);
  sign(tool,1,0,-.118,.06,.09,.045);
  for(const i of [-1,1]){
    for(const j of [-1,1])bolt(tool,.071*i,-.118+.022*j,.059,.0048);
    box(tool,steel,i*.061,-.191,0,.053,.028,.07,.004);
    box(tool,iron,i*.061,-.218,0,.025,.059,.055,.004);
    box(tool,rubber,i*.047,-.236,0,.004,.022,.048,.001);
    for(let j=0;j<3;j++)box(tool,ash,i*.055,-.225-j*.006,.028,.009,.002,.002);
    bolt(tool,i*.06,-.211,.028,.004);
    const z=.024*i;
    disc(tool,steel,'x',-.099,-.107,z,.012,.023,0,6);
    disc(tool,iron,'x',-.112,-.107,z,.009,.011,0,16);
    pipe(tool,i===1?teal:rubber,.005,[[-.114,-.107,z],[-.141,-.11,z],[-.149,-.071,z],
      [-.125,-.037,z],[-.075,-.027,z]],18);
  }
  for(let j=0;j<14;j++){
    const a=(j+.5)*TAU/14;
    disc(tool,iron,'y',.072*Math.sin(a),-.063,.072*Math.cos(a),.0048,.003,0,8);
  }
  for(let i=0;i<4;i++){
    box(tool,iron,.024+i*.012,-.116,-.055,.006,.048,.003);
    box(tool,steel,-.027-i*.012,-.116,-.055,.006,.048,.003);
  }
  for(const dir of [-1,1]){
    box(tool,steel,.06*dir,-.226,0,.024,.033,.047,.003);
    for(const z of [-.014,.014])bolt(tool,.073*dir,-.228,z,.005,'x',dir);
  }
  // Pneumatic counterbalance pivot and rod. Both pins remain locked to
  // their respective castings as the shoulder angle changes.
  const pivot=joint(base,'J2 | pneumatic counterbalance',-.267,.684,-.167);
  box(base,ash,-.215,.667,-.085,.195,.159,.193,.026);
  J(base,iron,-.267,.684,-.167,.073,.179,.012);
  J(base,steel,-.267,.684,-.073,.052,.02,.006);
  bolt(base,-.267,.684,-.062,.019);
  for(const [m,y,r,h,b] of [[iron,.358,.07,.606,.01],[ash,.356,.074,.455,.012],
      [steel,.12,.077,.022,.004],[rubber,.595,.075,.025,.005],
      [ash,.634,.071,.061,.008],[rubber,.666,.052,.016,.003]]){
    disc(pivot,m,'y',0,y,0,r,h,b,36);
  }
  const rod=joint(pivot,'Counterbalance piston',0,.654,0);
  disc(rod,steel,'y',0,.5,0,.032,1,0,32);
  box(shoulder,iron,.615,.178,-.115,.094,.141,.108,.014);
  for(const [g,x,y,z] of [[elbow,.185,.222,-.057],[elbow,.59,.223,-.057],[roll,.464,.08,-.041]]){
    disc(g,iron,'x',x,y,z,.048,.055,.007,24);
    disc(g,steel,'x',x,y,z,.05,.019,0,12);
  }
  box(elbow,iron,.858,.161,-.047,.042,.105,.15,.012);
  box(roll,iron,.148,.127,-.046,.038,.086,.112,.01);
  // Two retaining straps secure the loom to the back of the arm.
  for(const x of [.748,1.024]){
    box(shoulder,iron,x,.195,-.128,.034,.106,.128,.012);
    box(shoulder,ash,x,.265,-.128,.033,.036,.137,.011);
    box(shoulder,iron,x,.225,-.056,.033,.094,.014,.005);
    bolt(shoulder,x,.247,-.048,.007);
  }
  // Merge rigid details only, preserving six independent articulation axes.
  for(const [g,mats] of buckets)for(const [m,list] of mats){
    const mesh=new THREE.Mesh(list.length===1?list[0]:mergeGeometries(list),m);
    mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
  }
  buckets.clear();
  const payload={A:makePart('A'),B:makePart('B')};
  for(const part of Object.values(payload)){part.position.y=-.251;tool.add(part);}

  // Reuse fixed vertex buffers. Cable control points live in different
  // joint frames, all transformed into turntable coordinates before sampling.
  const looms=[];
  function cable(m,r,anchors,steps=48,fluted=false){
    const sides=fluted?12:9,geo=new THREE.BufferGeometry();
    const attrs=['position','normal'].map(key=>{
      const a=new THREE.BufferAttribute(new Float32Array((steps+1)*sides*3),3);
      a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(key,a);return a;
    });
    const idx=[],basis=Array.from({length:sides},(_,j)=>[Math.cos(TAU*j/sides),Math.sin(TAU*j/sides)]);
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
      const a=i*sides+j,b=i*sides+(j+1)%sides;
      idx.push(a,b,a+sides,a+sides,b,b+sides);
    }
    geo.setIndex(idx);
    const mesh=new THREE.Mesh(geo,m);base.add(mesh);
    mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
    const path=new THREE.CatmullRomCurve3(anchors.map(()=>new V()));
    const pts=Array.from({length:steps+1},()=>new V());
    const tangent=new V(),normal=new V(),binormal=new V();
    looms.push(()=>{
      anchors.forEach(([frame,x,y,z],i)=>{
        const p=path.points[i].set(x,y,z);
        for(let g=frame;g!==base;g=g.parent)p.applyQuaternion(g.quaternion).add(g.position);
      });
      for(let i=0;i<=steps;i++)path.getPoint(i/steps,pts[i]);
      normal.set(0,0,1);
      for(let i=0;i<=steps;i++){
        tangent.subVectors(pts[Math.min(steps,i+1)],pts[Math.max(0,i-1)]).normalize();
        binormal.crossVectors(tangent,normal).normalize();
        normal.crossVectors(binormal,tangent);
        const radius=fluted&&i%2===0?r*.88:r;
        for(let j=0;j<sides;j++){
          const [u,v]=basis[j],k=i*sides+j;
          const x=u*normal.x+v*binormal.x,y=u*normal.y+v*binormal.y,z=u*normal.z+v*binormal.z;
          attrs[0].setXYZ(k,pts[i].x+x*radius,pts[i].y+y*radius,pts[i].z+z*radius);
          attrs[1].setXYZ(k,x,y,z);
        }
      }
      attrs[0].needsUpdate=attrs[1].needsUpdate=true;
    });
  }
  const S=shoulder,E=elbow,R=roll;
  const dress=d=>[[S,.594,.208,-.115+d],[S,.725,.23,-.125+d],[S,1.03,.242,-.13+d],
    [S,1.32,.293,-.126+d],[S,1.565,.308,-.06+d],[E,-.28,.255,-.153+d],
    [E,-.126,.302,-.082+d],[E,.067,.245,-.057+d],[E,.182,.222,-.057+d]];
  cable(rubber,.034,dress(0),176,true);
  cable(teal,.009,dress(.041),52);
  cable(rubber,.014,dress(-.044),52);
  const conduit=d=>[[E,.596,.224,-.057+d],[E,.707,.219,-.049+d],[E,.858,.185,-.047+d],
    [E,1.035,.179,-.042+d],[R,.148,.147,-.046+d],[R,.316,.134,-.042+d],
    [R,.389,.121,-.041+d],[R,.467,.081,-.041+d]];
  cable(rubber,.023,conduit(0),110,true);cable(teal,.008,conduit(.03),42);
  cable(rubber,.011,conduit(-.032),42);
  const pin=new V(),up=new V(0,1,0);

  // Time, planar wrist destination, yaw, axial roll, tool inclination, tool spin.
  // Quintic moves avoid discontinuities in velocity and acceleration at stops.
  const waypoints=[
    [0,1.35,1.50,0,-.05,.018,-.07],
    [4.1,1.49,1.73,-.135,.135,.155,.42],
    [7.3,1.24,1.57,-.207,.022,-.062,.61],
    [9.1,1.24,1.40,-.207,0,0,.61],
    [12.3,1.30,1.69,.023,-.094,.042,-.08],
    [16.7,1.518,1.53,.163,-.094,.127,-.55],
    [20,1.35,1.50,0,-.05,.018,-.07],
    [23.8,1.164,1.826,-.19,.167,-.16,.49],
    [26.8,1.162,1.382,-.216,0,0,.67],
    [30.7,1.51,1.706,.134,-.132,.142,-.35],
    [34,1.35,1.50,0,-.05,.018,-.07]
  ];
  function update(t,s){
    payload.A.visible=s?.rev==='A';payload.B.visible=!payload.A.visible;
    const u=((t%34)+34)%34;
    let i=1;while(i<waypoints.length-1&&waypoints[i][0]<u)i++;
    const a=waypoints[i-1],b=waypoints[i],f=(u-a[0])/(b[0]-a[0]),w=f*f*f*(10+f*(6*f-15));
    // A caller can steer the wrist: [reach, height, yaw, axial roll, tilt, spin].
    const value=j=>s?.pose?s.pose[j-1]:a[j]+(b[j]-a[j])*w;
    const x=value(1),y=value(2)-H;
    const beta=-Math.acos(THREE.MathUtils.clamp((x*x+y*y-A*A-B*B)/(2*A*B),-1,1));
    const alpha=Math.atan2(y,x)-Math.atan2(B*Math.sin(beta),A+B*Math.cos(beta));
    base.rotation.y=value(3);
    shoulder.rotation.z=alpha;elbow.rotation.z=beta;
    roll.rotation.x=value(4);wrist.rotation.z=value(5)-alpha-beta;
    tool.rotation.y=value(6);
    pin.set(.903,.235,-.032).applyQuaternion(shoulder.quaternion).add(shoulder.position).sub(pivot.position);
    rod.scale.y=pin.length()-.661;pivot.quaternion.setFromUnitVectors(up,pin.normalize());
    for(const refresh of looms)refresh();
  }
  update(0);
  return {root,update,tool,focus(){return tool.localToWorld(new THREE.Vector3(0,-.173,0))}};
}
