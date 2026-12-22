/** Local manufacturing equipment. All sizes in metres, inlet to outlet along +X. */
export function station(ctx, parent, id) {
  const { T, box: b, cyl: c, mat: m, group: g, label: tag, tube, part } = ctx;
  const pi=Math.PI, tau=2*pi, H=pi*.5, s=Math.sin, co=Math.cos;
  const clamp=n=>Math.max(0,Math.min(n,1));
  function mix(p,l,h){const u=clamp((p-l)/(h-l));return u*u*(3-2*u)}
  const shell=m(0xe5edf1,.19,.31), snow=m(0xf8fafa,.16,.27),
    gray=m(0x8196a5,.50,.35), base=m(0x293d4d,.34,.36),
    black=m(0x12212e,.27,.38), trim=m(0x0c1721,.16,.47),
    steel=m(0x9badb8,.81,.28), metal=m(0xcbd8dd,.72,.25),
    nickel=m(0xecf6fa,.86,.19), yellow=m(0xffb12a,.28,.30),
    red=m(0xec472c,.20,.33), blue=m(0x1479b4,.38,.38),
    cyan=m(0x59e3f7,.12,.25,1.35), led=m(0xdafcff,.05,.28,2.05),
    rubber=m(0x17202b,.07,.87);
  const glass=new T.MeshStandardMaterial({color:0x96d6ea,metalness:.12,roughness:.15,opacity:.15,transparent:true,depthWrite:false,side:T.DoubleSide});
  glass.forceSinglePass=true;
  const signal=new T.MeshStandardMaterial({color:0x63f2d4,emissive:0x4fffd1,emissiveIntensity:1.2});
  let signalHex='#4fffd1';
  function rotz(...a){const o=c(...a);o.rotation.x=H;return o}
  function rotx(...a){const o=c(...a);o.rotation.z=H;return o}
  function move(obj,rigid=false){obj.userData[rigid?'rigid':'dynamic']=true;return obj}
  function newRig(p,x=0,y=0,z=0){return move(g(p,x,y,z),true)}
  function pane(p,x,y,z,w,h,d){
    const a=b(p,x,y,z,w,h,d,glass);a.castShadow=a.receiveShadow=false;return a
  }
  // Near-field details share station materials, so all nonmoving fasteners and
  // housings continue to batch into the existing metal and graphite groups.
  const brass=m(0xc78d48,.68,.284);
  function stud(p,x,y,z,r=.012){
    rotz(p,x,y,z,r,.005,steel,8);
    rotz(p,x,y,z+.003,r*.51,.002,trim,6)
  }
  function decal(p,x,y,z,w,h,draw,rx=0,ry=0,rz=0){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');
    canvas.width=w/h>5?1024:384;canvas.height=Math.max(44,Math.round(canvas.width*h/w));
    const cv=canvas.getContext('2d');
    if(!cv)return;
    draw(cv,canvas.width,canvas.height);
    const tx=new T.CanvasTexture(canvas);
    tx.colorSpace=T.SRGBColorSpace; tx.anisotropy=6;
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({
      map:tx,roughness:.54,metalness:.09,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }));
    panel.receiveShadow=true;panel.position.set(x,y,z);panel.rotation.set(rx,ry,rz);p.add(panel)
  }
  function serial(p,x,y,z,w,text,code){
    b(p,x,y,z,w,w*.411,.007,steel);
    decal(p,x,y,z+.004,w*.957,w*.368,(cv,W,D)=>{
      cv.fillStyle='#e3e8e6';cv.fillRect(0,0,W,D);
      cv.fillStyle='#1a3040';cv.fillRect(0,0,W,41);
      cv.font='bold 26px Arial';cv.fillStyle='#fcfdfe';cv.fillText('F   /   '+text,12,30,W-28);
      cv.fillStyle='#193042';cv.font='bold 22px monospace';cv.fillText(code,12,73,W-35);
      for(let i=0;i<89;i++){
        const h=(i*i+3*i+11)%17;
        cv.fillRect(12+i*4,91,h%3+1,i%9===0?47:40)
      }
    })
  }
  function scaleStrip(p,x,y,z,w,top=false,turn=false){
    decal(p,x,y,z,w,.031,(cv,W,D)=>{
      cv.fillStyle='#d4dbdc';cv.fillRect(0,0,W,D);cv.fillStyle='#25303a';
      for(let i=0;i<101;i++){
        const k=18+i*(W-36)/100;
        cv.fillRect(k,0,i%5?1.5:2.4,D*(i%5?.26:i%10?.39:.54));
        if(i%10===0){
          cv.font='bold '+Math.floor(D*.351)+'px monospace';
          cv.fillText(String(i),k-(i<10?3:9),D*.936)
        }
      }
    },top?-H:0,0,turn?H:0)
  }
  function equipmentLabel(p,x,y,z,word){
    decal(p,x,y,z,.189,.102,(cv,W,D)=>{
      cv.fillStyle='#17232d';cv.fillRect(0,0,W,D);cv.fillStyle='#ffb72d';
      cv.fillRect(7,7,W-14,74);cv.fillStyle='#151a20';
      cv.font='bold 53px Arial';cv.fillText('!   CAUTION',22,63,W-45);
      cv.fillStyle='#f4f6fa';cv.font='bold 33px Arial';cv.fillText(word,22,135,W-45);
      cv.fillText('KEEP CLEAR',22,179,W-45)
    })
  }
  function shoes(p,x,z,y=.12){
    c(p,x,.045,z,.083,.035,rubber,12);c(p,x,.071,z,.067,.027,steel,12);
    c(p,x,y*.5+.04,z,.023,Math.max(.03,y-.07),nickel,8);
    c(p,x,y-.009,z,.037,.034,base,6)
  }
  function cabinet(p,x,z,w,d,h,panels=2,col=shell){
    const o=g(p,x,0,z);
    for(const i of [-1,1]) for(const j of [-1,1])shoes(o,i*(w*.5-.121),j*(d*.5-.10));
    b(o,0,.138,0,w-.07,.075,d-.06,black,.014);
    b(o,0,(h+.125)*.5,0,w,h-.125,d,base,.03);
    for(let k=0;k<panels;k++){
      const xx=w*((k+.5)/panels-.5);
      b(o,xx,(h+.18)*.5,d*.5+.007,w/panels-.027,h-.216,.04,col,.012);
      b(o,xx+w/panels*.5-.097,h-.172,d*.5+.033,.064,.136,.013,black,.005);
      b(o,xx+w/panels*.5-.097,h-.167,d*.5+.046,.021,.10,.021,steel,.004);
      for(const Y of [.281,h-.154]){
        const hinge=xx-w/panels*.5+.019;
        b(o,hinge,Y,d*.5+.029,.043,.093,.017,steel);
        c(o,hinge-.008,Y,d*.5+.046,.012,.078,gray,8);
        b(o,hinge+.007,Y,d*.5+.039,.009,.005,.006,black)
      }
      for(let i=0;i<5;i++)b(o,xx-.025,.258+i*.026,d*.5+.029,w/panels*.43,.011,.005,base)
    }
    b(o,0,h-.024,0,w+.027,.052,d+.043,gray,.011);
    return o
  }
  function stripes(p,x,y,z,w){
    b(p,x,y,z,w,.058,.008,yellow);
    for(let i=.046;i<w-.025;i+=.083)b(p,x-w*.5+i,y,z+.006,.034,.059,.006,black).rotation.z=-.50
  }
  function beacon(p,x,y,z){
    const o=g(p,x,y,z);
    c(o,0,.025,0,.074,.05,base,16);c(o,0,.11,0,.021,.15,metal,10);
    c(o,0,.247,0,.057,.149,black,14);c(o,0,.252,0,.060,.102,signal,18);
    c(o,0,.317,0,.059,.018,gray,18)
  }
  function matPad(p,x,z,w,d) {
    b(p,x,.022,z,w,.03,d,rubber,.01);
    for(let i=-d/2+.05;i<d/2-.02;i+=.063)b(p,x,.038,z+i,w-.065,.004,.012,base);
    for(const a of [-1,1])b(p,x+a*(w*.5-.023),.04,z,.025,.006,d-.02,yellow)
  }
  function bench(p,x,z,w,d,h=.94){
    const o=g(p,x,0,z);
    for(let u of [-1,1])for(let v of [-1,1]){
      let X=u*(w*.5-.065),Z=v*(d*.5-.065);
      b(o,X,h/2+.025,Z,.065,h-.068,.065,gray,.005);
      shoes(o,X,Z,.078)
    }
    b(o,0,.244,0,w-.085,.045,d-.10,gray,.009);
    b(o,0,h-.037,0,w,.075,d,base,.012);
    b(o,0,h+.001,0,w-.022,.012,d-.022,steel);
    for(let k=0;k<2;k++){
      const X=(k-.5)*w*.44;
      b(o,X,.385,0,w*.4,.216,d*.76,blue,.008);
      b(o,X,.487,0,w*.415,.034,d*.8,base,.005);
      b(o,X,.406,d*.38+.005,.15,.059,.009,shell)
    }
    return o
  }
  function frame(o,x,y,z,w,h,d){
    for(let a of [-1,1]){
      b(o,x+a*(w-.038)*.5,y,z,.038,h,d,base);
      b(o,x,y+a*(h-.038)*.5,z,w-.076,.038,d,base)
    }
    pane(o,x,y,z,w-.075,h-.076,.01)
  }
  // Actual process displays. Kept off the scene graph until the station is built.
  let refresh=()=>{};
  function display(p,x,y,z,w,rotation=0,desk=false) {
    const o=g(p,x,y,z);o.rotation.y=rotation;
    const h=w*.62;
    b(o,0,0,0,w+.065,h+.074,.074,black,.017);
    b(o,0,0,.039,w+.016,h+.015,.009,trim);
    b(o,w*.46,-h*.5-.019,.039,.037,.006,.004,signal);
    if(!desk){
      for(let u of [-1,1])for(let v of [-1,1])stud(o,u*(w*.5+.014),v*(h*.5+.017),.038,.007);
      rotz(o,.011,-h*.5-.118,.028,.038,.014,metal,18);
      rotz(o,.011,-h*.5-.118,.047,.028,.026,trim,12);
      b(o,.011,-h*.5-.118,.062,.005,.039,.005,snow).rotation.z=-.39
    }
    if(!desk){
      b(o,0,-h*.5-.12,-.006,w+.048,.152,.067,gray,.012);
      for(let j=0;j<3;j++){
        const xx=(j-1)*.066-w*.19;
        rotz(o,xx,-h*.5-.12,.036,.026,.022,black,12);
        rotz(o,xx,-h*.5-.12,.051,.019,.016,[cyan,shell,blue][j],12)
      }
      rotz(o,w*.294,-h*.5-.12,.041,.054,.028,yellow,16);
      rotz(o,w*.294,-h*.5-.12,.072,.038,.045,red,16)
    }
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
    const cv=canvas.getContext('2d');if(!cv)return;
    const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace; tx.anisotropy=4;
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,toneMapped:false}));
    panel.position.z=.045; o.add(panel);
    let prior='';
    refresh=(t,state,phase,stage,step=0)=>{
      const stamp=state+':'+Math.floor(t*8);
      if(stamp===prior)return;prior=stamp;
      const mode=state.toUpperCase(),a=signalHex;
      function rect(x,y,w,h,color){cv.fillStyle=color;cv.fillRect(x,y,w,h)}
      function print(text,x,y,n,col='#cfeaf7'){
        cv.font='bold '+n+'px monospace';cv.fillStyle=col;cv.fillText(text,x,y)
      }
      rect(0,0,512,320,'#081622');rect(0,0,512,54,'#132f43');
      print('F  /  '+({qa:'METROLOGY',finish:'SURFACE',prep:'STOCK PREP'}[id]),18,36,24);
      rect(383,17,12,18,a);print(mode,405,34,20,a);
      if(id==='qa'){
        if(state==='hold'){stage='TOUCH';step=0}
        rect(20,82,272,169,'#17546d');rect(24,86,264,161,'#123348');
        function disc(X,Y,r,color){
          cv.beginPath();cv.arc(X,Y,r,0,tau);cv.fillStyle=color;cv.fill()
        }
        disc(156,166,39,'#387d90');disc(156,166,36,'#071924');
        for(let dx of [-69,69]){
          rect(148+dx,139,16,54,'#071924');disc(156+dx,139,8,'#071924');disc(156+dx,193,8,'#071924')
        }
        for(let i=0;i<4;i++){
          let X=[53,258,258,53][i],Y=[222,222,111,111][i];
          cv.beginPath();cv.arc(X,Y,11,0,tau);cv.strokeStyle=i===step?a:'#81b6cc';cv.lineWidth=3;cv.stroke();
        }
        const X=[53,258,258,53,156,156][step],Y=[222,222,111,111,228,105][step];
        rect(X-20,Y,41,2,a);rect(X,Y-20,2,41,a);
        const calib=stage==='DATUM CHECK';
        if(calib){
          rect(20,82,272,169,'#123348');disc(156,163,52,'#488898');disc(156,163,49,'#143d56');
          rect(90,162,132,2,a);rect(155,97,2,132,a)
        }
        print(calib?'REFERENCE':'PROBE '+(step+1)+'/6',314,103,24,a);
        print(calib?'SPHERE':'DEVIATION',314,146,21);
        print(calib?'CAL':state==='hold'?'+0.140':['+0.030','-0.009','+0.011','-0.008','+0.004','-0.005'][step],312,194,36,'#fff');
        print('mm  /  DEMO',314,232,19)
      }else{
        print(stage,20,100,27,'#fff');
        if(id==='prep'){
          print('6061-T6   /   100 mm',20,142,21,a);
          const q=t%7.8,feed=mix(q,.12,1.36),clamp=mix(q,1.36,1.76)-mix(q,5,5.35),cut=mix(q,1.82,3.65)-mix(q,3.98,5.21);
          for(let i=0;i<21;i++)rect(20+22*i,247,3,i%5===0?14:7,'#7db6cc');
          rect(22,206,185+54*feed,29,'#456782');
          rect(208+54*feed+167*mix(q,5.39,7.59),206,54,29,a);
          rect(257,155+32*cut,8,51,'#ffb134');
          rect(193,162+29*clamp,35,13,'#d9e8ec');
          rect(278,162+29*clamp,35,13,'#d9e8ec')
        }else{
          print('SURFACE   /   FLOW',20,142,21,a);
          for(let j=0;j<3;j++){
            rect(19+159*j,164,152,86,j===step?'#154565':'#112b3f');
            print(['BRUSH','RINSE','DRY'][j],46+159*j,196,22,j===step?a:'#b0c5d2')
          }
          for(let i=0;i<6;i++)rect(24+424*((phase+i/6)%1),218,39,15,a)
        }
      }
      rect(19,272,475,5,'#244158');rect(19,272,475*phase,5,a);
      print(stage,19,303,18);print(Math.floor(100*phase)+'%',432,303,17,a);
      tx.needsUpdate=true
    }
  }
  function belt(p,x,z,length,y,depth,pitch=.155){
    const o=g(p,x,y,z); 
    for(let side of [-1,1]){
      b(o,0,-.09,side*(depth*.5+.025),length,.139,.048,base,.008);
      b(o,0,-.029,side*(depth*.5+.026),length,.022,.051,metal)
    }
    const count=Math.floor(length/pitch);
    for(let j=0;j<count;j++){
      const xx=(j+.5)*length/count-length*.5;
      rotz(o,xx,-.052,0,.052,depth,steel,12);
      rotz(o,xx,-.053,depth*.5+.055,.018,.019,nickel,8)
    }
    for(let side of [-1,1])for(let end of [-1,1]){
      const X=end*(length*.5-.16), Z=side*(depth*.5-.031);
      b(o,X,-y*.5,Z,.076,y-.13,.076,gray,.006);shoes(p,x+X,z+Z,.12);
    }
    return o
  }
  let cycle=()=>{};
  const root=parent;
  if(id==='prep'){
    // Automatic crosscut. The blade travels vertically between two independently clamped supports.
    matPad(root,-.28,1.36,2.44,1.02);
    const saw=g(root,0,0,0);
    cabinet(saw,0,-.015,1.78,1.39,.946,3);
    belt(saw,-1.62,0,2.16,1,.51,.129);
    belt(saw,1.56,0,2.04,1,.51,.129);
    for(let side of [-1,1]){
      b(saw,side*.287,.966,0,.529,.068,.529,metal,.006);
      b(saw,side*.758,1.566,-.484,.204,1.18,.333,shell,.021);
      b(saw,side*.737,1.39,.405,.207,.829,.245,shell,.021);
      b(saw,side*.737,1.386,.531,.116,.694,.014,base,.006);
      for(let j=0;j<3;j++)b(saw,side*.737,1.67-.059*j,.543,.082,.015,.009,gray);
      b(saw,side*.788,1.796,-.018,.166,.459,.752,shell,.008);
      b(saw,side*.226,1.025,-.149,.298,.11,.057,gray,.004);
      b(saw,side*.226,1.047,.144,.298,.096,.058,metal,.004);
      for(let j of [-1,1]){
        rotz(saw,side*.737+j*.034,1.095,.549,.013,.012,steel,6);
        rotz(saw,side*.737+j*.034,1.453,.549,.013,.012,steel,6)
      }
      c(saw,side*.447,1.491,-.203,.043,.911,steel,14);
      b(saw,side*.425,1.718,-.445,.111,.326,.137,gray,.006);
      b(saw,side*.447,1.25,-.203,.106,.249,.095,black,.008);
      for(let j=0;j<4;j++)b(saw,side*.447,1.157+.06*j,-.203,.117,.024,.115,base);
    }
    b(saw,0,1.531,-.589,1.38,1.172,.094,black,.014);
    b(saw,0,2.025,-.017,1.775,.282,1.359,snow,.033);
    b(saw,0,1.868,.447,1.343,.036,.042,led);
    b(saw,0,1.823,.654,1.709,.058,.06,base);
    b(saw,0,1.823,.691,1.159,.018,.016,signal);
    tag(saw,'FORGE   /   CUT     01',-.16,2.025,.667,1.085,.093,'#152b40');
    for(let i=0;i<4;i++)b(saw,.65+i*.043,2.025,.665,.019,.092,.008,base).rotation.z=-.22;
    frame(saw,0,1.383,.633,1.252,.839,.056);
    b(saw,0,.913,.651,1.261,.09,.068,base,.006);
    stripes(saw,0,.918,.689,1.136);
    b(saw,0,2.213,-.08,.905,.109,.731,gray,.015);
    for(let j=0;j<7;j++)b(saw,-.345+j*.113,2.27,-.08,.05,.007,.6,base);
    // Service conduit and extraction return.
    tube(saw,[[.46,2.149,-.3],[.61,2.39,-.66],[.53,2.36,-1.13],[.43,1.97,-1.42]],.09,gray);
    for(let i=0;i<3;i++)tube(saw,[[.67,1.16,-.65],[.76,1.075,-.91],[.86+.072*i,.47,-1.14],[.41+.09*i,.41,-1.52]],.016,i===2?blue:black);
    const extraction=cabinet(saw,.31,-1.747,.964,.933,1.85);
    for(let i=0;i<2;i++){
      c(extraction,(i-.5)*.387,1.954,0,.161,.224,steel,20);
      c(extraction,(i-.5)*.387,2.065,0,.174,.057,base,20)
    }
    // Infeed guides and enclosed receiving magazine.
    for(let i=0;i<2;i++){
      const xx=-2.362+i*.847;
      for(let side of [-1,1]){
        b(saw,xx,1.045,side*.252,.088,.349,.079,gray,.006);
        c(saw,xx,1.053,side*.166,.058,.109,base,14);
        c(saw,xx,1.115,side*.166,.028,.023,metal,10)
      }
      b(saw,xx,1.234,0,.155,.093,.61,base,.009);
      b(saw,xx,1.289,0,.076,.041,.488,yellow,.006)
    }
    b(saw,-1.81,.692,.226,1.576,.087,.058,yellow,.006);
    b(saw,1.621,.692,.226,1.65,.087,.058,yellow,.006);
    for(let z of [-.17,.17])b(saw,1.554,1.054,z,1.599,.073,.035,gray,.008);
    cabinet(saw,2.374,.01,.613,.93,.949,1);
    b(saw,2.35,1.368,.009,.619,.369,.919,shell,.026);
    for(let sign of [-1,1])b(saw,2.35,1.105,.009+sign*.357,.609,.324,.199,base,.008);
    b(saw,2.634,1.056,.009,.059,.301,.737,black);
    b(saw,2.358,1.389,.473,.491,.13,.014,base,.007);
    tag(saw,'BLANKS',2.358,1.389,.485,.332,.066);
    beacon(saw,.69,2.163,-.37);
    display(saw,.861,1.555,.744,.507,.19);
    // Feed ruler, guide pads, captive window hinges and lock.
    serial(saw,-.619,.64,.709,.244,'CROSSCUT','SAW 01   /   721B');
    equipmentLabel(saw,-.05,.63,.709,'MOVING BLADE');
    scaleStrip(saw,-1.793,.916,.282,1.473);
    for(let X of [-.554,.554]){
      for(let Y of [1.02,1.739]){
        b(saw,X,Y,.664,.112,.057,.014,steel);
        c(saw,X*1.078,Y,.68,.013,.079,gray,10);
        stud(saw,X*.954,Y,.673,.009)
      }
    }
    b(saw,-.477,1.388,.644,.052,.352,.022,base);
    for(let Y of [1.246,1.531])rotz(saw,-.477,Y,.698,.022,.095,metal,10);
    c(saw,-.477,1.389,.747,.022,.319,trim,12);
    for(let X of [-.769,.769])for(let y of [1.937,2.121])stud(saw,X,y,.665,.012);
    // Pneumatic blade support rail. The line loops terminate on the stationary manifolds.
    for(let side of [-1,1]){
      b(saw,side*.439,1.686,-.289,.185,.139,.197,steel,.004);
      c(saw,side*.447,1.578,-.204,.054,.076,brass,6);
      c(saw,side*.447,1.532,-.204,.056,.019,black,12);
      for(let j=0;j<2;j++){
        const yy=1.655+.065*j;
        rotz(saw,side*.416,yy,-.183,.022,.047,brass,6);
        rotz(saw,side*.416,yy,-.146,.015,.034,j?blue:black,12);
        tube(saw,[[side*.416,yy,-.136],[side*.459,yy+.024,-.066],[side*(.569+.036*j),yy+.046,-.115],[side*(.573+.035*j),1.417,-.35],[side*.621,1.372,-.51]],.009,j?blue:black)
      }
    }
    // A few bright, short-lived chips track the material engagement window.
    const swarf=move(new T.InstancedMesh(new T.BoxGeometry(.005,.004,.018),nickel,31));
    const chip=new T.Object3D();swarf.instanceMatrix.setUsage(T.DynamicDrawUsage);swarf.frustumCulled=false;
    saw.add(swarf);
    // Stock on feed, held during the cutting stroke.
    const bar=newRig(saw,-1.238,1.0425,0);
    b(bar,0,0,0,2.432,.085,.22,metal,.004);
    for(let i=0;i<3;i++)b(bar,0,.044,-.082+i*.025,2.407,.002,.003,gray);
    const blank=newRig(saw,0,1.0425,0);
    part(blank,0,0,0,false);
    const clampHead=newRig(saw,0,1.256,0);
    for(let side of [-1,1]){
      b(clampHead,side*.351,.016,.008,.149,.091,.248,yellow,.008);
      b(clampHead,side*.351,-.034,.008,.134,.026,.213,black);
      b(clampHead,side*.351,.076,-.137,.106,.092,.479,steel,.007)
    }
    const head=newRig(saw,0,1.554,0);
    const disk=newRig(saw,0,1.55,.01);disk.rotation.y=H;
    rotz(disk,0,0,0,.311,.012,nickel,40);
    for(let j=0;j<28;j++){
      const a=j*tau/28;
      b(disk,.31*co(a),.31*s(a),0,.021,.036,.014,metal).rotation.z=a+.33
    }
    for(let side of [-1,1]){
      rotz(disk,0,0,side*.012,.091,.015,steel,26);
      rotz(disk,0,0,side*.027,.053,.014,gray,8);
      for(let j=0;j<6;j++){
        const a=j*tau/6;
        b(disk,.236*co(a),.236*s(a),side*.007,.062,.012,.002,base).rotation.z=a+.381
      }
    }
    // Motor runs perpendicular to stock. A split top guard leaves the lower cutting rim exposed.
    rotx(head,-.185,0,0,.088,.213,base,20);
    rotx(head,.124,0,0,.041,.201,gray,18);
    b(head,0,.166,0,.16,.269,.603,yellow,.018);
    for(let x of [-.084,.084])b(head,x,.118,.015,.029,.122,.61,yellow,.008);
    b(head,0,.161,-.383,.751,.185,.179,shell,.014);
    b(head,0,.12,.31,.114,.149,.033,base,.006);
    // Batch staging cart.
    const cart=g(root,1.748,0,1.815);cart.rotation.y=-.111;
    for(let x of [-.642,.642])for(let z of [-.312,.312]){
      rotz(cart,x,.096,z,.077,.064,rubber,14);rotz(cart,x,.096,z+.036,.029,.016,steel,10);
      b(cart,x,.539,z,.052,.741,.055,gray,.005)
    }
    for(const y of [.216,.834]){
      b(cart,0,y,0,1.481,.073,.858,base,.012);
      b(cart,0,y+.039,0,1.397,.023,.778,trim);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++){
        const X=(i-1)*.426,Z=(j-.5)*.3;
        if(i+j<3||y<.3)part(cart,X,y+.093,Z,false)
      }
    }
    tube(cart,[[-.672,.816,-.34],[-.672,1.047,-.324],[-.672,1.047,.335],[-.672,.816,.346]],.022,yellow);
    tag(cart,'6061  /  T6',0,.834,.435,.466,.042);
    const rack=bench(saw,-1.625,-1.748,1.86,.824);
    for(let i=0;i<7;i++)for(let y=0;y<3-(i%3);y++)b(rack,0,.988+.066*y,(i-3)*.102,1.65,.064,.096,metal,.003);
    for(let X of [-.54,.54])b(rack,X,1.155,0,.061,.007,.743,yellow);
    cycle=(t,state)=>{
      const k=t%7.8,feed=mix(k,.12,1.36),cut=mix(k,1.82,3.65)-mix(k,3.98,5.21),out=mix(k,5.39,7.59);
      blank.position.x=-.17+.34*feed+2.215*out;
      bar.position.x=(-2.425-.34+.34*feed)*.5;
      bar.scale.x=(2.425-.34+.34*feed)/2.432;
      clampHead.position.y=1.252-.12*(mix(k,1.36,1.76)-mix(k,5.00,5.35));
      disk.position.y=head.position.y=1.54-.263*cut;
      disk.rotation.x=t*16.2;
      swarf.visible=state==='run'&&cut>.551;
      if(swarf.visible){
        for(let j=0;j<swarf.count;j++){
          const f=(t*3.91+j*.61803)%1;
          chip.position.set((.043+.122*f)*s(j*5.13),1.061+.417*f-.631*f*f,.069+(.126+.238*Math.abs(co(j*13.4)))*f);
          chip.rotation.set(j+f*7.8,j*4.5+f*2.8,f*6.1);
          chip.scale.setScalar((.36+.49*Math.abs(co(j*8.1)))*(1-.87*f*f)*mix(cut,.551,.678));
          chip.updateMatrix();swarf.setMatrixAt(j,chip.matrix)
        }
        swarf.instanceMatrix.needsUpdate=true
      }
      refresh(t,state,k/7.8,k<1.36?'FEED STOCK':k<1.82?'CLAMP':k<3.98?'CUT':k<5.39?'RETRACT':'TRANSFER')
    }
  }
  if(id==='finish'){
    const wash=g(root,0,0,.073);
    matPad(root,-.152,1.37,2.62,.91);
    cabinet(wash,0,0,3.824,1.394,.856,6);
    belt(wash,0,0,5.296,.929,.572,.129);
    b(wash,0,.926,0,5.278,.015,.518,black);
    for(let side of [-1,1]){
      b(wash,0,1.005,side*.232,5.28,.061,.042,gray,.008);
      const ex=side*2.407;
      b(wash,ex,1.169,-.01,.493,.146,.736,shell,.012);
      b(wash,ex,1.119,.367,.447,.018,.012,signal);
      for(let z of [-.324,.324])b(wash,ex,.998,z,.492,.215,.066,base,.009);
      stripes(wash,ex,1.182,.364,.398);
      b(wash,1.912*side,1.622,-.075,.167,1.053,1.209,shell,.02);
      b(wash,1.906*side,1.369,.58,.161,1.014,.159,shell,.016)
    }
    b(wash,0,1.51,-.618,3.674,1.23,.139,base,.015);
    b(wash,0,.934,.6,3.741,.148,.188,shell,.012);
    b(wash,0,2.002,-.002,3.987,.264,1.497,snow,.036);
    b(wash,0,1.895,.762,3.789,.042,.018,trim);
    for(let i=0;i<3;i++){
      let X=(i-1)*1.201;
      frame(wash,X,1.433,.619,1.197,.887,.071);
      b(wash,X,1.829,.341,1.005,.035,.065,led);
      b(wash,X,.938,.703,1.016,.034,.019,base,.005);
      b(wash,X-.312,.938,.72,.366,.011,.015,signal);
      tag(wash,['01   /   BRUSH','02   /   RINSE','03   /   AIR'][i],X,2.018,.756,.858,.09,'#172c42');
      b(wash,X+.495,1.379,.676,.057,.312,.072,black,.012);
      b(wash,X+.495,1.379,.74,.033,.269,.081,gray,.008);
      for(let k=0;k<4;k++)b(wash,X-.366+k*.243,1.364,-.524,.168,.496,.033,gray);
      for(let yy of [1.12,1.75])b(wash,X-.568,yy,.659,.064,.136,.027,gray,.005)
    }
    serial(wash,1.496,.519,.724,.264,'BRUSH + RINSE','FIN 02   /   H3');
    equipmentLabel(wash,-.984,.544,.726,'ROTATING ROLLS');
    for(let x of [-1.201,0,1.201]){
      for(let i of [-1,1]){
        const y=1.433+.313*i;
        c(wash,x-.581,y,.69,.013,.118,metal,10);
        stud(wash,x-.552,y,.675,.009);
        stud(wash,x+.495,y-.185*i,.715,.01);
        stud(wash,x+.528*i,2.021,.75,.013)
      }
    }
    // A manometer is recessed into the fascia above the service valves.
    const gauge=g(wash,.242,.558,.734);
    rotz(gauge,0,0,0,.114,.058,black,32);
    rotz(gauge,0,0,.032,.101,.018,nickel,32);
    rotz(gauge,0,0,.043,.09,.007,snow,32);
    for(let j=0;j<25;j++){
      const a=(j/24-.5)*1.48*pi;
      b(gauge,s(a)*.078,co(a)*.078,.048,j%4?.002:.004,j%4?.008:.014,.002,j>=21?red:trim).rotation.z=-a
    }
    tag(gauge,'bar',0,-.037,.049,.041,.016,'#233844');
    const needle=newRig(gauge,0,0,.052);
    b(needle,0,.024,0,.004,.084,.003,red);
    rotz(gauge,0,0,.055,.011,.007,base,10);
    for(let X of [-.213,.623]){
      const dial=g(wash,X,.526,.742);
      rotz(dial,0,0,0,.072,.049,base,20);
      rotz(dial,0,0,.033,.05,.022,metal,12);
      b(dial,0,0,.063,.119,.027,.041,X<0?blue:red).rotation.z=X<0?.18:-.11;
      stud(dial,0,0,.085,.012)
    }
    // Wet witness film with sparse droplets on the rinse viewing port.
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
      const cv=canvas.getContext('2d');
      if(cv){
        for(let k=0;k<329;k++){
          const X=24+466*((k*.78267)%1),Y=47+310*((k*.519138)%1)**.74;
          const r=.56+1.71*(.5+.5*s(k*71.91))**2;
          cv.fillStyle='rgba(21,60,75,.36)';cv.beginPath();cv.arc(X,Y,r,0,tau);cv.fill();
          cv.fillStyle='rgba(227,253,255,.70)';cv.beginPath();cv.arc(X-.32*r,Y-.31*r,r*.49,0,tau);cv.fill();
          if(k%13===0){cv.fillStyle='rgba(202,236,245,.13)';cv.fillRect(X-.53,Y-10*r,1.02,10*r)}
        }
        const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;
        const film=new T.Mesh(new T.PlaneGeometry(1.103,.805),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,opacity:.85}));
        film.position.set(0,1.437,.627);film.renderOrder=2;wash.add(film)
      }
    }
    // Soft rotary wheel, independent hub and visible resilient lamellae.
    const brush=newRig(wash,-1.203,1.325,0);
    rotz(brush,0,0,0,.19,.416,base,30);
    for(let j=0;j<33;j++){
      let a=j*tau/33;
      b(brush,co(a)*.224,s(a)*.224,0,.125,.024,.379,j%3?blue:steel).rotation.z=a-.15
    }
    for(let side of [-1,1]){
      rotz(brush,0,0,side*.209,.156,.023,gray,26);
      rotz(brush,0,0,side*.239,.083,.043,metal,16)
    }
    for(let j=0;j<6;j++)rotz(brush,.11*co(j*pi/3),.11*s(j*pi/3),.231,.012,.022,black,6);
    rotz(wash,-1.203,1.326,.336,.064,.163,steel,18);
    b(wash,-1.203,1.591,.416,.122,.499,.092,yellow,.009);
    rotz(wash,-1.203,1.326,.417,.104,.097,yellow,24);
    rotz(wash,-1.203,1.326,.478,.036,.031,black,8);
    // Raised spray bar, water reclamation sump, pressure gauges.
    rotx(wash,0,1.754,-.021,.045,1.051,nickel,12);
    const spray=move(g(wash));
    const water=m(0x61c7f1,.22,.2,.78);
    const drops=new T.InstancedMesh(new T.SphereGeometry(.006,5,3),water,84);
    const fld=new T.Object3D();drops.instanceMatrix.setUsage(T.DynamicDrawUsage); drops.frustumCulled=false;
    spray.add(drops);
    for(let i=0;i<4;i++){
      const X=(i-1.5)*.265;
      c(wash,X,1.684,-.02,.039,.074,blue,8);
      c(wash,X,1.642,-.02,.032,.028,yellow,10);
      for(let j=0;j<3;j++){
        const a=(j-1)*.154;
        const q=c(spray,X,1.33,-.02+.3*s(a),.0036,.611,water,5);
        q.rotation.x=-a
      }
    }
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.265;
      c(wash,x,1.711,-.02,.049,.026,brass,6);
      c(wash,x,1.661,-.02,.04,.009,steel,12);
      c(wash,x,1.621,-.02,.026,.018,brass,10)
    }
    for(let side of [-1,1]){
      rotx(wash,side*.49,1.754,-.021,.058,.061,brass,6);
      rotx(wash,side*.449,1.754,-.021,.059,.015,black,12)
    }
    // Three-stage air dryer, intake fan and motor.
    const fan=newRig(wash,1.187,1.492,-.288);
    rotz(wash,1.187,1.492,-.366,.329,.117,black,40);
    for(let i=0;i<10;i++){
      const a=i*tau/10;
      const v=b(fan,.161*co(a),.161*s(a),0,.219,.093,.029,gray,.01);v.rotation.set(.37,0,a-.36,'ZXY')
    }
    rotz(fan,0,0,.026,.087,.106,metal,16);
    rotz(fan,0,0,.085,.041,.018,blue,10);
    for(let x of [.84,1.57]){
      rotx(wash,x,1.237,0,.05,.067,steel);
      b(wash,x,1.436,0,.053,.461,.372,gray,.011);
      b(wash,x,1.184,0,.105,.094,.445,yellow,.007);
      b(wash,x,1.13,0,.055,.025,.413,black)
    }
    // Energy and plumbing harness on the roof.
    for(let i=0;i<3;i++){
      c(wash,-.376+i*.232,2.25,-.23,.081,.264,i===1?blue:steel,16);
      c(wash,-.376+i*.232,2.393,-.23,.088,.044,base,18)
    }
    for(let i=0;i<2;i++){
      const z=-.159+i*.341;
      rotx(wash,-.984,2.276,z,.124,.529,gray,18);
      for(let k=0;k<6;k++)rotx(wash,-1.111+k*.053,2.276,z,.139,.022,base,18);
      rotx(wash,-1.253,2.276,z,.142,.107,blue,14);
      tube(wash,[[-.707,2.271,z],[-.589,2.31,z],[.118,2.46,z],[.268,2.158,z]],.035,metal)
    }
    b(wash,1.195,2.244,-.018,.922,.269,.808,gray,.012);
    for(let j=0;j<11;j++)b(wash,.839+j*.072,2.38,-.019,.025,.012,.711,black);
    tube(wash,[[1.192,2.246,-.399],[1.332,2.335,-.82],[1.436,2.213,-1.254],[1.432,1.553,-1.535]],.138,steel);
    for(let sx of [-.39,.409])tube(wash,[[sx,2.193,-.374],[sx,2.305,-1.044],[sx,1.723,-1.454]],.041,blue);
    const filters=cabinet(wash,1.292,-1.713,1.493,.916,1.534);
    for(let side of [-1,1]){
      c(filters,side*.448,1.706,0,.163,.375,steel,18);
      c(filters,side*.448,1.897,0,.182,.044,base,16);
      c(filters,side*.448,1.928,0,.085,.05,blue,10)
    }
    for(let X of [-1.79,-.935]){
      c(wash,X,.909,-1.677,.364,1.736,gray,32);
      for(let y of [.18,1.694,1.836])c(wash,X,y,-1.677,.384,.055,steel,32);
      c(wash,X,1.794,-1.677,.369,.078,shell,30);
      c(wash,X,1.911,-1.677,.11,.102,blue,12);
      tube(wash,[[X,1.912,-1.677],[X,2.17,-1.454],[X,2.271,-.851],[X,2.121,-.352]],.044,metal)
    }
    beacon(wash,-1.691,2.134,-.194);
    // An independent operator terminal, small recheck bench and sealed witness sample.
    const op=g(wash,-1.796,0,1.134);
    c(op,0,.044,0,.213,.061,base);
    c(op,0,.667,0,.056,1.23,gray);
    b(op,0,1.273,0,.213,.22,.112,black,.009);
    display(op,0,1.491,.071,.607,.17);
    const check=bench(wash,1.808,1.899,1.474,.787);
    for(let k=0;k<2;k++)for(let j=0;j<2;j++)part(check,-.455+k*.398,.991,-.156+j*.307,true);
    b(check,.436,.972,.057,.351,.035,.518,trim,.006);
    b(check,.436,.995,.057,.325,.013,.479,shell);
    for(let i=0;i<6;i++)b(check,.412,1.003,-.055+i*.033,.217,.002,.009,gray);
    tag(check,'F   /   RECHECK',0,.907,.401,.56,.055);
    const track=[];
    for(let j=0;j<6;j++){
      const o=newRig(wash,0,.951,0);
      b(o,0,0,0,.441,.03,.359,steel,.006);
      for(let u of [-1,1])b(o,.196*u,.027,0,.034,.036,.279,base,.004);
      part(o,0,.0575,0,true);
      track.push(o)
    }
    cycle=(t,state)=>{
      const p=(t%18)/18;
      for(let j=0;j<track.length;j++)track[j].position.x=-2.37+4.74*((p+j/track.length)%1);
      brush.rotation.z=-t*8.1;fan.rotation.z=t*6.56;
      needle.rotation.z=state==='run'?.23+.047*s(t*2.9)+.013*s(t*12.51):1.98;
      spray.visible=state==='run';
      if(spray.visible){
        for(let i=0;i<84;i++){
          const q=(i*.61803+t*(1.83+i%5*.085))%1;
          fld.position.set((i%4-1.5)*.265+.112*co(i*1.111)*q,1.637-.563*q,-.02+.177*s(i*2.308)*q);
          fld.scale.set(.72,1.5+q,.72);fld.updateMatrix();drops.setMatrixAt(i,fld.matrix)
        }
        drops.instanceMatrix.needsUpdate=true
      }
      refresh(t,state,p,p<.38?'01  BRUSH':p<.62?'02  RINSE':'03  AIR DRY',p<.38?0:p<.62?1:2)
    }
  }
  if(id==='qa'){
    const room=g(root);
    // Metrology enclosure, open toward the aisle for an unobstructed cutaway.
    b(room,0,.028,-.023,5.46,.056,5.042,gray,.02);
    b(room,0,.058,-.023,5.402,.01,4.961,shell);
    for(let i=-2;i<=2;i++){
      b(room,i,.064,-.025,.008,.002,4.924,gray);
      b(room,0,.064,i,5.365,.002,.008,gray)
    }
    const w=g(room,0,.064,0);
    // Soft contact on the raised cleanroom floor, which occludes the hall shadow decal.
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
      const cv=canvas.getContext('2d');
      if(cv){
        const spot=(x,z,rx,rz)=>{
          cv.save();cv.translate((x/5.39+.5)*512,(z/4.96+.5)*512);cv.scale(rx*512/5.39,rz*512/4.96);
          let gr=cv.createRadialGradient(0,0,.03,0,0,1);
          if(gr){
            gr.addColorStop(0,'rgba(6,20,37,.72)');gr.addColorStop(.47,'rgba(8,24,43,.49)');gr.addColorStop(1,'rgba(5,26,48,0)');
            cv.fillStyle=gr;cv.fillRect(-1,-1,2,2)
          }
          cv.restore()
        }
        spot(-.23,.071,2.12,1.69);spot(-2.04,.23,.8,1.08);spot(1.831,.319,1.18,.96);spot(1.905,1.48,.59,.53);
        for(let side of [-1,1]){
          spot(side*1.94,-1.834,.81,.651);
          for(let end of [-1,1]){
            spot(-.23+side*.798,.074+end*.637,.295,.292);
            spot(1.831+side*.6385,.319+end*.436,.182,.169)
          }
        }
        const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;
        const shadow=new T.Mesh(new T.PlaneGeometry(5.39,4.96),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));
        shadow.position.y=.002;shadow.rotation.x=-H;w.add(shadow)
      }
    }
    b(w,0,.505,-2.376,5.36,1.002,.105,snow,.016);
    b(w,0,.069,-2.31,5.402,.137,.062,base);
    b(w,0,1.024,-2.369,5.395,.071,.178,base,.006);
    b(w,0,2.643,-2.371,5.39,.207,.184,shell,.012);
    for(let i=0;i<4;i++){
      frame(w,(i-1.5)*1.332,1.786,-2.377,1.33,1.525,.074);
      b(w,(i-1.5)*1.332,.566,-2.308,1.256,.776,.039,shell,.007);
      b(w,(i-1.5)*1.332,1.679,-2.357,1.265,.027,.014,gray)
    }
    b(w,-.037,2.665,-2.25,4.885,.021,.052,led);
    b(w,.135,2.051,-2.273,3.897,.425,.081,black,.015);
    tag(w,'F   /   DIMENSIONAL     LAB',.073,2.044,-2.225,3.026,.189,'#e1eef9');
    b(w,-1.663,2.045,-2.224,.029,.204,.015,cyan);
    b(w,1.935,2.045,-2.224,.029,.204,.015,cyan);
    for(let j of [-1,1]){
      const side=g(w,2.65*j,0,-1.155);side.rotation.y=-j*H;
      b(side,0,.46,0,2.455,.919,.111,snow,.01);
      b(side,0,.062,0,2.472,.129,.145,base);
      b(side,0,.929,0,2.456,.059,.134,base);
      for(let k of [-1,1])frame(side,.589*k,1.739,0,1.176,1.571,.077);
      b(side,0,2.563,0,2.464,.078,.159,gray);
      b(side,0,2.503,.057,2.334,.033,.034,led);
      for(let k of [-1,1])b(side,k*1.191,1.288,0,.075,2.585,.112,base);
      const X=j*1.938;
      const hvac=cabinet(w,X,-1.834,.88,.711,1.772,1);
      b(hvac,0,1.091,.389,.658,.61,.028,gray,.003);
      for(let k=0;k<12;k++)b(hvac,0,.84+k*.046,.41,.601,.011,.039,black);
      b(hvac,0,1.516,.398,.37,.076,.033,base,.005);
      b(hvac,-.075,1.516,.42,.11,.018,.009,signal);
      b(hvac,0,1.842,0,.495,.123,.53,base,.027)
    }
    // Granite slab, air bearings, datum fixtures and a ceramic reference sphere.
    const deck=g(w,-.23,0,.074);
    for(let side of [-1,1]){
      for(let end of [-1,1]){
        c(deck,side*.798,.078,end*.637,.124,.143,black,20);
        c(deck,side*.798,.159,end*.637,.102,.078,gray,16);
        c(deck,side*.798,.206,end*.637,.094,.039,steel,16)
      }
    }
    b(deck,0,.48,0,1.859,.516,1.425,base,.034);
    b(deck,0,.532,0,1.922,.294,1.49,shell,.025);
    b(deck,0,.567,.754,1.716,.049,.022,trim,.005);
    // Mottled stone read from both the tour and gauge close-up cameras.
    const stone=m(0x202c35,.13,.31).clone();
    if(typeof document!=='undefined'){
      const tile=document.createElement('canvas');tile.width=tile.height=256;
      const cv=tile.getContext('2d');
      if(cv){
        let seed=456133;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        cv.fillStyle='#242e34';cv.fillRect(0,0,256,256);
        const tone=['#32414a','#19262c','#25313a','#4d5862','#192025','#343b40'];
        for(let i=0;i<29500;i++){
          cv.fillStyle=tone[Math.floor(random()*6)];cv.fillRect(256*random(),256*random(),.55+1.16*random(),.5+1.22*random())
        }
        stone.color.setHex(0xf2f4f6);
        const tx=new T.CanvasTexture(tile);
        tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.repeat.set(3.5,3.5);tx.anisotropy=4;
        stone.map=tx
      }
    }
    b(deck,0,.838,0,2.396,.308,1.941,stone,.011);
    b(deck,0,.773,.975,2.187,.016,.006,gray);
    tag(deck,'F   /   CMM',-.618,.884,.977,.763,.089,'#dae9f6');
    b(deck,.916,.879,.98,.252,.079,.01,base);
    for(let i=0;i<11;i++)b(deck,.826+i*.017,.88,.988,i%3?.005:.012,.044,.003,steel);
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      if(Math.abs(i)<2&&Math.abs(j-1)<2)continue;
      c(deck,i*.183,.992,j*.184,.014,.004,gray,9);
      c(deck,i*.183,.995,j*.184,.009,.003,trim,7)
    }
    const nest=g(deck,0,.992,.196);
    b(nest,0,.016,0,.561,.032,.409,metal,.005);
    b(nest,0,.034,0,.423,.009,.279,base,.003);
    for(let i of [-1,1]){
      b(nest,i*.217,.063,.001,.052,.075,.257,gray,.007);
      b(nest,i*.182,.065,0,.031,.046,.115,base,.003);
      for(let j of [-1,1]){
        c(nest,.225*i,.104,.078*j,.014,.011,nickel,8);
        c(nest,.225*i,.11,.078*j,.008,.002,black,6);
        c(nest,.185*i,.033,.17*j,.012,.009,steel,8)
      }
    }
    part(nest,0,.081,0,true);
    c(deck,-.54,1.004,-.563,.079,.03,steel);
    c(deck,-.54,1.084,-.563,.017,.129,metal);
    const bead=(p,x,y,z,r,material)=>{
      const o=new T.Mesh(new T.SphereGeometry(r,18,12),material);
      o.position.set(x,y,z);p.add(o);return o
    }
    bead(deck,-.54,1.152,-.563,.031,snow);
    for(let sign of [-1,1]){
      b(deck,sign*1.062,1.003,0,.163,.025,1.885,metal,.004);
      b(deck,sign*1.068,1.019,0,.101,.013,1.871,steel,.003);
      b(deck,sign*.952,1.001,0,.036,.019,1.897,black);
      for(let i=-18;i<=18;i++)b(deck,sign*.952,1.012,i*.05,i%5?.016:.029,.003,.002,metal)
    }
    // Three coordinated linear stages. The bridge carries the carriage, which carries the ram.
    const bridge=newRig(deck);
    for(let sign of [-1,1]){
      const X=sign*1.062;
      b(bridge,X,1.106,0,.337,.15,.547,base,.02);
      b(bridge,X,1.211,0,.311,.115,.497,shell,.017);
      b(bridge,X,1.667,0,.241,.954,.287,snow,.029);
      b(bridge,X,1.687,.146,.105,.709,.016,gray,.006);
      b(bridge,X,1.697,.158,.036,.618,.012,base,.004);
      b(bridge,X,1.955,.167,.023,.086,.01,signal);
      b(bridge,X,2.213,0,.298,.309,.369,base,.028);
      for(let j=0;j<3;j++)b(bridge,X-.055+j*.052,2.197,.19,.026,.117,.014,gray,.003)
    }
    b(bridge,0,2.196,0,1.898,.184,.244,metal,.011);
    b(bridge,0,2.294,-.012,1.878,.061,.292,base,.006);
    b(bridge,0,2.326,.026,1.891,.031,.13,steel,.005);
    b(bridge,0,2.178,.124,1.857,.041,.009,black);
    b(bridge,0,2.189,.131,1.854,.005,.006,cyan);
    b(bridge,0,2.21,-.167,1.865,.106,.076,base);
    for(let i=0;i<36;i++)b(bridge,-.864+.049*i,2.265,-.192,.035,.046,.105,black);
    const carriage=newRig(deck);
    b(carriage,0,2.218,-.171,.367,.292,.156,base,.027);
    b(carriage,0,2.221,-.008,.346,.414,.258,snow,.033);
    b(carriage,0,2.247,.127,.243,.289,.045,black,.008);
    b(carriage,0,2.137,.154,.181,.025,.011,signal);
    tag(carriage,'F',0,2.285,.156,.096,.106);
    b(carriage,0,2.004,.001,.244,.081,.204,base,.01);
    // Coiled pneumatic supply braced directly to the traveling Z-axis carriage.
    tube(carriage,[[-.143,2.312,-.034],[-.214,2.428,-.053],[-.215,2.45,-.28],[-.112,2.313,-.362]],.018,black);
    const quill=newRig(deck);
    b(quill,0,.878,0,.129,1.158,.123,gray,.009);
    b(quill,0,.88,.067,.052,1.141,.009,base);
    b(quill,0,1.456,0,.146,.051,.138,black,.008);
    c(quill,0,.293,0,.081,.064,base,18);
    c(quill,0,.25,0,.062,.041,nickel,22);
    c(quill,0,.213,0,.054,.042,black,24);
    c(quill,0,.186,0,.042,.024,signal,20);
    c(quill,0,.165,0,.033,.026,base,20);
    c(quill,0,.136,0,.021,.037,steel,18);
    c(quill,0,.106,0,.013,.026,blue,16);
    c(quill,0,.049,0,.0042,.096,nickel,10);
    bead(quill,0,0,0,.0085,m(0xe81037,.24,.15,.41));
    const contactY=.992+.081+.0425+.0085;
    // Gauge datum identification, etched ways and the captive optical read strip.
    serial(deck,.315,.872,.974,.323,'METROLOGY   01','CMM   /   M-5209');
    scaleStrip(deck,0,.994,.897,1.124,true);
    scaleStrip(bridge,0,2.146,.127,1.681);
    scaleStrip(quill,0,.875,.072,1.088,false,true);
    tag(nest,'F-204   /   C',0,.018,.206,.142,.016,'#1b2c37');
    tag(nest,'REV C',0,.1239,.091,.054,.012,'#394a5c').rotation.x=-H;
    // Three visible locating dowels around the repeat fixture.
    for(let [xx,zz] of [[-.112,-.124],[.112,-.124],[-.118,.123]]){
      c(nest,xx,.051,zz,.011,.036,nickel,18);
      c(nest,xx,.071,zz,.011,.009,steel,16)
    }
    for(let i of [-1,1]){
      // Side force pads and the captive screws holding the modular fixture.
      for(let j of [-1,1]){
        c(nest,.216*i,.039,.167*j,.015,.013,nickel,14);
        c(nest,.216*i,.046,.167*j,.008,.003,black,6);
        rotx(nest,.247*i,.071,.088*j,.014,.013,metal,12);
        rotx(nest,.255*i,.071,.088*j,.009,.004,black,6)
      }
      for(let j=-3;j<=3;j++)b(nest,.1815*i,.074,j*.015,.028,.034,.003,gray);
      // Reference marks on the X slide and the guide rail end stops.
      const X=1.062*i;
      for(let side of [-1,1]){
        b(deck,X,1.047,side*.928,.143,.052,.043,base);
        c(deck,X,1.078,side*.928,.013,.008,nickel,10);
        b(bridge,X+.103*side,1.405,.146,.018,.384,.011,metal);
        stud(bridge,X+side*.082,1.315,.147,.011);
        stud(bridge,X+side*.082,2.058,.147,.011);
        stud(carriage,.141*i,2.231+.139*side,.124,.008);
        b(bridge,X,1.073,side*.262,.298,.034,.057,black);
        if(side>0)for(let j of [-1,1])stud(bridge,X+j*.112,1.116,.275,.013)
      }
      b(bridge,X,1.218,.252,.204,.041,.006,gray);
      b(bridge,X,1.218,.256,.165,.011,.005,black);
      b(bridge,X,1.217,.26,.012,.037,.002,red);
      tube(bridge,[[X+.098*i,1.106,-.178],[X+.198*i,1.157,-.218],[X+.181*i,1.412,-.157],[X+.104*i,1.564,-.088]],.009,blue);
      b(deck,.839*i,.461,.717,.041,.305,.029,gray);
      for(let z of [-.62,.62]){
        c(deck,.799*i,.154,z,.111,.019,nickel,16);
        c(deck,.799*i,.129,z,.124,.008,gray,18)
      }
    }
    // The probe head rotates around a graduated coupler. Index marks are
    // geometric even at extreme zoom, and travel with the entire Z axis.
    for(let k=0;k<4;k++)c(quill,0,.203+k*.008,0,.055,.0027,steel,24);
    for(let k=0;k<32;k++){
      const a=k*tau/32;
      b(quill,.0622*s(a),.25,.0622*co(a),k%4?.0025:.0035,k%4?.012:.023,.001,black).rotation.y=a
    }
    c(quill,0,.125,0,.022,.005,brass,12);
    c(quill,0,.121,0,.022,.002,trim,14);
    c(quill,0,.117,0,.021,.003,nickel,16);
    c(quill,0,.091,0,.015,.005,metal,10);
    b(quill,0,.278,.083,.006,.023,.003,red);
    for(let Y of [.538,.628,.717]){
      b(quill,.052,Y,.062,.009,.042,.002,metal);
      b(quill,-.052,Y,.062,.009,.042,.002,metal)
    }
    // Operator desk with a live deviation map, stylus rack and pendant.
    const desk=bench(w,1.831,.319,1.407,1.003);
    const screen=g(desk,-.018,0,-.173);
    c(screen,0,.973,0,.168,.032,gray);
    b(screen,0,1.194,0,.071,.448,.068,black,.007);
    display(screen,0,1.447,.039,1.022,-.287,true);
    const keys=g(desk,-.054,.977,.212);keys.rotation.y=-.217;
    b(keys,0,0,0,.501,.033,.201,trim,.01);
    for(let i=0;i<13;i++)for(let j=0;j<5;j++)b(keys,-.214+i*.036,.02,-.066+j*.033,.03,.011,.026,j%2?base:gray);
    b(keys,.341,.004,.02,.09,.038,.147,shell,.015);
    b(keys,.34,.026,.007,.005,.007,.069,black);
    const pc=g(desk,.362,.551,.221);
    b(pc,0,0,0,.276,.486,.446,base,.016);b(pc,0,.169,.226,.178,.012,.009,signal);
    for(let j=0;j<5;j++)b(pc,0,-.149+j*.033,.229,.161,.011,.01,trim);
    // Small jog pendant sits beside the keyboard at the end of its spiral cord.
    const pad=g(desk,-.502,.993,.116);pad.rotation.y=-.235;
    b(pad,0,0,0,.151,.069,.284,base,.017);
    b(pad,0,.031,0,.133,.024,.264,shell,.01);
    c(pad,0,.049,-.046,.05,.016,black,24);
    c(pad,0,.062,-.046,.017,.022,steel,10);
    c(pad,0,.073,-.046,.029,.02,trim,14);
    for(let i=0;i<3;i++)c(pad,(i-1)*.043,.051,.079,.015,.017,[blue,gray,red][i],12);
    const spiral=[];
    for(let i=0;i<=53;i++)spiral.push([-.53+.014*s(i*1.48),.99+.014*co(i*1.48),-.031-.0068*i]);
    tube(desk,spiral,.0038,trim);
    tube(desk,[[-.53,.986,-.392],[-.438,.973,-.439],[-.109,.967,-.386],[0,.994,-.246]],.006,black);
    // Separate stool with low backrest, clear of the inspection mechanism.
    const stool=g(w,1.905,0,1.48);stool.rotation.y=-.31;
    for(let i=0;i<5;i++){
      let a=i*tau/5;
      b(stool,.17*co(a),.139,-.17*s(a),.357,.061,.051,base,.01).rotation.y=a;
      c(stool,.308*co(a),.071,-.308*s(a),.047,.118,black,10)
    }
    c(stool,0,.321,0,.068,.437,steel,16);
    c(stool,0,.583,0,.282,.126,base,28);
    c(stool,0,.653,0,.274,.041,blue,28);
    b(stool,0,.806,.257,.076,.407,.044,base,.007);
    b(stool,0,1.002,.235,.41,.206,.077,base,.027);
    const gauges=cabinet(w,-2.038,.239,.831,1.185,.934,2);
    b(gauges,0,.959,0,.723,.041,1.02,black,.007);
    for(let j=0;j<3;j++){
      const Z=.39-j*.149;
      for(let i=0;i<5;i++){
        const h=.06+.021*i;
        c(gauges,(i-2)*.118,.979+h*.5,Z,.033,h,metal,14);
        c(gauges,(i-2)*.118,.978+h,Z,.018,.005,base,12)
      }
    }
    b(gauges,0,1.003,-.211,.549,.059,.354,gray,.007);
    c(gauges,-.108,1.271,-.224,.046,.506,steel,14);
    b(gauges,.027,1.322,-.221,.36,.141,.159,base,.009);
    b(gauges,.022,1.322,-.139,.182,.081,.016,cyan);
    c(gauges,.16,1.222,-.222,.015,.108,nickel,12);
    beacon(gauges,.23,.96,-.388);
    tag(gauges,'0.000',.022,1.323,-.128,.143,.051,'#163241');
    for(let j=0;j<3;j++){
      b(gauges,0,.989,.464-j*.149,.647,.018,.032,base);
      for(let k=-2;k<=2;k++)b(gauges,k*.118,.999,.464-j*.149,.058,.003,.009,nickel);
    }
    // Probe coordinates are local to the granite datum. Clear the part on every lateral move.
    // Four bores, two reference faces. The reference sphere is checked between sequences.
    const points=[[-.1394,.2674],[.1394,.2674],[.1394,.1246],[-.1394,.1246],[0,.282],[0,.11]];

    cycle=(t,state)=>{
      const k=t%17.4,phase=k/17.4;
      const index=Math.min(5,Math.floor(k/2.34));
      let x,z,y,stage;
      if(k<14.04){
        const u=(k%2.34)/2.34;
        const prev=index?points[index-1]:[-.54,-.563];
        const pt=points[index],travel=mix(u,.04,.438),down=mix(u,.46,.688)-mix(u,.793,.984);
        x=prev[0]+(pt[0]-prev[0])*travel;
        z=prev[1]+(pt[1]-prev[1])*travel;
        if(index<4){
          const edge=(index===0||index===3?-1:1)*.006* (mix(u,.71,.746)-mix(u,.754,.788));
          x+=edge;
        }
        y=1.386-(1.386-(index<4?contactY-.022:contactY))*down;
        stage=u<.44?'POSITION':u<.79?'TOUCH  /  '+(index+1):'CLEAR'
      }else{
        const u=(k-14.04)/3.36;
        x=-.54*mix(u,.02,.51);z=.11-.673*mix(u,.02,.51);
        y=1.386-.1945*(mix(u,.55,.72)-mix(u,.82,.983));
        stage='DATUM CHECK'
      }
      quill.position.set(x,y,z);
      carriage.position.set(x,0,z);
      bridge.position.z=z-.299;
      refresh(t,state,phase,stage,index)
    }
  }
  let previous=null,clock=0;
  function update(seconds,state='run'){
    if(previous===null)clock=seconds;
    else if(seconds<previous)clock=seconds;
    else if(state==='run')clock+=seconds-previous;
    previous=seconds;
    const c0=state==='fault'?0xff4333:state==='hold'?0xffa316:state==='off'?0x2a3b48:state==='idle'?0x46b4ff:0x54fcd2;
    signal.color.setHex(c0); signal.emissive.setHex(c0); signalHex='#'+c0.toString(16).padStart(6,'0');
    signal.emissiveIntensity=state==='off'?.04:state==='hold'||state==='fault'?1.3+.74*s(seconds*5.1):1.155;
    cycle(Math.max(0,clock),state);
  }
  update(0,'run');
  return update;
}
