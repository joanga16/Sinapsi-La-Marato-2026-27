// app.js — Interfície de Sinapsi v2. Tota la lògica de planificació és a motor.js, validate.js i repair.js.
// Rols de demostració sense autenticació. Persistència local (localStorage) d'aquesta instància.

// ---------- Components bàsics ----------
const paths = {
  cal: 'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h1m4 0h1m-6 3h1',
  people: 'M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 4 0 7m0 4q5 1 4 6',
  history: 'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v6l4 2',
  file: 'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6m-6 4h5',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', close: 'M5 5l14 14M5 19L19 5',
  check: 'M4 12l5 5L20 6', circle: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 6-6',
  bolt: 'M14 2L4 14h7l-1 8 10-12h-7z', download: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  heart: 'M12 21L3 12C-2 4 7 0 12 6c5-6 14-2 9 6z', list: 'M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1',
  alert: 'M12 3L2 21h20zM12 9v5m0 3v.2', swap: 'M3 7h17l-4-4M21 17H4l4 4', print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z'
}
const icon = k => k ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[k] + '"/></svg>' : ''
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const btn = (label, fn, i = '', cls = '', extra = '') => '<button type="button" class="' + cls + '" onclick="' + fn + '" ' + extra + '>' + icon(i) + label + '</button>'
const arrow = (i, fn, title) => '<button type="button" class="square" onclick="' + fn + '" aria-label="' + title + '" title="' + title + '">' + icon(i) + '</button>'
const pill = (s, c = '', i = '') => '<span class="pill ' + c + '">' + icon(i) + s + '</span>'
const row = (a, b) => '<div class="row">' + a + b + '</div>', box = (s, c = '') => '<div class="box ' + c + '">' + s + '</div>'
const note = (s, c = '') => '<div class="note ' + c + '" role="' + (c === 'alert' ? 'alert' : 'note') + '">' + s + '</div>'
const select = (items, value, fn, label, id = '') => '<select ' + (id ? 'id="' + id + '" ' : '') + 'aria-label="' + label + '" onchange="' + fn + '">' + items.map(([v, t]) => '<option value="' + v + '" ' + (v === value ? 'selected' : '') + '>' + t + '</option>').join('') + '</select>'
const table = (headers, rows) => '<div class="scroll"><table><thead><tr>' + headers.map(t => '<th scope="col">' + t + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(t => '<td>' + t + '</td>').join('') + '</tr>').join('') + '</tbody></table>' + (rows.length ? '' : '<div class="empty">Sense registres</div>') + '</div>'
const longDate = d => weekdays[((d % 7) + 7) % 7] + ' ' + num(d) + ' de ' + month(d) + ' de 2027'
const when = x => date(x.d) + ' · ' + hm(x.s) + '–' + hm(x.e)
const stamp = t => t < 0 ? 'inici (31 gen.)' : date(Math.floor(t / 1440)) + ' ' + hm(((t % 1440) + 1440) % 1440)
const short = ['', 'Consentiment', 'Neurologia', 'Extracció', 'Neuropsicologia', 'RM cerebral', 'PET amiloide', 'PET tau', 'Validació', 'Administració', 'Tancament']
const services = ['Neurologia', 'Infermeria', 'Neuropsicologia', 'Imatge'], color = x => 'c' + services.indexOf(activities[x.a].servei)
const titles = ['Agenda', 'Participants', 'Incidències', 'Protocol', 'Historial'], icons = ['cal', 'people', 'bolt', 'file', 'history']
const pageTitles = [...titles, 'Portal', 'Visita', 'Calendaris', 'Estudis'], pageIcons = [...icons, 'heart', 'list', 'clock', 'file']
const scenarioNames = { BASE: 'Base', E01: 'Avaria de la RM', E02: 'Cancel·lació del consentiment', E03: 'PET fora de servei', E04: 'Retard de l’informe de RM', E05: 'Disponibilitat reduïda', E06: 'Saturació del PET' }
const title = c => c === 'BASE' ? 'Base' : c + ' · ' + scenarioNames[c]
const modes = { compact: 'Concentrar visites', fast: 'Avançar dates' }
const $ = id => document.getElementById(id), modal = $('modal'), root = $('root')
const PROTO_LABEL = PROTOCOL.id + ' v' + PROTOCOL.version

// ---------- Estat ----------
// approved: agenda validada (o null). version: comptador d'agendes validades (control de concurrència
// local). preview: proposta en revisió {plan, kind, label, baseVersion, incident?, requestKey?}.
const STORE = 'sinapsi-v2'
let page = 0, week = 0, list = false, who = '', res = '', person = 'P001', timer
let approved = null, version = 0, log = [], requests = {}, notices = [], attend = {}, preview = null, cache = {}, lastRepair = null, role = 'coord', published = {}, reminders = {}
if (typeof location !== 'undefined' && location.hash === '#reset') { try { localStorage.removeItem(STORE) } catch { } }
try { const s = JSON.parse(localStorage.getItem(STORE)); if (s) ({ approved, version, log, requests, notices, attend } = s, role = s.role || 'coord', published = s.published || {}, reminders = s.reminders || {}) } catch { }
function save() { try { localStorage.setItem(STORE, JSON.stringify({ approved, version, log, requests, notices, attend, role, published, reminders })) } catch { notify('Sense persistència: mantén la pestanya oberta.') } }
function record(entry) { log.unshift({ n: log.length + 1, time: new Date().toLocaleString('ca-ES'), protocol: PROTO_LABEL, ...entry }); save() }
function get(code = 'BASE', mode = 'compact') { return cache[code + mode] ??= plan(code, mode) }
const current = () => preview?.plan || approved || get()
const nowOf = q => optsOf(q).start
const approvedSigs = () => new Set((approved?.xs || initial).map(sig))
function statusOf(x, q = current()) {
  const live = approved || { xs: initial, opts: scenarioOptions('BASE') }
  if (approvedSigs().has(sig(x)) && x.d * 1440 + x.e <= nowOf(live)) return 'Realitzada'
  if (approvedSigs().has(sig(x))) return 'Confirmada'
  return 'Proposta'
}
const statusPill = x => { const s = statusOf(x); return pill(s, s === 'Proposta' ? 'amber' : '', s === 'Proposta' ? '' : 'circle') }
const options = ids.map(p => [p, p]), personSelect = () => select(options, person, 'person=this.value;render()', 'Participant de demostració')
function notify(s) { $('toast').textContent = s; clearTimeout(timer); timer = setTimeout(() => $('toast').textContent = '', 3800) }
function show(t, s) { modal.innerHTML = row('<h2 id="modaltitle">' + t + '</h2>', arrow('close', 'modal.close()', 'Tanca')) + s; modal.setAttribute('aria-labelledby', 'modaltitle'); if (!modal.open) modal.showModal(); modal.scrollTop = 0 }
function go(n) { modal.close(); page = n; render(); scrollTo(0, 0) }


// ---------- Rols i permisos (E07) ----------
// Demostració sense autenticació: el rol triat decideix què es veu i què es pot fer. En producció vindria de la identitat de l'hospital.
const SECTIONS = { Neurologia: ['NEU', 'CONS'], Neuropsicologia: ['NPS', 'SALA_NPS'], Infermeria: ['ENF', 'BOX', 'CADIRA'], Imatge: ['PET', 'RM', 'SALA_PET', 'SALA_RM'] }
const ROLES = [['coord', 'Coordinació'], ...services.map(s => ['cap:' + s, 'Responsable de ' + s]), ...services.map(s => ['prof:' + s, 'Professional de ' + s])]
const roleKind = () => role.split(':')[0], roleSvc = () => role.split(':')[1], isCoord = () => role === 'coord'
const roleName = () => (ROLES.find(r => r[0] === role) || ROLES[0])[1]
const myGroups = () => isCoord() ? groupList : SECTIONS[roleSvc()]
const myResources = () => D.recursos.filter(r => myGroups().includes(r.group_id)).map(r => r.resource_id)
// Pàgines: 0 agenda, 1 participants, 2 incidències, 3 protocol, 4 historial, 5 portal, 6 visita, 7 calendaris, 8 estudis.
const allowedPages = () => isCoord() ? [0, 1, 2, 3, 8, 4, 7, 6] : roleKind() === 'cap' ? [0, 2, 7, 4] : [0, 6]
const mine = x => isCoord() || (roleKind() === 'prof' ? activities[x.a].servei === roleSvc() : x.r.some(r => myGroups().includes(resources[r].group_id)))
function setRole(r) {
  role = r; save()
  if (page !== 5 && !allowedPages().includes(page)) page = 0
  who = res = ''; render(); notify('Ara veus Sinapsi com a ' + roleName().toLowerCase() + '.')
}
function denied(what) {
  record({ actor: roleName(), action: 'Acció no permesa bloquejada · ' + what })
  show('Sense permís', note('<b>' + esc(roleName()) + '</b> no pot ' + esc(what) + '. Només coordinació valida propostes i gestiona recursos d’altres seccions. L’intent queda a l’historial.', 'warning'))
}

function render() {
  const q = current()
  $('head').innerHTML = '<div><div class="logo"><svg viewBox="0 0 38 38" fill="none" stroke-width="6" stroke-linecap="round" aria-hidden="true"><path stroke="#64e3c9" d="M29 8Q24 4 17 5Q8 7 10 14Q12 19 19 19Q27 19 28 25Q29 33 19 33Q12 33 8 29"/><path stroke="white" d="M34 4h0M4 34h0"/></svg>Sinapsi</div><nav aria-label="Seccions">' + allowedPages().map(i => btn(pageTitles[i] + (i === 4 && log.length ? ' (' + log.length + ')' : ''), 'go(' + i + ')', pageIcons[i], page === i ? 'active' : '', page === i ? 'aria-current="page"' : '')).join('') + '</nav>' + (page === 5 ? '' : '<label class="rolesel">' + icon('people') + select(ROLES, role, 'setRole(this.value)', 'Rol de demostració') + '</label>') + '<button type="button" class="user" onclick="go(' + (page === 5 ? 0 : 5) + ')"><span class="avatar">' + icon(page === 5 ? 'cal' : 'heart') + '</span><span>' + (page === 5 ? 'Coordinació' : 'Portal participant') + '</span></button></div>'
  if (page !== 5 && !allowedPages().includes(page)) page = 0
  root.innerHTML = [agenda, participants, incidents, protocol, historyPage, portal, visitPage, calendars, studies][page](q)
}
function intro(t, b = '', sub = PROTOCOL.id.replace(/-/g, ' ') + ' &nbsp;/&nbsp; v' + PROTOCOL.version) {
  return '<div class="intro row"><div><div class="eyebrow">' + sub + '</div><h1>' + t + '</h1></div><div class="flex">' + b + '</div></div>'
}
function tiles(data) { return '<div class="grid">' + data.map(([i, n, t, c], j) => '<div class="tile c' + (c ?? j) + '"><span class="badgeicon">' + icon(i) + '</span><div><small>' + t + '</small><b>' + n + '</b></div></div>').join('') + '</div>' }

