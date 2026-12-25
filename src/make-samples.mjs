// Regenerate the three original STL examples with node make-samples.mjs.
// All dimensions are millimetres, positive Z is up. These are demo meshes.
import {Vector2, Vector3, ShapeUtils} from 'three'
import {writeFileSync, mkdirSync} from 'node:fs'
import {inspectMesh} from './meshcheck.js'
import assert from 'node:assert/strict'
const {PI, sin, cos, sqrt, atan2, hypot} = Math, tau = 2*PI
const seq = (n,f) => Array.from({length:n},(_,i)=>f(i))
const point = (x,y) => new Vector2(x,y)
const snap=v=>Math.abs(v)<1e-9?0:v
const polar = (a,r,z) => new Vector3(snap(r*cos(a)),snap(r*sin(a)),z)
const folder = new URL('./assets/examples/',import.meta.url)
mkdirSync(folder,{recursive:true})
let triangles=[]
const face=(...p)=>triangles.push(p)
const quad=(a,b,c,d)=>{face(a,b,c);face(c,d,a)}
// Keep the entire surface connected. Check signed volume and directed edge pairs
// after float32 rounding, then validate using the actual browser import pipeline.
async function save(id,dims,genus){
  const vertices = new Map(), edges = new Map(), parent = []
  const vertex=({x,y,z})=>{
    const key=[x,y,z].map(Math.fround).join('/')
    if(!vertices.has(key)){parent.push(vertices.size);vertices.set(key,vertices.size)}
    return vertices.get(key)
  }
  function root(a){return a===parent[a]?a:(parent[a]=root(parent[a]))}
  function join(a,b){const x=root(a),y=root(b);parent[Math.max(x,y)]=Math.min(x,y)}
  let volume=0, smallest=Infinity
  let data=Buffer.alloc(84+50*triangles.length)
  data.write('FORGE   '+id+'   SINGLE BODY   MM   Z-UP')
  data.writeUInt32LE(triangles.length,80)
  let p=84
  const vec=v=>{for(let q of v.toArray()){data.writeFloatLE(q,p);p+=4}}
  for(const tri of triangles){
    const [a,b,c]=tri.map(v=>new Vector3(...v.toArray().map(Math.fround)))
    const normal=b.clone().sub(a).cross(c.clone().sub(a))
    smallest=Math.min(smallest,normal.length()/2)
    volume+=a.dot(normal)/6
    vec(normal.normalize());vec(a);vec(b);vec(c);p+=2
    for(let [p,q] of [[a,b],[b,c],[c,a]]){
      const u=vertex(p),v=vertex(q);join(u,v)
      const key=[Math.min(u,v),Math.max(u,v)].join('/')
      let pair=edges.get(key)||[0,0];pair[u<v?0:1]++;edges.set(key,pair)
    }
  }
  const bad=[...edges].filter(([k,[a,b]])=>a!==1||b!==1)
  if(bad.length){console.log(id,bad.length,'open or inconsistent edges',bad.slice(0,8));throw Error('Topology')}
  assert.ok(volume>0);assert.ok(smallest>0)
  assert.equal(new Set(parent.map((_,i)=>root(i))).size,1)
  assert.equal(vertices.size-edges.size+triangles.length,2-2*genus)
  const f=new File([data],id+'.stl')
  const m=await inspectMesh(f)
  assert.deepEqual(m.dims,dims);assert.equal(m.closed,true);assert.ok(Math.abs(volume-m.volume)<1e-5)
  console.log(id,{dims:m.dims,faces:m.faces,volume,area:m.area,smallest,bytes:data.length})
  writeFileSync(new URL(f.name,folder),data)
  triangles=[]
}

