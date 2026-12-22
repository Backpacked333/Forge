// What one cell is made of, sorted by who could make it. Every row is our own
// estimate for a cell with three small five-axis mills; treat each as plus or
// minus a quarter. Cost is what a builder pays. Screws and nuts are left out of
// the piece count.
//  A: this cell could cut it today. B: we could make it, with a foundry, a big
//  mill, a sheet shop and a grinder beside it. C: bought, whoever builds the cell.
// [key, name, who, kg, pieces, cost in $1,000]
export const rows=[
 ['cast','Beds, columns and saddles','B',11700,21,90],['skin','Doors, covers and trays','B',1950,360,57],['table','Tables and tilting bodies','B',690,12,21],
 ['bracket','Brackets, mounts and housings','A',900,780,42],['rail','Guide rails and ball screws','C',570,72,48],['bearing','Bearings, seals and belts','C',135,450,21],
 ['spindle','Spindle housings and shafts','B',135,18,12],['motor','Motors','C',600,36,54],['control','Controls, drives and cables','C',570,540,102],
 ['sensor','Scales, probes and sensors','C',30,90,39],['fluid','Pumps, valves and hoses','C',660,270,36],['glass','Window glass and lamps','C',60,12,3],
 ['arm','Robot arm castings','B',150,14,10],['drive','Robot motors, gears and control','C',230,120,45],['beam','Rail beams and frame','B',1900,20,16],
 ['plate','Carriage plates and nests','A',180,40,8],['track','Robot rail guides and rack','C',320,30,22],['jaw','Vises, jaws and rest pads','A',260,90,24],
 ['finger','Gripper body and fingers','A',14,24,6],['valve','Gripper cylinders and valves','C',6,14,4],['granite','Gauge base and frame','B',420,8,8],
 ['holder','Gauge brackets and nest','A',25,24,5],['camera','Gauge camera and scales','C',15,20,28],['fence','Fence, gate and racks','B',850,90,14],
 ['clip','Fence and rack brackets','A',40,80,4],['safety','Safety switches and computer','C',45,40,20],['air','Air compressor and tank','C',480,30,18],['cutter','Cutters and holders','C',60,90,24]
].map(([key,name,who,kg,pieces,cost])=>({key,name,who,kg,pieces,cost}));
const sum=(who,k)=>rows.reduce((a,r)=>a+(who.includes(r.who)?r[k]:0),0);
export const whole={kg:sum('ABC','kg'),pieces:sum('ABC','pieces'),cost:sum('ABC','cost')};
export const share=(who,k)=>sum(who,k)/whole[k];
export const crate={kg:sum('C','kg'),pieces:sum('C','pieces'),cost:sum('C','cost')};
export const byKey=Object.fromEntries(rows.map(r=>[r.key,r]));
// Why, in about five words. Said when someone pulls out a piece they doubt.
export const why={
 cast:'Cast first, then milled flat',skin:'Cut, bent and welded sheet',table:'Cast, then turned and ground',bracket:'Cut from plate in minutes',
 rail:'Ground straighter than we can',bearing:'Rounder than a mill can cut',spindle:'Turned, then ground round',motor:'Copper, magnets and thin steel',
 control:'Chips come from chip plants',sensor:'Finer than it can measure',fluid:'Seals and coils, not blocks',glass:'Glass is poured, not cut',
 arm:'Cast, then bored in line',drive:'Gears too fine to cut',beam:'Welded, then milled flat',plate:'Flat plate and some holes',track:'Ground and hardened by specialists',
 jaw:'It cuts these every day',finger:'Small, simple, cut in minutes',valve:'Tiny seals and springs',granite:'Sawn stone, rubbed flat',holder:'Small brackets, easily cut',
 camera:'Glass and chips again',fence:'Bent sheet and welded tube',clip:'Cut from offcuts',safety:'Certified parts, always bought',air:'Bought whole, with its papers',cutter:'Harder than anything it cuts',screw:'Cheaper by the thousand'};
