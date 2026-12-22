// Geometry evidence from the customer's triangles. All analysis uses the
// drawing's XYZ frame normalized by its greatest dimension. Only marker
// positions are in the renderer's Y-up frame. No filename or product rules.
const AX = ['X','Y','Z'];
const Q = v => Math.round(v * 1e6);
const rnd = v => Math.round(v*1e4)/1e4;
const fmt = v => Number(v.toFixed(2)).toString();
const clamp = n => Math.max(0,Math.min(1,n));
const pin = p => [p[0]*1.8,p[2]*1.8,-p[1]*1.8];
function xyz(axis,u,v,h){
  const p=[];p[axis]=h;p[(axis+1)%3]=u;p[(axis+2)%3]=v;return p;
}

// A cylindrical patch must wrap through a full turn. Follow segments at one
// end of a strip of axis-parallel walls, requiring a closed, unbranched loop.
// This excludes the partial arcs on slots, pocket corners and outer fillets.
function circles(walls,sign){
  const detected=[];
  for(const edges of walls.values()){
    if(edges.length<12)continue;
    const byId=new Map();
    for(const e of edges)for(const id of [e.a,e.b]){
      let node=byId.get(id);
      if(!node)byId.set(id,node=[]);
      node.push(e);
    }
    for(const start of edges){
      if(start.used)continue;
      let id=start.a,edge=start;
      const loop=[];
      do{
        edge.used=true;loop.push(edge);
        id=edge.a===id?edge.b:edge.a;
        let adj=byId.get(id);
        if(adj.length!==2)break;
        edge=adj[0]===edge?adj[1]:adj[0];
      }while(!edge.used)
      if(id!==start.a||loop.length<12)continue;
      // Least-squares circle in centered coordinates. Validate every vertex
      // and check winding at the walls, so external bosses stay separate.
      let mx=0,my=0;
      for(const e of loop){mx+=e.x;my+=e.y}
      mx/=loop.length;my/=loop.length;
      let xx=0,yy=0,xy=0,xr=0,yr=0;
      for(const e of loop){
        const x=e.x-mx,y=e.y-my,r=x*x+y*y;
        xx+=x*x;yy+=y*y;xy+=x*y;xr+=x*r;yr+=y*r;
      }
      const det=2*(xx*yy-xy*xy);
      if(det<1e-17)continue;
      const x=mx+(xr*yy-yr*xy)/det,y=my+(yr*xx-xr*xy)/det;
      const r=Math.sqrt((xx+yy)/loop.length+(x-mx)**2+(y-my)**2);
      const tol=Math.max(2e-6,r*.0008);
      let length=0,radial=0;
      for(const e of loop){
        if(Math.abs(Math.hypot(e.x-x,e.y-y)-r)>tol||Math.abs(Math.hypot(e.u-x,e.v-y)-r)>tol){length=0;break}
        length+=Math.hypot(e.x-e.u,e.y-e.v);
        radial+=(e.x-x)*e.nx+(e.y-y)*e.ny;
      }
      if(Math.abs(length/(2*Math.PI*r)-1)>.013)continue;
      detected.push({x,y,r,lo:start.lo,hi:start.hi,inward:radial*sign<0});
    }
  }
  return detected
}

