import {createOrder} from './order.js'
import {ventureTabs,venturePanel,bindVenture} from './venture.js'
import {init,spots} from './stage.js'
import {model,defaults,compare,hurdle,cases} from './calc.js'
const $=id=>document.getElementById(id),all=s=>document.querySelectorAll(s)
const paths={
 order:'M5 3h10l4 4v14H5zM9 11h6M9 15h6M14 3v5h5',
 photo:'M3 7h5l1-3h6l1 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 vis:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 film:'M3 5h18v14H3zM9 5v14M15 5v14M3 10h6M15 10h6M3 15h6M15 15h6',
 moon:'M20 14a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z',
 sun:'M12 3v1M12 20v1M3 12h1M20 12h1M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 network:'M6 9v6M18 9l-5 7M10 5h4M9 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M11 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 plan:'M3 4v16h18 M6 6h6v2H6zM10 11h9v2h-9zM7 16h7v1H7z',home:'M3 9l9-5 9 5-9 5z M3 13l9 5 9-5M3 17l9 5 9-5',part:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7 5l9 5',
 test:'M2 12h5l3-8 4 16 3-8h5',money:'M3 3v18h18 M7 17v-3 M12 17V9 M17 17V5',
 full:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',sound:'M3 9v6h4l5 4V5L7 9z M16 8q4 4 0 8M19 5q7 7 0 14',
 silent:'M3 9v6h4l5 4V5L7 9z M16 10l5 5m0-5-5 5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2M12 17h.01',
 top:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',iso:'M12 3l10 6-10 6L2 9zM2 14l10 6 10-6',
 zoom:'M5 12h14M12 5v14',out:'M5 12h14',reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',exit:'M6 6l12 12M6 18L18 6',
 next:'M4 12h16M14 6l6 6-6 6',prev:'M20 12H4M10 6l-6 6 6 6',walk:'M13 6a2 2 0 1 0-1-4 2 2 0 0 0 1 4M5 13l2-4 5-1 3 4h4M12 8l-2 7 5 2 2 5M10 15l-2 4-4 3',
 flow:'M7 6h10a4 3 0 0 1 0 6H7a4 3 0 0 0 0 6h10M2 6a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M16 15l4 3-4 3',
 tags:'M4 4h9l8 8-9 9-8-8zM8 8h1v1H8z',scan:'M4 8V4h4M16 4h4v4M4 16v4h4M16 20h4v-4M3 12h18',chev:'M9 6l6 6-6 6',back:'M15 6l-6 6 6 6',check:'M4 12l5 5L20 6',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 record:'M5 3h10l4 4v14H5zM9 11h6M9 15h6M14 3v5h5',
 play:'M6 4L20 12 6 20z',pause:'M6 5h3v14H6zM15 5h3v14h-3z'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="'+(k==='play'||k==='pause'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const btn=(a,k,l,cl='ico')=>'<button title="'+l+'" aria-label="'+l+'" data-a="'+a+'" class="'+cl+'">'+(k?icon(k):'')+(cl.includes('ico')?'':'<span>'+l+'</span>')+'</button>'
let S={aperture:-1,exposure:104,explode:0,tap:0,network:{active:2,site:0},night:false,page:'order',id:'',active:4,fail:false,scan:false,route:2,labels:true,flow:false,spread:.66,mode:'cut',tour:false},time=0,speed=1,paused=false,sound=false,world,topView=false,showTags=true,showFlow=false
$('nav').innerHTML=[['order','Order'],['home','Factory'],['part','Engineering'],['plan','Capacity'],['network','Network'],['test','Stress test'],['money','Economics']].map(([k,l])=>btn(k,k,l,'navItem')).join('')
$('tools').innerHTML=btn('graphics','vis','Image and motion')+btn('night','moon','Change lighting')+btn('sound','silent','Toggle sound')+btn('help','help','Controls and assumptions')+btn('full','full','Full screen')
$('summary').innerHTML+=btn('film','play','Play film','poster')
$('rail').innerHTML=btn('reset','reset','Reset camera')+btn('top','top','Overhead view')+btn('walk','walk','Walk the aisle')+'<div class="sep zoom"></div>'+btn('zoom','zoom','Zoom in','ico zoom')+btn('out','out','Zoom out','ico zoom')
$('playtour').innerHTML=icon('play')+'Follow an order'
$('shift').innerHTML=icon('test')+'Run a shift'
function transport(home=false){return btn('pause',paused?'play':'pause',paused?'Resume':'Pause','ico')+'<button class="speed" title="Playback speed" data-a="speed">'+speed+'×</button><div class="sep"></div>'+(home?btn('tags','tags','Labels',showTags?'active':'normal')+btn('flow','flow','Route',showFlow?'active':'normal'):btn('reset','reset','Reframe','ico'))}
$('transport').innerHTML=transport(true)
const order=createOrder({state:()=>S,view:setView,icon,switchPage:page,resetModel:()=>world.resetModel(),signal:beep})
function start(){
 if($('view').getContext('webgl2',{antialias:true,powerPreference:'high-performance'})){
  world=init($('view'),onPick)
 }else{
  S.noGPU=true
  document.body.classList.add('noGPU')
  world={update(){},shot(){},resetModel(){}}
 }
 let last=performance.now(),count=0
function loop(now){S.rawdt=(now-last)*.001;let dt=Math.max(0,Math.min(S.page==="order"?.45:.16,S.rawdt));last=now;if(!paused&&!S.freeze&&oo.hidden)time+=dt*speed;S.popup=!oo.hidden;S.renderPopup=S.popup&&!!$("renderInfo");advance(dt);if(!S.flat)world.update(time,dt,S);if(sound)track.update(time,dt,{...S,paused:paused||S.freeze||!oo.hidden,speed})
if(++count===2){$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,530)}
requestAnimationFrame(loop)}
draw();requestAnimationFrame(loop)}
import {specs,itinerary as tour} from './brief.js'
import rows from './queue.json'
const panel=$('panel'),foot=$('foot'),dock=$('dock'),oo=$('overlay'),usd=n=>(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US'),num=n=>Math.round(n).toLocaleString('en-US')
const head=(cap,h,p='')=>`<div class="pad"><div class="spread"><div class="cap">${cap}</div>${btn('home','exit','Back to factory','ico close')}</div><h2>${h}</h2>${p?'<p>'+p+'</p>':''}`
const block=()=>'</div><div class="section">'
const data=(a,b,cl='')=>`<div class="data"><span>${a}</span><b class="${cl}">${b}</b></div>`
const list=r=>r.map(a=>data(...a)).join(''),note=s=>'<small class="note">'+s+'</small>'
const op=(a,b,c,d='',cl='')=>`<button data-a="${a}" class="op ${cl}"><div>${b}<small>${c}</small></div>${d?'<strong>'+d+'</strong>':icon('chev')}</button>`
const slider=(id,l,v,min,max,step,s='')=>`<label><span class="spread">${l}<span class="val cool" id="o-${id}">${s||v}</span></span><input id="${id}" aria-label="${l}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></label>`
const choose=(id,label,options,current)=>`<select id="${id}" aria-label="${label}">${Object.entries(options).map(([k,v])=>'<option value="'+k+'" '+(k==current?'selected':'')+'>'+v+'</option>').join('')}</select>`
let timer,fx=null,hiss,osc,rumble,playAt=0,chapter=0,elapsed=0,ended=false,viewNo=0,where='map',defaultCam='map',cycle=0,seq=0
let stress='menu',exp={load:75,both:100,priority:1,weekend:0},forecast={...defaults},selectedCase='Reference'
function toast(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4100)}
function beep(freq=700,d=.13){track?.cue(freq,d)}
function audio(){
 if(!window.AudioContext)return toast('Sound is unavailable in this browser.')
 if(!track)track=soundscape()
 sound=track.toggle();if(sound)beep(600)
 for(let b of all('[data-a=sound]')){b.innerHTML=icon(sound?'sound':'silent');b.classList.toggle('active',sound)}
}
function setView(key,d=0,duration=1.07){
 where=key;viewNo=d;topView=key==='top'||d===3
 document.querySelector('[data-a=top]').classList.toggle('active',topView)
 world.shot(key,S.page!=='home'&&S.page!=='walk',d,duration)
}
function controls(){
 $('transport').innerHTML=transport(true)
 if(S.page==='tour'){
  foot.hidden=true;dock.hidden=false
  dock.innerHTML=btn('last','back','Previous step')+btn('pause',paused?'play':'pause',ended?'Replay':paused?'Resume':'Pause')+btn('next','chev','Next step')+'<div class="sep"></div><div id="route">'+[0,2,4,5,8,9,10].map((i,j)=>btn('chapter'+i,null,['Order','Route','Prep','CNC','Finish','QC','Ship'][j],(chapter>=i&&chapter<([2,4,5,8,9,10,12][j]))?'selected':'')).join('')+'</div><button class="speed" title="Playback speed" data-a="speed">'+speed+'×</button>'
 }else{
  dock.hidden=true;foot.hidden=S.page==='home'
  foot.innerHTML=(S.page==='walk'?'<small>Drag to look · WASD to move</small>':'')+'<div class="controls">'+(S.page==='walk'?btn('home','exit','Exit walk','normal'):'')+transport()+'</div>'
 }
}
function onPick(k){
 if(S.page==='order')return
 if(S.page==='film'||S.page==='shift')return
 if(S.page==='tour'){toast('Use the chapter controls, or press Esc to explore freely.');return}
 if(S.page==='test'&&['trip','blocked'].includes(stress)&&k.startsWith('m')){chooseMill(k);return}
 if(S.page==='plan'){
 let j=S.plan.jobs.find(a=>'m'+a.mill===k);if(j)act('lot'+j.i);else toast('Choose a colored lot in the day plan to see its route.');return}
 if(S.page==='money'||S.page==='test'){toast('Return to Factory to inspect individual stations.');return}
 page('station',k)
}
function page(name,id=''){
 if(S.noGPU&&name!=='order')return
 if(S.page==='order')order.leave()
 if(name==='order'){speed=1;paused=false}

 if(ended){paused=false;ended=false}
 if(name!=='film'){plan.run=false}
 if(S.page==='film'){paused=false;S.night=nightBefore;document.body.classList.remove('cinematic');$('filmview').hidden=true}
 if(name==='film'){nightBefore=S.night;document.body.classList.add('cinematic');$('filmview').hidden=false;paused=false;speed=1}
 if(name==='assembly'){S.tap=0;S.explode=0;moveTo=1;paused=false}
 if(name==='shift'){choice=[];speed=1;paused=false}
 S.plan=null
 S={...S,page:name,id,active:4,flow:name==='home'&&showFlow,labels:name==='home'&&showTags,route:2,fail:false,scan:false,tour:name==='tour'}
 if(name==='test'){stress='menu';paused=false}
 if(name==='tour'){chapter=0;elapsed=0;ended=false;speed=1;paused=false}
 if(name==='part'){S.mode='cut';S.spread=.66}
 if(name==='walk'){toast('Drag to look. Use W A S D to move, or tap a floor arrow.')}
 draw()
}
function stationPanel(id){
 let [c,h,p,r,n]=specs[id]
 const ids=['stores','prep','m1','m2','m3','m4','printer','agv','finish','qa','dock'];let i=ids.indexOf(id)
 return head('Bay '+String(i+1).padStart(2,'0')+' &nbsp;/&nbsp; '+c,h,p)+block()+list(r)+'<div id="progress"><i id="cycle"></i></div><div class="spread"><small id="ph"></small><span id="sec" class="val"></span></div>'+note(n)+block()+
 (id==='agv'?btn('take','flow','Follow order','action'):choose('lens','Camera',{0:'Camera  /  Station',1:id[0]==='m'?'Camera  /  Front window':'Camera  /  Detail',2:id[0]==='m'?'Camera  /  Arm transfer':'Camera  /  Alternate angle',...(id[0]==='m'?{4:'Camera  /  Spindle macro'}:{})},0))+
 (id[0]==='m'?btn('assembly','home','Explore inside CNC 02','secondary wide'):'')+
 '<div class="row fill">'+btn('bay'+ids[(i+ids.length-1)%ids.length],'back','Previous','secondary')+btn('bay'+ids[(i+1)%ids.length],'chev','Next bay','secondary')+'</div></div>'
}
function partPanel(){
 let d={
 stock:['Saw-cut blank','An aluminum blank weighs about 324 g before machining. Keep the lot identity through each setup.',[['Material','6061-T6'],['Blank size','100 × 60 × 20 mm'],['Prepared cost','$14.00']]],
 cut:['Camera adapter','Four locating holes and two slots let an equipment builder position its camera. The center bore clears the optical assembly.',[['Approved mills','02 and 04'],['Slot width','8.00 ± 0.10 mm¹'],['Reference price','$65 each']]],
 scan:['Inspection pass','The moving plane illustrates comparison with the approved geometry. The actual probe checks selected features at the metrology station.',[['Sample slot width','8.03 mm'],['Deviation','+0.03 mm'],['Illustrative check','In tolerance','positive']]],
 fit:['Installed assembly','A common base supports the machined adapter, fasteners and an optical module. Move the slider to expose the interfaces.',[['In our order','Adapter only'],['Purchased parts','Fasteners, lens'],['Assembly','Illustrative']]]}[S.mode]
 return head('Part F-204 &nbsp;/&nbsp; Rev C',d[0],d[1])+partswitch()+'<div class="row fill">'+['stock','cut','scan','fit'].map((k,i)=>btn('lab'+k,null,['Blank','Cut','Check','Fit'][i],'chip'+(S.mode===k?' chosen':''))).join('')+'</div>'+
 (S.mode==='fit'?slider('spread','Explode assembly',Math.round(S.spread*100),0,100,1,Math.round(S.spread*100)+'%'):'')+
 block()+list(d[2])+note((S.mode==='cut'?'¹ Width of the adjustment slot. ':'')+'Enlarged and stylized for teaching. Dimensions refer to the example order.')+btn('baym2','next','See the machining cell','action')+'</div>'
}
function tourPanel(){
 let [k,h,p,l,v]=tour[chapter]
 if(ended){return head('WO-204 &nbsp; / &nbsp; Dispatched','12 of 12 accepted','The clean lot reached dispatch 64 minutes before pickup. The next order faces an outage. Can the same production record run on another mill?')+block()+list([['Order value','$780'],['Blanks & usage','−$216'],['Packing & freight','−$40'],['Contribution','$524','positive']])+btn('trip','test','Take CNC 02 offline','action')+'<div class="row fill">'+btn('tour','reset','Replay','secondary')+btn('money','money','Economics','secondary')+'</div></div>'}
 return head('WO-204 &nbsp; / &nbsp; '+String(chapter+1).padStart(2,'0')+' of 12',h,p)+
 '<div class="steps">'+tour.map(([k,h],i)=>'<button aria-label="Go to '+h+'" data-a="chapter'+i+'" title="'+h+'" class="'+(i<chapter?'past':'')+'"><b '+(i===chapter?'id="fill"':'')+'></b></button>').join('')+'</div>'+block()+data('Order clock','<span id="clock"></span>','cool')+data(l,v)+note('Illustrative production day · Time compressed.')+'<div class="row fill">'+btn('pause',paused?'play':'pause',paused?'Resume':'Pause','secondary')+btn('next','next',chapter===11?'Complete':'Next','secondary')+'</div></div>'
}
function setChapter(i){
 chapter=Math.max(0,Math.min(tour.length-1,i));elapsed=0;ended=i>=tour.length;paused=ended;beep(ended?1000:550);draw()
}
function testPanel(){
 if(stress==='menu')return head('Operations simulator','Stress test','Run a disruption against the example order, or change the inspection calendar. Each scenario starts from the same approved design.')+
 op('shift','Run a shift','Make four decisions and see your score.')+op('trip','01 &nbsp; Mill outage','Find a backup before the carrier leaves.')+op('quality','02 &nbsp; Failed measurement','Contain a suspect lot and recover it.')+op('queue','03 &nbsp; Weekend backlog','Explore 48 simulated staffing policies.')+note('Illustrative outcomes. No connection to live equipment.')+'</div>'
 if(stress==='queue')return head('03 &nbsp;/&nbsp; Inspection coverage','Weekend backlog','Two mills run continuously. Urgent jobs are 10% of demand. Change the policy and compare elapsed time to inspection release.')+
 slider('load','Machine load', [40,60,75,85].indexOf(exp.load),0,3,1,exp.load+'%')+
 slider('both','Jobs approved on both mills',exp.both,0,100,50,exp.both+'%')+slider('weekend','Inspection each weekend day',[0,2,8].indexOf(exp.weekend),0,2,1,exp.weekend+' h')+
 '<div style="margin-top:13px">'+choose('priority','Dispatch policy',{1:'Urgent jobs first',0:'First come, first served'},exp.priority)+'</div>'+block()+'<div id="policy"></div>'+note('Prior queue study · 12 replications per policy. No breakdowns or transit. Arrival order results require both mills approved.')+btn('test','back','All tests','action')+'</div>'
 if(stress==='trip'||stress==='blocked')return head('01 &nbsp;/&nbsp; Cell outage','CNC 02 is down',stress==='trip'?'The order is ready for setup at 08:40. Service estimates two hours of downtime. The carrier leaves at 15:00. Which cell can take revision C?':'Transfer blocked. Cell 01 has a different fixture. Cell 03 has only revision B. Choose a signed route or wait for repair.')+
 op('pick1','CNC 01','Fixture J-09  /  other family','Free')+op('pick3','CNC 03','Revision B  /  available now','Free')+op('pick4','CNC 04','J-17  /  revision C approved','+35 min')+op('wait','Wait for CNC 02','Resume the original route','+120 min')+note('Baseline dispatch 13:56 · 64 minutes of slack. Choose a route to see the result.')+'</div>'
 if(stress==='quality')return head('02 &nbsp;/&nbsp; Inspection hold','One reading is out','A sampled slot measures 8.14 mm. The permitted interval is 7.90–8.10 mm. The batch is held. Ten other cartons are staged nearby.')+block()+list([['Measurement','8.14 mm','red'],['Upper limit exceeded','0.04 mm'],['Affected lot','WO-204 / C'],['Time to pickup','1 h 14 min']])+op('hold','Hold the linked lot','Inspect all 12 and check shared tooling.')+op('freeze','Hold every carton','Stop all ten unrelated shipments as well.')+note('No release is permitted while the nonconformance is unresolved.')+'</div>'
 if(stress==='hold'||stress==='freeze')return head('02 &nbsp;/&nbsp; Containment',stress==='hold'?'Scope the defect':'Ten extra holds',stress==='hold'?'A repeated check confirms one defective part. Eleven conform. The other cartons have independent tools, programs and material records. Release those after review.':'Review finds no shared process or material across the ten other cartons. Their holds can be lifted after authorization. WO-204 still needs a replacement.')+block()+list([['Conforming pieces','11 / 12'],['Defective piece','Quarantined'],['Spare blank','Available'],['Repeat cut & checks','48 min']])+btn('recut','check','Simulate verified replacement','action')+note('Assume the cause has been corrected and verified, a released setup remains available and the inspector is present.')+'</div>'
 let recut=stress==='recut',ok=stress!=='wait'
 return head((recut?'02':'01')+' &nbsp;/&nbsp; Outcome',recut?'Replacement accepted':ok?'Backup route works':'Pickup missed',recut?'The replacement passes the specified checks. The quality lead signs release. One extra start costs $18 before added labor.':ok?'Cell 04 is preapproved. Recheck setup and shift the order by 35 minutes. The original station stays isolated for service.':'Waiting for repair adds two hours. Even with a clean run the carton misses pickup. Try paying to qualify a backup before the next outage.')+block()+list([['Route',recut?'02 → CMM':ok?'04 → CMM':'02 after repair'],['Ready for handoff',recut?'14:44':ok?'14:31':'15:56'],['Pickup margin',recut?'16 min':ok?'29 min':'−56 min',ok?'positive':'red'],['Before labor & delay fees',recut?'$506':'$524']])+btn('test','reset','Try another test','action')+btn('money','money','Check the plant economics','secondary wide')+'</div>'
}
function chooseMill(k){stress=k==='m4'?'reroute':k==='m2'?'wait':'blocked';beep(stress==='reroute'?930:215);draw()}
function policy(){
 let r=rows.find(q=>q[0]===exp.load&&q[1]===exp.both&&q[2]===exp.priority&&q[3]===exp.weekend)
 let base=rows.find(q=>q[0]===exp.load&&q[1]===exp.both&&q[2]===exp.priority&&q[3]===0)
 $('policy').innerHTML=`<small>Urgent lots released within 24 hours</small><div class="spread"><span class="big cool">${r[4].toFixed(1)}%</span><span class="val positive">+${(r[4]-base[4]).toFixed(1)} pp vs weekdays</span></div>`+data('Urgent lots · 95th percentile',r[5].toFixed(1)+' h')+data('Regular lots · 95th percentile',r[6].toFixed(1)+' h')+data('Urgent within 48 hours',r[7].toFixed(1)+'%')
 $('o-both').textContent=exp.both+'%';$('o-load').textContent=exp.load+'%';$('o-weekend').textContent=exp.weekend+' h';$('both').value=exp.both;$('both').disabled=!exp.priority
}
function moneyNav(tab=''){
 return '<div class="row fill" style="margin-top:14px"><button data-a="money" style="font-size:14px;padding:7px" class="chip '+(tab?'':'chosen')+'">Plant</button>'+ventureTabs(tab)+'</div>'
}
function financePanel(){
 return head('Annual run rate &nbsp;/&nbsp; USD','Factory economics')+moneyNav()+'<div style="margin-top:13px">'+choose('scenario','Operating assumptions',{'Reference':'Reference · 4 cells','Thin demand':'Thin demand','Full book':'Full order book','Return test':'High-return case','Build wins':'Expensive external bid',custom:'Custom assumptions'},selectedCase)+'</div>'+
 '<button id="retainer" class="secondary wide" data-a="contract">Price a standby contract</button>'+slider('n','Installed cells',forecast.n,1,4,1)+slider('orders','Annual lots requested',forecast.orders,500,3600,50)+slider('price','Price per accepted part',forecast.price,40,115,1)+slider('partner','Partner bid per lot',forecast.partner,350,1100,5)+slider('dso','Collection days',forecast.dso,15,135,5)+block()+'<div id="financial"></div>'+btn('basis','record','View assumptions','secondary wide')+'</div>'
}
function finance(){
 let x=model(forecast),z=compare(forecast,x)
 S.active=forecast.n;$('retainer').textContent=forecast.fee?'Standby fee · '+usd(forecast.fee)+' / yr':'Price a standby contract'
 for(let k of ['orders','n','dso','price','partner'])$('o-'+k).textContent=['price','partner'].includes(k)?usd(forecast[k]):num(forecast[k])+(k==='dso'?' d':'')
 let best=Math.max(x.npv,z.npv)<0?'Neither option clears 15%':x.npv>z.npv?'Owned cells lead':'Approved partner leads'
 $('financial').innerHTML=`<div class="spread"><small>Annual EBITDA</small><span class="cap">${x.reason} limit</span></div><div class="big ${x.ebitda>0?'positive':'red'}">${usd(x.ebitda)}</div>`+
 list([['Annual shipments',num(x.ship)+' / '+num(x.max)+' lots'],['Sales',usd(x.rev)],['Installed cost',usd(x.asset)],['Plant NPV · 7 years',usd(x.npv)],['Partner NPV · 7 years',usd(z.npv)]])+note('<b class="warm">'+best+'</b><br>Partner parity at '+usd(z.cut)+' per lot. Both options assume identical service and shipped quantity.')+trend(x)
}

