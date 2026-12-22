const millTransfers=new Map();
// One atlas per cell serial. Clear gutters stop type bleeding between decals
// when the front of the machine recedes into the factory view.
function transfers(T,code){
  if(millTransfers.has(code))return millTransfers.get(code);
  // Headless geometry checks can run without a DOM or a drawing surface.
  if(typeof document==='undefined')return Object.assign(()=>{},{readout:()=>()=>{}});
  const cv=document.createElement('canvas');cv.width=1024;cv.height=768;
  const g=cv.getContext('2d'),black='#12202c',silver='#d5dce0',white='#f8fbfb';
  const bar=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const txt=(s,x,y,h,c=black,f='Arial')=>{g.font='bold '+h+'px '+f;g.fillStyle=c;g.fillText(s,x,y)};
  const rects={};
  function area(name,x,y,w,h,c){rects[name]=[x,y,w,h];bar(x-3,y-3,w+6,h+6,c)}
  area('asset',5,5,637,260,silver);
  bar(15,15,616,65,black);txt('FORGE',31,64,45,white);
  txt('VX / 3      MACHINE TOOL',224,59,26,white,'monospace');
  txt('ASSET   /   01-MC-'+code,26,126,32,black,'monospace');
  bar(25,139,586,3,black);
  txt('MACHINING CELL      /     3 AXES',26,175,24);
  for(let i=28;i<598;){let w=2+2*((i*29+Number(code))%5);bar(i,193,w,49,black);i+=w+3+i%4}
  area('auto',657,5,357,256,white);
  bar(657,5,357,134,'#ffc22d');
  for(let i=0;i<92;i++){let w=1+.57*i;bar(735-w,24+i,w*2,1.5,black)}
  txt('!',725,101,63,'#ffc22d');txt('AUTO',805,94,62);
  txt('MOVING AXES',683,190,42);txt('KEEP CLEAR',686,237,33);
  area('robot',5,281,658,142,black);
  txt('F O R G E',33,358,59,white);txt('R  /  '+code,423,359,56,'#ffbc16');
  bar(34,380,583,4,'#8297a4');txt('MATERIAL HANDLING     /     ROBOT ARM',35,412,20,silver,'monospace');
  // Character bank for live XYZ readout. Only UV addresses change at run time.
  const digits='0123456789+-. XYZ';
  area('digits',679,281,333,141,'#0d151d');
  for(let i=0;i<digits.length;i++)
    txt(digits[i],694+i%6*55,318+44*Math.floor(i/6),38,i<14?'#cff8ff':'#75cee8','monospace');
  area('scale',5,438,1008,73,'#c1c9cd');
  for(let i=0;i<=100;i++){
    bar(10+i*9.97,439,2,i%10?i%5?21:36:61,black);
    if(i%10===0&&i<100)txt(String(i*10),17+i*9.97,496,24,black,'monospace');
  }
  area('pad',5,528,526,210,'#525f68');
  let seed=37;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<520;i++)bar(5,529+rand()*207,524,.6,rand()>.5?'rgba(241,249,252,.18)':'rgba(0,7,14,.22)');
  for(let i=0;i<220;i++)bar(7+rand()*436,529+rand()*204,3+rand()*80,.75,rand()>.5?'rgba(241,249,252,.41)':'rgba(0,7,14,.51)');
  area('keys',546,528,463,221,black);
  txt('JOG',570,579,34,white);txt('AXIS',733,579,34,white);txt('FEED',867,579,34,white);
  bar(565,598,421,3,'#718693');
  txt('X+    Y+    Z+    HOME',570,653,32,silver,'monospace');
  txt('X−    Y−    Z−    STEP',570,712,32,silver,'monospace');
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map,roughness:.38,metalness:.28,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function apply(p,key,x,y,z,w,h){
    const [u,v,a,b]=rects[key],geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(u+uv.getX(i)*a)/1024,1-(v+(1-uv.getY(i))*b)/768);
    const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);obj.receiveShadow=true;p.add(obj);return obj;
  }
  const display=new T.MeshBasicMaterial({map,toneMapped:false});
  apply.readout=p=>{
    const g=new T.BufferGeometry(),pos=[],indices=[],chars=10;
    for(let i=0;i<chars*3;i++){
      const x=-.275+(i%chars)*.033,y=.339-Math.floor(i/chars)*.079,o=i*4;
      pos.push(x,y+.026,.154,x,y-.026,.154,x+.033,y-.026,.154,x+.033,y+.026,.154);
      indices.push(o,o+1,o+2,o,o+2,o+3);
    }
    const uv=new T.Float32BufferAttribute(new Float32Array(chars*3*8),2);
    uv.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',uv);g.setIndex(indices);g.computeVertexNormals();
    const screen=new T.Mesh(g,display);screen.userData.dynamic=true;p.add(screen);
    const field=v=>(v<-.0000005?'-':'+')+Math.abs(v*1000).toFixed(3).padStart(7,'0');
    let last='';
    return (x,y,z)=>{
      const s='X '+field(x)+'Y '+field(y)+'Z '+field(z);
      if(last===s)return;last=s;
      for(let i=0;i<s.length;i++){
        const c=digits.indexOf(s[i]),u=(691+c%6*55)/1024,v=1-(283+Math.floor(c/6)*44)/768;
        const w=30/1024,h=43/768,j=i*4;
        uv.setXY(j,u,v);uv.setXY(j+1,u,v-h);uv.setXY(j+2,u+w,v-h);uv.setXY(j+3,u+w,v);
      }
      uv.needsUpdate=true;
    }
  };
  millTransfers.set(code,apply);return apply;
}
/**
 * FORGE / 3-axis machining module, with an articulated transfer arm.
 * X across the bay, Z downstage, Y vertical. Metres. The 22 s loop is a
 * time-compressed visualization, independent of job costing and plant time.
 */
