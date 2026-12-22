import * as T from 'three';
import {box,combine,plate} from '../../../src/parts.js';
import {pad,words,bulb,own,mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
// The first test, in somebody else's shop: two rented mills in plain graphite, two people to
// load them, and one desk of ours with the plan on it. Fifty places are marked on the floor,
// one for each order. A column is a promised day, and a late order misses its place.
export const shop=new T.Vector3(62,0,0),perDay=5;
const mills=[-3.5,3.5];
export function buildTest(orders,late){
 const root=new T.Group(),days=orders/perDay,at=(x,z)=>new T.Vector3(shop.x+x,0,z),place=n=>late.includes(n)?at(8.5,.5+late.indexOf(n)*1.2):at((Math.floor(n/perDay)-(days-1)/2)*1.28,.5+n%perDay*1.2),from=n=>at(mills[n%2],-2.3).setY(.9);root.position.copy(shop);
 const slab=new T.Mesh(new T.PlaneGeometry(20,15.4).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x3b4b55,roughness:.7,metalness:.05,transparent:true,opacity:.42,depthWrite:false}));slab.position.set(.8,.006,.3);slab.renderOrder=-1;slab.userData.shadow=false;const rim=pad(20,15.4,{r:.1,line:.06,fill:0});rim.position.set(.8,.002,.3);rim.set(0xffffff,.2);root.add(slab,rim);
 const theirs=mills.map(x=>{const m=machine('cnc',x,-4.6),p=machine('person',x-.5,-1.35,Math.PI*.93);own(m.root,false);own(p.root,false);root.add(m.root,p.root);return m});
 // Our part in it: the plan, and the day each order was promised.
 const desk=new T.Group(),white=new T.MeshStandardMaterial({color:0xe2e9ec,roughness:.38,metalness:.2}),dark=new T.MeshStandardMaterial({color:0x101a20,roughness:.42,metalness:.42}),lit=bulb(mint,1.4);box(desk,white,0,.5,0,1.1,1,.5,.04);box(desk,white,0,1.5,-.06,1.7,1.1,.14,.04);box(desk,dark,0,1.5,.02,1.56,.96,.02);for(let i=0;i<4;i++)box(desk,lit,-.62+[.42,.3,.5,.22][i],1.82-i*.2,.04,[.84,.6,1,.44][i],.07,.01);combine(desk);plate(desk,'FORGE',0,.72,.262,.7,.16,'#e2e9ec','#0f8f7b');desk.position.set(0,0,-3);root.add(desk);
 // The marked places. Mint once the order stands there on its day, amber if it never came.
 const n=orders,I=(w,h,m)=>{const o=new T.InstancedMesh(new T.BoxGeometry(w,h,w).translate(0,h/2,0),m,n);o.userData.shadow=false;o.frustumCulled=false;root.add(o);return o},line=I(1.14,.02,new T.MeshBasicMaterial()),inside=I(1.02,.026,new T.MeshStandardMaterial({color:0x1b272e,roughness:.7})),M=new T.Matrix4(),tone={wait:new T.Color(0x4b5d67),good:new T.Color(mint),bad:new T.Color(amber).multiplyScalar(1.3)};
 for(let i=0;i<n;i++){M.makeTranslation((Math.floor(i/perDay)-(days-1)/2)*1.28,.008,.5+i%perDay*1.2);line.setMatrixAt(i,M);inside.setMatrixAt(i,M);line.setColorAt(i,tone.wait)}
 const label=(t,x)=>{const w=words(t,{h:.72,color:'#dfeaee'});w.position.set(x,.03,6.75);root.add(w)};label('DAY 1',-5.76);label('PROMISED DAY',0);label('DAY '+days,5.76);label('LATE',8.5);
 return {root,place,from,mill:new T.Vector3(shop.x+mills[0],3.4,-4.2),desk:new T.Vector3(shop.x,2.05,-3),
  update(t,landed){theirs.forEach((m,i)=>m.update(t+i*3.1,{phase:(t*.09+i*.5)%1,mode:'running',product:1}));for(let i=0;i<n;i++)line.setColorAt(i,!landed[i]?tone.wait:late.includes(i)?tone.bad:tone.good);line.instanceColor.needsUpdate=true}}
}
