// How a broken part becomes a new one. The damage and the scan are made up.
// The rest is worked out: the sheet is read as text, the scan is lined up with
// it, every size is measured, and each one gets a reason for where it came from.
import {sheet,solid,distance,snap,wear,tear,geometry} from './arm18.js';
import {study,answer,exact} from './plan17.js';

const TAU=Math.PI*2,mm=(v,n=2)=>v.toFixed(n);
function random(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const bell=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(TAU*r());

// Step 2. One line, one size: a letter, a name, a number and its limits.
export function readSheet(text=sheet){
 const rows=[],head={},notes=[];let inNotes=false;
 for(const raw of text.split('\n')){
  const line=raw.trim();if(!line)continue;
  if(line==='NOTES'){inNotes=true;continue}
  if(inNotes){notes.push(line.replace(/^\d+\s+/,''));continue}
  const m=line.match(/^([A-Z])\s{2,}(.+?)\s{2,}(DIA\s+)?(\d+(?:\.\d+)?)\s+(?:\+\/-\s*(\d+(?:\.\d+)?)|\+(\d+(?:\.\d+)?)\s*\/\s*-?(\d+(?:\.\d+)?))(?:\s+(.*))?$/);
  if(m){const value=+m[4],up=+(m[5]??m[6]),low=+(m[5]??m[7]);rows.push({key:m[1],name:m[2],round:!!m[3],value,low:value-low,high:value+up,extra:m[8]||'',line});continue}
  const h=line.match(/^(PART|REV|MATERIAL|FINISH)\s+(.+)$/);if(h)head[h[1].toLowerCase()]=h[2].replace(/\s{2,}/g,'  ');
 }
 return {head,rows,notes,of:Object.fromEntries(rows.map(r=>[r.key,r]))}
}
const names={A:'bore',B:'pivot',C:'reach',D:'plate',E:'boss',F:'bossTop',G:'eye',H:'eyeTop',J:'spring',K:'springAt',L:'stop',M:'stopAt'};
// What the metal really was, including the outline the sheet never gave.
const outline={half:13,hub:26,end:16,blend:8};
const nominal=spec=>Object.fromEntries(spec.rows.map(r=>[names[r.key],r.value]));

// Step 1. The part as it arrives. Someone also drilled the spring hole bigger.
export const drilled=8.5;
export function damage({at=84,worn=.12}={},spec=readSheet()){
 const true_={...nominal(spec),...outline,spring:drilled},whole=wear(solid(true_),true_,worn);
 return {at,worn,sizes:true_,kept:snap(whole,true_,at,1),lost:snap(whole,true_,at,-1)}
}

// Step 3. A scanner sees points, not sizes, and the part sits a little crooked.
export function scan(part,{count=9000,noise=.012,seed=7}={}){
 const r=random(seed),t=part.kept.tris,n=t.length/9,sum=new Float64Array(n);let area=0;
 for(let f=0,p=0;f<n;f++,p+=9){const u=[t[p+3]-t[p],t[p+4]-t[p+1],t[p+5]-t[p+2]],v=[t[p+6]-t[p],t[p+7]-t[p+1],t[p+8]-t[p+2]];area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;sum[f]=area}
 const tilt=pose([.21,-.16,.34],[6.5,-4,3]),pts=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const want=(i+r())/count*area;let lo=0,hi=n-1;while(lo<hi){const m=lo+hi>>1;sum[m]<want?lo=m+1:hi=m}
  const p=9*lo;let a=r(),b=r();if(a+b>1){a=1-a;b=1-b}
  const q=[0,1,2].map(k=>t[p+k]+(t[p+3+k]-t[p+k])*a+(t[p+6+k]-t[p+k])*b+bell(r)*noise);
  pts.set(move(tilt,q),3*i)
 }
 return {pts,count,noise}
}
// A turn and a shift, as twelve numbers in rows.
export function pose([a,b,c],[x,y,z]){
 const [A,B,C,D,E,F]=[Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b),Math.cos(c),Math.sin(c)];
 return [C*E,-C*F,D,x,A*F+B*D*E,A*E-B*D*F,-B*C,y,B*F-A*D*E,B*E+A*D*F,A*C,z]
}
export const move=(m,[x,y,z])=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
const chain=(m,n)=>[0,4,8].flatMap(r=>[0,1,2,3].map(c=>m[r]*n[c]+m[r+1]*n[4+c]+m[r+2]*n[8+c]+(c===3?m[r+3]:0)));
function solve(A,b){
 const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
  for(let j=i+1;j<n;j++){const f=A[j][i]/A[i][i];for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}}
 for(let i=n-1;i>=0;i--){for(let j=i+1;j<n;j++)b[i]-=A[i][j]*b[j];b[i]/=A[i][i]}return b
}
// Turn and shift the scan until it sits on the paper part. Points that are far
// off, on the tear or in the worn bore, get less and less say.
export function align({pts,count},sizes){
 const d=distance(sizes),h=.002,path=[];let m=pose([0,0,0],[0,0,0]),rms=0;
 for(let step=0;step<60;step++){
  const A=Array.from({length:6},()=>new Array(6).fill(0)),b=new Array(6).fill(0),rows=[];
  for(let i=0;i<count;i+=2){
   const p=move(m,[pts[3*i],pts[3*i+1],pts[3*i+2]]),e=d(...p),g=[d(p[0]+h,p[1],p[2])-e,d(p[0],p[1]+h,p[2])-e,d(p[0],p[1],p[2]+h)-e],l=Math.hypot(...g);if(l<h*.2)continue;
   const n=g.map(v=>v/l);rows.push({e,j:[p[1]*n[2]-p[2]*n[1],p[2]*n[0]-p[0]*n[2],p[0]*n[1]-p[1]*n[0],...n]})
  }
  const size=rows.map(r=>Math.abs(r.e)).sort((a,b)=>a-b),mid=Math.max(.012,size[size.length>>1]*1.5);let s=0,w=0;
  for(const {e,j} of rows){const k=1/(1+(e/mid)**2)**2;s+=k*e*e;w+=k;for(let r=0;r<6;r++){b[r]-=k*e*j[r];for(let c=0;c<6;c++)A[r][c]+=k*j[r]*j[c]}}
  for(let r=0;r<6;r++)A[r][r]+=1e-6;
  rms=Math.sqrt(s/w);path.push(m);const x=solve(A,b);m=chain(pose(x.slice(0,3),x.slice(3)),m);
  if(Math.hypot(...x)<1e-6)break
 }
 path.push(m);return {m,path,rms}
}

