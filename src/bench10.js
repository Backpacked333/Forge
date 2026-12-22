// RX-5 end-of-line acceptance rig. Geometry uses millimetres. The whole rig
// runs from the normalized shot time so manual seeking reproduces the capture.
import * as T from 'three'
import {combine,box,mesh,cyl,shade,V,M,B,canvas} from './parts.js'
import {createReducer} from './reducer7.js'

const {PI,cos,sin}=Math,tau=PI*2,sm=T.MathUtils.smootherstep
function node(parent,name,x=0,y=0,z=0){
 const n=new T.Group();parent.add(n);n.name=name;n.position.set(x,y,z);return n
}
function shaft(p,m,x,r,w,y=0,z=0,n=64){
 const part=cyl(p,m,x,y,z,r,w,n);part.rotation.z=-PI/2;return part
}
function ring(p,m,x,r,wire=.34,y=0,z=0){
 const b=mesh(p,new T.TorusGeometry(r,wire,6,64),m,x,y,z);b.rotation.y=PI/2;return b
}
function sleeve(p,m,x,r,w,bore){
 const c=.38,points=[[bore,-w/2],[r-c,-w/2],[r,-w/2+c],[r,w/2-c],[r-c,w/2],[bore,w/2],[bore,-w/2]]
 const a=mesh(p,new T.LatheGeometry(points.map(([u,v])=>new T.Vector2(u,v)),64),m,x)
 a.rotation.z=-PI/2;return a
}
function cable(g,m,r,pts){
 const path=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
 return mesh(g,new T.TubeGeometry(path,36,r,9,false),m)
}
function decal(g,x,y,z,w,h,text,fg='#cfdfe5',bg='#0b1520',top=false){
 if(typeof document==='undefined')return;
 const ct=canvas(512,96,c=>{
   c.fillStyle=bg;c.fillRect(0,0,512,96)
   c.fillStyle=fg;c.font='bold 57px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,51,482)
 })
 const a=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:ct,toneMapped:false}),x,y,z)
 if(top)a.rotation.x=-PI/2
 return a
}
function bolt(p,m,x,y,z,side='z',r=2.25){
 const g=node(p,'bolt',x,y,z)
 if(side==='z')g.rotation.x=PI/2
 if(side==='x')g.rotation.z=-PI/2
 if(side==='-x')g.rotation.z=PI/2
 cyl(g,m.black,0,r*.06,0,r*1.29,r*.14,16)
 cyl(g,m.gun,0,r*.38,0,r,r*.68,20)
 cyl(g,m.silver,0,r*.721,0,r*.92,.055,20)
 cyl(g,m.blind,0,r*.745,0,r*.51,.065,6)
 // Bake the washer, cap and hex socket with their carrier.
 g.updateMatrix()
 for(const l of g.children.slice()){l.updateMatrix();l.applyMatrix4(g.matrix);p.add(l)}
 p.remove(g)
}
function makeBase(root,m){
 const base=node(root,'Ground bed and dovetails')
 // Ground-steel slotted bed, epoxy-granite core and instrument drawer.
 box(base,m.black,0,-170,0,1640,62,1480)
 box(base,m.mid,0,-132,0,705,34,233,5)
 box(base,m.silver,0,-116,0,696,6,224,2)
 for(const [z,w] of [[-100,22],[-76,18],[-38,50],[0,17],[38,50],[76,18],[91,8]]){
   box(base,m.frame,0,-111,z,693,4,w,.6)
   for(let x=-315;x<=315;x+=30){
     if(w===50)continue
     cyl(base,m.black,x,-108.98,z,1.9,.09,12)
     cyl(base,m.gun,x,-108.91,z,1.2,.1,12)
   }
 }
 for(let s of [-1,1]){
   for(let z of [-39,39]){
     const x=183*s
     box(base,m.black,x,-107,z,264,4,22)
     box(base,m.gun,x,-103,z,264,6,17)
     box(base,m.silver,x,-99,z,266,4,18,.6)
     box(base,m.polish,x,-97,z,264,.5,12)
     for(let i=0;i<14;i++){
       cyl(base,m.dark,x-120+i*18.4,-96.6,z,2.35,.33,20)
       cyl(base,m.frame,x-120+i*18.4,-96.48,z,1.49,.17,6)
     }
   }
   shaft(base,m.dark,184*s,9,245,-94,0)
   for(let k=0;k<34;k++)shaft(base,m.gun,(78+6.3*k)*s,9.24,1.45,-94,0,24)
   for(let z of [-39,39]){
     box(base,m.dark,315*s,-96,z,14,24,26,2)
     bolt(base,m,315*s,-84,z,'y',3)
   }
 }
 box(base,m.gun,0,-110,114,708,12,16,1)
 box(base,m.black,0,-137,116,704,40,9,2)
 for(let x=-336;x<346;x+=84)bolt(base,m,x,-137,120.5)
 for(let x=-198;x<=198;x+=3)box(base,m.silver,x,-107,x===0?122.4:122.3,.34,x%30===0?5:2,.22)
 decal(base,0,-136,120.6,113,21,'FORGE     T1   /   EOL')
 // The rear cabinet stays well behind the inspection line.
 box(base,m.shade,0,35,-348,2200,800,35)
 for(let n=-6;n<=6;n++){
    let x=156*n
    box(base,m.mid,x,149,-317,151,609,19,2)
    box(base,m.black,x,-4,-302,147,244,16,1)
    box(base,m.dark,x,-2,-293,139,234,3)
    for(let z of [-72,72]){
      box(base,m.frame,x+z,53,-281,4,462,21)
      box(base,m.gun,x+z,53,-270,1.7,459,1)
    }
    for(let j=0;j<20;j++) box(base,m.black,x,202-j*4.2,-303,100,1.8,10)
    for(let sign of [-1,1]) bolt(base,m,x+58*sign,110,-291)
 }
 for(let y of [19,163,272]){
   box(base,m.black,0,y,-254,1844,24,22)
   box(base,m.gun,0,y,-241,1842,17,5)
   box(base,y===19?m.silver:m.lamp,0,y,-238,1839,y===19?1:6,.8)
 }
 // Independent circuits run along the back with retained ferrules.
 for(let i=0;i<5;i++){
   let y=-96+i*9
   shaft(base,[m.black,m.braid,m.gun,m.braid,m.black][i],0,3.8,1500,y,-232,14)
   for(let j=-5;j<=5;j++)shaft(base,m.frame,113*j,4.55,5,y,-232,14)
 }
 for(let s of [-1,1]){
   let x=s*282
   box(base,m.dark,x,41,-142,18,334,32,2)
   box(base,m.silver,x,39,-125,14,332,3)
   box(base,m.gun,x,39,-123,4,332,1)
   for(let z of [-1,1])box(base,m.mid,x+11*z,52,-146,3,350,25)
 }
 box(base,m.black,0,215,-136,619,26,64,3)
 box(base,m.lamp,0,201,-126,592,4,35)
 combine(base)
 if(typeof document!=='undefined'){
   for(let x of [-191,0,191])shade(root,x,-96.3,0,x===0?156:314,165,.95)
   shade(root,0,-108,0,735,350,.7)
 }
}

