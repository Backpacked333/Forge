import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {model} from '../engine/load.js';
import {hall,words,bulb,mint,amber} from '../engine/forge.js';
import {machine} from '../engine/plant.js';
import {toSun,toEarth} from './moon-land.js';
// What FORGE would have on the Moon: a rover, a small mill in a drum of dry gas,
// an arm between them and a dish that looks at the Earth. White enamel, graphite
// and mint, like the hall. Metres, y up.
const V=(...a)=>new T.Vector3(...a),Up=V(0,1,0),std=(color,metalness,roughness,o)=>new T.MeshStandardMaterial({color,metalness,roughness,...o});
export const roverAt=V(1.75,0,.25),face0=Math.atan2(-.68,.73),homeAt=V(-1.95,0,-2.7),armAt=V(.62,0,-.78);
export const jammed=.62,facing=Math.atan2(toSun.x,toSun.z)-face0; // where the panel looks: stuck, and at the Sun
export async function makeOutside(ctx,land){
 const [{parts:O},{parts:P}]=await Promise.all([model('moon-out.glb'),model('part.glb')]),G=new T.Group();
 const enamel=std(0xc6d0d6,.04,.38),graphite=std(0x2b3840,.25,.46),steel=std(0xaab6bd,.85,.34),dark=std(0x10181d,.3,.42),cell=std(0x0d2330,.5,.22),state=bulb(amber,1.15),lit=bulb(mint,1.7),halo=bulb(mint,1.7),seatM=bulb(amber,1.15);
 const skin={alu:steel,steel,ground:steel,bright:steel,charcoal:graphite,oxide:graphite,rubber:dark,dark,lens:dark,paint:enamel,white:enamel,shell:enamel,cells:cell,headlamp:lit,beacon:lit,machined:std(0xd6dfe4,.75,.26),stone:graphite},gone={foil:1,silver:1,orange:1};
 const take=n=>{const o=O[n].clone(true),drop=[];o.position.set(0,0,0);o.traverse(m=>{if(!m.isMesh)return;const k=m.material.name;if(gone[k])drop.push(m);m.material=skin[k]||graphite;m.castShadow=m.receiveShadow=true});for(const m of drop)m.parent===null||m===o?m.visible=false:m.removeFromParent();return o};
 const box=(g,m,x,y,z,w,h,d,r=.02)=>{const o=new T.Mesh(r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;if(m===lit||m===state)o.castShadow=false;g.add(o);return o};
 const name=(g,h,x,y,z,turn=0,o={})=>{const w=words('FORGE',{h,flat:false,color:'#0d1b22',weight:800,...o});w.position.set(x,y,z);w.rotation.y=turn;g.add(w);return w};
 // The rover -----------------------------------------------------------------
 const rover=new T.Group();rover.add(take('rover'));G.add(rover);
 box(rover,enamel,0,.625,-.015,.8,.23,1.15,.035);for(const s of [-1,1]){box(rover,lit,s*.402,.565,-.015,.008,.018,1,0);name(rover,.13,s*.4025,.65,.1,s*Math.PI/2)}box(rover,lit,0,.565,.562,.7,.018,.008,0);
 box(rover,enamel,-.24,.87,-.45,.32,.26,.3,.03);box(rover,graphite,.26,.83,-.47,.28,.18,.26,.025);box(rover,lit,.26,.86,-.337,.22,.014,.006,0);
 const wheels=[[-.62,-.66],[.62,-.66],[-.62,.66],[.62,.66]].map(([x,z],i)=>{const w=take('wheel');w.position.set(x,.252,z);if(i%2)w.rotation.y=Math.PI;rover.add(w);return w});
 // The panel on its mast. The strip under it is amber while the bearing is stuck.
 const sail=take('sail');const mast=new T.Group();mast.position.set(0,1.08,.12);mast.add(sail);box(mast,state,0,.44,.03,1.26,.03,.03,0);rover.add(mast);
 const post=new T.Mesh(new T.CylinderGeometry(.0098,.0098,.32,24),steel);post.position.set(0,.9,.12);post.castShadow=true;rover.add(post);
 // The part at its foot: the same mount as in the first place.
 const mount=new T.Group();for(const n of ['mount','outer','inner','cage',...Array.from({length:9},(_,i)=>'ball'+i)]){const o=P[n].clone(true);o.traverse(m=>{if(m.isMesh){m.material=skin[m.material.name]||steel;m.castShadow=m.receiveShadow=true}});mount.add(o)}mount.position.set(0,.7605,.12);rover.add(mount);
 const ring=new T.Mesh(new T.RingGeometry(.0225,.0265,64).rotateX(-Math.PI/2),seatM);ring.position.set(0,.7895,.12);rover.add(ring);
 // Where the panel looks, and where the Sun is. Two short lights, one amber and one mint.
 const aim=m=>{const g=new T.Group(),a=new T.Mesh(new T.CylinderGeometry(.011,.011,1.25,10).rotateX(Math.PI/2).translate(0,0,.68),m),b=new T.Mesh(new T.ConeGeometry(.045,.14,20).rotateX(Math.PI/2).translate(0,0,1.36),m);g.add(a,b);g.position.set(0,1.52,.12);g.visible=false;rover.add(g);return g},toLook=aim(bulb(amber,1.15)),toLight=aim(bulb(mint,1.5));toLight.rotation.y=facing;
 const heading=V(Math.sin(face0),0,Math.cos(face0));let gone_=0;
 function drive(d){gone_=d;rover.position.copy(roverAt).addScaledVector(heading,d);const p=rover.position,h=(f,s)=>land.height(p.x+heading.x*f+heading.z*s,p.z+heading.z*f-heading.x*s),a=h(.66,-.62),b=h(.66,.62),c=h(-.66,-.62),e=h(-.66,.62);p.y=(a+b+c+e)/4-.012;rover.rotation.set(-((a+b)-(c+e))/2/1.32,face0,-((a+c)-(b+e))/2/1.24,'YXZ');for(const w of wheels)w.rotation.x=(w.rotation.y?-1:1)*d/.262;land.U.rolled.value.set(-.66,d-.64,0,0)}
 land.U.lane.value.set(roverAt.x,-roverAt.z,heading.x,-heading.z);
 // The drum. Its front is one big window, and behind it stands a FORGE mill. ------
 const home=new T.Group(),R=1.6,L=3.3;home.position.copy(homeAt);home.position.y=land.height(homeAt.x,homeAt.z);home.rotation.y=.16;G.add(home);
 const drum=new T.Group();drum.position.y=2.02;home.add(drum);
 const turned=(p,m)=>{const o=new T.Mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),96).rotateX(Math.PI/2),m);o.castShadow=o.receiveShadow=true;drum.add(o);return o};
 turned([[0,-L],[.75,-L+.02],[1.25,-L+.2],[1.5,-L+.5],[R,-L+.95],[R,0]],enamel);const inner=std(0x33434c,.1,.7,{side:T.DoubleSide});turned([[R-.13,0],[R-.13,-L+.7],[0,-L+.7]],inner);
 turned([[R-.13,.1],[R-.1,.13],[R+.06,.13],[R+.09,.1],[R+.09,-.1],[R+.01,-.12]],graphite);turned([[R-.045,.14],[R-.015,.14]],halo).castShadow=false;for(const z of [-1,-1.9])turned([[R+.005,z],[R+.02,z],[R+.02,z-.07],[R+.005,z-.07]],graphite);
 // Two sides of the same strip face the camera only from the front, so give it thickness.
 const hoop=new T.Mesh(new T.TorusGeometry(R-.03,.018,8,120),halo);hoop.position.z=.135;drum.add(hoop);
 box(drum,graphite,0,-.84,-1.35,2.6,.1,2.5,.02);box(drum,lit,0,-.785,-.12,2.35,.02,.02,0);for(const x of [-.72,.72])box(drum,bulb(0xdff2fa,2.2),x,1.18,-1.1,.06,.03,1.7,0);
 const mill=machine('cnc',0,-1.42);mill.root.scale.setScalar(.5);mill.root.position.y=-.79;drum.add(mill.root);
 const sign=new T.Group();sign.position.set(0,R+.2,-.1);box(sign,enamel,0,0,0,1.5,.34,.14,.03);box(sign,lit,0,-.13,.072,1.36,.016,.006,0);name(sign,.27,.02,.02,.0735);drum.add(sign);
 const glass=new T.Mesh(new T.CircleGeometry(R-.13,72),new T.MeshStandardMaterial({color:0x9fd8d2,transparent:true,opacity:.07,roughness:.04,metalness:0,depthWrite:false}));glass.position.z=.05;drum.add(glass);
 for(const [x,z] of [[-.95,-.35],[.95,-.35],[-.95,-2.4],[.95,-2.4]]){const o=new T.Mesh(new T.CylinderGeometry(.055,.055,1.6,16),graphite);o.position.set(x,.35,z);o.castShadow=true;home.add(o);const f=new T.Mesh(new T.CylinderGeometry(.2,.24,.08,24),graphite);f.position.set(x,.04,z);f.castShadow=true;home.add(f)}
 // The hatch the finished part comes out of.
 box(drum,enamel,1.5,-.95,-.42,.5,.42,.5,.04);box(drum,lit,1.5,-.8,-.165,.38,.018,.006,0);box(drum,dark,1.5,-.98,-.166,.34,.22,.01,.004);
 const lamp=new T.PointLight(0xe9f6ff,9,4.5,1.6);lamp.position.set(0,1,-.15);drum.add(lamp);drum.updateMatrixWorld(true);home.updateMatrixWorld(true);land.U.lampAt.value.copy(drum.localToWorld(V(0,-.3,.3)));
 // An arm to fit the part, the dish, a radiator and two more panels far off -------
 const arm=machine('arm',armAt.x,armAt.z);arm.root.scale.setScalar(.78);arm.root.position.y=land.height(armAt.x,armAt.z)-.02;G.add(arm.root);
 const dish=take('dish');dish.position.set(.35,1.5,-4.1);dish.rotation.y=.05;G.add(dish);
 const far=[[15,-44],[27,-58],[-24,-70]].map(([x,z])=>{const m=new T.Group(),b=take('sail');b.scale.setScalar(2.4);b.position.y=5.2;m.add(b);const q=new T.Mesh(new T.CylinderGeometry(.06,.09,7,10),steel);q.position.y=3.4;m.add(q);m.position.set(x,-3.2,z);m.rotation.y=facing+face0;m.traverse(o=>{o.castShadow=false});G.add(m);return m});
 // A line from the dish to the Earth. It widens as it goes, so it looks the same all the way.
 const from=dish.position.clone().add(V(0,.1,.05)),way=V().copy(toEarth),ray=new T.Mesh(new T.CylinderGeometry(4.2,.012,900,10,1,true).translate(0,450,0),new T.MeshBasicMaterial({color:new T.Color(mint).multiplyScalar(.75),transparent:true,opacity:.55,depthWrite:false}));ray.position.copy(from);ray.quaternion.setFromUnitVectors(Up,way);G.add(ray);
 const dot=new T.Mesh(new T.SphereGeometry(1,20,14),bulb(mint,2));dot.visible=ray.visible=false;G.add(dot);for(const o of [ray,dot,glass])o.castShadow=false;
 G.traverse(o=>{if(o.isMesh&&(o.material===lit||o.material===halo||o.material.isMeshBasicMaterial))o.castShadow=false;else if(o.isMesh&&o.parent!==ray&&o.receiveShadow===false&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});for(const m of far)m.traverse(o=>{o.castShadow=false});
 // The same things drawn as light only, for the moment we admit none of them is real.
 const uK={value:0},ink=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:uK},vertexShader:'varying vec3 vN,vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'varying vec3 vN,vP;uniform float k;void main(){float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP)));gl_FragColor=vec4(vec3(.12,.95,.8)*(.015+.5*pow(f,2.4))*k,1.);}'});
 // Close to the rover the drum would only stand behind the words. There it keeps its shadow and is not drawn.
 const blank=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),skins=new Map();let away=false;home.traverse(o=>{if(o.isMesh)skins.set(o,o.material)});
 const hide=on=>{if(on===away)return;away=on;for(const [o,m] of skins)o.material=on?blank:m;lamp.intensity=on?0:9};
 let ghost=null;const solid=[rover,home,arm.root,dish];
 function fadeOut(k){uK.value=k;if(k>0&&!ghost){ghost=new T.Group();for(const o of solid){o.updateMatrixWorld(true);o.traverseVisible(m=>{if(!m.isMesh||m.isInstancedMesh||m===glass||(skins.get(m)||m.material).map||!m.geometry.attributes.normal)return;const c=new T.Mesh(m.geometry,ink);c.matrixAutoUpdate=false;c.matrix.copy(m.matrixWorld);c.matrixWorldNeedsUpdate=true;c.frustumCulled=false;ghost.add(c)})}G.parent.add(ghost)}if(ghost){ghost.visible=k>0;if(k<=0){ghost.removeFromParent();ghost=null}}}
 drive(0);
 return {G,rover,mast,post,mount,ring,home,drum,mill,arm,dish,far,ray,dot,lamp,solid,drive,fadeOut,get driven(){return gone_},
  turn(a){mast.rotation.y=toLook.rotation.y=a;post.rotation.y=a},
  aims(on){toLight.visible=on;toLook.visible=on&&Math.abs(mast.rotation.y-facing)>.02},tip:(sun,out)=>(sun?toLight:toLook).localToWorld(out.set(0,0,1.43)),
  hide,glow:k=>{lamp.intensity=away?0:9*k},
  fitted(on){seatM.color.set(on?mint:amber).multiplyScalar(on?1.4:1.15)},free(on){state.color.set(on?mint:amber).multiplyScalar(on?1.4:1.15)},
  // u: how much of the way the message has gone, from the Earth to the dish.
  message(u){dot.visible=u!==null;if(u===null)return;const d=.4+6*(1-u)/(u*u+.012);dot.position.copy(from).addScaledVector(way,Math.min(880,d));dot.scale.setScalar(.07+.0062*d)},
  dispose(){ink.dispose();blank.dispose()}}
}
