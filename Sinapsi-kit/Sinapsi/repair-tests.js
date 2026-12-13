// Proves de la reprogramació local i de les fronteres del marge.
const assert = require('node:assert/strict'), fs = require('node:fs')
const base = plan('BASE', 'compact')
// E01 equivalent sobre l'agenda validada: RM01 bloquejada dt. 2/2 09:00–13:00, avís dl. 1/2 12:00.
const inc = { kind: 'block', target: 'RM01', d: 1, s: 540, e: 780, notice: 720 }
const r = repair(base, inc)
assert.deepEqual(r.affected.map(a => key(a.x)).sort(), ['P001-S-5', 'P003-S-5'])
assert(r.options.length >= 1)
const best = r.options[0]
assert.equal(best.impact.moved.length, 2); assert.deepEqual(best.impact.people.sort(), ['P001', 'P003'])
assert.equal(audit(best.plan).length, 0)
const rm = best.plan.xs.find(x => key(x) === 'P001-S-5'); assert.equal(hm(rm.s) + '-' + hm(rm.e), '08:00-08:50')
assert(best.plan.xs.some(x => x.id === 'AP001'), 'AP001 realitzada es conserva')
assert(!best.plan.xs.some(x => x.id === 'AP002'), 'AP002 anul·lada')
const desDeZero = plan('E01', 'compact'), moved1 = impactOf(base.xs, desDeZero.xs).moved.length
console.log('E01 sobre agenda validada: replanificar des de zero mou', moved1, 'cites; la reprogramació local en mou', best.impact.moved.length)
assert(moved1 > 50)
// Frontera: sobre el pla reparat, RM 08:00–08:50 (+10 = 09:00). Bloqueig a les 09:00 → no afectada.
const fixedPlan = { ...best.plan }
assert(!affectedBy(fixedPlan, { kind: 'block', target: 'RM01', d: 1, s: 540, e: 780, notice: 720 }).some(a => key(a.x) === 'P001-S-5'))
// Bloqueig a les 08:55 → el marge se solapa 5 min → afectada.
assert(affectedBy(fixedPlan, { kind: 'block', target: 'RM01', d: 1, s: 535, e: 780, notice: 720 }).some(a => key(a.x) === 'P001-S-5'))
// Bloquejar el grup sencer RM (equip) o la sala també detecta l'afectació.
assert(affectedBy(base, { kind: 'block', target: 'SALA_RM', d: 1, s: 540, e: 600, notice: 0 }).some(a => key(a.x) === 'P001-S-5'))
// Exportació per al validador Python (prova creuada a test.sh).
fs.mkdirSync('sortida', { recursive: true })
fs.writeFileSync('sortida/agenda_validada_base.csv', toCsv(planRows(base)))
fs.writeFileSync('sortida/agenda_reparada_RM01.csv', toCsv(planRows(best.plan)))
// Absència d'un participant el dia D0: cal canviar D0 (nivell 3) i continua sent vàlid.
const p5 = base.xs.find(x => x.p === 'P005' && x.v === 'B' && x.a === 9)
const ra = repair(base, { kind: 'absence', p: 'P005', d: p5.d, s: 0, e: 1440, notice: 0 })
assert(ra.options.length && ra.options.every(o => !audit(o.plan).length))
assert(ra.options[0].plan.anchors.P005 !== base.anchors.P005)
assert(ra.options[0].impact.people.every(p => p === 'P005'), 'no afecta altres participants')
// Neuròleg absent un dia: alternatives vàlides.
const rn = repair(base, { kind: 'block', target: 'NEU01', d: 15, s: 480, e: 900, notice: 14 * 1440 + 600 })
assert(rn.options.length && rn.options.every(o => !audit(o.plan).length))
// PET bloquejat dues setmanes: sense alternativa local; diagnòstic distingeix demostrat / no trobat.
const rp = repair(base, { kind: 'block', target: 'PET', d: 14, d2: 27, s: 480, e: 840, notice: 13 * 1440 })
assert.equal(rp.options.length, 0); assert(rp.diagnosis.some(d => d.proven)); assert(rp.diagnosis.some(d => !d.proven))
const g = globalReplan(base, rp.opts); assert.deepEqual(audit(g), [])
// Sol·licitud de canvi d'una cita de selecció de P002: alternatives que no mouen ningú més.
const x2 = base.xs.find(x => x.p === 'P002' && x.v === 'S' && x.a === 2)
const rm2 = repair(base, { kind: 'move', key: key(x2), notice: 0 })
assert(rm2.options.length); assert(rm2.options.every(o => !audit(o.plan).length))
assert(!rm2.options[0].plan.xs.some(y => sig(y) === sig(x2)), 'la nova hora no és la mateixa')
// Cap alternativa pot moure una cita començada abans de l'avís (realitzada o en curs).
const noStartedMoved = (r, inc) => r.options.every(o => o.impact.moved.every(m => !m.from || m.from.d * 1440 + m.from.s >= inc.notice))
for (const inc2 of [inc, { kind: 'block', target: 'NEU01', d: 15, s: 480, e: 900, notice: 14 * 1440 + 600 }, { kind: 'block', target: 'RM01', d: 1, s: 535, e: 780, notice: 720 }]) {
  const rr = repair(base, inc2); assert(rr.options.length); assert(noStartedMoved(rr, inc2)); assert(rr.options.every(o => !audit(o.plan).length))
}
// E03 sobre l'agenda validada (PET01 tot el dimecres 3/2): sense alternativa local; la global és vàlida.
const r3 = repair(base, { kind: 'block', target: 'PET01', d: 2, s: 480, e: 840, notice: 480 })
assert.equal(r3.options.length, 0); const g3 = globalReplan(base, r3.opts); assert.deepEqual(audit(g3), []); assert.equal(g3.issues.length, 0)
console.log('E03 sobre agenda validada: sense alternativa local; replanificació global vàlida movent', impactOf(base.xs, g3.xs).moved.length, 'cites')
// Franja extraordinària autoritzada (PET dijous 4/2 08:00–10:10): torna a haver-hi alternatives locals.
const incX = { kind: 'block', target: 'PET01', d: 2, s: 480, e: 840, notice: 480, extra: [{ d: 3, r: 'PET01', s: 480, e: 610 }, { d: 3, r: 'PET_SALA', s: 480, e: 610 }] }
const rx = repair(base, incX)
assert(rx.options.length); assert(rx.options.every(o => !audit(o.plan).length))
assert(rx.options[0].impact.moved.length < impactOf(base.xs, g3.xs).moved.length)
assert(rx.options[0].plan.xs.some(x => x.d === 3 && x.r.includes('PET01')), 'fa servir la franja extraordinària')
fs.writeFileSync('sortida/agenda_reparada_PET_franja.csv', toCsv(planRows(rx.options[0].plan)))
console.log('PET 3/2 amb franja extraordinària el 4/2: alternativa local que mou', rx.options[0].impact.moved.length, 'cites (sense franja, la global en movia', impactOf(base.xs, g3.xs).moved.length + ')')
console.log('Proves de reprogramació superades')
