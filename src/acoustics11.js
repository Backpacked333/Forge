// Close-miked mono emitters. The listener, room returns and voice ducking live
// in the mixer. All waveforms are generated locally, with no streamed samples.
const RATE=24000, TAU=2*Math.PI;
const unit=x=>x<0?0:x>1?1:x;
const sine=new Float32Array(16384);
for(let i=0;i<sine.length;i++)sine[i]=Math.sin(i*TAU/sine.length);
const sin=t=>sine[(t*16384)&16383];

// A bedding stem and a mechanical detail stem run on different clocks.
// Row: seconds, idle speed ratio, full-scale RMS, resonant bands (Hz/Q/weight),
// shaft orders [Hz, weight, optional beating Hz], surface pattern, cadence Hz.
// A deliberately sparse upper-mid spectrum leaves room for consonants.
const beds={
 air:[
 [4.37,.87,.085,[[83,.93,.7],[182,1.5,.5],[365,.8,.21]],[[59,.18],[118,.055]],'wind',.44],
 [3.21,.79,.052,[[413,.81,.35],[925,1.14,.13],[2390,.81,.064]],[[146,.044,1.3]],'wind',.88]],
 plant:[
 [5.93,.91,.080,[[112,1.15,.66],[238,.92,.47],[459,1.68,.19],[855,1,.09]],[[119,.15,1.2],[175,.08],[356,.052]],'wind',.37],
 [4.69,.73,.057,[[416,1.6,.5],[842,2,.24],[1803,1.5,.19],[3766,2,.078]],[[705,.036]],'far',1.28]],
 spindle:[
 [1.87,.33,.079,[[240,3,.32],[530,4,.14],[1350,3,.097]],[[161,.52],[322,.195],[483,.12],[966,.10,8.6],[1932,.033]],'rotor',161],
 [2.19,.69,.061,[[603,1.5,.36],[1125,2,.28],[2690,2,.17],[4650,3,.08]],[[1119,.085,32.2]],'wind',1.2]],
 cut:[
 [1.73,.48,.077,[[202,1.6,.38],[540,3,.58],[1470,3.5,.27],[3140,3,.21]],[[154,.18],[462,.23],[924,.10]],'flute',154],
 [2.17,.8,.063,[[580,2,.56],[1230,4,.28],[2570,2.3,.29],[4430,2,.25],[6940,2,.11]],[],'chips',233]],
 rail:[
 [1.83,.26,.08,[[164,2,.33],[480,3,.33],[962,4,.11]],[[100,.3],[200,.11],[501,.21,22],[1002,.09],[1503,.039]],'rotor',31],
 [2.07,.47,.058,[[201,1.5,.43],[701,1.8,.34],[1612,2,.19],[3330,2.2,.087]],[],'tooth',20]],
 wash:[
 [2.87,.76,.076,[[133,1.7,.34],[417,1.4,.51],[780,1.3,.23]],[[101,.11,8]],'wind',1.76],
 [3.17,.84,.066,[[781,.86,.34],[1630,1.1,.3],[3925,1.6,.31],[6810,2,.19]],[],'spray',119]],
 laser:[
 [1.87,.53,.075,[[173,1.17,.55],[368,1.3,.3],[912,1.3,.14]],[[179,.19],[358,.13,5.3],[716,.054]],'rotor',88],
 [1.49,.79,.064,[[814,2.42,.2],[1541,1.1,.26],[4260,.98,.27],[6910,2.2,.12]],[[1520,.035]],'chips',395]],
 motor:[
 [1.47,.30,.084,[[168,1.3,.36],[382,2,.18]],[[82,.44],[164,.32],[328,.11],[738,.043,3]],'rotor',82],
 [1.97,.48,.055,[[250,2,.5],[677,3,.34],[1402,2,.12]],[[783,.093,18],[1566,.044]],'rotor',91]],
 gear:[
 [1.91,.27,.079,[[204,1.4,.42],[651,3.3,.31],[998,3,.15]],[[77,.23],[462,.33,15.4],[924,.14,15.4],[1386,.056]],'tooth',77],
 [1.69,.34,.061,[[483,3,.43],[965,4,.22],[2024,4.9,.16],[3511,4,.07]],[[850,.12,26]],'tooth',38]],
 belt:[
 [2.71,.44,.081,[[106,1.65,.5],[208,1.3,.34],[409,2,.16]],[[73,.19],[146,.096]],'rotor',8],
 [2.29,.38,.058,[[217,2,.44],[486,3,.31],[1031,3,.19],[2144,2,.08]],[],'tooth',5.3]],
 truck:[
 [2.21,.52,.079,[[92,1.4,.54],[185,1,.37],[376,2,.17]],[[84,.17],[252,.076]],'wind',1.42],
 [1.91,.26,.062,[[251,1.5,.4],[655,2,.23],[1240,2,.13]],[[203,.22],[406,.26],[812,.13,12],[1624,.06]],'rotor',27]],
 pump:[
 [1.93,.68,.082,[[132,2.12,.42],[245,1.76,.23]],[[61,.43],[122,.33],[244,.19],[488,.064]],'tooth',30],
 [2.23,.56,.057,[[333,1.8,.42],[745,2,.23],[1844,1.5,.19],[3882,1,.075]],[[682,.081,29]],'wind',4.4]]
};

