import * as T from 'three';
import {dress} from '../engine/surfaces.js';
import {ticks as count} from '../sim/facts.js';
// Two engraved scales that travel through the journey. One unit is ten centimetres,
// the same as inside.js, and both lie flat with their middle at the origin.
//
// makeTicks({spent}): 25 white marks round a 42 mm seat, one for each 0.001 mm the
// seat may be out. They go dark, clockwise from the back, as they are spent.
//   const ring=makeTicks({spent:4});ring.position.y=.281;scene.add(ring);
//   ring.set(7)          spend up to seven, one after another
//   ring.draw(25,true)   how many have been engraved so far (true: at once)
//   ring.glow=0..1       lit from below, for the moment it is made
//   ring.update(dt)      every frame
// The marks lie on the rim's two flats and leave the groove between them alone.
const tau=Math.PI*2;
export function makeTicks({spent=0,drawn=count,inner=.2165,outer=.2645,groove=[.2325,.2475],lift=.0004,size=.0052}={}){
 const uni={spent:{value:spent},drawn:{value:drawn},lit:{value:0}},m=new T.MeshStandardMaterial({color:0xf3f1ea,roughness:.55,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const f=n=>n.toFixed(5);
 dress(m,{flatOwn:true,wear:.2,scale:8,key:'ticks'+[inner,outer,groove,size].join(),uniforms:uni,fragmentHead:'uniform float spent,drawn,lit;',fragment:`
  {float r=length(vOwn.xz),a=atan(-vOwn.z,vOwn.x),u=fract((1.5707963-a)/6.2831853)*${f(count)},n=floor(u),tall=step(abs(mod(n,5.)),.1),px=fwidth(vOwn.x)+fwidth(vOwn.z);
   float side=(fract(u)-.5)/${f(count)}*6.2831853*r,half_=${f(size/2)}*(1.+.35*tall),in0=mix(${f(groove?groove[1]:(inner+outer)/2)},${f(inner)},tall);
   float d=max(abs(side)-half_,max(in0-r,r-${f(outer)}));${groove?`d=max(d,min(r-${f(groove[0])},${f(groove[1])}-r));`:''}
   float ink=1.-smoothstep(-px*.5,px*.5,d);if(n+1.>drawn+.999)ink*=clamp(drawn-n,0.,1.);
   // The far lip of each cut catches light, the near one is in shade.
   float gone=smoothstep(0.,1.,spent-n),lip=smoothstep(-px*1.6-.0004,-px*.2,d);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*lip*step(0.,-side)),vec3(.012,.013,.014),gone);roughnessFactor=mix(.55,.22,gone);
   diffuseColor.a=ink*mix(1.,.93,gone);totalEmissiveRadiance+=vec3(1.,.66,.36)*lit*(1.-gone)*1.6*(1.-smoothstep(0.,1.,abs(n+.5-drawn)*.25)*.75);}`});
 const mesh=new T.Mesh(new T.RingGeometry(inner-.001,outer+.001,200,1).rotateX(-Math.PI/2),m);mesh.receiveShadow=true;mesh.renderOrder=2;mesh.position.y=lift;
 const g=new T.Group();g.add(mesh);let want=spent,cut=drawn;
 return Object.assign(g,{mesh,uniforms:uni,count,
  set(n,now){want=Math.min(count,Math.max(0,n));if(now)uni.spent.value=want},draw(n,now){cut=n;if(now)uni.drawn.value=n},
  get spent(){return want},get glow(){return uni.lit.value},set glow(v){uni.lit.value=v},
  update(dt){const go=(u,to,speed)=>{const d=to-u.value;u.value=Math.abs(d)<dt*speed?to:u.value+Math.sign(d)*dt*speed};go(uni.spent,want,9);go(uni.drawn,cut,16)}})
}

// makeDial(): a steel ring like the thimble of a micrometer, engraved with seat sizes.
// One turn is 0.1 mm. `inner` and `outer` are radii; the scale is on the sloping top.
//   dial.show(42.012,angle)  turns that size to `angle` (0 faces +x, radians, seen from above)
export const dialFrom=41.96,dialSpan=.1;
export function makeDial({inner=.272,outer=.326,height=.082,slope=.034,brim=.012,good=[42,42.025]}={}){
 const W=4096,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),X=v=>((v-dialFrom)/dialSpan*W+W)%W;
 g.fillStyle='#b9bcbe';g.fillRect(0,0,W,H);
 // The band that is allowed, once it is known: a strip of darker metal under the marks.
 g.fillStyle=g.strokeStyle='#101214';g.textAlign='center';g.textBaseline='alphabetic';g.font='700 62px Manrope,Arial,sans-serif';
 for(let i=0;i<100;i++){const v=dialFrom+i/1000,x=X(v)+.001,ten=i%10===0,five=i%5===0;for(const o of [-W,0,W]){g.fillRect(x+o-(ten?3.5:2),H-(ten?56:five?44:30),ten?7:4,60)}
  if(ten)for(const o of [-W,0,W])g.fillText(v.toFixed(2),x+o,56)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8;
 // Profile from the inner top edge, down the slope, over the knurl, to the foot.
 const n=192,top=height,mid=height-slope,lathe=(pts,uv)=>{const p=[],t=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*tau;pts.forEach(([r,y],j)=>{p.push(Math.cos(a)*r,y,-Math.sin(a)*r);t.push(i/n,j/(pts.length-1))})}
   for(let i=0;i<n;i++)for(let j=0;j<pts.length-1;j++){const a=i*pts.length+j,b=a+pts.length;ix.push(a,b,a+1,b,b+1,a+1)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('uv',new T.Float32BufferAttribute(t,2));q.setIndex(ix);q.computeVertexNormals();
   // Close the seam in the shading.
   const N=q.attributes.normal,m=pts.length;for(let j=0;j<m;j++){const a=j,b=n*m+j,v=new T.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,...v);N.setXYZ(b,...v)}return q};
 const scaleM=new T.MeshStandardMaterial({map,metalness:.85,roughness:.34}),steel=new T.MeshStandardMaterial({color:0xb4b7ba,metalness:1,roughness:.26}),grip=new T.MeshStandardMaterial({color:0x9a9da0,metalness:1,roughness:.3});
 dress(scaleM,{wear:.25,tint:.06,scale:5,flatOwn:true,key:'dialscale'});dress(steel,{wear:.3,tint:.06,brush:.3,scale:6});
 dress(grip,{wear:.3,tint:.1,scale:6,flatOwn:true,key:'knurl',fragment:`{float a=atan(-vOwn.z,vOwn.x)*${(outer/.0075).toFixed(3)},y=vOwn.y/.0085;float rr=roughnessFactor;normal=ripple(normal,a+y,.0011,rr,faceDirection);normal=ripple(normal,a-y,.0011,rr,faceDirection);roughnessFactor=rr;}`});
 const ring=new T.Group(),add=(pts,m)=>{const o=new T.Mesh(lathe(pts),m);o.castShadow=o.receiveShadow=true;ring.add(o);return o},r1=inner+brim;
 add([[inner,0],[inner,top-.0025],[inner+.0025,top],[r1-.0008,top],[r1,top-.0008]],steel);const plate=add([[outer,mid],[r1,top-.0008]],scaleM);
 add([[outer+.0004,.012],[outer+.0012,.0135],[outer+.0012,mid-.0065],[outer,mid-.005]],grip);add([[inner,0],[outer-.003,0],[outer-.001,.002],[outer-.001,.011],[outer+.0004,.012]],steel);add([[outer,mid-.005],[outer,mid]],steel);
 const out=new T.Group();out.add(ring);
 return Object.assign(out,{ring,plate,map,show(v,at=-Math.PI/2){ring.rotation.y=at-((v-dialFrom)/dialSpan)*tau},
  // How far a drag from one angle to another turns the size.
  turn:(a,b)=>{let d=b-a;while(d>Math.PI)d-=tau;while(d<-Math.PI)d+=tau;return -d/tau*dialSpan}})
}