let remembered=false
function draw(){
 const P=S.page,home=P==='home',walk=P==='walk'
 let camera='map',d=0,html=''
 S.active=4;S.id=P==='station'?S.id:'';S.labels=home&&showTags;S.flow=home&&showFlow;S.route=2;S.scan=S.fail=false
 $('home').hidden=!home;$('summary').hidden=!home;panel.hidden=home||walk
 $('rail').hidden=walk
 $('journey').hidden=P!=='order'
 document.body.classList.toggle('in-order',P==='order')
 if(P==='order'){
   panel.hidden=foot.hidden=dock.hidden=$('rail').hidden=$('walkpad').hidden=true
   for(let b of all('#nav button'))b.classList.toggle('active',b.dataset.a==='order')
   order.enter();return
 }
 if(P==='film'){roll(0);return}
 if(P==='assembly'){camera='assembly';html=machine()}
 if(P==='network'){camera='atlas';html=regionPanel()}
 if(P==='shift'){
  let x=simulate(choice,shiftNo);camera=x.focus;html=shiftPanel(x);S.fail=x.fail;S.scan=x.hold;S.id=camera
  S.flow=choice.length===2&&choice[1]===0;S.route=S.flow?4:2
 }
 if(P==='station'){camera=S.id;html=stationPanel(S.id)}
 if(P==='part'){camera='lab';html=partPanel()}
 if(P==='tour'){
  const [k,h,p,l,v,from,to,len,detail,form]=tour[chapter];S.id=k;camera=k;d=detail
  if(k==='lab'){S.mode=form;S.spread=form==='fit'?.66:0}
  if(chapter===5)time=0
  if(chapter===6){time=8.4;d=4}
  S.flow=chapter>=2;html=tourPanel()
 }
 if(P==='test'){
  S.fail=['trip','blocked','reroute'].includes(stress);S.scan=['quality','hold','freeze'].includes(stress)
  camera=['trip','blocked'].includes(stress)?'row':stress==='reroute'?'m4':stress==='wait'?'dock':stress==='queue'||S.scan||stress==='recut'?'qa':'map'
  S.flow=S.fail||stress==='wait'||S.scan;S.route=stress==='reroute'?4:stress==='blocked'||stress==='trip'?0:2
  S.id=camera;S.labels=camera==='row'&&innerWidth>760;html=testPanel()
 }
 if(P==='money'){html=financePanel();camera='map'}
 if(P==='plan'){html=planning();camera='map'}
 if(walk)camera='walk'
 panel.innerHTML=html;panel.scrollTop=0
 if(P==='test'&&stress==='queue')policy()
 if(P==='money')finance()
 if(P==='plan')rebuild()
 if(P==='network')regional()
 if(P==='assembly')describePart()
 if(P==='test'&&stress==='queue')S.active=2
 defaultCam=camera
 setView(camera,d,home&&!remembered?0:1.22);remembered=true
 for(let b of document.querySelectorAll('#nav button'))b.classList.toggle('active',b.dataset.a===(['tour','station','walk'].includes(P)?'home':P==='shift'?'test':P==='assembly'?'part':P))
 controls()
 if(walk)$('walkpad').hidden=false;else $('walkpad').hidden=true
}
function advance(dt){
 if(!oo.hidden&&!$('renderInfo'))return
 if(!oo.hidden&&$('renderInfo')&&performance.now()>playAt){meter();playAt=performance.now()+480}
 if(S.page==='order'){order.tick(dt);return}
 if(S.page==='film'){direction(dt);return}
 if(S.page==='assembly'){S.explode+=(moveTo-S.explode)*(1-Math.exp(-dt*3.85))}
 if(S.page==='plan'&&plan.run&&!paused&&oo.hidden){
  plan.minute=Math.min(scheduleData.end,plan.minute+dt*speed*15)
  if(plan.minute>=scheduleData.end)plan.run=false
  renderDay(!plan.run)
 }
 if(!paused&&S.tour&&!ended){
  elapsed+=dt*speed;let [,h,p,l,v,a,b,len]=tour[chapter],u=Math.min(1,elapsed/len)
  $('fill').style.width=u*100+'%';let min=Math.round(480+a+(b-a)*u)
  $('clock').textContent=String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')
  if(chapter===0)S.spread=.35+.35*Math.cos(2*Math.PI*u)
  if(u>=1)setChapter(chapter+1)
 }
 if(S.page==='station'&&$('cycle')){
 let id=S.id,ism=id[0]==='m',dur=({prep:7.8,qa:17.4,finish:18,dock:3.15,printer:68,agv:52.63,stores:0})[id]??22
 let t=ism?S.cellPhase||0:dur?(time+(id==='printer'?31:0))%dur:0,u=dur?t/dur:1
 $('cycle').style.width=(u*100).toFixed(1)+'%'
 $('ph').textContent=ism?(t<1?'Grip blank':t<4.75?'Load vise':t<7.5?'Clear enclosure':t<14.7?'Machine part':t<17.5?'Retrieve part':t<20.65?'Unload':'Index tray'):id==='stores'?'Material record':id==='printer'?(t<60?'Print insert':'Transfer bed'):'Illustrative cycle'
 $('sec').textContent=dur?t.toFixed(1)+' / '+dur.toFixed(1)+'s':'Verified'
 }

}
function modal(basis=false){
 let a=forecast,x=model(a),z=compare(a,x)
 let content=basis?`<h2>What drives the result?</h2><p>For each lot, sell 12 accepted pieces. Divide 12 by ${a.yield}% yield to allow for scrap. Charge $18 per start and $40 per lot before payroll.</p>`+list([
 ['Machine time',a.setup+' min + 18 / start'],['Direct labor',(a.setup+30)+' min + '+a.touch+' / start'],['Contribution per lot',usd(x.cm)],['Effective hours per cell','2,880 / year'],['Fixed costs per year','$1.12M'],['Break-even lots',num(x.be)],['Plant price at 15% NPV',usd(hurdle(a))+' / part'],['Funding trough',usd(x.peak)+' · M'+x.trough]])+
 `<p>One to four cells in the same staffed shell. $230k per cell plus $580k shared and $150k to open. Four direct staff have 6,000 usable hours. Each machine has 4,000 scheduled hours × 90% availability × 80% planned load. Layout animation includes optional equipment outside the budget.</p><p>Volume ramps over ${a.ramp} months. Renewal costs 4% of assets annually. Net working capital uses ${a.dso} collection days, 35 inventory days and 30 payable days. The partner has $540k annual overhead, $50k startup and no inventory. Discount 84 monthly cash flows at 15% annually, before tax and debt. No terminal value or working-capital recovery.</p>`:
 `<h2>Explore FORGE</h2><p>Order follows one simulated customer job through planning, release, production and inspection. Press Play on the original design to see an outage, a planned spare and a rejected piece. Click the STEP file to test a revision hold. Factory opens free exploration.</p><p>Follow an order for a guided run, or select machinery to inspect its motion and cost. The factory is a proposed Lehigh Valley plant. No live telemetry is connected.</p>`+
 list([['Cinematic tour','F from home'],['Image and motion','G'],['Machine teardown','Engineering → Inside CNC'],['Orbit','Drag'],['Pan','Right drag / two fingers'],['Zoom','Scroll / pinch'],['Pause motion','Space'],['Step through the tour','←  →'],['Walk the aisle','W A S D + drag'],['Factory overview','Esc'],['Toggle labels','L'],['Show or hide controls','H']])+
 `<p>Use Capacity to book repeat orders and trace each lot. Choose Stress test to try a qualified transfer, a failed reading or an inspection schedule. In Economics, change cell count to resize the production line.</p><p>Machines repeat compressed illustrative cycles. The 08:00 order clock tracks one hypothetical batch with separate timing for each chapter. Stock and part proportions are enlarged. The polymer printer and autonomous carts illustrate expansion options.</p>`+note('Concept simulation · FORGE study, December 2026. Schematic geometry and hypothetical costs. No vendor bids, validated production performance or engineering approvals are implied.')
 oo.innerHTML=`<div role="dialog" aria-label="${basis?'Model details':'Explorer guide'}" class="dialog"><div class="spread"><span class="cap">FORGE &nbsp;/&nbsp; ${basis?'Cost model':'Guide'}</span>${btn('close','exit','Close')}</div>${content}</div>`
 oo.hidden=false;oo.querySelector('button').focus()
}
function pause(){if(ended&&S.tour)return page('tour');paused=!paused;controls();if(S.tour)panel.innerHTML=tourPanel();transportSync()}
function transportSync(){if(!S.tour||ended)return
 let [,h,p,l,v,a,b,len]=tour[chapter],min=Math.round(480+a+(b-a)*elapsed/len);$('clock').textContent=String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');$('fill').style.width=100*elapsed/len+'%'}
function act(a){
 if(!a)return
 if(a==='prior'||a==='forth')return roll(S.reel+(a==='prior'?-1:1))
 if(S.page==='film'&&a==='pause'){paused=!paused;let b=$('filmview').querySelector('[data-a=pause]');b.innerHTML=icon(paused?'play':'pause');b.title=paused?'Continue film':'Pause film';b.setAttribute('aria-label',b.title);return}
 if(a!=='sound')beep(420,.075)
 if(['order','test','home','part','tour','money','walk','plan','film','network','shift','assembly'].includes(a)){page(a);return}
 if(a==='graphics'){graphics();return}
 if(a==='restoreVis'){S.aperture=-1;S.exposure=104;world.profile('auto');return graphics()}
 if(a.startsWith('render')){world.profile(a.slice(6));meter();return}
 if(a==='capture'){oo.hidden=true;toast('Rendering a clean 6K still…');setTimeout(()=>{try{world.photo(S);toast('6K still rendered.')}catch{toast('This browser could not export the image.')}},60);return}
 if(a.startsWith('venture-')){
   let tab=a.slice(8)
   panel.innerHTML=head('Economics &nbsp;/&nbsp; USD',tab==='ai'?'AI payback':'Shared reserve')+moneyNav(tab)+venturePanel(tab)+'</div>'
   panel.scrollTop=0;bindVenture(tab,panel);return
 }
 if(a==='contract')return contract()
 if(a==='debrief')return debrief()
 if(a==='night'){S.night=!S.night;document.querySelector('[data-a=night]').innerHTML=icon(S.night?'sun':'moon');return}
 if(a==='implode'||a==='separate'){moveTo=a==='implode'?0:1;$('explode').value=moveTo*100;$('o-explode').textContent=moveTo*100+'%';return}
 if(a.startsWith('pin')){S.tap=+a.slice(3);describePart();return}
 if(a==='ledger')return shiftLog()
 if(a==='other'){shiftNo=(shiftNo+1)%scenarios.length;return page('shift')}
 if(a==='undo'){choice.pop();return draw()}
 if(a.startsWith('opt')){choice.push(+a.slice(3));return draw()}
 if(a.startsWith('site')||['atlas','approve','outage','best','customer','closeup'].includes(a))return regionalAction(a)
 if(a==='rules')return rules()
 if(a.startsWith('wavePreset'))return wavePreset(+a.slice(10))
 if(a==='waveLanes'){plan.inspectors=plan.inspectors===1?2:1;return rebuild()}
 if(a==='playday'){
  if(plan.minute>=scheduleData.end)plan.minute=0
  plan.run=!plan.run
  if(paused&&plan.run){paused=false;controls()}
  return renderDay(true)
 }
 if(a.startsWith('lot')){plan.selected=+a.slice(3);return renderDay(true)}
 if(a.startsWith('bay'))return page('station',a.slice(3))
 if(a.startsWith('chapter')){setChapter(+a.slice(7));return}
 if(a.startsWith('pick'))return chooseMill('m'+a[4])
 if(a.startsWith('lab')){S.mode=a.slice(3);panel.innerHTML=partPanel();return}
 if(['trip','quality','queue','hold','freeze','wait','recut'].includes(a)){
 if(S.page!=='test'){S.plan=null;S.tour=false;S.page='test';paused=false;speed=1;S.active=4}
 stress=a;draw();if(stress==='trip'||stress==='quality')beep(170,.24);return}
 switch(a){
 case 'reset':setView(defaultCam,S.tour?(chapter===6?4:tour[chapter][8]):0);if($('lens'))$('lens').value='0';if($('rigcam'))$('rigcam').value='0';break
 case 'top':if(topView)act('reset');else setView(S.page==='part'||S.tour&&chapter<2?'lab':S.page==='assembly'?'assembly':S.page==='network'?'atlas':'top',3);break
 case 'sound':audio();break
 case 'take':page('tour');break
 case 'help':case 'basis':modal(a==='basis');break
 case 'close':oo.hidden=true;break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Full screen is unavailable in this preview. Open the file directly.'));else toast('Use the browser’s full-screen controls.');break
 case 'zoom':case 'out':world.zoom(a==='zoom'?.78:1.28);break
 case 'tags':S.labels=showTags=!showTags;controls();break
 case 'flow':S.flow=showFlow=!showFlow;controls();if(showFlow)toast('WO-204  /  Stock → saw → CNC 02 → finish → inspection → dispatch');break
 case 'pause':pause();break
 case 'speed':speed=speed===1?2:speed===2?4:speed===4?.5:1;controls();break
 case 'last':setChapter(ended?11:chapter-1);break
 case 'next':setChapter(ended?0:chapter+1);break
 }
}
document.addEventListener('click',e=>{let el=e.target.closest('[data-a]');if(el)act(el.dataset.a);else if(e.target===oo)oo.hidden=true})
document.addEventListener('input',e=>{
 let k=e.target.id,n=+e.target.value
 if(k==='aperture'||k==='exposure'){S[k]=n;$('o-'+k).textContent=n<0?'Auto':n+'%'}
 if(k==='explode'){moveTo=n/100;$('o-explode').textContent=n+'%'}
 if(k==='rigcam')setView('assembly',n)
 if(k==='active'||k==='promise'){config[k]=n;regional();if(where!=='atlas')setView('atlas')}
 if(['lots','cells','inspector','daySaved'].includes(k)){plan[k==='daySaved'?'saved':k]=n;rebuild()}
 if(k==='minute'){plan.run=false;plan.minute=n;renderDay(true)}
 if(k==='spread'){S.spread=n/100;$('o-spread').textContent=n+'%'}
 if(k==='lens')setView(S.id,n)
 if(['both','weekend','priority','load'].includes(k)){exp[k]=k==='load'?[40,60,75,85][n]:k==='weekend'?[0,2,8][n]:n;if(!exp.priority)exp.both=100;policy()}
 if(k==='scenario'){selectedCase=e.target.value;if(selectedCase!=='custom')forecast={...defaults,...cases[selectedCase]};panel.innerHTML=financePanel();finance()}
 if(['n','orders','price','partner','dso'].includes(k)){forecast[k]=n;selectedCase='custom';$('scenario').value='custom';finance()}
})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){document.body.classList.remove('clean');if(!oo.hidden)oo.hidden=true;else page('home');return}
 if(e.target.matches?.('input,select')||!oo.hidden)return
 if(S.page==='film'){
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)act('pause')}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight')act(e.code==='ArrowLeft'?'prior':'forth')
  return
 }
 if(S.page==='order'&&['Space','ArrowLeft','ArrowRight'].includes(e.code)){order.keyboard(e);return}
 if(e.code==='KeyG')graphics()
 if(e.code==='KeyF'&&S.page==='home')page('film')
 if(e.code==='KeyH'&& !S.flat){document.body.classList.toggle('clean');if(document.body.classList.contains('clean'))toast('Press H or double-click to restore controls')}
 if(e.code==='Space'&&!e.repeat){e.preventDefault();if(S.page==='plan')act('playday');else pause()}
 if(e.code==='KeyL'&&S.page==='home')act('tags')
 if(S.tour&&['ArrowLeft','ArrowRight'].includes(e.code))act(e.code==='ArrowLeft'?'last':'next')
})
$('view').addEventListener('dblclick',()=>document.body.classList.remove('clean'))
$('walkpad').innerHTML=[['KeyW','↑'],['KeyA','←'],['KeyS','↓'],['KeyD','→']].map(([c,k])=>'<button class="secondary" data-key="'+c+'">'+k+'</button>').join('')
for(let b of $('walkpad').children){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);window.dispatchEvent(new KeyboardEvent('keydown',{code:b.dataset.key}))}
 b.onpointercancel=b.onpointerup=()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:b.dataset.key}))
}
requestAnimationFrame(()=>requestAnimationFrame(start))

