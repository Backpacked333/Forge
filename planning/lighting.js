// Analytic radiance capture of a high-bay factory, with no external sky asset.
// Render once into a linear HDR panorama; the PMREM convolution then preserves
// sharp tube and window reflections on smooth parts and broad color on enamel.
export function hangarEnvironment(T, renderer) {
 const width=1024, height=512, PI=Math.PI;
 const rgb=new Float32Array(width*height*3);
 const X=new Float64Array(width),Z=new Float64Array(width);
 for(let col=0;col<width;col++){
  const a=((col+.5)/width-.5)*2*PI;
  X[col]=Math.cos(a);Z[col]=Math.sin(a)
 }
 const abs=Math.abs,max=Math.max,min=Math.min,floor=Math.floor;
 // Unsigned distance to the closest repeating bay center.
 const bay=(x,size)=>abs(x-size*floor(x/size+.5));
 const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const stripe=(x,w,blur)=>ramp(.5+(w-x)/blur);
 let at=0,wSum=0,power=0;
 for(let row=0;row<height;row++){
  const a=((row+.5)/height-.5)*PI,dy=Math.sin(a),radial=Math.cos(a);
  const terminal=dy>0?7.55/dy:-2.62/dy;
  for(let col=0;col<width;col++){
   const dx=X[col]*radial,dz=Z[col]*radial;
   const tx=12.4/abs(dx),tz=10.2/abs(dz),side=tx<tz,wall=side?tx:tz;
   let r,g,b;
   if(terminal<wall&&dy>0){
    // Insulated ribbed roof. Two off-axis roof monitors create differently
    // colored broad keys, interrupted by flanges and glazing bars.
    const x=dx*terminal,z=dz*terminal;
    const rib=bay(z,.54),truss=bay(z-.76,4.64);
    const seam=bay(x+1.42,5.1);
    const base=.205+.086*stripe(rib,.101,.046)+.117*(1-abs(dx))-.13*stripe(seam,.068,.044);
    const glazing=max(stripe(abs(x+5.81),1.57,.094),stripe(abs(x-5.13),1.04,.071))*
     stripe(abs(z),8.9,.12)*(1-stripe(bay(z,2.18),.068,.057))*(1-stripe(bay(x,.89),.026,.051));
    const sky=glazing*(x<0?3.17:1.48)*(1.12-.38*abs(dz));
    r=base*.78+sky*.74;g=base+sky*.92;b=base*1.18+sky*1.18;
    // Near and far truss chords and their alternating diagonal web.
    const p=bay(x+.39,2.31),web=abs(truss-.72*p);
    const shadow=max(.93*stripe(truss,.128,.065),.83*stripe(bay(z*.85-.76,4.64),.084,.068),
      .81*stripe(web,.055,.067)*stripe(truss,.849,.072));
    r=r*(1-shadow)+shadow*.049;g=g*(1-shadow)+shadow*.066;b=b*(1-shadow)+shadow*.084;
   }else if(terminal<wall){
    // Resin floor with soft wall bounce, broad reflected lights, expansion
    // joints and a distant pair of painted aisle boundaries.
    const x=terminal*dx,z=terminal*dz;
    const seam=min(bay(x+1.151,3.3),bay(z-.767,3.3));
    const pool=1/(1+.13*(x+1.65)*(x+1.65)+.11*(z-2.27)*(z-2.27));
    const base=.28+.422*pool+.174*abs(dy)-.124*stripe(seam,.022,.035);
    const bounce=.40*stripe(bay(x+.27,3.77),.439,1.21)*stripe(abs(z),6.89,3.07);
    const paint=stripe(abs(abs(x-.53)-3.44),.068,.05);
    r=base*.945+bounce+paint*.47;g=base+bounce*.953+paint*.206;b=base*1.097+bounce*.895-paint*.029;
   }else{
    // Clerestory windows above dark machine enclosures. Left and right
    // elevations differ so a quarter turn never repeats a highlight.
    const u=wall*(side?dz:dx),y=wall*dy;
    const front=!side&&dz>0,west=side&&dx<0;
    const span=side?4.89:5.91;
    const cell=bay(u+(side?.53:-.64),span);
    const column=stripe(abs(cell-span*.5),.112,.084);
    const base=(.094+.16*ramp((y+2.62)/8.5)+.086*stripe(bay(y,.558),.064,.079))*(1-.78*column);
    r=base*.804;g=base;b=base*1.184;
    if(y>.59){
     const pane=stripe(cell,span*.444,.089)*stripe(abs(y-3.41),2.149,.092);
     const mullion=max(stripe(bay(u+.63,span/4),.042,.076),stripe(abs(y-4.18),.066,.07));
     const falloff=1.14-.28*abs(u)/(side?10.2:12.4)+.079*Math.cos(u*1.81);
    const key=pane*(1-.952*mullion)*falloff*(front ? 2.8 : west ? 1.37 : side ? .79 : 1.19);
    r+=key*(front ? 1.07 : .764);g+=key*(front ? 1 : .933);b+=key*(front ? .89 : 1.164);
     // Diffused service door, warm key through one bay, narrow reflection cards.
     const soft=front?stripe(abs(u+1.53),2.02,.113)*stripe(abs(y-3.486),1.63,.128):
       west?stripe(abs(u-5.11),1.289,.076)*stripe(abs(y-3.93),1.283,.076):0;
     const hot=soft*(1-.911*mullion)*(front?16.8:6.73);r+=hot;g+=hot*.948;b+=hot*.86;
     const rail=stripe(abs(y-6.12),.084,.088)*stripe(cell,span*.312,.091);
     r+=rail*2.62;g+=rail*3.81;b+=rail*5.61;
    }
    if(y<1.22){
     const height=.71+.42*Math.sin(1.479*floor((u+.22)/2.91));
     const unit=stripe(cell,span*.404,.072)*ramp((height-y)/.062);
     const face=.049+.137*stripe(bay(u+.61,1.451),.46,.073)+.18*stripe(abs(y+.22),.468,.083);
     r=r*(1-unit)+unit*face*.83;g=g*(1-unit)+unit*face;b=b*(1-unit)+unit*face*1.22;
     const strip=stripe(abs(y-height+.206),.056,.084)*stripe(cell,span*.303,.115);
     const sill=stripe(abs(y+1.31),.092,.07)*(1-column);
     r+=strip*1.24+sill*.76;g+=strip*2.35+sill*.318;b+=strip*3.125+sill*.038;
     const gate=stripe(abs(cell-1.92),.098,.074)*stripe(abs(y+.48),1.191,.078);
     r+=gate*3.46;g+=gate*3.41;b+=gate*3.37;
    }
   }
   // Several nearby machine banks break up reflections in downward-facing
   // chamfers. Their bases sit on the same floor as the distant partitions.
   if(dy<.056&&dy>-.564) {
    const close=side?5.77/abs(dx):6.48/abs(dz);
    const lateral=close*(side?dz:dx),h=close*dy;
    const q=bay(lateral+(side ? (dx<0 ? -.73 : 1.05) : (dz<0 ? 1.57 : -.36)),4.71);
    if(q<1.85&&h<.19&&h>-2.62&&abs(lateral)<5.8) {
     const trim=stripe(abs(q-1.53),.096,.048);
     const edge=stripe(abs(h+.019),.082,.047);
     const enamel=.204+.448*stripe(q,1.63,.036)*stripe(abs(h+.96),1.018,.05);
     const glass=stripe(q,1.22,.032)*stripe(abs(h+.612),.431,.054);
     const stripeLight=glass*stripe(abs(h+.337),.046,.054);
     const skirt=stripe(abs(h+2.38),.126,.042);
     r=enamel*(.947-glass*.862)+edge*1.76+stripeLight*1.35+trim*.24+skirt*.43;
     g=enamel*(1-glass*.77)+edge*1.93+stripeLight*1.95+trim*.267+skirt*.185;
     b=enamel*(1.052-glass*.702)+edge*2.21+stripeLight*2.44+trim*.328;
    }
   }
   // Paired hanging high-bay lamps. Intersect the nearer fixture plane
   // independently of the roof, including the fixture casing and broad spill.
   if(dy>0&&6.14<wall*dy){
    const x=6.14*dx/dy,z=6.14*dz/dy;
    const ax=bay(x-.81,4.31),az=bay(z+.378,4.866);
    const strip=stripe(abs(ax-.148),.063,.057)*stripe(az,1.844,.073);
    const lip=stripe(ax,.29,.06)*stripe(az,1.99,.078);
    const spill=.879/(1+8.3*ax*ax)*stripe(az,1.939,1.11);
    const emitter=(x<-.6?20.41:x<3?15.57:11.32)*strip+.63*lip+spill;
    const k=1-lip;
    r=r*k+emitter*(x<-.6 ? .919 : 1.035);g=g*k+emitter;b=b*k+emitter*(x<-.6 ? 1.105 : .929)
   }
   rgb[at++]=r;rgb[at++]=g;rgb[at++]=b;
   power+=radial*(r*.2126+g*.7152+b*.0722);wSum+=radial;
  }
 }
 // Match the energy of the previous studio without compressing the highlight
 // range. Normalize by solid angle rather than equirectangular texel count.
 const intensity=.943*wSum/power;
 const bits=new Uint16Array(width*height*4),half=T.DataUtils.toHalfFloat;
 for(let i=0,k=0;i<bits.length;i+=4){
  bits[i]=half(rgb[k++]*intensity);bits[i+1]=half(rgb[k++]*intensity);bits[i+2]=half(rgb[k++]*intensity);bits[i+3]=0x3c00
 }
 const hdr=new T.DataTexture(bits,width,height,T.RGBAFormat,T.HalfFloatType);
 hdr.mapping=T.EquirectangularReflectionMapping;hdr.colorSpace=T.LinearSRGBColorSpace;
 hdr.wrapS=T.RepeatWrapping;hdr.magFilter=hdr.minFilter=T.LinearFilter;hdr.needsUpdate=true;
 const pmrem=new T.PMREMGenerator(renderer);
 try {
  const target=pmrem.fromEquirectangular(hdr);
  target.texture.name='FORGE • high-bay workshop reflections';
  return target.texture
 }finally{pmrem.dispose();hdr.dispose()}
}
