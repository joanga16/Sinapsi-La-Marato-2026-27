// repair.js — Reprogramació local sobre una agenda validada i diagnòstic d'inviabilitat.
// Idea: davant d'una incidència no es torna a planificar tot. Es congela el que no està afectat
// (altres participants, cites realitzades, reserves confirmades) i es busquen alternatives que
// moguin el mínim. Cada alternativa es valida amb audit() sobre l'agenda sencera.

// ---------- Incidències configurables ----------
// inc = {kind:'block', target, d, s, e, notice}      avaria o absència d'un recurs/professional
//     | {kind:'absence', p, d, s, e, notice}         la persona no pot venir
//     | {kind:'move', key, notice}                   sol·licitud de canvi d'una cita concreta
function incidentOptions(inc, plan) {
  const o = { blocks: [], unavailable: [], start: inc.notice, extra: inc.extra || [] }   // extra: franges extraordinàries autoritzades
  if (inc.kind === 'block') o.blocks.push({ target: inc.target, from: inc.d, to: inc.d2 ?? inc.d, s: inc.s, e: inc.e, label: 'CUSTOM' })
  if (inc.kind === 'absence') o.unavailable.push({ p: inc.p, d: inc.d, s: inc.s, e: inc.e })
  if (inc.kind === 'move') {
    const x = plan.xs.find(y => key(y) === inc.key)
    o.unavailable.push({ p: x.p, d: x.d, s: x.s, e: x.e })   // la persona no pot venir a l'hora actual
  }
  return o
}
function describeIncident(inc) {
  const when = inc.d != null ? weekdays[inc.d % 7].toLowerCase() + ' ' + date(inc.d) + ' ' + hm(inc.s) + '–' + hm(inc.e) : ''
  const extra = inc.extra?.length ? ' · + franja extraordinària ' + [...new Set(inc.extra.map(x => date(x.d) + ' ' + hm(x.s) + '–' + hm(x.e)))].join(', ') + ' (' + inc.extra.map(x => x.r).join('+') + ')' : ''
  if (inc.kind === 'block') return (resources[inc.target]?.nom || 'Grup ' + inc.target) + ' no disponible · ' + when + extra
  if (inc.kind === 'absence') return inc.p + ' no pot venir · ' + when + extra
  return 'Sol·licitud de canvi · ' + inc.key + extra
}
// Cites afectades i motiu verificable (inclou el marge posterior de 10 min).
function affectedBy(plan, inc) {
  const M = PROTOCOL.marginMin, out = []
  for (const x of plan.xs) {
    if (x.d * 1440 + x.s < inc.notice) continue                       // realitzada o en curs: es conserva
    if (inc.kind === 'block' && x.d >= inc.d && x.d <= (inc.d2 ?? inc.d)) {
      const hit = x.r.filter(r => r === inc.target || resources[r].group_id === inc.target)
      if (hit.length && x.s < inc.e && inc.s < x.e + M)
        out.push({ x, why: hit.join('+') + ' reservat ' + hm(x.s) + '–' + hm(x.e + M) + ' (marge inclòs) se solapa amb ' + hm(inc.s) + '–' + hm(inc.e) })
    }
    if (inc.kind === 'absence' && x.p === inc.p && x.d === inc.d && x.s < inc.e && inc.s < x.e)
      out.push({ x, why: 'La persona no pot venir de ' + hm(inc.s) + ' a ' + hm(inc.e) })
    if (inc.kind === 'move' && key(x) === inc.key) out.push({ x, why: 'Sol·licitud de canvi del participant' })
  }
  return out
}

