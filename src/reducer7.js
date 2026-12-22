import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createHousing} from './housing7.js'

// Units in millimetres. In the face plane, positive rotation maps +X to -Z.
const {PI,cos,sin,acos,tan,max,min}=Math, TAU=2*PI, modulo=1.25
const mesh=(p,g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);p.add(a);a.position.set(x,y,z);return a}
const node=(p,name)=>{const a=new T.Group();a.name=name;p.add(a);return a}
const facePoint=(r,t)=>new T.Vector2(r*cos(t),r*sin(t))
const poly=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i))
const circle=(r,n=56,x=0,y=0)=>poly(n,t=>new T.Vector2(x+r*cos(t),y+r*sin(t)))
const hole=(profile,points)=>profile.holes.push(new T.Path(points))
const shape=(r,n=96)=>new T.Shape(circle(r,n))
const clip=x=>max(0,min(1,x))

// Involute flanks from a 20 degree pressure angle. The ring uses the
// complementary tooth-space profile with a little diametral clearance.
function teeth(n,internal=false){
 const pitch=.5*modulo*n, pressure=PI/9, base=pitch*cos(pressure)
 const inv=a=>tan(a)-a, h=PI/(2*n)+inv(pressure)+(internal?.022:-.024)/pitch
 const root=pitch-modulo*(internal?1:1.25),start=max(root,base),end=pitch+modulo*(internal?1.25:1)
 const flank=r=>h-inv(acos(min(1,base/r))), count=5, points=[]
 for(let i=0;i<n;i++){
   const axis=i*TAU/n
   points.push(facePoint(root,axis-PI/n))
   if(root<base)points.push(facePoint(root+.018,axis-flank(base)-.006))
   for(let j=0;j<=count;j++){
     const r=start+(end-start)*j/count
     points.push(facePoint(r,axis-flank(r)))
   }
   points.push(facePoint(end,axis))
   for(let j=count;j>=0;j--){
     const r=start+(end-start)*j/count
     points.push(facePoint(r,axis+flank(r)))
   }
   if(root<base)points.push(facePoint(root+.018,axis+flank(base)+.006))
 }
 return points
}
function flanged(group,profile,mat,y0,y1,bevel=.05,x=0,z=0){
 const b=min((y1-y0)/3,bevel)
 const geo=new T.ExtrudeGeometry(profile,{bevelEnabled:b>0,bevelSize:b,bevelOffset:-b,bevelThickness:b,bevelSegments:1,steps:1,depth:y1-y0-2*b})
 geo.rotateX(-PI/2)
 return mesh(group,geo,mat,x,y0+b,z)
}
// Lathed section. Independent strips preserve the tangent discontinuity
// between a flat face, its chamfer and the cylinder.
function turned(group,m,ri,ro,lo,hi,c=.1,n=80,x=0,z=0){
 c=min(c,(ro-ri)*.39,(hi-lo)*.39)
 const section=[[ri,lo+c],[ri+c,lo],[ro-c,lo],[ro,lo+c],[ro,hi-c],[ro-c,hi],[ri+c,hi],[ri,hi-c],[ri,lo+c]]
 let position=[],normal=[],index=[]
 for(let i=1;i<section.length;i++){
    const [r0,y0]=section[i-1],[r1,y1]=section[i],len=Math.hypot(r0-r1,y0-y1)
    if(len===0)continue
    const nx=(y1-y0)/len,ny=(r0-r1)/len
    for(let k=0;k<=n;k++){
      const a=k*TAU/n,C=cos(a),S=-sin(a),j=position.length/3
      position.push(r0*C,y0,r0*S,r1*C,y1,r1*S)
      normal.push(C*nx,ny,S*nx,C*nx,ny,S*nx)
      if(k<n)index.push(j,j+2,j+1,j+2,j+3,j+1)
    }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 geo.setIndex(index)
 return mesh(group,geo,m,x,0,z)
}
function pin(g,m,r,y0,y1,x=0,z=0,n=32){
 return mesh(g,new T.CylinderGeometry(r,r,y1-y0,n),m,x,(y1+y0)/2,z)
}
function band(g,m,ri,ro,y,x=0,z=0,n=84){
 let a=mesh(g,new T.RingGeometry(ri,ro,n),m,x,y,z);a.rotation.x=-PI/2;return a
}
function bake(g){
 const bins=new Map()
 for(const a of g.children.slice()){
    if(!a.isMesh)continue
    const geom=a.geometry.index?a.geometry.toNonIndexed():a.geometry
    geom.deleteAttribute('uv');a.updateMatrix();geom.applyMatrix4(a.matrix)
    if(!bins.has(a.material))bins.set(a.material,[])
    bins.get(a.material).push(geom)
    g.remove(a)
 }
 for(const [m,list] of bins)mesh(g,list.length>1?mergeGeometries(list):list[0],m)
}
function steel(color,metalness=.85,roughness=.29,grain=false){
 const m=new T.MeshStandardMaterial({color,metalness,roughness})
 if(grain){
    m.onBeforeCompile=s=>{
       s.vertexShader='varying vec3 lathePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlathePoint=position;')
       s.fragmentShader='varying vec3 lathePoint;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       float rad=length(lathePoint.xz);
       float stria=sin(rad*41.2+sin(rad*14.))*.45+sin(rad*13.1)*.34+sin(rad*6.18)*.21;
       float atten=1.0-smoothstep(.09,.9,fwidth(rad));
       roughnessFactor+=.072*stria*atten;
       diffuseColor.rgb*=1.0+.084*stria*atten;`)
    }
    m.customProgramCacheKey=()=>'forge7-striation'
 }
 return m
}
function bearing(g,m,ri,ro,lo,hi,count,withInner){
 const width=ro-ri, track=(ri+ro)/2,ball=.255*width,dim=(hi+lo)/2
 turned(g,m.race,ri+width*.75,ro,lo,hi,.32)
 turned(withInner||g,m.race,ri,ri+.25*width,lo,hi,.28)
 turned(g,m.dark,ri+.247*width,ri+.753*width,lo+.4,dim-.91*ball,.12)
 turned(g,m.brass,track-.8*ball,track+.8*ball,dim-.92*ball,dim-.17*ball,.06)
 for(const a of poly(count,t=>t)){
   mesh(g,new T.SphereGeometry(ball,16,10),m.chrome,track*cos(a),dim,-track*sin(a))
 }
 if(!withInner)band(g,m.shadow,ro-.9,ro-.77,hi+.004)
 if(!withInner)band(g,m.brass,ri+.65,ri+.75,hi+.004)
}
function markGear(g,mat,r,y,w,angle){
 const points=[new T.Vector3((r-w)*cos(angle),y,-(r-w)*sin(angle)),new T.Vector3(r*cos(angle-w*.5/r),y,-r*sin(angle-w*.5/r)),new T.Vector3(r*cos(angle+w*.5/r),y,-r*sin(angle+w*.5/r))]
 const geo=new T.BufferGeometry().setFromPoints(points);geo.computeVertexNormals();mesh(g,geo,mat)
}
function sun(g,m){
 const s=new T.Shape(teeth(18));hole(s,circle(4.1,48))
 flanged(g,s,m.flank,-12,1,.056)
 turned(g,m.dark,3.6,4.1,-36.9,1.5,.14,40)
 turned(g,m.race,4.1,6,-37,-12,.24,48)
 turned(g,m.brass,4.18,7.85,1,1.45,.08)
 band(g,m.race,5.62,6.7,1.457)
 band(g,m.shadow,7,7.18,1.457)
 markGear(g,m.teal,9.3,1.009,1.25,0)
 turned(g,m.shadow,6,7.16,-17.8,-12.12,.18)
}
function planet(g,m){
 const s=new T.Shape(teeth(27));hole(s,circle(7.3,60))
 for(const a of poly(6,a=>a+PI/6))hole(s,circle(2,20,11.44*cos(a),11.44*sin(a)))
 flanged(g,s,m.flank,-12,1,.063)
 turned(g,m.dark,6.59,7.29,-11.92,1.11,.045,64)
 for(let j=0;j<18;j++){
   const t=TAU*j/18
   pin(g,m.chrome,1.0,-11.8,.92,5.55*cos(t),5.55*sin(t),10)
 }
 for(let r of [8.1,14.33,14.72])band(g,m.shadow,r,r+.106,1.014,0,0,56)
 for(const a of poly(6,a=>a+PI/6))band(g,m.shadow,2.03,2.23,1.016,11.44*cos(a),11.44*sin(a),24)
 markGear(g,m.teal,14.17,1.011,1.36,0)
 bake(g)
}
function ring(g,m){
 const s=shape(48.50,144)
 hole(s,teeth(72,true))
 flanged(g,s,m.race,-17.96,1.72,.052)
 band(g,m.dark,47.2,47.77,1.729,0,0,144)
 band(g,m.teal,47.38,47.56,1.738,0,0,144)
 for(let j=0;j<72;j++){
   const a=j*TAU/72
   const x=mesh(g,new T.BoxGeometry(.115,.028,j%6===0?1.13:.55),j%6===0?m.teal:m.dark,47.36*cos(a),1.75,-47.36*sin(a))
   x.rotation.y=a+PI*.5
 }
}


const orbit=28.125
function spider(g,m,top){
 const lo=top?2:-17.25,hi=top?7.25:-13
 const s=new T.Shape(poly(144,t=>facePoint(30.1+6.65*cos(3*t),t)))
 hole(s,circle(top?10:8.45))
 for(const a of poly(3,t=>t)){
    const x=orbit*cos(a),z=-orbit*sin(a)
    hole(s,circle(4.55,32,x,-z))
    if(top){
      turned(g,m.dark,4.55,5.85,hi,hi+.41,.12,48,x,z)
      band(g,m.polish,5.98,6.19,hi+.006,x,z,44)
      const cut=poly(48,t=>new T.Vector2((18.18+2.83*cos(t))*cos(a+PI/3)-sin(a+PI/3)*6.7*sin(t),(18.18+2.83*cos(t))*sin(a+PI/3)+cos(a+PI/3)*6.7*sin(t)))
      hole(s,cut)
    }else{
      pin(g,m.race,4.5,-17.25,7.63,x,z)
      turned(g,m.brass,4.51,8.45,-12.99,-12.21,.08,44,x,z)
      pin(g,m.polish,4.31,7.62,7.77,x,z)
      pin(g,m.dark,1.14,7.76,7.79,x,z,6)
    }
 }
 flanged(g,s,top?m.race:m.dark,lo,hi,.19)
 if(!top)return
 turned(g,m.race,8,10.15,lo+.04,hi+.09,.13)
 turned(g,m.polish,8,15.21,hi,13.88,.31)
 turned(g,m.race,12.52,15.21,13.88,14,.013)
 turned(g,m.race,8,12.5,13.88,41.85,.35)
 turned(g,m.dark,8.22,11.82,41.83,42,.04)
 // The shaft has an internal spline. Its dark cylindrical bore remains open.
 const socket=shape(8.05,60)
 hole(socket,poly(48,(t,i)=>facePoint(i%4<2?7.35:6.69,t)))
 flanged(g,socket,m.dark,24,41.96,.04)
 for(let r of [17.6,18.64,19.68]){
    for(let t of poly(3,a=>a)){
      const o=mesh(g,new T.RingGeometry(r,r+.12,16,1,t-.46,.92),m.shadow,0,hi+.006);o.rotation.x=-PI/2
    }
 }
 for(let a of poly(3,t=>t))markGear(g,m.teal,34.88,hi+.007,1.61,a)
}
function cover(g,m){
 const shell=(r,int,boltR,addPockets=false,locators=false)=>{
   const s=shape(r,144)
   hole(s,circle(int,100))
   for(let a of poly(9,t=>-t)){
     hole(s,circle(boltR,24,54*cos(a),54*sin(a)))
     if(addPockets){
        const mid=a+PI/9
        const pts=[]
        for(let i=0;i<=14;i++){
          const t=mid-.221+.442*i/14
          pts.push(facePoint(44.7,t))
        }
        pts.push(facePoint(43.5,mid+.245),facePoint(32.3,mid+.213))
        for(let i=0;i<=12;i++)pts.push(facePoint(31.4,mid+.19-.38*i/12))
        pts.push(facePoint(32.3,mid-.213),facePoint(43.5,mid-.245))
        hole(s,pts)
     }
   }
   if(locators)for(let a of poly(3,t=>-t-PI/9))hole(s,circle(1.55,24,54*cos(a),54*sin(a)))
   return s
 }
 flanged(g,shell(59,23.05,2.25,false,true),m.dark,15,19.5,0)
 flanged(g,shell(58.93,23.05,3.94,true),m.race,19.5,22,.13)
 turned(g,m.race,23.05,28.42,10.5,15,.19)
 turned(g,m.race,23.05,28.55,22,26.24,.18)
 turned(g,m.race,16.05,28.55,26.24,29.84,.29)
 turned(g,m.dark,12.8,16,26.63,30.24,.24)
 turned(g,m.shadow,16,17.02,29.82,30.01,.05)
 band(g,m.teal,17.12,17.7,29.86)
 for(let r of [21.22,24.32,25.02,25.41,26.08])band(g,m.shadow,r,r+.1,29.851)
 turned(g,m.teal,58.86,59.04,15.69,16.52,.06,144)
 turned(g,m.polish,58.86,59.08,18.58,18.97,.055,144)
 band(g,m.dark,46,49.47,22.012,0,0,144)
 band(g,m.teal,46.18,46.49,22.024,0,0,144)
 band(g,m.shadow,49.65,49.79,22.024,0,0,144)
 band(g,m.shadow,58.01,58.19,22.024,0,0,144)
 // Short etched divisions on the register and teal index dots at the dowels.
 for(let a of poly(3,t=>-t-PI/9)){
   pin(g,m.teal,.79,21.98,22.04,54*cos(a),-54*sin(a),20)
   band(g,m.dark,.88,1.23,22.04,54*cos(a),-54*sin(a),24)
 }
 for(let a of poly(9,t=>t+PI/9)){
   const mark=mesh(g,new T.BoxGeometry(6,.03,.82),m.teal,38*cos(a),19.504,-38*sin(a))
   mark.rotation.y=a+PI/2
 }
}
function engraving(g){
 if(typeof document==='undefined'||!document.createElement)return
 const c=document.createElement('canvas');c.width=2048;c.height=2048
 const ctx=c.getContext?.('2d');if(!ctx)return
 ctx.translate(1024,1024)
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle='#ecf5f5'
 const scale=2048/120
 const arc=(text,angle,sweep,bold=false)=>{
    ctx.font=(bold?'bold 34px':'500 27px')+' sans-serif'
    Array.from(text).forEach((char,i)=>{
      ctx.save();ctx.rotate(angle+sweep*(i/(text.length-1)-.5))
      ctx.fillText(char,0,-47.98*scale);ctx.restore()
    })
 }
 arc('F O R G E',0,.44,true)
 arc('18  /  27  /  72',1.57,.5)
 arc('5 : 1',3.14,.22,true)
 arc('PLANETARY',4.71,.39)
 for(let i=0;i<144;i++){
    const a=TAU*i/144
    if(Math.abs(Math.sin(2*a))<.56)continue
    ctx.save();ctx.rotate(a);ctx.fillRect(-1,-48.92*scale,2,i%6?10:27);ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;tex.userData.oneOff=true
 const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})
 const o=mesh(g,new T.PlaneGeometry(120,120),material,0,22.036);o.rotation.x=-PI/2
}
function bolt(g,m){
 pin(g,m.race,1.67,5.1,19.8,0,0,16)
 for(let i=0;i<8;i++)pin(g,m.dark,1.78,5.71+i*.95,5.99+i*.95,0,0,14)
 pin(g,m.dark,3.36,19.6,21.29)
 turned(g,m.race,1.34,3.61,19.5,19.82,.095,32)
 const head=shape(3.34,28);hole(head,circle(1.769,6))
 flanged(g,head,m.dark,21.25,23.7,.125)
 pin(g,m.shadow,1.72,21.28,21.3,0,0,6)
 band(g,m.race,2.97,3.08,23.705,0,0,32)
 bake(g)
}


export function createReducer(parent){
 const root=node(parent,'RX-5  /  single-stage planetary reducer')
 const m={
   dark:steel(0x172129,.7,.35,true),shadow:steel(0x080e13,.23,.49),
   race:steel(0x798891,.89,.255,true),chrome:steel(0xd8e0e6,.94,.168),
   polish:steel(0xb0bec7,.88,.237,true),flank:steel(0xa6b4b9,.85,.285,true),
   brass:steel(0xe3a15b,.86,.27,true),teal:steel(0x08c9b3,.46,.29)
 }
 const structure=[]
 function layer(name,key,stretch,upper=false){
   const g=node(root,name);structure.push({g,key,stretch,upper,materials:[]});return g
 }
 const housing=layer('Lower housing','case',-68)
 housing.add(createHousing('final'))
 const pilot=layer('Input bearing • 12 × 32 × 8','rear',-78)
 bearing(pilot,m,6,16,-25.99,-18.01,11)
 bake(pilot)
 const fixed=layer('72T fixed annulus','gears',-34)
 ring(fixed,m);bake(fixed)
 const carrier=layer('Orbit • rear plate and three planet pins','gears',-15)
 spider(carrier,m,false);bake(carrier)
 const cluster=layer('Three 27T planets','gears',-3)
 const planets=poly(3,(theta,i)=>{
    const g=node(cluster,'Planet '+(i+1))
    g.position.set(orbit*cos(theta),0,-orbit*sin(theta));planet(g,m);return g
 })
 const input=layer('18T sun and input shaft','gears',-3)
 sun(input,m);bake(input)
 const output=layer('Output spider','carrier',17,true)
 spider(output,m,true)
 const b=layer('Output bearing • 25 × 46 × 12','carrier',35,true)
 const inner=node(b,'Inner race')
 bearing(b,m,12.5,23,14,26,15,inner)
 bake(b);bake(inner);bake(output)
 const spacer=layer('Selective shim • 40 × 46','shim',50,true)
 turned(spacer,m.teal,20,23,0,1,.06,120)
 const front=layer('Bearing retainer and cover','lid',61,true)
 cover(front,m);bake(front);engraving(front)
 const pins=layer('Alignment dowels','rear',-68)
 for(const a of poly(3,t=>t+PI/9))pin(pins,m.polish,1.495,9.05,19.35,54*cos(a),54*sin(a))
 bake(pins)
 const screws=layer('M4 / 9 places','lid',80,true)
 const bolts=poly(9,a=>{
    const g=node(screws,'Socket head');bolt(g,m)
    g.position.set(54*cos(a),0,54*sin(a));return g
 })
 // Clone materials per independently animated subassembly. Reuse within
 // each one so opacity can change without mutating the adjacent components.
 for(const l of structure){
   const refs=new Map()
   l.g.traverse(o=>{
     if(!o.material)return
     const clone=m=>{
       let a=refs.get(m)
       if(!a){
          a=m.clone()
          a.onBeforeCompile=m.onBeforeCompile;a.customProgramCacheKey=m.customProgramCacheKey
          refs.set(m,a)
          l.materials.push({m:a,transparent:m.transparent,depthWrite:m.depthWrite,opacity:m.opacity})
       }
       return a
     }
     o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material)
   })
 }
 const anchors=Object.fromEntries(['case','gears','carrier','shim','lid','sun','planet','ring','bearing','dowels','bolt'].map(k=>[k,new T.Vector3()]))
 function update({explode=0,open=0,angle=0,focus='',shim=.20,gap=undefined,assembly=false,isolate=focus?1:0}={}){
    const e=clip(explode),o=clip(open),f=focus?clip(isolate):0
    const which=focus==='case'?-68:focus==='gears'?-3:focus==='shim'?50:focus==='carrier'?17:61
    const shift=focus==='shim'?26:focus==='lid'?21:focus==='carrier'?14:focus==='case'?-5.5:-5
    // On the assembly bench collapse the stack from the housing up,
    // keeping all layer gaps nonnegative. A rounded moving boundary lets
    // neighbouring operations overlap while preserving the overall height.
    function offset(base){
       if(!assembly||f||e===1||e===0)return base*e
       const seated=148*(1-e)
       if(base< -68)return -68*e-10*(1-T.MathUtils.smootherstep(seated,0,32))
       const width=min(33,seated,148-seated),x=base+68-seated
       const remaining=x>=width?x:x<=-width?0:(x+width)**2/(4*width)
       return -68*e+remaining
    }
    for(const l of structure){
       const found=l.key===focus,opening=l.upper?o*(found?1-f:1):0
       const opacity=(1-(found?0:f))*(1-opening*(2-opening))
       l.g.position.y=offset(l.stretch)-f*(which*e+shift)+opening*17
       l.g.visible=opacity>.012
       if(!l.g.visible)continue
       for(const {m,transparent,depthWrite,opacity:alpha} of l.materials){
          let blend=opacity<.999
          if(m.transparent!==(transparent||blend)){
             m.transparent=transparent||blend;m.needsUpdate=true
          }
          m.depthWrite=depthWrite&&!blend;m.opacity=alpha*opacity
       }
    }
    // Resolve the measured gap at the cover shoulder. Both micrometre and
    // millimetre scenario values are accepted here; geometry stays in mm.
    shim=shim>1?shim*.001:shim
    const delta=.24-(gap==null?shim+.04:gap>1?gap*.001:gap)
    spacer.position.y+=26+delta
    b.position.y+=delta
    spacer.scale.y=Math.max(.001,shim);spacer.visible=spacer.visible&&shim>0
    // The ring remains fixed. Angle is the sun rotation; the planets spin
    // relative to their moving carrier, not relative to the case.
    const c=angle/5
    input.rotation.y=angle
    carrier.rotation.y=cluster.rotation.y=output.rotation.y=inner.rotation.y=c
    for(const part of planets)part.rotation.y=-(angle-c)*18/27
    const screwClearance=screws.position.y-front.position.y
    bolts.forEach((g,i)=>g.rotation.y=-clip(screwClearance/9.8)*TAU*3+i*.517)
    const y=g=>g.position.y
    anchors.case.set(-43,y(housing)+6,39)
    anchors.gears.set(19,y(cluster)+1,-11)
    anchors.ring.set(-42,y(fixed)+1.7,19)
    anchors.sun.set(2,y(input)+1.6,6)
    anchors.planet.set(orbit*cos(c),y(cluster)+1.4,-orbit*sin(c))
    anchors.carrier.set(18*cos(c),y(output)+7.4,-18*sin(c))
    anchors.bearing.set(16,y(b)+26,14)
    anchors.shim.set(-17,y(spacer)+shim,13)
    anchors.lid.set(-32,y(front)+22,25)
    anchors.dowels.set(54*cos(PI/9),y(pins)+19.3,54*sin(PI/9))
    anchors.bolt.set(54,y(screws)+23.7,0)
 }
 update()
 return {root,update,anchors}
}