// A finite-capacity day plan. The schedule is separate from the annual contribution model.
import {schedule, palette, stamp, locationAt} from './capacity.js'
let plan={lots:4,cells:2,inspector:270,inspectors:1,saved:0,minute:340,selected:3,run:false},scheduleData
const waveTrials=[
 ['Base',2,1,0],['4 mills',4,1,0],['2 QA lanes',4,2,0],['Pre-stage',4,1,26]
]
function wavePreset(index){
 const [,cells,inspectors,saved]=waveTrials[index]
 Object.assign(plan,{lots:4,cells,inspectors,saved,inspector:270,minute:340,selected:3,run:false})
 for(let id of ['lots','cells','inspector','daySaved'])$(id).value=id==='daySaved'?saved:plan[id]
 rebuild()
}
function planning(){
 return head('Capacity trial &nbsp; / &nbsp; Rev C','Make the 15:00 pickup')+`
 <style>
 .waveTrials{display:grid;grid-template-columns:1fr 1.15fr 1.52fr 1.46fr;gap:4px;margin:12px 0 10px}
 .waveTrials button{padding:8px 0;font-size:clamp(11.5px,1vw,13px);min-width:0}
 #capacity .slot{height:32px}
 #capacity .slot span{font-size:12px}
 #capacity .slot b{font-size:13px}
 #capacity .daykey,#capacity .daykey b{font-size:12px}
 #capacity .waveStatus{display:flex;align-items:center;gap:14px;line-height:1.25}
 #capacity .waveStatus .big{flex-shrink:0}
 #capacity .waveStatus small{text-align:right;font-size:13px;color:var(--ink)}
 #capacity .waveInsight{font-size:14px;line-height:1.42;margin:5px 0 10px}
 #capacity .gantt em.waveWait{border-radius:0;background:repeating-linear-gradient(120deg,var(--lot),var(--lot) 1px,transparent 1px,transparent 3px);opacity:.65}
 #capacity .slot .waveCell{background:#fff2;border-radius:3px;color:var(--lot);font-size:11px;padding:1px 3px}
 #waveLanes{margin-top:12px;width:100%;padding:9px 10px;justify-content:space-between;font-size:14px}
 #waveLanes b{font:13px var(--mono);color:var(--cyan)}
 #waveExtra{margin:13px 0 0;font-size:13px;color:var(--muted)}
 #waveExtra summary{cursor:pointer}
 #daymessage .data,#daymessage .data b{font-size:13px}
 #daymessage .note{font-size:13px;margin-top:9px}
 .token[data-lane]::after{content:attr(data-lane);position:absolute;bottom:calc(100% + 4px);background:#0d2036ed;color:var(--lot);padding:2px 4px;font:11px/1.3 var(--mono);border-radius:4px;left:50%;transform:translateX(-50%)}
 </style>
 <div class="waveTrials" role="group" aria-label="Compare schedules for four orders">${waveTrials.map(([label,cells,inspectors,saved],i)=>`<button type="button" class="secondary" data-a="wavePreset${i}" title="${cells} mills, ${inspectors} QA position(s), ${saved} min saved per setup">${label}</button>`).join('')}</div>
 <div id="capacity"></div>
 <div class="spread day"><button class="secondary" data-a="playday" id="runDay"></button><span id="hour" class="val cool"></span></div><input type="range" id="minute" aria-label="Plan time" min="0" max="1440" step="1"><div id="daymessage"></div>
 ${block()}${slider('cells','Prequalified mills',plan.cells,1,4,1)}
 <button type="button" id="waveLanes" class="secondary" data-a="waveLanes" aria-label="Use a second independent inspection station">Parallel inspection <b></b></button>
 ${slider('daySaved','Setup saved by staging',plan.saved,0,30,1,plan.saved+' min')}
 <details id="waveExtra"><summary id="waveOptions">Orders and hours</summary>${slider('lots','Orders of 12 parts',plan.lots,1,4,1)}${slider('inspector','Inspection opens',plan.inspector,270,420,15,stamp(plan.inspector))}</details>
 ${btn('rules','list','Scheduling rules','secondary wide')}</div>`
}
function waveInsight(j){
 const last=o=>schedule({...plan,...o}).jobs.at(-1).ready
 const saved=last({inspectors:1})-j.ready,delay=j.ready-420
 const gain=j.ready-last({inspectors:2})
 if(plan.inspectors===2&&saved>0&&delay<=0)return 'The second station saves '+saved+' min on lot '+j.code+'. '+(delay===0?'There is no pickup buffer.':'Pickup margin is '+(-delay)+' min.')
 if(delay>0&&plan.cells<plan.lots&&j.cut>j.prepared)return 'Lot '+j.code+' waits '+(j.cut-j.prepared)+' min for a mill. Try qualifying all '+plan.lots+' mills in advance.'
 if(delay>0&&plan.inspectors===1&&gain>0&&j.ready-gain<=420)return 'Lot '+j.code+' misses by '+delay+' min. A second inspection station would save '+gain+' min.'
 if(delay>0&&plan.inspector>j.arrival-(plan.lots-1)*15&&last({inspector:270})<j.ready)return 'Inspection opens at '+stamp(plan.inspector)+'. An earlier opening would move the last lot to '+stamp(last({inspector:270}))+'.'
 if(delay>0)return 'The last lot misses by '+delay+' min. Compare earlier setup, parallel inspection or a later pickup.'
 if(delay===0)return 'All lots meet pickup exactly. Even a one-minute delay would break the promise.'
 return 'The last lot clears pickup by '+(-delay)+' min. Each lot needs a full 30-minute inspection.'
}
function rebuild(){
 scheduleData=schedule(plan)
 let {jobs,end,good}=scheduleData
 plan.selected=Math.min(plan.selected,plan.lots-1);plan.minute=Math.min(end,plan.minute)
 S.plan={jobs,points:[],selected:plan.selected};S.flow=true;S.route=jobs[plan.selected].mill
 $('o-lots').textContent=plan.lots;$('o-cells').textContent=plan.cells;$('o-inspector').textContent=stamp(plan.inspector)
 $('o-daySaved').textContent=plan.saved+' min'
 $('daySaved').setAttribute('aria-valuetext',plan.saved+' minutes per setup')
 $('inspector').setAttribute('aria-valuetext',stamp(plan.inspector))
 $('waveOptions').textContent=plan.lots+' × 12 parts · QA opens '+stamp(plan.inspector)
 $('waveLanes').setAttribute('aria-pressed',String(plan.inspectors===2))
 $('waveLanes').querySelector('b').textContent=plan.inspectors===2?'On · 2 lanes':'Off · 1 lane'
 $('waveLanes').classList.toggle('chosen',plan.inspectors===2)
 for(let [i,b] of [...all('.waveTrials button')].entries()){
  const [,cells,inspectors,saved]=waveTrials[i]
  const match=cells===plan.cells&&inspectors===plan.inspectors&&saved===plan.saved&&plan.lots===4&&plan.inspector===270
  b.classList.toggle('chosen',match);b.setAttribute('aria-pressed',String(match))
 }
 $('minute').max=end
 const last=jobs.at(-1)
 $('capacity').innerHTML=`<div role="status"><div class="spread waveStatus"><span class="big ${good===jobs.length?'positive':'warm'}">${good} / ${jobs.length}</span><small>Ready by 15:00<br>Last lot at ${stamp(last.ready)}</small></div>
 <p class="waveInsight">${waveInsight(last)}</p></div>
 <div class="daykey"><span>Lot</span><b>Mill</b><b>QA</b><span>Ready</span></div>`+
 jobs.map(j=>`<button class="slot" data-a="lot${j.i}" aria-label="Trace lot ${j.code}, CNC 0${j.mill}, QA ${j.qa}, ready ${stamp(j.ready)}" style="--lot:${palette[j.i]}"><b>${j.code}</b><div class="gantt"><em style="left:${100*j.cut/end}%;width:${100*(j.out-j.cut)/end}%"></em><em class="waveWait" style="left:${100*j.arrival/end}%;width:${100*(j.check-j.arrival)/end}%"></em><em style="left:${100*j.check/end}%;width:${3000/end}%;opacity:1"></em><i style="left:${42000/end}%"></i><strong class="cursor"></strong></div><span class="${j.ready<=420?'positive':'red'}">${stamp(j.ready)}</span></button>`).join('')+
 '<div class="daykey"><span>08:00</span><span class="warm">│ Pickup</span><span>'+stamp(end)+'</span></div>'
 renderDay(true)
}
function renderDay(reset=false){
 const p=S.plan,j=scheduleData.jobs[plan.selected],m=Math.floor(plan.minute)
 if(!reset&&p.t===m)return
 p.t=m;p.points=p.jobs.map(a=>locationAt(a,m));p.selected=plan.selected;S.route=j.mill
 $('hour').textContent=stamp(m)+' local';$('minute').value=m
 $('minute').setAttribute('aria-valuetext',stamp(m))
 if(reset)$('runDay').innerHTML=icon(plan.run?'pause':'play')+(plan.run?'Stop clock':m===scheduleData.end?'Replay day':'Run day')
 const bit=p.points[plan.selected]
 for(let el of all('#capacity .slot')){
  const picked=el.dataset.a==='lot'+plan.selected
  el.classList.toggle('chosen',picked);el.setAttribute('aria-pressed',String(picked))
 }
 for(let el of all('#capacity .cursor'))el.style.left=100*m/scheduleData.end+'%'
 p.points.forEach((point,i)=>{
  const token=document.querySelector('.token[data-a="lot'+i+'"]')
  if(!token)return
  const label=point.station?'Inspect · '+point.station:point.label
  const title='Lot '+p.jobs[i].code+' · '+label
  if(token.title!==title){token.title=title;token.setAttribute('aria-label',title)}
  if(point.station&&plan.inspectors>1){
   if(token.dataset.lane!=='Q'+point.station)token.dataset.lane='Q'+point.station
  }else if(token.hasAttribute('data-lane'))delete token.dataset.lane
 })
 const stage=bit.key==='dock'&&bit.label==='Staged'?'Pack queue':bit.label
 const gap=420-j.ready
 $('daymessage').innerHTML=data('Lot '+j.code+' · CNC 0'+j.mill+' · QA '+j.qa,stage,'cool')+
 data('Mill wait · QA wait',(j.cut-j.prepared)+' min · '+(j.check-j.arrival)+' min')+
 note('Inspection '+stamp(j.check)+'–'+stamp(j.check+30)+' · '+(gap===0?'No spare time':Math.abs(gap)+' min '+(gap>0?'early':'late')))
}
function rules(){
 oo.innerHTML='<div role="dialog" aria-label="Scheduling rules" class="dialog"><div class="spread"><span class="cap">Day plan &nbsp;/&nbsp; Assumptions</span>'+btn('close','exit','Close')+'</div><h2>Reserve the whole route</h2><p>All orders arrive at 08:00. Each intact lot goes to the earliest free qualified mill. The first two routes use CNC 02 and 04. Adding 01 and 03 assumes prior approval. Pre-staging shifts preparation ahead of release and shortens occupied setup time.</p>'+
 list([['Order and stock release','25 min shared'],['Saw per batch','15 min'],['Setup + 12 starts',(45-plan.saved)+' + 216 min'],['Move + finish','5 + 10 min'],['QA positions',plan.inspectors+' from '+stamp(plan.inspector)],['Inspection per batch','30 min'],['Packing per batch','10 min'],['Latest ready time','15:00']])+
 '<p>Parallel inspection requires independent staff, equipment and release authority. The model schedules two positions in one lab. Both use a shared saw, finishing station and packing station. A second inspector alone cannot duplicate the instrument.</p><p>Choose a lot to trace it in the factory. The long bar shows mill occupancy, hatching shows the QA queue and the bright bar marks inspection. The white line follows the clock. Gold marks pickup.</p><p>Assume clean starts and continuous staffing. No rework, breakdowns or overtime charges are modeled. A ready lot still needs transport. The animated machinery illustrates repeated cycles.</p></div>'
 oo.hidden=false;oo.querySelector('button').focus()
}