// Rounded polygon in the mathematical XY plane. The fillet is tangent to both
// adjoining lines at the radius of each individual corner.
function rounded(seq){
  const path=[]
  const pos=i=>point(...seq[(i+seq.length)%seq.length])
  for(let i=0;i<seq.length;i++){
    const a=pos(i),u=pos(i-1).sub(a).normalize(),v=pos(i+1).sub(a).normalize()
    const radius=seq[i][2], half=Math.acos(u.dot(v))*.5
    const c=u.clone().add(v).normalize().multiplyScalar(radius/sin(half)).add(a)
    const start=u.clone().multiplyScalar(radius/Math.tan(half)).add(a).sub(c).angle()
    const sweep=(PI-half*2)*(u.cross(v)<0?1:-1)
    const n=Math.ceil(Math.abs(sweep)*11)
    for(let k=0;k<=n;k++){
      const th=start+sweep*k/n
      path.push(point(c.x+radius*cos(th),c.y+radius*sin(th)))
    }
  }
  return path
}
function mountingPlate(){
  let outline=rounded([
    [-120,49,12],[-102,71,12],[-78,71,8],[-65,64,7],[-37,64,7],[-23,71,12],
    [23,71,12],[37,64,7],[65,64,7],[78,71,8],[102,71,12],[120,49,12],
    [120,-49,12],[102,-71,12],[78,-71,8],[65,-64,7],[37,-64,7],[23,-71,12],
    [-23,-71,12],[-37,-64,7],[-65,-64,7],[-78,-71,8],[-102,-71,12],[-120,-49,12]
  ])
  const holes=[]
  function bore(x,y,d,n=48){
    const phase=.0035*(holes.length+1)
    holes.push(seq(n,i=>point(x+cos(tau*i/n+phase)*d/2,y+sin(tau*i/n+phase)*d/2)))
  }
  function channel(r,w,ang,spread){
    let a=ang-spread/2,b=ang+spread/2,g=w/2,path=[]
    const curve=(x,y,z,off,range,n)=>{for(let i=0;i<n;i++){
      const t=off+i*range/n
      path.push(point(x+z*cos(t),y+z*sin(t)))
    }}
    curve(0,0,r+g,a,spread,56)
    curve(r*cos(b),r*sin(b),g,b,PI,27)
    curve(0,0,r-g,b,-spread,56)
    curve(r*cos(a),r*sin(a),g,a+PI,PI,27)
    holes.push(path)
  }
  bore(0,0,62,160)
  for(let i=0;i<6;i++)bore(42*cos(tau*i/6),42*sin(tau*i/6),5.4)
  for(let y of [-1,1])channel(55,6,PI*y/2,1.64)
  for(let x of [-1,1]){
    for(let y of [-1,1]){
      bore(x*96,y*55,8.5)
      holes.push(rounded([[49,24,4],[61,39,5],[91,39,6],[101,29,6],[101,15,5],[93,9,5],[58,9,5]].map(([a,b,r])=>[a*x,b*y,r])))
    }
    for(let y of [-1,1]){
      // A slotted clamp point near each end, isolated from the lightening windows.
      const c=x*111,cy=y*23
      const arc=(a,b)=>seq(24,i=>point(c+3.1*cos(a+PI*i/23),cy+b+3.1*sin(a+PI*i/23)))
      holes.push([...arc(0,9),...arc(PI,-9)])
    }
    bore(x*60,0,4.6);bore(x*92,0,4.6)
  }
  if(ShapeUtils.isClockWise(outline))outline.reverse()
  holes.forEach(r=>{if(!ShapeUtils.isClockWise(r))r.reverse()})
  const indices=ShapeUtils.triangulateShape(outline,holes)
  let lo=[],hi=[]
  for(let contour of [outline,...holes]){
    const a=contour.map(p=>new Vector3(p.x,p.y,0)),b=contour.map(p=>new Vector3(p.x,p.y,3))
    lo.push(...a);hi.push(...b)
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      quad(a[i],a[j],b[j],b[i])
    }
  }
  for(let [i,j,k] of indices){
    face(hi[i],hi[j],hi[k]);face(lo[k],lo[j],lo[i])
  }
  return holes.length
}
await save('LP-240',[240,142,3],mountingPlate())

// A box for a sensor, with mistakes on purpose: a battery bay with sharp
// corners, a 1.2 mm wall beside it and a deep, narrow cable slot. The four
// holes are the size you drill for an M3 thread.
function sensorBox(){
  const H=26,side=(l,lo,hi)=>l.forEach((p,i)=>{const q=l[(i+1)%l.length];quad(at(p,lo),at(q,lo),at(q,hi),at(p,hi))})
  const at=(p,z)=>new Vector3(p.x,p.y,z)
  const box=(x0,x1,y,r)=>{const c=[[x0,-y],[x1,-y],[x1,y],[x0,y]];return r?rounded(c.map(p=>[...p,r])):c.map(p=>point(...p))}
  const outer=box(-56,56,38,8),pockets=[[box(-50,-12,26),4],[box(-10.8,36,26,4),4],[box(42.5,45.5,18,1.499),4]]
  for(const x of [-49,49])for(const y of [-31,31])pockets.push([seq(40,i=>point(x+1.25*cos(tau*i/40),y+1.25*sin(tau*i/40))),16])
  if(ShapeUtils.isClockWise(outer))outer.reverse()
  for(const [l] of pockets)if(!ShapeUtils.isClockWise(l))l.reverse()
  const cap=(l,holes,z,up)=>{const all=[l,...holes].flat();for(const [i,j,k] of ShapeUtils.triangulateShape(l,holes))up?face(at(all[i],z),at(all[j],z),at(all[k],z)):face(at(all[k],z),at(all[j],z),at(all[i],z))}
  side(outer,0,H);cap(outer,[],0,false);cap(outer,pockets.map(p=>p[0]),H,true)
  for(const [l,z] of pockets){side(l,z,H);cap([...l].reverse(),[],z,true)}
  return 0
}
await save('SB-112',[112,76,26],sensorBox())

