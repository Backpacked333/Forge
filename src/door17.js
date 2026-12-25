// The front door. Someone hands over a part and gets an answer about it: how it
// would be held and cut, a rough price, and what FORGE isn't sure of. The file
// is read on their own device and never leaves it.
import {readCAD} from './cad-reader.js';
import {readExample} from './example7.js';
import {study,answer,metals,exact} from './plan17.js';
import {makeView,tint} from './view17.js';
import {icon} from './icons.js';

export const samples=[['BM-110.step','Bearing mount','bm110',{metal:'al',qty:50}],['RX-5.step','Gearbox housing','rx5',{metal:'al',qty:10}],['LP-240.stl','Mounting plate','lp240',{metal:'ss',qty:10}],['AX-76.stl','Impeller','ax76',{metal:'al',qty:1}],['SB-112.stl','Sensor box, with mistakes','sb112',{metal:'al',qty:10}]];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const usd=(v,n=0)=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
const price=v=>usd(v,v<100?2:0);
const nap=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));
const upload='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 14v4a2 2 0 002 2h14a2 2 0 002-2v-4"/></svg>';
export const doorButtons=`<div class="vGo"><button class="vMain" data-v="pick">${upload}Choose your part</button><button class="vSoft" data-v="sample.0">Try a sample</button></div><p class="dNote"><span>Or drop the file anywhere on this page. </span>STEP, STL or OBJ. It stays on your device.</p>`;

