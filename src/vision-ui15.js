import {sources,tries,quarter,designDays,steps,lead,loop,into,firstDesign,minutesFor,buyers,phases,seats,night} from './vision15.js';
import {makePhase1} from './phase15.js';
import {photo,slider,matrix} from './vision-kit15.js';
import {icon} from './icons.js';

const seatOf=k=>seats.find(s=>s.key===k);
// Where each label sits on its photo, in hundredths of the picture.
const marks={
 read:[[57,33,75,11,'Bearing seat, 42 mm','±0.05 mm',1],[17,48.6,4,24,'4 bolt holes'],[78.8,65.8,80,83,'2 small holes'],[36,28,17,10,'Thin groove, 1.4 mm'],[31,80,12,92,'The outside only has to look clean']],
 plan:[[50,20,60,10,'1. Cut from above','Every feature opens this way',1],[30,86,4,93,'2. Flip once, clean the underside']],
 hold:[[35.4,74,5,80,'Grip the lowest few millimetres','of the two ends',1],[62,47,62,24,'This side stays clear']],
 cut:[[66,49,76,15,'Bearing seat','the last cut',1],[48,60,8,28,'Heavy cuts first']],
 check:[[58,47.7,72,13,'41.93 mm','0.07 too small',1]],
 correct:[],ship:[]
};
const card={
 ship:`<div class="vRecord"><b>Bearing mount, part 17 of 50</b><dl><div><dt>Metal</dt><dd>6061 aluminium, bar 4</dd></div><div><dt>Program</dt><dd>Version 3</dd></div><div><dt>Bearing seat</dt><dd>42.00 mm</dd></div><div><dt>Sizes checked</dt><dd>9 of 9</dd></div><div><dt>Corrections</dt><dd>1, before it left the jaws</dd></div></dl></div>`
};
function drift(run,on){
 const rows=run.parts.filter(p=>p.mill===0),w=560,h=300,x=p=>46+p.start/760*(w-60),y=v=>h/2-v/.075*(h/2-16);
 const line=k=>rows.map((p,i)=>`${i&&!(rows[i-1].tool>p.tool)?'L':'M'}${x(p).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('');
 const reset=rows.find((p,i)=>i&&rows[i-1].tool>p.tool);
 return `<div class="vDrift"><b>${on?'Corrected after every part':'Left alone'}</b><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Size of each part from one mill through the night"><rect x="46" y="${y(.05)}" width="${w-60}" height="${y(-.05)-y(.05)}" class="ok"/><text x="0" y="${y(.05)+5}">+0.05</text><text x="0" y="${y(-.05)+5}">−0.05</text><path d="${line('raw')}" class="raw"/>${on?`<path d="${line('dev')}" class="dev"/>`:''}${rows.map(p=>`<circle cx="${x(p)}" cy="${y(on?p.dev:p.raw)}" r="4.5" class="${Math.abs(on?p.dev:p.raw)>.05?'bad':''}"/>`).join('')}${reset?`<line x1="${x(reset)-9}" x2="${x(reset)-9}" y1="14" y2="${h-14}"/><text x="${x(reset)-15}" y="26" text-anchor="end">new cutter</text>`:''}</svg><p>One mill, one simulated night. Each dot is a part.</p></div>`
}

export function makeVision({root,go,sound,copy}){
 const S={page:'vision',section:'cover',wait:21,auto:[],step:0,seat:'',saving:20,designs:100,recut:false,correct:true,drift:null};
 const nav=[['why','Why'],['problem','The problem'],['loop','The loop'],['start','Phase 1'],['buyers','Customers'],['after','What follows'],['team','Team']];
 root.innerHTML=`<div id="vPage">
 <section class="vCover" data-sec="cover">${photo('day','','vDay','100vw',true)}${photo('night','A robot arm loading a part in a dark machine shop, lit only by the running machines','vNight','100vw',true)}
  <div class="vCoverText"><h1>Send a design.<br>Get the part.</h1><p>FORGE is a plan for factories that run themselves. A design goes in. A finished, measured part comes out, even at three in the morning with nobody in the building.</p>
  <div class="vGo"><button class="vMain" data-v="to.why">See how it works</button><button class="vSoft" data-v="phase1">Go to Phase 1</button></div></div>
  <p class="vNote">This is research and ideation. The photos are concept images. The numbers come from our own simulations, or are marked as assumptions.</p></section>
 <div class="vNav" role="navigation" aria-label="Sections">${nav.map(([k,n])=>`<button data-v="to.${k}">${n}</button>`).join('')}</div>

 <section class="vLight" data-sec="why"><div class="vIn vTwo"><div><h2>Hardware moves at the speed of its parts.</h2><p>A software team can try an idea in an afternoon. A robot team draws a better bracket, then waits weeks to hold it. Every wait is a version they never got to try.</p><p class="vGoal">Our goal is easy to say: finish a design today, hold the part tomorrow.</p></div>
  <div class="vTries">${slider('wait','Days to get a part',1,42,1,21,'21')}<div class="vCount"><b data-tries></b><span>versions tried in ${quarter} days</span></div><div class="vStrip" data-strip></div><p class="vSmall">Assumes ${designDays} days of design before each order.</p></div></div></section>

 <section class="vDark vProblem" data-sec="problem"><div class="vPlate">${photo('shop','A small machine shop with bins of parts waiting beside an idle machine')}<div class="vIn"><h2>The cutting takes minutes. The waiting takes weeks.</h2><p>Follow one order of 20 brackets through an ordinary shop. At every step it waits for the one person who knows what to do next.</p></div></div>
  <div class="vIn"><div class="vLeadTop"><div class="vCount"><b data-days></b><span data-days-unit></span></div><p data-lead-says></p></div><div class="vLead" data-lead></div>
  <p class="vAsk">Hand a step to software and see what changes.</p><div class="vToggles" data-toggles></div>
  <div class="vGo"><button class="vMain" data-v="all">Hand over all six</button><button class="vLink" data-v="none">Start again</button></div>
  <p class="vSmall">An illustrative order. The hours and waits are our assumptions for a typical small shop.</p>
  <ul class="vFacts">${['queue','idle','people'].map(k=>`<li><p>${sources[k].text}</p><a href="${sources[k].url}" target="_blank" rel="noopener">${sources[k].by}</a></li>`).join('')}</ul></div></section>

 <section class="vLight vNow" data-sec="now"><div class="vIn"><h2>Why this can be built now</h2><div class="vThree"><div><h3>The machines were ready first.</h3><p>A modern mill holds a few hundredths of a millimetre and changes its own tools. It can run alone, once someone has told it exactly what to do.</p></div><div><h3>Then the robots.</h3><p>An arm can load a block, close a vise and place a part on a gauge, all night, if the part is where it expects it.</p></div><div><h3>Now the software.</h3><p>A program can read a shape, propose a way to make it and learn from how the last one turned out.</p></div></div><p class="vGoal">What’s missing is the judgment that connects them: what to do next, and why. That is what we want to build.</p></div></section>

 <section class="vDark vLoop" data-sec="loop"><div class="vIn"><div class="vLoopHead"><h2>One part, from file to box</h2><p>Seven decisions. Each one only makes sense because of the one before it, so follow what gets handed on.</p></div>
  <div class="vRail" role="tablist" aria-label="Steps of the loop">${loop.map((l,i)=>`<button role="tab" data-v="step.${i}" data-own="${l.seat}"><i></i>${l.name}</button>`).join('')}</div>
  <div class="vStage"><div class="vSay" data-say aria-live="polite"></div><figure class="vShot" data-shot></figure></div>
  <div class="vPass" data-pass></div>
  <div class="vGo"><button class="vSoft" data-v="stepBack" aria-label="Previous step">${icon('left')}</button><button class="vMain" data-v="stepOn"></button><button class="vLink" data-v="go.cell">Watch it run in 3D</button>
   <div class="vSeat"><span id="seatAsk">What would you own?</span><div role="group" aria-labelledby="seatAsk">${seats.map(s=>`<button data-v="seat.${s.key}" aria-pressed="false">${s.name}</button>`).join('')}</div></div></div></div></section>

 <section class="vLight" data-sec="memory"><div class="vIn vTwo"><div><h2>The hundredth part should be easier than the first.</h2><p>In most shops, what worked stays in one person’s head. When they retire, it leaves with them. Here every part leaves its answer behind, so each new design starts closer to finished.</p><p>That is what makes this a company and not a machine shop. The machines can be bought by anyone. The memory can’t.</p></div>
  <div class="vMemory"><div data-memory></div><div class="vPair">${slider('designs','Different designs made',1,1000,1,100,'100')}${slider('saving','Work saved each time experience doubles',5,35,1,20,'20%')}</div><p class="vSmall">An assumption, and the first thing we would try to prove. The first design takes ${firstDesign/60} hours of expert time here.</p></div></div></section>

 <section class="vDark" data-sec="start"><div class="vIn"><div class="vHead"><h2>Phase 1: three ways to start</h2><p>We could sell the thinking, the machine or the part. The loop is the same in all three. What changes is how much of it we own, who pays, and how much money it takes to begin.</p></div>${matrix('')}
  <div class="vGo"><button class="vMain" data-v="phase1">Try all three</button></div></div></section>

 <section class="vLight" data-sec="buyers"><div class="vIn"><div class="vHead"><h2>The first customers aren’t the final ones.</h2><p>The companies we want most are the hardest to win. They buy from suppliers who can prove years of good parts. So we start with people who need speed, and let every order build that proof.</p></div>
  <ol class="vBuyers">${buyers.map(b=>`<li>${photo(b.image,'','','(max-width:760px) 100vw, 33vw')}<span>${b.when}</span><h3>${b.who}</h3><p class="vEg">${b.eg}</p><p><b>${b.buy}</b> ${b.why}</p><p class="vGives"><b>What they give us</b>${b.gives}</p></li>`).join('')}</ol>
  <p class="vGoal">Speed wins the first order. Variety trains the system. The record wins the last one.</p></div></section>

 <section class="vDark" data-sec="after"><div class="vIn"><div class="vHead"><h2>What follows Phase 1</h2><p>We move on when a test is passed, not when a date arrives. A copy of something that doesn’t work is just two problems.</p></div>
  <div class="vPhases">${phases.map(p=>`<article><figure>${photo(p.image,'','','(max-width:760px) 100vw, 60vw')}</figure><div><span>${p.name}</span><h3>${p.title}</h3><p>${p.text}</p><p class="vGate"><b>We move on when</b>${p.gate}</p>${p.open?`<button class="vLink" data-v="go.${p.open[0]}">${p.open[1]}${icon('right')}</button>`:'<button class="vLink" data-v="phase1">Compare the three ways'+icon('right')+'</button>'}</div></article>`).join('')}</div></div></section>

 <section class="vLight vTeam" data-sec="team"><div class="vIn"><div class="vHead"><h2>Three people we’re looking for</h2><p>None of these jobs works without the other two. That is why we are looking for a founding team, and not for employees.</p></div>
  ${seats.map(s=>`<article data-own="${s.key}" id="seat-${s.key}">${photo(s.image,'','','(max-width:760px) 100vw, 45vw')}<div><span>${s.name}</span><h3>${s.title}</h3><dl><div><dt>You own</dt><dd>${s.own}</dd></div><div><dt>The hard part</dt><dd>${s.hard}</dd></div><div><dt>Where you’d start</dt><dd>${s.start}</dd></div><div><dt>What it unlocks</dt><dd>${s.unlock}</dd></div><div><dt>You, probably</dt><dd>${s.you}</dd></div></dl><button class="vLink" data-v="go.${s.go[0]}">${s.go[1]}${icon('right')}</button></div></article>`).join('')}</div></section>

 <section class="vDark vEnd" data-sec="end">${photo('ship','Finished parts packed in a box beside an open loading door at sunrise')}<div class="vIn"><h2>Bring a part we can’t make.</h2><p>Open a design of your own and watch the planner take it apart. If it gets something wrong, that is the conversation we want to have.</p><div class="vGo"><button class="vMain" data-v="go.cad">Open your own design</button><button class="vSoft" data-v="copy">Copy the link to this page</button></div></div></section>
 </div><div id="pPage" hidden></div>`;

 const $=q=>root.querySelector(q),$$=q=>[...root.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const phase=makePhase1({root:$('#pPage'),go,run:()=>S.drift||=night('first')});

 function paintTries(){
   const n=tries(S.wait),one=S.wait+designDays,p=v=>v/quarter*100;
   $('[data-tries]').textContent=n;$('[data-out=wait]').textContent=S.wait;
   let h='';for(let d=0;d<quarter;d+=one){h+=`<i class="d" style="left:${p(d)}%;width:${Math.min(p(designDays),100-p(d))}%"></i>`;if(d+designDays<quarter)h+=`<i class="w" style="left:${p(d+designDays)}%;width:${Math.min(p(S.wait),100-p(d+designDays))}%"></i>`;if(d+one<=quarter)h+=`<i class="p" style="left:${p(d+one)}%"></i>`}
   $('[data-strip]').innerHTML=h+'<span><i class="d"></i>Designing</span><span><i class="w"></i>Waiting</span><span><i class="p"></i>Part in hand</span>'
 }
 function paintLead(){
   const base=lead(),now=lead(S.auto),hours=now.days<1;
   $('[data-days]').textContent=hours?Math.round(now.days*24):now.days.toFixed(now.days<10?1:0);$('[data-days-unit]').textContent=hours?'hours for 20 brackets':'working days for 20 brackets';
   const n=S.auto.length,one=n===1?steps.find(s=>s.key===S.auto[0]):null;
   $('[data-lead-says]').textContent=!n?`${base.waiting} of these ${Math.round(base.days)} days are spent waiting.`:n===6?'Every step hands straight to the next, so almost nothing waits. That is why FORGE is a whole system and not a faster tool.':one?`${one.doing} is automatic now. That saves ${(base.days-now.days).toFixed(1)} days, and then the order waits for the next person.`:`${now.waiting} days of waiting left, at the steps that still need someone.`;
   const row=(r,label)=>`<div class="vRow"><span>${label}</span><div style="width:${Math.max(r.days/base.days*100,1)}%">${r.rows.map(s=>`<i class="w" style="flex:${s.waitDays}"></i><i class="k${s.on?' on':''}" style="flex:${s.workDays}" title="${s.name}: ${s.waitDays} days waiting, ${(s.workDays*8).toFixed(1)} hours of work"></i>`).join('')}</div></div>`;
   $('[data-lead]').innerHTML=row(base,'By hand')+row(now,'Now')+'<p class="vKey"><span><i class="w"></i>Waiting for someone</span><span><i class="k"></i>Work</span><span><i class="k on"></i>Work without waiting</span></p>';
   $('[data-toggles]').innerHTML=steps.filter(s=>!s.fixed).map(s=>`<button data-v="auto.${s.key}" aria-pressed="${S.auto.includes(s.key)}"><b>${s.name}</b><span>${S.auto.includes(s.key)?'Automatic':s.who}</span></button>`).join('')
 }
 function overlay(l){
   const m=marks[l.key];
   return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${l.key==='hold'?'<path class="face" d="M35 53.1L53.8 36.4L97.1 51.4L82.9 74.3Z"/>':''}${m.map(([x,y,a,b])=>`<path d="M${x} ${y}L${a} ${b}"/>`).join('')}</svg>${m.map(([x,y])=>`<i style="left:${x}%;top:${y}%"></i>`).join('')}${m.map(([x,y,a,b,t,sub,main],i)=>`<span class="${main?'main':''}${a>=60?' left':''}" style="left:${a}%;top:${b}%" ${l.key==='check'?'data-reading':''}><b>${l.key==='check'&&S.recut?'42.00 mm':t}</b>${sub?`<small>${l.key==='check'&&S.recut?'right size':sub}</small>`:''}</span>`).join('')}${card[l.key]||''}${l.key==='correct'?drift(S.drift||=night('first'),S.correct):''}`
 }
 let shown=-1;
 function paintStep(){
   const l=loop[S.step],own=seatOf(l.seat),fig=$('[data-shot]'),moved=shown!==S.step;
   $$('.vRail button').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===S.step));b.classList.toggle('past',i<S.step)});
   if(moved){
     $('[data-say]').innerHTML=`<h3>${l.title}</h3><p>${l.text}</p><dl><div><dt>Today</dt><dd>${l.today}</dd></div><div><dt>The hard part</dt><dd>${l.hard}</dd></div></dl><button class="vOwn" data-v="own.${l.seat}">Owned by ${own.name}</button>`;
     const old=fig.querySelector('img:last-of-type'),img=document.createElement('template');img.innerHTML=photo(l.image,l.title,'','(max-width:900px) 100vw, 62vw',true);
     const next=img.content.firstChild;fig.querySelectorAll('img').forEach(x=>x!==old&&x.remove());fig.prepend(next);if(old){next.after(old)}
     const swap=()=>{if(old&&old.isConnected){if(still)old.remove();else old.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease'}).onfinish=()=>old.remove()}};
     next.complete?swap():(next.onload=next.onerror=swap);
     // What the last step gave out slides over to become what this one takes in.
     const pass=$('[data-pass]'),from=pass.querySelector('.out')?.getBoundingClientRect(),on=shown===S.step-1;
     pass.innerHTML=`<div class="in"><span>${S.step?`From “${loop[S.step-1].name}”`:'It starts with'}</span><b>${into(S.step)}</b></div>${icon('right')}<div class="did"><span>This step</span><b>${l.name}</b></div>${icon('right')}<div class="out"><span>${S.step<6?`On to “${loop[S.step+1].name}”`:'The loop closes'}</span><b>${l.out}</b></div>`;
     if(on&&from&&!still){const a=pass.querySelector('.in'),b=a.getBoundingClientRect();a.animate([{translate:`${from.left-b.left}px ${from.top-b.top}px`},{translate:'0 0'}],{duration:620,easing:'cubic-bezier(.3,.7,.2,1)'})}
     shown=S.step;const next2=loop[(S.step+1)%7];if(next2)new Image().src=`assets/vision/${next2.image}${innerWidth<900?'-s':''}.webp`;
     const b=$$('.vRail button')[S.step],r=b.parentElement;r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2
   }
   fig.querySelectorAll(':scope>:not(img)').forEach(x=>x.remove());
   fig.insertAdjacentHTML('beforeend',`<div class="vMarks ${l.key}${['read','plan'].includes(l.key)?' onLight':''}">${overlay(l)}</div>${l.key==='check'?`<button class="vTry" data-v="recut">${S.recut?'Show the first reading':'Cut a little more'}</button>`:l.key==='correct'?`<button class="vTry" data-v="correct">${S.correct?'Turn correction off':'Turn correction on'}</button>`:''}`);
   $('[data-v=stepOn]').innerHTML=S.step<6?`Next: ${loop[S.step+1].name}`:'Start again';$('[data-v=stepBack]').disabled=!S.step
 }
 function paintMemory(){
   const w=640,h=330,x=n=>44+Math.log10(n)/3*(w-56),y=m=>h-34-m/firstDesign*(h-60),share=S.saving/100,at=minutesFor(S.designs,share);
   const pts=Array.from({length:61},(_,i)=>10**(i/20)).map(n=>`${x(n).toFixed(1)} ${y(minutesFor(n,share)).toFixed(1)}`);
   $('[data-memory]').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Expert minutes per new design"><path class="fill" d="M${x(1)} ${y(firstDesign)}L${pts.join('L')}L${x(1000)} ${y(firstDesign)}Z"/>${[0,60,120,180,240].map(m=>`<line x1="44" x2="${w-12}" y1="${y(m)}" y2="${y(m)}"/><text x="36" y="${y(m)+5}" text-anchor="end">${m?m/60+' h':'0'}</text>`).join('')}${[1,10,100,1000].map(n=>`<text x="${x(n)}" y="${h-8}" text-anchor="${n===1?'start':n===1000?'end':'middle'}">${n===1?'1st design':n===1000?'1,000th':n+'th'}</text>`).join('')}<path class="flat" d="M${x(1)} ${y(firstDesign)}H${x(1000)}"/><path class="line" d="M${pts.join('L')}"/><text class="lab" x="${w-14}" y="${y(firstDesign)-10}" text-anchor="end">Nothing remembered</text><circle cx="${x(S.designs)}" cy="${y(at)}" r="8"/></svg><p class="vCount"><b>${Math.round(at)}</b><span>expert minutes for design number ${S.designs.toLocaleString('en-US')}</span></p>`;
   $('[data-out=designs]').textContent=S.designs.toLocaleString('en-US');$('[data-out=saving]').textContent=S.saving+'%'
 }
 function paintSeat(){root.dataset.seat=S.seat;$$('.vSeat button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='seat.'+S.seat)));$$('[data-own]').forEach(n=>n.classList.toggle('yours',n.dataset.own===S.seat))}
 function to(key,smooth=true){
   const n=key==='cover'?$('.vCover'):$(`[data-sec="${key}"]`);if(!n)return;
   if(S.page!=='vision')open('vision');
   root.scrollTo({top:key==='cover'?0:n.offsetTop-(innerWidth<760?0:48),behavior:smooth&&!still?'smooth':'instant'})
 }
 function open(page,option){
   const changed=S.page!==page;S.page=page;$('#vPage').hidden=page!=='vision';$('#pPage').hidden=page!=='phase1';
   if(changed)root.scrollTop=0;
   if(page==='phase1'){phase.open(option);if(option&&option!=='software'||option&&!changed)phase.reveal(root)}
   spy()
 }
 function act(v){
   const [a,k]=v.split('.');
   if(a==='to')to(k);
   if(a==='phase1')go('phase1');
   if(a==='option')go('phase1',k);
   if(a==='go')go(k);
   if(a==='auto'){S.auto=S.auto.includes(k)?S.auto.filter(x=>x!==k):[...S.auto,k];paintLead();$(`[data-v="auto.${k}"]`).focus({preventScroll:true})}
   if(a==='all'){S.auto=steps.filter(s=>!s.fixed).map(s=>s.key);paintLead()}
   if(a==='none'){S.auto=[];paintLead()}
   if(a==='step'){S.step=+k;S.recut=false;paintStep()}
   if(a==='stepOn'){S.step=(S.step+1)%7;S.recut=false;paintStep()}
   if(a==='stepBack'){S.step=Math.max(0,S.step-1);S.recut=false;paintStep()}
   if(a==='recut'){S.recut=!S.recut;paintStep()}
   if(a==='correct'){S.correct=!S.correct;paintStep()}
   if(a==='seat'){S.seat=S.seat===k?'':k;paintSeat()}
   if(a==='own'){const n=$('#seat-'+k);root.scrollTo({top:n.getBoundingClientRect().top+root.scrollTop-120,behavior:still?'instant':'smooth'})}
   if(a==='copy')copy(root.querySelector('[data-v=copy]'))
 }
 root.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&!b.disabled)act(b.dataset.v)});
 root.addEventListener('input',e=>{const k=e.target.dataset?.range;if(!k||!(k in S))return;S[k]=+e.target.value;if(k==='wait')paintTries();else paintMemory()});
 const secs=$$('#vPage [data-sec]'),tabs=$$('.vNav button');
 function spy(){
   if(S.page==='phase1'){S.section=phase.S.option;return}
   const mid=root.scrollTop+root.clientHeight*.42;let cur=secs[0];for(const s of secs)if(s.offsetTop<=mid)cur=s;
   S.section=cur.dataset.sec;const tab={now:'problem',memory:'loop',end:'team'}[S.section]||S.section;
   tabs.forEach(t=>t.setAttribute('aria-current',String(t.dataset.v==='to.'+tab)))
 }
 root.addEventListener('scroll',spy,{passive:true});
 paintTries();paintLead();paintStep();paintMemory();paintSeat();spy();
 return {S,open,to,
   get option(){return phase.S.option},
   // Narration follows what is on screen: the section, or the step of the loop.
   get cue(){return S.page==='phase1'?'v_'+phase.S.option:S.section==='loop'?'v_loop_'+loop[S.step].key:'v_'+S.section},
   key(k){if(S.page==='vision'&&S.section==='loop'&&k!==' '){act(k==='ArrowRight'?'stepOn':'stepBack');return true}
     if(S.page==='phase1'&&k!==' '){phase.step(k==='ArrowRight'?1:-1,o=>go('phase1',o));return true}
     return false},
   enter(){root.classList.add('lit');root.focus({preventScroll:true})}
 }
}
