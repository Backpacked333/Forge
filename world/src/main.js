import * as T from 'three';
import {makePost} from './engine/post.js';
import {makeCamera} from './engine/camera.js';
import {picture} from './engine/load.js';
import {channel,wake,mute,speak,hush,state as sound,talking} from './engine/sound.js';
import {room} from './engine/surfaces.js';
import {neutral} from './engine/brand.js';
import {scenes} from './scenes/list.js';
import {spoken} from './voice.js';
// The journey: one canvas, one camera, one scene at a time, one line of words.
const $=id=>document.getElementById(id),canvas=$('world'),q=new URLSearchParams(location.search),still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<620;
const stop=text=>{$('veil').innerHTML=`<p>${text}</p><a href="../#vision">Read the plan instead</a>`;document.body.classList.add('stopped')};
if(!document.createElement('canvas').getContext('webgl2')){stop('This walk needs 3D graphics, and this browser has them switched off.');throw Error('No WebGL 2')}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop('The graphics card dropped out. Picking up again.');setTimeout(()=>location.reload(),1500)});
const rend=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
rend.toneMapping=T.ACESFilmicToneMapping;rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFShadowMap;
rend.info.autoReset=false;
const post=makePost(rend),eye=makeCamera();
// Programs are built for the picture they will be drawn into. Without this three
// builds a second set for the bare canvas that nothing ever uses.
const build=rend.compileAsync.bind(rend);rend.compileAsync=(...a)=>{const was=rend.getRenderTarget();rend.setRenderTarget(post.target);try{return build(...a)}finally{rend.setRenderTarget(was)}};
// Reading back each program's log makes the page wait for the driver, so only do it when testing.
rend.debug.checkShaderErrors=q.has('still')||q.has('check');
let scale=1,fine=true;const fit=()=>{const d=Math.min(devicePixelRatio,small?1.8:1.6,Math.sqrt(3.6e6/innerWidth/innerHeight))*scale;rend.setSize(Math.round(innerWidth*d),Math.round(innerHeight*d),false)};fit();addEventListener('resize',fit);

// Things the visitor decided, kept from scene to scene.
const store={stamps:{},opened:{},heard:{},door:null};
const made=new Map(),order=scenes.map(s=>s.id),main=scenes.filter(s=>!s.door);
let now=null,here=null,turn=1,time=0,busy=false,done=0,film=false;
const hub=new T.Vector2(.5,.5),v3=new T.Vector3();

// Words --------------------------------------------------------------------
function say(text,hint=''){const p=$('line');if(p.dataset.t===text)return void ($('hint').textContent=hint);p.dataset.t=text;p.classList.remove('in');void p.offsetWidth;p.innerHTML=esc(text).replace(/\w+(-\w+)+/g,'<span>$&</span>');p.classList.add('in');$('hint').textContent=hint;const v=here&&spoken(here.id,text);if(v&&!store.heard[v[0]]){store.heard[v[0]]=[here.id,v[1]];speak(v[0])}}
const hint=t=>{$('hint').textContent=t};
function stamp(text,id=here?.id){const fresh=store.stamps[id]!==text;store.stamps[id]=text;drawCard(fresh);if(fresh&&now?.sound)now.sound.hit([[64,.16,1],[140,.08,.5]],{gain:.4,snap:.5})}
function finish(){if(done)return;done=performance.now();document.body.classList.add('done')}