// A circle through points, by least squares.
function circle(l){
 const n=l.length,mx=l.reduce((a,p)=>a+p[0],0)/n,my=l.reduce((a,p)=>a+p[1],0)/n;let a=0,b=0,c=0,d=0,e=0,q=0;
 for(const p of l){const x=p[0]-mx,y=p[1]-my,z=x*x+y*y;a+=x*x;b+=y*y;c+=x*y;d+=x*z;e+=y*z;q+=z}
 const det=2*(a*b-c*c),x=(d*b-e*c)/det,y=(e*a-d*c)/det;return {x:x+mx,y:y+my,r:Math.sqrt(q/n+x*x+y*y),n}
}
const mean=l=>l.reduce((a,v)=>a+v,0)/l.length;

// Step 4. Measure each size on the scan, near where the paper says it should be.
export function measure({pts,count},{m},s){
 const P=Array.from({length:count},(_,i)=>move(m,[pts[3*i],pts[3*i+1],pts[3*i+2]]));
 const inside=(x,r,slack,z0,z1)=>P.filter(p=>{const d=Math.hypot(p[0]-x,p[1]);return p[2]>z0+.6&&p[2]<z1-.6&&d>r-slack&&d<r+slack});
 const flat=(z,keep)=>{const l=P.filter(p=>Math.abs(p[2]-z)<.5&&keep(p));if(l.length<13)return null;
  // The foot of a wall is this low too. Keep to where most of the points are.
  const h=l.map(p=>p[2]).sort((a,b)=>a-b),mid=h[h.length>>1];return mean(h.filter(v=>Math.abs(v-mid)<.05))};
 const out={};
 // Fit once, then drop the points that belong to something else.
 const hole=(x,r,slack,z0,z1)=>{let l=inside(x,r,slack,z0,z1);if(l.length<24)return null;let c=circle(l);for(let k=0;k<3;k++){const e=l.map(p=>Math.abs(Math.hypot(p[0]-c.x,p[1]-c.y)-c.r)).sort((a,b)=>a-b)[l.length>>1];l=l.filter(p=>Math.abs(Math.hypot(p[0]-c.x,p[1]-c.y)-c.r)<Math.max(.05,4*e));c=circle(l)}return {...c,l}};
 const A=hole(0,s.bore/2,.8,0,s.bossTop),under=flat(0,()=>true)??0;
 if(A){
  // A worn bore is not a circle. Its unworn half still shows the first size.
  const back=A.l.filter(p=>p[0]<-1),c=back.length>24?circle(back):A,far=A.l.filter(p=>p[0]>0&&Math.abs(p[1])<s.bore*.13).map(p=>Math.hypot(p[0]-c.x,p[1]-c.y)).sort((a,b)=>a-b);
  out.A={value:c.r+(far.length?far[far.length>>1]:c.r),unworn:2*c.r,at:[c.x,c.y]}
 }
 const B=hole(s.reach,s.pivot/2,.8,0,s.eyeTop),o=out.A?.at||[0,0];
 if(B){out.B={value:2*B.r};out.C={value:Math.hypot(B.x-o[0],B.y-o[1])}}
 const D=flat(s.plate,p=>Math.hypot(p[0],p[1])>s.boss/2+1&&Math.hypot(p[0]-s.reach,p[1])>s.eye/2+1);if(D)out.D={value:D-under};
 const E=hole(0,s.boss/2,.6,s.plate,s.bossTop);if(E)out.E={value:2*E.r};
 const F=flat(s.bossTop,p=>Math.hypot(p[0],p[1])<s.boss/2);if(F)out.F={value:F-under};
 const G=hole(s.reach,s.eye/2,.6,s.plate,s.eyeTop);if(G)out.G={value:2*G.r};
 const H=flat(s.eyeTop,p=>Math.hypot(p[0]-s.reach,p[1])<s.eye/2);if(H)out.H={value:H-under};
 for(const [k,at,d,x] of [['J','K',s.spring,s.springAt],['L','M',s.stop,s.stopAt]]){const c=hole(x,d/2+.7,1.5,0,s.plate);if(c){out[k]={value:2*c.r};out[at]={value:Math.hypot(c.x-o[0],c.y-o[1])}}}
 // The outline isn't on the sheet at all, so only the part can say.
 const side=P.filter(p=>p[2]>.6&&p[2]<s.plate-.6&&p[0]>36&&Math.abs(p[1])>10),wide=side.filter(p=>Math.abs(Math.abs(p[1])-outline.half)<.5);
 out.half={value:2*mean(wide.map(p=>Math.abs(p[1])))};
 const hub=P.filter(p=>p[2]>.6&&p[2]<s.plate-.6&&p[0]<6&&Math.abs(Math.hypot(p[0],p[1])-outline.hub)<.6);out.hub={value:2*circle(hub).r};
 return out
}

