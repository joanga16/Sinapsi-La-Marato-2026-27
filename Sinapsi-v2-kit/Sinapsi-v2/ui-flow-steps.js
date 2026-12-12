// Comprova que tots els onclick generats són JavaScript vàlid.
function verify() { for (const n of [root, modal, dom.head]) for (const [, code] of (n.innerHTML || '').matchAll(/on(?:click|change)="([^"]*)"/g)) new Function(code) }
const setv = (o) => { for (const [k, v] of Object.entries(o)) document.getElementById(k).value = v }
resetNow(); verify()
for (let i = 0; i < 6; i++) { go(i); verify() }
// 1. Validació humana de la proposta base.
assert(!approved); review(); verify(); setv({ actor: 'Coordinadora Demo', reason: 'Validació inicial' }); approve()
assert(approved && version === 1 && log.length === 1)
approve(); assert.equal(version, 1, 'no es pot aplicar dues vegades')
// 2. Portal abans de cap canvi: només confirmades.
person = 'P001'; go(5); verify(); assert(root.innerHTML.includes('Pròxima cita')); assert(!root.innerHTML.includes('>Proposta<'))
// 3. Incidència en directe (E01 configurable).
go(2); verify(); setv({ inckind: 'block', inctarget: 'RM01', incday: '2027-02-02', incs: '09:00', ince: '13:00', incnotice: '2027-02-01T12:00' })
runIncident(); verify(); assert.equal(lastRepair.affected.length, 2); assert(modal.innerHTML.includes('Alternatives vàlides'))
assert(modal.innerHTML.includes('marge inclòs'))
chooseRepair(0); verify(); assert(preview); go(0); verify(); assert(root.innerHTML.includes('Proposta en revisió'))
// La proposta encara no és visible al portal.
go(5); assert.equal(live().find(x => key(x) === 'P001-S-5').s, 540, 'el portal mostra la cita vigent'); assert(root.innerHTML.includes('09:00 – 09:50 · RM cerebral'))
review(); setv({ actor: 'Coordinadora Demo', reason: 'Avaria RM' }); approve()
assert.equal(version, 2); assert(notices.some(n => n.p === 'P001') && notices.some(n => n.p === 'P003'))
assert(log[0].detail.length === 2, 'historial amb 2 canvis')
go(5); verify(); assert(root.innerHTML.includes('Avisos')); assert(root.innerHTML.includes('08:00 – 08:50 · RM cerebral')); assert(!root.innerHTML.includes('09:00 – 09:50 · RM cerebral'))
// AP001 consta com a realitzada (abans de l'avís), no com a pendent.
assert(root.innerHTML.includes('Cites ja realitzades (3)'))
// 4. Sol·licitud de canvi des del portal fins a la resolució.
person = 'P002'; go(5); const k = live().find(x => x.p === 'P002' && x.v === 'S' && x.a === 2); requestChange(key(k)); verify()
assert.equal(requests[key(k)].status, 'pendent'); go(5); assert(root.innerHTML.includes('pendent'))
go(0); assert(root.innerHTML.includes('sol·licitud')); inbox(); verify(); moveRequest(key(k)); verify()
assert(lastRepair.options.length); chooseRepair(0); review(); setv({ actor: 'Coordinadora Demo', reason: 'Petició P002' }); approve()
assert.equal(requests[key(k)].status, 'acceptada'); assert.equal(version, 3)
// Rebuig d'una altra sol·licitud: la cita es manté.
const k2 = live().find(x => x.p === 'P004' && x.v === 'B' && x.a === 2); requestChange(key(k2)); rejectRequest(key(k2))
assert.equal(requests[key(k2)].status, 'rebutjada'); assert(live().some(x => sig(x) === sig(k2)))
// 5. E06: s'atura i explica; descartar no toca l'agenda validada ni les sol·licituds.
const snap = JSON.stringify({ a: approved.xs.map(sig), r: requests })
simulate(5); verify(); assert(modal.innerHTML.includes('inviable demostrat')); review(); assert(modal.innerHTML.includes('Validació bloquejada'))
discard(); assert.equal(JSON.stringify({ a: approved.xs.map(sig), r: requests }), snap)
// 6. Proposta obsoleta: si l'agenda validada canvia, cal recalcular.
go(2); setv({ inckind: 'block', inctarget: 'NEU01', incday: '2027-02-16', incs: '08:00', ince: '15:00', incnotice: '2027-02-15T10:00' })
runIncident(); assert(lastRepair.options.length); chooseRepair(0); version++   // simula una validació concurrent
review(); assert(modal.innerHTML.includes('Cal descartar-la')); approve(); assert(preview, 'no s’ha aplicat'); discard(); version--
// 7. Comparació d'estratègies i exportació.
compare(); verify(); assert(modal.innerHTML.includes('Mateix conjunt'))
download()
// 8. Restabliment.
resetNow(); assert(!approved && !log.length && !Object.keys(requests).length)
console.log('Fluxos de la interfície correctes')
clearTimeout(timer)
// Via 03: plantilles de visita amb continuïtat (AE01 pendent, AE02 a l'historial).
visitP = 'P001'; visitV = 'B'; go(6); verify()
assert(root.innerHTML.includes('AE01') && root.innerHTML.includes('Pendent de revisió') && root.innerHTML.includes('Historial (1 AE tancats)'))
assert(root.innerHTML.includes('Neuropsicologia') && root.innerHTML.includes('Esborrany'))
reviewDraft(); assert(log[0].action.includes('Esborrany'))
person = 'P002'; go(5); assert(root.innerHTML.includes('Preguntes freqüents') || !approved)
console.log('Visita i portal ampliats correctes')
clearTimeout(timer)
