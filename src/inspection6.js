import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The projector rides on an X carriage. Sweeping the actual part triangles
// keeps curved rims, through holes and pockets intact, even when scrubbing.
const v=(...p)=>new T.Vector3(...p)
const PI=Math.PI, TAU=2*PI
const {smootherstep:sm,lerp}=T.MathUtils

function scanMaterial(){
  return new T.ShaderMaterial({
    uniforms:{planeX:{value:0},gain:{value:0},fade:{value:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec3 localP;
      varying vec3 slope;
      void main(){
        localP=position;
        slope=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float planeX,gain,fade;
      varying vec3 localP;
      varying vec3 slope;
      void main(){
        float d=localP.x-planeX;
        float px=clamp(fwidth(localP.x),.0006,.02);
        float line=1.-smoothstep(.006,.012+px,abs(d));
        float glow=exp(-abs(d)*28.);
        // Structured light dots. Use the most normal axis to keep edges
        // readable on vertical walls as well as horizontal faces.
        vec3 n=abs(normalize(slope));
        vec2 proj=n.y>=max(n.x,n.z)?localP.xz:(n.x>n.z?localP.yz:localP.xy);
        vec2 q=proj*23.;
        vec2 w=clamp(fwidth(q),vec2(.018),vec2(.46));
        vec2 f=abs(fract(q+.5)-.5);
        float point=1.-smoothstep(.075,.09+.58*max(w.x,w.y),length(f));
        float mesh=1.-smoothstep(.005,.02,min(f.x,f.y)-.24*min(w.x,w.y));
        float left=1.-smoothstep(-.006,.006,d);
        float trace=left*(.52+.48*exp(d*3.));
        vec3 tint=mix(vec3(.002,.24,.26),vec3(.04,.91,.76),mesh*.73+point*.25);
        tint=mix(tint,vec3(.40,2.45,2.58),point);
        tint=mix(tint,vec3(.008,1.7,1.65),glow);
        tint=mix(tint,vec3(.68,5.8,6.0),line);
        float a=fade*trace*(.47+.18*mesh+.49*point)+gain*(line+.53*glow);
        if(a<.003)discard;
        gl_FragColor=vec4(tint,clamp(a,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

export function createInspection(parent,job){
  function group(host,x=0,y=0,z=0){
    const g=new T.Group();host.add(g);g.position.set(x,y,z);return g
  }
  const root=group(parent,5,0,0),gantry=group(root),slide=group(root),head=group(slide)
  root.name='FORGE optical inspection'
  const [width,height,depth]=job.size
  const std=(color,metalness=.4,roughness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness})
  const ivory=std(0xd8e3e7,.28,.29),nickel=std(0xa2b3c0,.82,.27),pale=std(0xe0e7ea,.88,.21),
    carbon=std(0x17222b,.48),black=std(0x070d11,.13,.46),metal=std(0x586670,.72,.33),
    cyan=std(0x00bea8,.62,.28),brass=std(0xdaa25d,.73,.27),
    optical=std(0x0b4251,.65,.12),led=new T.MeshBasicMaterial({color:new T.Color(.015,1.56,1.13)}),
    white=new T.MeshBasicMaterial({color:new T.Color(1.35,1.7,1.8)})
  const batches=new Map()
  function place(g,m,geo,x,y,z,rx=0,ry=0,rz=0){
    if(geo.index)geo=geo.toNonIndexed()
    if(rx||ry||rz)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)))
    geo.translate(x,y,z)
    if(!batches.has(g))batches.set(g,new Map())
    if(!batches.get(g).has(m))batches.get(g).set(m,[])
    batches.get(g).get(m).push(geo)
  }
  function block(g,m,x,y,z,w,h,d,r=0,rx=0){
    place(g,m,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,rx)
  }
  const axis=(g,m,x,y,z,r,h,dir='z',n=18,r2=r)=>place(g,m,new T.CylinderGeometry(r2,r,h,n),x,y,z,dir==='z'?PI/2:0,0,dir==='x'?PI/2:0)
  function stud(g,x,y,z,r=.018){
    axis(g,nickel,x,y,z,r,r*.59,'z',12)
    axis(g,black,x,y,z+r*.31,r*.52,.001,'z',6)
  }
  function tube(g,m,r,...pts){
    place(g,m,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),24,r,8),0,0,0)
  }
  function draw(g,geo,m,x,y,z){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o
  }
  function mark(g,x,y,z,w,h,word,detail){
    if(typeof document==='undefined')return
    const cv=document.createElement('canvas')
    cv.width=768;cv.height=Math.round(768*h/w)
    const ctx=cv.getContext('2d');if(!ctx)return
    ctx.fillStyle='#111e26';ctx.fillRect(0,0,cv.width,cv.height)
    ctx.fillStyle='#16d9b9';ctx.fillRect(0,0,16,cv.height)
    ctx.fillStyle='#ecf2f5';ctx.textBaseline='middle'
    ctx.font='bold '+Math.floor(cv.height*(detail?.47:.61))+'px Arial'
    ctx.fillText(word,43,cv.height*(detail?.36:.5),670)
    if(detail){
      ctx.font='bold '+Math.floor(cv.height*.2)+'px monospace'
      ctx.fillStyle='#70e4d9';ctx.fillText(detail,46,cv.height*.77,670)
    }
    let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    draw(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
  }
  // Paired base castings, uprights, servo ducts and chrome guide rails.
  for(const side of [-1,1]){
    const x=1.59*side
    block(gantry,carbon,x,-.86,-1.47,.55,1.47,.63,.038)
    block(gantry,metal,x,-.13,-1.47,.59,.16,.63,.024)
    block(gantry,ivory,x,1.40,-1.48,.34,3.04,.36,.049)
    block(gantry,nickel,x,1.45,-1.56,.39,3.05,.13,.022)
    block(gantry,carbon,x,1.38,-1.298,.193,2.68,.024,.005)
    block(gantry,metal,x,1.38,-1.28,.141,2.55,.024)
    block(gantry,black,x,1.38,-1.264,.084,2.53,.014)
    block(gantry,led,x,1.38,-1.253,.012,2.5,.009)
    block(gantry,carbon,x,.11,-1.46,.455,.32,.48,.036)
    for(let i=0;i<2;i++)for(let j of [-1,1])stud(gantry,x+j*.17,.04+i*.16,-1.215,.022)
    block(gantry,cyan,x,.29,-1.47,.377,.032,.4,.009)
    for(let i=0;i<11;i++)block(gantry,pale,x+.116*side,.56+i*.17,-1.296,.038,.005,.012)
    block(gantry,carbon,x,2.75,-1.435,.405,.445,.48,.035)
    for(let i=0;i<4;i++)block(gantry,black,x,2.65+i*.058,-1.19,.218,.025,.02)
    block(gantry,ivory,x,2.986,-1.44,.407,.085,.461,.031)
    block(gantry,carbon,x*.851,2.78,-1.327,.156,.387,.35,.021)
    for(const d of [-1,1])stud(gantry,x*.851,2.78+.135*d,-1.146,.019)
    block(gantry,white,x,2.458,-1.31,.152,.038,.028)
  }
  block(gantry,nickel,0,2.76,-1.512,3.02,.39,.205,.035)
  block(gantry,carbon,0,2.78,-1.4,3.02,.303,.052)
  for(let i=0;i<74;i++)block(gantry,metal,1.259-.0345*i,2.921,-1.365,.011,.018,.02)
  axis(gantry,pale,0,2.69,-1.344,.034,2.82,'x')
  axis(gantry,pale,0,2.87,-1.344,.034,2.82,'x')
  axis(gantry,black,0,2.78,-1.36,.038,2.62,'x')
  block(gantry,carbon,0,2.487,-1.502,2.7,.114,.285,.018)
  block(gantry,white,0,2.467,-1.358,2.40,.029,.015)
  block(gantry,ivory,0,2.778,-1.694,3.13,.39,.28,.032)
  mark(gantry,-1.59,.117,-1.215,.263,.081,'FORGE')
  mark(gantry,1.59,.117,-1.215,.263,.081,job.winner?.qc?.id||'QA')

  // Servo carriage. The overlapping Z-axis shells extend as the head lowers.
  block(slide,carbon,0,2.82,-1.174,.368,.47,.287,.024)
  block(slide,ivory,0,2.83,-1.024,.347,.407,.114,.02)
  block(slide,metal,0,2.818,-.957,.261,.31,.03)
  for(const sign of [-1,1])for(let i=0;i<2;i++)stud(slide,sign*.142,2.679+i*.288,-.963,.016)
  for(let i=0;i<4;i++)block(slide,black,0,2.75+i*.042,-.935,.15,.019,.019)
  axis(slide,metal,0,3.087,-1.152,.118,.113,'y')
  axis(slide,cyan,0,3.155,-1.152,.117,.022,'y')
  axis(slide,carbon,0,3.236,-1.152,.108,.145,'y')
  const sleeves=[]
  for(let i=0;i<3;i++){
    const g=group(slide)
    const w=.255-.041*i
    block(g,[metal,pale,carbon][i],0,-.289,-1.148,w,.622,w,.012)
    block(g,black,0,-.573,-1.148,w+.022,.042,w+.022,.008)
    block(g,nickel,0,-.548,-1.148,w+.019,.012,w+.019)
    if(!i)for(let j=0;j<12;j++)block(g,nickel,-.065,-j*.033-.091,-1.015,j%4?.028:.056,.006,.009)
    sleeves.push(g)
  }


  // Rigid optics carrier, twin receivers and an independent line projector.
  block(head,carbon,0,.071,-1.117,.254,.214,.239,.027)
  axis(head,pale,0,.052,-1.005,.084,.11)
  axis(head,black,0,.052,-.939,.071,.033)
  block(head,ivory,0,.028,-.77,.255,.162,.633,.038)
  block(head,metal,0,.029,-.75,.268,.084,.467,.012)
  for(const s of [-1,1]){
    tube(head,black,.017,[s*.096,.102,-1.167],[s*.093,.199,-.946],[s*.202,.198,-.64],[s*.292,.124,-.536])
    axis(head,brass,s*.292,.145,-.536,.029,.03,'y')
  }
  block(head,carbon,0,.035,-.55,1.03,.176,.235,.036)
  block(head,ivory,0,.083,-.558,1.064,.128,.251,.036)
  block(head,nickel,0,.008,-.424,.987,.047,.046,.012)
  block(head,cyan,0,.070,-.428,.935,.016,.017)
  block(head,led,0,.082,-.425,.181,.01,.017)
  for(const s of [-1,1]){
    const px=.364*s
    block(head,carbon,px,-.042,-.51,.228,.159,.183,.027)
    block(head,ivory,px,-.024,-.474,.236,.113,.124,.021)
    for(let i=0;i<5;i++)block(head,metal,px+(i-2)*.031,.149,-.562,.014,.008,.124)
    for(const u of [-1,1])stud(head,px+.073*u,-.024,-.408,.014)
    const eye=group(head,px,-.069,-.483)
    eye.rotation.order='YXZ'
    eye.rotation.x=.96;eye.rotation.y=-s*.655
    // Stacked lens barrel, aperture, coated glass and six index marks.
    for(const [z,r,len,m] of [[.022,.108,.067,black],[.057,.100,.017,nickel],
      [.076,.092,.022,black],[.091,.091,.009,cyan],[.111,.089,.034,carbon],
      [.136,.083,.016,pale],[.151,.080,.016,black],[.161,.061,.008,optical],
      [.166,.045,.008,black],[.169,.032,.012,optical],[.176,.021,.006,black]]){
      axis(eye,m,0,0,z,r,len,'z',32)
    }
    for(let j=0;j<6;j++)axis(eye,j===1?led:metal,.07*Math.sin(TAU*j/6),.07*Math.cos(TAU*j/6),.16,.0045,.003,'z',8)
    axis(eye,white,.016,.012,.18,.006,.004,'z',8)
    for(const q of [-1,1])stud(head,s*.489,.082+q*.035,-.431,.012)
  }
  const source=group(head,0,-.037,-.427)
  source.rotation.x=1.15
  block(source,black,0,0,.045,.254,.20,.161,.032)
  block(source,nickel,0,0,.119,.213,.16,.034,.012)
  block(source,carbon,0,0,.138,.182,.136,.016,.009)
  block(source,optical,0,0,.149,.042,.12,.015,.004)
  block(source,led,0,0,.159,.015,.105,.01)
  for(let i=-1;i<=1;i+=2)axis(source,metal,i*.068,0,.152,.014,.011,'z',12)
  mark(head,0,.08,-.419,.36,.086,'FORGE   /   OPTICS')
  // Bake rigid emitter and receiver frames into the moving optical head.
  for(const optic of head.children.slice()){
    const map=batches.get(optic)
    if(!map)continue
    optic.updateMatrix()
    for(const [mat,list] of map){
      const group=batches.get(head)
      if(!group.has(mat))group.set(mat,[])
      for(const geom of list)group.get(mat).push(geom.applyMatrix4(optic.matrix))
    }
    batches.delete(optic);optic.removeFromParent()
  }
  for(const [g,byM] of batches)for(const [mat,geos] of byM){
    const combined=mergeGeometries(geos)
    for(const geo of geos)geo.dispose()
    draw(g,combined,mat,0,0,0)
  }
  batches.clear()

  const part=draw(root,job.geometry,job.material,0,height/2,0)
  const stripe=draw(root,job.geometry,scanMaterial(),0,height/2,0)
  stripe.renderOrder=2
  const f=depth/2+.058,sx=width/2+.068
  const fanPlane=new T.BufferGeometry()
  fanPlane.setAttribute('position',new T.Float32BufferAttribute([
    0,1,-.36, 0,0,-f, 0,0,f
  ],3))
  fanPlane.setAttribute('uv',new T.Float32BufferAttribute([.5,1,0,0,1,0],2))
  const fan=draw(slide,fanPlane,new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{gain:{value:0}},
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float gain;varying vec2 q;
      void main(){
      float c=abs(q.x-.5)*2./max(.001,1.-q.y);
      float rim=smoothstep(.965,.998,c);
      float filaments=pow(.5+.5*cos(c*73.),6.);
      float falloff=.65+.5*q.y;
      gl_FragColor=vec4(.03,.85,1.,gain*falloff*(.12+.32*rim+.06*filaments));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  }),0,0,0)
  fan.renderOrder=3
  const projection=draw(slide,new T.PlaneGeometry(.075,f*2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{gain:{value:0}},
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float gain;varying vec2 q;
      void main(){
        float intensity=exp(-abs(q.x-.5)*10.);
        gl_FragColor=vec4(.1,1.8,2.,gain*intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }),0,.002,0)
  projection.rotation.x=-PI/2
  // A carriage slides a two-mark optical scale over the job. It lives in
  // station units. CAD is separately normalised to fit the inspection bay.
  const plate=group(root,0,height+.067,0)
  plate.name='Reference scale'
  block(plate,carbon,0,-.02,0,1.47,.064,.57,.017)
  block(plate,ivory,0,.016,0,1.4,.021,.49,.007)
  for(let i=-25;i<=25;i++){
    const span=i%5===0?.12:.057
    block(plate,black,i/50,.027,-.21+span/2,.004,.003,span)
  }
  for(const sign of [-1,1]){
    block(plate,black,sign*.5,.028,0,.02,.004,.42)
    block(plate,black,sign*.5,.028,0,.15,.004,.016)
    block(plate,metal,sign*.68,-.021,-.71,.051,.045,1.41,.004)
  }
  mark(plate,0,.031,.102,.7,.15,'REF   /   50.000 mm')
  if(plate.children.length)plate.children[0].rotation.x=-PI/2
  for(const [mat,geos] of batches.get(plate)){
    draw(plate,mergeGeometries(geos),mat,0,0,0)
    for(const geo of geos)geo.dispose()
  }
  batches.clear()
  const evidence=group(root)
  evidence.name='Measured span'
  const witness=new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
  const span=draw(evidence,new T.BoxGeometry(1,.008,.008),witness,0,0,0)
  const ends=[-1,1].map(()=>draw(evidence,new T.SphereGeometry(.018,14,10),witness,0,0,0))
  const ring=draw(evidence,new T.TorusGeometry(1,.021,6,80),witness,0,0,0)
  for(const child of evidence.children)child.renderOrder=5
  function markers(frame,visible,beam){
    const ref=frame?.reference,q=frame?.result?.check
    const show=visible&&!!q&&(ref?frame.card===1:frame.scan>.13)
    for(const child of evidence.children)child.visible=show
    if(!show)return
    const isX=!ref&&q.axis.endsWith('X')&&q.points.length
    const isY=!ref&&q.axis.endsWith('Y')
    const origin=q.points[0]||[0,height/2,0]
    if(ref)evidence.position.set(0,plate.position.y+.034,0)
    else evidence.position.set(origin[0],origin[1]+height/2,origin[2])
    evidence.rotation.set(isY?0:-PI/2,0,isX?PI/2:0)
    const reading=ref?frame.standard:q.readings[0]
    const ready=ref?!!reading:frame.gotRepeat||(!frame.log.verification&&frame.gotFirst)
    const length=ref?1:(ready?reading.value:q.target)*1.8/Math.max(...job.model.dims)
    span.scale.x=length
    ring.scale.setScalar(length/2)
    ring.visible=!ref&&q.measure.includes('diameter')
    witness.color.setHex(!ready?0x87e6ff:reading.pass?0x18ffbf:0xffac59)
    span.visible=ready||beam>=evidence.position.x+length/2
    ends.forEach((o,i)=>{
      o.position.x=(i-.5)*length
      o.visible=ready||beam>=evidence.position.x+(isX?0:o.position.x)
    })
  }
  const tip=v()
  function update(p=0,t=0,active=false,frame=null){
    const a=T.MathUtils.clamp(frame?.scan??p,0,1), live=!!active
    const ref=frame?.reference,card=frame?.card||0
    plate.position.z=-1.51*(1-sm(card,0,1))
    for(const child of plate.children)child.visible=live&&card>0
    const lift=live?sm(a,.015,.16)*(1-sm(a,.87,.986)):0
    const y=lerp(2.18,Math.min(2.18,1.056+.593*height+(ref?.085:0)),lift)
    head.position.y=y
    for(let i=0;i<sleeves.length;i++)sleeves[i].position.y=2.778-(2.18-y)*i*.5
    // Compact acceleration and braking zones leave a long constant-speed scan.
    const u=T.MathUtils.clamp((a-.16)/.64,0,1),r=.082
    const travel=(u<r?.5*u*u/r:u>1-r?1-r-.5*(1-u)**2/r:u-r*.5)/(1-r)
    let x=ref?lerp(-.69,.69,travel):lerp(-sx,sx,travel)
    const reach=sm(a,.018,.151)*(1-sm(a,.866,.984))
    slide.position.x=lerp(-1.04,x,reach)
    tip.set(5+slide.position.x,y-.182,-.36)
    const gain=live?sm(a,.14,.18)*(1-sm(a,.779,.835)):0
    part.visible=live
    markers(frame,live,slide.position.x)
    stripe.visible=live&&!ref&&a>.14&&a<.94
    fan.visible=projection.visible=gain>0
    const base=ref?plate.position.y+.033:.002
    projection.position.y=base
    projection.scale.y=ref?.24/f:1
    fan.position.y=base;fan.scale.y=tip.y-base
    const fanCoords=fanPlane.getAttribute('position')
    fanCoords.setZ(1,ref?-.24:-f);fanCoords.setZ(2,ref?.24:f)
    fanCoords.needsUpdate=true
    stripe.material.uniforms.planeX.value=slide.position.x
    stripe.material.uniforms.fade.value=sm(a,.14,.18)*(1-sm(a,.82,.939))
    stripe.material.uniforms.gain.value=gain
    projection.material.uniforms.gain.value=gain
    fan.material.uniforms.gain.value=gain*(.96+.04*Math.sin(t*47))
  }
  function dispose(){
    const materials=new Set(),geometries=new Set()
    root.traverse(o=>{
      if(!o.isMesh)return
      if(o.geometry!==job.geometry)geometries.add(o.geometry)
      if(o.material!==job.material)materials.add(o.material)
    })
    for(const g of geometries)g.dispose()
    for(const m of materials){m.map?.dispose();m.dispose()}
    root.removeFromParent()
  }
  update(0,0,false)
  return {tip,update,dispose}
}