// Three pairs of orthographic depth buffers. For each nonempty ray, the
// front and rear hits approximate visible surface area using projected pixel
// area / |n.axis|. A third distinct hit flags a fold, pocket or undercut.
// It is a zero-radius visibility screen, not a cutter collision test.
function survey(a,k,d,scale,sign,limits){
  const i=(k+1)%3,j=(k+2)%3;
  const N=a.length>750000?96:144,L=N*N;
  const low=new Float32Array(L).fill(Infinity),high=new Float32Array(L).fill(-Infinity);
  const bottom=new Float32Array(L),top=new Float32Array(L),extra=new Uint8Array(L);
  const sx=N/(d[i]||1),sy=N/(d[j]||1);
  const walls=new Map(),flats=new Map(),tag=AX[k];
  let count=0,area=0,pixels=0,exhausted=false;
  for(let p=0;p<a.length;p+=9){
    const x=a[p+i],y=a[p+j],z=a[p+k];
    const u=a[p+3+i]-x,v=a[p+3+j]-y,w=a[p+3+k]-z;
    const U=a[p+6+i]-x,V=a[p+6+j]-y,W=a[p+6+k]-z;
    const nx=v*W-w*V,ny=w*U-u*W,nz=u*V-v*U;
    const norm=Math.hypot(nx,ny,nz);
    if(!norm)continue;
    area+=norm*.5;
    const cos=Math.abs(nz)/norm;
    if(cos>.999999 && Math.max(Math.abs(w),Math.abs(W))<2e-6){
      const axis=(sign*nz>0?'+':'-')+tag,key=axis+Q(z);
      let plane=flats.get(key);
      if(!plane){
        if(flats.size>20000){limits.planes=true;continue}
        plane={axis,offset:rnd(z*scale),area:0,largest:0};flats.set(key,plane)
      }
      plane.area+=norm*.5*scale*scale;
      if(plane.largest<norm){
        plane.largest=norm;
        plane.point=pin(xyz(k,x+(u+U)/3,y+(v+V)/3,z+(w+W)/3))
      }
    }
    if(cos<1e-5){
      const lo=Math.min(z,z+w,z+W),hi=Math.max(z,z+w,z+W);
      if(hi-lo<.00001)continue;
      // Every conventional tessellated cylindrical panel contributes
      // exactly one segment on its upper boundary.
      let alpha=-1,beta=-1;
      for(let q=p;q<p+9;q+=3)if(hi-a[q+k]<1e-6){
        if(alpha<0)alpha=q;else beta=q
      }
      if(beta<0)continue;
      if(++count>48000){limits.walls=true;continue}
      const key=Q(lo)*2000000+Q(hi);
      let edges=walls.get(key);
      if(!edges)walls.set(key,edges=[]);
      const A=a[alpha+i],B=a[alpha+j],C=a[beta+i],D=a[beta+j];
      edges.push({a:Q(A)*2000000+Q(B),b:Q(C)*2000000+Q(D),x:A,y:B,u:C,v:D,nx,ny,lo,hi});
      continue;
    }
    if(exhausted||!d[i]||!d[j])continue;
    const px=(x+d[i]/2)*sx-.463,py=(y+d[j]/2)*sy-.537;
    const du=u*sx,dv=v*sy,dU=U*sx,dV=V*sy,det=du*dV-dv*dU;
    const x0=Math.max(0,Math.ceil(px+Math.min(0,du,dU)));
    const x1=Math.min(N-1,Math.floor(px+Math.max(0,du,dU)));
    const y0=Math.max(0,Math.ceil(py+Math.min(0,dv,dV)));
    const y1=Math.min(N-1,Math.floor(py+Math.max(0,dv,dV)));
    if(x0>x1||y0>y1)continue;
    pixels+=(x1-x0+1)*(y1-y0+1);
    if(pixels>12000000){limits.rays=true;exhausted=true;continue}
    for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
      const t=((ix-px)*dV-(iy-py)*dU)/det,b=((iy-py)*du-(ix-px)*dv)/det;
      if(t< -1e-8||b< -1e-8||t+b>1.00000001)continue;
      const q=iy*N+ix,h=z+t*w+b*W;
      if(high[q]-low[q]>1e-6&&Math.abs(h-high[q])>1e-6&&Math.abs(h-low[q])>1e-6)extra[q]=1;
      if(h<low[q]){low[q]=h;bottom[q]=cos}
      if(h>high[q]){high[q]=h;top[q]=cos}
    }
  }
  let occupied=0,hidden=0,positive=0,negative=0,example=-1,best=0;
  if(!exhausted)for(let q=0;q<L;q++)if(high[q]>-Infinity){
    occupied++;
    // Cap weighting for very shallow grazing incidence to stabilize edges.
    positive+=1/Math.max(.045,top[q]);
    negative+=1/Math.max(.045,bottom[q]);
    if(extra[q]){
      hidden++;
      if(high[q]-low[q]>best){best=high[q]-low[q];example=q}
    }
  }
  const planes=Array.from(flats.values(),({area,axis,point,offset})=>({area:rnd(area),axis,point,offset})).sort((a,b)=>b.area-a.area);
  const axes=[1,-1].map(s=>{
    const axis=(s>0?'+':'-')+tag;
    return {axis,visible:rnd(clamp((s>0?positive:negative)/(area*sx*sy||1))),hidden:rnd(hidden/(occupied||1)),
      flatArea:rnd(planes.filter(p=>p.axis===axis).reduce((a,p)=>a+p.area,0)),
      projectedArea:rnd(occupied*scale*scale/(sx*sy)),sampled:occupied>0,
      point:example<0?null:pin(xyz(k,(example%N+.463)/sx-d[i]/2,(Math.floor(example/N)+.537)/sy-d[j]/2,s>0?high[example]:low[example]))};
  });
  return {axes,planes,walls:circles(walls,sign)}
}


