// Deterministic single-day dispatch exercise. Each time is minutes after 08:00.
// Contributions include normal materials and variable costs. Fixed payroll and
// overhead are excluded. Late lots ship after checks and earn less on settlement.
export const scenarios = [
  {title:'The backup mill', brief:'Ship plates, guides and brackets. Mill 02 needs service soon. The regular truck leaves at 15:00.'},
  {title:'The rush order', brief:'A new buyer wants a short run. Cover three standing orders with a short inspection shift.'}
]
const settings = [
  {restore:205, clear:250, rush:105, partner:235, plateQA:50},
  {restore:108, clear:282, rush:355, partner:190, plateQA:55}
]
const clock = at => String(8 + Math.floor(at / 60)).padStart(2,'0') + ':' + String(at % 60).padStart(2,'0')
const option = (label,detail) => ({label,detail})
const pickup = [390,420,480]
const freight = [-25,0,185]
const routeCost = [25,0,0]
const inspectionCost = [0,70,145]
const lateCredit = 120
const end = 540

function routeTimes(first, cfg) {
  // 12 pieces at 18 minutes, starting after a fixture check or full repair.
  return [ [40,75,195][first]+216, cfg.restore+216, 270 ]
}

function outcome([first,route,qa,dispatch],cfg) {
  const times=routeTimes(first,cfg)
  const lots=[
    {name:'Plates',ready:times[route],minutes:cfg.plateQA,margin:517},
    {name:'Guides',ready:265,minutes:55,margin:385},
    {name:'Brackets',ready:295,minutes:40,margin:318}
  ]
  if(first===2) lots.push({name:'Rush',ready:160,minutes:45,margin:cfg.rush})
  // All routes use authorized inspection. Only the guide can use its dedicated
  // gauge. A second independent station adds another qualified inspector.
  const free=qa===2?[cfg.clear,240]:[cfg.clear]
  lots.sort((a,b)=>a.ready-b.ready)
  for(const lot of lots){
    if(qa===1 && lot.name==='Guides'){
      lot.release=lot.ready+lot.minutes
    } else {
      const i=free.indexOf(Math.min(...free))
      lot.release=Math.max(lot.ready,free[i])+lot.minutes
      free[i]=lot.release
    }
    lot.pack=lot.release+15
  }
  lots.sort((a,b)=>a.pack-b.pack)
  const promised=lots.length
  const onTime=lots.filter(l=>l.pack<=pickup[dispatch]).length
  const expense=(first===0?25:0)+(route===2?cfg.partner:routeCost[route])+inspectionCost[qa]+freight[dispatch]
  const profit=lots.reduce((sum,l)=>sum+l.margin,0)-expense-lateCredit*(promised-onTime)
  return {lots,onTime,promised,profit}
}

const paths=Array.from({length:81},(_,i)=>[27,9,3,1].map(n=>Math.floor(i/n)%3))
const peaks=settings.map(cfg=>Math.max(...paths.map(p=>outcome(p,cfg)).filter(t=>t.onTime===t.promised).map(t=>t.profit)))