import {simulate,scenarios} from './shift.js'
import {systems,film,sites,destination} from './design.js'
import {soundscape} from './sound.js'
let config={site:0,active:2,approved:false,outage:false,promise:540},shiftNo=0,choice=[],moveTo=1
let frame=0,nightBefore=false
let track
function partswitch(){
 return '<div class="row fill labNav">'+btn('part','part','Part lab','chip'+(S.page==='part'?' chosen':''))+btn('assembly','home','Inside CNC','chip'+(S.page==='assembly'?' chosen':''))+'</div>'
}
function machine(){
 return head('Engineering &nbsp; / &nbsp; Cell 02','Inside the machine')+partswitch()+
 slider('explode','Separate assemblies',Math.round(moveTo*100),0,100,1,Math.round(moveTo*100)+'%')+
 '<div class="row fill">'+btn('implode','part','Assemble','secondary')+btn('separate','home','Explode','secondary')+'</div>'+
 '<div id="systems">'+systems.map((q,i)=>btn('pin'+i,null,(i+1)+' · '+q[0],'chip')).join('')+'</div>'+
 block()+'<div id="about"></div>'+choose('rigcam','Machine view',{0:'Complete assembly',1:'Work envelope',2:'Robot side'},0)+note('Illustrative separation. Motion is shown for explanation only.')+btn('baym2','next','Find on the floor','secondary wide')+'</div>'
}
function describePart(){
 const [name,desc,action]=systems[S.tap]
 $('about').innerHTML='<h3>'+name+'</h3><p>'+desc+'</p>'+note(action)
 for(let [i,el] of [...all('#systems button')].entries())el.classList.toggle('chosen',i===S.tap)
}
function regionPanel(){
 return head('Regional capacity &nbsp; / &nbsp; Trial','Choose a factory','A 12-piece repeat order arrives at 08:00. Compare direct courier routes.')+
 slider('active','Factories online',config.active,1,3,1)+slider('promise','Deliver by',config.promise,420,660,15,stamp(config.promise))+
 '<div class="row fill"><button id="fault01" class="chip" data-a="outage"></button><button id="sign03" class="chip" data-a="approve"></button></div>'+block()+'<div id="sites"></div>'+btn('best','flow','Route automatically','action')+'<div id="arbitrage"></div>'+'<div class="row fill">'+btn('closeup','zoom','View site','secondary')+btn('atlas','home','Region','secondary')+'</div>'+note('Illustrative geography. All sites use the same 356-minute process. Queues, transfers and courier terms are scenario assumptions.')+'</div>'
}
function regional(update=false){
 const {records,best}=destination(config)
 if(update&&best)config.site=best.i
 if(config.site>=config.active)config.site=0
 let selected=records[config.site]
 S.network={...config,blocked:!selected.valid}
 $('o-active').textContent=config.active;$('o-promise').textContent=stamp(config.promise)
 $('fault01').textContent=config.outage?'Restore 01':'Stop 01';$('sign03').textContent=config.approved?'Revoke 03':'Approve 03'
 $('fault01').classList.toggle('red',config.outage);$('sign03').disabled=config.active<3
 $('sites').innerHTML=records.map(r=>op('site'+r.i,r.name,!r.active?'Offline':r.down?'Site outage':!r.permitted?'Revision C pending':'Wait '+r.wait+' min · Drive '+r.travel+' min',!r.valid?'—':stamp(r.arrive),r.i===config.site?'chosen':'')).join('')
 $('arbitrage').innerHTML=(selected.valid?list([['Transfer setup',selected.setup+' min'],['Ready at site',stamp(selected.ready)],['Delivery margin',selected.margin+' min',selected.margin<0?'red':'positive'],['Incremental route cost',usd(selected.extra)]]) : note('Site excluded. The order cannot be released on this route.'))+
 note(!best?'No valid route. Revise the commitment.':best.margin<0?'All valid routes miss the deadline. Earliest arrival is '+stamp(best.arrive)+'.':'Lowest extra cost on time at '+best.name+' · '+stamp(best.arrive)+'.')
}
function regionalAction(a){
 if(a==='closeup'||a==='atlas'||a==='customer'){setView(a==='closeup'?'atlas'+config.site:a==='customer'?'atlas3':'atlas');return}
 if(a==='outage')config.outage=!config.outage
 if(a==='approve')config.approved=!config.approved
 if(a.startsWith('site')){
 let i=+a.slice(4)
 if(i>=config.active){toast('Bring more sites online with the factory slider.');return}
 config.site=i
 }
 regional(a==='best');if(where!=='atlas')setView('atlas')
}
function shiftPanel(x){
 const s=x.steps[x.steps.length-1]
 const previous=choice.length>0?x.steps[choice.length-1].result:''
 let controls=choice.length?btn('undo','back','Undo','secondary'):btn('other','next','Other shift','secondary')
 return head('Run a shift &nbsp; / &nbsp; '+stamp(x.now)+' &nbsp; / &nbsp; '+(x.complete?'Final':(choice.length+1)+' of 4'),x.complete?'Shift complete':s.title,x.complete?x.title:s.text)+
 (choice.length===0?note(x.brief):'')+
 (previous?'<div class="outcome">'+previous+'</div>':'')+
 (x.complete?'<div class="rating">'+x.score+'<small>/ 100 points</small></div>':s.options.map((v,i)=>op('opt'+i,v.label,v.detail)).join(''))+
 block()+list([[x.complete?'On time':'Projected on time',x.onTime+' / '+x.promised],[x.complete?'Contribution':'Forecast contribution',usd(x.profit)]])+
 (x.complete?btn('debrief','plan','Compare all 81 plans','action')+btn('other','next','Play the other shift','secondary wide'):'')+
 '<div class="row fill">'+controls+btn('ledger','record','Log','secondary')+btn('shift','reset','Restart','secondary')+'</div>'+note('Forecasts include direct costs and fees. Late lots incur a $120 credit. Quality release is mandatory.')+'</div>'
}
function shiftLog(){
 let x=simulate(choice,shiftNo)
 oo.innerHTML='<div role="dialog" aria-label="Shift log" class="dialog"><div class="spread"><span class="cap">Shift log</span>'+btn('close','exit','Close')+'</div><h2>'+x.title+'</h2><p>'+x.brief+'</p>'+x.events.map(e=>'<div class="outcome"><span class="val cool">'+stamp(e.at)+'</span>&nbsp; '+e.text+'</div>').join('')+note('70 points for on-time performance, 30 for contribution relative to the best outcome in this scenario. These are teaching assumptions.')+'</div>'
 oo.hidden=false;oo.querySelector('button').focus()
}
function roll(i){
 if(i>=film.length){page('home');return}
 S.reel=Math.max(0,i);S.u=0;frame=0;S.explode=0;S.spread=.98;let [key,len,h,p]=film[S.reel]
 S.id=key;S.mode='fit';S.network={active:3,site:i===0?0:2,blocked:false};S.night=i>=11
 S.flow=i===12;S.route=2
 if(i===6)time=0
 if(i===7)time=8.13
 world.shot(key,false,i===7?4:0,0)
 $('filmview').innerHTML='<div class="cinemaBar"><strong>FORGE</strong> &nbsp; / &nbsp; '+String(S.reel+1).padStart(2,'0')+' &nbsp; OF &nbsp; '+film.length+'<div class="row">'+btn('sound',sound?'sound':'silent','Film sound')+btn('full','full','Expand film')+btn('home','exit','Exit film')+'</div></div>'+
 '<div class="crawl"><h2>'+h+'</h2><p>'+p+'</p><div class="row">'+btn('prior','back','Previous shot')+btn('pause',paused?'play':'pause',paused?'Continue film':'Pause film')+btn('forth','chev','Next shot')+'</div><div class="timing"><b id="playhead"></b></div></div>'
 $('view').animate?.([{opacity:.1},{opacity:1}],{duration:550,easing:'ease-out'})
}
function direction(dt){
 if(paused)return
 frame+=dt
 S.u=Math.min(1,frame/film[S.reel][1]);let u=S.u
 S.spread=.49+.49*Math.cos(PI2*u)
 S.explode=Math.min(1,Math.sin(u*Math.PI)*1.4)
 $('playhead').style.width=100*(S.reel+u)/film.length+'%'
 if(u>=1)roll(S.reel+1)
}
const PI2=2*Math.PI

