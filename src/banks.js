// Repeatable machining bays. Static geometry is shared between identical bays.
// Model in mm, exposing the station origin in world metres.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=T.Vector3, pi=Math.PI, tau=2*pi, sides=[-1,1];
const silver=0xd1dce3, zinc=0x8c9da8, titanium=0x607583, iron=0x364853, grey=0x293b46,
  dark=0x15252e, black=0x091219, mint=0x09c8b0, aqua=0x01f3d4, white=0xe9efef, ivory=0xb6c6cc,
  copper=0xdd9850, orange=0xff812e, red=0xd74634, yellow=0xffb323, ice=0xe1f6ff;
const shellCache=new Map();
const basic=opts=>new T.MeshBasicMaterial(opts),standard=opts=>new T.MeshStandardMaterial(opts);
const finish={
  paint:standard({vertexColors:true,metalness:.32,roughness:.35}),
  alloy:standard({vertexColors:true,metalness:.76,roughness:.305}),
  lamp:basic({vertexColors:true,color:new T.Color(2.9,2.9,2.9)}),
  pane:standard({vertexColors:true,metalness:.26,roughness:.12,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
};
const newGroup=(parent,name,x=0,y=0,z=0)=>{
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
};
function mesh(parent,geometry,material){
  const o=new T.Mesh(geometry,material);parent.add(o);return o;
}
function batch(parent,material=finish.paint){
  const geos=[];
  function add(g,c,x,y,z,rotation){
    if(g.index)g=g.toNonIndexed();
    if(rotation){
      if(rotation.isQuaternion)g.applyQuaternion(rotation);
      else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)));
    }
    g.translate(x,y,z);
    const count=g.attributes.position.count,colors=new Float32Array(count*3),color=new T.Color(c);
    for(let i=0;i<count;i++)color.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));geos.push(g);
  }
  function b(c,x,y,z,w,h,d,bevel=0,rotation){
    add(bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d),c,x,y,z,rotation);
  }
  function cy(c,x,y,z,r,h,n=12,axis='y',rTop=r){
    add(new T.CylinderGeometry(rTop,r,h,n),c,x,y,z,axis==='x'?[0,0,-pi/2]:axis==='z'?[pi/2,0,0]:null);
  }
  function tube(c,r,points,steps=12){
    const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
    add(new T.TubeGeometry(path,steps,r,6),c,0,0,0);
    return path;
  }
  function end(){
    const g=mergeGeometries(geos);g.computeBoundingSphere();geos.length=0;
    const o=mesh(parent,g,material);o.receiveShadow=!!material.isMeshStandardMaterial&&!material.transparent;
    return o;
  }
  return {b,cy,tube,add,end};
}

// One texture atlas per machine type for screen graphics and silk-screened panels.
function graphics(laser,station,roof){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d');if(!c)return;
  function text(s,x,y,size,col='#f1f8ff',family='Arial',weight=700){
    c.font=weight+' '+size+'px '+family;c.fillStyle=col;c.fillText(s,x,y);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  const accent='#0abab1',light='#e3f2fa',dim='#90abb9',dk='#14252f';
  const main=laser?light:dk,secondary=laser?dim:'#4e6674';
  for(let i=0;i<3;i++)rect(10,26+i*62,193-i*40,43,accent);
  text('F O R G E',244,183,186,main,'Arial',900);
  text(laser?'FL 3015':'MC 550',1250,139,138,main,'Arial',900);
  text(laser?'FIBER  /  SHEET':'5 AXIS  /  CNC',1257,212,57,secondary,'monospace');
  rect(0,256,742,511,'#0c1b26');rect(0,256,742,72,'#1d3c49');
  text('AUTO',20,304,34,'#5dffe7','monospace');
  text(laser?'NEST  /  L-04':'G54  /  OP 10',420,304,32,light,'monospace');
  for(let i=0;i<12;i++){
    rect(315+i*34,342,1,299,'#2d4858');
    rect(315,342+26*i,376,1,'#2d4858');
  }
  for(let i=0;i<5;i++){
    text('XYZAC'[i],24,393+56*i,35,'#24e5d5','monospace');
    text(['+014.320','-026.145','+005.200',' 002.100',' 014.000'][i],75,393+56*i,32,light,'monospace');
  }
  c.lineWidth=4;c.strokeStyle='#55e2d3';
  if(laser){
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)c.strokeRect(339+i*113,384+j*109,97,88);
  }else{
    for(let k=0;k<9;k++){
      c.beginPath();let a=tau*k/8;c.arc(k?500+94*Math.cos(a):500,k?488+94*Math.sin(a):488,k?13:54,0,tau);c.stroke();
    }
    c.beginPath();c.arc(500,488,127,0,tau);c.stroke();
  }
  rect(18,669,701,2,'#527383');text(laser?'CUT     02       NESTING':'MILL    01     ABSOLUTE',27,732,37,dim,'monospace');
  rect(789,260,1238,229,dk);rect(800,271,216,207,'#ffac34');
  text('!',879,447,187,dk,'Arial',900);text(laser?'LASER RADIATION':'AUTOMATIC CYCLE',1054,368,81);
  text('INTERLOCKED ENCLOSURE',1058,447,60,dim,'monospace');
  rect(791,538,1236,182,'#192c38');rect(811,558,20,145,accent);
  text(laser?'FIBER  /  FL 3015':'5 AXIS  /  MC 550',878,666,98,light,'monospace');
  for(let i=0;i<19;i++){
    c.fillStyle=i%2?'#19323a':'#ffad26';
    c.beginPath();c.moveTo(i*116-136,820);c.lineTo(i*116-20,820);c.lineTo(i*116+56,997);
    c.lineTo(i*116-60,997);c.closePath();c.fill();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ink=basic({map,alphaTest:.38,side:T.FrontSide,toneMapped:false});
  const a=batch(station,ink),r=batch(roof,ink);
  function stamp(target,x,y,z,w,h,s,t,W,H,rotation){
    const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(s+uv.getX(i)*W)/2048,1-(t+(1-uv.getY(i))*H)/1024);
    target.add(g,white,x,y,z,rotation);
  }
  stamp(r,-1350,2656,1281,1230,238,0,0,1224,239);
  stamp(r,1430,2648,1281,902,248,1229,0,813,243);
  stamp(a,1853,1795,1411,488,336,1,257,740,508);
  stamp(a,-1824,1118,1257,528,98,791,263,1232,223);
  stamp(a,0,365,1258,710,102,794,541,1226,176);
  for(const side of sides){
    stamp(a,side*2181,2068,-1300,1106,161,794,541,1226,176,[0,pi*side/2,0]);
    stamp(a,side*1332,622,1260,377,30,16,832,2014,159);
  }
  a.end();r.end();
}

