import * as T from 'three';
import {buildNetwork} from '../../../src/network.js';
// The planet of the original FORGE Network: dark land under a fine screen of dots, thin
// coasts, dim city lights and a cool rim. Its map, its night lights and its stars come
// from src/network.js. New here: the reach of every place, one sharp piece of map for
// standing close, and dots that stay small however near the eye comes.
// The Earth turns and the light stays, so the bright rim is always on the left.
export const R=10,rad=Math.PI/180,KM=R/6371;
export const toVec=([lat,lon],r=1,out=new T.Vector3())=>{const c=Math.cos(lat*rad);return out.set(c*Math.sin(lon*rad),Math.sin(lat*rad),c*Math.cos(lon*rad)).multiplyScalar(r)};
export const toLatLon=v=>[Math.asin(v.y/v.length())/rad,Math.atan2(v.x,v.z)/rad];
// The network draws its coasts with Path2D. Listening in while it does gives us the lines themselves.
function listen(build){const Real=globalThis.Path2D,layers=[];globalThis.Path2D=class extends Real{constructor(){super();layers.push(this.lines=[])}moveTo(x,y){this.lines.push([x,y]);super.moveTo(x,y)}lineTo(x,y){this.lines.at(-1).push(x,y);super.lineTo(x,y)}};try{return [build(),layers]}finally{globalThis.Path2D=Real}}

const vertexShader='varying vec2 q;varying vec3 p;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
// The colours were mixed for the screen as it is. back() finds the light that the film
// turns into that colour again, so the planet looks here as it does in the simulators.
const head=`varying vec2 q;varying vec3 p;uniform float time,close;const vec3 sun=vec3(-.714,.648,-.265);
 vec3 back(vec3 c){vec3 y=pow(clamp(c,0.,.93),vec3(2.2)),a=1.-.983729*y,b=.0245786-.432951*y,k=.000090537+.238081*y;return .6*(sqrt(b*b+4.*a*k)-b)/(2.*a);}
 float dice(vec2 v){vec3 k=fract(v.xyx*vec3(.1031,.103,.0973));k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
 float soft(vec2 v){vec2 c=floor(v),a=fract(v);a=a*a*(3.-2.*a);return mix(mix(dice(c),dice(c+vec2(1.,0.)),a.x),mix(dice(c+vec2(0.,1.)),dice(c+1.),a.x),a.y);}
 vec3 air(vec3 n,float d){float f=clamp(dot(n,sun)*.5+.5,0.,1.),b=pow(f,4.);vec3 v=vec3(.15,.43,.53)*(.19+.93*b)*(.28*exp(-10.*d)+.53*exp(-63.*d));v+=vec3(.31,.66,.85)*(.13+.8*b)*exp(-201.*d);v+=vec3(.72,.93,1.)*(.12+.9*b)*exp(-627.*d);return v+vec3(.53,.72,.83)*pow(f,22.)*(.29*exp(-7.*d)+.35*exp(-59.*d));}`;
