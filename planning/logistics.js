// Archival stores, material shuttle, label-and-verify line and polymer cell.
// Units are metres. All motion follows a deterministic compressed process clock.
// One atlas for all printed ink. Labels inherit the station lighting and
// merge into one draw call per rigid assembly. No remote fonts or photographs.
let plantAtlas;
function printedInk(T){
  if(plantAtlas)return plantAtlas;
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
  const p=canvas.getContext('2d');
  if(!p||!p.fillText||!p.fillRect||!p.save||!p.translate||!p.restore)return null;
  const dk='#132434', white='#f5f8f6', grey='#c3cfd0', warn='#ffc233', mint='#6afce1';
  let seed=55851;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const fill=(x,y,w,h,c=dk)=>{p.fillStyle=c;p.fillRect(x,y,w,h)};
  function txt(msg,x,y,h,c=dk,w=482){
    p.fillStyle=c;p.font='bold '+h+'px Arial';p.fillText(msg,x,y,w);
  }
  function bars(x,y,w,h){
    let a=x;while(a<x+w-9){
      const n=2+Math.floor(rnd()*6);fill(a,y,n,h);a+=n+2+Math.floor(rnd()*6)
    }
  }
  function matrix(x,y,d){
    fill(x,y,d,d,white);const a=d/19;
    for(let j=1;j<=17;j++)for(let k=1;k<=17;k++){
      if(k===1||j===17||(k===17?j%2:j===1?k%2:rnd()>.5))
        fill(x+k*a,y+j*a,a+.2,a+.2);
    }
  }
  const tile=(i,bg,f)=>{p.save();p.translate((i%4)*512,Math.floor(i/4)*256);if(bg)fill(0,0,512,256,bg);f();p.restore()};
  tile(0,null,()=>{
    txt('FORGE',10,94,92,dk,296);fill(15,115,282,7);
    txt('PRECISION  /  COMPONENTS',14,156,20,dk,284);
    txt('F-204     REV C',15,219,33);
    fill(331,30,167,171,white);bars(342,45,145,68);
    txt('WO  204',344,147,25);txt('LOT  012',344,183,23);
  });
  tile(1,null,()=>{
    for(let i=0;i<2;i++){
      const x=60+i*84;fill(x,99,18,92);
      for(let j=0;j<28;j++)fill(x+8-j,72+j*1.38,2*j+1,2);
    }
    fill(30,194,170,7);txt('THIS SIDE UP',32,232,21);
    txt('KEEP DRY',279,137,34);txt('DO NOT DROP',278,177,27);fill(278,192,204,7);
  });
  tile(2,white,()=>{
    fill(0,0,99,77);txt('F',27,64,66,white);txt('FORGE    /    OUTBOUND',114,45,32);
    txt('ROUTE  01    PRIORITY',116,70,19);fill(0,81,512,5);
    txt('WO-204    12 PCS',14,133,40);txt('ADAPTER      F-204     REV C',16,160,19);
    bars(14,172,373,65);matrix(388,105,117);
    txt('F2  04  C',404,241,18);
  });
  tile(3,white,()=>{
    fill(0,0,512,71);txt('F  /  MATERIAL CONTROL',17,53,40,white);
    bars(14,91,480,96);txt('LOT     A   046    /    STOCK',15,236,37);
  });
  tile(4,dk,()=>{
    fill(0,0,17,256,warn);txt('F  /  SHUTTLE',39,109,65,white);
    txt('MATERIAL   TRANSFER',42,164,35,white);fill(41,195,169,14,mint);
    for(let j=0;j<3;j++)fill(222+17*j,195,10,14,white);
  });
  tile(5,warn,()=>{
    txt('CAUTION',19,73,67);fill(16,87,480,8);
    txt('MOVING  CARRIAGE',16,153,46);txt('KEEP  CLEAR',18,218,53);
  });
  tile(6,grey,()=>{
    txt('FORGE    /    AM-01',16,67,55);fill(14,86,481,6);
    txt('THERMAL EXTRUSION',18,137,31);
    txt('HEAD  /  T01',16,198,44);matrix(364,105,137);
    txt('SERVICE    0143',19,231,20);
  });
  tile(7,null,()=>{
    txt('CAUTION   /   HOT  SURFACE',14,161,52,dk);fill(15,75,478,9);fill(15,190,478,9)
  });
  tile(8,white,()=>{
    fill(0,0,512,81,dk);txt('F   /   TRANSFER',17,60,47,white);
    txt('F-204     REV C',16,144,45);bars(16,164,337,76);matrix(363,93,145)
  });
  tile(9,null,()=>{
    txt('FORGE',7,113,104,white);txt('MATERIALS    /    A',10,192,56,white);
  });
  tile(10,null,()=>{
    for(let i=0;i<4;i++){
      fill(i*128+3,0,119,248,dk);
      for(let j=0;j<64;j++)fill(i*128+13+(j%32)*1.72,j*3.875,33,4,warn)
    }
  });
  tile(11,null,()=>{
    txt('F  /  204',10,103,97);txt('CNC   02  +  04',14,178,53);
    fill(15,201,452,9)
  });
  // Break up the ink at the scale of fibre and thermal print.
  p.globalCompositeOperation='destination-out';
  for(let i=0;i<25500;i++)fill(rnd()*2048,rnd()*768,1.35,1.7,'rgba(0,0,0,.28)');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;
  plantAtlas=new T.MeshStandardMaterial({map,roughness:.73,metalness:.03,alphaTest:.44,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1});
  return plantAtlas;
}
export function logistics(ctx, parent, id) {
  const { T, box:B, cyl:C, mat:M, label:L, group:G, tube, part }=ctx;
  const PI=Math.PI, half=PI/2, s=[-1,1], A=parent;
  const ivory=M(0xe5ecf0,.25,.33), frost=M(0xb9c9d2,.4,.4),
    black=M(0x111b26,.19,.48), rubber=M(0x101923,.04,.72), blue=M(0x39566c,.44,.39),
    gray=M(0x677e8d,.54,.38), chrome=M(0xa6bdcb,.76,.27), alloy=M(0xd5e1e7,.72,.27),
    ink=M(0x223440,.38,.39), amber=M(0xffb324,.25,.31), orange=M(0xf37920,.28,.33),
    hot=M(0xff6126,.09,.26,1.25), cyan=M(0x29def5,.07,.25,1.25), teal=M(0x069bab,.15,.38),
    led=M(0xb1f6ff,.14,.23,1.3), gold=M(0xffbc22,.15,.34,1.15), red=M(0xfe3831,.15,.3,1.3),
    ply=M(0xb88b5c,.04,.76), pale=M(0xc89f6a,.04,.8), kraft=M(0xb78450,.025,.77),
    cardboard=M(0xc69660,.025,.76), adhesive=M(0xe3bd80,.03,.38);
  const mod=(x,m)=>((x%m)+m)%m, clamp=n=>Math.min(1,Math.max(0,n));
  const ease=n=>{n=clamp(n); return n*n*(3-2*n)};
  const rig=(...args)=>{const g=G(...args);g.userData.rigid=true;return g};
  const dyn=o=>{o.userData.dynamic=true;return o};
  const wheel=(p,x,y,z,r,h,m,axis='z',n=16)=>{
    const q=C(p,x,y,z,r,h,m,n);
    if(axis==='z')q.rotation.x=half; else if(axis==='x')q.rotation.z=half;
    return q;
  };
  const tags=printedInk(T);
  function decal(p,i,x,y,z,w,h,yaw=0,tilt=0){
    if(!tags)return;
    const plane=new T.PlaneGeometry(w,h),uv=plane.attributes.uv;
    for(let j=0;j<4;j++){
      uv.setXY(j,((i%4)*512+3+uv.getX(j)*506)/2048,1-(Math.floor(i/4)*256+253-uv.getY(j)*250)/1024)
    }
    const o=new T.Mesh(plane,tags);o.receiveShadow=true;
    o.position.set(x,y,z);o.rotation.set(tilt,yaw,0,'YXZ');p.add(o);
  }
  const mark=(p,x,y,z,w,h,bg=ivory)=>{
    if(tags){decal(p,3,x,y,z+.002,w,h);return}
    B(p,x,y,z,w,h,.006,bg);
    for(let i=0;i<12;i++)B(p,x+w*((i+.5)/13-.46),y+.05*h,z+.004,w*([.046,.017,.029,.058,.024][i%5]),.66*h,.003,black);
    B(p,x-w*.16,y-h*.36,z+.004,w*.58,h*.066,.003,ink);
  };
  const leg=(p,x,z,h,w=.075)=>{
    C(p,x,.028,z,w*.92,.054,rubber,14); C(p,x,.079,z,w*.34,.055,chrome,12);
    B(p,x,h/2+.046,z,w,h-.094,w,blue);
  };
  const pallet=(p,x,y,z,w=1.18,d=.92)=>{
    const g=G(p,x,y,z);
    for(let j=-1;j<=1;j++){
      B(g,j*(w-.14)/2,.013,0,.14,.026,d,ply);
      B(g,j*(w-.14)/2,.066,0,.087,.08,d,pale);
    }
    for(let j=0;j<7;j++)B(g,0,.121,(j-3)*d/7,w,.03,d/8.6,j%2===0?ply:pale);
    return g;
  };
  const carton=(p,x,y,z,w=.64,h=.405,d=.48,shade=cardboard)=>{
    const g=G(p,x,y,z);
    B(g,0,h/2,0,w,h,d,shade,.012);
    B(g,0,h+.001,0,w,.004,d*.13,adhesive);
    B(g,0,h+.0035,0,w,.002,.004,kraft);
    for(const a of s)B(g,a*(w/2+.001),h*.86,0,.004,h*.26,d*.13,adhesive);
    B(g,0,h*.932,d/2+.001,w-.016,.006,.002,kraft);
    if(tags){
      decal(g,0,0,h*.492,d/2+.0025,w*.89,h*.68);
      decal(g,0,0,h*.49,-d/2-.0025,w*.85,h*.628,PI);
      for(const a of s){
        decal(g,1,a*(w*.5+.003),h*.329,0,d*.71,h*.46,a*half);

        B(g,0,h*.067,a*(d*.5+.001),w-.03,.002,.002,kraft);
        B(g,0,h+.001,a*(d*.5-.021),w-.044,.002,.002,kraft);
      }
      return g;
    }
    B(g,-w*.34,h*.33,d/2+.004,w*.165,h*.255,.006,ink);
    B(g,-w*.353,h*.33,d/2+.008,w*.026,h*.157,.004,ivory);
    for(const a of [0,1])B(g,-w*.327,h*(.39-a*.061),d/2+.008,w*(.081-a*.022),h*.03,.004,ivory);
    mark(g,w*.226,h*.565,d/2+.005,w*.344,h*.246);
    return g;
  };
  const beacon=(p,x,y,z)=>{
    C(p,x,y+.055,z,.034,.11,chrome,16);
    C(p,x,y+.12,z,.05,.026,black,16);
    const b=dyn(C(p,x,y+.185,z,.047,.112,cyan,16));
    C(p,x,y+.25,z,.05,.023,black,16);
    return b;
  };
  // Preserve current tool position through a stop. Scrubbing can also reverse motion.
  const timed=(draw,bulb)=>{
    let last,elapsed=0,was='run';
    return (t,state='run')=>{
      if(last===undefined)elapsed=t;
      else if(state==='run'&&was==='run')elapsed+=t-last;
      last=t;was=state;
      if(bulb)bulb.material=state==='run'?cyan:state==='fault'?red:state==='off'?ink:gold;
      draw(elapsed,state);
    };
  };
  if(id==='agv'){
    B(A,0,.136,0,.817,.181,1.187,rubber,.068);
    B(A,0,.221,0,.85,.09,1.224,black,.038);
    B(A,0,.299,0,.826,.149,1.195,orange,.043);
    B(A,0,.38,0,.795,.053,1.16,amber,.022);
    for(const a of s){
      for(const b of s){
        wheel(A,a*.368,.096,b*.343,.094,.085,rubber,'x');
        wheel(A,a*.41,.096,b*.343,.064,.012,gray,'x');
        wheel(A,a*.419,.096,b*.343,.038,.009,black,'x');
        B(A,a*.339,.223,b*.592,.109,.026,.044,cyan,.007);
        B(A,a*.418,.293,b*.378,.008,.03,.157,ivory);
      }
      B(A,a*.417,.298,0,.007,.063,.393,ink);
      for(let j=-4;j<=4;j++)B(A,a*.422,.299,j*.039,.004,.044,.012,black);
      B(A,0,.301,a*.599,.385,.101,.034,ink,.014);
      B(A,0,.291,a*.618,.254,.045,.012,black);
      B(A,0,.317,a*.624,.213,.009,.004,cyan);
      C(A,a*.311,.424,.472,.032,.031,hot,14);
      B(A,a*.38,.501,0,.033,.109,.96,gray,.007);
      B(A,0,.501,a*.468,.724,.104,.028,frost);
    }
    B(A,0,.435,0,.701,.062,.926,black,.018);
    B(A,0,.47,0,.75,.037,.934,chrome,.012);
    B(A,0,.496,0,.716,.017,.896,black,.006);
    for (const x of [-.177,.177]) for (let j=-1;j<=1;j++)part(A,x,.548,j*.279,true);
    // Tray retention clips and optical ranging windows on both approaches.
    B(A,0,.5,.488,.09,.048,.014,cyan);
    for(const a of s){
      decal(A,4,a*.399,.508,.012,.19,.084,a*half);
      decal(A,8,-.204*a,.505,.484*a,.143,.071,a===1?0:PI);
      decal(A,11,.194*a,.504,.484*a,.139,.07,a===1?0:PI);
      for(const v of s){
        B(A,a*.363,.493,v*.399,.07,.091,.074,ink);
        B(A,a*.369,.544,v*.4,.048,.015,.066,amber);
        C(A,a*.369,.553,v*.4,.009,.004,black,6);
        B(A,a*.312,.226,v*.616,.092,.015,.005,led);
        wheel(A,a*.087,.287,v*.626,.016,.005,gray,'z',10);
        wheel(A,a*.087,.287,v*.629,.011,.002,teal,'z',10);
        B(A,a*.422,.296,v*.272,.005,.062,.066,black);
        B(A,a*.425,.296,v*.272,.005,.038,.037,cyan);
        wheel(A,a*.424,.094,v*.343,.02,.005,chrome,'x',6);
      }
    }
    return ()=>{};
  }
  if(id==='stores'){
    const beam=M(0xf28c22,.3,.4), upright=M(0x365467,.48,.39);
    const bin=[M(0x307b89,.19,.46),M(0x6c8495,.15,.5),M(0x41668f,.21,.45)];
    for(const a of s){
      for(const zz of [-2.015,0,2.015]){
        B(A,a*1.426,.055,zz,.206,.11,.188,ink);
        B(A,a*1.426,2.072,zz,.102,4.1,.109,upright);
        for(let j=0;j<19;j++)B(A,a*1.426,.24+j*.207,zz+.056,.035,.063,.004,black);
        B(A,a*1.428,.294,zz,.157,.476,.145,amber,.015);
        B(A,a*1.428,.421,zz,.161,.062,.147,black);
      }
      for (const b of s) {
        for(let j=0;j<4;j++){
          const brace=B(A,a*1.422,.661+.99*j,b*1.01,.045,2.17,.052,blue);
          brace.rotation.x=(j%2?1:-1)*b*1.137;
        }
        B(A,a*1.434,.035,b*2.19,.206,.064,.196,black);
        C(A,a*1.434,.392,b*2.19,.072,.694,amber,18);
        for(let i=0;i<2;i++)C(A,a*1.434,.475+i*.15,b*2.19,.073,.067,ink,18);
      }
    }
    for(let row=0;row<4;row++){
      const h=.238+.99*row;
      for(let j=-2;j<=2;j++){
        const z=j*1.01;
        B(A,0,h-.066,z,2.796,.13,.092,beam);
        B(A,0,h-.125,z,2.79,.015,.104,orange);
        if(j===2){
          for(const a of s){
            B(A,a*.73,h-.065,z+.05,.338,.093,.008,ivory);
            L(A,'A'+(row+1)+' / 0'+(a<0?'1':'2'),a*.73,h-.065,z+.056,.279,.061,'#122b39');
            for(let n=0;n<2;n++)wheel(A,a*(1.33-.077*n),h-.063,z+.05,.018,.015,chrome,'z',6);
          }
        }
      }
      for(const a of s){
        B(A,a*1.41,h-.1,0,.083,.084,4.02,upright);
        B(A,a*.76,h-.066,0,.052,.074,4.02,gray);
      }
      for(let k=0;k<4;k++){
        for(const a of s){
          const g=G(A,a*.697,h,(k-1.5)*1.008);
          if (k<2)g.rotation.y=PI;
          if(k===1||k===2){
            B(g,0,.069,0,1.24,.137,.918,ply);
            B(g,0,.39,0,1.14,.502,.86,(k+row)%2?gray:bin[row%3]);
            continue;
          }
          pallet(g,0,0,0,1.23,.918);
          const kind=(row+(a===-1?1:0)+(k===0?2:0))%4;
          if(kind===0){
            for(let t=0;t<5;t++){
              const hh=.191+t*.105;
              B(g,0,hh,0,1.11,.097,.833,t%2?alloy:chrome);
              B(g,0,hh+.014,.419,1.113,.018,.005,frost);
            }
            for(const b of s){
              B(g,b*.36,.406,0,.042,.541,.847,ink);
              B(g,b*.36,.46,.428,.045,.051,.013,chrome);
            }
            mark(g,0,.444,.429,.216,.091);
          }else if(kind===1){
            for(const b of s)for(let j=0;j<2;j++){
              const gg=G(g,b*.29,.151+j*.31,0),m=bin[(row+(b>0?1:0)+j)%3];
              B(gg,0,.145,0,.551,.286,.859,m,.015);
              B(gg,0,.274,0,.569,.05,.885,m);
              B(gg,0,.302,0,.529,.014,.842,ink);
              B(gg,0,.213,.432,.239,.048,.015,black);
              for(const v of s)B(gg,v*.231,.125,.429,.017,.232,.013,m);
              mark(gg,0,.105,.437,.21,.094);
            }
          }else if(kind===2){
            for(let i=0;i<3;i++)for(let j=0;j<6-i%2;j++){
              const xx=(j-2.5+(i%2)*.5)*.18, yy=.228+i*.155;
              wheel(g,xx,yy,0,.088,.838,alloy,'z');
              wheel(g,xx,yy,.418,.059,.006,ink,'z');
            }
            for (const b of s)B(g,b*.554,.29,0,.037,.309,.82,ply);
            B(g,0,.682,0,1.147,.056,.825,ply);
            // Steel banding cinched to the timber frame, with clipped seals.
            for(const b of s){
              B(g,b*.302,.718,0,.037,.012,.87,blue);
              for(const d of s)B(g,b*.302,.407,d*.433,.037,.611,.013,blue);
              B(g,b*.302,.422,.444,.047,.068,.012,alloy);
            }
          }else{
            for (const b of s)for(let j=0;j<3;j++){
              const o=G(g,b*.285,.139+j*.168,0);
              B(o,0,.08,0,.535,.159,.831,j%2?frost:chrome);
              B(o,0,.15,.418,.529,.008,.007,ivory);
              B(o,.109,.08,.418,.032,.161,.019,teal);
              if(!j)mark(o,-.091,.085,.418,.198,.078);
            }
          }
        }
      }
    }
    for(const a of s){
      B(A,0,4.077,a*2.02,2.798,.1,.085,blue);
      // End-of-aisle stencils and foot guards.
      B(A,a*1.484,3.774,.892,.031,.516,1.171,ink);
      decal(A,9,a*1.505,3.774,.882,.81,.406,a*half);
      for(const v of s){
        B(A,a*1.507,3.774,.892+v*.501,.014,.384,.037,amber);
        for(let j=0;j<4;j++){
          const h=.246+j*.99;
          wheel(A,a*1.485,h,v*2.018,.025,.017,chrome,'x',6);
          wheel(A,a*1.419,h,v*2.076,.021,.02,chrome,'z',6);
        }
      }
    }
    B(A,0,4.096,2.076,1.697,.262,.045,ink,.016);
    L(A,'A    /    MATERIAL BANK',0,4.099,2.103,1.48,.145,'#e7f8ff');
    for (const x of [-1.06,1.06])B(A,x,4.07,2.08,.321,.039,.044,led);
    return ()=>{};
  }
  if(id==='dock'){
    const z=.645, belt=.906, pitch=1.25;
    // Isolated roller bed, through-axis drives and low parcel guides.
    for(const x of [-2.71,-1.51,0,1.51,2.71]){
      for(const a of s)leg(A,x,z+a*.361,.798,.092);
      B(A,x,.233,z,.085,.065,.756,blue);
      B(A,x,.757,z,.111,.064,.814,ink);
    }
    B(A,0,.788,z,5.89,.067,.778,black);
    for(let j=-29;j<=29;j++)wheel(A,j*.0985,.862,z,.044,.747,j%3?chrome:alloy,'z',14);
    for (const a of s){
      B(A,0,.819,z+a*.412,5.935,.147,.087,ivory,.014);
      B(A,0,.766,z+a*.458,5.876,.025,.013,amber);
      B(A,0,.969,z+a*.338,5.824,.032,.026,chrome);
      for(let j=-8;j<=8;j++){
        wheel(A,.336*j,.837,z+a*.46,.018,.014,gray,'z',8);
        if(j%2===0){
          B(A,.336*j,.902,z+a*.384,.052,.129,.031,ink);
          B(A,.336*j,.958,z+a*.359,.052,.036,.072,ink);
        }
      }
      B(A,a*2.659,.564,z,.388,.338,.59,blue,.027);
      wheel(A,a*2.656,.566,z+.331,.133,.106,ink);
      for(let j=-2;j<=2;j++)B(A,a*2.656,.566+j*.034,z+.387,.164,.011,.009,gray);
    }
    B(A,0,.533,z+.367,5.521,.062,.064,blue);
    // Covered induction and outbound tunnel hoods hide the carton loop.
    for(const a of s){
      const g=G(A,a*2.506,0,z);
      for(const v of s)B(g,0,1.222,v*.417,1.011,.692,.095,ivory,.02);
      B(g,0,1.597,0,1.03,.101,.939,ivory,.021);
      for(const v of s)B(g,-a*.503,1.224,v*.405,.051,.676,.112,ink,.009);
      B(g,-a*.503,1.533,0,.055,.074,.924,ink);
      B(g,-a*.526,1.46,0,.034,.046,.662,led);
      B(g,0,1.257,.475,.863,.275,.022,ink,.015);
      L(g,a<0?'INDUCT  ›':'SHIP  ›',0,1.263,.491,.651,.122,'#f4f8fc');
      for(let j=-3;j<=3;j++)B(g,j*.114,1.653,.035,.052,.013,.421,blue);
      for(let j=0;j<3;j++)B(g,.256-j*.083,1.032,.473,.037,.073,.013,amber).rotation.z=-.47;
      // Rear face within each hood, outboard of the loop.
      B(g,a*.47,1.214,0,.037,.63,.79,black);
      for(let j=-3;j<=3;j++)B(g,a*.437,1.208,j*.104,.021,.583,.091,ink);
    }
    // Print-and-apply head. The upper platen waits while the conveyor indexes.
    for(const a of s){
      const x=a*.419;
      B(A,x,1.338,z-.443,.096,1.437,.137,blue);
      B(A,x,1.506,z-.368,.044,.926,.026,chrome);
      B(A,x,1.934,z-.107,.104,.161,.848,frost,.014);
      B(A,x,1.938,z+.328,.12,.181,.036,ink);
      B(A,x,1.949,z+.351,.078,.045,.018,cyan);
      wheel(A,x+.041*a,1.827,z-.378,.019,.019,chrome,'x',10);
    }
    B(A,0,1.947,z,.825,.226,.529,ivory,.026);
    B(A,0,1.95,z+.269,.722,.155,.015,ink);
    L(A,'PRINT   /   APPLY',0,1.948,z+.28,.529,.079,'#e9f4f9');
    B(A,0,1.804,z,.462,.07,.291,black,.014);
    B(A,0,2.146,z,.37,.213,.38,blue,.028);
    C(A,0,2.339,z,.105,.208,ink,24);
    C(A,0,2.451,z,.085,.021,chrome,24);
    for(const a of s)C(A,a*.135,2.174,z+.132,.023,.248,chrome,14);
    // Keyed roll hub rotates in proportion to the web advance.
    const labelSpool=rig(A,-.691,1.953,z-.007);
    for(let j=0;j<3;j++){
      const u=2*PI*j/3;
      B(labelSpool,.048*Math.cos(u),.048*Math.sin(u),.013,.041,.014,.012,ink).rotation.z=u;
      wheel(labelSpool,.114*Math.cos(u),.114*Math.sin(u),-.005,.008,.007,gray,'z',10);
    }
    for(const r of [.177,.202]){
      const rim=new T.Mesh(new T.TorusGeometry(r,.0026,4,42),frost);
      rim.position.set(-.691,1.953,z-.014);
      A.add(rim);
    }
    // Supply roll and brake.
    wheel(A,-.691,1.953,z-.112,.226,.191,ivory,'z',28);
    wheel(A,-.691,1.953,z-.112,.078,.219,ply,'z',20);
    wheel(A,-.691,1.953,z-.188,.045,.422,ink);
    B(A,-.562,1.764,z-.105,.256,.011,.172,ivory).rotation.z=.228;
    B(A,-.527,1.943,z-.348,.41,.125,.064,ink,.015);
    tube(A,[[.041,2.416,z],[.254,2.485,z-.095],[.42,2.242,z-.221],[.467,1.805,z-.474],[.457,1.083,z-.486]],.017,black);
    // Regulator, two pneumatic circuits and loom to the moving label head.
    B(A,.306,2.151,z+.123,.146,.202,.121,gray,.008);
    for (const x of [.271,.345]){
      C(A,x,2.263,z+.118,.022,.049,chrome,10);
      C(A,x,2.283,z+.118,.024,.019,blue,10);
      tube(A,[[x,2.287,z+.118],[x+.084,2.373,z+.08],[.531,2.326,z-.009],[.547,1.936,z-.108],[.449,1.59,z-.455]],.009,x>.3?teal:ink);
    }
    wheel(A,.304,2.15,z+.193,.058,.031,ink,'z',18);
    wheel(A,.304,2.15,z+.211,.05,.008,ivory,'z',18);
    B(A,.316,2.159,z+.218,.047,.005,.005,orange).rotation.z=.52;
    for(let n=0;n<9;n++){
      const u=(-.72+n*.572);
      B(A,.304+.04*Math.cos(u),2.15+.04*Math.sin(u),z+.218,.01,.004,.004,black).rotation.z=u
    }
    for(const a of s){
      B(A,a*1.369,.719,z+.37,.223,.066,.084,ink);
      decal(A,10,a*1.369,.718,z+.416,.192,.046);
      for(const h of [1.915,1.987])wheel(A,a*.319,h,z+.278,.011,.009,gray,'z',6);
    }
    const press=rig(A,0,0,z);
    B(press,0,0,0,.362,.026,.284,rubber,.008);
    B(press,0,.036,0,.389,.053,.318,chrome,.011);
    B(press,0,.091,0,.305,.067,.274,amber,.014);
    for(const x of [0,.124,-.124])C(press,x,.296,0,x===0?.05:.017,.396,chrome,16);
    for(const a of s)for(const v of s){
      C(press,a*.157,.073,v*.124,.013,.025,gray,6);
    }
    decal(press,10,0,.093,.142,.26,.052);
    const light=beacon(A,.364,2.019,z-.216);
    const packLight=dyn(B(A,0,1.514,z-.362,.362,.018,.019,cyan));
    // Twin readers and a visible fan of light just above the carton.
    const scanner=G(A,1.25,0,z);
    for(const a of s){
      B(scanner,0,1.265,a*.393,.102,.783,.094,ink,.01);
      B(scanner,0,1.153,a*.338,.109,.16,.047,blue,.006);
      B(scanner,0,1.153,a*.313,.033,.11,.006,cyan);
      B(scanner,0,1.282,a*.445,.026,.37,.01,cyan);
    }
    B(scanner,0,1.683,0,.184,.138,.902,blue,.015);
    B(scanner,0,1.607,0,.119,.029,.627,led);
    B(scanner,0,1.772,0,.222,.066,.314,black,.01);
    wheel(scanner,0,1.291,.45,.045,.027,chrome,'z',12);
    wheel(scanner,0,1.291,.466,.032,.013,ink,'z',16);
    wheel(scanner,0,1.291,.474,.022,.006,teal,'z',12);
    for(const a of s)wheel(scanner,a*.033,1.491,.442,.009,.011,gray,'z',6);
    const fan=new T.BufferGeometry();
    fan.setAttribute('position',new T.Float32BufferAttribute([0,1.60,-.19,0,1.60,.19,0,1.318,.258,0,1.318,-.258],3));
    fan.setIndex([0,1,2,0,2,3]);
    const beam=dyn(new T.Mesh(fan,new T.MeshBasicMaterial({color:0x47edff,transparent:true,opacity:.185,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false})));
    scanner.add(beam);
    const scan=dyn(B(scanner,0,1.318,0,.011,.004,.473,cyan));
    const boxes=[];
    for(let j=0;j<4;j++){
      const unit=rig(A,0,belt,z);
      carton(unit,0,0,0,.64,.405,.48,j===3?kraft:cardboard);
      const sticker=rig(A,0,belt+.412,z);
      if(tags){
        decal(sticker,2,0,.001,0,.292,.185,0,-half);
      }else{
      B(sticker,0,0,0,.285,.002,.21,ivory);
      B(sticker,0,.0017,-.064,.246,.002,.023,ink);
      for(let i=-6;i<=6;i++)B(sticker,i*.018,.0017,.026,.004*(1+(i+6)%3),.002,.082,black);
      }
      boxes.push({unit,sticker});
    }
    // Kitting workbench and an overhead task lamp.
    const bench=G(A,-.99,0,-1.55);
    for(const a of s)for(const v of s)leg(bench,a*1.513,v*.412,.908,.068);
    B(bench,0,.893,0,3.216,.088,1.071,pale,.022);
    B(bench,0,.942,.032,3.08,.015,.839,ink);
    B(bench,0,.327,0,3.102,.041,.823,blue);
    for(const a of s){
      B(bench,a*1.547,1.612,-.484,.066,1.455,.069,blue);
      B(bench,a*1.547,2.338,-.2,.066,.056,.629,gray);
    }
    B(bench,0,2.363,.083,3.16,.084,.11,ink);
    B(bench,0,2.312,.083,3.023,.019,.078,led);
    B(bench,0,1.66,-.487,3.065,.891,.043,blue);
    for(let j=0;j<8;j++)B(bench,0,1.306+j*.101,-.451,3.015,.012,.031,gray);
    for (let j=0;j<4;j++){
      B(bench,-1.123+.738*j,.487,0,.62,.281,.685,j%2?blue:teal,.023);
      B(bench,-1.123+.738*j,.61,0,.641,.049,.708,j%2?gray:blue);
      B(bench,-1.123+.738*j,.498,.346,.24,.041,.013,black);
    }
    for (let j=0;j<5;j++){
      const x=.06+j*.291;
      B(bench,x,1.68,-.337,.266,.18,.211,j%2?orange:amber,.011);
      B(bench,x,1.767,-.336,.23,.015,.17,black);
      B(bench,x,1.644,-.225,.108,.046,.007,ivory);
    }
    B(bench,-.862,1.652,-.347,1.003,.599,.12,black,.023);
    B(bench,-.862,1.652,-.281,.952,.544,.011,ink);
    L(bench,'BATCH   012  /  012',-.858,1.781,-.267,.75,.105,'#9afbef');
    for(let j=0;j<12;j++)B(bench,-1.266+.073*j,1.57,-.27,.056,.098,.009,cyan);
    B(bench,-.875,1.427,-.269,.82,.019,.009,frost);
    carton(bench,-.963,.95,.06,.596,.339,.477);
    for(let j=0;j<2;j++)part(bench,-.206,.994,-.134+.29*j,true);
    B(bench,.556,1.053,.022,.442,.207,.41,ivory,.027);
    B(bench,.556,1.084,.238,.328,.031,.018,black);
    B(bench,.556,1.065,.282,.258,.008,.115,ivory);
    for(let i=0;i<3;i++)C(bench,1.145,.986+.082*i,.138,.114,.08,adhesive,18);
    C(bench,1.145,1.192,.138,.065,.012,kraft);
    // Strapped rear pallet and a low open collection cart at the front.
    function freight(x,z,levels){
      const g=pallet(A,x,0,z,1.436,1.113);
      for(let j=0;j<levels;j++)for(const u of s)for(const v of s){
        const x=u*.333,y=.136+j*.404,z=v*.258;
        if(v===1&&j===levels-1)carton(g,x,y,z,.645,.398,.498,j%2?kraft:cardboard);
        else {
          B(g,x,y+.199,z,.645,.398,.498,j%2?kraft:cardboard,.01);
          B(g,x,y+.398,z,.644,.004,.05,adhesive);
          if(v>0){
            if(tags)decal(g,0,x,y+.199,z+.252,.559,.263);
            else B(g,x+.175,y+.219,z+.253,.119,.079,.008,ivory);
          }
          decal(g,1,x+.324*u,y+.119,z,.325,.167,u*half);
        }
      }
      for(const u of s){
        const h=.404*levels;
        for(const v of s)B(g,u*.509,.136+h/2,v*.518,.032,h,.014,ink);
        B(g,u*.509,.136+h,0,.032,.015,1.045,ink);
        for (const side of s){
          B(g,u*.509,.136+h-.023,side*.517,.092,.054,.012,ply);
          B(g,u*.509,.136+h+.004,side*.487,.092,.012,.071,ply);
          B(g,u*.509,.136+h-.022,side*.528,.032,.06,.008,ink);
          B(g,u*.509,.136+h+.013,side*.498,.032,.006,.071,ink);
          B(g,u*.509,.13+h*.38,side*.527,.046,.068,.009,chrome);
          B(g,u*.509,.13+h*.38,side*.533,.02,.051,.008,gray);
        }
      }
      if(levels===1)decal(g,2,.303,.547,.261,.244,.146,0,-half);
      return g;
    }
    freight(1.955,-1.754,4);
    freight(2.242,1.967,1);
    const cart=G(A,-2.206,0,1.925);
    for(const a of s)for(const b of s){
      wheel(cart,a*.526,.076,b*.302,.073,.049,black,'x');
      B(cart,a*.526,.148,b*.302,.047,.065,.071,chrome);
    }
    B(cart,0,.209,0,1.225,.09,.812,blue,.017);
    for(const a of s){
      B(cart,a*.292,.425,0,.555,.352,.698,teal,.014);
      B(cart,a*.292,.591,0,.577,.056,.722,blue);
      B(cart,a*.292,.61,0,.514,.032,.663,ink);
      B(cart,a*.292,.435,.352,.157,.057,.012,ivory);
      decal(cart,8,a*.292,.434,.363,.164,.075);
      part(cart,a*.292,.671,0,true);
    }
    tube(cart,[[-.583,.243,-.34],[-.585,.831,-.331],[-.585,.862,0],[-.585,.831,.331],[-.583,.243,.34]],.021,chrome);
    return timed((t,state)=>{
      const u=mod(t/3.15,4), dwell=mod(u,1);
      const center=Math.floor(u)+ease((dwell-.366)/.634);
      const stroke=ease((dwell-.012)/.122)*(1-ease((dwell-.199)/.123));
      press.position.y=1.582-.257*stroke;
      labelSpool.rotation.z=-(Math.floor(t/3.15)+ease((dwell-.218)/.144))*.91;
      boxes.forEach(({unit,sticker},i)=>{
        const x=mod(i+center+2,4)-2;
        unit.position.x=sticker.position.x=x*pitch;
        sticker.visible=x>.001||(Math.abs(x)<=.001&&dwell>=.135);
      });
      scan.visible=beam.visible=state==='run'&&(dwell<.573||dwell>.795);
      beam.material.opacity=.139+.066*Math.cos(3.8*t);
      packLight.material=state==='run'?(stroke>.95?gold:cyan):ink;
    },light);
  }
  if(id==='printer'){
    const ze=.605, rail=.834, headY=1.565, bedMin=1.024;
    // Enclosed transfer locker behind the cutaway, with the plate return below.
    B(A,0,.255,-.025,2.825,.356,3.41,black,.067);
    B(A,0,.626,-.025,2.93,.49,3.511,ivory,.056);
    B(A,0,.869,-.026,2.824,.044,3.391,ink,.017);
    for(const a of s)for(const v of s){
      C(A,a*1.288,.064,v*1.509,.092,.127,rubber,20);
      C(A,a*1.288,.123,v*1.509,.103,.034,gray,20);
    }
    for(const a of s){
      B(A,a*.705,.605,1.748,1.31,.423,.037,frost,.012);
      B(A,a*.705,.751,1.772,.253,.05,.032,ink,.008);
      for(let j=0;j<5;j++)B(A,a*.986,.474+.037*j,1.775,.512,.014,.016,blue);
      for(let j=0;j<2;j++)wheel(A,a*(.174+1.108*j),.458,1.779,.013,.009,chrome,'z',8);
    }
    B(A,0,.208,1.694,1.405,.031,.022,cyan);
    B(A,0,1.727,-1.311,2.739,1.809,1.076,ink,.036);
    B(A,0,2.664,-1.298,2.779,.114,1.112,ivory,.031);
    for(let j=0;j<13;j++)B(A,-.919+j*.154,2.725,-1.307,.095,.017,.575,blue,.007);
    B(A,0,1.861,-.666,1.816,1.537,.102,blue,.021);
    B(A,0,1.246,-.603,1.556,.711,.034,black,.012);
    const door=rig(A,0,0,-.573);
    B(door,0,1.257,0,1.508,.647,.021,ink);
    for(let j=0;j<11;j++)B(door,0,1.002+.053*j,.013,1.497,.017,.016,blue);
    B(door,0,.953,.01,1.493,.032,.031,amber);
    B(A,0,.959,-.285,1.433,.049,.598,gray);
    for(let j=0;j<5;j++)wheel(A,0,.985,-.521+.093*j,.018,1.381,chrome,'x',12);
    B(A,0,1.611,-.549,1.641,.081,.132,ink);
    B(A,0,1.622,-.474,1.507,.019,.021,cyan);
    B(A,0,2.04,-.543,1.637,.613,.146,black,.024);
    const rotors=[];
    for(const a of s){
      const fan=G(A,a*.447,2.043,-.451);
      const rotor=rig(fan,0,0,0);rotors.push(rotor);
      wheel(fan,0,0,0,.259,.065,gray,'z',28);
      wheel(fan,0,0,.034,.228,.024,black,'z',28);
      for(let i=0;i<9;i++){
        const angle=i*2*PI/9;
        B(rotor,.143*Math.cos(angle),.143*Math.sin(angle),.052,.15,.069,.014,blue,.006).rotation.z=angle+.56;
      }
      wheel(fan,0,0,.061,.079,.032,chrome,'z',18);
      for(let k=-3;k<=3;k++)B(fan,0,k*.054,.087,.473-.019*k*k,.009,.011,ink);
    }
    for(const a of s){
      B(A,a*1.169,1.571,-.569,.47,1.934,2.392,ivory,.045);
      B(A,a*1.194,1.593,1.103,.496,1.941,1.123,ivory,.041);
      B(A,a*1.405,1.703,-.022,.105,1.755,3.278,frost,.034);
      B(A,a*1.461,1.656,-.053,.026,1.133,2.826,ivory,.01);
      for(let k=-6;k<=6;k++)B(A,a*1.478,1.231,k*.183,.012,.205,.056,blue);
      B(A,a*1.178,2.594,.443,.54,.137,2.451,ivory,.024);
      B(A,a*.941,1.715,.561,.065,1.637,2.137,ink);
      B(A,a*.904,1.795,1.502,.018,1.371,.044,led);
      B(A,a*1.187,1.719,1.666,.386,1.526,.034,ink,.016);
      B(A,a*.939,1.792,1.655,.032,1.431,.029,teal);
      B(A,a*rail,2.234,.571,.102,.14,1.954,gray);
      wheel(A,a*rail,2.312,.582,.023,1.98,chrome);
      B(A,a*rail,2.151,.585,.081,.022,1.932,led);
      for(const v of s){
        const z=ze+v*.637;
        C(A,a*.79,1.485,z,.019,1.165,alloy,16);
        C(A,a*.79,.923,z,.054,.056,ink);
        C(A,a*.79,2.079,z,.051,.071,gray);
        B(A,a*.824,2.116,z,.122,.084,.127,blue);
      }
    }
    B(A,0,2.58,1.59,2.816,.195,.199,ivory,.031);
    B(A,0,2.581,1.693,1.641,.174,.017,black,.007);
    L(A,'F   /   POLYMER   01',0,2.585,1.71,1.361,.116,'#dfeff5');
    B(A,0,2.467,1.542,1.771,.041,.116,led);
    B(A,0,2.534,-.53,1.911,.15,.118,blue);
    B(A,0,2.551,-.46,1.781,.026,.039,cyan);
    B(A,0,.891,.685,1.737,.074,1.655,black,.014);
    for(let i=-7;i<=7;i++)B(A,i*.102,.932,.646,.041,.015,1.526,gray);
    for(const a of s)B(A,a*.744,.95,.173,.034,.03,2.573,chrome);
    // Filament bays and HMI.
    const activeSpool=rig(A,-1.188,1.245,1.753);
    for(let j=0;j<3;j++){
      const y=1.245+.441*j;
      wheel(A,-1.188,y,1.695,.164,.027,gray,'z',24);
      wheel(A,-1.188,y,1.72,.143,.04,[teal,frost,amber][j],'z',24);
      wheel(A,-1.188,y,1.742,.064,.022,black,'z',20);
      for(let k=0;k<3;k++){
        const u=PI*2*k/3;
        if(j===0)B(activeSpool,Math.cos(u)*.097,Math.sin(u)*.097,0,.124,.024,.012,ink).rotation.z=u;
        else B(A,-1.188+Math.cos(u)*.097,y+Math.sin(u)*.097,1.753,.124,.024,.012,ink).rotation.z=u;
      }
      wheel(A,-1.188,y,1.761,.035,.019,chrome,'z',12);
    }
    B(A,1.19,1.854,1.704,.395,.73,.063,black,.019);
    B(A,1.19,1.85,1.742,.327,.596,.022,blue);
    L(A,'AM / 01',1.19,2.059,1.757,.239,.063,'#abfaff');
    for(let j=0;j<6;j++)B(A,1.189,1.715+.037*j,1.756,.195+.072*Math.cos(j*.72),.019,.008,cyan);
    B(A,1.19,1.992,1.755,.248,.009,.007,ivory);
    B(A,1.19,1.62,1.755,.248,.029,.006,ink);
    const bar=dyn(B(A,1.066,1.62,1.76,.248,.021,.005,gold));
    wheel(A,1.187,1.293,1.696,.095,.035,amber);
    wheel(A,1.187,1.293,1.743,.053,.075,red);
    for(const a of s)wheel(A,1.188+a*.067,1.084,1.706,.033,.028,a===1?cyan:led);
    for(const a of s)B(A,1.19+a*.09,2.382,1.697,.112,.036,.018,a>0?cyan:frost);
    const tower=G(A,1.159,2.661,1.177);
    tower.scale.set(.89,.515,.89);
    const light=beacon(tower,0,0,0);
    // Hinge plates, pressure legends and the resin feed ports.
    for(const a of s){
      decal(A,6,a*1.477,1.799,.942,.493,.25,a*half);
      for(const y of [1.236,2.249]){
        B(A,a*1.419,y,1.612,.056,.173,.066,gray);
        C(A,a*1.444,y,1.614,.035,.184,chrome,14);
        for(const v of s)C(A,a*1.444,y+v*.06,1.614,.036,.015,black,12);
      }
      for(let j=0;j<4;j++){
        wheel(A,a*.993,1.08+j*.435,1.688,.011,.011,chrome,'z',8);
      }
      B(A,a*.856,1.252,1.362,.033,.537,.019,black);
      for(let i=0;i<21;i++){
        const w=(i%5===0?.026:.012);
        B(A,a*(.84+w*.5),1.015+i*.024,1.373,w,.003,.003,frost);
      }
      if(a<0)decal(A,6,a*.337,.602,1.773,.329,.148);
    }
    decal(A,5,.682,.595,1.775,.194,.101);
    decal(door,10,0,.953,.029,.605,.041);
    // Lowering platform keeps extrusion height constant. Carrier slips into the rear locker.
    const bed=rig(A,0,0,ze), plate=rig(A,0,0,ze);
    B(bed,0,-.058,0,1.535,.084,1.143,blue,.025);
    for(const a of s){
      B(bed,a*.779,-.074,0,.097,.098,1.283,gray,.011);
      for(const v of s)C(bed,a*.79,-.07,v*.637,.049,.118,chrome,16);
    }
    B(bed,0,-.064,.576,1.199,.035,.012,cyan);
    B(plate,0,-.011,0,1.421,.022,1.039,chrome,.008);
    B(plate,0,-.001,0,1.341,.009,.981,ink);
    for(let j=-6;j<=6;j++)B(plate,j*.1,.004,0,.003,.002,.933,gray);
    for(let j=-4;j<=4;j++)B(plate,0,.0045,j*.1,1.261,.002,.003,gray);
    for(const a of s)for(const v of s)C(plate,a*.684,.003,v*.487,.012,.009,black,8);
    for(const a of s){
      for(let j=0;j<15;j++)B(plate,a*(.023+.042*j),.006,.475,.002,.003,j%5===0?.029:.014,frost);
      B(bed,.711*a,-.054,.576,.053,.057,.019,ink);
      wheel(bed,.711*a,-.053,.588,.016,.007,chrome,'z',6);
    }
    // Independent X carriage, Y bridge and fixed-height hot tip.
    const bridge=rig(A,0,2.29,ze), carriage=rig(A,0,headY,ze);
    B(bridge,0,.005,0,1.703,.129,.129,blue,.009);
    for(const a of s){
      B(bridge,a*rail,0,0,.139,.186,.307,black,.016);
      B(bridge,a*rail,.08,0,.117,.084,.232,teal,.011);
      wheel(bridge,0,.047*a,.08,.018,1.623,chrome,'x',16);
    }
    B(bridge,0,.002,.08,1.704,.018,.024,gray);
    B(carriage,0,.741,.109,.343,.219,.105,ink,.021);
    B(carriage,0,.804,.168,.245,.082,.026,amber,.009);
    for(const a of s)C(carriage,a*.095,.524,.034,.019,.324,chrome,12);
    B(carriage,0,.469,0,.139,.408,.124,gray);
    for(let j=0;j<6;j++)B(carriage,0,.411+j*.034,.067,.129,.019,.011,ink);
    B(carriage,0,.273,0,.296,.25,.242,ivory,.024);
    B(carriage,0,.273,.124,.25,.162,.019,ink,.008);
    for(let j=0;j<4;j++)B(carriage,0,.237+j*.028,.138,.18,.011,.008,gray);
    B(carriage,0,.376,.135,.131,.014,.008,led);
    C(carriage,0,.134,0,.092,.065,blue,16);
    C(carriage,0,.088,0,.063,.062,amber,14);
    for(let j=0;j<3;j++)C(carriage,0,.019+j*.015,0,.016+j*.012,.016,chrome,14);
    C(carriage,0,.009,0,.01,.017,hot,10);
    tube(carriage,[[.124,.287,-.054],[.182,.551,-.123],[.061,.82,-.123],[-.102,.914,-.04],[-.112,.838,.126]],.018,black);
    // Connectors, thermal isolation fins, nozzle guard and band heater.
    for(let j=0;j<4;j++)C(carriage,0,.116+j*.012,0,.094,.005,chrome,20);
    C(carriage,0,.077,0,.067,.025,chrome,14);
    for(const a of s){
      wheel(carriage,a*.103,.313,.137,.009,.008,chrome,'z',6);
      wheel(carriage,a*.103,.224,.137,.009,.008,chrome,'z',6);
      B(carriage,a*.119,.143,0,.025,.099,.097,ink,.004);
      B(carriage,a*.119,.091,0,.026,.029,.069,gray,.003).rotation.z=-a*.24;
      wheel(carriage,a*.147,.259,.021,.023,.052,chrome,'x',8);
      wheel(carriage,a*.179,.259,.021,.019,.032,blue,'x',8);
      tube(carriage,[[a*.186,.259,.023],[a*.218,.321,.055],[a*.204,.548,.103],[a*.133,.676,.124]],.009,a>0?teal:ink);
      for(let j=0;j<4;j++)B(carriage,a*.156,.215+.029*j,-.052,.013,.012,.056,blue);
      B(bridge,a*.546,.003,.099,.324,.066,.025,ink);
      for(let j=0;j<7;j++)B(bridge,a*(.418+j*.042),.003,.114,.013,.019,.006,chrome);
    }
    decal(carriage,7,0,.804,.184,.226,.071);
    decal(carriage,6,0,.713,.165,.173,.067);
    // Swept filament follows the same fluted nest contour as the carriage. No mesh scaling.
    const turns=32, step=94, edges=7, N=turns*step, lift=.0158;
    const path=[], vertices=[], normals=[], indices=[], filament=new T.BufferGeometry();
    for(let i=0;i<=N;i++){
      const f=i/N, t=2*PI*i/step, a=Math.sin(t),b=Math.cos(t);
      const lip=1+.043*Math.pow(2*f-1,10),form=.905+.095*f;
      path.push([.573*b*lip*form,(i/step+.5)*lift,.439*a*(1-.422*Math.pow(a,8))*lip*form]);
    }
    for(let i=0;i<=N;i++){
      const p=path[i], u=path[Math.max(0,i-1)],v=path[Math.min(i+1,N)];
      const dx=v[0]-u[0],dz=v[2]-u[2],len=Math.hypot(dx,dz);
      for(let j=0;j<edges;j++){
        const angle=2*PI*j/edges, h=Math.cos(angle), vertical=Math.sin(angle);
        const nx=dz/len*h,nz=-dx/len*h;
        vertices.push(p[0]+nx*.014,p[1]+vertical*.0087,p[2]+nz*.014);
        normals.push(nx,vertical,nz);
        const a=i*edges+j,b=i*edges+(j+1)%edges;
        if (i<N)indices.push(a,b,a+edges,b,b+edges,a+edges);
      }
    }
    filament.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    filament.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    filament.setIndex(indices);
    const print=dyn(new T.Mesh(filament,M(0x06c9c1,.23,.29,.12)));
    print.castShadow=true;print.receiveShadow=true;A.add(print);
    return timed((t)=>{
      const u=mod(t+31,68),progress=clamp(u/60),j=Math.min(N-1,Math.floor(progress*N));
      activeSpool.rotation.z=-2*PI*progress*4;
      rotors[0].rotation.z=t*3.33;
      rotors[1].rotation.z=-t*3.58;
      const runin=ease((u-60)/1.05),returning=ease((u-66.52)/1.48),rest=runin-returning;
      const a=path[j],b=path[j+1],f=progress*N-j;
      const px=a[0]+(b[0]-a[0])*f,pz=a[2]+(b[2]-a[2])*f;
      const parkedX=path[0][0]+(.684-path[0][0])*(1-returning);
      const plateY=headY-(progress*turns+1)*lift-.0055;
      bed.position.y=plate.position.y=plateY+(bedMin-plateY)*runin+(headY-lift-.0055-bedMin)*returning;
      const move=ease((u-61.15)/2.15)-ease((u-64.11)/2.18);
      plate.position.z=ze-1.994*move;
      door.position.y=.639*(ease((u-60)/1.05)-ease((u-66.35)/1.32));
      print.position.copy(plate.position);print.position.y+=.005;
      print.visible=u<63.55;
      bar.scale.x=Math.max(.008,progress*(1-returning));bar.position.x=1.066+.124*bar.scale.x;
      filament.setDrawRange(0,Math.floor(progress*N)*edges*6);
      carriage.position.x=px+(parkedX-px)*runin;
      carriage.position.z=bridge.position.z=ze+pz-.316*rest;
    },light);
  }
  return ()=>{};
}
