import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const H=Math.PI/2, TAU=H*4, sides=[-1,1];
const cache=new Map(), V=(...v)=>new T.Vector3(...v);
function perimeter(points){
  const d=[],size=points.length;let total=0;
  for(let i=0;i<size;i++){
    const [x,z]=points[i],[u,v]=points[(i+1)%size];
    const len=Math.hypot(x-u,z-v);d.push([total,len,x,z,u-x,v-z]);total+=len;
  }
  return t=>{
    const pos=(t-Math.floor(t))*total;
    for(const [a,w,x,z,dx,dz] of d)if(pos<=a+w){
      const r=(pos-a)/w;return [x+r*dx,z+r*dz];
    }
    return points[0];
  };
}
const coverPath=[[-.037,-.03],[.037,-.03],[.045,-.022],[.045,.022],[.037,.03],[-.037,.03],[-.045,.022],[-.045,-.022]];
const flowPath=[[-.083,-.129],[.083,-.129],[.103,-.109],[.103,.109],[.083,.129],[-.083,.129],[-.103,.109],[-.103,-.109]];
const coverAt=perimeter(coverPath),flowAt=perimeter(flowPath);
const polygon=points=>new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
function bore(shape,x,z,r){
  const cut=new T.Path();cut.absarc(x,-z,r,0,TAU,true);shape.holes.push(cut);
}
const clip=n=>Math.min(1,Math.max(0,n));
function smooth(x){x=clip(x);return x*x*(3-2*x)}
const emerald=0x00bfa7,white=0xe2e8eb,gray=0x778895,iron=0x384957,ink=0x16222b,black=0x080e13,
  silver=0xd0d9dd,bronze=0xb28250,teal=0x19ebc7,ice=0xdbfaff,amber=0xf9a337,red=0xc02e22;
const paints=new Map();
function tint(hex){
  if(!paints.has(hex))paints.set(hex,new T.Color(hex));return paints.get(hex);
}