// A single straight cylinder can open on either side. Probe its centerline
// against the rest of the mesh, with a fixed work limit for dense arrays.
function openSide(a,k,c,budget){
  if(budget.rays<a.length/9)return null;
  budget.rays-=a.length/9;
  const i=(k+1)%3,j=(k+2)%3;
  let below=false,above=false;
  for(let p=0;p<a.length;p+=9){
    const x=a[p+i],y=a[p+j],u=a[p+i+3]-x,v=a[p+j+3]-y,U=a[p+i+6]-x,V=a[p+j+6]-y;
    const det=u*V-v*U;if(Math.abs(det)<1e-15)continue;
    const r=((c.x-x)*V-(c.y-y)*U)/det,s=((c.y-y)*u-(c.x-x)*v)/det;
    if(r< -1e-7||s< -1e-7||r+s>1+1e-7)continue;
    const h=(1-r-s)*a[p+k]+r*a[p+k+3]+s*a[p+k+6];
    if(h<=c.lo+1e-6)below=true;
    if(h>=c.hi-1e-6)above=true;
    if(above&&below)return null
  }
  return above===below?null:below
}
function summarizeBands(bands,k,span,scale,a,budget){
  const groups=[];
  // Grouping by rounded center avoids an unbounded all-pairs search.
  const bins=new Map(),q=n=>Math.round(n*20000);
  for(const b of bands){
    const key=q(b.x)*40000+q(b.y);
    let g=bins.get(key);if(!g)bins.set(key,g=[]);g.push(b)
  }
  for(const group of bins.values()){
    const inner=group.filter(w=>w.inward).sort((a,b)=>a.lo-b.lo);
    const outer=group.filter(w=>!w.inward);
    for(let i=0;i<inner.length;i++){
      const first=inner[i];
      let last=first;
      while(i+1<inner.length&&Math.abs(last.hi-inner[i+1].lo)<.000005)last=inner[++i];
      const h=last.hi-first.lo;
      const side=first===last?openSide(a,k,first,budget):null;
      const top=side??(last.r>=first.r);
      const big=top?last:first,small=top?first:last;
      const axis=(top?'+':'-')+AX[k];
      const rim=2*big.r*scale,neck=2*small.r*scale;
      const height=h*scale,depth=(big.hi-big.lo)*scale;
      const pos=top?last.hi:first.lo;
      const point=pin(xyz(k,big.x,big.y,pos));
      const through=Math.abs(h-span)<2e-6;
      const post=first===last&&outer.length<256&&outer.find(b=>b.r<first.r&&b.r>first.r*.5&&
        Math.max(Math.abs(b.hi-first.hi),Math.abs(b.lo-first.lo))<.00001);
      const groove=post&&(first.r-post.r)*scale;
      const kind=groove?'groove':big.r-small.r>2e-5?'step':'bore';
      const label=groove?fmt(groove)+' mm annular groove':kind==='step'?'Ø'+fmt(rim)+' / '+fmt(neck)+' mm step':'Ø'+fmt(rim)+' mm '+(through?'through-hole':side!=null?'blind bore':'bore');
      const detail=groove?'An annular recess measures '+fmt(groove)+' mm across and '+fmt(depth)+' mm deep. Check groove width separately from the bore.':
        kind==='step'?'A Ø'+fmt(rim)+' mm wall runs '+fmt(depth)+' mm to a shoulder above a Ø'+fmt(neck)+' mm bore. Gauge both diameters and the shoulder.':
        'The Ø'+fmt(rim)+' mm cylindrical wall spans '+fmt(height)+' mm along '+AX[k]+'. '+(height/rim>2?'Check reach over '+fmt(height/rim)+' diameters.':through?'Allow for breakthrough at the exit face.':'Check the end faces and edge breaks.');
      groups.push({kind,label,detail,point,axis,diameter:rnd(rim),depth:rnd(depth),
        bore:rnd(neck),span:rnd(height),through,width:groove?rnd(groove):null,
        center:xyz(k,big.x,big.y,pos).map(x=>rnd(x*scale))})
    }
  }
  return groups
}

