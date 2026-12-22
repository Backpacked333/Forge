import * as T from 'three';
import {bays,tiles,titles} from './dispatch.js';

// Campus cutaway. The common pallet surface is 1.10 m above the slab.
// Hall-local drawing coordinates, Y up, view from +Z. Each bay index is
// shared with the order scheduler and the independently drawn workpieces.
const WHITE=0xe2e9ec, LIGHT=0xdee4e8, EDGE=0x98a9b5, DARK=0x15212b, BLACK=0x070f17,
      PEWTER=0x546572, TIN=0x96a9b1, GRAY=0x334653, MINT=0x0de4bf, AMBER=0xffb45c, ORANGE=0xf79847;
const a90=Math.PI/2,dual=[-1,1],mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep;
const hex=i=>i.toString().padStart(2,'0');

function texture(w,h,paint){
 if(typeof document==='undefined')return null;
 let el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);
 let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}

function deckArt(c,w,h){
 c.scale(64,64);c.translate(20,13.5);
 function fill(clr,x,z,s,d){c.fillStyle=clr;c.fillRect(x-s/2,z-d/2,s,d)}
 fill('#33414b',0,1.5,40,30);
 for(let i=-19;i<=19;i+=2)for(let j=-13;j<=16;j+=2){
   fill((i+j)%4?'#404e57':'#3d4c56',i,j,1.98,1.98);
   for(let k=0;k<8;k++)fill('#ffffff08',i-.97+.25*k,j,.012,1.94)
 }
 for(let b of bays){
   let {x,z}=b;
   for(let n=0;n<18;n++)fill('#02080e16',x+.07,z+.14,4.5+.08*n,4.3+.082*n);
   for(let side of dual){
     fill('#98a6a9',x+side*2.37,z-.05,.048,4.67);
     for(let i=0;i<7;i++)fill('#dab373',x+side*2.28,z+2.17+i*.18,.2,.085);
   }
   fill('#98a6a9',x,z+2.04,4.7,.046);
   fill('#13212a',x,z+2.71,1.66,1.41);
 }
 for(let s of dual)for(let j=-12;j<=13;j++){
   fill('#0b1219',s*19.04,j,.43,.98);
   fill('#b48d4e',s*19.04,j-.25,.29,.42);
   fill('#849295',s*19.41,j,.035,1.01);
 }
 for(let z of [-9,0,9]){
   fill('#17242c',0,z-2.94,37,.73);
   for(let q=0;q<3;q++)fill(q===0?'#20726c':'#556770',0,z-3.17+q*.23,37,.135);
   for(let k=-18;k<=18;k++)fill('#1b2833',k,z-2.94,.083,.65)
 }
}

function rollerArt(c,w,h){
 c.fillStyle='#1b2831';c.fillRect(0,0,w,h);
 c.strokeStyle='#758893';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
 c.fillStyle='#070f18';c.fillRect(20,20,216,216);
 for(let x=0;x<2;x++)for(let z=0;z<2;z++){
   c.save();c.translate(75+x*106,75+z*106);
   if(x===z)c.rotate(a90);
   for(let i=0;i<4;i++){
     let y=-48+25*i,g=c.createLinearGradient(0,y,0,y+18);
     g.addColorStop(0,'#263642');g.addColorStop(.37,'#c5d4de');g.addColorStop(.56,'#8997a1');g.addColorStop(1,'#151e28');
     c.fillStyle=g;c.fillRect(-46,y,92,18)
   }
   c.restore()
 }
 c.fillStyle='#65bbae';c.fillRect(25,242,48,7);c.fillRect(183,242,48,7);
}

