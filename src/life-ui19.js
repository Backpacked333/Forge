// The page's opening argument: the same 90 days, now and after.
import {places,placeOf,stages,waits,live,snap,harvest,span,days,rain} from './life19.js';
import {makeLife} from './life-view19.js';
import {icon} from './icons.js';

const shown=places.map(p=>p.key),near=stages.length-1,whole=v=>Math.round(v);
const plural=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
const seg=(name,on)=>stages.slice(1).map((s,i)=>`<button data-v="stage.${i+1}" aria-pressed="${on===i+1}">${s.name}</button>`).join('');
export const lifeSection=`<section class="vDark lLife" data-sec="life"><div class="vIn"><div class="vHead"><h2>The same 90 days, lived twice</h2><p>This is one valley with ten places in it. Both pictures get the same weather, the same ideas and the same breakdowns. The only difference is how long it takes to get a part.</p></div>
 <div class="lStage"><canvas aria-label="A model valley shown twice. On one side is life today, on the other is life after FORGE."></canvas><div class="lTags" aria-hidden="true"></div>
  <div class="lSide now"><b>Life today</b><span data-l="wait0"></span></div><div class="lSide after"><b data-l="name"></b><span data-l="wait1"></span></div></div>
 <div class="lBar"><button class="vMain" data-v="lifePlay"></button><label><span data-l="day"></span><input type="range" data-life min="0" max="${span}" step="0.1" value="0" aria-label="Day"></label></div>
 <div class="lCounts" data-l="counts"></div>
 <div class="lRoad"><div><h3>How far along is FORGE?</h3><p data-l="says" role="status"></p></div><div class="lSeg" role="group" aria-label="How far along FORGE is" data-l="seg">${seg()}</div></div>
 <div class="lPeople"><div class="lWho" role="group" aria-label="Whose life">${places.map(p=>`<button data-v="life.${p.key}">${p.name}</button>`).join('')}</div><div data-l="story" aria-live="polite"></div></div>
 <p class="vSmall">A made-up valley. The breakdowns and their dates are ours. The waits come from the seven steps further down: about ${whole(waits[0])} days today and ${days(waits[near])} once every step can hand straight to the next. One wait fits all here, though real ones vary a lot. A part for a hospital, a ferry or a turbine would also need approval, which has to be earned once for each design before it can be this quick.</p></div></section>`;