function grain(buffer,bands,pattern,Hz){
 const n=buffer.length;
 let wave=new Float32Array(n),contact=0;
 for(let i=0;i<n;i++){
   const t=i/RATE,phase=(t*Hz)%1;
   let a=1;
   switch(pattern){
    case 'tooth':a=.42+1.53*Math.max(0,1-phase*5.8)**2+.11*sin(t*Hz*.5);break;
    case 'rotor':a=1+.135*sin(t*Hz)+.09*sin(t*Hz*.493);break;
    case 'flute':a=.98+.19*sin(t*Hz)+.34*sin(t*Hz*3+.03*sin(t*22));break;
    case 'wind':a=.99+.08*sin(t*Hz)+.07*sin(t*Hz*2.34);break;
    case 'spray':case 'chips':case 'far':
     if(Math.random()<Hz/RATE)contact+=(.25+Math.random()*.92);
     contact*=pattern==='far'?.99926:pattern==='spray'?.989:.971;
     a=(pattern==='far'?.55:pattern==='chips'?.61:.78)+contact*(pattern==='far'?1.4:.62);
     break;
   }
   wave[i]=(Math.random()+Math.random()-1)*a;
 }
 // Bandpass sections model differently damped housings excited by a
 // common turbulent flow or train of rolling contacts. Unit-energy scaling.
 for(const [hz,q,mass] of bands){
   const w=TAU*hz/RATE,f=Math.sin(w)/(2*q),u=1/(1+f);
   const g=Math.sqrt(6*f*u)*mass,b=2*Math.cos(w)*u,c=(f-1)*u;
   let y=0,last=0,older=0;
   for(let i=0;i<n;i++){
     y=g*(wave[i]-(i>1?wave[i-2]:0))+b*last+c*older;
     buffer[i]+=y;older=last;last=y
   }
 }
}
function makeBed(ctx,row){
 const [length,,,bands,orders,pattern,cadence]=row;
 const overlap=1320,frames=Math.round(length*RATE),v=new Float32Array(frames+overlap);
 grain(v,bands,pattern,cadence);
 const wobble=Math.random()*4;
 for(const [f,a,beat] of orders){
    const start=Math.random(),deviation=Math.min(.19,.00018*f);
    for(let i=0;i<v.length;i++){
      const t=i/RATE,flutter=deviation*(sin(3.06*t+wobble)+.17*sin(12.11*t));
      const level=beat?1+.34*sin(beat*t)+.134*sin(beat*t*2.048):1;
      v[i]+=a*level*sin(t*f+start+flutter)
    }
 }
 // Overlap the wrap. No envelope dip or impulse at the loop boundary.
 const buf=ctx.createBuffer(1,frames,RATE),samples=buf.getChannelData(0);
 let power=0;
 for(let i=0;i<frames;i++){
   let x=v[i];
   if(i<overlap)x=x*sin(i*.25/overlap)+v[i+frames]*sin(.25+i*.25/overlap);
   samples[i]=x;power+=x*x
 }
 const scale=row[2]*Math.sqrt(frames/power);
 for(let i=0;i<frames;i++)samples[i]*=scale;
 return buf
}