// Ocupació d'un grup en un període: minuts reservats (amb marge) / minuts FREE del calendari.
function occupancy(q, group, from, to) {
  const c = context(optsOf(q)), rs = groupMembers(group)
  let free = 0, used = 0
  for (let d = from; d <= to; d++) for (const r of rs) for (const [l, h] of c.free[d]?.[r] || []) free += h - l
  for (const x of q.xs) if (x.d >= from && x.d <= to) for (const r of x.r) if (rs.includes(r)) used += x.e - x.s + PROTOCOL.marginMin
  return free ? Math.round(100 * used / free) : 100
}

// ---------- Agenda i panell d'atenció ----------
function attention(q) {
  if (!isCoord()) return roleAttention(q)
  const items = [], err = audit(q)
  if (preview) items.push(['bolt', '<b>Proposta en revisió:</b> ' + esc(preview.label), btn('Revisar i validar', 'review()', 'check', 'primary') + btn('Descartar', 'discard()'), 'warning'])
  else if (!approved) items.push(['alert', '<b>Cap agenda validada.</b> La proposta de ' + q.xs.length + ' activitats està pendent de revisió humana.', btn('Revisar proposta', 'review()', 'check', 'primary'), 'warning'])
  const pend = Object.entries(requests).filter(([, r]) => r.status === 'pendent')
  if (pend.length) items.push(['swap', '<b>' + pend.length + ' sol·licitud' + (pend.length > 1 ? 's' : '') + ' de canvi</b> del portal pendent' + (pend.length > 1 ? 's' : ''), btn('Atendre', 'inbox()', 'right'), 'warning'])
  if (q.issues.length) items.push(['alert', '<b>' + q.issues.length + ' participant' + (q.issues.length > 1 ? 's' : '') + ' sense itinerari complet</b> · ' + q.issues.map(i => i.p).join(', '), btn('Veure causa', 'impact()', 'right'), 'alert'])
  if (err.length) items.push(['alert', '<b>' + err.length + ' errors de validació</b> · ' + esc(err.slice(0, 3).join(' · ')), '', 'alert'])
  for (const a of calendarAlerts()) items.push(['clock', '<b>Calendari sense actualitzar:</b> ' + esc(a.text), btn(reminders[a.g] ? 'Escalar' : 'Enviar recordatori', 'remind(\'' + a.g + '\')', 'bolt') + btn('Veure', 'go(7)', 'right'), 'warning'])
  const pet = occupancy(q, 'PET', 0, 58)
  if (pet >= 75) items.push(['clock', '<b>Alerta preventiva:</b> PET ocupat al ' + pet + '% de la capacitat lliure de febrer–març. Qualsevol avaria afectarà seleccions.', btn('Simular avaria', 'go(2)', 'bolt'), 'warning'])
  if (!items.length) items.push(['circle', '<b>Tot en ordre.</b> Agenda validada sense conflictes ni sol·licituds pendents.', btn('Simular incidència', 'go(2)', 'bolt'), ''])
  return '<section class="card attention" aria-label="Què requereix atenció"><div class="calhead"><h2>Què requereix atenció</h2></div>' + items.map(([i, t, b, c]) => '<div class="att ' + c + '">' + icon(i) + '<div class="atttext">' + t + '</div><div class="flex">' + b + '</div></div>').join('') + '</section>'
}

function roleAttention(q) {
  const items = []
  if (preview?.by === role) items.push(['clock', '<b>Proposta enviada a coordinació:</b> ' + esc(preview.label) + '. Fins que no es validi, l’agenda vigent no canvia.', '', 'warning'])
  else if (preview) items.push(['clock', '<b>Coordinació està revisant un canvi.</b> Les teves cites vigents no canvien fins que es validi.', '', ''])
  for (const a of calendarAlerts().filter(a => myGroups().includes(a.g))) items.push(['alert', '<b>Cal publicar la disponibilitat:</b> ' + esc(a.text), roleKind() === 'cap' ? btn('Publicar ara', 'publish(\'' + a.g + '\')', 'check', 'primary') : '', 'alert'])
  if (!approved) items.push(['alert', '<b>Encara no hi ha cap agenda validada.</b> Les cites que veus són una proposta.', '', 'warning'])
  if (!items.length) items.push(['circle', '<b>Tot en ordre.</b> ' + (roleKind() === 'prof' ? 'Aquí tens l’activitat que et correspon.' : 'Els calendaris dels teus recursos estan publicats.'), '', ''])
  return '<section class="card attention" aria-label="Què requereix atenció"><div class="calhead"><h2>Què requereix atenció · ' + esc(roleName()) + '</h2></div>' + items.map(([i, t, b, c]) => '<div class="att ' + c + '">' + icon(i) + '<div class="atttext">' + t + '</div><div class="flex">' + b + '</div></div>').join('') + '</section>'
}
function agenda(q) {
  const m = metrics(q.xs), err = audit(q), state = preview ? 'Proposta en revisió' : approved ? 'Agenda validada' : 'Proposta no validada'
  const rows = q.xs.filter(x => mine(x) && (!who || x.p === who) && (!res || x.r.includes(res))), visible = rows.filter(x => x.d >= week && x.d < week + 7)
  // Comparació visual: cites de l'agenda validada que la proposta mou (es mostren ratllades).
  const base = approved?.xs || initial, newSigs = new Set(q.xs.map(sig)), sigsBase = approvedSigs()
  const ghosts = preview ? base.filter(x => mine(x) && !newSigs.has(sig(x)) && (!who || x.p === who) && (!res || x.r.includes(res)) && x.d >= week && x.d < week + 7) : []
  const header = !isCoord() ? intro(roleKind() === 'prof' ? 'Agenda de ' + roleSvc() : 'Agenda dels recursos de ' + roleSvc(), roleKind() === 'prof' ? btn('Preparar visita', 'go(6)', 'list', 'primary') + btn('Imprimir', 'window.print()', 'print') : btn('Canviar disponibilitat', 'go(2)', 'bolt', 'primary') + btn('Calendaris', 'go(7)', 'clock'), roleName() + ' &nbsp;/&nbsp; ' + PROTOCOL.id.replace(/-/g, ' ') + ' &nbsp; ' + pill(state, approved && !preview ? '' : 'amber')) : intro('Agenda de l’assaig', btn('Comparar estratègies', 'compare()', 'swap') + btn('Simular incidència', 'go(2)', 'bolt') + (approved && !preview ? btn('Exportar agenda', 'download()', 'download', 'primary') : btn(q.issues.length ? 'Veure conflicte' : 'Revisar proposta', q.issues.length ? 'impact()' : 'review()', q.issues.length ? 'alert' : 'circle', 'primary')),
    PROTOCOL.id.replace(/-/g, ' ') + ' &nbsp;/&nbsp; v' + PROTOCOL.version + ' &nbsp; ' + pill(state, approved && !preview ? '' : 'amber'))
  const pet = occupancy(q, 'PET', 0, 58)
  const stats = !isCoord() ? tiles([['cal', rows.length, roleKind() === 'prof' ? 'Activitats del servei' : 'Cites als meus recursos'], ['people', new Set(rows.map(x => x.p)).size, 'Participants'], ['clock', new Set(rows.map(x => x.d)).size, 'Dies amb activitat'], ['alert', calendarAlerts().filter(a => myGroups().includes(a.g)).length, 'Calendaris per actualitzar', 3]]) : tiles([['people', Object.keys(q.anchors).length + '<span class="muted"> / ' + ids.length + '</span>', 'Itineraris complets'], ['cal', q.xs.length, 'Activitats a l’agenda'], ['clock', m.days, 'Dies presencials totals'], [err.length || q.issues.length ? 'alert' : 'circle', err.length + q.issues.length, 'Conflictes pendents'], ['bolt', pet + '%', 'Ocupació PET feb–març', 3]])
  const range = num(week) + (month(week) !== month(week + 4) ? ' ' + month(week) : '') + ' – ' + num(week + 4) + ' ' + month(week + 4) + ' 2027'
  const controls = '<div class="calhead row"><div class="flex"><div class="arrows">' + arrow('left', 'shiftWeek(-7)', 'Setmana anterior') + arrow('right', 'shiftWeek(7)', 'Setmana següent') + '</div><h2>' + range + '</h2><span class="count">' + visible.length + ' cites</span></div><div class="flex">' + select([['', 'Tots els participants'], ...options], who, 'filterBy(this.value,res)', 'Filtre de participant') + select([['', isCoord() ? 'Tots els recursos' : 'Tots els meus recursos'], ...D.recursos.filter(r => isCoord() || myResources().includes(r.resource_id)).map(r => [r.resource_id, r.nom])], res, 'filterBy(who,this.value)', 'Filtre de recurs') + '<div class="tabs" role="group" aria-label="Vista">' + btn('Setmana', 'list=false;render()', 'cal', list ? '' : 'chosen', 'aria-pressed="' + !list + '"') + btn('Llista', 'list=true;render()', 'list', list ? 'chosen' : '', 'aria-pressed="' + list + '"') + '</div></div></div>'
  const label = x => (preview && !sigsBase.has(sig(x)) ? ' <span class="tag">Nova</span>' : '') + (provisional(x) ? ' <span class="tag prov">Provisional</span>' : '')
  const cal = '<div class="week">' + weekdays.slice(0, 5).map((w, i) => {
    const dayrows = visible.filter(x => x.d === week + i), g = ghosts.filter(x => x.d === week + i)
    return '<div class="day"><div class="daytitle row"><span><b>' + two(num(week + i)) + '</b> ' + w + '</span><span class="count">' + dayrows.length + '</span></div>' +
      g.map(x => '<div class="event ghost ' + color(x) + '" aria-label="Abans: ' + x.p + ' ' + short[x.a] + ' ' + hm(x.s) + '"><div class="row"><span><del>' + hm(x.s) + ' – ' + hm(x.e) + '</del></span><span>' + x.p + '</span></div><strong>Abans · ' + short[x.a] + '</strong></div>').join('') +
      (dayrows.map(x => '<button type="button" class="event ' + color(x) + (label(x) ? ' changed' : '') + '" onclick="detail(' + q.xs.indexOf(x) + ')">' + row('<span>' + hm(x.s) + ' – ' + hm(x.e) + '</span>', '<span class="flex">' + (statusOf(x) !== 'Proposta' ? icon('circle') : '') + x.p + '</span>') + '<strong>' + short[x.a] + label(x) + '</strong></button>').join('') || (g.length ? '' : '<div class="emptyday">Sense cites</div>')) + '</div>'
  }).join('') + '</div>'
  return header + attention(q) + stats + '<section class="card">' + controls + (list ? table(['Dia', 'Hora', 'Participant', 'Visita', 'Activitat', 'Recursos', 'Estat'], visible.map(x => [date(x.d), hm(x.s) + ' – ' + hm(x.e), x.p, x.v, btn(short[x.a], 'detail(' + q.xs.indexOf(x) + ')', '', 'plain'), x.r.join(' + '), statusPill(x)])) : '<div class="scroll">' + cal + '</div>') + '<div class="legend">' + services.map((s, i) => '<span><i class="dot c' + i + '"></i>' + s + '</span>').join('') + '<span class="flex">' + icon('circle') + 'Confirmada o realitzada</span>' + (preview ? '<span><span class="tag">Nova</span> canvi proposat · <del>ratllat</del> = abans</span>' : '') + '</div></section><div class="row" style="margin-top:12px">' + btn('Veure protocol', 'go(3)', 'file', 'plain') + btn('Anar a una data', 'jump()', 'cal', 'plain') + btn('Descarregar CSV', 'download()', 'download', 'plain') + '</div>'
}
function filterBy(p, r) { who = p; res = r; const x = current().xs.find(y => (!p || y.p === p) && (!r || y.r.includes(r))); week = x ? x.d - x.d % 7 : 0; render() }
function shiftWeek(n) { week = Math.min(329, Math.max(0, week + n)); render() }
function jump() { show('Anar a una data', '<label>Data<input id="jumpdate" type="date" min="2027-02-01" max="2027-12-31" value="' + iso(week) + '"></label>' + btn('Obrir setmana', 'jumpTo()', '', 'primary')) }
function jumpTo() { const d = day($('jumpdate').value); if (d >= 0 && d <= 333) { week = d - d % 7; go(0) } }
function detail(i) {
  const q = current(), x = q.xs[i], v = visitOf[x.v], base = q.anchors[x.p]
  show(short[x.a], '<p>' + statusPill(x) + ' &nbsp; ' + x.p + ' · ' + v.nom + ' · ' + activities[x.a].activity_id + '</p><h3>' + longDate(x.d) + ' · ' + hm(x.s) + '–' + hm(x.e) + '</h3>' +
    box(activities[x.a].nom + '<p>' + x.r.map(r => resources[r].nom + ' (' + r + ')').join(' + ') + '</p><small>Edifici ' + building(x) + ' · Recursos reservats fins a les ' + hm(x.e + PROTOCOL.marginMin) + ' (marge de ' + PROTOCOL.marginMin + ' min)</small>') +
    (base != null ? '<p>Finestra de la visita: ' + date(base + +v.dia_min) + ' – ' + date(base + +v.dia_max) + ' · D0 ' + date(base) + '</p>' : '') +
    note(activities[x.a].nota + (x.a === 4 && people[x.p].acompanyant_nps === 'YES' ? ' · Cal acompanyant' : '') + (reportDelay(context(optsOf(q)), x.p, x.v, x.a) ? ' · Informe endarrerit ' + reportDelay(context(optsOf(q)), x.p, x.v, x.a) + ' dies' : '')) +
    (provisional(x) ? note('<b>Provisional:</b> el calendari d’algun dels recursos encara no està publicat per a aquesta data (E08).', 'warning') : '') + btn('Veure itinerari', 'itinerary(ids[' + ids.indexOf(x.p) + '])', 'people', 'plain') + (isCoord() && approved && !preview && statusOf(x) === 'Confirmada' ? btn('Reprogramar aquesta cita', 'moveRequest(\'' + key(x) + '\',true)', 'swap', 'primary') : ''))
}

