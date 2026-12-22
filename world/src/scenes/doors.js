import * as T from 'three';
import {shotOf} from '../engine/camera.js';
import {stage,pad,track,words,bulb,mint} from '../engine/forge.js';
import {machine,still} from '../engine/plant.js';
import {crowd,desk,graphite} from './doors-model.js';
import {doors,cost,round,money,by,stamp} from '../sim/doors.js';

// Where to start. Three businesses on one floor. What we would own is white with a mint
// line round it; what the customer owns is plain graphite. Software and cells each prove
// one thing the factory needs, and the two lines on the floor say which. Each has first
// customers and later ones, and the picture shows both. Facts are in sim/doors.js.
const ids=['software','cells','hall'],V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,ease=u=>smoothstep(u,0,1);
const P={software:V(-5.9,0,5.2),cells:V(5.9,0,5.2),hall:V(0,0,-9.9)},size={software:[10.6,7.4],cells:[10.6,7.4],hall:[15.8,9.8]};
const lines={
 all:['Three ways to start.','White and mint is ours. Grey belongs to the customer.'],
 prove:['The first two each prove one thing the factory needs.','Each line on the floor lights up when its proof is in.'],
 allLater:['Later, the customers are bigger and stricter.','One plan reaches many plants. Cells multiply. The hall becomes a campus.'],
 software:['Sell the thinking. They keep the machines.','Ours is one computer. The mills, the people and the work are theirs.'],
 softwareLater:['Later, one maker with many plants, all on one plan.','They pay for one standard, and a record of who approved it.'],
 cells:['Sell the machine. It works while their building is empty.','Ours is the cell. The building and the orders are theirs.'],
 cellsLater:['Later, medical and aircraft makers want several cells.','They keep the work in their own building and prove every part.'],
 hall:['Sell the part. Everything in between is ours.','The most to win, the most to pay for, and every mistake is ours.'],
 hallLater:['Later, one hall becomes a campus of them.','Aircraft and satellite makers want the same part, right every time, for twenty years.'],
 end:["We haven't chosen. That is the founding team's first job.",'What it costs to find out, by our own estimate. Press one to look closer.']
};
// Hands off: where to look, whose customers, which line, and for how long.
const tour=[['all',0,'all',9],['all',0,'prove',9],['software',0,'software',7],['software',1,'softwareLater',6.5],['cells',0,'cells',7],['cells',1,'cellsLater',6.5],['hall',0,'hall',7],['hall',1,'hallLater',6.5],['all',0,'end',99]];
export async function make(ctx){
 const S=stage(ctx,{grid:1,fade:40,fog:.009,sun:2.9,env:1.25,floor:0x1c2a33}),sc=S.scene,D=ctx.sound,small=ctx.small,low=innerHeight<720||innerWidth<innerHeight,keys=()=>({plan:!!ctx.store.keys?.plan,alone:!!ctx.store.keys?.alone});
 const st={view:'all',i:0,t:0,clock:0,later:0,k:0,said:'',glow:{plan:0,alone:0},pick:ctx.store.door||null};
 const site={};for(const k of ids){const g=site[k]=new T.Group();g.position.copy(P[k]);sc.add(g)}
 const parts={},one=k=>parts[k]??=machine(k),group=(...l)=>{const g=new T.Group();for(const [k,x,z,turn=0] of l)g.add(still(one(k),x,z,turn));return g},beam=(g,x,y,z,w,h,d,m=graphite)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
 const zone=(k,w,d,o)=>{const z=pad(w,d,{line:.09,r:.4,...o});site[k].add(z);return z};
 // A plan, or a part, on its way: an arc through the air with a light that runs along it.
 const arc=(a,b,h=1.5)=>new T.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).setY(Math.max(a.y,b.y)+h),b),lit=bulb(mint,1.5),dot=(g,r)=>{const o=new T.Mesh(new T.SphereGeometry(r,14,10),lit);g.add(o);return o};
 // 1. Their shop, and our desk in it. Later: four plants of theirs, one plan of ours.
 const shopG=group(['cnc',-2.5,-1.4],['cnc',2.5,-1.4],['person',-1.5,2,.7]),shop=crowd(shopG,1,{theirs:true}),shops=crowd(shopG,3,{theirs:true,coarse:.06}),table=desk(),wires=[];site.software.add(shop,shops,table);
 const plants=[[-2.75,-2],[2.75,-2],[-2.75,2],[2.75,2]],spots=plants.map(([x,z])=>{const p=zone('software',4.75,2.9,{fill:0});p.set(0xcfdde2,.5);p.position.set(x,0,z);const t=track(null,{curve:arc(V(0,1.75,.3),V(x*.9,1.5,z)),flat:false,width:.08,bright:1.15});site.software.add(t);wires.push(t);t.userData.dot=dot(site.software,.13);return p}),theirs=zone('software',...size.software,{fill:0}).set(0xcfdde2,.4),mine=zone('software',2.7,1.9,{fill:.34});
 // 2. Their building, and our cell in it. Later: four cells under the same roof.
 const home=new T.Group();site.cells.add(home);beam(home,0,.55,-3.6,10.6,1.1,.2);for(const x of [-5.2,5.2]){beam(home,x,.55,-.1,.2,1.1,7.1);for(const z of [-3.6,3.4])beam(home,x,.75,z,.42,1.5,.42)}
 const cell=new T.Group(),live=[-2.45,2.45].map((x,i)=>Object.assign(machine('cnc',x,-1.2),{lag:i*.45})),arm=machine('arm',0,2,.5);cell.add(...live.map(m=>m.root),arm.root);site.cells.add(cell);const more=crowd(cell,3,{coarse:.06});site.cells.add(more);const cellAt=[[-2.45,-1.7],[2.45,-1.7],[-2.45,1.75],[2.45,1.75]],cellZ=cellAt.map(([x,z])=>{const p=zone('cells',4.7,3.1,{fill:.2});p.position.set(x,0,z);return p}),cellOne=zone('cells',9.8,6.6,{fill:.14});
 // 3. All ours: metal in at one end, boxes out at the other. Later: six halls.
 const hallG=group(['stock',-5.1,-2.4],['cnc',0,-2.4],['cnc',5.1,-2.4],['inspect',-5.1,2.4],['assembly',0,2.4],['ship',5.1,2.4]),hall1=crowd(hallG,1),halls=crowd(hallG,5,{coarse:.08});site.hall.add(hall1,halls);const hallAt=[0,1,2,3,4,5].map(i=>[(i%3-1)*5.2,i<3?-2.2:2.2]),hallZ=hallAt.map(([x,z])=>{const p=zone('hall',4.9,3.5,{fill:.2});p.position.set(x,0,z);return p}),hallOne=zone('hall',...size.hall,{fill:.1});
 const line=[[-5.1,-2.4],[0,-2.4],[5.1,-2.4],[-5.1,2.4],[0,2.4],[5.1,2.4]],hops=line.slice(1).map(([x,z],i)=>arc(V(line[i][0],i<3?3.1:2.3,line[i][1]),V(x,i<2?3.1:2.3,z),1)),flow=new T.CurvePath();hops.forEach(c=>flow.add(c));const belt=track(null,{curve:flow,flat:false,width:.06,steps:240,bright:1.15}),box=dot(site.hall,.2);site.hall.add(belt);
 // What the first two prove runs along the floor to the third.
 const proof=[['plan','software','A plan','people trust',-6.9],['alone','cells','A night with','nobody there',1.7]].map(([key,from,a,b,x])=>{const z0=P[from].z-size[from][1]/2,z1=P.hall.z+size.hall[1]/2,t=track([V(x,.03,z0),V(x,.03,z1)],{width:.22,rest:0x5a6e78,bright:1.7});sc.add(t);const end=pad(1.2,1.2,{line:.13,r:.2,fill:.8});end.position.set(x,0,z1);sc.add(end);
  const w=[a,b].map((s,i)=>{const o=words(s,{h:1.18,color:'#ffffff',weight:650});o.position.set(x+.45+o.userData.wide/2,.03,z1+1+i*1.14);sc.add(o);return o});return {key,t,end,w}});
 // The words take a larger share of a narrow window, so there the picture steps back and aside.
 const tight=innerWidth>innerHeight&&innerWidth<1180,far=tight?1.13:1,side=tight?.13:.1,A=(k,d,a,fov,o)=>shotOf([P[k].x+a[0]+(d[0]-a[0])*far,a[1]+(d[1]-a[1])*far,P[k].z+a[2]+(d[2]-a[2])*far],[P[k].x+a[0],a[1],P[k].z+a[2]],fov,{up:.33,tall:.85,shift:[side,0],...o}),O='all';P[O]=V();
 const shots={all:A(O,[-5.7,39.5,33.5],[0,0,-2.3],32,{tall:.62,up:.29,shift:[side-.02,-.02]}),software:A('software',[10.7,9,13.2],[.1,.6,.2],36),cells:A('cells',[-10.3,8.8,13.2],[.2,.6,.1],36),hall:A('hall',[-6,14.3,20.4],[0,.4,0],36)};
 const say=k=>{if(st.said!==k){st.said=k;ctx.say(...lines[k])}},named=()=>st.view==='all'?st.end?'end':st.later?'allLater':st.i===1?'prove':'all':st.view+(st.later?'Later':'');
 const stand=(v,later=st.later,s=2.4)=>{const went=v!==st.view;st.view=v;st.later=later?1:0;st.t=0;if(went)ctx.eye.go(shots[v],s);const j=tour.findIndex(b=>b[0]===v&&b[1]===st.later);if(j>=0&&!(v==='all'&&st.i===1))st.i=j;say(named())};
 const beat=i=>{st.i=i;st.t=0;const [v,later,line]=tour[i];if(line==='end')st.end=1;if(v!==st.view)ctx.eye.go(shots[v],2.6);st.view=v;st.later=later;say(line);if(line==='end')st.finish=1};
 const choose=k=>{st.pick=ctx.store.door=k;st.end=1;st.i=tour.length-1;st.t=0;ctx.stamp(stamp(k));D.hit([[523,.5,.3],[784,.6,.2]],{gain:.12});stand('all',0);st.said='pick';ctx.say(`Your pick: ${by(k).name.toLowerCase()}. ${by(k).after}`,by(k).risk);ctx.done()};
 // Going inside is the main thing to do here, so it wears the main colour.
 const css=document.createElement('style');css.textContent='[data-scene=doors] #c-in{background:var(--accent);color:#04231d}[data-scene=doors] #c-in:hover{background:#7bf3dc}[data-scene=doors]:has(#c-in) #next{background:#ffffff1c;color:inherit}';document.head.append(css);
 return {scene:sc,shots,start:'all',limits:{x:.6,y:.22,zoom:.4},st,length:72,
  look:()=>({exposure:1.3,bloom:.07,aperture:.004,maxBlur:.005,vignette:.22}),
  hero:()=>st.view==='all'?V():P[st.view].clone().setY(1),
  back:{how:'All three use the same loop you just did: read, hold, cut, check, repeat. What changes is who owns the machines and who sees the result. Each has one test that says whether it works, set before we start.',
   hard:"Software is cheap to start but blind if results don't come back. Cells see every cut but every building is different. A factory teaches the most, costs the most and has to be kept full.",
   worth:'They can lead to each other. A trusted plan earns a place for a cell, a cell that runs all night can fill a factory, and a factory that works can be copied. All figures here are our own estimates.'},
  controls:[{id:'in',type:'button',label:'Go inside',run:()=>ctx.go(st.view),when:()=>st.view!=='all'},{id:'who',type:'button',label:'Later customers',text:()=>innerWidth>innerHeight&&innerHeight<560&&st.view!=='all'?(st.later?'First':'Later'):st.later?'First customers':'Later customers',run(){st.end=0;stand(st.view,!st.later)}},{id:'pick',type:'button',label:"I'd start here",run:()=>choose(st.view),when:()=>st.view!=='all'&&st.pick!==st.view}],
  views:{list:[['all','All three'],['software','Software'],['cells','Cells'],['hall','Factory']],get:()=>st.view,set:v=>{if(v==='all'&&st.view==='all')return;stand(v,st.view==='all'?st.later:0,2)}},
  rows(){
   if(st.view==='all'){const k=keys(),n=+k.plan+ +k.alone;const r=[...ids.map(d=>[by(d).name,st.end?`${money(round(cost(d)))} to find out`:by(d)[st.later?'last':'first'][0]]),['The factory needs',n===2?'Both shown in this walk':n?'One more proof':'Two proofs, none yet',n===2?'good':'']];return small&&!n?r.slice(0,3):r}
   const d=by(st.view);const up=s=>s[0].toUpperCase()+s.slice(1);const r=st.later?[['Pays later',d.last[0]],['They want',up(d.last[1])],['Hard part',d.hard[0]],['Money needed first',small?d.upfront.split('.')[0]:d.upfront]]:[['Pays first',d.first[0]],['Why them',up(d.first[1])],['Finding out costs','About '+money(round(cost(d.id)))],['Works if',d.proof]];if(small)r.splice(1,1);return r},
  pins(){
   if(st.view==='all')return ids.map(k=>({at:k==='software'?table.position.clone().add(P[k]).setY(2.1*table.scale.x):P[k].clone().add(k==='hall'?low?V(0,2,2.4):V(0,lerp(3.2,1.3,st.k),-2.6):V(0,lerp(2.4,1.4,st.k),2)),text:by(k).name+(st.pick===k?', your pick':''),kind:st.pick===k?'good':'',up:k==='cells'?20:k==='software'&&st.later?44:26}));
   const p=P[st.view];if(st.k>.05&&st.k<.95)return [];
   if(st.view==='software')return [{at:table.position.clone().add(p).setY(st.later?1.75:2.35),text:st.later?'Our plan':'Ours',kind:'good',up:st.later?62:24},{at:st.later?V(p.x+2.75,1.5,p.z-2.2):V(p.x-2.5,2.9,p.z-1.4),text:st.later?'Their plants':'Theirs',up:24}];
   if(st.view==='cells')return [{at:st.later?V(p.x+2.45,1.5,p.z+1.3):V(p.x+2.45,2.9,p.z-1.2),text:st.later?'Our cells':'Our cell',kind:'good',up:24},{at:V(p.x-5.2,1.5,p.z+3.4),text:'Their building',up:24}];
   return st.later?[{at:V(p.x-5.2,1.2,p.z-2.8),text:'First hall',kind:'good',up:24}]:[{at:V(p.x-5.1,3,p.z-2.6),text:'Metal in',up:24},{at:V(p.x+5.1,1.9,p.z+2.6),text:'Boxes out',up:30}]},
  enter({from}={}){
   const k=keys(),seen=ctx.store.shown??={},fresh=['plan','alone'].filter(q=>k[q]&&!seen[q]);for(const q of ['plan','alone'])st.glow[q]=k[q]&&!fresh.includes(q)?1:0;
   if(fresh.length){for(const q of fresh)seen[q]=1;st.fresh=fresh;st.t=0;st.i=1;ctx.eye.cut(shots.all);const n=+k.plan+ +k.alone,what=fresh.includes('alone')?'a night with nobody there':'a plan people trust';st.said='fresh';ctx.say(`Proof ${n} of 2: ${what}.`,'Supposed, not done yet. In real life it takes '+(fresh.includes('alone')?'30 nights.':'100 plans and a machinist.'));return}
   st.view=ids.includes(from)?from:'all';st.i=Math.max(0,tour.findIndex(b=>b[0]===st.view));ctx.eye.cut(shots[st.view]);say(named())},
  dispose(){css.remove()},
  press(p){const g=p.ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),V());if(!g)return;const k=ids.find(d=>Math.abs(g.x-P[d].x)<size[d][0]/2+1&&Math.abs(g.z-P[d].z)<size[d][1]/2+1);if(k&&k!==st.view){st.end=0;stand(k,st.later,2)}},
  hover(p){const g=p.ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),V());return g&&ids.some(d=>d!==st.view&&Math.abs(g.x-P[d].x)<size[d][0]/2&&Math.abs(g.z-P[d].z)<size[d][1]/2)?'pointer':''},
  update(dt){
   st.clock+=dt;st.t+=dt;const t=st.clock,own=keys();
   if(st.t>tour[st.i][3]&&ctx.idle()>13&&st.i<tour.length-1)beat(st.i+1);if(st.finish&&st.t>2){st.finish=0;ctx.done()}
   // First and later: the same ground, seen from further back.
   st.k=ctx.still?st.later:clamp(st.k+(st.later?dt:-dt)/1.5,0,1);const k=ease(st.k),come=ease(clamp(st.k*2-1,0,1)),part=i=>ease(clamp(st.k*2.2-.9-i*.08,0,1));
   shop.place(0,lerp(0,plants[0][0],k),lerp(0,plants[0][1]+.25,k),lerp(1,.47,k));for(let i=1;i<4;i++)shops.place(i-1,plants[i][0],plants[i][1]+.25,.47*part(i));shops.visible=more.visible=halls.visible=st.k>.3;
   table.position.set(lerp(1.7,0,k),0,lerp(2.2,.3,k));table.scale.setScalar(lerp(1.15,.78,k));table.rotation.y=lerp(.5,.35,k);mine.position.set(table.position.x,0,table.position.z);mine.scale.setScalar(lerp(1.05,.66,k));spots.forEach((p,i)=>{const w=wires[i],u=(t*.32+i*.25)%1;p.visible=w.visible=come>.01;w.done(come);w.userData.dot.visible=come>=1;w.at(u,w.userData.dot.position)});theirs.set(0xcfdde2,.4*(1-k));
   cell.scale.setScalar(lerp(1,.47,k));cell.position.set(cellAt[0][0]*k,0,lerp(0,cellAt[0][1],k));for(let i=0;i<3;i++)more.place(i,...cellAt[i+1],.47*part(i+1));cellOne.visible=k<.98;cellOne.set(mint,1-k);cellZ.forEach(p=>{p.visible=come>.01;p.set(mint,come)});
   hall1.place(0,hallAt[0][0]*k,hallAt[0][1]*k,lerp(1,.3,k));for(let i=1;i<6;i++)halls.place(i-1,...hallAt[i],.3*part(i));hallOne.set(mint,lerp(1,.35,k));{const u=(t*.075)%1,far=1-smoothstep(st.k,0,.25);belt.visible=box.visible=far>.5;belt.done(u);belt.at(u,box.position)}hallZ.forEach(p=>{p.visible=come>.01;p.set(mint,come)});
   for(const m of live)m.update(t,{phase:(t*.05+m.lag)%1,mode:'running'});arm.update?.(t,{phase:(t*.08)%1});table.draw(t);
   st.far=clamp((st.far??1)+(st.view==='all'?dt:-dt)/.9,0,1);
   // The proofs. A line fills once its room has been passed.
   for(const p of proof){const has=own[p.key],was=st.glow[p.key],u=st.glow[p.key]=has?Math.min(1,was+(ctx.still?1:dt/2.4)):0;if(u>=1&&was<1){D.hit([[523,1.2,.3],[784,1.4,.24]],{gain:.14});if(own.plan&&own.alone)st.both=1}
    p.t.done(u);p.end.set(mint,smoothstep(u,.9,1));const near=st.said==='prove'||st.said==='fresh'?1:.62;for(const w of p.w){w.material.opacity=st.far;w.visible=st.far>.02;w.material.color.setRGB(...(u>.5?[.25,1.05,.88]:[.72*near,.84*near,.9*near]))}}
   S.tick()}
 }
}