// Step 5. For every size, who is right: the paper, the part, or the owner?
export function reconcile(spec,found){
 return [...spec.rows.map(r=>{
  const f=found[r.key],got=f?f.value:null,row={...r,got};
  if(got===null)return {...row,state:'lost',from:'paper',why:'It broke off with the missing piece. Only the paper still knows.'};
  // A scanner is good to a few hundredths here. Inside that, it agrees.
  if(got>r.low-.03&&got<r.high+.03)return {...row,state:'same',from:'paper',why:'The part and the paper agree.'};
  if(r.key==='A')return {...row,state:'worn',from:'paper',unworn:f.unworn,why:`It has worn ${mm(got-r.value)} mm toward the pull. The unworn side still measures ${mm(f.unworn)}. A copy would keep the wear.`};
  return {...row,state:'changed',from:'ask',why:`It is ${mm(Math.abs(got-r.value),1)} mm ${got>r.value?'bigger':'smaller'} than the paper says, all the way around. Wear isn’t that even. Someone drilled it on purpose, after 1994.`}
 }),
 {key:'half',name:'ARM WIDTH',value:null,got:found.half.value,state:'unlisted',from:'part',why:'The sheet never gives it. We measured the part and took the nearest whole millimeter.'},
 {key:'hub',name:'BIG END',round:true,value:null,got:found.hub.value,state:'unlisted',from:'part',why:'The sheet never gives it. We measured the part and took the nearest whole millimeter.'}]
}
// The sizes to cut. `follow` is the owner's answer about the changed hole, and
// `copy` is the mistake: make it exactly as it arrived.
export function rebuild(rows,{follow='part',copy=false}={}){
 const s={...outline};
 for(const r of rows){
  const v=r.state==='unlisted'?Math.round(r.got):r.state==='changed'?follow==='part'?Math.round(r.got*2)/2:r.value:copy&&r.got!==null?r.got:r.value;
  if(names[r.key])s[names[r.key]]=v;else if(r.key==='half')s.half=v/2;else s.hub=v/2;
 }
 return s
}