// The panel --------------------------------------------------------------------
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cardOpen=false;
function drawCard(){
 const done=scenes.filter(s=>store.stamps[s.id]).map(s=>[s,store.stamps[s.id]]),b=now?.back,heard=Object.values(store.heard).filter(h=>h[0]===here?.id).map(h=>h[1]);
 $('turnCard').textContent=cardOpen?'Close':'How it works';$('turnCard').setAttribute('aria-expanded',cardOpen);
 $('card').querySelector('.face').innerHTML=!cardOpen||!here?'':`${b?`<h2>${esc(here.name)}</h2>${[['How it works',b.how],["What's hard",b.hard],["What it's worth",b.worth]].map(([h,t])=>`<h3>${h}</h3><p>${esc(t)}</p>`).join('')}${(b.links||[]).map(([t,u])=>`<a href="${esc(u)}"${/^http/.test(u)?' target="_blank" rel="noopener"':''}>${esc(t)}</a>`).join('')}`:''}${heard.length?`<h3>What you heard here</h3>${heard.map(t=>`<p>${esc(t)}</p>`).join('')}`:''}${done.length?`<h3>This order so far</h3><ol>${done.map(([s,t])=>`<li><b>${esc(s.name)}</b> ${esc(t)}</li>`).join('')}</ol>`:''}`
}
$('turnCard').onclick=()=>{cardOpen=!cardOpen;if(cardOpen&&here)store.opened[here.id]=1;document.body.classList.toggle('card',cardOpen);eye.push=cardOpen&&innerWidth>900?.1:0;drawCard()};
// The numbers beside the picture, read from the scene as it runs.
let rowsNow='';
function drawRows(){const r=now?.rows?.()||[],t=r.map(([a,b,c=''])=>`<div><dt>${esc(a)}</dt><dd class="${c}">${esc(b)}</dd></div>`).join('');if(t!==rowsNow)$('rows').innerHTML=rowsNow=t}

// What the scene draws beside the numbers: a plan, a chart. Only its variables move from frame to frame.
let panelNow='';
function drawPanel(){const p=now?.panel?.(),el=$('plan'),h=p?.html||'';if(h!==panelNow)el.innerHTML=panelNow=h;if(!p)return;for(const k in p.vars)el.style.setProperty(k,p.vars[k]);const c=el.querySelector('.clock');if(c&&c.textContent!==p.time)c.textContent=p.time}

