import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const pi=Math.PI, tau=pi*2, V=T.Vector3, lerp=T.MathUtils.lerp;
const sat=x=>Math.max(0,Math.min(1,x)), ramp=T.MathUtils.smootherstep;

// Reconstruct horizontal sections in part coordinates. Triangles use a
// half-open interval to avoid double counting vertices at a shared height.
function slice(geo,h) {
  const a=geo.attributes.position.array, triangles=geo.index?.array;
  const list=[],byPoint=new Map();
  const key=p=>Math.round(1e5*p[0])*1e6+Math.round(1e5*p[1]);
  function intercept(i,j){
    const f=(h-a[i+1])/(a[j+1]-a[i+1]);
    return [lerp(a[i],a[j],f),lerp(a[i+2],a[j+2],f)];
  }
  function put(p,e){
    let k=key(p),adj=byPoint.get(k);
    if(!adj)byPoint.set(k,adj=[]);
    adj.push(e);return k
  }
  const end=triangles?triangles.length:a.length/3;
  for(let i=0;i<end;i+=3){
    let b=triangles?triangles[i]*3:i*3,c=triangles?triangles[i+1]*3:b+3,d=triangles?triangles[i+2]*3:b+6;
    let u=a[b+1]<h,v=a[c+1]<h,w=a[d+1]<h;
    if(u===v&&v===w)continue;
    let l=u!==v?intercept(b,c):intercept(b,d),r=v!==w?intercept(c,d):intercept(b,d);
    if(key(l)===key(r))continue;
    let e={l,r,seen:false};
    e.kl=put(l,e);e.kr=put(r,e);list.push(e);
  }
  // Turn unordered intersections into continuous perimeter paths.
  const paths=[];
  for(let edge of list){
    if(edge.seen)continue;
    const points=[edge.l,edge.r];edge.seen=true;
    let last=edge.kr;
    for(;;){
      let next=byPoint.get(last).find(k=>!k.seen);if(!next)break;
      let left=next.kl===last;
      next.seen=true;last=left?next.kr:next.kl;points.push(left?next.r:next.l)
    }
    let distance=0;for(let i=1;i<points.length;i++)distance+=length(points[i-1],points[i]);
    paths.push({points,distance});
  }
  // Small features before the perimeter for sheet work.
  return paths.sort((a,b)=>a.distance-b.distance)
}
function length(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}

function toolpath(paths) {
  let total=0,prev;
  const edges=[],marks=[];
  for(const {points} of paths)for(let i=0;i<points.length;i++){
    let z=points[i];
    if(prev){
      const l=length(prev,z)*(i?1:.48);
      if(l>0){
        edges.push({prev,z,start:total,end:total+l,cut:i>0,draw:marks.length/3});
        if(i)marks.push(prev[0],0,prev[1],z[0],0,z[1]);total+=l
      }
    }
    prev=z
  }
  return {marks,point(t){
    if(!edges.length)return null;
    let p=t*total,l=0,r=edges.length-1;
    while(l<r){let m=l+r>>1;if(edges[m].end<p)l=m+1;else r=m}
    let k=edges[l],u=sat((p-k.start)/(k.end-k.start));
    return {prev:k.prev,x:lerp(k.prev[0],k.z[0],u),z:lerp(k.prev[1],k.z[1],u),cut:k.cut,lift:k.cut?0:Math.sin(pi*u),draw:k.draw+(u>=1&&k.cut?2:0)}
  }}
}