// Step 6. The same planner and price as for any other part.
export function plan(sizes,spec){
 const tris=solid(sizes),g=geometry(tris),pos=g.attributes.position.array,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<pos.length;i++){lo[i%3]=Math.min(lo[i%3],pos[i]);hi[i%3]=Math.max(hi[i%3],pos[i])}
 const dims=hi.map((v,k)=>v-lo[k]),k=3.5/Math.max(...dims),to=new Float32Array(pos.length);let volume=0,area=0;
 for(let i=0;i<pos.length;i+=3){const [x,y,z]=[0,1,2].map(j=>pos[i+j]-(lo[j]+hi[j])/2);to[i]=x*k;to[i+1]=z*k;to[i+2]=-y*k}
 for(let p=0;p<pos.length;p+=9){const [a,b,c]=[0,3,6].map(o=>[pos[p+o],pos[p+o+1],pos[p+o+2]]),u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];volume+=(a[0]*n[0]+a[1]*n[1]+a[2]*n[2])/6;area+=Math.hypot(...n)/2}
 g.dispose();const scene=geometry(to),part=study({geometry:scene,dims,volume,closed:true,solids:1,faces:pos.length/9,area,name:'PK-207',format:'STEP'});
 // The tightest limit on the sheet sets the pace of the last cut.
 const tight=Math.min(...spec.rows.map(r=>(r.high-r.low)/2)),limit=Math.max(0,exact.findLastIndex(v=>v>=tight-.0011));
 return {part,tight,limit,...answer(part,{metal:/6061/.test(spec.head.material)?'al':'ss',qty:1,limit})}
}

// Step 7. Measure the new part. Each cut lands a little off, as real ones do,
// and a bore that comes out small is cut again before the part leaves the jaws.
export function inspect(rows,sizes,{follow='part',seed=3}={}){
 const r=random(seed);
 return rows.filter(q=>names[q.key]).map(q=>{
  const want=sizes[names[q.key]],own=q.state==='changed'&&follow==='part',low=own?want-.1:q.low,high=own?want+.1:q.high,mid=(low+high)/2,band=high-low;
  const first=mid+(q.key==='A'?-.66:Math.max(-.32,Math.min(.32,bell(r)*.14)))*band,recut=first<low;
  return {...q,want,low,high,first,got:recut?mid+band*.12:first,recut}
 }).map(q=>({...q,ok:q.got>=q.low&&q.got<=q.high}))
}
// What a copy of the worn part would get wrong. Where the scan and the paper
// agree, any difference left is the scanner's.
export const faults=(rows,sizes)=>rows.filter(q=>q.state==='worn'&&(sizes[names[q.key]]<q.low-1e-6||sizes[names[q.key]]>q.high+1e-6));

// Step 8. The sheet, brought up to date, so that nobody has to do this again.
export function newSheet(spec,rows,sizes){
 const pad=(v,n)=>String(v).padEnd(n),old=Object.fromEntries(rows.map(r=>[r.key,r]));
 const lines=spec.rows.map(r=>old[r.key].state==='changed'&&sizes[names[r.key]]!==r.value?r.line.replace(/\d+\.\d+/,mm(sizes[names[r.key]]))+'   WAS '+mm(r.value):r.line);
 const extra=[['N','ARM WIDTH','',2*sizes.half],['P','BIG END','DIA ',2*sizes.hub]].map(([k,n,d,v])=>`${k}   ${pad(n,16)} ${pad(d+mm(v),12)} +/- 0.20        FROM THE PART`);
 return [`PART      ${spec.head.part}`,'REV       C   DEMONSTRATION',`MATERIAL  ${spec.head.material}`,`FINISH    ${spec.head.finish}`,'',...lines,...extra,'','NOTES',...spec.notes.map((n,i)=>`${i+1}   ${n}`),'3   MADE BY THE FORGE REPAIR DEMO. NOT FOR PRODUCTION.'].join('\n')+'\n'
}
// The new part as a file, so the rest of FORGE can open it.
export function stl(sizes){
 const t=solid(sizes),n=t.length/9,b=new DataView(new ArrayBuffer(84+50*n));b.setUint32(80,n,true);
 for(let f=0;f<n;f++)for(let i=0;i<9;i++)b.setFloat32(96+50*f+4*i,t[9*f+i],true);
 return new File([b.buffer],'PK-207 rebuilt.stl')
}

export function run(options={}){
 const spec=readSheet(),part=damage(options,spec),paper={...nominal(spec),...outline},cloud=scan(part),fit=align(cloud,paper),found=measure(cloud,fit,paper),rows=reconcile(spec,found);
 return {spec,part,paper,cloud,fit,found,rows}
}
export {sheet,solid,distance,geometry,tear,mm};
