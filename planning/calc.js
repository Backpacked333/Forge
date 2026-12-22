const inputs={
'01 / Orders & economics':[
['orders','Annual demand · lots',2000,0,15000,10],['qty','Accepted pieces / lot',12,1,1000,1],['price','Price / good piece · $',65,0,8000,0.5],['unit','Cost / start · $',18,0,8000,0.5],['lot','Other cost / lot · $',40,0,5000,5],['fee','Net annual standby fee · $',0,0,2000000,1000],['partner','Partner all-in / lot · $',620,0,100000,5],['support','Partner model overhead / yr · $',540000,0,5000000,5000],['onboard','Partner model launch · $',50000,0,5000000,5000]],
'02 / Route & staffing':[
['cycle','Machine min / start',18,0.1,800,0.5],['setup','Setup min / lot',45,0,800,5],['yield','Good yield · %',97,1,100,0.1],['touch','Touch min / start',4,0,800,0.5],['qa','Other labor min / lot',30,1,800,5],['n','Equipped cells',4,1,100,1],['schedule','Scheduled h / cell / yr',4000,1,8760,100],['up','Technical availability · %',90,1,100,1],['plan','Max load of available h · %',80,1,100,1],['staff','Direct staff · FTE',4,0.25,200,0.25],['hours','Direct h / FTE / yr',1500,1,2400,50]],
'03 / Fixed costs & capital':[
['salary','Loaded cost / direct FTE · $',96000,0,500000,1000],['leads','Other payroll / yr · $',415000,0,10000000,5000],['fixed','Site & overhead / yr · $',321000,0,10000000,5000],['cap','Installed cost / cell · $',230000,0,5000000,5000],['shared','Shared investment · $',580000,0,20000000,5000],['renew','Annual reinvestment · % of cost',4,0,50,0.5],['start','Pre-opening spend · $',150000,0,3000000,5000],['dso','Receivable days',50,0,270,5],['dio','Inventory days',35,0,365,5],['dpo','Payable days',30,0,240,5],['ramp','Months to full volume',18,1,84,1],['rate','Annual hurdle rate · %',15,0,100,1]]};
const defs=Object.values(inputs).flat(),defaults=Object.fromEntries(defs.map(([k,l,v])=>[k,v]));
const cases={'Reference':{},'Thin demand':{orders:1200,price:60,yield:94,setup:75,dso:90,ramp:24},'Full book':{orders:3000},'Long terms':{orders:2500,dso:120},'Premium test':{orders:2450,price:76,setup:35,touch:3,dso:35,ramp:12},'Return test':{orders:2450,price:86,setup:35,touch:3,dso:35,ramp:12}};
function model(a){
const starts=a.qty*100/a.yield, mh=(a.setup+a.cycle*starts)/60, lh=(a.setup+a.qa+a.touch*starts)/60,
sale=a.qty*a.price, v=a.unit*starts+a.lot, cm=sale-v, fixed=a.salary*a.staff+a.leads+a.fixed, asset=a.n*a.cap+a.shared,renew=asset*a.renew/100,
maxM=Math.floor(a.n*a.schedule*a.up*a.plan/10000/mh+1e-8),maxL=Math.floor(a.staff*a.hours/lh+1e-8), max=Math.min(maxM,maxL),ship=Math.min(max,a.orders),
reason=ship===a.orders?'Demand':maxM===maxL?'Labor + machines':maxL<maxM?'Direct labor':'Machine time',
rev=sale*ship+a.fee,ebitda=ship*cm+a.fee-fixed,cf=ebitda-renew,be=a.fee>=fixed?0:cm>0?Math.ceil((fixed-a.fee)/cm):Infinity,
floor=ship?(v+(fixed+renew-a.fee)/ship)/a.qty:Infinity, wc=(a.dso*rev+(a.dio-a.dpo)*v*ship)/365,
initial=asset+a.start,month=[{m:0,vol:0,rev:0,op:0,nwc:0,cash:-initial,bal:-initial}], annual=[];
let bal=-initial,low=bal,trough=0,npv=bal,back=null;
for(let m=1;m<=84;m++){
const r=Math.min(1,m/a.ramp),vol=ship*r/12,real=rev*r/12,op=vol*cm+a.fee*r/12-fixed/12,nwc=r*wc,
cash=op-renew/12-(nwc-month[m-1].nwc);bal+=cash;
if(bal<low){low=bal;trough=m}
if(bal>=0&&back==null)back=m;
npv+=cash/Math.pow(1+a.rate/100,m/12);
month.push({m,vol,rev:real,op,nwc,cash,bal});
if(m%12===0){let sum=k=>month.slice(-12).reduce((s,b)=>s+b[k],0);annual.push({m:m/12,vol:sum('vol'),rev:sum('rev'),op:sum('op'),nwc,cash:sum('cash'),bal})}
}
return {starts,mh,lh,sale,v,cm,fixed,asset,renew,maxM,maxL,max,ship,reason,rev,ebitda,cf,be,floor,wc,initial,month,annual,peak:-low,trough,npv,back,
load:ship*mh/a.n/a.schedule/(a.up/100), labor:ship*lh/a.staff/a.hours, cal:ship*mh/a.n/8760,
delta:(a.partner-v)*ship, partnerCm:sale-a.partner, per:cm/mh};
}
function hurdle(a){let base=model(a),step=model({...a,price:a.price+1}).npv-base.npv;return step<=0?Infinity:Math.max(0,a.price-base.npv/step)}
function outsource(a,x,quote=a.partner){
const op=x.rev-quote*x.ship-a.support,wc=(x.rev*a.dso-quote*x.ship*a.dpo)/365;
let npv=-a.onboard,bal=npv,low=bal,last=0;
for(let m=1;m<=84;m++){let r=Math.min(1,m/a.ramp),c=(x.rev-quote*x.ship)*r/12-a.support/12-(r-last)*wc;last=r;npv+=c/Math.pow(1+a.rate/100,m/12);bal+=c;low=Math.min(low,bal)}
return {npv,op,wc,peak:-low}}
function compare(a,x){let y=outsource(a,x),s=y.npv-outsource(a,x,a.partner+1).npv;return {...y,cut:s>0?a.partner+(y.npv-x.npv)/s:Infinity}}
cases['Build wins']={...cases['Return test'],partner:760};
cases['16-cell test']={...cases['Return test'],n:16,staff:16,orders:9800,leads:850000,fixed:1050000,shared:1450000,start:375000,support:1330000,onboard:125000,price:76};
export {model,defaults,compare,hurdle,cases}
