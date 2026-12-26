// The repair demo: a broken part and its old spec sheet go in, a new part comes
// out. Each step shows one thing FORGE would have to get right.
import {run,rebuild,plan,inspect,faults,newSheet,stl,mm} from './repair18.js';
import {makeRepairView,hues} from './repair-view18.js';
import {icon} from './icons.js';

const steps=[['arrive','It arrives'],['paper','Read the sheet'],['scan','Scan it'],['compare','Find what changed'],['rebuild','Rebuild it'],['make','Make it'],['check','Check it'],['send','Send it back']];
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice=n=>n.toLowerCase().replace(/^./,c=>c.toUpperCase()).replace(/\b([ab]) to ([a-z])\b/i,(_,a,b)=>a.toUpperCase()+' to '+b.toUpperCase());
const usd=v=>'$'+Math.round(v).toLocaleString('en-US'),size=r=>(r.round?'Ø ':'')+mm(r.value,r.value===Math.round(r.value)?0:2)+' mm';
const kinds=[['lost','Broken off','Use the paper. There is nothing left to measure.'],['worn','Worn','Use the paper. The part shows its age, not its design.'],['changed','Changed on purpose','Ask the owner. The paper can’t know, and neither can we.'],['unlisted','Never written down','Use the part. The paper leaves these out.'],['same','Still right','The part and the paper agree.']];

