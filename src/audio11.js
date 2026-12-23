import {createFloorAudio} from './factory-audio12.js';
import {cue11,available11,nextCue11,scripts,segments11} from './guide11.js';
import {createGuide12} from './narrator12.js';
import {recordings} from './voice-map12.js';
import {controls11} from './sound-controls11.js';
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
const volume=(node,to,ctx,time=.021)=>node.gain.setTargetAtTime(to,ctx.currentTime,time);
export function installAudio(){
 const ui=controls11({toggle,replay,adjust,more}),levels=ui.settings,guide=createGuide12();
 let enabled=false,ctx,master,voice,floor,run,last,scrub=0,scale=1,restart=false,again=false,failed=false;
 const cache=new Map();
 function start(){
    if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
       const out=ctx.createGain(),limit=ctx.createDynamicsCompressor();
       out.gain.value=.87;out.connect(ctx.destination);
       Object.assign(limit.threshold,{value:-5});limit.ratio.value=9;limit.knee.value=5;
       limit.attack.value=.003;limit.release.value=.15;limit.connect(out);
       master=ctx.createGain();master.gain.value=0;master.connect(limit);
       voice=ctx.createGain();voice.gain.value=levels.voice*.011;voice.connect(master);
       floor=createFloorAudio(ctx,master);floor.headphones(levels.headphones)
    }
    if(!document.hidden)ctx.resume().catch(()=>{failed=true});
    volume(master,1,ctx);failed=false
 }
 function load(key){
    if(cache.has(key)){
       const b=cache.get(key);cache.delete(key);cache.set(key,b);
       return b
    }
    const req=fetch('assets/voice/'+recordings[key][0])
       .then(r=>{if(!r.ok)throw Error('Missing narration');return r.arrayBuffer()})
       .then(data=>ctx.decodeAudioData(data))
       .catch(()=>{cache.delete(key);return null});
    cache.set(key,req);
    if(cache.size>16)cache.delete(cache.keys().next().value);
    return req
 }
 function position(r){
    return r.source?Math.max(0,Math.min(r.duration,ctx.currentTime-r.start)):r.offset
 }
 function stop(r){
    if(r?.source){
       r.offset=position(r);
       volume(r.send,0,ctx,.008);r.source.stop(ctx.currentTime+.038);r.source=null;
    }
 }
 function play(r){
    const src=ctx.createBufferSource(),send=ctx.createGain();
    src.buffer=r.buffer;send.gain.value=0;send.connect(voice);src.connect(send);
    r.source=src;r.start=ctx.currentTime-r.offset;r.send=send;
    volume(send,1,ctx,.009);src.start(ctx.currentTime,r.offset);
    src.onended=()=>{
       src.disconnect();send.disconnect();
       if(r.source===src){r.source=null;r.done=true;r.offset=r.duration}
    }
 }
 // Silence the line now. The next picture decides whether it carries on. A pause
 // also ends an earlier request to hear the line on a step that stands still.
 function hold(){stop(run);if(run)run.again=false;again=false}
 function toggle(){
   if(!enabled){
     try{start()}catch{failed=true}
   }
   enabled=!enabled;ui.enable(enabled);scale=1;
   if(!enabled){
      stop(run);run=null;last=null;
      ui.draw('','','Sound off','',false,{});
      if(master)volume(master,0,ctx,.013);
      setTimeout(()=>{if(!enabled&&ctx)ctx.suspend().catch(()=>{})},110)
   }else {restart=again=true;adjust()}
 }
 function replay(){
    if(!enabled)toggle();
    ui.restore();adjust();restart=again=true;
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{failed=true})
 }
 function more(){
    if(!enabled)toggle();
    ui.restore();adjust();guide.more()
 }
 function adjust(){
    if(voice)volume(voice,levels.voice*.011,ctx);
    floor?.headphones(levels.headphones);
    if(!levels.voice){stop(run);run=null;scale=1}
 }
 function visibility(){
    if(!ctx||!enabled)return;
    if(document.hidden)ctx.suspend().catch(()=>{});
    else ctx.resume().catch(()=>{failed=true})
 }
 document.addEventListener('input',e=>{
   if(e.target.type==='range'&&!e.target.closest('#mix11,dialog,#vision')){
      scrub=performance.now()+180;scale=1;stop(run);run=null
   }
 },true);
 let lastText=null,parts=[];
 function frame(f){
    // Every arrival at a step of the walkthrough starts its line from the first word.
    if(f.story&&last&&(last.step!==f.story.key||last.take!==f.story.take))restart=true;
    const primary=cue11(f);
    const fast=f.rate>1&&f.playing&&!f.modal;
    const time=performance.now();
    const was=last,change=was?.scene!==f.scene;
    // An automatic wrap on a repeating camera is not a user seek.
    const looping=!!f.story||f.mode==='explore'&&!f.job.follow;
    const seek=!change&&!looping&&(was.progress>f.progress+.003||f.progress-was.progress>.14);
    const left=available11(f)/(f.rate||1);
    const speaks=enabled&&levels.voice&&!fast;
    const key=speaks?guide.next(f,{time,restart,done:!run||!!(run.done||run.error),left,length:k=>recordings[k]?.[1]||8}):primary;
    const text=scripts[key]||'',meta=recordings[key];
    const drag=time<scrub;
    const audible=enabled&&ctx&&!failed&&!document.hidden;
    const allow=audible&&!drag&&!fast&&levels.voice&&meta;
    scale=1;
    if(text!==lastText){lastText=text;parts=text?segments11(text,meta?.[2]):[]}
    if(!allow||restart||seek||key!==run?.key){
       stop(run);run=null
    }
    if(allow){
       if(!run){
          run={key,primary,scene:f.scene,offset:0,duration:meta[1],paused:!!f.story&&!f.playing&&!again,again,created:time,ready:time+(restart||!was?0:55)}
       }else if(f.mode==='vision')run.paused=false;
       // Someone who asks for a line while the step is paused still gets to hear it.
       else if(!f.modal&&(was?.playing!==f.playing&&!change||f.story&&!run.again&&run.paused===f.playing)&&!run.done){
          run.paused=!f.playing&&(!!f.story||f.progress<.995);
          if(run.paused)stop(run)
       }
       if(!run.loading&&time>=run.ready){
          const current=run;current.loading=true;
          load(key).then(buffer=>{
             if(current!==run)return;
             if(!buffer){current.error=true;return}
             current.buffer=buffer;current.duration=buffer.duration;
             for(const next of new Set([nextCue11(f),guide.ahead(f)]))if(next&&next!==key&&recordings[next])load(next);
          })
       }
       if(run.buffer&&!run.done&&!run.paused&&!run.source&&ctx.state==='running')play(run);
       if(!run.done&&!run.error&&f.playing&&!run.paused&&!f.modal&&ctx.state==='running'&&(run.source||time-run.created<1600)){
          const needs=run.duration-position(run)+.18;
          if(Number.isFinite(left)&&left>0)scale=Math.min(1,Math.max(.09,left/needs))
       }
    }
    let speaking=!!run?.source;
    if(audible)floor.tick({...f,drag},levels.factory/100,speaking,drag||seek||restart);
    const pos=run?position(run):0,len=run?.duration||meta?.[1]||0;
    const subtitle=speaking||run?.paused?parts.find(c=>c.end>=pos/len)?.label||'':'';
    const state=!enabled?'Sound off':failed?'Audio unavailable':!levels.voice?'Factory only':drag?'Seeking':fast?'Fast playback':!meta?'Guide idle':run?.error?'Recording unavailable':run?.done?'Complete':run?.paused?'Paused':speaking?'Narrating':ctx?.state!=='running'?'Tap replay':'Loading';
    ui.draw(text,subtitle,state,len?stamp(pos)+' / '+stamp(len):'',speaking,f,guide.available(f));
    last={scene:f.scene,playing:f.playing,progress:f.progress,step:f.story?.key,take:f.story?.take};restart=again=false
 }
 return {get enabled(){return enabled},get active(){return enabled||!document.getElementById('mix11').hidden},
      toggle,adjust,replay,hold,frame,show:ui.show,pace(dt){return dt*scale},visibility,chime(){}}
}