function makeHousing(laser){
  const key=laser?'laser':'cnc';
  if(shellCache.has(key))return shellCache.get(key).clone();
  const frame=new T.Group(),roof=newGroup(frame,'Service canopy'),glass=newGroup(frame,'Interlock');
  const body=batch(frame),metal=batch(frame,finish.alloy),top=batch(roof),lit=batch(frame,finish.lamp),pane=batch(glass,finish.pane);
  const main=laser?grey:white,secondary=laser?iron:ivory, accent=laser?mint:titanium;
  const {b,cy}=body;
  // Welded pedestals, deep bed and removable chip drawers.
  b(black,0,217,-412,4140,230,3240,26);
  b(grey,0,434,-433,4320,390,3300,38);
  b(main,0,413,1155,4336,442,188,26);
  b(iron,0,598,1247,4325,101,18);
  metal.b(silver,0,651,1189,4275,22,145);
  b(black,0,395,1250,828,204,10);
  for(const s of sides){
    for(const z of [-1800,890]){
      cy(black,1768*s,34,z,139,68);metal.cy(zinc,1768*s,103,z,107,75,8);
    }
    b(iron,1181*s,391,1250,1270,244,16);
    b(secondary,1181*s,391,1264,1252,221,12);
    b(black,s*1181,437,1278,328,43,15);
    metal.b(zinc,s*1181,452,1288,316,18,22);
    for(let k=0;k<7;k++)b(dark,1981*s,316+k*26,1253,211,11,10);
    for(const x of [589,1768])for(const y of [317,464])metal.cy(iron,x*s,y,1275,7,9,6,'z');
  }
  // Enclosure skins and the rear service chase.
  b(iron,0,1494,-2125,4252,2482,249,32);
  b(laser?dark:titanium,0,1490,-1969,3592,1840,90);
  for(let i=-8;i<=8;i++)b(iron,i*201,1509,-1908,32,1703,47);
  for(const s of sides){
    b(dark,s*2070,1427,-458,212,2450,3224);
    for(let i=0;i<3;i++)b(i===1?secondary:main,s*2135,1412,-1620+1074*i,88,2420,1058);
    b(iron,s*2180,1381,-1295,10,808,977);
    for(let k=0;k<17;k++)b(black,s*2189,1068+k*39,-1295,10,17,881);
    b(dark,s*2173,1558,456,23,1438,930);
    b(iron,s*2187,1558,456,14,1378,868);
    b(accent,s*2197,817,452,9,33,918);
    for(let j=0;j<3;j++)metal.b(silver,s*2206,1053+j*486,950,28,144,47);
    b(secondary,s*1847,1520,906,672,1887,417,41);
    b(main,s*1847,1518,1184,669,1870,136,31);
    b(dark,s*1473,1547,1095,105,1834,172);
    metal.b(silver,s*1451,1539,1188,23,1810,33);
    metal.b(titanium,s*1597,1544,118,175,1765,1449);
    metal.b(grey,s*1496,1510,294,29,1437,1032);
    for(let j=0;j<7;j++)metal.b(zinc,s*1475,1510,-150+j*145,14,1390,77);
    // Recessed LED battens and door guide rails.
    for(const z of [780,-1634]){
      b(black,1440*s,1616,z,107,1425,101);
      lit.b(ice,1384*s,1616,z,11,1343,41);
      lit.b(ice,1440*s,1616,z+52,33,1343,10);
    }
    b(dark,s*1368,1567,1217,27,1750,33);
    for(const y of [1164,1934])metal.cy(zinc,s*1380,y,1278,24,105,12,'z');
    cy(black,s*1380,1549,1334,23,797);
    metal.cy(silver,s*1380,1557,1334,25,416);
    // Cabinet vents and recessed fasteners.
    for(const y of [716,2359])for(const x of [1605,2084])metal.cy(iron,s*x,y,1257,10,10,6,'z');
    for(let i=0;i<10;i++)b(dark,s*1845,781+i*23,1259,434,11,14);
  }
  b(iron,-1841,1721,1257,503,888,14);
  b(black,-1841,1721,1269,449,827,14);
  for(let i=0;i<14;i++)b(grey,-1841,1401+49*i,1281,391,19,24);
  b(mint,-1841,2223,1258,443,30,14);
  pane.add(new T.PlaneGeometry(2818,1788),laser?0x2ab88b:0x597e97,0,1545,1177);
  pane.add(new T.PlaneGeometry(30,1770),silver,0,1545,1178);
  // Articulated pendant and discrete operator controls.
  b(iron,1851,1651,1291,612,1002,103,25);
  b(black,1851,1651,1356,582,971,84,24);
  b(iron,1853,1795,1399,517,372,17);
  for(let i=0;i<8;i++)b(titanium,1644+59*i,1566,1408,42,26,26);
  for(let j=0;j<3;j++)for(let i=0;i<6;i++)b(i===5?mint:grey,1641+i*48,1498-j*54,1410,39,37,30);
  metal.cy(zinc,1993,1437,1417,88,44,24,'z');cy(dark,1993,1437,1445,76,24,24,'z');
  metal.cy(silver,2033,1461,1465,16,37,12,'z');
  cy(yellow,2011,1264,1417,65,38,20,'z');cy(red,2011,1264,1458,45,47,18,'z');
  for(let i=0;i<3;i++)cy([mint,white,orange][i],1666+i*95,1268,1422,28,41,14,'z');
  // Canopy crossbeams, skylight, coolant and extraction services.
  top.b(grey,0,2570,-431,4348,210,3323,33);
  top.b(main,0,2655,1142,4383,408,275,38);
  top.b(iron,0,2479,1269,4296,43,31);
  top.b(black,0,2697,-240,2740,85,2375);
  top.b(titanium,0,2746,-242,2618,32,2293);
  for(let j=-6;j<=6;j++)top.b(iron,0,2776,-238+171*j,2655,49,80);
  for(const s of sides){
    top.b(secondary,s*1781,2721,-577,724,193,3021,27);
    top.b(grey,s*1775,2834,212,549,49,1187);
    for(let i=0;i<12;i++)top.b(black,s*1775,2863,-280+i*88,473,17,39);
    top.b(dark,s*1260,2840,-1050,146,166,1984);
    top.cy(s===1?mint:zinc,s*1260,2940,-972,47,2092,12,'z');
    for(let i=0;i<5;i++)top.cy(iron,s*1260,2940,-1870+i*447,56,33,12,'z');
    top.cy(iron,1677*s,2860,-1343,390,148,28);
    top.cy(black,1677*s,2935,-1343,355,41,28);
    for(let j=0;j<11;j++){
      const a=tau*j/11;
      top.b(titanium,1677*s+201*Math.cos(a),2962,-1343+201*Math.sin(a),283,20,67,0,[.28,-a-.31,0]);
    }
    top.cy(silver,1677*s,2983,-1343,79,62,14);
    for(let j=-4;j<=4;j++)top.b(grey,1677*s+j*74,3015,-1343,9,12,2*Math.sqrt(349**2-(74*j)**2));
  }
  top.b(iron,0,2863,-1841,2025,374,604,31);
  for(let j=-12;j<=12;j++)top.b(black,j*76,3055,-1841,37,11,482);
  for(const side of sides){
    top.tube(side===1?zinc:mint,42,[[side*564,2900,-1968],[side*890,3160,-1930],[side*1254,3184,-1771],[side*1432,2955,-1600]],15);
  }
  // Independent machine-state beacon remains legible in cutaway.
  metal.cy(titanium,1952,2784,766,22,781);
  cy(black,1952,3151,766,67,49);
  cy(black,1952,3381,766,67,38);
  body.end();metal.end();top.end();pane.end();lit.end();
  graphics(laser,frame,roof);
  shellCache.set(key,frame);return frame.clone();
}