// Frequency, initial displacement and time to 1/e displacement, in seconds.
// Low modes carry mass, high modes decay first. Surfaces have non-harmonic
// resonances, not a chord tuned to a musical scale.
const surfaces={
 vise:[[101,.63,.055],[252,.58,.045],[438,.42,.029],[815,.23,.022],[2541,.14,.017]],
 steel:[[308,.23,.16],[677,.53,.113],[1143,.41,.071],[1894,.23,.087],[3571,.17,.042],[5329,.11,.019]],
 pin:[[394,.41,.022],[1255,.54,.028],[2113,.31,.009],[3268,.36,.016],[5088,.14,.008]],
 shoe:[[79,.84,.043],[183,.57,.023],[397,.19,.021],[694,.16,.013]],
 latch:[[230,.45,.021],[518,.46,.026],[1041,.38,.018],[2256,.25,.011],[4218,.16,.007]],
 rubber:[[81,.92,.039],[128,.46,.028],[264,.17,.012],[527,.1,.015]],
 paper:[[129,.59,.059],[230,.51,.026],[393,.22,.017],[625,.2,.015]],
 plate:[[183,.46,.099],[408,.36,.073],[732,.42,.091],[1942,.24,.037],[3228,.19,.027]],
 pilot:[[1086,.65,.029],[2172,.098,.021]]
};
// A sequence of impacts, releases and exhausts. Delays in ms.
// Noise parameters are [center Hz, Q, rise ms, decay ms].
const recipes={
 lock:[[0,'latch',.64],[17,'vise',1],[26,'steel',.19],[58,'latch',.26]],
 release:[[0,'pin',.52],[12,[3650,.78,6,61],.48],[31,'vise',.74],[105,'latch',.29]],
 metal:[[0,'steel',1],[2,'plate',.76],[14,[2820,1,.2,10],.36],[41,'steel',.33],[73,'pin',.1]],
 tap:[[0,'pin',.58],[0,[3045,1.4,.2,3],.32],[2,'latch',.32],[17,'pin',.085]],
 clamp:[[0,[1381,.8,11,54],.37],[14,'shoe',.31],[93,'vise',1],[102,'plate',.36],[125,'pin',.24]],
 latch:[[0,'latch',.92],[10,'pin',.51],[23,'latch',.43],[31,'vise',.56]],
 hiss:[[0,[913,1.3,31,181],.39],[8,[3314,.84,24,154],.86],[31,[6390,1.4,33,91],.34]],
 burst:[[0,'latch',.54],[6,[1250,1.24,7,73],.67],[9,[4283,1.15,9,102],1],[78,[2590,1.1,9,47],.36],[163,'pin',.21]],
 brake:[[0,[696,1.54,19,92],.71],[26,[1790,3,31,54],.25],[91,'rubber',.75],[127,'vise',.61]],
 step:[[0,'rubber',.85],[13,'shoe',.62],[20,[1091,1,3,32],.32],[28,'latch',.34],[67,'pin',.16]],
 thump:[[0,'paper',1],[0,'rubber',.62],[4,[693,.93,2,35],.61],[44,'paper',.39],[81,[1715,1,3,57],.28]],
 snap:[[0,'pin',.73],[4,'latch',1],[8,[3833,.87,.15,8],.41],[37,'pin',.37]],
 tool:[[0,'vise',.76],[14,'latch',.48],[38,[3900,.94,6,59],.66],[159,'plate',1],[165,'steel',.73],[189,'vise',.73],[241,'pin',.17]],
 chirp:[[0,'pilot',.43],[7,'pin',.094]],
 pass:[[0,'pilot',.31],[79,'pilot',.24,1.157]],
 reject:[[0,'pilot',.42,.62],[145,'pilot',.37,.62]],
 alarm:[[0,'pilot',.48,.59],[216,'pilot',.39,.59],[432,'pilot',.34,.59]]
};
function strike(ctx,kind){
 const events=recipes[kind],n=Math.round((events.at(-1)[0]*.001+.9)*RATE);
 const v=new Float32Array(n);
 let end=0;
 for(const [delay,surface,amount,ratio=1] of events){
   const stable=surface==='pilot',start=Math.round(delay*.001*RATE*(stable?1:.93+.14*Math.random()));
   const gain=amount*(stable?1:.87+Math.random()*.26);
   if(Array.isArray(surface)){
      let [hz,q,rise,decay]=surface;
      const count=Math.min(n-start,Math.round((rise+decay*5.6)*RATE/1000));
      const stream=new Float32Array(count);
      grain(stream,[[hz,q,.92],[hz*.51,q*.91,.39]],'noise',0);
      const k=1000/(RATE*rise),fade=Math.exp(-1000/(RATE*decay));
      let env=gain;
      for(let i=0;i<count;i++,env*=fade)v[start+i]+=stream[i]*Math.min(1,i*k)*env;
      end=Math.max(end,start+count)
   }else for(const [f,a,d] of surfaces[surface]){
      let amp=a*gain*(stable?1:.87+.27*Math.random());
      const freq=f*ratio*(stable?1:.995+Math.random()*.01)/RATE,fall=Math.exp(-1/(d*RATE));
      const count=Math.min(n-start,Math.ceil(5.6*d*RATE));
      for(let i=0;i<count;i++,amp*=fall){
         const gate=Math.min(1,i/(stable?84:6));
         v[start+i]+=gate*amp*sin(i*freq)
      }
      end=Math.max(end,start+count)
   }
 }
 const playout=ctx.createBuffer(1,end,RATE),data=playout.getChannelData(0);
 let peak=.001;
 for(let i=0;i<end;i++){
   const a=v[i]*Math.min(1,(end-1-i)/160);
   data[i]=a;peak=Math.max(peak,Math.abs(a))
 }
 const scale=({tap:.32,pass:.14,reject:.16,alarm:.17,chirp:.135,hiss:.39,burst:.48,step:.48,snap:.46}[kind]||.58)/peak;
 for(let i=0;i<end;i++)data[i]*=scale;
 return playout
}

