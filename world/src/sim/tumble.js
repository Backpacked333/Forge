// Boxes that fly, hit the floor and come to rest. Each corner that sinks into
// something is pushed back out with a hit and some rubbing. One unit is 10 cm.
export const G=98.1;
// ground(x,y,z,out) writes depth and the direction out of whatever is there; depth <= 0 is air.
export function makeTumble(n,half,ground,{bounce=.28,rub=.42}={}){
 const p=new Float32Array(n*3),q=new Float32Array(n*4),v=new Float32Array(n*3),w=new Float32Array(n*3),state=new Uint8Array(n),calm=new Float32Array(n),hits=new Float32Array(n);
 const [a,b,c]=half,I=[(b*b+c*c)/3,(a*a+c*c)/3,(a*a+b*b)/3],corners=[];for(const x of [-a,a])for(const y of [-b,b])for(const z of [-c,c])corners.push([x,y,z]);
 const R=new Float64Array(9),out={d:0,x:0,y:1,z:0};
 const basis=i=>{const x=q[i*4],y=q[i*4+1],z=q[i*4+2],s=q[i*4+3];R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*s);R[2]=2*(x*z+y*s);R[3]=2*(x*y+z*s);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*s);R[6]=2*(x*z-y*s);R[7]=2*(y*z+x*s);R[8]=1-2*(x*x+y*y)};
 // Turn a push into a change of spin: into the box's own frame, divide, and back.
 const spin=(tx,ty,tz)=>{const l=(R[0]*tx+R[3]*ty+R[6]*tz)/I[0],m=(R[1]*tx+R[4]*ty+R[7]*tz)/I[1],o=(R[2]*tx+R[5]*ty+R[8]*tz)/I[2];return [R[0]*l+R[1]*m+R[2]*o,R[3]*l+R[4]*m+R[5]*o,R[6]*l+R[7]*m+R[8]*o]};
 function one(i,dt){
  const P=i*3,Q=i*4;v[P+1]-=G*dt;for(let k=0;k<3;k++)p[P+k]+=v[P+k]*dt;
  const x=q[Q],y=q[Q+1],z=q[Q+2],s=q[Q+3],wx=w[P]*dt/2,wy=w[P+1]*dt/2,wz=w[P+2]*dt/2;
  q[Q]=x+wx*s+wy*z-wz*y;q[Q+1]=y+wy*s+wz*x-wx*z;q[Q+2]=z+wz*s+wx*y-wy*x;q[Q+3]=s-wx*x-wy*y-wz*z;
  const L=Math.hypot(q[Q],q[Q+1],q[Q+2],q[Q+3]);for(let k=0;k<4;k++)q[Q+k]/=L;basis(i);let touching=0;
  for(const [cx,cy,cz] of corners){
   const rx=R[0]*cx+R[1]*cy+R[2]*cz,ry=R[3]*cx+R[4]*cy+R[5]*cz,rz=R[6]*cx+R[7]*cy+R[8]*cz;ground(p[P]+rx,p[P+1]+ry,p[P+2]+rz,out);if(out.d<=0)continue;touching++;
   const nx=out.x,ny=out.y,nz=out.z,ux=v[P]+w[P+1]*rz-w[P+2]*ry,uy=v[P+1]+w[P+2]*rx-w[P]*rz,uz=v[P+2]+w[P]*ry-w[P+1]*rx,un=ux*nx+uy*ny+uz*nz;
   const push=Math.min(out.d,.5)*.35;p[P]+=nx*push;p[P+1]+=ny*push;p[P+2]+=nz*push;if(un>=0)continue;
   const kick=(dx,dy,dz)=>{const t=spin(ry*dz-rz*dy,rz*dx-rx*dz,rx*dy-ry*dx);return {t,k:1+dx*(t[1]*rz-t[2]*ry)+dy*(t[2]*rx-t[0]*rz)+dz*(t[0]*ry-t[1]*rx)}},give=(j,dx,dy,dz,t)=>{v[P]+=j*dx;v[P+1]+=j*dy;v[P+2]+=j*dz;w[P]+=j*t[0];w[P+1]+=j*t[1];w[P+2]+=j*t[2]};
   const N=kick(nx,ny,nz),j=-(1+(un<-3?bounce:0))*un/N.k;give(j,nx,ny,nz,N.t);if(-un>hits[i])hits[i]=-un;
   let tx=ux-un*nx,ty=uy-un*ny,tz=uz-un*nz;const l=Math.hypot(tx,ty,tz);if(l>1e-4){tx/=-l;ty/=-l;tz/=-l;const T=kick(tx,ty,tz);give(Math.min(rub*j,l/T.k),tx,ty,tz,T.t)}
  }
  if(touching){const d=Math.exp(-dt*3.2);for(let k=0;k<3;k++){w[P+k]*=d;v[P+k]*=Math.exp(-dt*.8)}}
  const e=Math.hypot(v[P],v[P+1],v[P+2])+Math.hypot(w[P],w[P+1],w[P+2])*.6;if(touching&&e<2.6){calm[i]+=dt;if(calm[i]>.16){state[i]=2}}else calm[i]=0
 }
 return {p,q,v,w,state,hits,
  set(i,x,y,z){p.set([x,y,z],i*3);q.set([0,0,0,1],i*4);v.fill(0,i*3,i*3+3);w.fill(0,i*3,i*3+3);state[i]=0;calm[i]=hits[i]=0},
  throw(i,vel,turn){v.set(vel,i*3);w.set(turn,i*3);state[i]=1},
  step(dt){const k=Math.max(1,Math.ceil(dt*150));let live=0;for(let i=0;i<n;i++){if(state[i]!==1)continue;live++;for(let s=0;s<k&&state[i]===1;s++)one(i,dt/k)}return live}}
}
// The floor of vises: flat, with a block-shaped lump at every place on the grid.
export const field={n:20,dx:3.2,dz:3.2,rx:.62,rz:1.1,top:.695,base:.63};
export const spot=(i,j)=>[(i-9.5)*field.dx,(9.5-j)*field.dz];
export function floorOf400(x,y,z,o){
 o.d=-y;o.x=0;o.y=1;o.z=0;const i=Math.round(x/field.dx+9.5),j=Math.round(9.5-z/field.dz);if(i<0||j<0||i>19||j>19)return;
 const [cx,cz]=spot(i,j),ax=field.rx-Math.abs(x-cx),az=field.rz-Math.abs(z-cz),up=field.top-y;if(ax<=0||az<=0||up<=0)return;
 if(up<.3||(up<ax&&up<az)){o.d=up}else if(ax<az){o.d=ax;o.x=x>cx?1:-1;o.y=0}else{o.d=az;o.z=z>cz?1:-1;o.y=0}
}
const luck=(n,k)=>{const s=Math.sin(n*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)},span=(n,k,a,b)=>a+(b-a)*luck(n,k);
// How a block leaves its vise. The cutter drags along the jaws, then lifts.
export function leave(g){
 const n=g.n,way=luck(n,1)<.62?1:-1;
 if(g.ends==='slides')return [[way*span(n,2,10,24),span(n,3,5,13),span(n,4,-7,7)],[span(n,5,-4,4),way*span(n,6,-16,-4),span(n,7,-7,3)*way]];
 if(g.ends==='tips')return [[way*span(n,2,5,17),span(n,3,17,34),span(n,4,-10,16)],[span(n,5,-13,13),span(n,6,-6,6),-way*span(n,7,8,22)]];
 return [[way*span(n,2,2,6),span(n,3,9,14),span(n,4,-3,4)],[span(n,5,-5,5),span(n,6,-4,4),span(n,7,-4,4)]]
}
