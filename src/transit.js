// Carriers follow the same job windows as the scheduler. All coordinates
// below are in local tile pitches until an active load is instantiated.
import * as T from 'three';
import {bays, cross} from './dispatch.js';
const TAU=2*Math.PI, choices=new Map(), cache=new WeakMap();
const blend=(x,y,t)=>x+(y-x)*t;
const sat=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
const AMBER=0xffb45c,silver=0xd6e0e5,graphite=0x152128,mint=0x0cf9c9;
const finishes=[0xd5e1ec,0x9fb4c4,0xbc7541,0xe1e6dd,0x536875,0xacbdc3,0xa28961,0x607483];
function corridors(src,dst){
  const key=src*18+dst;
  if(choices.has(key))return choices.get(key);
  const a=bays[src],b=bays[dst], routes=[];
  for(const x of a.z===b.z?[a.x,...cross.filter(k=>(k-a.x)*(k-b.x)<0)]:cross){
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      if(a.z===b.z&&((x===a.x)!==(i===j)))continue;
      let za=a.z+4+i,zb=b.z+4+j;
      const path=[{x:a.x,z:a.z+4,d:0}];
      function go(x,z){
        const p=path[path.length-1],d=Math.abs(p.x-x)+Math.abs(p.z-z);
        if(d)path.push({x,z,d:p.d+d});
      }
      go(a.x,za);go(x,za);go(x,zb);go(b.x,zb);go(b.x,b.z+4);
      let length=path[path.length-1].d;
      let preference=(x<a.x?1-i:i)+(b.x<x?1-j:j)+(a.z===b.z&&x!==a.x?7:0);
      if(i===0&&Math.abs(x-a.x)>4)preference+=5;
      if(j===0&&Math.abs(b.x-x)>4)preference+=5;
      if(length>0)routes.push({path,length,extra:a.z===b.z&&x!==a.x,cost:length+preference*1.32+Math.abs(x-(a.x+b.x)/2)*.04});
    }
  }
  routes.sort((a,b)=>a.cost-b.cost);
  choices.set(key,routes);
  return routes;
}
// Compare swept carrier footprints over each overlapping segment in time.
// Paths with conflicts try the parallel lane, a second trunk, or a short
// hold at a dock. The visual model does not displace machine reservations.
function conflicts(a,b){
  let i=0,j=0,total=0;
  while(i+1<a.length&&j+1<b.length){
    const p=a[i],q=b[j],p1=a[i+1],q1=b[j+1],end=Math.min(p1.t,q1.t),start=Math.max(p.t,q.t);
    if(start<end){
      const x=p.x+p.dx*(start-p.t)-q.x-q.dx*(start-q.t),z=p.z+p.dz*(start-p.t)-q.z-q.dz*(start-q.t);
      const vx=p.dx-q.dx,vz=p.dz-q.dz;
      // Minimum Chebyshev separation of two axis-aligned pallets occurs
      // at an endpoint or when |dx| = |dz|.
      const sep=u=>Math.max(Math.abs(x+vx*u),Math.abs(z+vz*u));
      let d=Math.min(sep(0),sep(end-start));
      for(let s=-1;s<=1;s+=2){
        let t=(x+s*z)/(-vx-s*vz);if(t>0&&t<end-start)d=Math.min(d,sep(t));
      }
      if(d<.94)total+=1-d;
    }
    if(p1.t<=q1.t)i++;
    if(q1.t<=p1.t)j++;
  }
  return total;
}
function timed(path,start,end,pre,post){
  const t0=start+pre,t1=end-post;
  const frames=path.path.map(p=>({x:p.x,z:p.z,t:blend(t0,t1,p.d/path.length)}));
  if(pre)frames.unshift({...frames[0],t:start});
  if(post)frames.push({...frames.at(-1),t:end});
  for(let i=0;i<frames.length-1;i++){
    let a=frames[i],b=frames[i+1];
    a.dx=(b.x-a.x)/(b.t-a.t); a.dz=(b.z-a.z)/(b.t-a.t);
  }
  return frames;
}
function bake(plan){
  const tracks=[],recent=Array.from({length:9},()=>[]);
  let max=0;
  const moves=plan.moves.every((m,i)=>!i||m.start>=plan.moves[i-1].start)?plan.moves:plan.moves.slice().sort((a,b)=>a.start-b.start);
  for(const m of moves){
    const hall=Math.floor(m.from/18),u=m.from%18,v=m.to%18;
    if(u===v||hall!==Math.floor(m.to/18)||m.end<=m.start)continue;
    const list=recent[hall]=recent[hall].filter(o=>o.move.end>m.start);
    const best=reserve(m,hall,u,v,list);
    if(!best)continue;
    max=Math.max(max,m.end-m.start);tracks.push(best);list.push(best)
  }
  // Reconsider an earlier path when an arriving load cannot clear a
  // newly-reserved bay. Keep its window fixed while trying a second lane.
  const follow=Array.from({length:9},()=>[]);
  for(let i=tracks.length-1;i>=0;i--){
    const track=tracks[i],m=track.move,h=track.hall;
    const after=follow[h]=follow[h].filter(o=>o.move.start<m.end);
    if(after.some(o=>conflicts(track.protectedPath,o.protectedPath)>0)){
      let others=after.slice();
      for(let j=i-1;j>=0&&tracks[j].move.start+max>m.start;j--){
        let o=tracks[j];if(o.hall===h&&o.move.end>m.start)others.push(o);
      }
      const best=reserve(m,h,m.from%18,m.to%18,others);
      if(best)tracks[i]=best;
    }
    after.push(tracks[i]);
  }
  // A third job can block both possible paths at a dock. Reopen that
  // reservation locally before committing the pair. Machine and rail
  // windows stay unchanged. Only accept a fully clear replacement.
  for(let i=0;i<tracks.length;i++){
    const a=tracks[i];
    for(let j=i+1;j<tracks.length&&tracks[j].move.start<a.move.end;j++){
      const b=tracks[j];
      if(a.hall!==b.hall||!conflicts(a.protectedPath,b.protectedPath))continue;
      const local=[];
      for(let k=i;k>=0&&tracks[k].move.start+3*max>a.move.start;k--)
        if(tracks[k].hall===a.hall)local.push(tracks[k]);
      for(let k=i+1;k<tracks.length&&tracks[k].move.start<a.move.start+4*max;k++)
        if(tracks[k].hall===a.hall)local.push(tracks[k]);
      rebook(a,b,local)||rebook(b,a,local);
    }
  }
  for(const track of tracks)track.protectedPath=null;
  const result={tracks,max};cache.set(plan,result);return result;
}
function rebook(a,b,local){
  const spans=(x,y)=>x!==y&&x.move.start<y.move.end&&x.move.end>y.move.start;
  function solve(track,constraints){
    const m=track.move;
    const replacement=reserve(m,track.hall,m.from%18,m.to%18,constraints);
    return constraints.some(o=>conflicts(replacement.protectedPath,o.protectedPath))?null:replacement;
  }
  const neighbors=local.filter(o=>spans(o,a));
  for(const third of neighbors){
    if(third===b)continue;
    const first=solve(a,neighbors.filter(o=>o!==third));
    if(!first)continue;
    const second=solve(third,[first,...local.filter(o=>o!==a&&spans(o,third))]);
    if(second){Object.assign(a,first);Object.assign(third,second);return true}
  }
  return false;
}
function reserve(m,hall,u,v,list){
    let best=null,score=Infinity;
    search:for(const duration of [.56,.82,.35,.99,.45,.73,.66]){
      const span=m.end-m.start,arm=Math.min(duration,span*.24),l=m.start+arm,r=m.end-arm;
      for(let wait=0;wait<13;wait++){
      let delta=Math.min((r-l)*.42,Math.ceil(wait/2)*.30);
      for(const path of corridors(u,v)){
        if(path.extra&&duration!==.66)continue; // Reserve compound lane changes for a final pass.
        let frames=timed(path,l,r,wait%2?delta:0,wait%2?0:delta);
        const guard=arm*.31;
        const protectedPath=[
          {...frames[0],dx:0,dz:0,t:l-guard},...frames.slice(0,-1),
          {...frames.at(-1),dx:0,dz:0},{...frames.at(-1),t:r+guard}
        ];
        let penalty=0;
        for(const prev of list){penalty+=conflicts(protectedPath,prev.protectedPath);if(penalty>=score)break}
        if(penalty<score){best={frames,move:m,arm,path,hall,protectedPath};score=penalty}
        if(!penalty)break search;
      }
    }
    }
    return best;
}
function localPoint(track,t){
  const {frames,arm,move}=track;
  let i=1;
  if(t<frames[0].t||t>frames.at(-1).t){
    let incoming=t>frames.at(-1).t;
    let b=bays[(incoming?move.to:move.from)%18];
    let p=ease(sat((incoming?move.end-t:t-move.start)/arm));
    return {x:b.x,y:blend(1.10,.22,p)+Math.sin(p*Math.PI),z:b.z+2+2*p};
  }
  while(i<frames.length-1&&t>frames[i].t)i++;
  const a=frames[i-1],b=frames[i];
  const f=sat((t-a.t)/(b.t-a.t)),s=Math.max(Math.abs(b.x-a.x),Math.abs(b.z-a.z));
  // Smooth the last fraction of a tile before changing direction.
  const d=Math.min(.48,.38/Math.max(.05,s));
  const smooth=x=>x*x*(2*d-x)/(d*d);
  const u=f<d?smooth(f):f>1-d?1-smooth(1-f):f;
  return {x:blend(a.x,b.x,u),y:.22,z:blend(a.z,b.z,u)};
}
function haloMaterial(){
  const n=64,rgba=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r=Math.hypot((i%n+.5)/n-.5,((i/n|0)+.5)/n-.5)*2;
    rgba.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-r*r),3))],i*4);
  }
  const tex=new T.DataTexture(rgba,n,n);tex.needsUpdate=true;tex.magFilter=T.LinearFilter;
  return new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});
}

