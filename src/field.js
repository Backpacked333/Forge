import * as T from 'three';
import {V,group,M,B,mesh,box,cyl,combine,canvas,plate,shade} from './parts.js';
import {bays,tiles,transfer} from './dispatch.js';
const blue=0x09e5c1,orange=0xff8146;
const part=new T.Object3D(),color=new T.Color();
function batch(root,geo,mat,n){
 const p=new T.InstancedMesh(geo,mat,n);root.add(p);p.frustumCulled=false;p.count=0;
 function put(x,y,z,w=1,h=1,d=1,tint=null,ax=0,ay=0,az=0){
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(ax,ay,az);part.updateMatrix();
    if(tint!=null)p.setColorAt(p.count,color.setHex(tint));p.setMatrixAt(p.count++,part.matrix)
 }
 put.reset=()=>p.count=0;put.show=()=>{p.instanceMatrix.needsUpdate=true;if(p.instanceColor)p.instanceColor.needsUpdate=true};put.instance=p;return put
}
const rack=(root,mat,n)=>batch(root,new T.BoxGeometry(),mat,n);
export function plantShell(scene){
 const shell=group(),lid=group(),low=group(),ink=group(),campus=group();scene.add(shell,lid,low,ink,campus);
 const silver=M(0xffffff,.45,.48),clear=B(0xffffff),dark=M(0x172329,.41,.4),nickel=M(0x9fadb5,.7,.32),carbon=M(0x35424c,.38,.41),light=B(0xe0feff);
 clear.color.multiplyScalar(1.18);light.color.multiplyScalar(2.4);
 const base=rack(shell,silver,2000),fill=rack(shell,clear,800),high=rack(lid,silver,3500),led=rack(lid,light,750);
 // Concrete apron, expansion seams, feet and independent machine foundations.
 const fl=canvas(1024,1024,(c,w,h)=>{
  c.fillStyle='#7a8a91';c.fillRect(0,0,w,h);
  const px=c.getImageData(0,0,w,h);
  for(let i=0;i<w*h*4;i+=4){let n=Math.random()*15-8;for(let j=0;j<3;j++)px.data[i+j]+=n}c.putImageData(px,0,0);
  c.strokeStyle='#394249';c.lineWidth=9;c.strokeRect(0,0,w,w);c.strokeStyle='#98acaf';c.lineWidth=1;c.strokeRect(2,2,w-4,w-4);
  for(let i=0;i<320;i++){c.fillStyle='#ffffff08';c.fillRect(Math.random()*w,Math.random()*h,1,Math.random()*130)}
 });fl.wrapS=fl.wrapT=T.RepeatWrapping;fl.repeat.set(31,26);
 const floor=mesh(scene,new T.PlaneGeometry(160,135),new T.MeshBasicMaterial({color:0x273039,map:fl}),0,-.035,0);floor.rotation.x=-Math.PI/2;
 for(let b of bays){
    let {x,z}=b;
    base(x,.005,z-.46,4.86,.076,4.19,0x27333a);
    base(x,.044,z-.46,4.82,.019,4.15,0x616e73);
    for(let s of [-1,1]){
      base(x+s*2.395,.063,z-.46,.05,.018,4.14,0xcbcbb7);
      for(let i=0;i<5;i++)base(x+s*2.395,.075,z-2.4+i*.19,.05,.009,.078,0x272b29);
      base(x+s*2.17,.132,z-2.43,.085,.18,.16,0xe99946)
    }
    // Powered handoff pedestal and pallet datums.
    base(x,.40,z+1.92,.9,.79,.8,0x19282e);
    base(x,.784,z+1.93,1.04,.119,.86,0xa5b0b6);
    base(x,.891,z+1.98,1.04,.108,.81,0x28363f);
    fill(x,.877,z+2.39,.76,.025,.021,0x00cdb3);
    for(let n=0;n<6;n++)base(x-.4+.16*n,.943,z+1.98,.09,.015,.665,0xbec7c8);
    shade(ink,x,.012,z-.1,7.4,6.92,.85);
    shade(ink,x,.016,z+2,1.98,1.98,.82);
    let sign=plate(ink,b.id,x,.54,z+2.33,.561,.257,'#11191d','#d8efee');sign.position.z+=.005
 }
 base(0,-.012,1.14,39.86,.032,29.35,0x28343c);
 for(let s of [-1,1]){
   base(19.82*s,.024,1.14,.25,.065,29.29,0x111b21);
   base(0,.024,1.14+14.6*s,39.8,.065,.22,0x111b21);
   for(let j=-4;j<=4;j++){
     fill(j*4.26,.062,1.14+14.6*s,4.1,.023,.047,0x149a8d);
     fill(19.83*s,.062,1.14+j*3.19,.047,.02,2.96,0x1b877b)
   }
 }
 for(let z of [-9,0,9]){
   for(let x of [-12,0,12]){
    // Back service spine. The center remains open to the transfer trunk.
    for(let side of [-1,1]){
      base(x+side*3,1.03,z-2.58,4.5,2,.21,0x23343e);
      for(let n=0;n<4;n++)base(x+side*3,1.2+.25*n,z-2.71,4.22,.09,.08,n===1?0x188779:0x899ca6)
    }
   }
   for(let x of [-19.2,19.2]){
    for(let j=0;j<30;j++)base(x,.008,z-3.5+j*.28,.4,.014,.12,j%2?0xc29248:0x202624,0,.46,0)
   }
 }
 for(let z of [-12.7,15.35]){
   base(0,.002,z,38,.01,.09,0xe6eced);base(0,.002,z+.18,38,.01,.11,0x0db6a3)
 }
 // Open-plan industrial perimeter. The roof fades out of the bird's-eye view.
 base.limit=base.instance.count;fill.limit=fill.instance.count;
 for(let side of [-1,1]){
   let z=side>0?24:-20;
   base(0,4.55,z,60,9.1,.28,0x31404b);
   for(let j=-24;j<=25;j+=2){
     base(j,5.8,z-side*.28,1.98,4.4,.3,0x0a1116);
     for(let n=0;n<4;n++)fill(j,4.28+n*1.05,z-side*.46,1.89,.958,.078,n===3?0xc8d1db:0x748d9d);
     if(j%6===0){base(j,4.3,z-side*.52,.23,8.6,.22,0x3a4751);base(j,.55,z-side*.55,.34,1.1,.36,0xf3a32b)}
   }
   base(side*25,4.55,0,.35,9.1,46,0x233039);
   for(let z=-19;z<=23;z+=2)for(let i=0;i<3;i++)fill(side*24.72,5.96+i,z,.2,.92,1.89,0x99bcc9)
 }
 for(let x of [-18,-12,-6,0,6,12,18]){
   for(let z of [-18.93,22.67]){
     base(x,1.92,z,5.04,3.85,.4,0x17272d);base(x,1.83,z-Math.sign(z)*.235,4.5,3.57,.15,0x61727e);
     for(let n=0;n<18;n++)base(x,.12+n*.19,z-Math.sign(z)*.31,4.42,.023,.04,0x2e3840);
     for(let d of [-1,1])base(x+d*2.28,.5,z-Math.sign(z)*.53,.15,1,.15,0xe2a331)
   }
 }
 for(let n=-2;n<=2;n++){
    let logo=new T.TextureLoader().load('assets/forge.webp');logo.colorSpace=T.SRGBColorSpace;
    mesh(shell,new T.PlaneGeometry(6.71,2.26),new T.MeshBasicMaterial({map:logo}),n*10,5.49,-18.69)
 }
 high(0,9.24,0,54,.15,49,0x111e25);
 for(let i=-22;i<25;i+=4){
    high(0,8.55,i,52,.18,.18,0x475964);high(0,7.15,i,53,.17,.21,0x263843);
    for(let n=0;n<32;n++)high(-24+n*1.5,7.87,i,.094,2,.11,0x707e87,0,0,n%2?.81:-.81);
    high(i,7.06,0,.44,.21,46,0x121d27);
    for(let j=-20;j<22;j+=3.84)led(i,6.92,j,.289,.05,3.62,0xd6eeff)
 }
 for(let i=-18;i<=18;i+=6){
    high(i,6.6,0,.67,.46,45,0x969fab);
    for(let n=-19;n<=23;n+=1.5)high(i,6.5,n,.7,.39,.055,0x23313d);
    for(let n=0;n<3;n++)high(i+.6+n*.2,6.32,0,.085,.11,47,n?0x596b77:0x10aa99)
 }
 // Motorized roller cassettes, a 1 m pitch. Roller banks at right angles.
 const metal=rack(low,silver,tiles.length*10),marks=rack(low,clear,tiles.length*4),rollers=batch(low,new T.CylinderGeometry(.055,.055,.3,8),nickel,tiles.length*12);
 
 for(let c of tiles){
   let {x,z}=c;
   metal(x,.061,z,.997,.162,.997,0x101d23);metal(x,.136,z,.943,.083,.943,0x4c6169);
   metal(x,.164,z,.817,.042,.807,0x122028);
   for(let v of [-1,1]){
     metal(x+v*.431,.162,z,.032,.089,.929,0xc1cccd);
     for(let u of [-1,1]){
       let front=u===v;
       for(let a=-1;a<=1;a++)rollers(x+v*.197+(front?.105*a:0),.166,z+u*.197+(front?0:.105*a),1,1,1,null,front?Math.PI/2:0,0,front?0:Math.PI/2)
     }
     marks(x+v*.315,.19,z+.443,.187,.012,.022,0x38958d)
   }
 }
 // Addressable lights show only the reservations currently in motion.
 const edges=rack(ink,new T.MeshBasicMaterial({toneMapped:false}),tiles.length*6);
 const pockets=rack(ink,new T.MeshBasicMaterial({toneMapped:false}),120);
 const pathMat=new T.MeshBasicMaterial({color:0x05f3c4,opacity:.64,transparent:true,depthWrite:false});
 const bands=rack(ink,pathMat,180);
 const dots=rack(ink,new T.MeshBasicMaterial({color:0x30ffdc,toneMapped:false}),160);
 // Lower detail replicas share geometry across eight neighboring halls.
 let halls=[];
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dz&&!dx)continue;
   let hall=group();hall.position.set(dx*42,0,dz*34);campus.add(hall);
   let pieces=rack(hall,silver,900),bright=rack(hall,clear,400),cars=rack(hall,silver,45);
   pieces(0,0,1,39,.07,29.2,0x394751);
   for(let b of bays){
      let {x,z}=b;let h=b.kind==='stock'?4:3.05;
      pieces(x,h/2,z,4.49,h,3.6,0x98a5ac);pieces(x,1.66,z+1.84,3.67,1.88,.21,0x112732);
      pieces(x,h+.09,z-.5,3,.21,2.26,0x596974);
      pieces(x+.8,h+.31,z-.66,1.1,.27,1.3,0x22333a);
      for(let j=-2;j<3;j++)pieces(x-.81,h+.256,z-.6+j*.25,1.15,.16,.141,0x222d34);
      for(let a of [-1,1])pieces(x+a*1.72,1.76,z+1.97,.3,1.9,.22,0x41525c);
      bright(x,2.48,z+1.974,3.09,.1,.05,0x24e7ce);bright(x+1.65,2.77,z+1.8,.25,.06,.2,0xe9ae56);
      pieces(x,.5,z+2,.9,1,.93,0x23323b)
   }
   for(let z of [-9,0,9]){
     for(let x of [-12,0,12]){
       pieces(x,3.8,z+2.72,10,.38,.44,0x283949);bright(x,4,z+2.72,9.6,.053,.2,0x13b29f);
       for(let a of [-1,1])pieces(x+a*4.9,1.87,z+2.72,.25,3.74,.34,0x888f98)
     }
     pieces(0,.11,z+4.5,37,.2,1.97,0x10232d);
     for(let x=-18;x<=18;x++)pieces(x,.22,z+4.5,.045,.01,1.9,0x99aab7);
     for(let n of [-.98,0,.98])bright(0,.226,z+4.5+n,37,.02,.028,0x03b4a3)
   }
   for(let x of crossForCopies())pieces(x,.09,4,.97,.21,20,0x183139);
   let sign=plate(hall,'H0'+(2+halls.length),0,.16,16,8,1.7,'#17282e','#8fbdc2',true);
   halls.push({hall,cars,dx,dz});
 }
 function crossForCopies(){return [-18,-12,-6,0,6,12,18]}
 
 // Inter-hall transfer lanes. Twin lines separate outgoing and returning carriers.
 const road=rack(campus,silver,1500),track=rack(campus,clear,900),shuttles=rack(campus,silver,180),lamps=rack(campus,clear,140);
 for(let k of [-1,1]){
   let mid=k*21;
   road(mid,.03,1,2.76,.078,100,0x15232b);
   road(0,.03,k*17+1.22,125,.078,3.36,0x101e27);
   for(let s of [-1,1]){
     let x=mid+s*.99,z=k*17+1.22+s*1.23;
     track(x,.097,1,.063,.048,100,0x11d7bd);
     track(0,.095,z,125,.048,.063,0x11d7bd);
     for(let j=-48;j<=48;j+=2){
       road(x-s*.21,.126,j+1,.28,.06,.08,0x7e969e);
       road(j*1.25,.121,z-s*.26,.1,.06,.29,0x94a6ac)
     }
   }
   for(let j=-1;j<2;j++)for(let s of [-1,1]){
      road(mid+s*1.35,.093,j*34+4,2.43,.1,1.38,0x40515b);
      road(j*42+12,.097,k*17+1.23+s*1.29,1.63,.099,3.98,0x40515b);
   }
 }
 function traffic(t){
   shuttles.reset();lamps.reset();
   for(let k of [-1,1])for(let s of [-1,1])for(let j=0;j<4;j++){
     for(let m=0;m<2;m++){
       let u=(t*.245+25*j+3*k+m*7+s*8+130)%100;
       let x=m?(u-50)*s*1.214:21*k+s*.573,z=m?17*k+1.2+s*.727:1+(u-50)*s;
       // Vertical lane has priority. Leave crossings empty of transverse markers.
       if(m&&Math.abs(Math.abs(x)-21)<1.87)continue;
       shuttles(x,.246,z,m?1.52:.86,.35,m?.86:1.52,0x52636b);
       shuttles(x,.584,z,m?1.27:.79,.45,m?.79:1.27,0xd0dbde);
       lamps(x,.837,z,m?.826:.51,.06,m?.51:.826,0x22debf)
     }
   }
   shuttles.show();lamps.show()
 }
  // Screen-readable traces from the same booked path as the 3D carriers.
 const routes=new T.Group();scene.add(routes);
 function reserveLine(root,max,alpha,order,circle=false){
   let shape=circle?new T.SphereGeometry(1,10,8):new T.BoxGeometry();
   let mat=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false,transparent:true,opacity:alpha});
   let b=batch(root,shape,mat,max);b.instance.renderOrder=order;return b
 }
 const border=reserveLine(routes,700,.82,30),signal=reserveLine(routes,700,.96,31),pulse=reserveLine(routes,115,.92,33,true),shine=reserveLine(routes,120,.27,32,true);
 const branchHue={'Aluminum body':0x03f7cd,'Polymer cover':0x62adff,'Hardware kit':0xffbf62,'Insert kit':0xffbf62,'Matched kit':0xe1fef5};
 function overlay(t,state,camera){
   let map=state.lens==='flow';
   routes.visible=state.routes&&state.settled&&camera.position.y>8&&(state.lens==='floor'||map);
   if(!routes.visible)return;
   border.reset();signal.reset();pulse.reset();shine.reset();
   let r=map?.158:.084;
   for(let [index,l] of state.path.entries()){
     let lit=l===state.leg,active=t>=l.at&&t<=l.finish;
     let tint=branchHue[l.branch]||0x13f1c5;
     let done=t>=l.finish;
     if(!map&&!lit)tint=done?0x66baa9:l.branch==='Polymer cover'?0x5799ec:0x15cbb2;
     let b=l.start,d=l.dest,path=l.path,idx=state.plan.chosen.branches.findIndex(v=>v[0]===l.branch);
     let skew=map?.21*(idx-1):0;
     let a=[V(b.x,1.06,b.z+1.94),...path.map(q=>V(q.x+skew,.267,q.z+skew)),V(d.x,1.06,d.z+1.94)];
     let thick=lit?r*2.26:map?r:r*.84;
     for(let i=1;i<a.length;i++){
        let p=a[i-1],q=a[i],v=p.clone().lerp(q,.5),delta=q.clone().sub(p);
        let len=delta.length(),yaw=Math.atan2(delta.x,delta.z),pitch=-Math.asin(delta.y/len);
        border(v.x,v.y,v.z,thick*1.8,thick*.6,len+thick,0x001112,pitch,yaw,0);
        signal(v.x,v.y,v.z,thick,thick*.3,len+thick*.45,tint,pitch,yaw,0)
     }
     // Bright beads show direction. The large halo identifies a physical load.
     if(lit||map&&!done){
       for(let j=0;j<(a.length-1)/10;j++){
         let phase=(t*.385+j*10+index)%(a.length-1),i=Math.floor(phase);
         let q=a[i].clone().lerp(a[i+1],phase-i);
         let k=(lit?1.6:1.27)*r;
         pulse(q.x,q.y,q.z,k,k,k,0xffffff);
         shine(q.x,q.y,q.z,k*2.3,k*2.3,k*2.3,tint)
       }
     }
     if(active){
        let q=state.moving.find(m=>l===m.leg)?.pos||((t<l.at+10)?[b.x,1.1,b.z+1.9]:[d.x,1.1,d.z+1.9]);
        pulse(...q,.22,.24,.22,0xffffff);shine(...q,.62,.56,.62,tint)
     }
   }
   if(state.plan.broken){
     let q=state.plan.broken;
     for(let a of [-1,1])signal(q.x,.33,q.z,.224,.05,1.41,0xff732d,0,a*.785)
   }
   for(let r of [border,signal,pulse,shine])r.show()
 }

 function update(t,camera,plan,state){
   overlay(t,state,camera);
   const scale=state.scale||0;
   let high=camera.position.y>6.3;
   lid.visible=!high;shell.visible=scale<.02;
   // High-angle cutaway: hide far walls without dropping machine footings.
   if(!shell.visible){shell.visible=true}
   for(let p of shell.children)if(!p.isInstancedMesh)p.visible=!high;
   if(high){base.instance.count=base.limit;fill.instance.count=fill.limit}
   else{base.instance.count=base.original;fill.instance.count=fill.original}
   // Each replicated hall represents the same validated layout, not a claim of throughput.
   campus.visible=scale>.015;
   if(campus.visible){traffic(t);campus.scale.y=Math.max(.004,scale)}
   if(campus.visible)halls.forEach(({hall,cars,dx,dz},i)=>{
      let f=T.MathUtils.smoothstep(scale,Math.abs(dx*dz)*.22,.85+.02*(i%6));hall.visible=f>.003;hall.scale.y=Math.max(.001,f);
      cars.reset();for(let j=0;j<3;j++){
        for(let k=-1;k<2;k++){
           let x=12*k+3*Math.sin(t*.069+i+j+k),z=-9+j*9;
           cars(x,3.8,z+2.7,1.1,.64,.81,0xe3e9eb);cars(x,2.61,z+2.7,.35,2,.36,0xb7c4ca);
           cars((t*.374+i*3+(k+1)*12+j*3)%36-18,.42,z+4,.76,.33,.72,0xb7c4ca)
        }
      }cars.show()
   });
   edges.reset();pockets.reset();dots.reset();bands.reset();
   if(state.routes){
    for(let l of state.path){
      let p=l.path,c=state.leg===l;
      for(let a=0;a<p.length;a++){
       let q=p[a],next=p[Math.min(p.length-1,a+1)];
       if(c){
         bands(q.x,.237,q.z,.92,.008,.92);
         if(a<p.length-1)dots((q.x+next.x)/2,.253,(q.z+next.z)/2,q.x===next.x?.17:1,.018,q.x===next.x?1:.17);
        }else if(a<p.length-1)edges((q.x+next.x)/2,.238,(q.z+next.z)/2,q.x===next.x?.128:.86,.012,q.x===next.x?.86:.128,l.branch.includes('cover')?0x56afff:0x10c5af)
      }
      if(c){let at=(t*.85)%(p.length-1),i=Math.floor(at);pockets(T.MathUtils.lerp(p[i].x,p[i+1].x,at-i),.272,T.MathUtils.lerp(p[i].z,p[i+1].z,at-i),.21,.026,.21,0xffffff)}
    }
   }
   for(let {leg,pos} of state.moving){
     for(let side of [-1,1])edges(pos[0]+side*.45,.226,pos[2],.048,.019,.87,leg.job.hero?blue:0x8ebec5)
   }
   if(plan.broken){
     const {x,z}=plan.broken;
     for(let s of [-1,1])edges(x,.238,z,.12,.012,1.17,orange,0,s*.785,0)
   }
   for(let b of bays){
     let status=state.status[b.i],hot=status.mode==='fault'||b===plan.closed;
     let tint=hot?orange:status.job?.hero?0x25ffdf:status.mode==='idle'?0x395f6b:0x83bcbc;
     pockets(b.x,.097,b.z+1.57,4.61,.1,.078,tint);
     if(b===state.focus||hot||state.routes&&[state.leg.start,state.leg.dest].includes(b)){
       if(!hot)tint=0x00ffcb;
       for(let a of [-1,1]){
         edges(b.x+a*2.48,.076,b.z-.3,.085,.08,4.2,tint);
         edges(b.x,.081,b.z-.3+2.14*a,5,.081,.073,tint)
       }
     }
   }
   for(let f of [edges,pockets,dots,bands])f.show()
 }
 base.original=base.instance.count;fill.original=fill.instance.count;
 return {update}
}