const ground=head+`uniform sampler2D chart,lights,field,piece;uniform vec4 box;uniform float reach,south;uniform vec3 mint;
 // A screen of dots whose cells halve as the eye comes closer, so they never grow into blobs.
 float screen(vec2 c,float g){float l=max(0.,log2(.21/(1.28*g))),k=exp2(floor(l)),f=fract(l);vec2 a=c*1.28*k,b=a*2.;return mix(1.-smoothstep(.105,.34,length(fract(a)-.5)),1.-smoothstep(.105,.34,length(fract(b)-.5)),smoothstep(.35,1.,f));}
 // Close up, a town is a scatter of single lamps, not a square of a photograph.
 float lamp(vec2 c){vec2 i=floor(c),o=(vec2(dice(i),dice(i+17.3))-.5)*.6;float b=dice(i+5.1);return (1.-smoothstep(.06,.34,length(fract(c)-.5-o)))*b*b*b;}
 float town(vec2 c,float g){float l=max(0.,log2(.17/g)),k=exp2(floor(l)),f=fract(l);return mix(lamp(c*k),lamp(c*k*2.),smoothstep(.2,1.,f));}
 void main(){
  vec3 n=normalize(p),eye=normalize(cameraPosition-p);float v=clamp(dot(n,eye),0.,1.),day=smoothstep(-.29,.85,dot(n,sun));
  vec3 map=texture2D(chart,q).rgb;
  if(box.z>0.){vec2 w=vec2(fract(q.x-box.x+.5)-.5,q.y-box.y)/box.zw,e=abs(w);float m=close*(1.-smoothstep(.44,.5,max(e.x,e.y)));if(m>0.){vec2 s=texture2D(piece,w+.5).rg;map.rg=mix(map.rg,s,m);}}
  float land=map.r;vec2 c=q*vec2(360.,180.),cp=c;
  if(q.y<.158){float a=c.x*.0174533;cp=vec2(sin(a),cos(a))*c.y;}         // round the South Pole the grid lies flat
  float g=max(length(vec2(dFdx(cp.y),dFdy(cp.y))),1e-5),far=1.-close,night=texture2D(lights,q).r,gr=dice(floor(cp*10.)),rock=.45*soft(cp*.61)+.31*soft(cp*1.41)+.24*soft(cp*4.12);
  vec3 sea=vec3(.018,.035,.052)+vec3(.061,.137,.178)*day+vec3(.2,.32,.41)*far*pow(max(0.,dot(reflect(-sun,n),eye)),13.);
  vec3 stone=vec3(.087,.128,.153)*(.68+.69*rock)+vec3(.23,.29,.32)*day*(.4+1.15*rock);
  stone+=smoothstep(.358,.475,abs(q.y-.5)+.06*(rock-.5))*vec3(.2,.23,.24)*(.28+.72*day);
  vec3 col=mix(sea,stone,land);
  vec2 l=c/15.;l=abs(fract(l+.5)-.5)/max(fwidth(l),vec2(1e-4));col+=vec3(.079,.116,.132)*(1.-smoothstep(0.,1.15,min(l.x,l.y)))*(.55+.45*v)*step(.06,q.y);
  if(close>0.){l=cp;l=abs(fract(l+.5)-.5)/max(fwidth(l),vec2(1e-4));col+=vec3(.05,.105,.115)*close*(1.-smoothstep(0.,1.1,min(l.x,l.y)))*(1.-smoothstep(.04,.1,g));}
  col+=land*screen(cp,g)*vec3(.123,.175,.181)*smoothstep(.19,.72,v);
  col+=map.g*vec3(.27,.4,.44)*(.68+.32*v+.5*close);
  // City lights, cool here: amber is kept for trouble.
  float city=pow(max(0.,night-.045),1.38),lamps=mix(city*(.24+1.2*gr*gr)+map.b*(.39+.29*gr),city*(.16+5.*town(cp+3.7,g))+map.b*.1,close);
  col+=vec3(.86,.94,1.)*lamps*(1.-.75*day)*smoothstep(.08,.43,v)*land+vec3(.8,.93,1.)*map.b*map.b*.58*far;
  // How far each place reaches: a soft disc, and one thin edge round all of them together.
  if(reach>0.){float d=texture2D(field,q).r,in1=1.-smoothstep(.93,1.,d);col+=mint*reach*(in1*(.085+.1*(1.-d)+.1*land*screen(cp,g))+(1.-smoothstep(.4,1.5,abs(d-1.)/max(fwidth(d),1e-4)))*step(d,1.3)*.42);}
  vec2 h=c*vec2(.041,.081)+vec2(time*.002,0.);h+=vec2(soft(h*1.7),soft(h+51.))*.78;
  col+=vec3(.65,.8,.91)*smoothstep(.51,.79,.43*soft(h)+.24*soft(h*2.54)+.17*soft(h*6.12)+.16*soft(h*18.3))*(.045+.24*day)*far*(1.-.7*land);
  col+=air(n,v*v*mix(.29,.9,close))*mix(1.,.8,close);col+=(dice(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(back(col),1.);}`;
const rim=head+`void main(){vec3 ray=normalize(p-cameraPosition);float along=dot(cameraPosition,ray);vec3 t=cameraPosition-ray*along;float h=max(0.,(along>0.?length(cameraPosition):length(t))/${R}.-1.);
  vec3 c=air(normalize(t),h*mix(1.,3.4,close))*(1.-smoothstep(.27,.45,h));gl_FragColor=vec4(back(c),1.);}`;