// One connected polar loft, no intersecting blade meshes. The annular gaps
// share their boundary vertices with each root. The rear bowl reduces
// unnecessary material inside the hub and leaves a through bore.
function impeller(){
  const count=12, pitch=tau/count, M=10, sweep=24*pitch/M
  const A=11.45, B=37.35, span=B-A, stations=20, ends=4
  const number=stations+2*ends
  const height=r=>2.55+13.5*Math.max(0,1-(r-8)/21)**3.2
  const high=u=>21.65-13*u+2.65*u**3
  const arc=u=>sweep*u**1.65
  const atan=(r,w,v)=>{
    const u=(r-A)/span
    const slope=1.65*sweep/span*u**.65
    return [arc(u)+v*(.278-.161*u), w/r*sqrt(1+(r*slope)**2)]
  }
  function blade(j,v,w){
    const b=13+.46*v, e=35.8-.42*v
    let pos=[],neg=[]
    for(let i=0;i<=number;i++){
      let r,side=w
      if(i<=ends){
        const theta=PI*.5*i/ends
        r=b-w*cos(theta);side=w*sin(theta)
      }else if(i>=number-ends){
        const theta=PI*.5*(number-i)/ends
        r=e+w*cos(theta);side=w*sin(theta)
      }else r=b+(e-b)*(i-ends)/stations
      const [axis,a]=atan(r,side,v)
      const z=(1-v)*height(r)+v*high((r-A)/span)
      neg.push(polar(j*pitch+axis-a,r,z))
      pos.push(polar(j*pitch+axis+a,r,z))
    }
    return {pos,neg}
  }
  const profile=[[0,1.55],[.006,1.2],[.023,.975],[.052,.867],[.12,.825],[.29,.79],[.5,.755],[.69,.72],[.87,.69],[.963,.68],[.99,.616],[1,.468]]
  const rim=seq(count,j=>profile.map(([v,w])=>blade(j,v,w)))
  for(let j=0;j<count;j++){
    // Sweep the curved root and rounded tips up to the exit edge.
    const rings=rim[j]
    for(let l=1;l<rings.length;l++){
      const from=rings[l-1],to=rings[l]
      for(let i=0;i<number;i++){
        quad(from.pos[i],to.pos[i],to.pos[i+1],from.pos[i+1])
        quad(from.neg[i],from.neg[i+1],to.neg[i+1],to.neg[i])
      }
    }
    const tip=rings.at(-1)
    for(let i=0;i<number;i++){
      if(i===0)face(tip.neg[0],tip.neg[1],tip.pos[1])
      else if(i===number-1)face(tip.neg[i],tip.neg[i+1],tip.pos[i])
      else quad(tip.neg[i],tip.neg[i+1],tip.pos[i+1],tip.pos[i])
    }
    const gap=seq(number+1,i=>{
      const a=rim[j][0].pos[i],b=rim[(j+1)%count][0].neg[i]
      const from=atan2(a.y,a.x), to=atan2(b.y,b.x),delta=(to-from+tau)%tau
      return seq(M+1,k=>!k?a:k===M?b:polar(from+delta*k/M,hypot(a.x,a.y),a.z))
    })
    for(let i=0;i<number;i++)for(let k=0;k<M;k++)
      quad(gap[i][k],gap[i+1][k],gap[i+1][k+1],gap[i][k+1])
  }
  // Outer lip, rear bowl, shaft bore and boss. Index the rings by angular
  // direction instead of blade number so the underside has no artificial twist.
  const sections=[
    [B,height(B)],[37.58,2.51],[37.81,2.38],[37.95,2.17],[38,1.94],
    [38,.58],[37.95,.36],[37.82,.16],[37.58,.04],[37.31,0],
    [28,0],[26,.02],[24,.075],[22,.24],[20,.56],[18,1.12],[16,2.1],
    [14,3.6],[13,4.29],[12.5,4.48],[12,4.54],[11.5,4.48],[11,4.27],
    [10.65,3.94],[10.4,3.48],[10.3,2.98],[10.3,.55],[10.17,.25],[9.83,0],
    [4.35,0],[4,.35],[4,23.6],[4.4,24],[6.74,24],[7.08,23.94],[7.4,23.74],
    [7.62,23.44],[7.7,23.11],[7.7,17.36],[7.75,16.73],[7.85,16.31],[8,16],
    ...seq(7,i=>{const r=8+(A-8)*(i+1)/7;return [r,height(r)]})
  ]
  const annuli=sections.map(([r,z])=>seq(M*count,i=>polar(pitch*i/M,r,z)))
  for(let j=1;j<annuli.length;j++){
    const a=annuli[j-1],b=annuli[j]
    for(let i=0;i<a.length;i++){
      let n=(i+1)%a.length;quad(a[i],b[i],b[n],a[n])
    }
  }
}
impeller()
await save('AX-76',[76,76,24],1)
