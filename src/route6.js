import {buildSurge} from './surge.js';
import {bays} from './dispatch.js';
import {classifyForm} from './form-model.js';

const metals={al:'6061-T6',ss:'316L',pa:'PA12'};
const media={al:'6061-T6 aluminum',ss:'316L stainless',pa:'PA12 nylon'};
const names={cnc:'CNC milling',laser:'Laser cutting',polymer:'Polymer printing',metal:'Metal printing'};
const pad=n=>('0'+n).slice(-2);
const hall=h=>'H'+pad(h+1);
const at=n=>hall(Math.floor(n/18))+' · '+bays[n%18].id;
const duration=v=>v>=60?Math.floor(v/60)+'h '+pad(v%60)+'m':v+' min';
const val=n=>Number(n.toFixed(2)).toLocaleString('en-US',{maximumFractionDigits:2});
const mm=d=>d.map(val).join(' × ')+' mm';
const product=d=>d[0]*d[1]*d[2];
const roundUp=(v,step)=>Math.ceil((v-1e-6)/step)*step;
let background;
function campus(){
 if(!background){
    const data=buildSurge({qty:1200});
    const events=data.staticEvents.filter(e=>!e.hero),moves=data.staticMoves.filter(m=>!m.hero);
    const calendar=Array.from({length:162},()=>[]);
    const rails=Array.from({length:81},()=>new Set());
    for(let e of events)calendar[e.n].push(e);
    for(let m of moves){rails[m.from>>1].add(m.start);rails[m.to>>1].add(m.end-1)}
    background={events,moves,calendar,rails,sample:t=>calendar.map(row=>row.find(e=>e.start<=t&&e.end>t)||null)}
 }
 return background
}
function next(row,ready,span){
 let t=ready;
 for(let i=0;i<row.length;i++){
   if(row[i].end<=t)continue;
   if(t+span<=row[i].start)break;
   t=row[i].end
 }
 return t
}
function fingerprint(a,config=''){
 // A short UI label, not authentication. Keep full source digest with the order.
 let hash=0x811c9dc5;
 for(const q of a)hash=Math.imul(hash^q,0x01000193);
 for(let i=0;i<config.length;i++)hash=Math.imul(hash^config.charCodeAt(i),0x01000193);
 return (hash>>>0).toString(16).padStart(8,'0').toUpperCase()
}
function describeModel(input){
 let f=classifyForm(input.geometry),d=input.dims;
 let xy=d[0]*d[1],box=xy*d[2],volume=input.volume||null;
 let zz=input.geometry.attributes.position.array;
 let lo=Infinity,hi=-Infinity;
 for(let i=1;i<zz.length;i+=3){lo=Math.min(lo,zz[i]);hi=Math.max(hi,zz[i])}
 let onEnd=0,level=0,slopes=0;
 for(let i=0;i<zz.length;i+=3){
    if(Math.min(Math.abs(zz[i+1]-lo),Math.abs(zz[i+1]-hi))<.00001)onEnd++;
    if(i%9===0){
      let ax=zz[i+3]-zz[i],ay=zz[i+4]-zz[i+1],az=zz[i+5]-zz[i+2];
      let bx=zz[i+6]-zz[i],by=zz[i+7]-zz[i+1],bz=zz[i+8]-zz[i+2];
      let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
      let cosine=Math.abs(ny)/Math.hypot(nx,ny,nz);
      if(cosine>.99999)level++;
      else if(cosine>.00001)slopes++
    }
 }
 const twoPlanes=onEnd===zz.length/3&&level>1&&!slopes;
 const flat=twoPlanes&&d[2]<=10&&d[2]/Math.min(d[0],d[1])<.19;
 let baseID=fingerprint(new Uint8Array(zz.buffer,zz.byteOffset,zz.byteLength),d.join('_'));
 return {...input,baseID,form:f,flat,twoPlanes,volume,fill:volume?volume/box:null};
}
function stockChoice(model,metal,method,shortage){
 const d=model.dims,cnc=method==='cnc',sheet=method==='laser',powder=!cnc&&!sheet;
 const minimum=d.map((x,i)=>i===2&&sheet?x:roundUp(x+(sheet?4:cnc?(i===2?2:4):0),i===2?2:5));
 let vol=model.volume;
 let stock=minimum.slice(),form='Saw-cut blank',match=false,qty=1;
 let density=({al:2.7,ss:7.99,pa:1.01})[metal];
 let grams=vol?Math.round(vol*density/1000*10)/10:null;
 if(cnc){
   // The rack contains rectangular blanks. Test the unrotated drawing axes.
   for(const candidate of [[60,60,16],[80,80,20],[100,80,30],[115,90,30],[130,110,40],[160,120,50],[200,150,50],[250,180,60]])if(candidate.every((v,i)=>v>=minimum[i]-.0001)&&product(candidate)<=product(minimum)*1.32){
       match=true;stock=candidate;form='Rack blank';break
   }
 }else if(sheet){
    match=[1,1.5,2,3,4,5,6,8,10].some(g=>Math.abs(g-d[2])<.005)&&d[0]<=490&&d[1]<=300;
    form=match?'Sheet remnant':'Sheet order'
 }else{
    let charge=Math.ceil((grams||product(d)*density/1000)*1.28);
    match=charge<=(metal==='pa'?750:2200);form='Powder lot';qty=charge
 }
 let initial=match&&!shortage;
 if(!initial&&sheet)form='Sheet order';
 if(!initial&&cnc){form='Saw-cut blank';stock=minimum}
 let ready=initial?4:(shortage?240:120);
 const stockLabel=powder?val(qty)+' g allowance':mm(stock);
 const utilization=vol&&!powder?vol/product(stock):null;
 return {form,initial,stock,qty,stockLabel,ready,grams,utilization,minimum,match,code:(initial?'BIN':'PO')+'-'+metals[metal].split('-')[0]+'-'+(sheet?'S':powder?'P':'B')+Math.round(d[2])}
}
function choices(m,material,shortage){
 const [x,y,z]=m.dims,area=m.area||0;
 const hidden=m.form.features.hidden||0;
 const list=['cnc','laser','metal','polymer'].map(method=>{
    const stock=stockChoice(m,material,method,shortage);
    let reason='',limits='',time=0;
    if(method==='cnc'){
       if(material==='pa')limits='The cell library has no qualified nylon milling setup.';
       else if(Math.max(x,y)>450||z>180)limits='Outside the 450 × 450 × 180 mm cell envelope.';
       const removed=Math.max(0,(product(stock.stock)-(m.volume||0))*.001);
       time=14+Math.ceil(removed/(material==='ss'?6:14)+area/5600+Math.min(22,m.form.features.throughHoles||0)*.8+(hidden>.03?26:0));
       reason=hidden>.03?'Multiple surface depths suggest a second setup. Check tool access.':m.form.key==='round'?'The circular features suit a machined blank. Check how to locate the center.':'Machine the form from a solid blank. Verify workholding and cutter access.';
    }else if(method==='laser'){
       if(material==='pa')limits='This line is qualified for metal sheet only.';
       else if(!m.flat)limits=m.twoPlanes?'The sheet envelope requires a thin section in Z.':'The part has relief or sloped walls that a single through-cut profile would miss.';
       else if(Math.max(x,y)>1000)limits='Too large for the sheet bed.';
       time=6+Math.ceil((x+y)*.009+(m.form.features.throughHoles||0)*.22);
       reason='The two outer faces define a thin, constant section. Cut internal contours before separating the perimeter.';
    }else{
       const nylon=method==='polymer';
       if(material!==(nylon?'pa':'ss'))limits=nylon?'Nylon cannot meet the specified metal requirement.':'This printer uses 316L powder only.';
       else if(Math.max(x,y)>(nylon?320:245)||z>235)limits='The model exceeds the powder-bed envelope.';
       time=Math.ceil((nylon?35:90)+z*(nylon?2.5:4.1)+(m.volume||0)/(nylon?1800:460));
       reason=nylon?'Build the nylon part in layers. The powder supports changes in cross-section. Check that trapped powder can escape.':'Layered steel avoids some tool-access limits. Allow for support removal and finish machining.';
    }
    const penalty=method==='cnc'&&hidden>.035&&m.form.key==='complex'?210:0;
    return {method,stock,time,score:time+stock.ready+penalty,reason,limits,penalty}
 });
 list.sort((a,b)=>(!!a.limits-!!b.limits)||a.score-b.score);
 return list
}
function transfer(a,to,used){
 const from=a.n,b=bays[from%18],c=bays[to%18],r=campus().rails;
 let start=a.end;
 const span=3+Math.ceil((Math.abs(b.x-c.x)+Math.abs(b.z-c.z)+(b.x===c.x?6:0))/8);
 const taken=(n,t)=>r[n>>1].has(t)||used.some(k=>((k.from>>1)===(n>>1)&&k.start===t)||((k.to>>1)===(n>>1)&&k.end-1===t));
 while(taken(from,start)||taken(to,start+span-1))start++;
 return {from,to,start,end:start+span}
}
function reserve(method,supply,span,h){
 let ops=[],legs=[];
 function stage(kind,len){
   let best=null;
   for(let b of bays){
      if(b.kind!==kind)continue;
      let n=18*h+b.i;
      let leg=ops.length?transfer(ops.at(-1),n,legs):null;
      let ready=leg?leg.end:supply.ready;
      let start=next(campus().calendar[n],ready,len);
      if(!best||start<best.start)best={n,kind,id:at(n),start,end:start+len,leg,wait:start-ready}
   }
   if(best.leg)legs.push(best.leg);
   delete best.leg;ops.push(best)
 }
 stage('stock',5);stage(method,span);
 if(method==='metal'||method==='polymer')stage('finish',method==='metal'?46:18);
 stage('inspect',9);stage('ship',7);
 return {h,ops,legs,end:ops.at(-1).end,wait:ops.reduce((s,o)=>s+o.wait,0),make:ops[1],qc:ops.at(-2)}
}
function buildJob(m,c){
 const {metal,shortage=false,offline=-1}=c;
 const routes=choices(m,metal,shortage),byMethod=new Map();
 for(const candidate of routes){
    if(candidate.limits)continue;
    const review=candidate.penalty;
    const offered=Array.from({length:9},(_,h)=>reserve(candidate.method,{...candidate.stock,ready:candidate.stock.ready+review},candidate.time,h)).sort((a,b)=>a.end-b.end||a.wait-b.wait);
    const best=offered.find(o=>o.h!==offline);
    candidate.eta=best.end;candidate.cell=best.make.id;
    candidate.provisional=review>0;
    byMethod.set(candidate.method,offered)
 }
 routes.sort((a,b)=>(!!a.limits-!!b.limits)||(+!!a.provisional- +!!b.provisional)||(a.eta-b.eta)||a.score-b.score);
 const r=routes[0],stock=r.stock,method=r.method;
 const orderID='FG-'+fingerprint([],m.baseID+metal+method).slice(0,6);
 const bids=byMethod.get(method)||Array.from({length:9},(_,h)=>reserve(method,stock,r.time,h)).sort((a,b)=>a.end-b.end||a.wait-b.wait);
 const winner=bids.find(b=>b.h!==offline);
 const hold=r.limits?'No process fits the current material and size.':m.solids>1?'Separate the bodies and provide assembly instructions.':!m.closed||m.volume==null?'The surface does not bound one consistently oriented volume. Repair the source model before manufacturing.':Math.min(...m.dims)<.05?'Check model units before release.':'';
 const notes=[];
 if(m.form.features.hidden>.02)notes.push('Check hidden surfaces and tool access.');
 if(method==='metal'||method==='polymer')notes.push('Review powder removal and finishing access.');
 if(method==='laser')notes.push('Verify kerf, spacing and sheet retention.');
 if(method==='cnc')notes.push('Verify fixture clearance, tool reach and datums.');
 const scale=1.8/Math.max(...m.dims);
 const display=d=>[d[0]*scale,d[2]*scale,d[1]*scale];
 return {model:m,id:orderID,method,metal,supply:stock,size:display(m.dims),stock:display(stock.stock).map((v,i)=>Math.min(v,i===1?1.86:2.13)),routes,hold,notes,bids,winner,offline,shortage,planned:!hold}
}

// The same reservations, in the form the Production floor books. A part that
// fails inspection never claims its packing slot.
function floorPart(job,held=false){
 if(!job.planned)return null;
 const w=job.winner,tag={code:job.id,hero:false,own:true,lot:-1,sku:0,qty:1,branch:'Part',source:'cad'};
 const ops=w.ops.slice(0,held?-1:undefined).map(({n,kind,start,end})=>({...tag,n,kind,start,end}));
 const legs=w.legs.slice(0,held?-1:undefined).map(l=>({...tag,...l}));
 return {...tag,hall:w.h,held,ops,legs,start:ops[0].start,end:ops.at(-1).end,name:job.model.name,method:job.method,metal:job.metal,
   geometry:job.model.geometry,size:job.size,stock:job.stock}
}

export {floorPart,media,names,metals,at,mm,hall,duration,describeModel,buildJob,campus,val};
