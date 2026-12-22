import * as T from 'three';
import {dress,surface} from '../engine/surfaces.js';
// Small things for the measuring scene. One unit is ten centimetres.
const clamp=T.MathUtils.clamp;
// Five number wheels in a steel case, like the counter on an old machine. It faces +z.
//   const c=makeCounter();c.set(41.98);c.update(dt)      c.value is what it shows now
export function makeCounter(){
 const g=new T.Group(),R=.088,W=.062,gap=.0665,c=document.createElement('canvas');c.width=128;c.height=1280;const x=c.getContext('2d');
 const face=(bg,fg)=>{x.fillStyle=bg;x.fillRect(0,0,128,1280);x.fillStyle=fg;x.font='700 104px Manrope,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<10;i++)x.fillText(i,64,1280-(i*128+64)+6);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t};
 const cv=(bg,fg)=>{const t=face(bg,fg),im=document.createElement('canvas');im.width=128;im.height=1280;im.getContext('2d').drawImage(c,0,0);t.image=im;t.needsUpdate=true;return t};
 const white=new T.MeshStandardMaterial({map:cv('#e9e5d8','#15171a'),roughness:.45}),black=new T.MeshStandardMaterial({map:cv('#17191c','#efeadd'),roughness:.4});dress(white,{wear:.2,tint:.08,scale:6});dress(black,{wear:.2,tint:.08,scale:6});
 // Each wheel is a drum with its numbers wrapped round it.
 const drum=(()=>{const n=60,p=[],u=[],ix=[],e=.004;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;for(const [w,r] of [[-W/2,R-e],[-W/2+e,R],[W/2-e,R],[W/2,R-e]]){p.push(w,Math.sin(a)*r,Math.cos(a)*r);u.push((w+W/2)/W,i/n+.05)}}for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=i*4+j,b=a+4;ix.push(a,a+1,b,b,a+1,b+1)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('uv',new T.Float32BufferAttribute(u,2));q.setIndex(ix);q.computeVertexNormals();return q})();
 const wheels=[0,1,2,3,4].map(i=>{const o=new T.Mesh(drum,i>1?black:white);o.position.set((i-2)*gap+(i>1?.012:-.012),0,-.062);o.receiveShadow=o.castShadow=true;g.add(o);return o});
 // The case: a plate with a window, bent back at the edges.
 const w=.225,h=.085,shape=new T.Shape(),rr=(s,x0,y0,x1,y1,r)=>{s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.absarc(x1-r,y0+r,r,-Math.PI/2,0);s.lineTo(x1,y1-r);s.absarc(x1-r,y1-r,r,0,Math.PI/2);s.lineTo(x0+r,y1);s.absarc(x0+r,y1-r,r,Math.PI/2,Math.PI);s.lineTo(x0,y0+r);s.absarc(x0+r,y0+r,r,Math.PI,Math.PI*1.5)};rr(shape,-w,-h,w,h,.018);
 const hole=new T.Path();rr(hole,-.176,-.036,.176,.036,.006);shape.holes.push(hole);const plate=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:3,curveSegments:8}),surface('oxide'));plate.position.z=.006;g.add(plate);
 const body=new T.Shape();rr(body,-w+.006,-h+.006,w-.006,h-.006,.014);const hol=new T.Path();rr(hol,-w+.014,-h+.014,w-.014,h-.014,.01);body.holes.push(hol);const shell=new T.Mesh(new T.ExtrudeGeometry(body,{depth:.15,bevelEnabled:false,curveSegments:6}),surface('oxide'));shell.position.z=-.144;g.add(shell);
 const back=new T.Mesh(new T.BoxGeometry(w*2-.02,h*2-.02,.004),surface('dark'));back.position.z=-.14;g.add(back);for(const o of [plate,shell,back])o.castShadow=o.receiveShadow=true;
 const dot=new T.Mesh(new T.CylinderGeometry(.0055,.0055,.004,20).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0xd6452b,roughness:.4}));dot.position.set(-gap/2,-.029,.0275);g.add(dot);
 for(const sx of [-1,1])for(const sy of [-1,1]){const o=new T.Mesh(new T.CylinderGeometry(.008,.009,.005,20).rotateX(Math.PI/2),surface('steel'));o.position.set(sx*(w-.02),sy*(h-.02),.0225);g.add(o)}
 const text=document.createElement('canvas');text.width=256;text.height=64;const y=text.getContext('2d');y.fillStyle='#fff';y.font='600 46px Manrope,Arial,sans-serif';y.textAlign='center';y.textBaseline='middle';y.fillText('mm',128,34);const mt=new T.CanvasTexture(text);const unit=new T.Mesh(new T.PlaneGeometry(.12,.03),new T.MeshStandardMaterial({color:0xe8e4d8,roughness:.6,alphaMap:mt,transparent:true}));unit.position.set(0,-.058,.0215);g.add(unit);
 let want=0,now=0,ticked=0;const show=v=>{const n=Math.round(v*1e6)/1000;for(let k=0;k<5;k++){const p=10**(4-k),q=n/p,low=k===4?q:Math.floor(q+1e-9)+clamp(((q%1)*p-(p-1)),0,1);wheels[k].rotation.x=low*Math.PI/5}};show(0);
 return Object.assign(g,{set(v,at){want=v;if(at){now=v;show(v)}},get value(){return now},get busy(){return Math.abs(want-now)>.0004},get want(){return want},
  update(dt){const d=want-now;if(!d)return false;const s=Math.max(.006,Math.abs(d)*4.2)*dt;now=Math.abs(d)<=s?want:now+Math.sign(d)*s;show(now);const t=Math.round(now*1000);if(t!==ticked){ticked=t;return true}return false}})
}
// A steel tag that stands on its bent foot until it is knocked over. It faces +z.
export function makeTag(words){
 const g=new T.Group(),W=.3,H=.115,s=new T.Shape(),r=.012;s.moveTo(-W/2,0);s.lineTo(W/2,0);s.lineTo(W/2,H-r);s.absarc(W/2-r,H-r,r,0,Math.PI/2);s.lineTo(-W/2+r,H);s.absarc(-W/2+r,H-r,r,Math.PI/2,Math.PI);s.lineTo(-W/2,0);
 const h=new T.Path();h.absarc(-W/2+.022,H-.022,.008,0,Math.PI*2,true);s.holes.push(h);const plate=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.005,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2,curveSegments:14}),surface('alu'));plate.position.z=-.0025;
 const foot=new T.Mesh(new T.BoxGeometry(W,.006,.07),surface('alu'));foot.position.set(0,.003,-.034);
 const c=document.createElement('canvas');c.width=768;c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.font='700 92px Manrope,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';const two=words.split(' ');x.fillText(two[0],384,84);x.fillText(two.slice(1).join(' '),384,184);
 const map=new T.CanvasTexture(c);map.anisotropy=8;const ink=new T.Mesh(new T.PlaneGeometry(W*.96,W*.96/3),new T.MeshStandardMaterial({color:0x0a0b0c,roughness:.8,alphaMap:map,transparent:true,polygonOffset:true,polygonOffsetFactor:-1}));ink.position.set(.008,H*.5,.0042);
 const lean=new T.Group();lean.add(plate,foot,ink);lean.rotation.x=-.12;g.add(lean);for(const o of [plate,foot])o.castShadow=o.receiveShadow=true;ink.receiveShadow=true;
 let v=0,down=false,hits=0;
 // Falling is a turn about the front edge, quicker as it goes, with two small bounces.
 return Object.assign(g,{get down(){return down},fall(){if(!down){down=true;v=.6}},stand(){down=false;v=0;hits=0;lean.rotation.x=-.12},
  update(dt){if(!down||hits>2)return 0;v+=dt*26*Math.sin(Math.min(1.4,.25+lean.rotation.x+.12));lean.rotation.x+=v*dt;if(lean.rotation.x>1.55){lean.rotation.x=1.55;const k=v;v*=-.22;hits++;return Math.min(1,k/9)}return 0}})
}