export function makeRepair({root,page,go}){
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const S={step:0,at:84,worn:.12,follow:'part',copy:false,pick:'',seen:99};
 let data=null,view=null,job=null,timer=0;
 page.innerHTML=`<div class="dGrid"><div class="dView"><canvas aria-label="3D model of the arm. Drag to turn it."></canvas><div class="rTags" aria-hidden="true"></div><p class="dKey">Drag to turn it</p></div>
 <div class="dSay rSay"><p class="rDemo">A working model of how an old part could come back. FORGE doesn’t take in parts. <button class="vLink" data-v="go.vision">Back to the vision</button></p><div class="rRail" role="navigation" aria-label="Steps">${steps.map(([k,n],i)=>`<button data-v="fix.${i}" aria-label="${i+1}. ${n}" title="${n}"><i>${i+1}</i></button>`).join('')}</div><div data-fix aria-live="polite"></div>
 <div class="vGo rGo"><button class="vSoft" data-v="fixBack" aria-label="Previous step">${icon('left')}</button><button class="vMain" data-v="fixOn"></button></div>
 <p class="vSmall">This is a demonstration. The arm, its owner, the damage and the scan are made up, and so are the readings in step 7. Reading the sheet, lining up the scan, measuring it and planning the cuts all really run in your browser. FORGE doesn’t take in parts yet.</p></div></div>`;
 const $=q=>page.querySelector(q),$$=q=>[...page.querySelectorAll(q)];
 const sizes=()=>rebuild(data.rows,{follow:S.follow});
 const load=()=>{data=run({at:S.at,worn:S.worn});job=null};
 const work=()=>job||={plan:plan(sizes(),data.spec),rows:inspect(data.rows,sizes(),{follow:S.follow})};
 const by=k=>data.rows.filter(r=>r.state===k);
 const slide=(k,label,min,max,step,v,out)=>`<label class="rSlide"><span>${label}<b data-out="${k}">${out}</b></span><input type="range" data-fixr="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
 const sums=l=>`<dl class="dSums">${l.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
 const two=(k,on,l)=>`<div class="rTwo" role="group">${l.map(([v,t,s])=>`<button data-v="${k}.${v}" aria-pressed="${v===on}"><b>${t}</b><span>${s}</span></button>`).join('')}</div>`;
 const paperCard=()=>`<div class="rPaper"><p>PART ${esc(data.spec.head.part)}</p><p>REV ${esc(data.spec.head.rev)}</p><p>MATERIAL ${esc(data.spec.head.material)}</p><ul>${data.spec.rows.map(r=>`<li><button data-v="size.${r.key}" aria-pressed="${S.pick===r.key}"><i>${r.key}</i><span>${r.name}</span><b>${r.line.match(/(DIA\s+)?\d+\.\d+/)[0].replace(/\s+/,' ')}</b><em>${esc(r.line.match(/\+.*?(?=\s{2,}|$)/)[0].replace('+/-','±'))}</em></button></li>`).join('')}</ul>${data.spec.notes.map((n,i)=>`<p>${i+1}. ${esc(n)}</p>`).join('')}</div>`;

 const say={
  arrive:()=>`<h1 tabindex="-1">A part breaks. Nobody makes it any more.</h1><p class="dWhy">This arm guides a belt on a packaging machine from 1994. One end snapped off, and the company that made it has closed. The owner sends two things: what is left of the arm, and the sheet it was first made from.</p>
   <h2>Break it your way</h2><div class="rSlides">${slide('at','Where it snapped',72,98,1,S.at,`${S.at} mm along`)}${slide('worn','Wear in the main bore',0,.4,.02,S.worn,S.worn?mm(S.worn)+' mm':'None')}</div><p class="dNoteS">Everything after this is worked out again from the damage you choose.</p>`,
  paper:()=>`<h1 tabindex="-1">First, read what it was meant to be.</h1><p class="dWhy">The sheet gives ${data.spec.rows.length} sizes, and how far off each one may be. The main bore is the strict one. It can be 0.021 mm too big, which is less than a third of a hair. Pick a size to see it on the part.</p>${paperCard()}
   <p class="dLimits"><b>What it leaves out:</b> the shape of the outline. Note 2 only says “blend to suit”. We will need the old part for that.</p><p class="dNoteS">This sheet is typed text. Reading a faded scan or a hand drawing is a harder job, and this demo doesn’t do it.</p>`,
  scan:()=>`<h1 tabindex="-1">Then measure what is left.</h1><p class="dWhy">A scanner sees points, not sizes. Here are ${data.cloud.count.toLocaleString('en-US')} of them. We turn and shift the points until they sit on the arm the sheet describes, drawn in blue.</p>${sums([['Points',data.cloud.count.toLocaleString('en-US')],['Small moves',data.fit.path.length-1],['Typical miss',mm(data.fit.rms,3)+' mm']])}
   <p class="dWhy">The worn and broken places get less say. Otherwise they would pull the good surfaces out of line, and every size after that would be a little wrong.</p><div class="vGo"><button class="vSoft" data-v="again">Play it again</button></div>`,
  compare:()=>`<h1 tabindex="-1">Now decide what to believe.</h1><p class="dWhy">The paper and the part disagree, for different reasons. Mix those up, and the new part won’t fit. Pick any size to see it.</p>${kinds.map(([k,t,rule])=>{const l=by(k);return l.length?`<div class="rKind" style="--c:${hues[k]}"><h2>${t} <span>${l.length}</span></h2><p>${rule}</p><ul>${l.map(r=>`<li><button data-v="size.${r.key}" aria-pressed="${S.pick===r.key}"><b>${nice(r.name)}</b><span><i>Paper</i>${r.value===null?'Not given':size(r)}</span><span><i>Part</i>${r.got===null?'Gone':mm(r.got,k==='same'?2:3)+' mm'}</span></button>${k==='same'?'':`<p>${r.why}</p>`}</li>`).join('')}</ul></div>`:''}).join('')}`,
  rebuild:()=>{const c=faults(data.rows,rebuild(data.rows,{copy:true})),w=by('worn')[0],ch=by('changed')[0],n=data.rows.length-by('unlisted').length-(ch&&S.follow==='part'?1:0);return `<h1 tabindex="-1">Don’t copy it. Rebuild what was meant.</h1><p class="dWhy">The quick way is to scan the old part and cut the same shape again. That copies the damage too.</p>${two('copy',S.copy?'yes':'no',[['yes','Copy what arrived',c.length?'Worn, and missing an end':'Missing an end'],['no','Rebuild it','From the paper, the part and you']])}
   ${S.copy?`<p class="rBad">${w?`The copy’s main bore would be ${mm(w.got,3)} mm. The sheet allows ${mm(w.high,3)}. The shaft would knock from the first day, and`:'The bore would be fine, but'} there is still no far end to bolt anything to.</p>`:`<div class="rFrom"><p><b>${n}</b>sizes from the paper</p><p><b>${by('unlisted').length}</b>from the part</p>${ch&&S.follow==='part'?'<p><b>1</b>from the owner</p>':''}</div>
   ${ch?`<h2>One question for the owner</h2><p>The spring hole is ${mm(ch.got,1)} mm. The paper says ${ch.value}. Someone drilled it bigger, probably to fit a stronger spring. Which one do you want?</p>${two('follow',S.follow,[['part','Keep '+mm(Math.round(ch.got*2)/2,1)+' mm','Like the part in your hand'],['paper','Go back to '+ch.value+' mm','Like the paper'] ])}`:''}`}`},
  make:()=>{const p=work().plan;return `<h1 tabindex="-1">Cut one, from solid metal.</h1><p class="dWhy">The rebuilt arm goes through the same planner as any other design. The sheet says ${/6061/.test(data.spec.head.material)?'6061 aluminum':'stainless steel'}, so we don’t have to guess that either.</p>${sums([['Rough price',usd(p.each)],['Cutting',Math.round(p.cut)+' min'],['How many','1']])}
   <ol class="rPlan">${p.steps.map(s=>`<li><b>${s.name}</b><span>${s.text}</span></li>`).join('')}</ol><p class="dNoteS">One part costs more than one of fifty, because it carries all the setting up. The price uses our own assumed rates and leaves out the scan, the M6 thread and the postage.</p><div class="vGo"><button class="vSoft" data-v="again">Cut it again</button><button class="vLink" data-v="planner">Open the new arm in the planner</button></div>`},
  check:()=>{const l=work().rows,a=l.find(r=>r.recut),done=S.seen>=l.length;return `<h1 tabindex="-1">Prove it, size by size.</h1><p class="dWhy">“Exact” means inside every limit on the sheet. ${a?`The main bore first came out at ${mm(a.first,3)} mm, a little small. The arm was still in the jaws, so the mill took one more light cut.`:''}</p>
   <p class="rScore" data-score>${done?`${l.filter(r=>r.ok).length} of ${l.length} sizes are inside their limits.`:'Measuring'}</p><ul class="rRows">${l.map((r,i)=>`<li class="${i<S.seen?'in':''}"><button data-v="size.${r.key}" aria-pressed="${S.pick===r.key}"><b>${nice(r.name)}</b><span class="rBar"><i style="left:${(8+84*(r.got-r.low)/(r.high-r.low)).toFixed(1)}%"></i></span><span>${mm(r.got,3)}</span></button></li>`).join('')}</ul><p class="dNoteS">Each bar runs from the smallest allowed size to the largest. The readings are made up, in the way real cuts vary.</p>`},
  send:()=>{const p=work().plan,l=work().rows,ch=by('changed')[0];return `<h1 tabindex="-1">Back in the post, with its paperwork.</h1><p class="dWhy">The owner gets a new arm that fits, and a sheet that is right again. Next time, nobody has to work this out.</p>
   <ol class="rDays"><li><b>Day 1, 9:00</b><span>The old arm arrives and is scanned.</span></li><li><b>10:00</b><span>${ch?`One question goes to the owner. They choose ${S.follow==='part'?'to keep the bigger hole':'the hole on the paper'}.`:'The paper and the part agree, so there is nothing to ask.'}</span></li><li><b>13:00</b><span>The mill starts. It cuts for ${Math.round(p.cut)} minutes.</span></li><li><b>15:00</b><span>All ${l.length} sizes are checked, and the box is closed.</span></li><li><b>Day 2</b><span>The new arm is at their door, with the old one beside it.</span></li></ol><p class="dNoteS">This is the day we are aiming for, not one we have done. It assumes a free mill, metal on the shelf, a quick answer and overnight post.</p>
   <div class="rCard"><b>PK-207 idler arm, rev C</b><dl><div><dt>Metal</dt><dd>6061-T6 aluminum</dd></div><div><dt>Sizes checked</dt><dd>${l.filter(r=>r.ok).length} of ${l.length}</dd></div><div><dt>Spring hole</dt><dd>${mm(sizes().spring,1)} mm${ch?S.follow==='part'?', was 6 on paper':', as on paper':''}</dd></div><div><dt>Now written down</dt><dd>Arm width ${2*sizes().half} mm, big end Ø ${2*sizes().hub} mm</dd></div></dl></div>
   <div class="vGo"><button class="vSoft" data-v="sheet">Download the new sheet</button><button class="vLink" data-v="pick">Try a part of your own</button></div>`}
 };
 function show(o={}){
  const k=steps[S.step][0];
  $('[data-fix]').innerHTML=say[k]();
  $$('.rRail button').forEach((b,i)=>{i===S.step?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');b.classList.toggle('past',i<S.step)});
  $('[data-v=fixOn]').innerHTML=S.step<steps.length-1?`Next: ${steps[S.step+1][1]}${icon('right')}`:'Start again';$('[data-v=fixBack]').disabled=!S.step;
  if(!o.text)scene()
 }
 function scene(){
  const k=steps[S.step][0];
  if(k==='check')S.seen=still?99:0;
  try{view??=makeRepairView($('canvas'),$('.rTags'),still);
   view.go(k,{run:data,sizes:['rebuild','make','check','send'].includes(k)?sizes():null},{copy:S.copy,rows:k==='check'?work().rows:[],seen(i){
    S.seen=i;$$('.rRows li').forEach((n,j)=>n.classList.toggle('in',j<=i));if(i>=work().rows.length){const s=$('[data-score]'),l=work().rows;if(s)s.textContent=`${l.filter(r=>r.ok).length} of ${l.length} sizes are inside their limits.`}}});
   page.classList.remove('flat')
  }catch(e){console.warn('The 3D view stopped.',e);view=null;S.seen=99;page.classList.add('flat');if(k==='check')show({text:true})}
 }
 function to(i){
  S.step=i;S.pick='';S.copy=false;show();root.scrollTo({top:0,behavior:'instant'});$('[data-fix] h1').focus({preventScroll:true})
 }
 function again(v){show({text:true});page.querySelector(`[data-v="${v}"]`)?.focus({preventScroll:true})}
 function act(a,k){
  if(a==='fix'){to(+k);return true}
  if(a==='fixOn'){to((S.step+1)%steps.length);return true}
  if(a==='fixBack'){to(Math.max(0,S.step-1));return true}
  if(a==='again'){scene();return true}
  if(a==='size'){S.pick=S.pick===k?'':k;$$('[data-v^="size."]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v==='size.'+S.pick)));view?.feature(S.pick);return true}
  if(a==='copy'){S.copy=k==='yes';again('copy.'+k);scene();return true}
  if(a==='follow'){S.follow=k;job=null;again('follow.'+k);scene();return true}
  if(a==='sheet'){const u=URL.createObjectURL(new Blob([newSheet(data.spec,data.rows,sizes())],{type:'text/plain'})),l=Object.assign(document.createElement('a'),{href:u,download:'PK-207 rev C.txt'});l.click();setTimeout(()=>URL.revokeObjectURL(u),2000);return true}
  if(a==='planner'){go('part',{file:stl(sizes())});return true}
  return false
 }
 page.addEventListener('input',e=>{
  const k=e.target.dataset?.fixr;if(!k)return;S[k]=+e.target.value;
  page.querySelector(`[data-out="${k}"]`).textContent=k==='at'?`${S.at} mm along`:S.worn?mm(S.worn)+' mm':'None';
  clearTimeout(timer);timer=setTimeout(()=>{load();scene()},140)
 });
 return {S,act,enter(){if(!data)load();show()}}
}
