// Bridge CMM. All coordinates in millimetres, positive Y along the quill.
// Pose is a pure function of phase and normalized time so a seek doesn't
// synthesize a second reading. Each contact is a ball-centre coordinate.
import * as T from 'three';
import {createHousing} from './housing7.js';
import {V,M,B,mesh,group,box,cyl,combine,plate,shade,canvas} from './parts.js';
const {sin,cos,PI}=Math,turn=2*PI;
const ease=T.MathUtils.smootherstep,mix=T.MathUtils.lerp;
const sat=t=>Math.max(0,Math.min(1,t));
const polar=(r,a,y,c=0)=>V(c+r*cos(a),y,r*sin(a));
const ballRadius=2,master=-169;
const datum=i=>polar(54,(60+120*i)*PI/180,15+ballRadius);
function timing(p,start,period,count){
  const n=Math.min(count,Math.max(0,(p-start)/period));
  const index=Math.min(count-1,Math.floor(n)),u=n-index;
  return {index,u,count:index+(u>=.32-1e-9?1:0),contact:u>=.32-1e-9&&u<=.47}
}
function trace({phase,p,diameters,measuredMaster}){
 const ref=phase==='reference',face=phase==='datum',lower=!face&&!ref&&p>=.5;
 const info=ref?timing(p,.16,.16,4):face?timing(p,.12,.26,3):timing(p,lower?.536:.052,.052,8);
 const {index:i,u}=info;
 let point,stage;
 let enter=ease(u,.03,.32),back=ease(u,.47,.7),reach=enter-back;
 if(face){
    point=datum(i).lerp(datum((i+1)%3),i<2?ease(u,.6,1):0);
    point.y+=12*(1-reach);
    if(p<.12)point.lerp(V(-83,44,0),1-ease(p,0,.12));
    if(p>.90)point.lerp(V(31,29,0),ease(p,.90,1));
    stage=p<.12?'Approach face':p>.9?'Plane established':info.contact?'Face contact':u<.32?'Descend':'Clear face';
 }else{
    const y=ref?0:lower?-10:8,n=ref?4:8,c=ref?master:0;
    const a=(i+(i<n-1?ease(u,.65,1):0))*turn/n;
    const d=ref?measuredMaster:(diameters?.[(lower?4:0)+i%4]??97);
    const r=ref?38:35;
    point=polar(mix(r,d/2-ballRadius,reach),a,y,c);
    stage=info.contact?'Touch trigger':u<.32?'Seek wall':u<.7?'Retract':'Index';
    if(ref){
      if(p<.16){
        // Start over the inspected part. Stay above both nests until
        // the ball is inside the reference aperture.
        point.lerp(V(master+20,48,0),1-ease(p,.084,.16));
        point.x+=149*(1-ease(p,0,.084));
        stage=p<.084?'Cross to master':'Enter master'
      }
      if(p>.8){
        point.lerp(V(master,44,0),ease(p,.8,.91));
        point.x+=86*ease(p,.91,1);
        stage=p<.91?'Clear master':'Cross to fixture'
      }
    }else{
      if(p<.052){point.lerp(V(31,29,0),1-ease(p,0,.052));stage='Enter seat'}
      if(p>=.468&&p<.536){
        const f=ease(p,.468,.536);point=polar(35,(7+f)*PI/4,mix(8,-10,f));stage='Lower to second plane'
      }
      if(p>=.952){point.lerp(V(0,48,0),ease(p,.952,1));stage='Clear seat'}
    }
 }
 const offset=lower?8:0;
 return {...info,index:i+offset,point,count:info.count+offset,stage,
   activePair:ref||face?null:i%4+offset/2,level:ref?0:face?15:lower?-10:8,bore:V(ref?master:0,ref?0:face?15:lower?-10:8,0)}
}
function turned(g,m,x,z,profile,n=96){
 const pat=profile.map(([r,y])=>new T.Vector2(r,y));
 const geo=new T.LatheGeometry(pat,n);
 return mesh(g,geo,m,x,0,z)
}
function granite(){
 const n=256,noise=new Uint8Array(n*n*4);
 let a=3309;
 for(let i=0;i<n*n;i++){
   a=(Math.imul(a,1664525)+1013904223)>>>0;
   const v=a%128;
   let c=v===0?138:v<6?70:18+(v%18);
   noise.set([c,c+5,c+10,255],4*i)
 }
 const tex=new T.DataTexture(noise,n,n);
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(14,9);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
 return M(0xffffff,.06,.315,{map:tex})
}
function wire(g,m,r,points){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
 mesh(g,new T.TubeGeometry(curve,42,r,9,false),m);
}
const hasCanvas=typeof document!=='undefined'&&document.createElement;
function label(g,txt,x,y,z,w,h,flat=true,bg='#07131a',fg='#dfecf3'){
 if(hasCanvas)return plate(g,txt,x,y,z,w,h,bg,fg,flat)
}
function shadow(g,x,y,z,w,d,v=.85){if(hasCanvas)shade(g,x,y,z,w,d,v)}
function build(root){
 const table=group(),quill=group(),ram=group(),slide=group(),bridge=group();
 root.add(table,quill,slide,bridge);quill.add(ram);
 const ink=M(0x0b131a,.2,.55),iron=M(0x23313a,.59,.37),steel=M(0x778591,.8,.31),
   chrome=M(0xaeb6bb,.93,.2),frost=M(0xacb5bb,.39,.4),rubber=M(0x050c10,.01,.65),coat=M(0x394552,.65,.34),
   green=M(0x199a8d,.41,.29),brass=M(0xbb8546,.77,.3), white=B(0xe5ffff),glow=B(0x25dfcb);
 const screw=(g,x,y,z,r=2.5)=>{
    cyl(g,rubber,x,y,z,r*1.18,.22,20);
    cyl(g,steel,x,y+.12,z,r,.25,20);
    cyl(g,ink,x,y+.26,z,r*.61,.05,6)
 };
 box(table,granite(),-65,-123,0,790,124,526,5);
 box(table,iron,-65,-207,0,784,46,520,3);
 for(let i=-8;i<6;i++)for(let j=-4;j<=4;j++){
    if(j>=-1&&j<=1&&i>=-4&&i<=1)continue;
    const x=i*50,z=j*50;
    cyl(table,steel,x,-60.97,z,4,.12,16);
    cyl(table,ink,x,-60.88,z,3.4,.08,16);
    cyl(table,rubber,x,-60.82,z,2.5,.08,12)
 }
 // Master ring and keyed inspection pallet share the granite base.
 for(const x of [master,0]){
   shadow(root,x,-60.72,0,253,255,.95);
   for(let i=0;i<4;i++){
     const u=x+(i<2?-1:1)*57,z=(i%2===0?1:-1)*57;
     cyl(table,iron,u,-58,z,9,6);
     cyl(table,chrome,u,-54,z,8,2);
     screw(table,u,-32.9,z,4.8);
   }
   box(table,iron,x,-45,0,148,16,148,2);
   box(table,coat,x,-35,0,148,4,148,.86);
   for(const s of [-1,1]){
      box(table,ink,x,-44,74*s,138,2,.16);
      for(let i=-2;i<=2;i++){
        let xx=x+i*27;
        cyl(table,iron,xx,-32.97,67*s,2.35,.1,20);
        cyl(table,rubber,xx,-32.88,67*s,1.6,.1,20)
      }
   }
   cyl(table,iron,x,-31,0,64,4,96);
   cyl(table,steel,x,-28,0,62,2,96);
   if(x===master)cyl(table,ink,x,-26.5,0,60,1,96);
   else for(let i=0;i<3;i++){
      const a=(60+120*i)*PI/180;
      cyl(table,chrome,53*cos(a),-26.5,53*sin(a),4.6,1,32)
   }
   shadow(root,x,-32.7,0,174,174,.84);
   label(table,x===master?'MASTER  /  100.000':'RX-5  /  FIXTURE A',x,-48,74.2,78,10,false);
 }
 // Physical ring, recessed gauge seat and thermal isolation sleeve.
 turned(table,chrome,master,0,[[50,-26],[63,-26],[64,-25],[64,12],[63,13],[51,13],[50,12],[50,-26]],192);
 turned(table,iron,master,0,[[64,-18],[68,-18],[69,-17],[69,3],[68,4],[64,4]],128);
 for(let i=0;i<2;i++)cyl(table,i?steel:ink,master,-25.4+i*.1,0,i?12:45,.2,64);
 for(let i=0;i<120;i++){
   const a=i*PI/60;
   box(table,i%10?iron:ink,master+61*cos(a),13.06,61*sin(a),i%10?2.7:4.1,.065,.21).rotation.y=-a
 }
 label(table,'Ø 100.000',master,13.12,56,25,4.2,true,'#a3abb2','#162026');
 label(table,'REF  08',master,13.12,-56,20,4.1,true,'#a3abb2','#162026');
 const part=createHousing('final');
 part.children[0].material.color.setHex(0x959fa7);
 root.add(part);
 shadow(root,0,-25.89,0,32,32,.84);
 for(let k=0;k<3;k++){
   const a=PI*(.12+k*2/3);
   const post=group();table.add(post);post.rotation.y=-a;
   box(post,iron,65,-26.55,0,12,12,21,1);
   box(post,chrome,61.5,-22.4,0,5,4.7,14,.45);
   screw(post,66,-20.5,0,2.7);
   box(post,green,70,-21.8,0,1,2.7,14);
   for(const o of post.children.slice()){
     const x=o.position.x;
     o.position.set(x*cos(a)-o.position.z*sin(a),o.position.y,x*sin(a)+o.position.z*cos(a));o.rotation.y=-a;table.add(o)
   }
   post.removeFromParent()
 }

 // Bridge rails, yoke and cable service above the working envelope.
 for(const x of [-378,204]){
   for(let s of [-1,1])box(table,steel,x+s*26,-59.3,0,5,3,473);
   box(table,iron,x,-51,0,46,20,470,3);
   box(table,chrome,x,-40,0,34,2,466,.6);
   for(let j=-10;j<=10;j++){
      screw(table,x-22,-40.2,j*21,2);
      box(table,ink,x+21,-40,j*21,4,.3,.7)
   }
   box(bridge,iron,x,-17,0,62,45,134,4);
   box(bridge,frost,x,111,0,54,229,70,4);
   box(bridge,ink,x,128,34,25,189,4,1);
   box(bridge,glow,x,119,37,2,159,1);
   for(let i=-2;i<=2;i++)box(bridge,steel,x,25+i*7,35.5,31,3,.5);
   box(bridge,iron,x,240,0,61,49,90,4)
 }
 box(bridge,frost,-87,236,-13,554,56,63,4);
 box(bridge,ink,-87,238,16,535,30,10,2);
 label(bridge,'F O R G E   /   M E T R O L O G Y',-243,238,21.2,165,16,false);
 box(bridge,chrome,-87,263,16,530,3,15);
 box(bridge,chrome,-87,210,16,530,3,15);
 box(bridge,white,-87,207,19,501,3,3);
 // Peripheral enclosure, guarding, cable duct and measuring artefacts.
 box(table,ink,-75,120,-270,890,686,12,5);
 for(let j=-8;j<=6;j++)box(table,coat,j*50,116,-263,49,509,5,1);
 box(table,iron,-66,80,-255,805,62,17,3);
 for(let i=0;i<5;i++)box(table,ink,-66,64+i*8,-244,804,3,6);
 box(table,white,-66,48,-246,785,3,3);
 const spareRuby=M(0xd62e51,.36,.17);
 for(let i=0;i<4;i++){
   const x=-210+94*i;
   box(table,iron,x,-52,-170,82,18,61,2);
   for(let j=-1;j<2;j++){
     const u=x+j*23;
     cyl(table,chrome,u,-40,-170,10,7);
     cyl(table,ink,u,-35,-170,8,6);
     cyl(table,steel,u,-29,-170,7,7);
     cyl(table,iron,u,-22,-170,6,8);
     cyl(table,chrome,u,-11,-170,1,15);
     mesh(table,new T.SphereGeometry(1.8,12,8),spareRuby,u,-3,-170)
   }
   box(table,coat,x,-14,-183,72,53,4);
   box(table,glow,x,-1,-180,62,2,.8);
   for(const s of [-1,1])screw(table,x+33*s,-42.8,-148)
 }
 box(slide,iron,0,235,22,91,112,69,4);
 box(slide,frost,0,243,54,88,124,16,3);
 box(slide,coat,0,234,64,49,91,4);
 for(let i=0;i<12;i++)box(slide,ink,0,210+i*4,66,41,1.6,.4);
 box(slide,glow,0,274,62,45,3,1);
 box(slide,steel,0,215,0,57,85,56,2);
 box(ram,iron,0,266,0,30,245,30,2);
 box(ram,steel,0,256,14.8,22,206,2,1);
 for(let i=0;i<73;i++)box(ram,ink,0,157+2.7*i,15.9,i%5?6:13,.32,.15);
 cyl(ram,coat,0,143,0,21,18,64);
 cyl(ram,chrome,0,136,0,20,3,64);
 cyl(ram,ink,0,127,0,16,14,64);
 cyl(ram,steel,0,120,0,15,3,64);
 wire(ram,rubber,2,[[0,145,-13],[0,164,-28],[0,242,-41],[0,368,-52],[0,419,0],[0,373,5]]);
 // Real-scale ruby probe. The long small-diameter shaft is the only portion
 // of the assembly below the top edge when sampling the low circle.
 const ruby=new T.MeshPhysicalMaterial({color:0xc2032c,roughness:.105,metalness:.24,clearcoat:1,clearcoatRoughness:.09,
     emissive:0x5b000a,emissiveIntensity:.38});
 const tip=mesh(quill,new T.SphereGeometry(ballRadius,48,30),ruby);tip.name='Ruby · Ø4 mm';tip.userData.keep=true;
 cyl(quill,chrome,0,20,0,.64,36.5,32);
 cyl(quill,steel,0,35.8,0,1.32,4.1,36);
 cyl(quill,chrome,0,39,0,2.19,5,36);
 cyl(quill,brass,0,42,0,2.25,1.1,36);
 for(let j=0;j<4;j++)cyl(quill,ink,0,38+j*.74,0,2.23,.17,36);
 cyl(quill,iron,0,44,0,3.4,4,40);
 cyl(quill,chrome,0,47,0,3.6,1.77,40);
 turned(quill,chrome,0,0,[[0,47],[3.3,47],[5.3,50],[5.3,51],[6,51.7],[6,56],[0,56]],64);
 cyl(quill,ink,0,60,0,6.45,11,48);
 for(let i=0;i<3;i++)cyl(quill,iron,0,56+i,0,6.55,.51,64);
 cyl(quill,steel,0,65,0,6.7,5,48);
 cyl(quill,chrome,0,67.4,0,7.5,1.15,48);
 const trigger=B(0x13c7b6);
 cyl(quill,trigger,0,68.5,0,7.4,1.15,64);
 cyl(quill,iron,0,80,0,7.7,22,64);
 cyl(quill,brass,0,76,0,7.79,.81,64);
 for(let j=0;j<64;j++){
   const a=turn*j/64;
   box(quill,steel,7.7*cos(a),72.2,7.7*sin(a),.19,5,.28).rotation.y=-a;
 }
 for(let s of [-1,1]){
   const q=mesh(quill, new T.CylinderGeometry(1.76,1.76,.31,24),steel,0,81,s*7.7);
   q.rotation.x=PI/2;
   cyl(quill,ink,0,85,0,7.9,.66,64)
 }
 cyl(quill,steel,0,90,0,9.4,8,64);
 cyl(quill,chrome,0,94.1,0,9.7,.84,64);
 cyl(quill,iron,0,103.6,0,10.76,18.4,64);
 cyl(quill,steel,0,114,0,11,3,64);
 cyl(quill,chrome,0,116.1,0,11.5,1.7,64);
 cyl(quill,ink,0,118,0,12,2.1,64);
 if(hasCanvas){
   const tex=canvas(1024,190,(ctx,w,h)=>{
     ctx.fillStyle='#18232c';ctx.fillRect(0,0,w,h);ctx.fillStyle='#cadfdf';ctx.font='600 45px monospace';
     ctx.fillText('FORGE      FORGE      FORGE',45,77);ctx.font='34px monospace';ctx.fillStyle='#60f2d4';
     ctx.fillText('TOUCH 04       TOUCH 04       TOUCH 04',39,144)
   });
   mesh(quill,new T.CylinderGeometry(10.81,10.81,12.45,80,1,true),M(0xffffff,.14,.42,{map:tex}),0,102.5,0)
 }
 for(let g of [bridge,quill,ram,table,slide])combine(g);
 return {quill,tip,ram,bridge,slide,trigger,part}
}

