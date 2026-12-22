import * as T from 'three';
import {buildNetwork} from '../../../src/network.js';
import {track,mint,amber} from '../engine/forge.js';
import {place,middle} from './copy-hall.js';
import {millX,millZ,railZ} from './cells-unit.js';
import {sites,most} from '../sim/copy.js';
// The last picture. The camera leaves the hall until the floor is a map: the dotted land and
// the coasts of the FORGE Network, laid flat. An amber mark is a place that needs parts. From
// the first hall a line goes out to each, a small hall rises there and its mark turns mint.
const {clamp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),N=sites.length;
// Metres of picture for one degree, east and north. One hall is as wide as Spain, like a piece on a board.
export const EAST=1.85,NORTH=2.65,REACH=37,SIZE=1.15;
export const onMap=([lat,lon],y=0)=>V(middle[0]+(lon-sites[0][0][1])*EAST,y,middle[1]-(lat-sites[0][0][0])*NORTH);

// The land and its coasts, drawn once by src/network.js. Only that chart is kept.
function chart(small){
 const net=buildNetwork(),u=net.root.children[0].children[0].material.uniforms,map=u.chart.value;u.brightness.value.dispose();net.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 if(small){const c=document.createElement('canvas');c.width=2048;c.height=1024;c.getContext('2d',{alpha:false}).drawImage(map.image,0,0,2048,1024);map.dispose();const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;return t}
 map.anisotropy=8;return map
}
function sheet(map){
 const top=80,low=-58,w=360*EAST,d=(top-low)*NORTH,mid=onMap([(top+low)/2,sites[0][0][1]]),U={chart:{value:map},show:{value:0},first:{value:new T.Vector4(middle[0],middle[1],sites[0][0][1],sites[0][0][0])},size:{value:new T.Vector4(w,d,mid.x,mid.z)}};
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec2 p;uniform sampler2D chart;uniform float show;uniform vec4 first,size;
  vec2 at(vec2 q){return vec2((first.z+(q.x-first.x)/${EAST.toFixed(3)}+180.)/360.,(first.w-(q.y-first.y)/${NORTH.toFixed(3)}+90.)/180.);}
  // Each dot is wholly on land or not there at all, so the coast stays crisp.
  float dots(float pitch,float px){vec2 c=(floor(p/pitch)+.5)*pitch;return step(.5,textureLod(chart,at(c),0.).r)*(1.-smoothstep(.3-px/pitch*.7,.3+px/pitch*.7,length(p-c)/pitch));}
  void main(){
   vec2 s=at(p),ll=s*vec2(360.,180.);vec3 map=texture2D(chart,s).rgb;float px=max(length(dFdx(p)),length(dFdy(p))),l=max(0.,log2(5.2*px/4.6)),k=exp2(floor(l));
   vec3 c=mix(vec3(.0035,.0085,.0125),vec3(.012,.027,.034),map.r);
   vec2 g=abs(fract(ll/15.+.5)-.5)/fwidth(ll/15.);c+=vec3(.006,.016,.019)*(1.-smoothstep(0.,1.1,min(g.x,g.y)));
   c+=vec3(.085,.17,.185)*mix(dots(4.6*k,px),dots(9.2*k,px),smoothstep(.55,1.,fract(l)));
   c+=vec3(.12,.27,.29)*smoothstep(.1,.9,map.g)+vec3(.1,.13,.14)*map.b*map.b;
   vec2 e=size.xy*.5-abs(p-size.zw);gl_FragColor=vec4(c,show*smoothstep(0.,70.,min(e.x,e.y)));}`});
 const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m);o.position.copy(mid).setY(-1.3);o.userData.shadow=false;o.renderOrder=-1;return {o,U}
}

// Many plain boxes in one shape, each in its own colour: [x,y,z, w,h,d, colour].
function bricks(list){
 const P=[],Q=[],C=[],c=new T.Color(),unit=new T.BoxGeometry().toNonIndexed(),p=unit.attributes.position.array,n=unit.attributes.normal.array;
 for(const [x,y,z,w,h,d,hex,k=1] of list){c.setHex(hex).multiplyScalar(k);for(let i=0;i<108;i+=3){P.push(x+p[i]*w,y+p[i+1]*h,z+p[i+2]*d);Q.push(n[i],n[i+1],n[i+2]);C.push(c.r,c.g,c.b)}}
 const g=new T.BufferGeometry();for(const [k,a] of [['position',P],['normal',Q],['color',C]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g
}
// The hall as it looks from far away: walls on three sides, eight cells, the lit lines of FORGE.
const white=0xf2f6f7,dark=0x1a262d,steel=0x8696a0,glass=0x243c47;
function cells(){
 const solid=[],lit=[];for(let i=0;i<most;i++){const [x,z]=place(i),b=(a,y,c,w,h,d,hex)=>solid.push([x+a,y,z+c,w,h,d,hex]);
  for(const m of millX){b(m,1.4,millZ,4.3,2.8,3.9,white);b(m,2.86,millZ-.5,2.6,.14,1.7,dark);b(m-.35,1.5,millZ+1.97,2.7,1.7,.06,glass);b(m+1.55,1.5,millZ+2.05,.7,1.4,.2,dark);lit.push([x+m,2.62,z+millZ+2,4.2,.16,.1,mint,1.2],[x+m-.35,2.2,z+millZ+2.02,2.3,.16,.05,0xe6f6ff,1.4])}
  b(.1,.2,railZ,13,.3,1,steel);b(-.6,.9,railZ,.9,1.3,.9,white);b(.1,1.75,railZ+.3,1.9,.42,.42,white);b(-5,1,2.86,1.4,2,1,white);b(-2.4,.45,2.86,1.5,.9,1.1,steel);b(-.1,.45,2.86,1.5,.9,1.1,white);b(5.7,.7,2.96,1.3,1.4,.6,white)}
 return [solid,lit]
}
const W=40,D=57;
function walls(){
 const solid=[[0,-.55,0,W,1,D,0x31464f],[0,-.02,D/2-.5,W,.1,.5,white],[0,3.4,-D/2+.4,W,6.8,.8,white],[0,4,-D/2+.85,W-3,2.6,.12,glass]],lit=[[0,7,-D/2+.4,W,.35,.9,mint,1.3],[0,.06,D/2-.05,W,.2,.3,mint,1.3]];
 for(const s of [-1,1]){solid.push([s*(W/2-.4),2.4,-D*.12,.8,4.8,D*.76,white],[s*(W/2-.85),2.8,-D*.12,.12,1.8,D*.7,glass]);lit.push([s*(W/2-.4),4.95,-D*.12,.9,.3,D*.76,mint,1.2])}
 // Lanes on the floor between the rows.
 for(let i=0;i<3;i++)solid.push([0,-.02,-D/2+14.2+i*12.4,W-5,.06,.5,0x5c7680]);
 return [solid.map(([x,y,z,...r])=>[x+middle[0],y,z+middle[1],...r]),lit.map(([x,y,z,...r])=>[x+middle[0],y,z+middle[1],...r])]
}

export function world(small){
 const map=chart(small),{o:ground,U}=sheet(map),root=new T.Group(),solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.08}),lit=new T.MeshBasicMaterial({vertexColors:true}),M=new T.Matrix4(),q=new T.Quaternion(),s=V(),at=sites.map(p=>onMap(p[0])),from=at[0].clone().sub(V(middle[0],0,middle[1]));root.add(ground);
 const crowd=lists=>lists.map((l,i)=>{const o=new T.InstancedMesh(bricks(l),i?lit:solid,N);o.frustumCulled=false;o.userData.shadow=!i;root.add(o);return o}),shell=crowd(walls()),inside=crowd(cells());
 const put=(set,i,k,tall=k)=>{const p=at[i];k=Math.max(k,1e-5);M.compose(V(p.x-middle[0]*k,0,p.z-middle[1]*k),q,s.set(k,Math.max(tall,1e-5),k));for(const o of set){o.setMatrixAt(i,M);o.instanceMatrix.needsUpdate=true}};
 // A ring round every hall, and beside it the thing that needs parts.
 const flat=(g,c,o={})=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,...o}));m.userData.shadow=false;root.add(m);return m},ringG=new T.RingGeometry(REACH-1.1,REACH,96).rotateX(-Math.PI/2),discG=new T.CircleGeometry(REACH-1.1,64).rotateX(-Math.PI/2),dotG=new T.CircleGeometry(3.4,32).rotateX(-Math.PI/2),haloG=new T.RingGeometry(5,6,48).rotateX(-Math.PI/2),A=new T.Color(amber),B=new T.Color(mint);
 const spots=at.map((p,i)=>{const ring=flat(ringG,mint),disc=flat(discG,mint,{opacity:.075}),need=i?onMap(sites[i][1]):p,dot=flat(dotG,amber),halo=flat(haloG,amber);ring.position.copy(p).setY(-1.05);disc.position.copy(p).setY(-1.15);dot.position.copy(need).setY(-1);halo.position.copy(dot.position);dot.visible=halo.visible=!!i;ring.material.color.multiplyScalar(1.4);
  let line=null;if(i){const a=at[0],b=p,far=a.distanceTo(b),d=b.clone().sub(a).normalize(),s0=a.clone().addScaledVector(d,REACH),e=b.clone().addScaledVector(d,-REACH),mid=s0.clone().lerp(e,.5).setY(far*.2);line=track(null,{curve:new T.QuadraticBezierCurve3(s0,mid,e),flat:false,width:small?2.6:1.5,steps:72,bright:1.1}).trim().done(0);root.add(line)}
  return {ring,disc,dot,halo,need,line,u:i?0:1}});
 // From the first hall outwards, nearest first.
 const order=at.map((p,i)=>i).sort((a,b)=>at[a].distanceTo(at[0])-at[b].distanceTo(at[0])),back=x=>1+2.2*(x-1)**3+1.2*(x-1)**2;
 root.visible=false;
 return {root,at,spots,served:i=>spots[i].u>.75,
  // on: we are at the map. t: seconds since then. n: how many halls. near: the real cells of the first hall still stand there.
  set(dt,{on,far,t,n,near,snap}){
   root.visible=far>.004;if(!root.visible){for(const o of spots.slice(1))o.u=0;return}U.show.value=smoothstep(far,.12,.62);
   spots.forEach((o,i)=>{const want=!i||on&&i<n&&t>2.3+order.indexOf(i)*.36;if(i)o.u=snap?+want:clamp(o.u+(want?dt/1.35:-dt/.5),0,1);
    const line=clamp(o.u/.55,0,1),k=i?clamp((o.u-.5)/.5,0,1):smoothstep(far,.2,.7),up=i?k&&back(k):1,seen=i?smoothstep(t,1+i*.09,1.5+i*.09)*smoothstep(far,.3,.7):0,turn=smoothstep(o.u,.6,.85);
    put(shell,i,i?up*SIZE:+(k>.02),i?up*SIZE:k);put(inside,i,i?up*SIZE:+!near);o.ring.visible=k>.01;o.ring.scale.setScalar(.6+.4*k);o.disc.scale.setScalar(k||1e-3);o.line?.done(line);if(o.line)o.line.visible=line>.001;
    o.dot.material.color.copy(A).lerp(B,turn).multiplyScalar(1.5);o.halo.material.color.copy(o.dot.material.color);o.dot.material.opacity=seen;const beat=turn>.5?1:1+.35*(.5+.5*Math.sin(t*5+i));o.halo.scale.setScalar(beat);o.halo.material.opacity=seen*(turn>.5?1:1.35-beat*.5)})},
  dispose(){map.dispose();solid.dispose();lit.dispose()}}
}
