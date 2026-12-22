import {part,ready} from './facts.js';
import {spent,stretches,where} from './weeks.js';
// Make it near: who gets a part to a stopped machine first, and why.
// Lengths in km, times in hours, places as [latitude, longitude].
const R=6371.0088,rad=Math.PI/180;
export const apart=(a,b)=>{const p=(b[0]-a[0])*rad,l=(b[1]-a[1])*rad,h=Math.sin(p/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(l/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))};

// One part of a design that was approved before: four hours for a free machine, one to
// set up, one and a half to cut it slowly, one and a half to check and pack. An assumption.
export const job={queue:4,setup:1,cut:1.5,check:1.5},make=job.queue+job.setup+job.cut+job.check;
// Where that work stands after h hours, when all of it takes `all`.
export const stage=(h,all=make)=>{const x=h/all*make;return x<job.queue-1e-9?'queue':x<make-job.check-1e-9?'cut':x<make-1e-9?'check':'done'};
// The ordinary shop's wait is the one from every other page, in calendar hours. For most of
// it nobody touches the order: `parts` says when somebody does, and `now` what it waits for.
export const wait=ready.slow,still=spent(wait).off,parts=stretches(),now=h=>{const w=where(h);return {key:w.step?.key,waits:w.waits,done:w.done}};
// Door to door by air: 36 h to collect and send, 36 h for customs and delivery, the
// flight at 850 km/h with a tenth more for the way round, 12 h if it changes planes.
export const fly=d=>72+d*1.1/850+(d>2000?12:0);
export const road=d=>d*1.3/65;
export const byRoad=800,move=d=>d<=byRoad?road(d):fly(d);
// Light in glass covers 200,000 km a second, and cables wander by half as much again.
export const fileMs=d=>d*1.5/200;
export const seaDays=km=>19+km/27.2/24;

