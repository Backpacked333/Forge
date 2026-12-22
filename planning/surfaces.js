import * as T from 'three'
// Seamless, seeded surface maps. RGB channels separate random microtexture,
// rolling mill direction and low-frequency variation, all filtered by mipmaps.
function finishMap(){
 const n=512,b=new Uint8Array(n*n*4),bands=new Float32Array(n*n)
 let seed=717
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let k=4;k<=256;k*=2){
  const r=Float32Array.from({length:k*k},()=>rand()-.5)
  for(let i=0;i<n;i++){
   const a=i*k/n,l=Math.floor(a),v=a-l,y=l*k,y1=(l+1)%k*k
   for(let j=0;j<n;j++){
    let c=j*k/n,x=Math.floor(c),x1=(x+1)%k,u=c-x
    bands[i*n+j]+=((r[x+y]*(1-u)+r[x1+y]*u)*(1-v)+(r[x+y1]*(1-u)+r[x1+y1]*u)*v)*.35
   }
  }
 }
 for(let y=0;y<n;y++){
  let f=rand()
  for(let x=0;x<n;x++){
   let k=y*n+x
   b[k*4]=rand()*255;b[k*4+1]=255*(f*.72+rand()*.28);b[k*4+2]=255*T.MathUtils.clamp(.5+bands[k],0,1);b[k*4+3]=255
  }
 }
 const tex=new T.DataTexture(b,n,n,T.RGBAFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
const surface=finishMap()
export function treat(object){
 object.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.transparent||m.vertexColors||m.userData.coated||m.emissiveIntensity>0&&m.emissive.getHex()!==0)return
  m.userData.coated=true
  m.onBeforeCompile=sh=>{
   sh.uniforms.forgetex={value:surface}
   sh.vertexShader='varying vec2 vMill;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vMill=vec2(position.x+position.z*.521-position.y*.134,position.y+position.z*.906+position.x*.029);
   `)
   sh.fragmentShader='uniform sampler2D forgetex; varying vec2 vMill;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec3 grit=texture2D(forgetex,vMill*1.27).rgb-vec3(.5);
    vec3 fineSurface=texture2D(forgetex,vMill*vec2(.87,4.3)).rgb-vec3(.5);
    float brushed=smoothstep(.4,.87,metalness);
    float tooth=grit.r*.5+fineSurface.r*.5+brushed*(grit.g*.78+fineSurface.g*.61);
    roughnessFactor=clamp(roughnessFactor+tooth*.135+grit.b*.055,.105,.97);
    diffuseColor.rgb*=1.+(.084*tooth+.047*grit.b);
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3(grit.r,fineSurface.g,grit.g)*(.017+.031*brushed));
   `)
  }
  m.customProgramCacheKey=()=> 'forgeFinish1'
  m.needsUpdate=true
 })
}
export function concrete(a,w,h){
 let seed=225
 function rand(){return ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 // Epoxy joints, rubber transfer and brushed concrete scuffs.
 a.save()
 for(let i=0;i<320;i++){
   let x=rand()*w,y=rand()*h,size=20+rand()*245
   let g=a.createRadialGradient(x,y,1,x,y,size)
   g.addColorStop(0,rand()>.5?'#adc0d412':'#00091614');g.addColorStop(1,'#09122500')
   a.fillStyle=g;a.fillRect(x-size,y-size,size*2,size*2)
 }
 for(let i=0;i<235;i++){
   a.strokeStyle=rand()>.25?'#08172917':'#dfeaff12';a.lineWidth=.35+rand()*1.6
   let x=rand()*w,y=rand()*h;a.beginPath();a.moveTo(x,y);a.lineTo(x+rand()*130-65,y+rand()*85-42);a.stroke()
 }
 for(let v of [-.89,.54])for(let t of [-.35,.35]){
  let z=(10+v+t)*h/20
  for(let j=0;j<220;j++){let x=rand()*w,y=z+(rand()+rand()-1)*10;a.strokeStyle='#07142512';a.lineWidth=rand()*3;a.beginPath();a.moveTo(x,y);a.lineTo(x+rand()*110,y+rand()*2-1);a.stroke()}
 }
 for(let i=0;i<27000;i++){
   a.fillStyle=rand()>.53?'#13233124':'#dceaff22'
   a.fillRect(rand()*w,rand()*h,rand()*2.9,rand()*2.1)
 }
 a.restore()
}
