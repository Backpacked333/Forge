import * as T from 'three';

// What polished metal sees inside the cell's building: a dark roof, two long
// rows of lamps, a wall of windows behind the mills and a pale floor. Paint and
// steel get their shape from the gaps between these lights, not from fill.
export function hallLight(rend){
 const sc=new T.Scene(),mats=[];
 const panel=(color,power,w,h,x,y,z,rx=0,ry=0)=>{
  const m=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide});mats.push(m);
  const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.rotation.set(rx,ry,0);sc.add(p)
 };
 const flat=Math.PI/2;
 panel(0x20272b,1,40,30,0,5.6,0,flat);panel(0x5d6468,1,40,30,0,-1.4,0,flat);
 panel(0x2b3338,1,40,8,0,2,-9);panel(0x2c3134,1,40,8,0,2,12);
 for(const s of [-1,1])panel(0x272d31,1,30,8,s*15,2,0,0,flat);
 for(const z of [-1.6,2.4,6.2])for(let i=-3;i<=3;i++)panel(0xf4fbff,15,3.1,.34,i*4,5.2,z,flat);
 for(let i=-5;i<=5;i++)panel(0xbfd6ea,1.7,2.1,1.7,i*2.6,3.5,-8.9);
 panel(0xffd9ac,5,3.4,4.4,-14.8,2.1,5,0,flat);panel(0x7fe9d6,1.1,.3,5,14.8,1.6,-3,0,flat);
 const g=new T.PMREMGenerator(rend),env=g.fromScene(sc,.008,.1,60).texture;
 g.dispose();sc.traverse(o=>o.geometry?.dispose());for(const m of mats)m.dispose();
 return env
}
