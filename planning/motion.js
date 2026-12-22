// Fast rigid assemblies keep parent transforms, robot joints and all moving
// indicators. Rebuild only once per assembly if frame time demands it.
import * as T from 'three'
const unitBox=new T.BoxGeometry(1,1,1).toNonIndexed()
const cylinders=[8,14,22].map(n=>new T.CylinderGeometry(1,1,1,n).toNonIndexed())
const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x303538})
const candidates=[]
export function registerAssembly(root,buckets) {
 const sources=[]
 for(let items of buckets.values()){
  let m=items[0].material
  if(items.length<2||!m.isMeshStandardMaterial||m.map||m.emissiveIntensity>0&&m.emissive.getHex()!==0)continue
  sources.push(...items)
 }
 if(sources.length<5)return null
 const itemSet=new Set(sources)
 const inv=root.matrixWorld.clone().invert()
 const keep=[],full=[]
 for(let o of sources)keep.push({g:o.geometry,mat:new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),rgb:o.material.color})
 const entry={root,keep,full,proxy:null,active:false}
 candidates.push(entry)
 return (items,b)=>{if(itemSet.has(items[0]))full.push(b)}
}
const bsize=new T.Vector3(),world=new T.Matrix4(),normal=new T.Matrix3(),p=new T.Vector3()
function build(c){
 const xyz=[],norm=[],rgb=[]
 for(let item of c.keep){
  let {g,mat,rgb:color}=item
  if(!g.boundingBox)g.computeBoundingBox()
  g.boundingBox.getSize(bsize)
  const max=Math.max(bsize.x,bsize.y,bsize.z)
  if(max<.046)continue
  world.copy(mat)
  if(g.isBoxGeometry||g.type==='BoxGeometry'||g.type==='RoundedBoxGeometry'){
   world.scale(bsize);g=unitBox
  }else if(g.type==='CylinderGeometry'&&g.parameters.radiusTop===g.parameters.radiusBottom){
   let r=g.parameters.radiusTop
   world.scale(p.set(r,g.parameters.height,r));g=cylinders[r>.22?2:r>.06?1:0]
  }else if(g.type==='TubeGeometry'&&g.parameters.radius<.011&&max<.5)continue
  let v=g.attributes.position,n=g.attributes.normal
  if(!v||!n)continue
  normal.getNormalMatrix(world)
  for(let k=0;k<(g.index?g.index.count:v.count);k++){
   const i=g.index?g.index.getX(k):k
   p.fromBufferAttribute(v,i).applyMatrix4(world)
   xyz.push(p.x,p.y,p.z)
   p.fromBufferAttribute(n,i).applyNormalMatrix(normal)
   norm.push(p.x,p.y,p.z)
   rgb.push(color.r,color.g,color.b)
  }
 }
 c.keep=null
 const g=new T.BufferGeometry()
 for(let [name,arr] of [['position',xyz],['color',rgb],['normal',norm]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 const m=new T.Mesh(g,finish)
 m.visible=false;m.castShadow=m.receiveShadow=true
 c.root.add(m);c.proxy=m
}
export function motionMode(on){
 for(let c of candidates){
  if(c.active===on)continue
  if(!c.proxy)build(c)
  c.active=on;c.proxy.visible=on
  for(let obj of c.full)obj.visible=!on
 }
}

// Omit details whose projected size is only a few pixels. Use a temporary
// draw list so user-set visibility and the full-quality still remain intact.
const cullCenter=new T.Vector3(),culled=[],worldToScreen=new T.Matrix4(),minSize=new T.Vector3()
export function simplifyVisible(scene,camera,height,aggressive,rect,w,h){
 scene.updateMatrixWorld()
 worldToScreen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const focal=height*.5*camera.projectionMatrix.elements[5]
 const a=rect?rect.x/w*2-1:-1,b=rect?(rect.x+rect.width)/w*2-1:1
 const top=rect?1-rect.y/h*2:1,bottom=rect?1-(rect.y+rect.height)/h*2:-1
 scene.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.children.length||!o.geometry||o.isSkinnedMesh)return
   const g=o.geometry
   if(!g.boundingSphere)g.computeBoundingSphere()
   const radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()
   if(radius>7)return
   cullCenter.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld)
   const dist=cullCenter.distanceTo(camera.position)
   if(dist<radius*1.6||dist<.05)return
   const px=radius*focal/dist
   const limit=(aggressive?5.25:2.6)*(o.material?.map?.isCanvasTexture?.65:1)
   let skip=px<limit
   if(!skip&&rect){
     const v=cullCenter.applyMatrix4(worldToScreen),margin=px*3.5/height
     skip=v.x<a-margin||v.x>b+margin||v.y<bottom-margin||v.y>top+margin
   }
   if(skip){o.visible=false;culled.push(o)}
 })
}
export function restoreVisible(){
 for(const o of culled)o.visible=true
 culled.length=0
}
