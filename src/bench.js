import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Drawings and travel below are in mm, exposed references in metres.
export function buildBench(makePart,cover) {
  const pi = Math.PI, turn = 2*pi, {sin,cos} = Math
  const group = (p,name,x=0,y=0,z=0) => {
    const g = new THREE.Group()
    g.name=name
    g.position.set(x,y,z)
    if (p) p.add(g)
    return g
  }
  const root = group(null,'FORGE • Inspection & integration')
  const stage = group(root,'Machine coordinates')
  stage.scale.setScalar(.001)
  const material = (color,metalness=.15,roughness=.39,params={}) =>
    new THREE.MeshStandardMaterial({color,metalness,roughness,...params})
  const ceramic = material(0xe0e6e8,.24,.31)
  const neutral = material(0x94a4ad,.51,.38)
  const graphite = material(0x29333c,.52,.35)
  const anodized = material(0x45535f,.78,.3)
  const black = material(0x13191e,.06,.58)
  const rubber = material(0x1f242a,.03,.79)
  const bright = material(0xd8e1e8,.91,.2)
  const steel = material(0x9faebc,.8,.31)
  const teal = material(0x00af9e,.45,.28)
  const light = (color,k=1) => material(color,.04,.31,{emissive:color,emissiveIntensity:k})
  const lamp=light(0x00cfb5), tubeLight=light(0xe3f7ff,1.8)
  const orange=material(0xffaa33,.14,.37)
  const red=material(0xc92125,.09,.25)
  const ruby = material(0xcf0026,.25,.12,{emissive:0x970012,emissiveIntensity:.58})
  const contact=light(0x00cfb5,1)
  const batches=new Map()
  function put(p,m,g,x,y,z,rx=0,ry=0,rz=0) {
    if(g.index) g=g.toNonIndexed()
    if(rx||ry||rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)))
    g.translate(x,y,z)
    if(!batches.has(p)) batches.set(p,new Map())
    const list=batches.get(p)
    if(!list.has(m)) list.set(m,[])
    list.get(m).push(g)
  }
  const box=(p,m,x,y,z,w,h,d,r=0,...rot)=>put(p,m,r?new RoundedBoxGeometry(w,h,d,1,r):new THREE.BoxGeometry(w,h,d),x,y,z,...rot)
  const cyl=(p,m,x,y,z,r,h,n=32,rt=r,...rot)=>put(p,m,new THREE.CylinderGeometry(rt,r,h,n),x,y,z,...rot)
  const front=(p,m,x,y,z,r,h,n=32)=>cyl(p,m,x,y,z,r,h,n,r,pi/2)
  const ball=(p,m,x,y,z,r,n=24)=>put(p,m,new THREE.SphereGeometry(r,n,n/2),x,y,z)
  // Closed, turned profile. Input travels from the inside bottom to outer bottom and up.
  const turnPart=(p,m,x,y,z,points,n=56)=>put(p,m,new THREE.LatheGeometry(points.map(([a,b])=>new THREE.Vector2(a,b)),n),x,y,z)
  const rim=(p,m,x,y,z,r,ri,h,b=.45,n=48)=>turnPart(p,m,x,y,z,[[ri,0],[r-b,0],[r,b],[r,h-b],[r-b,h],[ri+b,h],[ri,h-b],[ri,0]],n)
  const pipe=(p,m,pts,r,n=32,k=8)=>put(p,m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a=>new THREE.Vector3(...a))),n,r,k),0,0,0)
  const screw=(p,x,y,z,r=3,m=bright)=>{
    cyl(p,m,x,y+.4*r,z,r,.8*r,16)
    cyl(p,m,x,y+.85*r,z,r,.1*r,16,.87*r)
    cyl(p,black,x,y+.91*r,z,.52*r,.04*r,6)
  }
  function print(w,h,draw,lit=false) {
    if(typeof document==='undefined') return graphite
    const canvas=document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    const c=canvas.getContext('2d')
    if(!c) return graphite
    draw(c,w,h)
    const map=new THREE.CanvasTexture(canvas)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=4
    return lit?new THREE.MeshBasicMaterial({map}):material(0xffffff,.08,.54,{map})
  }
  function badge(p,x,y,z,w,h,title,sub='',flat=false) {
    const m=print(1024,Math.round(1024*h/w),(c,W,H)=>{
      c.fillStyle='#14202a'
      c.fillRect(0,0,W,H)
      c.fillStyle='#00cfb5'
      c.fillRect(0,0,24,H)
      c.textBaseline='middle'
      c.font='bold '+Math.min(168,H*(sub?.47:.64))+'px Arial, sans-serif'
      c.fillStyle='#eff8fb'
      c.fillText(title,64,H*(sub?.35:.53),900)
      if(sub) {
        c.fillStyle='#9facb7'
        c.font='bold '+H*.21+'px monospace'
        c.fillText(sub,68,H*.77,895)
      }
    })
    put(p,m,new THREE.PlaneGeometry(w,h),x,y,z,flat?-pi/2:0)
  }
  const shadeMap=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    let d=((i%64-31.5)**2+(Math.floor(i/64)-31.5)**2)/1024
    shadeMap[4*i+3]=Math.round(185*Math.max(0,1-d)**2)
  }
  const aoTex=new THREE.DataTexture(shadeMap,64,64)
  aoTex.magFilter=THREE.LinearFilter
  aoTex.needsUpdate=true
  const ao=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false})
  const shadow=(p,x,y,z,w,d)=>put(p,ao,new THREE.PlaneGeometry(w,d),x,y,z,-pi/2)
  const signs=[-1,1]
  function variants(p,y) {
    const parts=['A','B'].map(rev=>{
      const a=makePart(rev)
      a.scale.multiplyScalar(1000)
      a.position.y=y
      p.add(a)
      return a
    })
    return b=>{parts[0].visible=!b;parts[1].visible=b}
  }

  // Air-isolated granite bed, threaded tooling plate and three-point datum fixture.
  const cmm=group(stage,'Coordinate measuring machine',-1020,0,210)
  const focus=[-1.02,.994,.21]
  for(const i of signs) for(const j of signs) {
    const x=i*660,z=j*480-110
    cyl(cmm,rubber,x,25,z,71,50)
    cyl(cmm,steel,x,67,z,41,49)
    box(cmm,graphite,x,355,z,190,550,190,14)
    cyl(cmm,black,x,673,z,85,110)
    for(let n=0;n<4;n++) cyl(cmm,anodized,x,646+n*20,z,94,9)
  }
  box(cmm,graphite,0,352,-110,1450,494,1050,22)
  box(cmm,neutral,0,369,419,1390,430,15,6)
  for(const i of signs) {
    box(cmm,ceramic,i*345,369,431,682,425,20,5)
    box(cmm,graphite,i*345,531,445,202,24,20,4)
  }
  const granite=print(512,512,(c,w,h)=>{
    let seed=8823
    const data=c.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      seed=Math.imul(seed,1664525)+1013904223|0
      const v=42+((seed>>>24)/255)**3*49
      data.data.set([v,v+3,v+6,255],4*i)
    }
    c.putImageData(data,0,0)
  })
  box(cmm,granite,0,810,-110,1650,180,1340,9)
  box(cmm,anodized,0,737,560,1590,12,3)
  badge(cmm,-504,817,561,465,90,'FORGE   /   CMM','DIMENSIONAL INSPECTION')
  for(let x=-7;x<=7;x++) for(let z=-8;z<=5;z++) {
    if(Math.abs(x)<=1&&Math.abs(z)<=1) continue
    cyl(cmm,steel,x*80,900.24,z*88,6,.48,12)
    cyl(cmm,black,x*80,900.55,z*88,4,.4,12)
  }
  shadow(cmm,0,901.1,0,454,347)
  box(cmm,graphite,0,909,0,266,17,184,3)
  box(cmm,anodized,0,920,0,262,7,180,2)
  for(const i of signs) for(const j of signs){
    screw(cmm,i*113,923.5,j*74,5)
    cyl(cmm,graphite,i*73,938,j*47,14,31)
    cyl(cmm,bright,i*73,937,j*47,14.5,4)
  }
  box(cmm,graphite,0,959,0,191,14,132,3)
  box(cmm,steel,0,967.5,0,188,3,129,1)
  box(cmm,anodized,0,970,0,186,2,127,.7)
  for(let i=-5;i<=5;i++) for(let j=-3;j<=3;j++){
    if(Math.abs(i)<=3&&Math.abs(j)<=2) continue
    cyl(cmm,steel,i*16,971.07,j*16,2.85,.14,16)
    cyl(cmm,black,i*16,971.17,j*16,2.13,.1,16)
  }
  for(const i of signs) for(const j of signs) {
    cyl(cmm,black,33*i,974,19*j,8,6)
    cyl(cmm,bright,33*i,978,19*j,7.8,4)
    box(cmm,graphite,57*i,977.5,18*j,24,13,12,1)
    box(cmm,steel,49*i,984,18*j,8,11,10,.7)
    screw(cmm,61*i,984,18*j,3.45)
    box(cmm,teal,56*i,984.1,18*j,1.4,.2,11)
  }
  for(const i of signs) {
    cyl(cmm,bright,17*i,981,-33,3,20)
    cyl(cmm,anodized,17*i,991,-33,2.8,1.1,24,2.1)
  }
  shadow(cmm,0,971.35,0,154,105)
  badge(cmm,0,960,66.3,67,10,'Q1   /   DATUM  A')
  const partAtCmm=variants(cmm,980)
  // Reference sphere and stylus rack beyond the moving bridge.
  cyl(cmm,anodized,-252,913,-138,42,26)
  cyl(cmm,bright,-252,961,-138,10,71)
  ball(cmm,ceramic,-252,1006,-138,15)
  box(cmm,graphite,0,932,-450,435,64,116,12)
  for(let i=-2;i<=2;i++){
    cyl(cmm,steel,i*80,984,-450,24,40)
    cyl(cmm,black,i*80,1018,-450,19,28)
    cyl(cmm,bright,i*80,1054,-450,2.5,44)
    ball(cmm,ruby,i*80,1076,-450,4+i*.55,12)
  }
  // Controller coordinates follow the centre of the ruby, relative to the
  // top plane of the adapter, so the displayed moves match the actual rig.
  const terminal=group(cmm,'Operator console',450,900,360)
  terminal.rotation.y=-.34
  shadow(terminal,0,1.1,0,428,249)
  box(terminal,graphite,0,14,0,296,28,152,8)
  box(terminal,neutral,0,105,-34,59,193,44,6)
  box(terminal,ceramic,0,201,0,342,231,51,13)
  box(terminal,graphite,0,201,25,329,218,8,4)
  front(terminal,orange,116,145,34,31,12)
  front(terminal,red,116,145,52,21,29)
  front(terminal,red,116,145,66,25,11)
  front(terminal,contact,116,268,30,8,5)
  front(terminal,steel,116,220,33,17,10)
  front(terminal,black,116,220,40,13,8)
  let monitor
  const panel=print(512,384,(ctx)=>{monitor=ctx},true)
  put(terminal,panel,new THREE.PlaneGeometry(235,176),-30,201,29.5)
  let lastTick=-1
  function readout(time,b,x,y,z,touch) {
    const tick=Math.round(time*12)*2+Number(b)
    if(!monitor||tick===lastTick) return
    lastTick=tick
    const c=monitor
    c.fillStyle='#101c25'
    c.fillRect(0,0,512,384)
    c.fillStyle='#00cfb5'
    c.font='bold 30px monospace'
    c.fillText('FORGE    /    Q1-'+(b?'B':'A'),24,47)
    c.fillRect(24,69,464,3)
    for(const [index,coord] of [x,y-1008,z].entries()){
      c.fillStyle='#7a96a2'
      c.font='bold 40px monospace'
      c.fillText('XYZ'[index],24,145+index*73)
      c.fillStyle='#ecf4f8'
      c.font='bold 61px monospace'
      c.fillText(coord.toFixed(3).padStart(8),174,147+index*73)
    }
    c.font='bold 26px monospace'
    c.fillStyle='#00cfb5'
    c.fillText(touch>.5?'TOUCH':'POSITION  /  mm',24,355)
    panel.map.needsUpdate=true
  }
  const bridge=group(cmm,'Z travel')
  for(const i of signs) {
    box(cmm,steel,744*i,915,-110,105,30,1290,4)
    box(cmm,graphite,744*i,931,-110,33,3,1281)
    box(bridge,ceramic,i*744,999,-102,167,138,455,29)
    box(bridge,graphite,i*744,970,-102,169,15,444,6)
    box(bridge,neutral,i*744,1395,-102,143,722,219,23)
    box(bridge,ceramic,i*744,1380,-65,148,700,162,20)
    box(bridge,graphite,i*744,1411,15,79,612,12,5)
    box(bridge,teal,i*744,1411,22,9,602,2)
  }
  box(bridge,ceramic,0,1800,-126,1640,228,225,17)
  box(bridge,graphite,0,1754,-14,1606,48,14,6)
  box(bridge,steel,0,1754,-7,1606,13,5)
  badge(bridge,-487,1851,-12.8,355,73,'F O R G E')
  const carriage=group(bridge,'X travel')
  box(carriage,graphite,0,1808,37,213,335,198,20)
  box(carriage,ceramic,0,1808,99,224,321,121,21)
  box(carriage,black,0,1816,160,142,76,5,2)
  box(carriage,lamp,0,1816,164,93,7,2)
  const probe=group(carriage,'Y travel • TP ruby Ø3')
  box(probe,neutral,0,618,0,88,930,88,3)
  box(probe,bright,0,626,44,47,903,2)
  box(probe,graphite,0,1081,0,94,15,94,4)
  cyl(probe,graphite,0,155,0,54,38,48)
  cyl(probe,steel,0,136,0,46,9,48)
  cyl(probe,ceramic,0,110,0,40,48,48)
  cyl(probe,black,0,86,0,40,8,48)
  cyl(probe,contact,0,82,0,39,2.4,48)
  cyl(probe,anodized,0,72,0,16,18,48,37)
  cyl(probe,bright,0,62,0,15,5)
  cyl(probe,graphite,0,51,0,12,18)
  cyl(probe,contact,0,48,0,12.2,1.6)
  cyl(probe,steel,0,39,0,7,6,36,12)
  cyl(probe,bright,0,32,0,6,8,36)
  for(let i=0;i<24;i++) {
    const a=i*turn/24
    box(probe,anodized,6*sin(a),32,6*cos(a),.48,5,.15,0,0,a)
  }
  cyl(probe,anodized,0,27,0,3.2,2,28,5)
  cyl(probe,ceramic,0,21,0,1.4,10,24,2)
  cyl(probe,bright,0,8.55,0,.66,15)
  ball(probe,ruby,0,0,0,1.5,36)
  for(let i=0;i<32;i++){
    const a=i*turn/32
    box(probe,graphite,39.95*sin(a),94,39.95*cos(a),1,i%4?5:10,.35,0,0,a)
  }
  // ESD workstation with task lighting, drawer bank and a foam-lined transit case.
  const desk=group(stage,'Integration • ESD worktop',880,0,220)
  for(const i of signs) for(const j of signs) {
    const x=760*i,z=435*j-161
    cyl(desk,rubber,x,26,z,50,52)
    cyl(desk,bright,x,57,z,25,44)
    box(desk,neutral,x,443,z,83,758,83,4)
    box(desk,anodized,x,443,z+41,15,750,3)
  }
  box(desk,graphite,0,803,-161,1600,74,947,6)
  box(desk,neutral,0,849,-161,1740,32,1020,6)
  box(desk,graphite,0,868,-161,1737,9,1016,4)
  box(desk,graphite,-423,506,-144,570,620,853,12)
  for(let i=0;i<4;i++) {
    box(desk,ceramic,-423,278+143*i,286,542,135,25,4)
    box(desk,anodized,-423,321+143*i,304,463,25,23,4)
    box(desk,steel,-423,330+143*i,316,461,6,3)
  }
  box(desk,graphite,0,517,-590,1490,470,44,4)
  for(const i of signs) {
    box(desk,neutral,760*i,1310,-598,66,1020,66,4)
    box(desk,graphite,760*i,1310,-565,14,1016,4)
    box(desk,neutral,760*i,1804,-361,62,54,558,4)
  }
  box(desk,graphite,0,1290,-611,1460,690,35,6)
  for(let k=0;k<10;k++) {
    box(desk,anodized,0,983+k*68,-583,1440,53,24,2)
    box(desk,steel,0,1008+k*68,-571,1438,3,3)
  }
  box(desk,ceramic,0,1774,-105,1563,73,120,9)
  box(desk,tubeLight,0,1737,-105,1515,6,88,2)
  badge(desk,-386,1775,-44,551,50,'FORGE   /   INTEGRATION')
  // Grounded mat with a 20 mm reference grid and an edge rule.
  const mat=print(2048,1536,(c,w,h)=>{
    c.fillStyle='#21353c'
    c.fillRect(0,0,w,h)
    for(let i=0;i<=40;i++) {
      c.fillStyle=i%5?'#2a4047':'#345159'
      c.fillRect(i*w/40,0,2,h)
      c.fillRect(0,i*w/40,w,2)
      c.fillStyle='#90b6b9'
      c.fillRect(i*w/40,h-12,2,12)
    }
    c.strokeStyle='#5b898f'
    c.lineWidth=2
    c.strokeRect(9,9,w-18,h-18)
    c.fillStyle='#8cb4b8'
    c.font='bold 30px monospace'
    c.fillText('ESD   /   GROUND BEFORE USE',36,h-33)
  })
  box(desk,rubber,-86,875,-46,806,5,606,2)
  put(desk,mat,new THREE.PlaneGeometry(800,600),-86,877.6,-46,-pi/2)
  for(const i of signs) screw(desk,-86+384*i,878,-332,5)
  const pack=group(desk,'Transit case',557,873,26)
  shadow(pack,0,.3,0,690,578)
  box(pack,rubber,0,49,0,415,98,338,22)
  box(pack,graphite,0,73,0,424,29,343,8)
  box(pack,black,0,96,0,407,12,331,5)
  // Perimeter and insert blocks form a real recess in the foam.
  for(const i of signs) {
    box(pack,rubber,0,113,i*112,391,46,84,5)
    box(pack,rubber,i*157,113,0,77,46,143,4)
    box(pack,anodized,i*125,71,176,56,62,15,4)
    box(pack,steel,i*125,85,188,41,36,11,2)
    box(pack,graphite,i*75,46,196,23,28,55,8)
  }
  box(pack,black,0,46,218,165,28,25,8)
  const lid=group(pack,'Lid',0,92,-163)
  lid.rotation.x=-.27
  box(lid,graphite,0,168,0,422,340,57,20)
  box(lid,black,0,170,30,401,315,13,6)
  for(let j=-5;j<=5;j++) box(lid,rubber,j*33,169,40,31,283,27,9)
  badge(lid,0,170,54,166,44,'F O R G E','WRIST   /   Q1')
  // Tool rail and parked torque driver.
  box(desk,graphite,-366,1334,-498,513,46,132,7)
  for(let i=0;i<7;i++) {
    const x=-579+69*i
    cyl(desk,bright,x,1241,-479,4+i*.5,160+i*8,12)
    cyl(desk,black,x,1392,-479,17,120,20,22)
    cyl(desk,i===3?orange:teal,x,1445,-479,23,14)
    cyl(desk,graphite,x,1454,-479,20,6)
  }
  const driver=group(desk,'Torque driver',-299,895,150)
  driver.rotation.z=-pi/2
  for(const [m,y,r,h] of [[bright,-91,4,81],[steel,-46,9,15],[graphite,30,16,139],[teal,-33,16.1,6],[steel,78,16.4,22],[teal,103,17,9],[graphite,112,15,11]]) cyl(driver,m,0,y,0,r,h)
  for(let j=0;j<12;j++) cyl(driver,black,0,j*6-20,0,16.1,2,24)
  shadow(desk,-299,878,150,400,69)
  // The trunnion supports the servo while the face, cover and screws are fitted.
  shadow(desk,-91,877.9,-51,391,292)
  const mount=group(desk,'Bench cradle')
  mount.rotation.y=-pi/6
  box(mount,anodized,-97,887,0,197,18,166,4)
  box(mount,steel,-97,899,0,188,6,158,2)
  box(mount,graphite,-97,905,0,171,6,126,2)
  for(const i of signs) for(const j of signs) screw(mount,-97+80*i,902,67*j,5)
  for(const i of signs) {
    box(mount,anodized,-99+27*i,964,0,19,113,84,4)
    box(mount,graphite,-99+27*i,1008,0,28,40,95,3)
    for(const j of signs) {
      box(mount,steel,-99+27*i,1046,j*39,26,43,16,3)
      box(mount,black,-99+27*i,1053,j*32,24,25,9,2)
      screw(mount,-99+27*i,1067.5,j*39,3.7)
    }
  }
  badge(mount,-98,1007,47.8,66,12,'Q1   /   WRIST')
  // In this frame Y is the motor spindle axis, X points down.
  const unit=group(mount,'Wrist axis',0,1075,0)
  unit.rotation.z=-pi/2
  const motor=group(unit,'Brushless servo')
  cyl(motor,graphite,0,-98,0,39,99,64)
  cyl(motor,black,0,-149,0,36,9,64,39)
  cyl(motor,steel,0,-145,0,39.2,3,64)
  for(let i=0;i<36;i++) {
    const a=turn*i/36
    box(motor,anodized,39*sin(a),-99,39*cos(a),2.4,76,3.9,.5,0,a)
  }
  for(const y of [-140,-57]) cyl(motor,black,0,y,0,41,6,64)
  cyl(motor,teal,0,-53,0,41,2,64)
  cyl(motor,steel,0,-47,0,42,10,64)
  cyl(motor,anodized,0,-40,0,41,6,64)
  box(motor,graphite,0,-31,0,90,14,65,3)
  box(motor,steel,0,-24.5,0,89,3,62,1)
  cyl(motor,black,0,-22.93,0,26,.14,64)
  rim(motor,bright,0,-23.95,0,24,16,1,.2)
  cyl(motor,anodized,0,-20.8,0,11.7,4.4,56)
  cyl(motor,bright,0,-4.6,0,9,31,64)
  cyl(motor,steel,0,11.6,0,9,1.4,64,8.3)
  cyl(motor,black,0,12.33,0,3,.1,24)
  for(const i of signs) for(const j of signs) {
    cyl(motor,anodized,34*i,-22.93,20*j,4.7,.15)
    cyl(motor,black,34*i,-22.82,20*j,3.1,.13)
  }
  // Strain relief fitted to the selected milled exit. The loom runs to the rear.
  const adapter=group(unit,'Machined adapter')
  const partAtWrist=variants(adapter,-23)
  const leads=['A','B'].map((rev,i)=>{
    const g=group(adapter,'Harness '+rev)
    if(!i) g.rotation.y=-pi/2
    const l=i?30:45
    box(g,black,0,-9,l-4.5,15.2,23,9,1.5)
    front(g,steel,0,-9,l+1,7.5,3)
    front(g,teal,0,-9,l+4,6.3,4)
    front(g,graphite,0,-9,l+10,5.6,11)
    for(let j=0;j<4;j++) front(g,black,0,-9,l+8+2*j,6,1)
    pipe(g,black,[[0,-9,l+15],[0,-11,l+20],[0,-23,69],[-5,-65,73],[-11,-108,68],[-13,-151,60],[-6,-183,66]],4.3,44,12)
    cyl(g,teal,-6,-183,66,5.8,5)
    cyl(g,anodized,-6,-191,66,7,12,12)
    cyl(g,bright,-6,-199,66,5.8,5)
    return g
  })
  const hood=group(unit,'Insulating polymer cover')
  // Reuse the polymer that leaves the printer. Seat the machined hub through it.
  cover.scale.setScalar(1000);cover.position.y=5;hood.add(cover)
  rim(hood,black,0,5,0,13.52,10,24,.34)
  rim(hood,bright,0,13.1,0,11.3,4.6,18,.4)
  rim(hood,graphite,0,29.7,0,20.25,9.3,2.35,.38,72)
  rim(hood,steel,0,32,0,17.7,4.6,4,.44)
  for(let i=0;i<6;i++){
    const a=turn*i/6
    cyl(hood,black,12.5*sin(a),36.05,12.5*cos(a),1.9,.12,12)
  }
  const bolts=[]
  for(const i of signs) for(const j of signs) {
    const joint=group(unit,'Socket fastener',34*i,0,20*j)
    bolts.push(joint)
    const b=group(joint,'M6 • cover seat',0,22,0)
    cyl(b,bright,0,-25.3,0,2.86,62.4,24)
    cyl(b,steel,0,-56.85,0,2.4,.7,24,2.85)
    for(let k=0;k<19;k++) cyl(b,steel,0,-56.15+k*.98,0,3.04,.57,20,2.77)
    rim(b,steel,0,5,0,5.38,3.09,.96,.17,32)
    rim(b,graphite,0,5.96,0,5.1,2.6,5.9,.46,32)
    cyl(b,black,0,8.2,0,2.81,.5,6)
    for(let k=0;k<20;k++){
      const a=k*turn/20
      box(b,anodized,5.09*sin(a),9,5.09*cos(a),.35,4.2,.12,0,0,a)
    }
  }
  for (const [parent,list] of batches) for (const [m,shapes] of list) {
    const geom=shapes.length===1?shapes[0]:mergeGeometries(shapes,false)
    const mesh=new THREE.Mesh(geom,m)
    mesh.receiveShadow=!m.transparent
    mesh.castShadow=!m.transparent&&!m.map
    parent.add(mesh)
  }
  batches.clear()

  const smooth=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b)
  // Move only at clearance height between features. The centre bore is sampled
  // from the inside, retracting radially before the stylus leaves the bore.
  function route(b) {
    const pts=[[0,-29,1032,7,0]]
    const add=(dt,x,y,z,hit=0)=>pts.push([pts[pts.length-1][0]+dt,x,y,z,hit])
    const hold=(d,x,y,z)=>{add(.08,x,y,z,1);add(d,x,y,z,1)}
    for(const [x,z] of [[-26,9],[26,12],[0,-21]]) {
      add(.42,x,1020,z)
      add(.44,x,1009.5,z)
      hold(.22,x,1009.5,z)
      add(.33,x,1020,z)
    }
    add(.55,0,1020,0)
    add(.6,0,999,0)
    for(const [x,z] of [[-10.5,0],[0,-10.5],[10.5,0],[0,10.5]]) {
      add(.45,x,999,z)
      hold(.26,x,999,z)
      add(.33,0,999,0)
    }
    add(.5,0,1020,0)
    for(const [x,z,dx,dz] of [[-34,20,1.8,0],[34,20,-1.8,0],b?[0,26,0,-4.5]:[-41,0,4.5,0]]){
      add(.62,x,1020,z)
      add(.45,x,1002,z)
      add(.3,x+dx,1002,z+dz)
      hold(.24,x+dx,1002,z+dz)
      add(.23,x,1002,z)
      add(.43,x,1020,z)
    }
    add(.8,-29,1032,7)
    return pts
  }
  const tracks=[route(false),route(true)]
  const assembly=[.88,1.075,.22]
  let expansion=0
  function update(t,s={}) {
    const b=s.rev==='B', phase=THREE.MathUtils.clamp(s.phase||0,0,1)
    partAtCmm(b)
    partAtWrist(b)
    leads[0].visible=!b
    leads[1].visible=b
    const path=tracks[+b], time=(s.chapter==='measure'?phase:0)*path[path.length-1][0]
    let i=1
    while(i<path.length-1 && time>path[i][0]) i++
    const from=path[i-1],to=path[i],k=smooth(time,from[0],to[0])
    const pos=j=>THREE.MathUtils.lerp(from[j],to[j],k)
    carriage.position.x=pos(1)
    probe.position.y=pos(2)
    bridge.position.z=pos(3)
    contact.emissiveIntensity=.29+pos(4)*2.4
    readout(time,b,pos(1),pos(2),pos(3),pos(4))
    const a=s.chapter==='assembly'?phase:1
    // Keep the adapter on its locating axis. Seat each pair diagonally after
    // the cap closes. All motions are functions of phase for reversible seeking.
    const motion=(start,end)=>s.explode?1:smooth(a,0,.16)*(1-smooth(a,start,end))
    expansion=motion(.79,.96)
    adapter.position.y=42*motion(.33,.50)
    hood.position.y=93*motion(.5,.71)
    for(const [index,bolt] of bolts.entries()){
      const offset=[0,.05,.08,.025][index]
      const open=motion(.715+offset,.90+offset)
      bolt.position.y=154*open
      bolt.rotation.y=turn*4*smooth(open,0,.09)
    }
  }
  const getAssemblyFocus=()=>{
    const y=-56+73*expansion
    return [.88+.001*y*cos(pi/6),1.075,.22+.0005*y]
  }
  update(0)
  return {root,update,focus,assembly,getAssemblyFocus}
}
