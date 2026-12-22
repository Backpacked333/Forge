import {acts,timeline13,minuteAt,clockText,leftText} from './story13.js';
import {recordings} from './voice-map12.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id),put=(id,v)=>{const n=$(id);if(n.textContent!==v)n.textContent=v};
// Plays the scenes of the other modes in order. The story owns the clock and
// the words; each picture is still the live simulation behind it.
export function makeStory({host}){
 const list=timeline13(recordings),total=list.at(-1).end,root=$('tale');
 const S={n:0,u:0,playing:false,begun:false,depth:false,ended:false,take:0};
 let drawn='';
 const act=(a,label,cls='',ic='')=>`<button class="${cls}" data-tale="${a}">${label}${ic?icon(ic):''}</button>`;
 const tool=(a,label,ic)=>`<button data-tale="${a}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
 root.innerHTML=`<article id="taleText" aria-live="polite"></article>
 <div id="taleBar"><div id="taleKeys">${tool('prev','Previous scene','prev')}<button id="talePlay" data-tale="play"></button>${tool('next','Next scene','next')}</div>
 <div id="taleMap" role="group" aria-label="Story scenes">${acts.map(([k,name],i)=>{const own=list.filter(b=>b.act===i);return `<div class="taleAct" style="flex:${own.length}"><div>${own.map(b=>`<button data-tale="to.${b.n}" title="${b.title}" aria-label="Scene ${b.n+1}: ${b.title}"><i></i></button>`).join('')}</div><button data-tale="to.${own[0].n}">${name}</button></div>`}).join('')}</div>
 <div id="taleClock"><b></b><span></span></div></div>`;
 const bars=[...root.querySelectorAll('.taleAct>div button')],groups=[...root.querySelectorAll('.taleAct')];
 function to(n,run=true){
   n=Math.max(0,Math.min(list.length-1,n));
   S.n=n;S.u=0;S.playing=run;S.begun=S.begun||run||n>0;S.depth=false;S.ended=false;S.take++;drawn='';
   host.enter(list[n]);return S
 }
 function start(n=0){S.begun=n>0;return to(n,false)}
 function step(d){
   if(d<0&&S.u*list[S.n].duration>3||d<0&&!S.n)return to(S.n);
   if(d>0&&S.n===list.length-1){S.u=1;S.playing=false;S.ended=true;return}
   to(S.n+d)
 }
 function tick(dt){
   if(S.playing){
     S.u+=dt/list[S.n].duration;
     if(S.u>=1){if(S.n<list.length-1)to(S.n+1);else{S.u=1;S.playing=false;S.ended=true}}
   }
   host.drive(list[S.n],S.u,dt)
 }
 function text(b){
   if(!S.begun)return `<h1>One order. <br>Eight hours.</h1><p>A supplier cancels at two. The truck leaves at ten. Follow 48 gearboxes through every decision, cut and check in between.</p>
     <div class="taleGo">${act('sound','Play with sound','cta','volume')}${act('play','Play silently','quiet')}</div><p class="taleSmall">${Math.round(total/60)} minutes, ${list.length} scenes. Every scene is a live simulation you can take over.</p>`;
   if(S.ended)return `<h1>That was one order.</h1><p>48 gearboxes, one near miss, ten minutes to spare. Now change something and see what happens.</p>
     <div class="taleGo">${act('own','Try your own part','cta')}${act('order','Run this order yourself','quiet')}</div><div class="taleGo">${act('to.0','Watch again','link','reset')}</div>`;
   const facts=`<dl>${b.facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
   return `<div class="taleWhere">${acts[b.act][1]}</div><h1>${b.title}</h1>`+(S.depth?
     `<div class="taleDepth"><h2>How it works</h2><p>${b.how}</p><h2>What could go wrong</h2><p>${b.risk}</p></div>`:`<p>${b.text}</p>`)+facts+
     `<div class="taleGo">${S.depth?act('more','Back to the story','cta'):act('more','How it works','quiet')}${act('take',b.try,'link','right')}</div>`
 }
 function paint(){
   const b=list[S.n],key=[S.n,S.begun,S.depth,S.ended,S.playing].join();
   if(key!==drawn){
     const words=[S.n,S.begun,S.depth,S.ended].join();
     if(root.dataset.words!==words){
       const box=$('taleText');box.innerHTML=text(b);root.dataset.words=words;box.scrollTop=0;
       box.classList.remove('in');void box.offsetWidth;box.classList.add('in')
     }
     drawn=key;root.classList.toggle('cover',!S.begun);root.classList.toggle('deep',S.depth);
     const play=$('talePlay'),label=S.playing?'Pause story':S.ended?'Replay story':'Play story';
     play.title=label;play.setAttribute('aria-label',label);play.innerHTML=icon(S.playing?'pause':S.ended?'reset':'play');
     bars.forEach((x,i)=>{x.classList.toggle('done',i<S.n);x.setAttribute('aria-current',String(i===S.n));if(i!==S.n)x.firstChild.style.width=''});
     groups.forEach((g,i)=>g.classList.toggle('on',i===b.act))
   }
   bars[S.n].firstChild.style.width=S.u*100+'%';
   const m=minuteAt(list,S.n,S.u),c=$('taleClock');
   c.hidden=!S.begun||m==null;c.firstChild.textContent=clockText(m);c.lastChild.textContent=leftText(m)
 }
 function press(a){
   const [k,v]=a.split('.');
   if(k==='sound'){host.sound(true);to(0)}
   if(k==='play'){if(!S.begun||S.ended)to(0);else{S.playing=!S.playing;S.depth=false;host.reset()}}
   if(k==='to')to(+v);if(k==='prev')step(-1);if(k==='next')step(S.begun?1:0);
   if(k==='more'){S.depth=!S.depth;S.playing=!S.depth}
   if(k==='take'){S.playing=false;host.open(list[S.n].open||list[S.n].scene)}
   if(k==='own')host.open(['cad']);if(k==='order')host.open(['order','order'])
 }
 root.onclick=e=>{const b=e.target.closest('[data-tale]');if(b)press(b.dataset.tale)};
 return {S,start,resume(){return to(S.n)},tick,paint,key(k){press({' ':'play',ArrowLeft:'prev',ArrowRight:'next'}[k]||'')},
   get frame(){const b=list[S.n];return {key:b.key,left:(1-S.u)*b.duration,next:list[S.n+1]?.key,take:S.take}}}
}