function createFixture(root,m){
 const g=node(root,'Kinematic cradle and pneumatic clamp')
 const x=-5.5
 box(g,m.black,x,-101,0,68,16,169,2)
 box(g,m.frame,x,-92,0,64,6,161,1)
 box(g,m.gun,x,-84,0,43,11,124,2)
 for(let s of [-1,1]){
   for(let a of [-22,11]){
     box(g,m.dark,a,-71,33*s,13,21,42,1)
     const pad=box(g,m.silver,a,-56.295,32.5*s,5.8,12,27,1)
     pad.rotation.x=-s*PI/6
   }
   for(let a of [x-22,x+22])bolt(g,m,a,-89,s*68,'y',3.5)
 }
 // Fixed crosshead with twin linear guides. Contact shoes only touch
 // the two turned lands, clear of the grooves and bearing cover.
 box(g,m.mid,x,15,-88,48,241,41,4)
 box(g,m.black,x,26,-65,39,207,6)
 for(let u of [-1,1])cyl(g,m.polish,x+u*15,46,-61,3,158)
 box(g,m.dark,x,134,-39,54,18,155,3)
 box(g,m.gun,x,146,0,48,12,49,2)
 cyl(g,m.frame,x,171,0,20,44,40)
 for(let i of [153,189])cyl(g,m.dark,x,i,0,21,6,40)
 for(let u of [-1,1])for(let v of [-1,1]){
   cyl(g,m.polish,x+u*16,171,v*16,1.25,50,12)
   bolt(g,m,x+u*19,143,v*17,'y')
 }
 cyl(g,m.gun,x,120,0,13,10)
 cyl(g,m.brass,x,114,0,10,4)
 cable(g,m.braid,3,[[x,177,-18],[x,174,-43],[x,178,-88],[x,139,-114],[x+38,76,-133],[x+65,-30,-169],[x+102,-89,-233]])
 const c=node(root,'Clamping ram')
 cyl(c,m.polish,x,100,0,7.5,49)
 cyl(c,m.black,x,80,0,14,6)
 box(c,m.dark,x,74,0,46,11,29,1.2)
 for(let a of [-22.1,11.3]){
    box(c,m.silver,a,65,0,5.6,12,22,.7)
    bolt(c,m,a,79.5,0,'y',2.7)
 }
 decal(c,x,73,14.55,31,6.8,'LOCK / T1','#77fce4')
 combine(g);combine(c)
 return c
}

