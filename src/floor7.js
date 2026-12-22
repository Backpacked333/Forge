import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {V,group,M,B} from './parts.js';

// A cutaway of a single bay. Routes use the published job sequence and the
// actual gap between operations. No separate clock drives part progress.
export function createFloor7(parent){
 const root=group();parent.add(root);
 const PI=Math.PI,H=PI/2;
 const shell=M(0x76868f,.62,.34),black=M(0x101821,.54,.41),dark=M(0x26343f,.71,.35),
   rubber=M(0x060c10,.13,.5),alloy=M(0xbac4ce,.85,.23),nickel=M(0x586776,.78,.29),
   snow=M(0xc6cfcf,.38,.28),ochre=M(0xf99528,.34,.33),bronze=M(0xc0844c,.7,.28),
   tile=M(0x121c25,.44,.43),glass=M(0x18333d,.48,.11),steel=M(0x8997a1,.9,.23),
   light=B(0xd3f5ff),off=B(0x27424a),white=B(0x77929e),
   teal=B(new T.Color(.05,2.6,1.9)),amber=B(new T.Color(4,.58,.04)),blue=B(0x74a8dc);
 const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,1,.054),
   drum=new T.CylinderGeometry(.5,.5,1,18),rods=new T.CylinderGeometry(.5,.5,1,8),
   ring=new T.TorusGeometry(.43,.065,5,22).rotateX(H),sheet=new T.PlaneGeometry().rotateX(-H);
 const size=64,bytes=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++){
   const r=Math.hypot(i%size-31.5,Math.floor(i/size)-31.5)/31.5;
   bytes.fill(255,i*4,i*4+3);bytes[i*4+3]=255*Math.pow(Math.max(1-r*r,0),3)
 }
 const tex=new T.DataTexture(bytes,size,size);tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const aura=(c,a,blend=T.AdditiveBlending)=>new T.MeshBasicMaterial({color:c,map:tex,transparent:true,opacity:a,blending:blend,depthWrite:false});
 const smudge=aura(0,.92,T.NormalBlending),pulse=aura(0x06ffc3,.62),fault=aura(0xff5b00,.92),lamp=aura(0x8ce5ff,.43);
 let x=0,z=0,live=false;
 const packs=new Map(),o=new T.Object3D();
 function put(g,m,X,Y,Z,w,h,d,rx=0,ry=0,rz=0){
   const key=+live+'-'+g.id+'-'+m.id;
   let a=packs.get(key);
   if(!a){
     a={g,m,live,n:0,mat:[]};packs.set(key,a);
     if(live){
       const capacity=m===pulse||m===fault||m===teal||m===amber||m===alloy||m===nickel||m===blue||m===white?512:192;
       a.inst=new T.InstancedMesh(g,m,capacity);a.inst.frustumCulled=false;
       a.inst.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(a.inst)
     }
   }
   o.position.set(X+x,Y,Z+z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
   if(live){if(a.n<a.inst.instanceMatrix.count)a.inst.setMatrixAt(a.n++,o.matrix)}
   else a.mat.push(o.matrix.clone())
 }
 const box=(m,...a)=>put(cube,m,...a),rim=(m,...a)=>put(round,m,...a),
       cyl=(m,X,Y,Z,D,h,rx=0,rz=0)=>put(D<.13?rods:drum,m,X,Y,Z,D,h,D,rx,0,rz),
       hoop=(m,X,Y,Z,D,rx=0)=>put(ring,m,X,Y,Z,D,D,D,rx),
       haze=(m,X,Y,Z,w,d=w)=>put(sheet,m,X,Y,Z,w,1,d);
 const bays={C1:[-7.95,-6.4],C2:[-2.65,-6.4],C3:[2.65,-6.4],C4:[7.95,-6.4],
   Q1:[-6.85,0],L1:[0,0],Q2:[6.85,0],A1:[-6.85,6.4],A2:[0,6.4],T1:[6.85,6.4]};
 const anchors={},ids=Object.keys(bays);
 // Raised service deck, power bus, slotted expansion joints and edge lighting.
 box(black,0,-.59,0,24.3,1.06,20.6);
 for(let j=-9;j<=9;j++)for(let i=-11;i<=11;i++)box(tile,i,-.06,j,.989,.12,.989);
 for(let s of [-1,1]){
   box(dark,11.72*s,.02,0,.49,.36,20.1);box(steel,11.5*s,.19,0,.03,.04,19.85);
   box(dark,0,.02,9.86*s,23.8,.34,.64);
   for(let i=-11;i<=11;i++){
     box(black,i,.19,9.86*s,.97,.06,.54);
     for(let j=-1;j<=1;j++)box(nickel,i,.23,9.86*s+j*.16,.93,.03,.045);
     if(i%3===0)box(light,i,.24,9.64*s,.68,.025,.037)
   }
   for(let i=-9;i<=9;i++){
     box(black,11.72*s,.21,i,.43,.06,.98);
     for(let j=0;j<4;j++)box(nickel,11.72*s,.242,i+j*.226-.34,.3,.03,.083)
   }
   for(let i=0;i<3;i++)cyl(i===1?black:steel,0,-.41+i*.12,10.35*s,.083,23.9,0,H);
   for(let i=-11;i<=11;i++)box(dark,i,-.31,s*10.42,.078,.52,.13)
 }
 function track(X,Z,w,vertical=false){
   const line=(m,d,y,height,width)=>vertical?box(m,X+d,y,Z,width,height,w):box(m,X,y,Z+d,w,height,width);
   line(rubber,0,.019,.045,.98);
   line(dark,0,.048,.03,.88);
   for(let i=0;i<Math.round(w/.22);i++){
      let u=i*.22-w/2+.11;
      if(vertical)box(black,X,.075,Z+u,.74,.032,.174);
      else box(black,X+u,.075,Z,.174,.032,.74);
   }
   for(let s of [-1,1]){line(nickel,.42*s,.086,.078,.073);line(white,.45*s,.127,.012,.028)}
 }
 for(let Z of [-3.2,3.2,8.92])track(22.4,Z);
 for(let s of [-1,1]){
    track(10.74*s,2.86,12.1,true);
    for(let i=-3;i<=8;i++)box(nickel,s*10.15,.015,i,.05,.024,.43);
    // Material store at the end of the infeed.
    for(let j=0;j<4;j++){
      const u=s*10.79,v=-8.63+j*1.14;
      box(dark,u,.46,v,.78,.86,1.1);box(nickel,u,.92,v,.84,.07,1.04);
      for(let a of [-1,1])for(let b of [-1,1])cyl(steel,u+a*.18,1,v+b*.21,.29,.09)
    }
 }
 for(let X of [-3.43,3.43]){
   track(X,2.86,12.1,true);
   for(let Z of [-3.2,3.2,8.92]){
     cyl(black,X,.119,Z,.98,.06);cyl(nickel,X,.16,Z,.81,.052);cyl(dark,X,.191,Z,.73,.02);
     for(let s of [-1,1])box(steel,X+s*.118,.214,Z,.065,.025,.55)
   }
 }
 function deck(){
   haze(smudge,0,.009,0,8.2,6.9);
   rim(black,0,.21,0,4.63,.4,3.96);
   box(nickel,0,.413,0,4.52,.06,3.83);
   box(dark,0,.462,0,4.45,.049,3.77);
   for(let s of [-1,1]){
     for(let j=0;j<6;j++)box(black,s*1.54,.219,2,j%2?.81:.68,.015,.018);
     for(let b of [-1,1]){
       box(nickel,s*2.1,.5,b*1.7,.21,.12,.23);
       cyl(black,s*2.1,.57,b*1.7,.081,.03)
     }
     box(black,s*2.1,.446,0,.2,.15,2.9);
     for(let j=0;j<8;j++)box(steel,s*2.1,.528,j*.347-1.215,.115,.019,.21);
     box(black,s*.53,.31,1.8,.083,.58,.77)
   }
   box(nickel,0,.504,1.5,1.32,.049,.82);
   for(let j=0;j<7;j++)cyl(dark,0,.54,1.18+j*.107,.086,1.22,0,H);
   box(rubber,0,.45,2.02,1.61,.145,.105)
 }
 function motor(X,y,Z,r){
   cyl(black,X,y,Z,r,.11);cyl(nickel,X,y+.062,Z,r*.91,.04);
   cyl(rubber,X,y+.088,Z,r*.82,.022);
   for(let i=0;i<4;i++)box(dark,X,y+.11,Z,.054,.045,r*.82,0,i*PI/4);
   cyl(steel,X,y+.125,Z,r*.29,.06)
 }
 function cabinet(X,y,Z,w,h,d){
   rim(dark,X,y,Z,w,h,d);
   box(nickel,X,y+h*.5,Z,w*.91,.029,d*.92);
   for(let i=0;i<9;i++)box(black,X,y+h*.5+.022,Z+(i-4)*d*.09,w*.71,.018,d*.046)
 }
 function table(X,Z){
   box(black,X,.56,Z,2.19,.14,1.7);
   for(let i=0;i<9;i++)box(nickel,X,.65,Z+i*.184-.736,2.09,.069,.16);
   cyl(dark,X,.737,Z,1.46,.115);
   cyl(steel,X,.811,Z,1.24,.05);
   cyl(black,X,.862,Z,.97,.062);
   for(let j=0;j<4;j++)box(nickel,X+.55*Math.cos(j*H),.89,Z+.55*Math.sin(j*H),.26,.123,.34,0,-j*H)
 }

 for(let id of ids){
   let [X,Z]=bays[id],cnc=id[0]==='C',arm=id[0]==='A',test=id[0]==='T';
   anchors[id]=V(X,2.12,Z-1.52);
   track(X,Z+2.34,1.92,true);if(!cnc)track(X,Z-2.34,1.92,true);
   x=X;z=Z;deck();
   if(cnc){
      table(0,.033);
      box(dark,0,1.275,-1.39,4.2,1.59,.65);
      for(let s of [-1,1]){
        rim(shell,1.643*s,1.22,-.2,.825,1.45,2.89);
        box(dark,1.648*s,1.24,1.256,.749,1.357,.08);
        box(glass,1.648*s,1.42,1.326,.576,.844,.079);
        box(black,1.647*s,1.976,-.144,.688,.12,2.76);
        motor(1.647*s,2.059,-.92,.58);motor(1.647*s,2.059,-.28,.58);
        for(let i=0;i<8;i++)box(nickel,1.647*s,2.041,.24+.105*i,.565,.034,.056);
        box(light,s*1.218,1.883,-.17,.048,.075,2.43);
        box(steel,s*1.116,1.612,-.21,.11,.09,2.343)
      }
      cabinet(0,2.11,-1.458,2.26,.19,.573)
   }else if(arm){
      centerRail();
      table(0,.077);
      for(let s of [-1,1]){
        cabinet(1.603*s,.79,-1.201,.83,.61,.795);
        cyl(nickel,s*1.503,.64,.015,.765,.31);
        cyl(black,s*1.503,.835,.015,.631,.092);
        rim(shell,s*1.487,.625,1.221,.83,.275,.676);
        for(let i of [-1,1])cyl(dark,1.49*s+i*.191,.784,1.221,.279,.078)
      }
   }else if(test){
      centerRail();
      for(let s of [-1,1]){
        box(black,s*1.225,.763,.042,1.189,.53,1.283);
        for(let i=0;i<8;i++)cyl(i%2?nickel:dark,s*(.647+i*.17),1.09,0,.95,.19,0,H);
        cyl(alloy,.52*s,1.09,0,.615,.185,0,H);
        cabinet(1.441*s,.845,-1.192,1.053,.791,.657);
        box(steel,1.302*s,.589,1.265,1.002,.111,.453)
      }
   }else{
      const laser=id==='L1';
      box(black,0,.604,0,3.27,.236,2.48);
      for(let i=-10;i<=10;i++)box(laser?dark:steel,i*.146,.746,0,laser?.049:.14,.06,2.28);
      for(let s of [-1,1]){
        box(dark,s*1.574,.93,0,.24,.861,2.563);
        box(alloy,s*1.574,1.39,0,.15,.089,2.663);
        box(light,s*1.421,.997,0,.05,.056,2.257);
        cabinet(1.865*s,.983,-1.29,.502,1.037,.85);
        rim(nickel,1.824*s,.827,1.019,.452,.692,.893)
      }
      cabinet(0,.916,-1.584,2.798,.819,.438)
   }
   box(black,1.968,1.155,1.492,.082,1.338,.094);
   box(black,1.873,1.706,1.567,.541,.458,.107,-.41);
   box(glass,1.873,1.723,1.625,.471,.35,.053,-.41);
   for(let i=0;i<3;i++)box(i?white:light,1.853,1.795-i*.073,1.694-i*.03,.31-i*.046,.023,.017,-.41);
   for(let s of [-1,1]){
     box(black,s*2.027,.733,-1.675,.157,.74,.157);
     box(light,s*2.027,1.134,-1.675,.147,.062,.147);
     haze(lamp,s*1.125,.61,-.071,.803,3);
   }
 }
 function centerRail(){
   box(dark,0,1.11,-1.626,3.708,1.198,.13);
   box(steel,0,1.758,-1.626,3.708,.09,.123);
   box(light,0,1.686,-1.519,3.707,.052,.023)
 }
 x=z=0;
 for(let a of packs.values()){
   const inst=new T.InstancedMesh(a.g,a.m,a.mat.length);
   for(let i=0;i<a.mat.length;i++)inst.setMatrixAt(i,a.mat[i]);
   root.add(inst);a.mat=null;
 }
 live=true;
 function robot(s,p){
    const base=1.5*s,knee=base+s*.236,end=s*(.377+.26*Math.cos(p)),
        top=1.65+.193*Math.sin(p),reach=1.51+.203*Math.sin(p+.73);
    function link(a,b,c,d,r){
       let len=Math.hypot(c-a,d-b);
       rim(shell,(a+c)*.5,(b+d)*.5,.015,r,len+.01,.25,0,0,Math.atan2(a-c,d-b));
       cyl(dark,c,d,.015,.37,.361,H);
       cyl(alloy,c,d,.214,.231,.04,H)
    }
    cyl(steel,base,.995,.015,.42,.27);link(base,1.1,knee,top,.277);link(knee,top,end,reach,.239);
    cyl(black,end,reach-.226,.015,.17,.279);
    for(let i of [-1,1])box(alloy,end+i*.094,reach-.402,.015,.043,.136,.076)
 }
 function runStation(id,op,busy,down,t,min){
   const type=id[0],power=!!(op||busy)&&!down,phase=op?(min-op.start)/Math.max(op.end-op.start,1):0;
   const a=power?(.5+phase*PI*8+t*1.89+bays[id][0]):.4,laser=id==='L1';
   const lampMat=down?amber:op?teal:busy?blue:off;
   [x,z]=bays[id];
   let sX=Math.sin(a)*.634,sZ=Math.sin(a*.592)*.735;
   for(let s of [-1,1]){
     box(lampMat,2.236*s,.519,.042,.061,.07,3.796);
     box(lampMat,0,.506,s*1.927,4.543,.058,.075);
     if(down||op)haze(down?fault:pulse,s*2.16,.45,0,1.026,5.8)
   }
   cyl(lampMat,-1.992,1.744,1.56,.135,.46);
   cyl(nickel,-1.992,1.104,1.56,.089,.862);
   if(op&&phase>0)box(teal,(phase-1)*1.81,.591,1.863,3.62*phase,.059,.062);
   if(type==='C'||type==='Q'||laser){
      const cnc=type==='C';
      const y=cnc?1.907:1.733;
      box(cnc?dark:snow,0,y,sZ,cnc?2.392:3.34,.205,.274);
      box(steel,0,y+.119,sZ,cnc?2.388:3.164,.052,.12);
      if(!cnc)for(let s of [-1,1])rim(shell,s*1.574,1.565,sZ,.3,.4,.484);
      cyl(dark,sX,y+.067,sZ,.39,.439);
      cyl(nickel,sX,y+.302,sZ,.336,.067);
      cyl(alloy,sX,y-.332,sZ,.216,.361);
      cyl(lampMat,sX,y-.236,sZ,.289,.074);
      cyl(black,sX,y-.558,sZ,.099,.165);
      if(power){
        if(laser){
          box(steel,0,.792,0,2.187,.037,1.686);
          for(let i=-1;i<=1;i++)for(let j of [-1,1])hoop(dark,i*.635,.813,j*.379,.489);
          cyl(amber,sX,.953,sZ,.039,.272);haze(fault,sX,.851,sZ,.691)
        }else{
          const y0=cnc?.965:.885;
          hoop(alloy,0,y0,0,.836);cyl(dark,0,y0-.059,0,.63,.104);
          if(type==='Q'){box(teal,sX,.96,sZ,.035,.303,.036);haze(pulse,sX,.979,sZ,.882)}
        }
      }
   }else if(type==='A'){
     robot(-1,a);robot(1,a+1.4);
     if(power){hoop(alloy,0,.978,.077,.79);cyl(bronze,0,.999,.077,.422,.133)}
   }else{
     cyl(power?alloy:black,0,1.09,0,.814,.866,0,H);
     if(power)for(let s of [-1,1])box(dark,0,1.09+s*.407*Math.cos(a),s*.407*Math.sin(a),.686,.074,.077,a);
     cyl(lampMat,.231,1.09,0,.831,.076,0,H)
   }
 }

 let last,journeys,prevOps;
 function itinerary(ops){
   journeys=[];
   let byLot={};
   for(let q of ops)(byLot[q.lot]??=[]).push(q);
   for(let [lot,row] of Object.entries(byLot)){
     row.sort((a,b)=>a.start-b.start);
     for(let i=0;i<row.length;i++){
       let q=row[i],r=row[i+1],start=q.end,end=r?r.start:q.end+4;
       if(start>=end||!bays[q.station]||(r&&!bays[r.station]))continue;
       let [u,v]=bays[q.station];
       const points=[[u,v+1.58]],out=v>4?8.92:v+3.2;
       points.push([u,out]);
       if(r){
         const [a,b]=bays[r.station];
         points.push([a,out],[a,b+(b===v?1.58:-1.58)])
       }else points.push([10.74,out]);
       const steps=[];let length=0;
       for(let k=1;k<points.length;k++){
         let [X,Z]=points[k-1],[U,W]=points[k],len=Math.hypot(U-X,W-Z);
         if(len>.001){steps.push({x:X,z:Z,ux:(U-X)/len,uz:(W-Z)/len,len,d:length});length+=len}
       }
       journeys.push({steps,length,start,end,lot})
     }
   }
 }
 function move(j,minute,t,positions){
   const {steps,start,end,length,lot}=j;
   let live=minute>=start&&minute<end;
   if(minute<start-4||minute>end+3)return;
   let d=Math.max(0,Math.min(1,(minute-start)/(end-start)))*length;
   let px=0,pz=0;
   const line=live?teal:minute<start?white:off;
   for(let l of steps){
      const {x:X,z:Z,ux,uz,len}=l;
      box(line,X+ux*len*.5,.239,Z+uz*len*.5,ux?len:.065,.038,uz?len:.065);
      if(!live)continue;
      for(let i=(t*2.86+length*3-l.d)%1.57;i<len;i+=1.57){
         if(i<0)continue;
         box(teal,X+ux*i,.266,Z+uz*i,ux?.209:.163,.029,uz?.209:.163);
         haze(pulse,X+ux*i,.291,Z+uz*i,.96)
      }
      if(d>=l.d&&d<=l.d+len){px=X+ux*(d-l.d);pz=Z+uz*(d-l.d)}
   }
   if(!live)return;
   x=px;z=pz;
   positions[lot]=V(x,.94,z);
   rim(dark,0,.427,0,1.19,.305,.886);
   box(teal,0,.516,0,1.213,.057,.918);
   box(black,0,.588,0,1.169,.058,.873);
   for(let i of [-1,0,1])for(let b of [-1,1]){
      let X=i*.361,Z=b*.181;
      cyl(nickel,X,.695,Z,.308,.152);
      cyl(alloy,X,.789,Z,.321,.049);
      cyl(rubber,X,.819,Z,.208,.018)
   }
   haze(pulse,0,.312,0,2.81,2.35);
   x=z=0
 }
 const view=()=>({eye:V(3.6,30.5,18.9),target:V(0,.6,0)});
 function update(plan,minute,t){
    for(let a of packs.values())if(a.live)a.n=0;
    if(last!==plan||prevOps!==plan.ops){last=plan;prevOps=plan.ops;itinerary(plan.ops)}
    const positions={},active=op=>op&&op.start<=minute&&op.end>minute;
    for(let id of ids){
       const here=e=>e&&e.station===id&&active(e);
       let op=plan.ops.find(here),busy=plan.busy?.some(here),down=here(plan.outage);
       runStation(id,op,busy,down,t,minute);
       if(op)positions[op.lot]=V(x,2.35,z+.62)
    }
    x=z=0;
    for(let j of journeys)move(j,minute,t,positions);
    for(let a of packs.values())if(a.live){
      a.inst.visible=!!a.n;a.inst.count=a.n;
      if(a.n){
        a.inst.instanceMatrix.clearUpdateRanges();
        a.inst.instanceMatrix.addUpdateRange(0,16*a.n);
        a.inst.instanceMatrix.needsUpdate=true
      }
    }
    return positions
 }
 function dispose(){
   for(const a of packs.values()){a.inst?.dispose();a.m.dispose();a.g.dispose()}
   tex.dispose();root.removeFromParent()
 }
 return {update,view,anchors,root,dispose}
}