// Named controls: the same acts as the hand, for keyboards and screen readers.
// Only the ones that do something now, three at a time. The rest wait behind "More".
let controls=[],shown='';
const live=()=>(now?.controls||[]).filter(c=>c.when?c.when():true),toneOf=c=>(typeof c.tone==='function'?c.tone():c.tone)||'',keyOf=l=>l.map(c=>c.id+(c.type==='range'?'':(c.text?.()||c.label)+toneOf(c))).join('|');
// What is already on screen stays the same element: a slider under a finger must not be swapped for a new one.
const inHand=c=>c.type==='range'&&c.id===dragged,now1=id=>controls.find(c=>c.id===id),fill=(box,want)=>{for(const n of [...box.children])if(!want.includes(n))n.remove();want.forEach((n,i)=>{if(box.children[i]!==n)box.insertBefore(n,box.children[i]||null)})};
let dragged='',owner='';
function drawControls(){
 const f=$('hands'),had=f.contains(document.activeElement)&&document.activeElement.id;if(owner!==here?.id){f.innerHTML='<div class="picks"></div><details><summary>More to try</summary><div class="picks"></div></details>';owner=here?.id;dragged=''}
 const old=controls.find(inHand);controls=live();if(old&&!now1(old.id))controls.unshift(old);shown=keyOf(live());
 const [picks,more]=[...f.children].slice(-2),sliders=[],buttons=[];
 for(const c of controls){let b=$('c-'+c.id);
  if(c.type==='range'){if(!b){const l=document.createElement('label'),top=document.createElement('span');b=document.createElement('input');b.id='c-'+c.id;b.type='range';top.append('',document.createElement('b'));l.append(top,b);b.oninput=()=>{touch();wake();b.used=performance.now();const d=now1(c.id);if(d){d.set(+b.value);show(d)}};b.onpointerdown=()=>{dragged=c.id}}
   for(const k of ['min','max','step'])if(b[k]!==String(c[k]))b[k]=c[k];const l=b.parentElement,t=l.firstChild.firstChild;if(t.data!==c.label)t.data=c.label;if(b.dataset.on!=='1'){b.dataset.on='1';b.value=c.get()}sliders.push(l)}
  else{if(!b){b=document.createElement('button');b.id='c-'+c.id;b.type='button';b.onclick=()=>{touch();wake();now1(c.id)?.run();sync()}}const t=c.text?.()||c.label;if(b.textContent!==t)b.textContent=t;b.dataset.tone=toneOf(c);buttons.push(b)}}
 const most=controls.filter(c=>c.type!=='range').length>4?3:4;fill(f,[...sliders,picks,more]);fill(picks,buttons.slice(0,most));fill(more.lastChild,buttons.slice(most));picks.hidden=!buttons.length;more.hidden=buttons.length<=most;f.hidden=!controls.length;for(const c of controls)if(c.type==='range')show(c);
 if(had&&!f.contains(document.activeElement))($(had)||f.querySelector('button,input'))?.focus({preventScroll:true})
}
for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>{if(dragged){dragged='';sync()}});
// Where to stand, when a scene has more than one good place.
let viewsNow='';
function drawViews(){const v=now?.views,h=v?v.list.map(([k,n])=>`<button type="button" data-view="${k}" aria-pressed="${k===v.get()}">${esc(n)}</button>`).join(''):'';if(h!==viewsNow)$('views').innerHTML=viewsNow=h;$('views').hidden=!h}
$('views').onclick=e=>{const b=e.target.closest('[data-view]');if(b){touch();wake();now.views.set(b.dataset.view);drawViews()}};
// Labels that hang on things in the picture, each with a line down to what it names.
// The first in the list matters most: a later one that would cover it, the words or the view switch stays away.
const pins=$('pins'),pin3=new T.Vector3(),area={wide:true,left:0,floor:0,views:null};
function measure(){const w=innerWidth>760,m=document.querySelector('main').getBoundingClientRect(),v=$('views');area.wide=w;area.left=w?m.right:0;area.floor=w?innerHeight*.86:Math.min(m.top-6,innerHeight*.62);area.views=v.hidden?null:v.getBoundingClientRect();eye.words=w?m.right/innerWidth:0}
const remeasure=()=>{for(const e of pins.children)e.dataset.t='';measure()};addEventListener('resize',remeasure);document.fonts?.ready.then(remeasure);
function drawPins(){
 const l=(cardOpen&&innerWidth<=900?null:now?.pins?.())||[],head=area.wide?72:58,put=area.views?[[area.views.left,area.views.top,area.views.right,area.views.bottom]]:[];while(pins.children.length>l.length)pins.lastChild.remove();while(pins.children.length<l.length)pins.append(document.createElement('span'));
 l.forEach((q,i)=>{const e=pins.children[i],up=q.up??30;pin3.copy(q.at).project(eye.cam);const x=(pin3.x+1)*innerWidth/2,y=(1-pin3.y)*innerHeight/2;
  if(e.dataset.t!==q.text+q.kind){e.dataset.t=q.text+q.kind;e.innerHTML='<b>'+esc(q.text)+'</b>';e.className=q.kind||'';e.wide=e.firstChild.offsetWidth/2;e.tall=e.firstChild.offsetHeight}
  // The label may lean to stay in the window, but never so far that its line comes loose.
  const cx=Math.max(area.left+10+e.wide,Math.min(innerWidth-8-e.wide,x)),lean=cx-x,m=e.gone?8:0,box=[cx-e.wide-3-m,y-up-e.tall-2-m,cx+e.wide+3+m,y-up+2+m],hide=q.off||pin3.z>1||x<area.left+4||x>innerWidth-12||Math.abs(lean)>e.wide-8||box[1]<head||y>area.floor||put.some(o=>box[0]<o[2]&&box[2]>o[0]&&box[1]<o[3]&&box[3]>o[1]);
  e.gone=hide;if(!hide)put.push(box);e.style.setProperty('--up',up+'px');e.style.setProperty('--lean',lean.toFixed(1)+'px');e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;e.style.opacity=hide?0:1})
}
function show(c){const b=$('c-'+c.id);if(!b)return;const t=String(c.text?.()??b.value);b.setAttribute('aria-valuetext',t);b.style.setProperty('--at',(b.value-b.min)/(b.max-b.min)*100+'%');const v=b.parentElement.querySelector('b');if(v.textContent!==t)v.textContent=t}
const sync=()=>{if(keyOf(live())!==shown)drawControls();for(const c of controls)if(c.type==='range'){const b=$('c-'+c.id);if(!b)continue;const v=c.get();if(!inHand(c)&&+b.value!==v&&!(performance.now()-b.used<900))b.value=v;show(c)}};
$('hands').onsubmit=e=>e.preventDefault();

