// FORGE floor team. Local +Z faces forward. Lengths in metres. Gait is evaluated
// from absolute path distance so pausing/scrubbing never advances a hidden clock.
export function crew(ctx,root){
  const {T,group:G}=ctx;
  const pi=Math.PI,ta=2*pi,{sin,cos,min,max,sqrt,abs}=Math;
  const V=(...v)=>new T.Vector3(...v),up=V(0,1,0),forward=V(0,0,1);
  const ink=0x102030, slate=0x273b4d,navy=0x17365c,blue=0x1e507c,boot=0x151d26,
    black=0x0e1319,lime=0xe3ed51,amber=0xffad19,gray=0x7991a3,chrome=0xc6dbe5,
    reflective=0xf4f6e5,teal=0x53dee0,ivory=0xe8eff2;
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.095});
  function rig(p,x=0,y=0,z=0){const q=G(p,x,y,z);q.userData.rigid=true;return q}
  // One vertex-coloured mesh per articulated segment. Each cross section is
  // [height, half-width, half-depth, depth offset, horizontal offset].
  function form(anchor,render){
    const vec=[],rgb=[],idx=[];
    function point(x,y,z,col){vec.push(x,y,z);rgb.push(col.r,col.g,col.b)}
    function shape(col,rows,n=12,ex=1){
      const first=vec.length/3,cc=new T.Color(col);
      const circ=a=>Math.sign(a)*Math.pow(abs(a),ex);
      for(let j=0;j<rows.length;j++){
        const [y,w,d,oz=0,ox=0]=rows[j];
        for(let i=0;i<n;i++){
          const a=i*ta/n;
          point(ox+w*circ(cos(a)),y,oz+d*circ(sin(a)),cc);
          if(j>0){
            const A=first+(j-1)*n+i,B=first+(j-1)*n+(i+1)%n;
            idx.push(A,A+n,B, B,A+n,B+n)
          }
        }
      }
      const hi=first+(rows.length-1)*n;
      for(let i=1;i<n-1;i++)idx.push(first,first+i,first+i+1, hi,hi+i+1,hi+i)
    }
    function ell(col,x,y,z,w,h,d,n=10){
      shape(col,[-1,-.72,0,.72,1].map(t=>[y+t*h,w*sqrt(1.0001-t*t),d*sqrt(1.0001-t*t),z,x]),n)
    }
    function box(col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const cc=new T.Color(col),rot=new T.Euler(rx,ry,rz),center=V(x,y,z);
      for(const [a,b,c] of [[1,2,0],[2,0,1],[0,1,2]]){
        for(const s of [-1,1]){
          const start=vec.length/3;
          for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            let p=[0,0,0];p[a]=u;p[b]=v*s;p[c]=s;
            const q=V(p[0]*w/2,p[1]*h/2,p[2]*d/2).applyEuler(rot).add(center);
            point(q.x,q.y,q.z,cc)
          }
          idx.push(start,start+1,start+2,start,start+2,start+3)
        }
      }
    }
    render(shape,ell,box);
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(vec,3));
    mesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    mesh.setIndex(idx);mesh.computeVertexNormals();
    const part=new T.Mesh(mesh,fabric);part.castShadow=true;part.receiveShadow=true;
    anchor.add(part)
  }
  function technician(walking){
    const scale=walking?1:.968;
    const wearer=rig(root); wearer.scale.setScalar(scale);
    wearer.name=walking?'Process technician':'Dispatch technician';
    const torso=rig(wearer), head=rig(torso,0,.612,.009);
    const skin=walking?0xc78d69:0x956149,hair=walking?0x392622:0x241918;
    const hi=walking?amber:lime;
    const coat=walking?blue:navy;
    form(torso,(shape,ell,b)=>{
      // Pelvis, articulated jacket and safety waistcoat with reflective piping.
      shape(navy,[[-.056,.122,.081,-.011],[0,.168,.116,-.008],[.085,.151,.102]],12,.82);
      shape(coat,[[.051,.167,.111],[.093,.165,.115],[.184,.145,.102],[.26,.156,.107],[.389,.181,.12],[.448,.191,.115],[.497,.211,.1],[.534,.179,.087],[.558,.088,.071]],14,.83);
      shape(ink,[[.069,.169,.117],[.111,.167,.115]],12,.84);
      b(gray,0,.092,.116,.055,.03,.01);
      shape(hi,[[.165,.157,.114],[.187,.157,.115],[.225,.158,.114],[.288,.171,.119],[.415,.192,.126],[.49,.195,.11],[.527,.173,.094],[.548,.089,.077]],14,.79);
      shape(reflective,[[.183,.16,.117],[.216,.161,.118]],14,.79);
      shape(reflective,[[.26,.17,.121],[.285,.174,.122]],14,.79);
      for(let i of [-1,1]){
        b(reflective,i*.105,.379,.112,.037,.205,.012,-.027, i*.366,-i*.058);
        b(reflective,i*.109,.491,.092,.038,.068,.012,-.38,i*.376,-i*.115);
        b(reflective,i*.105,.381,-.112,.037,.201,.012,.027,-i*.366,i*.058);
        b(reflective,i*.109,.489,-.091,.038,.071,.012,.38,-i*.376,i*.115)
      }
      b(ink,0,.334,.12,.012,.342,.017,-.02);
      // Short closed collar over the neck.
      shape(skin,[[.5,.062,.063],[.641,.064,.059,.003]],12);
      shape(navy,[[.532,.103,.091],[.576,.077,.075]],12);
      shape(coat,[[.565,.084,.08],[.58,.081,.078]],12);
      b(ink,0,.462,-.126,.16,.067,.012);
      // Compact geometric F mark rather than character billboards.
      for(const [dx,dy,w,h] of [[.017,.0,.009,.041],[.003,.016,.036,.009],[.007,-.001,.028,.008]])
        b(ivory,dx,.462+dy,-.134,w,h,.003);
      const badge=walking?1:-1;
      b(ink,badge*.074,.366,.133,.073,.093,.012,0,badge*.217);
      b(ivory,badge*.075,.366,.14,.062,.073,.008,0,badge*.217);
      b(blue,badge*.077,.381,.145,.046,.014,.003,0,badge*.217);
      b(gray,badge*.077,.356,.145,.041,.008,.003,0,badge*.217);
      // Belt radio and small clip.
      b(ink,-.153,.12,.047,.057,.149,.068);
      b(slate,-.179,.148,.047,.014,.069,.04);
      b(black,-.156,.213,.042,.012,.067,.012);
      b(chrome,-.161,.091,.082,.031,.024,.008)
    });
    form(head,(shape,ell,b)=>{
      // Chin and rounded cranial profile. Minimal face, protective wraparound lenses.
      shape(skin,[[-.027,.041,.036,.043],[-.015,.06,.055,.031],[.013,.074,.082,.014],
        [.064,.084,.095,.003],[.11,.086,.095,-.004],[.157,.071,.08,-.01],[.189,.038,.043,-.011]],14,.84);
      shape(hair,[[.012,.058,.032,-.053],[.058,.085,.058,-.046],[.114,.091,.071,-.035],[.148,.085,.075,-.02]],12);
      shape(skin,[[.022,.014,.009,.096],[.032,.015,.014,.099],[.056,.008,.009,.094]],7);
      b(walking?0x84543e:0x653e36,0,.008,.096,.033,.004,.005);
      for(let i of [-1,1]){
        ell(skin,i*.082,.046,-.012,.012,.025,.021,8);
        b(black,i*.039,.066,.094,.085,.045,.018,0,.278*i);
        b(0x24516b,i*.039,.065,.103,.074,.034,.011,0,.278*i);
        b(0x93c6d7,i*.039,.075,.109,.051,.004,.003,0,.278*i);
        b(ink,i*.082,.069,.032,.011,.017,.115,-.031);
        b(gray,i*.088,.056,-.011,.008,.063,.017)
      }
      // Sculpted hard hat, rolled brim and three reinforcement ridges.
      const hard=walking?ivory:amber;
      shape(ink,[[.085,.095,.11,-.009],[.109,.098,.111,-.011]],14);
      shape(hard,[[.097,.105,.122,-.008],[.121,.106,.119,-.009],[.164,.095,.107,-.008],[.193,.071,.081,-.01],[.208,.046,.058,-.01],[.211,.025,.029,-.01]],16);
      shape(hard,[[.091,.112,.147,.012],[.103,.113,.149,.013],[.109,.105,.132,.002]],18);
      for(let k of [-1,0,1])ell(hard,k*.04,.192-.002*abs(k),-.009,.012,.025,.079,10);
      b(navy,0,.137,.110,.052,.029,.006,-.207);
      b(chrome,0,.137,.115,.033,.006,.003,-.207);
      for(let i of [-1,1]){
        // Clip-on hearing protection.
        b(ink,i*.103,.094,-.015,.017,.092,.021,0,0,-i*.12);
        ell(black,i*.099,.042,-.015,.022,.042,.035,10);
        ell(walking?amber:blue,i*.114,.042,-.015,.014,.035,.027,10);
        b(slate,i*.126,.042,-.015,.008,.032,.016)
      }
    });
    const device=rig(torso);
    const w=walking?.118:.249,h=walking?.186:.171;
    form(device,(sh,e,b)=>{
      b(black,0,0,0,w,h,.018);b(0x16445e,0,0,-.01,w-.014,h-.015,.004);
      b(0x3cbcd5,0,h*.32,-.0125,w*.76,.009,.002);
      for(let i=0;i<4;i++){
        b(0x66f3bd,w*.318,h*.16-i*.022,-.0125,.011,.011,.002);
        b(i%2?chrome:0x88c5df,-w*.075,h*.16-i*.022,-.0125,w*.56,.005,.002)
      }
      b(slate,0,-h*.11,.013,w*.32,.083,.008);
      b(gray,0,-h*.11,.018,w*.31,.012,.003);
      b(slate,-w*.31,h*.334,.011,.025,.026,.006);
      b(0x172b37,-w*.31,h*.334,.017,.013,.013,.008)
    });
    const legs=[],arms=[];
    for(let side of [-1,1]){
      const upper=rig(wearer),calf=rig(wearer),foot=rig(wearer);
      // Each limb is built along its local +Y axis, then solved between two world-space anchors.
      form(upper,(sh,e,b)=>{
        sh(navy,[[-.044,.063,.068],[.025,.087,.095],[.128,.086,.092],[.222,.077,.077],[.351,.062,.069],[.41,.062,.064],[.441,.054,.054]],10,.86);
        sh(slate,[[.292,.069,.072],[.308,.069,.074],[.317,.064,.07]],10);
        b(ink,side*.076,.214,0,.025,.132,.112);
        b(blue,side*.089,.185,0,.011,.046,.114);
        b(gray,side*.097,.19,0,.006,.012,.031)
      });
      form(calf,(sh,e,b)=>{
        sh(navy,[[-.036,.052,.059],[.024,.065,.069],[.108,.066,.068],[.219,.058,.063],[.326,.049,.054],[.37,.055,.061],[.399,.055,.055]],10,.88);
        sh(hi,[[.26,.057,.062],[.307,.054,.06]],10);
        sh(chrome,[[.272,.058,.063],[.295,.056,.062]],10);
        sh(ink,[[.37,.057,.063],[.398,.057,.058]],10)
      });
      form(foot,(sh,e,b)=>{
        sh(black,[[-.099,.057,.132,.044],[-.083,.062,.135,.047],[-.065,.061,.134,.048]],12,.58);
        sh(boot,[[-.066,.063,.129,.046],[-.037,.062,.123,.041],[-.007,.057,.098,.021],[.04,.057,.066,0],[.07,.055,.061]],12,.65);
        sh(slate,[[.044,.059,.067],[.062,.059,.066]],12);
        b(0x2c3843,0,-.043,.135,.095,.033,.067,.163);
        for(let k=0;k<3;k++)b(gray,0,-.011+.012*k,.097-.007*k,.061,.004,.011,.26);
        b(hi,0,-.029,-.078,.036,.012,.005)
      });
      legs.push({side,upper,calf,foot});
      const sleeve=rig(wearer),forearm=rig(wearer),hand=rig(wearer);
      form(sleeve,(sh,e,b)=>{
        sh(coat,[[-.051,.039,.039],[-.029,.066,.065],[.019,.074,.077],[.091,.067,.068],
          [.195,.056,.057],[.223,.06,.059],[.256,.054,.053],[.311,.046,.049]],10);
        sh(hi,[[.102,.069,.069],[.15,.065,.066]],10);
        sh(reflective,[[.114,.07,.071],[.139,.068,.068]],10);
        sh(navy,[[.211,.061,.063],[.225,.063,.062]],10)
      });
      form(forearm,(sh,e,b)=>{
        sh(coat,[[-.028,.044,.048],[.044,.057,.057],[.125,.049,.05],[.185,.044,.045],[.214,.046,.048],[.241,.037,.04]],10);
        sh(ink,[[.227,.041,.045],[.261,.037,.038]],10);
        sh(gray,[[.23,.042,.046],[.24,.041,.044]],10)
      });
      const writing=!walking&&side===-1;
      form(hand,(sh,e,b)=>{
        sh(slate,[[-.037,.028,.032],[.017,.033,.041],[.063,.032,.043],[.099,.023,.031]],10,.85);
        sh(ink,[[.078,.029,.039],[.102,.022,.033],[.117,.012,.023]],8);
        e(slate,-side*.024,.055,-.014,.02,.044,.021,8);
        if(writing){
          b(ink,0,.109,-.018,.014,.088,.013);
          b(hi,0,.142,-.018,.015,.007,.014)
        }
      });
      arms.push({side,sleeve,forearm,hand,writing});
    }
    // Tangent-continuous stadium loop inside the marked pedestrian corridor.
    const half=12.34,R=.54,Z=8.86,total=4*half+ta*R;
    function path(q){
      let u=((q%total)+total)%total;
      if(u<2*half)return [u-half,Z-R,pi/2];
      u-=2*half;
      if(u<pi*R)return [half+R*sin(u/R),Z-R*cos(u/R),pi/2-u/R];
      u-=pi*R;
      if(u<2*half)return [half-u,Z+R,-pi/2];
      u-=2*half;
      return [-half-R*sin(u/R),Z+R*cos(u/R),-pi/2-u/R]
    }
    const frame=new T.Matrix4(),axisX=V(1,0,0),yAxis=V(),zAxis=V(),xAxis=V();
    function link(obj,a,b,length){
      yAxis.subVectors(b,a); const l=yAxis.length();yAxis.divideScalar(l);
      // Keep side pockets outside even when the chain passes straight downward.
      zAxis.crossVectors(axisX,yAxis).normalize();
      xAxis.crossVectors(yAxis,zAxis);
      obj.quaternion.setFromRotationMatrix(frame.makeBasis(xAxis,yAxis,zAxis));
      obj.position.copy(a);obj.scale.y=l/length
    }
    function solve(upper,lower,start,end,bend,A,B){
      const direction=end.clone().sub(start),d=direction.length();
      direction.multiplyScalar(1/d);
      const along=(d*d+A*A-B*B)/(2*d), rise=sqrt(max(0,A*A-along*along));
      bend.addScaledVector(direction,-direction.dot(bend)).normalize();
      const joint=start.clone().addScaledVector(direction,along).addScaledVector(bend,rise);
      link(upper,start,joint,A);link(lower,joint,end,B)
    }
    // Soft local contacts under the boots. Kept horizontal while each foot rolls.
    const flat=new T.CircleGeometry(1,18);flat.rotateX(-pi/2);
    for(const leg of legs){
      const contact=new T.Mesh(flat,new T.MeshBasicMaterial({color:0x07111b,transparent:true,depthWrite:false,opacity:.31}));
      wearer.add(contact);leg.contact=contact;contact.scale.set(.092,1,.178)
    }
    const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
    const smooth=(x,a,b)=>ease((x-a)/(b-a));
    return raw=>{
      const t=max(0,raw),distance=t*.989+7.43,stride=1.099,stance=.576;
      const [X,W,yaw]=walking?path(distance):[9.788,6.776,2.458];
      wearer.position.set(X,0,W);wearer.rotation.y=yaw;
      const phase=(distance/stride)%1,a=ta*phase;
      const bob=walking?-.018*cos(2*a-.311):.003*sin(t*2.37);
      const sway=walking?-.026*sin(a-.04):.008*sin(.853*t);
      const pelvisY=(walking?.899:.919)+bob;
      const read=walking?mixRead(t,7.23,1.22,4.43):mixRead(t,5.81,.1,4.58);
      torso.position.set(sway,pelvisY,0);
      torso.rotation.set(walking?.067+.013*read:.07+.045*read,
        walking?.087*cos(a):.079*sin(.783*t),walking?-.039*sin(a):.019*sin(.853*t),'YXZ');
      head.rotation.set(.024+.493*read+(walking?.018*sin(2*a):.022*sin(t*3.1)),
        walking?.17*read+.085*sin(.962*t)-.065*cos(a):.07*read-.352*(1-read)+.048*sin(1.13*t),
        -.013+.018*sin(1.324*t),'YXZ');
      // Plant the foot in world coordinates for the stance interval. During
      // the swing, interpolate the two fixed footprints with clearance for the toe.
      for(let {side,upper,calf,foot,contact} of legs){
        let x=.125*side,z=-.112*side,ankle=.102, pitch=0,orientation=.112*side,lift=0;
        if(walking){
          const u=(phase+(side>0?.5:0))%1,q=max(0,(u-stance)/(1-stance));
          const land=distance+(stance*.5-u+ease(q))*stride;
          const [px,pz,angle]=path(land);
          const dx=px-X+side*.096*cos(angle),dz=pz-W-side*.096*sin(angle);
          x=dx*cos(yaw)-dz*sin(yaw);z=dx*sin(yaw)+dz*cos(yaw);orientation=angle-yaw+side*.038;
          pitch=-.147*(1-smooth(u,0,.133))+.372*smooth(u,.429,.617)
            -.519*smooth(u,.61,.972);
          lift=.072*sin(pi*q)**2;
          const pivot=pitch>0?.176:-.088;
          ankle=.102*cos(pitch)+pivot*sin(pitch)+lift;
          z+=pivot*(1-cos(pitch))+.099*sin(pitch)
        }
        foot.position.set(x,ankle,z);foot.rotation.set(pitch,orientation,0,'YXZ');
        contact.position.set(x+.04*sin(orientation),.004,z+.04*cos(orientation));
        contact.rotation.y=orientation; contact.material.opacity=.39-.29*min(1,lift/.072);
        const hip=V(sway+.088*side,pelvisY,walking?-.034*side*cos(a):0);
        solve(upper,calf,hip,foot.position,V(.086*side,0,1),.416,.414)
      }
      device.position.set(walking?.117:.028,walking?.176+.123*read:.268+.016*read,
        walking?.312+.055*read:.391);
      device.rotation.set(walking?.585+.173*read:.813,walking?.251:.055,-.051,'YXZ');
      const bodyPoint=v=>v.applyQuaternion(torso.quaternion).add(torso.position);
      const padPoint=v=>bodyPoint(v.applyQuaternion(device.quaternion).add(device.position));
      const padQ=torso.quaternion.clone().multiply(device.quaternion);
      for(let {side,sleeve,forearm,hand,writing} of arms){
        const shoulder=bodyPoint(V(side*.197,.469,.006));
        if(side===1){
          // Maintain a fixed grip at the bottom-right corner throughout a glance.
          hand.quaternion.copy(padQ).multiply(new T.Quaternion().setFromAxisAngle(forward,.183));
          hand.position.copy(padPoint(V(w/2+.012,-h*.344-.05,-.004)));
        }else if(writing){
          const dx=-.042+.029*sin(3.591*t)*read,dy=-.025+.041*cos(t*1.867);
          const touch=sin(4.836*t)**8*read;
          const tip=padPoint(V(dx,dy,-.023-.047*(1-touch)-.048*(1-read)));
          const pen=V(.622,.51,.70).normalize();
          hand.quaternion.copy(padQ).multiply(new T.Quaternion().setFromUnitVectors(up,pen));
          hand.position.copy(tip).sub(V(0,.153,-.018).applyQuaternion(hand.quaternion))
        }else{
          const swing=-.212*cos(a-.31);
          const wrist=V(-.252,.469-sqrt(.541**2-swing*swing),swing+.042);
          hand.position.copy(bodyPoint(wrist));
          hand.rotation.set(Math.PI-.25-1.6*swing,0,.04)
        }
        solve(sleeve,forearm,shoulder,hand.position,V(side*.29,-1,-.524),.301,.262)
      }
    }
    function mixRead(t,duration,first,last){
      const d=t%duration;return smooth(d,first,first+.725)*(1-smooth(d,last-.785,last))
    }
  }
  const walk=technician(true),write=technician(false);
  const update=t=>{walk(t);write(t)};
  update(0);return update
}