function debrief(){
 const allRuns=Array.from({length:81},(_,i)=>{
   const path=[27,9,3,1].map(n=>Math.floor(i/n)%3)
   return {...simulate(path,shiftNo),path}
 })
 allRuns.sort((a,b)=>b.score-a.score||b.profit-a.profit)
 const played=simulate(choice,shiftNo),best=allRuns[0]
 const i=choice.findIndex((k,i)=>best.path[i]!==k)
 const q=allRuns.find(x=>x.path.every((n,j)=>j>=i+1||choice[j]===n))
 const title=i<0?'Best shift reached':'Replay the turning point'
 const rows=best.steps.map((s,j)=>'<tr><td>'+stamp(s.at)+'</td><td>'+played.steps[j].options[choice[j]].label+'</td><td class="'+(choice[j]!==best.path[j]?'cool':'')+'">'+s.options[best.path[j]].label+'</td></tr>').join('')
 const per=allRuns.filter(a=>a.onTime===a.promised).length
 const notes=i>=0?'<p>At '+stamp(best.steps[i].at)+', the strongest complete plan chooses “'+best.steps[i].options[best.path[i]].label+'”. Keeping your decision here, the best possible finish was '+q.score+' points and '+usd(q.profit)+'. Later decisions also matter.</p>':'<p>You matched the best score and contribution available under these assumptions. Try the other shift. Its inspection delay and rush premium change the winning choices.</p>'
 oo.innerHTML='<div role="dialog" aria-label="Shift debrief" class="dialog"><div class="spread"><span class="cap">81 plans compared</span>'+btn('close','exit','Close')+'</div><h2>'+title+'</h2>'+notes+'<table class="review"><tr><th>Time</th><th>Your plan</th><th>Best plan</th></tr>'+rows+'</table>'+list([['Your contribution',usd(played.profit)],['Best plan at full service',usd(best.profit)],['Plans on time',per+' of 81']])+note('Ranked by service score, then contribution. Each plan includes all four decisions. The comparison assumes advance knowledge of the day’s events.')+btn('rewind','back',i<0?'Replay shift':'Go back to '+stamp(best.steps[i].at),'action wide')+'</div>'
 oo.hidden=false;oo.querySelector('button').focus()
 const undo=$('overlay').querySelector('[data-a=rewind]')
 undo.onclick=()=>{choice=choice.slice(0,Math.max(0,i));oo.hidden=true;draw()}
}
function trend(x){
 const values=[-x.initial,...x.annual.map(y=>y.bal)], min=Math.min(0,...values),max=Math.max(0,...values),py=v=>7+70*(max-v)/(max-min||1)
 const coords=values.map((q,i)=>(i*42+6)+','+py(q)).join(' ')
 return '<div class="trend"><div class="spread"><small>Cumulative plant cash</small><span class="val">'+usd(values[7])+'</span></div><svg viewBox="0 0 306 86" role="img" aria-label="Cumulative cash balances in dollars after seven years"><path stroke="#8faab6" stroke-dasharray="3 4" d="M0 '+py(0)+'H306"/><polyline points="'+coords+'" fill="none" stroke="#72e0f3" stroke-width="2.4"/>'+values.map((q,i)=>'<circle cx="'+(i*42+6)+'" cy="'+py(q)+'" r="3" fill="'+(q<0?'#ffac90':'#68f5c5')+'"><title>Year '+i+' · '+usd(q)+'</title></circle>').join('')+'</svg><div class="spread"><small>Opening</small><small>Year 7</small></div></div>'
}
function contract(){
 const a=forecast,x=model(a),base=model({...a,fee:0}),sensitivity=model({...a,fee:1000}).npv-base.npv
 const fee=Math.max(0,-base.npv*1000/sensitivity)
 oo.innerHTML='<div role="dialog" aria-label="Standby contract" class="dialog"><div class="spread"><span class="cap">Reserved capacity</span>'+btn('close','exit','Close')+'</div><h2>Price a standby contract</h2><p>A customer buys priority access and pays for parts separately. Test an annual net fee after direct standby costs. It applies to both sourcing options.</p>'+
 slider('fee','Annual net fee',a.fee,0,1000000,5000,usd(a.fee))+'<div id="fees"></div>'+
 list([['Plant fee needed for 15% return',usd(fee)],['Remaining planned lots',num(x.max-x.ship)],['Free planned machine hours',num(a.n*2880-x.ship*x.mh)]])+
 note('The fee ramps with volume. This calculation holds throughput fixed and has no dedicated capacity obligation. If priority crowds out regular work, reduce annual orders and subtract the costs of keeping the promise. This is a pricing sensitivity. A guaranteed service level needs a separate capacity test.')+btn('close','check','Apply to economics','action wide')+'</div>'
 oo.hidden=false;oo.querySelector('button').focus()
 const feeChange=()=>{
   a.fee=+$('fee').value;$('o-fee').textContent=usd(a.fee)
   const r=model(a)
   $('fees').innerHTML=trend(r)+list([['Annual EBITDA',usd(r.ebitda)],['Plant NPV · 7 years',usd(r.npv)],['Partner NPV · 7 years',usd(compare(a,r).npv)]])
   finance()
 }
 $('fee').oninput=()=>{selectedCase='custom';$('scenario').value='custom';feeChange()}
 feeChange()
}