// Only the parts carrying process motion occupy separate scene nodes.
function makeTrunnion(station){
  const bed=batch(station,finish.alloy);
  const pivot=newGroup(station,'A-axis cradle',0,970,-180),cradle=batch(pivot,finish.alloy);
  const platter=newGroup(pivot,'C-axis pallet'),disc=batch(platter,finish.alloy);
  const slide=newGroup(station,'Machining spindle'),ram=batch(slide,finish.paint);
  const rotor=newGroup(slide,'HSK taper'),tool=batch(rotor,finish.alloy);
  for(const s of sides){
    bed.b(zinc,s*868,672,-223,997,39,2390,0,[0,0,s*.134]);
    bed.b(iron,877*s,798,-223,462,442,835,37);
    bed.cy(grey,843*s,970,-180,366,445,28,'x');
    bed.cy(zinc,642*s,970,-180,304,117,28,'x');
    bed.cy(iron,545*s,970,-180,202,132,22,'x');
    bed.cy(silver,486*s,970,-180,150,95,22,'x');
    for(let j=0;j<7;j++)bed.b(black,s*867,710+j*31,201,364,16,16);
    for(let j=0;j<7;j++)bed.b(iron,s*(888+j*53),1320,-1758,37,1258,123);
    bed.b(black,s*688,1550,-1648,139,1687,173);
    bed.b(silver,s*688,1550,-1548,57,1641,35);
    for(let k=0;k<10;k++)bed.cy(iron,s*688,845+k*149,-1526,10,12,6,'z');
    bed.tube(titanium,37,[[s*1248,882,-754],[s*1298,1698,-1127],[s*1154,2158,-1438],[s*630,2118,-1571]],14);
    cradle.b(iron,441*s,-82,0,153,379,497,28);
    cradle.b(zinc,s*437,-72,251,109,228,14);
    for(const y of [-138,-7]){
      cradle.cy(dark,s*437,y,263,23,15,12,'z');
      cradle.cy(silver,s*437,y,272,12,8,6,'z');
    }
  }
  for(let i=0;i<24;i++)bed.b(iron,0,640,944-i*86,768,31,33);
  for(let i=0;i<20;i++)bed.b(i%2?zinc:titanium,0,776+i*79,-1733,1270,76,104,0,[-.235,0,0]);
  bed.b(grey,0,1940,-1500,1502,660,277,23);
  for(const k of sides)bed.b(silver,0,1940+239*k,-1345,1401,56,47);
  bed.b(iron,0,2040,-949,620,578,809,31);
  for(let j=0;j<9;j++)bed.b(titanium,0,2041,-1282+j*84,657,598,44);
  // Pivoting cast cradle, rotary bearings and radial T-slots.
  cradle.b(iron,0,-148,0,966,164,609,27);
  cradle.cy(dark,0,-44,0,366,145,42);
  cradle.cy(zinc,0,25,0,344,55,42);cradle.cy(black,0,58,0,310,18,42);
  disc.cy(titanium,0,80,0,324,33,48);
  disc.cy(zinc,0,99,0,327,9,48);
  for(let k=0;k<6;k++)disc.b(dark,0,104,0,649,2,14,0,[0,k*pi/6,0]);
  disc.cy(iron,0,119,0,236,34,40);
  disc.cy(titanium,0,139,0,204,16,40);
  for(let k=0;k<4;k++){
    const a=k*pi/2+pi/4;
    const jaw=(c,d,y,w,h,len)=>disc.b(c,d*Math.sin(a),y,d*Math.cos(a),w,h,len,0,[0,a,0]);
    jaw(iron,240,139,87,62,124);jaw(silver,231,171,67,13,89);jaw(zinc,213,175,68,29,49);
    disc.cy(grey,251*Math.sin(a),178,251*Math.cos(a),17,8,12);
    disc.cy(black,251*Math.sin(a),182,251*Math.cos(a),8,5,6);
  }
  const flange=batch(platter,finish.alloy);
  const profile=[[66,147],[181,147],[188,154],[188,186],[178,191],[178,224],[171,231],[122,231],[119,239],[114,243],[68,243],[62,237],[62,151],[66,147]];
  flange.add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48),silver,0,0,0);
  for(let k=0;k<8;k++){
    const a=k*tau/8,x=145*Math.sin(a),z=145*Math.cos(a);
    flange.cy(zinc,x,231,z,15,2,14);flange.cy(dark,x,232,z,11,2,14);
    const b=a+pi/8;
    disc.cy(grey,281*Math.sin(b),104,281*Math.cos(b),14,5,10);
    disc.cy(black,281*Math.sin(b),108,281*Math.cos(b),8,4,6);
  }
  flange.cy(black,0,147,0,61,5,28);
  const wrist=flange.end();
  const manifold=batch(platter,finish.alloy);
  manifold.b(zinc,0,191,0,336,88,253,12);
  manifold.b(silver,0,235,0,329,16,246,5);
  for(const side of sides){
    manifold.b(iron,side*173,166,0,12,38,142,3);
    for(const end of sides){
      const x=side*132,z=end*90;
      manifold.cy(iron,x,243,z,10,3,10);
      manifold.cy(black,x,245,z,6,2,8);
    }
    const x=side*86;
    manifold.cy(titanium,x,243,0,46,3,20);
    manifold.cy(copper,x,245,0,37,3,20);
    manifold.cy(black,x,247,0,30,3,20);
    manifold.cy(titanium,x,194,130,33,23,16,'z');
    manifold.cy(silver,x,194,143,29,12,8,'z');
    manifold.cy(copper,x,194,150,23,5,16,'z');
    manifold.cy(dark,x,194,153,18,4,16,'z');
    for(let k=0;k<3;k++)manifold.b(iron,side*168,182+15*k,0,3,6,87);
  }
  const flowBody=manifold.end();
  // Ram, cooling lines, electric spindle and collet.
  ram.b(iron,0,750,-227,528,605,715,36);
  ram.b(ivory,0,711,-12,497,689,479,40);
  ram.b(dark,0,710,230,416,521,28,12);
  ram.b(titanium,0,711,246,382,483,16);
  ram.b(black,0,711,256,363,465,14);
  ram.b(mint,0,531,266,262,17,7);
  for(let k=0;k<7;k++)ram.b(iron,0,692+29*k,266,258,13,8);
  for(const s of sides){
    ram.tube(dark,27,[[s*157,965,-90],[s*281,1040,-315],[s*345,836,-598],[s*476,746,-973]],14);
    ram.tube(0x0d698c,17,[[s*144,300,0],[s*182,223,17],[s*160,129,27],[s*89,72,12]],9);
    ram.cy(orange,s*86,66,11,17,33,9);
    ram.cy(copper,s*86,46,11,9,12,9);
  }
  ram.cy(grey,0,343,0,191,76,24);ram.cy(zinc,0,288,0,168,43,24);
  ram.cy(iron,0,242,0,123,58,24,'y',163);ram.cy(dark,0,198,0,106,42,24);
  for(const [c,bottom,top,r,R] of [
    [silver,157,177,88,97],[grey,143,157,83,88],[silver,122,143,56,76],[dark,109,122,42,46],
    [zinc,88,109,56,56],[silver,58,88,25,45],[iron,42,58,21,21],[silver,0,42,9,9]
  ])tool.cy(c,0,(top+bottom)/2,0,r,top-bottom,24,'y',R);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    tool.b(dark,55*Math.sin(a),98,55*Math.cos(a),11,14,5,0,[0,a,0]);
  }
  bed.end();cradle.end();disc.end();ram.end();tool.end();
  const waste=new T.InstancedMesh(new T.BoxGeometry(3.6,1.8,10),finishMetal,44);
  waste.frustumCulled=false;waste.instanceMatrix.setUsage(T.DynamicDrawUsage);
  slide.add(waste);
  const coolant=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    basic({color:0x93deff,transparent:true,opacity:.56,depthWrite:false}),38);
  coolant.frustumCulled=false;
  coolant.instanceMatrix.setUsage(T.DynamicDrawUsage);
  slide.add(coolant);
  const scratch=new T.Object3D(),jetDirection=new V(),jetAxis=new V(0,1,0);
  // Product 2 clears the pallet for a part supplied by the caller, whose top sits at `top` mm.
  return function run(t,p,mode,product,top=243){
    const flow=product===1;
    flowBody.visible=flow;
    wrist.visible=!flow&&product!==2;
    const running=mode==='running',cut=running||mode==='fault';
    const a=mode==='setup' ? .39 : .105*Math.sin(p*tau*2);
    const b=flow ? .17*Math.sin(p*tau) : tau*p*3.5,theta=tau*p*1.5;
    pivot.rotation.x=a;
    platter.rotation.y=b;
    const radius=92+11*Math.cos(p*tau*4);
    const turn=p*tau*2;
    const xLocal=142*Math.tanh(2.1*Math.cos(turn)),zLocal=81*Math.tanh(2.1*Math.sin(turn));
    const tx=flow?xLocal*Math.cos(b)+zLocal*Math.sin(b):radius*Math.cos(theta);
    const tz=flow?zLocal*Math.cos(b)-xLocal*Math.sin(b):radius*Math.sin(theta);
    const y=970+top*Math.cos(a)-tz*Math.sin(a);
    const z=-180+top*Math.sin(a)+tz*Math.cos(a);
    slide.position.set(cut?tx:0,cut?y:y+171,cut?z:-172);
    rotor.rotation.y=running?-t*37:p*13;
    coolant.visible=waste.visible=running;
    if(running){
      for(let i=0;i<coolant.count;i++){
        const sign=i%2?1:-1;
        const f=i<2 ? .5 : (i*.31+t*5.7)%1;
        jetDirection.set(-86*sign,-39,-11);
        scratch.position.set(86*sign*(1-f),40-39*f,11*(1-f));
        if(i>1){
          scratch.position.y+=Math.sin(i*4.2)*5;
          scratch.position.z+=Math.cos(i*1.35)*6;
        }
        scratch.quaternion.setFromUnitVectors(jetAxis,jetDirection.normalize());
        scratch.scale.set(2.8,i<2?96:6,2.8);scratch.updateMatrix();
        coolant.setMatrixAt(i,scratch.matrix);
      }
      coolant.instanceMatrix.needsUpdate=true;
      for(let i=0;i<waste.count;i++){
        const r=(t*(1.63+i%5*.26)+i*.719)%1,q=i*2.39996;
        scratch.position.set((r*207+7)*Math.cos(q),r*(260+i%8*34)-530*r*r,(r*185+7)*Math.sin(q));
        scratch.rotation.set(r*17,q,-r*24);scratch.scale.setScalar(1-r*.8);scratch.updateMatrix();
        waste.setMatrixAt(i,scratch.matrix);
      }
      waste.instanceMatrix.needsUpdate=true;
    }
  };
}