// Rasterize the submitted workpiece along spindle Y. Used for visual tool
// clearances only. No generated path in this model is suitable for a machine.
function heightfield(g,w,h,d){
  const N=156, f=new Float32Array(N*N),a=g.attributes.position.array,idx=g.index?.array,
    length=idx?idx.length:a.length/3,xf=(N-1)/w,zf=(N-1)/d;
  for(let i=0;i<length;i+=3){
    let m=idx?idx[i]*3:i*3,n=idx?idx[i+1]*3:m+3,o=idx?idx[i+2]*3:m+6;
    let x=(a[m]+w*.5)*xf,z=(a[m+2]+d*.5)*zf,ax=(a[n]-a[m])*xf,az=(a[n+2]-a[m+2])*zf,
        bx=(a[o]-a[m])*xf,bz=(a[o+2]-a[m+2])*zf,det=ax*bz-az*bx;
    if(Math.abs(det)<1e-10)continue;
    let x0=Math.max(0,Math.ceil(x+Math.min(0,ax,bx))),x1=Math.min(N-1,Math.floor(x+Math.max(0,ax,bx))),
        z0=Math.max(0,Math.ceil(z+Math.min(0,az,bz))),z1=Math.min(N-1,Math.floor(z+Math.max(0,az,bz)));
    for(let r=z0;r<=z1;r++)for(let j=x0;j<=x1;j++){
      let u=((j-x)*bz-(r-z)*bx)/det,v=((r-z)*ax-(j-x)*az)/det;
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1.000001){
        let k=r*N+j;
        f[k]=Math.max(f[k],a[m+1]+h*.5+(a[n+1]-a[m+1])*u+(a[o+1]-a[m+1])*v)
      }
    }
  }
  return (x,z,radius=.03)=>{
    let u=(x+w*.5)*xf,v=(z+d*.5)*zf,top=0,core=radius;radius+=.084;
    const i0=Math.max(0,Math.floor(v-radius*zf)),i1=Math.min(N-1,Math.ceil(v+radius*zf)),
      j0=Math.max(0,Math.floor(u-radius*xf)),j1=Math.min(N-1,Math.ceil(u+radius*xf));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      let weight=1-ramp(Math.max(Math.abs(i-v)/zf,Math.abs(j-u)/xf),core,radius);
      top=Math.max(top,f[i*N+j]*weight)
    }
    return top
  }
}

// A layer's hatch spans use even-odd fill, preserving bores and cutouts.
function infill(paths,d){
  let rows=110,pitch=d/rows,events=Array.from({length:rows},()=>[]);
  for(const {points} of paths)for(let k=1;k<points.length;k++){
    let l=points[k-1],r=points[k];
    if(l[1]>r[1])[l,r]=[r,l];
    for(let i=Math.max(0,Math.ceil((l[1]+d*.5)/pitch-.5));i<rows;i++){
      let z=(i+.5)*pitch-d*.5;
      if(z>=r[1])break;
      events[i].push(lerp(l[0],r[0],(z-l[1])/(r[1]-l[1])))
    }
  }
  const xyz=[];
  for(let i=0;i<rows;i++){
    const row=events[i].sort((a,b)=>a-b),z=i*pitch-d*.5,y=z+pitch*1.001;
    for(let k=0;k+1<row.length;k+=2){
      let l=row[k],r=row[k+1];xyz.push(l,0,z,l,0,y,r,0,z,r,0,z,l,0,y,r,0,y)
    }
  }
  return xyz
}

