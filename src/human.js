import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Dimensions are metres, standing on the XZ plane. Each rigid link is a single
// PBR mesh. The finish attribute carries local roughness, metalness and light.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI, tau=pi*2,
      sin=Math.sin, cos=Math.cos, ease=T.MathUtils.smoothstep;
const paint=(color,rough=.31,metal=.17,light=0)=>[new T.Color(color),rough,metal,light];
const white=paint(0xe7edf0,.276,.21), porcelain=paint(0xf7f9f8,.238,.18),
      gray=paint(0x9aaab6,.32,.52), alloy=paint(0xc4cdd4,.24,.8),
      black=paint(0x121922,.42,.24), graphite=paint(0x2e3944,.285,.55),
      tire=paint(0x101419,.6,.06), glass=paint(0x0c151c,.13,.51),
      aqua=paint(0x00d9bb,.26,.32,.32), led=paint(0x0fffdc,.22,.21,2.75),
      amber=paint(0xffb04b,.32,.05,.82), paper=paint(0xc79763,.72,.02),
      tape=paint(0xe1bf90,.55,.02), page=paint(0xfffcf1,.68,.0);
function surface(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 finish; varying vec3 vFinish;\n'+
      shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vFinish=finish;');
    shader.fragmentShader='varying vec3 vFinish;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor*=vFinish.x;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=vFinish.y;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;');
  };
  return m;
}