function carriage(root,m,side){
 const drive=side<0,s=side,base=node(root,drive?'Servo slide':'Brake slide')
 const housing=node(base,'Stator and encoder fork'),rot=node(base,drive?'Input codewheel':'Output codewheel')
 const q=drive?0:9
 // Linear rail shoes, carriage deck and motor support.
 for(let z of [-39,39])for(let x of [112,201]){
   box(housing,m.dark,x*s,-89,z,38,15,30,1.7)
   for(let d of [-1,1])box(housing,m.teal,(x+d*18)*s,-90,z,1.4,10,31)
 }
 box(housing,m.gun,159*s,-77,0,164,12,114,1.8)
 box(housing,m.frame,159*s,-71,0,163,3,113)
 for(let z of [-48,48])for(let x of [93,141,179,225]){
   bolt(housing,m,s*x,-69.5,z,'y',2.8)
 }
 box(housing,m.dark,176*s,-61,0,109,17,66,1.9)
 for(let i=0;i<3;i++)box(housing,m.black,(126+50*i)*s,-61,0,6,18,67)
 const face=s===1?'-x':'x'
 // Test spindle. Servo and absorber have mechanically distinct housings.
 box(housing,m.frame,135*s,0,0,14,110,110,5)
 box(housing,m.gun,126*s,0,0,4,106,106,3)
 shaft(housing,m.dark,120*s,47,8)
 shaft(housing,m.black,116*s,38,4)
 shaft(housing,m.gun,112*s,29,7)
 shaft(housing,m.silver,108*s,19,3)
 for(let a=0;a<8;a++){
   const t=(a+.5)*PI/4
   bolt(housing,m,116*s,41*cos(t),41*sin(t),face,2.5)
 }
 for(let a of [-1,1])for(let b of [-1,1]){
   bolt(housing,m,124*s,a*43,b*43,face,3.65)
   shaft(housing,m.dark,183*s,3.25,101,a*43,b*43,16)
 }
 if(drive){
   box(housing,m.black,-186,0,0,89,99,99,7)
   for(let i=0;i<15;i++)for(let k of [-1,1]){
     box(housing,m.dark,-186,-38+i*5.4,50*k,84,2,6)
     box(housing,m.dark,-186,50*k,-38+i*5.4,84,6,2)
   }
   box(housing,m.gun,-232,0,0,8,104,104,6)
   box(housing,m.black,-242,0,0,18,99,99,5)
   box(housing,m.mid,-253,0,0,7,90,90,4)
   box(housing,m.dark,-188,0,54.1,66,31,2,1.8)
   decal(housing,-188,5,55.17,58,11,'DRIVE    /   M1')
   decal(housing,-188,-6,55.17,52,8,'ABS   ENCODER','#75e9d6')
 }else{
   shaft(housing,m.black,196,49,112)
   for(let i=0;i<20;i++){
     const x=145+i*4.6
     shaft(housing,i===0||i===19?m.brass:m.mid,x,55,2.35)
     shaft(housing,m.gun,x+.84,55.1,.55)
   }
   shaft(housing,m.dark,242,55.8,14)
   shaft(housing,m.frame,250,48,3)
   box(housing,m.dark,196,0,55.4,66,29,2,1)
   decal(housing,196,5,56.45,60,11,'BRAKE    /    B1')
   decal(housing,196,-5,56.45,55,8,'TORQUE   CELL','#ffbd77')
   for(let x of [148,222]){
     cyl(housing,m.gun,x,52,-10,8,12,20)
     cyl(housing,m.brass,x,60,-10,6,6,6)
     cable(housing,m.braid,3.6,[[x,62,-10],[x,72,-12],[x,85,-31],[x,74,-75],[x,-14,-122],[x,-78,-149],[x,-97,-220]])
   }
 }
 // Junction box and sensor leads.
 box(housing,m.mid,202*s,28,-48,43,34,31,3)
 for(let j=0;j<2;j++){
   const x=s*(192+18*j)
   cyl(housing,m.dark,x,48,-48,6,10,16)
   cyl(housing,m.polish,x,53,-48,5.6,3,6)
   cable(housing,j===0?m.braid:m.black,3,[[x,53,-48],[x,75,-55],[x,78,-90],[x+27*s,22,-109],[x+42*s,-14,-160],[x+62*s,-92,-230]])
 }
 // Slotted optical encoder and its static quadrature pickup.
 const encoder=72+q,tip=drive?27.8:31.7,bore=drive?6.08:12.59
 const hub=drive?15.8:20
 sleeve(rot,m.polish,(tip+48+q)*.5*s,hub,48+q-tip,bore)
 sleeve(rot,m.dark,(tip+3.9)*s,hub+.6,3.6,bore)
 for(let i=0;i<6;i++){
   const a=i*PI/3
   const line=box(rot,m.black,(tip+9)*s,hub*cos(a),hub*sin(a),17,1.6,.73)
   line.rotation.x=a
 }
 shaft(rot,m.black,(48+q)*s,23,4.2)
 // Bellows coupling allows the small residual alignment movement.
 for(let i=0;i<6;i++)ring(rot,m.silver,(51+q+2.17*i)*s,20.9,1.53)
 shaft(rot,m.mid,(56+q)*s,20,15)
 shaft(rot,m.gun,(65+q)*s,23.5,5.7)
 shaft(rot,m.silver,(69+q)*s,22.9,3)
 shaft(rot,m.dark,encoder*s,31,4)
 shaft(rot,m.polish,(encoder-2.1)*s,29,.34)
 shaft(rot,m.black,(encoder-2.35)*s,27,.28)
 shaft(rot,m.gun,(encoder-2.58)*s,19,.34)
 shaft(rot,m.frame,(encoder+2.3)*s,26,.9)
 for(let i=0;i<48;i++){
   const a=tau*i/48,c=cos(a),z=sin(a)
   const tooth=box(rot,i===0?m.light:i%4===0?m.polish:m.gun,encoder*s,31.1*c,31.1*z,4.1,1.5,1.8)
   tooth.rotation.x=a
   const mark=box(rot,i===0?m.light:m.silver,(encoder-2.52)*s,25*c,25*z,.21,i%4===0?4.1:2.1,.78)
   mark.rotation.x=a
 }
 const ink=drive?m.light:m.amber
 const rotorAxis=drive?m.gun:m.mid
 shaft(rot,rotorAxis,s*(encoder+108)*.5,13,108-encoder)
 for(let k=0;k<2;k++){
   shaft(rot,m.black,(encoder+5+k)*s,16.5,.47)
   shaft(rot,m.dark,s*(104+k),15,.52)
 }
 shaft(rot,m.black,(encoder+15)*s,drive?21:18,13)
 shaft(rot,ink,(encoder+10)*s,drive?21.05:18.05,1.3)
 for(let i=0;i<3;i++){
   const a=tau*i/3+.04
   const part=box(rot,i===0?ink:m.gun,(encoder+15)*s,(drive?21:18)*cos(a),(drive?21:18)*sin(a),12,.72,i===0?9:2)
   part.rotation.x=a
 }
 box(rot,ink,s*(encoder-8),23.73,0,8,.94,8)
 // A radially offset photohead straddles the wheel at the rear quadrant.
 box(housing,m.dark,encoder*s,0,-45,29,25,17,1)
 for(let a of [-1,1]){
   box(housing,m.black,(encoder+a*7)*s,0,-33,6,14,16,1)
   shaft(housing,ink,(encoder+a*4)*s,2,1,0,-30,12)
 }
 box(housing,m.mid,encoder*s,-30,-48,12,77,8,1)
 box(housing,m.gun,encoder*s,-68,-48,29,4,17)
 cable(housing,m.braid,2.2,[[encoder*s,6,-49],[encoder*s,10,-74],[(encoder+12)*s,-25,-98],[(encoder+27)*s,-59,-113],[(encoder+52)*s,-94,-228]])
 // Engraved encoder identifier on the outside face of the sled.
 decal(housing,s*117,-77,57.1,54,9,drive?'A  /  INPUT':'B / OUTPUT',drive?'#6ff7d4':'#ffad56')
 combine(housing);combine(rot)
 return {base,rot,encoder}
}

