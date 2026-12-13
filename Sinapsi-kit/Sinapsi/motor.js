// motor.js — Dades normalitzades, context d'escenari i cerca constructiva.
// Convencions: dia = dies naturals des del dilluns 2027-02-01 (dia 0). Minuts des de mitjanit.
// Una franja és [inici, fi). Una cita x = {p, v, a, d, s, e, r:[recurs grup1, recurs grup2], id?}.
// Depèn de: data.js (D, generat dels CSV) i protocol.js (PROTOCOL).

// ---------- 1. Temps i índexs ----------
const origin = Date.UTC(2027, 1, 1)
const day = s => Math.round((Date.parse(s.slice(0, 10)) - origin) / 86400000)
const iso = d => new Date(origin + d * 86400000).toISOString().slice(0, 10)
const min = s => +s.slice(0, 2) * 60 + +s.slice(3, 5)
const two = n => String(n).padStart(2, '0')
const hm = t => two(Math.floor(t / 60)) + ':' + two(t % 60)
const weekdayIso = d => ((d % 7) + 7) % 7 + 1          // dia 0 és dilluns → 1
const index = (xs, k) => Object.fromEntries(xs.map(x => [x[k], x]))
const months = 'gener febrer març abril maig juny juliol agost setembre octubre novembre desembre'.split(' ')
const weekdays = 'Dilluns Dimarts Dimecres Dijous Divendres Dissabte Diumenge'.split(' ')
const dt = d => new Date(origin + d * 86400000), num = d => dt(d).getUTCDate(), month = d => months[dt(d).getUTCMonth()]
const date = d => num(d) + ' ' + month(d).slice(0, 3) + '.'

const people = index(D.participants, 'participant_id')
// Ordre de processament explícit: per D0 mínim i identificador (abans depenia de l'ordre del CSV).
const ids = Object.keys(people).sort((a, b) => day(people[a].d0_min) - day(people[b].d0_min) || a.localeCompare(b))
const resources = index(D.recursos, 'resource_id')
const activities = [null, ...D.activitats]              // activities[5] és A05
const actNum = id => +id.slice(1)
const visits = D.visites.map(v => v.visit_id)
const visitOf = index(D.visites, 'visit_id')
const closures = new Set(D.tancaments.map(t => day(t.data)))
const initial = D.cites_inicials.map(x => ({
  p: x.participant_id, v: x.visit_id, a: actNum(x.activity_id), d: day(x.data), s: min(x.inici), e: min(x.fi),
  r: x.resource_ids.split(';'), id: x.appointment_id
}))
const chrono = (x, y) => x.d - y.d || x.s - y.s
const building = x => resources[x.r[1]].edifici        // el segon grup és sempre l'espai
const dur = a => +activities[a].durada_min
// R08: es pren el màxim entre descans i trasllat, no la suma.
const gap = (x, y) => Math.max(PROTOCOL.restAfter[x.a] || 0,
  building(x) !== building(y) ? PROTOCOL.transfer.cross : PROTOCOL.transfer.same)
// Activitats requerides per participant i visita (X, i O si està activada).
const needed = (p, v) => D.schedule_of_activities
  .filter(x => x[v] === 'X' || (x[v] === 'O' && PROTOCOL.conditional(people[p])))
  .map(x => actNum(x.activity_id))
// Parells de recursos admissibles: un de cada grup simultani.
const pairs = activities.map(x => {
  if (!x) return []
  const [a, b] = x.grups_simultanis.split(';').map(g => Object.keys(resources).filter(k => resources[k].group_id === g))
  return a.flatMap(i => b.map(j => [i, j]))
})
const groupMembers = g => Object.keys(resources).filter(k => resources[k].group_id === g || k === g)