function prototype(){
  const root=new T.Group(), mat=surface(), bins=new Map();
  function joint(name,parent=root){
    const g=new T.Group();parent.add(g);g.name=name;bins.set(g,[]);return g;
  }
  function part(parent,m,g,x=0,y=0,z=0,rot){
    if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));
    g.translate(x,y,z);
    if(!g.index){const n=g.attributes.position.count;g.setIndex(Array.from({length:n},(_,i)=>i))}
    g.deleteAttribute('uv');
    const n=g.attributes.position.count,colors=new Float32Array(3*n),finish=new Float32Array(3*n);
    for(let i=0;i<n;i++){
      m[0].toArray(colors,3*i);finish[3*i]=m[1];finish[3*i+1]=m[2];finish[3*i+2]=m[3];
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setAttribute('finish',new T.BufferAttribute(finish,3));
    bins.get(parent).push(g);
  }
  const box=(p,m,x,y,z,w,h,d,r)=>part(p,m,new T.BoxGeometry(w,h,d),x,y,z,r);
  const tube=(p,m,path,rad,n=5)=>part(p,m,new T.TubeGeometry(
    new T.CatmullRomCurve3(path.map(a=>V(...a))),n,rad,5,false));
  // Loft asymmetric superellipses. Each station is height, half width, half
  // depth and optional centre offsets along the Z and X axes respectively.
  function shell(p,m,rows,n=16,k=.81,where=[],rot){
    const pos=[],norm=[],ix=[],g=new T.BufferGeometry(),pts=[];
    const pow=a=>Math.sign(a)*Math.pow(Math.abs(a),k);
    for(const [y,w,d,z=0,x=0] of rows)
      for(let j=0;j<n;j++){
        const t=tau*(j+.5)/n;
        pts.push(V(x+w*pow(sin(t)),y,z+d*pow(cos(t))));
      }
    for(let i=0;i<pts.length;i++){
      const a=i%n===0?i+n-1:i-1,b=(i+1)%n===0?i+1-n:i+1;
      const dx=V().subVectors(pts[b],pts[a]);
      const dy=V().subVectors(pts[i+n]||pts[i],pts[i-n]||pts[i]);
      pos.push(...pts[i].toArray());norm.push(...dx.cross(dy).normalize().toArray());
      if(i>=n)ix.push(i-n,b-n,i,b-n,b,i);
    }
    for(const end of [0,1]){
      const off=pos.length/3;
      for(let i=0;i<n;i++){
        pos.push(...pts[end?pts.length-n+i:n-1-i].toArray());norm.push(0,end?1:-1,0);
        if(i>=2)ix.push(off,off+i-1,off+i);
      }
    }
    g.setIndex(ix);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    part(p,m,g,...where,rot);
  }
  function band(p,m,x,y,z,w,h,d,r=.004,n=12,k=.67,rot){
    r=Math.min(r,h*.465,w*.3,d*.3);
    const lo=-h/2, hi=h/2,a=w/2,b=d/2;
    shell(p,m,[[lo,a-r,b-r],[lo+r,a,b],[hi-r,a,b],[hi,a-r,b-r]],n,k,[x,y,z],rot);
  }
  function disk(p,m,x,y,z,r,h,axis='x',n=16,r2=r){
    part(p,m,new T.CylinderGeometry(r2,r,h,n),x,y,z,axis==='y'?null:axis==='x'?[0,0,-pi/2]:[pi/2,0,0]);
  }
  function bearing(p,x,y,z,r,s,lit=false){
    // Turned outer race, spacer, central cap and keyed centre.
    disk(p,black,x,y,z,r,.012,'x',18);
    disk(p,alloy,x+s*.006,y,z,r*.886,.005,'x',18);
    disk(p,graphite,x+s*.009,y,z,r*.78,.004,'x',18);
    disk(p,lit?aqua:gray,x+s*.011,y,z,r*.602,.003,'x',16);
    disk(p,black,x+s*.013,y,z,r*.525,.004,'x',16);
    disk(p,lit?white:graphite,x+s*.015,y,z,r*.38,.003,'x',12);
    disk(p,black,x+s*.017,y,z,r*.117,.002,'x',6);
    if(r>.03)for(let i=0;i<4;i++){
      const a=tau*(i+.5)/4;
      disk(p,alloy,x+s*.011,y+r*.695*sin(a),z+r*.695*cos(a),r*.046,.002,'x',6);
    }
  }
  const pelvis=joint('Hip carriage'),body=joint('Thorax'),head=joint('Optics',body);

  shell(pelvis,black,[[-.073,.068,.06],[-.045,.119,.08],[.031,.13,.092],[.089,.096,.072]]);
  shell(pelvis,white,[[-.05,.044,.03,.056],[-.036,.076,.038,.06],[.041,.14,.052,.048],[.055,.13,.047,.048]],16,.71);
  band(pelvis,graphite,0,.061,0,.261,.034,.202,.006,16);
  band(pelvis,alloy,0,.076,0,.236,.008,.18,.002);
  box(pelvis,black,0,.06,.101,.07,.018,.007);
  box(pelvis,aqua,0,.06,.105,.027,.003,.0015);
  // Independent waist axis, dark flex gaiter and interlocking abdominal guards.
  disk(body,black,0,.122,0,.089,.235,'y',18);
  for(let i=0;i<4;i++)disk(body,i===0?gray:graphite,0,.03+i*.017,0,.098,.011,'y',18);
  for(let i=0;i<4;i++){
    const z=.004*i;
    band(body,i===0?graphite:black,0,.099+i*.036,z,.196+i*.009,.032,.161+i*.011,.005,12);
    band(body,i===0?gray:white,0,.11+i*.037,.068+z,.14+i*.011,.035,.058,.005,12);
  }
  for(let side of [-1,1]){
    tube(body,alloy,[[side*.078,.088,-.059],[side*.086,.171,-.065],[side*.103,.251,-.078]],.009,3);
    tube(body,black,[[side*.088,.081,-.032],[side*.109,.174,-.054],[side*.113,.265,-.04]],.014);
  }
  shell(body,graphite,[[.213,.077,.057],[.255,.111,.096],[.415,.15,.107],[.488,.142,.095],[.527,.074,.078]],20);
  shell(body,white,[[.22,.076,.071,.007],[.236,.106,.096,.004],[.312,.141,.117,.008],[.373,.16,.127,.011],[.424,.172,.126,.01],[.446,.17,.121,.007],[.452,.166,.117,.007]],32,.72);
  // A separate upper shell leaves a deep horizontal parting seam at the collar.
  shell(body,black,[[.449,.166,.117,.007],[.466,.166,.117,.007]],32,.72);
  shell(body,porcelain,[[.461,.166,.117,.007],[.466,.169,.122,.006],[.481,.166,.121,.005],[.501,.145,.116],[.527,.088,.094],[.533,.079,.081]],32,.72);
  box(body,led,0,.456,.124,.039,.0025,.0016);
  band(body,graphite,0,.374,-.096,.192,.223,.088,.017,16);
  band(body,gray,0,.372,-.128,.163,.184,.05,.014,12);
  for(let i=0;i<7;i++)box(body,black,0,.362+.011*i,-.153,.12,.005,.004);
  box(body,black,0,.318,-.154,.096,.021,.003);
  for(let i=0;i<5;i++)box(body,i<4?aqua:graphite,-.034+i*.017,.318,-.156,.013,.006,.002);
  for(const s of [-1,1])for(const y of [.303,.441]){
    disk(body,black,s*.061,y,-.152,.005,.006,'z',10);
    disk(body,alloy,s*.061,y,-.155,.003,.002,'z',6);
  }
  disk(body,black,0,.551,.004,.061,.075,'y',20);
  disk(body,alloy,0,.542,.004,.064,.013,'y',20);
  disk(body,graphite,0,.573,.004,.066,.019,'y',20);
  for(const s of [-1,1]){
    tube(body,tire,[[s*.038,.571,-.042],[s*.047,.543,-.074],[s*.063,.512,-.066]],.006);
    tube(body,alloy,[[s*.057,.568,.038],[s*.058,.539,.044],[s*.068,.514,.049]],.004);
  }
  for(const s of [-1,1]){
    disk(body,black,s*.182,.439,0,.058,.084,'x',18);
    disk(body,alloy,s*.19,.439,0,.062,.021,'x',18);
    for(let k=0;k<3;k++)box(body,graphite,s*.103,.32+k*.011,.109+k*.0039,.031,.004,.003,[0,s*(.571-.036*k),0]);
    disk(body,graphite,s*.1,.425,.125,.0037,.005,'z',8);
    disk(body,gray,s*.1,.425,.127,.0018,.002,'z',6);
  }

  // A recessed dark visor continues around the temples under a ceramic brow.
  head.position.set(0,.582,.013);
  shell(head,black,[[-.017,.043,.047,.018],[-.004,.066,.076,.018],[.044,.079,.093,.01],[.118,.084,.097],[.136,.072,.082]],28,.83);
  shell(head,white,[[.051,.064,.059,-.035],[.082,.082,.065,-.037],[.118,.082,.066,-.037],[.128,.078,.062,-.037]],24,.78);
  shell(head,glass,[[.033,.043,.039,.072],[.05,.068,.069,.053],[.074,.084,.077,.044],[.118,.087,.082,.032],[.128,.084,.078,.032]],36,.8);
  shell(head,porcelain,[[.127,.087,.108,.004],[.132,.092,.111,.003],[.154,.086,.104,.003],[.169,.076,.09,.003],[.182,.061,.073,.003],[.191,.043,.051,.002],[.196,.016,.026]],36,.9);
  shell(head,white,[[-.008,.035,.041,.05],[.004,.048,.055,.055],[.03,.055,.057,.055],[.047,.056,.046,.056]],16,.74);
  // Curved sensor window follows the superellipse of the face shield.
  function optic(y,h,width,skin,shift){
    const pts=[],ix=[];
    for(let i=0;i<=24;i++){
      const x=(i/12-1)*width;
      const z=.039+.081*Math.pow(1-Math.pow(Math.abs(x)/.0865,2.5),.4)+shift;
      pts.push(x,y-h/2,z+.0005,x,y+h/2,z-.0005);
      const j=i*2;if(i)ix.push(j-2,j,j-1,j-1,j,j+1);
    }
    const geo=new T.BufferGeometry();geo.setIndex(ix);
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();
    part(head,skin,geo);
  }
  optic(.093,.022,.076,black,.002);
  optic(.093,.0078,.071,aqua,.003);
  optic(.093,.0038,.063,led,.004);
  box(head,graphite,0,.09,-.101,.068,.024,.006);
  for(let i=0;i<5;i++)box(head,black,-.024+i*.012,.09,-.104,.006,.013,.002);
  for(const s of [-1,1]){
    bearing(head,s*.085,.078,-.013,.041,s,true);
    disk(head,graphite,s*.036,.067,.119,.007,.006,'z',12);
    disk(head,black,s*.036,.067,.123,.0044,.002,'z',10);
    disk(head,alloy,s*.036,.068,.124,.0013,.001,'z',8);
    for(let i=0;i<3;i++)box(head,black,s*(.015+i*.007),.018,.111,.003,.009,.003);
    disk(head,graphite,s*.057,.089,-.086,.004,.005,'z',8);
    disk(head,alloy,s*.057,.089,-.089,.002,.002,'z',6);
  }

  for(const s of [-1,1]){
    const foot=joint('Sole '+s), shin=joint('Shin '+s), thigh=joint('Hip '+s);
    const upper=joint('Shoulder '+s),lower=joint('Forearm '+s),hand=joint('Wrist '+s);
    const fingers=joint('Digits '+s,hand),index=joint('Index '+s,hand);

    band(foot,tire,0,.018,.041,.132,.036,.265,.007,16,.59);
    band(foot,graphite,0,.038,.04,.133,.02,.262,.004,16,.6);
    shell(foot,white,[[.044,.066,.131,.04],[.065,.064,.128,.04],[.081,.062,.102,.026],[.107,.059,.065,-.004],[.119,.053,.05,-.009]],16,.65);
    for(let j=0;j<3;j++)box(foot,graphite,0,.089-j*.004,.086+.013*j,.065,.003,.005,[.32,0,0]);
    for(let j=0;j<7;j++)box(foot,black,s*.064,.019,-.046+.03*j,.005,.019,.006);
    for(const x of [-.031,.031])disk(foot,graphite,x,.069,.139,.003,.009,'y',8);
    box(foot,black,0,.045,.174,.075,.01,.004);
    disk(foot,graphite,0,.108,0,.046,.123,'x',14);
    bearing(foot,s*.062,.108,0,.037,s);
    disk(foot,black,-s*.061,.108,0,.034,.006,'x',14);
    disk(foot,alloy,-s*.065,.108,0,.017,.004,'x',12);
    disk(foot,graphite,-s*.067,.108,0,.012,.004,'x',6);

    disk(shin,black,0,-.401,0,.042,.083,'y',12);
    disk(shin,alloy,0,-.383,0,.044,.034,'y',12);
    shell(shin,graphite,[[-.36,.043,.044],[-.2,.062,.076,-.015],[-.097,.063,.073,-.008],[-.032,.053,.055]],12);
    shell(shin,gray,[[-.368,.043,.048,.002],[-.355,.049,.052,.002],[-.323,.052,.056,.001]],16,.73);
    shell(shin,black,[[-.324,.05,.054,.001],[-.313,.05,.054,.001]],16,.73);
    shell(shin,white,[[-.316,.05,.054,.001],[-.31,.054,.058,.001],[-.155,.07,.078,-.005],[-.092,.07,.077,.005],[-.051,.058,.048,.024],[-.038,.05,.022,.041]],16,.73);
    shell(shin,graphite,[[-.329,.026,.023,-.033],[-.261,.041,.04,-.047],[-.157,.05,.042,-.06],[-.103,.029,.024,-.065]],12);
    for(let i=0;i<3;i++)box(shin,black,0,-.182-.012*i,-.1+i*.002,.052,.006,.005);
    shell(shin,gray,[[-.304,.016,.008,.053],[-.295,.024,.011,.054],[-.225,.026,.012,.061],[-.208,.021,.008,.061]],10,.69);
    for(let j=0;j<3;j++)box(shin,graphite,0,-.268+.012*j,.068+.0012*j,.028,.004,.002);
    for(const x of [-.032,.032])disk(shin,graphite,x,-.123,.071,.0036,.007,'z',8);
    tube(shin,tire,[[0,-.285,-.047],[0,-.338,-.063],[0,-.394,-.059],[0,-.43,-.033]],.008);
    tube(shin,alloy,[[s*.018,-.28,-.043],[s*.018,-.338,-.056],[s*.018,-.394,-.051],[s*.018,-.43,-.031]],.004);
    disk(thigh,black,0,-.446,0,.063,.12,'x',16);
    bearing(thigh,s*.062,-.446,0,.055,s);
    shell(thigh,gray,[[-.495,.033,.028,.03],[-.453,.052,.04,.04],[-.385,.058,.032,.04],[-.359,.054,.016,.032]],12,.7);
    disk(thigh,graphite,0,-.226,0,.065,.36,'y',14);
    disk(thigh,alloy,0,-.353,0,.067,.047,'y',14);
    disk(thigh,graphite,-s*.061,-.446,0,.047,.009,'x',16);
    disk(thigh,alloy,-s*.066,-.446,0,.032,.005,'x',14);
    disk(thigh,black,-s*.07,-.446,0,.026,.005,'x',16);
    disk(thigh,graphite,-s*.074,-.446,0,.014,.005,'x',6);
    shell(thigh,gray,[[-.342,.063,.069],[-.33,.071,.078],[-.309,.072,.079]],16,.76);
    shell(thigh,black,[[-.311,.07,.078],[-.299,.07,.078]],16,.76);
    shell(thigh,white,[[-.302,.069,.077],[-.295,.073,.082],[-.195,.077,.092,-.005],[-.105,.08,.092,-.005],[-.077,.068,.075],[-.061,.059,.059]],16,.76);
    for(let i=0;i<3;i++)box(thigh,graphite,s*.044,-.273+.011*i,.074+.0006*i,.029,.004,.003,[0,s*.49,0]);
    for(const x of [-.029,.029])disk(thigh,graphite,x,-.122,.084,.0036,.006,'z',8);
    shell(thigh,gray,[[-.333,.014,.045,0,s*.057],[-.309,.016,.05,0,s*.062],[-.146,.019,.059,0,s*.068],[-.092,.014,.036,0,s*.062]],12,.76);
    for(const y of [-.153,-.291])disk(thigh,graphite,s*.084,y,0,.005,.004,'x',8);
    disk(thigh,black,0,-.032,0,.071,.135,'x',16);
    bearing(thigh,s*.069,-.032,0,.058,s);
    tube(thigh,black,[[0,-.353,-.046],[0,-.307,-.092],[0,-.167,-.101],[0,-.092,-.06]],.012);

    // The shoulder bell floats above the deltoid actuator.
    disk(upper,black,0,0,0,.056,.1,'x',16);
    shell(upper,white,[[-.081,.057,.059,0,s*.012],[-.063,.068,.077,0,s*.01],[-.002,.076,.087,0,s*.006],[.041,.064,.076,0,s*.003],[.064,.043,.049],[.072,.023,.024]],24,.83);
    bearing(upper,s*.079,0,0,.047,s,true);
    disk(upper,black,0,-.107,0,.048,.101,'y',14);
    disk(upper,alloy,0,-.095,0,.05,.016,'y',14);
    shell(upper,white,[[-.25,.042,.047],[-.237,.051,.052],[-.158,.061,.064],[-.124,.053,.057],[-.118,.046,.05]],16,.76);
    for(let i=0;i<3;i++)box(upper,graphite,s*(.056-.0015*i),-.188-.012*i,0,.004,.004,.03);
    for(const z of [-.019,.019])disk(upper,graphite,s*.058,-.147,z,.0035,.006,'x',8);
    disk(upper,graphite,0,-.267,0,.044,.058,'y',12);
    disk(upper,black,0,-.315,0,.049,.097,'x',16);
    bearing(upper,s*.049,-.315,0,.043,s);
    tube(upper,tire,[[0,-.213,-.034],[0,-.24,-.063],[0,-.286,-.064],[0,-.318,-.04]],.009);
    tube(upper,gray,[[s*.017,-.207,-.04],[s*.017,-.245,-.06],[s*.017,-.295,-.059],[s*.018,-.32,-.037]],.004);
    disk(lower,alloy,0,-.048,0,.04,.077,'y',12);
    shell(lower,graphite,[[-.217,.036,.034],[-.132,.053,.057],[-.05,.047,.05],[-.03,.04,.038]],12);
    shell(lower,white,[[-.222,.039,.038,.004],[-.211,.043,.042,.002],[-.1,.058,.063],[-.061,.053,.057],[-.047,.046,.049]],16,.74);
    shell(lower,gray,[[-.209,.017,.011,.037],[-.164,.022,.019,.035],[-.112,.03,.019,.049],[-.062,.023,.016,.042]],10,.74);
    for(let i=0;i<3;i++)box(lower,black,0,-.109-.012*i,.067-.003*i,.032,.005,.004);
    disk(lower,black,0,-.244,0,.036,.061,'y',14);
    disk(lower,alloy,0,-.234,0,.039,.019,'y',14);
    disk(lower,aqua,0,-.25,0,.0365,.005,'y',14);
    disk(lower,graphite,0,-.272,0,.032,.063,'x',12);

    // +Z points from wrist to fingertips. Inner pads lie on x = -side*.033.
    band(hand,black,0,0,.039,.055,.08,.086,.01,12,.68);
    band(hand,white,s*.021,0,.041,.026,.074,.076,.008,12,.64);
    bearing(hand,s*.029,0,.016,.021,s);
    box(hand,tire,-s*.028,0,.05,.01,.058,.051);
    for(let j=0;j<4;j++){
      const p=j===0?index:fingers, y=.029-j*.019;
      const len=[.071,.079,.075,.064][j];
      p.position.z=.077;
      disk(p,alloy,0,y,.003,.009,.016,'y',8);
      band(p,graphite,-s*.006,y,.019,.021,.016,.035,.002,8,.51,[0,-s*.24,0]);
      disk(p,gray,-s*.011,y,.036,.009,.016,'y',10);
      box(p,black,-s*.015,y,.036,.015,.012,.028,[0,-s*.28,0]);
      band(p,black,-s*.018,y,(len+.034)*.5,.022,.016,len-.031,.002,8,.61,[0,-s*.22,0]);
      box(p,tire,-s*.028,y,len-.012,.009,.013,.022);
      box(p,white,s*.004,y,.021,.004,.011,.022,[0,-s*.24,0]);
    }
    // Thumb opposition on the upper inside edge of the palm.
    band(hand,graphite,-s*.009,.04,.036,.027,.023,.043,.004,8,.64,[0,-s*.38,0]);
    band(hand,black,-s*.022,.046,.067,.021,.022,.039,.003,8,.61,[0,-s*.17,0]);
  }
  const parcel=joint('Parcel'),tablet=joint('QA terminal');
  band(parcel,paper,0,0,0,.220,.14,.145,.0015,16,.19);
  box(parcel,tape,0,.0701,0,.052,.0006,.145);
  for(const s of [-1,1]){
    box(parcel,tape,0,.035,s*.0726,.052,.07,.0005);
    box(parcel,graphite,0,.07045,s*.036,.001,.0001,.072);
  }
  box(parcel,page,.064,.01,.0729,.069,.088,.0003);
  for(let i=0;i<18;i++)box(parcel,black,.038+i*.003,-.017,.0732,.001+(i%3)*.0005,.017,.0003);
  for(let i=0;i<5;i++)box(parcel,black,.059+i%2*.005,.009+i*.007,.0732,.043+i%2*.01,.0025,.0003);
  band(tablet,black,0,0,0,.223,.153,.015,.003,16,.26);
  band(tablet,gray,0,0,.005,.22,.15,.008,.002,16,.28);
  box(tablet,glass,0,0,-.008,.204,.137,.002);
  for(let j=0;j<6;j++){
    box(tablet,j<4?aqua:gray,.044,.041-.016*j,-.0094,.077,.007,.001);
    box(tablet,j<4?led:amber,.091,.041-.016*j,-.0094,.006,.006,.001);
  }
  for(let j=0;j<9;j++){
    const h=.018+sin(1.5*j)*.011+j*.007;
    box(tablet,j>6?led:gray,-.017-j*.009,-.04+h*.5,-.0094,.006,h,.001);
  }
  disk(tablet,black,.086,.052,.01,.009,.005,'z',12);
  disk(tablet,glass,.086,.052,.013,.006,.002,'z',12);
  for(const [joint,geos] of bins){
    const combined=mergeGeometries(geos,false);
    const mesh=new T.Mesh(combined,mat);
    mesh.castShadow=true;mesh.receiveShadow=true;joint.add(mesh);
  }
  if(typeof document!=='undefined') markings(body,parcel,tablet);
  return root;
}

