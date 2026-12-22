import assert from 'node:assert/strict'
import { aiStudy,reserveStudy,ventureTabs,venturePanel } from './venture.js'

const close=(value,expected,tolerance=.005)=>assert.ok(Math.abs(value-expected)<tolerance, `${value} should be ${expected}`)

// Study K, including the case where the same time savings avoid no invoices.
for (const [hours,scope,rate,saved,salary,cost,net,npv,months] of [
  [1800,'both',100,0,693.33,19200,-19200,-86776,null],
  [1400,'quotes',100,364.71,8.62,14000,22471,14745,21.36],
  [1400,'plans',100,320,0,15200,16800,929,28.57],
  [1400,'both',100,364.71,328.62,19200,17271,2077,27.79]
]) {
  const x=aiStudy({hours,scope,rate})
  assert.equal(x.wins,400)
  assert.equal(x.bids,1600)
  assert.equal(x.repeats,1600)
  close(x.manual,1764.71)
  close(x.outside,saved)
  close(x.internal,salary)
  close(x.saved,x.outside+x.internal)
  close(x.cash,saved*rate,.51)
  close(x.recurring,cost)
  close(x.net,net,.51)
  close(x.npv,npv,.51)
  if(months)close(x.payback,months)
  else assert.equal(x.payback,null)
}
close(aiStudy().assisted,1071.38)
close(aiStudy().breakEvenHours,356.19)
close(aiStudy({scope:'quotes'}).breakEvenHours,304.19)
close(aiStudy({first:10}).npv,-75569,.51)
for (const scope of ['plans','quotes','both']) {
  for (let first=5;first<=40;first+=5) {
    for (let win=10;win<=50;win+=5) {
      for (let hours=900;hours<=2200;hours+=50) {
        const x=aiStudy({first,win,hours,scope})
        assert.ok(x.outside>=0 && x.internal>=0 && x.assisted>0 && x.npv>-1e9)
        close(x.saved,x.internal+x.outside)
        close(x.cash,100*(Math.max(0,x.manual-hours)-Math.max(0,x.assisted-hours)))
      }
    }
  }
}

// Study M. One weekly call on average even when 20 customers call together.
for (const [slots,normal,joint,fee] of [
  [1,64.15,47.38,985],
  [2,90.57,61.52,1420],
  [3,98.12,65.69,1855],
  [4,99.71,67.97,2290],
  [10,100,80,4900],
  [18,100,96,8380],
]) {
  const a=reserveStudy({slots,shared:0}),b=reserveStudy({slots,shared:2})
  close(a.fill*100,normal)
  close(b.fill*100,joint)
  close(b.fee,fee)
  assert.equal(a.required,3)
  assert.equal(b.required,18)
  assert.equal(a.requiredFee,1855)
  assert.equal(b.requiredFee,8380)
}
close(reserveStudy().overflow*100,2.28)
for(let shared=0;shared<=5;shared+=.5) {
  const x=reserveStudy({shared})
  assert.ok(x.required>=3 && x.required<=20)
  assert.ok(x.curve[x.required]>=.95-1e-12 && x.curve[x.required-1]<.95)
  for(let slots=1;slots<=20;slots++){
    const y=reserveStudy({shared,slots,displaced:70})
    close(y.cost,11000+slots*5*50*116*.70)
    assert.ok(y.fill>=x.curve[slots-1] && y.fill<=1)
    close(y.misses,50*(1-x.curve[slots]))
  }
}
for(const tab of ['ai','reserve']) {
  const markup=venturePanel(tab)
  assert.match(ventureTabs(tab),new RegExp('venture-'+tab+'" aria-pressed="true"'))
  assert.match(markup, /data-vx-results/)
  assert.ok(!/NaN|Infinity|undefined/.test(markup))
}
console.log('FORGE engineering and shared reserve studies passed')
