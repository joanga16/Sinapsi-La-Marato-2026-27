// Proves del motor i del validador JS (node). Executar amb test.sh.
const assert = require('node:assert/strict')
const expected = { BASE: [478, 0], E01: [478, 0], E02: [478, 0], E03: [478, 0], E04: [478, 0], E05: [429, 1], E06: [2, 10] }
for (const code of Object.keys(expected)) for (const mode of ['compact', 'fast']) {
  const q = plan(code, mode)
  assert.deepEqual(audit(q), [], code + ' ' + mode)
  assert.equal(q.xs.length, expected[code][0]); assert.equal(q.issues.length, expected[code][1])
  console.log(code.padEnd(4), mode.padEnd(7), q.xs.length, JSON.stringify(metrics(q.xs)), 'pendents', q.issues.length, 'intents', q.attempts)
  if (code === 'E01') assert(q.xs.some(x => x.id === 'AP001') && !q.xs.some(x => x.id === 'AP002'))
  if (code === 'E02') assert(q.xs.some(x => x.id === 'AP002') && !q.xs.some(x => x.id === 'AP001'))
}
// Xifres comunicades per ChatGPT, reproduïdes.
const mc = metrics(plan('BASE', 'compact').xs), mf = metrics(plan('BASE', 'fast').xs)
assert.deepEqual([mc.days, mc.wait, mc.cross, mf.days, mf.wait, mf.cross], [148, 3105, 49, 161, 4815, 54])
// 478 = 47 activitats per participant + 2 PET tau per a cadascun dels 4 participants amb tau activat.
const tau = ids.filter(p => PROTOCOL.conditional(people[p]))
assert.deepEqual(tau, ['P001', 'P003', 'P005', 'P008'])
assert.equal(ids.reduce((s, p) => s + visits.reduce((t, v) => t + needed(p, v).length, 0), 0), 478)
// Mateix conjunt d'activitats a les dues estratègies.
assert.deepEqual(plan('BASE', 'compact').xs.map(key).sort(), plan('BASE', 'fast').xs.map(key).sort())
// Alteracions deliberades: el validador les ha de rebutjar.
const q = plan()
const mutations = {
  'treure una cita': x => x.xs.pop(), 'moure 1 minut': x => x.xs[0].s++, 'D0 fora de lloc': x => x.anchors.P002++,
  'duplicar cita': x => x.xs.push(x.xs[5]), 'recursos d’un altre grup': x => x.xs[3].r = ['RM01', 'RM_SALA'],
  'superar límit diari': x => { const y = x.xs.find(z => z.p === 'P006' && z.a === 9); y.e += 200 },
  'cita en tancament': x => { const y = x.xs.find(z => z.p === 'P009' && z.v === 'W12'); y.d = day('2027-06-24') }
}
for (const [n, f] of Object.entries(mutations)) { const z = structuredClone(q); f(z); assert(audit(z).length, n) }
// Robustesa: 30 ordres aleatoris de participants. la versió inicial deixava algú sense agenda en més de la meitat.
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
const orig = [...ids]; let okOrders = 0
for (let k = 0; k < 30; k++) {
  const perm = [...orig]; for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]] }
  ids.splice(0, ids.length, ...perm); const r = plan('BASE', 'compact'); if (!r.issues.length && !audit(r).length) okOrders++
}
ids.splice(0, ids.length, ...orig)
assert.equal(okOrders, 30)
console.log('Ordres aleatoris complets i vàlids: 30/30')
// Diagnòstic: E05 i E06 són inviables demostrats, no només "no trobats".
const d5 = diagnose(plan('E05')); assert.equal(d5.length, 1); assert(d5[0].proven)
assert(d5[0].reasons.some(r => /310 min.*240/.test(r.why)))
const d6 = diagnose(plan('E06')); assert.equal(d6.length, 10); assert(d6.every(d => d.proven))
assert(d6.every(d => d.reasons.some(r => /A06/.test(r.why || '')) || d.reasons.every(r => /no està disponible/.test(r.why))))
console.log('Proves del motor superades')