export function makeProfile(job){
 const h=job.size[1],cnc=job.method==='cnc',laser=job.method==='laser';
 let sample=slice(job.geometry,h*.01341),height=h*.01341;
 if(cnc)for(const offset of [-.38,-.21,.24,.39]){
    const contour=slice(job.geometry,h*offset);
    if(contour.length>sample.length){sample=contour;height=h*offset}
 }
 return {sample,height,profile:toolpath(sample),
   passes:cnc?Math.max(5,Math.ceil(job.stock[2]/.153)):0,layers:cnc||laser?0:Math.max(24,Math.round(h*68))}
}
export {slice};
export function createFabrication(parent,job){
 const cnc=job.method==='cnc',laser=job.method==='laser',add=!cnc&&!laser,metal=job.method==='metal';
 const [w,h,d]=job.size,[W,H,D]=job.stock;
 const tip=new V(),root=new T.Group();root.name='Profile-driven fabrication';parent.add(root);
 const material=(color,m=.55,r=.32,extra={})=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,...extra}),
    ebony=material(0x131a21,.45,.37),titanium=material(0x455560,.82,.34),nickel=material(0xa5b4be,.78,.25),
    chrome=material(0xd3dfe8,.92,.16),porcelain=material(0xe8eef1,.23,.34),copper=material(0xe19551,.82,.26),
    mint=material(0x00d8bc,.32,.2,{emissive:0x00dfbf,emissiveIntensity:1.4}),
    lamp=material(0xe4faff,.12,.17,{emissive:0xcaf1ff,emissiveIntensity:2.8});
 const node=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const put=(p,g,m,x=0,y=0,z=0)=>{let mesh=new T.Mesh(g,m);p.add(mesh);mesh.position.set(x,y,z);return mesh};
 // Merge nonmoving details into material groups for the rigid assemblies.
 const batches=new Map();
 function batch(p,m,g,x,y,z,axis){
   if(axis==='z')g.rotateX(pi/2);else if(axis==='x')g.rotateZ(pi/2);
   let geo=g.index?g.toNonIndexed():g;geo.translate(x,y,z);
   let row=batches.get(p);if(!row)batches.set(p,row=new Map());
   if(!row.has(m))row.set(m,[]);row.get(m).push(geo)
 }
 const box=(p,m,x,y,z,a,b,c,r=0)=>batch(p,m,r?new RoundedBoxGeometry(a,b,c,1,r):new T.BoxGeometry(a,b,c),x,y,z);
 const cyl=(p,m,x,y,z,r,l,n=24,axis='y',rTop=r)=>batch(p,m,new T.CylinderGeometry(rTop,r,l,n),x,y,z,axis);
 const ring=(p,m,x,y,z,r,b)=>batch(p,m,new T.TorusGeometry(r,b,6,48),x,y,z,'z');
 const tube=(p,m,r,pts)=>batch(p,m,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),26,r,9),0,0,0);
 function bolt(p,x,y,z,r=.014){
   cyl(p,nickel,x,y,z,r,.008,16,'z');cyl(p,ebony,x,y,z+.0045,r*.5,.002,6,'z')
 }
 const sill=Math.max(H,h),top=sill+1.45+(cnc?Math.max(0,h*.38-.24):0),frame=node(root),rail=node(root),sled=node(rail),head=node(sled),chuck=node(head);
 const backs=-Math.max(1.676,D*.5+.57);
 for(let side of [-1,1]){
   let x=side*1.46;
   box(frame,ebony,x,(top-1.52)*.5,backs,.26,top+1.52,.30,.023);
   box(frame,titanium,x,-1.54,backs,.45,.12,.42,.017);
   for(let s of [-1,1])for(let q of [-1,1])cyl(frame,nickel,x+s*.177,-1.471,backs+q*.168,.018,.018,6);
   box(frame,porcelain,x,-.845,backs+.15,.188,1.22,.026,.009);
   for(let i=0;i<8;i++)box(frame,titanium,x,-1.32+.032*i,backs+.165,.155,.013,.012);
   box(frame,titanium,x,.066,backs,.34,.142,.336,.024);
   box(frame,titanium,x,top*.5,backs+.156,.178,top,.035,.009);
   box(frame,nickel,x,top*.5,backs+.184,.032,top,.013);
   box(frame,mint,x+side*.085,top*.56,backs+.165,.009,top*.74,.013);
   for(let i=0;i<10;i++)bolt(frame,x+.05*side,top*(i+.6)/10,backs+.177,.011)
   box(frame,titanium,x,top-.08,0,.145,.208,2*Math.abs(backs),.012);
   box(frame,ebony,x+side*.072,top-.08,0,.018,.087,2*Math.abs(backs)-.065);
   box(frame,mint,x+side*.082,top-.08,0,.005,.018,2*Math.abs(backs)-.096);
   for(let n=0;n<2;n++){
      let end=Math.abs(backs)-.1-.14*n;
      box(frame,porcelain,x,top-.056,end,.192,.18,.11,.007);
      bolt(frame,x,top-.056,end+.056,.019);
   }
   box(frame,nickel,x,top-.03,0,.036,.024,2*Math.abs(backs));
   box(rail,ebony,x,top+.06,0,.23,.17,.53,.02);
   box(rail,porcelain,x,top+.138,0,.17,.08,.49,.017);
   box(rail,mint,x,top+.184,.104,.081,.01,.17);
   for(let z of [-.177,.177])cyl(rail,titanium,x,top+.184,z,.014,.011,6)
 }
 box(rail,titanium,0,top+.15,-.158,2.94,.184,.186,.016);
 for(let i of [-1,1])cyl(rail,chrome,0,top+.15+i*.068,-.056,.023,2.80,24,'x');
 box(rail,lamp,0,top+.054,-.12,2.7,.014,.03);
 for(let i=0;i<40;i++)box(rail,ebony,(i-19.5)*.069,top+.15,-.058,.014,.035,.014);
 box(sled,ebony,0,top+.162,-.044,.46,.28,.26,.019);
 box(sled,porcelain,0,top+.16,.107,.398,.226,.056,.021);
 box(sled,titanium,0,top+.168,.137,.258,.087,.012,.006);
 for(let i=0;i<5;i++)box(sled,i<4?mint:ebony,(i-2)*.047,top+.168,.146,.035,.045,.009,.002);
 for(let x of [-.16,.16])for(let y of [.1,.22])bolt(sled,x,top+y,.135);
 // Spindle housing, bearing races, ring light, collet and the servo ram.
 const ram=put(sled,new T.CylinderGeometry(.108,.108,1,40),nickel);
 const toolHeight=(cnc?Math.max(.24,h*.38):laser?.114:.325);
 const base=toolHeight+.335;
 cyl(head,ebony,0,base+.189,0,.181,.42,56);
 cyl(head,porcelain,0,base+.204,0,.196,.28,52);
 for(let y of [base+.058,base+.354])cyl(head,chrome,0,y,0,.196,.012,52);
 for(let y of [base+.024,base+.375])cyl(head,mint,0,y,0,.186,.014,52);
 for(let i=0;i<6;i++)cyl(head,titanium,0,base-.024-i*.017,0,.174,.009,52);
 for(let i=0;i<12;i++){
   let a=tau*i/12;
   cyl(head,ebony,.19*Math.cos(a),base+.298,.19*Math.sin(a),.011,.053,12)
 }
 cyl(head,nickel,0,base-.124,0,.137,.083,52);
 ring(head,lamp,0,base-.165,0,.122,.009);
 for(let x of [-.183,.183]){
   tube(head,ebony,.019,[[x*.52,base+.35,0],[x*1.30,base+.39,-.036],[x*1.3,base+.034,-.036],[x*.91,base-.048,-.036]]);
   cyl(head,copper,x*1.28,base+.19,-.036,.028,.055,8);
 }


 if(globalThis.document?.createElement){
    const c=document.createElement('canvas');c.width=512;c.height=160;
    const g=c.getContext('2d');
    if(g){
      g.fillStyle='#1d2c39';g.font='900 74px Arial';g.textAlign='center';g.fillText('F O R G E',256,72);
      g.fillStyle='#365663';g.font='bold 38px monospace';const kind=cnc?'CNC':laser?'LASER':metal?'LPBF':'SLS';
      g.fillText(kind+'  /  '+(job.winner?.make?.id||'01'),256,132,480);
      const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const band=new T.CylinderGeometry(.197,.197,.105,42,1,true,-.86,1.72);
      put(head,band,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),0,base+.179,0)
    }
 }
 if(cnc){
    cyl(chuck,chrome,0,toolHeight+.119,0,.069,.122,46,'y',.111);
    cyl(chuck,ebony,0,toolHeight+.052,0,.076,.079,38);
    cyl(chuck,nickel,0,toolHeight+.038,0,.070,.073,12);
    ring(chuck,chrome,0,toolHeight+.079,0,.073,.006);
    cyl(chuck,titanium,0,toolHeight*.5,0,.039,toolHeight,34);
    for(let a of [0,pi*.66667,pi*1.33333]){
      const points=Array.from({length:20},(_,i)=>[.039*Math.cos(a+i*.212),.014+i*.0095,.039*Math.sin(a+i*.212)]);
      tube(chuck,chrome,.009,points)
    }
    cyl(chuck,chrome,0,.008,0,.042,.016,32);
    // Two adjustable coolant pipes with corrugated sleeves.
    for(let side of [-1,1]){
      const pts=[[side*.126,base-.06,.06],[side*.22,base-.16,.115],[side*.2,base-.25,.115],[side*.155,base-.312,.099]];
      tube(head,ebony,.025,pts);
      const spline=new T.CatmullRomCurve3(pts.map(v=>new V(...v)));
      for(let k=1;k<=12;k++){
        let pt=spline.getPoint(k/12);
        batch(head,k===12?copper:titanium,new T.SphereGeometry(k===12?.029:.026,10,7),pt.x,pt.y,pt.z);
      }
    }
 }else{
    cyl(head,titanium,0,toolHeight+.105,0,.073,.146,40,'y',.125);
    cyl(head,chrome,0,toolHeight+.046,0,.082,.043,40);
    cyl(head,copper,0,toolHeight-.004,0,.053,.075,16,'y',.072);
    if(add){
      cyl(head,ebony,0,toolHeight-.043,0,.054,.01,32);
      cyl(head,titanium,0,toolHeight-.061,0,.057,.028,42);
      cyl(head,mint,0,toolHeight-.076,0,.037,.003,42);
      cyl(head,ebony,0,toolHeight-.078,0,.029,.003,42);
    }
    else cyl(head,copper,0,(toolHeight-.043)*.5,0,laser?.026:.012,toolHeight-.043,32,'y',.052)
 }
 const grips=[];
 if(!add)for(const side of [-1,1])for(const off of [-1,1]){
    const grip=node(root,0,0,D*.30*off),depth=Math.min(.268,D*.335);
    const rise=Math.max(.012,Math.min(.078,H*.49));
    grips.push({grip,side});
    box(grip,titanium,side*.067,.018,0,.135,.031,depth,.006);
    box(grip,nickel,side*.036,rise*.50,0,.036,rise,depth,.004);
    box(grip,ebony,side*.009,rise*.51,0,.018,rise*.97,depth*.97,.0028);
    for(let s of [-1,1]){
      cyl(grip,ebony,side*.097,.034,depth*.29*s,.015,.009,12);
      cyl(grip,chrome,side*.097,.039,depth*.29*s,.008,.004,6)
    }
    box(grip,mint,side*.096,.036,0,.016,.005,depth*.21);
 }
 for(let [p,items] of batches)for(let [m,geos] of items)put(p,geos.length===1?geos[0]:mergeGeometries(geos),m);
 batches.clear();

 const work=node(root),finished=job.material.clone(),cut={value:-h*.5};
 finished.side=T.DoubleSide;
 if(add){
   finished.onBeforeCompile=shader=>{
     shader.uniforms.sectionY=cut;
     shader.vertexShader='varying float partLocalY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npartLocalY=position.y;');
     shader.fragmentShader='varying float partLocalY; uniform float sectionY;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(partLocalY>sectionY)discard;')
   };
   finished.customProgramCacheKey=()=>'forge-layer-section-6'
 }
 const part=put(work,job.geometry,finished,0,h*.5,0);
 // Use a section through the most featured height for the illustrative
 // profile pass so that mounting holes in thin bases are not skipped.
 let {sample,profile,passes,layers}=job.preview||makeProfile(job);
 const altitude=cnc?heightfield(job.geometry,W,h,D):null;
 const raw=job.stockMaterial?.clone?.() || material(0x9ba9b2,.77,.35);
 const blank=add?null:put(work,new T.BoxGeometry(1,1,1),raw),sliver=cnc?put(work,blank.geometry,raw):null;
 const rim=new T.LineBasicMaterial({color:metal||laser?0xffac44:0x53ffe1,toneMapped:false});
 const darkLine=new T.LineBasicMaterial({color:0x271c18});
 const section=new T.LineSegments(new T.BufferGeometry(),laser?darkLine:rim);
 section.frustumCulled=false;work.add(section);
 const layerTop=put(work,new T.BufferGeometry(),material(metal?0x828a92:0x86a4ae,.38,.37,{side:T.DoubleSide}));
 layerTop.frustumCulled=false;
 section.visible=laser;layerTop.visible=false;
 function replace(o,array,lit){
   o.geometry.dispose();
   const b=new T.BufferGeometry();
   b.setAttribute('position',new T.Float32BufferAttribute(array,3));
   if(lit)b.computeVertexNormals();
   o.geometry=b;
 }
 const kerf=laser?new T.Line(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3)),darkLine):null;
 if(laser){
   kerf.frustumCulled=false;work.add(kerf);
   replace(section,profile.marks,false);section.position.y=Math.max(h,H)+.0015;
 }
 let lastLayer=-1;
 function showLayer(i){
    let y=h*(i+.98)/layers;
    cut.value=y-h*.5;
    if(i===lastLayer)return;
    lastLayer=i;
    const paths=slice(job.geometry,cut.value);
    profile=toolpath(paths);
    replace(section,profile.marks,false);
    replace(layerTop,infill(paths,d),true);
    section.position.y=y+.0011;layerTop.position.y=y;
 }
 const hot=laser||metal;
 const flash=put(work,new T.SphereGeometry(.019,14,8),new T.MeshBasicMaterial({color:new T.Color(3,hot?2.6:4,hot?1:3)}));
 const weld=hot?new T.PointLight(0xff8b35,0,.38,2):null;
 if(weld)root.add(weld);
 const stream=put(root,new T.CylinderGeometry(.004,.0055,1,10),new T.MeshBasicMaterial({color:hot?0xff9237:0x64e8f3,transparent:true,opacity:.66,blending:T.AdditiveBlending,depthWrite:false}));
 const axis=new V(0,1,0),source=new V(),dest=new V();
 const effects=new T.InstancedMesh(new T.BoxGeometry(1,1,1),hot?new T.MeshBasicMaterial({color:new T.Color(5,1.45,.1)}):chrome,hot?34:28);
 effects.frustumCulled=false;work.add(effects);
 const helper=new T.Object3D();
 function particles(t,x,y,z){
   for(let i=0;i<effects.count;i++){
      let age=(t*(hot?3.4:2)+i*.618034)%1,dir=i*15.1815,scale=1-age*age;
      let horiz=age*(.1+.33*Math.abs(Math.sin(7*i)))*(metal?.5:1);
      let v=(.3+.46*Math.abs(Math.sin(i*127)))*age-.79*age*age;
      helper.position.set(x+Math.sin(dir)*horiz,y+Math.max(.014,v),z+Math.cos(dir)*horiz);
      helper.rotation.set(t*12+i*5,dir,t*17);
      helper.scale.set((hot?.003:.007)*scale,(hot?.026:.016)*scale,.005*scale);
      helper.updateMatrix();effects.setMatrixAt(i,helper.matrix)
   }
   effects.instanceMatrix.needsUpdate=true;
 }
 function slab(o,x,z,dx,dz){
   o.visible=dx>1e-5&&dz>1e-5;
   o.position.set(x,H*.5,z);
   o.scale.set(dx,H,dz);
 }
 function update(p,t,active=true){
    p=sat(p);
    const u=sat((p-.085)/.807),contact=p>=.085&&p<=.892;
    work.visible=active;
    let x=0,z=0,y=0,engaged=contact;
    if(kerf)kerf.visible=false;
    for(const {grip,side} of grips){
       const release=1-ramp(p,0,.063)+ramp(p,.901,.997);
       grip.visible=active&&release<.999;
       grip.position.x=side*(W*.5+.048*release);
       grip.position.y=-.093*release
    }
    if(cnc){
      let raster=sat(u/.716),idx=Math.min(passes-1,Math.floor(raster*passes)),ratio=raster*passes-idx,
          pitch=D/passes,sgn=idx%2?-1:1,f=.5-.5*Math.cos(pi*sat(ratio/.88)),span=W*(1-f),start=D*.5-pitch*idx;
      // Clear the stock in alternating passes from the near to the far
      // edge. The full submitted mesh always remains inside the blank.
      slab(blank,0,(-D*.5+start-pitch)*.5,W,Math.max(0,start-pitch+D*.5));
      slab(sliver,sgn*W*f*.5,start-pitch*.5,span,pitch);
      x=sgn*W*(f-.5);z=start-pitch*(.5+(idx===passes-1?0:ramp(ratio,.88,1)));
      y=Math.max(altitude(x,z,Math.max(.043,pitch*.42))+.002,H-toolHeight+.036,.014+.077*ramp(Math.abs(x),W*.5-.13,W*.5-.054));
      if(u>.716){
        let sample=profile.point(sat((u-.755)/.245));
        if(sample){
          let q=ramp(u,.716,.755);x=lerp(x,sample.x,q);z=lerp(z,sample.z,q);
          y=Math.max(altitude(x,z,.044)+.002,H-toolHeight+.036)+.144*(sample.lift+Math.sin(pi*q));
          engaged=engaged&&sample.cut&&q>=1
        }else engaged=false;
      }
    }else{
      const n=Math.min(layers-1,Math.floor(u*layers));
      if(add){
        showLayer(n);part.visible=u>0;layerTop.visible=section.visible=u>0&&u<1;
        if(u>=1)cut.value=h*.5+.001;
      }else{
         const drop=ramp(p,.896,.993);
         slab(blank,0,0,W,D);blank.position.y+=.001-drop*(H+.01);blank.visible=drop<1;
         section.visible=drop===0;
      }
      // Sweep the active perimeter repeatedly on the compressed model
      // clock. Vertical position advances in discrete visual layers.
      const sample=profile.point(add?(u*8)%1:u);
      if(sample){
        x=sample.x;z=sample.z;
        if(laser){
          section.geometry.setDrawRange(0,sample.draw);
          kerf.visible=sample.cut&&section.visible;
          const ends=kerf.geometry.attributes.position;
          ends.setXYZ(0,sample.prev[0],section.position.y,sample.prev[1]);
          ends.setXYZ(1,x,section.position.y,z);ends.needsUpdate=true;
        }
        y=(add?h*(n+.98)/layers:Math.max(h,H))+(laser?.057:metal?.095:.01)+sample.lift*.065;
        engaged=engaged&&sample.cut
      }else{y=add?h*(n+.98)/layers:H;engaged=false}
    }
    const retract=active?1-ramp(p,0,.085)+ramp(p,.892,1):1;
    tip.set(lerp(x,-1.08,retract*retract),lerp(y,sill+.36,Math.sqrt(retract)),lerp(z,-.55,retract*retract));
    // A powder-bed scan moves the beam optically while the head
    // remains clear of the part. The powder surrounding each slice is
    // omitted in this cutaway to keep internal passages visible.
    if(add)tip.set(-1.08*retract,sill+.31+.05*retract,-.55*retract);
    rail.position.z=tip.z;sled.position.x=tip.x;head.position.y=tip.y;
    chuck.rotation.y=t*54;
    const height=tip.y+base+.365;
    ram.scale.y=Math.max(.005,top+.17-height);
    ram.position.y=height+ram.scale.y*.5;
    const endY=add?h*(Math.min(layers-1,Math.floor(u*layers))+.98)/layers:laser?Math.max(h,H):y;
    flash.visible=engaged&&!cnc;flash.position.set(x,endY,z);
    flash.scale.setScalar((metal?1.12:laser?.94:.52)*(.88+.17*Math.sin(t*44)));
    if(weld){weld.position.set(x,endY+.053,z);weld.intensity=active&&engaged?.046*(.91+.08*Math.sin(t*119)):0}
    stream.visible=active&&!cnc&&engaged;
    if(stream.visible){
      source.copy(tip);if(add)source.y+=toolHeight-.079;
      dest.set(x,endY,z);
      stream.position.lerpVectors(source,dest,.5);
      stream.scale.y=source.distanceTo(dest);
      stream.quaternion.setFromUnitVectors(axis,source.sub(dest).normalize())
    }
    effects.visible=engaged&&(cnc||hot);
    if(effects.visible)particles(t,x,endY,z);
 }
 function dispose(){
    parent.remove(root);
    const owned=new Set([ebony,nickel,chrome,copper,porcelain,lamp,mint,titanium,raw,rim,darkLine,finished]);
    root.traverse(o=>{
      if(o.geometry&&o.geometry!==job.geometry)owned.add(o.geometry);
      if(o.material)owned.add(o.material);
      if(o.isInstancedMesh)o.dispose()
    });
    for(const obj of owned){if(obj.map&&obj.map!==job.material.map&&obj.map!==job.stockMaterial?.map)obj.map.dispose();obj.dispose()}
 }
 update(0,0);
 return {update,dispose,tip,profileCount:sample.length,layers,passes}
}