function active(t,plan,pad=0){
  if(!plan?.moves?.length)return [];
  const {tracks,max}=cache.get(plan)||bake(plan);
  let lo=0,hi=tracks.length;
  while(lo<hi){let i=(lo+hi)>>1;if(tracks[i].move.start+max<=t-pad)lo=i+1;else hi=i}
  let current=[];
  for(let i=lo;i<tracks.length&&tracks[i].move.start<=t+pad;i++){
    let entry=tracks[i];if(entry.move.end>t-pad)current.push(entry);
  }
  return current
}
export function getTransfers(t,plan){
  const transfers=[];
  for(const {move,arm} of active(t,plan,1.75)){
    const u=t-move.start,v=move.end-t;
    if(u<=arm+1.75)transfers.push({n:move.from,p:ease(sat(u/arm)),pre:-u,post:u-arm});
    if(v<=arm+1.75)transfers.push({n:move.to,p:ease(sat(v/arm)),pre:v-arm,post:-v});
  }
  return transfers;
}

export function createTransit(scene){
  const group=new T.Group();group.name='Production · pallet dispatch';scene.add(group);
  const all=[],obj=new T.Object3D(),color=new T.Color();
  const box=new T.BoxGeometry(),flat=new T.PlaneGeometry();
  flat.rotateX(-Math.PI/2);
  const metal=new T.MeshStandardMaterial({metalness:.55,roughness:.31});
  const basic=new T.MeshBasicMaterial({toneMapped:false});
  function batch(geometry,material,capacity){
    const mesh=new T.InstancedMesh(geometry,material,capacity);mesh.count=0;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    all.push(mesh);group.add(mesh);
    return (x,y,z,w,h,d,c,lum=1,turn=0)=>{
      if(mesh.count>=capacity)return;
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=turn;obj.updateMatrix();
      mesh.setMatrixAt(mesh.count,obj.matrix);
      mesh.setColorAt(mesh.count++,color.setHex(c).multiplyScalar(lum));
    };
  }
  const block=batch(box,metal,2304),disk=batch(new T.CylinderGeometry(.5,.5,1,12),metal,896);
  const light=batch(box,basic,1120),bead=batch(flat,basic,3600);
  const glow=batch(flat,haloMaterial(),336);
  const hoop=batch(new T.RingGeometry(.91,1,36).rotateX(-Math.PI/2),basic,72);
  const stripe=batch(flat,new T.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false,opacity:.34}),896);
  const update=(t,plan,focus=-1,lotIndex=-1)=>{
    const visible=[];
    for(const m of all)m.count=0;
    for(const entry of active(t,plan)){
      const {move:m,hall,path}=entry,near=hall===focus,own=!!m.own,lead=m.hero||own,accent=own?AMBER:mint,chosen=own?lotIndex==='own':m.hero&&m.lot===lotIndex;
      const dx=(hall%3-1)*42, dz=((hall/3|0)-1)*34;
      const p=localPoint(entry,t),x=p.x+dx,z=p.z+dz,y=p.y;
      visible.push({x,y,z,move:m});
      const hue=lead?accent:0x90d4ee;
      // Existing work has a subdued running light. Incoming orders get a
      // continuous channel, moving pulses and a ring on their selected lot.
      const progress=(t-m.start)/(m.end-m.start),wave=progress*path.length;
      const deck=.258;
      for(let i=1;i<path.path.length;i++){
        const a=path.path[i-1],b=path.path[i];
        let w=b.x-a.x,d=b.z-a.z,l=b.d-a.d;
        const size=chosen?.42:lead?.26:.105;
        if(lead||near){
          stripe(dx+a.x+w/2,deck,dz+a.z+d/2,w?l:size,1,d?l:size,hue,chosen?1.65:lead?1:.33);
        }
        const step=chosen?1.12:lead?1.64:2.1;
        const i0=((wave-a.d)%step+step)%step;
        for(let u=i0;u<l;u+=step){
          let qx=dx+a.x+w*u/l,qz=dz+a.z+d*u/l;
          const span=Math.min(.54,2*(l-u),2*u);
          if(span<.10)continue;
          bead(qx,deck+.008,qz,w?span:size*.72,1,d?span:size*.72,hue,chosen?2.15:lead?1.38:near?.73:.51);
        }
      }
      // Open-top cassettes retain a consistent orientation across sideways
      // transfers. The same object follows both rail lifts and the tile run.
      const seed=Number.isInteger(m.sku)?Math.abs(m.sku):m.from;
      const c=lead?silver:finishes[(seed>>2)%finishes.length];
      block(x,y+.067,z,.775,.134,.775,graphite);
      light(x,y+.139,z,.781,.028,.781,hue,lead?1.94:1.07);
      block(x,y+.166,z,.75,.044,.75,silver);
      block(x,y+.194,z,.688,.028,.688,0x253b45);
      if(near||chosen){
        for(const s of [-1,1]){
          block(x+s*.353,y+.251,z,.034,.129,.684,0x788d9a);
          light(x+s*.353,y+.32,z,.032,.012,.596,hue,lead?1.82:1.15);
          for(const j of [-1,1])block(x+s*.311,y+.238,z+j*.318,.052,.08,.048,0xbdc8cc);
        }
        block(x,y+.091,z+.392,.206,.053,.008,0xecf6ee);
        for(let j=0;j<5;j++)block(x-.072+j*.033,y+.091,z+.399,.008+((seed>>j)&1)*.01,.044,.003,graphite);
      }
      // The CAD lab part rides as its own mesh, see own-part12.js.
      const kind=own?-1:m.hero?({Body:0,Cover:1,Hardware:2,Kit:3}[m.branch]??0):seed%4;
      if(kind===0){
        disk(x,y+.297,z,.596,.178,.596,c);
        disk(x,y+.400,z,.369,.048,.369,lead?0x9bb6c6:c);
        disk(x,y+.426,z,.175,.005,.175,0x0e1b26);
        if(near||chosen)for(let j=0;j<4;j++){
          disk(x+.233*Math.sin(j*TAU/4),y+.387,z+.233*Math.cos(j*TAU/4),.063,.005,.063,graphite)
        }
      }else if(kind===1){
        for(let a of [-1,1])for(let b of [-1,1]){
          block(x+a*.154,y+.296,z+b*.154,.259,.176,.259,lead?0x009e95:c);
          if(near||chosen)disk(x+a*.154,y+.399,z+b*.154,.139,.03,.139,graphite);
        }
      }else if(kind===2){
        for(let i=-1;i<=1;i++){
          block(x+i*.203,y+.29,z,.167,.164,.577,c);
          if(near||chosen)for(let s of [-1,1])disk(x+i*.203,y+.384,z+s*.163,.113,.024,.113,graphite);
        }
      }else if(kind===3){
        block(x,y+.311,z,.588,.206,.577,lead?0x95bcba:c);
        block(x,y+.42,z,.594,.012,.119,lead?0x0a383c:0x3a4a57);
        light(x+.137,y+.429,z+.157,.192,.013,.113,lead?mint:0xe6e9dc);
      }
      const pulse=.5+.5*Math.sin(3.4*t+seed);
      glow(x,.266,z,lead?2.5:1.49,1,lead?2.5:1.49,hue,lead?1.26:.49);
      if(lead){
        hoop(x,.283,z,.677,1,.677,accent,1.24);
        if(chosen){
          const r=.77+.38*pulse;
          hoop(x,.284,z,r,1,r,own?0xffe2bd:0xbafff6,1.7);
          glow(x,y+.439,z,1.55,1,1.55,accent,.42+.29*pulse);
        }
      }
    }
    for(const mesh of all){
      if(!mesh.count)continue;
      for(const [attribute,count] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
         attribute.clearUpdateRanges();attribute.addUpdateRange(0,mesh.count*count);attribute.needsUpdate=true;
      }
    }
    return visible;
  };
  return {update,root:group};
}
