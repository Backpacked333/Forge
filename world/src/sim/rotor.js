// How a stopped rotor starts. The visitor sets the blade angle and the wind does
// the rest. Turning force comes from a small table worked out with a blade model
// (three blades, 45 m, scaled so the best case takes 43% of the wind's power).
// Good enough to teach the hand, not to design a turbine.
export const R=45,area=Math.PI*R*R,air=1.225,wind=9,inertia=6e6,drag=6000,joinAt=9,cruise=13.4,topSpeed=14.9,rated=2000;
export const edge=90,turnRate=7; // edge-on angle in degrees, and degrees a second the motors can turn a blade
const angles=[0,5,10,20,30,45,90];
// Turning force x 1000. One row for each blade angle, one column for each step of tip speed over wind speed, 0 to 10.
const table=[
 [2.9,8.2,10.5,13.8,27.4,43.6,51.3,52.3,50.2,46.9,43.0],
 [5.5,10.1,12.1,22.2,37.4,43.1,42.3,39.2,35.2,31.0,26.7],
 [8.0,11.6,14.6,28.9,34.4,31.3,25.2,17.9,10.2,2.0,-6.5],
 [12.2,12.9,21.7,21.2,9.6,-5.9,-23.3,-42.4,-63.3,-86.1,-111],
 [14.9,13.6,16.7,-1.2,-24.4,-49.1,-76.4,-108,-144,-186,-233],
 [15.6,16.6,-7.2,-32.6,-63.3,-103,-152,-210,-278,-355,-441],
 [-2.3,-21.6,-48.4,-89.1,-146,-219,-309,-416,-541,-683,-841]];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
export function grip(ratio,angle){
 const x=clamp(ratio,0,10),i=Math.min(9,Math.floor(x)),a=clamp(angle,0,90);let j=0;while(j<angles.length-2&&a>angles[j+1])j++;
 const row=r=>mix(table[r][i],table[r][i+1],x-i);return mix(row(j),row(j+1),(a-angles[j])/(angles[j+1]-angles[j]))/1000
}
export const rpm=w=>w*30/Math.PI,rad=n=>n*Math.PI/30;
// Force from the wind in newton metres, at speed w (radians a second).
export const push=(w,angle,V=wind)=>.5*air*area*R*V*V*grip(w*R/V,angle);
// The generator pulls back harder the faster it goes, then holds the rotor at the best speed for this wind.
const k=.5*air*area*R**3*.043/100,held=8.3e6,pullAt=w=>k*w*w+held*Math.max(0,w-rad(cruise-.5));
export const start=()=>({w:0,angle:edge,want:edge,joined:false,t:0,turned:0,kW:0});
// One step. Mutates and returns the state, so a frame costs nothing.
export function step(s,dt,V=wind){
 s.t+=dt;const d=clamp(s.want-s.angle,-turnRate*dt,turnRate*dt);s.angle=clamp(s.angle+d,0,edge);
 if(!s.joined&&rpm(s.w)>=joinAt)s.joined=true;if(s.joined&&rpm(s.w)<joinAt*.8)s.joined=false;
 const pull=s.joined?pullAt(s.w):0,Q=push(s.w,s.angle,V);
 s.w=clamp(s.w+(Q-pull-drag)/inertia*dt,0,rad(topSpeed));s.turned+=s.w*dt;s.kW=Math.min(rated,.95*pull*s.w/1000);
 // Bad air: how far the blades are from the angle that suits this speed. The ear hears it as a groan.
 s.stall=s.joined?0:clamp((best(rpm(s.w))-s.angle-7)/18,0,1)*clamp(1.2-rpm(s.w)/9,0,1);return s
}
// The angle that suits each speed: part-way at rest, then flatter as it speeds up.
export function best(n){return n<1.5?45:n<3?mix(45,25,(n-1.5)/1.5):n<9?mix(25,0,(n-3)/6):0}
// Left alone, the start is shown faster than life: quickest while hardly anything moves, twice real speed at the end.
export const quick=n=>2+6.5*(1-Math.min(1,n/cruise));
// From the part being there to the blades turning: the climb and the fitting. An assumption, and the same for both turbines.
export const fitting=1; // days
// Run a whole start with a rule for the blade angle. Used by the tests and by the turbine's own controller.
export function run(rule,seconds=60,dt=.02,from=edge){const s=start(),out={joined:null,at12:null,top:0,s};s.angle=from;for(;s.t<seconds;){s.want=rule(s);step(s,dt);const n=rpm(s.w);out.top=Math.max(out.top,n);if(out.joined===null&&s.joined)out.joined=s.t;if(out.at12===null&&n>=12)out.at12=s.t}return out}

// Two sensors on one blade ---------------------------------------------------
// One is on the motor. The other rides on the blade's own gear ring, held by the
// mount. When the mount cracks, its small gear leaves the ring and it stops counting.
export const ring={teeth:150,small:15,tooth:360/150,ratio:10},slipAt=1.2,trip={apart:2,wait:.5},spinBack=turnRate;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function readings(d,cracked=true){
 const m=Math.abs(d),s=Math.sign(d);if(!cracked)return {motor:d,blade:d,apart:0,gap:0,tilt:0,click:Math.floor(m/ring.tooth)};
 const over=m-slipAt,kick=over>0?.3*Math.max(0,1-Math.abs((over%ring.tooth)-ring.tooth/2)/.35):0,blade=over<=0?d:s*(slipAt+kick);
 return {motor:d,blade,apart:Math.abs(d-blade),gap:.3+.9*Math.min(1,m/slipAt),tilt:8*smooth(.8,slipAt,m),click:over>0?1+Math.floor(over/ring.tooth):0}
}