export function simulate(choices=[],index=0) {
  const k=index===1?1:0
  const cfg=settings[k]
  const c=[]
  for(const value of Array.isArray(choices)?choices.slice(0,4):[]){
    if(!Number.isInteger(value)||value<0||value>2)break
    c.push(value)
  }
  const complete=c.length===4
  const now=[0,40,220,350,end][c.length]
  const [first=1,route=0,qa=0,dispatch=1]=c
  const {lots,promised}=outcome([first,route,qa,dispatch],cfg)
  const steps=[],events=[]
  const log=(at,text)=>{if(at<=now)events.push({at,text})}
  const step=(at,title,text,focus,options,results)=>{
    if(at>now)return
    const choice=c[steps.length]
    const result=choice===undefined?'':results[choice]
    steps.push({at,title,text,focus,options,result})
    if(result)log(at,result)
  }

  // Forecast uses normal inspection and standard pickup until disruption is known.
  const estimate=outcome([first,route,qa,dispatch],c.length<2?{...cfg,clear:220}:cfg)
  let {profit,onTime}=estimate
  if(c.length<2){
    profit=1220+(first===2?cfg.rush:first===0?-25:0)
    onTime=promised
  }
  const score=Math.max(0,Math.min(100,Math.round(70*onTime/promised+30*Math.min(1,profit/peaks[k]))))
  const times=routeTimes(first,cfg)
  log(0,'Three orders. $1,220 after direct costs.')
  step(0,'Assign mill 04','Only mills 02 and 04 are approved here. Late orders cost $120 each. The regular pickup is at 15:00.','m4',[
    option('Stage the plate fixture','$25 to prepare the backup now.'),
    option('Keep 04 free','No fee. Allow 35 min to switch.'),
    option('Take the rush lot','Add $'+cfg.rush+'. Mill 04 is busy until 10:40.')
  ],['Plate fixture staged on 04 for $25.','Mill 04 remains open for other work.','Rush lot accepted. Four orders due.'])

  log(40,'Mill 02 stopped before cutting. Service is on site.')
  step(40,'Mill 02 is down','The plates need 216 min of cutting, then inspection and packing. All routes have buyer approval.','m2',[
    option('Move to 04','$25 transfer. Plates reach QA at '+clock(times[0])+'.'),
    option('Wait for service','02 returns at '+clock(cfg.restore)+'. QA at '+clock(times[1])+'.'),
    option('Call the partner','$'+cfg.partner+' premium. Plates reach QA at 12:30.')
  ],['Mill 04 booked. Plates due at QA by '+clock(times[0])+'.','Plate lot waits for 02. QA due at '+clock(times[1])+'.','Approved partner booked for a 12:30 arrival.'])

  log(cfg.restore,'Service signed off. Mill 02 returned to production.')
  if(first===2)log(160,'Rush lot queued for inspection.')
  log(220,'Inspection is on hold for a gauge check.')
  const options=[0,1,2].map(i=>{
    const test=outcome([first,route,i,1],cfg)
    const last=test.lots.at(-1)
    return option(['Queue at the main bench','Use the guide gauge','Bring in a second team'][i],
      ['Free','+$70 cost','+$145 cost'][i]+'. '+test.onTime+'/'+promised+' by 15:00. Last pack '+clock(last.pack)+'.')
  })
  step(220,'Inspection is backed up','The main bench reopens at '+clock(cfg.clear)+'. The guide gauge has separate approval. A second team can start at noon.','qa',options,
    ['All lots queued by arrival at the main bench.','Guides diverted to the approved gauge.','Second qualified inspection team booked.'])

  log(cfg.clear,'Primary gauge verified. Inspection resumed.')
  for(const lot of lots)log(lot.pack,lot.name+' passed inspection and packed.')
  const delivery=pickup.map((at,i)=>{
    const test=outcome([first,route,qa,i],cfg)
    return option([ 'Share a truck','Keep the regular pickup','Book a direct van' ][i]+' · '+clock(at),
      ['Save $25','No extra fee','Costs $185'][i]+'. '+test.onTime+'/'+promised+' on time. $'+test.profit+' contribution.')
  })
  step(350,'Book dispatch','Pack times. '+lots.map(l=>l.name+' '+clock(l.pack)).join(' · ')+'. The van still delivers on time.','dock',delivery,
    pickup.map(at=>'Carrier confirmed for '+clock(at)+'.'))
  if(complete){
    log(pickup[dispatch],onTime+' of '+promised+' orders collected on time.')
    const late=lots.filter(l=>l.pack>pickup[dispatch])
    if(late.length) log(end,late.map(l=>l.name).join(' and ')+' held for next pickup. $'+late.length*lateCredit+' credit.')
    else log(end,'All orders dispatched with signed checks.')
  }
  events.sort((a,b)=>a.at-b.at)
  return {...scenarios[k],events,steps,score,profit,onTime,promised,now,end,focus:complete?'dock':steps.at(-1).focus,fail:now>=40&&now<cfg.restore,hold:now>=220&&now<cfg.clear,complete}
}