// Moving between scenes ------------------------------------------------------
// Seconds without a touch, counted in frames so a slow load is not taken for a bored visitor.
let quiet=0;const touch=()=>{quiet=0;if(film&&!busy)play(false)};let arrived=0;
async function ready(id){
 if(!made.has(id))made.set(id,(async()=>{const d=scenes.find(s=>s.id===id),m=await d.load(),ch=channel();
  const ctx={rend,small,still,eye,room,store,sound:ch,grime:await picture('grime.webp',false),say,hint,stamp:t=>stamp(t,id),done:finish,go,next:()=>go(after(id)),idle:()=>quiet+(film?7:0),get film(){return film}};
  const s=await m.make(ctx);s.sound=ch;s.def=d;s.tidy=neutral(s.scene);s.shots??={};room.grime.value=ctx.grime;try{await rend.compileAsync(s.scene,eye.cam)}catch{}return s})().catch(e=>{made.delete(id);throw e}));
 return made.get(id)
}
const after=(id=here?.id)=>{const d=scenes.find(s=>s.id===id);if(d?.door)return 'doors';const k=main.findIndex(s=>s.id===id);return main[Math.min(main.length-1,k+1)].id},before=(id=here?.id)=>{const d=scenes.find(s=>s.id===id);if(d?.door)return 'doors';return main[Math.max(0,main.findIndex(s=>s.id===id)-1)].id};
function free(s){s.sound.end();s.scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();o.shadow?.dispose?.();for(const m of [o.material].flat()){m?.lightMap?.dispose();if(m?.map?.userData.once)m.map.dispose()}});s.dispose?.()}
async function drop(keep){for(const [id,p] of made)if(!keep.includes(id)){made.delete(id);const s=await p.catch(()=>null);if(s&&s!==now)free(s)}}
async function go(id){
 if(busy||id===here?.id||!order.includes(id))return;busy=true;const d=scenes.find(s=>s.id===id);
 try{
  document.body.classList.add('moving');const slow=setTimeout(()=>document.body.classList.add('loading'),350),next=await ready(id);clearTimeout(slow);
  if(now){if(now.leave&&!still)await now.leave(id);aim();post.keep=true;draw(1/60);hush(.25);now.sound.end();now.exit?.();made.delete(here.id);turn=0}
  const from=here,left=now;now=next;here=d;done=0;quiet=0;arrived=performance.now();document.body.classList.remove('done','loading','moving');document.body.dataset.scene=id;cardOpen=false;document.body.classList.remove('card');eye.push=0;
  eye.limit(next.limits||{});if(next.shots[next.start])eye.cut(next.shots[next.start]);room.boxed.value=0;room.grime.value??=null;say('');next.enter?.({from:from?.id});aim();
  drawControls();drawCard();drawRows();drawPanel();drawViews();drawRule();measure();try{history.replaceState(null,'','#'+id)}catch{}
  document.title=d.name+' · FORGE World';
  if(!q.has('still'))setTimeout(()=>{if(left&&left!==now)free(left);if(here?.id!==id)return;const a=after(id);drop([id,a,before(id)]);if(a!==id)ready(a).catch(()=>{})},1800)
 }catch(e){console.error(e);document.body.classList.remove('loading','moving');hint('That scene did not load. Try again.')}finally{busy=false}
}
// Where the part is on screen, so the next place can open from there.
function aim(){const p=now?.hero?.();if(p){v3.copy(p).project(eye.cam);hub.set(v3.x*.5+.5,v3.y*.5+.5)}else hub.set(.5,.5)}