// ---------- Calendaris publicats (E08) ----------
// Cada secció publica la disponibilitat dels seus recursos. Per defecte, fins a l'última franja dels CSV.
// Sinapsi exigeix que estigui publicada fins al final del mes següent a «avui» (l'hora de la versió vigent).
const dataLast = {}
for (const x of D.calendaris_2027) if (x.status !== 'BUSY') { const d = day(x.data); if (!(d <= dataLast[x.group_id])) dataLast[x.group_id] = d }
const sectionOf = g => Object.keys(SECTIONS).find(k => SECTIONS[k].includes(g))
const publishedUntil = g => published[g] ?? dataLast[g]
const today = () => Math.max(0, Math.floor((approved ? nowOf(approved) : 0) / 1440))
function horizon() { const t = new Date(Date.UTC(2027, 1, 1 + today())); return day(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 2, 0)).toISOString()) }
const provisional = x => x.r.some(r => x.d > publishedUntil(resources[r].group_id))
function calendarAlerts() {
  const h = horizon()
  return groupList.filter(g => publishedUntil(g) < h).map(g => {
    const n = live().filter(x => x.r.some(r => resources[r].group_id === g) && x.d > publishedUntil(g)).length
    return { g, n, text: sectionOf(g) + ' (' + g + ') ha publicat la disponibilitat fins al ' + date(publishedUntil(g)).replace('.', '') + ', però cal fins al ' + date(h).replace('.', '') + '. ' + n + ' cites posteriors queden provisionals.' + (reminders[g] ? ' Recordatori enviat ' + reminders[g].time + (reminders[g].escalated ? ' · escalat.' : '.') : '') }
  })
}
function remind(g) {
  if (!isCoord()) return denied('enviar recordatoris')
  if (!reminders[g]) { reminders[g] = { time: new Date().toLocaleString('ca-ES') }; record({ actor: 'Coordinació', action: 'Recordatori simulat al responsable de ' + sectionOf(g) + ': publicar la disponibilitat de ' + g }) }
  else { reminders[g].escalated = true; record({ actor: 'Coordinació', action: 'Escalat (simulat): ' + g + ' continua sense publicar la disponibilitat' }) }
  save(); render(); notify(reminders[g].escalated ? 'Escalat registrat (simulació)' : 'Recordatori registrat (no s’envia cap missatge real)')
}
function publish(g) {
  if (!(isCoord() || (roleKind() === 'cap' && myGroups().includes(g)))) return denied('publicar el calendari de ' + g)
  delete published[g]; delete reminders[g]
  record({ actor: roleName(), action: 'Disponibilitat publicada · ' + g + ' fins al ' + date(dataLast[g]) })
  save(); render(); notify('Calendari de ' + g + ' publicat')
}
function simulateE08() {
  if (!isCoord()) return denied('simular escenaris')
  published.NPS = day('2027-02-28'); delete reminders.NPS
  record({ actor: 'Coordinació', action: 'Simulació E08 · Neuropsicologia (NPS) no ha publicat la disponibilitat de març' })
  save(); render(); notify('E08: el calendari de NPS només arriba al 28 de febrer')
}
function calendars() {
  const h = horizon()
  return intro('Calendaris i disponibilitat', isCoord() ? btn('Simular E08 · calendari no actualitzat', 'simulateE08()', 'bolt') : '', roleName() + ' &nbsp;/&nbsp; avui ' + date(today())) +
    note('Cada responsable de secció publica la disponibilitat dels seus recursos; coordinació la consulta tota. Sinapsi demana que estigui publicada fins al <b>' + date(h) + '</b> (final del mes següent). Les cites posteriors a l’última data publicada es marquen com a provisionals.') +
    '<section class="card">' + table(['Secció', 'Grup', 'Recursos', 'Publicat fins a', 'Estat', ''], groupList.filter(g => isCoord() || myGroups().includes(g)).sort((a, b) => services.indexOf(sectionOf(a)) - services.indexOf(sectionOf(b))).map(g => {
      const ok = publishedUntil(g) >= h, mineG = isCoord() || myGroups().includes(g)
      return [sectionOf(g), '<b>' + g + '</b>', D.recursos.filter(r => r.group_id === g).map(r => r.resource_id).join(', '), date(publishedUntil(g)), ok ? pill('Al dia', '', 'circle') : pill(reminders[g]?.escalated ? 'Escalat' : reminders[g] ? 'Recordatori enviat' : 'Pendent', 'bad', 'alert'),
        ok ? '' : (roleKind() === 'cap' && mineG ? btn('Publicar disponibilitat', 'publish(\'' + g + '\')', 'check', 'primary') : isCoord() ? btn(reminders[g] ? 'Escalar' : 'Enviar recordatori', 'remind(\'' + g + '\')', 'bolt') : '')]
    })) + '</section>'
}