export function analyzeGeometry(model){
  const geo=model.geometry,attr=geo.attributes.position.array,index=geo.index?.array;
  const len=index?3*index.length:attr.length;
  const scale=Math.max(...model.dims),d=model.dims.map(x=>x/scale);
  let a=new Float32Array(len),vol=0;
  for(let p=0;p<len;p+=3){
    const idx=index?index[p/3]*3:p;
    a[p]=attr[idx]/3.5;a[p+1]=-attr[idx+2]/3.5;a[p+2]=attr[idx+1]/3.5;
  }
  for(let p=0;p<len;p+=9){
    vol+=a[p]*(a[p+4]*a[p+8]-a[p+5]*a[p+7])
        +a[p+1]*(a[p+5]*a[p+6]-a[p+3]*a[p+8])
        +a[p+2]*(a[p+3]*a[p+7]-a[p+4]*a[p+6])
  }
  const limits={},axes=[],planes=[],bands=[],budget={rays:3000000};
  for(const k of [2,0,1]){
    const s=survey(a,k,d,scale,vol<0?-1:1,limits);
    axes.push(...s.axes);
    for(const plane of s.planes.slice(0,12))planes.push(plane);
    if(model.closed!==false&&model.volume!==null){
      const strip=summarizeBands(s.walls,k,d[k],scale,a,budget);
      for(const f of strip)bands.push(f)
    }
  }
  planes.sort((a,b)=>b.area-a.area);
  const rank=f=>f.kind==='step'?4:f.kind==='bore'?2:1;
  bands.sort((x,y)=>rank(y)-rank(x)||y.diameter-x.diameter);
  const patterns=new Map();
  for(const f of bands){
    const key=[f.kind,f.axis,fmt(f.diameter),fmt(f.bore),fmt(f.depth),fmt(f.span),f.through].join('|');
    const old=patterns.get(key);
    if(old){
      old.count++;
      if(old.points.length<48){old.points.push(f.point);old.centers.push(f.center)}
    }else patterns.set(key,{...f,count:1,points:[f.point],centers:[f.center]})
  }
  const features=[...patterns.values()].sort((x,y)=>rank(y)-rank(x)||y.diameter-x.diameter);
  for(const f of features)if(f.count>1)f.label=f.count+' × '+f.label;
  const roundCount=bands.filter(f=>f.kind!=='groove').length;
  const steppedCount=bands.filter(f=>f.kind==='step').length;
  const base=planes[0],z=axes[0];
  const hasFlat=base&&base.area>scale*scale*.02;
  const planeFeature=hasFlat?{kind:'plane',axis:base.axis,point:base.point,points:[base.point],count:1,
    label:fmt(base.area)+' mm² flat',detail:'The largest planar group faces '+base.axis+' and totals '+fmt(base.area)+' mm². Check contact and clamp clearances on this side.',
    diameter:null,depth:null}:null;
  if(z.hidden>.02&&z.point){
    const side=[...axes].filter(x=>x.sampled).sort((a,b)=>a.hidden-b.hidden)[0];
    features.unshift({kind:'occlusion',axis:z.axis,point:z.point,points:[z.point],count:1,diameter:null,depth:null,
      label:fmt(z.hidden*100)+'% overlap in Z',
      detail:fmt(z.hidden*100)+'% of occupied Z rays hit more than two surfaces. '+(side.hidden<z.hidden?'The '+side.axis+' view reduces that to '+fmt(side.hidden*100)+'%.':'Inspect hidden faces before selecting a tool.')});
  }
  if(planeFeature)features.push(planeFeature);
  const insights=features.slice(0,4).map(f=>f.detail);
  if(!insights.length)insights.push('No complete, axis-aligned circular walls or broad flats were resolved. Review the file orientation.');
  if(planeFeature&&!insights.includes(planeFeature.detail))insights.push(planeFeature.detail);
  const shoulder=features.find(f=>f.kind==='step');
  const main=features.find(f=>f.kind==='bore');
  const recommendation=!model.closed?'Repair the surface before choosing a setup.':
    z.hidden>.02?'A single +Z view misses internal surfaces. Review indexing or a layered build.':
    shoulder?'Approach the Ø'+fmt(shoulder.diameter)+' mm shoulder from '+shoulder.axis+'. Check the smaller Ø'+fmt(shoulder.bore)+' mm bore from the same datum.':
    main&&d[2]<.07?'Keep the sheet registered while cutting '+roundCount+' circular profiles. Separate the perimeter last.':
    hasFlat?'Check the '+base.axis+' face for locating pads. It offers '+fmt(base.area)+' mm² of coplanar area.':
    'No broad datum resolved. Check a contoured nest before assigning a cell.';
  const limited=Object.keys(limits).length>0;
  if(limited)insights.push('Sampling budget reached. Review uncovered surfaces on the source model.');
  return {features:features.slice(0,48),axes,planes:planes.slice(0,16),insights,recommendation,roundCount,steppedCount,limited};
}

