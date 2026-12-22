// Metal removal on a grid. Each cell keeps the height left, a small sideways
// shift that puts its corner exactly on the cutter's edge, and the phase of the
// mark the cutter left. mark holds chatter, whether the metal is fresh (255 flat,
// 128 sloped, 0 never cut) and which way the nearest wall faces. Millimetres, z up, the part's base at z = 0.
export const tools={
 face:{r:24.5,teeth:5,len:0},rough:{r:5,teeth:3},corner:{r:5,tip:4.3,teeth:3},fine:{r:2,teeth:3},drill8:{r:4.2,teeth:2,drill:1},drill5:{r:2.5,teeth:2,drill:1},groove:{r:.7,teeth:2},chamfer:{r:1.5,tip:.2,teeth:4}
};
export const blank={x:58,y:46,top:29,bottom:-8};
export function makeStock(pitch=.2){
 const nx=Math.round(2*blank.x/pitch)+1,ny=Math.round(2*blank.y/pitch)+1,n=nx*ny,cell=new Float32Array(n*4),mark=new Uint8Array(n*4);
 const dirty={x0:0,x1:nx-1,y0:0,y1:ny-1};
 const S={pitch,nx,ny,cell,mark,dirty,removed:0,reset(){for(let i=0;i<n;i++){cell[i*4]=blank.top;cell[i*4+1]=cell[i*4+2]=0;cell[i*4+3]=(i%nx)*pitch/3.1;mark[i*4]=0;mark[i*4+1]=0;mark[i*4+2]=mark[i*4+3]=128}S.removed=0;touch(0,nx-1,0,ny-1)},height:(x,y)=>{const i=Math.round((x+blank.x)/pitch),j=Math.round((y+blank.y)/pitch);return i<0||j<0||i>=nx||j>=ny?blank.bottom:cell[(j*nx+i)*4]}};
 function touch(x0,x1,y0,y1){dirty.x0=Math.min(dirty.x0,x0);dirty.x1=Math.max(dirty.x1,x1);dirty.y0=Math.min(dirty.y0,y0);dirty.y1=Math.max(dirty.y1,y1)}
 // Sweep the cutter from a to b. run is how far it has travelled on this line,
 // wave the size of any chatter in mm, beat its pitch. Returns mm³ removed.
 S.sweep=(name,ax,ay,bx,by,z,run=0,{feed=.5,wave=0,beat=1.6}={})=>{
  const t=tools[name],r=t.r,tip=t.tip??r,dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy),ux=L?dx/L:1,uy=L?dy/L:0,band=pitch*.62,R=r+band+wave;
  const x0=Math.max(0,Math.ceil((Math.min(ax,bx)-R+blank.x)/pitch)),x1=Math.min(nx-1,Math.floor((Math.max(ax,bx)+R+blank.x)/pitch)),y0=Math.max(0,Math.ceil((Math.min(ay,by)-R+blank.y)/pitch)),y1=Math.min(ny-1,Math.floor((Math.max(ay,by)+R+blank.y)/pitch));
  if(x0>x1||y0>y1)return 0;let gone=0;
  const face=(k,cx,cy,at)=>{const tilt=wave?wave*3.9/beat*Math.cos(at*6.2832/beat):0;let a=-cx+tilt*ux,b=-cy+tilt*uy;const m=Math.hypot(a,b);mark[k+2]=128+127*a/m;mark[k+3]=128+127*b/m};
  for(let j=y0;j<=y1;j++){const py=j*pitch-blank.y-ay;for(let i=x0;i<=x1;i++){
   const px=i*pitch-blank.x-ax,s=px*ux+py*uy,u=s<0?0:s>L?L:s,ex=px-u*ux,ey=py-u*uy,d=Math.hypot(ex,ey);if(d>R)continue;
   const at=run+s,rr=wave?r+wave*Math.sin(at*6.2832/beat):r,k=(j*nx+i)*4,h=cell[k];
   if(d<=rr){
    const lateral=-px*uy+py*ux,c=wave?wave*.16*Math.sin((at+Math.sqrt(Math.max(0,r*r-lateral*lateral)))*6.2832/beat):0,to=z+(d>tip?d-tip:0)+c;
    if(h>to+1e-4){gone+=h-to;cell[k]=to;const q=rr-d;if(q<band&&d>.01&&tip>=r){cell[k+1]=ex/d*q;cell[k+2]=ey/d*q;face(k,ex/d,ey/d,at)}else{cell[k+1]=cell[k+2]=0;mark[k+2]=mark[k+3]=128}
     cell[k+3]=(at-Math.sqrt(Math.max(0,r*r-lateral*lateral)))/feed;mark[k]=wave?Math.min(255,wave*1400):0;mark[k+1]=d>tip?128:255}
    // Already at this depth, but the wall has moved on.
    else if(h>z-1e-4&&h<=to+1e-4&&d<rr-band&&tip>=r){cell[k+1]=cell[k+2]=0;mark[k+2]=mark[k+3]=128}
   }else if(h>z+.02&&tip>=r&&d>.01){const q=d-rr;if(q<band){cell[k+1]=-ex/d*q;cell[k+2]=-ey/d*q;face(k,ex/d,ey/d,at)}}
  }}
  touch(x0,x1,y0,y1);gone*=pitch*pitch;S.removed+=gone;return gone
 };
 S.clean=()=>{dirty.x0=nx;dirty.x1=-1;dirty.y0=ny;dirty.y1=-1};
 S.reset();return S
}
// The path as one list of moves with times, so the cut can be played, stopped
// or jumped. Links between lines lift clear and drop back in.
export function makeRun(ops,safe=34){
 const moves=[];let at=[-90,0,safe],t=0;const go=(p,feed,cut,o)=>{const L=Math.hypot(p[0]-at[0],p[1]-at[1],p[2]-at[2]);if(L<1e-6)return;const dur=L/(feed/60);moves.push({a:at,b:p,t,dur,cut,op:o,L});t+=dur;at=p};
 ops.forEach((o,k)=>{for(const l of o.lines){
  const x=l[0],y=l[1],near=Math.hypot(at[0]-x,at[1]-y)<(o.tool==='fine'?2.2:4.2)&&Math.abs(at[2]-o.z)<.01;
  if(!near){go([at[0],at[1],Math.max(safe,at[2])],14000,0,k);go([x,y,safe],14000,0,k)}
  go([x,y,o.z],o.plunge||/drill/.test(o.tool)?o.feed:Math.min(6000,o.feed*2),1,k);let run=0;for(let i=2;i<l.length;i+=2){const n=moves.length;go([l[i],l[i+1],o.z],o.feed,1,k);if(moves.length>n){moves.at(-1).run=run;run+=moves.at(-1).L}}
 }});
 go([at[0],at[1],safe+30],14000,0,ops.length-1);return {moves,total:t}
}
