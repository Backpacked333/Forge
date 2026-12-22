// The two studies are independent of the plant's 84-month cash flows.
// Reproduce the assumptions in FORGE technical studies K and M.
const base = {
  ai: { scope:'both', hours:1400, first:20, win:25, rate:100 },
  reserve: { slots:3, shared:2, displaced:30 }
}
const live = {ai:{...base.ai}, reserve:{...base.reserve}}
const annuity = Array.from({length:36}, (_,m)=>1.15**(-(m+1)/12)/12).reduce((a,b)=>a+b)
const budget = 40000
const options = {quotes:'Quotes', plans:'Plans', both:'Both'}

export function aiStudy(config={}) {
  const {scope,hours,first,win,rate} = {...base.ai,...config}
  const wins = Math.round(2000*first/100), bids = wins*100/win, repeats = 2000-wins
  // Distribute repeat orders as evenly as possible over first-run revisions.
  let repeatMinutes=0
  for(let count=0;count<repeats;count++)
    repeatMinutes += 2 + 6/Math.sqrt(1+Math.floor(count/wins))
  const quotes=scope!=='plans', plans=scope!=='quotes'
  const manual=(bids*30 + wins*120 + repeatMinutes)/60
  const saved = ((quotes?bids*14:0)+(plans?wins*48:0))/60
  const assisted = manual-saved
  const outside = Math.min(saved,Math.max(0,manual-hours))
  const internal = saved-outside
  const cash = outside*rate
  const compute = (quotes?bids*2:0)+(plans?wins*8:0)
  const error = (quotes?bids*0.5:0)+(plans?wins*5:0)
  const recurring = 10000+compute+error
  const net = cash-recurring
  const npv = net*annuity-budget
  const breakEvenHours = (recurring+budget/annuity)/rate
  const payback = net>0 ? budget/net*12 : null
  return {scope,wins,bids,repeats,manual,saved,assisted,outside,internal,cash,compute,error,recurring,net,npv,breakEvenHours,payback}
}

// Twenty equal claimants. Each requests a slot in 5% of weeks, even as
// dependence changes. Demand of exactly 20 can arise in either regime.
export function reserveStudy(config={}) {
  const {slots,shared,displaced} = {...base.reserve,...config}
  const c=shared/100, p=(.05-c)/(1-c)
  let combinations=1
  const probs = Array.from({length:21},(_,k)=>{
    if(k) combinations *= (21-k)/k
    return (1-c)*combinations*p**k*(1-p)**(20-k) + (k===20?c:0)
  })
  const annualCost = n=>11000+n*5*50*116*displaced/100
  const fillAt = n=>Math.min(1,probs.reduce((s,z,j)=>s+Math.min(n,j)*z,0))
  const amount = n=>n===20?1:fillAt(n)
  const curve = probs.map((_,n)=>amount(n))
  const required = curve.findIndex(v=>v>=.95-1e-12)
  const overflow = probs.slice(slots+1).reduce((sum,x)=>sum+x,0)
  const fill=curve[slots]
  return {fill,overflow,misses:(1-fill)*50,required,cost:annualCost(slots),fee:annualCost(slots)/20,
    requiredFee:annualCost(required)/20,curve}
}