// The ordinary shop stands in Shanghai. For a place on the far side of the Earth from
// there it stands in Stuttgart instead, so both ends of the flight can be seen.
export const maker=[31.2,121.5],maker2=[48.8,9.2],from=pin=>apart(maker,pin)>13500?maker2:maker;
// The first hundred places of a greedy cover over 18,840 cities of 20,000 people or
// more (GeoNames): each new place is the one that brings the most people within 400 km.
// It ignores borders and seas. It is arithmetic, not a plan, and none of them exists.
export const places=[[30.9,117.8],[37.5,116.3],[51.9,4.5],[36.7,137.2],[29.4,75.7],[24.8,113.6],[21,75.6],[24.4,88.6],[40.1,124.4],[20.6,-100.4],[-23.2,-46.9],[40.7,-74],[39.8,30.5],[15.8,78],[7.6,6.2],[51.1,17],[31.3,32.3],[-6.9,107.5],[35.5,129.3],[35.4,-119],[29.6,106.6],[45.5,9.2],[53.4,-3],[35.5,44.4],[42.3,-83],[14.6,121.1],[25.4,81.8],[38.3,-0.5],[45.8,126.7],[32,112.1],[3.1,101.6],[6.3,-75.6],[48.5,35],[-27.8,29.9],[26.1,119.3],[9.9,78.1],[-34.6,-58.4],[27.7,68.9],[44.8,20.5],[37,35.3],[33.9,-5.5],[10.2,-68],[34,71.6],[32.7,-97.1],[8.5,124.6],[25.8,-80.2],[6.7,-1.6],[59.4,24.8],[40.9,14.3],[19.7,96.1],[-9.1,-78.6],[-19.9,-43.9],[-4.3,15.3],[18.5,-69.9],[36.4,6.6],[13.8,100.5],[13.7,-89.1],[47.2,27.6],[22.8,108.3],[-10.9,-37.1],[19.2,82.5],[10.9,106.8],[40.7,46.4],[-33.5,-70.6],[-7.7,114],[11.9,-15.6],[43.6,1.4],[-29.2,-51.2],[29.1,48.1],[25.1,55.3],[25.8,-100.3],[38.5,106.3],[35.2,-80.8],[10.3,9.8],[47.6,-122.3],[41.3,69.2],[55.7,12.6],[54.7,25.3],[23,72.6],[21.4,39.8],[25,102.7],[38.6,-90.2],[-0.2,-78.5],[33.4,-111.8],[40.6,22.9],[-18.9,-48.3],[-3.4,36.7],[45.6,-73.7],[-25.5,-54.6],[14.8,43],[3.9,11.5],[14.4,33.5],[-1.9,30.1],[43.1,141.3],[-32.9,151.8],[24.7,46.7],[43.4,83.2],[41.7,-4.7],[9,38.7],[38,58.4]];
// The town each of them is nearest to, for a name to put on it.
export const towns='Wuhu,Dezhou,Rotterdam,Toyama,Hisar,Shaoguan,Jalgaon,Rajshahi,Dandong,Queretaro,São Paulo,New York,Eskisehir,Kurnool,Okene,Wroclaw,Port Said,Bandung,Ulsan,Bakersfield,Chongqing,Milan,Liverpool,Kirkuk,Detroit,Manila,Allahabad,Alicante,Harbin,Xiangyang,Kuala Lumpur,Medellin,Dnipro,Newcastle,Fuzhou,Madurai,Buenos Aires,Sukkur,Belgrade,Adana,Meknes,Valencia,Peshawar,Dallas,Cagayan de Oro,Miami,Kumasi,Tallinn,Naples,Naypyidaw,Chimbote,Belo Horizonte,Kinshasa,Santo Domingo,Constantine,Bangkok,San Salvador,Iasi,Nanning,Aracaju,Nabarangpur,Bien Hoa,Ganja,Santiago,Situbondo,Bissau,Toulouse,Caxias do Sul,Kuwait City,Dubai,Monterrey,Yinchuan,Charlotte,Bauchi,Seattle,Tashkent,Copenhagen,Vilnius,Ahmedabad,Mecca,Kunming,St. Louis,Quito,Phoenix,Thessaloniki,Uberlandia,Arusha,Montreal,Foz do Iguacu,Hodeidah,Yaounde,Wad Madani,Kigali,Sapporo,Newcastle,Riyadh,Xinyuan,Valladolid,Addis Ababa,Ashgabat'.split(',');
// The share of those city people, in percent, within reach (km) of the first n places.
// By road that is about eight hours, so call it a day's drive.
export const reach=400,share=[3.6,6.7,9.6,12.4,15.2,18,20.3,22.6,24.7,26.7,28.6,30.3,31.9,33.5,35,36.3,37.7,39,40.2,41.5,42.6,43.7,44.8,45.8,46.9,47.9,48.9,49.9,50.8,51.8,52.7,53.6,54.5,55.4,56.3,57.1,58,58.8,59.6,60.3,61,61.7,62.4,63,63.6,64.2,64.7,65.2,65.7,66.2,66.7,67.1,67.6,68,68.4,68.9,69.3,69.8,70.2,70.6,71,71.5,71.9,72.3,72.7,73.1,73.5,73.9,74.2,74.6,75,75.4,75.8,76.1,76.5,76.8,77.2,77.5,77.8,78.2,78.5,78.8,79.1,79.4,79.7,79.9,80.2,80.5,80.7,81,81.2,81.5,81.7,82,82.2,82.4,82.7,82.9,83.1,83.3];
export function cover(cities,km,n,can=()=>true){
 // cities: [[lat,lon,people]]. Returns the places chosen and the share reached after each.
 const v=cities.map(([a,o])=>[Math.cos(a*rad)*Math.cos(o*rad),Math.cos(a*rad)*Math.sin(o*rad),Math.sin(a*rad)]),near=Math.cos(km/6371),all=cities.reduce((s,c)=>s+c[2],0),done=new Uint8Array(cities.length),may=cities.map((c,i)=>i).filter(i=>can(cities[i],i));
 const reach=may.map(i=>{const r=[];for(let j=0;j<v.length;j++)if(v[i][0]*v[j][0]+v[i][1]*v[j][1]+v[i][2]*v[j][2]>=near)r.push(j);return r}),chosen=[],share=[];let got=0;
 while(chosen.length<n){let best=-1,most=0;for(let k=0;k<may.length;k++){let g=0;for(const j of reach[k])if(!done[j])g+=cities[j][2];if(g>most){most=g;best=k}}if(best<0)break;for(const j of reach[best])done[j]=1;got+=most;chosen.push(cities[may[best]]);share.push(got/all)}
 return {chosen,share}
}
export const nearest=(pin,n=places.length,list=places)=>{let best=0,km=1e9;for(let i=0;i<Math.min(n,list.length);i++){const d=apart(list[i],pin);if(d<km){km=d;best=i}}return {i:best,at:list[best],km}};