// Hands ----------------------------------------------------------------------
const ray=new T.Raycaster(),at=(e,p={})=>{p.x=e.clientX/innerWidth*2-1;p.y=1-e.clientY/innerHeight*2;p.px=e.clientX;p.py=e.clientY;ray.setFromCamera(p,eye.cam);p.ray=ray;return p};
let held=null;const fingers=new Map();
canvas.addEventListener('pointerdown',e=>{touch();fingers.set(e.pointerId,e);if(fingers.size>1){held=null;return}canvas.setPointerCapture(e.pointerId);const p=at(e);p.sx=p.px;p.sy=p.py;p.t=performance.now();
 const g=now?.grab?.(p);held={p,g,far:0};if(!g)eye.hand.held=true});
canvas.addEventListener('pointermove',e=>{const old=fingers.get(e.pointerId);if(old&&fingers.size===2){const [a,b]=[...fingers.values()],d0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);fingers.set(e.pointerId,e);const [c,d]=[...fingers.values()],d1=Math.hypot(c.clientX-d.clientX,c.clientY-d.clientY);if(!now?.wheel?.((d0-d1)*3,true))eye.zoom((d0-d1)*.003);return}
 if(!held){if(e.pointerType==='mouse'){const p=at(e);eye.point(p.x,p.y);canvas.style.cursor=now?.hover?.(p)||'grab'}return}
 touch();const p=held.p,dx=e.clientX-p.px,dy=e.clientY-p.py;held.far+=Math.abs(dx)+Math.abs(dy);at(e,p);p.dx=dx;p.dy=dy;if(held.g)held.g.move?.(p);else eye.drag(dx/innerWidth,dy/innerHeight)});
const up=e=>{fingers.delete(e.pointerId);wake();if(!held)return;const p=at(e,held.p);p.tap=held.far<8;if(held.g)held.g.up?.(p);else if(p.tap)now?.press?.(p);eye.hand.held=false;held=null;sync()};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
let pull=0,lock=0;
canvas.addEventListener('wheel',e=>{e.preventDefault();touch();const d=e.deltaY*(e.deltaMode?30:1);if(now?.wheel?.(d,false))return;if(performance.now()<lock)return;pull+=d;if(Math.abs(pull)>260){const f=pull>0;pull=0;lock=performance.now()+1300;go(f?after():before())}},{passive:false});
// Say when there is more below than fits.
function fits(){const d=$('desk'),over=d.scrollHeight-d.clientHeight>3,end=d.scrollTop+d.clientHeight>=d.scrollHeight-3;d.classList.toggle('more',over&&!end);d.classList.toggle('end',over&&end)}
setInterval(()=>{pull*=.6;if(now){drawRows();drawPanel();drawViews();sync();fits();measure()}},120);
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;touch();if(e.key==='Tab')document.body.classList.add('keys');if(/^(INPUT|BUTTON|A|SUMMARY)$/.test(document.activeElement?.tagName)&&/^(Arrow|Enter| )/.test(e.key))return;
 if(now?.key?.(e)){e.preventDefault();sync();return}
 if(e.key==='ArrowRight'||e.key==='PageDown')go(after());else if(e.key==='ArrowLeft'||e.key==='PageUp')go(before());else if(e.key==='c')$('turnCard').click();else if(e.key==='m')$('sound').click();else if(e.key==='Escape'&&cardOpen)$('turnCard').click()});
addEventListener('keyup',e=>{wake();now?.keyup?.(e)});
$('next').onclick=$('skip').onclick=()=>{wake();go(after())};$('back').onclick=()=>{wake();go(before())};
$('sound').onclick=()=>{mute(sound.on);const b=$('sound');b.textContent=sound.on?'Sound on':'Sound off';b.setAttribute('aria-pressed',sound.on)};$('sound').textContent='Sound on';$('sound').setAttribute('aria-pressed',true);