// Single texture for legible panels, machine markings and fine vent perforations.
function atlas(metal){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');if(!c)return null;
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const txt=(s,x,y,k,col='#ecf6fb',mono=false)=>{
    c.fillStyle=col;c.font='bold '+k+'px '+(mono?'monospace':'Arial, sans-serif');c.fillText(s,x,y);
  };
  const mint='#25edc9',bg='#101c24',dim='#9caebd';
  fill(0,0,1024,1024,bg);
  for(let y of [0,128]){
    for(let j=0;j<3;j++)fill(19,24+j*30+y,80-j*14,18,mint);
    txt('FORGE',124,y+95,85);
    txt(metal?'METAL':'POLYMER',562,y+61,47);
    txt(metal?'LASER   /   PBF':'EXTRUSION   /   FFF',563,y+99,25,mint,true);
  }
  for(let i=0;i<6;i++){
    const x=(i%3)*336,y=256+Math.floor(i/3)*100;
    txt('0'+(i+1),x+18,y+76,72);
    txt('CELL',x+139,y+43,27,dim,true);
    txt('FFF',x+139,y+78,27,mint,true);
    for(let k=0;k<11;k++)fill(x+222+k*8,y+19,2+(k*7)%5,61,dim);
  }
  fill(0,456,506,318,'#0f232f');
  txt(metal?'FUSION':'EXTRUSION',20,503,30,mint,true);
  txt('01',421,503,31,'#ffffff',true);
  fill(19,523,468,2,'#405364');
  for(let i=0;i<8;i++)fill(19,546+19*i,468,1,'#324451');
  for(let i=0;i<75;i++){
    const v=601+Math.sin(i*.4)*4+Math.exp(-i*.038)*Math.cos(i*.23)*56;
    fill(22+i*6.19,v,6,4,mint);
    fill(22+i*6.19,666+Math.cos(i*.22)*6-20*i/75,6,3,'#f3a23a');
  }
  txt(metal?'Ar  /  O₂':'TOOL  /  BED',19,742,28,'#f2f6fa',true);
  for(let i=0;i<8;i++)fill(325+20*i,720,12,24,i<6?mint:dim);
  fill(514,456,510,318,'#283946');
  for(let i=0;i<27;i++)for(let j=0;j<15;j++)fill(524+i*18,467+j*20,13,12,'#09141c');
  fill(0,781,509,105,'#eeb355');
  txt(metal?'BEAM ENCLOSED':'HOT SURFACE',20,849,43,bg,true);
  txt(metal?'SEALED POWDER':'FILAMENT FEED',534,848,46);
  fill(0,898,1024,126,'#e2e9ec');
  txt(metal?'LPBF   /   BUILD MODULE':'FFF   /   PRINT MODULE',19,945,34,bg,true);
  for(let k=0;k<140;k++)fill(18+k*7,959,1+(k*13)%5,44,bg);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6;
  return tex;
}
function bank(metal){
  const root=new T.Group(),batches=new Map(),instanceCounts=new Map();
  root.name=metal?'FORGE • LPBF':'FORGE • FFF';
  const group=(name,p=root)=>{const g=new T.Group();g.name=name;p.add(g);return g};
  const machine=group('Machine'),covers=group('Exterior'),status=group('Status');
  const enamel=new T.MeshStandardMaterial({metalness:.26,roughness:.37,vertexColors:true});
  const alloy=new T.MeshStandardMaterial({metalness:.76,roughness:.255,vertexColors:true});
  const lamp=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const signal=new T.MeshBasicMaterial({color:teal,toneMapped:false});
  const glass=new T.MeshStandardMaterial({color:metal?0xca7637:0x7cabbc,roughness:.17,metalness:.24,
    transparent:true,depthWrite:false,opacity:metal?.24:.135,side:T.DoubleSide});
  glass.forceSinglePass=true;
  const texture=atlas(metal),labels=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  const put=(p,m,color,g,x,y,z,rx=0,ry=0,rz=0)=>{
    if(!batches.has(p))batches.set(p,new Map());
    const pool=batches.get(p);if(!pool.has(m))pool.set(m,[]);
    if(g.index)g=g.toNonIndexed();
    if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));
    g.translate(x,y,z);
    if(m.vertexColors){
      const a=new Float32Array(g.attributes.position.count*3),col=tint(color);
      for(let i=0;i<a.length;i+=3)col.toArray(a,i);
      g.setAttribute('color',new T.BufferAttribute(a,3));
    }
    pool.get(m).push(g);
  };
  function box(p,color,x,y,z,w,h,d,r=0,m=enamel,rx=0,ry=0,rz=0){
    put(p,m,color,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
  }
  function cyl(p,color,x,y,z,r,h,axis='y',n=12,base=r,m=alloy){
    put(p,m,color,new T.CylinderGeometry(r,base,h,n),x,y,z,axis==='z'?H:0,0,axis==='x'?H:0);
  }
  function pipe(p,col,r,points,n=10,m=alloy){
    const path=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    put(p,m,col,new T.TubeGeometry(path,n,r,7,false),0,0,0);
  }
  function decal(p,area,x,y,z,w,h,rx=0,ry=0){
    if(!texture)return;
    const [u,v,du,dv]=area,plane=new T.PlaneGeometry(w,h),uv=plane.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*du)/1024,1-(v+dv-uv.getY(i)*dv)/1024);
    put(p,labels,white,plane,x,y,z,rx,ry);
  }
  const grille=[517,460,503,310],monitor=[3,460,500,309],logo=[2,3,1018,122],
    warn=[3,784,501,96],supply=[516,784,503,96],serial=[4,902,1014,116];
  const led=(x,y,z,w,h,d)=>box(status,white,x,y,z,w,h,d,0,signal);
  const screen=(x,y,z,w,h)=>{
    box(machine,ink,x,y,z,w+.075,h+.075,.068,.014);
    decal(machine,monitor,x,y,z+.035,w,h);
  };
  const window=(x,y,z,w,h)=>put(covers,glass,white,new T.PlaneGeometry(w,h),x,y,z);
  const steel=(x,y,z,w,h,d)=>box(machine,silver,x,y,z,w,h,d,0,alloy);
  function estop(x,y,z){
    cyl(machine,amber,x,y,z,.065,.035,'z',16,.065,enamel);
    cyl(machine,black,x,y,z+.023,.036,.04,'z');
    cyl(machine,red,x,y,z+.053,.046,.044,'z',14,.039,enamel);
  }
  function fan(p,x,y,z,r){
    cyl(p,black,x,y,z,r,.038,'y',24,r,enamel);
    for(let k=0;k<8;k++){
      const a=k*H/2;
      box(p,gray,x+.55*r*Math.cos(a),y+.024,z+.55*r*Math.sin(a),.72*r,.012,.205*r,0,alloy,0,-a+.44);
    }
    cyl(p,iron,x,y+.043,z,.245*r,.049);
    for(let k=-3;k<=3;k++)box(p,silver,x,y+.067,z+r*k*.24,1.88*r*Math.sqrt(1-(k*.24)**2),.008,.01,0,alloy);
  }
  // Vibration-isolated base and common cable entry.
  for(const x of [-2,0,2])for(const z of [-1.77,.985]){
    cyl(machine,black,x,.033,z,.092,.066,'y',8,.092,enamel);
    cyl(machine,gray,x,.094,z,.067,.06,'y',8);
  }
  box(machine,ink,0,.157,-.412,4.285,.127,3.055,.024);
  box(machine,iron,0,.283,-.412,4.39,.164,3.176,.026);
  box(machine,black,0,.37,-.412,4.34,.025,3.12);
  for(const x of [-1.79,1.79])box(machine,emerald,x,.284,1.178,.51,.02,.012);
  box(machine,black,0,.284,1.18,2.942,.059,.012);
  // Remote warning lamp remains visible from the overhead transfer lane.
  const beacon=metal?-2.019:2.04;
  cyl(machine,gray,beacon,3.025,.928,.035,.34,'y',10);
  cyl(machine,ink,beacon,3.139,.928,.072,.053,'y',12);
  cyl(status,white,beacon,3.255,.928,.062,.181,'y',12,.062,signal);
  cyl(machine,ink,beacon,3.356,.928,.071,.026,'y',12);

  if(!metal){
    const pitch=1.445;
    // Lower service raceway. Upper and lower bays share a rear dryer cabinet.
    box(machine,ink,0,.485,-.399,4.422,.225,3.145);
    box(machine,iron,0,1.746,-1.526,4.386,2.684,.915,.029);
    for(const a of sides){
      box(machine,white,a*2.173,1.711,-.361,.098,2.724,3.154,.027);
      box(machine,iron,a*2.224,1.758,-.848,.009,2.311,1.718);
      box(machine,white,a*2.231,1.758,-.848,.007,2.266,1.673);
      for(const y of [.901,2.26])decal(machine,grille,a*2.237,y,-1.025,.96,.39,0,a*H);
      for(const y of [.637,1.988])box(machine,emerald,a*2.238,y,.677,.009,.028,.752);
    }
    for(const y of [.604,1.964]){
      box(machine,gray,0,y,-.014,4.269,.083,2.316);
      box(machine,ink,0,y+.012,1.183,4.347,.117,.102);
      for(const x of [-.724,.724])box(machine,iron,x,y+.62,.005,.07,1.27,2.316);
    }
    for(let col=-1;col<2;col++){
      const x=col*pitch;
      box(machine,white,x,.49,1.177,1.413,.187,.085,.018);
      decal(machine,grille,x-.329,.493,1.221,.632,.112);
      decal(machine,serial,x+.411,.496,1.222,.343,.041);
      box(machine,white,x,1.721,-1.991,1.402,2.604,.061,.025);
      for(const y of [.929,2.238])decal(machine,grille,x,y,-2.024,1.061,.409,0,Math.PI);
      for(let row=0;row<2;row++){
        const y=.817+row*1.36,k=col+1+row*3;
        // Interlocked chamber, illuminated linear slides and a lift platen.
        box(machine,ink,x,y+.329,-.998,1.374,.988,.151);
        box(machine,iron,x,y+.278,-.905,.967,.805,.052);
        decal(machine,grille,x,y+.327,-.877,.773,.426);
        box(machine,iron,x,y-.099,.56,.921,.114,.826);
        box(machine,silver,x,y-.037,.56,.862,.027,.789,0,alloy);
        box(machine,ink,x,y-.012,.56,.833,.024,.76);
        box(machine,emerald,x,y-.063,.975,.487,.012,.005);
        for(const a of sides){
          const u=x+.573*a;
          cyl(machine,silver,u,y+.341,.26,.021,1.45,'z',8);
          box(machine,iron,u,y+.372,.256,.058,.057,1.453);
          cyl(machine,gray,x+.51*a,y+.291,-.5,.024,.831,'y',8);
          box(machine,ice,u,y+.435,-.64,.024,.687,.022,0,lamp);
          box(machine,black,x+.631*a,y+.325,1.163,.108,1.021,.121);
          box(machine,white,x+.672*a,y+.325,1.227,.049,1.02,.021);
          box(machine,gray,u,y-.049,1.052,.044,.141,.175);
        }
        box(row?covers:machine,black,x,y+.912,-.129,1.4,.243,2.225);
        box(machine,ink,x,y+.912,1.064,1.4,.243,.157);
        box(machine,white,x,y+.919,1.183,1.418,.237,.135,.023);
        box(machine,ink,x,y+.919,1.252,1.218,.163,.034,.008);
        decal(machine,[3+(k%3)*336,259+100*row,326,94],x-.346,y+.919,1.271,.437,.127);
        decal(machine,monitor,x+.352,y+.919,1.271,.221,.131);
        cyl(machine,gray,x+.544,y+.92,1.278,.037,.034,'z',10);
        led(x-.033,y+.925,1.274,.335,.021,.009);
        for(const a of sides){
          box(row?covers:machine,ice,x+.41*a,y+.786,.283,.032,.018,1.015,0,lamp);
          box(machine,gray,x+.524*a,y+.004,1.209,.096,.108,.081);
          box(machine,gray,x+.524*a,y+.676,1.209,.096,.108,.081);
          cyl(machine,silver,x+.524*a,y+.68,1.252,.017,.014,'z',8);
          cyl(machine,silver,x+.524*a,y+.009,1.252,.017,.014,'z',8);
          box(machine,gray,x+.49*a,y+.141,-.347,.075,.641,.09);
          box(machine,black,x+.49*a,y+.149,-.297,.046,.568,.016);
          cyl(machine,silver,x+.49*a,y+.149,-.288,.014,.552,'y',8);
          for(const j of [-1,1]){
            cyl(machine,gray,x+.384*a,y+.003,.56+j*.346,.012,.007,'y',6);
          }
        }
        box(machine,iron,x,y-.083,.076,.868,.096,.315);
        for(let j=-3;j<=3;j++)box(machine,gray,x+.113*j,y-.092,.975,.061,.019,.014);
        box(machine,black,x,y-.099,1.252,.394,.076,.011);
        decal(machine,logo,x,y-.099,1.26,.378,.047);
        box(machine,black,x,y-.107,1.194,1.352,.109,.101);
        box(machine,silver,x+.538,y+.369,1.246,.021,.28,.049,0,alloy);
        window(x,y+.342,1.206,1.167,.885);
        // Top feed through a restrained Bowden loop.
        pipe(machine,gray,.015,[[x-.54,y+.276,-.475],[x-.511,y+.591,-.216],
          [x-.328,y+.693,.045],[x+.106,y+.709,.263],[x+.112,y+.645,.436]],8);
      }
      // Dry feed cassettes sit behind the upper chambers within the roof envelope.
      box(covers,white,x,3.245,-.99,1.403,.086,1.704,.022);
      box(covers,ink,x,3.296,-.991,1.296,.026,1.529);
      for(const a of sides){
        const z=-1.004+a*.346;
        cyl(covers,gray,x,3.312,z,.318,.018,'y',22);
        cyl(covers,a>0?emerald:silver,x,3.325,z,.286,.012,'y',24,.286,enamel);
        cyl(covers,ink,x,3.335,z,.111,.024);
        cyl(covers,gray,x,3.354,z,.066,.025);
        for(let l=0;l<5;l++){
          const ang=TAU*l/5;
          box(covers,iron,x+.187*Math.cos(ang),3.34,z+.187*Math.sin(ang),.214,.014,.041,0,alloy,0,-ang);
        }
      }
      for(const a of sides)decal(covers,grille,x+.507*a,3.311,-.996,.218,1.222,-H);
      box(machine,iron,x,2.962,-.988,1.174,.214,1.528);
      for(const a of sides)cyl(machine,gray,x+.432*a,3.105,-.994,.091,.18);
      for(const a of sides)pipe(machine,a===1?emerald:gray,.021,
        [[x+.43*a,3.19,-.994],[x+.43*a,3.187,-.441],[x+.26*a,3.19,.128],[x+.26*a,2.995,.32]],8);
      box(covers,white,x,3.247,.485,1.411,.079,1.226,.022);
      decal(covers,logo,x,3.29,.602,.999,.119,-H);
    }
    for(const x of [-2.07,-.722,.722,2.07])box(machine,ink,x,3.16,-.358,.077,.147,2.959);
    box(machine,white,0,3.243,1.153,4.33,.091,.158,.017);
    led(0,3.221,1.236,3.987,.012,.01);
    // Six identically tooled carriages carried in two instanced draw calls.
    const beam=group('Crossbars'),head=group('Tools'),model=group('Prints');
    instanceCounts.set(beam,6);instanceCounts.set(head,6);instanceCounts.set(model,12);
    box(beam,iron,0,.329,-.086,1.145,.123,.078);
    box(beam,silver,0,.334,-.043,1.102,.027,.009);
    for(const a of sides){
      box(beam,gray,a*.552,.328,-.056,.129,.144,.172);
      box(beam,ink,a*.552,.328,.038,.107,.11,.021);
    }
    box(head,ink,0,.276,0,.218,.311,.155,.014);
    box(head,white,0,.278,.063,.244,.241,.066,.013);
    box(head,iron,0,.271,.098,.203,.161,.012);
    cyl(head,black,-.023,.272,.107,.068,.011,'z',12,.068,enamel);
    for(let j=-2;j<=2;j++)box(head,gray,-.023,.27+j*.021,.116,.116,.008,.007);
    box(head,emerald,.072,.28,.11,.011,.112,.009);
    cyl(head,gray,0,.085,0,.04,.106,'y',8,.04,enamel);
    cyl(head,bronze,0,.018,0,.032,.035,'y',8,.004,enamel);
    for(let j=0;j<3;j++)box(head,silver,0,.059+j*.019,0,.103,.009,.072);
    pipe(head,ink,.017,[[0,.427,0],[0,.552,.031],[-.103,.679,.018],[-.117,.78,-.046]],7,enamel);
    // Each bed prints two wrist shrouds on the same pitch as the adapter.
    const shape=polygon(coverPath);
    bore(shape,0,0,.014);
    for(const a of sides)for(const d of sides)bore(shape,a*.034,d*.02,.0033);
    put(model,enamel,emerald,new T.ExtrudeGeometry(shape,{depth:.8,curveSegments:3,bevelEnabled:false}),0,0,0,-H);
    const tops=group('Bosses');instanceCounts.set(tops,12);
    const rim=new T.Shape();rim.absarc(0,0,.021,0,TAU,false);bore(rim,0,0,.014);
    put(tops,enamel,0x55d8c2,new T.ExtrudeGeometry(rim,{depth:1,curveSegments:6,bevelEnabled:false}),0,0,0,-H);
    for(const a of sides)for(const d of sides)box(tops,0x008b7f,.024*a,.15,.008*d,.014,.30,.0035);
  } else {
    // Sealed laser powder bed cell, build elevator and recirculation skid.
    const X=-.35,Z=.4,Y=1.19;
    box(machine,iron,-.59,.486,-.36,3.265,.241,3.132,.023);
    box(machine,ink,-.59,1.681,-1.368,3.224,2.317,1.32,.045);
    box(machine,white,-.589,1.658,-2.024,3.211,2.433,.057,.026);
    for(let i=0;i<3;i++){
      const x=-1.62+i*1.024;
      box(machine,gray,x,1.695,-2.059,1.009,2.06,.019);
      box(machine,white,x,1.695,-2.071,.985,2.026,.014);
      decal(machine,grille,x,1.145,-2.08,.82,.617,0,Math.PI);
    }
    // Side filter and gas controller. The door is separate from the cut plane.
    box(machine,iron,-1.883,1.643,-.043,.657,2.508,2.454,.043);
    box(machine,white,-1.933,1.694,.038,.541,2.431,2.354,.031);
    for(const y of [1.092,2.185]){
      box(machine,gray,-2.207,y,-.281,.014,1.004,2.611);
      box(machine,white,-2.218,y,-.281,.011,.97,2.578);
      decal(machine,grille,-2.226,y,-.677,1.459,.617,0,-H);
    }
    box(machine,ink,-1.886,1.652,1.19,.668,2.509,.167,.039);
    box(machine,white,-1.887,1.673,1.263,.617,2.426,.106,.028);
    box(machine,ink,-1.89,1.629,1.305,.556,1.189,.087,.022);
    screen(-1.883,1.805,1.352,.436,.278);
    estop(-1.746,1.295,1.352);
    for(const a of [-1,1]){
      cyl(machine,silver,-2.007+a*.057,1.299,1.36,.041,.034,'z',12);
      cyl(machine,ink,-2.007+a*.057,1.299,1.383,.03,.021,'z',12);
    }
    led(-1.889,2.099,1.35,.417,.016,.012);
    decal(machine,grille,-1.887,.785,1.321,.433,.263);
    decal(machine,serial,-1.89,2.551,1.319,.46,.052);
    // Glove-access lower hatch with removable build cartridge behind it.
    box(machine,black,X,.693,-.209,2.371,.217,1.674,.017);
    for(const a of sides){
      box(machine,iron,X+a*1.244,1.501,.291,.144,2.184,1.809,.018);
      box(machine,white,X+a*1.243,1.547,1.203,.151,2.268,.159,.016);
      steel(X+a*1.141,1.593,1.193,.022,2.195,.103);
      box(machine,ink,X+a*1.027,1.766,-.2,.149,1.189,.129,.018);
      box(machine,ice,X+a*1.022,1.733,-.127,.037,.96,.011,0,lamp);
      cyl(machine,gray,X+.49*a,.832,Z,.049,.529);
      cyl(machine,silver,X+.49*a,.812,Z,.081,.086);
    }
    box(machine,gray,X,.939,Z,.914,.405,.866,.044,alloy);
    box(machine,iron,X,.839,Z,.927,.161,.895,.042);
    box(machine,black,X,.939,Z+.443,.461,.156,.025,.011);
    decal(machine,serial,X,.937,Z+.459,.384,.061);
    box(covers,iron,X,.743,1.198,2.348,.728,.181,.043);
    box(covers,white,X,.762,1.272,2.284,.658,.091,.034);
    for(const a of sides){
      const u=X+.589*a;
      cyl(covers,ink,u,.878,1.321,.198,.039,'z',24);
      cyl(covers,silver,u,.878,1.355,.166,.047,'z',24);
      cyl(covers,black,u,.878,1.383,.139,.015,'z',24,.139,enamel);
      cyl(covers,iron,u,.878,1.396,.102,.016,'z',20,.102,enamel);
      for(let j=0;j<8;j++)cyl(covers,gray,u+.184*Math.cos(H*j*.5),.878+.184*Math.sin(H*j*.5),1.344,.011,.008,'z',6);
      box(covers,ink,X+a*1.044,.693,1.32,.066,.23,.059,.012);
    }
    decal(covers,warn,X,.79,1.322,.551,.095);
    box(covers,ink,X,.531,1.32,1.997,.032,.016);
    // Build plane has a replaceable powder cassette inside the recoater track.
    box(machine,iron,X,Y-.061,Z,2.354,.097,1.59,.025);
    box(machine,silver,X,Y-.022,Z,2.064,.029,1.134,.013,alloy);
    box(machine,ink,X,Y-.017,Z,.866,.029,.841,.012);
    box(machine,0xa2a6a5,X,Y-.016,Z,.795,.026,.776);
    const powderPixels=new Uint8Array(256*256*4);
    let rand=9917;
    for(let j=0;j<powderPixels.length;j+=4){
      rand=(1664525*rand+1013904223)>>>0;
      const luminance=116+(rand>>>26);
      powderPixels[j]=luminance+5;powderPixels[j+1]=luminance+1;
      powderPixels[j+2]=luminance;powderPixels[j+3]=255;
    }
    const powder=new T.DataTexture(powderPixels,256,256);
    powder.colorSpace=T.SRGBColorSpace;powder.magFilter=T.LinearFilter;
    powder.generateMipmaps=true;powder.minFilter=T.LinearMipmapLinearFilter;powder.needsUpdate=true;
    const powderFinish=new T.MeshStandardMaterial({map:powder,metalness:.33,roughness:.86});
    put(machine,powderFinish,white,new T.PlaneGeometry(.793,.774),X,Y,Z,-H);
    for(const a of sides){
      box(machine,ink,X+a*.67,Y-.012,Z,.253,.017,.811);
      for(let k=-4;k<=4;k++)steel(X+a*.67+.024*k,Y-.004,Z,.01,.005,.793);
      box(machine,black,X,Y+.017,Z+a*.51,2.198,.057,.071);
      steel(X,Y+.049,Z+a*.51,2.186,.012,.039);
      box(machine,iron,X,Y+.067,Z+a*.547,2.221,.028,.015);
    }
    for(let j=0;j<3;j++){
      box(machine,gray,X,1.432+j*.065,-.603,1.802,.043,.077,0,alloy);
      box(machine,black,X,1.449+j*.065,-.566,1.763,.011,.019);
    }
    box(machine,gray,X,1.888,-.657,1.842,.527,.066,.012);
    decal(machine,grille,X,1.883,-.618,1.608,.392);
    // Six manifold cross-sections. Powder remains in each serpentine channel.
    const fused=group('Fused contours');
    const contour=new T.MeshStandardMaterial({color:0x424b50,roughness:.65,metalness:.47});
    const manifold=polygon(flowPath);
    const channels=polygon([[-.073,-.099],[.074,-.099],[.074,-.014],[-.036,-.014],[-.036,.026],
      [.074,.026],[.074,.101],[-.073,.101],[-.073,.071],[.044,.071],[.044,.056],[-.064,.056],
      [-.064,-.044],[.045,-.044],[.045,-.069],[-.073,-.069]]);
    manifold.holes.push(channels);
    for(const a of sides)for(const d of sides)bore(manifold,.085*a,.11*d,.0065);
    for(const i of [-1,0,1])for(const d of sides){
      put(fused,contour,white,new T.ShapeGeometry(manifold,5),X+i*.245,Y+.0015,Z+d*.169,-H);
    }
    const recoater=group('Recoater');
    box(recoater,iron,0,.074,0,.126,.096,1.125,.012);
    box(recoater,silver,0,.123,0,.114,.024,.971,0,alloy);
    box(recoater,black,0,.019,0,.029,.037,.91);
    box(recoater,amber,0,.14,0,.028,.013,.886);
    for(const a of sides){
      box(recoater,gray,0,.111,.511*a,.192,.125,.124,.012);
      box(recoater,ink,0,.12,.574*a,.118,.054,.011);
      for(const u of sides)cyl(recoater,gray,.065*u,.174,.511*a,.014,.012,'y',6);
    }
    // Optical bench supported from the rear bridge, exposed with the roof off.
    box(machine,iron,X,2.412,-.099,.623,.224,1.196,.017);
    box(machine,silver,X,2.303,Z,.854,.108,.649,.031,alloy);
    box(machine,black,X,2.244,Z,.803,.063,.575,.018);
    cyl(machine,gray,X,2.201,Z,.215,.114,'y',24,.183);
    cyl(machine,black,X,2.132,Z,.173,.038,'y',24,.172,enamel);
    cyl(machine,0x155c6a,X,2.109,Z,.123,.014,'y',26);
    for(const a of sides){
      box(machine,iron,X+a*.309,2.47,Z,.219,.206,.538,.034);
      for(let j=0;j<9;j++)steel(X+.31*a,2.574,Z-.203+.05*j,.184,.018,.017);
      pipe(machine,a>0?bronze:gray,.027,[[X+a*.304,2.532,.154],[X+a*.342,2.721,-.225],
        [X+a*.504,2.733,-.926],[X+a*.574,2.672,-1.23]],12);
      box(machine,ice,X+.916*a,2.323,.381,.069,.032,1.33,0,lamp);
    }
    // Laser-proof door and independent interlocks. Cutaway is a section view.
    box(covers,ink,X,1.168,1.22,2.339,.143,.161,.018);
    box(covers,ink,X,2.315,1.22,2.339,.179,.161,.02);
    window(X,1.73,1.231,2.122,1.011);
    for(const a of sides){
      box(covers,ink,X+a*1.089,1.733,1.216,.151,1.077,.16,.021);
      box(covers,silver,X+a*1.107,1.765,1.349,.052,.573,.056,.011,alloy);
      for(const h of [1.502,2.03])box(covers,iron,X+a*1.107,h,1.319,.069,.069,.092,.008);
      for(let j=0;j<6;j++)box(covers,amber,X+.878*a+j*.022*a,1.171,1.303,.011,.084,.007,0,enamel,0,0,-.376);
    }
    box(covers,white,X,2.604,1.158,2.634,.481,.276,.046);
    box(covers,ink,X,2.591,1.3,2.244,.281,.029,.012);
    decal(covers,logo,X,2.594,1.319,1.839,.211);
    for(const a of sides)led(X+1.241*a,1.694,1.287,.018,1.146,.011);
    for(const a of sides)for(const y of [1.053,2.293]){
      box(machine,iron,X+1.239*a,y,1.287,.111,.143,.014,.006);
      cyl(machine,silver,X+1.239*a,y,1.297,.021,.013,'z',10);
      cyl(machine,black,X+1.239*a,y,1.306,.011,.008,'z',6);
    }
    box(covers,iron,-.584,2.853,-.424,3.251,.112,2.954,.024);
    box(covers,white,-.588,2.924,-.402,3.238,.107,3.137,.029);
    box(covers,ink,X,2.989,.312,2.573,.026,1.37,.009);
    box(covers,iron,X,3.005,.312,2.532,.025,1.323,.008);
    decal(covers,logo,X,3.024,.31,1.986,.225,-H);
    for(const a of sides){
      fan(covers,X+.683*a,2.985,-1.113,.412);
      decal(covers,grille,-1.911,2.987,-.403+.771*a,.351,1.202,-H);
      pipe(machine,gray,.047,[[X+.67*a,2.353,-1.591],[X+.67*a,2.654,-1.591],[X+.56*a,2.716,-.952],[X+.531*a,2.492,-.489]],10);
    }
    // Closed powder circuit. Twin conical vessels feed the dry-break manifold.
    box(machine,iron,1.649,1.157,-.72,1.094,1.555,2.461,.052);
    box(machine,white,1.671,1.072,-.701,1.094,1.37,2.47,.044);
    box(machine,ink,1.66,1.79,-.728,1.137,.123,2.55,.032);
    for(const z of [-1.333,-.225]){
      box(machine,iron,2.224,1.085,z,.012,1.231,1.035);
      box(machine,white,2.234,1.085,z,.013,1.194,.994);
      decal(machine,grille,2.244,1.013,z,.751,.582,0,H);
      cyl(machine,gray,1.655,1.963,z,.129,.268);
      cyl(machine,silver,1.655,2.215,z,.398,.372,'y',28,.104);
      cyl(machine,gray,1.655,2.667,z,.398,.552,'y',28);
      for(const y of [2.417,2.884,2.958])cyl(machine,silver,1.655,y,z,.421,.046,'y',28);
      cyl(machine,emerald,1.655,2.72,z,.403,.079,'y',28,.403,enamel);
      cyl(machine,silver,1.655,3.016,z,.24,.101,'y',28,.389);
      cyl(machine,gray,1.655,3.094,z,.132,.079);
      pipe(machine,silver,.061,[[1.655,3.113,z],[1.53,3.255,z],[1.174,3.271,z],[.922,3.191,z],[.886,2.718,z]],12);
      for(const a of sides){
        cyl(machine,gray,1.655+.343*a,2.173,z,.029,.664);
        box(machine,iron,1.655+.339*a,2.479,z,.07,.084,.078);
      }
    }
    pipe(machine,iron,.054,[[1.962,1.854,-1.335],[2.12,2.11,-1.137],[2.134,2.115,-.48],[1.937,1.835,-.211]],12);
    box(machine,white,1.656,1.047,.522,1.086,1.286,.139,.031);
    box(machine,ink,1.659,1.462,.594,.949,.288,.034,.011);
    decal(machine,supply,1.659,1.458,.614,.836,.16);
    decal(machine,grille,1.66,.911,.597,.874,.471);
    for(const a of sides){
      cyl(machine,gray,1.647+.302*a,1.806,.629,.111,.277,'z',16);
      cyl(machine,ink,1.647+.302*a,1.806,.777,.089,.023,'z',16);
      cyl(machine,silver,1.647+.302*a,1.806,.797,.064,.018,'z',8);
      pipe(machine,iron,.037,[[1.647+.302*a,1.806,.784],[1.647+.302*a,1.562,.922],
        [1.568+.252*a,.814,.915],[1.534+.246*a,.657,.553]],13);
    }
    // Clamped sanitary flanges and pressure readouts on the recovery skid.
    for(const z of [-1.333,-.225]){
      for(let j=0;j<12;j++){
        const a=TAU*j/12;
        cyl(machine,gray,1.655+.382*Math.cos(a),2.992,z+.382*Math.sin(a),.019,.031,'y',6);
      }
      box(machine,iron,2.041,2.645,z,.048,.368,.119,.012);
      box(machine,black,2.068,2.645,z,.011,.327,.093);
      box(machine,emerald,2.075,2.586,z,.007,.166,.051);
      for(let j=-3;j<=3;j++)box(machine,silver,2.081,2.645+.039*j,z+.026,.008,.005,.035,0,alloy);
    }
    for(const a of sides){
      const u=1.655+.29*a;
      cyl(machine,silver,u,2.024,.425,.024,.34);
      cyl(machine,iron,u,2.197,.394,.129,.161,'z',24);
      cyl(machine,silver,u,2.197,.479,.132,.029,'z',24);
      cyl(machine,white,u,2.197,.497,.108,.014,'z',24,.108,enamel);
      for(let j=0;j<13;j++){
        const theta=H*(j/4-1);
        box(machine,j>10?red:ink,u-.084*Math.cos(theta),2.197+.084*Math.sin(theta),.507,
          j%3?.012:.021,.005,.004,0,enamel,0,0,-theta);
      }
      box(machine,red,u+.015*a,2.227,.513,.01,.091,.005,0,enamel,0,0,-a*.457);
      cyl(machine,black,u,2.197,.518,.011,.011,'z',8);
      pipe(machine,gray,.019,[[u,2.196,.345],[u,2.204,.203],[u,2.293,.118],[u,2.428,.027]],7);
      cyl(machine,gray,X+.974*a,1.294,.929,.036,.091,'z',10);
      box(machine,gray,X+.878*a,1.304,.046,.128,.077,.374,.012,alloy);
      for(let j=0;j<6;j++)cyl(machine,gray,X+.875*a,1.198,.165+j*.09,.014,.012,'y',6);
      box(machine,iron,X+.986*a,1.68,-.424,.202,.627,.202,.014);
      for(let j=0;j<8;j++)box(machine,gray,X+.986*a,1.486+j*.056,-.315,.162,.016,.026,0,alloy);
      cyl(machine,gray,X+.741*a,1.687,-.482,.026,.98);
      for(const d of sides)cyl(machine,silver,X+.741*a,1.687+d*.347,-.482,.044,.036);
    }
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      cyl(machine,silver,X+.241*Math.cos(a),2.204,Z+.241*Math.sin(a),.016,.025,'y',6);
    }
    // The normally invisible optical path is shown only in a sectional view.
    const laser=group('Optical path'),spot=group('Melt pool');
    const beam=new T.MeshBasicMaterial({color:0xffc277,transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending});
    cyl(laser,white,0,0,0,.0018,1,'y',6,.0026,beam);
    cyl(spot,0xffae32,0,.003,0,.017,.004,'y',14,.016,lamp);
    cyl(spot,0xfffed9,0,.007,0,.009,.008,'y',12,.009,lamp);
    const pixels=new Uint8Array(64*64*4);
    for(let j=0;j<4096;j++){
      const r=Math.hypot((j%64)-31.5,Math.floor(j/64)-31.5)/32;
      pixels.set([255,106,14,Math.round(220*(1-clip(r))**3)],j*4);
    }
    const glow=new T.DataTexture(pixels,64,64);glow.needsUpdate=true;glow.magFilter=T.LinearFilter;
    const aura=new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    put(spot,aura,white,new T.PlaneGeometry(.33,.33),0,.008,0,-H);
    put(spot,aura,white,new T.PlaneGeometry(.16,.16),0,.019,0);
  }
  for(const [p,pool] of batches){
    for(const [m,geos] of pool){
      const geometry=mergeGeometries(geos,false),count=instanceCounts.get(p);
      geometry.computeBoundingSphere();
      const mesh=count?new T.InstancedMesh(geometry,m,count):new T.Mesh(geometry,m);
      mesh.receiveShadow=m===enamel||m===alloy;
      // Large merged shells cast shadows. Millimetre details stay in the main pass.
      mesh.castShadow=mesh.receiveShadow&&m===enamel&&(p===machine||p===covers);
      if(count){
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.boundingSphere=new T.Sphere(V(0,1.64,.41),2.915);
      }
      p.add(mesh);
    }
  }
  return root;
}