// ---------- Diversos estudis que comparteixen recursos (E11) ----------
// Cada estudi és configuració: CSV propis (visites, SoA, participants, disponibilitat) + protocol.json amb ID i versió.
// Recursos, calendaris i tancaments són de l'hospital i es comparteixen. El motor i el validador són exactament
// els mateixos fitxers (ENGINE_SRC), instanciats amb les dades i el protocol de l'altre estudi.
const engineFor = new Function('D', 'PROTOCOL', ENGINE_SRC + '\nreturn { plan, audit, metrics, ids, people, visits, needed }')
const studyCache = {}
// Calendari compartit: les franges FREE menys l'ocupació dels altres estudis, amb el marge de neteja.
function sharedCalendar(occupied) {
  const busy = {}
  for (const x of occupied) for (const r of x.r) (busy[r + '@' + x.d] ??= []).push([x.s, x.e + PROTOCOL.marginMin])
  const out = []
  for (const row of D.calendaris_2027) {
    const b = row.status === 'FREE' && busy[row.resource_id + '@' + day(row.data)]
    if (!b) { out.push(row); continue }
    let slots = [[min(row.inici), min(row.fi)]]
    for (const [s, e] of b) slots = subtract(slots, s, e)
    for (const [s, e] of slots) out.push({ ...row, inici: hm(s), fi: hm(e) })
  }
  return out
}
// Col·lisions de recurs entre dues agendes (mateix recurs, mateix dia, intervals amb marge que se solapen).
function crossConflicts(a, b) {
  const M = PROTOCOL.marginMin, byKey = {}, out = []
  for (const x of a) for (const r of x.r) (byKey[r + '@' + x.d] ??= []).push(x)
  for (const y of b) for (const r of y.r) for (const x of byKey[r + '@' + y.d] || []) if (x.s < y.e + M && y.s < x.e + M) out.push({ r, x, y })
  return out
}
function planStudy(id, shared = true) {
  const base = approved?.xs || get().xs, k = id + '|' + (shared ? 'v' + version + '|' + base.length : 'sol')
  if (studyCache[k]) return studyCache[k]
  const S = STUDIES[id], D2 = { ...D, ...S.D, calendaris_2027: shared ? sharedCalendar(base) : D.calendaris_2027, cites_inicials: [], incidencies: [], registre_clinic_demo: [] }
  const E = engineFor(D2, { ...S.PROTOCOL, conditional: () => false }), q = E.plan('BASE', 'compact')
  return studyCache[k] = { E, q, errors: E.audit(q), conflicts: crossConflicts(base, q.xs), m: E.metrics(q.xs) }
}
let studyId = Object.keys(STUDIES)[0] || ''
function studies() {
  const S = STUDIES[studyId]
  const own = ['NEURO-RUTA-02', 'v' + PROTOCOL.version, ids.length, visits.join(' · '), 'data/*.csv + protocol.js', approved ? pill('Agenda validada v' + version, '', 'circle') : pill('Proposta', 'amber')]
  const rows = [own, ...Object.entries(STUDIES).map(([k, x]) => [k, 'v' + x.PROTOCOL.version, x.D.participants.length, x.D.visites.map(v => v.visit_id).join(' · '), 'estudis/' + k + '/ (CSV + protocol.json)', pill('Proposta de planificació', 'amber')])]
  let out = intro('Estudis i recursos compartits', '', 'E11 · Un nou estudi és configuració, no codi') +
    note('Cada estudi té el seu protocol amb identificador i versió, i els seus participants i visites. Recursos, calendaris i tancaments són compartits. El motor i el validador són els mateixos per a tots els estudis.') +
    '<section class="card">' + table(['Estudi', 'Versió', 'Participants', 'Visites', 'Configuració', 'Estat'], rows) + '</section>'
  if (!S) return out
  const r = planStudy(studyId), solo = planStudy(studyId, false)
  const ok = !r.errors.length && !r.q.issues.length && !r.conflicts.length
  out += '<section class="card pad" style="margin-top:18px"><h2>' + studyId + ' v' + S.PROTOCOL.version + ' · ' + esc(S.PROTOCOL.nom || '') + '</h2>' +
    '<p class="muted">Planificat sobre la capacitat que deixa l’agenda ' + (approved ? 'validada v' + version : 'proposada') + ' de NEURO-RUTA 02.</p>' +
    tiles([['people', Object.keys(r.q.anchors).length + '<span class="muted"> / ' + r.E.ids.length + '</span>', 'Itineraris complets'], ['cal', r.q.xs.length, 'Activitats'], [r.errors.length ? 'alert' : 'circle', r.errors.length, 'Errors de validació'], [r.conflicts.length ? 'alert' : 'circle', r.conflicts.length, 'Conflictes amb NEURO-RUTA 02', 3]]) +
    (ok ? note('<b>Cap conflicte entre estudis.</b> Totes les cites de ' + studyId + ' compleixen el seu protocol i cap recurs queda reservat dues vegades.') : note('Revisió necessària: ' + esc([...r.errors.slice(0, 4), ...r.q.issues.map(i => i.p + ' sense agenda a ' + i.v)].join(' · ')), 'alert')) +
    note('<b>Per què cal compartir el calendari:</b> si ' + studyId + ' es planifiqués amb una eina pròpia que no veiés l’altre estudi, tindria <b>' + solo.conflicts.length + ' col·lisions de recurs</b> amb NEURO-RUTA 02' + (solo.conflicts.length ? ' (per exemple, ' + solo.conflicts.slice(0, 3).map(c => c.r + ' el ' + date(c.y.d) + ' a les ' + hm(c.y.s)).join('; ') + ')' : '') + '. Sinapsi les detecta i les evita.', solo.conflicts.length ? 'warning' : '') +
    '<details><summary>Agenda proposada de ' + studyId + ' (' + r.q.xs.length + ' activitats)</summary>' + table(['Dia', 'Hora', 'Participant', 'Visita', 'Activitat', 'Recursos'], r.q.xs.map(x => [date(x.d), hm(x.s) + '–' + hm(x.e), x.p, x.v, short[x.a], x.r.join(' + ')])) + '</details>' +
    '<p class="muted" style="margin-top:12px">Limitació: és una proposta de planificació. Per validar-la caldria que les incidències de NEURO-RUTA 02 també respectessin les reserves de ' + studyId + ' (calendari de reserves compartit), que és el pas següent.</p></section>'
  return out
}
function participants(q) {
  return intro('Participants') + '<section class="card"><div class="calhead"><h2>Seguiment individual</h2><small>Obre l’itinerari per consultar totes les visites.</small></div>' + table(['Participant', 'D0', 'PET tau', 'Acompanyant NPS', 'Límit diari', 'Activitats', 'Dies', 'Estat', ''], ids.map((p, i) => {
    const xs = q.xs.filter(x => x.p === p), a = people[p], iss = q.issues.find(x => x.p === p)
    return ['<b>' + p + '</b>', q.anchors[p] != null ? date(q.anchors[p]) : pill('Pendent', 'bad'), needed(p, 'S').includes(7) ? 'Sí' : 'No', a.acompanyant_nps === 'YES' ? 'Sí' : 'No', a.max_min_actius_dia + ' min', xs.length, metrics(xs).days, iss ? pill('Sense agenda · ' + iss.v, 'bad', 'alert') : pill('Complet', '', 'circle'), btn('Itinerari', 'itinerary(ids[' + i + '])', 'right', 'plain')]
  })) + '</section>'
}
function itinerary(p) {
  const q = current(), xs = q.xs.filter(x => x.p === p)
  show('Itinerari · ' + p, '<p>' + metrics(xs).days + ' dies presencials · ' + xs.length + ' activitats · D0 preferit ' + date(day(people[p].d0_preferit)) + (q.anchors[p] != null ? ' · D0 planificat ' + date(q.anchors[p]) : '') + '</p>' + btn('Filtrar agenda', 'go(0);filterBy(ids[' + ids.indexOf(p) + '],String())', 'cal') + D.visites.map(v => box('<h3>' + v.nom + '</h3>' + (xs.filter(x => x.v === v.visit_id).map(x => '<div class="line">' + row(btn(short[x.a], 'detail(' + q.xs.indexOf(x) + ')', '', 'plain'), when(x) + ' ' + statusPill(x)) + '</div>').join('') || 'Pendent'))).join(''))
}

