// F-204, revision C. Elapsed minutes from release at 08:00, USD per order.
// The injected defect is one specific run. Service probabilities describe the
// plan before the run, independently of that demonstration outcome.
const required = 12, cycle = 18, recheck = 30
const cells = [
  {id: 1, eligible: false, reason: 'Fixture J-09 differs from the approved J-17.'},
  {id: 2, eligible: true, reason: 'Primary route with J-17 and program P-04.'},
  {id: 3, eligible: false, reason: 'Only revision B is released here. This order requires C.'},
  {id: 4, eligible: true, reason: 'Approved backup with J-17 and P-04. Allow 35 minutes for transfer.'}
]

export function clock(minutes) {
  if (!Number.isFinite(minutes)) return '—'
  const t = 480 + Math.round(minutes)
  const pad = v => String(v).padStart(2, '0')
  return (t >= 1440 ? '+1 ' : '') + pad(Math.floor(t / 60) % 24) + ':' + pad(t % 60)
}

// Exact P(at least 12 good pieces). State 12 absorbs all higher counts.
function chance(starts, p) {
  const counts = Array(required + 1).fill(0)
  counts[0] = 1
  for (let n = 0; n < starts; n++) {
    counts[required] += p * counts[required - 1]
    for (let k = required - 1; k > 0; k--) {
      counts[k] = p * counts[k - 1] + (1 - p) * counts[k]
    }
    counts[0] *= 1 - p
  }
  return Math.min(1, counts[required])
}

function schedule(id, delay, planned, replace) {
  const stages = [], mill = 'm' + id
  let start = 0
  function add(key, label, duration, spot = key) {
    stages.push({id: key, label, start, end: start + duration, spot})
    start += duration
  }
  add('stores', 'Release and stage stock', 25)
  add('prep', 'Saw blanks', 15)
  if (delay) add('delay', id === 2 ? 'Wait for repair' : 'Transfer to CNC 04', delay, mill)
  add('setup', 'Verify setup', 45, mill)
  add('cut', 'Machine ' + planned + ' pieces', cycle * planned, mill)
  add('agv', 'Move trays', 5)
  add('finish', 'Deburr and wash', 10)
  add('qa', 'Inspect lot', 30)
  if (replace) {
    add('recover', 'Make replacement', cycle, mill)
    add('recheck', 'Handle and recheck', recheck, 'qa')
  }
  add('dock', 'Pack for pickup', 10)
  return stages
}

export function evaluate(o = {}) {
  const down = !!o.down, defect = !!o.defect
  const route = Number(o.route ?? 2), spare = Number(o.spare ?? 0)
  const pct = Number(o.yield ?? 97), cutoff = Number(o.cutoff ?? 420)
  if (route !== 2 && route !== 4) throw new RangeError('Only CNC 02 and 04 are released for revision C.')
  if (!Number.isInteger(spare) || spare < 0 || spare > 3) throw new RangeError('Choose 0–3 extra starts.')
  if (!(pct >= 0 && pct <= 100 && cutoff >= 0 && cutoff <= 1440)) throw new RangeError('Invalid yield or cutoff.')
  const planned = required + spare, replace = defect && !spare
  const recovery = replace ? cycle + recheck : 0
  const starts = planned + Number(replace), extra = starts - required
  const revenue = 65 * required, variable = 18 * starts + 40
  const choices = cells.map(cell => {
    if (!cell.eligible) return {...cell, status: 'Blocked', delay: null, firstReady: null,
      ready: null, margin: null, onTime: false, firstPass: 0, probability: 0, stages: []}
    const repair = cell.id === 2 && down
    const delay = repair ? 120 : cell.id === 4 ? 35 : 0
    const stages = schedule(cell.id, delay, planned, replace)
    const ready = stages[stages.length - 1].end, firstReady = ready - recovery
    // Whole-lot release. One recovery batch may use every cycle that fits
    // before the fixed handling and reinspection allowance.
    const left = cutoff - firstReady
    const recoveryStarts = Math.max(0, Math.floor((left - recheck) / cycle))
    const firstPass = left < 0 ? 0 : chance(planned, pct / 100)
    const probability = recoveryStarts ? chance(planned + recoveryStarts, pct / 100) : firstPass
    return {...cell, status: repair ? 'Repair' : 'Approved',
      reason: repair ? 'Approved after the 120-minute repair.' : cell.reason,
      delay, firstReady, ready, margin: cutoff - ready, onTime: ready <= cutoff,
      firstPass, probability, recoveryStarts, stages}
  })
  const selected = choices[route - 1]
  // With equal costs and independent yield, the earlier eligible route wins.
  const recommended = choices[1].ready <= choices[3].ready ? 2 : 4
  return {...selected, route, down, spare, yield: pct, cutoff, defect, choices, recommended,
    planned, starts, extra, recovery, measured: defect ? 8.14 : 8.03,
    revenue, variable, contribution: revenue - variable}
}