const finishMetal=standard({color:0xf5fcff,metalness:.8,roughness:.2});

// Ordered, seekable kerf strips. Travel between contours has no beam or cut.
function makeNest(station){
  const pos=[],segments=[];
  let length=0,previous;
  function contour(points){
    const [x,z]=points[0];
    if(previous){
      const [u,v]=previous;
      length+=Math.hypot(x-u,z-v)*.32;
      segments.push({a:previous,b:points[0],end:length,count:pos.length/3,cut:false});
    }
    for(let i=1;i<points.length;i++){
      const [x0,z0]=points[i-1],[x1,z1]=points[i];
      const L=Math.hypot(x1-x0,z1-z0);
      if(L<.01)continue;
      const dx=(z1-z0)*2.35/L,dz=(x0-x1)*2.35/L;
      const ax=x0+dz*.61,az=z0-dx*.61,bx=x1-dz*.61,bz=z1+dx*.61;
      pos.push(ax+dx,0,az+dz,bx+dx,0,bz+dz,bx-dx,0,bz-dz,
               bx-dx,0,bz-dz,ax-dx,0,az-dz,ax+dx,0,az+dz);
      length+=L;
      segments.push({a:points[i-1],b:points[i],end:length,count:pos.length/3,cut:true});
    }
    previous=points[points.length-1];
  }
  // Flanged sensor cover, two mounting bores and one connector aperture.
  for(let row=0;row<4;row++)for(let column=0;column<6;column++){
    const x=((row%2?5-column:column)-2.5)*356,z=(row-1.5)*361-280;
    for(const sign of sides){
      const q=[];
      for(let i=0;i<=10;i++)q.push([x+sign*104+15*Math.cos(tau*i/10),z+15*Math.sin(tau*i/10)]);
      contour(q);
    }
    const q=[];
    for(let i=0;i<=16;i++)q.push([x+54*Math.cos(tau*i/16),z+54*Math.sin(tau*i/16)]);
    contour(q);
    contour([[-89,-156],[89,-156],[89,-110],[155,-110],[155,110],[89,110],[89,156],
      [-89,156],[-89,110],[-155,110],[-155,-110],[-89,-110],[-89,-156]].map(([a,b])=>[x+a,z+b]));
  }
  const geometry=new T.BufferGeometry();
  const full=new Float32Array(pos);
  const vertices=new T.BufferAttribute(full.slice(),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',vertices);
  let partial=-1;
  const kerf=mesh(station,geometry,basic({color:0x0b1318,side:T.DoubleSide}));
  kerf.position.y=1046.6;
  const tip=new V();
  let previousPhase=-1;
  return (p)=>{
    if(p===previousPhase)return tip;
    previousPhase=p;
    if(vertices.updateRanges.length>12){
      // An offscreen bay can accumulate pending writes while it is culled.
      vertices.clearUpdateRanges();
      vertices.addUpdateRange(0,vertices.array.length);
    }
    const distance=p*length;
    let lo=0,hi=segments.length-1;
    while(lo<hi){const i=(lo+hi)>>1;if(segments[i].end<distance)lo=i+1;else hi=i;}
    const s=segments[lo],start=lo?segments[lo-1].end:0,f=(distance-start)/(s.end-start);
    // Restore the previous in-flight segment, then clip the current one
    // to the head. This also works when the operator scrubs backwards.
    if(partial!==-1){
      vertices.array.set(full.subarray(partial,partial+9),partial);
      vertices.addUpdateRange(partial,9);
      vertices.needsUpdate=true;
      partial=-1;
    }
    if(s.cut&&f<1){
      partial=(s.count-5)*3;
      for(let i=0;i<3;i++){
        const k=partial+i*3;
        vertices.array[k]=full[k]-(s.b[0]-s.a[0])*(1-f);
        vertices.array[k+2]=full[k+2]-(s.b[1]-s.a[1])*(1-f);
      }
      vertices.addUpdateRange(partial,9);
      vertices.needsUpdate=true;
    }
    geometry.setDrawRange(0,p===0?0:s.count);
    tip.set(s.a[0]+(s.b[0]-s.a[0])*f,s.cut?0:Math.sin(f*pi)*19,s.a[1]+(s.b[1]-s.a[1])*f);
    return tip;
  };
}

let flareMap;
function getFlare(){
  if(flareMap)return flareMap;
  const N=96,buf=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){
    const x=(i%N+.5)/N-.5,y=(Math.floor(i/N)+.5)/N-.5;
    const r=Math.hypot(x,y)*2,glow=Math.max(0,1-r)**3+Math.exp(-r*r*96);
    buf.set([255,210,137,Math.min(255,glow*230)],i*4);
  }
  flareMap=new T.DataTexture(buf,N,N);flareMap.magFilter=T.LinearFilter;flareMap.needsUpdate=true;
  return flareMap;
}