// The South Pole sees no plane from the middle of February to the start of November.
export const shut={lat:-62,from:46,to:305};
export const planes=(pin,day=172)=>pin[0]>shut.lat||day<shut.from||day>=shut.to;

export const sea={SHA:[31.2,122.5],HKG:[22.2,114.3],SCS:[10,110],SIN:[1.2,104],MAL:[5.8,95],CEY:[5.6,80.5],ADE:[12.5,44.5],GUA:[14.5,53],SUZ:[29.9,32.6],PSD:[31.4,32.4],SIC:[37,11],GIB:[35.95,-5.6],FIN:[43.6,-9.8],USH:[48.8,-5.8],RTM:[52,3.8],TYO:[34.9,140],NPA:[47,-170],NP2:[47,170],LAX:[33.7,-118.3],SEA:[48.4,-125],HON:[21,-158],PAN:[7.3,-79.6],COL:[9.5,-79.9],MON:[18.3,-67.8],FLS:[24.4,-80.5],HOU:[28.9,-94.6],NYC:[40.3,-73.6],GRB:[42,-50],CPT:[-34.9,18],DUR:[-30.5,31.5],MZC:[-12,46],CGS:[-35.5,22],DKR:[14.7,-18],LOS:[5.8,3.2],REC:[-7,-34.2],SSZ:[-24.5,-46],RIO:[-24,-41],BUE:[-36,-55],HRN:[-56.8,-67],VAP:[-33,-72],CLL:[-12,-77.6],PER:[-32,115],LEE:[-35,115],MEL:[-39.2,146],SYD:[-34,151.6],BNE:[-26.8,153.8],TOR:[-10.5,142],NCL:[-20,165],AKL:[-36.4,175],FIJ:[-17,178],SUN:[-6.2,104.8],LOM:[-9,115.8],BOM:[18.7,72.2],MUS:[24.5,60],ORM:[26.3,56.6],DXB:[25.6,54.8],MOM:[-4.2,40.2],GOA:[55,-15],SKA:[58,10.6],GUM:[13,145],KOR:[34.2,129.2],TSU:[41.35,140.4],AND:[-12.5,105],PNG:[0,150]};
const links='SHA HKG;SHA TYO;HKG SCS;SCS SIN;SIN MAL;MAL CEY;CEY GUA;GUA ADE;ADE SUZ;SUZ PSD;PSD SIC;SIC GIB;GIB FIN;FIN USH;USH RTM;TYO NP2;NP2 NPA;NPA SEA;NPA LAX;TYO HON;HON LAX;HON PAN;SEA LAX;LAX PAN;PAN COL;COL MON;COL FLS;FLS HOU;COL HOU;FLS NYC;MON NYC;MON USH;MON GIB;NYC GRB;GRB USH;GRB GIB;FLS GRB;USH GOA;RTM SKA;GIB DKR;DKR LOS;DKR REC;LOS CPT;DKR CPT;REC RIO;RIO SSZ;SSZ BUE;BUE HRN;HRN VAP;VAP CLL;CLL PAN;RIO CPT;SSZ CPT;REC MON;REC GRB;CPT CGS;CGS DUR;DUR MZC;MZC MOM;MOM GUA;DUR SUN;CGS LEE;LEE PER;PER SUN;PER LOM;SUN SIN;LOM SCS;LEE MEL;MEL SYD;SYD BNE;BNE NCL;SYD AKL;MEL AKL;AKL FIJ;FIJ HON;BNE TOR;TOR LOM;BNE PNG;PNG GUM;GUM TYO;GUM SHA;AKL PAN;AKL HRN;CEY BOM;BOM MUS;MUS ORM;ORM DXB;MUS GUA;GUA BOM;VAP AKL;NCL FIJ;FIJ PAN;SUN CEY;MOM CEY;SUN DUR;SHA KOR;KOR TSU;TSU NP2'.split(';').map(s=>s.split(' ')),ways={};for(const k in sea)ways[k]=[];for(const [a,b] of links){const d=apart(sea[a],sea[b]);ways[a].push([b,d]);ways[b].push([a,d])}
export function sail(from,to,shutOff=[]){const D={},P={},Q=new Set(Object.keys(sea).filter(k=>!shutOff.includes(k)));for(const k of Q)D[k]=1e9;D[from]=0;while(Q.size){let u;for(const k of Q)if(u===undefined||D[k]<D[u])u=k;Q.delete(u);if(u===to)break;for(const [v,d] of ways[u])if(Q.has(v)&&D[u]+d<D[v]){D[v]=D[u]+d;P[v]=u}}const way=[to];while(way[0]!==from){if(!P[way[0]])return {km:1e9,way};way.unshift(P[way[0]])}return {km:D[to],way}}
// Harbours a ship can make for, and the pace it makes: 14.7 knots.
export const ports={azores:[37.7,-25.7],suva:[-18.1,178.4],mauritius:[-20.2,57.5],guam:[13.4,144.7],tahiti:[-17.5,-149.6],stanley:[-51.7,-57.9],iceland:[64.1,-21.9],colombo:[6.9,79.8],...Object.fromEntries('SHA HKG SIN PSD RTM TYO LAX SEA HON PAN COL HOU NYC CPT DUR DKR LOS REC SSZ BUE VAP CLL PER MEL SYD BNE AKL BOM DXB'.split(' ').map(k=>[k,sea[k]]))},pace=27.2;
export const port=pin=>{const list=Object.values(ports);return nearest(pin,list.length,list)};