const aqua=0x00e4c9,blue=0x57bfff,amber=0xffa24e;
function makeWitnesses(root){
 const dims=group();root.add(dims);
 const ringGeo=new T.RingGeometry(.82,1,40);ringGeo.rotateX(-PI/2);
 const lineGeo=new T.CylinderGeometry(.205,.205,1,8);lineGeo.rotateX(PI/2);
 const markerGeo=new T.SphereGeometry(.79,14,10);
 const signal=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const dots=Array.from({length:16},()=>mesh(dims,markerGeo,signal(aqua)));
 const lines=Array.from({length:8},()=>mesh(dims,lineGeo,signal(aqua)));
 const pulse=mesh(dims,ringGeo,signal(aqua));
 const levelRings=Array.from({length:2},()=>mesh(dims,new T.TorusGeometry(47.94,.108,6,164).rotateX(PI/2),signal(blue,.45)));
 const plane=mesh(dims,new T.BufferGeometry().setFromPoints([datum(0),datum(1),datum(2)]).translate(0,-1.7,0),signal(aqua,.19));

 const v=V();
 function link(o,a,b,reset=true){
   o.position.lerpVectors(a,b,.5);
   o.scale.z=a.distanceTo(b);
   if(reset)o.lookAt(b)
 }
 return function pose(m,phase,verdict,p,checks){
   const ref=phase==='reference',face=phase==='datum',total=ref?4:face?3:16;
   const outcome=verdict==='pass'?aqua:verdict==='fail'?amber:blue;
   const color=m.count===total&&!face?outcome:aqua;
   for(let i=0;i<dots.length;i++){
     const o=dots[i];
     o.visible=i<m.count;
     if(!o.visible)continue;
     if(face)o.position.copy(datum(i)).y=15.35;
     else o.position.copy(polar(ref?49.63:48.1,i*PI/(ref?2:4),ref?0:i<8?8:-10,ref?master:0));
     o.material.color.setHex(color);
     o.material.opacity=!ref&&i<8&&p>.52?.62:1
   }
   plane.visible=face&&m.count===3;
   for(let i=0;i<lines.length;i++){
     const o=lines[i];
     const a=face?i:ref?i:i%4+8*Math.floor(i/4),b=face?(i+1)%3:ref?i+2:a+4;
     o.visible=face?i<3&&m.count===3:ref?i<2&&m.count>b:m.count>b;
     if(!o.visible)continue;
     link(o,dots[a].position,dots[b].position);
     const highlight=m.index===b||m.index===a||p>=.952;
     o.scale.x=o.scale.y=highlight?1.23:.85;
     const passed=!face&&!ref&&checks&&verdict!=='repeat'?checks[i]:undefined;
     const tint=passed==null?color:passed?aqua:amber;
     o.material.color.setHex(tint);
     if(passed!=null){
       dots[a].material.color.setHex(tint);dots[b].material.color.setHex(tint);
       if(!passed&&m.count===16)o.scale.x=o.scale.y=1.85
     }
     o.material.opacity=face?.83:highlight?.93:i<4&&p>.52?.3:.63;
   }
   pulse.visible=m.u>=.32&&m.u<.78;
   if(pulse.visible){
     v.copy(dots[m.index].position);
     pulse.position.copy(v);
     const fx=sat((m.u-.32)/.46);
     pulse.scale.setScalar(2.25+fx*4);
     pulse.material.opacity=1-fx;
     pulse.material.color.setHex(color)
   }
   for(let i=0;i<2;i++){
     const o=levelRings[i];
     o.visible=!face&&!ref&&m.count>8*i;
     o.position.y=i?-10:8;
     o.material.color.setHex(m.count===16?outcome:blue);
     o.material.opacity=i===0&&p>.52?.22:.61;
     o.geometry.setDrawRange(0,36*Math.floor(164*sat((m.count-8*i-1)/7)))
   }
 }
}
function cameraFor(phase,p,m,mode){
 const ref=phase==='reference',face=phase==='datum';
 const wide=mode==='wide',macro=mode==='macro',hero=mode==='hero';
 const point=m.point;
 let eye,target;
 if(wide){
    target=V(mix(-85,point.x,.25),44,0);
    eye=V(-213,315,398).add(target)
 }else if(ref){
    const start=1-ease(p,.014,.156),cross=ease(p,.825,.994);
    const angle=-.46+.19*ease(p,.12,.87);
    const d=69+start*138+cross*130+46*ease(p,.475,.785)*(1-cross);
    target=V(master+90*start+119*cross,6+26*start+12*cross,0);
    eye=target.clone().add(V(d*sin(angle),156+69*start+22*cross,d*cos(angle)));
 }else if(face){
    const a=ease(p,0,.194),b=ease(p,.836,1),yaw=-.27-.41*a+.33*b;
    target=V(-50*(1-a),18-3*b,0);
    const d=199-43*a-87*b;
    eye=target.clone().add(V(d*sin(yaw),178-29*a+16*b,d*cos(yaw)))
 }else{
    // Keep the contact visible along the far wall. In front the view climbs
    // almost vertically to see the lower plane over the near lip.
    const a=sat((p-(p>=.5?.536:.052))/.416);
    const rear=ease(a,.443,.693)*(1-ease(a,.82,1));
    const settle=ease(p,.935,1);
    const angle=-.393-.085*rear+.24*settle;
    const width=68-10*ease(p,.46,.51)+62*rear+73*settle;
    target=V(0,mix(15,7,ease(p,0,.13))-12*ease(p,.44,.55)+15*settle,0);
    eye=V(width*sin(angle),172-23*rear-19*ease(p,.445,.6)+31*settle,width*cos(angle));
    if(hero){
      target=V(0,11,-3);
      eye=V(-82,118,132);
    }
 }
 if(macro){
    const shot=point.clone();
    if(!face&&m.level!==0)shot.lerp(V(0,m.level,0),.2);
    const dir=eye.clone().sub(shot);
    const range=Math.min(dir.length(),face?108:98);
    target=shot;eye=target.clone().addScaledVector(dir.normalize(),range);
 }
 return {eye,target}
}
export function createGauge10(root){
 const {quill,ram,slide,bridge,trigger}=build(root),witness=makeWitnesses(root);
 let shot='scan',time=0,pose,defaultView;
 const ballShadow=hasCanvas?shade(root,0,-17.9,0,16,16,.68):null;

 function update({p=0,t=0,phase='scan',diameters,checks,verdict='pass',hero=false,master:measuredMaster=100}={}){
   shot=phase;time=sat(p);defaultView=hero?'hero':'';
   pose=trace({phase,p:time,diameters,measuredMaster});
   const q=pose.point;
   quill.position.copy(q);
   slide.position.set(q.x,0,q.z);
   bridge.position.z=q.z;
   trigger.color.setHex(pose.contact?0xfcffec:0x0adaad).multiplyScalar(pose.contact?2.42:1.07);
   if(ballShadow){
     ballShadow.position.set(q.x,phase==='datum'?15.09:phase==='reference'?-25.1:-17.94,q.z);
     ballShadow.visible=phase==='datum'?Math.abs(Math.hypot(q.x,q.z)-54)<4:phase==='reference'?Math.hypot(q.x-master,q.z)<48:Math.hypot(q.x,q.z)>17;
     const z=q.y-ballShadow.position.y;
     ballShadow.material.opacity=Math.max(0,.83-z/48);
     ballShadow.scale.setScalar(.43+Math.max(0,z)*.031);
   }
   // A valid reference check stays green even when the housing itself
   // fails. The control ring has its own ±4 µm example acceptance rule.
   const outcome=phase==='reference'?(Math.abs(measuredMaster-100)>.00400001?'fail':'pass'):verdict;
   witness(pose,phase,outcome,time,checks);
   return pose
 }
 function view(mode=defaultView){
    const plane=cameraFor(shot,time,pose,mode||defaultView);
    // The wide view shows the entire moving bridge. A macro lens looks
    // through its upper carriage, like a cutaway in an engineering film.
    const high=mode==='wide';
    ram.visible=slide.visible=high;
    return plane
 }
 update();
 return {update,view}
}