// Each assembled bank shares immutable geometry with its neighbours. Signals,
// gantry transforms, and the current fusion layer belong to this instance.
export function buildPowder(kind){
  const metal=kind==='metal';
  if(!cache.has(metal))cache.set(metal,bank(metal));
  const root=cache.get(metal).clone(true),find=name=>root.getObjectByName(name);
  const covers=find('Exterior'),indicator=find('Status').children[0];
  const status=indicator.material=indicator.material.clone();
  const progressBar=new T.Mesh(new T.BoxGeometry(2.905,.026,.008).translate(1.4525,0,0),status);
  progressBar.position.set(-1.4525,.284,1.192);
  progressBar.name='Job progress';root.add(progressBar);
  const lights={idle:0x75afd9,running:0x00edbb,setup:0xffa230,fault:0xff3429};
  let previous='',lastTime=0,lastPhase=.38;
  let move;
  if(metal){
    const recoater=find('Recoater'),laser=find('Optical path'),spot=find('Melt pool');
    const print=find('Fused contours').children[0];
    // drawRange is per geometry; clone the small section only.
    print.geometry=print.geometry.clone();
    const outline=print.geometry.attributes.position.count/6;
    const origin=V(-.35,2.11,.4),dir=V(),up=V(0,1,0);
    const X=-.35,Y=1.19,Z=.4;
    move=(t,phase,mode,section)=>{
      const running=mode==='running', setup=mode==='setup';
      const u=(t%8)/8;
      const scan=clip(u/.675),station=Math.min(5,Math.floor(scan*6)),local=scan*6-station;
      const expose=running&&scan<1&&local<.966;
      const stroke=setup?smooth(phase*1.9)-smooth((phase-.52)*2.1)
        :smooth((u-.688)/.164)-smooth((u-.863)/.133);
      recoater.position.set(X-.883+1.766*stroke,Y,Z);
      const [sx,sz]=flowAt(local*3),offset=.956-.039*Math.floor(local*3);
      spot.position.set(X+(Math.floor(station/2)-1)*.245+sx*offset,Y,
        Z+(station%2?.169:-.169)+sz*offset);
      spot.visible=expose;laser.visible=section&&expose;
      {
        dir.subVectors(spot.position,origin);
        laser.scale.y=dir.length();
        laser.quaternion.setFromUnitVectors(up,dir.normalize());
        laser.position.lerpVectors(origin,spot.position,.5);
      }
      const count=setup?0:mode==='idle'?6:scan<1?station+smooth(local*1.15):6;
      // Once the blade crosses a column the new layer hides its two sections.
      const skipped=u>.688&&mode!=='idle'&&!setup?(u>.786?6:u>.772?4:u>.756?2:0):0;
      print.geometry.setDrawRange(skipped*outline,Math.max(0,Math.ceil((count-skipped)*outline/3)*3));
    };
  }else{
    const beams=find('Crossbars').children[0],heads=find('Tools').children[0],parts=find('Prints').children[0],tops=find('Bosses').children[0];
    const matrix=new T.Matrix4();
    move=(t,phase,mode)=>{
      const setup=mode==='setup',park=setup||mode==='idle';
      parts.visible=!setup;tops.visible=!setup&&phase>19/24;
      for(let i=0;i<6;i++){
        const x=(i%3-1)*1.445,y=.817+Math.floor(i/3)*1.36;
        const progress=clip(phase);
        const h=setup?0:.001+.024*progress;
        const cycle=t*(.982+i*.029)+i*.387;
        const k=cycle-Math.floor(cycle),side=Math.floor(cycle)%2===0?-1:1;
        const [u,v]=coverAt(Math.min(1,k/.82));
        const cross=smooth((k-.82)/.18);
        const a=TAU*Math.min(1,k/.82),ring=smooth((progress-.785)/.02);
        const localX=.955*u*(1-ring)+.017*Math.cos(a)*ring;
        const localZ=.955*v*(1-ring)+.017*Math.sin(a)*ring;
        const dx=park?.321:side*.097*(1-2*cross)+localX,dz=park?-.313:localZ;
        const lift=h+(park?.067:.016*Math.sin(Math.PI*cross));
        for(let j=0;j<2;j++){
          const u=x+(j?1:-1)*.097;
          parts.setMatrixAt(2*i+j,matrix.makeScale(1,Math.max(.0001,Math.min(.02,h))/.8,1).setPosition(u,y,.56));
          tops.setMatrixAt(2*i+j,matrix.makeScale(1,Math.max(.0001,h-.02),1).setPosition(u,y+.02,.56));
        }
        beams.setMatrixAt(i,matrix.makeTranslation(x,y,.56+dz));
        heads.setMatrixAt(i,matrix.makeTranslation(x+dx,y+lift,.56+dz));
      }
      for(const m of [beams,heads,parts,tops])m.instanceMatrix.needsUpdate=true;
    };
  }
  function update(t,s={}){
    const mode=s.mode||'idle',section=!!s.cutaway;
    covers.visible=!section;
    if(mode==='running'||mode==='setup'){
      lastTime=t;lastPhase=clip(s.phase??.38);
    }
    progressBar.visible=mode!=='idle'&&lastPhase>.0001;
    progressBar.scale.x=Math.max(.0001,lastPhase);
    status.color.set(lights[mode]??lights.idle);
    if(mode==='fault'&&Math.sin(t*9)<0)status.color.multiplyScalar(.14);
    if(mode!==previous||mode==='running'||mode==='setup'||section!==root.userData.cutaway){
      move(lastTime,lastPhase,mode,section);
      previous=mode;root.userData.cutaway=section;
    }
  }
  update(0);
  return {root,update};
}
