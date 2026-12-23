// Decides what the guide says next. It has no audio in it, so the same rules
// run in the tests. A view is a queue: the line that opens it, a follow-up,
// then every deeper line that is true of what is on screen.
import {cue11,continuation11} from './guide11.js';
import {insight12} from './insight12.js';

export function queue12(f){
 const primary=cue11(f);
 // The walkthrough says one line per step and then lets the picture finish.
 if(f.story&&!f.modal)return [primary].filter(Boolean);
 const follow=continuation11(f,primary);
 return [...new Set([primary,follow,...insight12(f)].filter(Boolean))]
}
// What the viewer chose to look at. A change here interrupts the guide.
// Something that merely finished in the simulation doesn't.
export function subject12(f){
 const s=f.job||{},x=f.state||{};
 if(f.modal)return f.modal+f.page;
 if(f.mode==='vision')return f.cue;
 if(f.story)return 'walk/'+f.story.key;
 return [f.mode,...(f.mode==='production'?[s.mode,s.selected,s.focus,s.tracking,s.own,s.tracking&&s.trace,s.compare,s.offline,s.qty]:
   f.mode==='explore'?[s.lens,s.focus?.id,s.product,s.issue,s.lots>1]:
   f.mode==='cad'?[s.phase,s.job?.id,s.job?.metal,s.job?.offline]:
   f.mode==='order'?[s.shot?.key]:
   f.mode==='cell'?[s.scene,s.news,s.news&&s.run?.finish,s.correcting,s.run?.options.limit,s.scene==='order'&&s.run?.options.mills]:[f.chapter,x.outage])].join()
}
const GAP=750;
export function createGuide12(){
 const heard=new Map();
 let current=null,opening='',subject='',doneAt=0,held=false,playing=null,scene='',asked=false;
 const fresh=q=>q.find(k=>!heard.has(k));
 // left is the time remaining in a guided shot, Infinity in an open view.
 function next(f,{time,done=false,left=Infinity,length=()=>8,restart=false}){
   const queue=queue12(f),primary=cue11(f),about=subject12(f);
   const moved=about!==subject,opened=primary!==opening;
   if(f.scene!==scene||f.playing||moved)held=false;
   else if(playing&&!f.playing&&f.progress<.995)held=true;
   scene=f.scene;playing=f.playing;subject=about;opening=primary;
   if(restart&&current&&!moved&&!opened){doneAt=0;return current}
   const open=!Number.isFinite(left);
   const deeper=()=>{const k=fresh(queue);return k&&(open||left>=length(k)*.55)?k:''};
   if(opened||current==null||moved&&(done||!queue.includes(current))){
     doneAt=0;asked=false;
     // Coming back to an open view continues with something new.
     const first=opened&&!(open&&heard.has(primary)&&fresh(queue))?primary:'';
     current=first||deeper()||(done&&!opened?current:'');
     if(current)heard.set(current,time);
     return current
   }
   if(asked){
     asked=false;
     const k=fresh(queue)||queue.filter(k=>k!==current).sort((a,b)=>heard.get(a)-heard.get(b))[0];
     if(k){doneAt=0;heard.set(current=k,time)}
     return current
   }
   if(!done&&current){doneAt=0;return current}
   doneAt||=time;
   if(time-doneAt<GAP||held)return current;
   const k=deeper();
   if(k){doneAt=0;heard.set(current=k,time)}
   return current
 }
 return {next,
   more(){asked=true},
   // Clips that could follow, so the engine can fetch one ahead of time.
   ahead(f){return queue12(f).find(k=>k!==current&&!heard.has(k))||''},
   available(f){return queue12(f).filter(k=>k!==current).length},
   get heard(){return heard.size}
 }
}