// Hands off: every scene acts itself out and the walk goes on, doors and all.
function play(v){film=v;const b=$('film');b.setAttribute('aria-label',v?'Stop playing':'Play it for me');b.setAttribute('aria-pressed',v);if(v){wake();quiet=Math.max(quiet,3)}}
$('film').onclick=()=>{const v=!film;film=false;play(v)};
setInterval(()=>{if(!film||!here||busy||document.hidden||cardOpen)return;const t=performance.now(),k=order.indexOf(here.id);if(done&&t-done>7500&&!talking()||t-arrived>(now.length||95)*1000){if(k<order.length-1)go(order[k+1]);else play(false)}},500);
if(q.has('film'))play(true);

// The rule along the bottom, and the full list -------------------------------
function drawRule(){
 const k=main.findIndex(s=>s.id===(here.door?'doors':here.id));
 $('rule').innerHTML=main.map((s,i)=>`<li class="${i<k?'past':i===k?'on':''}"><button type="button" data-go="${s.id}" ${i===k?'aria-current="step"':''}><span>${esc(s.short||s.name)}</span></button></li>`).join('');
 $('where').querySelector('span').innerHTML=`<i>${esc(here.act)}: </i>${esc(here.name)}`;
 const end=k===main.length-1&&!here.door;$('next').hidden=end;$('next').innerHTML=here.door?'Back to the options':end?'':`Next<span>: ${esc(main[k+1].name)}</span>`;$('back').hidden=!k&&!here.door;$('skip').disabled=end;
 let act='';$('map').innerHTML=`<button type="button" id="filmToo">Play it for me</button>`+scenes.map(s=>`${s.act!==act?`<h2>${act=s.act}</h2>`:''}<button type="button" data-go="${s.id}" class="${s.door?'door':''}" ${s.id===here.id?'aria-current="page"':''}>${esc(s.name)}</button>`).join('')+'<a href="credits.html">Who made what</a>'
}
document.addEventListener('click',e=>{if(e.target.id==='filmToo'){showMap(false);play(true);return}const b=e.target.closest?.('[data-go]');if(b){wake();showMap(false);go(b.dataset.go)}});
const showMap=v=>{$('map').hidden=!v;$('where').setAttribute('aria-expanded',v)};$('where').onclick=()=>showMap($('map').hidden);

// Frames ---------------------------------------------------------------------
let last=performance.now(),slowFor=0,seen=0,ms=16;
function draw(dt){
 now.tidy(); room.clock.value=time;rend.info.reset();const f=now.focus?.(eye.cam)??eye.now.focus;post(now.scene,eye.cam,{focus:f,look:typeof now.look==='function'?now.look():now.look,time,turn,hub,fine});drawPins()
}
function frame(dt){time+=dt;quiet+=dt;if(turn<1)turn=Math.min(1,turn+dt/1.5);now.update?.(dt,time);eye.update(dt,innerWidth/innerHeight);draw(dt)}
// Slow machines get fewer pixels, then a simpler lens. Never fewer things.
function pace(raw){ms+=(raw-ms)*.06;if(++seen<50||busy||document.hidden)return;if(ms>27){if(++slowFor>45){slowFor=0;seen=20;if(scale>.62)scale*=.84,fit();else if(fine)fine=false}}else slowFor=0}
window.forge={go,store,eye,scenes,get s(){return now},get id(){return here?.id},step:(n,dt=1/30)=>{for(let i=0;i<n;i++){time+=dt;quiet+=dt;turn=Math.min(1,turn+dt/1.5);now.update?.(dt,time);eye.update(dt,innerWidth/innerHeight)}drawRows();drawPanel();drawViews();sync();measure();draw(dt)},touch,get busy(){return busy},ready:false,sound,rend};
const first=q.get('scene')||location.hash.slice(1);await go(order.includes(first)?first:order[0]);
if(q.get('shot'))eye.cut(now.shots[q.get('shot')]);if(q.get('t'))now.jump?.(+q.get('t'));
if(!q.has('still')){rend.setAnimationLoop(t=>{const raw=t-last,dt=Math.min(.05,Math.max(0,raw/1000));last=t;if(now){frame(dt);pace(raw)}})}else frame(1/60);
document.body.classList.add('ready');window.forge.ready=true;
addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(order.includes(id))go(id)});