function makeFiber(station){
  const deck=batch(station,finish.alloy);
  const rail=newGroup(station,'Y bridge'),span=batch(rail,finish.paint);
  const head=newGroup(rail,'X / Z cutting head'),torch=batch(head,finish.alloy);
  // Slat supports, removable frame, linear guide beds and extraction ducts.
  for(const s of sides){
    deck.b(grey,s*1187,848,-324,278,388,2661,17);
    deck.b(zinc,s*1187,1038,-310,247,43,2633);
    deck.b(iron,s*1298,1176,-291,168,267,2581);
    deck.b(silver,s*1298,1312,-291,76,18,2581);
    deck.b(black,s*1238,1267,-304,30,51,2562);
    for(let j=0;j<27;j++)deck.b(iron,s*1219,1260,-1538+93*j,19,25,16);
    for(let j=0;j<8;j++)deck.cy(black,s*1298,1322,-1414+311*j,10,6,8);
    deck.tube(titanium,101,[[s*978,908,-1387],[s*1139,1324,-1663],[s*1118,2021,-1714],[s*693,2160,-1846]],14);
    deck.cy(zinc,s*1128,1721,-1687,116,47,14);
    deck.b(zinc,0,903,-291+1134*s,2314,203,157,12);
    deck.b(dark,0,920,-293+1217*s,2123,66,10);
  }
  for(let i=0;i<33;i++){
    const x=-1088+i*68;
    deck.b(i%2?zinc:titanium,x,932,-295,8,195,2175);
    deck.b(dark,x,964,-280,12,87,1683);
    for(const side of sides){
      deck.b(iron,x,1012,-283+868*side,10,37,157,0,[.22,0,0]);
      deck.b(iron,x,1012,-283+992*side,10,37,84,0,[-.31,0,0]);
    }
  }
  deck.b(iron,0,821,-1855,2025,371,144,21);
  for(let i=-14;i<=14;i++)deck.b(black,i*66,806,-1776,32,202,18);
  // Concentrated light is evaluated on the work surface. This avoids one
  // extra scene-wide dynamic light (and shadow pass) per machine.
  const hotspot={value:new T.Vector3(0,0,0)};
  const stock=standard({color:0xb8cbd6,metalness:.74,roughness:.34});
  stock.onBeforeCompile=shader=>{
    shader.uniforms.torchSpot=hotspot;
    shader.vertexShader='varying vec2 sheetXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetXZ = position.xz;');
    shader.fragmentShader='uniform vec3 torchSpot;\nvarying vec2 sheetXZ;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nfloat rr = length(sheetXZ-torchSpot.xy);\ntotalEmissiveRadiance += vec3(1.0,0.48,0.11)*torchSpot.z*(3.2*exp(-rr*0.025)+0.26*exp(-rr*0.005));');
  };
  mesh(station,new T.BoxGeometry(2220,15,1540),stock).position.set(0,1037.5,-280);
  const locate=makeNest(station);
  // Paired carriage towers, linear motor, bellows and wire carrier.
  for(const s of sides){
    span.b(dark,s*1294,1374,-195,251,129,468,19);
    span.b(iron,s*1294,1697,-195,195,594,329,29);
    span.b(white,s*1294,1672,-25,143,398,38,12);
    span.b(mint,s*1294,1774,-2,94,10,10);
    for(let i=0;i<4;i++)span.b(dark,s*1294,1549+i*27,-2,78,10,9);
  }
  span.b(grey,0,1946,-196,2793,367,332,29);
  span.b(black,0,1943,-39,2504,288,73);
  for(const s of sides)span.b(zinc,0,1949+s*103,-1,2478,27,48);
  span.b(mint,0,2087,-9,2483,16,53);
  span.b(iron,0,2177,-196,2494,96,177);
  span.b(black,0,2237,-195,2484,79,149);
  for(let i=0;i<33;i++){
    span.b(iron,-1184+i*74,2243,-191,64,89,172);
    span.cy(zinc,-1184+i*74,2243,-101,11,11,8,'z');
  }
  // Capacitive head, optical housing and coaxial gas nozzle.
  torch.b(iron,0,782,0,362,482,165,21);
  torch.b(silver,0,681,90,277,630,216,25);
  torch.b(dark,0,700,202,224,500,23,9);
  torch.b(mint,0,845,222,155,22,17);
  for(let j=0;j<6;j++)torch.b(titanium,0,536+j*26,220,131,11,9);
  torch.tube(black,26,[[0,945,92],[51,1114,96],[145,1187,-126],[255,1166,-180],[297,1086,-189]],15);
  torch.tube(orange,14,[[-103,521,41],[-191,777,56],[-171,1032,65],[-81,1105,-144]],15);
  torch.b(grey,0,396,37,179,185,196,18);
  for(const [c,y,h,r,R] of [
    [titanium,290,103,83,85],[black,231,23,81,81],[silver,194,54,73,78],[iron,147,42,66,69],
    [copper,115,23,62,62],[dark,88,33,43,61],[silver,59,34,37,40],[copper,28,29,11,36]
  ])torch.cy(c,0,y,0,r,h,20,'y',R);
  deck.end();span.end();torch.end();
  const hot=basic({color:new T.Color(6,3.3,1.1),toneMapped:false});
  const beam=mesh(head,new T.CylinderGeometry(3.2,5.4,18,7),hot);beam.position.y=8;
  const flame=new T.Sprite(new T.SpriteMaterial({map:getFlare(),blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));
  head.add(flame);flame.position.set(0,9,0);
  const flying=new T.InstancedMesh(new T.BoxGeometry(1,1,1),basic({color:new T.Color(3.4,1.6,.38),toneMapped:false}),58);
  flying.instanceMatrix.setUsage(T.DynamicDrawUsage);flying.frustumCulled=false;head.add(flying);
  const helper=new T.Object3D(),dir=new V(),axis=new V(0,1,0);
  for(let i=0;i<flying.count;i++)flying.setColorAt(i,new T.Color([0xff8a29,0xffd468,0xfff3c6][i%3]));
  return function cut(t,p,mode){
    const tip=locate(p),park=mode==='setup'||mode==='idle';
    rail.position.z=park?-763:tip.z;
    head.position.set(park?-882:tip.x,1045+(park?126:tip.y),0);
    const lit=mode==='running'&&tip.y<.001;
    beam.visible=flame.visible=flying.visible=lit;
    const power=lit?1.05+.19*Math.sin(80*t):0;
    hotspot.value.set(tip.x,tip.z+280,power);
    if(lit){
      flame.scale.setScalar(213*power);
      for(let i=0;i<flying.count;i++){
        const f=(i*.387+t*(3.21+(i%9)*.27))%1;
        const a=i*2.39996,r=83+(i*37)%161,h=85+i%11*28;
        const x=r*Math.cos(a),z=r*Math.sin(a);
        helper.position.set(f*x,4+f*(h-364*f),f*z);
        dir.set(x,h-728*f,z).normalize();helper.quaternion.setFromUnitVectors(axis,dir);
        helper.scale.set(3-f,7+(i%9)*2.6,3-f);helper.updateMatrix();
        flying.setMatrixAt(i,helper.matrix);
      }
      flying.instanceMatrix.needsUpdate=true;
    }
  };
}

