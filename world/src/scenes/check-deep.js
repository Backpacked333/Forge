import * as T from 'three';
import {dress} from '../engine/surfaces.js';
import {hair as thick} from '../sim/measure.js';
// The edge of the seat, from 42 mm down to a thousandth, as one mesh. The points
// crowd together towards one spot on the edge, so nothing is ever swapped or faded in:
// it was always there, only too small to see. One unit is ten centimetres, so 0.01 mm
// is 0.0001. `u` runs round the seat, `s` up the chamfer from the edge, down is minus.
//   const deep=makeDeep({small});scene.add(deep.group)     sits at the edge, far side
//   deep.cut=mm        how far the wall has been moved outwards, on the radius
//   deep.front=u       metal to the right of this has been cut (-9 all, 9 none)
//   deep.want=mm       where the lamp's line lies; deep.lit, deep.rule  0..1
//   deep.light(r,k)    shadow light for a view r units wide, at strength k
export const R0=.2099,edge=new T.Vector3(0,.2729,-R0),mm=.01,root=Math.SQRT2;
const slopeEnd=.01004,out=.2325,H=Math.SQRT1_2;
// Where a point of the seat is, measured from the spot on the edge.
export function at(u,s,lift=0){
 const t=u/R0;let r,y,nr,ny;
 if(s<=0){r=0;y=s;nr=-1;ny=0}else if(s<slopeEnd){r=s*H;y=s*H;nr=-H;ny=H}else{r=slopeEnd*H+(s-slopeEnd);y=slopeEnd*H;nr=0;ny=1}
 r+=nr*lift;y+=ny*lift;const sin=Math.sin(t),half=Math.sin(t/2);return [(R0+r)*sin,y,-r*Math.cos(t)+2*R0*half*half]
}
const spread=(end,first,grow,most=9)=>{const v=[0];let d=first;while(v.at(-1)<end){v.push(Math.min(end,v.at(-1)+d));d=Math.min(most,d*grow)}return v};
// The height of the cut face at a spot, at every size from half a millimetre down to a ten thousandth. A cutter leaves
// straight lines, side by side, each its own depth, that run a long way and fade. Curved or wandering ones read as wood.
const scars=`float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
 float groove(float i,float x){float d=h1(i);return d*d*(.35+.9*textureLod(grime,vec2(x,h1(i+.5)),0.).r);}
 float comb(vec2 o,float size,float px){float y=o.y/size,i=floor(y),f=y-i;return size*mix(groove(i,o.x/size*.0011),groove(i+1.,o.x/size*.0011),f*f*(3.-2.*f))*smoothstep(1.2,4.,size/px);}
 float scars(vec2 o,vec2 off,float px){vec2 z=o+off;return .5*comb(z,.0041,px)+.7*comb(z,.0013,px)+comb(z,.00041,px)+.8*comb(z,.00013,px)+comb(z,.000043,px)+.8*comb(z,.000014,px)+.8*comb(z,.0000045,px);}
 // Specks of harder metal, two or three thousandths across, that every aluminium of this kind has in it.
 float speck(vec2 p,float size,float px){vec2 c=floor(p/size),f=p/size-c;float k=h1(c.x*7.13+c.y*157.31),r=.05+.13*h1(k*91.);vec2 m=.3+.4*vec2(h1(k*17.),h1(k*53.));vec2 d=(f-m)*vec2(.55,1.);float jag=(textureLod(grime,p/size*.11,2.).r+textureLod(grime,p/size*.31,1.).r-1.)*.16;return step(.8,k)*(1.-smoothstep(r-px/size,r+px/size*1.2,length(d)+jag))*smoothstep(3.,9.,size/px);}`;
