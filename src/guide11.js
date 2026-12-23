import {orderCue,orderScripts} from './ordervoice11.js';
import {cadCue,cadScripts} from './cadvoice11.js';
import {campusCue,campusScripts} from './campusvoice11.js';
import {detailScripts} from './detailvoice11.js';
import {depthScripts} from './depthvoice11.js';
import {pageScripts} from './pagevoice11.js';
import {insightScripts} from './insight12.js';
import {visionScripts} from './visionvoice15.js';
import {walkScripts} from './walk16.js';
import {cellCue,cellScripts} from './cellvoice14.js';
export const scripts={...orderScripts,...campusScripts,...cadScripts,...detailScripts,...depthScripts,...pageScripts,...insightScripts,...visionScripts,...walkScripts,...cellScripts};
export function continuation11(f,primary){
 if(!primary||f.job?.follow)return '';
 const next='why_'+primary.slice(primary.indexOf('_')+1);
 if(!scripts[next])return '';
 if(f.modal)return f.modal==='svDialog'&&['d_proof','d_schedule'].includes(primary)?next:'';
 if(f.mode==='order')return f.job.shot.key==='hero'?next:'';
 if(f.mode==='cad')return f.job.phase==='intake'?next:'';
 if(f.mode==='explore')return f.job.done?'':next;
 if(f.mode==='production')return !f.job.auto&&f.job.mode==='production'?next:'';
 if(f.mode==='network')return next;
 return ''
}
const cadTimes=[0,12,8,8,9,10,6,17,6,9,7,10];
const batchTimes=[9,13,12,15,68,16];
const mapTab={flow:'d_plan',geometry:'d_file',route:'d_route',stock:'d_stock',calendar:'d_calendar',packet:'d_packet',quality:'d_labQuality',about:'d_model'};
export function cue11(f){
 const {job:s,progress:p,mode}=f;
 if(f.modal){
    if(f.modal==='svDialog')return f.page==='options'?'d_order':'d_'+f.page;
    if(f.modal==='pxDialog')return mapTab[f.page]||'';
    if(f.modal==='logic')return scripts['p_'+f.page]?'p_'+f.page:'p_model';
    if(f.modal==='panel')return scripts['p_'+f.page]?'p_'+f.page:'';
    if(f.modal==='plantDialog')return 'd_context';
    return ''
 }
 if(mode==='vision')return f.cue;
 if(f.story)return f.story.voice;
 if(mode==='explore'&&s.follow){
    if(s.lens==='rail')return s.focus===s.leg?.start?'f_pick':'f_drop';
    if(s.lens==='tiles'&&s.issue!=='tile'){
       const dest=s.leg?.dest?.kind;
       if(dest==='cnc'&&s.product===0)return 'f_toMill';
       if(dest==='inspect'&&s.leg?.start?.kind==='cnc')return 'f_toQa';
       if(dest==='assembly')return 'f_toBench';
       if(dest==='ship')return 'f_toDock';
       return 'p_forward'
    }
    if(s.lens==='inspect')return 'f_check';
    if(s.lens==='ship')return 'f_pack'
 }
 if(mode==='production'&&s.mode==='production'){
    if(s.shot?.headline==='Hold the pallet')return 'p_buffer';
    if(s.tracking&&!s.leg&&s.selected<0&&s.p<1)return 'p_buffer'
 }
 return mode==='order'?orderCue(f):mode==='cad'?cadCue(f):mode==='cell'?cellCue(f):campusCue(f)
}
function next(p,ends){
 for(let end of ends)if(end>p)return end;
 return 1
}
// Seconds remaining in a physical shot at normal transport speed. A shorter
// recording never stretches a scene. For longer clips, pace the movement so
// the geometry and the explanation reach the transition together.
export function available11(f){
 const {job:s,progress:p,mode}=f;
 // The cell runs on its own clock and never waits for the guide.
 if(f.modal||!f.playing||!f.story&&mode==='cell')return Infinity;
 if(f.story)return f.story.left;
 let end=1,duration=f.duration||0;
 if(mode==='order'){
    duration=s.shot.duration;
    const op=s.shot.key;
    if(op==='scan')end=next(p,[.595]);
    if(op==='cut')end=next(p,[.55]);
    if(op==='fit')end=next(p,[.30,.65]);
    if(op==='bench')end=next(p,[.565]);
    if(op==='outage'&&s.auto)end=next(p,[.35])
 }else if(mode==='cad'){
    duration=cadTimes[s.step];
    if(s.phase==='read')end=next(p,[.32]);
    if(s.phase==='inspect'){
       const bad=s.fault&&s.fault!=='normal';
       duration=bad?26:9;end=next(p,bad?[.16,.36,.68,.88]:[.8]);
    }
 }else if(mode==='explore'){
    if(!s.shot||!s.follow)return Infinity;
    duration=(s.shot.end-s.shot.start)/s.shot.rate
 }else if(mode==='production'){
    duration=batchTimes[s.step]||0;
    // The wide view between guided visits lasts until the next appointment.
    if(s.mode==='production'&&s.auto&&s.score&&!s.shot){
       const to=[...s.score.cuts,...s.score.extra||[],{start:s.plan.end}].map(c=>c.start).filter(m=>m>s.minute);
       return to.length?(Math.min(...to)-s.minute)/(s.minute<s.score.first?s.score.first/7:s.score.speed):0
    }
    if(s.mode==='production'&&s.shot?.pace>0&&Number.isFinite(s.shot?.end))return Math.max(0,(s.shot.end-s.minute)/s.shot.pace)
 }else if(f.chapter==='plant')end=next(p,[.22,.42,.61,.804]);
 if(f.chapter==='gate'&&f.state.bad)end=next(p,[.795]);
 if(f.chapter==='setup'&&!f.state.safe)end=next(p,[.81]);
 return Math.max(0,(end-p)*duration)
}
export function nextCue11(f){
 if(f.story)return f.story.next||'';
 if(f.mode!=='order'||f.modal)return '';
 const j=f.job,p=f.progress;
 if(!j?.path?.length)return '';
 if(j.shot.key==='hero')return 'o_master';
 let idx=j.shot.n+1;
 const next=j.path[idx]; if(!next)return '';
 const cue=orderCue({...f,job:{...j,shot:next,p:0,focus:'',camera:'',mode:next.key==='outage'?'wait':j.mode}});
 return cue
}
// ends holds the measured finish of each phrase, as a fraction of the clip.
export function segments11(text,ends){
 const words=text.split(/\s+/),out=[];let start=0;
 while(start<words.length){
    let n=Math.min(start+10,words.length);
    for(let i=start+2;i<n;i++)if(/[.?!]$/.test(words[i])){n=i+1;break}
    if(n<words.length&&!/[.?!]$/.test(words[n-1])){
       const comma=words.slice(start,n).findLastIndex(w=>w.endsWith(','));
       if(comma>3)n=start+comma+1;
       if(words.length-n===1)n++
    }
    out.push(words.slice(start,n).join(' '));start=n
 }
 let sum=0;
 const chunks=out.map(label=>{const w=label.match(/[aeiouy]+/gi)?.length||1;sum+=w+label.length*.135+(/[.?!]$/.test(label)?2:0);return {label,end:sum}});
 return chunks.map((c,i)=>({...c,end:ends?.length===chunks.length?ends[i]:c.end/sum}))
}