export async function makeGlobe(ctx,{places,reach}){
 const [net,layers]=listen(buildNetwork),[world,sky]=net.root.children,[ball,halo]=world.children,chart=ball.material.uniforms.chart.value,lights=ball.material.uniforms.brightness.value;
 for(let i=0;!lights.image&&i<400;i++)await new Promise(k=>setTimeout(k,25));
 chart.anisotropy=8;const W=1024,H=512,far=T.DataUtils.toHalfFloat(4),cells=new Uint16Array(W*H).fill(far),field=new T.DataTexture(cells,W,H,T.RedFormat,T.HalfFloatType);field.wrapS=T.RepeatWrapping;field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
 const sheet=document.createElement('canvas'),N=ctx.small?1024:2048;sheet.width=sheet.height=N;const pen=sheet.getContext('2d',{alpha:false}),piece=new T.CanvasTexture(sheet);piece.anisotropy=8;
 const U={chart:{value:chart},lights:{value:lights},field:{value:field},piece:{value:piece},box:{value:new T.Vector4(0,0,0,0)},reach:{value:1},time:{value:0},close:{value:0},mint:{value:new T.Vector3(.08,.87,.74)}};
 const turning=new T.Group(),fixed=new T.Group(),ground1=new T.Mesh(new T.SphereGeometry(R,256,160,-Math.PI/2),new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader:ground}));turning.add(ground1);
 const glow=new T.Mesh(new T.SphereGeometry(R*1.46,100,60),new T.ShaderMaterial({uniforms:U,side:T.BackSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexShader,fragmentShader:rim}));
 const stars=new T.Points(sky.geometry,sky.material);stars.scale.setScalar(16);stars.frustumCulled=false;stars.renderOrder=-1;stars.material.fragmentShader=stars.material.fragmentShader.replace('vec4(c,a)','vec4(c*a*a*.5,1.)');fixed.add(glow,stars);
 ball.geometry.dispose();ball.material.dispose();halo.geometry.dispose();halo.material.dispose();
 // Reach is kept as a small map of distances: 1 is the edge of what a place can reach by road
 // in a day. While places only grow, just the ones that grew are worked out again.
 const spots=places.map(p=>toVec(p)),span=reach/6371/rad,best=new Float32Array(W*H).fill(4),was=new Float32Array(places.length);
 function cover(sizes){const v=new T.Vector3(),all=sizes.some((k,i)=>k<was[i]-1e-6);if(all){cells.fill(far);best.fill(4)}
  sizes.forEach((k,i)=>{if(k<=.01||!all&&k<=was[i]+1e-6)return;const [la,lo]=places[i],pad=span*1.8,y0=Math.max(0,Math.floor((la-pad+90)/180*H)),y1=Math.min(H-1,Math.ceil((la+pad+90)/180*H));
   for(let y=y0;y<=y1;y++){const lat=(y+.5)/H*180-90,w=pad/Math.max(.12,Math.cos(lat*rad)),x0=Math.floor((lo-w+180)/360*W),x1=Math.ceil((lo+w+180)/360*W);
    for(let x=x0;x<=x1;x++){const at=y*W+(x%W+W)%W;toVec([lat,(x+.5)/W*360-180],1,v);const d=Math.acos(Math.min(1,v.dot(spots[i])))/rad/span/k;if(d<best[at]){best[at]=d;cells[at]=T.DataUtils.toHalfFloat(d)}}}});was.set(sizes);field.needsUpdate=true}
 // One piece of the map drawn again, large: `wide` degrees across, with `at` in the middle.
 let drawn='';function sharpen(at,wide=16){if(layers.length<4)return;const key=at.map(x=>x.toFixed(1)).join()+wide;if(key===drawn)return;drawn=key;if(Math.abs(at[0])>72){U.box.value.set(0,0,0,0);return}
  const f=4096/360,w=wide/Math.cos(at[0]*rad)*f,h=wide*f,cx=(at[1]+180)*f,cy=(90-at[0])*f,k=N/w,m=N/h;pen.setTransform(1,0,0,1,0,0);pen.globalCompositeOperation='source-over';pen.fillStyle='#000';pen.fillRect(0,0,N,N);pen.lineJoin=pen.lineCap='round';
  const path=(lines,close)=>{const o=new Path2D();for(const shift of [-4096,0,4096]){const X=x=>(x+shift-cx)*k+N/2,Y=y=>(y-cy)*m+N/2;for(const l of lines){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<l.length;i+=2){a=Math.min(a,l[i]);b=Math.max(b,l[i]);c=Math.min(c,l[i+1]);d=Math.max(d,l[i+1])}if(X(b)<0||X(a)>N||Y(d)<0||Y(c)>N)continue;o.moveTo(X(l[0]),Y(l[1]));for(let i=2;i<l.length;i+=2)o.lineTo(X(l[i]),Y(l[i+1]));if(close)o.closePath()}}return o};
  const p=layers.map((l,i)=>path(l,i<2));pen.fillStyle='#f00';pen.fill(p[0],'evenodd');pen.fillStyle='#000';pen.fill(p[1],'evenodd');pen.globalCompositeOperation='lighter';p.forEach((o,i)=>{pen.lineWidth=[3,2.2,1.6,1][i]*N/2048;pen.strokeStyle=`rgb(0,${[255,150,90,44][i]},0)`;pen.stroke(o)});piece.needsUpdate=true;U.box.value.set(cx/4096,1-cy/2048,w/4096,h/2048)}
 // Is there sea under this point, with nothing but sea round it?
 const small=document.createElement('canvas');small.width=720;small.height=360;const look=small.getContext('2d',{willReadFrequently:true});look.drawImage(chart.image,0,0,720,360);const bits=look.getImageData(0,0,720,360).data,wet=(la,lo)=>bits[(Math.min(359,Math.max(0,Math.floor((90-la)*2)))*720+Math.floor(((lo+180)%360+360)%360*2))*4]<60;
 const water=([la,lo])=>[[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].every(([a,b])=>wet(la+a,lo+b));
 // How sure it is that this point is dry land, from 0 to 1.
 const land=([la,lo])=>[[0,0],[.6,0],[-.6,0],[0,.8],[0,-.8]].filter(([a,b])=>!wet(la+a,lo+b)).length/5;
 return {turning,fixed,U,cover,sharpen,water,land,dispose(){chart.dispose();lights.dispose();field.dispose();piece.dispose()}}
}
