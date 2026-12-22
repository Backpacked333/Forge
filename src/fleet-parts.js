import * as T from 'three'
import { bays } from './dispatch.js'

// The 12 nests on each pallet hold separate units. Sizes here are intentionally
// exaggerated for legibility in the campus view. A style is shared across a
// family, with different nominal sizes, alloys and finishes per background SKU.
const PI=Math.PI, tau=2*PI, {cos,sin}=Math
const silver=0xdde6ed, matte=0xaabac7, glint=0xf2f8fa, alloy=0x8598a8, steel=0x617988, slate=0x35464f
const black=0x141f26, deep=0x08121b, ink=0x23343c, aqua=0x00d6bc, ice=0x80ffeb, brass=0xf3af60, bronze=0xba6e39
const signs=[-1,1], circle=(n,r,x=0,z=0,a=0)=>Array.from({length:n},(_,i)=>[x+r*cos(a+i*tau/n),z+r*sin(a+i*tau/n)])
function rect(w,d,s=0,x=0,z=0){
  const a=w*.5,b=d*.5
  return (s?[[a,b-s],[a-s,b],[s-a,b],[-a,b-s],[-a,s-b],[s-a,-b],[a-s,-b],[a,s-b]]:[[a,b],[-a,b],[-a,-b],[a,-b]]).map(([u,v])=>[x+u,z+v])
}
const cache=new Map()
function geometry(key,hi){
  let id=key+(hi?'.detail':'.base')
  if(cache.has(id))return cache.get(id)
  let xyz=[],rgb=[],normal=[],idx=[],color=new T.Color()
  const vertex=(x,y,z,nx,ny,nz)=>{let k=xyz.length/3;xyz.push(x,y,z);rgb.push(color.r,color.g,color.b);normal.push(nx,ny,nz);return k}
  // Orientation is CCW in the XZ plane. Top contours and bores remain actual
  // cut surfaces even at the coarsest level.
  function lid(c,y,outer,holes=[]){
    color.setHex(c)
    let q=xyz.length/3
    const loops=[outer,...holes].map(loop=>loop.map(([x,z])=>{vertex(x,y,z,0,1,0);return new T.Vector2(x,z)}))
    if(!holes.length&&outer.length===4)idx.push(q,q+2,q+1,q,q+3,q+2)
    else for(const [a,b,d] of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)))idx.push(q+a,q+d,q+b)
  }
  function wall(c,base,h,outer,inward=false,shrink=1){
    color.setHex(c)
    let u=xyz.length/3
    let sign=inward?-1:1
    for(let i=0;i<outer.length;i++){
      let [x,z]=outer[i],[a,b]=outer[(i+1)%outer.length]
      let nx=b-z,nz=x-a,ny=(1-shrink)*(x*nx+z*nz)/h
      let f=sign/(Math.hypot(nx,nz,ny)||1)
      nx*=f;ny*=f;nz*=f
      vertex(x,base,z,nx,ny,nz);vertex(x*shrink,base+h,z*shrink,nx,ny,nz)
      vertex(a*shrink,base+h,b*shrink,nx,ny,nz);vertex(a,base,b,nx,ny,nz)
      if(inward)idx.push(u,u+2,u+1,u,u+3,u+2)
      else idx.push(u,u+1,u+2,u,u+2,u+3)
      u+=4
    }
  }
  function solid(c,y,h,o,holes=[],bevel=0){
    let l=bevel&&hi?Math.min(.016,h*.28):0
    wall(c,y,h-l,o)
    if(l){
      wall(glint,y+h-l,l,o,false,1-bevel)
      o=o.map(([x,z])=>[x*(1-bevel),z*(1-bevel)])
    }
    lid(c,y+h,o,holes)
    for(let p of holes)wall(slate,y,h,p,true)
  }
  const box=(c,x,y,z,w,h,d,s=0)=>solid(c,y,h,rect(w,d,s,x,z))
  const decal=(c,x,y,z,w,d)=>lid(c,y,rect(w,d,0,x,z))
  const bore=(r,x=0,z=0)=>circle(hi?12:5,r,x,z)
  const peg=(c,x,y,z,r,h,n=hi?12:6)=>solid(c,y,h,circle(n,r,x,z))
  const hole=(x,y,z,r)=>lid(deep,y,circle(hi?10:6,r,x,z))
  const rnd=(r,x=0,z=0)=>circle(hi?26:12,r,x,z)
  const ring=(c,y,h,r,R,n=hi?24:10,x=0,z=0)=>solid(c,y,h,circle(n,R,x,z),[circle(n,r,x,z)],.037)
  const cap=(x,y,z,r)=>{
    if(!hi)return hole(x,y+.002,z,r)
    peg(steel,x,y,z,r,.014,10);peg(glint,x,y+.014,z,r*.8,.012,6)
    lid(black,y+.0263,circle(6,r*.45,x,z))
  }
  const corners=(x,z,f)=>{for(let i of signs)for(let j of signs)f(i*x,j*z)}
  const boltPattern=(r,n,f)=>{for(let i=0;i<n;i++)f(r*cos(i*tau/n),r*sin(i*tau/n),i)}
  const hub=(c,y,h,r,R)=>ring(c,y,h,r,R,hi?32:12)
  switch(key){
    case 'blank':{
      solid(matte,0,.237,rnd(.437),[],.019)
      if(hi)lid(silver,.238,circle(24,.419))
      break
    }
    case 'plateBlank':{
      solid(matte,0,.062,rect(.855,.756),[],.016)
      if(hi)decal(glint,0,.063,.269,.756,.024)
      break
    }
    case 'billet':{
      solid(alloy,0,.418,rect(.864,.808,.032),[],.028)
      if(hi)decal(silver,0,.42,0,.773,.716)
      break
    }
    case 'wrist':
    case 'cover':
    case 'motor':{
      // Match cad-lens.js. The 120 mm adapter has a 40 mm pilot and
      // 6.6 mm holes on a 98 mm PCD, indexed 45° from the cable exit.
      const mm=.0064,n=hi?32:12,assembled=key==='motor',bare=key==='wrist'
      const fy=assembled?42*mm:0,ty=fy+20*mm
      const flangeBolts=f=>corners(49*mm/Math.SQRT2,49*mm/Math.SQRT2,f)
      const annulus=(c,y,ri,ro,s=n)=>lid(c,y,circle(s,ro*mm),[circle(s,ri*mm)])
      if(assembled){
        peg(black,0,0,0,46*mm,33*mm,hi?24:10)
        peg(aqua,0,33*mm,0,52*mm,2*mm,hi?24:10)
        peg(deep,0,35*mm,0,54*mm,7*mm,hi?24:10)
        if(hi){
          peg(slate,0,6*mm,0,51*mm,3*mm,22)
          boltPattern(48*mm,16,(x,z)=>box(ink,x,9*mm,z,.027,23.98*mm,.028))
        }
      }
      if(assembled||bare){
        const angle=Math.asin(8/60)
        const outline=Array.from({length:n+1},(_,i)=>{
          let a=PI/2+angle+(tau-2*angle)*i/n
          return [cos(a)*60*mm,sin(a)*60*mm]
        })
        for(let [x,z] of [[8,52],[7.414,50.586],[6,50],[-6,50],[-7.414,50.586],[-8,52]])outline.push([x*mm,z*mm])
        const holes=bare?[circle(hi?24:10,20*mm)]:[]
        if(bare)flangeBolts((x,z)=>holes.push(circle(hi?10:5,3.3*mm,x,z)))
        solid(silver,fy,20*mm,outline,holes,.013)
        if(hi){
          if(bare){
            annulus(steel,ty+.001,20,21.1,24)
            annulus(glint,ty+.0009,21.15,22.6,24)
            annulus(alloy,ty+.001,39.8,40.36,32)
          }
          flangeBolts((x,z)=>lid(steel,ty+.001,circle(10,6.05*mm,x,z),[circle(10,3.3*mm,x,z)]))
          boltPattern(54.1*mm,24,(x,z,i)=>{
            if(i===6||i%6===3)return
            let a=i*tau/24
            lid(steel,ty+.0011,rect(i%3?.014:.025,.004).map(([u,v])=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)]))
          })
        }
      }
      if(!bare){
        const cy=assembled?ty:0
        const base=circle(n,37.7*mm),opening=circle(hi?18:8,16.9*mm)
        wall(aqua,cy,4.4*mm,base)
        wall(0x047f76,cy+4.4*mm,13.9*mm,base,false,.872)
        lid(0x0c8980,cy+18.3*mm,circle(n,32.87*mm),[opening])
        if(!assembled)wall(black,cy,18.3*mm,opening,true)
        if(hi){
          annulus(ice,cy+18.48*mm,30.2,31.05,30)
          boltPattern(25.9*mm,6,(x,z)=>hole(x,cy+18.5*mm,z,.011))
          if(!assembled)annulus(black,cy+18.5*mm,16.9,19.8,18)
        }
        if(assembled){
          peg(glint,0,cy+18.27*mm,0,17*mm,3.1*mm,hi?18:8)
          hole(0,cy+21.6*mm,0,9.3*mm)
          if(hi)annulus(aqua,cy+21.57*mm,9.5,11,16)
          flangeBolts((x,z)=>{
            if(hi){
              peg(steel,x,ty,z,4.85*mm,6.1*mm,10)
              lid(deep,ty+6.22*mm,circle(6,2.9*mm,x,z))
            }else hole(x,ty+.002,z,4.75*mm)
          })
        }
      }
      break
    }
    case 'kit':{
      box(black,0,0,0,.802,.068,.654,.044)
      for(let i of signs){
        for(let j of signs){
          let x=.248*i,z=.181*j
          peg(silver,x,.068,z,.1,.083,6)
          lid(steel,.152,circle(6,.055,x,z))
          if(hi)peg(deep,x,.152,z,.033,.012,6)
        }
      }
      decal(aqua,0,.07,0,.094,.58)
      break
    }
    case 'hub':{
      solid(matte,0,.13,rnd(.425),[rnd(.158)],.046)
      hub(silver,.13,.157,.158,.252)
      boltPattern(.336,6,(x,z)=>cap(x,.13,z,.047))
      if(hi)hub(glint,.287,.008,.161,.194)
      break
    }
    case 'pulley':{
      let p=[]
      for(let i=0;i<32;i++){let r=(i+1)%4<2?.428:.343;p.push([cos(i*PI/16)*r,sin(i*PI/16)*r])}
      solid(silver,0,.117,p,[rnd(.104)],.025)
      hub(alloy,.117,.118,.104,.179)
      boltPattern(.264,4,(x,z)=>hole(x,.119,z,.058))
      break
    }
    case 'casing':{
      let holes=[rnd(.163,-.141,0),rnd(.092,.19,0)]
      solid(silver,0,.183,rect(.843,.648,.103),holes,.041)
      ring(matte,.183,.123,.163,.218,hi?24:10,-.141)
      corners(.343,.207,(x,z)=>cap(x,.183,z,.036))
      break
    }
    case 'spider':{
      let cross=[]
      for(let k=0;k<4;k++){
        for(let [u,v] of [[.394,-.149],[.431,-.1],[.431,.1],[.394,.149],[.149,.149]]){
          cross.push([u*cos(k*PI/2)-v*sin(k*PI/2),u*sin(k*PI/2)+v*cos(k*PI/2)])
        }
      }
      solid(matte,0,.153,cross,[rnd(.105)],.031)
      hub(silver,.153,.104,.105,.186)
      boltPattern(.316,4,(x,z)=>cap(x,.153,z,.071));break
    }
    case 'bracket':{
      solid(silver,0,.066,rect(.824,.68,.062),[bore(.146)],.039)
      for(let i of signs){
        let x=i*.337
        box(matte,x,.064,0,.123,.249,.476)
        box(silver,x,.313,0,.123,.095,.315)
        if(hi)box(alloy,x-i*.071,.064,0,.022,.145,.49)
      }
      corners(.232,.254,(x,z)=>cap(x,.066,z,.045))
      break
    }
    case 'shaft':{
      peg(silver,0,0,0,.377,.077,hi?24:12)
      peg(steel,0,.077,0,.245,.208,hi?16:8)
      peg(glint,0,.285,0,.135,.217,hi?18:8)
      hole(0,.504,0,.055)
      boltPattern(.307,4,(x,z)=>cap(x,.077,z,.041))
      if(hi){
        hub(bronze,.315,.057,.133,.157)
        decal(steel,.088,.503,0,.09,.055)
      }
      break
    }
    case 'manifold':{
      let a=[]
      for(let i of [-1,0,1])a.push(bore(.092,i*.263,0))
      solid(silver,0,.217,rect(.841,.592,.061),a,.031)
      for(let i of [-1,0,1])ring(alloy,.217,.081,.092,.124,hi?20:8,.263*i)
      if(hi)corners(.321,.228,(x,z)=>cap(x,.217,z,.033));break
    }
    case 'fan':{
      peg(alloy,0,0,0,.418,.075,hi?36:14)
      const n=hi?12:9
      for(let i=0;i<n;i++){
        let a=i*tau/n
        solid(silver,.075,.153,[[.108,-.022],[.308,.014],[.404,.09],[.367,.117],[.286,.063],[.108,.022]]
          .map(([u,v])=>[u*cos(a)-v*sin(a),u*sin(a)+v*cos(a)]))
      }
      hub(silver,.075,.233,.067,.126)
      break
    }
    case 'plate':{
      let h=[rect(.398,.231,.031)]
      corners(.31,.238,(x,z)=>h.push(bore(.05,x,z)))
      solid(matte,0,.057,rect(.84,.69,.106),h,.028)
      if(hi)for(let i of signs)for(let j=-3;j<=3;j++)decal(steel,j*.065,.058,i*.228,.026,.104)
      break
    }
    case 'panel':{
      let h=[]
      for(let n=-2;n<=2;n++)h.push(rect(.07,.31,0,.116*n,.032))
      solid(silver,0,.048,rect(.844,.703,.073),h,.028)
      corners(.36,.194,(x,z)=>hole(x,.049,z,.034));break
    }
    case 'frame':{
      let h=[]
      for(let i of signs)for(let j of signs)h.push(rect(.242,.187,.025,.179*i,.15*j))
      solid(glint,0,.052,rect(.838,.71,.037),h,.031)
      corners(.368,.3,(x,z)=>hole(x,.053,z,.026))
      break
    }
    case 'clip':{
      let o=[[.354,-.356],[.354,.1],[.216,.33],[-.216,.33],[-.354,.1],[-.354,-.356],[-.181,-.356],[-.181,.071],[.181,.071],[.181,-.356]]
      solid(matte,0,.168,o,[bore(.066,0,.205)],.026)
      for(let i of signs)box(glint,i*.217,.164,-.29,.153,.084,.135,.028)
      break
    }
    case 'cap':{
      solid(silver,0,.095,rect(.808,.646,.125),[],.044)
      solid(matte,.095,.183,rect(.651,.514,.124),[],.06)
      peg(deep,0,.278,0,.19,.034,hi?26:10)
      peg(glint,0,.312,0,.144,.012,hi?26:10)
      corners(.304,.207,(x,z)=>cap(x,.095,z,.024))
      break
    }
    case 'rack':{
      solid(silver,0,.064,rect(.854,.661,.032),[rect(.502,.32,.039)],.023)
      for(let s of signs){
        box(matte,s*.388,.064,0,.078,.147,.596)
        box(alloy,s*.328,.211,0,.198,.052,.596)
        for(let i of signs)hole(s*.336,.265,.161*i,.052)
      }
      break
    }
    case 'module':{
      box(ink,0,0,0,.823,.149,.685,.043)
      box(matte,0,.149,0,.729,.056,.594,.03)
      box(slate,-.121,.205,0,.292,.073,.29)
      decal(silver,-.121,.28,0,.206,.203)
      for(let i=-2;i<=2;i++){
        box(black,.195,.205,.098*i,.156,.047,.041)
        decal(brass,-.251+i*.087,.207,.23,.049,.062)
      }
      if(hi)corners(.327,.251,(x,z)=>cap(x,.205,z,.022))
      break
    }
    case 'duct':{
      solid(matte,0,.08,rect(.84,.694,.143),[rnd(.208)],.034)
      hub(silver,.08,.232,.208,.264)
      hub(steel,.312,.028,.209,.287)
      corners(.315,.219,(x,z)=>cap(x,.08,z,.053))
      break
    }
    case 'angle':{
      let h=[bore(.131)]
      corners(.294,.176,(x,z)=>h.push(bore(.053,x,z)))
      solid(silver,0,.053,rect(.819,.648,.046),h,.029)
      box(alloy,0,.053,-.296,.781,.267,.054)
      box(silver,0,.32,-.225,.781,.03,.202)
      for(let i of signs)hole(i*.219,.352,-.232,.045)
      break
    }
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx)
  if(key==='wrist'){
    // A single instance buffer holds both stock and machined adapters. The
    // second topology state continues the OD across the 16 × 10 mm slot.
    const pre=g.attributes.position.clone(),preNormal=g.attributes.normal.clone()
    for(let i=0;i<pre.count;i++){
      let x=pre.getX(i)/.0064,z=pre.getZ(i)/.0064
      if(z<48||Math.abs(x)>8.01)continue
      let r=hi&&pre.getY(i)>.1279?60*.987:60
      let a=z>53?x:x*.83,b=Math.sqrt(r*r-a*a)
      pre.setXYZ(i,a*.0064,pre.getY(i),b*.0064)
      let ny=preNormal.getY(i)
      if(hi&&ny!==1&&Math.abs(ny)>.001)ny=.299
      const s=Math.sqrt(Math.max(0,1-ny*ny))/r
      preNormal.setXYZ(i,a*s,ny,b*s)
    }
    g.morphAttributes.position=[pre];g.morphAttributes.normal=[preNormal]
  }
  g.computeBoundingBox()
  cache.set(id,g)
  return g
}

