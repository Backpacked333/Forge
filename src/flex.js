import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI, half=pi/2, tau=2*pi, {sin,cos,atan2,hypot}=Math, sides=[-1,1]
const V=T.Vector3
const step=(x,l,h)=>T.MathUtils.smoothstep(x,l,h)
const white=0xe1e8e9, pale=0xaab9c0, steel=0x748793, silver=0xc5d1db, dark=0x2d3a44, graphite=0x1b252e, black=0x10171b
const aqua=0x00b9a6, blue=0x137c9c, amber=0xffaf21, red=0xcf2923, mint=0x77fff0
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.38})
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.78})
const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.14,depthWrite:false,roughness:.21,metalness:.16,side:T.DoubleSide})
glass.forceSinglePass=true
const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
const group=(parent,name,x=0,y=0,z=0)=>{
  const o=new T.Group(); o.name=name; o.position.set(x,y,z); if(parent)parent.add(o); return o
}

// A shared decal sheet keeps the printed panels and HMI readable in closeups.
let atlas
function labels(){
  if(atlas||typeof document==='undefined')return atlas
  const canvas=document.createElement('canvas')
  canvas.width=2048; canvas.height=1024
  const ctx=canvas.getContext('2d')
  if(!ctx?.fillText)return
  const ink='#13202a', sea='#00cdb4', bright='#f5fafb', grey='#899ea9'
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const txt=(s,x,y,size,c,w=950)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px Arial, sans-serif';ctx.fillText(s,x,y,w)}
  for(const [i,s] of ['METROLOGY','SURFACE FINISH','ASSEMBLY'].entries()){
    let y=i*256
    rect(0,y,1024,256,ink)
    rect(0,y,22,256,sea)
    txt('FORGE',59,y+154,115,bright,405)
    txt(s,517,y+144,54,bright,473)
    rect(516,y+168,462,6,sea)
  }
  rect(0,768,1024,256,'#e1e8e9')
  txt('F O R G E',84,970,192,ink,859)
  const x=1024
  rect(x,0,1024,640,ink)
  txt('FORGE',x+39,85,51,bright)
  txt('AXIS   CONTROL',x+631,79,37,grey)
  rect(x+37,117,950,4,sea)
  for(let i=0;i<6;i++){
    txt('J'+(i+1),x+40,190+i*70,33,grey)
    rect(x+126,167+70*i,326,18,'#344652')
    rect(x+126,167+70*i,74+[192,148,16,212,105,197][i],18,sea)
    rect(x+520,163+70*i,450,3,'#344652')
    for(let j=0;j<30;j++)rect(x+520+j*15,189+70*i-35*Math.sin(.16*j+i),16,5,i%2?grey:sea)
  }
  rect(x,640,1024,128,'#11202b')
  for(let i=0;i<96;i++)rect(x+28+i*6,658,1+(i*37%5),86,bright)
  txt('F  /  CELL',x+664,722,52,bright)
  rect(x,768,1024,256,'#ffb520')
  for(let i=-2;i<=7;i++)for(let j=0;j<256;j++){
    let st=i*160+j*.63
    if(st+78>0&&st<1024)rect(x+Math.max(0,st),768+j,Math.min(1024,st+78)-Math.max(0,st),1,ink)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  atlas=new T.MeshStandardMaterial({map,vertexColors:true,metalness:.11,roughness:.47})
  return atlas
}

export function buildFlex(kind){
  const check=kind==='inspect', wash=kind==='finish'
  const root=group(null,'FORGE / '+kind)
  const fixed=group(root,'Plinth & tooling')
  fixed.scale.setScalar(.001)
  const skins=group(fixed,'Service doors'), shield=group(fixed,'Safety enclosure')
  const signal=new T.MeshStandardMaterial({vertexColors:true,emissiveIntensity:1.6})
  const table=new Map(), callbacks=[]
  function add(p,color,g,x,y,z,rot,m=paint){
    if(g.index)g=g.toNonIndexed()
    if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    g.translate(x,y,z)
    const data=new Float32Array(g.attributes.position.count*3)
    const c=new T.Color(color)
    for(let i=0;i<data.length;i+=3)c.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    if(!table.has(p))table.set(p,new Map())
    const pool=table.get(p)
    if(!pool.has(m))pool.set(m,[])
    pool.get(m).push(g)
  }
  const box=(p,c,x,y,z,w,h,d,r=0,rot=null,m)=>add(p,c,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,rot,m)
  const cyl=(p,c,x,y,z,r,h,n=12,top=r,rot=null,m)=>add(p,c,new T.CylinderGeometry(top,r,h,n),x,y,z,rot,m)
  const disc=(p,c,x,y,z,r,h,n=12,m)=>cyl(p,c,x,y,z,r,h,n,r,[half,0,0],m)
  const rod=(p,c,a,b,r,n=7,m)=>{
    const u=new V(...a), v=new V(...b), d=v.clone().sub(u), mid=u.lerp(v,.5)
    const g=new T.CylinderGeometry(r,r,d.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()))
    add(p,c,g,mid.x,mid.y,mid.z,null,m)
  }
  const hose=(p,c,pts,r,n=10)=>add(p,c,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),n,r,6),0,0,0)
  function tag(p,i,x,y,z,w,h,top=false){
    const m=labels(); if(!m)return
    const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
    const [a,b,d,e]=i<=3?[0,256*i,1024,256]:[[1024,0,1024,640],[1024,640,1024,128],[1024,768,1024,256]][i-4]
    for(let j=0;j<uv.count;j++)uv.setXY(j,(a+4+(d-8)*uv.getX(j))/2048,1-(b+4+(e-8)*(1-uv.getY(j)))/1024)
    add(p,0xffffff,geo,x,y,z,top?[-half,0,0]:null,m)
  }
  function slab(p,x,y,z,w,d){
    box(p,dark,x,y+20,z,w,40,d,7)
    box(p,silver,x,y+45,z,w-12,10,d-12)
    for(let i of sides)for(let j of sides) cyl(p,graphite,x+i*(w/2-33),y+54,z+j*(d/2-33),10,8,6)
  }
  // One self-contained material transfer bench and its below-deck pump bank.
  const W=check?3400:3640, front=check?1090:1160, rear=-1790
  const label=check?0:wash?1:2
  for(let i of sides) for(let j of sides){
    const x=i*(W/2-172),z=j===1?front-180:rear+175
    cyl(fixed,black,x,31,z,89,62)
    cyl(fixed,steel,x,82,z,53,42)
    box(fixed,dark,x,422,z,166,677,161,10)
  }
  box(fixed,graphite,0,148,-321,W-208,126,2720,19)
  box(fixed,dark,0,469,-718,W-160,514,1910)
  box(fixed,steel,0,752,-322,W-95,75,2800)
  for(const i of sides){
    box(fixed,pale,i*(W/2-80),471,-283,61,591,2677)
    for(let k=0;k<7;k++)box(fixed,graphite,i*(W/2-49),347+34*k,-813,3,14,960)
    for(let k=0;k<2;k++){
      const x=i*(370+665*k)
      cyl(fixed,steel,x,444,614,144,441)
      cyl(fixed,dark,x,425,614,147,95)
      cyl(fixed,aqua,x,468,614,151,24)
      cyl(fixed,silver,x,674,614,104,38)
      hose(fixed,k?black:blue,[[x,677,614],[x,705,737],[x+i*163,691,875],[x+i*192,322,882],[x+i*285,238,739]],16)
    }
  }
  const dz=front-78
  for(let i=0;i<4;i++){
    const x=(i-1.5)*(W-240)/4
    box(skins,i===0?dark:white,x,465,dz,(W-240)/4-9,555,52,12)
    box(skins,graphite,x,656,dz+32,260,29,29)
    box(skins,silver,x,662,dz+51,251,16,14)
    if(!i)for(let j=0;j<8;j++)box(skins,black,x,295+32*j,dz+27,431,15,4)
  }
  box(fixed,graphite,0,829,(front+rear)/2,W,146,front-rear,23)
  box(fixed,check?dark:pale,0,908,(front+rear)/2,W-18,32,front-rear-20,6)
  box(fixed,aqua,0,788,front, W-98,13,3)
  tag(skins,label,-408,436,dz+27,655,165)
  tag(skins,5,1171,285,dz+27,344,43)
  // Operator console, status beacon, selectors and E-stop.
  const cx=W/2+135
  box(fixed,dark,cx-194,754,701,423,81,115)
  cyl(fixed,steel,cx,1037,701,43,581)
  box(fixed,white,cx,1421,701,397,401,87,21)
  box(fixed,graphite,cx,1468,749,365,244,17)
  tag(fixed,4,cx,1468,759,339,215)
  disc(fixed,amber,cx+112,1288,750,48,30)
  disc(fixed,red,cx+112,1288,777,34,44)
  for(let i=0;i<3;i++)disc(fixed,[aqua,black,steel][i],cx-128+i*68,1288,754,22,20)
  const sx=W/2-140
  cyl(fixed,graphite,sx,1827,-1462,32,1810)
  cyl(fixed,silver,sx,2740,-1462,66,85)
  cyl(fixed,0xffffff,sx,2877,-1462,63,195,16,63,null,signal)
  for(let i=0;i<4;i++)cyl(fixed,graphite,sx,2781+64*i,-1462,65,10)
  box(fixed,0xffffff,cx-60,1615,745,212,9,3,0,null,signal)
  if(!check){
    // Framed clear polycarbonate doors and rear utility spine.
    for(let i of sides){
      const x=i*(W/2-60)
      box(fixed,steel,x,1658,-1670,82,1470,78,7)
      box(shield,dark,x,1595,1052,60,1340,54)
      box(shield,steel,x,2268,-308,60,59,2770)
      box(shield,0x8bbfce,x,1593,-301,8,1299,2630,0,null,glass)
      box(shield,steel,i*1664,1585,1053,31,1264,29)
      box(shield,graphite,i*1634,1483,1091,28,279,48)
    }
    box(fixed,dark,0,1472,-1681,W-122,1109,112,20)
    for(let k=0;k<7;k++)box(fixed,steel,0,1040+137*k,-1616,W-205,18,24)
    box(fixed,white,0,2276,-1668,W-27,173,190,24)
    box(fixed,0xdeffff,0,2183,-1626,W-260,18,74,0,null,glow)
    box(shield,0x97c9db,0,1585,1052,W-145,1260,6,0,null,glass)
    tag(fixed,label,0,2277,-1571,660,141)
    tag(fixed,3,0,2363.2,-1668,618,145,true)
    box(shield,graphite,0,2235,1051,W-57,62,72)
    box(shield,steel,0,949,1054,W-120,41,68)
    tag(shield,6,0,951,1089,427,32)
  }

  // Six-axis robot with explicit yaw, two-link inverse kinematics and an
  // independently level tool. All joint transforms are deterministic on seek.
  function arm(x,z,L,R,type){
    const drive=type==='drive', large=type==='wash'
    const base=group(fixed,'Robot base',x,1295,z)
    const yaw=group(base,'Turntable'), upper=group(yaw,'Shoulder'), lower=group(upper,'Elbow',L)
    const tool=group(base,'Level wrist')
    const h=drive?423:large?377:316
    cyl(base,graphite,0,-350,0,226,42,20)
    cyl(base,steel,0,-313,0,200,32,20)
    cyl(base,white,0,-258,0,191,83,20,159)
    cyl(base,dark,0,-208,0,163,20,20)
    cyl(base,aqua,0,-189,0,160,18,20)
    cyl(yaw,white,0,-124,0,157,110,20,131)
    box(yaw,white,0,-36,0,243,190,266,41)
    for(let i=0;i<8;i++)cyl(base,black,207*cos(i*pi/4),-323,207*sin(i*pi/4),11,12,6)
    function link(g,len,w,s){
      box(g,white,len*.50,0,s,len*.99,w*1.79,w*1.63,36)
      box(g,pale,len*.5,-w*.73,s,len*.65,31,w*1.56,9)
      for(let i of sides){
        box(g,dark,len*.5,0,s+i*w*.815,len*.58,w*.87,4)
        box(g,aqua,len*.38,-w*.20,s+i*(w*.815+3),len*.27,9,4)
        for(let k=0;k<4;k++)box(g,steel,len*.65-k*19,w*.01,s+i*(w*.815+4),8,w*.49,4)
      }
      hose(g,black,[[29,w*.81,s],[94,w*1.52,s],[len*.48,w*1.40,s],[len-87,w*1.61,s],[len-22,w*.94,s]],15,12)
      box(g,dark,len*.49,w*1.18,s,51,w*.59,47)
      disc(g,white,0,0,0,w*1.21,303,18)
      for(let i of sides){
        disc(g,graphite,0,0,i*157,w*.97,25,18)
        disc(g,aqua,0,0,i*173,w*.82,12,18)
        disc(g,silver,0,0,i*185,w*.68,19,18)
        disc(g,pale,0,0,i*197,w*.4,7,14)
      }
    }
    link(upper,L,104,-65)
    link(lower,R,83,53)
    disc(lower,graphite,R,0,0,93,184,16)
    for(let i of sides)disc(lower,silver,R,0,i*99,76,22,16)
    cyl(tool,white,0,h-89,0,78,145,18,85)
    cyl(tool,graphite,0,h-166,0,79,28,18)
    cyl(tool,aqua,0,h-189,0,73,16,18)
    if(drive){
      cyl(tool,dark,0,157,0,62,146,16)
      cyl(tool,silver,0,72,0,33,39,12)
      cyl(tool,graphite,0,39,0,19,28,12)
      cyl(tool,silver,0,13,0,8,26,8)
    }else{
      const w=large?196:150
      box(tool,graphite,0,h-224,0,w+84,60,92,9)
      for(let i of sides){
        const a=i*(w/2+12)
        box(tool,steel,a,h/2-128,0,24,h-220,59)
        box(tool,black,a,7,0,26,29,62)
        box(tool,aqua,a,23,0,25,6,60)
      }
    }
    return (tx,y,tz)=>{
      const dx=tx-x,dz=tz-z,u=hypot(dx,dz),v=y+h-1295
      const q=-Math.acos(T.MathUtils.clamp((u*u+v*v-L*L-R*R)/(2*L*R),-1,1))
      yaw.rotation.y=-atan2(dz,dx)
      upper.rotation.z=atan2(v,u)-atan2(R*sin(q),L+R*cos(q))
      lower.rotation.z=q
      tool.position.set(dx,y-1295,dz)
    }
  }
  // Stations operate on a compact batch of precision machined carrier plates.
  function carrier(p,x,y,z,w=196,d=136,h=52,full=false){
    box(p,silver,x,y+h/2,z,w,h,d,full?5:0,null,(check||wash)?metal:paint)
    cyl(p,graphite,x,y+h+.6,z,w*.159,1.2,16)
    cyl(p,black,x,y+h+1.31,z,w*.126,.4,16)
    for(const i of sides)for(const j of sides)cyl(p,dark,x+i*w*.371,y+h+.62,z+j*d*.333,w*.043,1.25,7)
  }
  // Timed movements include lift, horizontal transit and vertical placement.
  function interpolate(key,t){
    let i=1
    while(i<key.length-1&&t>key[i][0])i++
    const a=key[i-1],b=key[i],k=step(t,a[0],b[0])
    return [1,2,3].map(j=>a[j]+(b[j]-a[j])*k)
  }
  if(check){
    const gantry=group(fixed,'Longitudinal bridge')
    const trolley=group(gantry,'Air bearing carriage')
    const probe=group(trolley,'Retracting quill')
    const fan=group(probe,'Optical scan')
    const bed=group(fixed,'Pallet shuttle')
    box(fixed,graphite,0,987,-348,3110,126,2470,14)
    for(let ix=-5;ix<=5;ix++)for(let iz=-7;iz<=4;iz++){
      if(Math.abs(ix)<3&&iz>-4)continue
      cyl(fixed,steel,ix*212,1050.6,iz*183,11,1.2,6)
      cyl(fixed,black,ix*212,1051.5,iz*183,7,1.2,6)
    }
    for(let i of sides){
      const x=i*1418
      box(fixed,steel,x,1061,-348,152,25,2387)
      box(fixed,silver,x,1083,-348,97,20,2371)
      box(fixed,dark,x,1094,-348,17,3,2367)
      box(fixed,dark,i*360,1073,68,77,46,1547)
      box(fixed,silver,i*360,1106,68,57,21,1547)
      box(gantry,white,x,1185,-188,243,185,748,38)
      box(gantry,dark,x,1149,-188,247,26,734)
      box(gantry,pale,x,1740,-228,231,1006,336,36)
      box(gantry,white,x,1765,-134,243,985,224,32)
      box(gantry,graphite,x,1740,-20,132,811,14)
      box(gantry,aqua,x,1741,-12,16,770,3)
      for(let j=0;j<6;j++)box(gantry,steel,x,2030-44*j,-10,77,16,10)
    }
    // A closely spaced rack of interchangeable styli and a reference ball.
    box(fixed,steel,0,1095,-1203,1370,90,236,13)
    for(let j=-3;j<=3;j++){
      cyl(fixed,dark,j*175,1163,-1203,58,46)
      cyl(fixed,silver,j*175,1216,-1203,44,61)
      cyl(fixed,black,j*175,1265,-1203,32,39)
      cyl(fixed,white,j*175,1321,-1203,7,76,8)
      add(fixed,red,new T.SphereGeometry(11,8,5),j*175,1361,-1203)
    }
    cyl(fixed,steel,-894,1084,42,106,68)
    cyl(fixed,pale,-894,1190,42,30,151)
    add(fixed,white,new T.SphereGeometry(62,18,10),-894,1302,42)
    box(gantry,white,0,2376,-251,3116,326,354,37)
    box(gantry,graphite,0,2283,-77,3047,95,27)
    box(gantry,silver,0,2283,-61,3035,34,9)
    tag(gantry,3,-909,2446,-71,691,161)
    tag(gantry,3,-897,2539.3,-251,737,184,true)
    box(trolley,dark,0,2397,12,434,531,238,47)
    box(trolley,white,0,2397,155,458,502,183,36)
    box(trolley,graphite,0,2381,248,345,117,10)
    box(trolley,0xffffff,0,2381,254,243,15,4,0,null,signal)
    box(probe,steel,0,1021,0,172,1530,172,9,null,metal)
    box(probe,pale,0,1016,87,82,1511,5)
    box(probe,dark,0,1786,0,185,26,185,6)
    cyl(probe,dark,0,307,0,123,111,20)
    cyl(probe,white,0,213,0,102,101,20)
    cyl(probe,aqua,0,156,0,99,14,20)
    cyl(probe,graphite,0,120,0,37,63,18,99)
    cyl(probe,silver,0,85,0,35,41,18)
    cyl(probe,white,0,39,0,8,61,10)
    add(probe,red,new T.SphereGeometry(12,14,8),0,12,0)
    box(probe,black,80,141,0,57,84,113,13)
    box(probe,mint,80,98,0,35,4,92,0,null,glow)
    box(bed,steel,0,1132,0,939,32,573,7)
    box(bed,dark,0,1161,0,925,26,560,4)
    for(let j=-1;j<=1;j++)for(let i=0;i<4;i++){
      const x=(i-1.5)*214,z=j*167
      carrier(bed,x,1174,z,184,127,54)
      for(let k of sides)box(bed,steel,x+k*95,1189,z,15,30,64)
    }
    // The line scanner sweeps the whole tray before switching to point probing.
    const laser=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
    laser.forceSinglePass=true
    const g=new T.PlaneGeometry(1,1),p=g.attributes.position
    p.setXYZ(0,0,290,-42);p.setXYZ(1,0,290,42);p.setXYZ(2,0,0,-250);p.setXYZ(3,0,0,250)
    add(fan,0x00fce6,g,80,-190,0,null,laser)
    box(fan,mint,80,-187,0,8,4,495,0,null,glow)
    const path=[[0,-520,1418,0],[.05,-520,1418,0],[.38,360,1418,0]]
    for(const [i,x,z] of [[0,270,167],[1,51,-167],[2,-163,0],[3,-377,167]]){
      const t=.38+i*.14
      path.push([t+.042,x,1360,z],[t+.087,x,1228,z],[t+.103,x,1228,z],[t+.14,x,1360,z])
    }
    path.push([1,-520,1418,0])
    callbacks.push((u,s)=>{
      const [x,y,z]=interpolate(path,u)
      trolley.position.x=x; probe.position.y=y; gantry.position.z=z
      fan.visible=s.mode==='running'&&u>.05&&u<.38
      laser.opacity=.22+.10*(.5+.5*sin(u*290))
      bed.position.z=s.mode==='setup'?422:0
    })
  }else if(wash){
    const robot=arm(-824,-523,1036,944,'wash')
    const brush=group(fixed,'Rotary deburring head',589,1142,-242)
    const spray=group(fixed,'Rinse jets',-175,929,64)
    const load=group(fixed,'Gripped carrier')
    carrier(load,0,-26,0,196,136,52,true)
    // Socket nests flank the circular return basin.
    for(let i of sides){
      slab(fixed,i*601,924,694,599,427)
      box(fixed,graphite,i*601,1006,694,310,64,251,10)
      for(let j of sides)box(fixed,steel,i*601,1045,694+j*92,264,32,32)
    }
    const basin=group(fixed,'Recirculation basin',-175,924,64)
    cyl(basin,steel,0,75,0,364,150,36)
    cyl(basin,graphite,0,151,0,328,6,36)
    cyl(basin,0x295768,0,154,0,275,5,36)
    for(let i=0;i<24;i++){
      const a=i*tau/24
      box(basin,silver,311*sin(a),155,311*cos(a),27,10,103,0,[0,a,0])
    }
    for(let i of sides)for(let j of sides){
      const x=i*241,z=j*241
      cyl(basin,dark,x,212,z,32,196)
      rod(basin,steel,[x,310,z],[x*.72,287,z*.72],20)
      rod(basin,blue,[x*.75,289,z*.75],[x*.63,278,z*.63],21)
      for(let n=-2;n<=2;n++)rod(spray,n?0x65bde3:0xe1f9ff,[x*.63,272,z*.63],[i*82+n*8,251,j*53+n*6],2.2,5,glow)
    }
    // Rebound droplets follow staggered parabolas into the drained basin.
    const drops=72, coordinates=new Float32Array(drops*6)
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.BufferAttribute(coordinates,3).setUsage(T.DynamicDrawUsage))
    const splash=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xc1f5ff,transparent:true,opacity:.78,depthWrite:false}))
    splash.frustumCulled=false
    spray.add(splash)
    function rinse(u){
      for(let i=0;i<drops;i++){
        const a=tau*i/drops,t=(i*.618+u*63)%1
        const dx=cos(a),dz=sin(a),reach=97+42*cos(i*7)
        for(let j=0;j<2;j++){
          const q=t+j*.049,r=70+q*reach,n=6*i+3*j
          coordinates[n]=dx*r
          coordinates[n+1]=250+q*(120+65*sin(19*i))*(1-q)-99*q*q
          coordinates[n+2]=dz*r
        }
      }
      geom.attributes.position.needsUpdate=true
    }
    cyl(fixed,white,589,994,-242,294,140,26)
    cyl(fixed,steel,589,1076,-242,278,35,26)
    cyl(brush,graphite,0,-29,0,252,38,28)
    cyl(brush,0x536475,0,14,0,235,51,32)
    for(let i=0;i<28;i++){
      const a=i*tau/28
      box(brush,i%7?steel:aqua,143*sin(a),39,143*cos(a),13,5,166,0,[0,a+.22,0])
    }
    cyl(brush,dark,0,39,0,47,5,12)
    // Filtration and extraction pumps.
    for(let j=0;j<3;j++){
      const x=324+377*j
      cyl(fixed,steel,x,1245,-1185,133,639,16)
      cyl(fixed,dark,x,1513,-1185,148,82,16)
      cyl(fixed,white,x,1622,-1185,111,146,16)
      cyl(fixed,aqua,x,1665,-1185,114,34,16)
      disc(fixed,dark,x,1476,-1063,84,43,16)
      disc(fixed,white,x,1476,-1037,70,11,16)
      box(fixed,red,x+4,1487,-1028,7,86,4,0,[0,0,j*.7-.7])
      hose(fixed,black,[[x,1690,-1185],[x,1875,-1237],[x,1880,-1523],[x,1575,-1539]],23)
    }
    for(let i of sides){
      box(fixed,dark,i*1462,961,-64,337,75,1292,16)
      for(let j=0;j<15;j++)box(fixed,steel,i*1462,1002,-641+82*j,312,11,39)
    }
    // Slotted extraction hood and a pair of return ducts behind the arm.
    box(fixed,dark,-826,1486,-1428,1160,802,351,28)
    box(fixed,steel,-826,1516,-1249,1040,661,27,10)
    for(let j=0;j<14;j++)box(fixed,graphite,-826,1245+j*42,-1229,962,25,21)
    for(let j=0;j<2;j++){
      const x=-1144+j*612
      cyl(fixed,pale,x,1988,-1449,103,201,16)
      for(let i=0;i<7;i++)cyl(fixed,dark,x,1899+i*27,-1449,113,11,16)
      cyl(fixed,white,x,2124,-1449,134,77,16)
      cyl(fixed,graphite,x,2166,-1449,95,10,16)
    }
    const path=[
      [0,-601,1325,694],[.066,-601,1064,694],[.11,-601,1064,694],[.18,-601,1438,694],
      [.25,-175,1438,64],[.32,-175,1159,64],[.38,-135,1159,82],[.43,-185,1159,51],[.49,-175,1438,64],
      [.57,549,1438,-242],[.62,549,1209,-242],[.71,676,1209,-242],[.76,589,1378,-242],
      [.83,601,1378,694],[.88,601,1064,694],[.92,601,1064,694],[.96,601,1395,694],[1,-601,1325,694]
    ]
    callbacks.push((u,s)=>{
      const pos=interpolate(path,u)
      robot(...pos)
      load.position.set(...(u<.11?[-601,1064,694]:u>.88?[601,1064,694]:pos))
      spray.visible=s.mode==='running'&&u>.31&&u<.435
      if(spray.visible)rinse(u)
      brush.rotation.y=tau*20*u
    })
  }else{
    const left=arm(-1127,-139,866,775,'pick')
    const right=arm(1127,-139,866,775,'drive')
    const cap=group(fixed,'Drive housing')
    cyl(cap,white,0,0,0,75,54,24,71)
    cyl(cap,aqua,0,23,0,72,9,24)
    cyl(cap,steel,0,32,0,44,14,24)
    cyl(cap,dark,0,41,0,29,8,16)
    const nest=group(fixed,'Assembly pallet')
    box(fixed,graphite,0,949,27,762,50,1811,11)
    for(let i of sides){
      box(fixed,steel,i*269,987,27,96,28,1750)
      box(fixed,silver,i*269,1014,27,47,27,1740)
      slab(fixed,i*849,924,628,767,586)
      for(let j=-1;j<=1;j++)for(let k=0;k<2;k++){
        const x=i*(830-j*214),z=524+k*219
        box(fixed,graphite,x,986,z,198,25,198,6)
        if(i===-1){
          if(j===1&&k===0)continue
          cyl(fixed,pale,x,1027,z,75,54,16,71)
          cyl(fixed,aqua,x,1054,z,70,5,16)
          cyl(fixed,dark,x,1059,z,32,9)
        }else{
          for(let m of sides)for(let n of sides){
            cyl(fixed,silver,x+42*m,1013,z+42*n,27,31,8)
            cyl(fixed,black,x+42*m,1029,z+42*n,14,3,6)
          }
        }
      }
    }
    slab(nest,0,1028,0,670,452)
    cyl(nest,graphite,0,1108,0,178,61,20)
    cyl(nest,steel,0,1159,0,124,51,20)
    cyl(nest,dark,0,1197,0,114,36,20)
    carrier(nest,0,1215,0,277,210,59,true)
    for(let i of sides){
      box(nest,steel,217*i,1127,0,98,98,162,11)
      box(nest,dark,201*i,1189,0,158,41,78,6)
      cyl(nest,silver,227*i,1219,0,25,24,8)
    }
    // Rear accumulation feeders.
    for(let i of sides){
      const x=i*791
      box(fixed,steel,x,1010,-1197,1253,170,604,16)
      for(let j of sides)box(fixed,graphite,x,1137,-1197+j*245,1249,103,54)
      for(let j=0;j<12;j++)disc(fixed,silver,x-568+j*103,1107,-1197,46,430,8)
      for(let j of sides){
        box(fixed,dark,x+j*278,1189,-1197,455,72,385)
        carrier(fixed,x+j*278,1225,-1197)
      }
    }
    const p1=[ [0,-616,1316,524],[.08,-616,1026,524],[.11,-616,1026,524],[.17,-616,1468,524],[.25,0,1468,196],[.32,0,1301,196],[.36,0,1301,196],[.43,0,1490,196],[.55,-578,1486,500],[1,-616,1316,524] ]
    const p2=[ [0,620,1310,531],[.30,620,1310,531],[.37,658,1029,566],[.43,658,1454,566],[.54,103,1454,126] ]
    for(let i=0;i<4;i++){
      const t=.54+.087*i,x=[103,-103,-103,103][i],z=[126,266,126,266][i]
      p2.push([t+.02,x,1397,z],[t+.043,x,1278,z],[t+.06,x,1278,z],[t+.087,x,1397,z])
      cyl(nest,steel,x,1276,z-196,11,5,10)
      cyl(nest,black,x,1278,z-196,6,2,6)
    }
    p2.push([.94,620,1410,531],[1,620,1310,531])
    callbacks.push((u,s)=>{
      left(...interpolate(p1,u)); right(...interpolate(p2,u))
      nest.position.z=196+(s.mode==='setup'?356:360*step(u,.91,1))
      cap.position.set(...(u<=.11?[-616,1026,524]:u>=.32?[0,1301,nest.position.z]:interpolate(p1,u)))
    })
  }
  for(let [p,materials] of table)for(let [m,geos] of materials){
    const geometry=geos.length===1?geos[0]:mergeGeometries(geos)
    const mesh=new T.Mesh(geometry,m)
    mesh.castShadow=!m.transparent&&m!==signal&&m!==glow
    mesh.receiveShadow=!m.transparent
    p.add(mesh)
  }
  table.clear()
  function update(t,s={}){
    const fault=s.mode==='fault', setup=s.mode==='setup'
    const u=(s.mode==='running'||fault)?T.MathUtils.clamp(s.phase||0,0,1):0
    signal.color.set(fault?0xee3020:setup?0xffb932:s.mode==='running'?0x00d5ae:0x6797ad)
    signal.emissive.copy(signal.color)
    signal.emissiveIntensity=fault?.42+.82*(1+sin(8*t)):.86
    skins.visible=!s.cutaway
    shield.visible=!(s.cutaway||setup)
    for(const f of callbacks)f(u,s)
  }
  update(0)
  return {root,update}
}