// ---------- Incidències ----------
const groupList = [...new Set(D.recursos.map(r => r.group_id))]
function incidents() {
  const live = approved && !preview, cap = !isCoord(), mineR = myResources()
  const form = '<section class="card pad" aria-labelledby="livetitle"><h2 id="livetitle">Incidència en directe sobre l’agenda validada</h2><p class="muted">Tria què falla, quan i des de quan ho sabem. Sinapsi calcula quines cites es veuen afectades (amb el marge de ' + PROTOCOL.marginMin + ' min), conserva les realitzades i proposa alternatives que moguin el mínim. Res no canvia fins que algú ho valida.</p>' +
    (live ? '' : note(approved ? 'Hi ha una proposta oberta. Valida-la o descarta-la abans de simular una altra incidència.' : 'Primer cal validar una agenda. ' + btn('Revisar la proposta base', 'review()', 'check', 'plain'), 'warning')) +
    (cap ? note('Com a <b>' + esc(roleName().toLowerCase()) + '</b> pots canviar la disponibilitat dels recursos de la teva secció (' + myGroups().join(', ') + '). Sinapsi calcula l’impacte i la proposta que triïs s’envia a coordinació, que és qui la valida (E07).') : '') + '<div class="formgrid"><label' + (cap ? ' hidden' : '') + '>Tipus' + select([['block', 'Recurs o professional no disponible'], ['absence', 'Participant no pot venir']], 'block', 'incKind(this.value)', 'Tipus d’incidència', 'inckind') + '</label>' +
    '<label id="lbltarget">Recurs o grup' + select([...D.recursos.filter(r => mineR.includes(r.resource_id)).map(r => [r.resource_id, r.nom + ' (' + r.resource_id + ')']), ...myGroups().map(g => [g, 'Tot el grup ' + g])], cap ? mineR[0] : 'RM01', '', 'Recurs', 'inctarget') + '</label>' +
    '<label id="lblperson" hidden>Participant' + select(options, 'P001', '', 'Participant', 'incperson') + '</label>' +
    '<label>Dia<input id="incday" type="date" min="2027-02-01" max="2027-12-31" value="2027-02-02"></label>' +
    '<label>Des de<input id="incs" type="time" step="300" value="09:00"></label><label>Fins a<input id="ince" type="time" step="300" value="13:00"></label>' +
    '<label>Avís rebut<input id="incnotice" type="datetime-local" value="2027-02-01T12:00"></label></div>' +
    '<div class="flex" style="margin-top:14px">' + btn('Calcular impacte i alternatives', 'runIncident()', 'bolt', 'primary', live ? '' : 'disabled') + (cap ? btn('Carregar exemple E07', 'presetE07()', '', 'plain') : btn('Carregar exemple E01', 'presetE01()', '', 'plain')) + '</div></section>'
  const official = '<section class="card pad" style="margin-top:18px"><h2>Escenaris oficials E01–E06</h2><p class="muted">Reproducció independent i repetible: cada escenari parteix de la base oficial (només AP001 i AP002), tal com demana el repte. No modifica l’agenda validada fins que es revisa i valida.</p>' + D.incidencies.map((e, i) => '<button type="button" class="option" onclick="simulate(' + i + ')">' + pill(e.scenario_id, i > 3 ? 'bad' : 'amber') + '<span>' + scenarioNames[e.scenario_id] + '<small>' + esc(e.accio) + '</small></span>' + icon('right') + '</button>').join('') + '</section>'
  return intro(cap ? 'Canvis de disponibilitat' : 'Incidències i simulació', btn('Tornar a l’agenda', 'go(0)', 'left')) + form + (cap ? '' : official)
}
function incKind(k) { $('lbltarget').hidden = k !== 'block'; $('lblperson').hidden = k === 'block' }
// E07: el responsable de neuropsicologia retira una franja futura de NPS01.
function presetE07() { $('inctarget').value = myResources()[0]; $('incday').value = '2027-02-17'; $('incs').value = '09:00'; $('ince').value = '14:00'; $('incnotice').value = '2027-02-10T09:00' }
function presetE01() { $('inckind').value = 'block'; incKind('block'); $('inctarget').value = 'RM01'; $('incday').value = '2027-02-02'; $('incs').value = '09:00'; $('ince').value = '13:00'; $('incnotice').value = '2027-02-01T12:00' }
function readIncident() {
  const kind = $('inckind').value, d = day($('incday').value), s = min($('incs').value), e = min($('ince').value), nv = $('incnotice').value
  const notice = day(nv) * 1440 + min(nv.slice(11, 16))
  if (!(e > s)) return 'L’hora final ha de ser posterior a la inicial.'
  if (notice > d * 1440 + s) return 'L’avís no pot ser posterior a l’inici de la incidència.'
  return kind === 'block' ? { kind, target: $('inctarget').value, d, s, e, notice } : { kind, p: $('incperson').value, d, s, e, notice }
}
function runIncident() {
  if (!approved || preview) return notify('Cal una agenda validada i cap proposta oberta.')
  const inc = readIncident()
  if (typeof inc === 'string') return show('Revisa la incidència', note(inc, 'warning'))
  if (roleKind() === 'prof') return denied('notificar incidències')
  if (!isCoord() && (inc.kind !== 'block' || !(myResources().includes(inc.target) || myGroups().includes(inc.target)))) return denied('modificar ' + (inc.target || 'la disponibilitat d’un participant'))
  lastRepair = { inc, ...repair(approved, inc), baseVersion: version }
  showRepair()
}
function moveRequest(k, fromCoord) {
  if (!isCoord()) return denied('reprogramar cites de participants')
  if (!approved || preview) return notify('Cal una agenda validada i cap proposta oberta.')
  const inc = { kind: 'move', key: k, notice: Math.max(nowOf(approved), 0) }
  lastRepair = { inc, ...repair(approved, inc), baseVersion: version, requestKey: fromCoord ? null : k }
  showRepair()
}
function showRepair() {
  const r = lastRepair, n = approved.xs.length, done = approved.xs.filter(x => x.d * 1440 + x.e <= r.opts.start).length
  let body = '<p><b>' + esc(describeIncident(r.inc)) + '</b></p><small>Avís: ' + stamp(r.inc.notice) + ' · Agenda validada v' + r.baseVersion + ' · ' + PROTO_LABEL + '</small>'
  if (!r.affected.length) return show('Cap cita afectada', body + note('Cap reserva de l’agenda validada se solapa amb la incidència, marge inclòs. No cal fer res.'))
  body += '<h3 style="margin-top:16px">Cites afectades · ' + r.affected.length + '</h3>' + table(['Cita', 'Participant', 'Hora actual', 'Motiu'], r.affected.map(({ x, why }) => [short[x.a] + ' · ' + x.v + (x.id ? ' · ' + x.id : ''), x.p, when(x), esc(why)]))
  body += '<p class="muted">Es mantenen ' + (n - r.affected.length) + ' de ' + n + ' cites' + (done ? ' · ' + done + ' ja realitzades no es toquen' : '') + '.</p>'
  if (r.options.length) {
    body += '<h3>Alternatives vàlides · ' + r.options.length + '</h3>' + r.options.map((o, i) => {
      const pc = prosCons(o.impact, r.affected.length), d0c = Object.keys(o.plan.anchors).filter(p => o.plan.anchors[p] !== approved.anchors[p])
      return '<div class="optcard"><div class="row"><h3>' + String.fromCharCode(65 + i) + ' · ' + esc(o.label) + '</h3>' + pill('0 errors', '', 'circle') + '</div>' +
        '<div class="kpis"><span><b>' + o.impact.moved.length + '</b> cites mogudes</span><span><b>' + o.impact.people.length + '</b> participants</span><span><b>' + (o.impact.dDays > 0 ? '+' : '') + o.impact.dDays + '</b> dies presencials</span><span><b>' + (o.impact.dWait > 0 ? '+' : '') + o.impact.dWait + '</b> min d’espera</span></div>' +
        '<ul class="pc">' + pc.pro.map(t => '<li><span class="sr">Avantatge:</span>✓ ' + t + '</li>').join('') + pc.con.map(t => '<li class="con"><span class="sr">Inconvenient:</span>✗ ' + t + '</li>').join('') + (d0c.length ? '<li class="con">✗ Canvia D0 de ' + d0c.join(', ') + '</li>' : '') + '</ul>' +
        '<details><summary>Veure els canvis</summary>' + table(['Cita', 'Abans', 'Després'], o.impact.moved.map(m => [m.to.p + ' · ' + short[m.to.a] + ' · ' + m.to.v, m.from ? when(m.from) + '<br><small>' + m.from.r.join(' + ') + '</small>' : '—', '<b>' + when(m.to) + '</b><br><small>' + m.to.r.join(' + ') + '</small>'])) + '</details>' +
        btn('Triar l’alternativa ' + String.fromCharCode(65 + i), 'chooseRepair(' + i + ')', 'check', 'primary') + '</div>'
    }).join('')
  } else {
    const proven = r.diagnosis.every(d => d.proven)
    body += note('<h3>' + (proven ? 'Inviable demostrat amb les dades' : 'No s’ha trobat cap alternativa local') + '</h3>' + r.diagnosis.map(d => '<p><b>' + d.x.p + ' · ' + short[d.x.a] + ':</b> ' + esc(d.why) + '</p>').join('') + '<p>No s’amplien finestres ni s’ometen activitats obligatòries (R11). Cal escalar a coordinació: capacitat extraordinària autoritzada o decisió sobre el protocol.</p>', proven ? 'alert' : 'warning') +
      '<div class="optcard"><h3>Habilitar una franja extraordinària autoritzada</h3><p class="muted">Si coordinació pot obrir capacitat addicional (per exemple, un torn extra de l’equip i la sala), Sinapsi la tracta com a franja lliure i torna a buscar alternatives locals. No relaxa cap regla.</p><div class="formgrid"><label>Recursos' + select(extraOptions(), extraOptions()[0][0], '', 'Recursos de la franja', 'xres') + '</label><label>Dia<input id="xday" type="date" min="2027-02-01" max="2027-12-31" value="' + iso(r.inc.d + 1) + '"></label><label>Des de<input id="xs" type="time" step="300" value="08:00"></label><label>Fins a<input id="xe" type="time" step="300" value="10:10"></label></div>' + btn('Afegir la franja i recalcular', 'addExtra()', 'bolt', 'primary') + '</div>' +
      btn('Calcular replanificació global (mou altres participants)', 'globalOption()', 'swap')
  }
  show('Impacte de la incidència', body + row(btn('Tancar sense canvis', 'modal.close()'), ''))
}
// Parells equip + sala habituals i recursos individuals, per a franges extraordinàries.
function extraOptions() {
  const pairsList = [...new Set(D.activitats.map(a => a.grups_simultanis))].map(g => g.split(';')).filter(([g1, g2]) => groupMembers(g1).length === 1 && groupMembers(g2).length === 1).map(([g1, g2]) => [groupMembers(g1)[0] + '+' + groupMembers(g2)[0], resources[groupMembers(g1)[0]].nom + ' + ' + resources[groupMembers(g2)[0]].nom])
  return [...new Map(pairsList).entries(), ...D.recursos.map(r => [r.resource_id, r.nom])]
}
function addExtra() {
  const r = lastRepair, d = day($('xday').value), s = min($('xs').value), e = min($('xe').value)
  if (!(e > s)) return notify('L’hora final ha de ser posterior a la inicial.')
  const inc = { ...r.inc, extra: [...(r.inc.extra || []), ...$('xres').value.split('+').map(x => ({ d, r: x, s, e }))] }
  lastRepair = { inc, ...repair(approved, inc), baseVersion: r.baseVersion, requestKey: r.requestKey }
  showRepair(); notify(lastRepair.options.length ? 'Amb la franja extraordinària hi ha ' + lastRepair.options.length + ' alternatives locals.' : 'Ni amb aquesta franja hi ha alternativa local.')
}
function globalOption() {
  const r = lastRepair, g = globalReplan(approved, r.opts), imp = impactOf(approved.xs, g.xs), err = audit(g)
  const ok = !g.issues.length && !err.length
  show('Replanificació global', note('Últim recurs: es recalculen tots els itineraris pendents. Mou <b>' + imp.moved.length + ' cites</b> de <b>' + imp.people.length + ' participants</b>.' + (g.issues.length ? '<p>Continuen sense agenda: ' + g.issues.map(i => i.p).join(', ') + '. ' + diagnose(g).map(d => d.p + (d.proven ? ' (inviable demostrat)' : ' (no trobat)')).join(', ') + '.</p>' : ''), ok ? 'warning' : 'alert') +
    (ok ? btn('Revisar aquesta replanificació', 'chooseGlobal()', 'check', 'primary') : note('No es pot validar: queden itineraris incomplets. Cal escalar a coordinació.', 'alert')) + btn('Tornar', 'showRepair()'))
  lastRepair.global = ok ? g : null
}
function chooseGlobal() { if (!isCoord()) return denied('proposar una replanificació global'); const r = lastRepair; preview = { plan: r.global, kind: 'repair', label: 'Replanificació global · ' + describeIncident(r.inc), baseVersion: r.baseVersion, incident: describeIncident(r.inc) }; go(0); review() }
function chooseRepair(i) {
  const r = lastRepair, o = r.options[i]
  preview = { plan: o.plan, kind: 'repair', label: String.fromCharCode(65 + i) + ' · ' + o.label + ' · ' + describeIncident(r.inc), baseVersion: r.baseVersion, incident: describeIncident(r.inc), requestKey: r.requestKey, by: role }
  if (!isCoord()) { record({ actor: roleName(), action: 'Proposta enviada a coordinació per validar · ' + preview.label, incident: preview.incident, impact: o.impact.moved.length + ' cites mogudes · ' + o.impact.people.length + ' participants' }); modal.close(); go(0); return notify('Proposta enviada a coordinació. L’agenda vigent no canvia fins que es validi.') }
  const first = o.impact.moved[0]?.to
  who = ''; res = ''; if (first) week = first.d - first.d % 7
  go(0); review()
}
function simulate(i) {
  const code = D.incidencies[i].scenario_id
  preview = { plan: get(code), kind: 'scenario', label: title(code) + ' · des de la base oficial', baseVersion: version }
  who = res = ''; week = 0; go(0); impact()
}
function discard() { if (preview?.by && preview.by !== role && !isCoord()) return denied('descartar propostes d’altres'); if (preview && !isCoord()) record({ actor: roleName(), action: 'Proposta retirada abans de validar · ' + preview.label }); preview = null; who = res = ''; go(0); notify('Proposta descartada. L’agenda validada i les sol·licituds no han canviat.') }
// Explicació d'un escenari oficial, generada a partir del pla calculat (sense textos fixos).
function impact() {
  const q = current(), e = D.incidencies.find(x => x.scenario_id === q.code)
  let body = e ? '<p>' + esc(e.accio) + '</p><small>Escenari independent · avís ' + e.trigger_at.replace('T', ' ') + ' · hora local</small>' : '<p>Agenda de la base oficial</p>'
  if (e) {
    const base = get('BASE', q.mode), imp = impactOf(base.xs, q.xs), opts = optsOf(q)
    const cancelled = initial.filter(x => opts.cancel.includes(x.id)), kept = initial.filter(x => !opts.cancel.includes(x.id))
    body += box('<b>Reserves inicials</b><p>' + (cancelled.map(x => x.id + ' anul·lada (' + when(x) + ')').join(' · ') || 'Cap anul·lada') + '</p><p>' + kept.map(x => x.id + (x.d * 1440 + x.e <= opts.start ? ' realitzada abans de l’avís' : ' es manté') + ' (' + when(x) + ')').join(' · ') + '</p>')
    for (const x of cancelled) { const y = q.xs.find(z => z.p === x.p && z.v === x.v && z.a === x.a); if (y) body += note('<b>' + x.p + ' · ' + short[x.a] + ':</b> <del>' + when(x) + '</del> → <b>' + when(y) + '</b> · ' + y.r.join(' + ') + ' · reserva fins a les ' + hm(y.e + PROTOCOL.marginMin)) }
    if (!q.issues.length) body += note('Comprovació del pla complet: <b>' + audit(q).length + ' errors</b> · ' + q.xs.length + ' activitats · ' + metrics(q.xs).days + ' dies presencials. Respecte de la proposta base calculada des de zero, canvien ' + imp.moved.length + ' cites de ' + imp.people.length + ' participants (escenari independent; per a una agenda ja validada useu la incidència en directe).')
  }
  if (q.issues.length) {
    const dg = diagnose(q), proven = dg.filter(d => d.proven)
    body += note('<h3>' + q.issues.length + ' participant' + (q.issues.length > 1 ? 's' : '') + ' sense itinerari complet · ' + (proven.length === dg.length ? 'inviable demostrat' : proven.length + ' demostrats, ' + (dg.length - proven.length) + ' no trobats') + '</h3>' +
      dg.slice(0, 3).map(d => '<details ' + (d === dg[0] ? 'open' : '') + '><summary><b>' + d.p + '</b> · ' + (d.proven ? 'cap D0 admissible és viable' : 'la cerca no ha trobat solució') + '</summary><ul>' + d.reasons.map(r => '<li>D0 ' + longDate(r.d0) + ': ' + (r.why ? esc(r.why) : 'sense contradicció demostrable') + '</li>').join('') + '</ul></details>').join('') + (dg.length > 3 ? '<p>… i ' + (dg.length - 3) + ' participants més amb la mateixa anàlisi.</p>' : '') +
      '<p>Les dades de partida es conserven. No es valida cap agenda incompleta ni s’amplien finestres (R11). Escalar a coordinació.</p>', 'alert')
  }
  show(title(q.code), body + row(btn('Veure agenda', 'modal.close()', 'cal'), q.issues.length ? btn('Descartar', 'discard()', '', 'primary') : preview ? btn('Revisar proposta', 'review()', 'check', 'primary') : ''))
}
function compare() {
  const q = current(), code = q.code === 'CUSTOM' ? 'BASE' : q.code, a = get(code, 'compact'), b = get(code, 'fast')
  const same = JSON.stringify(a.xs.map(key).sort()) === JSON.stringify(b.xs.map(key).sort())
  const ma = metrics(a.xs), mb = metrics(b.xs)
  show('Comparar estratègies · ' + title(code), '<p>Dues cerques heurístiques sobre les mateixes dades. Cap no garanteix l’òptim global.</p>' +
    note(same ? '<b>Mateix conjunt d’activitats</b> a les dues: ' + a.xs.length + ' = ' + b.xs.length + '. La comparació és justa.' : '<b>Cobertura diferent</b> (' + a.xs.length + ' vs ' + b.xs.length + '). No compareu estalvis.', same ? '' : 'alert') +
    table(['Indicador', modes.compact, modes.fast], [['Itineraris complets', Object.keys(a.anchors).length, Object.keys(b.anchors).length], ['Dies presencials', '<b>' + ma.days + '</b>', mb.days], ['Minuts entre cites del mateix dia', '<b>' + ma.wait + '</b>', mb.wait], ['Canvis d’edifici', ma.cross, mb.cross], ['Dia mitjà de final d’itinerari', date(Math.round(ma.endAvg)), '<b>' + date(Math.round(mb.endAvg)) + '</b>'], ['Errors del validador', audit(a).length, audit(b).length]]) +
    (code === 'BASE' ? '<small>Cota inferior de dies presencials per a la base, demostrada a mà a docs/ALGORISME.md: 137. ' : '<small>') + 'El temps entre cites inclou trasllats i descansos obligatoris. Dades sintètiques: no és un estalvi mesurat en pacients.</small>' +
    Object.entries(modes).map(([m, t], i) => btn('Obrir proposta · ' + t, 'choose(' + i + ')', 'right', 'option')).join(''))
}
function choose(i) { const q = current(), code = q.code === 'CUSTOM' ? 'BASE' : q.code, m = Object.keys(modes)[i]; preview = { plan: get(code, m), kind: 'strategy', label: title(code) + ' · ' + modes[m], baseVersion: version }; go(0) }

