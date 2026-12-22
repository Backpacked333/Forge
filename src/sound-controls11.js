import {icon} from './icons.js';
const $=id=>document.getElementById(id);
const settings={voice:88,factory:72,captions:false,headphones:false};
export function controls11(actions){
  const key=$('sound');
  const place=document.createElement('div');
  place.id='listen11';
  key.replaceWith(place);place.append(key);
  key.innerHTML='<span class="waves11" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></span><span class="listenLabel">Listen</span>';
  place.insertAdjacentHTML('beforeend','<button id="mixer11" aria-label="Audio settings" title="Audio settings" aria-expanded="false" aria-controls="mix11"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m5 8 5 5 5-5"/></svg></button>');
  const pop=document.createElement('section');
  pop.id='mix11';pop.hidden=true;pop.setAttribute('aria-label','Sound and narration');
  const slider=(id,name)=>'<div class="mixTrack"><button type="button" id="switch'+id+'"><i></i>'+name+'</button><output for="'+id+'Mix" id="num'+id+'"></output><input id="'+id+'Mix" type="range" min="0" max="100" step="1" value="'+settings[id]+'" aria-label="'+name+' level"></div>';
  pop.innerHTML='<div class="mixHead"><strong>Sound &amp; narration</strong><button id="cc11" aria-pressed="false" title="Show captions" aria-label="Captions">CC</button><button id="xMix" aria-label="Close audio settings">'+icon('close')+'</button></div>'+
  '<div class="mixScene"><div class="mixStatus"><span id="now11"></span><span id="duration11"></span></div><p id="transcript11"></p><div class="mixTransport"><button id="voiceGo"></button><button id="again11">'+icon('reset')+'Replay</button><button id="more12" title="Tell me more (D)">'+icon('info')+'Tell me more</button></div></div>'+
  slider('voice','AI narration')+slider('factory','Factory sounds')+
  '<button type="button" id="phones12" aria-pressed="false" title="Places sounds behind and above you. Use it with headphones."><i></i>Headphones: 3D sound</button>'+
  '<div class="mixHint">The guide follows your view and keeps going while you stay with it. Press D to hear more. Above 1×, narration pauses so you can skim the process.</div>';
  const caption=document.createElement('aside');
  caption.id='words11';caption.hidden=true;caption.setAttribute('aria-label','Narration captions');
  document.body.append(pop,caption);
  const button=$('mixer11');
  function show(v=true){
    pop.hidden=!v;button.setAttribute('aria-expanded',String(v));
    if(v)button.focus({preventScroll:true})
  }
  button.onclick=()=>show(pop.hidden);
  $('xMix').onclick=()=>{show(false);button.focus()};
  document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!place.contains(e.target))show(false)},true);
  document.addEventListener('keydown',e=>{
    if(!pop.hidden&&e.key==='Escape'){e.preventDefault();show(false);button.focus();return}
    if(e.target.closest?.('#mix11')){
       if(e.key==='m'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat){e.preventDefault();actions.toggle()}
       e.stopPropagation();return
    }
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
    if(e.key==='c'){e.preventDefault();$('cc11').click()}
    if(e.key==='v'){e.preventDefault();$('again11').click()}
    if(e.key==='d'){e.preventDefault();actions.more()}
  },true);
  const last={...settings};
  let enabled=false,playing=false;
  $('voiceGo').onclick=()=>actions.toggle();
  $('again11').onclick=()=>actions.replay();
  $('more12').onclick=()=>actions.more();
  function update(){
    const m=enabled?'Mute audio':'Listen to narration and factory sounds';
    key.setAttribute('aria-label',m);key.title=m+' (M)';place.classList.toggle('heard',enabled);
    key.setAttribute('aria-pressed',String(enabled));key.lastElementChild.textContent=enabled?'Audio':'Listen';
    $('voiceGo').innerHTML=icon(enabled?'mute':'volume')+(enabled?'Mute all':'Listen');
    for(const id of ['voice','factory']){
       const amount=settings[id],input=$(id+'Mix');
       input.value=String(amount);input.style.setProperty('--fill',amount+'%');
       $('switch'+id).setAttribute('aria-pressed',String(amount>0));
       $('num'+id).textContent=amount?amount+'%':'Off'
    }
    $('phones12').setAttribute('aria-pressed',String(settings.headphones));
    $('cc11').setAttribute('aria-pressed',String(settings.captions));
    $('cc11').title=settings.captions?'Hide captions':'Show captions'
  }
  function level(id,n){
     if(n)last[id]=n;
     settings[id]=n;
     if(!enabled&&n)actions.toggle();
     else if(!settings.voice&&!settings.factory&&enabled)actions.toggle();
     actions.adjust();update()
  }
  for(const id of ['voice','factory']){
     $(id+'Mix').oninput=e=>level(id,Number(e.target.value));
     $('switch'+id).onclick=()=>level(id,settings[id]?0:last[id])
  }
  $('phones12').onclick=()=>{settings.headphones=!settings.headphones;actions.adjust();update()};
  $('cc11').onclick=()=>{
     settings.captions=!settings.captions;
     if(settings.captions&&(!enabled||!settings.voice))actions.replay();
     update();
  };
  function enable(on){
    if(on&&!settings.factory&&!settings.voice){settings.voice=last.voice;settings.factory=last.factory}
    enabled=on;update()
  }
  function restore(){if(!settings.voice)settings.voice=last.voice;update()}
  // Modal dialogs make the main transport inert. Keep the mute and
  // replay buttons in the active dialog, including when it rebuilds its tabs.
  const mini=document.createElement('span'),line=document.createElement('div');
  mini.className='listenMini';line.className='listenLine';line.hidden=true;
  mini.innerHTML='<button type="button" aria-label="Replay explanation">'+icon('reset')+'</button><button type="button" aria-label="Mute audio">'+icon('volume')+'</button>';
  mini.firstElementChild.onclick=e=>{e.stopPropagation();actions.replay()};
  mini.lastElementChild.onclick=e=>{e.stopPropagation();actions.toggle()};
  let oldLine='';
  function dialogAudio(frame,subtitle,text){
     if(!enabled||!frame.modal){
        if(mini.isConnected)mini.remove();
        if(line.isConnected)line.remove();
        return
     }
     if(!mini.isConnected||mini.closest('dialog')?.id!==frame.modal){
        const d=$(frame.modal);
        const head=d?.querySelector('.lgHead>div,.pxSticky>div,.planH,#dialogHead');
        if(head){head.insertBefore(mini,head.lastElementChild);head.after(line)}
     }
     mini.firstElementChild.hidden=!text;
     if(oldLine!==subtitle){oldLine=subtitle;line.textContent=subtitle}
     line.hidden=!(settings.captions&&subtitle)
  }
  let old=null,previous='',status='',stamp='';
  function draw(text,subtitle,state,time,talking,frame,extra=0){
    $('more12').disabled=!extra;
    dialogAudio(frame,subtitle,text);
    if(text!==old){$('transcript11').textContent=old=text||'Choose a scene to hear the guide.'}
    if(state!==status){$('now11').textContent=status=state}
    if(time!==stamp){$('duration11').textContent=stamp=time}
    if(talking!==playing){place.classList.toggle('talking',talking);playing=talking}
    if(previous!==subtitle){caption.textContent=previous=subtitle}
    caption.hidden=!(enabled&&settings.captions&&subtitle&&pop.hidden&&!frame.modal);
    if(caption.dataset.mode!==frame.mode)caption.dataset.mode=frame.mode;
  }
  update();
  return {show,enable,draw,restore,settings}
}