function guardAssembly(root,m){
 const posts=node(root,'Safety light receiver and ways')
 const shield=node(root,'Retracting interlocked screen')
 for(let side of [-1,1]){
   let x=291*side
   box(posts,m.mid,x,14,98,19,243,27,3)
   box(posts,m.black,x,14,114,12,238,5,2)
   box(posts,m.gun,x-side*8,14,109,3,222,7)
   for(let j=0;j<9;j++){
     box(posts,m.dark,x,104-j*23,117.1,5,6,1)
     box(posts,m.light,x,104-j*23,117.9,2,2,.8)
   }
   box(posts,m.frame,x+side*11,-79,97,32,48,33,2)
   box(posts,m.dark,x+side*18,-79,114,14,34,5)
   for(let j of [-11,11])bolt(posts,m,x+side*18,-79+j,117)
   box(shield,m.dark,side*278,7,102,7,232,7,1)
 }
 const pane=mesh(shield,new T.PlaneGeometry(553,229),new T.MeshBasicMaterial({
   color:0x77bfcd,transparent:true,opacity:.046,depthWrite:false,side:T.DoubleSide
 }),0,7,102)
 pane.userData.keep=true
 box(shield,m.mid,0,124,102,563,9,11,1.2)
 box(shield,m.gun,0,119,102,562,3,8)
 for(let i=-1;i<=1;i++){
   box(shield,m.black,i*232,128,105,85,5,11)
   for(let k=-4;k<=4;k++)box(shield,m.warn,i*232+9*k,128,110.65,4.3,5,.27).rotation.z=.45
 }
 box(shield,m.teal,0,117,102,554,.9,4)
 combine(posts);combine(shield)
 return shield
}
function console10(root,m){
 const d=node(root,'Test station readout')
 box(d,m.dark,0,-83,74,126,36,13,3)
 box(d,m.black,0,-83,81,119,30,3,2)
 for(let side of [-1,1])for(let y of [-94,-72])bolt(d,m,side*57,y,82.5,'z',1.1)
 combine(d)
 if(typeof document==='undefined')return ()=>{}
 let screen
 const tex=canvas(1024,256,c=>{screen=c})
 const face=mesh(d,new T.PlaneGeometry(106,26),new T.MeshBasicMaterial({map:tex,toneMapped:false}),0,-83,82.68)
 face.renderOrder=1
 let last=''
 return ({travelIn,travelOut,torque,guarded,complete,serial,direction,pulses})=>{
   const sample=[travelIn.toFixed(2),travelOut.toFixed(2),torque.toFixed(1)]
   const id=serial+sample.join('/')+guarded+complete+direction+pulses.input
   if(id===last)return
   last=id
   const c=screen
   c.fillStyle='#07161d';c.fillRect(0,0,1024,256)
   c.textBaseline='middle';c.textAlign='left';c.font='bold 43px monospace'
   c.fillStyle='#dbecf4';c.fillText(serial,21,39,352)
   c.textAlign='center';c.font='bold 38px monospace';c.fillStyle='#87a0ad';c.fillText(pulses.input+' / '+pulses.output+' CT',507,39,377)
   c.font='bold 43px monospace';c.fillStyle=complete?'#6ff5bc':guarded?'#80f3dc':'#f4b15d'
   c.textAlign='right';c.fillText(complete?'PASS':direction===1?'FWD':direction===-1?'REV':guarded?'LOCKED':'IDLE',1002,39)
   c.fillStyle='#334756';c.fillRect(21,73,981,3)
   for(let i=0;i<3;i++){
      const x=i*330+20
      c.textAlign='left';c.font='37px monospace';c.fillStyle='#a9bac7';c.fillText(['IN / REV','OUT / REV','LOAD Nm'][i],x,122)
      c.font='bold 89px monospace';c.fillStyle=['#5ff4d4','#ffd194','#e7ebef'][i];c.fillText(sample[i],x,199)
   }
   tex.needsUpdate=true
 }
}
// Trapezoidal angular velocity with cosine ramps at either end.
// Its integral equals one. Both rotations end on their original index.
function rotationArc(u){
 const r=.172
 if(u<=0)return 0
 if(u>=1)return 1
 const ramp=x=>.5*(x-r/PI*sin(PI*x/r))/(1-r)
 return u<r?ramp(u):u>1-r?1-ramp(1-u):(u-r/2)/(1-r)
}
export function benchState(p){
 p=T.MathUtils.clamp(p,0,1)
 const clamp=sm(p,.009,.098)-sm(p,.954,.999)
 const dock=sm(p,.102,.193)-sm(p,.909,.954)
 const guard=sm(p,.176,.237)-sm(p,.891,.946)
 const f=rotationArc((p-.25)/.31),r=rotationArc((p-.61)/.25)
 const output=f-r,input=output*5
 const direction=p<.25||p>=.86?0:p<.56?1:p<.61?0:-1
 const torque=8*(sm(p,.302,.388)-sm(p,.47,.535)+sm(p,.649,.711)-sm(p,.774,.839))
 // Each physical codewheel above has 48 slots. Count rising edges in
 // each direction, rather than cancelling the result on the return run.
 const count=(turns,n)=>Math.floor(turns*n*48+1e-8)
 const forward={input:count(f,5),output:count(f,1)},reverse={input:count(r,5),output:count(r,1)}
 const pulses={input:forward.input+reverse.input,output:forward.output+reverse.output}
 const valid=c=>c.output===48&&c.input===5*c.output
 const complete=p>=.89&&valid(forward)&&valid(reverse)
 const stage=p<.1?'Clamp housing':p<.18?'Engage couplings':p<.24?'Lock guard':
 p<.25?'Zero encoders':p<.302?'Forward sweep':p<.388?'Apply brake':p<.47?'Hold load':
 p<.535?'Ease brake':p<.56?'Coast to index':p<.61?'Verify ratio':p<.649?'Reverse drive':
 p<.711?'Load in reverse':p<.774?'Hold load':p<.839?'Ease brake':p<.86?'Return to index':
 p<.89?'Compare counts':p<.91?'Unlock guard':p<.954?'Disconnect':p<.999?'Release clamp':'Bench clear'
 return {stage,input,output,torque,complete,pulses,forward,reverse,travelIn:5*(f+r),travelOut:f+r,direction,clamp,dock,guard,
         guarded:guard===1,phase:p<.25?'setup':p<.56?'forward':p<.61?'dwell':p<.86?'reverse':p<.89?'check':'release'}
}
export function createBench10(root){
 const m={
   silver:M(0xaab8c3,.89,.26), frame:M(0x627787,.78,.38),mid:M(0x324351,.66,.42),
   gun:M(0x435363,.86,.31),polish:M(0xc2d2da,.94,.19),dark:M(0x18232e,.48,.37),
   shade:M(0x152431,.27,.64),black:M(0x080d11,.32,.5),blind:M(0x020507,.06,.61),
   braid:M(0x253437,.28,.51),brass:M(0xc99658,.78,.28),teal:M(0x08ccb4,.48,.3),
   light:B(0x16ffce),amber:B(0xffac4c),warn:M(0xf2ae43,.41,.37),lamp:B(0xc3e9ff)
 }
 m.lamp.color.multiplyScalar(2.8);m.light.color.multiplyScalar(1.75);m.amber.color.multiplyScalar(1.35)
 makeBase(root,m)
 const gate=guardAssembly(root,m),ram=createFixture(root,m)
 const drive=carriage(root,m,-1),brake=carriage(root,m,1)
 const display=console10(root,m)
 const device=createReducer(root)
 device.root.rotation.z=-PI/2
 // Occluded components need not be rasterized through the fixed case.
 const hidden=device.root.children.filter(part=>/fixed annulus|Orbit|Three 27T|Selective shim|Alignment dowels/.test(part.name))
 let key=0
 function update({p=0,serial='RX-001',shim=.15,gap=.19}={}){
    key=T.MathUtils.clamp(p,0,1)
    const r=benchState(key)
    gate.position.y=-237*(1-r.guard)
    ram.position.y=22*(1-r.clamp)
    drive.base.position.x=-41*(1-r.dock)
    brake.base.position.x=41*(1-r.dock)
    drive.rot.rotation.x=r.input*tau
    brake.rot.rotation.x=r.output*tau
    device.update({angle:r.input*tau,shim,gap})
    for(const part of hidden)part.visible=false
    display({...r,serial})
    return r
 }
 function view(){
    const p=key
    // Move from the loading view to the input wheel, around to the brake
    // and back to the full rig. The camera always stays in front of the guard.
    const a=sm(p,0,.32),b=sm(p,.29,.67),c=sm(p,.76,1)
    const yaw=.46-.82*a+.86*b-.22*c
    const elevation=.29-.17*a+.19*b+.03*c
    const distance=708-301*a+15*b+274*c
    const target=V(-23*a+54*b-30*c,-6-14*a-2*b+7*c,6)
    const eye=V(sin(yaw)*cos(elevation),sin(elevation),cos(yaw)*cos(elevation)).multiplyScalar(distance).add(target)
    return {eye,target}
 }
 update()
 return {root,update,view}
}
