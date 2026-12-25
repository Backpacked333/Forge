// The answer to "could you make this?", for one uploaded part. It says how the
// part would be held, what gets cut from which side, roughly what it costs, and
// what the file leaves open. No page code here.
//
// The cutting time and the metal come from the planner in route6.js, and the
// price from cell14.js, so the CAD lab and the overnight cell agree with it.
import {analyzeGeometry} from './geometric7.js';
import {describeModel,buildJob} from './route6.js';
import {reach,drawing} from './reach17.js';
import {check,rules} from './check17.js';
import {limits,quote} from './cell14.js';

export const metals={al:'6061 aluminum',ss:'316L stainless'};
export const exact=limits.map(l=>l.tol);
const size=v=>Number(v.toFixed(v<10?1:0)).toString(),pct=v=>Math.max(1,Math.round(v*100))+'%';
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const count=n=>['no','one','two','three','four','five','six','seven','eight','nine'][n]??String(n);

// Everything that depends only on the shape. Slow enough to do once.
export function study(data){
 const model=describeModel({...data,evidence:analyzeGeometry(data)});
 const stop=halt(model);
 if(stop)return {model,stop,reach:null,check:null};
 const shape=drawing(model),seen=reach(model,shape);
 return {model,stop,reach:seen,check:check(model,seen,shape)}
}
// Files that no plan should be built on.
function halt({solids,closed,volume,dims}){
 if(solids>1)return {title:'This file holds more than one part.',text:`We count ${solids} separate bodies. FORGE plans one part at a time, so export the one you want on its own.`};
 if(!closed||volume==null)return {title:'This shape isn’t closed.',text:'There is a gap in its surface, so nobody can tell inside from outside. Export it again as a solid, and STEP if you can.'};
 if(Math.max(...dims)<3)return {title:'This part is very small. Check its units.',text:`It measures ${dims.map(v=>Number(v.toFixed(2))).join(' × ')} mm. Was it drawn in inches or meters? Export it in millimeters and try again.`};
 return null
}

// Round holes and seats, without the ones that belong to a flat or a guess.
const holes=m=>m.evidence.features.filter(f=>['bore','step'].includes(f.kind));
const deep=f=>f.kind==='step'?(f.span-f.depth)/f.bore:f.span/f.diameter;

