import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Machine dimensions in mm. Each rigid subassembly is batched independently.
export function buildMill(makePart) {
  const pi=Math.PI, tau=2*pi, V=THREE.Vector3, Y=new V(0,1,0);
  const root=new THREE.Group();
  root.name='FORGE | Five-axis machining center';
  function group(parent,x=0,y=0,z=0,name=''){
    const node=new THREE.Group(); node.name=name; node.position.set(x,y,z);parent.add(node);return node;
  }
  const casework=group(root);casework.scale.setScalar(.001);
  const mat=(color,metalness=.4,roughness=.34,opts={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...opts});
  const ceramic=mat(0xeff2f3,.25,.33), satin=mat(0xb7c1ca,.61,.36), silver=mat(0xe1e7ed,.84,.23),
    gun=mat(0x55626e,.71,.32), steel=mat(0x909da9,.86,.21), charcoal=mat(0x252f38,.45,.4), rubber=mat(0x10151a,.07,.54),
    black=mat(0x06090d,.14,.58), bronze=mat(0xf2c78c,.79,.26),orange=mat(0xff741b,.21,.34), yellow=mat(0xffc530,.2,.4),red=mat(0xc52222,.18,.28),
    blue=mat(0x0b5e88,.25,.31), teal=mat(0x00cbb3,.36,.27), smoked=mat(0x102635,.51,.125),
    aqua=mat(0x00cbb3,.1,.22,{emissive:0x00cbb3,emissiveIntensity:1.6}), lamp=mat(0xe5f8ff,.12,.28,{emissive:0xe1f6ff,emissiveIntensity:2.2});
  const batches=new Map();
  function add(parent,m,g,x,y,z,rot){
    if(rot) {
      if(rot.isQuaternion)g.applyQuaternion(rot);
      else g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    }
    g.translate(x,y,z);
    if(!batches.has(parent))batches.set(parent,new Map());
    const parts=batches.get(parent);
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m).push(g.index?g.toNonIndexed():g);
  }
  const box=(p,m,x,y,z,w,h,d,b=0,rot)=>add(p,m,b?new RoundedBoxGeometry(w,h,d,1,b):new THREE.BoxGeometry(w,h,d),x,y,z,rot);
  const cyl=(p,m,x,y,z,r,h,n=24,axis='y',r2=r)=>add(p,m,new THREE.CylinderGeometry(r2,r,h,n),x,y,z,axis==='x'?[0,0,-pi/2]:axis==='z'?[pi/2,0,0]:undefined);
  const ring=(p,m,x,y,z,r,w,axis='y',s=48)=>add(p,m,new THREE.TorusGeometry(r,w,6,s),x,y,z,axis==='x'?[0,pi/2,0]:axis==='z'?undefined:[-pi/2,0,0]);
  function rod(p,m,a,b,r,n=12,r2=r){
    const d=new V().subVectors(b,a), mid=new V().lerpVectors(a,b,.5);
    add(p,m,new THREE.CylinderGeometry(r2,r,d.length(),n),mid.x,mid.y,mid.z,new THREE.Quaternion().setFromUnitVectors(Y,d.normalize()));
  }
  function tube(p,m,r,points,steps=26,sides=8){
    const path=new THREE.CatmullRomCurve3(points.map(a=>new V(...a)));
    add(p,m,new THREE.TubeGeometry(path,steps,r,sides),0,0,0);return path;
  }
  function screw(p,x,y,z,r=5,axis='z'){
    const f=axis==='z';
    cyl(p,steel,x,y,z,r,r*.38,12,axis);
    cyl(p,black,x,y+(f?0:r*.204),z+(f?r*.204:0),r*.52,r*.04,6,axis);
  }
  function decal(p,x,y,z,w,h,paint,ry=0,res=768){
    if(typeof document==='undefined')return;
    const c=document.createElement('canvas');c.width=res;c.height=Math.round(res*h/w);
    const ctx=c.getContext('2d');if(!ctx)return;
    ctx.scale(c.width/w,c.height/h);
    const rect=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,a,b)};
    const tx=(text,x,y,size,col='#f5fbff',font='bold',family='Arial')=>{
      ctx.fillStyle=col;ctx.font=font+' '+size+'px '+family;ctx.fillText(text,x,y);
    };
    paint(tx,rect,ctx);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
    add(p,m,new THREE.PlaneGeometry(w,h),x,y,z,[0,ry,0]);
  }
  const M=casework, sides=[-1,1];
  // Cast-bed plinth, feet, chip trough, front slide rails.
  for(const x of [-1520,-680,680,1520])for(const z of [-950,870]){
    cyl(M,rubber,x,38,z,105,68);cyl(M,gun,x,78,z,84,38);cyl(M,steel,x,118,z,46,60,6);
  }
  box(M,charcoal,0,263,-70,3510,334,2170,37);
  box(M,rubber,0,455,-75,3580,128,2210,18);
  box(M,ceramic,0,357,1042,3600,369,143,25);
  box(M,gun,0,554,1042,3600,27,144,6);
  box(M,silver,0,573,1074,3460,14,33,3);
  box(M,charcoal,0,351,1116,1170,219,12,5);
  for(let i=-12;i<=12;i++)box(M,rubber,41*i,351,1124,17,144,6,2,[0,0,-.23]);
  for(const s of sides){
    box(M,gun,s*1470,350,1116,5,318,4);
    for(const y of [218,484])for(const x of [660,1410,1727])screw(M,s*x,y,1116,9);
    box(M,satin,750*s,524,50,780,34,1760,6,[0,0,s*.21]);
    for(let i=-12;i<=12;i++)box(M,gun,s*254,525,53+i*68,470,16,42);
  }
  // Cabinet, roof, wraparound service panels and smoked side windows.
  box(M,charcoal,0,1500,-1120,3580,2300,268,38);
  box(M,satin,0,1560,-959,2380,2020,63,15);
  box(M,charcoal,0,2520,-80,3620,238,2180,33);
  box(M,ceramic,0,2646,-92,3610,102,2187,24);
  box(M,charcoal,0,2493,1017,3650,369,178,25);
  box(M,ceramic,0,2550,1055,3644,246,150,25);
  box(M,aqua,0,2390,1109,3478,9,6);
  box(M,lamp,0,2310,930,2110,17,32,6);
  decal(M,-1244,2552,1131,870,157,(tx,r)=>{
    for(let k=0;k<3;k++)r(8,14+k*42,131-k*29,30,'#00a68f');
    tx('F O R G E',179,129,136,'#1b2c37','900');
  });
  decal(M,1250,2546,1131,879,146,(tx,r)=>{
    tx('VMC',22,122,123,'#687783','600');tx('550',340,122,123,'#192934','900');
    r(617,16,7,110,'#00ac97');tx('5 AXIS',668,94,56,'#344855','bold','monospace');
  });
  for(const s of sides){
    box(M,charcoal,s*1491,1418,-58,678,2238,2060,34);
    box(M,ceramic,s*1490,1437,908,675,1802,234,27);
    box(M,satin,s*1122,1480,-72,93,1820,1935,14);
    box(M,ceramic,s*1810,1421,-667,84,2335,1130,18);
    box(M,ceramic,s*1810,1441,440,84,2300,1060,18);
    box(M,charcoal,s*1850,1630,438,15,1240,794,7);
    box(M,smoked,s*1859,1630,438,7,1156,716);
    for(let i=0;i<14;i++)box(M,gun,1854*s,620+i*31,-664,8,13,792);
    for(const z of [-618,646]){
      box(M,charcoal,s*1069,1710,z,36,1008,102,12);
      box(M,lamp,s*1047,1710,z,17,969,52,8);
    }
    // Retracted doors leave a clear camera cutaway.
    box(M,charcoal,s*1283,1443,1093,901,1744,95,32);
    box(M,ceramic,s*1283,1443,1121,892,1730,54,24);
    box(M,rubber,s*1296,1566,1150,685,1283,26,12);
    box(M,gun,s*1296,1566,1161,650,1245,15,7);
    box(M,smoked,s*1296,1566,1170,624,1218,14,6);
    box(M,steel,s*895,1486,1168,47,603,44,14);
    for(const y of [1220,1752])cyl(M,gun,s*895,y,1203,26,98,16,'z');
    cyl(M,rubber,s*895,1486,1250,24,555);
    for(const y of [1202,1770])cyl(M,silver,s*895,y,1250,26,19);
    for(const y of [621,2262])for(const x of [886,1696])screw(M,s*x,y,1149,7);
    for(let i=0;i<2;i++)box(M,gun,s*(737+66*i),1467,-849,45,1846,104,8);
  }
  decal(M,-1301,768,1150,604,126,(t,r)=>{
    r(0,0,604,126,'#25323b');r(7,7,123,112,'#ff8027');t('!',51,104,102,'#131b20','900');
    t('AUTOMATIC CYCLE',154,56,42);t('KEEP DOORS CLOSED',154,99,29,'#d2e4ed','normal','monospace');
  });
  // Transparent front guard. The cinematic camera dissolves the pane on approach.
  const acrylic=mat(0x7cbdc6,.22,.09,{transparent:true,opacity:.115,depthWrite:false});
  box(M,acrylic,0,1439,1040,1670,1721,12);
  for(const s of sides){
    box(M,rubber,s*823,1439,1044,20,1720,23);
    box(M,satin,s*806,1439,1040,14,1720,22);
  }
  box(M,gun,0,599,1040,1654,49,24,6);
  box(M,gun,0,2286,1040,1654,41,24,6);
  // Pendant, E-stop, jog handwheel, row keys, axis display, tower light.
  box(M,gun,1510,2070,1114,200,248,276,32);
  box(M,charcoal,1451,1555,1209,683,1160,204,40);
  box(M,rubber,1451,1570,1303,644,1096,43,17);
  box(M,smoked,1451,1818,1323,578,470,14,6);
  decal(M,1451,1820,1332,554,436,(t,r,c)=>{
    r(0,0,554,436,'#0c1720');r(0,0,554,47,'#223640');r(14,12,22,22,'#00ddbb');
    t('AUTO    G54     OP 10',52,32,22,'#e1f0fa','bold','monospace');t('RUN',480,32,22,'#14f5c8');
    for(let i=0;i<5;i++){
      const y=104+i*49;
      t('XYZAC'[i],24,y,31,'#41dbc6');t(['+034.000','−020.000','−004.000',' 000.000',' 000.000'][i],65,y,28,'#ecf7ff','bold','monospace');
    }
    r(246,63,2,245,'#415566');
    for(let i=0;i<9;i++)r(278,68+i*29,245,1,'#203441');
    for(let i=0;i<9;i++)r(278+i*30,69,1,234,'#203441');
    c.strokeStyle='#66e4cc';c.lineWidth=3;c.strokeRect(303,119,193,132);
    for(const [x,y,h] of [[399,185,27],[323,140,9],[475,140,9],[323,231,9],[475,231,9]]){
      c.beginPath();c.arc(x,y,h,0,tau);c.stroke();
    }
    r(16,329,522,2,'#344e5e');t('F   860   mm/min',21,373,24);t('S  12000  rpm',296,373,24);
    r(17,397,519,14,'#2d4454');r(17,397,376,14,'#00cbb3');
  });
  for(let i=0;i<10;i++)box(M,gun,1200+i*56,1540,1330,42,28,15,4);
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){
    box(M,i===6?steel:charcoal,1194+i*52,1476-j*51,1330,44,41,20,5);
    box(M,satin,1194+i*52,1476-j*51,1341,13,4,1);
  }
  cyl(M,gun,1636,1375,1338,91,32,32,'z');cyl(M,rubber,1636,1375,1357,72,24,32,'z');
  for(let j=0;j<18;j++)cyl(M,steel,1636+81*Math.cos(j*tau/18),1375+81*Math.sin(j*tau/18),1356,3,3,6,'z');
  cyl(M,silver,1676,1350,1368,12,13,16,'z');
  for(let i=0;i<4;i++){
    cyl(M,steel,1206+i*91,1117,1333,33,16,24,'z');cyl(M,[aqua,red,satin,teal][i],1206+i*91,1117,1347,24,22,24,'z');
  }
  cyl(M,yellow,1641,1133,1332,82,12,40,'z');cyl(M,red,1641,1133,1354,53,38,32,'z',59);
  cyl(M,gun,1530,2762,705,23,151);cyl(M,rubber,1530,2843,705,48,38);
  for(let i=0;i<3;i++)cyl(M,[aqua,orange,red][i],1530,2891+i*68,705,47,63);
  cyl(M,charcoal,1530,3072,705,48,22);
  // Telescopic covers and rolling cable carrier.
  box(M,gun,0,1489,-865,1460,1725,98,16);
  for(let i=0;i<26;i++)box(M,i%2?gun:steel,0,690+i*63,-800,1440,61,78,4,[-.28,0,0]);
  for(const s of sides){
    box(M,rubber,640*s,1495,-730,103,1704,133,8);
    box(M,silver,640*s,1495,-660,52,1700,14,4);
    for(let j=0;j<12;j++)screw(M,s*640,728+j*132,-651,7);
    for(let i=0;i<9;i++)box(M,satin,s*(895+i*14),1338,-211+i*113,54,799,109,5);
  }
  for(let i=0;i<39;i++){
    const a=Math.max(0,Math.min(pi,(i-13)*pi/12));
    const x=394, y=2012-161*Math.cos(a), z=68+Math.sin(a)*161-Math.abs(i-Math.max(13,Math.min(25,i)))*48;
    box(M,charcoal,x,y,z,43,70,47,5,[-a,0,0]); // back and return runs
    cyl(M,steel,x+24,y,z,9,6,10,'x');
  }
  for(const s of sides) tube(M,rubber,18,[[s*133,2270,217],[s*329,2304,90],[s*414,2150,-314],[s*479,1896,-578]]);
  // Cradle with paired torque motors and A- and C-axis bearings.
  const cradle=group(M,0,924,180,'A | trunnion');
  const table=group(cradle,0,0,0,'C | rotary platter');
  for(const s of sides){
    box(M,gun,794*s,734,180,320,432,621,46);
    cyl(M,charcoal,s*813,924,180,297,332,48,'x');
    cyl(M,satin,s*673,924,180,264,124,48,'x');
    cyl(M,gun,s*611,924,180,217,74,48,'x');
    cyl(cradle,steel,s*524,0,0,154,176,48,'x');
    box(cradle,gun,463*s,-72,0,148,324,503,35);
    box(cradle,satin,463*s,-54,254,115,222,18,8);
    for(const y of [-119,10])screw(cradle,s*463,y,264,14);
  }
  box(cradle,gun,0,-142,0,964,192,596,55);
  cyl(cradle,charcoal,0,-61,0,374,140,64);
  cyl(cradle,gun,0,22,0,372,62,64);
  cyl(cradle,rubber,0,63,0,348,36,64);
  cyl(table,steel,0,92,0,336,44,96);
  cyl(table,gun,0,118,0,332,8,96);
  cyl(table,satin,0,125,0,329,9,96);
  for(let k=0;k<6;k++){
    const a=k*pi/6;
    box(table,charcoal,0,130,0,651,1.6,14,0,[0,a,0]);
    box(table,black,0,131,0,650,.8,7,0,[0,a,0]);
  }
  for(let j=0;j<24;j++){
    const a=(j+.5)*tau/24;
    screw(table,300*Math.cos(a),130,300*Math.sin(a),8,'y');
  }
  for(const r of [146,227,312])ring(table,gun,0,129,0,r,1.3,'y',96);
  // Zero-point pallet with dovetail fixture and relieved jaws.
  cyl(table,charcoal,0,144,0,143,26,64);cyl(table,steel,0,167,0,137,26,64);
  box(table,gun,0,194,0,233,31,158,5);
  box(table,steel,0,216,0,228,16,145,4);
  box(table,charcoal,0,239,0,220,32,136,5);
  box(table,steel,0,258,0,213,10,127,2);
  box(table,gun,0,272,0,71,18,50,2);
  box(table,black,0,282,0,67,7,50,1);
  for(const s of sides){
    box(table,silver,0,284,s*16,68,4,6,.45);
    box(table,gun,72*s,269,0,53.5,17,92,2);
    box(table,steel,60*s,280,0,29.7,9,78,1.2);
    for(const q of sides){
      box(table,satin,57*s,287,20*q,24,14,18,1);
      box(table,steel,48*s,289,20*q,6,11,17,.45);
      for(let k=0;k<5;k++)box(table,gun,s*47,290.6,k*3-6+q*20,3,7.9,.35);
      screw(table,s*61,294,q*20,4,'y');screw(table,s*88,278,q*32,5.5,'y');
      screw(table,s*99,218,q*62,6,'y');
    }
    screw(table,s*88,239,69,6);
  }
  decal(table,0,239,68.5,105,20,(tx,r)=>{
    r(0,0,105,20,'#131c24');r(2,2,4,16,'#00cbb3');tx('Q1    /    OP 10',10,13.8,9.3,'#dae8f3','bold','monospace');
  },0,512);
  const holder=group(table,0,286,0,'Q1 | loaded');
  holder.scale.setScalar(1000);
  const parts={};
  for(const rev of ['A','B']){parts[rev]=makePart(rev);holder.add(parts[rev]);}
  // Slot occupancy is evaluated from the swept cutter on every seek.
  // Individual sections can be split as the tool comes around the U turn.
  const blank=group(table,0,286,0,'Uncut stock');
  const sections=96;
  const lands=new THREE.InstancedMesh(new THREE.BoxGeometry(1,27.98,10/sections),satin,sections*3);
  lands.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lands.frustumCulled=false;
  blank.add(lands);
  const transform=new THREE.Matrix4();
  function slotStock(v,u,enter,leave){
    let count=0;
    function slice(a,b,z){
      if(b-a<.001)return;
      transform.makeScale(b-a,1,1).setPosition((a+b)/2,14,z);
      lands.setMatrixAt(count++,transform);
    }
    for(let j=0;j<sections;j++){
      const z=(j+.5)*10/sections;
      const bound=Math.min(8,6+Math.sqrt(Math.max(0,4-Math.max(0,2-z)**2)));
      const radius=d=>Math.sqrt(Math.max(0,16-d*d));
      const left=radius(Math.max(0,(enter===1?4:v)-z));
      const right=leave>0?radius(Math.max(0,z-v)):0;
      const turn=enter===1?radius(Math.abs(z-4)):0;
      if(left<.0001){slice(-bound,bound,z);continue;}
      const edge=4+left;
      // Blend the small corner remnants into the finish radii in the part model.
      const finish=1-ease(leave,.58,.95);
      slice(-bound,-bound+(bound-edge)*finish,z);
      let front=-4+left;
      if(turn>0)front=Math.max(front,u+turn);
      if(right>0){
        slice(front,4-right,z);
        slice(bound-(bound-4-right)*finish,bound,z);
      }else slice(front,bound,z);
    }
    lands.count=count;lands.instanceMatrix.needsUpdate=true;
  }
  // Removable 1.8 mm radial allowance in the pilot bore. A full-depth
  // finishing revolution follows the helical descent.
  const boreSections=96, boreVertices=[], boreIndices=[];
  for(let i=0;i<=boreSections;i++){
    const a=tau*i/boreSections;
    for(const [r,h] of [[10.2,0],[10.2,27.99],[12.3,27.99]]){
      boreVertices.push(Math.cos(a)*r,h,Math.sin(a)*r);
    }
    if(i>0){
      const j=i*3-3;
      boreIndices.push(j,j+3,j+1,j+1,j+3,j+4,j+1,j+4,j+2,j+2,j+4,j+5);
    }
  }
  const boreGeo=new THREE.BufferGeometry();
  const borePos=new THREE.Float32BufferAttribute(boreVertices,3);
  borePos.setUsage(THREE.DynamicDrawUsage);
  boreGeo.setAttribute('position',borePos);boreGeo.setIndex(boreIndices);
  const boreStock=new THREE.Mesh(boreGeo,satin);
  table.add(boreStock);boreStock.position.y=286;
  function boreCut(turns){
    boreStock.visible=turns<4;
    if(!boreStock.visible)return;
    for(let i=0;i<=boreSections;i++){
      const a=i/boreSections;
      const cut=Math.max(0,Math.floor(turns-a)+a);
      const y=27.99*(1-clamp(cut/3));
      borePos.setY(i*3+1,y);borePos.setY(i*3+2,y);
    }
    borePos.needsUpdate=true;boreGeo.computeVertexNormals();
  }

  // Soft contact shadows for the two broad bearing surfaces and the machine feet.
  const alpha=new Uint8Array(128*128*4);
  for(let k=0;k<128*128;k++){
    const x=(k%128-63.5)/64, y=(Math.floor(k/128)-63.5)/64;
    alpha[k*4+3]=Math.round(180*Math.max(0,1-(x*x+y*y))**2);
  }
  const mask=new THREE.DataTexture(alpha,128,128);
  mask.needsUpdate=true;mask.magFilter=THREE.LinearFilter;
  const contact=new THREE.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false});
  const shade=(o,x,y,z,w,d)=>add(o,contact,new THREE.PlaneGeometry(w,d),x,y,z,[-pi/2,0,0]);
  for(const x of [-1520,-680,680,1520])for(const z of [-950,870])shade(M,x,1,z,542,514);
  shade(table,0,131.65,0,527,527);
  shade(table,0,263.05,0,165,126);
  // Linear carriage, ram, motor casting and spindle nose. Tool tip is local zero.
  const cross=group(M,0,0,0,'Cross rail');
  box(cross,gun,0,533,-638,1412,469,172,18);
  box(cross,charcoal,0,533,-537,1300,367,43,15);
  for(const s of sides){
    box(cross,satin,0,533+s*134,-504,1270,34,29,5);
    box(cross,steel,s*642,533,-718,135,510,113,11);
    for(let k=0;k<3;k++)screw(cross,s*615,530+k*73-73,-512,10);
    for(let k=0;k<7;k++)screw(cross,s*(321+k*44),533+134*s,-488,4);
    tube(cross,rubber,12,[[s*563,540,-511],[s*530,412,-410],[s*432,400,-357],[s*310,469,-399]],18,8);
  }
  cyl(cross,steel,0,534,-505,21,1154,24,'x');
  for(let i=0;i<26;i++){
    for(const s of sides)cyl(cross,gun,s*(318+i*10),534,-505,21.7,3,16,'x');
  }
  const ram=group(M,0,1238,180,'X / Y / Z | spindle slide');
  box(ram,gun,0,527,-588,638,412,598,34);
  box(ram,charcoal,0,614,-290,497,572,449,30);
  box(ram,steel,0,622,-72,337,583,184,22);
  box(ram,charcoal,0,587,0,420,614,405,30);
  box(ram,ceramic,0,575,32,426,562,395,28);
  box(ram,gun,0,535,228,332,393,18,9);
  box(ram,charcoal,0,535,238,314,375,17,8);
  for(const s of sides)for(const y of [369,700])screw(ram,s*133,y,247,6);
  box(ram,aqua,0,387,248,185,5,4);
  decal(ram,0,546,247,259,207,(t,r)=>{
    t('FORGE',10,72,66,'#f1fbff','900');
    r(12,101,228,2,'#657483');
    t('HSK–A63',11,146,34,'#aae6e8','bold','monospace');
    t('12 000  RPM',11,182,23,'#dce8ee','normal','monospace');
  });
  cyl(ram,gun,0,282,0,169,56,48);cyl(ram,satin,0,245,0,148,25,48);
  cyl(ram,steel,0,221,0,127,28,48,'y',138);
  cyl(ram,charcoal,0,195,0,109,26,48,'y',128);
  cyl(ram,silver,0,167,0,89,32,48,'y',92);
  cyl(ram,gun,0,155,0,98,11,48);
  cyl(ram,charcoal,0,148,0,75,7,48);
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    cyl(ram,gun,114*Math.sin(a),205,114*Math.cos(a),7,9,12);
    cyl(ram,black,114*Math.sin(a),199.9,114*Math.cos(a),4,1.7,6);
  }
  // Segmented adjustable coolant lines and brass couplings.
  for(const s of sides){
    const flow=tube(ram,blue,6.2,[[s*134,238,-24],[s*144,177,-29],[s*127,114,-35],[s*79,63,-25],[s*55,48,-16]],28);
    cyl(ram,bronze,s*134,237,-24,14,29,6);
    for(let i=0;i<18;i++){
      const a=flow.getPointAt(i/18),b=flow.getPointAt((i+1)/18),c=a.clone().lerp(b,.57);
      rod(ram,blue,a,c,8.2,10,10.2);rod(ram,blue,c,b,10.2,10,6.7);
    }
    rod(ram,orange,new V(s*57,49,-17),new V(s*42,39,-12),9,16,4.5);
    rod(ram,bronze,new V(s*42,39,-12),new V(s*39,37,-11),4.5,16,3.5);
  }
  const spindle=group(ram,0,0,0,'HSK tool holder');
  for(const [m,a,b,r,R] of [
    [silver,124,145,55,64],[gun,116,124,54,55],[steel,112,116,54,54],
    [charcoal,102,112,31,33],[silver,97,102,31.5,31.5],[steel,94,97,28,31.5],
    [gun,91,94,28,28],[silver,88,91,31.5,28],[silver,80,88,31.5,31.5],
    [gun,75,80,22,27],[steel,60,75,14,22],[gun,52,60,14,14],
    [charcoal,42,52,13,15],[gun,39,42,10,13],[silver,37,39,8,10],[gun,36,37,6,8],
    [silver,25,36,4,4],[steel,.3,25,2.72,2.72]
  ])cyl(spindle,m,0,(a+b)/2,0,r,b-a,48,'y',R);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    box(spindle,black,13.9*Math.sin(a),48,13.9*Math.cos(a),2.8,7,.8,0,[.18,a,0]);
    box(spindle,gun,31*Math.sin(a),85,31*Math.cos(a),7,5,1.5,0,[0,a,0]);
  }
  // Ground, helical, three-flute end mill.
  for(let n=0;n<3;n++){
    const coords=[],uv=[],indices=[];
    for(let j=0;j<=50;j++){
      const y=j*.5,a=y*.153+n*tau/3;
      for(const [dr,d] of [[2.55,-.52],[4,0],[3.95,.18],[2.5,.87]]){
        coords.push(dr*Math.cos(a+d),y,dr*Math.sin(a+d));uv.push(0,0);
      }
      if(j)for(let k=0;k<3;k++){
        const i=(j-1)*4+k;indices.push(i,i+4,i+1,i+1,i+4,i+5);
      }
    }
    const flute=new THREE.BufferGeometry();
    flute.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    flute.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    flute.setIndex(indices);flute.computeVertexNormals();
    add(spindle,silver,flute,0,0,0);
    const a=n*tau/3;box(spindle,silver,1.95*Math.cos(a),.25,1.95*Math.sin(a),4,.5,1,0,[0,-a,0]);
  }
  // Ballistic coolant droplets and curls of bright cut stock.
  const water=mat(0xc0edff,.15,.14,{transparent:true,opacity:.47,depthWrite:false});
  const mist=mat(0xd0f8ff,.22,.19,{transparent:true,opacity:.68,depthWrite:false});
  const jet=group(M,0,1238,180,'Coolant');
  const streams=[];
  for(const s of sides){
    const stream=new THREE.Mesh(new THREE.CylinderGeometry(.85,1.38,1,8),water);
    jet.add(stream);streams.push(stream);
  }
  const chipGeo=new THREE.TorusGeometry(1,.3,3,6,4.4);
  const chips=new THREE.InstancedMesh(chipGeo,silver,76);
  const spray=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),mist,130);
  for(const inst of [chips,spray]){inst.frustumCulled=false;inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);jet.add(inst);}
  let seed=211234;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const rand=Array.from({length:206},()=>[random(),random(),random(),random(),random()]);
  const dummy=new THREE.Object3D(),target=new V(),origin=new V(),direction=new V();
  function flowFX(t,depth){
    // Keep the jet on the cutting edge as the cutter descends.
    const angle=1.9*t;
    target.set(3*Math.cos(angle),0,3*Math.sin(angle));
    for(let n=0;n<2;n++){
      const stream=streams[n];
      origin.set(sides[n]*39,37-depth,-11);
      direction.subVectors(target,origin);
      stream.position.lerpVectors(origin,target,.5);
      stream.scale.y=direction.length();stream.quaternion.setFromUnitVectors(Y,direction.normalize());
    }
    for(let j=0;j<206;j++){
      const [a,b,c,d,e]=rand[j],f=(a+t*(4+2*e))%1;
      const fleck=j<76,instance=fleck?chips:spray;
      if(j>=144){
        const x=(j%2?39:-39)*(1-f);
        dummy.position.set(x+(d-.5)*4,(37-depth)*(1-f)+f*(1-f)*5,-11*(1-f)+(a-.5)*5);
        dummy.scale.set(.23,.28,.67);
      } else {
        const radius=3+f*(17+86*b),theta=c*tau;
        const height=(12+108*d)*f-130*f*f;
        dummy.position.set(radius*Math.cos(theta),height,radius*Math.sin(theta));
        const scale=(fleck?.38:.145)*(1+1.6*e)*(1-f*f);
        dummy.scale.set(scale,scale,scale*(fleck?1:1.78));
      }
      dummy.rotation.set(f*15+b*10,c*14-f*16,d*12+f*23);dummy.updateMatrix();
      instance.setMatrixAt(fleck?j:j-76,dummy.matrix);
    }
    spray.instanceMatrix.needsUpdate=chips.instanceMatrix.needsUpdate=true;
  }
  // One draw per material on each rigid body.
  for(const [body,sets] of batches){
    for(const [material,geometries] of sets){
      const geometry=mergeGeometries(geometries);
      geometry.computeBoundingSphere();
      const mesh=new THREE.Mesh(geometry,material);
      mesh.receiveShadow=!material.transparent; mesh.castShadow=!material.transparent && material!==lamp && material!==aqua;
      body.add(mesh);
      for(const g of geometries)g.dispose();
    }
  }
  batches.clear();
  const clamp=x=>Math.min(1,Math.max(x,0));
  const linear=(p,a,b)=>clamp((p-a)/(b-a));
  const ease=(p,a,b)=>{const x=linear(p,a,b);return x*x*(3-2*x)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function update(t,s={}){
    const rev=s.rev==='B'?'B':'A', B=rev==='B';
    const active=s.chapter==='mill';
    const p=active?clamp(s.phase||0):.995;
    parts.A.visible=!B;parts.B.visible=B;
    acrylic.opacity=active?.115*(1-ease(p,.085,.214)):.115;
    const index=1-ease(p,.022,.22);
    cradle.rotation.x=.34*index;table.rotation.y=-1.36*index;
    // Helical interpolation of the 24 mm bore, then a U-shaped side milling pass.
    const turns=4*linear(p,.34,.515), orbital=tau*turns;
    if(boreStock.visible||turns<4)boreCut(turns);
    let x=8*Math.cos(orbital), z=8*Math.sin(orbital);
    let lift=208*(1-ease(p,.215,.31))+7*(1-ease(p,.306,.34))-28*clamp(turns/3)+40*ease(p,.515,.55);
    const enter=linear(p,.614,.700),across=linear(p,.700,.763),leave=linear(p,.763,.837);
    const u=-4+8*across,v=15-11*enter+11*leave;
    const q=ease(p,.55,.588);
    x=mix(x,B?u:-35-v,q);z=mix(z,B?20+v:u,q);
    if(p>=.589)lift=12-40*ease(p,.589,.614)+238*ease(p,.843,.949);
    if(p>.94){x*=1-ease(p,.94,1);z*=1-ease(p,.94,1);}
    ram.position.set(x,1238+lift,180+z);
    cross.position.y=ram.position.y;
    spindle.rotation.y=-(active?t*36.7:0);
    blank.position.set(B?0:-35,286,B?20:0);
    blank.rotation.y=B?0:-pi/2;
    if(p<.837)slotStock(v,u,enter,leave);
    else lands.count=0;
    jet.visible=active&&((p>=.34&&p<.518)||(p>=.624&&p<.832));
    if(jet.visible){jet.position.set(x,1238,180+z);flowFX(t,-lift);}
  }
  update(0,{rev:'A'});
  return {root,update,focus:[0,1.224,.18]};
}
