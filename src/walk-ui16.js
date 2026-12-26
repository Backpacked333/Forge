import {parts,steps,timeline16,shotAt,minuteAt,clockText,leftText,truth16} from './walk16.js';
import {recordings} from './voice-map12.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id);
// One guided path through the simulators. The walk owns the words, the clock and
// the order of things. The picture is always the simulator itself, so a choice
// made here changes the same plan, machine or night you could open on your own.
export function makeWalk({host}){
 const list=timeline16(recordings),total=list.at(-1).end,root=$('walk'),truth=truth16(host.network);
 const S={n:0,u:0,v:0,shot:-1,playing:false,begun:false,depth:false,ended:false,pick:null,result:null,take:0};
 let drawn='',words='';
 const act=(a,label,cls='',ic='')=>`<button class="${cls}" data-walk="${a}">${label}${ic?icon(ic):''}</button>`;
 const tool=(a,label,ic)=>`<button data-walk="${a}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
 root.innerHTML=`<article id="walkText" aria-live="polite"></article>
 <div id="walkBar"><div id="walkKeys">${tool('prev','Previous step','prev')}<button id="walkPlay" data-walk="play"></button>${tool('next','Next step','next')}</div>
 <div id="walkMap" role="group" aria-label="Steps">${parts.map(([name,short],i)=>{const own=list.filter(b=>b.part===i);return `<div class="walkPart" style="flex:${own.length}"><div>${own.map(b=>`<button data-walk="to.${b.n}" title="${b.title}" aria-label="Step ${b.n+1}: ${b.title}"><i></i></button>`).join('')}</div><button data-walk="to.${own[0].n}" title="${name}">${short}</button></div>`}).join('')}</div>
 <div id="walkClock"><b></b><span></span></div></div>`;
 const bars=[...root.querySelectorAll('.walkPart>div button')],groups=[...root.querySelectorAll('.walkPart')],text=$('walkText');
 function to(n,run=true){
  n=Math.max(0,Math.min(list.length-1,n));
  Object.assign(S,{n,u:0,v:0,shot:0,playing:run,begun:S.begun||run||n>0,depth:false,ended:false,pick:null,result:null});
  S.take++;drawn='';host.hush();host.enter(list[n],list[n].shots[0],-1);return S
 }
 // Open the cover, or a step from a link. Nothing plays until the first press, so sound can start with it.
 function open(key=''){const n=Math.max(0,list.findIndex(b=>b.key===key));S.begun=!!key;return to(n,false)}
 function step(d){
  if(d<0&&S.u*list[S.n].duration>3||d<0&&!S.n)return to(S.n);
  if(d>0&&S.n===list.length-1){S.u=1;S.playing=false;S.ended=true;return}
  to(S.n+d)
 }
 function shoot(at){if(at.i!==S.shot){S.shot=at.i;host.enter(list[S.n],at.shot,S.n)}return at}
 // A choice can come before its machine has finished loading. Then it is made as soon as it can be.
 function settle(){const b=list[S.n],live=host.choose(b.key,S.pick);S.result=live===null?null:b.choice.show(S.pick,truth,live)}
 function tick(dt){
  const b=list[S.n];
  if(S.pick!=null){
   // The step waits while someone tries things. The machine doesn't.
   if(!S.result)settle();
   S.v=Math.min(1,S.v+dt/(b.choice.time||8));host.drive(b.choice.at||b.shots[S.shot],S.v,dt,true);return
  }
  if(S.playing){
   S.u+=dt/b.duration;
   if(S.u>=1){if(S.n<list.length-1)to(S.n+1);else{S.u=1;S.playing=false;S.ended=true}}
  }
  const at=shoot(shotAt(list[S.n],S.u));host.drive(at.shot,at.u,dt,S.playing)
 }
 const facts=(rows,list)=>rows?.length?`<dl class="${list?'rows':''}">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`:'';
 function body(b){
  if(!S.begun)return `<h1>See how it would work.</h1><p>FORGE is a plan for a factory that takes in a design and sends out a finished, measured part, with nobody standing by. Follow one order through it, then see three ways to start.</p>
   <div class="walkGo">${act('sound','Start with sound','cta','volume')}${act('silent','Start silently','quiet')}</div><p class="walkSmall">About ${Math.round(total/60)} minutes. Every picture is a working simulation, and you can take over at any step.</p>`;
  const where=`<div class="walkWhere">${parts[b.part][0]}</div><h1>${b.title}</h1>`,links=(S.depth?act('more','Back','link','left'):act('more','How it works','link','info'))+act('take',b.try,'link','right');
  if(S.depth)return where+`<div class="walkDepth"><h2>How it works</h2><p>${b.how}</p><h2>What can go wrong</h2><p>${b.hard}</p></div><div class="walkMore">${links}</div>`;
  const r=S.result,c=b.choice;
  const said=S.pick!=null&&!r?'<p class="walkSaid">Getting the machine ready.</p>':r?`<p class="walkSaid ${r.tone}">${r.say}</p>`:b.text?`<p>${b.text}</p>`:'';
  const table=b.table?`<div class="walkTable" role="table">${[b.table.head,...b.table.rows].map((row,i)=>`<div role="row">${row.map((x,j)=>`<span role="${i&&j?'cell':'columnheader'}">${x}</span>`).join('')}</div>`).join('')}</div>`:'';
  const seats=b.seats?`<div class="walkSeats">${b.seats.map(([name,title,start])=>`<div><b>${name}</b><span>${title}</span><p>${start}</p></div>`).join('')}</div>`:'';
  const jump=b.jump?`<div class="walkJump">${b.jump.map(([k,name,line])=>`<button data-walk="key.${k}"><b>${name}</b><span>${line}</span></button>`).join('')}</div>`:'';
  const tryIt=c?`<div class="walkTry"><span>${c.ask}</span><div>${c.list(truth).map(([k,label])=>`<button data-walk="pick.${k}" aria-pressed="${S.pick===k}">${label}</button>`).join('')}</div></div>`:'';
  const next=b.so?`<button class="walkNext" data-walk="next"><i></i><span>Next</span><b>${b.so}</b>${icon('right')}</button>`
   :`<div class="walkGo">${act('plan','Read the plan','cta')}${act('own','See life now and after','quiet')}${act('to.0','Start again','link','reset')}</div>`;
  return where+said+table+seats+jump+facts(r?r.facts:b.facts?.(truth),!r&&b.rows)+tryIt+next+`<div class="walkMore">${links}</div>`
 }
 function paint(){
  const b=list[S.n],key=[S.n,S.begun,S.depth,S.ended,S.playing,S.pick,!!S.result,S.take].join();
  if(key!==drawn){
   const now=[S.n,S.begun,S.depth,S.pick,S.result?.say].join();
   if(words!==now){
    const held=text.contains(document.activeElement)&&document.activeElement.dataset.walk,fresh=words.split(',')[0]!==String(S.n)||!S.begun;
    text.innerHTML=body(b);words=now;text.scrollTop=0;
    text.classList.toggle('more',text.scrollHeight>text.clientHeight+6);document.documentElement.style.setProperty('--words',text.offsetTop+'px');
    if(held)text.querySelector(`[data-walk="${CSS.escape(held)}"]`)?.focus({preventScroll:true});
    if(fresh){text.classList.remove('in');void text.offsetWidth;text.classList.add('in')}
   }
   drawn=key;root.classList.toggle('cover',!S.begun);root.dataset.step=S.begun?b.key:'';root.classList.toggle('wide',!!S.begun&&!!(b.table||b.seats||b.jump)&&!S.depth);
   const play=$('walkPlay'),label=S.playing?'Pause':S.ended?'Start again':'Play';
   play.title=label;play.setAttribute('aria-label',label);play.innerHTML=icon(S.playing?'pause':S.ended?'reset':'play');
   bars.forEach((x,i)=>{x.classList.toggle('done',i<S.n);x.setAttribute('aria-current',String(i===S.n));if(i!==S.n)x.firstChild.style.width=''});
   groups.forEach((g,i)=>g.classList.toggle('on',i===b.part))
  }
  bars[S.n].firstChild.style.width=S.u*100+'%';
  const fill=text.querySelector('.walkNext i');if(fill)fill.style.transform=`scaleX(${S.u})`;
  const m=minuteAt(list,S.n,S.u),c=$('walkClock');
  c.hidden=!S.begun||m==null;c.firstChild.textContent=clockText(m);c.lastChild.textContent=leftText(m)
 }
 function press(a){
  const [k,...rest]=a.split('.'),v=rest.join('.'),busy=()=>S.playing||S.pick!=null,was=busy();
  if(k==='sound'||k==='silent'){host.sound(k==='sound');to(0)}
  if(k==='play'){
   if(!S.begun||S.ended)to(0);
   else if(S.pick!=null){const at=shotAt(list[S.n],S.u);Object.assign(S,{pick:null,result:null,shot:at.i,playing:true});host.enter(list[S.n],at.shot,-1)}
   else{S.playing=!S.playing;S.depth=false;host.reset()}
  }
  if(k==='to')to(+v);
  if(k==='key')to(list.findIndex(b=>b.key===v));
  if(k==='prev')step(-1);if(k==='next')step(S.begun?1:0);
  if(k==='more'){S.depth=!S.depth;S.playing=!S.depth&&S.pick==null}
  if(k==='pick'){
   const c=list[S.n].choice;S.pick=v;S.v=0;S.depth=S.playing=false;
   if(c.at){S.shot=-1;host.enter(list[S.n],c.at,S.n)}
   settle()
  }
  if(k==='take'){S.playing=false;host.open(list[S.n].open)}
  if(k==='own')host.open(['vision','life']);if(k==='plan')host.open(['vision'])
  // A pause is heard at once, even if the next picture takes a while.
  if(was&&!busy())host.hush()
 }
 root.onclick=e=>{const b=e.target.closest('[data-walk]');if(b)press(b.dataset.walk)};root.state=S;
 return {S,list,truth,open,resume(){return to(S.n,true)},tick,paint,press,key(k){press({' ':'play',ArrowLeft:'prev',ArrowRight:'next'}[k]||'')},
  get frame(){const b=list[S.n];return {key:b.key,voice:S.begun?b.voice:'',left:(1-S.u)*b.duration,next:list[S.n+1]?.voice,take:S.take,busy:S.playing||S.pick!=null}}}
}