export function makeDoor({root,page,go}){
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const S={busy:'',error:'',file:null,part:null,sample:-1,step:'hold',show:'',metal:'al',qty:10,limit:0};
 let serial=0,view=null,plan=null,drawn=null;
 page.innerHTML=`<div class="dGrid"><div class="dView"><canvas aria-label="3D model of the part. Drag to turn it."></canvas><p class="dKey" data-key></p></div><div class="dSay"><div data-read role="status"></div><div data-answer></div></div></div>`;
 root.insertAdjacentHTML('beforeend',`<input type="file" data-file hidden accept=".step,.stp,.stl,.obj" aria-label="Your part"><div class="dDrop" hidden><b>Drop it here</b><span>STEP, STL or OBJ</span></div>`);
 const $=q=>page.querySelector(q),input=root.querySelector('[data-file]'),drop=root.querySelector('.dDrop');

 const choice=(k,label,list,on)=>`<div class="dPick" role="group" aria-label="${label}"><span>${label}</span><div>${list.map(([v,n])=>`<button data-v="${k}.${v}" aria-pressed="${v===on}">${n}</button>`).join('')}</div></div>`;
 const others=()=>`<div class="dSamples"><span>Or try one of ours</span><div>${samples.map(([,name,img],i)=>`<button data-v="sample.${i}" aria-pressed="${i===S.sample}"><img src="assets/vision/${img}.webp" alt="" loading="lazy">${name}</button>`).join('')}</div></div>`;

 function progress(v,text){
  const n=$('[data-read]');page.classList.toggle('busy',!!S.busy);
  n.innerHTML=S.busy?`<p>${text} <b>${esc(S.busy)}</b></p><i style="--p:${v}"></i>`:S.error?`<h1 tabindex="-1">We couldn’t open that file.</h1><p>${esc(S.error)}</p><div class="vGo"><button class="vMain" data-v="pick">Choose another file</button>${S.part?'<button class="vSoft" data-v="keep">Back to the last part</button>':''}</div>`:'';
  $('[data-answer]').hidden=!!(S.busy||S.error);
  if(S.error&&!S.part)n.insertAdjacentHTML('beforeend',others())
 }
 function paint(){
  const m=S.part.model,r=S.part.reach,p=plan=answer(S.part,S),keep=document.activeElement?.dataset?.v,own=S.sample<0;
  const dims=m.dims.map(v=>Number(v.toFixed(v<10?1:0))).join(' × ')+' mm';
  if(!p.steps.some(s=>s.key===S.step))S.step=p.steps[0]?.key||'';
  const unsure=p.asks.length+1;
  $('[data-answer]').innerHTML=`<p class="dFile">${own?'':'Our sample: '}${esc(m.name)}, ${dims}</p><h1 tabindex="-1">${p.title}</h1><p class="dWhy">${p.text}</p>
  ${p.steps.length?`${p.each?`<dl class="dSums"><div><dt>Rough price each</dt><dd data-each>${price(p.each)}</dd></div><div><dt>Cutting, each</dt><dd>${Math.round(p.cut)} min</dd></div><div><dt>${S.qty===1?'One part':S.qty+' parts'}</dt><dd>${price(p.order)}</dd></div></dl>`:'<p class="dNoPrice">No price yet. It would be a guess until those faces have an answer.</p>'}
  <div class="dPicks">${choice('qty','How many',[1,10,50,200].map(n=>[n,n]),S.qty)}${choice('metal','Metal',Object.entries(metals),S.metal)}</div>
  <h2>How we’d make it</h2><ol class="dSteps">${p.steps.map(s=>`<li><button data-v="cut.${s.key}" aria-pressed="${!S.show&&s.key===S.step}" style="--c:${tint[s.key]||'#dfe8ea'}"><b>${s.name}</b><span>${s.text}</span></button></li>`).join('')}</ol>
  <h2>What a machinist would check</h2><ul class="dChecks">${p.checks.map(c=>`<li class="${c.ok||'fine'}"><h3>${c.title}</h3><p>${c.text}</p>${c.show?`<button data-v="show.${c.key}" aria-pressed="${S.show===c.key}">Show it on the part</button>`:''}</li>`).join('')}</ul>${own||p.checks.some(c=>c.show)?'':`<button class="vLink" data-v="sample.${samples.length-1}">See a part with mistakes in it</button>`}
  <h2>${unsure===1?'One thing we’d ask you':`${['','','Two','Three','Four','Five','Six','Seven'][unsure]} things we’d ask you`}</h2>
  <ul class="dAsks"><li><h3>How exact does it have to be?</h3><p>${p.seat?`The ${p.seat} mm hole looks like the one that matters. `:''}We don’t read limits from the file, so we priced the loosest. A tighter one needs a slower last cut.</p>${choice('limit','Limit, mm',exact.map((v,i)=>[i,'± '+v]),S.limit)}</li>${p.asks.map(a=>`<li><h3>${a.title}</h3><p>${a.text}</p></li>`).join('')}</ul>
  <p class="dLimits"><b>Not checked yet:</b> room for the tool holder, how hard the jaws squeeze, surface finish and limits written on a drawing. The checks above use rules of thumb, so a machinist should still look.</p>`:''}
  <div class="vGo">${p.each?'<button class="vMain" data-v="watch">Watch it being made</button>':''}<button class="${p.each?'vSoft':'vMain'}" data-v="pick">${own?'Choose another part':'Choose your part'}</button></div>
  ${others()}
  ${p.steps.length?'<p class="vSmall">FORGE is research, and it doesn’t take orders yet. The price is not a quote. It uses the same assumed rates as the rest of this site: $80 for an hour on the mill, $40 for labor, the metal and a 45% markup.</p>':''}`;
  if(keep)$(`[data-v="${keep}"]`)?.focus({preventScroll:true});
  key();
  if(drawn!==S.part){
   drawn=S.part;page.classList.remove('flat');
   try{view??=makeView($('canvas'),still);view.show(m,r,p);if(S.step!=='hold')view.focus(S.step,true)}catch(e){view=null;page.classList.add('flat')}
  }
 }
 function key(){
  const say=S.show?{corner:'The corners we mean',slot:'The narrow gap',wall:'The thin part'}[S.show]:S.part.reach?.blocked?'No straight tool gets here':'';
  $('[data-key]').innerHTML=say?`<i style="background:${S.show?tint.found:tint.blocked}"></i>${say}`:'Drag to turn it'
 }
 // One file at a time. A newer one always wins.
 async function open(source){
  const id=++serial,sample=typeof source==='number'?source:-1,name=sample<0?source.name:samples[sample][0],on=()=>id===serial;
  S.busy=name;S.error='';progress(.03,'Opening');
  if(!visible())go('part');else root.scrollTo({top:0,behavior:'instant'});
  try{
   const read=v=>on()&&progress(v*.8,'Reading');
   const pack=sample<0?{file:source,data:await readCAD(source,read)}:await readExample(name,read,on);
   if(!pack||!on()){pack?.data.geometry.dispose();return}
   progress(.88,'Working out how to hold');await nap();
   const part=study(pack.data);if(!on())return part.model.geometry.dispose();
   S.part?.model.geometry.dispose();
   Object.assign(S,{part,file:pack.file,sample,busy:'',step:'hold',show:'',limit:0,...(sample<0?{metal:'al',qty:10}:samples[sample][3])});
   progress();paint()
  }catch(e){if(!on())return;S.busy='';S.error=e.message||'Export it as a STEP file and try again.';progress()}
  if(visible())$('h1:not([hidden] *)')?.focus({preventScroll:true})
 }
 const visible=()=>!page.hidden&&!!page.offsetParent;
 function act(a,k){
  if(a==='pick'){input.value='';input.click();return true}
  if(a==='sample'){open(+k);return true}
  if(a==='keep'){S.error='';progress();return true}
  if(a==='watch'){go('cad',{file:S.file,metal:S.metal});return true}
  // One thing at a time on the bench: a step, or something a check found.
  if(a==='cut'||a==='show'){
   S.show=a==='show'&&S.show!==k?k:'';if(a==='cut')S.step=k;
   const on=S.show?'show.'+S.show:'cut.'+S.step,c=plan.checks.find(c=>c.key===S.show);
   page.querySelectorAll('.dSteps button,.dChecks button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===on)));
   c?view?.mark(c.show):view?.focus(S.step);key();return true
  }
  if(a==='metal'||a==='qty'||a==='limit'){S[a]=a==='metal'?k:+k;paint();return true}
  return false
 }
 input.addEventListener('change',()=>{if(input.files[0])open(input.files[0])});
 // The whole window takes a file while one of these pages is up.
 const carries=e=>document.body.classList.contains('invision')&&[...(e.dataTransfer?.types||[])].includes('Files');
 document.addEventListener('dragover',e=>{if(carries(e)){e.preventDefault();drop.hidden=false}});
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)drop.hidden=true});
 document.addEventListener('drop',e=>{if(!carries(e))return;e.preventDefault();drop.hidden=true;const f=e.dataTransfer.files[0];if(f)open(f)});
 return {S,act,
  // A link straight here, or a reload, has no file to show. Use the sample.
  enter(file){if(file)open(file);else if(!S.part&&!S.busy&&!S.error)open(0)}}
}