function labelArt(c,w,h){
 c.fillStyle='#0b151b';c.fillRect(0,0,w,h);
 for(let i=0;i<32;i++){
   let y=i*128+64,b=bays[i];
   c.textAlign='left';c.textBaseline='middle';
   if(i<18){
     c.fillStyle='#ebf4f7';c.font='bold 89px Arial';c.fillText(b.id,22,y+3);
     c.fillStyle='#71d9d1';c.font='bold 45px Arial';c.fillText(titles[b.kind].toUpperCase(),180,y+3,645);
     c.fillStyle='#ebf4fa';c.font='bold 34px Arial';c.fillText('FORGE',855,y+1)
   }else if(i<27){
     c.fillStyle='#e6eef4';c.font='bold 89px Arial';c.fillText('HALL   '+hex(i-17),45,y+4);
     c.fillStyle='#388b88';c.fillRect(590,y-32,4,64);
     c.fillStyle='#98b7bc';c.font='bold 52px Arial';c.fillText('FORGE',741,y+4)
   }else{
     c.fillStyle='#effaff';c.font='bold 101px Arial';c.fillText('F O R G E',63,y+4);
     c.fillStyle='#47d3ba';c.font='bold 49px Arial';c.fillText('MOTION   /   02',614,y+4)
   }
 }
}

// Shared beveled industrial cabinet profile.
function cabinet(){
 const s=new T.Shape(),d=.057;
 s.moveTo(-.5+d,-.5);s.lineTo(.5-d,-.5);s.lineTo(.5,-.5+d);s.lineTo(.5,.5-d);s.lineTo(.5-d,.5);s.lineTo(-.5+d,.5);s.lineTo(-.5,.5-d);s.lineTo(-.5,-.5+d);s.closePath();
 return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).rotateX(-a90).translate(0,-.5,0)
}