export function makeLifeUI({root,scrollTo}){
 const box=root.querySelector('.lLife'),$=k=>box.querySelector(`[data-l="${k}"]`),range=box.querySelector('[data-life]'),canvas=box.querySelector('canvas'),tags=box.querySelector('.lTags');
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches,S={day:0,stage:near,who:'',playing:false,begun:false};
 let view=null,failed=false,frame=0,last=0,seen=false;
 const chips={};for(const i of [0,1])for(const k of shown){const e=document.createElement('span');e.hidden=true;tags.append(e);chips[k+i]=e}
 const worlds=()=>[0,S.stage].map(s=>{const run=live(s);return {run,day:S.day,snap:snap(run,S.day)}});

 function count(w){
  const [a,b]=w.map(x=>x.snap),row=(label,x,y,unit)=>`<div><span>${label}</span><p><b class="was">${x}</b><b class="is">${y}</b></p><small>${unit}</small></div>`;
  $('counts').innerHTML=row('Places standing still',a.stopped,b.stopped,'right now, out of 7 that can break')+row('Days lost to waiting',whole(a.lost),whole(b.lost),'so far, all places added up')+row('Versions tried',a.tries,b.tries,'by the robot team and the student')+row('Harvest brought in',whole(harvest(w[0].run,S.day)*100)+'%',whole(harvest(w[1].run,S.day)*100)+'%',S.day>=rain?'when the rain came on day '+rain:`rain is coming on day ${rain}`)
 }
 function strip(p,stage){
  const r=live(stage).places[p.key],x=v=>Math.min(100,v/span*100),l=p.idea?r.tries.map(t=>`<u style="left:${x(t)}%"></u>`):r.down.map(([a,b])=>`<i style="left:${x(a)}%;width:${x(b)-x(a)}%"></i>`);
  return `<div class="lStrip${p.idea?' idea':''}">${l.join('')}<em style="left:${x(S.day)}%"></em></div>`
 }
 const total=(p,stage)=>{const q=snap(live(stage),span).each[p.key];return p.idea?plural(q.tries,'version')+` in ${span} days`:p.at?plural(whole(q.lost),'day')+' standing still':''};
 function story(){
  const p=placeOf(S.who);box.querySelectorAll('.lWho button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='life.'+S.who)));
  if(!p){$('story').innerHTML='<p class="lHint">Choose a place to see one life up close.</p>';return}
  const w=live(S.stage).places[p.key].wait,there=S.stage>=p.from||p.key==='shop'&&S.stage===near;
  const partly=p.key==='shop'?'FORGE does some of the thinking here already. The day still goes mostly on loading, standing by and catching up.':`FORGE doesn’t reach ${p.who.toLowerCase()} in full yet. A part takes ${days(w)} at this stage, so it is the same story with a shorter wait.`;
  const col=(cls,name,stage,text)=>`<article class="${cls}"><span>${name}</span><b>${total(p,stage)||(cls==='now'?'Everyone’s queue':there?'Everyone’s teacher':'A shorter queue')}</b>${p.at||p.idea?strip(p,stage):''}<p>${text}</p></article>`;
  $('story').innerHTML=`<div class="lTold"><h3>${p.who}</h3><p>${p.event}</p></div><div class="lPair">${col('now','Today',0,p.today)}${col('after',S.stage===near?'After FORGE':'With '+stages[S.stage].name.toLowerCase(),S.stage,there?p.after:partly)}</div><button class="vLink" data-v="life.">Back to the whole valley</button>`
 }
 function text(){
  const s=stages[S.stage];$('name').textContent=S.stage===near?'Life after FORGE':'With '+s.name.toLowerCase();$('wait0').textContent='A part takes '+days(waits[0]);$('wait1').textContent=S.stage===2?`${days(waits[1])}, or ${days(waits[2])} at the bakery`:S.stage===3?`${days(waits[3])}, for those it can serve`:'A part takes '+days(waits[S.stage]);
  $('says').textContent=s.says;box.querySelectorAll('.lSeg button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===S.stage)))
 }
 function paint(){
  const w=worlds(),done=S.day>=span;range.value=S.day;$('day').textContent='Day '+Math.min(span,Math.floor(S.day));range.setAttribute('aria-valuetext',`Day ${Math.floor(S.day)} of ${span}`);
  const label=S.playing?'Pause':done?'Live it again':S.day?'Carry on':'Play the 90 days',b=box.querySelector('[data-v=lifePlay]');if(b.textContent!==label)b.innerHTML=icon(S.playing?'pause':done?'reset':'play')+label;
  count(w);box.querySelectorAll('.lStrip em').forEach(e=>e.style.left=S.day/span*100+'%');
  if(!view)return false;
  const moving=view.draw(w);
  w.forEach((o,i)=>shown.forEach(k=>{const e=chips[k+i],q=o.snap.each[k],p=placeOf(k),mine=S.who===k,on=q.stopped||mine||p.idea&&q.tries>0&&!S.who;const [x,y,inside]=view.spot(k,i);e.hidden=!on||!inside||S.who&&!mine;if(e.hidden)return;
   const say=q.stopped?(q.wait<2?'Stopped':`Stopped, day ${Math.floor(q.since)+1}`):p.idea?plural(q.tries,'version'):p.at?'Running':p.name;if(e.textContent!==say)e.textContent=say;e.className=q.stopped?'bad':'';e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`}));
  return moving
 }
 function wake(){frame||=requestAnimationFrame(tick)}
 function tick(now){
  frame=0;if(!seen||!box.offsetParent){last=0;return}
  if(!view&&!failed)try{view=makeLife(canvas,choose,still)}catch(e){console.warn('The valley could not be drawn.',e);failed=true;box.classList.add('flat')}
  if(S.playing){S.day=Math.min(span,S.day+(last?Math.min(80,now-last):0)*.0024);if(S.day>=span)S.playing=false}
  last=S.playing?now:0;if(paint()||S.playing)wake()
 }
 function choose(k){S.who=k;view?.aim(k);story();paint();wake()}
 function stage(n){S.stage=n;if(S.day<1&&!S.playing)S.day=span;text();story();paint();wake()}
 function play(){if(S.day>=span)S.day=0;S.playing=!S.playing;S.begun=true;wake()}
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(!seen){if(S.playing){S.playing=false;S.begun=false}return}wake()},{root,rootMargin:'120px'}).observe(canvas);
 // It starts by itself the first time it fills the screen, unless less motion is asked for.
 new IntersectionObserver(([e])=>{if(e.isIntersecting&&!S.begun&&S.day<span&&!still)play()},{root,threshold:.35}).observe(canvas);
 new ResizeObserver(wake).observe(canvas);
 range.addEventListener('input',()=>{S.day=+range.value;S.playing=false;S.begun=true;paint();wake()});
 if(still)S.day=45;text();story();paint();
 return {S,act(a,k){
  if(a==='life')choose(S.who===k?'':k);else if(a==='stage')stage(+k);else if(a==='lifePlay')play();else if(a==='seeStage'){S.playing=false;S.begun=true;S.day=span;stage(+k);scrollTo('life')}else return false;return true}}
}