// ---------- 2. Escenaris: incidencies.csv → opcions genèriques ----------
// Cap escenari té codi propi al motor. Cada fila es tradueix a blocs, cancel·lacions, absències,
// retards d'informe o disponibilitat substituïda. Interpretacions documentades a docs/ALGORISME.md.
const WEEKDAYS = { dilluns: 1, dimarts: 2, dimecres: 3, dijous: 4, divendres: 5, dissabte: 6, diumenge: 7 }
function scenarioOptions(code) {
  const opts = { code, blocks: [], cancel: [], unavailable: [], delays: [], hours: {}, start: -1440, extra: [] }
  const e = D.incidencies.find(x => x.scenario_id === code)
  if (!e) return opts
  opts.start = day(e.trigger_at) * 1440 + min(e.trigger_at.slice(11))
  if (e.type.startsWith('BLOCK')) {
    const dates = e.data_o_periode.split('/')
    opts.blocks.push({ target: e.target_id, from: day(dates[0]), to: day(dates[dates.length - 1]), s: min(e.inici), e: min(e.fi), label: code })
    if (e.reference) opts.cancel.push(e.reference)
  } else if (e.type === 'CANCEL_APPOINTMENT') {
    // Interpretació: la persona no pot venir a la franja cancel·lada; es replanifica la cita.
    opts.cancel.push(e.reference)
    opts.unavailable.push({ p: e.target_id, d: day(e.data_o_periode), s: min(e.inici), e: min(e.fi) })
  } else if (e.type === 'RESULT_DELAY') {
    const n = +(e.accio.match(/(\d+)\s*dies/) || [0, 0])[1]
    opts.delays.push({ p: e.target_id, v: /selecci/i.test(e.accio) ? 'S' : null, a: actNum(e.reference), days: n })
  } else if (e.type === 'LIMIT_AVAILABILITY') {
    const text = e.accio.toLowerCase(), m = text.match(/(\d\d:\d\d)-(\d\d:\d\d)/), h = {}
    for (const [name, n] of Object.entries(WEEKDAYS)) if (text.includes(name)) h[n] = [min(m[1]), min(m[2])]
    opts.hours[e.target_id] = h
  }
  return opts
}
// Fusiona opcions: base d'un escenari + incidències configurades sobre una agenda validada.
function mergeOptions(base, more) {
  return {
    code: base.code, blocks: [...base.blocks, ...(more.blocks || [])], cancel: [...base.cancel, ...(more.cancel || [])],
    unavailable: [...base.unavailable, ...(more.unavailable || [])], delays: [...base.delays, ...(more.delays || [])],
    hours: { ...base.hours, ...(more.hours || {}) }, start: Math.max(base.start, more.start ?? -1440),
    extra: [...(base.extra || []), ...(more.extra || [])]
  }
}

// ---------- 3. Context: franges lliures per dia i recurs ----------
const subtract = (slots, s, e) => slots.flatMap(([l, h]) => [[l, Math.min(h, s)], [Math.max(l, e), h]]).filter(([l, h]) => l < h)
function blocksFor(opts, r, d) {
  return opts.blocks.filter(b => d >= b.from && d <= b.to && (b.target === r || b.target === resources[r].group_id))
}
function context(opts) {
  if (typeof opts === 'string') opts = scenarioOptions(opts)
  const free = {}, hours = {}
  for (const x of D.calendaris_2027) {
    const d = day(x.data), r = x.resource_id
    if (d < 0 || x.status === 'BUSY') continue
    if (x.status === 'RESERVED' && !opts.cancel.includes(x.reference)) continue   // cancel·lada → s'allibera
    let slots = [[min(x.inici), min(x.fi)]]
    for (const b of blocksFor(opts, r, d)) slots = subtract(slots, b.s, b.e)
    ;(free[d] ??= {})[r] ??= []
    free[d][r].push(...slots)
  }
  // Franges extraordinàries autoritzades (what-if "ampliar capacitat"): s'afegeixen com a FREE.
  for (const x of opts.extra || []) ((free[x.d] ??= {})[x.r] ??= []).push([x.s, x.e])
  for (const x of D.disponibilitat_participants) (hours[x.participant_id] ??= {})[x.dia_setmana_iso] = [min(x.inici), min(x.fi)]
  for (const [p, h] of Object.entries(opts.hours)) hours[p] = h
  // Reserves que no es poden moure: inicials no cancel·lades i cites ja realitzades.
  const locks = [...initial.filter(x => !opts.cancel.includes(x.id)), ...(opts.doneLocks || [])]
  return { free, hours, locks, opts, code: opts.code, start: opts.start }
}
// Disponibilitat d'una persona un dia concret: horari setmanal menys absències puntuals.
function availOn(c, p, d) {
  const h = c.hours[p]?.[weekdayIso(d)]
  if (!h || closures.has(d)) return []
  let slots = [[h[0], h[1]]]
  for (const u of c.opts.unavailable) if (u.p === p && u.d === d) slots = subtract(slots, u.s, u.e)
  return slots
}
const reportDelay = (c, p, v, a) => c.opts.delays.filter(x => x.p === p && x.a === a && (!x.v || x.v === v)).reduce((s, x) => s + x.days, 0)

