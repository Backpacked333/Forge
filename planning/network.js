// A stylized region. The block lengths compress travel distances and are not a map.
export function network(ctx,root) {
 const {T,box,cyl,group,mat,label}=ctx;
 const pi=Math.PI,H=pi/2,V=(...args)=>new T.Vector3(...args);
 const rigid=(p,x=0,y=0,z=0)=>{const g=group(p,x,y,z);g.userData.rigid=true;return g};
 const mesh=(p,geom,material,x,y,z)=>{
  let a=new T.Mesh(geom,material);a.position.set(x,y,z);a.receiveShadow=true;a.castShadow=true;p.add(a);return a
 };
 let seed=77291;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const black=mat(0x121e2c,.3,.66),char=mat(0x23384b,.44,.52),lead=mat(0x43596d,.52,.46),
  asphalt=mat(0x2a3746,.04,.88),paving=mat(0x617380,.06,.85),slate=mat(0x516479,.32,.7),
  gray=mat(0x95a8b6,.37,.5),white=mat(0xe1ecf2,.36,.44),ice=mat(0xb7cad6,.49,.44),
  paint=mat(0xc4ced2,.03,.7),grass=mat(0x365c59,.02,.98),grass2=mat(0x2b504f,.01,.91),
  gold=mat(0xf4a43b,.23,.34),teal=mat(0x237d9b,.32,.37),glass=mat(0x236181,.52,.21,.11),
  amber=mat(0xffb850,.16,.35,1.18),cyan=mat(0x30efff,.06,.27,2.05),lit=mat(0xc6f7ff,.12,.26,.86),
  oxide=mat(0xb7513c,.15,.59),sea=mat(0x174a61,.26,.24),wake=mat(0x36869a,.29,.35,.07),
  junction=mat(0xddac55,.03,.78),ghost=mat(0x688699,.22,.47,.23);
 const trees=[0x297868,0x386858,0x438679,0x527c5e,0x2b5651].map(c=>mat(c,.01,.97));
 const lamp=new T.MeshStandardMaterial({color:0xc6dcdf,emissive:0xffdf99,emissiveIntensity:.28});
 const f=(x,y,z,w,h,d,m,r=0)=>box(root,x,y,z,w,h,d,m,r);
 const beam=(p,x,y,z,a,b,c,w,m,d=w)=>{
  let v=V(a-x,b-y,c-z),o=box(p,(x+a)*.5,(y+b)*.5,(z+c)*.5,w,v.length(),d,m);
  o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 };
 const border=(p,x,z,w,d,y,t,m)=>{
  for(const s of [-1,1]){
   box(p,x+s*w*.5,y,z,t,.018,d+t,m);box(p,x,y,z+s*d*.5,w-t,.018,t,m)
  }
 };
 // Projected shadows on the ground keep the site massing legible when shadow
 // maps are disabled. One atlas sprite, combined into a single mesh at the end.
 const shadows=[];
 const contact=(x,z,w,d,y=.074,alpha=.48)=>shadows.push([x,z,w,d,y,alpha]);
 function bakeContacts(){
  const pts=[],tex=[],colors=[],indices=[];
  for(let [x,z,w,d,y,a] of shadows){
   const j=pts.length/3;
   pts.push(x-w/2,y,z-d/2,x-w/2,y,z+d/2,x+w/2,y,z+d/2,x+w/2,y,z-d/2);
   tex.push(-1,-1,-1,1,1,1,1,-1);colors.push(a,a,a,a);indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  g.setAttribute('strength',new T.Float32BufferAttribute(colors,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:'attribute float strength; varying float a; varying vec2 q; void main(){q=uv;a=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec2 q; varying float a; void main(){vec2 f=abs(q);float r=pow(pow(f.x,5.0)+pow(f.y,5.0),0.2);gl_FragColor=vec4(.006,.024,.042,a*(1.0-smoothstep(.52,1.0,r)));}'});
  const s=mesh(root,g,m,0,0,0);s.receiveShadow=s.castShadow=false;
 }
 // Sectioned harbor slab with recessed channel and stepped wharves.
 f(0,-.556,0,34.34,.49,19.34,black,.094);
 f(0,-.57,0,34.388,.037,19.388,teal,.015);
 f(0,-.29,0,34.18,.09,19.18,lead);
 f(-4.9,-.22,0,4.85,.08,19.01,sea);
 const land=(x1,x2,z1,z2)=>{
  const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1;
  f(x,-.12,z,w,.24,d,slate);
 };
 land(-3.04,17,-9.5,9.5);land(-17,-5.00,-9.5,5.91);land(-17,-6.98,5.91,9.5);
 for(let [x,a,b] of [[-3.05,-9.5,9.5],[-4.99,-9.5,5.91],[-6.97,5.91,9.5]]){
  f(x,-.055,(a+b)/2,.11,.146,b-a,gray);
  for(let z=a+.26;z<b;z+=.59)f(x,-.10,z,.155,.19,.103,lead)
 }
 for(let i=0;i<252;i++){
  let z=random()*18.97-9.485,l=z<6?-4.81:-6.77;
  f(l+random()*(-3.2-l),-.176,z,.024+random()*.066,.006,.023+random()*.12,i%4?wake:teal)
 }
 for(let i=0;i<34;i++){
  const x=i-16.5;
  f(x,-.422,9.686,.909,.125,.021,lead);
  if(i%4===1)f(x,-.422,9.701,.34,.017,.012,lit);
 }
 // Marked road network. The selected dispatch run follows the marked lanes.
 const horizontals=[-7.56,-1.02,4.54], verticals=[-12.56,12.64];
 function road(x1,z1,x2,z2){
  const sideways=z1===z2,len=Math.abs(x1-x2)+Math.abs(z1-z2);
  const p=group(root,(x1+x2)/2,0,(z1+z2)/2);p.rotation.y=sideways?H:0;
  const b=(x,y,z,w,h,d,m)=>box(p,x,y,z,w,h,d,m);
  b(0,.013,0,1.12,.025,len,asphalt);b(0,sideways?.026:.028,0,1.02,.011,len,asphalt);
  for(let s of [-1,1]){
   b(.528*s,.046,0,.061,.035,len,gray);
   b(.452*s,.038,0,.015,.009,len,paint);
   b(.019*s,.037,0,.012,.008,len,junction)
  }
  for(let j=.22;j<len;j+=.403){
   for(const sign of [-1,1])b(.255*sign,.04,j-len*.5,.013,.006,.168,paint)
  }
 }
 for(const z of horizontals)road(-17,z,17,z);
 for(const x of verticals)road(x,-9.48,x,9.48);
 road(1.3,-1.0,1.3,5.51);
 function intersection(x,z,tee=0){
  f(x,.057,z,1.18,.035,1.18,asphalt);
  for(let q=0;q<4;q++){
   if((q===0&&tee<0)||(q===2&&tee>0))continue;
   let a=group(root,x,.066,z);a.rotation.y=H*q;
   box(a,-.259,-.009,.721,.43,.015,.026,paint);
   for(let j=0;j<7;j++)box(a,-.384+j*.128,.017,.525,.063,.01,.108,paint)
  }
 }
 for(let x of verticals)for(let z of horizontals)intersection(x,z);
 intersection(1.3,-1.02,1);intersection(1.3,4.54);
 // The two steel bowstring crossings frame the navigable channel.
 for(const [ix,z] of horizontals.entries()){
  f(-4.02,-.024,z,2.27,.06,1.13,lead);
  for(const sign of [-1,1]){
   const zz=z+.552*sign;
   f(-4.02,.082,zz,2.176,.083,.053,gray);
   if(ix===1){
    for(let i=0;i<8;i++)f(-4.99+.276*i,.19,zz,.039,.21,.04,gray);
    f(-4.023,.312,zz,2.03,.048,.053,gray);continue
   }
   const arc=i=>.102+(ix===0?.52:.79)*Math.sin(i*pi/12);
   for(let i=0;i<12;i++){
    const x=-5.1+i*.18;
    beam(root,x,arc(i),zz,x+.18,arc(i+1),zz,.058,ix===0?gray:ice);
    if(i>0)f(x,(arc(i)+.09)*.5,zz,.016,arc(i)-.09,.016,gray)
   }
   f(-4.02,.14,zz,2.16,.027,.032,lamp);
  }
 }
 
 // Map vegetation uses shared, hand-shaped faceted crowns.
 const crown=new T.IcosahedronGeometry(1,0),spire=new T.ConeGeometry(1,2,7);
 function tree(x,z,size=.2,plantedY=.06){
  const w=size*(.77+random()*.39), tall=random()<.28;
  cyl(root,x,plantedY+size*.55,z,.023,size*1.1,char,5);
  const a=mesh(root,tall?spire:crown,trees[(random()*trees.length)|0],x,plantedY+size*1.55,z);
  a.scale.set(w*(tall?.79:1),size*(tall?1.63:1.13),w*(tall?.79:1));a.rotation.y=random()*pi;
  if(!tall&&!((100*random()|0)%3)){
   const b=mesh(root,crown,trees[2],x+size*.43,plantedY+size*1.87,z-size*.31);b.scale.setScalar(.66*size)
  }
  contact(x+.045,z,w*2.7,w*2.6,plantedY+.004,.65)
 }
 function park(x,z,w,d,count){
  f(x,.03,z,w,.060,d,grass2);
  for(let j=0;j<count;j++)tree(x+(random()-.5)*(w-.43),z+(random()-.5)*(d-.45),.117+random()*.148)
 }
 // Distinct programmed window patterns, with illuminated interior strips at dusk.
 const panes=[];
 function buildingGlass(index){
  const columns=12,rows=24,sz=12,ww=sz*columns,hh=sz*rows;
  let pixels=new Uint8Array(ww*hh*4);
  const hues=[[36,77,106],[54,97,127],[47,75,103],[30,59,81]];
  const randomness=Array.from({length:rows*columns},()=>random());
  for(let y=0;y<hh;y++)for(let x=0;x<ww;x++){
   const code=4*(y*ww+x),u=x%sz,v=y%sz,r=randomness[(x/sz|0)+columns*(y/sz|0)];
   const inter=u<1||v<2||v>10,light=!inter&&r>.774;
   const shade=.68+.31*y/hh+.17*r+Math.sin((x+y*.28)*.054)*.049;
   const shade2=light?(r>.903?[222,186,128]:[141,183,205]):hues[index];
   for(let c=0;c<3;c++)pixels[code+c]=Math.floor((inter?hues[index][c]*.34:shade2[c])*shade);
   pixels[code+3]=255
  }
  const a=new T.DataTexture(pixels,ww,hh);a.colorSpace=T.SRGBColorSpace;a.generateMipmaps=true;
  a.wrapS=a.wrapT=T.RepeatWrapping;a.minFilter=T.LinearMipMapLinearFilter;a.magFilter=T.LinearFilter;a.needsUpdate=true;
  const m=new T.MeshStandardMaterial({map:a,metalness:.24,roughness:.36,emissiveMap:a,emissive:0xffffff,emissiveIntensity:.21});
  panes.push(m);return m
 }
 const facades=Array.from({length:4},(_,i)=>buildingGlass(i));
 function tower(x,z,w,d,h,i){
  const p=group(root,x,.07,z);
  const b=(x,y,z,w,h,d,m)=>box(p,x,y,z,w,h,d,m);
  const skin=new T.BoxGeometry(w,h,d);
  const uv=skin.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*Math.max(.42,Math.round((j<8?d:w)*6)/12),uv.getY(j)*Math.max(.125,Math.round(h*6.5)/24));
  mesh(p,skin,facades[i%4],0,h*.5,0);
  const edge=i%3===0?ice:i%3===1?lead:gray;
  b(0,.09,0,w+.12,.19,d+.12,char);
  b(0,h,0,w+.053,.065,d+.053,edge);
  b(0,h+.037,0,w-.091,.012,d-.091,lead);
  for(let sx of [-1,1])for(let sz of [-1,1])b(sx*w*.5,h*.5,sz*d*.5,.036,h,.036,edge);
  if(i%4===0){
   for(let sx of [-1,1])b(.225*w*sx,.48*h,0,.042,.95*h,d+.029,edge)
  }
  if(i%5===0&&h>1.6){
   b(-.16*w,h+.14,.09*d,w*.42,.20,d*.51,slate);
   b(-.16*w,h+.26,.09*d,w*.48,.04,d*.58,gray);
   cyl(p,-.12*w,h+.45,0,.017,.48,ice,6);cyl(p,-.12*w,h+.705,0,.023,.052,amber,6)
  }else{
   b(-w*.18,h+.12,d*.14,w*.47,.15,d*.32,slate);
   b(w*.276,h+.093,-d*.138,w*.19,.108,d*.52,gray)
  }
  if(h>2.8)b(0,.51*h,0,w+.035,.057,d+.039,edge);
  contact(x+.097,z,w*1.58,d*1.47,.075,.62)
 }
 let ti=0;
 for(let s of [-1,1]){
  const max=s===1?5:4,left=s===1?3.32:-11.69,right=s===1?11.83:-5.18;
  const gap=(right-left)/max;
  for(let j=0;j<max;j++){
   const x=left+gap*(j+.5);
   f(x,.036,-4.338,gap-.108,.072,5.18,paving);
   const peak=(s<0?[2.24,3.75,3.12,1.55]:[1.47,2.27,3.33,4.14,2.31])[j];
   tower(x,-5.875,gap*.74,1.48,peak,ti++);
   tower(x-.05,-4.303,gap*.676,1.134,peak*(.3+random()*.378),ti++);
   if(j%3!==2)tower(x,-2.773,gap*.74,1.215,peak*(.135+random()*.235),ti++);
   else for(let k=0;k<6;k++)tree(x+(random()-.5)*.85,-2.81+(random()-.5)*.95,.195,.077);
   for(let k of [-1,1])tree(x+k*.54,-2.02,.135,.079)
  }
 }
 park(-14.94,-4.35,3.54,5.17,51);
 park(-14.94,1.76,3.54,4.26,21);
 park(-8.5,-8.74,6.67,1.18,21);
 park(7.155,-8.74,9.07,1.18,30);
 park(-1.01,1.734,3.21,4.06,27);
 park(3.47,1.697,2.83,4.14,29);
 park(15.1,1.7,3.24,4.01,20);
 park(-1.504,-8.77,2.57,1.08,9);
 park(-1.242,9.067,2.89,.658,8);
 park(3.054,9.067,2.9,.658,7);
 // Conventional production blocks around the hero sites.
 function works(x,z,w,d,n){
  f(x,.035,z,w,.07,d,paving);
  let h=.35+.17*(n%3);
  f(x,h/2+.069,z,w*.81,h,d*.74,slate);
  f(x,h+.075,z,w*.828,.06,d*.766,gray);
  f(x,h+.098,z,w*.787,.027,d*.724,lead);
  for(let j=0;j<3;j++){
   f(x+(j-1)*w*.205,h+.135,z,.12,.052,d*.523,ice);
   f(x+(j-1)*w*.20,.199,z+d*.373,.208,.243,.04,black)
  }
  contact(x+.04,z,w*.977,d*.94,.075,.57)
 }
 for(const z of [-5.589,-3.014])works(15.102,z,3.32,2.303,ti++);
 works(15.01,7.296,3.24,3.989,ti++);
 works(-15.108,7.297,3.27,3.847,ti++);
 works(-14.956,-8.801,3.31,1.19,ti++);
 works(15.01,-8.77,3.29,1.173,ti++);
 for(let x of [.717,2.396])works(x,-8.77,1.544,1.177,ti++);
 for(let x of [-11.542,-5.61,5.4,11.572])for(let z of [.165,1.024,1.89,2.78,3.467])tree(x,z,.159,.014);

 // Production lots retain the road junction and apron when the cell is unbuilt.
 const hubs=[[-8,1.6],[0,-4],[8.6,1],[1.3,6.8]],on=[],off=[],selected=[];
 function warehouse(i){
  const [x,z]=hubs[i],client=i===3,p=rigid(root,x,0,z);
  const dir=client?-1:1,accent=client?gold:teal,lampColor=client?amber:lit;
  const b=(xx,y,zz,w,h,d,m,r=0)=>box(p,xx,y,zz,w,h,d,m,r);
  const W=client?5.35:5.23,D=client?3.38:4.19;
  f(x,.027,z,W,.054,D,paving);
  border(root,x,z,W-.13,D-.12,.057,.038,gray);
  if(!client){
   const chalk=rigid(root,x,0,z),spot=rigid(root,x,0,z);off.push(chalk);selected.push(spot);on.push(p);
   border(chalk,0,0,4.55,2.95,.078,.045,ghost);
   for(let a of [-1,1])for(let d of [-1,1]){
    box(spot,2.55*a,.117,d*(D*.5-.46),.072,.078,.86,cyan);
    box(spot,2.177*a,.117,d*(D*.5-.065),.78,.078,.072,cyan);
    box(chalk,2.21*a,.116,1.406*d,.156,.118,.156,ice);
    box(chalk,2.21*a,.213,1.406*d,.072,.088,.072,amber)
   }
   for(let j=0;j<7;j++)box(chalk,(j-3)*.61,.08,0,.018,.018,2.94,ghost);
   for(let k of [-1,1])box(chalk,0,.08,k*.73,4.55,.021,.019,ghost);
   const g=label(chalk,'0'+(i+1),0,.111,0,1.19,.85,'#d1e6f2','#314960');g.rotation.x=-H;
   b(-1.348,.70,1.012,1.308,.25,.093,accent);
   label(p,'FORGE    /    0'+(i+1),-1.355,.70,1.062,1.18,.153,'#ffffff');
  }
  const center=client?.37:-.346;
  const depth=client?1.97:2.589;
  const eave=1.477;
  b(0,.71,center,4.35,1.304,depth,client?lead:ice);
  b(0,.199,center,4.43,.278,depth+.035,char);
  for(let k of [-1,1]){
   const a=center+k*depth/2;
   b(0,1.162,a,4.355,.219,.059,glass);
   b(0,1.326,a,4.501,.084,.11,accent);
   b(0,1.108,a,.001+4.31,.033,.068,lampColor);
   for(let j=0;j<13;j++)b(-2.085+j*.3475,1.155,a,.045,.292,.086,char);
   b(2.154*k,.751,center,.119,1.271,depth+.12,char);
   b(2.218*k,1.155,center,.044,.205,depth+.012,glass);
   for(let j=0;j<5;j++){
    const zz=center+(j-2)*depth*.221;
    b(2.234*k,.759,zz,.041,1.04,.042,gray)
   }
  }
  b(0,1.405,center,4.548,.121,depth+.195,white);
  b(0,eave,center,4.379,.054,depth+.044,client?slate:char);
  for(let c of [-1,1])b(0,1.434,center+c*(depth*.5+.096),4.552,.053,.033,accent);
  // Roof numbers read from either the staging orbit or an overhead projection.
  const badge=label(p,client?'OEM':'0'+(i+1),-.013,1.523,center,client?1.49:1.102,.92,client?'#ffbd5b':'#eafcff');
  badge.rotation.x=-H;
  for(let j=0;j<4;j++){
   const zz=center+depth*(j-1.5)*.215;
   b(-1.317,1.533,zz,1.119,.073,depth*.158,lead);
   b(-1.317,1.581,zz,1.04,.025,depth*.113,glass);
   for(let dx of [-1,1])b(-1.319+dx*.19,1.598,zz,.017,.013,depth*.114,gray)
  }
  for(let k=0;k<2;k++){
   const zz=center+depth*(k-.5)*.372;
   b(1.364,1.586,zz,.986,.167,.56,gray);
   b(1.364,1.673,zz,1.012,.031,.581,white);
   for(let a of [-1,1]){
    const xx=1.364+a*.247;
    cyl(p,xx,1.701,zz,.187,.044,lead,18);cyl(p,xx,1.729,zz,.148,.017,black,18);
    for(let j=0;j<3;j++)b(xx,1.743,zz,.271,.014,.022,gray).rotation.y=j*pi/3;
    cyl(p,xx,1.757,zz,.039,.022,ice,8)
   }
  }
  for(let j of [-1,1]){
   b(j*.726,1.516,center,.047,.027,depth*.92,accent);
   const xx=2.023+j*.092;
   cyl(p,xx,1.725,center-.633,.059,.431,gray,12);cyl(p,xx,1.95,center-.633,.091,.048,ice,12)
  }
  // Truck apron, deep loading-bay seals and striped dock dividers.
  for(let a=0;a<(client?5:3);a++){
   const dx=.043+a*.63-(client?1.29:0),face=center+dir*depth*.5;
   b(dx,.541,face+dir*.042,.53,.763,.113,black);
   b(dx,.545,face+dir*.11,.409,.657,.052,slate);
   for(let j=0;j<5;j++)b(dx,.259+j*.125,face+dir*.143,.401,.018,.014,gray);
   b(dx,.944,face+dir*.178,.535,.084,.323,char);
   b(dx,.953,face+dir*.348,.303,.025,.033,lampColor);
   for(let q of [-1,1]){
    b(dx+q*.261,.264,face+dir*.208,.041,.423,.04,gold);
    b(dx+q*.271,.069,face+dir*.544,.023,.014,.625,paint)
   }
  }
  if(!client){
   for(let k=0;k<2;k++){
    b(.663+k*.613,.289,1.613,.323,.365,.791,k?gray:white);
    b(.663+k*.613,.124,1.613,.348,.112,.669,char)
   }
   b(-1.342,.412,1.11,1.294,.119,.387,lead);
   for(let j of [-1,1])cyl(p,-1.35+j*.469,.221,1.266,.023,.278,gray,8)
  }else{
   b(-.595,.71,1.196,2.815,1.283,.389,glass);
   b(-.595,.725,1.409,2.85,.076,.042,gold);
   for(let i=0;i<8;i++)b(-1.957+i*.383,.715,1.407,.047,1.236,.048,gray);
   b(-.595,1.363,1.301,2.88,.13,.464,white);
   b(1.412,.75,1.386,1.226,.695,.085,char);
   label(p,'RECEIVING',1.412,.769,1.434,1.059,.182,'#ffce7a')
  }
  for(let j=0;j<5;j++)b(-2.375,.079,(j-2)*.446,.214,.037,.032,paint);
  for(let st of [-1,1])b(st*2.388,.096,0,.018,.031,D*.84,paint);
  return p
 }
 
 hubs.forEach((_,i)=>warehouse(i));
 // Loading ramps join each lot to a marked public road segment.
 for(let [x,a,b] of [[-8,2.93,4.12],[0,-2.735,-1.25],[8.6,2.273,4.12],[1.3,4.93,6.04]]){
  f(x,.054,(a+b)/2,.562,.026,b-a,asphalt);
  for(let d of [-1,1])f(x+d*.271,.073,(a+b)/2,.017,.012,b-a,paint)
 }
 // Intermodal quay, gantry, berth and short rail terminal.
 const boxes=[teal,oxide,ice,lead,gold,gray];
 function container(p,x,y,z,m,along=false){
  const q=group(p,x,y,z);if(along)q.rotation.y=H;
  box(q,0,.142,0,.694,.276,.258,m);
  for(let a of [-1,1]){
   box(q,a*.329,.142,0,.022,.276,.278,char);
   box(q,a*.345,.141,.012,.013,.243,.018,ice)
  }
  for(let i=-2;i<=2;i++)box(q,.1*i,.139,.132,.012,.227,.014,m)
 }
 f(-9.477,.03,7.238,4.812,.061,3.959,paving);
 for(let j=0;j<4;j++)for(let k=0;k<6;k++){
  const x=-11.41+j*.806,z=5.79+k*.507;
  for(let a=0;a<1+Math.floor(random()*1.6);a++)container(root,x,.071+.293*a,z,boxes[(random()*boxes.length)|0])
 }
 const ship=rigid(root,-5.743,0,7.724);
 box(ship,0,-.052,0,1.083,.274,2.954,char,.077);
 box(ship,0,.092,0,1.052,.067,2.862,oxide);
 for(let j=0;j<3;j++)for(let k=0;k<2;k++)container(ship,(j-1)*.312,.133,(k-.5)*.757-.13,boxes[(j+k*2)%6],true);
 box(ship,0,.399,1.018,.865,.562,.403,white);
 box(ship,0,.619,1.018,.931,.163,.441,glass);
 box(ship,0,.742,1.018,1.01,.072,.479,ice);
 cyl(ship,-.289,.924,1.028,.056,.34,char,9);
 for(let x of [-7.246,-8.225]){
  f(x,.085,7.446,.06,.058,3.423,lead)
 }
 for(let s of [-1,1]){
  const z=7.418+s*.479;
  for(let x of [-7.246,-8.225]){
   f(x,.191,z,.144,.168,.397,char);
   beam(root,x,.278,z,-7.728,1.504,z,.102,gold)
  }
  f(-7.672,1.53,z,1.284,.126,.124,gold)
 }
 f(-7.692,1.591,7.418,.568,.098,1.166,amber);
 f(-7.57,1.762,7.418,.337,.313,.385,char);
 for(let s of [-1,1]){
  const z=7.418+s*.163;
  f(-7.016,1.996,z,3.891,.132,.105,gold);
  beam(root,-7.53,1.72,z,-7.835,2.762,z,.086,gold);
  beam(root,-8.882,2.026,z,-7.835,2.762,z,.026,ice);
  beam(root,-7.835,2.762,z,-5.172,2.032,z,.026,ice);
  f(-5.954,1.557,z,.017,.752,.017,char)
 }
 f(-5.954,1.125,7.418,.62,.079,.519,gold);
 f(-8.672,1.747,7.418,.455,.399,.531,lead);
 f(-7.831,2.816,7.418,.133,.055,.442,amber);
 f(8.298,.033,7.449,7.026,.064,3.729,paving);
 for(let z of [6.183,8.793]){
  f(8.31,.085,z,6.96,.057,.57,lead);
  for(let a=0;a<28;a++)f(4.965+.248*a,.129,z,.077,.04,.558,char);
  for(let s of [-1,1])f(8.31,.176,z+s*.18,6.986,.04,.029,gray)
 }
 for(let n=0;n<7;n++){
  const x=5.398+.938*n;
  f(x,.245,8.793,.901,.093,.424,black);
  for(let a of [-1,1])f(x+.29*a,.196,8.793,.144,.103,.396,lead);
  container(root,x,.30,8.793,boxes[(n+1)%6]);
  if(n<6)container(root,x,.075,7.163,boxes[(n+3)%6]);
  container(root,x,.075,7.719,boxes[(n+5)%6])
 }
 // Lanterns alternate across the main corridors.
 for(let j=0;j<3;j++)for(let i=-7;i<=7;i++){
  let x=i*2.246+.612;if(Math.abs(x+4)<1.18||Math.abs(x-1.3)<.72||Math.abs(x+8)<.45||Math.abs(x-8.6)<.55||Math.abs(Math.abs(x)-12.6)<.8)continue;
  let dir=(i+j)%2===0?-1:1,z=horizontals[j]+dir*.59;
  cyl(root,x,.341,z,.015,.659,gray,6);
  f(x,.674,z-dir*.104,.03,.034,.219,gray);
  f(x,.65,z-dir*.179,.078,.039,.165,lamp)
 }
 // Piecewise tangent curves prevent traffic cutting corners on tight approaches.
 function street(nodes,y,radius=.4,closed=false){
  const path=new T.CurvePath();
  const pp=nodes.map(([x,z])=>V(x,y,z));
  if(closed)pp.push(pp[0]);
  let previous=null,first=null;
  for(let i=0;i<pp.length;i++){
   const o=pp[i];
   if(!closed&&i===0){previous=o;continue}
   if(i===pp.length-1){path.add(new T.LineCurve3(previous,closed?first:o));break}
   const a=pp[(i||pp.length-1)-1].clone().sub(o),b=pp[i+1].clone().sub(o);
   const r=Math.min(a.length()*.49,b.length()*.49,radius);
   const p=o.clone().addScaledVector(a.normalize(),r),q=o.clone().addScaledVector(b.normalize(),r);
   if(previous)path.add(new T.LineCurve3(previous,p));
   else first=p;
   path.add(new T.QuadraticBezierCurve3(p,o,q));previous=q
  }
  path.getLength();return path
 }
 function vehicle(parent,color,truck=false,hero=false){
  const p=rigid(parent);
  const b=(x,y,z,w,h,d,m)=>box(p,x,y,z,w,h,d,m);
  const end=truck?.293:.147, side=truck?.096:.081;
  b(0,.063,0,side*2,.065,end*2,black);
  b(0,.142,truck?.192:0,side*2,.119,truck?.193:end*1.9,color);
  b(0,.166,truck?.199:.009,side*2.028,.083,truck?.188:.192,char);
  b(0,.225,truck?.186:0,side*2,.039,truck?.189:.154,color);
  if(truck){
   b(0,.199,-.104,.222,.246,.376,hero?teal:white);
   b(0,.329,-.104,.227,.021,.381,hero?cyan:gray);
   b(0,.202,-.297,.18,.217,.026,lead)
  }
  for(let s of [-1,1]){
   b(s*.066,.124,end,.052,.025,.019,hero?cyan:lit);
   b(s*.061,.114,-end,.041,.025,.019,amber);
   for(let k of [-1,1])cyl(p,s*side,.055,k*.664*end,.047,.036,black,8).rotation.z=H
  }
  return p
 }
 const traffic=[];
 for(let k=0;k<2;k++){
  const offset=k?-.132:.132;
  const roadPath=street([[-12.56-offset,-7.56-offset],[12.64+offset,-7.56-offset],[12.64+offset,-1.02+offset],[-12.56-offset,-1.02+offset]],.085,.42,true);
  for(let j=0;j<5;j++)traffic.push([vehicle(root,[ice,gold,teal,oxide,white][(j+k)%5],j===1||j===3),roadPath,(k?-1:1)*(1.68+.137*k),j/5+.067*k]);
 }
 const road2=street([[-12.921,-1.389],[13.001,-1.389],[13.001,4.185],[-12.921,4.185]],.083,.409,true);
 for(let j=0;j<5;j++)traffic.push([vehicle(root,[white,oxide,ice,slate,teal][j],j%2===0),road2,1.913,j/5+.043]);
 const routes=[
  [[-8,3.063],[-8,4.737],[1.084,4.737],[1.084,5.677]],
  [[0,-2.461],[0,-.662],[1.084,-.662],[1.084,5.677]],
  [[8.6,2.397],[8.6,4.737],[1.084,4.737],[1.084,5.677]]
 ].map(points=>{
  const p=rigid(root);
  const roadPath=street(points,.108,.421);
  const flow=street(points,.136,.421);
  const center=mesh(p,new T.TubeGeometry(flow,110,.055,6),cyan,0,0,0);center.castShadow=false;
  const halo=new T.MeshBasicMaterial({color:0x2fd7ff,blending:T.AdditiveBlending,opacity:.23,transparent:true,depthWrite:false});
  const glow=mesh(p,new T.TubeGeometry(flow,110,.111,6),halo,0,0,0);glow.castShadow=false;
  const pulses=[];
  for(let k=0;k<5;k++){
   const g=rigid(p);box(g,0,.005,0,.099,.062,.219,lit);pulses.push(g)
  }
  return {p,roadPath,flow,pulses}
 });
 const delivery=vehicle(root,teal,true,true);
 function follow(obj,route,s){
  const u=(s%1+1)%1;
  obj.position.copy(route.getPoint(u));
  const d=route.getTangent(u);obj.rotation.y=Math.atan2(d.x,d.z)
 }
 bakeContacts();
 // No state is stored in the clock. Seeking and pausing preserve every route.
 return function(t,settings={}){
  const active=Math.max(1,Math.min(3,settings.active??1));
  const site=Math.min(active-1,Math.max(0,settings.site??0));
  const allow=!settings.blocked;
  delivery.visible=allow;
  for(let i=0;i<3;i++){
   on[i].visible=i<active;off[i].visible=i>=active;
   selected[i].visible=i===site;
   routes[i].p.visible=allow&&i===site;
  }
  for(let [car,path,speed,start] of traffic)follow(car,path,t*speed/path.getLength()+start);
  const {roadPath,flow,pulses}=routes[site];
  for(let k=0;k<pulses.length;k++)follow(pulses[k],flow,k/pulses.length+1.84*t/flow.getLength());
  const period=roadPath.getLength()/1.44+1.9,elapsed=(t+1.29)%period;
  follow(delivery,roadPath,Math.min(.99998,Math.max(0,(elapsed-.89)/(period-1.9))));
  ship.position.y=.009*Math.sin(t*1.38);
  ship.rotation.z=.009*Math.sin(t+.8);
  const dusk=settings.night?1:0;
  for(let m of panes)m.emissiveIntensity=.225+dusk*1.73;
  lamp.emissiveIntensity=.357+dusk*3.088;
 }
}
