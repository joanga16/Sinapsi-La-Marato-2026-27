// validate.js — Comprovació completa d'una agenda (R01–R12). No genera candidats: només verifica.
// Comparteix amb el motor la lectura de dades (context, needed, pairs); per això hi ha un segon
// validador escrit des de zero en Python (verificacio/validador_independent.py) que llegeix els CSV.
const key = x => [x.p, x.v, x.a].join('-')
const sig = x => [key(x), x.d, x.s, x.e, ...x.r].join('|')
const optsOf = q => q.opts || scenarioOptions(q.code)

// Retorna una llista d'errors llegibles. Llista buida = agenda vàlida segons R01–R12.
function audit(plan, c = context(optsOf(plan))) {
  const { xs, anchors } = plan, errors = [], busy = {}, load = {}
  const prior = new Set(plan.prior || [])          // cites ja validades abans d'aquest canvi
  const check = (ok, k) => { if (!ok) errors.push(k) }
  const M = PROTOCOL.marginMin
  // R10: les reserves inicials no cancel·lades es conserven exactament.
  for (const x of c.locks) check(xs.some(y => y.id === x.id && sig(y) === sig(x)), x.id + ' reserva confirmada perduda o modificada')
  const sorted = [...xs].sort(chrono)
  for (const x of sorted) {
    const { p, d, s, e, r, a } = x, k = key(x)
    const done = d * 1440 + e <= c.start                         // ja realitzada en el moment de l'avís
    // R09: disponibilitat de la persona (i acompanyant, que comparteix franges).
    if (!(done && prior.has(sig(x)))) check(availOn(c, p, d).some(([h0, h1]) => s >= h0 && e <= h1), k + ' fora de disponibilitat')
    check(e - s === dur(a), k + ' durada')
    check(pairs[a].some(t => t.join() === r.join()), k + ' grups de recursos')
    check(!closures.has(d), k + ' tancament')
    // No es pot programar res nou abans de l'avís de la incidència.
    if (x.id) check(initial.some(y => sig(y) === sig(x) && y.id === x.id), k + ' reserva inicial alterada')
    else if (!prior.has(sig(x))) check(d * 1440 + s >= c.start, k + ' programada en el passat')
    for (const id of r) {
      // R07: tota reserva nova ha de cabre en FREE, inclòs el marge posterior de 10 min.
      if (!x.id && !(done && prior.has(sig(x)))) check(c.free[d]?.[id]?.some(([l, u]) => l <= s && u >= e + M), k + ' fora de FREE ' + id)
      check((busy[id + '@' + d] ?? -1) <= s, k + ' solapament ' + id)
      busy[id + '@' + d] = Math.max(busy[id + '@' + d] ?? -1, e + M)
    }
    load[p + '@' + d] = (load[p + '@' + d] || 0) + e - s
    check(load[p + '@' + d] <= +people[p].max_min_actius_dia, k + ' màxim diari')
  }
  for (const p of ids) {
    const all = sorted.filter(x => x.p === p), d0 = anchors[p]
    if (d0 == null) { check(all.every(x => x.id || (prior.has(sig(x)) && x.d * 1440 + x.e <= c.start)) && plan.issues.some(i => i.p === p), p + ' incomplet sense declarar'); continue }
    check(d0 >= day(people[p].d0_min) && d0 <= day(people[p].d0_max), p + ' D0 fora de rang')
    for (let i = 1; i < all.length; i++) {
      const x = all[i - 1], y = all[i]
      check(x.d !== y.d || y.s >= x.e + gap(x, y), key(y) + ' trasllat o descans')        // R07/R08
      check(visits.indexOf(x.v) <= visits.indexOf(y.v), p + ' ordre de visites')             // R12
    }
    check(all[0]?.a === PROTOCOL.consent, p + ' consentiment no és el primer')               // R01
    for (const v of D.visites) {
      const id = v.visit_id, parts = all.filter(x => x.v === id), a = index(parts, 'a'), label = p + ' ' + id
      if (parts.map(x => x.a).sort().join() !== needed(p, id).sort().join()) { errors.push(label + ' SoA incomplet o sobrer'); continue }
      check(parts.every(x => x.d >= d0 + +v.dia_min && x.d <= d0 + +v.dia_max), label + ' finestra')       // R02
      check(parts[parts.length - 1].a === PROTOCOL.close, label + ' tancament no és l\'últim')              // R03
      for (const [u, w] of PROTOCOL.precedence) if (a[u] && a[w]) check(chrono(a[u], a[w]) < 0, label + ' A' + two(u) + ' abans de A' + two(w))
      const A = PROTOCOL.anchor
      if (id === A.visit && a[A.activity]) check(a[A.activity].d === d0, label + ' administració fora de D0')
      for (const [g, list] of Object.entries(PROTOCOL.gates[id] || {})) {                                    // R04/R05/R09
        if (!a[g]) continue
        let ready = -Infinity
        for (const src of list) if (a[src]) {
          const R = PROTOCOL.reports[src]
          ready = Math.max(ready, (a[src].d + R.days + reportDelay(c, p, id, src)) * 1440 + R.at)
        }
        check(a[g].d * 1440 + a[g].s >= ready, label + ' informes no disponibles')
      }
      for (const [u, w] of PROTOCOL.differentDays) if (a[u] && a[w]) check(a[u].d !== a[w].d, label + ' PET el mateix dia')  // R06
    }
  }
  return errors
}

// Exportació CSV comuna a la web i a les proves (mateix format que llegeix el validador Python).
const CSV_HEAD = ['cita_id', 'participant', 'visita', 'activitat', 'data', 'inici', 'fi', 'recursos', 'estat', 'escenari', 'D0']
function planRows(q, status = () => 'Proposta', filter = () => true) {
  return [CSV_HEAD, ...q.xs.filter(filter).map(x => [x.id || '', x.p, x.v, activities[x.a].activity_id, iso(x.d), hm(x.s), hm(x.e),
    x.r.join('+'), status(x), q.code, q.anchors[x.p] != null ? iso(q.anchors[x.p]) : ''])]
}
const toCsv = rows => '﻿' + rows.map(r => r.join(',')).join('\r\n') + '\r\n'