// ---------- Revisió humana i traçabilitat ----------
function differences(q, base) {
  const old = Object.fromEntries(base.map(x => [key(x), x])), changes = []
  for (const x of q.xs) {
    const y = old[key(x)]
    if (!y || sig(y) !== sig(x)) changes.push({ key: key(x), id: x.id || y?.id || '', before: y ? when(y) : '—', after: when(x), resBefore: y ? y.r.join('+') : '', resAfter: x.r.join('+') })
    delete old[key(x)]
  }
  return changes.concat(Object.values(old).map(y => ({ key: key(y), id: y.id || '', before: when(y), after: '—', resBefore: y.r.join('+'), resAfter: '' })))
}
const changeRows = diff => diff.map(c => [c.key + (c.id ? ' (' + c.id + ')' : ''), c.before + (c.resBefore ? '<br><small>' + c.resBefore + '</small>' : ''), c.after + (c.resAfter ? '<br><small>' + c.resAfter + '</small>' : '')])
function review() {
  if (!isCoord()) return denied('validar agendes')
  const q = current(), errors = audit(q)
  if (q.issues.length || errors.length) return show('Validació bloquejada', note('<b>No es pot validar.</b> ' + (q.issues.length ? q.issues.length + ' itineraris incomplets. ' : '') + esc(errors.slice(0, 8).join(' · ')), 'alert') + btn('Veure causa', 'impact()'))
  const diff = differences(q, approved?.xs || initial), stale = preview && preview.baseVersion !== version
  const confirmedTouched = diff.filter(c => c.before !== '—' && approved).length
  show('Revisar i validar', '<p>' + esc(preview?.label || title(q.code) + ' · ' + modes[q.mode]) + '</p>' + (preview?.by && preview.by !== 'coord' ? note('Proposta enviada per <b>' + esc((ROLES.find(r => r[0] === preview.by) || [, preview.by])[1]) + '</b>.') : '') +
    note('<b>' + Object.keys(q.anchors).length + ' itineraris complets · 0 errors</b><br>Comprovat ara: finestres, ordre, informes, marges, trasllats, recursos, disponibilitat i reserves confirmades.') +
    (stale ? note('<b>L’agenda validada ha canviat</b> des que es va calcular aquesta proposta (v' + preview.baseVersion + ' → v' + version + '). Cal descartar-la i recalcular.', 'alert') : '') +
    box('<b>' + diff.length + ' canvis</b> respecte de ' + (approved ? 'l’agenda validada v' + version : 'les reserves inicials') + (approved ? ' · ' + confirmedTouched + ' cites confirmades es modifiquen' : ' · ' + q.xs.length + ' activitats noves') + (diff.length ? '<details ' + (diff.length <= 12 ? 'open' : '') + '><summary>Abans i després</summary>' + table(['Cita', 'Abans', 'Després'], changeRows(diff)) + '</details>' : '')) +
    (approved && preview?.kind === 'scenario' ? note('Aquest escenari es calcula des de la base oficial i substituiria tota l’agenda validada. Per a una agenda ja validada, useu la incidència en directe.', 'warning') : '') +
    '<label>Responsable que valida<input id="actor" value="Coordinació" maxlength="60" autocomplete="off"></label><p><label>Motiu<input id="reason" maxlength="180" value="' + esc(preview?.incident || preview?.label || 'Validació inicial') + '"></label></p>' +
    row(btn('Tornar', 'modal.close()'), btn('Validar i publicar', 'approve()', 'check', 'primary', stale ? 'disabled' : '')))
}
function approve() {
  if (!isCoord()) return denied('validar agendes')
  if (!preview && approved) return notify('No hi ha cap proposta pendent de validar.')   // evita aplicar dues vegades
  const q = current(), actor = $('actor').value.trim(), reason = $('reason').value.trim()
  if (preview && preview.baseVersion !== version) return show('Cal recalcular', note('L’agenda de partida ha canviat. Descarta aquesta proposta i torna-la a calcular.', 'alert') + btn('Descartar', 'discard()', '', 'primary'))
  if (!actor || !reason) return show('Falten dades', note('Cal indicar el responsable i el motiu.', 'warning') + btn('Tornar a la revisió', 'review()'))
  const errors = audit(q)
  if (q.issues.length || errors.length) return show('Revisió necessària', note('La comprovació final ha fallat: ' + esc(errors.slice(0, 5).join(' · ')), 'alert'))
  const before = approved, diff = differences(q, approved?.xs || initial), m0 = metrics(approved?.xs || initial), m1 = metrics(q.xs)
  approved = q; version++
  const kind = preview?.kind || 'inicial', incident = preview?.incident || '', reqKey = preview?.requestKey
  preview = null
  // Sol·licituds afectades pel canvi: es resolen explícitament, mai s'esborren en silenci.
  for (const c of diff) if (requests[c.key]?.status === 'pendent') Object.assign(requests[c.key], { status: c.key === reqKey ? 'acceptada' : 'resolta per un altre canvi', resolved: new Date().toLocaleString('ca-ES') })
  // Avisos simulats als participants amb cites confirmades modificades.
  if (before) for (const c of diff) if (c.before !== '—') {
    const p = c.key.split('-')[0], a = +c.key.split('-')[2], x = q.xs.find(y => key(y) === c.key), y = before.xs.find(z => key(z) === c.key)
    notices.unshift({ p, time: new Date().toLocaleString('ca-ES'), text: short[a] + ': la cita del ' + longDate(y.d).toLowerCase() + ' a les ' + hm(y.s) + ' passa al ' + longDate(x.d).toLowerCase() + ' a les ' + hm(x.s) + ' (edifici ' + building(x) + ', ' + resources[x.r[1]].nom + ').' })
  }
  record({ actor, action: 'Agenda validada v' + version + ' · ' + reason, kind, incident, from: 'v' + (version - 1), to: 'v' + version, impact: diff.length + ' canvis · dies presencials ' + m0.days + ' → ' + m1.days + ' · minuts entre cites ' + m0.wait + ' → ' + m1.wait, detail: diff })
  go(0); notify('Agenda v' + version + ' validada. Avisos simulats al portal (no s’envia cap missatge real).')
}
function resetDemo() { show('Restablir la demostració', '<p>Es tornarà a l’estat inicial: només AP001 i AP002, cap agenda validada, cap sol·licitud ni avís i historial buit. Equival a obrir la web amb <code>#reset</code>.</p>' + btn('Restablir ara', 'resetNow()', 'history', 'primary')) }
function resetNow() { approved = null; version = 0; log = []; requests = {}; notices = []; attend = {}; preview = null; lastRepair = null; role = 'coord'; published = {}; reminders = {}; save(); who = res = ''; week = 0; go(0); notify('Demo restablerta') }
function historyPage() {
  return intro('Historial de canvis', btn('Restablir demo', 'resetDemo()', 'history')) + '<div class="card pad"><h2>Registre local</h2><small>Qui, què, quan, per què i amb quin impacte. Les simulacions descartades no hi consten perquè no modifiquen res.</small>' +
    log.map(x => box('<small>#' + x.n + ' · ' + esc(x.time) + ' · ' + esc(x.actor) + ' · ' + esc(x.protocol) + (x.from ? ' · ' + x.from + ' → ' + x.to : '') + '</small><h3>' + esc(x.action) + '</h3>' + (x.incident ? '<p>Incidència: ' + esc(x.incident) + '</p>' : '') + (x.impact ? '<p class="muted">' + esc(x.impact) + '</p>' : '') + (x.detail?.length ? '<details><summary>' + x.detail.length + ' canvis · abans i després</summary>' + table(['Cita', 'Abans', 'Després'], x.detail.slice(0, 200).map(c => [esc(c.key) + (c.id ? ' (' + c.id + ')' : ''), esc(c.before) + (c.resBefore ? '<br><small>' + esc(c.resBefore) + '</small>' : ''), esc(c.after) + (c.resAfter ? '<br><small>' + esc(c.resAfter) + '</small>' : '')])) + (x.detail.length > 200 ? '<p>… ' + (x.detail.length - 200) + ' més (vegeu CSV)</p>' : '') + '</details>' : ''))).join('') +
    box('Inici · AP001 i AP002 confirmades · 31 de gener de 2027') + '</div>'
}
function protocol() {
  return intro('Protocol i regles') + '<div class="card"><div class="pad"><h2>Calendari d’activitats</h2><p>X obligatòria · O condicionada a acceptació i elegibilitat · D0 primera administració</p></div>' + table(['Activitat', 'Minuts', 'Grups', ...visits], D.schedule_of_activities.map((x, i) => [x.activity_id + ' · ' + short[i + 1], activities[i + 1].durada_min, activities[i + 1].grups_simultanis.replace(';', ' + '), ...visits.map(v => x[v])]).concat([['Finestra en dies', '', '', ...D.visites.map(v => v.dia_min + '…' + v.dia_max)]])) +
    '<div class="pad"><h2>Restriccions del protocol</h2>' + D.regles.map(x => '<div class="line"><b>' + x.rule_id + '</b> ' + pill(x.type === 'HARD' ? 'Dura' : 'Preferència', x.type === 'HARD' ? 'bad' : '') + ' &nbsp; ' + esc(x.descripcio) + '</div>').join('') + '<p class="muted" style="margin-top:12px">Les dependències estructurades (informes, precedències, D0) són a protocol.js, versionades amb el protocol ' + PROTO_LABEL + '.</p></div></div>'
}

