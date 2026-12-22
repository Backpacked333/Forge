import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All pivots are local to the station. The build surface is at 1.210 m.
export function buildPrint(makePart) {
  const T=THREE, root=new T.Group(), H=Math.PI/2, TAU=Math.PI*2;
  root.name='FORGE • additive cell';
  const focus=[-.555,1.231,-.04], stations=[];
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const fixed=group(root), auto=group(root);
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.18});
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.77});
  const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const pane=new T.MeshStandardMaterial({color:0x7899af,metalness:.23,roughness:.13,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide});
  pane.forceSinglePass=true;
  const paint=(color,material=matte)=>[new T.Color(color),material];
  const white=paint(0xe6ebec), light=paint(0xabbcc3), graphite=paint(0x293740), dark=paint(0x101820),
    rubber=paint(0x080f14), alum=paint(0xdbe1e5,metal),steel=paint(0x86989e,metal),
    black=paint(0x35434d,metal),gold=paint(0xecaa53,metal), copper=paint(0xd77e4a,metal),
    mint=paint(0x00d0b5),red=paint(0xd93428), yellow=paint(0xffb530),
    led=paint(0x45ffdf,luminous),strip=paint(0xeeffff,luminous),hot=paint(0xffc562,luminous),glass=paint(0xffffff,pane);
  const parts=new Map();
  function add(p,g,finish,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const [col,mat]=finish;
    if(!parts.has(p)) parts.set(p,new Map());
    const pool=parts.get(p);
    if(!pool.has(mat))pool.set(mat,[]);
    if(g.index)g=g.toNonIndexed();
    if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));
    g.translate(x,y,z);
    if(mat.vertexColors){
      const arr=new Float32Array(g.attributes.position.count*3);
      for(let j=0;j<arr.length;j+=3)col.toArray(arr,j);
      g.setAttribute('color',new T.BufferAttribute(arr,3));
    }
    pool.get(mat).push(g);
  }
  const b=(p,f,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),f,x,y,z,rx,ry,rz);
  const c=(p,f,x,y,z,r,h,axis='y',n=12,r2=r)=>add(p,new T.CylinderGeometry(r,r2,h,n),f,x,y,z,axis==='z'?H:0,0,axis==='x'?H:0);
  const tube=(p,f,pts,r,n=16)=>add(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),n,r,7,false),f);
  const screw=(p,x,y,z,r=.009)=>{c(p,alum,x,y,z,r,.004,'z',10);c(p,rubber,x,y,z+.0023,r*.55,.001,'z',6)};
  const faces=new Map();
  function face(p,id,x,y,z,w,h,draw,rx=0){
    if(typeof document==='undefined')return;
    if(!faces.has(id)){
      const el=document.createElement('canvas');el.width=768;el.height=Math.round(768*h/w);
      const ctx=el.getContext('2d'); if(!ctx)return;
      const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
      const txt=(text,x,y,size,color='#e4edf2',mono=false)=>{
        ctx.font='bold '+size+'px '+(mono?'monospace':'Arial, sans-serif');
        ctx.fillStyle=color;ctx.fillText(text,x,y);
      };
      draw(rect,txt,el.height,ctx);
      const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      faces.set(id,paint(0xffffff,new T.MeshBasicMaterial({map:tex,toneMapped:false})));
    }
    add(p,new T.PlaneGeometry(w,h),faces.get(id),x,y,z,rx);
  }
  const aqua='#22e6c4',ink='#101b23';
  function shell(x,i){
    const p=fixed;
    // Inset leveling feet, lower filtered plenum and twin service doors.
    for(const a of [-1,1])for(const z of [-.805,.224]){
      c(p,rubber,x+a*.421,.025,z,.068,.05);
      c(p,steel,x+a*.421,.077,z,.038,.058);
    }
    b(p,dark,x,.149,-.277,1.013,.121,1.116,.022);
    b(p,graphite,x,.502,-.268,1.074,.648,1.229,.024);
    for(const a of [-1,1]){
      const u=x+a*.256;
      b(p,white,u,.491,.35,.503,.574,.052,.013);
      b(p,black,u,.686,.377,.285,.041,.009,.004);
      b(p,alum,u,.697,.389,.254,.014,.026,.005);
      for(let k=0;k<9;k++)b(p,graphite,u,.302+k*.023,.378,.335,.011,.005);
      for(const h of [.264,.728])screw(p,u+a*.2,h,.378);
    }
    b(p,dark,x,.855,-.245,1.078,.078,1.247,.013);
    b(p,steel,x,.827,.377,1.065,.018,.013);
    // Deep enclosure and shadow line behind the two outer uprights.
    b(p,graphite,x,1.461,-.829,1.06,1.248,.135,.022);
    b(p,dark,x,1.476,-.757,.862,1.024,.032,.012);
    b(p,black,x,1.637,-.732,.475,.435,.024,.012);
    for(let k=0;k<17;k++)b(p,rubber,x,1.469+k*.021,-.718,.4,.011,.008);
    for(const a of [-1,1]){
      const u=x+a*.502;
      b(p,white,u,1.417,-.245,.073,1.228,1.254,.017);
      b(p,graphite,u-a*.054,1.414,-.239,.046,1.211,1.201,.008);
      b(p,dark,x+a*.446,1.414,.378,.112,1.217,.051,.016);
      b(p,steel,x+a*.39,1.418,.39,.012,1.18,.013);
      b(p,alum,x+a*.379,1.395,-.574,.044,1.051,.077);
      c(p,steel,x+a*.329,1.405,-.53,.017,1.034);
      c(p,alum,x+a*.329,1.397,.237,.013,1.036);
      b(p,strip,x+a*.371,1.47,-.524,.015,.926,.009);
      b(p,strip,x+a*.365,1.909,-.132,.018,.012,.782);
      for(const h of [.953,1.339,1.822]){
        b(p,black,x+a*.488,h,.408,.065,.093,.03,.007);
        screw(p,x+a*.49,h,.425);
      }
      for(const h of [.895,1.167]){
        b(p,graphite,x+a*.238,h,.305,.078,.046,.279);
        b(p,alum,x+a*.232,h+.026,.305,.044,.013,.279);
      }
      // Side ventilation and gasketed access panels.
      b(p,light,x+a*.54,1.543,-.277,.008,.702,.839);
      b(p,white,x+a*.545,1.543,-.277,.008,.689,.82);
      for(let j=0;j<12;j++)b(p,dark,x+a*.55,1.294+.019*j,-.426,.003,.009,.376);
    }
    b(p,graphite,x,1.033,.308,.782,.102,.102,.013);
    b(p,black,x,1.03,.369,.775,.095,.055,.009);
    b(p,dark,x,1.04,.4,.684,.019,.01);
    b(p,led,x,1.04,.407,.218,.006,.005);
    // Window terminates above the plate ejection port.
    add(p,new T.PlaneGeometry(.778,.616),glass,x,1.623,.391);
    b(p,black,x,1.316,.391,.781,.021,.017,.004);
    b(p,steel,x,1.326,.4,.775,.003,.002);
    b(p,dark,x,1.952,-.228,1.077,.098,1.226,.021);
    b(p,white,x,2.073,-.245,1.08,.2,1.254,.027);
    b(p,dark,x,2.068,.39,.946,.151,.043,.018);
    face(p,'head'+i,x-.194,2.069,.412,.504,.125,(r,t,h)=>{
      r(0,0,768,h,ink);r(27,33,13,123,aqua);t('FORGE',69,102,81);t('ADDITIVE    /    FFF',73,148,28,'#a5bdcb',true);
      t('0'+(i+1),550,145,141);
    });
    face(p,'readout',x+.192,2.07,.412,.182,.116,(r,t,h)=>{
      r(0,0,768,h,'#112c35');r(0,0,768,10,aqua);t('TOOL',35,78,46,aqua,true);t('BED',463,78,46,aqua,true);
      t('245°',27,203,112);t('85°',446,203,112);
      for(let j=0;j<44;j++)r(37+j*16,364-Math.sin(j*.65)*13-Math.min(100,j*11),14,7,aqua);
      t('MATERIAL    A',31,450,41,'#9fafb7',true);
    });
    c(p,alum,x+.337,2.072,.421,.035,.033,'z',20);
    c(p,black,x+.337,2.072,.441,.03,.009,'z',20);
    c(p,yellow,x+.423,2.072,.419,.039,.013,'z',20);
    c(p,red,x+.423,2.072,.443,.027,.047,'z',18);
    b(p,led,x,1.968,.388,.842,.009,.008);
    // Paired filament spools with recessed hubs behind a smoked dust cover.
    b(p,graphite,x,2.36,-.472,1.009,.391,.698,.035);
    for(const a of [-1,1]){
      const u=x+a*.219;
      c(p,black,u,2.375,-.114,.175,.057,'z',32);
      c(p,a>0?light:mint,u,2.375,-.006,.155,.164,'z',36);
      c(p,dark,u,2.375,.079,.17,.018,'z',40);
      c(p,a>0?light:mint,u,2.375,.09,.14,.005,'z',40);
      c(p,graphite,u,2.375,.097,.071,.013,'z',24);
      for(let k=0;k<6;k++){
        const ang=k*TAU/6;
        b(p,dark,u+.102*Math.cos(ang),2.375+.102*Math.sin(ang),.098,.116,.031,.012,.004,0,0,ang);
      }
      c(p,steel,u,2.375,.108,.05,.018,'z',18);c(p,rubber,u,2.375,.119,.024,.006,'z');
      tube(p,a>0?light:mint,[[u-a*.015,2.521,0],[u-a*.145,2.465,0],[x+a*.027,2.309,0],[x+a*.027,2.177,0]],.005);
      b(p,white,x+a*.485,2.36,.018,.044,.384,.302,.011);
    }
    add(p,new T.PlaneGeometry(.932,.387),glass,x,2.36,.157);
    b(p,white,x,2.56,-.315,1.023,.047,.982,.017);
    b(p,black,x,2.532,.158,.971,.023,.027);
    b(p,steel,x,2.197,.169,.991,.032,.032);
  }
  function axes(x){
    const rail=group(root,x), head=group(rail);
    rail.name='Synchronized XY gantry';
    head.name='Direct drive and hot end';
    // The cross beam rides two polished Y guides on independent linear trucks.
    for(const a of [-1,1]){
      b(rail,black,a*.332,.132,-.063,.087,.14,.123,.009);
      b(rail,light,a*.332,.132,-.004,.069,.122,.014,.004);
      for(const d of [-1,1]){
        screw(rail,a*.332,.132+d*.04,.006);
        c(rail,alum,a*.327,.133+d*.037,-.111,.012,.726,'z');
      }
      b(rail,mint,a*.332,.132,.004,.039,.01,.003);
    }
    b(rail,black,0,.132,-.091,.627,.105,.057,.006);
    for(const a of [-1,1]){
      c(rail,alum,0,.132+a*.035,-.053,.009,.631,'x',16);
      b(rail,rubber,0,.132+a*.012,-.061,.64,.01,.005);
    }
    for(let j=0;j<30;j++)b(rail,steel,(j-14.5)*.019,.132,-.06,.007,.011,.004);
    b(head,steel,0,.131,-.047,.132,.115,.026,.005);
    b(head,dark,0,.118,0,.12,.142,.092,.011);
    b(head,white,0,.12,.034,.128,.137,.051,.012);
    b(head,graphite,0,.126,.059,.105,.075,.009,.005);
    // Concentric fan guard, knurled rim, fasteners and thermistor wiring.
    c(head,rubber,-.011,.125,.064,.034,.007,'z',32);
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      b(head,black,-.011+.019*Math.cos(a),.125+.019*Math.sin(a),.068,.027,.009,.002,0,0,0,a+.38);
    }
    c(head,steel,-.011,.125,.07,.009,.004,'z',18);
    for(const r of [.015,.022,.029,.034])add(head,new T.TorusGeometry(r,.001,5,26),steel,-.011,.125,.072);
    for(const a of [-1,1]){
      b(head,steel,-.011,.125,.071,.002,.067,.002,0,0,0,a*.74);
      for(const d of [-1,1])screw(head,a*.052,.121+d*.052,.061,.0043);
    }
    for(let j=0;j<6;j++)b(head,black,.036,.104+j*.009,.064,.016,.004,.003);
    b(head,led,.036,.093,.064,.015,.003,.003);
    face(head,'tool',0,.076,.0602,.068,.014,(r,t,h)=>{
      r(0,0,768,h,ink);t('FORGE',29,114,101);t('T 01',456,114,88,aqua,true);
    });
    b(head,black,0,.05,0,.073,.016,.055,.004);
    c(head,graphite,0,.032,0,.013,.022);
    for(let j=0;j<5;j++)c(head,alum,0,.024+j*.004,0,.019,.0018,'y',22);
    b(head,copper,0,.016,0,.027,.012,.023,.002);
    b(head,graphite,.009,.017,.012,.009,.006,.003,.001);
    c(head,gold,0,.009,0,.008,.004,'y',6);
    c(head,gold,0,.0037,0,.006,.0066,'y',16,.0008);
    c(head,hot,0,.00045,0,.00075,.00075,'y',8);
    tube(head,copper,[[.013,.017,0],[.03,.019,0],[.038,.03,-.016],[.04,.086,-.024]],.002);
    tube(head,dark,[[-.013,.017,0],[-.027,.02,-.001],[-.039,.04,-.018],[-.039,.09,-.027]],.003);
    for(const a of [-1,1]){
      c(head,steel,.028*a,.194,0,.012,.02,'y',8);
      c(head,dark,.028*a,.209,0,.009,.013);
      b(head,strip,.028*a,.041,.013,.012,.003,.01);
    }
    // Suspended filament guide and power umbilical enter the roof plenum.
    tube(head,light,[[-.028,.213,0],[-.03,.301,.02],[-.142,.466,.054],[-.134,.575,.054],[-.012,.741,-.024]],.006);
    tube(head,rubber,[[.028,.212,0],[.028,.276,.001],[.112,.372,.035],[.122,.491,.04],[.023,.616,.005],[0,.762,-.05]],.01,28);
    return {rail,head};
  }
  function buildPlate(x){
    const p=group(root,x,1.21,-.04);p.name='Spring steel build plate';
    b(p,black,0,-.017,0,.511,.023,.415,.008);
    b(p,alum,0,-.006,0,.499,.006,.402,.002);
    b(p,graphite,0,-.002,0,.483,.004,.387,.001);
    for(const a of [-1,1]){
      b(p,steel,.226*a,.0001,0,.001,.00015,.362);
      b(p,steel,0,.0001,.178*a,.453,.00015,.001);
      b(p,mint,.208*a,-.015,.208,.037,.011,.002);
      for(const d of [-1,1]){
        c(p,steel,a*.235,.0002,d*.189,.0038,.0005);
        c(p,dark,a*.235,.0006,d*.189,.002,.00045,'y',6);
        b(p,light,a*.072,.00012,d*.061,.017,.00016,.001);
        b(p,light,a*.08,.00012,d*.053,.001,.00016,.017);
      }
    }
    for(let i=0;i<45;i++)b(p,light,(i-22)*.01,.00013,.184,.0005,.00015,i%5===2?.009:.004);
    face(p,'plate',-.124,.00025,.152,.15,.024,(r,t,h)=>{
      r(0,0,768,h,'#26313a');t('FORGE',14,92,84);t('PEI    /    01',375,86,47,'#d2dce6',true);
    },-H);
    return p;
  }
  // Soft contact under the cover is local so it travels with the plate even
  // when the hall is rendered without realtime shadows.
  const pixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const ax=Math.abs(x-31.5)/32,ay=Math.abs(y-31.5)/32;
    const dist=Math.pow(ax**5+ay**5,.2);
    pixels[(y*64+x)*4+3]=Math.round(166*Math.max(0,Math.min(1,(1-dist)*3)));
  }
  const shadowTexture=new T.DataTexture(pixels,64,64);
  shadowTexture.magFilter=T.LinearFilter;
  shadowTexture.minFilter=T.LinearFilter;
  shadowTexture.needsUpdate=true;
  const shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
  const corners=(a,b,d)=>[[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]];
  function polymer(x){
    const part=group(root,x,1.21,-.04);part.name='Wrist shroud • 90 × 60 mm';
    const base=group(part), wall=group(part,0,.004),ring=group(part,0,.020);
    const polymer=paint(0x14b9a3),edge=paint(0x008875),rib=paint(0x0e9e90);
    const cut=(g,px,pz,r)=>{const hole=new T.Path();hole.absarc(px,pz,r,0,TAU,true);g.holes.push(hole)};
    const profile=(p,f,d,h,r=0)=>{
      const geo=new T.ExtrudeGeometry(d,{depth:h,curveSegments:10,bevelEnabled:!!r,bevelSegments:1,bevelSize:r,bevelThickness:r});
      add(p,geo,f,0,r,0,-H);
    };
    function section(p,f,pts,h,bore,bevel){
      const d=new T.Shape(pts.map(([a,b])=>new T.Vector2(a,b)));
      cut(d,0,0,bore);
      for(const a of [-1,1])for(const v of [-1,1])cut(d,a*.034,v*.020,.0033);
      profile(p,f,d,h-2*bevel,bevel);
    }
    section(base,edge,corners(.0445,.0295,.008),.004,.014,.00045);
    section(wall,polymer,corners(.0406,.0266,.0048),.016,.014,.00032);
    // Horizontal layer striations sit just proud of the outer wall.
    const points=corners(.04094,.02694,.0050);
    for(let i=0;i<points.length;i++){
      const [a,z]=points[i],[d,e]=points[(i+1)%points.length];
      for(let j=1;j<24;j++)b(wall,rib,(a+d)/2,.00065*j,(z+e)/2,Math.hypot(a-d,z-e),.00018,.00013,0,0,-Math.atan2(e-z,d-a));
    }
    const d=new T.Shape();d.absarc(0,0,.0208,0,TAU,false);cut(d,0,0,.014);
    profile(ring,polymer,d,.0045,.00025);
    for(const a of [-1,1])for(const v of [-1,1]) {
      const boss=new T.Shape();boss.absarc(a*.034,v*.020,.0050,0,TAU,false);cut(boss,a*.034,v*.020,.0033);
      profile(ring,rib,boss,.002,.00022);
      b(ring,rib,.024*a,.00095,.008*v,.013,.002,.003,.0004,0,-a*v*.385);
    }
    const shade=new T.Mesh(new T.PlaneGeometry(.123,.086),shadowMaterial);
    shade.rotation.x=-H;
    part.add(shade);shade.position.y=.00007;
    return {part,base,wall,ring,shade};
  }
  function exchanger(x){
    const p=auto,lift=group(auto,x,1.21,.735), inner=group(root,x,1.21,-.04);
    const slide=group(auto,x,0,.735),cup=group(slide,0,1.32);
    lift.name='Plate return • external transfer lift';
    inner.name='Plate return • bed elevator';
    slide.name='Cover takeoff • linear axis';
    for(const a of [-1,1]){
      const u=x+a*.288;
      c(p,rubber,u,.025,.905,.052,.05);
      c(p,steel,u,.066,.905,.026,.047);
      b(p,black,u,.459,.905,.068,.754,.07,.009);
      b(p,alum,u,.459,.943,.044,.743,.007);
      b(p,graphite,u,.768,.659,.068,.109,.602,.008);
      b(p,steel,u,.787,.66,.079,.029,.602);
      c(p,alum,u,1.024,.88,.012,.444);
      c(p,alum,u,1.024,.583,.012,.444);
      b(p,black,u,1.241,.732,.045,.037,.347,.006);
      b(p,mint,u,1.26,.732,.035,.003,.319);
      for(const h of [.895,1.167]){
        b(p,black,x+a*.234,h,.501,.074,.046,.122);
        b(p,alum,x+a*.234,h+.026,.501,.044,.013,.122);
      }
      for(const mount of [lift,inner]){
        b(mount,black,a*.234,-.052,0,.071,.037,.405,.007);
        b(mount,steel,a*.234,-.031,0,.048,.006,.403);
        for(const d of [-1,1]){
          b(mount,black,a*.282,-.051,d*.148,.061,.071,.061,.005);
          b(mount,light,a*.288,-.051,d*.148+.031,.035,.039,.005);
        }
      }
      for(const d of [-1,1])c(fixed,alum,x+a*.288,1.02,-.04+.148*d,.011,.249);
    }
    b(p,graphite,x,.804,.728,.594,.054,.394,.012);
    b(p,dark,x,.768,.966,.635,.137,.051,.01);
    face(p,'return',x,.768,.992,.451,.076,(r,t,h)=>{
      r(0,0,768,h,ink);t('↓',12,99,105,aqua);t('PLATE RETURN',120,89,70);
    });
    for(const a of [-1,1]){
      b(p,led,x+.272*a,.768,.992,.011,.082,.005);
      b(p,black,x+.288*a,.153,.706,.053,.069,.455,.004);
      b(p,steel,x+.288*a,.458,.653,.042,.035,.693,0,-.956);
    }
    b(lift,light,0,-.061,.206,.532,.06,.02,.005);
    b(lift,dark,0,-.059,.22,.479,.041,.012,.004);
    for(let i=0;i<20;i++)b(lift,yellow,(i-9.5)*.022,-.059,.227,.011,.041,.002,0,0,0,-.37);
    b(lift,black,0,-.062,-.197,.508,.061,.025,.007);
    // Side-mounted pneumatic pick head clears the center during printing.
    b(p,white,x+.448,1.093,.568,.083,.61,.077,.011);
    b(p,black,x+.448,1.408,.638,.087,.111,.24,.012);
    b(p,alum,x+.215,1.452,.734,.528,.072,.075,.008);
    b(p,black,x+.215,1.452,.776,.519,.042,.01);
    b(p,led,x+.215,1.452,.782,.486,.006,.002);
    b(p,black,x+.392,.884,.653,.224,.143,.543,.01);
    b(p,white,x+.392,1.002,.75,.182,.191,.217,.016);
    b(p,dark,x+.392,1.094,.748,.163,.025,.19,.008);
    b(p,black,x+.392,1.107,.742,.126,.009,.118,.004);
    b(p,rubber,x+.392,1.113,.742,.111,.004,.094);
    b(slide,graphite,0,1.45,0,.099,.092,.117,.009);
    b(slide,white,0,1.45,.063,.083,.082,.016,.006);
    b(slide,mint,0,1.45,.072,.041,.011,.003);
    b(slide,steel,0,1.395,0,.069,.037,.064,.006);
    for(const a of [-1,1]){
      c(cup,alum,a*.018,.083,0,.005,.141);
      c(cup,dark,a*.018,.006,0,.0037,.012,'y',14,.0057);
    }
    b(cup,black,0,.018,0,.055,.014,.023,.003);
    return {lift,inner,slide,cup};
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.11;shell(x,i);
    stations.push({x,...axes(x),plate:buildPlate(x),...polymer(x),...exchanger(x)});
  }
  // Keep individual motion pivots but collapse all their materials by finish.
  for(const [p,pool] of parts)for(const [mat,geos] of pool){
    const mesh=new T.Mesh(mergeGeometries(geos,false),mat);
    mesh.castShadow=mesh.receiveShadow=mat===matte||mat===metal;
    mesh.geometry.computeBoundingSphere();
    p.add(mesh);
  }
  parts.clear();
  // A finished instance shares the exact extruded geometry with station 02.
  const cover=new T.Group();
  for(const key of ['base','wall','ring'])cover.add(stations[1][key].clone());

  const clamp=n=>Math.max(0,Math.min(n,1));
  const ease=(v,a,b)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)};
  const outer=corners(.0438,.0288,.008),inner=corners(.0398,.0258,.005);
  function path(pts){
    // Parameterize the chamfered contour by physical length.
    let sum=0;const steps=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      steps.push([sum,d,a,b]);sum+=d;
    }
    return v=>{
      const s=(v-Math.floor(v))*sum;
      for(const [start,len,a,b] of steps)if(s<=start+len){
        const u=(s-start)/len;return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])];
      }
      return pts[0];
    }
  }
  const edgeA=path(outer),edgeB=path(inner);
  // Double each closed path so a short, still-warm extrusion can trail
  // the tip across the path seam without generating geometry each frame.
  const segments=112, sides=6;
  const fresh=new T.MeshStandardMaterial({color:0x41e4c7,roughness:.23,metalness:.07,emissive:0x035042});
  for(const m of stations){
    m.trails=[edgeA,edgeB,v=>[.0172*Math.cos(TAU*v),.0172*Math.sin(TAU*v)]].map(fn=>{
      const curve=new T.Curve();
      curve.getPointAt=curve.getPoint=(u,out=new T.Vector3())=>{
        const [x,z]=fn(2*u);return out.set(x,0,z);
      };
      curve.getTangentAt=(u,out=new T.Vector3())=>out.copy(curve.getPoint(u+.00005)).sub(curve.getPoint(u-.00005)).normalize();
      const mesh=new T.Mesh(new T.TubeGeometry(curve,segments*2,.00035,sides,false),fresh);
      mesh.name='Deposited bead';
      m.part.add(mesh);return mesh;
    });
  }
  function update(t,s={}){
    const recycle=!!s.recycle;
    auto.visible=recycle;
    const ph=clamp(s.phase||0);
    for(let i=0;i<4;i++){
      const m=stations[i];
      let time=((t*.064+[.44,.13,.72,.32][i])%1+1)%1;
      if(i===1&&s.chapter==='print')time=.032+ph*.45;
      if(i===1&&s.chapter==='upgrade')time=.192+ph*.824;
      time%=1;
      if(!recycle)time=Math.min(.549,time);
      const build=clamp(time/.48), h=.025*build;
      const pull=ease(time,.55,.655),down=ease(time,.732,.801);
      const retract=ease(time,.805,.91),rise=ease(time,.915,.973);
      const dz=.775*(pull-retract), dy=.272*(down-rise);
      m.plate.position.set(m.x,1.21-dy,-.04+dz);
      m.lift.position.y=1.21-.272*(down-ease(time,.916,.99));
      m.inner.position.y=1.21-.272*(ease(time,.67,.75)-rise);
      // Lift only once vacuum has seated on the annular rim.
      const slide=1-ease(time,.608,.665)+ease(time,.75,.807);
      const cupY=1.322-.087*(ease(time,.662,.695)-ease(time,.701,.743));
      m.slide.position.x=m.x+.392*slide;
      m.cup.position.y=cupY;
      m.part.position.copy(m.plate.position);
      if(time>.695)m.part.position.set(m.slide.position.x,cupY-.025-.265*ease(time,.81,.861),.735);
      m.part.visible=time<.844&&h>.00001;
      m.shade.visible=time<.702;
      for(const [p,level] of [[m.base,h/.004],[m.wall,(h-.004)/.016],[m.ring,(h-.02)/.005]]){
        p.visible=level>.0001;p.scale.y=Math.max(.0001,clamp(level));
      }
      // Follow the base, shoulder and top boss in sequence. Park before unloading.
      const v=build*16,park=ease(time,.482,.548)-ease(time,.948,.9999);
      const point=edgeA(v),shoulder=edgeB(v),a=ease(build,.148,.16),b=ease(build,.8,.818);
      const reset=ease(time,.922,.949);
      const bead=build<.148?0:build>=.16&&build<.8?1:build>=.818&&build<1?2:-1;
      for(let k=0;k<3;k++){
        const trail=m.trails[k];
        trail.visible=k===bead;
        if(!trail.visible)continue;
        const span=k===2?18:9;
        trail.position.y=h;
        trail.geometry.setDrawRange((Math.round((1+v%1)*segments)-span)*sides*6,span*sides*6);
      }
      for(let k=0;k<2;k++){
        const tip=.0172*Math.cos(TAU*v-k*H);
        const track=point[k]+(shoulder[k]-point[k])*a;
        point[k]=(track+(tip-track)*b)*(1-reset)+outer[0][k]*reset;
      }
      const px=point[0]*(1-park)-.224*park,pz=point[1]*(1-park)-.179*park;
      m.head.position.x=px;
      m.rail.position.set(m.x,1.2101+h*(1-ease(time,.762,.922))+.052*park,-.04+pz);
    }
  }
  update(0,{});
  return {root,update,focus,cover};
}