function graphics(){
 if(S.noGPU)return
 let [w,h,p]=world.resolution()
 oo.innerHTML='<div role="dialog" aria-label="Image and motion" class="dialog"><div class="spread"><span class="cap">Render settings</span>'+btn('close','exit','Close')+'</div><h2>Image and motion</h2><p id="renderInfo"></p><div class="row fill">'+[['auto','Auto'],['speed','Motion'],['retina','Retina'],['ultra','Ultra']].map(([k,l])=>btn('render'+k,null,l,'chip'+(k===p?' chosen':''))).join('')+'</div>'+
 note('Auto simplifies distant details when frames slow down. Motion uses lighter geometry. Retina and Ultra prioritize resolution, with up to 8.4 million pixels in Ultra. Frame rate depends on your GPU.')+
 (world.key==='adapter'?'':slider('aperture','Depth of field',S.aperture,-1,100,1,S.aperture<0?'Auto':S.aperture+'%'))+
 slider('exposure','Exposure',S.exposure,55,155,1,S.exposure+'%')+
 (world.key==='adapter'?note('The design viewer uses studio lighting. Optical focus and 6K capture are available in the factory.'):note('Focus follows the orbit target. Auto adds optical blur to close-ups. Set depth of field to zero for a sharp engineering view.')+
 btn('capture','photo','Save a 6K still','action wide')+note('Exports a centered PNG without controls, at 6,144 pixels on the longer edge. Rendering can take several seconds.'))+
 '<div class="row fill">'+btn('restoreVis','reset','Defaults','secondary')+btn('close','check','Done','secondary')+'</div></div>'
 oo.hidden=false;oo.querySelector('button').focus();meter()
}
function meter(){
 let [w,h,profile]=world.resolution()
 $('renderInfo').textContent=w+' × '+h+' px   /   '+(S.fps||'—')+' fps   /   '+profile.toUpperCase()
 for(let b of all('.dialog [data-a^=render]'))b.classList.toggle('chosen',b.dataset.a==='render'+profile)
}