// One piece of each kind, by name.
export const one={cast:'A casting',skin:'A cover',table:'The tilting table',bracket:'A bracket',rail:'A guide rail',bearing:'A bearing',spindle:'A spindle housing',motor:'A motor',control:'The controls',sensor:'A sensor',fluid:'A pump or a hose',glass:'Window glass',arm:'A robot casting',drive:'A robot drive',beam:'The rail beam',plate:'A carriage plate',track:'The robot track',jaw:'A vise jaw',finger:'A gripper finger',valve:'A gripper valve',granite:'The gauge base',holder:'A gauge bracket',camera:'The gauge camera',fence:'A guard or a rack',clip:'A small bracket',safety:'A safety switch',air:'The air tank',cutter:'A cutter',screw:'A screw'};
// Time. The pieces a cell can cut itself, on its own three mills, against the crate.
export const each=40,busy=.86,mills=3;                       // minutes a piece (estimate), share of the day a mill cuts
export const cutDays=sum('A','pieces')*each/60/mills/busy/24;
export const crateWeeks=26;                                  // planning assumption: no published figure we would cite
// One doubling takes as long as the slower of the two: cutting a copy, or its crate.
export const cutWeeks=cutDays/7,most=8;
export const step=({crate=crateWeeks,cut=cutWeeks}={})=>Math.max(crate,cut);
export const full=o=>Math.log2(most)*step(o);                // weeks until one hall holds eight cells
// Cells running after some weeks, when every cell sends for one crate at a time.
export const cellsAt=(week,o)=>Math.min(most,2**Math.floor(week/step(o)+1e-9));
// Cell i of the hall at some week: how much of it is cut, how near its crate is, how much
// of the crate is unpacked, and for how many weeks it has run. Cell 0 is the first. Everything the picture shows comes from here.
export const roundOf=i=>i?Math.floor(Math.log2(i)):-1;
export function cellAt(i,week,o={}){
 if(!i)return {cut:1,near:1,unpacked:1,runs:true,born:true,ran:99};
 const s=step(o),c=o.cut??cutWeeks,u=week-roundOf(i)*s,lag=Math.min(2.6,s*.12),in01=x=>Math.min(1,Math.max(0,x));
 return {born:u>1e-9,cut:in01(u/c),near:in01((u-s+2.2*lag)/lag),unpacked:in01((u-s+lag)/lag),runs:u>=s-1e-9,ran:Math.max(0,u-s)}
}
// Money is a second brake: years to double if each cell can spare this much a year
// (assumption). Making a part still uses metal and mill hours, so only part of its cost is saved.
export const spare=400;
export const doubling=({A=true,B=true}={})=>Math.LN2*whole.cost*(1-(A?.25*share('A','cost'):0)-(B?.4*share('B','cost'):0))/spare;

// More halls, each full with eight cells. Every doubling waits for its crates, and it also has to
// be paid for. Years until that many halls stand, once at the pace of each. Cells keep copying
// in every hall at the same time, which is the kindest case.
export const hallsIn=(halls,o)=>{const n=Math.log2(most*halls);return {cells:most*halls,crates:n*step(o)/52,money:n*doubling()}};
// Where the picture puts them: the hall, a thing near it that might stand still for want of a part,
// and what that is. Places are [latitude, longitude], spread out so that each can be seen. All of
// them are examples. The first hall is where the lines start.
export const sites=[[[48,9]],[[41,-88],[37,-65],'Wind farm'],[[21,77],[13,99],'Water pump'],[[11,5],[14,-19],'Port'],[[35,109],[33,132],'Shipyard'],[[-12,-55],[-28,-62],'Farm'],[[-26,25],[-8,41],'Railway'],[[-24,121],[-5,138],'Mine']];

// How a piece leaves. e runs from 0 (built) to 1 (all apart). A piece waits for its
// turn, moves along its own way out, goes a hair too far and settles.
export const span=.3,over=.9;
export const settle=x=>{const u=Math.min(1,Math.max(0,x))-1;return 1+(over+1)*u*u*u+over*u*u};
export const gone=(e,order)=>settle((e*(1+span)-order)/span);
// The same sum for the graphics card.
export const goneGLSL=`float settle(float x){float u=clamp(x,0.,1.)-1.;return 1.+${(over+1).toFixed(3)}*u*u*u+${over.toFixed(3)}*u*u;}float gone(float e,float o){return settle((e*${(1+span).toFixed(3)}-o)/${span.toFixed(3)});}`;
// Into the crate: big things first, each set down where the pile is lowest, turned
// if that helps it fit. boxes are [w,h,d] full sizes, floor is [length,depth].
// Returns the middle of each box, crate corner at 0,0, and how high the pile got.
export function pack(boxes,[L,D],{cell=.05,tries=26,seed=7}={}){
 const nx=Math.round(L/cell),nz=Math.round(D/cell),top=new Float32Array(nx*nz),at=boxes.map(()=>null);let s=seed,high=0;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const order=boxes.map((b,i)=>i).sort((a,b)=>boxes[b][0]*boxes[b][1]*boxes[b][2]-boxes[a][0]*boxes[a][1]*boxes[a][2]);
 for(const i of order){const [w,h,d]=boxes[i],cx=Math.min(nx,Math.max(1,Math.ceil(w/cell))),cz=Math.min(nz,Math.max(1,Math.ceil(d/cell)));let best=1e9,bx=0,bz=0;
  for(let t=0;t<tries;t++){const x=Math.floor(rnd()*(nx-cx+1)),z=Math.floor(rnd()*(nz-cz+1));let y=0;for(let a=x;a<x+cx;a++)for(let b=z;b<z+cz;b++)y=Math.max(y,top[a*nz+b]);if(y<best){best=y;bx=x;bz=z}}
  for(let a=bx;a<bx+cx;a++)for(let b=bz;b<bz+cz;b++)top[a*nz+b]=best+h;high=Math.max(high,best+h);
  const wide=Math.max(w,cx*cell),deep=Math.max(d,cz*cell);at[i]=[Math.min(L-w/2,bx*cell+wide/2),best+h/2,Math.min(D-d/2,bz*cell+deep/2)]}
 return {at,high}
}