// ---------- Visita: plantilles per professional i esborrany de curs clínic (via 03, E12) ----------
// Es generen a partir del SoA i del registre_clinic_demo. Són esborranys: no es registra res en cap sistema clínic.
let visitP = 'P001', visitV = 'B', drafts = {}
const FIELDS = {
  Neurologia: ['Situació clínica', 'Revisió d’esdeveniments adversos', 'Medicació concomitant', 'Resultats revisats', 'Observacions'],
  Infermeria: ['Constants', 'Extracció', 'Administració i observació', 'Incidències'],
  Neuropsicologia: ['Puntuacions', 'Observacions'],
  Imatge: ['Prova realitzada', 'Estat de l’informe']
}
function clinicalState(p, v) {
  // Continuïtat: els AE actius de visites anteriors es recuperen com a pendents de revisió; els tancats queden a l'historial.
  const before = visits.slice(0, visits.indexOf(v) + 1)
  const recs = D.registre_clinic_demo.filter(r => r.participant_id === p && before.includes(r.visit_id))
  return { active: recs.filter(r => r.tipus === 'AE' && r.estat === 'ACTIU'), closed: recs.filter(r => r.tipus === 'AE' && r.estat !== 'ACTIU'), meds: recs.filter(r => r.tipus === 'CONMED'), nps: recs.filter(r => r.tipus === 'NPS') }
}
function visitPage(q) {
  const acts = needed(visitP, visitV), st = clinicalState(visitP, visitV), xs = q.xs.filter(x => x.p === visitP && x.v === visitV).sort(chrono)
  const byService = {}
  for (const a of acts) (byService[activities[a].servei] ??= []).push(a)
  const k = visitP + '-' + visitV
  const auto = 'Visita ' + visitOf[visitV].nom + ' · ' + visitP + ' · ' + PROTO_LABEL + '\n' +
    'Activitats del protocol: ' + acts.map(a => activities[a].activity_id + ' ' + short[a]).join(', ') + '.\n' +
    (st.active.length ? 'AE pendents de revisió: ' + st.active.map(r => r.record_id + ' (' + r.valor_sintetic + ')').join(', ') + '.\n' : 'Cap AE actiu pendent.\n') +
    (st.meds.length ? 'Medicació concomitant registrada: ' + st.meds.map(r => r.valor_sintetic).join(', ') + '.\n' : '') +
    (st.nps.length ? 'Darrera avaluació neuropsicològica: ' + st.nps.map(r => r.valor_sintetic).join(', ') + '.\n' : '') +
    '[Completar per l’equip: situació clínica, valoració i pla]'
  return intro('Preparació de la visita', select(options, visitP, 'visitP=this.value;render()', 'Participant') + select(visits.map(v => [v, visitOf[v].nom]), visitV, 'visitV=this.value;render()', 'Visita'), 'Via 03 · Captura i curs clínic · Extensió') +
    note('<b>Esborrany de demostració.</b> Plantilles generades a partir del SoA de ' + PROTO_LABEL + ' i del registre clínic sintètic. Cap camp no es desa en cap sistema clínic. El professional revisa i valida.', 'warning') +
    '<div class="grid2">' +
    box('<h3>Agenda de la visita</h3>' + (xs.map(x => '<div class="line">' + when(x) + ' · ' + short[x.a] + ' · ' + x.r.join(' + ') + '</div>').join('') || '<p>Sense cites a l’agenda actual.</p>')) +
    box('<h3>Continuïtat de la informació</h3>' + (st.active.length ? st.active.map(r => '<p>' + pill('Pendent de revisió', 'amber', 'alert') + ' ' + r.record_id + ' · ' + esc(r.valor_sintetic) + ' <small>(obert a ' + r.visit_id + ')</small></p>').join('') : '<p>Cap AE actiu.</p>') + (st.closed.length ? '<details><summary>Historial (' + st.closed.length + ' AE tancats)</summary>' + st.closed.map(r => '<p>' + r.record_id + ' · ' + esc(r.valor_sintetic) + ' · ' + pill('Tancat') + '</p>').join('') + '</details>' : '') + st.meds.map(r => '<p>Medicació: ' + esc(r.valor_sintetic) + ' · ' + r.estat.toLowerCase() + '</p>').join('') + st.nps.map(r => '<p>Neuropsicologia: ' + esc(r.valor_sintetic) + '</p>').join('')) + '</div>' +
    Object.entries(byService).map(([sv, as]) => '<section class="card pad" style="margin-top:14px"><h2>' + sv + '</h2><p class="muted">' + as.map(a => activities[a].activity_id + ' · ' + activities[a].nom + (D.schedule_of_activities[a - 1][visitV] === 'O' ? ' (condicional: activada)' : ' (obligatòria)')).join(' · ') + '</p><div class="formgrid">' + (FIELDS[sv] || ['Observacions']).map(f => '<label>' + f + '<input placeholder="—"></label>').join('') + '</div></section>').join('') +
    '<section class="card pad" style="margin-top:14px"><h2>Esborrany de curs clínic</h2><textarea id="draft" rows="9" style="width:100%;font:inherit;padding:10px;border-radius:9px;border:1px solid #c6d3db" aria-label="Esborrany de curs clínic">' + esc(drafts[k] ?? auto) + '</textarea><div class="flex" style="margin-top:10px">' + btn('Marcar com a revisat pel professional', 'reviewDraft()', 'check', 'primary') + btn('Imprimir', 'window.print()', 'print') + '</div></section>'
}
function reviewDraft() {
  const k = visitP + '-' + visitV; drafts[k] = $('draft').value
  record({ actor: 'Professional (demo)', action: 'Esborrany de curs clínic revisat · ' + k + ' · no s’ha enviat a cap sistema clínic' })
  render(); notify('Esborrany marcat com a revisat (simulació)')
}