// Buffer reuse is per context. Each emitter has its own start point,
// bearings, slight speed drift and load response.
export function createAcoustics(ctx){
 const library=new Map(),active=new Set(),variants=new Map();
 let dead=false;
 const quiet={mod(){},stop(){}};
 function cached(key,build){
   if(!library.has(key))library.set(key,build());
   return library.get(key)
 }
 function play(buffer,to,loop,amp,rate){
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate;gain.gain.value=amp;
   src.connect(gain);gain.connect(to);
   function clear(){
      if(!active.delete(track))return;
      src.onended=null;src.disconnect();gain.disconnect()
   }
   let stopping=false;
   function stop(now=false){
      if(!active.has(track)||stopping&&!now)return;
      stopping=true;
      const t=ctx.currentTime;
      if(!now){
         gain.gain.cancelScheduledValues(t);
         gain.gain.setTargetAtTime(0,t,.008)
      }
      try{src.stop(now?t:t+.048)}catch{}
      if(now)clear()
   }
   const track={rate:src.playbackRate,level:gain.gain,stop,loop};
   active.add(track);src.onended=clear;
   src.start(ctx.currentTime,loop?Math.random()*buffer.duration:0);
   return track
 }
 function voice(kind,destination){
   if(dead||!Object.hasOwn(beds,kind))return quiet;
   const rows=beds[kind],isBed=kind==='air'||kind==='plant';
   const seed=Math.random()*23,slew=kind==='spindle'?.11:kind==='motor'?.074:.039;
   const sources=rows.map((row,j)=>{
     const buf=cached(kind+j,()=>makeBed(ctx,row));
     return {...play(buf,destination,true,0,row[1]),tuning:.985+.03*Math.random()}
   });
   let gone=false,oldSpeed=-1,oldLoad=-1,next=0;
   function mod(speed=1,load=1){
     if(gone||dead)return;
     speed=unit(Number.isFinite(speed)?speed:0);load=unit(Number.isFinite(load)?load:0);
     const now=ctx.currentTime;
     if(now<next&&Math.abs(speed-oldSpeed)<.006&&Math.abs(load-oldLoad)<.01)return;
     oldSpeed=speed;oldLoad=load;next=now+.08;
     const drift=.0018*Math.sin(now*4.6+seed)+.0029*Math.sin(now*1.31+seed);
     for(let i=0;i<sources.length;i++){
       const node=sources[i],idle=rows[i][1];
       const ratio=(idle+(1-idle)*speed)*(1+drift-.004*load)*node.tuning;
       const gain=isBed?.82+.18*load:i?.075+.325*speed+.6*load:.18+.55*speed+.27*load;
       node.rate.setTargetAtTime(ratio,now,i?slew*.71:slew);
       node.level.setTargetAtTime(gain,now,.024)
     }
   }
   mod(.25,.23);
   return {mod,stop(){if(gone)return;gone=true;for(const o of sources)o.stop()}}
 }
 function hit(kind,destination,level=1,pitch=1){
   if(dead||!Object.hasOwn(recipes,kind)||!Number.isFinite(level)||level<=0)return quiet;
   if(active.size>=56)for(const o of active)if(!o.loop){o.stop(true);break}
   const stable=['chirp','pass','reject','alarm'].includes(kind);
   const pick=stable?0:((variants.get(kind)||0)+1)%3;
   variants.set(kind,pick);
   const buffer=cached('x'+kind+pick,()=>strike(ctx,kind));
   const rate=Math.max(.6,Math.min(1.45,Number.isFinite(pitch)?pitch:1))*(stable?1:.96+.08*Math.random());
   return play(buffer,destination,false,unit(level)*(stable?1:.89+.11*Math.random()),rate)
 }
 function dispose(){
   dead=true;
   for(const o of active)o.stop(true);
   variants.clear();library.clear()
 }
 return {voice,hit,dispose}
}