// The drill for a thread is smaller than the thread. A hole of exactly that
// size is a hint, and only the person who drew it knows.
const taps=[['M3',2.5],['M4',3.3],['M5',4.2],['M6',5],['M8',6.8],['M10',8.5],['M12',10.2]];
// What a machinist looks for first. Each one is measured, and says so when fine.
function inspect(m,c,found,leans){
 const rows=[],{sharp,tight,slot,widest,thin,least}=c,mm=v=>size(v)+' mm';
 const row=(key,ok,title,text,show)=>rows.push({key,ok,title,text,show});
 if(sharp){
  // Wide enough for a cutter that sticks out four times its own width.
  const r=Math.max(1,Math.ceil(sharp.deep/rules.reach)/2),one=sharp.count===1;
  row('corner','change',one?'One inside corner is sharp.':`${sharp.count>9?sharp.count:count(sharp.count).replace(/^./,x=>x.toUpperCase())} inside corners are sharp.`,m.flat
   ?`A cutter is round, so it can’t leave a sharp corner inside a part. A laser can, near enough. To mill it, round ${one?'it':'them'} to ${mm(r)}.`
   :`A cutter is round, so it can’t leave a sharp corner inside a part. Round ${one?'it':'them'} to ${mm(r)} or more and a normal cutter fits.`,{lines:sharp.lines});
 }else if(tight?.slow){
  const w=tight.worst,far=w.ratio>rules.far;
  row('corner',far?'change':'ask',`${tight.slow===1?'One inside corner is':count(tight.slow).replace(/^./,x=>x.toUpperCase())+' inside corners are'} tight for ${tight.slow===1?'its':'their'} depth.`,`The worst has a ${mm(w.r)} radius and is ${mm(w.deep)} deep. The cutter would stick out ${Math.round(w.ratio)} times its own width, ${far?'and most would break or bend. A larger radius fixes it.':'so it has to go slowly. We haven’t priced that.'}`,{faces:tight.faces});
 }else row('corner','',tight?'The inside corners are round enough.':'No inside corner gets in the way.',tight?`The tightest has a radius of about ${mm(tight.r)}, and a cutter that narrow still reaches the bottom.`:'A cutter is round, so sharp inside corners are the usual trouble. We found none it would have to leave round.');
 if(slot)row('slot',slot.ratio>rules.far?'change':'ask','A gap is narrow for its depth.',`It is about ${mm(slot.wide)} wide and ${mm(slot.deep)} deep. A cutter that thin and that long ${slot.ratio>rules.far?'would bend or break. Make the gap wider or shallower.':'has to go slowly. We haven’t priced that.'}`,{faces:slot.faces});
 else row('slot',leans>4&&widest?'ask':'',leans>4&&widest?'Will the tool fit between the surfaces?':widest?'The pockets are open enough.':'There are no narrow pockets.',leans>4&&widest?`The gaps are wide enough for their depth: ${mm(widest.wide)} across and ${mm(widest.deep)} deep at worst. We haven’t checked that the holder clears the part at every angle.`:widest?`At its narrowest for its depth, a gap is ${mm(widest.wide)} wide and ${mm(widest.deep)} deep.`:'Nothing faces another surface closely enough to trap a cutter.');
 if(thin)row('wall','ask',thin.tall?'A wall is thin enough to bend.':'A floor is very thin.',thin.tall?`It is about ${mm(thin.thick)} thick and ${mm(thin.tall)} tall. It can bend away from the cutter and shake, so it needs light, slow cuts. Can it be thicker or shorter?`:`It is about ${mm(thin.thick)} thick. It can lift or bend as the cutter passes. Can it be thicker?`,{faces:thin.faces});
 else row('wall','','The walls are stiff enough.',least?`The thinnest metal we found is about ${mm(least)}, and no wall is more than ${rules.tall} times as tall as it is thick.`:'We found no thin walls.');
 const long=found.filter(f=>deep(f)>5).sort((a,b)=>deep(b)-deep(a))[0],tap=found.flatMap(f=>{const t=taps.find(t=>Math.abs(t[1]-(f.bore||f.diameter))<.06);return t?[{t,n:f.count}]:[]});
 if(long)row('hole','ask','A hole is long and thin.',`It is ${mm(long.bore||long.diameter)} wide and ${Math.round(deep(long))} times as deep. A long drill bends, so it needs a slower cycle than we priced.`);
 else if(tap.length){
  const {t}=tap[0],n=tap.filter(x=>x.t===t).reduce((a,x)=>a+x.n,0);
  row('hole','ask',n===1?'Does that hole need a thread?':'Do those holes need threads?',`${n===1?'One hole is':count(n).replace(/^./,x=>x.toUpperCase())+' holes are'} ${mm(t[1])} wide, the size you drill for an ${t[0]} thread. The file doesn’t say, and we haven’t priced any.`)
 }else row('hole','',found.length?'The holes are easy to drill.':'There are no round holes.',found.length?'None is more than five times as deep as it is wide, and none is a size you would drill for a common thread.':'So there is nothing to drill or thread.');
 return rows
}