export function createAtlas(scene){
 const root=new T.Group(),detail=new T.Group();
 root.name='FORGE / nine hall campus';scene.add(root);root.add(detail);
 const solid=(metalness,roughness,opts)=>new T.MeshStandardMaterial({metalness,roughness,...opts});
 const satin=solid(.37,.39),ceramic=solid(.27,.34),steel=solid(.67,.3),lamp=new T.MeshBasicMaterial({toneMapped:false});
 const cuboid=new T.BoxGeometry(),capped=cabinet(),shaft=new T.CylinderGeometry(.5,.5,1,10),fineShaft=new T.CylinderGeometry(.5,.5,1,20);
 const deck=solid(.36,.54,{map:texture(2560,1920,deckArt)}),roller=solid(.64,.38,{map:texture(256,256,rollerArt)});
 const color=new T.Color(),helper=new T.Object3D(),effects=[],fixed=[];
 let x0=0,z0=0;
 function draw(group,geo,material,cap=0){
   let temp=[],o;
   function create(n){
     o=new T.InstancedMesh(geo,material,n);o.count=0;
     if(cap){o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)}
     group.add(o)
   }
   function put(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
     if(!o){temp.push([x+x0,y,z+z0,w,h,d,c,rx,ry,rz]);return}
     helper.position.set(x+x0,y,z+z0);helper.rotation.set(rx,ry,rz,'YXZ');
     helper.scale.set(w,h,d);helper.updateMatrix();
     if(o.count>=o.instanceMatrix.count)throw Error('Atlas batch exceeded '+cap);
     o.setMatrixAt(o.count,helper.matrix);o.setColorAt(o.count++,color.setHex(c))
   }
   if(cap){
     create(cap);effects.push({start(){o.count=0},finish(){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}})
   }else fixed.push(()=>{create(temp.length);for(let args of temp)put(...args);temp=null});
   return put
 }
 const box=draw(root,cuboid,satin),cab=draw(root,capped,ceramic),rod=draw(root,shaft,steel),glow=draw(root,cuboid,lamp),
       under=draw(root,new T.PlaneGeometry(),deck),rollers=draw(root,new T.PlaneGeometry(),roller),
       trim=draw(detail,cuboid,satin),knob=draw(detail,fineShaft,steel),light=draw(detail,cuboid,lamp),
       move=draw(root,cuboid,satin,4200),spin=draw(root,shaft,steel,1350),status=draw(root,cuboid,lamp,2000),
       tracer=draw(detail,cuboid,lamp,250),precision=draw(detail,fineShaft,steel,200);
 const signVert=[],signUV=[];
 function label(index,x,y,z,w,h,flat=false){
   for(let n of [0,1,3,0,3,2]){
     let dx=((n&1)-.5),dy=((n>>1)-.5);
     signVert.push(x+x0+dx*w,y+(flat?0:h*dy),z+z0-(flat?h*dy:0));
     signUV.push(.5+dx,1-(index+.5-dy*.965)/32)
   }
 }
 const machines=[],bridges=[];
 function bank(h,b){
   let type=b.kind,i=h*18+b.i,n=b.i;
   let z=-1.99;
   machines.push({x:x0,z:z0,type,i,h,n});
   box(0,.175,0,4.23,.32,3.24,BLACK);
   cab(0,.623,0,4.57,.716,3.42,WHITE);
   box(0,.745,1.718,4.08,.363,.052,DARK);
   box(0,.34,1.72,4.12,.079,.033,PEWTER);
   label(n,0,.748,1.75,2.71,.33);
   box(0,.975,0,4.61,.136,3.53,DARK);
   box(0,1.055,0,4.26,.09,3.26,type==='inspect'?0x7b8d99:0x485766);
   for(let side of dual){
     box(side*2.24,1.034,0,.152,.172,3.49,EDGE);
     glow(side*1.81,.8,1.747,.281,.04,.014,0xb1e2fc);
     box(side*1.4,.256,2.54,.92,.49,.315,DARK);
   }
   // Input/output shelf in the mouth of the bay.
   box(0,.52,2.156,1.19,.91,.83,DARK);
   box(0,.982,2.15,1.254,.164,.835,TIN);
   box(0,1.081,2.15,1.164,.038,.826,GRAY);
   glow(0,.739,2.585,.86,.054,.029,0x5d8d98);
   if(type==='stock'){
     cab(0,1.89,z-.04,4.66,3.75,.78,GRAY);
     for(let k=0;k<4;k++){
       box(0,1.34+k*.59,z+.439,4.38,.114,.167,BLACK);
       for(let m=-2;m<=2;m++)box(m*.851,1.616+k*.59,z+.372,.764,.39,.288,(k+m)%3===0?TIN:WHITE)
     }
     box(0,3.822,z-.04,4.74,.28,.789,LIGHT);
     label(30,0,3.821,z+.359,1.67,.206)
   }else if(type==='cnc'||type==='metal'){
     cab(0,1.58,z,4.54,3.16,.745,DARK);
     for(let s of dual){
       cab(s*1.795,1.738,z+.025,.966,3.476,.736,WHITE);
       box(s*1.795,3.522,z,.78,.122,.59,GRAY);
       cab(s*2.233,1.404,-.398,.317,2.78,2.9,EDGE);
       box(s*2.243,1.919,-.217,.354,1.734,1.786,type==='cnc'?0xaabdc9:0x314e5a);
       glow(s*2.242,2.692,-.197,.371,.044,1.72,type==='metal'?ORANGE:0x8acbe3);
       rod(s*1.799,3.656,z,.51,.139,.51,BLACK);
     }
     cab(0,3.22,z,4.51,.391,.72,WHITE);
     box(0,2.136,z+.35,2.62,1.76,.09,BLACK);
     for(let l=0;l<6;l++)box(0,1.48+l*.245,z+.406,2.6,.063,.044,GRAY);
     label(30,0,3.22,z+.366,2.28,.281)
   }else if(type==='ship'||type==='laser'||type==='finish'){
     cab(0,.735,z,4.27,1.44,.62,PEWTER);
     box(0,1.45,z,4.17,.142,.56,BLACK);
     for(let j=-2;j<=2;j++)box(j*.757,1.783,z,.684,.63,.531,type==='ship'?0x928575:tinColor(j));
     for(let s of dual){
       box(s*2.26,1.232,0,.216,.41,3.25,LIGHT);
       box(s*2.26,1.45,0,.151,.071,3.28,BLACK);
       glow(s*2.258,1.462,0,.042,.026,3.177,type==='laser'?ORANGE:0x86c5db);
     }
   }else if(type==='polymer'){
      box(0,1.342,z,4.31,2.68,.643,DARK);
      for(let j=-2;j<=2;j++){
        rod(j*.83,2.437,z,.621,.314,.621,BLACK,a90);
        rod(j*.83,2.437,z+.233,.43,.202,.43,WHITE,a90);
        rod(j*.83,2.437,z+.331,.154,.07,.154,BLACK,a90)
      }
   }else if(type==='assembly'){
     box(0,1.144,z,4.37,2.24,.612,DARK);
     for(let j=-2;j<3;j++)cab(j*.827,1.45,z+.18,.744,1.11,.51,WHITE);
     for(let m of dual)rod(m*2,1.187,z,.704,.627,.704,WHITE)
   }else{
     cab(0,.74,z,4.425,1.435,.551,WHITE);
     box(0,1.35,z,4.22,.347,.512,BLACK)
   }
 }
 function tinColor(j){return j%2?GRAY:TIN}

 // Hall fixtures are baked into shared geometry batches. Close-range detail
 // is authored once in local space and recentered on the selected hall.
 for(let h=0;h<9;h++){
   let cx=(h%3-1)*42,cz=(Math.floor(h/3)-1)*34;
   x0=cx;z0=cz;
   box(0,-.18,1.5,39.94,.39,29.94,0x121d27);
   under(0,.019,1.5,40,30,1,0xffffff,-a90);
   box(0,.036,15.484,37,.037,1.802,0x101b23);
   label(18+h,-12.29,.059,15.505,10.74,1.37,true);
   for(let side of dual){
     box(side*19.79,.108,1.5,.365,.204,29.9,0x405560);
     box(0,.098,1.5+side*14.82,39.84,.17,.295,0x344655);
     for(let j=-4;j<=4;j++){
       glow(side*19.81,.215,1.5+j*3.257,.105,.024,2.955,0x69939b);
       glow(j*4.33,.191,1.5+side*14.82,4.053,.022,.063,0x6f8fa0)
     }
     for(let i=-3;i<=3;i++){
       let x=side*19.11,z=1.5+i*4.25;
       box(x,.36,z,.852,.695,1.58,GRAY);
       box(x,.735,z,.841,.077,1.39,EDGE);
       rod(x,.814,z,.63,.078,.63,BLACK);
       glow(x,.667,z+.799,.473,.036,.036,0x70c2c9);
     }
   }
   for(let x of [-18,-12,-6,0,6,12,18])box(x,.09,4,1,.18,20,BLACK);
   for(let z of [-4.5,4.5,13.5])box(0,.09,z,37,.18,2,BLACK);
   for(let tile of tiles){
     rollers(tile.x,.22,tile.z,.967,.967,1,0xffffff,-a90);
     // Thin cassette sidewalls remain visible at shallow angles.
     box(tile.x,.193,tile.z,.972,.042,.97,PEWTER)
   }
   for(let z of [-9,0,9])for(let x of [-12,0,12]){
     let id=bridges.length;bridges.push({x:cx+x,z:cz+z,n:id*2,id,h});
     for(let s of dual){
       let p=x+s*4.924;
       cab(p,.254,z+2.57,.638,.484,.683,DARK);
       box(p,1.839,z+2.57,.269,3.15,.354,EDGE);
       box(p,1.85,z+2.756,.157,3.07,.064,BLACK);
       box(p,.697,z+2.57,.354,.587,.444,GRAY);
       glow(p,.97,z+2.81,.27,.053,.045,0xd0945b);
     }
     box(x,3.343,z+2.57,10.35,.426,.464,LIGHT);
     box(x,3.157,z+2.57,10.47,.114,.532,GRAY);
     box(x,3.421,z+2.804,10.42,.193,.069,GRAY);
     box(x,3.57,z+2.54,10.31,.088,.28,BLACK);
     glow(x,3.25,z+2.816,10.19,.04,.031,0x8fb8c6);
   }
   for(let b of bays){
      x0=cx+b.x;z0=cz+b.z;bank(h,b)
   }
 }
 x0=z0=0;
 // The transfer trunk connects the halls via paired right-of-way spines.
 // Carriers are drawn separately from this function, using the same paths.
 for(let x of [-21,21]){
   box(x,.017,1.5,2.21,.369,98,BLACK);
   for(let side of dual){
     box(x+side*.444,.19,1.5,.851,.057,98,PEWTER);
     glow(x+side*.973,.219,1.5,.066,.031,98,0x4e8887)
   }
   for(let j=-46;j<50;j++)box(x,.22,j,1.75,.016,.04,DARK);
 }
 for(let z of [-15.5,18.5]){
   box(0,.003,z,124, .372,3.934,BLACK);
   for(let side of dual){
     box(0,.202,z+side*.907,124,.034,1.735,GRAY);
     glow(0,.222,z+side*1.841,124,.028,.097,0x61aaa3);
     for(let j=-60;j<62;j+=2)box(j,.223,z+side*1.51,1.31,.018,.136,TIN)
   }
   for(let x=-60;x<=60;x++)box(x,.211,z,.035,.016,2.68,BLACK);
   for(let x of [-21,21]){
      box(x,.232,z,2.034,.044,3.405,0x293e47);
      for(let side of dual)glow(x+side*.98,.26,z,.041,.012,3.12,MINT)
   }
 }
 // Dock bridges into adjacent halls.
 for(let x of [-21,21])for(let z of [-34,0,34]){
    for(let r of [-4.5,4.5,13.5]){
      for(let side of dual){
        box(x+side*1.701,.166,z+r,1.58,.108,1.94,GRAY);
        for(let k of dual)glow(x+side*1.712,.23,z+r+k*.872,1.523,.016,.035,0x78a8aa)
      }
    }
 }

 function dress(b){
    x0=b.x;z0=b.z;
    for(let s of dual){
       for(let j=-1;j<=1;j++){
         knob(s*2.218,1.13,j*1.285,.081,.032,.081,DARK);
         knob(s*2.218,1.156,j*1.285,.041,.013,.041,EDGE);
       }
       for(let m=0;m<5;m++)trim(s*1.69,.56+m*.037,1.752,.31,.014,.011,BLACK);
       trim(s*1.874,.645,1.767,.028,.31,.073,PEWTER);
       for(let k=0;k<7;k++)trim(s*1.863,.493+k*.139,-1.965,.483,.057,.3,DARK);
       for(let l=0;l<3;l++)light(1.584+s*.188,.87-l*.034,1.751,.032,.019,.008,l?0x467570:MINT);
       light(s*2.208,1.195,-1.527,.102,.018,.089,0x7a9c9e);
       for(let r of dual){
          trim(s*1.993,.546,r*1.713,.061,.425,.052,EDGE);
          trim(s*1.9,.081,r*1.517,.233,.128,.267,GRAY);
          knob(s*1.899,.072,r*1.515,.238,.103,.238,BLACK)
       }
    }
    for(let n=-3;n<=3;n++){
       knob(n*.157,1.042,2.151,.114,.772,.114,TIN,a90);
       trim(n*.157,.585,2.581,.103,.03,.012,EDGE)
    }
    if(b.kind==='stock'){
      for(let k=0;k<4;k++)for(let m=-2;m<=2;m++){
        trim(m*.851,1.618+k*.59,-1.466,.41,.116,.029,GRAY);
        trim(m*.851-.04,1.616+k*.59,-1.442,.25,.049,.021,WHITE)
      }
    }
    if(b.kind==='cnc'||b.kind==='metal'){
       for(let s of dual){
         for(let k=0;k<6;k++)trim(s*1.8,3.737,-2.187+k*.076,.423,.027,.032,GRAY);
         for(let j=0;j<9;j++)trim(s*1.815,1.813+j*.099,-1.582,.51,.041,.022,GRAY)
       }
    }
    for(let k=-7;k<8;k++){
       trim(.12*k,.368,1.746,.093,.026,.012,BLACK);
    }
    // Tower signal on the back right, with a dark separation between lenses.
    knob(2.072,2.084,-1.94,.129,1.44,.129,DARK);
    knob(2.072,2.714,-1.94,.173,.29,.173,BLACK)
 }
 for(let b of bays)dress(b);
 x0=z0=0;
 for(let x of [-12,0,12])for(let z of [-9,0,9]){
    for(let j=-17;j<18;j++){
       trim(x+.268*j,3.43,z+2.849,.019,j%4?.073:.156,.01,TIN);
       trim(x+.268*j,3.643,z+2.558,.11,.053,.21,PEWTER)
    }
    for(let s of dual){
       trim(x+4.919*s,1.804,z+2.74,.042,2.09,.121,TIN);
       for(let j=0;j<4;j++){
         knob(x+4.93*s+(j%2?.222:-.222),.502,z+2.564+(j<2?.211:-.211),.077,.049,.077,EDGE)
       }
    }
 }
 for(let ob of fixed)ob();
 const decalGeo=new T.BufferGeometry();
 decalGeo.setAttribute('position',new T.Float32BufferAttribute(signVert,3));
 decalGeo.setAttribute('uv',new T.Float32BufferAttribute(signUV,2));
 root.add(new T.Mesh(decalGeo,new T.MeshBasicMaterial({map:texture(1024,4096,labelArt)})));
 const transfers=Array(162).fill(null);

 function process(m,t,e,focus){
    const {type:k,i,h,n}=m;
    let run=!!e,own=!!e?.own,hero=!!e?.hero||own;
    const f=e?T.MathUtils.clamp((t-e.start)/Math.max(.01,e.end-e.start),0,1):0;
    let p=f*12,j=Math.min(11,Math.floor(p)),d=p-j;
    let u=j%3===2?smooth(d,.62,.97):smooth(d,.72,.97);
    const col=v=>Math.floor(v/3);
    const row=v=>col(v)%2===0?v%3:2-v%3;
    // Follow the 4 × 3 jig grid in a serpentine sequence, retracting between seats.
    let l=Math.min(11,j+1),x=mix(col(j),col(l),u)-1.5,z=mix(row(j),row(l),u)-1;
    if(!run){x=1.42;z=-1.17}
    let down=run?smooth(d,0,.19)*(1-smooth(d,.46,.65)):0;
    let light=own?AMBER:hero?MINT:run?0x95b5ca:0x34434d;
    status(0,.446,1.766,4.237,hero?.156:.059,.032,light);
    status(0,1.118,1.68,4.468,.04,.112,light);
    if(hero){
      for(let s of dual)status(s*2.359,1.125,0,.082,.044,3.467,light);
      status(0,.12,-2.575,4.69,.037,.139,light)
    }
    if(focus===h){
      tracer(2.072,2.805,-1.94,.141,.083,.151,light);
      tracer(.591,.623,2.575,.033,.137,.026,light)
    }
    if(k==='assembly'){
       // Paired elbow arms with a common vertical wrist tool.
       for(let s of dual){
          let tx=s===Math.sign(x)?x:s*1.49,tz=s===Math.sign(x)?z:-.74;
          let a=s*1.94,bz=-1.933,ex=(a+tx)*.5+s*.104,ey=3.244+.09*Math.sin(f*38),ez=(tz+bz)*.5;
          for(let [ax,ay,az,bx,by,bz2] of [[a,1.463,bz,ex,ey,ez],[ex,ey,ez,tx,2.319,tz]]){
            let dx=bx-ax,dy=by-ay,dz=bz2-az,len=Math.sqrt(dx*dx+dy*dy+dz*dz);
            move((ax+bx)/2,(ay+by)/2,(az+bz2)/2,.219,.249,len,WHITE,-Math.asin(dy/len),Math.atan2(dx,dz))
          }
          spin(ex,ey,ez,.447,.302,.447,GRAY,0,0,a90);
          spin(tx,2.306,tz,.316,.292,.316,DARK);
          spin(tx,2.071-.16*down,tz,.127,.331,.127,TIN)
       }
       return
    }
    if(k==='stock'){
       move(x,2.103,-1.443,.181,3.292,.19,LIGHT);
       move(x,1.914+f*1.473,-1.306,.765,.137,.31,BLACK);
       status(x,1.925+f*1.473,-1.14,.571,.037,.027,light);
       return
    }
    let tall=k==='cnc'||k==='metal'||k==='polymer';
    let y=tall?2.887:k==='inspect'?2.681:2.503;
    if(k==='ship')z=mix(-1.36,1.21,f);
    for(let s of dual)move(s*2.221,(y+1.272)/2,z,.206,y-1.054,.317,WHITE);
    move(0,y,z,4.628,.226,.33,k==='metal'||k==='laser'?GRAY:LIGHT);
    move(0,y+.121,z,4.33,.061,.188,DARK);
    status(0,y,z+.172,4.076,.034,.026,light);
    if(k==='ship'||k==='metal'){
      move(0,y-.218,z,4.129,.199,.161,BLACK);
      status(0,y-.337,z,3.946,.044,.093,k==='ship'?light:ORANGE);
      if(run)status(0,1.691,z,4.035,.018,.033,k==='metal'?ORANGE:0x77dbf3);
      if(k==='ship')return;
    }
    let hy=y-.477-down*(y-2.491);
    move(x,(y+hy)*.5,z,.283,y-hy+.144,.232,TIN);
    move(x,y+.041,z,.579,.443,.561,WHITE);
    move(x,y+.275,z,.411,.071,.41,GRAY);
    move(x,y+.06,z+.283,.431,.224,.041,BLACK);
    status(x,y+.056,z+.309,.314,.045,.024,light);
    let wide=k==='cnc'||k==='finish';
    spin(x,hy,z,wide?.397:.237,.363,wide?.397:.237,BLACK);
    spin(x,hy-.221,z,k==='finish'?.526:.158,.109,k==='finish'?.526:.158,TIN);
    if(k==='cnc'||k==='inspect')spin(x,hy-.314,z,.063,.136,.063,k==='inspect'?0xf39783:EDGE);
    if(focus===h){
       precision(x,hy+.134,z,.414,.048,.414,EDGE);
       precision(x,hy-.157,z,.246,.057,.246,PEWTER);
       for(let s of dual)tracer(x+s*.129,y+.039,z+.311,.028,.034,.028,LIGHT)
    }
    if(run&&(k==='laser'||k==='metal'||k==='polymer')){
       let lower=1.594;
       status(x,(lower+hy-.263)/2,z,.022,hy-.263-lower,.022,k==='polymer'?MINT:ORANGE);
       status(x,lower+.053,z,.11,.056,.112,0xffedb9)
    }
 }
 // The approach and release use the same timed window as the carrier itself.
 // Decelerate the empty carriage as it approaches the correct station. Where
 // approach and departure overlap, interpolate between their actual endpoints.
 function distance(e){return e?Math.max(0,e.pre||0,e.post||0):2}
 function bridge(b,t,sample){
   x0=b.x;z0=b.z;
   let m=b.n,e=sample[m],f=sample[m+1],a=transfers[m],c=transfers[m+1];
   let left=distance(a),right=distance(c),g=Math.min(left,right);
   let transfer=left<=right?a:c;
   let approach=1-smooth(left,.36,1.75),exit=1-smooth(right,.36,1.75);
   let idle=3*Math.sin(t*.028+b.id*2.248);
   let between=mix(-3,3,smooth(left/(left+right||1),.09,.91));
   let x=mix(mix(idle,-3,approach),mix(3,between,approach),exit);
   let p=transfer?.p??0,weight=1-smooth(g,0,.44);
   let z=mix(2.586,2+2*p,weight);
   let y=mix(2.016+.09*Math.sin(t*.041+b.id),mix(1.1,.22,p)+Math.sin(p*Math.PI)+.476,weight);
   let tint=(transfer?sample[transfer.n]:e?.hero?e:f)?.hero?MINT:g<=0?0xf7c780:0x9cb4bf;
   move(x,3.482,2.57,.977,.746,.849,DARK);
   move(x,3.581,2.587,.917,.567,.863,WHITE);
   move(x,3.561,3.025,.811,.429,.044,GRAY);
   status(x,3.49,3.057,.608,.059,.046,tint);
   move(x,3.88,2.57,.684,.15,.62,TIN);
   move(x,2.99,(z+2.57)*.5,.341,.196,Math.abs(z-2.57)+.327,GRAY);
   spin(x,2.814,z,.261,.39,.261,WHITE);
   spin(x,(2.75+y)/2,z,.134,2.75-y,.134,TIN);
   move(x,y+.053,z,.878,.168,.427,WHITE);
   for(let s of dual)move(x+s*(transfer?.442:.335),y-.069,z,.078,.31,.386,DARK);
   status(x,y+.044,z+.223,.594,.045,.025,tint)
 }
 function update(t,sample,focus=-1){
   for(let batch of effects)batch.start();
   detail.visible=focus>=0;
   if(detail.visible)detail.position.set((focus%3-1)*42,0,(Math.floor(focus/3)-1)*34);
   transfers.fill(null);
   if(sample?.transfers)for(let e of sample.transfers)if(e&&distance(e)<distance(transfers[e.n]))transfers[e.n]=e;
   for(let m of machines){
     x0=m.x;z0=m.z;
     process(m,t,sample?.[m.i],focus)
   }
   for(let b of bridges)bridge(b,t,sample||[]);
   for(let batch of effects)batch.finish()
 }
 update(0,[]);
 return {root,update}
}
