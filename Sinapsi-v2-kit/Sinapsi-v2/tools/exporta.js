// Ús: cat data.js protocol.js motor.js validate.js tools/exporta.js | node - CARPETA
const fs = require('node:fs'), out = process.argv[2] || 'sortida'
fs.mkdirSync(out, { recursive: true })
const resum = [['escenari', 'estrategia', 'activitats', 'itineraris_complets', 'pendents', 'dies_presencials', 'minuts_entre_cites', 'canvis_edifici', 'dia_final_mitja', 'errors_validador_js']]
for (const code of ['BASE', ...D.incidencies.map(x => x.scenario_id)]) for (const mode of ['compact', 'fast']) {
  const q = plan(code, mode), m = metrics(q.xs)
  fs.writeFileSync(`${out}/agenda_${code}_${mode}.csv`, toCsv(planRows(q, x => x.id ? 'Confirmada' : 'Proposta')))
  resum.push([code, mode, q.xs.length, Object.keys(q.anchors).length, q.issues.map(i => i.p + ':' + i.v).join(' '), m.days, m.wait, m.cross, m.endAvg.toFixed(1), audit(q).length])
}
fs.writeFileSync(`${out}/resum_estrategies.csv`, toCsv(resum))
console.log(resum.map(r => r.join('\t')).join('\n'))