export function answer({model:m,reach:r,check:c,stop},{metal='al',qty=10,limit=0}={}){
 if(stop)return {verdict:'stop',...stop,steps:[],asks:[],checks:[]};
 const cnc=buildJob(m,{metal}).routes.find(x=>x.method==='cnc');
 if(cnc.limits)return {verdict:'stop',title:'This part is too big for our mills.',text:'The ones we planned for take parts up to 450 × 450 × 180 mm, lying the way the file has them.',steps:[],asks:[],checks:[]};
 const [w,d,h]=r.size,stock=cnc.stock,{round}=r;
 // Two flat, opposite sides give a vise something to close on.
 const facing=n=>m.evidence.planes.filter(p=>p.axis[1]===n&&p.axis[1]!==r.up[1]),area=(ps,s)=>ps.filter(p=>p.axis[0]===s).reduce((a,p)=>a+p.area,0);
 const square=['X','Y','Z'].some(n=>Math.min(area(facing(n),'+'),area(facing(n),'-'))>.12*h*Math.min(w,d));
 const found=holes(m),widest=found.length?Math.max(...found.map(f=>f.diameter)):0;
 // A blind hole that opens downward waits for the second grip.
 const below=f=>f.axis[1]===r.up[1]&&f.axis!==r.up&&(f.kind==='step'||/blind/.test(f.label)),across=f=>f.axis[1]!==r.up[1];
 const drill=fs=>{const n=fs.reduce((a,f)=>a+f.count,0),w=n?size(Math.max(...fs.map(f=>f.diameter))):0;return !n?'':n===1?` There is one round hole to make here, ${w} mm across.`:` There are ${count(n)} round holes to make here, the widest ${w} mm across.`};
 const steps=[{key:'hold',name:m.flat?'Clamp a flat blank':'Grip a plain block',text:m.flat
   ?`It is only ${size(h)} mm thick, so a vise would bend it. Clamp it flat around the edges and move the clamps as the cutter comes past.`
   :`Start from ${stock.stock.map(size).join(' × ')} mm. The jaws hold only the bottom of the block, so everything above them stays open to the cutter.`}];
 steps.push({key:'top',share:r.top,name:'Cut from above',text:`This side reaches ${pct(r.top)} of the surface, more than any other.${drill(found.filter(f=>!below(f)&&!across(f)))}`});
 const leans=r.sides.length,plain=[...new Set(r.sides.map(s=>s.name))].filter(s=>s!=='an angle');
 if(leans)steps.push({key:'side',share:r.side,name:leans>4?'Keep tilting it':'Tilt it, without letting go',text:leans>4
   ?`${pct(r.side)} of the surface hides from above and below. It takes about ${leans} different angles to see all of it, so the mill has to keep moving all five axes.`
   :`${pct(r.side)} can’t be seen from above or below. A five-axis mill leans the part over and comes in from ${plain.length===leans?list(plain):leans===1?'an angle':count(leans)+' directions'}.${drill(found.filter(across))}`});
 const second=round?'three jaws around the rim':square?'its two flat sides':'jaws cut to match its shape';
 steps.push({key:'under',share:r.under,name:'Turn it over',text:`${m.flat?'Clamp it again':`Hold it by ${second}`}, then cut the underside. That is the last ${pct(r.under)}.${drill(found.filter(below))}`});

 const asks=[];
 if(m.flat)asks.push({key:'laser',title:'Would a laser do?',text:`It is one flat outline, ${size(h)} mm thick. A laser would likely be faster and cheaper than the mill we priced.`});
 if(r.blocked)asks.push({key:'blocked',title:`How do we reach the last ${pct(r.blocked)}?`,text:'We looked from 96 directions and no straight tool gets to the red faces. They need a special cutter, a change to the design, or printing.'});
 if(!round&&!square&&!m.flat)asks.push({key:'grip',title:'What do we hold the second time?',text:'It has no pair of flat sides for a vise. Jaws would have to be cut to match it, and we haven’t priced those.'});
 if(m.format!=='STEP')asks.push({key:'units',title:'Is it in millimeters?',text:`This kind of file doesn’t say. We read it as ${m.dims.map(size).join(' × ')} mm. If you drew it in inches, everything here is wrong.`});

 const each=stock.utilization?stock.grams/stock.utilization:0,cut=Number((cnc.time*limits[limit].pace).toFixed(2));
 const cost=quote({cut,options:{grams:each,metal,qty,mills:3,rush:false}}).each;
 const checks=inspect(m,c,found,leans),fix=checks.filter(x=>x.ok==='change').length;
 const doubt=r.blocked?'blocked':fix?'change':leans>4?'hard':'yes';
 return {verdict:doubt,steps,asks,checks,cut,each:r.blocked?null:cost,order:r.blocked?null:cost*qty,
  title:{yes:'FORGE could make this in two grips.',change:`FORGE could make this with ${fix===1?'one change':count(fix)+' changes'}.`,hard:'FORGE could try this one. It’s hard.',blocked:'FORGE can’t reach all of this.'}[doubt],
  text:{yes:leans?'One to cut the top and tilt to the sides, one to finish the underside.':'One to cut the top, one to finish the underside.',change:`${checks.find(x=>x.ok==='change')?.title} The price below assumes ${fix===1?'that is':'all of them are'} fixed.`,hard:'A cutter can see every face, but only by tilting the part again and again.',blocked:`About ${pct(r.blocked)} of the surface is out of a straight tool’s sight. Those faces are red.`}[doubt],
  // The size that most likely matters. The file shows it and never says so.
  seat:widest?Number(widest.toFixed(2)):null,
  // For the picture: the block along the part's own left, back and up.
  block:[r.frame.right,r.frame.back,r.frame.up].map(d=>stock.stock[d.findIndex(v=>Math.abs(v)>.5)]),jaws:!m.flat}
}
