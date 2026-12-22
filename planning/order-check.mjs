import assert from 'node:assert/strict'
import { evaluate, clock } from './order-model.js'

const near = (v, expected) => assert(Math.abs(v - expected) < 1e-12, v + ' vs ' + expected)
const base = evaluate()
assert.equal(clock(0), '08:00')
assert.equal(clock(base.ready), '13:56')
assert.equal(clock(base.cutoff), '15:00')
assert.equal(clock(null), '—')
assert.deepEqual(base.choices.map(c => c.ready), [null, 356, null, 391])
assert.equal(base.measured, 8.03)
assert.equal(base.contribution, 524)
assert.equal(base.recommended, 2)
near(base.firstPass, .97 ** 12)
near(base.probability, .97 ** 13 + 13 * .03 * .97 ** 12)
near(evaluate({cutoff: 403}).probability, base.firstPass)
near(evaluate({cutoff: 404}).probability, base.probability)
near(evaluate({spare: 2}).probability, .9923333446956754)
assert.equal(evaluate({cutoff: 356}).onTime, true)
assert.equal(evaluate({cutoff: 355}).probability, 0)
assert.equal(evaluate({yield: 100}).probability, 1)
assert.equal(evaluate({yield: 0}).probability, 0)
assert.equal(evaluate({down: true}).recommended, 4)
assert.equal(clock(evaluate({down: true}).ready), '15:56')
const opts = {down: true, route: 4, defect: true}
const failed = evaluate(opts), protectedRun = evaluate({...opts, spare: 1})
assert.equal(clock(failed.ready), '15:19')
assert.equal(failed.measured, 8.14)
assert.equal(failed.margin, -19)
assert.equal(failed.recovery, 48)
assert.equal(failed.contribution, 506)
near(failed.probability, base.firstPass)
assert.equal(protectedRun.ready, 409)
assert.equal(protectedRun.margin, 11)
assert.equal(protectedRun.recovery, 0)
assert.equal(protectedRun.contribution, 506)
near(protectedRun.probability, base.probability)
const tooMany = evaluate({...opts, spare: 2})
assert.equal(tooMany.probability, 0)
assert.equal(clock(tooMany.ready), '15:07')
for (const route of [1, 3]) assert.throws(() => evaluate({route}), RangeError)

for (const route of [2, 4]) for (const down of [true, false]) for (const defect of [true, false])
for (const spare of [0, 1, 2, 3]) for (const pct of [0, 94, 97, 99, 100]) {
  let previous = 0
  for (const cutoff of [340, 356, 391, 404, 420, 427, 442, 480, 600]) {
    const x = evaluate({route, down, defect, spare, yield: pct, cutoff})
    assert(x.probability >= previous - 1e-12 && x.probability <= 1)
    assert(x.firstPass <= x.probability + 1e-12)
    assert.equal(x.ready, 356 + (route === 4 ? 35 : down ? 120 : 0) + 18 * spare + (defect && !spare ? 48 : 0))
    assert.equal(x.stages.reduce((t, s) => { assert.equal(s.start, t);return s.end }, 0), x.ready)
    assert.equal(x.variable + x.contribution, x.revenue)
    previous = x.probability
  }
}
console.log('F-204 timing, eligibility, yield and contributions verified.')