// Print follows the curved chest plate, so the wordmark reads from the side as
// well as head on. The other two impressions use the same cached artwork.
function markings(body,parcel,tablet){
  const atlas=document.createElement('canvas');
  atlas.width=1024;atlas.height=384;
  const c=atlas.getContext('2d');
  c.save();
  c.translate(18,70);c.scale(.55,.55);
  c.strokeStyle='#182733';c.lineWidth=28;c.lineJoin='round';
  c.beginPath();c.moveTo(227,247);c.lineTo(70,247);
  c.bezierCurveTo(-6,247,-4,145,62,139);
  c.bezierCurveTo(64,7,216,-26,279,86);
  c.bezierCurveTo(412,67,416,247,312,247);
  c.lineTo(285,247);c.stroke();
  c.beginPath(); c.moveTo(128,214); c.lineTo(159,100);c.lineTo(281,137);c.lineTo(281,188);c.stroke();
  for(const [x,y,r] of [[128,214,29],[159,100,26],[281,137,19]]){
    c.fillStyle='#182733';c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    if(x<200){c.fillStyle='#03c1a6';c.beginPath();c.arc(x,y,11,0,tau);c.fill()}
  }
  c.fillStyle='#182733';c.fillRect(262,168,38,24);
  c.fillStyle='#00b29c';c.beginPath();c.moveTo(276,202);c.lineTo(286,202);c.lineTo(254,273);
  c.lineTo(289,273);c.lineTo(214,332);c.lineTo(244,288);c.lineTo(213,288);c.fill();c.restore();
  c.fillStyle='#182733';c.font='900 209px Arial';c.fillText('FORGE',268,236,748);
  c.fillStyle='#354b55';c.font='bold 44px monospace';c.fillText('F H  —  0 1     /     H A N D L I N G',124,339,818);
  const map=new T.CanvasTexture(atlas); map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,alphaTest:.32,roughness:.44,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
  const geo=new T.PlaneGeometry(.146,.054,24,6);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    const u=Math.max(0,(y+.019)/.051),v=Math.min(0,(y+.019)/.061);
    const w=.16+.012*u+.019*v,d=.127-.001*u+.01*v;
    const z=.011-.001*u+.003*v + d*Math.pow(1-Math.pow(Math.abs(x)/w,2/.72),.36);
    pos.setZ(i,z+.0003);
  }
  geo.computeVertexNormals();
  const print=new T.Mesh(geo,mat);print.position.y=.392;body.add(print);
  for(const [group,z,w,x] of [[parcel,.0731,.06,-.065],[tablet,.0094,.075,0]]){
    const a=new T.Mesh(new T.PlaneGeometry(w,w*.375),mat);
    a.position.set(x,0,z);group.add(a);
  }
}