// ---------- Portal del participant i acompanyant (simulació) ----------
const live = () => approved?.xs || initial
function portal() {
  const now = approved ? nowOf(approved) : -1440
  const xs = live().filter(x => x.p === person).sort(chrono), next = xs.filter(x => x.d * 1440 + x.e > now), past = xs.filter(x => x.d * 1440 + x.e <= now)
  const myReq = Object.entries(requests).filter(([k]) => k.startsWith(person + '-')), myNotices = notices.filter(n => n.p === person)
  const first = next[0]
  const card = x => {
    const r = requests[key(x)], comp = people[x.p].acompanyant_nps === 'YES' && x.a === 4
    return box(row('<b class="big">' + hm(x.s) + ' – ' + hm(x.e) + ' · ' + short[x.a] + '</b>', pill('Confirmada', '', 'circle')) +
      '<p>Edifici ' + building(x) + ' · ' + resources[x.r[1]].nom + '</p>' + (comp ? '<p class="companion">' + icon('people') + ' <b>Vine amb la persona que t’acompanya.</b></p>' : '') +
      (r?.status === 'pendent' ? '<p>' + pill('Canvi demanat · pendent', 'amber', 'clock') + ' Mentrestant, aquesta cita continua vigent.</p>' : r?.status === 'rebutjada' ? '<p>' + pill('Canvi no possible', 'bad') + ' Es manté aquesta cita. ' + esc(r.note || '') + '</p>' : '') +
      '<div class="flex">' + (attend[key(x)] ? pill('Assistència confirmada', '', 'check') : btn('Confirmo que hi aniré', 'confirmAttend(\'' + key(x) + '\')', 'check')) + (r?.status === 'pendent' ? '' : btn('Demanar un canvi', 'requestChange(\'' + key(x) + '\')', 'swap')) + '</div>')
  }
  let out = '<div class="patient">' + intro('Les meves cites', personSelect() + btn('Imprimir', 'window.print()', 'print'), 'Portal de demostració · ' + person) +
    note('Simulació: aquest portal no envia missatges reals. Només es mostren cites <b>confirmades</b> per coordinació. Per a dubtes clínics, truca a l’equip de la Unitat de Memòria.')
  if (myNotices.length) out += '<section aria-label="Avisos"><h2>Avisos</h2>' + myNotices.slice(0, 5).map(n => box('<b>Canvi a la teva agenda</b><p>' + esc(n.text) + '</p><small>' + esc(n.time) + ' · missatge simulat</small>', 'noticebox')).join('') + '</section>'
  if (myReq.length) out += '<h2>Les meves sol·licituds</h2>' + myReq.map(([k, r]) => box('<b>' + short[+k.split('-')[2]] + '</b> · ' + pill(r.status === 'pendent' ? 'Pendent' : r.status === 'acceptada' ? 'Acceptada' : r.status === 'rebutjada' ? 'Rebutjada' : 'Resolta', r.status === 'pendent' ? 'amber' : r.status === 'rebutjada' ? 'bad' : '') + '<small>Demanada ' + esc(r.time) + (r.resolved ? ' · resolta ' + esc(r.resolved) : '') + '</small>')).join('')
  if (!first) return out + box(approved ? 'No tens cap cita pendent.' : 'Encara no tens cites confirmades. Coordinació t’avisarà quan l’agenda estigui validada.') + '</div>'
  out += '<section class="nextvisit" aria-label="Pròxima cita"><div class="eyebrow">Pròxima cita</div><h2>' + longDate(first.d) + '</h2><p class="big">A les <b>' + hm(first.s) + '</b> · ' + short[first.a] + ' · Edifici ' + building(first) + ', ' + resources[first.r[1]].nom + '</p></section>'
  let lastDay = null
  for (const x of next) { if (x.d !== lastDay) { const n = next.filter(y => y.d === x.d); out += '<h2>' + longDate(x.d) + '</h2><p class="muted">' + n.length + ' activitat' + (n.length > 1 ? 's' : '') + ' aquest dia · de ' + hm(n[0].s) + ' a ' + hm(n[n.length - 1].e) + '</p>'; lastDay = x.d } out += card(x) }
  out += faq()
  if (past.length) out += '<details><summary>Cites ja realitzades (' + past.length + ')</summary>' + past.map(x => '<div class="line">' + when(x) + ' · ' + short[x.a] + '</div>').join('') + '</details>'
  return out + '</div>'
}
// Consultes freqüents: només informació logística derivada de les dades; els dubtes clínics es deriven a l'equip.
function faq() {
  const p = people[person], comp = p.acompanyant_nps === 'YES'
  const qa = [
    ['On he d’anar?', 'L’edifici i la sala apareixen a cada cita. Les proves d’imatge (RM i PET) són a l’edifici B; la resta, a l’edifici A.'],
    ['Quant duraran les cites d’un dia?', 'A cada dia es mostra l’hora d’inici i de final. Entre proves hi ha temps de trasllat o descans previstos.'],
    ['He de venir acompanyat/ada?', comp ? 'Sí, a l’avaluació neuropsicològica cal venir amb la persona que t’acompanya.' : 'No és obligatori per a cap cita, però pots venir amb algú si ho prefereixes.'],
    ['No puc venir a una cita', 'Prem «Demanar un canvi». La cita es manté fins que coordinació respongui i veuràs l’estat aquí.'],
    ['Tinc un dubte sobre la medicació, un símptoma o una prova', 'Aquest portal no respon preguntes clíniques. Truca a l’equip de la Unitat de Memòria (telèfon de l’equip que consta al full d’informació de l’estudi).']
  ]
  return '<section aria-label="Preguntes freqüents"><h2>Preguntes freqüents</h2>' + qa.map(([q, a], i) => '<details class="box"' + (i === 4 ? ' open' : '') + '><summary>' + q + '</summary><p>' + a + '</p></details>').join('') + '</section>'
}
function confirmAttend(k) { attend[k] = true; record({ actor: person + ' (portal)', action: 'Assistència confirmada · ' + k }); render(); notify('Assistència confirmada (simulació)') }
function requestChange(k) {
  if (requests[k]?.status === 'pendent') return
  requests[k] = { status: 'pendent', time: new Date().toLocaleString('ca-ES'), p: k.split('-')[0] }
  const x = live().find(y => key(y) === k)
  record({ actor: k.split('-')[0] + ' (portal)', action: 'Canvi sol·licitat · ' + k + ' · ' + (x ? when(x) : '') })
  render(); notify('Sol·licitud registrada. La cita es manté fins que coordinació respongui.')
}
function inbox() {
  const pend = Object.entries(requests).filter(([, r]) => r.status === 'pendent')
  show('Sol·licituds pendents', pend.map(([k, r]) => {
    const x = live().find(y => key(y) === k)
    return box('<h3>' + k + ' · ' + (x ? short[x.a] : '') + '</h3><p>' + (x ? when(x) : 'Cita no trobada a l’agenda vigent') + ' · demanada ' + esc(r.time) + '</p>' + (preview ? note('Hi ha una proposta oberta. Descarta-la per atendre la sol·licitud.', 'warning') : '<div class="flex">' + (x && approved ? btn('Veure alternatives', 'moveRequest(\'' + k + '\')', 'swap', 'primary') : '') + btn('Rebutjar i mantenir la cita', 'rejectRequest(\'' + k + '\')') + '</div>'))
  }).join('') || '<p>No hi ha sol·licituds pendents.</p>')
}
function rejectRequest(k) {
  if (!isCoord()) return denied('respondre sol·licituds')
  Object.assign(requests[k], { status: 'rebutjada', resolved: new Date().toLocaleString('ca-ES'), note: 'Coordinació et trucarà per buscar una solució.' })
  notices.unshift({ p: k.split('-')[0], time: new Date().toLocaleString('ca-ES'), text: 'No hem pogut canviar la cita de ' + short[+k.split('-')[2]] + '. Es manté l’hora prevista.' })
  record({ actor: 'Coordinació', action: 'Sol·licitud rebutjada · ' + k + ' · es manté la cita' }); modal.close(); render(); notify('Sol·licitud rebutjada. La cita es manté.')
}
function download() {
  const q = current(), rows = planRows(q, x => statusOf(x), x => (!who || x.p === who) && (!res || x.r.includes(res)))
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })); a.download = 'Sinapsi-' + q.code + '-v' + version + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
render()