export function mill(ctx, parent, id) {
  const {T,box:B,cyl:C,mat:M,label:L,group:G,tube:pipe,part}=ctx;
  const PI=Math.PI, code=String(id).padStart(2,"0"), unit=G(parent);
  const decal=transfers(T,code);
  let root=unit;
  const ink=M(0x131f2a,.39,.37), rub=M(0x0d151d,.03,.65), coal=M(0x243240,.55,.31),
        steel=M(0x61758a,.74,.33), satin=M(0xa8b8c1,.76,.26), chrome=M(0xe0f3ff,.83,.2),
        milk=M(0xe1e9eb,.22,.31), shade=M(0xb3c3cb,.29,.36), snow=M(0xf2f8fc,.18,.32),
        darkBlue=M(0x1756c2,.39,.31), blue=M(0x196de3,.21,.36), wire=M(0x009cb8,.39,.25),
        gold=M(0xffb007,.25,.27), lemon=M(0xffcd24,.18,.31), rust=M(0xf86824,.18,.4),
        cyan=M(0x74eaff,.08,.27,1.45), mute=M(0x36475a,.52,.4),
        amber=M(0xffac13,.23,.29,1.45), mint=M(0x2cfdba,.1,.22,1.1),
        alarm=M(0xff3627,.08,.29,2.2);
  const glass=new T.MeshPhysicalMaterial({color:0x658da5,opacity:.25,transparent:true,roughness:.16,metalness:.12,depthWrite:false,side:T.DoubleSide,clearcoat:.6});
  glass.forceSinglePass=true;
  const moving=(o)=>{o.userData.dynamic=true;return o};
  const rigid=(p,x=0,y=0,z=0)=>{const o=G(p,x,y,z);o.userData.rigid=true;return o};
  const cap=(p,x,y,z,r,h,m,n=16)=>{const o=C(p,x,y,z,r,h,m,n);o.rotation.x=PI/2;return o};
  const roller=(p,x,y,z,r,h,m,n=16)=>{const o=C(p,x,y,z,r,h,m,n);o.rotation.z=PI/2;return o};
  function loom(p,pts,r,steps=140){
    const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    const geo=new T.TubeGeometry(curve,steps,r,8,false),pos=geo.attributes.position,n=geo.attributes.normal;
    for(let i=0;i<=steps;i++){
      const d=r*(.067*Math.sin(i*PI*.5)+.012*Math.cos(i*.135));
      for(let j=i*9;j<i*9+9;j++)pos.setXYZ(j,pos.getX(j)+d*n.getX(j),pos.getY(j)+d*n.getY(j),pos.getZ(j)+d*n.getZ(j));
    }
    geo.computeVertexNormals();
    const o=new T.Mesh(geo,rub);o.castShadow=o.receiveShadow=true;p.add(o)
  }
  function bolt(p,x,y,z,r=.013){
    cap(p,x,y,z,r,.009,satin,10);cap(p,x,y,z+.0047,r*.47,.002,rub,6);
  }
  function glow(p,x,y,z,w,h,d,m){const o=moving(B(p,x,y,z,w,h,d,m));o.castShadow=false;return o}
  function hazard(p,x,y,z,n=5) {
    B(p,x,y,z,.078*n,.077,.008,gold);
    for(let i=0;i<n;i++)B(p,x+(i-(n-1)/2)*.078,y,z+.006,.034,.080,.007,rub).rotation.z=-.44;
  }
  function vent(p,x,y,z,w,n,s=.048) {
    B(p,x,y,z,w+.04,n*s+.04,.025,coal,.01);
    for(let i=0;i<n;i++)B(p,x,y+(i-(n-1)*.5)*s,z+.018,w,s*.44,.026,steel).rotation.x=.2;
  }
  // Separate mounting frames only in the engineering viewer. In the factory all
  // non-moving geometry is still submitted as a single batch per material.
  const study=!!parent.userData.exploded, parts={};
  function layer(key,x=0,y=0,z=0){
    if(!study)return;
    if(!parts[key]){
      const object=rigid(unit);
      object.name='C02 · '+key;
      parts[key]={object,offset:new T.Vector3(x,y,z)};
    }
    root=parts[key].object;
  }
  const cx=-.24,cy=1.27,cz=.23;
  // Enclosure. The centre is hollow for the head, sliding doors and loading path.
  B(root,0,.18,-.62,3.96,.30,2.86,rub,.075);
  for(const x of [-1.8,1.8])for(const z of [-1.81,.51]){
    C(root,x,.044,z,.135,.08,ink);C(root,x,.094,z,.078,.12,satin)
  }
  B(root,0,.51,-.66,4.24,.56,2.99,coal,.07);
  B(root,0,.94,-.67,4.27,.33,3.02,milk,.044);
  for(const x of [-1.65,-.56,.54,1.64]){
    B(root,x,.531,.832,1.016,.392,.04,ink,.018)
    B(root,x,.546,.855,.970,.323,.015,mute,.016)
    B(root,x,.59,.869,.21,.039,.021,rub,.008)
    for(const k of [-1,1])cap(root,x+k*.43,.432,.872,.013,.014,satin,6);
  }
  B(root,0,1.054,.832,4.08,.057,.066,coal,.02);
  // Folded apron, drip return and two warm-rolled service catches.
  B(root,0,.805,.843,4.121,.01,.011,steel);
  B(root,0,.81,.849,4.117,.004,.005,satin);
  for(const j of [-1,1]){
    B(root,j*1.681,.937,.841,.435,.113,.023,shade,.009);
    B(root,j*1.681,.937,.854,.351,.057,.015,ink,.006);
    B(root,j*1.681,.946,.864,.274,.022,.016,satin);
    for(let k of [-1,1])bolt(root,j*1.681+k*.192,.937,.855,.011);
  }
  layer("rear",0,.29,-1.10);
  B(root,0,2,-2.051,4.16,1.88,.25,coal,.02);
  B(root,cx,1.83,-1.905,2.48,1.53,.12,steel,.02);
  for(const k of [-1,1]){
    layer("rear");
    B(root,cx+k*.53,1.89,-1.796,.18,1.43,.155,ink);
    B(root,cx+k*.53,1.89,-1.695,.112,1.43,.05,satin);
    layer(k<0?"west":"east",1.88*k,.55,-.55);
    B(root,cx+k*1.024,1.87,-.632,.17,1.61,2.554,shade,.035);
    B(root,cx+k*.91,1.945,-.49,.058,1.28,.048,cyan);
    B(root,cx+k*.966,2.37,.088,.08,.052,1.15,cyan);
  }
  for(const [x,w] of [[-1.675,.925],[1.445,1.39]]) {
    layer(x<0?"west":"east");
    B(root,x,1.91,-.76,w,1.67,2.81,shade,.045);
    B(root,x,1.874,.806,w-.025,1.524,.13,milk,.038);
  }
  layer("canopy",0,2.17,-1.05);
  B(root,0,2.779,-.66,4.292,.342,3.04,milk,.052);
  B(root,cx,2.618,.838,2.43,.137,.172,coal,.017);
  B(root,cx,2.61,.93,2.32,.027,.027,satin);
  B(root,cx,2.537,.53,1.94,.044,.084,cyan);
  layer("west");
  B(root,-1.777,1.926,.882,.49,1.36,.051,ink,.015);
  B(root,-1.777,2.38,.917,.425,.386,.045,darkBlue,.016);
  L(root,code,-1.773,2.389,.947,.34,.231,'#ffffff');
  L(root,'VMC',-1.775,2.041,.914,.3,.094,'#bbd0df');
  vent(root,-1.775,1.55,.921,.342,7);
  hazard(root,-1.767,1.153,.885,6);
  decal(root,'auto',-1.769,1.834,.912,.192,.138);
  for(let k of [-1,1])for(let j of [-1,1])bolt(root,-1.777+.213*k,1.926+j*.643,.909);
  layer('canopy');
  L(root,'F O R G E',-.149,2.798,.873,1.13,.127,'#1a3145');
  L(root,'VX   /   3',1.69,2.79,.873,.55,.078,'#385069');
  B(root,-1.933,2.805,.868,.206,.037,.018,darkBlue);
  B(root,-1.97,2.731,.868,.136,.036,.018,darkBlue);
  layer("east");
  B(root,1.043,1.88,.881,.369,1.298,.047,coal,.024);
  for(let i=0;i<7;i++)cap(root,1.033,1.434+i*.124,.909,.046,.024,[steel,steel,steel,blue,blue,blue,steel][i]);
  for(let j=0;j<7;j++){
    cap(root,1.033,1.434+j*.124,.924,.032,.009,ink,12);
    cap(root,1.033,1.434+j*.124,.932,.019,.012,j===4?mint:mute,12);
    B(root,1.135,1.446+j*.124,.906,.063,.011,.006,satin);
    B(root,1.127,1.421+j*.124,.906,.047,.004,.006,steel);
  }
  decal(root,'asset',1.695,1.217,.875,.437,.177);
  // Both side skins have a gasketed access panel, hardware and blower vent.
  for(const k of [-1,1]){
    layer(k<0?"west":"east");
    const wall=G(root,2.14*k,0,-.61); wall.rotation.y=PI/2*k;
    B(wall,0,1.86,0,2.84,1.45,.048,coal,.02);
    for(const j of [-1,1]){
      B(wall,j*.707,1.859,.03,1.397,1.42,.046,milk,.028);
      B(wall,j*.154,1.787,.061,.087,.346,.039,ink,.015);
      B(wall,j*.154,1.814,.09,.047,.175,.035,satin,.014);
      for(const y of [1.344,2.367])B(wall,j*1.327,y,.061,.057,.146,.035,steel,.012)
    }
    vent(wall,.773,1.545,.071,.717,8);
    decal(wall,'asset',.872,2.229,.056,.531,.217);
    for(let i of [-1,1])for(let j of [-1,1])bolt(wall,i*1.327,1.858+j*.658,.056);
    L(wall,'F  /  '+code,-.819,2.183,.066,.812,.216,'#20344f');
    B(wall,-.803,1.962,.063,.853,.042,.016,darkBlue);
    vent(wall,0,.495,0,2.034,5,.063);
  }
  // Roof chiller, service lines, keyed cable connectors, extraction grids.
  layer("canopy");
  B(root,-.116,2.961,-.759,2.408,.069,2.165,steel,.033);
  B(root,-.116,3.004,-.759,2.335,.047,2.1,shade,.015);
  for(let i=0;i<10;i++)B(root,-.12,3.042,-1.65+i*.194,2.248,.037,.035,milk,.013);
  B(root,1.58,3.01,-1.08,.81,.203,1.65,ink,.052);
  for(const z of [-1.46,-.717]) {
    C(root,1.578,3.12,z,.331,.05,steel,28);C(root,1.578,3.151,z,.298,.025,rub,28);
    for(let i=0;i<6;i++)B(root,1.578,3.172,z,.553,.012,.026,mute).rotation.y=PI*i/6;
    C(root,1.578,3.19,z,.092,.039,satin,14);
    for(let k of [-1,1])for(let j of [-1,1]){
      C(root,1.578+k*.31,3.118,z+j*.293,.019,.009,satin,8);
      C(root,1.578+k*.31,3.124,z+j*.293,.009,.004,ink,6);
    }
  }
  for(let i=0;i<3;i++)pipe(root,[[-1.848+i*.132,2.94,.235],[-1.848+i*.132,3.092,.079],[-1.848+i*.132,3.102,-1.765],[-1.848+i*.132,2.969,-2.055]],.043,[ink,wire,ink][i]);
  // Signal tower & industrial pendant
  const st=G(root,-1.7,2.945,.541);
  C(st,0,.036,0,.135,.071,ink);C(st,0,.113,0,.041,.183,steel);
  const stack=[];
  for(let i=0;i<3;i++) {
    C(st,0,.18+i*.091,0,.081,.024,rub);
    stack.push(moving(C(st,0,.224+i*.091,0,.075,.07,steel)))
  }
  C(st,0,.454,0,.083,.047,rub);
  layer("panel",2.31,-.12,.386);
  B(root,1.712,1.89,.958,.147,.185,.58,mute,.036);
  const panel=G(root,1.721,1.926,1.167);panel.rotation.y=-.28;
  loom(panel,[[-.14,-.533,-.046],[-.139,-.693,-.054],[.021,-.776,-.072],[.155,-.707,-.128],[.163,-.534,-.318]],.021,92);
  B(panel,0,0,0,.728,1.19,.197,ink,.05);
  B(panel,0,.226,.104,.641,.522,.031,steel,.026);
  B(panel,0,.226,.13,.6,.474,.027,rub,.017);
  B(panel,0,.419,.145,.577,.055,.012,darkBlue);
  L(panel,'VX  /  AXIS    '+code,-.089,.417,.155,.325,.036,'#ffffff');
  const readout=decal.readout(panel);
  for(let a=0;a<3;a++){
    B(panel,.173,.339-a*.079,.15,.174,.036,.006,mute);
    B(panel,.17-a*.023,.339-a*.079,.155,.163-a*.046,.026,.006,[cyan,cyan,amber][a]);
  }
  const progress=glow(panel,0,.069,.15,.524,.019,.011,mint);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++)if(j===0||i<2||i>5)B(panel,-.265+i*.075,-.082-j*.071,.116,.055,.05,.043,j===0?shade:(i===7?blue:mute),.008);
  B(panel,0,-.229,.117,.289,.179,.041,steel,.014);
  decal(panel,'keys',0,-.229,.139,.275,.138);
  cap(panel,-.212,-.456,.119,.096,.056,steel);
  cap(panel,-.212,-.456,.164,.075,.064,rub,12);
  cap(panel,.205,-.454,.131,.095,.04,lemon);
  cap(panel,.205,-.454,.176,.066,.072,M(0xce281d,.2,.26));
  for(const k of [-1,1])cap(panel,k*.051,-.439,.138,.034,.062,k>0?mint:rust);
  for(let k of [-1,1])for(let j of [-1,1])bolt(panel,k*.321,j*.549,.099,.012);
  for(let j=0;j<15;j++){
    const a=(j-7)*PI/10;
    B(panel,-.212+.063*Math.sin(a),-.456+.063*Math.cos(a),.196,.003,j%5?.01:.017,.002,j===0?milk:steel).rotation.z=-a;
  }
  cap(panel,-.212,-.456,.197,.045,.008,coal);
  B(panel,-.212,-.424,.203,.006,.022,.006,lemon);
  // Tool magazine with tapered holders.
  layer("magazine",-1.66,.66,.64);
  for(let j=0;j<5;j++) {
    const x=cx-.69+.327*j;
    C(root,x,2.328,-1.345,.095,.174,mute);
    C(root,x,2.218,-1.345,.078,.065,chrome);
    C(root,x,2.114,-1.345,.025,.15,steel);
  }
  B(root,cx,2.486,-1.344,1.686,.122,.316,coal,.021);
  layer("fixture",0,.45,.92);
  // T-slots and fixed vise. Fingers grip along X, vise holds across Z.
  B(root,cx,1.135,cz-.11,1.72,.081,.971,satin,.024);
  decal(root,'scale',cx,1.131,cz+.378,1.011,.056);
  for(let j=0;j<6;j++)B(root,cx,1.179,cz-.505+j*.151,1.68,.009,.022,coal);
  B(root,cx,1.204,cz,.609,.047,.432,steel,.015);
  for(const k of [-1,1]){
    B(root,cx,1.225,cz+k*.151,.451,.081,.074,satin,.015);
    decal(root,'pad',cx,1.224,cz+k*.151+.0375,.404,.056);
    for(const l of [-1,1])C(root,cx+l*.176,1.269,cz+k*.15,.021,.011,coal,6);
  }
  // Short curls of alloy swarf accumulated in the two forward drain slots.
  for(let j=0;j<10;j++){
    const x=cx+(j%2?1:-1)*(.353+.183*(1+Math.cos(j*17.1)));
    const z=cz+.25-.151*(j%2);
    let pts=[];
    for(let i=0;i<8;i++)pts.push([x+.004*i,1.187+.008*Math.sin(i*1.95+j),z+.01*Math.cos(i*1.95+j)]);
    const spline=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    root.add(new T.Mesh(new T.TubeGeometry(spline,11,.0023,4,false),j%4?chrome:steel));
  }
  // Bypass slides move independently, with a laminated front window.
  const doors=[-1,1].map(k=>{
    layer(k<0?"west":"east");
    const d=rigid(root,cx+k*.472-.181,0,.728); d.scale.x=k<0?.616:1.384;
    for(const dx of [-.426,.426])B(d,dx,1.857,0,.089,1.493,.085,ink,.012);
    B(d,0,1.207,0,.931,.181,.096,ink,.017);
    B(d,0,2.499,0,.934,.168,.096,ink,.013);
    B(d,0,1.307,.038,.788,.022,.017,satin);
    B(d,0,2.398,.038,.788,.022,.017,satin);
    B(d,0,1.182,.055,.746,.021,.01,blue);
    B(d,k*.412,1.861,.063,.041,.562,.053,satin,.013);
    B(d,k*.412,1.861,.094,.045,.401,.031,rub,.01);
    for(let j of [-1,1]){
      B(d,k*.412,1.861+.213*j,.087,.049,.024,.061,steel,.005);
      for(const dx of [-.415,.415])bolt(d,dx,1.865+j*.578,.051,.011);
    }
    const w=moving(B(d,0,1.854,-.006,.778,1.112,.026,glass));
    w.castShadow=false;return d;
  });
  layer("spindle",0,1.10,.37);
  const spindle=rigid(root,cx,2.12,cz);
  B(spindle,0,.509,0,.436,.328,.411,milk,.042);
  B(spindle,0,.539,.209,.271,.038,.021,blue);
  C(spindle,0,.352,0,.159,.13,mute);
  C(spindle,0,.24,0,.114,.121,satin);
  C(spindle,0,.159,0,.079,.07,ink);
  for(const k of [-1,1]){
    pipe(spindle,[[k*.125,.4,0],[k*.198,.278,0],[k*.167,.178,.035],[k*.114,.127,.058]],.023,darkBlue);
    cap(spindle,k*.111,.128,.06,.026,.052,rust);
  }
  const bit=rigid(spindle); C(bit,0,.105,0,.041,.066,chrome,12);
  C(bit,0,.037,0,.018,.087,steel,12);
  B(bit,0,.037,0,.037,.09,.01,chrome);
  for(let k of [-1,1]){
    const p=[];
    for(let j=0;j<8;j++)p.push([k*.016*Math.cos(j*.495),j*.01,k*.016*Math.sin(j*.495)]);
    pipe(bit,p,.004,chrome);
  }
  bit.scale.x=bit.scale.z=.63
  const jet=rigid(spindle);
  const fluid=new T.MeshStandardMaterial({color:0xbcefff,roughness:.1,metalness:.24,transparent:true,opacity:.6,depthWrite:false});
  for(const k of [-1,1])pipe(jet,[[k*.105,.12,.051],[k*.049,.064,.025],[k*.008,.015,0]],.0059,fluid);
  const jetFX=new T.BufferGeometry(),arr=new Float32Array(3*228);
  jetFX.setAttribute('position',new T.BufferAttribute(arr,3));
  const foam=new T.PointsMaterial({size:.010,color:0xc8eeff,transparent:true,opacity:.82,depthWrite:false})
  foam.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * (0.28+0.76*fract(float(gl_VertexID)*.7548776));')
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 uvMist=gl_PointCoord-.5;
     float r=length(uvMist);
     diffuseColor.a*=(1.-smoothstep(.22,.5,r))*(.6+.4*smoothstep(.10,.38,r));
     outgoingLight*=.8+1.6*max(0.,1.-7.*length(uvMist+vec2(.12,.17)));
     #include <opaque_fragment>
    `)
  }
  const mist=moving(new T.Points(jetFX,foam));
  spindle.add(mist);mist.frustumCulled=false;
  // Moving overhead bridge and telescopic ram. The tool parks clear of the gripper.
  const bridge=rigid(root);
  B(bridge,0,2.467,0,1.826,.188,.422,steel,.023);
  B(bridge,0,2.473,.222,1.748,.073,.045,satin);
  const ram=moving(B(root,cx,2.298,cz,.246,1,.247,mute));
  // Segregated powered stock lanes. Index underneath the cover after the deposit.
  layer("belt",1.605,0,.54);
  const input=.55,output=1.28, trayZ=2.65,trayY=.96,pitch=.36, conveyorX=.915;
  for(const x of [.286,1.544])for(const z of [1.368,2.762]){
    B(root,x,.451,z,.073,.793,.082,steel,.011);C(root,x,.037,z,.092,.068,ink,12)
  }
  B(root,conveyorX,.292,2.067,1.33,.105,1.483,coal,.02);
  B(root,conveyorX,.73,2.014,1.443,.242,1.844,mute,.037);
  for(const x of [input,output]){
    for(let i=0;i<17;i++)roller(root,x,.873,1.257+i*.099,.044,.556,satin,10);
    for(const side of [-1,1]){
      B(root,x+side*.312,.861,2.06,.066,.138,1.786,steel,.009);
      B(root,x+side*.312,.923,2.06,.047,.035,1.78,ink);
    }
    B(root,x,.769,2.95,.568,.246,.044,milk,.013);
    L(root,(x===input?'STOCK':'OUT  /  QA'),x,.775,2.98,.395,.084,'#132d42');
    B(root,x,.673,2.98,.505,.018,.014,x===input?blue:mint);
  }
  B(root,conveyorX,1.085,1.243,1.438,.109,.385,steel,.022);
  for(const x of [.222,1.607])B(root,x,.958,1.243,.065,.298,.381,ink);
  hazard(root,conveyorX,1.084,1.438,15);
  const blanks=rigid(root),done=rigid(root);
  for(let i=1;i<=4;i++)part(blanks,input,trayY,trayZ-i*pitch,false);
  for(let i=1;i<=3;i++)part(done,output,trayY,trayZ-i*pitch,true);
  root=unit;
  const billet=rigid(root),adapter=rigid(root);
  part(billet,0,0,0,false);const machined=part(adapter,0,0,0,true,true);
  // Seven teaching passes. Each insert uncovers its own feature at the tool.
  // These are visualization timings and carry no numerical control commands.
  const cuts=[[0,0,.0714,0,8.78,9.86],[-.1088,0,.0136,.0238,10.08,10.64],[-.1394,-.0714,.01122,0,10.81,11.065],[-.1394,.0714,.01122,0,11.26,11.525],[.1394,.0714,.01122,0,11.83,12.088],[.1088,0,.0136,.0238,12.275,12.815],[.1394,-.0714,.01122,0,13.02,13.32]]
  const fills=cuts.map(([x,z,r,len])=>{
    const plug=moving(G(adapter,x,0,z))
    const material=machined.material
    if(len){B(plug,0,0,0,2*r+.004,.085,len*2,material)
     for(const f of [-1,1])C(plug,0,0,len*f,r+.002,.085,material,28)
    }else C(plug,0,0,0,r+.002,.085,material,36)
    return plug
  })
  // High-visibility perimeter frame, return gates and anchored foot plates.
  for(const k of [-1,1]){
    layer("perimeter");
    const x=k*2.291;
    for(const z of [.71,3.078]){
      B(root,x,.037,z,.201,.069,.204,coal,.01);
      for(const q of [-1,1])C(root,x+.066*q,.079,z+.069*q,.015,.018,satin,6);
      B(root,x,.853,z,.072,1.661,.073,gold,.012);
      B(root,x,1.686,z,.08,.061,.08,ink,.01);
      B(root,x,.252,z,.08,.28,.08,ink,.008);
    }
    for(const y of [.226,1.113,1.611])B(root,x,y,1.902,.062,.064,2.364,y===.226?gold:ink,.01);
    for(let j=1;j<15;j++)B(root,x,.912,.71+j*.157,.012,1.354,.012,mute);
    for(let j=1;j<8;j++)B(root,x,.246+j*.17,1.902,.012,.012,2.322,mute);
    B(root,x-k*.051,.867,3.076,.082,1.396,.086,ink,.01);
    B(root,x-k*.051,.872,3.127,.029,1.274,.016,amber);
    B(root,x-k*.32,.095,3.078,.599,.12,.092,steel,.016);
    hazard(root,x-k*.32,.094,3.129,7);
  }
  // Robot pedestal, rotary axis, reducers, wrist and parallel gripper.
  layer("robot",-1.50,0,.54);
  const bx=-1.05,bz=2.14,shoulder=1.06,fore=1.32,upper=1.33,tool=.36;
  B(root,bx,.086,bz,.846,.148,.852,coal,.042);
  B(root,bx,.342,bz,.641,.454,.652,mute,.038);
  B(root,bx,.566,bz,.749,.084,.746,steel,.014);
  B(root,bx,.352,bz+.33,.442,.254,.017,rub,.01);
  L(root,'RBT • '+code,bx,.357,bz+.345,.362,.102,'#eff9ff');
  // Cable glands feed the rotary pedestal. Relief boots and a short exposed
  // trunk keep the service loop visible as the base yaws.
  for(let k of [-1,1]){
    for(let j of [-1,1])bolt(root,bx+k*.19,.352+j*.099,bz+.341,.012);
    B(root,bx+k*.25,.35,bz+.328,.022,.153,.014,steel);
    roller(root,bx-.323,.363,bz+k*.073,.068,.031,satin,6);
    roller(root,bx-.354,.363,bz+k*.073,.055,.048,rub);
  }
  B(root,bx,.548,bz+.374,.637,.008,.005,ink);
  B(root,bx,.591,bz+.374,.637,.006,.005,satin);
  for(let i=0;i<4;i++){
    const x=bx+(i%2?.356:-.356),z=bz+(i<2?.356:-.356);
    C(root,x,.173,z,.038,.045,satin,6);
  }
  C(root,bx,.635,bz,.34,.083,rub,28);
  C(root,bx,.691,bz,.306,.059,satin,28);
  const turn=rigid(root,bx,shoulder,bz);
  C(turn,0,-.279,0,.295,.154,gold,24);
  B(turn,-.044,-.134,0,.428,.294,.499,gold,.064);
  B(turn,-.265,-.159,0,.134,.226,.292,ink,.033);
  for(const k of [-1,1]){
    B(turn,-.13,-.213,.249*k,.081,.047,.013,rub);
    B(turn,-.13,-.213,.257*k,.017,.033,.004,lemon);
  }
  function bearing(p,x,r,w){
    cap(p,x,0,0,r,w,gold,22);
    for(const k of [-1,1]){
      cap(p,x,0,k*(w*.5+.016),r*.825,.048,rub);
      cap(p,x,0,k*(w*.5+.04),r*.67,.034,satin);
      cap(p,x,0,k*(w*.5+.06),r*.454,.03,gold,16);
      cap(p,x,0,k*(w*.5+.076),r*.313,.006,ink,22);
      cap(p,x,0,k*(w*.5+.08),r*.281,.008,gold,22);
      cap(p,x,0,k*(w*.5+.085),r*.119,.005,satin,12);
      cap(p,x,0,k*(w*.5+.088),r*.071,.003,rub,6);
      B(p,x,r*.368,k*(w*.5+.075),r*.055,r*.144,.004,ink);
      B(p,x,r*.705,k*(w*.5+.042),r*.044,r*.09,.008,lemon);
      for(let i=0;i<6;i++)cap(p,x+Math.cos(i*PI/3)*r*.561,Math.sin(i*PI/3)*r*.561,k*(w*.5+.059),r*.057,.018,rub,6);
    }
  }
  bearing(turn,0,.236,.5);
  const rising=rigid(turn), reach=rigid(rising,upper), wrist=rigid(reach,fore), axis=rigid(wrist);
  // Bellied castings and raised cheeks leave the rotating reducers legible.
  B(rising,.65,0,0,1.201,.302,.342,gold,.077);
  B(rising,.381,.016,0,.534,.351,.357,gold,.066);
  B(rising,.65,.157,0,.802,.057,.263,lemon,.022);
  for(const k of [-1,1]){
    B(rising,.695,0,.172*k,.923,.227,.042,gold,.02);
    B(rising,.578,0,.196*k,.491,.118,.02,rub,.01);
    for(let j=0;j<4;j++) B(rising,.416+j*.087,0,.208*k,.043,.093,.008,lemon).rotation.z=-.35;
  }
  loom(rising,[[.057,.165,0],[.234,.254,0],[.886,.243,0],[1.153,.264,0],[1.296,.151,0]],.045,144);
  pipe(rising,[[.085,.142,.06],[.204,.225,.075],[.46,.24,.075],[.877,.227,.066],[1.102,.243,.053],[1.225,.182,.042]],.017,steel);
  pipe(rising,[[.126,.192,-.052],[.311,.257,-.059],[.859,.244,-.063],[1.02,.253,-.052],[1.229,.198,-.066]],.012,rub);
  for(const k of [-1,1]){
    const face=G(rising,.914,0,.194*k);if(k<0)face.rotation.y=PI;
    decal(face,'auto',0,0,0,.123,.088);
    for(let j of [-1,1])bolt(face,.084*j,.063,0,.011);
    B(rising,.639,-.133,.164*k,.614,.008,.01,rub);
  }
  for(let i=0;i<3;i++)roller(rising,.4+.244*i,.255,0,.06,.044,satin,10);
  bearing(rising,upper,.214,.375);
  B(reach,.571,0,0,1.033,.257,.26,gold,.055);
  B(reach,.871,0,0,.412,.226,.26,gold,.052);
  roller(reach,1.148,0,0,.126,.327,gold,16);
  for(const x of [.983,1.162])roller(reach,x,0,0,.134,.054,ink,16);
  for(const k of [-1,1]){
    B(reach,.485,0,.126*k,.611,.19,.023,lemon,.01);
    const tag=G(reach,.495,0,.139*k);if(k<0)tag.rotation.y=PI;
    B(tag,0,0,0,.532,.113,.009,rub);
    decal(tag,'robot',0,0,.006,.49,.106);
    for(let j of [-1,1])bolt(tag,j*.249,0,.005,.01);
  }
  loom(reach,[[.026,.139,0],[.265,.213,0],[.697,.205,0],[.893,.168,0],[1.092,.067,0]],.036,108);
  for(let x of [.296,.642]){
    B(reach,x,.162,0,.032,.087,.097,steel);
    roller(reach,x,.211,0,.041,.028,steel,12);
  }
  for(const k of [-1,1]){
    B(reach,.927,0,.13*k,.009,.145,.004,rub);
    B(reach,.898,0,.13*k,.023,.112,.003,lemon);
  }
  pipe(reach,[[.055,.167,.062],[.283,.226,.067],[.682,.208,.065],[.919,.143,.055]],.015,wire);
  bearing(reach,fore,.127,.201);
  C(wrist,0,-.104,0,.104,.144,gold,16);
  C(wrist,0,-.179,0,.103,.044,rub,16);
  C(axis,0,-.213,0,.089,.047,satin,16);
  B(axis,0,-.25,0,.479,.08,.12,ink,.017);
  B(axis,0,-.253,.064,.292,.044,.019,satin);
  B(axis,0,-.253,.074,.267,.011,.004,rub);
  for(const k of [-1,1]){
    bolt(axis,.205*k,-.252,.062,.013);
    C(axis,k*.039,-.161,0,.052,.015,steel);
  }
  const fingers=[-1,1].map(k=>{
    const f=rigid(axis);
    B(f,0,-.299,0,.053,.084,.113,satin,.008);
    B(f,0,-.351,0,.035,.079,.095,rub,.006);
    for(let j=0;j<4;j++)B(f,k*.017,-.345-j*.011,0,.003,.004,.08,satin);
    B(f,0,-.316,.052,.042,.023,.018,lemon);
    return f
  });
  // Neutral cable bend at the base and routing back into the utility manifold.
  pipe(root,[[bx-.361,.364,bz-.073],[bx-.48,.256,bz-.091],[bx-.618,.067,bz-.216],[-1.778,.064,1.3],[-1.778,.16,.819]],.047,rub);
  pipe(root,[[bx-.36,.363,bz+.073],[bx-.555,.298,bz+.127],[bx-.719,.057,bz-.217],[-1.892,.054,1.283],[-1.892,.168,.8]],.025,wire);
  let expand,toolLine,transfer;
  if(study){
    const copper=M(0xc26b33,.75,.26), winding=M(0xff9449,.49,.23,.22),
      lightAl=M(0xc6dbe6,.61,.26), teal=M(0x2ddce5,.43,.26,.47);
    // Thin edges persist over the translucent outer castings. Use isolated
    // materials so inspecting the cell cannot affect the four working mills.
    const outlines=new T.LineBasicMaterial({color:0x96d9ff,transparent:true,opacity:0,depthWrite:false});
    const ghosts=[];
    function ghost(n,floor,edge=false){
      if(!n.isMesh||!n.material)return;
      const orig=n.material,alt=orig.clone();
      alt.transparent=true;alt.depthWrite=false;alt.side=T.FrontSide;
      n.userData.dynamic=true;
      if(edge){
        n.geometry.computeBoundingBox();
        const s=n.geometry.boundingBox.getSize(new T.Vector3());
        const mesh=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(s.x,s.y,s.z)),outlines);
        n.add(mesh);
      }
      ghosts.push({n,orig,alt,floor,cast:n.castShadow});
    }
    for(const key of ["east","west","canopy","rear"]){
      const o=parts[key].object;
      for(const n of o.children.slice()){
        if(!n.geometry)continue;
        n.geometry.computeBoundingBox();
        const dims=n.geometry.boundingBox.getSize(new T.Vector3());
        if(dims.x>0&&dims.y>.25&&dims.z>1.4)
          ghost(n,key==="canopy"?.44:.09,true);
        else if(dims.z>1.2&&dims.y>.22)ghost(n,.22,true);
        else if(key==="rear"&&dims.x>2.2&&dims.y>.92)ghost(n,.16,true);
        else if(n.material===glass)ghost(n,.16);
      }
    }

    const faint=[];
    parts.perimeter.object.traverse(n=>{if(n.isMesh)faint.push(n)});
    for(const n of faint)ghost(n,.025);
    const ex=rigid(unit);
    // Common mounting rails under the T-slot platen. Screw, coupling and motor
    // remain distinct. The display exaggerates separation to expose the bearings.
    const base=rigid(ex);
    const groups=[];
    function frame(p,dx,dy,dz) {
      const g=rigid(p);groups.push({g,dx,dy,dz});return g;
    }
    function spool(p,x,y,z,r,h,metal){
      const hub=G(p,x,y,z);
      roller(hub,0,0,0,r*.85,h,steel,24);
      for(const sign of [-1,1]){
        roller(hub,sign*h*.48,0,0,r+.008,.048,coal,20);
        roller(hub,sign*h*.46,0,0,r+.015,.014,chrome,20);
      }
      for(let i=0;i<12;i++){
        const a=i*PI/6;B(hub,0,r*.90*Math.cos(a),r*.90*Math.sin(a),h*.79,r*.177,r*.34,metal,.006).rotation.x=a;
      }
      return hub;
    }

    B(base,cx,1.124,-.305,1.977,.07,1.964,steel,.012);
    for(let k of [-1,1]){
      const x=cx+k*.72;
      B(base,x,1.191,-.291,.149,.084,1.891,lightAl,.01);
      B(base,x,1.235,-.291,.057,.015,1.85,teal);
      for(let i=0;i<8;i++)C(base,x,1.245,-1.1+i*.23,.016,.017,ink,6);
      B(base,x,1.251,0,.225,.079,.252,darkBlue,.014);
    }
    cap(base,cx,1.21,-.311,.035,1.689,chrome);
    for(let j=0;j<23;j++)cap(base,cx,1.21,-1.084+.065*j,.042,.015,mute,10);
    cap(base,cx,1.21,-1.27,.106,.27,coal);
    const cross=frame(ex,0,.077,.72);
    B(cross,cx,1.231,.084,2.081,.089,.975,ink,.011);
    for(const k of [-1,1]){
      B(cross,cx,1.31,.084+.342*k,2.172,.097,.109,chrome,.01);
      B(cross,cx,1.365,.084+.342*k,1.872,.016,.035,cyan);
      for(let j=0;j<9;j++) C(cross,cx-1.02+j*.259,1.374,.084+.342*k,.017,.019,ink,6);
      for(let side of [-1,1])B(cross,cx+.608*side,1.412,.084+.342*k,.274,.122,.147,blue,.022);
    }
    // Helical ball screw and nut, concealed in the assembled cell.
    roller(cross,cx+.13,1.373,.096,.048,2.51,satin,18);
    for(let i=0;i<46;i++)roller(cross,cx-1.042+i*.049,1.373,.096,.058,.015,steel,12);
    spool(cross,cx,1.373,.096,.103,.291,copper);
    for(let k of [-1,1]){
      roller(cross,cx+k*.94,1.373,.096,.095,.125,steel);
      roller(cross,cx+k*.94,1.373,.096,.097,.051,gold);
      for(let j=0;j<4;j++)B(cross,cx+k*(.43+j*.069),1.373,.532,.041,.089,.057,lemon);
    }
    const fixture=parts.fixture.object;
    // Visually separate the clamping deck and show the retaining screws.
    const vise=frame(fixture,0,.102,0);
    for(const child of fixture.children.slice())if(child!==vise&&child.position.y>1.19)vise.add(child);
    const viseBolts=frame(vise,0,0,0);
    for(let k of [-1,1]){
      for(let j of [-1,1]){
        const x=cx+.263*k,z=cz+j*.159;
        C(viseBolts,x,1.211,z,.024,.085,chrome,10);
        C(viseBolts,x,1.248,z,.037,.021,ink,6);
        C(viseBolts,x,1.262,z,.014,.013,chrome,6);
      }
    }
    // Servo drive rack and regulator cabinet, including bus bars and encoders.
    const drive=frame(ex,1,.64,0);
    B(drive,1.32,1.692,-.79,1.086,1.355,.127,coal,.021);
    B(drive,1.32,1.686,-.708,.987,1.262,.041,steel,.012);
    B(drive,1.32,1.03,-.312,1.084,.094,1.061,coal,.014);
    for(let j=0;j<3;j++){
      const x=1.013+.305*j;
      B(drive,x,1.903,-.541,.267,.714,.302,ink,.018);
      B(drive,x,1.954,-.376,.229,.54,.047,shade,.013);
      B(drive,x,2.145,-.341,.186,.096,.028,ink);
      B(drive,x-.017,2.145,-.323,.112,.026,.011,mint);
      L(drive,['X','Y','Z'][j],x,1.996,-.347,.106,.099,'#101923');
      for(let k=0;k<5;k++)B(drive,x,1.758+k*.036,-.346,.173,.016,.014,steel);
      for(const k of [-1,1]){
        cap(drive,x+.057*k,1.623,-.376,.029,.092,chrome);
        pipe(drive,[[x+.057*k,1.618,-.331],[x+.057*k,1.576,-.241],[x+.068*k,1.394,-.223],[x+.04*k,1.275,-.61]],.016,k<0?wire:copper);
      }
      for(let k=0;k<4;k++)B(drive,x-.08+k*.05,2.274,-.528,.025,.061,.202,satin);
    }
    const motor=frame(ex,.902,.19,.464);
    roller(motor,1.243,1.26,.354,.065,.967,chrome,20);
    spool(motor,1.306,1.26,.354,.171,.416,winding);
    for(let i=0;i<5;i++) roller(motor,1.595+.038*i,1.26,.354,.164,.019,coal,22);
    roller(motor,1.796,1.26,.354,.148,.129,blue);
    roller(motor,1.869,1.26,.354,.094,.035,chrome);
    roller(motor,.981,1.26,.354,.122,.124,ink);
    for(let k of [-1,1])roller(motor,.968+.036*k,1.26,.354,.125,.023,teal);
    B(motor,1.638,1.444,.354,.128,.062,.136,mute,.012);
    pipe(motor,[[1.645,1.465,.354],[1.68,1.529,.245],[1.79,1.527,.109],[1.781,1.348,.014]],.023,rub);
    // Extra tool cassette, collet tapers and coolant unions.
    const rack=frame(ex,-1.66,.66,.64);
    for(let i=0;i<5;i++){
      const x=cx-.69+i*.327;
      C(rack,x,2.345,-1.345,.098,.035,chrome);
      C(rack,x,2.405,-1.345,.097,.026,blue);
      C(rack,x,2.17,-1.345,.056,.037,copper);
      C(rack,x,2.116,-1.345,.037,.058,lightAl,8);
      C(rack,x,2.036-i*.007,-1.345,.017+i*.002,.094+i*.015,chrome,8);
      cap(rack,x,2.491,-1.274,.026,.021,i===2?mint:steel);
    }
    // Motion column, telescopic bellows and articulated cable service chain.
    const carriage=frame(bridge,0,.236,0);
    B(carriage,0,2.434,0,1.879,.1,.386,coal,.013);
    B(carriage,0,2.477,.178,1.723,.022,.035,teal);
    for(let i=0;i<17;i++) B(carriage,-.791+i*.099,2.513,0,.066,.072,.249,steel,.005);
    for(let k of [-1,1]){
      B(carriage,k*.831,2.362,.003,.13,.149,.42,blue,.019);
      C(carriage,k*.831,2.481,0,.031,.037,chrome,6);
    }
    const shaft=frame(spindle,0,.191,0);
    C(shaft,0,.555,0,.133,.371,steel,24);
    for(let j=0;j<8;j++)C(shaft,0,.421+j*.044,0,.163,.021,j%2?copper:winding,26);
    C(shaft,0,.773,0,.149,.044,ink,22);C(shaft,0,.791,0,.098,.043,chrome,22);
    for(let k of [-1,1]) {
      C(shaft,k*.17,.469,.117,.023,.233,chrome,12);
      C(shaft,k*.17,.604,.117,.033,.037,blue,8);
    }
    // Open the spindle hood to show internal windings during the reveal.
    for(const n of spindle.children.slice())if(n.material===milk||n.material===blue)ghost(n,.13,n.material===milk);
    for(const [o,x,y,z] of [[reach,fore,0,.16],[rising,upper,0,.247],[turn,0,0,.278]]){
      const rings=frame(o,0,0,.16);
      cap(rings,x,y,z,.092,.057,steel);
      cap(rings,x,y,z+.035,.081,.022,lightAl);
      cap(rings,x,y,z+.052,.045,.028,ink,6);
      for(let i=0;i<10;i++)cap(rings,x+.061*Math.cos(i*.62832),y+.061*Math.sin(i*.62832),z+.051,.008,.014,copper,8);
    }
    // Left-hand utility block. Filter pair, common manifold, pressure faces
    // and colour-coded return runs sit inside the translucent west shell.
    const service=frame(ex,-1.31,.45,.12);
    B(service,-1.369,1.741,-.501,.721,1.233,.098,steel,.018);
    B(service,-1.369,1.722,-.444,.683,1.139,.038,coal,.018);
    B(service,-1.369,1.296,-.212,.691,.073,.571,steel,.012);
    B(service,-1.369,1.924,-.165,.669,.133,.239,lightAl,.018);
    for(let j=0;j<2;j++){
      const x=-1.539+j*.339;
      C(service,x,1.682,-.157,.106,.374,j===0?blue:teal,22);
      C(service,x,1.822,-.157,.114,.111,ink,22);
      C(service,x,1.48,-.157,.099,.066,satin,22);
      C(service,x,1.405,-.157,.046,.116,copper,6);
      C(service,x,2.057,-.157,.04,.136,chrome,8);
      cap(service,x,2.123,-.147,.126,.139,chrome,28);
      cap(service,x,2.123,-.071,.109,.017,ink,28);
      cap(service,x,2.123,-.058,.095,.006,milk,28);
      const theta=j===0?.83:-.53;
      B(service,x-.039*Math.sin(theta),2.123+.039*Math.cos(theta),-.048,.01,.118,.014,rust).rotation.z=theta;
      for(let i=0;i<7;i++){
        const a=-.64+i*.73;
        B(service,x+.077*Math.cos(a),2.123+.077*Math.sin(a),-.049,.02,.007,.011,ink).rotation.z=a;
      }
      pipe(service,[[x,1.396,-.147],[x,1.344,-.145],[x,1.345,-.895],[x,1.878,-1.164],[x,2.033,-1.111]],.028,j===0?wire:darkBlue);
    }
    // Separated vertical carriage and ribbed backbone. Expose the ballscrew,
    // counterweights, drive coupling and services at the rear of the bed.
    const tower=frame(ex,0,.19,-.684);
    B(tower,cx,1.934,-1.366,.572,1.826,.445,coal,.033);
    B(tower,cx,1.951,-1.127,.397,1.722,.038,ink);
    for(const dir of [-1,1]){
      B(tower,cx+dir*.231,1.958,-1.106,.077,1.733,.134,satin,.007);
      B(tower,cx+dir*.231,1.945,-1.028,.038,1.706,.023,teal);
      for(let j=0;j<11;j++)cap(tower,cx+dir*.231,1.22+j*.143,-1.017,.015,.024,rub,6);
      B(tower,cx+dir*.209,2.398,-1.061,.15,.285,.154,darkBlue,.014);
      B(tower,cx+dir*.209,1.391,-1.061,.15,.146,.154,darkBlue,.014);
      B(tower,cx+dir*.339,1.972,-1.375,.136,1.691,.308,steel,.017);
      B(tower,cx+dir*.361,1.972,-1.21,.038,1.551,.032,chrome);
      for(let j=0;j<6;j++)B(tower,cx+dir*.396,1.23+j*.123,-1.321,.146,.035,.361,coal);
      pipe(tower,[[cx+dir*.336,2.531,-1.352],[cx+dir*.463,2.83,-1.556],[cx+dir*.553,2.742,-1.67],[cx+dir*.527,1.466,-1.673],[cx+dir*.643,1.153,-1.635]],.034,dir===1?wire:rub);
    }
    C(tower,cx,1.962,-1.078,.063,1.719,lightAl,22);
    for(let j=0;j<25;j++)C(tower,cx,1.178+j*.061,-1.078,.072,.019,steel,16);
    for(let j=0;j<4;j++)C(tower,cx,2.202+j*.061,-1.078,.113,.053,j===1?ink:winding,24);
    C(tower,cx,2.788,-1.178,.166,.189,ink);
    C(tower,cx,2.873,-1.178,.153,.052,teal);
    // Keyed guides and bus rails seen from underneath the raised roof.
    const plenum=frame(ex,0,2.17,-1.05);
    for(const dir of [-1,1]){
      B(plenum,dir*1.492,2.596,-.656,.172,.053,2.603,steel,.008);
      B(plenum,dir*1.492,2.552,-.656,.098,.034,2.367,cyan);
      for(let j=0;j<5;j++)B(plenum,dir*1.489,2.544,-1.798+j*.561,.121,.053,.067,mute);
      B(plenum,dir*1.843,2.583,-.657,.05,.072,2.847,mute);
    }
    const lift=frame(ex,1.605,0,.54);
    for(const x of [input,output]){
      B(lift,x,.518,1.794,.364,.244,.928,coal,.032);
      for(let j=0;j<8;j++)B(lift,x,.513,1.441+j*.096,.394,.268,.035,steel,.009);
      cap(lift,x,.519,2.303,.127,.141,blue);
      cap(lift,x,.519,2.388,.116,.029,teal);
      cap(lift,x,.519,2.419,.073,.055,ink,12);
    }
    {
      const pedestal=frame(ex,-1.50,0,.54);
      for(let i=0;i<10;i++){
        const theta=i*.62832;
        C(pedestal,bx+.321*Math.cos(theta),.611,bz+.321*Math.sin(theta),.017,.024,lightAl,6);
      }
      {
        C(pedestal,bx,.621,bz,.344,.022,teal,36);
        C(pedestal,bx,.222,bz,.336,.028,copper,36);
        B(pedestal,bx,.211,bz+.331,.473,.029,.028,cyan);
      }
    }
    const lines=G(unit);lines.userData.dynamic=true;
    const lineMat=new T.LineDashedMaterial({color:0x67daff,dashSize:.055,gapSize:.045,transparent:true,depthWrite:false,opacity:.72});
    // In section, draw the peeled-apart interfaces. The glowing surrogate in
    // the gripper is a reference envelope, not a second physical blank.
    transfer=moving(G(axis,0,-tool,0));
    const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.34,.085,.22)),outlines);
    transfer.add(outline);
    const ref=new T.MeshBasicMaterial({color:0x50dafb,transparent:true,opacity:.24,depthWrite:false});
    B(transfer,0,0,0,.34,.085,.22,ref,.004);
    const drillPath=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,-.548,.55)]);
    toolLine=new T.Line(drillPath,lineMat);
    toolLine.computeLineDistances();lines.add(toolLine);
    const tracks=[],point=new T.MeshBasicMaterial({color:0x86edff});
    function guide(x,y,z,dx,dy,dz){
      const t=G(lines,x,y,z),g=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(dx,dy,dz)]);
      const l=new T.Line(g,lineMat);l.computeLineDistances();t.add(l);tracks.push(t);
      const pin=new T.Mesh(new T.OctahedronGeometry(.025),point);pin.position.set(dx,dy,dz);t.add(pin);
    }
    for(const k of [-1,1]){
      guide(k*1.789,2.644,.628,0,2.17,-1.05);
      guide(k*1.74,2.636,-1.873,0,2.17,-1.05);
      guide(k*1.885,1.09,-1.831,1.88*k,.55,-.55);
      guide(k*1.885,1.09,.635,1.88*k,.55,-.55);
      guide(cx+k*.62,1.147,.239,0,.45,.92);
      guide(cx+k*.43,2.315,.012,0,1.10,.37);
    }
    guide(1.317,1.63,-.179,1,.64,0);
    guide(-.24,2.404,-1.35,-1.66,.66,.64);
    guide(-1.05,.302,2.14,-1.50,0,.54);
    guide(.915,.676,2.337,1.605,0,.54);
    let lastZoom=-1;
    expand=q=>{
      if(lastZoom===q)return;
      lastZoom=q;
      for(const {object,offset} of Object.values(parts))object.position.copy(offset).multiplyScalar(q);
      for(const {g,dx,dy,dz} of groups){
        g.position.set(dx*q,dy*q,dz*q);
        g.visible=q>.012||g===vise;
      }
      const fade=Math.min(1,q*2.9);
      for(const {n,orig,alt,floor,cast} of ghosts){
        n.material=q>.002?alt:orig;
        alt.opacity=orig.opacity*(1-fade)+fade*floor;
        n.castShadow=cast&&q<.034;
      }
      for(const t of tracks)t.scale.setScalar(Math.max(.0001,q));
      outlines.opacity=.55*fade;
      lines.visible=q>.068;lineMat.opacity=.69*fade;
      parts.perimeter.object.visible=q<.45;
      ex.visible=q>.012;
    };
  }
  root=unit;
  // A frozen tool pose follows a stopped cell. Time reversal seeks a repeatable pose.
  const startPhase=([2.10,9.03,18.24,5.63][id-1]||0);
  const smooth=n=>n<=0?0:n>=1?1:n*n*(3-2*n);
  const phase=(s,a,b)=>smooth((s-a)/(b-a));
  const meeting=[cx,1.515,1.487],loadHigh=[cx,1.515,cz],load=[cx,cy,cz],
        standby=[-.815,1.17,1.28], ready=[input,1.291,trayZ], inputSeat=[input,trayY,trayZ],
        outputSeat=[output,trayY,trayZ],exit=[output,1.369,trayZ];
  const keys=[
    [0,ready],[.68,inputSeat],[.963,inputSeat],[1.711,[input,1.505,trayZ]],
    [2.94,meeting],[3.989,loadHigh],[4.443,load],[4.75,load],
    [5.302,loadHigh],[6.433,meeting],[7.657,standby],[14.336,standby],
    [15.587,meeting],[16.717,loadHigh],[17.169,load],[17.483,load],
    [17.953,loadHigh],[18.926,meeting],[20.012,exit],[20.425,outputSeat],
    [20.685,outputSeat],[21.307,exit],[22,ready]
  ];
  const clock=(a)=>((a%22)+22)%22;
  let last=null,elapsed=startPhase,previous=null;
  const anim=(seconds,state='run',illustratedPhase)=>{
    if(!Number.isFinite(seconds))return;
    if(last===null||seconds<last)elapsed=startPhase+seconds;
    else if(state==='run'&&previous==='run')elapsed+=seconds-last;
    const t=Number.isFinite(illustratedPhase)?illustratedPhase:clock(elapsed), stopped=state!=='run';
    parent.userData.phase=t;const red=state==='fault',cold=state==='off';
    stack[0].material=stopped?mute:mint;
    stack[1].material=!red&&!cold&&stopped?amber:mute;
    stack[2].material=red&&(Math.sin(seconds*6)>.04)?alarm:mute;
    progress.material=cold?mute:red?alarm:stopped?amber:mint;
    const zoom=study?Math.min(1,Math.max(0,parent.userData.explode||0)):0;
    if(!study&&stopped&&state===previous&&last!==null&&seconds>=last){last=seconds;return}
    last=seconds;previous=state;
    progress.scale.x=.015+.985*t/22;
    progress.position.x=-.262*(1-progress.scale.x);
    // Tool centre, programmed clearance points, continuous six-axis wrist orientation.
    let k=1;
    while(k<keys.length-1&&keys[k][0]<t)k++;
    const [t0,p0]=keys[k-1],[t1,p1]=keys[k],u=phase(t,t0,t1);
    const x=p0[0]+(p1[0]-p0[0])*u,y=p0[1]+(p1[1]-p0[1])*u,z=p0[2]+(p1[2]-p0[2])*u;
    const dx=x-bx,dy=y+tool-shoulder,dz=z-bz,d=Math.hypot(dx,dz),r=Math.hypot(d,dy);
    const ac=v=>Math.acos(Math.max(-1,Math.min(1,v)));
    const yaw=-Math.atan2(dz,dx);
    const a=Math.atan2(dy,d)+ac((r*r+upper*upper-fore*fore)/(2*r*upper));
    const b=-ac((r*r-upper*upper-fore*fore)/(2*upper*fore));
    turn.rotation.y=yaw;rising.rotation.z=a;reach.rotation.z=b;wrist.rotation.z=-a-b;axis.rotation.y=-yaw;
    const grip=phase(t,.693,.91)-phase(t,4.46,4.708)+phase(t,17.204,17.438)-phase(t,20.469,20.658);
    const span=.23-.0425*grip;
    fingers[0].position.x=-span;fingers[1].position.x=span;
    const index=pitch*phase(t,21.207,21.985);
    blanks.position.z=index;done.position.z=-index;
    const full=t>=8.72;
    const work=full?adapter:billet;
    adapter.visible=full;billet.visible=!full;
    if(t<.835)work.position.set(...inputSeat);
    else if(t<4.519)work.position.set(x,y,z);
    else if(t<17.356)work.position.set(...load);
    else if(t<20.561)work.position.set(x,y,z);
    else work.position.set(output,trayY,trayZ-index);
    if(study){
      // The highlighted part keeps its attachment during the exploded transfer.
      // Virtual gaps close at the same transfer points as the assembled cycle.
      const toolWeight=phase(t,.96,1.75)-phase(t,3.58,4.425)+phase(t,17.46,18.27)-phase(t,19.56,20.422);
      const tableWeight=phase(t,3.58,4.425)-phase(t,17.46,18.27);
      work.position.addScaledVector(parts.robot.offset,zoom*toolWeight)
        .addScaledVector(parts.fixture.offset,zoom*tableWeight)
        .addScaledVector(parts.belt.offset,zoom*(1-toolWeight-tableWeight));
      work.position.y+=zoom*tableWeight*.102;
      // The sectioned view separates the robot from the vise. Keep the part
      // seated for inspection once those mechanical interfaces are uncoupled.
      const focus=phase(zoom,.02,.78);
      work.position.x+=(cx-work.position.x)*focus;
      work.position.y+=(cy+.552*zoom-work.position.y)*focus;
      work.position.z+=(cz+.92*zoom-work.position.z)*focus;
      transfer.visible=zoom>.17&&grip>.94;
      expand(zoom);
    }
    const open=1-(1-zoom)*(phase(t,6.488,7.331)-phase(t,14.737,15.567));
    doors[0].position.x=cx-.653-.565*open;doors[1].position.x=cx+.291+1.289*open;
    const route=phase(t,7.514,8.114)-phase(t,14.097,14.711);
    const down=phase(t,8.124,8.781)-phase(t,13.427,14.086);
    const cut=t>=8.77&&t<13.409;
    let tx=0,tz=0,drop=0,prevFeature=8.78,ox=0,oz=0;
    for(let i=0;i<cuts.length;i++){
      const [px,pz,r,len,from,to]=cuts[i],plug=fills[i],progress=phase(t,from,to)
      plug.visible=progress<1
      plug.position.y=-.09*progress
      if(t>=prevFeature&&t<from){
       const u=phase(t,prevFeature,from)
       tx=ox+(px-ox)*u;tz=oz+(pz+len-oz)*u;drop=-.038*Math.sin(PI*u)
      }
      if(t>=from&&t<=to){
       const u=(t-from)/(to-from),angle=PI*4*u,rad=i===0?.057*Math.sin(PI*u):0
       tx=px+rad*Math.cos(angle);tz=pz+len*(1-2*progress)+rad*Math.sin(angle)
       drop=.031*Math.sin(PI*u)
      }
      ox=px;oz=pz-len;prevFeature=to
    }
    if(t>13.32){tx=ox;tz=oz}
    spindle.position.set(cx+.401*(1-route)+tx*down,
                          2.011-.695*down-drop,cz-.713*(1-route)+tz*down);
    readout(spindle.position.x-cx,cz-spindle.position.z,spindle.position.y-cy-.0425);
    const mount=spindle.position.y+.608;
    ram.position.set(spindle.position.x,.5*(2.474+mount),spindle.position.z);
    ram.scale.y=Math.abs(2.474-mount)+.01;bridge.position.set(cx,0,spindle.position.z);
    bit.rotation.y=phase(t,8.28,13.95)*44*PI;
    if(study){
      toolLine.visible=cut;
      toolLine.position.copy(spindle.position).addScaledVector(parts.spindle.offset,zoom);
      toolLine.scale.setScalar(Math.max(zoom,.001));
    }
    jet.visible=cut&&zoom<.055;mist.visible=jet.visible;
    if(jet.visible){
      for(let i=0;i<228;i++){
        const f=(t*(2.4+(i%13)*.184)+i*.219)%1,angle=i*2.39996+t*.7;
        arr[i*3]=Math.cos(angle)*f*.251;
        arr[i*3+1]=.008+drop+f*(1-f)*(.072+.041*(i%9))-f*f*.123;
        arr[i*3+2]=Math.sin(angle)*f*.231;
      }
      mist.geometry.attributes.position.needsUpdate=true;
    }
  };
  anim(0,'run');
  return anim;
}