const signal={idle:0x75afd9,running:0x00edbb,setup:0xffa230,fault:0xff3429};
export function buildBank(kind){
  const laser=kind==='laser',root=new T.Group(),shell=makeHousing(laser);
  root.name=laser?'FORGE | Fiber cutting':'FORGE | Five-axis machining';
  root.add(shell);shell.scale.setScalar(.001);
  const canopy=shell.getObjectByName('Service canopy'),glass=shell.getObjectByName('Interlock');
  const run=laser?makeFiber(shell):makeTrunnion(shell);
  const material=basic({color:signal.idle}),indicator=batch(shell,material);
  indicator.cy(white,1952,3268,766,64,193,16);
  for(const side of sides){
    indicator.b(white,side*1518,1685,1261,21,1331,17);
    indicator.b(white,side*1335,621,1261,382,7,2);
  }
  indicator.b(white,1851,2053,1404,467,13,11);
  indicator.end();
  const bar=mesh(shell,new T.BoxGeometry(1,21,18).translate(.5,0,0),material);
  bar.position.set(-1063,601,1267);
  function update(t,s={}){
    const p=T.MathUtils.clamp(s.phase||0,0,1),mode=s.mode||'idle';
    canopy.visible=glass.visible=!s.cutaway;
    material.color.setHex(signal[mode]??signal.idle);
    material.color.multiplyScalar(mode==='fault'?1.65+1.35*Math.sin(t*8):mode==='idle' ? .95 : 1.98);
    bar.scale.x=Math.max(1,p*2126);bar.visible=p>.0001&&mode!=='idle';
    run(t,p,mode,s.product,s.top);
  }
  update(0);return {root,update};
}
