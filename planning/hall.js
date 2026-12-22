// Back-of-house service bridge, insulated facade and the open slab perimeter.
// All elements obscuring the rear sightline are contained by one visibility group.
export function hall(ctx, parent) {
  const {T, box, cyl, group, mat, tube} = ctx;
  const back=group(parent);
  back.name='Structure • north service elevation';
  back.userData.rigid=true;
  const frame=mat(0x28394a,.68,.32), seal=mat(0x0e1b29,.32,.57),
        enamel=mat(0x465b70,.48,.53), graphite=mat(0x233347,.46,.49),
        skin=mat(0x374e63,.58,.44), steel=mat(0x879caf,.76,.31),
        bright=mat(0xbdcdd7,.58,.37), alu=mat(0x728496,.64,.41),
        ink=mat(0x121f2d,.36,.4), navy=mat(0x203045,.46,.35),
        ochre=mat(0xf6ac31,.34,.38), petrol=mat(0x227991,.45,.32),
        cool=mat(0xd8f8ff,.14,.22,1.28), orange=mat(0xffac49,.2,.29,.75),
        status=mat(0x38edc0,.09,.33,1.4);
  const plate=(x,y,z,w,h,d,m,r=0)=>box(back,x,y,z,w,h,d,m,r);
  const pipe=(x,y,z,r,len,m)=>{const o=cyl(back,x,y,z,r,len,m,12);o.rotation.z=Math.PI/2;return o};
  const disc=(x,y,z,r,len,m,s=32)=>{const o=cyl(back,x,y,z,r,len,m,s);o.rotation.x=Math.PI/2;return o};
  const beam=(x1,y1,z1,x2,y2,z2,w,d,m)=>{
    const v=new T.Vector3(x2-x1,y2-y1,z2-z1);
    const b=plate((x1+x2)*.5,(y1+y2)*.5,(z1+z2)*.5,w,v.length(),d,m);
    b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return b;
  };
  // Light behind reeded clerestory glass. Noise and cloud shapes are fixed so the
  // extrusion can be batched and viewed offline with no external environment map.
  function clerestory() {
    const w=640,h=192,b=new Uint8Array(w*h*4);
    let seed=375345;
    const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const rooftops=Array.from({length:40},()=>noise()*.28+.04);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const u=i/w,v=j/h,at=4*(j*w+i);
      const sil=(a)=>Math.min(1,Math.max(0,(a-v)*12+.5));
      const cloud=7*Math.sin(23*u+7*v)+3*Math.cos(49*u-4*v);
      const shadow=1-.42*Math.exp(-v*10)-.17*Math.exp((v-1)*18)
        -.13*Math.pow(Math.abs(2*u-1),18);
      const grain=5*(noise()-.5)+3*Math.cos(u*2*Math.PI*110);
      const n=grain+cloud-22*sil(rooftops[Math.floor(u*40)])-10*sil(.17+.08*Math.cos(u*20));
      for(let k=0;k<3;k++) b[at+k]=Math.max(0,Math.min(255,([156,200,226][k]-[76,54,37][k]*v+n)*shadow));
      b[at+3]=255;
    }
    const t=new T.DataTexture(b,w,h,T.RGBAFormat);
    t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;
    t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
    return new T.MeshBasicMaterial({map:t,toneMapped:false});
  }
  const glazing=clerestory();
  // Insulated spandrels with a recessed plinth and steel column returns.
  plate(0,2.84,-10.09,30.92,5.68,.20,seal);
  plate(0,.22,-9.87,30.96,.44,.30,frame);
  plate(0,.41,-9.70,30.96,.07,.065,alu);
  const posts=[-15.28,-11.20,-7.16,-3.12,3.12,7.16,11.20,15.28];
  for(let i=0;i<posts.length;i++){
    const x=posts[i];
    plate(x,2.815,-9.78,.13,5.63,.39,frame);
    plate(x,2.815,-9.575,.25,5.63,.068,alu);
    plate(x,2.81,-9.532,.141,5.62,.036,frame);
    plate(x,.25,-9.73,.34,.5,.50,skin);
    plate(x,.075,-9.72,.43,.15,.66,frame);
    plate(x,5.52,-9.70,.37,.31,.61,frame);
    if(i===0)continue;
    const mid=(posts[i]+posts[i-1])*.5, width=x-posts[i-1]-.18;
    for(let p=0;p<4;p++){
      plate(mid,.75+p*.646,-9.908,width,.627,.148,p%2?skin:enamel);
    }
    if(i===4||i===1||i===7)continue;
    const glassW=width-.24;
    plate(mid,4.28,-9.93,width,2.62,.08,frame);
    const pane=new T.Mesh(new T.PlaneGeometry(glassW,2.26),glazing);
    pane.position.set(mid,4.205,-9.855);
    // Starting opposite panes at different UVs avoids a mirrored seam.
    if(i%2===0) {
      const uv=pane.geometry.attributes.uv;
      for(let u=0;u<uv.count;u++)uv.setX(u,1-uv.getX(u));
    }
    back.add(pane);
    for(let p=0;p<=5;p++){
      const xx=mid+(p/5-.5)*glassW;
      plate(xx,4.21,-9.80,(p===0||p===5) ? .08 : .038,2.31,.09,frame);
    }
    for(const y of [3.1,4.69,5.32])plate(mid,y,-9.79,width-.06,.056,.12,frame);
    plate(mid,3.09,-9.77,width-.075,.098,.24,steel);
    // Lower runs are kept clear of the lift gate in the center bay.
    const odd=i%2===1;
    const bx=mid+(odd?.93:-.93);
    plate(bx,1.28,-9.62,1.23,1.66,.38,graphite,.025);
    for(const a of [-1,1]){
      const cx=bx+a*.295;
      plate(cx,1.29,-9.408,.569,1.57,.043,alu,.014);
      plate(cx+a*.194,1.24,-9.366,.032,.24,.057,ink);
      for(let g=0;g<4;g++)plate(cx,.66+.054*g,-9.376,.373,.022,.022,frame);
      plate(cx,1.915,-9.376,.31,.118,.023,graphite);
      plate(cx-.094,1.914,-9.36,.046,.032,.019,status);
      plate(cx+.04,1.914,-9.36,.133,.012,.019,bright);
    }
    for(let a=-1;a<=1;a++)cyl(back,bx+a*.22,2.36,-9.665,.041,.52,steel,10);
    const vv=mid+(odd?-.78:.78);
    plate(vv,1.18,-9.735,1.57,1.02,.2,frame);
    plate(vv,1.18,-9.606,1.465,.89,.12,seal);
    for(let n=0;n<8;n++)plate(vv,.811+n*.105,-9.543,1.4,.043,.089,alu).rotation.x=.36;
  }
  for(const s of [-1,1]){
    pipe(s*7.41,2.48,-9.368,.069,8.86,steel);
    pipe(s*7.41,2.27,-9.368,.047,8.86,petrol);
    for(let n=0;n<5;n++){
      let p=s*(3.51+n*1.82);
      plate(p,2.37,-9.44,.062,.42,.30,frame);
      pipe(p,2.48,-9.363,.088,.095,frame);
      pipe(p,2.27,-9.363,.059,.095,steel);
    }
    tube(back,[[s*2.98,2.48,-9.368],[s*2.69,2.48,-9.368],[s*2.48,2.32,-9.368],[s*2.48,2,-9.368],[s*2.48,.25,-9.368]],.069,steel);
    tube(back,[[s*2.98,2.27,-9.368],[s*2.85,2.27,-9.368],[s*2.75,2.12,-9.368],[s*2.75,.25,-9.368]],.047,petrol);
    // Two forced-extract housings, with concentric shroud, blade roots and guard.
    const x=s*13.57;
    plate(s*13.27,4.25,-9.9,3.86,2.65,.14,skin);
    plate(x,4.18,-9.66,2.63,2.62,.34,frame,.055);
    disc(x,4.18,-9.466,1.206,.129,alu,48);
    disc(x,4.18,-9.381,1.13,.057,seal,48);
    for(let k=0;k<9;k++){
      const a=k*Math.PI*2/9+s*.3;
      const blade=group(back,x,4.18,-9.27);blade.rotation.z=a;
      const piece=box(blade,.079,.565,0,.293,.890,.054,skin);
      piece.rotation.z=-.22;piece.rotation.y=.56;
    }
    disc(x,4.18,-9.177,.29,.18,frame);
    disc(x,4.18,-9.077,.21,.05,steel);
    disc(x,4.18,-9.042,.113,.035,frame);
    for(const rad of [.45,.741,1.036]){
      const guard=new T.Mesh(new T.TorusGeometry(rad,.014,5,48),alu);
      guard.position.set(x,4.18,-9.07);back.add(guard);
    }
    for(let j=0;j<3;j++)plate(x,4.18,-9.061,.018,2.23,.02,alu).rotation.z=j*Math.PI/3;
    plate(x,1.54,-9.605,2.67,2.2,.428,skin);
    plate(x,1.53,-9.365,2.411,1.893,.067,seal);
    for(let k=0;k<11;k++)plate(x,.728+.158*k,-9.29,2.344,.067,.137,alu).rotation.x=.39;
    plate(x,2.735,-9.4,2.678,.11,.40,frame);
    plate(x+.8*s,2.714,-9.179,.38,.044,.048,orange);
    // Wall-mounted access ladders to both ends of the service bridge.
    const lx=s*11.78;
    for(const a of [-1,1]){
      cyl(back,lx+.299*a,2.035,-8.155,.035,4.07,ochre,10);
      for(const y of [.23,1.51,2.82])plate(lx+.299*a,y,-9.009,.054,.04,1.72,steel);
    }
    for(let j=1;j<=10;j++)pipe(lx,.301*j,-8.155,.021,.599,alu);
    plate(lx,2.95,-8.931,.824,.115,1.282,frame);
    plate(lx,3.03,-8.933,.837,.055,1.303,steel);
  }

  // Central roll-up utility door and structural portal.
  plate(0,1.421,-9.666,4.25,2.842,.401,ink);
  for(let i=0;i<21;i++)plate(0,.085+i*.128,-9.421,3.789,.115,.063,i%2===1?enamel:skin);
  plate(0,.092,-9.321,3.91,.184,.112,frame);
  for(const a of [-1,1]){
    plate(a*1.983,1.355,-9.376,.146,2.71,.29,steel);
    plate(a*2.03,1.355,-9.205,.061,2.71,.073,ink);
    cyl(back,a*2.02,.49,-8.748,.071,.98,ochre,12);
    for(const y of [.596,.788])cyl(back,a*2.02,y,-8.748,.073,.099,frame,12);
    cyl(back,a*2.02,.032,-8.748,.137,.064,frame,12);
  }
  plate(0,2.76,-9.429,4.294,.267,.59,frame);
  plate(0,2.736,-9.114,2.365,.048,.045,cool);

  // Bridge deck, fascia, open guard rails and gusseted support cantilevers.
  plate(0,2.929,-8.968,22.85,.112,1.331,frame);
  plate(0,3.019,-8.971,22.85,.069,1.348,alu);
  for(let x=-11.05;x<11.15;x+=.434)plate(x,3.057,-8.971,.023,.008,1.285,frame);
  plate(0,2.952,-8.287,22.95,.211,.117,graphite);
  plate(0,3.053,-8.22,22.94,.066,.025,steel);
  for(const x of [-11.15,-7.16,-3.12,3.12,7.16,11.15]){
    plate(x,2.827,-8.954,.137,.16,1.361,steel);
    beam(x,2.02,-9.511,x,2.799,-8.42,.109,.091,alu);
    plate(x,2.931,-8.216,.188,.181,.04,alu);
  }
  for(let j=0;j<17;j++){
    let x=-11.36+j*1.42;
    plate(x,3.556,-8.308,.044,1.063,.054,steel);
    plate(x,3.138,-8.312,.078,.175,.086,frame);
    if(j<16&&j%2===0)plate(x+.711,2.95,-8.214,1.076,.043,.03,cool);
  }
  pipe(0,3.59,-8.309,.022,22.747,steel);
  pipe(0,4.073,-8.309,.035,22.781,ochre);
  for(const s of [-1,1]){
    for(const y of [3.59,4.073]){
      plate(s*12.08,y,-8.838,.05,.052,1.372,y>4?ochre:steel);
      beam(s*11.36,y,-8.309,s*11.48,y,-8.155,.044,.044,y>4?ochre:steel);
    }
    plate(s*12.08,3.578,-9.491,.047,1.01,.05,steel);
  }
  // Shadow-line coping. Truss built in short spans for the cutaway silhouette.
  plate(0,5.339,-9.514,30.823,.078,.23,frame);
  plate(0,5.652,-9.675,30.996,.123,.905,alu);
  plate(0,5.721,-9.676,30.994,.043,.918,steel);
  plate(0,5.588,-9.223,30.912,.076,.07,frame);
  for(let n=0;n<7;n++){
    const x=posts[n],span=posts[n+1]-x,steps=n===3?12:8;
    for(let p=0;p<steps;p++){
      const hi=p%2===0?5.352:5.596;
      beam(x+p*span/steps,hi,-9.495,x+(p+1)*span/steps,10.948-hi,-9.495,.046,.054,alu);
    }
  }
  // Raised architectural lettering. Letter shapes are solid geometry rather
  // than a billboard, so the bevel and side faces catch light as the view moves.
  plate(0,4.314,-9.684,5.982,2.311,.56,ink,.035);
  plate(0,4.41,-9.358,5.88,1.982,.10,navy);
  for(let n=0;n<48;n++)plate(-2.83+n*.12,4.423,-9.29,.025,1.884,.041,graphite);
  plate(0,4.6,-9.199,5.544,1.23,.192,ink,.031);
  plate(0,4.6,-9.091,5.48,1.173,.032,graphite);
  for(let s of [-1,1])plate(s*2.635,4.6,-9.06,.048,.781,.05,orange);
  const glyph=(x,outline,cut=[])=>{
    const mk=(ps,ctor)=>new ctor(ps.map(([x,y])=>new T.Vector2((x-4)*.082,(y-5)*.082)));
    const shape=mk(outline,T.Shape);if(cut.length)shape.holes.push(mk(cut,T.Path));
    const letter=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.073,bevelSegments:1,bevelSize:.008,bevelThickness:.007}),cool);
    letter.position.set(x,4.604,-9.061);back.add(letter);
  };
  glyph(-1.946,[[0,0],[0,10],[8,10],[8,8.4],[1.83,8.4],[1.83,5.96],[6.9,5.96],[6.9,4.31],[1.83,4.31],[1.83,0]]);
  glyph(-.992,[[0,1.53],[0,8.47],[1.53,10],[6.47,10],[8,8.47],[8,1.53],[6.47,0],[1.53,0]],[[1.83,2.23],[2.47,1.68],[5.53,1.68],[6.17,2.23],[6.17,7.77],[5.53,8.32],[2.47,8.32],[1.83,7.77]]);
  glyph(.024,[[0,0],[0,10],[6.61,10],[8,8.61],[8,5.48],[6.61,4.11],[5.73,4.11],[8.53,0],[6.39,0],[3.67,4.11],[1.82,4.11],[1.82,0]],[[1.82,5.7],[5.7,5.7],[6.22,6.23],[6.22,7.9],[5.7,8.37],[1.82,8.37]]);
  glyph(1.04,[[0,1.53],[0,8.47],[1.53,10],[8,10],[8,8.32],[2.47,8.32],[1.83,7.77],[1.83,2.23],[2.47,1.68],[6.17,1.68],[6.17,4.06],[4.23,4.06],[4.23,5.63],[8,5.63],[8,0],[1.53,0]]);
  glyph(2.014,[[0,0],[0,10],[7.57,10],[7.57,8.4],[1.83,8.4],[1.83,5.86],[6.9,5.86],[6.9,4.22],[1.83,4.22],[1.83,1.6],[7.63,1.6],[7.63,0]]);

  // Perimeter has no opaque side or front wall. Gaps align to the cross aisle
  // and the dispatch spur. Low rubber kick strips follow the slab edge.
  const sides=group(parent);sides.name='Perimeter • access points';
  for(const s of [-1,1]){
    const x=s*15.367;
    for(const [a,b] of [[-9.93,-1.41],[1.41,2.05],[6.06,9.97]]){
      box(sides,x,.068,(a+b)*.5,.245,.136,b-a,frame);
      box(sides,x,.148,(a+b)*.5,.19,.027,b-a,alu);
      box(sides,x-s*.085,.164,(a+b)*.5,.018,.009,b-a,bright);
      for(let j=a+.25;j<b-.10;j+=1.05){
        box(sides,x,.17,j,.15,.022,.098,graphite);
        box(sides,x,.184,j,.073,.009,.05,orange);
      }
    }
    for(const z of [-1.67,1.73,6.34,9.68]){
      const bx=s*15.30;
      box(sides,bx,.06,z,.34,.12,.32,ink);
      cyl(sides,bx,.466,z,.074,.692,ochre,10);
      cyl(sides,bx,.31,z,.079,.096,frame,10);
      cyl(sides,bx,.663,z,.079,.096,frame,10);
      cyl(sides,bx,.823,z,.078,.027,steel,10);
    }
  }
  return {back};
}