const families=[
  ['hub','wrist','spider'],['clip','rack'],['plate','panel','frame'],
  ['manifold','casing','duct'],['bracket','spider'],['frame','rack','module'],
  ['fan','pulley'],['cap','module'],['hub','shaft','pulley'],['angle','bracket','plate']
]
const heroes={Body:'wrist',Cover:'cover',Hardware:'kit',Kit:'motor'}
const tones=[0xf4f7ff,0xbaceda,0xe29f67,0xb4bdc2,0x5d7181,0x91a9b9,0xabcae1,0xe7e6cf,0x98a0a6,0xf6f8fa,0xdba269,0x77a3ba]
const polymers=[0xce8b3c,0x7597bc,0xecf4f5,0x3978a5,0x405267,0xb9b8a8,0x9e5f3b,0x667e93]
const mixHash=(n)=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0}

const names={wrist:'Machined flange',cover:'Wrist cover',kit:'Hardware kit',motor:'Wrist assembly',
  hub:'Bearing hub',pulley:'Drive pulley',casing:'Pump casing',spider:'Spider coupling',bracket:'Clevis',
  shaft:'Stepped shaft',manifold:'Flow manifold',fan:'Impeller',plate:'Mounting plate',panel:'Vent panel',
  frame:'Four-port frame',clip:'Retaining clip',cap:'Sensor cap',rack:'Chassis rail',module:'Control module',
  duct:'Duct transition',angle:'Angle bracket'}