// ---------- Utilitats ----------
const doneBy = (x, start) => x.d * 1440 + x.e <= start
// Una cita començada abans de l'avís (realitzada o en curs) ja no es pot moure.
const startedBy = (x, start) => x.d * 1440 + x.s < start
function fitsPerson(others, y) {
  let load = y.e - y.s
  for (const z of others) {
    if (z.p !== y.p || z.d !== y.d) continue
    load += z.e - z.s
    if (!(y.s >= z.e + gap(z, y) || z.s >= y.e + gap(y, z))) return false
  }
  return load <= +people[y.p].max_min_actius_dia
}
function impactOf(before, after) {
  const old = Object.fromEntries(before.map(x => [key(x), x])), moved = []
  for (const y of after) { const x = old[key(y)]; if (!x || sig(x) !== sig(y)) moved.push({ from: x, to: y }) }
  const a = metrics(before), b = metrics(after)
  return {
    moved, people: [...new Set(moved.map(m => m.to.p))], kept: after.length - moved.length,
    dDays: b.days - a.days, dWait: b.wait - a.wait, dCross: b.cross - a.cross,
    delay: moved.reduce((s, m) => Math.max(s, m.from ? m.to.d - m.from.d : 0), 0)
  }
}
function prosCons(imp, nAffected = imp.moved.length) {
  const pro = [], con = []
  if (imp.moved.length <= nAffected) pro.push('Només mou ' + (imp.moved.length === 1 ? 'la cita afectada' : 'les ' + imp.moved.length + ' cites afectades'))
  else con.push('Mou ' + (imp.moved.length - nAffected) + ' cites no afectades')
  if (imp.people.length <= 1) pro.push('Cap altre participant afectat')
  else con.push('Afecta ' + imp.people.length + ' participants')
  if (imp.dDays < 0) pro.push(-imp.dDays + ' dia presencial menys')
  else if (imp.dDays > 0) con.push('+' + imp.dDays + ' dia presencial')
  else pro.push('Mateixos dies presencials')
  if (imp.delay > 0) con.push('Endarrereix ' + imp.delay + ' dies')
  else if (imp.delay < 0) pro.push('Avança ' + -imp.delay + ' dies')
  else pro.push('Mateix dia')
  if (imp.dWait > 0) con.push('+' + imp.dWait + ' min d’espera')
  else if (imp.dWait < 0) pro.push(-imp.dWait + ' min d’espera menys')
  return { pro, con }
}

