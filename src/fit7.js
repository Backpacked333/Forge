// RX-5 demonstration section in millimetres. The functional axial gap and
// the shims are exaggerated together, keeping the displayed fit consistent.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos}=Math, V=(...v)=>new T.Vector3(...v);
const {lerp,smootherstep:s}=T.MathUtils, exaggeration=20;

export function createFit7(parent){
 const group=(p=parent,x=0,y=0,z=0)=>{let o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
 const root=group(),hub=group(root),cover=group(root),seat=group(root),probe=group(root);
 root.name='RX-5 • output bearing section';
 const M=(c,m=.75,r=.28)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide});
 const plain=c=>new T.MeshBasicMaterial({color:c,toneMapped:false,side:T.DoubleSide});
 const chrome=M(0xcedbe9,.94,.16),dark=M(0x1d2831,.65,.36),edge=M(0x51606c,.78,.25),
       ground=M(0x878f99,.85,.285),al=M(0xaabbcc,.78,.24),gold=M(0xd19755,.85,.23),
       pin=M(0xced7df,.88,.22),seal=M(0x101619,.16,.53),keeper=M(0x577286),
       ruby=M(0xd52b50,.24,.16),accent=plain(0x36e7da),white=plain(0xdde8e9);
 ruby.emissive.setHex(0x8d0734);
 const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
 const sphere=(p,m,x,y,z,r)=>mesh(p,new T.SphereGeometry(r,48,32),m,x,y,z);
 const bar=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const axial=(p,m,x,y,z,r,l,r2=r)=>{let o=mesh(p,new T.CylinderGeometry(r,r2,l,48),m,x,y,z);o.rotation.x=PI/2;return o};
 const rect=(a,b,l,h,ch=.08)=>[[a,l+ch],[a+ch,l],[b-ch,l],[b,l+ch],[b,h-ch],[b-ch,h],[a+ch,h],[a,h-ch]];
 // Analytic hatching follows the local meridian, including curved raceways.
 function hatch(base,direction=1,pitch=.53){
   const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{ink:{value:new T.Color(base)},pitch:{value:pitch},signD:{value:direction}},
   vertexShader:`varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec3 ink;uniform float pitch,signD;varying vec2 xy;
   void main(){
      float v=(xy.x+xy.y*signD)/pitch;
      float fw=max(.0001,fwidth(v));
      float lines=(1.-smoothstep(.04,.04+fw,abs(fract(v)-.5)))*(1.-smoothstep(.26,.62,fw));
      float grain=fract(sin(dot(floor(xy*29.),vec2(2.92,71.66)))*537.93);
      gl_FragColor=vec4(ink*(.94+grain*.055+.09*sin(.43*xy.x+.24*xy.y)-.46*lines),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`});return mat
 }
 const mCover=hatch(0xbbc6d1,1,.71),mBody=hatch(0x8095a3,-1,.72),mInner=hatch(0x677988,1,.51),
   mOuter=hatch(0x596e7e,-1,.51),mShaft=hatch(0x3c4c58,-1,.69),mSpacer=hatch(0xa87342,1,.39);
 const outline=new T.LineBasicMaterial({color:0x1e2a30});
 // Open the front half. The exposed silhouette is a real section, not a mask.
 function solid(g,profile,material,section){
   const path=profile.map(([x,y])=>new T.Vector2(x,y));
   mesh(g,new T.LatheGeometry([...path,path[0]],132,PI/2,PI),material);
   for(const sign of [-1,1]){
     let face=path.map(p=>new T.Vector2(sign*p.x,p.y));
     mesh(g,new T.ShapeGeometry(new T.Shape(face)),section,0,0,.0006);
     const l=new T.LineLoop(new T.BufferGeometry().setFromPoints(face.map(p=>V(p.x,p.y,.004))),outline);g.add(l);
   }
 }
 // Ground shaft and inner-ring shoulder. Nominal shaft diameter 25 mm.
 solid(hub,[[8,-23.96],[10,-23.96],[10,-18.75],[14.9,-18.75],[15.21,-18.44],[15.21,-12.31],[14.9,-12],[12.5,-12],[12.5,15.5],[12.15,15.85],[8.35,15.85],[8,15.5]],ground,mShaft);
 solid(hub,rect(7.35,8,-2,15.96,.04),dark,edge);
 solid(hub,rect(8.22,11.82,15.85,16,.04),dark,edge);
 const radius=17.75,ballR=3.03,raceR=3.065;
 function race(sign){
    const r=radius+sign*2.045,edgeR=radius+sign*5.25;
    const a=Math.acos(2.045/raceR);
    const profile=[[edgeR,-.37],[edgeR-sign*.37,0],[r+sign*.18,0],[r,-.18],[r,-.94],[r+sign*.28,-1.02],[r+sign*.28,-1.32],[r,-1.38]];
    for(let i=0;i<=32;i++){let theta=lerp(a,-a,i/32);profile.push([radius+sign*raceR*cos(theta),-6+raceR*sin(theta)])}
    profile.push([r,-10.62],[r+sign*.28,-10.68],[r+sign*.28,-10.98],[r,-11.06],[r,-11.82],[r+sign*.18,-12],[edgeR-sign*.37,-12],[edgeR,-11.63]);
    solid(hub,profile,chrome,sign>0?mOuter:mInner)
 }
 race(1);race(-1);
 // Curved retainer and ball pockets behind the exposed section.
 for(let i=0;i<7;i++){
    const a=(i+.085)*PI/7,x=radius*cos(a),z=-radius*sin(a);
    sphere(hub,chrome,x,-6,z,ballR);
    const frame=group(hub,x,-6,z);frame.rotation.y=a;
    const cage=mesh(frame,new T.TorusGeometry(3.26,.27,12,48),gold);cage.rotation.y=PI/2;
    const link=group(hub,radius*cos(a+PI/14),-6,-radius*sin(a+PI/14));link.rotation.y=a+PI/14;
    bar(link,gold,0,0,0,.48,2.96,1.82);
    for(const dir of [-1,1])sphere(link,gold,dir*.25,0,0,.35)
 }
 solid(hub,rect(15.74,19.73,-10.95,-10.62),keeper,mInner);
 // Section through the output boss and retainer. The land and the
 // 57.1 mm OD register match the exploded assembly in reducer7.
 solid(hub,[[20.4,-17],[28.3,-17],[28.3,-11],[58.88,-11],[59,-10.88],[59,-6.5],[58.93,-6.5],[58.93,-4.15],[58.78,-4],[44.7,-4],[44.7,-6.5],[31.4,-6.5],[31.4,-4],[28.55,-4],[28.55,-.3],[28.29,-.04],[23.24,-.04],[23.05,-.23],[23.05,-12],[20.6,-12],[20.4,-12.2]],al,mBody);
 const stop=group(hub);
 solid(stop,rect(23.06,28.52,0,1,.043),ground,mBody);
 solid(cover,rect(16.05,28.55,0,3.6,.29),al,mCover);
 solid(cover,rect(12.8,16,.39,4,.24),seal,edge);
 solid(cover,rect(16,17.02,3.58,3.77,.044),dark,edge);
 solid(cover,rect(17.12,17.70,3.6,3.63,.012),accent,accent);
 for(let r of [21.22,24.32,25.02,25.41,26.08]){
    solid(cover,rect(r,r+.1,3.60,3.613,.002),dark,edge)
 }
 const shimBody=M(0x007864,.54,.29),shimFace=hatch(0x19e9bc,-1,.155);
 solid(seat,rect(20,23,0,1,.018),shimBody,shimFace);
 // Ruby-tipped comparator extends into the exposed meridian. Its carrier
 // sweeps laterally once the stylus clears the measurement faces.
 sphere(probe,ruby,0,0,0,.47);
 axial(probe,pin,0,0,2.39,.19,4.1);
 axial(probe,chrome,0,0,4.82,.51,.78,.2);
 axial(probe,dark,0,0,5.78,.55,1.15);
 axial(probe,chrome,0,0,6.75,.91,.84,.55);
 axial(probe,keeper,0,0,7.9,.95,1.5);
 axial(probe,accent,0,0,8.42,.97,.13);
 axial(probe,ground,0,0,8.97,1.05,.6);
 bar(probe,dark,7.5,0,10.65,17.6,2.72,2.75);
 bar(probe,edge,7.7,.12,12.06,15,1.92,.18);
 bar(probe,accent,1.5,.2,12.18,1.81,.22,.12);
 for(let j=0;j<19;j++)bar(probe,white,3.1+j*.55,.57,12.17,.052,j%5?.36:.77,.072);
 for(let j of [-.67,15])axial(probe,chrome,j,0,12.08,.24,.25);
 // Instrument leaders animate between contact surfaces. In interference,
 // the cover bottoms out on the shim; the lower witness is its nominal seat.
 const witness=group(root),reading=plain(0x5cffe0),fade=plain(0x0e2530);
 const lines=[];
 for(const side of [-1,1]){
    const line=group(witness);
    const span=bar(line,reading,0,0,0,1,.042,.032);
    const backing=bar(line,fade,0,0,-.044,1,.115,.028);
    bar(line,fade,0,side*1.56,-.044,.12,2.64,.02);
    bar(line,reading,0,side*1.56,0,.053,2.64,.02);
    const arrow=mesh(line,new T.ConeGeometry(.24,.65,3),reading,0,side*.34,.032);arrow.rotation.z=side<0?0:PI;
    lines.push({side,line,span,backing})
 }
 const stripe=group(root);
 for(let i=0;i<17;i++)bar(stripe,reading,20+i*.52,0,.048,.29,.047,.038);
 const anchors={bearing:V(21.94,-6,.18),shim:V(),cover:V(),gap:V()};
 // Batch opaque triangle geometry within each independently moving object.
 for(let body of [hub,seat,cover,probe,stripe]){
    body.updateWorldMatrix(true,true);
    let sets=new Map(),inverse=body.matrixWorld.clone().invert();
    body.traverse(o=>{
      if(!o.isMesh)return;
      if(body===hub&&(o.parent===stop))return;
      const mat=o.material;
      if(!sets.has(mat))sets.set(mat,[]);
      sets.get(mat).push(o)
    });
    for(const [mat,parts] of sets){
      if(parts.length<=1)continue;
      const all=parts.map(o=>{
        let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
        q.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
        o.removeFromParent();o.geometry.dispose();return q
      });
      mesh(body,mergeGeometries(all),mat);
      all.forEach(o=>o.dispose())
    }
 }
 function update({p=0,t=0,gap=.19,shim=.15,trialShim=.20}={}){
    const stock=p>=.30&&p<.65;
    const size=stock?trialShim:shim;
    const valid=Number.isFinite(size)&&size>0;
    const trial=stock?s(p,.30,.48):valid?s(p,.65,.90):0;
    const h=gap*exaggeration,d=valid?size*exaggeration:0;
    const residual=+(gap-(size||0)).toFixed(6);
    const pass=residual>=.03&&residual<=.07;
    const ink=!valid||p<.30?0x7ecfea:pass?0x16e5bd:residual<0?0xff5342:0xffb146;
    // Lift the retainer clear of the shaft before withdrawing a whole
    // annular shim. The cover stays out until the replacement is seated.
    const lift=22*(s(p,.30,.352)-s(p,.415,.48)+s(p,.575,.611)-s(p,.816,.90));
    const rise=19*(1-s(trial,.30,.67)+(stock?s(p,.614,.65):0));
    let lidY=h+lift+Math.max(0,d-h)*s(trial,.68,1);
    stop.position.y=-.04;stop.scale.y=h+.04;
    cover.position.y=lidY;
    seat.visible=valid&&trial>=.285&&(!stock||p<.648);
    seat.position.y=rise;seat.scale.y=Math.max(.01,d);
    shimBody.color.setHex(ink);shimBody.color.multiplyScalar(.63);shimFace.uniforms.ink.value.setHex(ink);
    const travel=1-s(p,.004,.078)+s(p,.221,.295);
    probe.position.set(21.33+19*s(travel,.42,1),lerp(.47,h-.47,s(p,.10,.185)),-.84+6*s(travel,0,.42));
    probe.visible=p<.295;
    const posed=valid&&(stock?p>=.472&&p<.578:p>=.894);
    witness.visible=(p>=.063&&p<=.252)||posed||(!valid&&p>.65);
    const a=posed?Math.min(h,d):0,b=posed?Math.max(h,d):h;
    const x=25.48;
    for(const {side,line,span,backing} of lines){
       line.position.set(x,side<0?a:b,.23);
       const len=x-22.54;
       for(let o of [span,backing]){o.scale.x=len+.51;o.position.x=-len*.5+.255}
    }
    reading.color.setHex(posed?ink:0x50eaff);
    stripe.visible=posed&&d>h;stripe.position.y=h;
    anchors.shim.set(21.34,seat.visible?rise+d*.5:h*.5,.26);
    anchors.cover.set(23.1,lidY+2.45,.15);
    anchors.gap.set(x,(a+b)*.5,.25);
    return {trial:stock,thickness:seat.visible?size:null,reading:posed?residual:null,accepted:posed&&pass}
 }
 function view(p=0){
    const zoom=s(p,0,.22),detail=s(p,.3,.50)*(1-s(p,.56,.66))+s(p,.73,.96);
    const theta=.44-.64*zoom+.29*detail,dist=63-21*zoom-14*detail;
    const target=V(16.25+4.95*zoom+.34*detail,-.6+1.54*zoom+1.4*detail,0);
    const eye=target.clone().add(V(sin(theta),.235-.225*detail,cos(theta)).normalize().multiplyScalar(dist));
    return {eye,target}
 }
 update();
 return {root,anchors,update,view,exaggeration}
}