const span=V(),axis=V(),jointPos=V(),up=V(),front=V(),out=V(),orient=new T.Matrix4();
function align(link,base,end,hinge){
  link.position.copy(base);
  up.subVectors(base,end).normalize();
  front.crossVectors(hinge,up).normalize();out.crossVectors(up,front);
  link.quaternion.setFromRotationMatrix(orient.makeBasis(out,up,front));
}
// Solves both legs and both arms from contact-space targets. Shared scratch
// vectors are transient and never retained by a rig.
function chain(upper,lower,base,end,pole,a,b){
  span.subVectors(end,base);
  const d=span.length();span.multiplyScalar(1/Math.max(.0001,d));
  const u=(a*a-b*b+d*d)/(2*d);
  const v=Math.sqrt(Math.max(0,a*a-u*u));
  pole.addScaledVector(span,-span.dot(pole)).normalize();
  jointPos.copy(base).addScaledVector(span,u).addScaledVector(pole,v);
  axis.crossVectors(span,pole).normalize();
  if(axis.x<0)axis.negate();
  align(upper,base,jointPos,axis);
  align(lower,jointPos,end,axis);
}

function shadow(root,width,depth){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{opacity:{value:.65}},
    vertexShader:'varying vec2 q; void main(){q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;uniform float opacity; void main(){vec2 a=q*q; float r=pow(dot(a,a),.25); gl_FragColor=vec4(.002,.004,.006,opacity*(1.-smoothstep(.26,1.,r)));}'
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),m);
  mesh.rotation.x=-pi/2;root.add(mesh);return mesh;
}