// Reserva: cada recurs queda ocupat [inici, fi + marge).
function book(c, x) {
  for (const r of x.r) c.free[x.d][r] = subtract(c.free[x.d][r], x.s, x.e + PROTOCOL.marginMin)
}
// Primera franja ≥ t on la persona i un parell de recursos estan lliures alhora (intersecció).
function slot(c, p, v, a, d, t) {
  const f = c.free[d], hs = availOn(c, p, d), len = dur(a), M = PROTOCOL.marginMin
  if (!f || !hs.length) return
  let best
  for (const r of pairs[a]) for (const [l, u] of f[r[0]] || []) for (const [i, j] of f[r[1]] || []) for (const [h0, h1] of hs) {
    const s = Math.max(l, i, t, h0, c.start - d * 1440), e = s + len
    if (e <= h1 && e + M <= Math.min(u, j) && (!best || s < best.s)) best = { p, v, a, d, s, e, r }
  }
  return best
}

// ---------- 4. Mètriques (recalculades sempre a partir de les cites) ----------
function metrics(xs) {
  const days = new Set(), last = {}
  let wait = 0, cross = 0
  for (const x of [...xs].sort(chrono)) {
    const k = x.p + '/' + x.d, y = last[k]
    days.add(k)
    if (y) { wait += x.s - y.e; if (building(x) !== building(y)) cross++ }
    last[k] = x
  }
  const ends = {}
  for (const x of xs) ends[x.p] = Math.max(ends[x.p] ?? -1e9, x.d)
  const e = Object.values(ends)
  return { days: days.size, wait, cross, endAvg: e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0 }
}

// ---------- 5. Cerca per visita ----------
// Per a cada plantilla d'ordre i dia d'inici, col·loca cada activitat a la primera franja vàlida
// (first-fit) i es queda la seqüència completa amb menys cost. prevLoad = minuts actius que la
// persona ja té el dia de l'última cita de la visita anterior (correcció respecte de la versió inicial: abans es posava a 0).
function solveVisit(c, p, v, d0, prev, mode, prevLoad = 0) {
  const visit = visitOf[v], lo = Math.max(0, d0 + +visit.dia_min, prev?.d ?? 0), hi = d0 + +visit.dia_max
  const required = needed(p, v), fixed = c.locks.filter(x => x.p === p && x.v === v)
  const gates = PROTOCOL.gates[v] || {}, gating = new Set(Object.values(gates).flat())
  const A = PROTOCOL.anchor, maxDay = +people[p].max_min_actius_dia
  let score = Infinity, best
  for (const pat of PROTOCOL.templates[v] || PROTOCOL.templates.default) {
    const seq = [...pat.split('').map(Number), PROTOCOL.close].filter(a => required.includes(a))
    const lastFirst = fixed.length && fixed[0].a === PROTOCOL.consent ? lo : hi
    for (let first = lo; first <= lastFirst; first++) {
      const xs = [], placed = {}
      let last = prev, active = prevLoad, report = 0, reportAt = 0, days = 0, wait = 0, cross = 0, x
      for (const a of seq) {
        const lock = fixed.find(y => y.a === a)
        x = null
        let low = Math.max(first, last?.d ?? 0, gates[a] ? report : 0, v === A.visit && a === A.activity ? d0 : 0)
        for (const [g, h] of PROTOCOL.differentDays) if (a === h && placed[g]) low = Math.max(low, placed[g].d + 1)
        const high = Math.min(hi, v === A.visit && [...A.before, A.activity].includes(a) ? d0 : hi)
        for (let d = low; d <= high; d++) {
          if (lock && lock.d !== d) continue
          const same = last?.d === d
          if ((same ? active : 0) + dur(a) > maxDay) continue
          let t = same ? last.e + gap(last, { a: 0, r: pairs[a][0] }) : 480
          if (gates[a] && d === report) t = Math.max(t, reportAt)
          x = lock ? (lock.s >= t ? lock : null) : slot(c, p, v, a, d, t)
          if (!x) continue
          // Si es reutilitza el mateix recurs, el marge de 10 min encara no està descomptat.
          if (same && x.s < last.e + PROTOCOL.marginMin && x.r.some(r => last.r.includes(r))) {
            x = lock ? null : slot(c, p, v, a, d, last.e + PROTOCOL.marginMin)
            if (!x) continue
          }
          if (same) { wait += x.s - last.e; cross += +(building(x) !== building(last)) }
          else { days++; active = 0 }
          active += x.e - x.s
          placed[a] = x
          if (gating.has(a)) {
            const R = PROTOCOL.reports[a], rd = d + R.days + reportDelay(c, p, v, a)
            if (rd > report || (rd === report && R.at > reportAt)) { report = rd; reportAt = R.at }
          }
          xs.push(x); last = x; break
        }
        if (!x) break
      }
      if (xs.length !== required.length) continue
      const cost = mode === 'fast' ? last.d * 2000 + last.e + days * 60 + wait : days * 2000 + wait + cross * 15 + last.d
      if (cost < score) { score = cost; best = xs }
    }
  }
  return best
}

