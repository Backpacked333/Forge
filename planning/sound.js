// FORGE / procedural factory sound. All signals originate locally. The machine
// clock supplies timing, while the Web Audio clock keeps ramps and echoes smooth.
export function soundscape(){
  let ctx=null,on=false,engine=null,stopTimer;
  const bounded=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const mod=(n,d)=>((n%d)+d)%d, sin=Math.sin, tau=2*Math.PI;
  function build(c){
    const now=()=>c.currentTime;
    const gain=(v,dest)=>{const n=c.createGain();n.gain.value=v;n.connect(dest);return n};
    function filter(type,f,q,dest){
      const n=c.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(dest);return n
    }
    // Small stereo reflections. Early energy arrives from the two side walls.
    // The late diffuse tail is darker, so the metallic transients stay legible.
    const master=gain(0,c.destination), comp=c.createDynamicsCompressor();
    comp.threshold.value=-16;comp.knee.value=11;comp.ratio.value=5;comp.attack.value=.006;comp.release.value=.29;comp.connect(master);
    const hp=filter('highpass',34,.63,comp);
    const floor=filter('lowpass',5800,.56,hp),room=gain(1,floor),ui=gain(.93,hp),activity=gain(0,room);
    const background=gain(0,room),machines=gain(1,activity);
    let seed=0x314159;
    const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
    const mono=c.createBuffer(1,Math.floor(c.sampleRate*3.17),c.sampleRate);
    const samples=mono.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
    if(c.createConvolver){
      const impulse=c.createBuffer(2,Math.ceil(c.sampleRate*.84),c.sampleRate);
      for(let ch=0;ch<2;ch++){
        const wave=impulse.getChannelData(ch);
        let x=0;
        for(let i=0;i<wave.length;i++){
          const sec=i/c.sampleRate;
          x=.72*x+.28*(random()*2-1);
          if(sec>.043)wave[i]=x*.021*Math.exp(-sec*6.8);
        }
        for(let i=0;i<5;i++){
          const offset=[.017,.028,.039,.059,.091][i]+.004*ch+.004*random();
          wave[Math.round(c.sampleRate*offset)]=(i%2===0?1:-1)*(.26-.035*i);
        }
      }
      const space=c.createConvolver();
      space.normalize=false;space.buffer=impulse;
      const tap=filter('lowpass',3200,.62,space);
      room.connect(tap);
      ui.connect(gain(.28,tap));
      space.connect(gain(.43,hp));
    }
    function spatial(p,dest){
      if(!c.createStereoPanner)return dest;
      const n=c.createStereoPanner();n.pan.value=p;n.connect(dest);return n
    }
    // Reuse harmonic motor models and noise buffers, including a quieter
    // alternating bearing overtone rather than a constant full-band saw wave.
    const series=harm=>c.createPeriodicWave(new Float32Array(harm.length+1),new Float32Array([0,...harm]));
    const drive=series([1,.37,.234,.095,.064,.021,.04,.011]), gear=series([1,.135,.292,.054,.07,.035]),
      velvet=series([1,.185,.05,.012]), blade=series([1,.072,.054,.22,.09,.056,.024,.045]);
    const targets=new WeakMap();
    const chase=(p,value,duration=.05)=>{
      if(!p||!Number.isFinite(value)||targets.get(p)===value)return;
      targets.set(p,value);p.setTargetAtTime(value,now(),duration);
    };
    function voice(freq,pan,wave=drive,dest=machines){
      const n=c.createOscillator(),loc=spatial(pan,dest),amp=gain(0,loc);
      n.frequency.value=freq;n.setPeriodicWave(wave);n.connect(amp);n.start();
      return (v,hz=freq,x=pan,r=.064)=>{
        chase(amp.gain,v,r);
        if(v>.00001){chase(n.frequency,hz,.049);chase(loc.pan,x,.087)}
      }
    }
    function noise(f,q,pan,dest=machines){
      const src=c.createBufferSource(),loc=spatial(pan,dest),amp=gain(0,loc),band=filter('bandpass',f,q,amp);
      src.buffer=mono;src.loop=true;src.playbackRate.value=.891+random()*.202;src.connect(band);src.start(0,random()*2.7);
      return (v,hz=f,x=pan,r=.09)=>{
        chase(amp.gain,v,r);
        if(v>.00001){chase(band.frequency,hz,.095);chase(loc.pan,x,.08)}
      }
    }
    // Short decaying sounds release themselves. Use a filtered puff and two
    // resonances for a valve strike, each a few milliseconds apart.
    function hit(bus,pan,hz,end,amount,duration,delay=0,noisy=false,q=.91){
      const n=noisy?c.createBufferSource():c.createOscillator();
      const loc=spatial(pan,bus),vol=gain(0,loc),t0=now()+delay,t1=t0+duration;
      const pitch=noisy?filter('bandpass',hz,q,vol):n;
      if(noisy){n.buffer=mono;n.connect(pitch)}
      else {n.type='sine';n.connect(vol)}
      pitch.frequency.setValueAtTime(hz,t0);pitch.frequency.exponentialRampToValueAtTime(end,t1);
      vol.gain.setValueAtTime(0,t0);
      vol.gain.linearRampToValueAtTime(amount,t0+Math.min(noisy?.006:.009,duration*.2));
      vol.gain.exponentialRampToValueAtTime(.00001,t1);
      if(noisy)n.start(t0,.6+random());else n.start(t0);
      n.stop(t1+.01);
      n.onended=()=>{n.disconnect();vol.disconnect();if(noisy)pitch.disconnect();if(loc!==bus)loc.disconnect()};
    }
    function valve(pos,level,length=.225){
      hit(machines,pos,1540,485,.147*level,length,0,true,.76);
      hit(machines,pos,435,272,.038*level,.091,.005);
      hit(machines,pos,143,79,.047*level,.137,.014);
    }
    function knock(pos,k){
      hit(machines,pos,174,65,.069*k,.18);
      hit(machines,pos,795,681,.024*k,.126,.009);
      hit(machines,pos,2330,806,.049*k,.133,.002,true,.87);
    }
    let beepAt=-1;
    function cue(freq=540,d=.145){
      if(now()-beepAt<.043)return;
      beepAt=now();
      const hz=bounded(+freq||540,110,1480),len=bounded(+d||.145,.055,.67);
      hit(ui,-.07,hz*.993,hz,.049,len);
      hit(ui,.12,hz*1.499,hz*1.5,.019,len*1.28,.013);
      hit(ui,.04,hz*.5,hz*.5,.018,len*1.51,.005);
    }
    const drones=[61.735,92.5,123.65,184.835,277.18,329.63].map((hz,i)=>
      [voice(hz,[0,-.2,.29,-.58,.51,.32][i],velvet,background),hz,[.042,.019,.018,.015,.011,.007][i]]);
    const fans=[noise(230,1,-.6,background),noise(417,.95,.58,background)];
    const mains=voice(119.6,-.04,drive,background);
    const rotary=voice(134,.23,drive),whine=voice(384,.15,blade),actuator=voice(272,-.3,gear),
      coolant=noise(1760,.89,.15),texture=noise(980,1.7,-.13),vent=noise(620,.82,.29),
      carrier=voice(126,-.37,drive,activity),wheels=noise(485,1.3,.12,activity),
      distant=voice(167,.06,gear,activity),distantAir=noise(1170,1.11,-.43,activity);
    let previousId='',prior=0,prevTime=0,prevFail=false,prevHold=false,prevPause=true,qa=0,
      first=true,lowpass=-1;
    const smooth=x=>(x=bounded(x,0,1),x*x*(3-2*x));
    const gate=(p,a,b,f=.22)=>smooth((p-a)/f)*smooth((b-p)/f);
    const servo=(p,a,b)=>p<=a||p>=b?0:sin(Math.PI*(p-a)/(b-a));
    const armSteps=[0,.68,.963,1.711,2.94,3.989,4.443,4.75,5.302,6.433,7.657,14.336,15.587,16.717,17.169,17.483,17.953,18.926,20.012,20.425,20.685,21.307,22];
    const contacts=[.826,4.536,17.345,20.558];
    function update(t,dt,S={}){
      if(!Number.isFinite(t))return;
      const wall=now(),paused=!!S.paused,id=S.id||'',page=S.page||'home';
      const locked=!!(S.scan&&id==='qa'||S.fail&&id==='m2');
      const changed=id!==previousId,instant=first||changed||paused!==prevPause||prevHold!==!!S.scan||prevFail!==!!S.fail;
      if(!instant&&(wall-lowpass)<1/32)return;
      lowpass=wall;
      // The CMM freezes when a sample is on hold, even if the rest of the
      // factory continues to run. Seek backwards without replaying old events.
      if(first||t<prevTime)qa=t;else if(!S.scan)qa+=t-prevTime;
      const speed=bounded(+S.speed||1,.5,4), pitch=1+.041*Math.log2(speed),
        abstract=['part','money','network','assembly'].includes(page)||id==='lab',
        wide=page==='home'||page==='walk'||page==='shift'||page==='plan',
        night=!!S.night, mill=/^m[1-4]$/.test(id),active=!locked&&!paused;
      const phase=mill?mod(Number.isFinite(S.cellPhase)?S.cellPhase:t,22):
        id==='prep'?mod(t,7.8):id==='qa'?mod(qa,17.4):id==='dock'?mod(t,3.15):
        id==='printer'?mod(t+31,68):id==='finish'?mod(t,3):mod(t,22);
      const period=mill?22:id==='prep'?7.8:id==='qa'?17.4:id==='dock'?3.15:id==='printer'?68:id==='finish'?3:22;
      const delta=mod(phase-prior,period);
      const fire=v=>active&&!first&&!changed&&!prevPause&&t>=prevTime&&delta>0&&delta<.68&&mod(v-prior,period)>1e-7&&mod(v-prior,period)<=delta;
      if(!first&&!paused){
        if(S.fail&&!prevFail||S.scan&&!prevHold){
          hit(ui,-.18,329.63,311,.045,.32);
          hit(ui,.13,246.94,245,.045,.42,.175);
          if(S.fail)hit(activity,-.25,244,46,.058,.83,.056);
        }else if((prevFail&&!S.fail||prevHold&&!S.scan)&&!changed){
          hit(ui,-.08,369.99,370,.032,.26);
          hit(ui,.21,554.37,554,.028,.39,.127);
        }
      }
      // Leave UI feedback available during pause. Ceiling ventilation and
      // pitched score share a slowly breathing, stereo open-fifth pitch field.
      chase(activity.gain,paused?0:night?.73:1,paused?.05:.17);
      chase(background.gain,paused?0:night?.75:1,paused?.094:.35);
      chase(machines.gain,locked||abstract?0:1,.128);
      chase(floor.frequency,abstract?1440:night?3160:id==='qa'?3980:6200,.51);
      for(let i=0;i<drones.length;i++){
        const [note,hz,level]=drones[i], swell=.64+.32*sin(wall*(.128+i*.05)+i*1.994);
        note(level*swell*(abstract?1.49:wide?1.23:.88),hz+.128*sin(.28*wall+.54*i),undefined,.65);
      }
      mains((abstract?.004:.015)+.003*sin(.81*wall),119.82+.23*sin(.295*wall),undefined,.61);
      fans[0](abstract?.049:.162,244+24*sin(.47*wall),undefined,.5);
      fans[1](abstract?.04:.103,411+32*sin(.32*wall+.41),undefined,.5);
      // Track the nearest pair of counter-running carts on the two long rails.
      const u=mod(t*.019+.117,.25),pass=sin(tau*(u-.117)*2),near=Math.exp(-6.1*pass*pass);
      const riding=id==='agv',move=abstract?0:riding?1:near*(wide?.86:.34);
      const loc=riding?.21*sin(t*.67):.93*pass;
      carrier(move*(.031+.0023*sin(t*13.5)),(130+(riding?5*sin(t*.66):-11*pass))*pitch,loc);
      wheels(move*.123,430+190*near,loc);
      const floorMix=abstract?0:wide?.99:.31, distantPhase=mod(t+4.13,11);
      distant(.016*floorMix,149+35*gate(distantPhase,.2,4.8,.8)+3*sin(t*5),.48*sin(t*.174));
      distantAir(.076*floorMix*(.56+gate(distantPhase,1,6,.6)),1040+113*sin(t*2),-.49*sin(t*.134+.76));
      // Each machine gets an individual continuous mix plus contact transients.
      // Parameter ramps crossfade between cameras without rebuilding the graph.
      let motor=0,mhz=122,gearV=0,ghz=371,driveV=0,dhz=197,
        air=0,ahz=1775,grit=0,thz=890,flow=0,fhz=336,pan=0;
      const p=phase;
      if(mill){
        const spindle=gate(p,7.48,14.55,.95),cut=gate(p,8.75,13.45,.127);
        const slide=servo(p,6.488,7.331)+servo(p,14.737,15.567);
        let arm=0;
        for(let i=0;i<armSteps.length-1;i++){
          if(i===1||i===6||i===10||i===14||i===19)continue;
          arm+=servo(p,armSteps[i],armSteps[i+1]);
        }
        pan=.15-.47*arm;
        motor=.012+.036*spindle;mhz=98+89*spindle+3.2*sin(t*4.2)*cut;
        gearV=.016*spindle+.008*cut;ghz=184+spindle*(274+8*sin(t*3.49));
        driveV=.029*arm+.02*slide;dhz=153+166*arm+39*slide;
        grit=.083*cut+.059*slide+.039*arm;thz=597+198*arm+620*cut+90*sin(t*7.3);
        air=.155*cut;ahz=2180+215*sin(t*3.85);flow=.045+.041*spindle;
        for(let v of contacts)if(fire(v))valve(v<1||v>19?-.39:.07,.85);
        if(fire(4.443)||fire(20.426))knock(-.03,.81);
        if(fire(7.33)||fire(15.566))knock(.2,.89);
        if(fire(8.77))valve(.25,.49,.47);
      } else if(id==='prep'){
        const feed=servo(p,.12,1.36)+servo(p,5.39,7.59);
        const blade=gate(p,1.62,5.32,.62),cut=gate(p,2.55,4.64,.35);
        motor=.019+.023*blade;mhz=87+104*blade;
        gearV=.018*blade;ghz=213+blade*(334+11*sin(8*p));
        driveV=.019*feed;dhz=122+62*feed;
        grit=.15*cut;thz=1380+112*sin(17*t);
        air=.09*cut;ahz=2480;pan=.15;
        if(fire(1.71)||fire(5.27))valve(-.11,.8);
        if(fire(7.55))knock(.56,.76);
      } else if(id==='qa'){
        const u=mod(p,2.34)/2.34,v=(p-14.04)/3.36;
        const strafe=p<14.04?servo(u,.04,.438):servo(v,.02,.51),
          lower=p<14.04?servo(u,.46,.688)+servo(u,.793,.984):servo(v,.55,.72)+servo(v,.82,.983);
        driveV=.016*strafe+.012*lower;dhz=213+131*strafe+44*lower;
        flow=.043;fhz=667;pan=-.13+.21*sin(p*2.7);
        for(let j=0;j<7;j++)if(fire(j===6?16.46:j*2.34+1.688)){
          hit(machines,pan,875,698,.012,.07);
          hit(machines,.37,j===6?739.99:554.37,j===6?740:554,.018,.13,.033);
        }
      } else if(id==='printer'){
        const extrude=gate(p,0,60,.57),osc=tau*p*32/60;
        const axis=Math.abs(sin(osc)),travel=servo(p,61.15,63.3)+servo(p,64.11,66.29);
        motor=.022;mhz=104+9*travel;
        driveV=.024*extrude+.019*travel;dhz=147+87*axis+56*travel;
        gearV=.0073*extrude;ghz=364+81*Math.abs(Math.cos(osc));
        grit=.052*(extrude+travel);thz=647+244*axis;
        flow=.079;fhz=451;pan=.46*Math.cos(osc);
        if(fire(61.07)||fire(67.62))knock(.14,.54);
      } else if(id==='dock'){
        const i=servo(p,1.153,3.15);
        motor=.023*i;mhz=82+62*i;
        grit=.087*i;thz=402+239*i;flow=.046;fhz=651;
        driveV=.023*(servo(p,.036,.43)+servo(p,.62,1.017));
        dhz=274+29*sin(6.3*p);pan=.12*sin(t*2);
        if(fire(.42))knock(-.12,.87);
        if(fire(.607))valve(-.1,.61);
        if(fire(2.938))hit(machines,.47,740,740,.018,.139);
      } else if(id==='finish'){
        motor=.035;mhz=112+3*sin(4.68*t);gearV=.009;ghz=248;
        air=.112+.033*sin(t*2.094);ahz=2098+12*sin(t*15);
        flow=.125;fhz=516+34*sin(t*2.8);grit=.1;thz=841+83*sin(t*6.05);pan=.14;
        if(fire(.54))valve(.51,.6,.62);
      } else if(id==='stores'){
        flow=.061;fhz=563;pan=-.44;
        if(fire(6.19)||fire(17.22))knock(-.6,.39);
      }
      rotary(motor,mhz*pitch,pan*.58);whine(gearV,ghz*pitch,pan*.69);
      actuator(driveV,dhz*pitch,pan,.042);
      coolant(air,ahz,pan+.146);texture(grit,thz,pan);vent(flow,fhz,-.25);
      previousId=id;prior=phase;prevTime=t;prevPause=paused;prevHold=!!S.scan;prevFail=!!S.fail;first=false;
    }
    return {update,cue,fade:v=>{
      if(v)first=true;
      chase(master.gain,v?.73:0,v?.055:.017);
    }};
  }
  function toggle(){
    if(!ctx){
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)return false;
      try{ctx=new Audio({latencyHint:'interactive'});engine=build(ctx)}
      catch{ctx?.close?.()?.catch?.(()=>{});ctx=null;return false}
    }
    clearTimeout(stopTimer);
    on=!on;
    if(on){
      ctx.resume().catch(()=>{on=false});
      engine.fade(true);
    }else{
      engine.fade(false);
      stopTimer=setTimeout(()=>{if(!on)ctx.suspend().catch(()=>{})},113);
    }
    return on;
  }
  return {toggle,update(t,dt,S){if(on)engine.update(t,dt,S)},cue(freq,d){if(on)engine.cue(freq,d)},get enabled(){return on}};
}
