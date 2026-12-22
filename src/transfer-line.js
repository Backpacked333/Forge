import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { createLine };

// Offline QR version 2-L byte mode for the lot label.
function lotMatrix(value){
 const bytes=new TextEncoder().encode(value).slice(0,32),bits=[];
 const add=(a,n)=>{for(let i=n-1;i>=0;i--)bits.push(a>>i&1)};
 add(4,4);add(bytes.length,8);for(let n of bytes)add(n,8);add(0,4);
 for(let i=0;bits.length<272;i++)add(i&1?17:236,8);
 let parity=Array(10).fill(0);
 const mul=(x,y)=>{let z=0;for(let j=0;j<8;j++){if(y&1)z^=x;y>>=1;x=x&128?x*2^285:x*2}return z};
 const coeff=[216,194,159,111,199,94,95,113,157,193];
 for(let i=0;i<bits.length;i+=8){
   let v=0;for(let j=i;j<i+8;j++)v=2*v+bits[j];v^=parity.shift();parity.push(0);
   for(let j=0;j<10;j++)parity[j]^=mul(coeff[j],v)
 }
 for(let n of parity)add(n,8);
 const cells=Array.from({length:25},()=>Array(25));
 for(let i=0;i<25;i++)cells[6][i]=cells[i][6]=1-i%2;
 for(let [x,y] of [[3,3],[3,21],[21,3],[18,18]]){
   let d=x===18?2:4;
   for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
     let r=Math.max(Math.abs(i),Math.abs(j));
     if(cells[y+j]&&x+i>=0&&x+i<25)cells[y+j][x+i]=+(d===2?r!==1:r!==2&&r!==4)
   }
 }
 for(let i=0;i<15;i++){
   let v=0x77c4>>i&1;
   if(i<8){cells[i+(i>=6?1:0)][8]=v;cells[8][24-i]=v}
   else{cells[8][14-i+(i===8?1:0)]=v;cells[10+i][8]=v}
 }
 cells[17][8]=1;
 for(let x=24,up=true,k=0;x>0;x-=2,up=!up){
   if(x===6)x--;
   for(let j=0;j<25;j++)for(let col=x;col>=x-1;col--){
     let y=up?24-j:j;
     if(cells[y][col]===undefined)cells[y][col]=(bits[k++]||0)^(1-((col+y)%2))
   }
 }
 return cells
}
function createLine(parent,job){
 const scene=new T.Group();parent.add(scene);
 function group(g=scene,x=0,y=0,z=0){const o=new T.Group();g.add(o);o.position.set(x,y,z);return o}
 const q=Math.PI/2,sides=[-1,1],ease=T.MathUtils.smootherstep;
 const geo=new Set(),mats=new Set(),textures=new Set();
 const geometry=g=>(geo.add(g),g),mat=m=>(mats.add(m),m);
 function metal(color,metalness=.46,roughness=.39){return mat(new T.MeshStandardMaterial({color,metalness,roughness}))}
 function led(c,intensity=1){let m=mat(new T.MeshBasicMaterial({color:c}));m.color.multiplyScalar(intensity);return m}
 const black=metal(0x070c10,.24,.62),carbon=metal(0x17222a),ghost=metal(0x34434d),ox=metal(0x52626c,.68,.36),
 steel=metal(0x8da0ad,.76,.29),chrome=metal(0xb6c4ce,.89,.22),pearl=metal(0xbfcdd4,.46,.31),
 ice=metal(0xf0f5fa,.31,.34),teal=metal(0x058271,.41,.32),warm=metal(0xbb8a4a),
 mint=led(0x26f2c8,1.64),green=led(0x11897b),day=led(0xc6ecff,2.5),amber=led(0xff9b33,1.65);
 const cube=geometry(new T.BoxGeometry()),round=geometry(new RoundedBoxGeometry(1,1,1,1,.057)),
 tube=geometry(new T.CylinderGeometry(1,1,1,16)),hex=geometry(new T.CylinderGeometry(1,1,1,6)),quad=geometry(new T.PlaneGeometry());
 const batches=new Map(),tmp=new T.Object3D();
 function shape(g,form,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   if(!batches.has(g))batches.set(g,new Map());
   let index=batches.get(g),key=form.id+'-'+m.id;
   if(!index.has(key))index.set(key,{form,m,poses:[]});
   tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();index.get(key).poses.push(tmp.matrix.clone())
 }
 const b=(g,m,x,y,z,w,h,d,r=false,rz=0)=>shape(g,r?round:cube,m,x,y,z,w,h,d,0,0,rz);
 const c=(g,m,x,y,z,r,h,axis='y',form=tube)=>shape(g,form,m,x,y,z,r,h,r,axis==='z'?q:0,0,axis==='x'?q:0);
 function object(g,form,m,x=0,y=0,z=0){let o=new T.Mesh(form,m);g.add(o);o.position.set(x,y,z);return o}
 const block=(g,m,x,y,z,w,h,d)=>{let o=object(g,cube,m,x,y,z);o.scale.set(w,h,d);return o};
 function art(w,h,paint){
   if(typeof document==='undefined')return null;
   let paper=document.createElement('canvas');paper.width=w;paper.height=h;
   paint(paper.getContext('2d'),w,h);
   let map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;textures.add(map);
   return map
 }
 function surface(g,map,x,y,z,w,h,rx=0,options={}){
   const m=mat(new T.MeshBasicMaterial({map,...options})),o=object(g,quad,m,x,y,z);
   o.rotation.x=rx;o.scale.set(w,h,1);return o
 }
 const smudge=art(128,128,c=>{
   let g=c.createRadialGradient(64,64,0,64,64,64);
   g.addColorStop(0,'#000');g.addColorStop(.5,'#000f');g.addColorStop(.86,'#0004');g.addColorStop(1,'#0000');
   c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 function shade(g,x,y,z,w,h,opacity=.9){return surface(g,smudge,x,y,z,w,h,-q,{transparent:true,opacity,depthWrite:false})}
 const [pw,ph,pd]=job.size, [sw,sh,sd]=job.stock;
 const id=String(job.id||'FG-0024'),additive=job.method==='polymer'||job.method==='metal';
 const cutName={cnc:'CNC MILL',metal:'METAL AM',polymer:'POLYMER AM',laser:'LASER'}[job.method]||'PROCESS';
 const serial=art(1024,210,(ctx,w,h)=>{
   ctx.fillStyle='#e3ecec';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#10212a';ctx.font='bold 66px Arial';ctx.fillText('FORGE',35,85);
   ctx.font='bold 44px monospace';ctx.fillText(id,305,83,668);
   for(let i=0,ix=36;ix<975;i++){
      let bw=2+((i*17+id.charCodeAt(i%id.length))%7);
      ctx.fillRect(ix,116,bw,60);ix+=bw+3+(i%3)
   }
 });
 const label=art(1024,384,(ctx,w,h)=>{
   ctx.fillStyle='#edf2ef';ctx.fillRect(0,0,w,h);ctx.fillStyle='#0a161e';
   for(let [i,row] of lotMatrix(id).entries())row.forEach((v,j)=>{if(v)ctx.fillRect(49+11*j,54+i*11,11,11)});
   ctx.font='bold 69px Arial';ctx.fillText('F O R G E',373,107);
   ctx.font='36px monospace';ctx.fillText(id,376,173,610);
   ctx.fillRect(376,202,597,4);
   ctx.font='bold 32px monospace';ctx.fillText(cutName+'   /   1 PC',377,259,609);
   ctx.fillStyle='#006d5f';ctx.fillRect(376,283,600,54);ctx.fillStyle='#fff';ctx.fillText('RELEASED',401,321)
 });
 const grid=art(2048,1024,(ctx,w,h)=>{
   ctx.fillStyle='#27333d';ctx.fillRect(0,0,w,h);
   for(let x=0;x<w;x+=64)for(let z=0;z<h;z+=64){
      let d=(x*1223+z*571)%19/360;
      ctx.fillStyle='rgba(193,210,218,'+d+')';ctx.fillRect(x,z,64,64);
      ctx.fillStyle='#0a111a9c';ctx.fillRect(x,z,63,1.6);ctx.fillRect(x,z,1.6,63);
      ctx.fillStyle='#8197992c';ctx.fillRect(x,z+2,63,1);ctx.fillRect(x+2,z,1,63)
   }
   for(let y of [512,327,168]){
      let gradient=ctx.createLinearGradient(0,y-99,0,y+99);
      for(let [k,v] of [[0,'#05090e00'],[.21,'#02050964'],[.36,'#010408df'],[.58,'#00040bec'],[.8,'#0a0e134d'],[1,'#0a0e1300']])gradient.addColorStop(k,v);
      ctx.fillStyle=gradient;ctx.fillRect(0,y-99,w,198)
   }
   for(let z of [588,600,700,712]){
      ctx.fillStyle=z===600?'#229687':'#919b9f';ctx.fillRect(0,z,w,1.7);
      for(let i=0;i<w;i+=20)ctx.fillRect(i,z+4,8,1)
   }
 });
 const floor=object(scene,quad,mat(new T.MeshStandardMaterial({map:grid,metalness:.34,roughness:.56})),4,-1.6,0);
 floor.scale.set(64,32,1);floor.rotation.x=-q;
 for(const s of sides){
   b(scene,black,4.5,-.74,s*.99,26,.26,.5);
   b(scene,ghost,4.5,-.575,s*.99,26,.1,.41);
   b(scene,steel,4.5,-.492,s*.99,26,.068,.276);
   b(scene,carbon,4.5,-.434,s*.99,26,.053,.19);
   c(scene,chrome,4.5,-.394,s*.99,.045,26,'x');
   b(scene,carbon,4.5,-.747,s*1.32,26,.284,.165);
   b(scene,steel,4.5,-.595,s*1.32,26,.022,.16);
   b(scene,black,4.5,-.74,s*1.403,26,.078,.02);
   b(scene,green,4.5,-.739,s*1.416,26,.028,.007);
   b(scene,teal,4.5,-.633,s*1.33,26,.014,.167);
   c(scene,ghost,4.5,-1.07,s*.89,.065,25.7,'x');
   for(let i=0;i<83;i++){
      let x=-8.3+i*.311;
      c(scene,black,x,-.585,s*1.33,.022,.009,'y',hex);
      b(scene,black,x,-.735,s*1.422,.023,.037,.018)
   }
 }
 b(scene,carbon,4.5,-.74,0,26,.24,1.7);
 b(scene,ox,4.5,-.583,0,26,.093,1.42);
 for(let i=0;i<217;i++){
   let x=-8.47+i*.12;
   b(scene,black,x,-.489,0,.098,.087,.62);
   b(scene,ghost,x,-.44,0,.081,.013,.47);
   b(scene,black,x,-.505,.55,.105,.077,.209);
   b(scene,steel,x,-.466,.55,.09,.01,.17);
   c(scene,carbon,x,-.49,-.55,.052,.25,'z',hex)
 }
 for(let i=0;i<=10;i++){
   let x=i*2.5-7.5;
   b(scene,carbon,x,-1.132,0,.45,.552,2.51,true);
   for(let s of sides){
     b(scene,ghost,x,-1.178,s*1.11,.36,.645,.314,true);
     b(scene,black,x,-1.502,s*1.11,.554,.155,.465,true);
     b(scene,steel,x,-1.004,s*1.282,.327,.08,.026);
     c(scene,chrome,x,-1.236,s*1.26,.051,.045,'z',hex)
   }
   b(scene,black,x,-.9,0,.566,.091,2.68);
   if(i%2){
     let j=(i-1)>>1;
     let route=job.winner?.ops;
     let name=['MATERIAL',cutName,'METROLOGY','DISPATCH','OUTBOUND'][j];
     b(scene,ghost,x,-1.17,1.208,3.3,.579,.154,true);
     b(scene,black,x,-1.17,1.29,3.19,.49,.04);
     let data=art(1024,146,(ctx,w,h)=>{
       ctx.fillStyle='#10171f';ctx.fillRect(0,0,w,h);ctx.fillStyle='#70f3de';ctx.font='bold 79px monospace';let n=route?.[j<2?j:j===2?route.length-2:j===3?route.length-1:999]?.id?.split(' · ').pop()||'0'+(j+1);ctx.fillText(n,48,99,111);
       ctx.fillStyle='#d0dce2';ctx.font='bold 64px Arial';ctx.fillText(name,226,96,650);
       ctx.fillStyle='#5f7780';ctx.fillRect(174,26,3,98);
       for(let i=0;i<9;i++)ctx.fillRect(946,18+13*i,39,4)
     });
     surface(scene,data,x,-1.17,1.315,3.09,.444);
     for(let s of sides){
       b(scene,black,x+1.747*s,-1.15,1.269,.18,.5,.049);
       for(let i=0;i<5;i++)b(scene,ox,x+1.747*s,-.974-.091*i,1.296,.14,.032,.021)
     }
   }
 }

 // Reusable shuttle, removable pallet and the submitted geometry.
 const shuttle=group(),position=shuttle.position;
 b(shuttle,black,0,-.266,0,2.56,.166,2.45,true);
 b(shuttle,steel,0,-.161,0,2.66,.127,2.48,true);
 b(shuttle,carbon,0,-.083,0,2.57,.051,2.41,true);
 b(shuttle,ghost,0,-.03,0,2.51,.06,2.36,true);
 for(let s of sides){
   b(shuttle,black,0,-.173,s*1.244,2.47,.09,.014);
   b(shuttle,mint,0,-.17,s*1.254,2.391,.018,.008);
   b(shuttle,mint,0,-.739,s*1.431,2.6,.029,.007);
   b(shuttle,steel,1.212*s,.004,0,.062,.01,2.1);
   for(let i=0;i<10;i++){
     let z=-.965+i*.214;
     c(shuttle,black,1.14*s,.004,z,.033,.011,'y',hex);
     c(shuttle,chrome,1.14*s,.011,z,.019,.007,'y',hex)
   }
   for(let a of sides){
      b(shuttle,carbon,.90*a,-.334,.99*s,.511,.147,.321,true);
      b(shuttle,ox,1.035*a,-.188,1.258*s,.251,.182,.026,true);
      c(shuttle,black,1.035*a,-.183,1.275*s,.042,.014,'z',hex)
   }
 }
 for(let i=0;i<17;i++)b(shuttle,black,(i-8)*.129,.0006,0,.005,.0012,2.19);
 surface(shuttle,serial,0,-.202,1.267,.69,.141);
 shade(shuttle,0,-.445,0,3.9,3.85,.8);
 const stock=object(shuttle,geometry(new RoundedBoxGeometry(Math.max(sw,.0001),Math.max(sh,.0001),Math.max(sd,.0001),2,Math.min(.007,sw*.14,sh*.14,sd*.14))),job.stockMaterial||steel,0,sh/2,0);
 const item=object(shuttle,job.geometry,job.material,0,ph/2,0);
 const ao=shade(shuttle,0,.0019,0,1,1,.88);
 const W=Math.max(1.70,pw+.32),H=Math.max(.70,ph+.25),D=Math.max(1.25,pd+.32);
 const hood=group(scene,10,0,0),lock=group(scene,10,0,0),press=group(scene,10,0,0);
 // Hood sides straddle the part, never pass through the mesh.
 for(let s of sides){
    b(hood,pearl,0,H*.5,s*(D/2-.043),W,.99*H,.086,true);
    b(hood,steel,s*(W/2-.043),H*.5,0,.086,H,D-.09,true);
    b(hood,teal,0,H*.244,s*D/2,W,H*.069,.014);
    b(hood,teal,s*W/2,H*.244,0,.012,H*.069,D);
    b(hood,carbon,0,.034,s*D/2,W,.068,.021);
    b(hood,carbon,s*W/2,.034,0,.021,.068,D);
    for(let a of sides){
      b(hood,carbon,s*(W/2-.046),H*.5,a*(D/2-.047),.127,H+.035,.136,true);
      b(hood,black,s*W*.354,H*.5,a*D*.5,.064,H,.037);
      b(hood,steel,s*W*.354,.124,a*(D/2+.021),.113,.198,.043,true);
      b(lock,carbon,s*W*.354,.117,a*(D/2+.052),.082,.124,.025,true);
      b(lock,mint,s*W*.354,.142,a*(D/2+.07),.056,.014,.007);
    }
    b(hood,black,s*W*.354,H,0,.065,.045,D)
 }
 b(hood,pearl,0,H-.047,0,W,.095,D,true);
 b(hood,carbon,0,H+.004,0,W*.658,.014,D*.62,true);
 surface(hood,label,0,H+.014,0,.62*W,.2325*W,-q);
 b(hood,carbon,0,.63*H,D/2+.005,W*.613,.148*W,.01);
 surface(hood,serial,0,.63*H,D/2+.013,.586*W,.12*W);
 for(let s of sides){
    b(scene,carbon,10+s*1.59,1.69,-1.95,.298,6.58,.35,true);
    b(scene,steel,10+s*1.59,1.69,-1.76,.142,6.4,.04);
    b(scene,teal,10+s*1.468,1.69,-1.77,.022,6.27,.042);
    b(press,ghost,s*1.59,.15,-1.728,.42,.51,.26,true);
    b(press,steel,s*W*.355,.14,-.778,.14,.165,1.923,true);
    for(let z of [-.35,.05]){
      c(press,black,s*W*.355,.044,z,.079,.063);
      c(press,steel,s*W*.355,.229,z,.042,.05)
    }
 }
 b(press,carbon,0,.156,-1.576,3.37,.24,.19,true);
 b(press,mint,0,.15,-1.475,2.97,.033,.014);
 // Secondary aisle. Automatic loading gantries and electric shuttles work
 // independently of the tracked order on the foreground rail.
 const heads=[],trucks=[];
 // Bin scanner. The optical head reads the serial before the shuttle departs.
 b(scene,carbon,-5,.22,-1.795,.335,3.56,.38,true);
 b(scene,steel,-5,.85,-1.563,.201,2.25,.096);
 b(scene,ghost,-5,1.89,-1.496,.51,.259,.77,true);
 b(scene,black,-5,1.809,-1.075,.425,.207,.14,true);
 b(scene,mint,-5,1.768,-1,.332,.03,.02);
 const reader=block(scene,mint,-5,sh+.002,0,sw,.002,.017);
 const scanGlow=block(scene,green,-5,sh+.0014,0,sw,.0016,.064);
 let rack=art(512,128,(ctx,w,h)=>{
    ctx.fillStyle='#101822';ctx.fillRect(0,0,w,h);ctx.fillStyle='#6ff6df';
    ctx.font='bold 45px monospace';ctx.fillText(String(job.supply?.code||'BIN   /  01'),25,76,455)
 });
 surface(scene,rack,-5,1.903,-1.105,.464,.098);

 for(let z of [-6.45,-11.45]){
   b(scene,black,3,-.49,z,42,.25,3.32);
   b(scene,steel,3,-.343,z,42,.051,3.19);
   b(scene,ghost,3,2.94,z-.84,42,.33,.3);
   b(scene,day,3,2.768,z-.761,42,.04,.1);
   b(scene,carbon,3,-1.143,z,42,.946,3);
   for(let i=-4;i<7;i++){
     let x=i*4;
     for(let a of sides){
       b(scene,ghost,x+1.94*a,1.29,z-.823,.114,3.35,.32);
       b(scene,steel,x+1.94*a,1.206,z-.635,.058,3.12,.07);
       b(scene,ox,x+a,-.917,z+1.54,1.89,.674,.13,true);
       for(let k=0;k<5;k++)b(scene,carbon,x+a,-.814-.076*k,z+1.613,.96,.031,.034);
       for(let f of sides){
         const partX=x+a*.72,partZ=z+f*.56;
         b(scene,carbon,partX,-.245,partZ,1.33,.13,1.065,true);
         c(scene,steel,partX,-.094,partZ,.409,.183);
         c(scene,chrome,partX,.057,partZ,.301,.156);
         c(scene,black,partX,.137,partZ,.211,.007)
       }
     }
     let head=group(scene,x,0,z);
     // One geometry batch per head, with three material groups.
     b(head,pearl,0,1.645,-.61,.47,2.88,.41,true);
     b(head,pearl,0,1.194,-.21,.61,.58,1.13,true);
     c(head,ghost,0,.77,.155,.201,.32);
     c(head,ghost,0,.441,.155,.068,.36);
     b(head,mint,0,1.269,.36,.402,.036,.015);
     heads.push({head,x,z})
   }
 }
 b(scene,carbon,0,3.7,-14.9,58,10.6,.2);
 for(let i=-6;i<=6;i++){
   let x=i*3.8;
   b(scene,ghost,x,3.447,-14.698,.28,10,.35);
   for(let j=0;j<4;j++){
     b(scene,ox,x+1.86,j*1.79,-14.72,3.28,1.614,.236);
     b(scene,carbon,x+1.86,j*1.79,-14.58,2.77,1.16,.12);
     b(scene,day,x+1.86,j*1.79+.515,-14.5,2.35,.045,.064)
   }
 }
 for(let i=0;i<4;i++)c(scene,i===2?teal:steel,2,4.012+i*.27,-10.521,.105,43,'x');
 for(let i=0;i<5;i++){
   let o=group();
   b(o,carbon,0,-1.311,0,1.689,.396,1.051,true);
   b(o,steel,0,-1.054,0,1.67,.144,1.067,true);
   b(o,mint,0,-1.242,.538,1.464,.049,.018);
   b(o,ghost,0,-.711,0,1.43,.567,.856,true);
   b(o,ox,0,-.391,0,1.537,.089,.916,true);
   trucks.push(o)
 }
 // Batch the independently moving background heads by template. All
 // instances share one indexed geometry per material and mesh shape.
 const moving=[heads.map(o=>o.head),trucks],instances=[];
 for(const parents of moving){
   const groups=batches.get(parents[0]);
   for(const {form,m,poses} of groups.values()){
     const o=new T.InstancedMesh(form,m,poses.length*parents.length);
     o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
     scene.add(o);instances.push({o,parents,poses})
   }
   for(const g of parents)batches.delete(g)
 }
 const delta=new T.Matrix4();
 for(let [g,groups] of batches)for(let {form,m,poses} of groups.values()){
   if(poses.length===1){let o=object(g,form,m);poses[0].decompose(o.position,o.quaternion,o.scale);continue}
   let o=new T.InstancedMesh(form,m,poses.length);g.add(o);poses.forEach((mx,i)=>o.setMatrixAt(i,mx));o.instanceMatrix.needsUpdate=true
 }
 batches.clear();
 function update(phase,p,t){
   const start=phase==='load'||phase==='arrival',pack=phase==='pack';
   let x=phase==='arrival'?-5:phase==='load'?-5+ease(p,.049,.934)*5:phase==='make'?0:phase==='move'?5*ease(p,.029,.941):pack?5+5*ease(p,0,.44)+5*ease(p,.8,1):5;
   position.x=x;
   stock.visible=start&&!additive;
   item.visible=phase==='move'||pack;
   ao.visible=!start||!additive;
   let fraction=phase==='make'?ease(p,.051,.987):start?0:1;
   ao.scale.set((sw+(pw-sw)*fraction)*1.48, (sd+(pd-sd)*fraction)*1.48,1);
   reader.visible=scanGlow.visible=phase==='load'&&p<.18&&!additive;
   reader.position.x=scanGlow.position.x=x;
   reader.position.z=scanGlow.position.z=sd*(ease(p,0,.18)-.5)*.96;
   // Hanger tracks the hood on its vertical guides, retracting only once
   // all four locking tabs have engaged the removable base.
   hood.position.x=lock.position.x=pack&&p>.78?x:10;
   hood.position.y=(4.52-H)*(1-ease(pack?p:0,.50,.696));
   lock.visible=pack&&p>.681;
   lock.position.y=hood.position.y+.121*(1-ease(p,.70,.779));
   press.position.y=H+hood.position.y+(4.52-H)*ease(pack?p:0,.721,.897);
   for(let [i,{head,x}] of heads.entries()){
      let a=.918*t+i*1.74;head.position.x=x+.71*Math.sin(a);
      head.position.y=.303-.212*Math.cos(2*a)
   }
   for(let i=0;i<trucks.length;i++)trucks[i].position.set(((i*7.1+t*1.393)%35.5)-14,0,-3.474);
   for(const {o,parents,poses} of instances){
      let i=0;
      for(const g of parents){
         g.updateMatrix();
         for(const pose of poses)o.setMatrixAt(i++,delta.multiplyMatrices(g.matrix,pose))
      }
      o.instanceMatrix.needsUpdate=true
   }
 }
 function dispose(){
   parent.remove(scene);scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
   for(let s of [geo,mats,textures]){for(let v of s)v.dispose();s.clear()}
 }
 update('arrival',0,0);
 return {update,dispose,position}
}
