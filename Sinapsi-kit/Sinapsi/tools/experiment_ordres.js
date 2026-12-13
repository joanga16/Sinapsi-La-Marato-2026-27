// Experiment: sensibilitat a l'ordre de participants. Ús: cat data.js protocol.js motor.js validate.js tools/experiment_ordres.js | node
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
const orig = [...ids], N = 200, out = []
for (let k = 0; k < N; k++) {
  const perm = [...orig]; for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]] }
  ids.splice(0, ids.length, ...perm)
  const first = planOrder(scenarioOptions('BASE'), perm, 'compact')      // sense reintents (com la versió inicial, amb el límit diari corregit)
  const q = plan('BASE', 'compact')                                       // amb reintents
  out.push({ firstOk: !first.issues.length && !audit(first).length, ok: !q.issues.length && !audit(q).length, days: metrics(q.xs).days, wait: metrics(q.xs).wait, att: q.attempts, order: perm.join(' ') })
}
const ds = out.filter(o => o.ok).map(o => o.days)
console.log('Ordres provats:', N)
console.log('Sense reintents: complets i vàlids', out.filter(o => o.firstOk).length)
console.log('Amb reintents:   complets i vàlids', out.filter(o => o.ok).length, '· intents màxims', Math.max(...out.map(o => o.att)))
console.log('Dies presencials: mínim', Math.min(...ds), 'màxim', Math.max(...ds), 'mitjana', (ds.reduce((a, b) => a + b, 0) / ds.length).toFixed(1))
const best = out.filter(o => o.ok).sort((a, b) => a.days - b.days || a.wait - b.wait)[0]
console.log('Millor ordre trobat:', best.order, '→', best.days, 'dies,', best.wait, 'min')