// ---------- Reprogramació ----------
// Retorna {opts, affected, options:[{label, plan, impact, level}], diagnosis}
function repair(base, inc, mode = 'compact') {
  const opts = mergeOptions(optsOf(base), incidentOptions(inc, base))
  const affected = affectedBy(base, inc)
  for (const { x } of affected) if (x.id) opts.cancel.push(x.id)
  const prior = base.xs.map(sig), aKeys = new Set(affected.map(a => key(a.x)))
  const fixed = base.xs.filter(x => !aKeys.has(key(x)))
  const mk = (xs, anchors = base.anchors) => ({ code: base.code, mode: base.mode, opts, xs: [...xs].sort(chrono), anchors: { ...anchors }, issues: [], prior })
  const valid = q => !audit(q).length
  const options = []
  const add = (label, q, level) => {
    if (!q) return
    if (!valid(q)) { if (typeof DEBUG_REPAIR !== 'undefined') console.log('rebutjada', label, audit(q).slice(0, 4)); return }
    const s = q.xs.map(sig).sort().join()
    if (options.some(o => o.sigs === s)) return
    options.push({ label, plan: q, impact: impactOf(base.xs, q.xs), level, sigs: s })
  }
  if (!affected.length) return { opts, affected, options, diagnosis: null }
  const byPerson = {}
  for (const a of affected) (byPerson[a.x.p] ??= []).push(a.x)
  const persons = Object.keys(byPerson)

  // Nivell 1: moure només les cites afectades (la resta de l'agenda queda intacta).
  // Per a cada cita afectada s'enumeren franges dins de la finestra de la visita (amb el D0 actual),
  // en passos de 5 min, amb la mateixa funció slot() del motor; després es valida el pla complet.
  const fresh = () => { const c = context(opts); for (const z of fixed) if (!z.id) book(c, z); return c }
  const list = affected.map(a => a.x).sort(chrono)
  const level1 = order => {
    const c = fresh(), placed = []
    for (let i = 0; i < list.length; i++) {
      const x = list[i], p = x.p, v = visitOf[x.v], d0 = base.anchors[p]
      if (d0 == null) return null
      const lo = Math.max(0, d0 + +v.dia_min, Math.floor(opts.start / 1440)), hi = d0 + +v.dia_max, cands = []
      for (let d = lo; d <= hi; d++) {
        let perDay = 0
        for (let t = 480; t < 1440 && perDay < 4; t += 5) {
          const y = slot(c, p, x.v, x.a, d, t)
          if (!y) break
          t = y.s
          if (fitsPerson([...fixed, ...placed], y)) { cands.push(y); perDay++ }
        }
      }
      const last = i === list.length - 1
      const y = order(cands, x).find(y => !last || valid(mk([...fixed, ...placed, y])))
      if (!y) return null
      placed.push(y); book(c, y)
    }
    return mk([...fixed, ...placed])
  }
  const newDay = y => !fixed.some(z => z.p === y.p && z.d === y.d)
  add('Primera hora vàlida', level1(c => [...c].sort(chrono)), 1)
  add('Sense dies presencials addicionals', level1(c => [...c].sort((a, b) => newDay(a) - newDay(b) || chrono(a, b))), 1)
  add('El més a prop de l’hora original', level1((c, x) => [...c].sort((a, b) =>
    Math.abs((a.d - x.d) * 1440 + a.s - x.s) - Math.abs((b.d - x.d) * 1440 + b.s - x.s))), 1)

  // Nivell 2: reorganitzar tota la visita afectada de la persona (mateix D0). Les cites dels altres
  // afectats es prenen de la millor opció de nivell 1, o s'encadenen si no n'hi ha.
  const l2 = (accXs, p, v, m) => {
    const keepP = accXs.filter(x => x.p === p && (x.v !== v || startedBy(x, opts.start)))
    const others = accXs.filter(x => x.p !== p)
    const c = context(opts)
    for (const z of [...others, ...keepP]) if (!z.id) book(c, z)   // també les començades: ocupen recursos
    // Es mantenen les reserves inicials no cancel·lades i les cites realitzades com a fixes.
    c.locks = [...c.locks, ...base.xs.filter(x => x.p === p && x.v === v && startedBy(x, opts.start) && !x.id)]
    const prevItems = keepP.filter(x => visits.indexOf(x.v) < visits.indexOf(v)).sort(chrono), prev = prevItems[prevItems.length - 1]
    const load = prev ? prevItems.filter(x => x.d === prev.d).reduce((s, x) => s + x.e - x.s, 0) : 0
    const part = solveVisit(c, p, v, base.anchors[p], prev, m, load)
    return part && [...others, ...keepP.filter(x => x.v !== v), ...part]   // part ja inclou les cites començades (fixes)
  }
  const l1best = options[0]?.plan.xs
  for (const m of ['compact', 'fast']) {
    const name = m === 'compact' ? ' (concentrar dies)' : ' (al més aviat)'
    if (l1best) for (const p of persons) for (const v of new Set(byPerson[p].map(x => x.v)))
      add('Reorganitzar la visita ' + v + ' de ' + p + name, mk(l2(l1best, p, v, m) || []), 2)
    let acc = fixed
    for (const p of persons) for (const v of new Set(byPerson[p].map(x => x.v))) acc = acc && l2(acc, p, v, m)
    if (acc) add('Reorganitzar les visites afectades' + name, mk(acc), 2)
  }
  // Nivell 3 (encadenat per persona): reorganitzar la visita i, si no n'hi ha prou, replanificar
  // l'itinerari pendent de la persona (pot canviar D0). Les cites començades queden fixes.
  const l3 = (accXs, p) => {
    const others = accXs.filter(x => x.p !== p), done = base.xs.filter(x => x.p === p && startedBy(x, opts.start))
    const c = context(opts)
    for (const z of others) if (!z.id) book(c, z)
    c.locks = [...c.locks, ...done.filter(x => !x.id)]
    const r = planPerson(c, p, mode)
    return r.path && { xs: [...others, ...r.path], d0: r.d0 }
  }
  if (!options.length) {
    let acc = fixed, anchors = { ...base.anchors }
    for (const p of persons) {
      let next = acc
      for (const v of new Set(byPerson[p].map(x => x.v))) next = next && l2(next, p, v, mode)
      if (!next) { const r = l3(acc, p); if (r) { next = r.xs; anchors[p] = r.d0 } }
      acc = next
      if (!acc) break
    }
    if (acc) add('Replanificar els itineraris afectats', { ...mk(acc), anchors }, 3)
  }
  options.sort((a, b) => a.impact.moved.length - b.impact.moved.length || a.impact.dDays - b.impact.dDays || a.impact.delay - b.impact.delay)
  const top = options.slice(0, 3)
  const diagnosis = top.length ? null : diagnoseRepair(opts, base, affected)
  return { opts, affected, options: top, diagnosis }
}