let source;
export function buildHuman(){
  source??=prototype();
  const root=source.clone();root.name='FORGE FH-01';
  const find=name=>root.getObjectByName(name);
  const pelvis=find('Hip carriage'),body=find('Thorax'),head=find('Optics'),parcel=find('Parcel'),tablet=find('QA terminal');
  const shade=shadow(root,.377,.315);
  const sides=[-1,1].map(s=>{
    const get=key=>find(key+' '+s);
    const foot=get('Sole');
    foot.position.set(.151*s,0,.042*s);foot.rotation.y=s*.071;
    const sole=shadow(root,.25,.395);
    sole.position.copy(foot.position);sole.position.y=.0015;sole.position.z+=.037;
    sole.material.uniforms.opacity.value=.8;sole.rotateZ(s*.071);
    return {s,foot,shin:get('Shin'),thigh:get('Hip'),upper:get('Shoulder'),lower:get('Forearm'),
      hand:get('Wrist'),digits:get('Digits'),index:get('Index')};
  });
  const base=V(),target=V(),pole=V();
  function update(t,s={}){
    const mode=s.mode||'pack', pack=mode==='pack',check=mode==='check',service=mode==='service';
    const breath=sin(t*2.35), rock=sin(.93*t);
    const cycle=t/7.8, p=cycle-Math.floor(cycle), dir=Math.floor(cycle)%2===0?1:-1;
    const range=(a,b,c,d,v=p)=>ease(v,a,b)*(1-ease(v,c,d));
    const grip=range(.058,.207,.804,.954),lift=range(.221,.407,.635,.79);
    const transfer=(.5-ease(p,.283,.723))*dir;
    const turn=range(.356,.492,.543,.685);
    const scan=range(.26,.38,.68,.86,(t/6.65)%1);
    const glance=Math.floor(t/6.65)%2===0?scan:-scan;
    const tap=range(.09,.29,.75,.95,(t/5.75)%1);
    const stretch=range(.1,.33,.55,.82,(t/1.92)%1)*tap;
    const lean=pack ? .099+grip*.163-lift*.176 : check ? .039 : .06+.074*tap;
    const sway=(pack?transfer*.042:service?-.021*tap:.016*rock)+.006*rock;
    const yaw=pack ? transfer*.148 : check ? .085*glance : .065*tap;
    pelvis.position.set(sway,.942-.013*grip*(pack?1-lift:0)+breath*.002,-.03-lean*.053);
    pelvis.rotation.set(.03,yaw*.45,-sway*.45);
    body.position.copy(pelvis.position);body.position.y+=.054+.002*breath;
    body.rotation.set(lean-.006*breath,yaw,-.67*sway,'YXZ');
    head.rotation.set(
      pack ? .409-.105*lift+.026*turn : check ? .431-.452*scan : .278+.096*tap,
      pack ? .19*transfer : check ? .47*glance+.105*rock : -.179*tap+.049*rock,
      pack ? .105*turn*dir : check ? .08*glance : -.03*rock,'YXZ');
    parcel.visible=shade.visible=pack;tablet.visible=check;
    parcel.position.set(transfer*.11,1.04+.209*lift,.489-.082*lift);
    parcel.rotation.set(.195*turn,-dir*.351*turn,dir*.056*turn,'YXZ');
    shade.position.set(parcel.position.x,.9709,.489-.015*lift);
    shade.material.uniforms.opacity.value=.61-.515*lift;
    tablet.position.set(.016*rock,1.228+.018*breath-.033*scan,.356+.015*rock);
    tablet.rotation.set(.57-.138*scan,.036*rock,.012*breath,'YXZ');

    for(const side of sides){
      const {s,hand,digits,index,foot,thigh,shin,upper,lower}=side;
      base.set(s*.104,0,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      target.copy(foot.position);target.y=.108;
      chain(thigh,shin,base,target,pole.set(s*.12,0,1),.446,.433);
      let curl=0,indexCurl=0;
      if(pack||check){
        const carried=pack?parcel:tablet;
        const open=pack?1-grip:0;
        hand.position.set(s*((pack ? .143 : .1445)+.078*open),.035*open,-.085-.098*open);
        hand.position.applyQuaternion(carried.quaternion).add(carried.position);
        hand.quaternion.copy(carried.quaternion);
        hand.rotateY(-s*open*.11);
        curl=check ? .586 : .075*open;
        indexCurl=check ? .5 : .095*open;
      }else if(service&&s===-1){
        hand.position.set(-.164+.077*tap,1.111+.14*tap,.238+.119*tap+.03357*stretch);
        hand.rotation.set(.405*(1-tap),.16*(1-tap),0);
        curl=1.105;indexCurl=.018*(1-stretch);
      }else{
        hand.position.set(s*.285,.919+.008*breath,.112+.023*rock);
        hand.rotation.set(1.38,.07*s,-.067*s);
        curl=.62;indexCurl=.459;
      }
      digits.rotation.y=-s*curl;index.rotation.y=-s*indexCurl;
      base.set(s*.214,.439,0).applyQuaternion(body.quaternion).add(body.position);
      chain(upper,lower,base,hand.position,pole.set(s*.65,-1,-.57),.315,.275);
    }
  }
  update(0);
  return {root,update};
}
