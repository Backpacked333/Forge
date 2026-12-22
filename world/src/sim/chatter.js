// Why a cutter screams, and where it goes quiet.
//
// The cutter bends and rings like a tuning fork. Each tooth cuts the wave the
// last tooth left. If the cutter rings a whole number of times between teeth,
// the waves line up and die. If not, they feed each other.
//
// mill() steps the cutter through time against the surface it has really left.
// The page plays the table below, which mill() made; the tests run mill() again
// at a few speeds and compare. Assumed cutter: 12 mm solid carbide, 3 teeth, 40 mm
// out of the holder, cutting 12 mm deep and 0.08 mm a tooth in 6061 aluminium.
export const cutter={ring:1770,stiff:9000,damp:.03,teeth:3,r:6,twist:38,deep:12,side:1,bite:.08};
export const least=8000,most=18500,step=50;
const shake=[51,31,17,0,0,171,125,87,58,49,36,20,10,0,0,0,0,124,169,139,96,84,69,60,48,43,33,25,17,10,1,0,0,0,0,0,0,0,0,0,0,0,85];
const note=[1886,1925,1964,0,0,1805,1829,1850,1874,1898,1925,1952,1985,0,0,0,0,1793,1808,1823,1835,1850,1862,1877,1892,1910,1928,1946,1964,1985,2006,0,0,0,0,0,0,0,0,0,0,0,1787];
const wall=[-42,-24,-3,11,10,-169,-118,-77,-56,-39,-22,-10,0,6,3,1,10,-109,-158,-126,-91,-70,-58,-44,-36,-25,-14,-6,1,9,16,16,17,17,17,17,15,8,-7,-25,-26,-19,-79];
const edges=[[8600,11],[8700,5],[9000,0],[9050,22],[9100,114],[11050,8],[11100,5],[11150,3],[11200,0],[12050,0],[12100,11],[12150,56],[12200,97],[15400,5],[15500,1],[18200,0]];
const points=[...shake.map((a,i)=>[least+i*250,a]),...edges].sort((a,b)=>a[0]-b[0]);
const between=(list,n)=>{let i=1;while(i<list.length-1&&list[i][0]<n)i++;const [a,b]=[list[i-1],list[i]];return a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(n-a[0])/(b[0]-a[0])))};
// How many times the cutter rings between one tooth and the next.
export const rings=n=>60*cutter.ring/(cutter.teeth*n);
// shake in µm, the note of the scream in Hz (0 when quiet), wall left on (+) or cut too deep (-) in µm a side.
export function at(n){const a=between(points,n),x=(n-least)/250,i=Math.min(note.length-2,Math.max(0,Math.floor(x))),f=x-i,p=note[i],q=note[i+1];return {shake:a,note:a<1.5?0:p&&q?p+(q-p)*f:p||q||1900,wall:wall[i]+(wall[i+1]-wall[i])*f,rings:rings(n)}}
// What the cell does: hear the note, work out the speed that fits exactly three
// rings between teeth, try that, and listen again.
export const nextSpeed=(fc,k=3)=>60*fc/(cutter.teeth*k);
export function listen(from){const out=[from];let n=from;for(let i=0;i<6;i++){const s=at(n);if(!s.note)break;n=Math.round(nextSpeed(s.note));out.push(n)}return out}
// Ripples along the wall: how far apart they sit, in mm.
export function spacing(n,fc){const ft=n/20;let best=1e9;for(let k=0;k<8;k++)best=Math.min(best,Math.abs(fc-k*ft));return cutter.bite*ft/Math.max(1,best)}

export function mill(rpm,{turns=120,deep=cutter.deep,side=cutter.side}={}){
 const {ring:fn,stiff:k,damp:z,teeth:N,r:R,bite}=cutter,S=rpm<9000?1440:960,dt=60/rpm/S,w=2*Math.PI*fn,m=k/w/w,cc=2*z*w*m,nz=12,dz=deep/nz,tot=turns*S,P=S/N,X=new Float64Array(tot),Y=new Float64Array(tot),enter=Math.acos(2*side/(2*R)-1),tau=2*Math.PI;
 let x=0,y=0,vx=0,vy=0;const sin=new Float64Array(S),cos=new Float64Array(S);for(let i=0;i<S;i++){sin[i]=Math.sin(tau*i/S);cos[i]=Math.cos(tau*i/S)}
 const a0=Math.round(enter/tau*S),a1=S/2,lag=Array.from({length:nz},(_,s)=>Math.round((s+.5)*dz*Math.tan(cutter.twist*Math.PI/180)/R/tau*S));
 for(let i=0;i<tot;i++){let fx=0,fy=0;
  for(let s=0;s<nz;s++)for(let t=0;t<N;t++){const a=(((i+t*P-lag[s])%S)+S)%S;if(a<a0||a>a1)continue;const sn=sin[a],cs=cos[a];let h=1e9;
   for(let q=1;q<=4;q++){const j=i-q*P,xo=j>=0?X[j]:0,yo=j>=0?Y[j]:0,hh=q*bite*sn+(x-xo)*sn+(y-yo)*cs;if(hh<h)h=hh}
   if(h<=0)continue;const Ft=(805*h+6)*dz,Fn=(418*h+6)*dz;fx+=-Ft*cs-Fn*sn;fy+=Ft*sn-Fn*cs}
  vx+=dt*(fx-cc*vx-k*x)/m;x+=dt*vx;vy+=dt*(fy-cc*vy-k*y)/m;y+=dt*vy;X[i]=x;Y[i]=y}
 // Once a turn the cutter should be in the same place. If it isn't, it is chattering.
 let s1=0,s2=0,n=0;for(let i=tot-20*S;i<tot;i+=S){s1+=Y[i];s2+=Y[i]*Y[i];n++}
 const spread=Math.sqrt(Math.abs(s2/n-(s1/n)**2))*1000;
 // The loudest note that is not simply the teeth going by.
 const L=20*S,ft=rpm/20;let best=0,fc=0;for(let f=1500;f<2300;f+=4){let own=false;for(let q=1;q<8;q++)if(Math.abs(f-q*ft)<rpm/60*.9)own=true;if(own)continue;let re=0,im=0;for(let i=0;i<L;i+=8){const v=Y[tot-L+i]*(.5-.5*Math.cos(tau*i/L)),p=tau*f*i*dt;re+=v*Math.cos(p);im+=v*Math.sin(p)}const a=Math.hypot(re,im);if(a>best){best=a;fc=f}}
 return {spread,note:spread>3?fc:0,loud:spread>3}
}
