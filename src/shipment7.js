import * as T from 'three';
import {box,cyl,combine,group,mesh,canvas,M,B,V} from './parts.js';
const PI=Math.PI,H=PI/2,{smootherstep:ease,lerp,clamp}=T.MathUtils;
export function createShipment7(parent){
 const root=group(),room=group(),tray=group(),lid=group(),drives=group();
 root.add(room,tray);parent.add(root);tray.add(lid,drives);
 const black=M(0x11181e,.29,.36),rubber=M(0x090e12,.05,.63),shell=M(0x242e35,.26,.35),
    navy=M(0x253649,.67,.33),dark=M(0x384954,.69,.38),alloy=M(0xc3cbd2,.87,.245),
    steel=M(0x72818c,.8,.29),alum=M(0x929fa9,.62,.33),white=M(0xb1bec7,.45,.28),
    gold=M(0xc79561,.75,.28),aqua=M(0x00cbaa,.33,.3),
    mint=B(new T.Color(.021,2.55,1.83)),lamp=B(new T.Color(2.36,2.63,2.88)),amber=B(0xf4953b);
 // Physical case. A polyurethane insert carries six individual counterbores.
 const puck=group();drives.add(puck);
 const shape=new T.Shape();shape.moveTo(-1.563,-1.033);shape.lineTo(1.563,-1.033);shape.lineTo(1.563,1.033);shape.lineTo(-1.563,1.033);shape.closePath();
 const foam=M(0x151c21,.04,.91);
 for(let i=-1;i<=1;i++)for(let j of [-1,1]){
   const x=i*1.024,z=j*.513;
   let h=new T.Path();h.absarc(x,-z,.454,0,PI*2,true);shape.holes.push(h);
   cyl(tray,rubber,x,.132,z,.461,.063,48);
   for(let [m,y,r,l] of [
     [dark,.201,.402,.052],[alum,.327,.426,.199],[steel,.424,.43,.046],
     [black,.454,.423,.025],[alloy,.486,.432,.052],[alum,.523,.35,.03],
     [dark,.54,.269,.028],[black,.558,.23,.035],[gold,.577,.192,.014],
     [alloy,.595,.177,.033],[rubber,.615,.098,.016],[steel,.627,.086,.055],
     [alloy,.659,.08,.023],[black,.671,.032,.006]
   ])cyl(puck,m,x,y,z,r,l,48);
   for(let b=0;b<9;b++){
     let a=PI*2*b/9+.13,u=x+Math.sin(a)*.381,v=z+Math.cos(a)*.381;
     cyl(puck,black,u,.511,v,.032,.009,14);cyl(puck,steel,u,.52,v,.025,.013,14);cyl(puck,black,u,.528,v,.012,.007,6);
     if(!(b%3))cyl(puck,gold,x+Math.sin(a)*.309,.543,z+Math.cos(a)*.309,.016,.013,8)
   }
 }
 mesh(tray,new T.ExtrudeGeometry(shape,{depth:.316,bevelSegments:2,bevelThickness:.012,bevelSize:.012,curveSegments:32}),foam,0,.107,0).rotation.x=-H;
 box(tray,black,0,.056,0,3.365,.112,2.322,.042);
 box(lid,shell,0,.12,1.171,3.414,.259,2.342,.08);
 box(lid,rubber,0,.003,1.171,3.15,.032,2.092,.013);
 box(lid,black,0,.251,1.171,2.36,.034,1.787,.012);
 lid.position.set(0,.723,-1.171);
 for(let s of [-1,1]){
   box(tray,shell,1.643*s,.363,0,.146,.68,2.297,.041);
   box(tray,shell,0,.363,s*1.117,3.373,.68,.129,.035);
   box(tray,black,0,.683,s*1.129,3.403,.072,.136,.023);
   box(tray,black,1.643*s,.683,0,.134,.072,2.282,.024);
   box(lid,black,1.376*s,.251,1.179,.25,.095,2.169,.03);
   box(lid,steel,1.376*s,.301,1.138,.083,.012,.562);
   for(let u of [-1,1]){
     box(tray,black,s*1.394,.351,1.125*u,.235,.679,.217,.056);
     box(tray,black,s*1.645,.345,.876*u,.212,.68,.189,.042);
     box(lid,black,s*1.636,.123,1.171+.876*u,.214,.244,.189,.036)
   }
   box(tray,black,.956*s,.496,1.203,.353,.425,.119,.029);
   box(tray,steel,.956*s,.535,1.274,.209,.261,.059,.022);
   box(tray,rubber,.956*s,.621,1.308,.158,.044,.012);
   box(tray,aqua,.956*s,.391,1.286,.211,.033,.026);
   cyl(tray,black,.914*s,.709,-1.165,.069,.536,24).rotation.z=H;
   for(let i=0;i<3;i++)cyl(lid,steel,s*.914+i*.176-.176,0,0,.079,.108,20).rotation.z=H;
   for(let i=0;i<10;i++){
      box(lid,black,s*1.553,.071,.284+i*.2,.074,.036,.073);
      box(tray,dark,1.697*s,.351,.121*i-.553,.091,.46,.049)
   }
 }
 combine(tray);combine(puck);combine(lid);
 // A single dynamic label is reused for the physical tray and the case lid.
 const label=canvas(1024,512,()=>{}),ctx=label.image.getContext('2d');
 const tag=new T.MeshBasicMaterial({map:label});
 mesh(lid,new T.PlaneGeometry(1.878,.939),tag,0,.272,1.171).rotation.x=-H;
 mesh(tray,new T.PlaneGeometry(1.093,.481),tag,0,.37,1.19);
 let marked=-1;
 function stamp(lot){
   if(marked===lot)return;marked=lot;
   const pad=k=>String(k).padStart(3,'0');
   ctx.fillStyle='#e6eff4';ctx.fillRect(0,0,1024,512);
   ctx.fillStyle='#131d26';ctx.fillRect(0,0,1024,109);
   ctx.fillStyle='#f0faff';ctx.font='bold 63px sans-serif';ctx.fillText('F O R G E',44,78);
   ctx.fillStyle='#57f2d7';ctx.font='bold 54px monospace';ctx.fillText('LOT  '+pad(lot),693,74);
   ctx.fillStyle='#101b24';ctx.font='bold 117px sans-serif';ctx.fillText('RX-5',41,246);
   ctx.font='bold 53px monospace';ctx.fillText('S/N  '+pad(lot*6-5)+'–'+pad(lot*6),548,234);
   ctx.font='37px monospace';ctx.fillText('PLANETARY REDUCER      QTY 06',45,325);
   for(let i=0;i<194;i++)if((i*7117+lot*211)%29<14)ctx.fillRect(48+i*4.8,373,4.6,92);
   label.needsUpdate=true
 }

 // Conveyor spine and scanner. X-positive is outbound.
 box(room,black,0,-.444,0,24,.42,3.195);
 for(let i=-46;i<48;i++){
   const x=i*.239;
   cyl(room,i%4===0?alum:steel,x,-.104,0,.104,3.136,16).rotation.x=H;
   for(let z of [-1.191,-.768,.768,1.191])cyl(room,rubber,x,-.104,z,.109,.097,12).rotation.x=H
 }
 for(let s of [-1,1]){
   let z=1.628*s;
   box(room,alloy,0,-.271,z,24,.471,.145);
   box(room,navy,0,-.216,z+.072*s,24,.161,.05);
   box(room,black,0,.039,z,24,.13,.153);
   box(room,steel,0,.119,z,24,.05,.134);
   box(room,mint,0,-.172,z+.096*s,24,.023,.027);
   for(let i=-17;i<=17;i++){
      box(room,dark,i*.6,-.223,z+.113*s,.132,.13,.052);
      cyl(room,alloy,i*.6,-.223,z+.158*s,.036,.019,6).rotation.x=H;
      if(i%3===0){
         box(room,black,i*.6,-.951,z,.16,1.468,.165);
         box(room,steel,i*.6,-1.659,z,.348,.081,.366)
      }
   }
   z=1.853*s;
   box(room,black,3.177,.768,z,.361,2.634,.28,.045);
   box(room,steel,3.177,.919,z+.152*s,.21,2.181,.06);
   box(room,white,3.177,.927,z-.133*s,.263,1.949,.091);
   box(room,mint,3.177,.924,z-.204*s,.124,1.672,.029);
   box(room,black,3.177,.419,z+.157*s,.318,.499,.059);
   for(let i=0;i<4;i++)box(room,i===1?amber:steel,3.177,.29+i*.088,z+.202*s,.17,.044,.07);
   box(room,dark,-1,-1.69,4.2*s,22,.053,4.85);
   for(let i=-10;i<10;i++)box(room,black,i,-1.659,4.2*s,.99,.05,4.84)
 }
 box(room,black,3.177,2.018,0,.413,.238,4.086,.041);
 box(room,alum,3.177,2.163,0,.28,.053,3.51);
 box(room,lamp,3.177,1.865,0,.182,.036,3.28);
 box(room,dark,3.177,1.787,0,.426,.193,.618,.038);
 // Recess beyond the light curtain.
 for(let s of [-1,1]){
   box(room,shell,7.9,.741,s*2.72,5.32,4.86,1.422);
   for(let i=0;i<15;i++)box(room,dark,5.14,.215*i,s*2.62,.267,.131,1.163);
   box(room,lamp,5.191,1.412,s*2.052,.091,2.724,.066);
   box(room,dark,5.249,2.837,0,.396,.327,4.491)
 }
 box(room,rubber,9.07,1.164,0,.279,3.684,4.74);
 box(room,black,0,1,-5,28,6,.372);
 for(let i=-5;i<7;i++){
   box(room,navy,i*2,1,-4.728,1.963,5,.231);
   box(room,lamp,i*2,2.89,-4.55,1.718,.053,.128);
   for(let j=0;j<4;j++)box(room,black,i*2,-.01+j*.219,-4.602,1.13,.115,.094)
 }
 combine(room);
 const scan=box(root,new T.MeshBasicMaterial({color:0x03fcd4,transparent:true,opacity:.19,depthWrite:false}),3.177,1.371,0,.016,.822,2.36);
 const read=box(root,mint,3.177,1,0,.039,.02,2.33);
 const scanLight=new T.PointLight(0x2dffc5,0,2.3);scanLight.position.set(3.177,1.26,.1);root.add(scanLight);
 // Outbound consolidation rack. Register each completed lot once the
 // optical check passes so the last shot shows the actual dispatched stack.
 const boxes=[];
 for(let i=0;i<12;i++){
   const g=group();
   g.position.set(-2.56+([0,-1,1][i%3])*3.58,-.91+Math.floor(i/3)*1.068,-3.346);
   box(g,shell,0,.478,0,3.407,.956,2.32,.09);
   box(g,black,0,.691,0,3.463,.096,2.369,.041);
   box(g,black,0,.969,0,2.464,.036,1.811);
   box(g,alum,0,.992,0,1.56,.022,.732);
   box(g,alloy,0,.403,1.181,1.18,.423,.047);
   for(let side of [-1,1]){
     box(g,black,side*1.369,.471,0,.223,1.039,2.394,.027);
     box(g,black,side*.953,.46,1.17,.301,.41,.127);
     box(g,steel,side*.953,.533,1.247,.218,.233,.053);
     box(g,aqua,side*.953,.35,1.244,.214,.057,.041)
   }
   combine(g);root.add(g);boxes.push(g)
 }
 box(root,navy,-2.56,-1.28,-3.346,10.96,.64,2.665);
 box(root,steel,-2.56,-.941,-3.346,10.94,.064,2.61);
 box(root,mint,-2.56,-1.139,-1.994,10.647,.041,.028);
 let follow=0,pan=0;
 function update(plan,p,t){
   const releases=plan.lots.filter(j=>j.end<=plan.deadline).sort((a,b)=>a.end-b.end);
   tray.visible=!!releases.length;
   const start=(releases[0]?.end??22)-22;
   const now=lerp(start,plan.deadline,p);
   const kit=releases.find(o=>o.end>now);
   const early=releases[0]===kit;
   boxes.forEach((g,i)=>{g.visible=!!releases[i]&&releases[i].end<=now});
   pan=0;
   if(kit){
      stamp(kit.lot);
      const remaining=kit.end-now;
      const prev=releases[releases.indexOf(kit)-1];
      const dt=prev?kit.end-prev.end:22;
      const u=(now-kit.end+dt)/dt;
      const px=7.5*ease(u,.61,1)-(early?0:5.2*(1-ease(u,.0,.208)));
      tray.position.x=px;
      lid.rotation.x=-1.73*(1-ease(u,.314,.612));
      drives.position.y=.225*(1-ease(u,.026,.267));
      follow=ease(px,0,7.5);
      read.visible=scan.visible=Math.abs(px-3.177)<1.68;
      scanLight.intensity=scan.visible?1.17:0;
      return {minute:now,lot:kit.lot,stage:u<.314?'Nest drives':u<.612?'Seal case':u<.76?'Convey':u<.85?'Read label':'Dispatch'}
   }
   if(releases.length){
      const finish=releases[releases.length-1].end;
      pan=plan.deadline===finish?1:ease(now,finish,finish+Math.min(16,(plan.deadline-finish)*.82))
   }
   follow=1;tray.visible=scan.visible=read.visible=false;scanLight.intensity=0;
   return {minute:now,stage:releases.length?'Dispatched':'Holding'}
 }
 function view(p){
   const target=V(follow*4.55,.43,-.17),eye=target.clone().add(V(-1.38-2.15*follow,4.91-.7*follow,3.946+1.419*follow));
   if(pan){
      target.lerp(V(-2.56,.75,-3.25),pan);
      eye.lerp(V(-4.36,9.69,10.16),pan)
   }
   return {eye,target}
 }
 return {update,view,root}
}