// Itinerari complet d'una persona: prova D0 dins del rang; per a cada D0, visita a visita.
function planPerson(c, p, mode) {
  const person = people[p], pref = day(person.d0_preferit)
  const dates = []
  for (let d = day(person.d0_min); d <= day(person.d0_max); d++) dates.push(d)
  if (mode !== 'fast') dates.sort((a, b) => Math.abs(a - pref) - Math.abs(b - pref))
  let failed = visits[0]
  for (const d0 of dates) {
    if (!availOn(c, p, d0).length || !c.free[d0]) continue
    const path = []
    for (const v of visits) {
      const prev = path[path.length - 1]
      const load = prev ? path.filter(x => x.d === prev.d).reduce((s, x) => s + x.e - x.s, 0) : 0
      const part = solveVisit(c, p, v, d0, prev, mode, load)
      if (!part) { if (visits.indexOf(v) > visits.indexOf(failed)) failed = v; break }
      path.push(...part)
    }
    if (path[path.length - 1]?.v === visits[visits.length - 1]) return { d0, path }
  }
  return { failed }
}

function planOrder(opts, order, mode) {
  const c = context(opts), xs = [], anchors = {}, issues = []
  for (const p of order) {
    const r = planPerson(c, p, mode)
    if (r.path) {
      anchors[p] = r.d0; xs.push(...r.path)
      for (const x of r.path) if (!x.id) book(c, x)
    } else {
      issues.push({ p, v: r.failed })
      xs.push(...c.locks.filter(x => x.p === p))
    }
  }
  return { code: opts.code, mode, opts, xs: xs.sort(chrono), anchors, issues, order }
}

// Planificació global. Novetat respecte de la versió inicial: si algú queda sense agenda, es torna a provar posant
// primer els participants que han fallat (com a molt 12 intents). Es queda el millor resultat:
// menys participants pendents i, després, menys dies presencials. No és retrocés complet.
function plan(code = 'BASE', mode = 'compact', opts = scenarioOptions(code)) {
  let order = [...ids], best = null
  const seen = new Set()
  for (let attempt = 0; attempt < 12 && !seen.has(order.join()); attempt++) {
    seen.add(order.join())
    const r = planOrder(opts, order, mode)
    const m = metrics(r.xs).days
    if (!best || r.issues.length < best.issues.length || (r.issues.length === best.issues.length && m < metrics(best.xs).days)) best = r
    if (!r.issues.length) break
    const failed = r.issues.map(i => i.p)
    order = [...failed, ...order.filter(p => !failed.includes(p))]
  }
  best.attempts = seen.size
  return best
}
