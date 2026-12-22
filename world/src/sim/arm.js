// The robot, as arithmetic. No drawing code, so the tests can run it alone.
//
// Metres and radians. In the arm's own frame x is right, y is forward (towards the
// mills when joint 1 is at zero) and z is up. With every joint at zero the upper
// arm stands straight up and the forearm points forward. models/cell.py builds the
// same arm from the same six lengths.
export const link={d1:.48,a1:.15,l2:.72,a3:.12,l4:.74,d6:.11,base:.36};
// How far each joint may turn, and how fast. Typical of a 20 kg arm with 1.8 m reach.
const rad=Math.PI/180;
export const limit=[[-185,185],[-65,150],[-165,95],[-350,350],[-128,128],[-350,350]].map(a=>a.map(v=>v*rad));
export const speed=[175,175,175,350,350,450].map(v=>v*rad);
export const drive={speed:1.6,accel:1.1};             // the floor rail, m/s and m/s²
// Where each hand holds the middle of a part, from the face of the wrist: [along, up].
export const hands={flat:{along:.238,up:0},side:{along:.07,up:.178}},lamp=[-.034,.072,-.066];

const {sin,cos,atan2,hypot,sqrt,PI,abs,max,min}=Math;
// Matrices are nine numbers, by row. Columns are the tool's right, along and up.
export const mul=(a,b)=>{const o=Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c];return o};
export const turn=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
export const flip=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
export const rx=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)],ry=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)],rz=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];

// Joints to hand. Lifting the forearm is a turn about x, leaning forward is the other way.
export function forward(q){
 const {d1,a1,l2,a3,l4,d6}=link,j1=rz(q[0]),lean=rx(-q[1]),bend=rx(-(q[1]+q[2])),at=(m,v)=>turn(j1,turn(m,v));
 const shoulder=turn(j1,[0,a1,d1]),elbow=add(shoulder,at(lean,[0,0,l2])),wrist=add(elbow,at(bend,[0,l4,a3])),R=mul(mul(mul(mul(j1,bend),ry(q[3])),rx(-q[4])),ry(q[5]));
 return {shoulder,elbow,wrist,at:add(wrist,turn(R,[0,d6,0])),R}
}
export const reach=link.a1+link.l2+hypot(link.l4,link.a3);
const near=(a,b)=>{let d=(a-b)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return b+d};
// Hand to joints, in one step because the last three axes cross at a point. Elbow
// up. Of the wrist's two ways round it takes the one nearest where the arm is now.
export function inverse(at,R,now=[0,0,0,0,0,0]){
 const {d1,a1,l2,a3,l4,d6}=link,w=add(at,turn(R,[0,-d6,0])),far=hypot(l4,a3),skew=atan2(a3,l4),q1=near(atan2(-w[0],w[1]),now[0]);
 const r=hypot(w[0],w[1])-a1,z=w[2]-d1,D=min(hypot(r,z),(l2+far)*.9999),inside=(l2*l2+D*D-far*far)/(2*l2*D),ok=hypot(r,z)<=l2+far&&D>=abs(l2-far);
 const q2=PI/2-atan2(z,r)-Math.acos(max(-1,min(1,inside))),er=l2*sin(q2),ez=l2*cos(q2),up=atan2(z-ez,r-er)-skew,q3=-up-q2;
 const M=mul(flip(mul(rz(q1),rx(up))),R); // = ry(q4) rx(-q5) ry(q6)
 const s=hypot(M[1],M[7]);let best=null;
 for(const k of [1,-1]){
  const q5=atan2(s*k,M[4]);let q4,q6;
  if(s<1e-5){q4=now[3];q6=near(atan2(M[2],M[0])-q4,now[5])}
  // M[1]=-sin4 sin5, M[7]=-cos4 sin5, M[3]=-sin5 sin6, M[5]=sin5 cos6
  else{q4=near(atan2(-M[1]*k,-M[7]*k),now[3]);q6=near(atan2(-M[3]*k,M[5]*k),now[5])}
  for(const i of [3,5]){const v=i===3?q4:q6,L=limit[i];if(v>L[1]){if(i===3)q4-=2*PI;else q6-=2*PI}if(v<L[0]){if(i===3)q4+=2*PI;else q6+=2*PI}}
  const cost=abs(q4-now[3])+abs(q5-now[4])*1.5+abs(q6-now[5]);if(!best||cost<best.cost)best={q:[q1,q2,q3,q4,q5,q6],cost}
 }
 best.ok=ok&&best.q.every((v,i)=>v>=limit[i][0]-1e-6&&v<=limit[i][1]+1e-6);return best
}

// Ways to hold the hand, as matrices. yaw turns the whole hand about the vertical.
// ahead: fingers level. down: the wrist points at the floor, so the side hand is level.
export const poseOf={ahead:(yaw=0,roll=0,dip=0)=>mul(mul(rz(yaw),rx(-dip)),ry(roll)),down:(yaw=0,tip=0)=>mul(rz(yaw),rx(-PI/2+tip))};
// Where the wrist has to be for a hand to have the middle of a part at p.
export function wristFor(p,R,hand){const h=hands[hand],o=turn(R,[0,h.along,h.up]);return [p[0]-o[0],p[1]-o[1],p[2]-o[2]]}

// Ease in and out with no jerk at the ends, and its steepest slope.
export const ease=u=>u<=0?0:u>=1?1:u*u*u*(u*(u*6-15)+10),steepest=1.875;
// The least time a move between two sets of joints can take.
export const least=(a,b,scale=1)=>max(...a.map((v,i)=>abs(b[i]-v)*steepest/(speed[i]*scale)),.12);
export const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
// A drive along the rail: speed up, run, slow down. Returns 0 to 1 at time t of T.
export function along(d,t,T){
 const a=drive.accel,v=drive.speed,L=abs(d);if(L<1e-6)return 1;const quick=L<v*v/a?2*sqrt(L/a):L/v+v/a,k=quick/max(T,1e-6),s=min(max(t*k,0),quick);
 if(L<v*v/a){const h=quick/2;return s<h?a*s*s/2/L:1-a*(quick-s)*(quick-s)/2/L}
 const r=v/a;return s<r?a*s*s/2/L:s>quick-r?1-a*(quick-s)*(quick-s)/2/L:(v*r/2+v*(s-r))/L
}
export const driveTime=d=>{const L=abs(d),{accel:a,speed:v}=drive;return L<1e-6?0:L<v*v/a?2*sqrt(L/a):L/v+v/a};
