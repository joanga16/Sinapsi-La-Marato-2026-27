// protocol.js — Regles específiques de NEURO-RUTA 02 v2.1 que NO venen als CSV.
// Els CSV donen durades, grups de recursos, finestres, SoA, participants i calendaris.
// Aquí hi ha les dependències que el protocol (PDF) descriu en text i que el motor i el
// validador necessiten en forma estructurada. Per afegir un altre estudi cal un altre objecte
// com aquest (vegeu docs/ADAPTABILITAT.md). Cap altre fitxer conté codis d'activitat fixos
// tret de les plantilles d'ordre, que són una heurística de cerca i no una regla.
const PROTOCOL = {
  id: 'NEURO-RUTA-02',
  version: '2.1',
  consent: 1,                 // R01: A01 és la primera activitat de recerca
  close: 10,                  // R03: A10 és l'última activitat de cada visita
  marginMin: 10,              // R07: marge posterior per recurs
  restAfter: { 4: 15 },       // R08: descans posterior a A04
  transfer: { same: 5, cross: 15 }, // R08: trasllat entre sales; es pren el màxim amb el descans
  // R04/R05/R09: informes. Una activitat "gated" només pot començar quan l'informe és disponible.
  reports: { 3: { days: 2, at: 480 }, 5: { days: 1, at: 480 }, 6: { days: 1, at: 480 } },
  gates: { S: { 8: [3, 5, 6] }, W8: { 8: [5] }, W16: { 8: [5] } },
  // R03/R05: precedències dins de cada visita (a abans de b), si totes dues hi són.
  precedence: [[3, 2], [2, 8], [8, 9]],
  // R02: A09 de la basal exactament el dia D0; les activitats que la precedeixen, com a molt D0.
  anchor: { visit: 'B', activity: 9, before: [3, 2, 8] },
  // R06: PET amiloide i PET tau en dies diferents (el motor posa A07 després de A06).
  differentDays: [[6, 7]],
  // R06: activitat condicional activada si el participant accepta i és elegible.
  conditional: p => p.accepta_tau === 'YES' && p.elegible_tau === 'YES',
  // Heurística de cerca (no és una regla): ordres topològics admissibles a provar per visita.
  templates: {
    S: ['13564278', '13546278', '15362478', '15632478', '13654278', '13425678', '13245678', '15342678',
        '13562748', '15362487', '16354278', '13562487', '15673248', '15634287', '13256487', '13524687'],
    B: ['32894', '34289', '32489', '43289', '32849'],
    W8: ['53289', '35289', '32589'],
    W16: ['53289', '35289', '32589'],
    W12: ['32894', '34289', '32489', '43289', '32849'],
    W24: ['53427', '73542', '34257', '53247', '75324', '57324', '32457', '43257'],
    default: ['3289']
  }
}