const roundParts=new Set(['hub','pulley','fan','shaft','wrist','spider','duct'])
const variants=new WeakMap()
// The ID describes geometry alone. Palette, fixture orientation and current
// production state do not inflate the count of distinct designs in a snapshot.
export function variantFor(e,i=0){
  if(e.own)return {id:'cad-'+e.code,shape:'own',name:'Your CAD part',color:0xffb45c}
  let seats=variants.get(e)
  if(!seats){seats=[];variants.set(e,seats)}
  if(seats[i])return seats[i]
  const {sku,hero}=e,seed=mixHash(sku),family=families[sku%10],v=mixHash(seed+i)
  const j=i+(v%3),style=family.length===3&&i%4===3?1:0
  const shape=hero?heroes[e.branch]||'motor':family[(seed+style)%family.length]
  const w=hero?1000:828+(v%18)*10,d=hero||roundParts.has(shape)?w:782+((v>>>8)%23)*10
  const h=hero?1000:694+((v>>>4)%31)*10
  const palette=sku%10===1||sku%10===7?polymers:tones
  return seats[i]={
    id:shape+'-'+w+'-'+h+'-'+d,shape,name:hero&&shape==='wrist'?'WR-204 adapter':names[shape],
    width:w*.001,height:h*.001,depth:d*.001,rotated:!hero&&((v>>>7)%4===0),
    color:hero?0xffffff:palette[(seed+Math.floor(j/4))%palette.length]
  }
}
export function createFleetParts(scene){
  const root=new T.Group();root.name='Batch nests · active parts';scene.add(root)
  const cut={morphTargetInfluences:[0]},stock={morphTargetInfluences:[1]}
  const bins=new Map(),m=new T.Matrix4(),tint=new T.Color()
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.57,roughness:.29})
  const plastic=new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.51})
  const highlight=new T.MeshBasicMaterial({color:0x57ffdb,toneMapped:false})
  const footprint=new T.RingGeometry(.421,.458,26).rotateX(-PI/2)
  const selectedRings=new T.InstancedMesh(footprint,highlight,12)
  selectedRings.frustumCulled=false;selectedRings.count=0;root.add(selectedRings)
  function bin(key,hi){
    let id=key+(hi?'.d':'')
    if(bins.has(id))return bins.get(id)
    let b=new T.InstancedMesh(geometry(key,hi),['clip','cap','cover'].includes(key)?plastic:material,hi?216:1944)
    if(key==='wrist')b.setMorphAt(0,cut)
    b.name='WIP · '+key+(hi?' / close':'')
    b.frustumCulled=false;b.count=0;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    b.setColorAt(0,tint);b.instanceColor.setUsage(T.DynamicDrawUsage)
    bins.set(id,b);root.add(b)
    return b
  }
  // Contact shadows follow the unit footprints in one instanced pass.
  const shade=new Uint8Array(32*32*4)
  for(let z=0;z<32;z++)for(let x=0;x<32;x++){
    let falloff=Math.hypot(x-15.5,z-15.5)/16
    shade[(32*z+x)*4+3]=Math.round(214*(1-T.MathUtils.smoothstep(falloff,.48,1.02)))
  }
  const stamp=new T.DataTexture(shade,32,32)
  stamp.magFilter=stamp.minFilter=T.LinearFilter;stamp.needsUpdate=true
  const contact=new T.InstancedMesh(new T.PlaneGeometry(1.08,1.08).rotateX(-PI/2),new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false}),1944)
  contact.frustumCulled=false;contact.count=0;contact.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(contact)
  const X=[],Z=[]
  for(let n=0;n<162;n++){
    let h=Math.floor(n/18),b=bays[n%18]
    X.push((h%3-1)*42+b.x);Z.push((Math.floor(h/3)-1)*34+b.z)
  }
  function update(t,sample,focus=-1,selected=-1){
    for(let b of bins.values())b.count=0
    selectedRings.count=0;contact.count=0
    for(let n=0;n<162;n++){
      let e=sample[n]
      if(!e)continue
      if(e.own)continue
      const {sku,hero,qty,kind}=e,hi=focus===Math.floor(n/18)
      let u=T.MathUtils.clamp((t-e.start)/(e.end-e.start),0,1)
      let grow=kind==='polymer'||kind==='metal'
      for(let i=0;i<qty;i++){
        let unit=variantFor(e,i),a=unit.shape
        // Match the carriage's serpentine traversal in atlas.js. An unvisited
        // seat holds raw stock until the tool actually reaches that seat.
        let col=i%4,row=Math.floor(i/4),sequence=col*3+(col%2===0?row:2-row)
        let pending=sequence+.43>u*12
        if(hero&&kind==='assembly'&&pending)a='wrist'
        const preform=hero&&kind==='cnc'&&pending&&e.source==='base'
        if(kind==='cnc'&&pending&&!preform&&sku%10!==3)a=['wrist','hub','pulley','shaft','spider'].includes(a)?'blank':'billet'
        if(kind==='laser'&&pending)a='plateBlank'
        if(!hero&&kind==='stock'&&![1,7].includes(sku%10))a=sku%10===5?'plateBlank':sku%10===0?'blank':'billet'
        let b=bin(a,hi),w=unit.width,d=unit.depth,h=unit.height*(grow?.08+.92*u:1)
        if(hero&&a==='blank'){w=d=62*.0064/.437;h=24*.0064/.237}
        let x=X[n]+(i%4)-1.5,z=Z[n]+Math.floor(i/4)-1,y=1.105
        m.makeScale(w,1,d);m.setPosition(x,1.102,z);contact.setMatrixAt(contact.count++,m)
        if(unit.rotated)m.set(0,0,d,x, 0,h,0,y, -w,0,0,z, 0,0,0,1)
        else m.set(w,0,0,x, 0,h,0,y, 0,0,d,z, 0,0,0,1)
        tint.setHex(unit.color)
        if(kind==='finish')tint.multiplyScalar(.86+.14*u)
        if(a==='wrist')b.setMorphAt(b.count,preform?stock:cut)
        b.setMatrixAt(b.count,m);b.setColorAt(b.count++,tint)
        if(selected===n){
          m.makeTranslation(x,1.103,z);selectedRings.setMatrixAt(selectedRings.count++,m)
        }
      }
    }
    contact.visible=contact.count>0
    if(contact.visible)contact.instanceMatrix.needsUpdate=true
    selectedRings.visible=selectedRings.count>0
    if(selectedRings.visible)selectedRings.instanceMatrix.needsUpdate=true
    for(let b of bins.values()){
      b.visible=b.count>0
      if(!b.visible)continue
      if(b.morphTexture)b.morphTexture.needsUpdate=true
      b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16)
      b.instanceColor.clearUpdateRanges();b.instanceColor.addUpdateRange(0,b.count*3)
      b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true
    }
  }
  return {update,root}
}