// The race. n places are open. kind is 'ship' at sea; day is the day of the year. A fresh
// design has no recipe yet, so ours takes as long as it does on every other page.
export function race(pin,n=1,{kind='',day=172,from=maker,here=false,fresh=false}={}){
 const ship=kind==='ship',at=ship?port(pin):null,end=ship?at.at:pin,open=planes(pin,day),far=apart(from,pin);
 const old={wait,leg:ship?Math.max(fly(apart(from,end)),at.km/pace-wait):open?fly(far):Infinity,km:far};old.total=old.wait+old.leg;
 if(here)return {old,file:{km:0,at:pin,i:-1,make,leg:0,by:'here',total:make,ms:fileMs(far),end}};
 const near=nearest(end,n),work=fresh?ready.fast:make,leg=open?move(near.km):Infinity,by=near.km<=byRoad?'road':'air',total=ship?Math.max(work+leg,at.km/pace):work+leg;
 return {old,file:{...near,make:work,leg,by,total,ms:fileMs(far),end,sail:ship?at.km/pace:0}}
}
// What part of the ordinary wait is making, not moving.
export const making=km=>wait/(wait+fly(km));
export const sayTime=h=>h===Infinity?'not before November':h<1.5?'1 hour':h<36?`${Math.round(h)} hours`:`${Math.round(h/24)} days`;
// Goes at one design before a season of 90 days is over, five days to try each one.
export const tries=(days,season=90,test=5)=>Math.floor(season/(days+test));
// The proof that travels back: one hole, measured in the shop that cut it. An example.
export const proof={want:part.seat,aim:part.aim,got:42.011};