const usd = n=>(n<-.5?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US')
const num = (n,d=0)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const pct = n=>n>.99995&&n<1?'&gt;99.99%':n<.00005&&n>0?'&lt;0.01%':num(n*100,2)+'%'
const safeTab = tab=>String(tab).endsWith('reserve')?'reserve':'ai'
export function ventureTabs(active='') {
  return [['ai','AI payback'],['reserve','Shared reserve']].map(([key,label])=>{
    const on=active===key||active==='venture-'+key
    return '<button type="button" class="chip'+(on?' chosen':'')+'" data-a="venture-'+key+'" aria-pressed="'+on+'" style="font-size:14px;padding:8px 5px;white-space:normal;line-height:1.2;min-height:38px">'+label+'</button>'
  }).join('')
}

const css = `<style>
.vx{--vx-cash:#80eaca;--vx-loss:#ff977e;--vx-edge:#9cbfda2b;font-size:14px;font-weight:510;color:#c8d5e0;line-height:1.45;margin-top:16px;isolation:isolate}
.vx *{font-variant-numeric:tabular-nums}
.vx .vx-pair{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.vx .vx-pair span:last-child{text-align:right}
.vx .vx-stats{display:flex;align-items:flex-end;flex-wrap:wrap;justify-content:space-between;gap:6px}
.vx .vx-stats>div:last-child{text-align:right}
.vx .vx-stats span{font-size:13px;color:#b5c8d9}
.vx .vx-stats b,.vx .vx-stats strong{display:block;white-space:nowrap;line-height:1.4;letter-spacing:-.04em;font-size:28px;font-weight:750}
.vx .vx-stats strong{font-size:19px;color:var(--ink);padding-bottom:2px}
.vx .vx-options{display:flex;gap:3px;padding:3px;margin:12px 0 2px;border:1px solid var(--vx-edge);border-radius:9px;background:#071421}
.vx .vx-options button{flex:1;font-size:14px;color:#bbccdb;min-height:34px;min-width:0;border-radius:6px;white-space:normal;padding:4px}
.vx .vx-options [aria-pressed=true]{background:#244356;color:var(--cyan)}
.vx label{font-size:14px;line-height:1.25;color:inherit;margin-top:12px}
.vx input[type=range]{width:100%;margin:0;display:block;height:25px}
.vx output,.vx .vx-amount{color:var(--ink);font:14px/1.35 var(--mono);white-space:nowrap}
.vx output{color:var(--cyan)}
.vx .vx-ruler{height:12px;display:flex;margin:8px 0 6px;border-radius:3px;overflow:hidden;background:repeating-linear-gradient(-55deg,#4a677a 0 2px,#2b465a 2px 6px)}
.vx .vx-ruler i{display:block;background:var(--cyan);height:100%;transition:width .18s}
.vx .vx-key{display:flex;align-items:center;font-size:13px;gap:6px}
.vx .vx-key:before{content:'';background:var(--cyan);height:9px;width:9px;display:inline-block;border-radius:2px}
.vx .vx-key+.vx-key:before{background:repeating-linear-gradient(-55deg,#7392a9 0 2px,#2b465a 2px 5px)}
.vx .vx-view{padding:11px 0;border-block:1px solid var(--vx-edge);margin:10px 0 0}
.vx .vx-rule{display:flex;gap:6px;justify-content:space-between;align-items:baseline;padding:6px 0}
.vx .vx-rule+.vx-rule{border-top:1px solid #a4bfd513}
.vx .vx-rule:last-child{color:var(--ink)}
.vx p{font-size:16px;line-height:1.42;color:#dde8f2;margin:11px 0 9px;letter-spacing:-.01em}
.vx .vx-result b{color:var(--ink)}
.vx .vx-result button{margin:3px 0 10px;width:100%;min-height:37px;padding:8px;font-size:14px;background:#1d3444;color:var(--cyan);border:1px solid #62d2f033;white-space:normal}
.vx .vx-result button:hover{background:#274558}
.vx .vx-costs{padding-top:4px}
.vx summary,.vx .vx-reset{color:var(--cyan);font:600 14px/1.45 Manrope,Arial,sans-serif;cursor:pointer;padding:9px 0}
.vx .vx-extra{margin-top:6px;border-top:1px solid var(--vx-edge)}
.vx .vx-reset{color:#c0cfda;padding:6px 8px}
.vx details p{color:var(--muted);font-size:14px;margin:9px 0}
.vx .vx-chart{position:relative;margin:9px 0 5px;height:87px}
.vx .vx-chart svg{width:100%;height:100%;position:relative;z-index:1;overflow:visible}
.vx .vx-chart .vx-target{position:absolute;inset:5% 0 auto;border-top:1px dashed #8398ac}
.vx .vx-chart-label{position:absolute;right:0;bottom:3px;font-size:13px;color:#c3d6e6}
.vx .vx-axis{color:var(--muted);display:flex;justify-content:space-between;font:12px/1.35 var(--mono)}
.vx .vx-legend{font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.vx .vx-legend b{font:14px/1.4 var(--mono)}
.vx .vx-facts{font-size:13px;color:var(--muted);margin-top:7px}
@media(prefers-reduced-motion:reduce){.vx .vx-ruler i{transition:none}}
</style>`

const field = (label,key,lo,hi,step,format)=>({label,key,lo,hi,step,format})
const controls = {
  ai:[
    field('Internal hours per year','hours',900,2200,50,v=>num(v)+' h'),
    field('First runs','first',5,40,5,v=>v+'% of lots'),
    field('Win rate on quotes','win',10,50,5,v=>v+'%'),
    field('Outside labor','rate',50,150,5,v=>usd(v)+'/h')
  ],
  reserve:[
    field('Five-hour slots per week','slots',1,20,1,v=>String(v)),
    field('All 20 call together','shared',0,5,.5,v=>v?num(v,1)+'% of weeks':'Independent'),
    field('Work displaced','displaced',0,100,5,v=>v+'%')
  ]
}

const range = ({label,key,lo,hi,step,format},state)=>
  `<label><span class="vx-pair"><span>${label}</span><output data-vx-out="${key}">${format(state[key])}</output></span>
    <input type="range" data-vx-input="${key}" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${state[key]}" aria-valuetext="${format(state[key])}"></label>`

const rule = (name,value)=>`<div class="vx-rule"><span>${name}</span><span class="vx-amount">${value}</span></div>`
const stats = (title,big,color,label,side)=>`<div class="vx-stats"><div><span>${title}</span><b style="color:${color}">${big}</b></div><div><span>${label}</span><strong>${side}</strong></div></div>`
const costTone = win=>win?'var(--vx-cash)':'var(--vx-loss)'
const statsAI = x=>stats('36-month NPV',usd(x.npv),costTone(x.npv>=0),'Payback',x.payback&&x.payback<=36?num(x.payback,1)+' mo':x.payback?'Over 3 yr':'None')
const statsReserve = x=>stats('Requests filled',pct(x.fill),costTone(x.fill>=.95),'Buyer fee / yr',usd(x.fee))

function aiResults(state,x){
  const all=Object.keys(options).map(scope=>aiStudy({...state,scope}))
  const best=all.reduce((b,v)=>v.npv>b.npv?v:b)
  const free = x.saved>0 ? x.outside/x.saved : 0
  const salaryLabel = num(x.internal,1)+' h on staff'
  const switchOffer = best.npv>0 && best.scope!==x.scope && best.npv-x.npv>1
  let advice
  if(x.outside<.01) advice='The team can already cover every job. Faster drafts free staff time but leave the outside bill unchanged.'
  else if(switchOffer) advice=options[best.scope]+(best.scope==='both'?' together add ':' alone add ')+usd(best.npv-x.npv)+' in present value over this choice.'
  else if(x.npv<0) advice='To break even, cut '+num(x.breakEvenHours,1)+' paid hours a year. This workflow cuts '+num(x.outside,1)+'.'
  else advice='This option produces the highest modeled return. Human review stays in every quote and first run.'
  return `<div class="vx-view"><div class="vx-pair"><span>Annual time saved</span><span class="vx-amount">${num(x.saved,1)} h</span></div>
    <div class="vx-ruler" aria-hidden="true"><i style="width:${100*free}%"></i></div>
    <div class="vx-pair"><span class="vx-key">${num(x.outside,1)} h off bills</span><span class="vx-key">${salaryLabel}</span></div></div>
    <p>${advice}</p>
    ${switchOffer?'<button type="button" data-vx-best="'+best.scope+'">Try '+options[best.scope].toLowerCase()+(best.scope==='both'?' together':' only')+'</button>':''}
    <div class="vx-costs">${rule('Outside bills avoided',usd(x.cash))}${rule('Software and risk','−'+usd(x.recurring))}${rule('Annual net savings',usd(x.net))}</div>`
}

function reserveResults(state,x){
  const baseFill=reserveStudy({...state,shared:0}).fill
  const chosen=state.slots
  const path=(curve)=>curve.map((v,k)=>(k?'L':'M')+(5*k)+' '+(100*(1-v)).toFixed(4)).join(' ')
  const y=(100*(1-x.fill)).toFixed(4)
  const stroke='vector-effect="non-scaling-stroke" stroke-width="2" fill="none" stroke-linejoin="round"'
  const delta=x.requiredFee-x.fee
  const advice=chosen===x.required ? 'This is the fewest slots that cover 95% of requests in the model.'
    : delta>0 ? 'Reaching 95% takes '+x.required+' slots. Each buyer would pay at least '+usd(x.requiredFee)+' a year before profit.'
    : 'You can release '+Math.abs(x.required-chosen)+' slot'+(Math.abs(x.required-chosen)===1?'':'s')+' and still fill at least 95% of requests.'
  return `<div class="vx-view">
    <div class="vx-legend"><span>Independent buyers</span><b style="color:var(--amber)">${pct(baseFill)}</b></div>
    <div class="vx-legend"><span>Selected demand</span><b style="color:var(--cyan)">${pct(x.fill)}</b></div>
    <div class="vx-chart">
      <div class="vx-target"></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Fill rate by slots reserved. The 95 percent target needs ${x.required} weekly slots.">
      <path d="${path(reserveStudy({shared:0}).curve)}" ${stroke} stroke="var(--amber)"/>
      <path d="${path(x.curve)}L100 100 H0Z" fill="#64e2f515"/>
      <path d="${path(x.curve)}" ${stroke} stroke="var(--cyan)"/>
      <path d="M${chosen*5} ${y} V100" vector-effect="non-scaling-stroke" stroke="#a2d9e580" stroke-dasharray="3 3"/>
      <path d="M${chosen*5} ${y} h.001" vector-effect="non-scaling-stroke" stroke-width="7" stroke-linecap="round" stroke="#e7fcff"/>
      </svg>
      <span class="vx-chart-label">Target 95%</span></div>
    <div class="vx-axis"><span>0</span><span>Weekly slots</span><span>20</span></div>
    </div><p>${advice}</p>
    ${chosen===x.required?'':'<button type="button" data-vx-optimal>Reserve '+x.required+' slots per week</button>'}
    <div class="vx-costs">${rule('Weeks over capacity',pct(x.overflow))}${rule('Unfilled calls / year',num(x.misses,1))}${rule('Annual reserve cost',usd(x.cost))}</div>`
}

function assumptions(tab,x){
  if(tab==='ai')return `<p>Standalone case with 2,000 lots per year. Expect ${num(x.bids)} quotes, ${num(x.wins)} new plans and ${num(x.repeats)} repeat orders.</p>
    <p>AI reduces a quote from 30 to 16 minutes and a first-run plan from 120 to 72 minutes, including review and corrections. Repeat checks are unchanged. The first ${num(live.ai.hours)} hours are salaried. Only work beyond those hours generates an outside bill.</p>
    ${rule('Manual workflow',num(x.manual,1)+' h')}${rule('Assisted workflow',num(x.assisted,1)+' h')}
    ${rule('Annual support','$10,000')}${rule('Annual compute',usd(x.compute))}${rule('Expected error cost',usd(x.error))}
    <p>A $40,000 launch is paid up front. Present value discounts 36 monthly savings at 15% annually. Payback uses undiscounted cash. Production and sales stay fixed.</p>`
  return `<p>Twenty buyers share a weekly reserve. Each has a 5% chance of placing an urgent order, averaging one call per week across all buyers.</p>
    <p>In shared events everyone orders. In other weeks the individual chance falls to ${pct((5-live.reserve.shared)/(100-live.reserve.shared))}. The average stays fixed. The graph compares expected orders served with the 50 requests expected each year.</p>
    ${rule('Displaced work',usd(x.cost-11000))}${rule('Readiness and credits','$11,000')}
    <p>Each slot protects five hours over 50 weeks. Displaced work costs $116 per hour. Fees split the cost equally before profit. Production is billed separately. This model assumes other resources are free and ignores daily deadlines.</p>`
}

function snapshot(tab){
  const state=live[tab]
  const x=tab==='ai'?aiStudy(state):reserveStudy(state)
  return {
    stats:tab==='ai'?statsAI(x):statsReserve(x),
    results:tab==='ai'?aiResults(state,x):reserveResults(state,x),
    assumptions:assumptions(tab,x)
  }
}

export function venturePanel(tab) {
  tab=safeTab(tab)
  const ai = tab==='ai'
  const {stats,results,assumptions} = snapshot(tab)
  const prompt=ai?'Choose where AI drafts work. Engineers still review every job.':'Twenty buyers share capacity. Test what happens when rush orders coincide.'
  const buttons=ai?'<div class="vx-options" role="group" aria-label="AI assistance">'+Object.entries(options).map(([k,label])=>'<button type="button" data-vx-scope="'+k+'" aria-pressed="'+(live.ai.scope===k)+'">'+label+'</button>').join('')+'</div>':''
  const n=ai?1:2
  return `${css}<div class="vx" data-vx="${tab}">
    <div aria-live="polite" aria-atomic="true" data-vx-stats>${stats}</div>
    <p>${prompt}</p>
    ${buttons}
    ${controls[tab].slice(0,n).map(f=>range(f,live[tab])).join('')}
    <div class="vx-result" data-vx-results>${results}</div>
    <details class="vx-extra"><summary>Adjust assumptions</summary>
      ${controls[tab].slice(n).map(f=>range(f,live[tab])).join('')}
      <div data-vx-assumptions>${assumptions}</div>
    </details>
    <div class="vx-pair"><span class="vx-facts">Illustrative · ${ai?'2,000 lots':'50 weeks'}</span><button class="vx-reset" type="button" data-vx-reset>Reset</button></div>
  </div>`
}

export function bindVenture(tab,root=document) {
  tab=safeTab(tab)
  const selector='[data-vx="'+tab+'"]'
  const el=root.matches?.(selector)?root:root.querySelector(selector)
  if(!el) return
  const state=live[tab]
  function refresh(){
    for(const {key,format} of controls[tab]){
      const input=el.querySelector('[data-vx-input="'+key+'"]')
      const value=format(state[key])
      if(+input.value!==state[key])input.value=state[key]
      input.setAttribute('aria-valuetext',value)
      el.querySelector('[data-vx-out="'+key+'"]').textContent=value
    }
    for(const b of el.querySelectorAll('[data-vx-scope]')) b.setAttribute('aria-pressed',String(b.dataset.vxScope===state.scope))
    const content=snapshot(tab)
    for(const key in content) el.querySelector('[data-vx-'+key+']').innerHTML=content[key]
  }
  el.oninput=e=>{
    const key=e.target.dataset.vxInput
    if(key){state[key]=Number(e.target.value);refresh()}
  }
  el.onclick=e=>{
    const control=e.target.closest('button')
    if(!control) return
    const {vxScope,vxBest,vxOptimal,vxReset}=control.dataset
    if(vxReset!==undefined) Object.assign(state,base[tab])
    else if(vxScope||vxBest) state.scope=vxScope||vxBest
    else if(vxOptimal!==undefined) state.slots=reserveStudy(state).required
    else return
    refresh()
    if(vxBest)el.querySelector('[data-vx-scope="'+vxBest+'"]').focus({preventScroll:true})
    if(vxOptimal!==undefined)el.querySelector('[data-vx-input="slots"]').focus({preventScroll:true})
  }
}