export function makeDeep({small=false}={}){
 const group=new T.Group();group.position.copy(edge);
 const uni={cut:{value:0},front:{value:9},want:{value:.0001625},lit:{value:0},rule:{value:0},warm:{value:new T.Color(1,.235,.018)},box:{value:0}};
 // The metal ----------------------------------------------------------------
 const grow=small?1.11:1.065,half=spread(Math.PI*R0,.000009,grow,.011),us=[...half.slice(1).reverse().map(v=>-v),...half],down=spread(.1129,.00001,grow),chamfer=[.0000035,...spread(slopeEnd,.000011,grow).slice(1)],land=[slopeEnd+.00005,slopeEnd+.004,slopeEnd+out-R0-slopeEnd*H],ss=[...down.reverse().map(v=>-v),...chamfer,...land];
 const pos=[],own=[],ix=[],m=ss.length;for(const u of us)for(const s of ss){pos.push(...at(u,s));own.push(u,s)}
 for(let i=0;i<us.length-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;ix.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===1?1:0),3));g.setAttribute('own',new T.Float32BufferAttribute(own,2));g.setIndex(ix);
 const metal=new T.MeshStandardMaterial({color:0xcdd0d3,metalness:1,roughness:.27});
 dress(metal,{wear:.12,tint:.03,scale:.8,key:'deep',uniforms:uni,flatOwn:true,
  vertexHead:'uniform sampler2D grime;attribute vec2 own;uniform float cut,front;varying vec4 vEdge;varying float vDone;',
  vertex:`vec3 transformed=position;{float t=own.x/${R0},done=smoothstep(front-.000018,front+.000018,own.x),c=cut*done;vec3 outw=vec3(sin(t),0.,-cos(t));float s=own.y,from;
    if(s<=0.){transformed+=outw*c;from=s-c;}else{float s1=max(s,c*1.41421);transformed+=(s1-s)*.70711*(outw+vec3(0.,1.,0.));from=s1-c*1.41421;s=s1;}
    // The edge is torn a little, a thousandth of a millimetre or so.
    float n=textureLod(grime,vec2(own.x*2100.,.31+c*900.),0.).r+.5*textureLod(grime,vec2(own.x*9100.,.77),0.).g-.75;transformed+=(vec3(0.,1.,0.)-outw)*n*.000011*exp(-from*from*9e8);
    vEdge=vec4(own.x,s,from,t);vDone=done;}`,
  fragmentHead:'varying vec4 vEdge;varying float vDone;uniform float want,lit,rule,box;uniform vec3 warm;'+scars,
  fragment:`{float u=vEdge.x,s=vEdge.y,from=vEdge.z,px=fwidth(from)+1e-9,w=.000022+px;vec3 inw=vec3(-sin(vEdge.w),0.,cos(vEdge.w)),up=vec3(0.,1.,0.);
    float a=smoothstep(-w,w*.6,from),b=smoothstep(-w,w,s-${slopeEnd});vec3 n=normalize(mix(mix(inw,(inw+up)*.70711,a),up,b));
    normal=normalize((viewMatrix*vec4(n,0.)).xyz);
    if(vDone>.03&&vDone<.97)normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    float rr=roughnessFactor*mix(.82,1.25,smoothstep(.00002,.0003,px)),q=s>0.?s:from,soft=mix(.45,1.,a);
    // One ridge for every tooth, 0.08 mm apart. One tooth stands out a little more than the rest.
    float jump=vDone*.37;normal=ripple(normal,u/.0008+jump,.000013,rr,faceDirection);normal=ripple(normal,u/.0024+.2+jump,.000011,rr,faceDirection);
    // Scratches run the way the cutter moved, at every size there is.
    vec2 off=vDone*vec2(.00031,.0007),e=max(vec2(fwidth(u),px)*1.1,vec2(2e-8));
    float su=(scars(vec2(u+e.x,q),off,px)-scars(vec2(u-e.x,q),off,px))/(2.*e.x),ss=(scars(vec2(u,q+e.y),off,px)-scars(vec2(u,q-e.y),off,px))/(2.*e.y);
    vec3 along=vec3(cos(vEdge.w),0.,sin(vEdge.w)),climb=normalize(mix(mix(up,up-inw,a),-inw,b));normal=normalize(normal-(viewMatrix*vec4(along*su+climb*ss,0.)).xyz*soft*.16);
    float tone=texture2D(grime,vec2(u,q)/.0223).g*.5+texture2D(grime,vec2(q,u)/.0043).r*.5,bit=speck(vec2(u,q)+off,.00006,px)+.8*speck(vec2(u,q)*1.7+off+.031,.00023,px);rr=clamp(rr+.16*(tone-.45),.1,1.);diffuseColor.rgb*=(.86+.22*tone)*(1.-.55*min(1.,bit));rr=min(1.,rr+.25*bit);
    // The metal that should not be there, in the light of the lamp.
    float top=want*1.41421,on=(1.-smoothstep(top-px*.7,top+px*.7,s))*step(0.,s)*step(0.,from)*min(1.,top/(px*2.)),face=(1.-a)*exp(from/.00045)*.4*(1.-vDone);
    // What a clean face shows is the room. Two soft windows stand where the slope and the wall look, so every ridge and scratch
    // tips its bit of metal in or out of the bright patch. That is what makes it read as metal and not as grey paint.
    vec3 R=normalize((vec4(reflect(-normalize(vViewPosition),normal),0.)*viewMatrix).xyz);float up1=R.y*.70711-R.z*.70711,gl=
     (1.-.35*smoothstep(-.1,.2,up1))*.95*smoothstep(-.55,-.12,R.x)*(1.-smoothstep(-.02,.36,R.x))*smoothstep(-.16,.1,up1)*(1.-smoothstep(.2,.42,up1))*step(0.,R.y)
     +.5*smoothstep(.34,.4,up1)*(1.-smoothstep(.46,.56,up1))*step(0.,R.y)+.1+.24*smoothstep(-.9,-.62,R.y)*(1.-smoothstep(-.6,-.3,R.y))*smoothstep(-.7,0.,R.x)*(1.-smoothstep(.1,.7,R.x));
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.86,.94,1.)*gl*box*(1.-.96*lit*on);
    float grit=.1+.95*gl;totalEmissiveRadiance+=warm*lit*(on*1.15+face*.3)*(.35+.65*grit);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.,.36,.08),lit*on*.95);
    float line=abs(s-top);totalEmissiveRadiance+=vec3(.12,1.,.78)*lit*(1.-smoothstep(.0000035,.0000035+px,line))*1.5*step(from,1.)*step(-px,from);
    // Twenty five marks for the size that is allowed, at their true size: half a thousandth each on this side.
    if(rule>.001&&s>0.){float o=s*.70711,k=(o-.0001)/.000005,i=floor(k+.5),five=step(abs(mod(i,5.)),.1),e=abs(k-i)*.000005*1.41421,l=-.00066,r=mix(-.00057,-.00050,five);
     float ink=(1.-smoothstep(.0000011,.0000011+px,e))*step(-.5,i)*step(i,25.5)*step(l,u)*step(u,r);
     ink=max(ink,.55*(1.-smoothstep(.0000008,.0000008+px,min(abs(o-.0001),abs(o-.000225))*1.41421))*step(l,u)*step(u,.0011));
     ink*=rule*step(0.,from);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),ink);metalnessFactor*=1.-ink;rr=mix(rr,.6,ink);totalEmissiveRadiance*=1.-ink;}
    roughnessFactor=rr;
    // Slivers this thin can lose their numbers on the way to the pixel. One lost pixel would spread, so catch it here.
    if(!(dot(vViewPosition,vViewPosition)<1e6))discard;float sum=dot(normal,normal)+rr+dot(diffuseColor.rgb+totalEmissiveRadiance,vec3(1.));if(!(sum<200.)||!(dot(normal,normal)>.5)){normal=vec3(0.,0.,1.);roughnessFactor=.5;diffuseColor.rgb=vec3(.5);totalEmissiveRadiance=vec3(0.);metalnessFactor=1.;}}`});
 const mesh=new T.Mesh(g,metal);mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
 // Marks etched beside the edge, each ruler ten times smaller than the last. --------
 const etched=(u0,u1,s0,s1,W,Ht,draw,light)=>{const c=document.createElement('canvas');c.width=W;c.height=Ht;const x=c.getContext('2d');x.fillStyle=x.strokeStyle='#fff';draw(x,W,Ht);const map=new T.CanvasTexture(c);map.anisotropy=8;
  const N=24,p=[],uv=[],id=[],lift=(s1-s0)*.004;for(let i=0;i<=N;i++)for(let j=0;j<=6;j++){p.push(...at(u0+(u1-u0)*i/N,s0+(s1-s0)*j/6,lift));uv.push(i/N,j/6)}for(let i=0;i<N;i++)for(let j=0;j<6;j++){const a=i*7+j,b=a+7;id.push(a,b,a+1,b,b+1,a+1)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(id);q.computeVertexNormals();
  const o=new T.Mesh(q,new T.MeshStandardMaterial({color:light?0xf4efe2:0x0b0c0e,roughness:.7,metalness:0,alphaMap:map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));o.receiveShadow=true;o.renderOrder=3;o.frustumCulled=false;group.add(o);return o};
 const ruler=name=>(x,W,Ht)=>{for(let i=0;i<=10;i++){const five=i%5===0,t=five?.42:.26;x.fillRect(20+i*(W-40)/10-(five?4:2.5),Ht*(1-t),five?8:5,Ht*t)}x.font=`600 ${Ht*.4}px Manrope,Arial,sans-serif`;x.textBaseline='top';x.fillText(name,12,Ht*.06)};
 const marks=[etched(-.0705,.0295,.0036,.0086,1024,110,ruler('1 mm')),etched(-.00885,.00115,.00115,.00195,1024,128,ruler('0.1 mm')),etched(-.00092,.00008,.00049,.00064,1024,170,ruler('0.01 mm'))];
 const label=etched(-.00066,-.00036,.000255,.000325,512,120,(x,W,Ht)=>{x.font=`700 ${Ht*.86}px Manrope,Arial,sans-serif`;x.textBaseline='middle';x.fillText('0.016 mm',8,Ht*.55)});
 // A hair. It lies on the rim, crosses the edge and hangs off it. ---------------------
 const rad=thick*mm/2,V=a=>new T.Vector3(...a),path=new T.CatmullRomCurve3([[.0135,.0083,-.034],[.0068,.0077,-.019],[.0021,.0077,-.0085],[.00098,.0046,-.0035],[.00061,.00145,-.0007],[.00053,.00063,-.00012],[.00049,.00036,.00013],[.00046,.00001,.00035],[.00042,-.0007,.00056],[.0003,-.004,.0013],[-.0008,-.0105,.0038],[-.0034,-.0155,.0085]].map(V),false,'centripetal');
 const L=path.getLength();path.arcLengthDivisions=4000;path.updateArcLengths();let mid=0,near=9;for(let i=0;i<=4000;i++){const d=path.getPointAt(i/4000).length();if(d<near){near=d;mid=i/4000}}
 const list=spread(1,.000022/L,small?1.09:1.055),along=[...list.map(v=>mid-v).filter(v=>v>0).reverse(),...list.slice(1).map(v=>mid+v).filter(v=>v<1)],sides=small?20:36,hp=[],hn=[],ho=[],hi=[],X=new T.Vector3(1,0,0),t=new T.Vector3(),n1=new T.Vector3(),n2=new T.Vector3(),c=new T.Vector3();
 along.forEach((k,i)=>{path.getPointAt(k,c);path.getTangentAt(k,t);n1.copy(X).addScaledVector(t,-X.dot(t)).normalize();n2.crossVectors(t,n1);for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a),n=[n1.x*x+n2.x*y,n1.y*x+n2.y*y,n1.z*x+n2.z*y];hp.push(c.x+n[0]*rad,c.y+n[1]*rad,c.z+n[2]*rad);hn.push(...n);ho.push((k-mid)*L,j/sides)}if(i)for(let j=0;j<sides;j++){const b=i*(sides+1)+j,e=b-sides-1;hi.push(e,e+1,b,b,e+1,b+1)}});
 const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(hp,3));hg.setAttribute('normal',new T.Float32BufferAttribute(hn,3));hg.setAttribute('own',new T.Float32BufferAttribute(ho,2));hg.setIndex(hi);
 // Scales like roof tiles, about 0.006 mm apart, with ragged edges.
 const tile='float tile(vec2 o){vec2 c=vec2(cos(o.y*6.28318),sin(o.y*6.28318));float e=texture2D(grime,c*.031+o.x*27.).r*4.6+texture2D(grime,c*.09+o.x*61.+.4).g*1.3;return o.x/.000068+e;}',hairM=new T.MeshPhysicalMaterial({color:0x2c1a0f,roughness:.42,sheen:.6,sheenRoughness:.4,sheenColor:new T.Color(0x9a6a3c),side:T.DoubleSide});
 dress(hairM,{wear:.1,scale:.6,key:'hair',flatOwn:true,vertexHead:'uniform sampler2D grime;attribute vec2 own;varying vec2 vHair;'+tile.replace(/texture2D\(([^;]+?)\)\.([rg])/g,'textureLod($1,0.).$2'),vertex:'vec3 transformed=position+normal*(fract(tile(own))-.5)*.0000085;vHair=own;',fragmentHead:'varying vec2 vHair;'+tile,
  fragment:`{float k=tile(vHair),w=fwidth(k),f=fract(k),seen=1.-smoothstep(.25,.8,w),h=f*.0000085;vec2 d=vec2(dFdx(k),dFdy(k))*.0000085;normal=bend(normal,d*seen,faceDirection);float lip=(1.-smoothstep(0.,.13+w,f))*seen;diffuseColor.rgb*=mix(1.,.35,lip)*(.8+.6*texture2D(grime,vHair*vec2(2600.,3.)).r);roughnessFactor+=.12*lip;totalEmissiveRadiance+=vec3(.05,.022,.008)*pow(1.-abs(normal.z),2.)*seen;}`});
 const hair=new T.Mesh(hg,hairM);hair.castShadow=hair.receiveShadow=true;hair.frustumCulled=false;group.add(hair);
 // Flakes thrown off while the last bit is cut. A finishing cutter makes dust, not ribbons.
 const foil=(()=>{const p=[],id=[],n=9;for(let i=0;i<=n;i++){const a=(i/n-.5)*2.3,r=.62+.1*Math.sin(i*2.1),w=.34*(1-.5*Math.abs(i/n-.5)+.12*Math.sin(i*3.7));for(const e of [-1,1])p.push(Math.sin(a)*r,Math.cos(a)*r-.5,e*w+.05*Math.sin(i*1.7))}for(let i=0;i<n;i++){const a=i*2;id.push(a,a+1,a+3,a,a+3,a+2)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(id);q.computeVertexNormals();return q})();
 const flakes=new T.InstancedMesh(foil,new T.MeshStandardMaterial({color:0xe6e8ea,metalness:1,roughness:.24,side:T.DoubleSide}),40),fly=Array.from({length:40},()=>({on:0,p:new T.Vector3(),v:new T.Vector3(),r:new T.Euler(),s:1})),dummy=new T.Object3D(),none=new T.Matrix4().makeScale(0,0,0);let nextF=0;for(let i=0;i<40;i++)flakes.setMatrixAt(i,none);flakes.frustumCulled=false;flakes.castShadow=true;group.add(flakes);
 // A light of its own, because a shadow map for a whole machine can't see a hair.
 const sun=new T.DirectionalLight(0xf2f6ff,0);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);sun.shadow.radius=6;sun.shadow.bias=-.0012;sun.shadow.needsUpdate=true;group.add(sun,sun.target);
 return {group,mesh,metal,hair,marks,label,sun,uniforms:uni,get cut(){return uni.cut.value/mm},set cut(v){uni.cut.value=v*mm},set front(v){uni.front.value=v},get front(){return uni.front.value},set want(v){uni.want.value=v*mm},get want(){return uni.want.value/mm},set lit(v){uni.lit.value=v},get lit(){return uni.lit.value},set rule(v){uni.rule.value=v},get rule(){return uni.rule.value},
  light(r,k){const s=sun.shadow.camera,w=Math.min(.12,r*1.15);sun.intensity=1.25*k;uni.box.value=k;/* Always there, only dark: adding a light later would rebuild every material mid-fall. */sun.shadow.autoUpdate=k>.001;sun.position.set(-.86,.44,.4).multiplyScalar(w*4);s.left=s.bottom=-w;s.right=s.top=w;s.near=w*.5;s.far=w*9;s.updateProjectionMatrix();sun.shadow.normalBias=w*.004},
  flake(u){const f=fly[nextF=(nextF+1)%40];f.on=1;f.p.set(u,.0001+Math.random()*.0002,.00005);f.v.set(-.0004-Math.random()*.0018,Math.random()*.0016,.0004+Math.random()*.0012);f.r.set(Math.random()*6,Math.random()*6,0);f.s=.00002+Math.random()*.00007},
  update(dt){for(let i=0;i<40;i++){const f=fly[i];if(!f.on)continue;f.v.multiplyScalar(1-dt*1.6);f.p.addScaledVector(f.v,dt);f.r.x+=dt*7;f.r.y+=dt*5;if(f.p.length()>.004)f.on=0;dummy.position.copy(f.p);dummy.rotation.copy(f.r);dummy.scale.setScalar(f.on?f.s:0);dummy.updateMatrix();flakes.setMatrixAt(i,dummy.matrix)}flakes.instanceMatrix.needsUpdate=true}}
}