// Reprogramació global com a últim recurs (mou altres participants): només per comparar.
function globalReplan(base, opts, mode = 'compact') {
  const done = base.xs.filter(x => startedBy(x, opts.start) && !x.id)
  const o = { ...opts, doneLocks: done }
  const q = plan(base.code, mode, o)
  q.prior = base.xs.map(sig)
  return q
}

// ---------- Diagnòstic: inviable demostrat o no trobat ----------
// Relaxació: s'ignoren els altres participants. Si fins i tot així no hi ha cap franja, la
// inviabilitat queda demostrada amb les dades. Si la relaxació té solució, només podem dir que la
// cerca no l'ha trobada (pot caldre moure altres participants o un solver exhaustiu).
function windowDays(c, p, lo, hi) {
  const out = []
  for (let d = Math.max(lo, Math.floor(c.start / 1440)); d <= hi; d++) if (availOn(c, p, d).length && c.free[d]) out.push(d)
  return out
}
function capacity(c, p, days) {
  const maxDay = +people[p].max_min_actius_dia
  return days.reduce((s, d) => s + Math.min(maxDay, availOn(c, p, d).reduce((t, [a, b]) => t + b - a, 0)), 0)
}
function anySlot(c, p, v, a, days) { return days.some(d => slot(c, p, v, a, d, 0)) }
function diagnosePerson(opts, p) {
  const c = context(opts), A = PROTOCOL.anchor, reasons = []
  for (let d0 = day(people[p].d0_min); d0 <= day(people[p].d0_max); d0++) {
    let why = null
    if (!availOn(c, p, d0).length) why = 'la persona no està disponible aquell dia i l’administració basal ha de ser el mateix D0'
    for (const v of visits) {
      if (why) break
      const vv = visitOf[v], days = windowDays(c, p, d0 + +vv.dia_min, d0 + +vv.dia_max)
      const req = needed(p, v), total = req.reduce((s, a) => s + dur(a), 0), cap = capacity(c, p, days)
      if (total > cap) { why = 'la visita ' + vv.nom + ' necessita ' + total + ' min actius i entre ' + date(d0 + +vv.dia_min) + ' i ' + date(d0 + +vv.dia_max) + ' la persona només en té ' + cap; break }
      for (const a of req) {
        const ds = v === A.visit && a === A.activity ? days.filter(d => d === d0) : v === A.visit && A.before.includes(a) ? days.filter(d => d <= d0) : days
        if (!anySlot(c, p, v, a, ds)) { why = 'cap franja per a ' + activities[a].activity_id + ' (' + activities[a].nom + ') entre ' + date(d0 + +vv.dia_min) + ' i ' + date(d0 + +vv.dia_max) + ', ni tan sols sense altres participants'; break }
      }
    }
    reasons.push({ d0, why })
  }
  return { p, proven: reasons.every(r => r.why), reasons }
}
function diagnose(q) {
  return q.issues.map(i => diagnosePerson(optsOf(q), i.p))
}
function diagnoseRepair(opts, base, affected) {
  const out = []
  for (const { x } of affected) {
    const c = context(opts), v = visitOf[x.v], d0 = base.anchors[x.p]
    const days = windowDays(c, x.p, d0 + +v.dia_min, d0 + +v.dia_max)
    const exists = anySlot(c, x.p, x.v, x.a, days)
    out.push({ x, proven: !exists, why: exists ? 'Hi ha franges lliures a la finestra, però cap encaixa sense moure altres cites. Cal una replanificació més àmplia o decisió de coordinació.' : 'Cap franja de ' + activities[x.a].nom + ' entre ' + date(d0 + +v.dia_min) + ' i ' + date(d0 + +v.dia_max) + ' amb la persona disponible, ni tan sols sense altres participants (inviable demostrat amb el D0 actual).' })
  }
  return out
}
