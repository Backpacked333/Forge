import {createAdapter} from './adapter.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
const ns='http://www.w3.org/2000/svg'
function elem(tag,props,parent,str){
 const el=document.createElementNS(ns,tag)
 for(let [k,v] of Object.entries(props))el.setAttribute(k,v)
 if(str)el.textContent=str
 parent.append(el)
 return el
}
const pt=p=>p.map(x=>x.toFixed(1)).join(',')
const mid=(a,b)=>a.map((x,i)=>(x+b[i])*.5)
function drawing(){
 const layer=document.getElementById('ordInk')
 const defs=elem('defs',{},layer)
 const marker=elem('marker',{id:'tip',orient:'auto-start-reverse',markerWidth:8,markerHeight:8,refX:7,refY:3.5,markerUnits:'userSpaceOnUse'},defs)
 elem('path',{fill:'#d8e3e8',d:'M0 1L7 3.5 0 6 1.8 3.5Z'},marker)
 const dims=['100.00 mm','60.00 mm','20.00'].map((s,i)=>{
   const g=elem('g',{},layer)
   const fine=elem('path',{class:'ext'},g)
   const span=elem('path',{'marker-start':'url(#tip)','marker-end':'url(#tip)'},g)
   const text=elem('text',{'text-anchor':'middle'},g,s)
   return (a,b,c,d,fs)=>{
     const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len
     let side=(dy*(c[0]-a[0])-dx*(c[1]-a[1]))>0?-1:1
     const offset=(a,d)=>[a[0]+dy*side*d,a[1]-dx*side*d]
     const start=offset(a,d),end=offset(b,d),m=offset(mid(start,end),i===2?fs*1.95:fs*.84)
     g.style.display= (len<(i===2?27:fs*6)||m[0]<25||m[1]<10)?'none':''
     fine.setAttribute('d',`M${pt(a)}L${pt(offset(a,d+7))}M${pt(b)}L${pt(offset(b,d+7))}`)
     span.setAttribute('d',`M${pt(start)}L${pt(end)}`)
     let angle=i===2?0:Math.atan2(dy,dx)*180/Math.PI
     if(angle>90)angle-=180
     if(angle< -90)angle+=180
     text.setAttribute('transform',`translate(${pt(m)}) rotate(${angle})`)
   }
 })
 const notes=[['slot','2× 22 × 8','±0.10 mm'],['hole','4× Ø6.60','THRU'],['bore','Ø42.00','mm']].map(([k,a,b],i)=>{
   const g=elem('g',{class:'leader'},layer),line=elem('path',{},g)
   const label=elem('g',{},g)
   elem('text',{x:1,y:'-.42em'},label,a)
   elem('text',{class:'sub',x:1,y:'1.14em'},label,b)
   const dot=elem('g',{},g)
   elem('circle',{r:7,fill:'#51e8d92b'},dot);elem('circle',{r:3.3,fill:'#40e5d5'},dot)
   return (points,w,h,f)=>{
     const src=points[k],center=points.center,sz=(i===2?4.8:6)*f
     let x=i===0?.035*w:i===1?w-.036*w-sz:center[0]+f*.4
     let y=i===0?Math.max(h*.22,src[1]-h*.117):i===1?Math.max(45,src[1]-h*.14):center[1]+f*1.05
     if(i<2 && (src[0]<center[0])!== (i===0))x=w-sz-x
     if(i===1)y=Math.max(26,src[1]-Math.min(w,h)*.177)
     if(i===2&&w<460)y+=9
     const end=x+sz
     const joint=[src[0]<(x+end)/2?x:end,y]
     line.setAttribute('d',`M${x},${y}H${end}M${pt(joint)}L${pt(src)}`)
     dot.setAttribute('transform',`translate(${pt(src)})`)
     label.setAttribute('transform',`translate(${x},${y})`)
   }
 })
 return (obj,w,h)=>{
   const point={}
   for(let [k,v] of Object.entries(obj.anchors)){
     const p=obj.root.localToWorld(v.clone()).project(obj.camera)
     point[k]=[(p.x+1)*w*.5,(1-p.y)*h*.5]
   }
   const {leftBack:a,rightBack:b,rightFront:c,leftFront:d,base:e,center}=point
   const f=Math.min(17,Math.max(10,Math.min(h,w*.82)*.0205)),off=Math.min(56,Math.min(w,h)*.062)
   layer.style.fontSize=f+'px'
   const angle=obj.camera.position.y/obj.camera.position.length()
   const tooClose=obj.camera.position.length()<175
   layer.style.opacity=angle<.24||tooClose||Math.abs(obj.camera.position.x/obj.camera.position.length())>.63||obj.camera.position.z<0?'0':'1'
   dims[0](a,b,center,off,f);dims[1](b,c,center,off*.88,f);dims[2](c,e,center,off*.66,f)
   for(let n of notes)n(point,w,h,f)
 }
}
export function viewer(rr,view){
 const model=createAdapter(),camera=model.camera,control=new OrbitControls(camera,view)
 const draw=drawing(),area=document.getElementById('ordSpace')
 control.minDistance=110;control.maxDistance=350;control.enableDamping=true;control.dampingFactor=.1;control.enablePan=false
 control.zoomSpeed=.64;control.rotateSpeed=.75;control.maxPolarAngle=Math.PI*.49
 control.enabled=false
 control.saveState()
 let home=true,last='',elapsed=0
 control.addEventListener('start',()=>{home=false})
 function reset(){control.reset();control.update();home=true;last=''}
 view.addEventListener('dblclick',()=>{if(control.enabled)reset()})
 function render(t,dt,S){
  let {x,y,width:w,height:h}=area.getBoundingClientRect()
  if(!w||!h){x=0;y=0;w=view.clientWidth;h=view.clientHeight}
  if(home&&!matchMedia('(prefers-reduced-motion: reduce)').matches)elapsed+=dt
  model.root.rotation.y=.048*Math.sin(elapsed*.34)
  camera.aspect=w/h
  camera.fov=2*Math.atan(Math.tan(14*Math.PI/180)*Math.max(1,1.42/camera.aspect))*180/Math.PI
  camera.updateProjectionMatrix()
  control.dampingFactor=1-Math.exp(-dt*12);control.update()
  model.update(t,dt)
  const rect=[x,view.clientHeight-y-h,w,h]
  rr.setViewport(...rect);rr.setScissor(...rect);rr.setScissorTest(true)
  rr.toneMappingExposure=(S.night?.54:1)*S.exposure/104
  rr.render(model.scene,camera)
  rr.setScissorTest(false);rr.setViewport(0,0,view.clientWidth,view.clientHeight)
  const key=[w,h,...camera.position.toArray(),model.root.rotation.y].map(n=>n.toFixed(4)).join()
  if(key!==last){draw(model,w,h);last=key}
 }
 return {render,reset,enable(v){control.enabled=v;if(v)reset()}}
}

