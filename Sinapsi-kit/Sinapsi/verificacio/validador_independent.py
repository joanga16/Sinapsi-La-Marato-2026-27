#!/usr/bin/env python3
"""Validador independent de Sinapsi (NEURO-RUTA 02 v2.1).

Escrit des de zero en Python, sense reutilitzar cap funció del motor JavaScript. Llegeix
directament els CSV oficials i una agenda exportada (CSV de Sinapsi) i comprova R01-R12.

Ús:
  python3 -I validador_independent.py DADES agenda.csv [--escenari E01]
        [--bloqueig RECURS_O_GRUP,AAAA-MM-DD,HH:MM,HH:MM]... [--avis AAAA-MM-DDTHH:MM]
        [--cancel AP002]...

Sortida: llista d'errors per regla i resum. Codi de sortida 0 si no hi ha errors.
Interpretacions (les mateixes que documenta docs/ALGORISME.md, però implementades de nou):
  * Una cita que acaba abans del moment de l'avís es considera realitzada: no es torna a
    comprovar contra el calendari (ja ha passat), però sí l'ordre i les dependències.
  * E02: la persona no pot venir a la franja cancel·lada.
"""
import csv, sys, re, argparse
from datetime import date, datetime, timedelta
from collections import defaultdict

ORIGIN = date(2027, 2, 1)


def rd(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def dnum(s):
    return (date.fromisoformat(s[:10]) - ORIGIN).days


def mins(s):
    h, m = s.split(':')
    return int(h) * 60 + int(m)


def wd(d):
    return (ORIGIN + timedelta(days=d)).isoweekday()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('dades')
    ap.add_argument('agenda')
    ap.add_argument('--escenari', default=None)
    ap.add_argument('--bloqueig', action='append', default=[])
    ap.add_argument('--cancel', action='append', default=[])
    ap.add_argument('--franja', action='append', default=[], help='franja extraordinària autoritzada RECURS,AAAA-MM-DD,HH:MM,HH:MM')
    ap.add_argument('--avis', default=None)
    ap.add_argument('--absencia', action='append', default=[], help='PARTICIPANT,AAAA-MM-DD,HH:MM,HH:MM')
    ap.add_argument('--previa', default=None, help='agenda validada abans de la incidència (cites que poden constar com a fetes)')
    a = ap.parse_args()
    D = a.dades.rstrip('/') + '/'

    recursos = {r['resource_id']: r for r in rd(D + 'recursos.csv')}
    activitats = {r['activity_id']: r for r in rd(D + 'activitats.csv')}
    visites = rd(D + 'visites.csv')
    ordre_visites = [v['visit_id'] for v in visites]
    finestra = {v['visit_id']: (int(v['dia_min']), int(v['dia_max'])) for v in visites}
    soa = rd(D + 'schedule_of_activities.csv')
    participants = {r['participant_id']: r for r in rd(D + 'participants.csv')}
    disp = defaultdict(dict)
    for r in rd(D + 'disponibilitat_participants.csv'):
        disp[r['participant_id']][int(r['dia_setmana_iso'])] = (mins(r['inici']), mins(r['fi']))
    tancats = {dnum(r['data']) for r in rd(D + 'tancaments.csv')}
    inicials = rd(D + 'cites_inicials.csv')
    incid = {r['scenario_id']: r for r in rd(D + 'incidencies.csv')}
    agenda = rd(a.agenda)

    escenari = a.escenari or (agenda[0].get('escenari') if agenda else 'BASE') or 'BASE'
    blocs, cancel, absencies, retard = [], set(a.cancel), [], {}
    avis = -1440
    if escenari in incid:
        e = incid[escenari]
        avis = dnum(e['trigger_at']) * 1440 + mins(e['trigger_at'][11:16])
        if e['type'].startswith('BLOCK'):
            ds = e['data_o_periode'].split('/')
            blocs.append((e['target_id'], dnum(ds[0]), dnum(ds[-1]), mins(e['inici']), mins(e['fi'])))
            if e['reference']:
                cancel.add(e['reference'])
        elif e['type'] == 'CANCEL_APPOINTMENT':
            cancel.add(e['reference'])
            absencies.append((e['target_id'], dnum(e['data_o_periode']), mins(e['inici']), mins(e['fi'])))
        elif e['type'] == 'RESULT_DELAY':
            n = int(re.search(r'(\d+)\s*dies', e['accio']).group(1))
            retard[(e['target_id'], 'S', e['reference'])] = n
        elif e['type'] == 'LIMIT_AVAILABILITY':
            t = e['accio'].lower()
            h = re.search(r'(\d\d:\d\d)-(\d\d:\d\d)', t)
            noms = ['dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte', 'diumenge']
            disp[e['target_id']] = {i + 1: (mins(h.group(1)), mins(h.group(2))) for i, n in enumerate(noms) if n in t}
    for b in a.bloqueig:
        r, dd, s, f = b.split(',')
        blocs.append((r, dnum(dd), dnum(dd), mins(s), mins(f)))
    for b in a.absencia:
        p, dd, s, f = b.split(',')
        absencies.append((p, dnum(dd), mins(s), mins(f)))
    if a.avis:
        avis = max(avis, dnum(a.avis) * 1440 + mins(a.avis[11:16]))

    # Calendari: intervals FREE per (recurs, dia); RESERVED de cites cancel·lades queda alliberat.
    free = defaultdict(list)
    for r in rd(D + 'calendaris_2027.csv'):
        if r['status'] == 'FREE' or (r['status'] == 'RESERVED' and r['reference'] in cancel):
            free[(r['resource_id'], dnum(r['data']))].append((mins(r['inici']), mins(r['fi'])))

    for x in a.franja:
        r, dd, s, f = x.split(',')
        free[(r, dnum(dd))].append((mins(s), mins(f)))

    def bloquejat(res, d, s, f):
        for (t, d1, d2, bs, bf) in blocs:
            if d1 <= d <= d2 and (t == res or t == recursos[res]['group_id']) and s < bf and bs < f:
                return True
        return False

    errors = defaultdict(list)

    def err(regla, msg):
        errors[regla].append(msg)

    cites = []
    for r in agenda:
        cites.append(dict(id=r.get('cita_id', ''), p=r['participant'], v=r['visita'], a=r['activitat'],
                          d=dnum(r['data']), s=mins(r['inici']), f=mins(r['fi']),
                          res=r['recursos'].replace(';', '+').split('+'), d0=r.get('D0', '')))
    cites.sort(key=lambda c: (c['d'], c['s']))
    previa = set()
    if a.previa:
        for r in rd(a.previa):
            previa.add((r['participant'], r['visita'], r['activitat'], dnum(r['data']), mins(r['inici'])))

    # R10: reserves inicials no cancel·lades presents i intactes.
    for ini in inicials:
        if ini['appointment_id'] in cancel:
            continue
        ok = any(c['p'] == ini['participant_id'] and c['a'] == ini['activity_id'] and c['d'] == dnum(ini['data'])
                 and c['s'] == mins(ini['inici']) and c['f'] == mins(ini['fi'])
                 and sorted(c['res']) == sorted(ini['resource_ids'].split(';')) for c in cites)
        if not ok:
            err('R10', f"{ini['appointment_id']} confirmada i no cancel·lada no es conserva intacta")

    def es_inicial(c):
        return any(c['p'] == i['participant_id'] and c['a'] == i['activity_id'] and c['d'] == dnum(i['data'])
                   and c['s'] == mins(i['inici']) for i in inicials if i['appointment_id'] not in cancel)

    ocupacio = defaultdict(list)
    carrega = defaultdict(int)
    for c in cites:
        nom = f"{c['p']}-{c['v']}-{c['a']} {c['d']}"
        act = activities_row = activitats[c['a']]
        if c['f'] - c['s'] != int(act['durada_min']):
            err('R07', nom + ' durada incorrecta')
        grups = act['grups_simultanis'].split(';')
        if len(c['res']) != len(grups) or sorted(recursos[x]['group_id'] for x in c['res']) != sorted(grups):
            err('R07', nom + ' no reserva exactament un recurs de cada grup')
        if c['d'] in tancats:
            err('R07', nom + ' en dia de tancament')
        inicial = es_inicial(c)
        # Només pot constar com a realitzada una cita que ja existia abans de l'avís.
        feta = c['d'] * 1440 + c['f'] <= avis and (inicial or (c['p'], c['v'], c['a'], c['d'], c['s']) in previa)
        ja_prevista = (c['p'], c['v'], c['a'], c['d'], c['s']) in previa
        if not feta and not inicial:
            # Una cita nova o moguda no pot començar abans de l'avís; una que ja era a l'agenda
            # validada i no canvia (p. ex. en curs en el moment de l'avís) es manté.
            if c['d'] * 1440 + c['s'] < avis and not ja_prevista:
                err('R10', nom + ' programada abans de l\'avís de la incidència')
            for x in c['res']:
                if not any(l <= c['s'] and c['f'] + 10 <= h for (l, h) in free[(x, c['d'])]):
                    err('R07', nom + f' {x} no cap en una franja FREE amb el marge de 10 min')
                extra = any(r.split(',')[0] == x and dnum(r.split(',')[1]) == c['d'] and mins(r.split(',')[2]) <= c['s'] and c['f'] + 10 <= mins(r.split(',')[3]) for r in a.franja)
                if bloquejat(x, c['d'], c['s'], c['f'] + 10) and not extra:
                    err('R07', nom + f' {x} se solapa amb un bloqueig (marge inclòs)')
        # R09: disponibilitat de la persona (i acompanyant).
        h = disp[c['p']].get(wd(c['d']))
        if not feta:
            if not h or c['s'] < h[0] or c['f'] > h[1]:
                err('R09', nom + ' fora de la disponibilitat del participant')
            for (p, d, s, f) in absencies:
                if p == c['p'] and d == c['d'] and c['s'] < f and s < c['f']:
                    err('R09', nom + ' dins d\'una absència declarada')
        for x in c['res']:
            ocupacio[(x, c['d'])].append((c['s'], c['f'] + 10, nom))
        carrega[(c['p'], c['d'])] += c['f'] - c['s']

    # R07: cap solapament de recursos (marge inclòs).
    for (x, d), ivs in ocupacio.items():
        ivs.sort()
        for (s1, f1, n1), (s2, f2, n2) in zip(ivs, ivs[1:]):
            if s2 < f1:
                err('R07', f'{x} dia {d}: {n1} i {n2} se solapen (marge inclòs)')
    # R08: màxim diari.
    for (p, d), m in carrega.items():
        if m > int(participants[p]['max_min_actius_dia']):
            err('R08', f'{p} dia {d}: {m} min actius > {participants[p]["max_min_actius_dia"]}')

    edifici = lambda c: recursos[[x for x in c['res'] if recursos[x]['group_id'] in
                                  ('CONS', 'BOX', 'SALA_NPS', 'SALA_RM', 'SALA_PET', 'CADIRA')][0]]['edifici']
    incomplets = []
    for p, P in participants.items():
        cs = [c for c in cites if c['p'] == p]
        d0s = {c['d0'] for c in cs if c['d0']}
        if not d0s:
            incomplets.append(p)
            if any(not es_inicial(c) for c in cs):
                err('R11', f'{p} sense D0 però amb cites noves')
            continue
        d0 = dnum(d0s.pop())
        if not (dnum(P['d0_min']) <= d0 <= dnum(P['d0_max'])):
            err('R02', f'{p} D0 fora del rang admissible')
        # R07/R08: mateixa persona, sense solapaments i amb trasllat/descans.
        for x, y in zip(cs, cs[1:]):
            if x['d'] == y['d']:
                trasllat = 5 if edifici(x) == edifici(y) else 15
                descans = 15 if x['a'] == 'A04' else 0
                if y['s'] < x['f'] + max(trasllat, descans):
                    err('R08', f"{p} dia {x['d']}: {x['a']}→{y['a']} sense prou trasllat/descans")
        # R01: el consentiment és la primera activitat.
        if not cs or cs[0]['a'] != 'A01':
            err('R01', f'{p} la primera activitat no és el consentiment')
        # R12: visites en ordre i sense encavalcar-se.
        for x, y in zip(cs, cs[1:]):
            if ordre_visites.index(x['v']) > ordre_visites.index(y['v']):
                err('R12', f"{p}: {y['v']} comença abans d'acabar {x['v']}")
        tau = P['accepta_tau'] == 'YES' and P['elegible_tau'] == 'YES'
        for v in ordre_visites:
            vc = [c for c in cs if c['v'] == v]
            req = sorted(r['activity_id'] for r in soa if r[v] == 'X' or (r[v] == 'O' and tau))
            if sorted(c['a'] for c in vc) != req:
                err('SoA', f'{p} {v}: activitats {sorted(c["a"] for c in vc)} ≠ requerides {req}')
                continue
            lo, hi = finestra[v]
            for c in vc:
                if not (d0 + lo <= c['d'] <= d0 + hi):
                    err('R02', f"{p} {v} {c['a']} fora de finestra")
            A = {c['a']: c for c in vc}
            t = lambda c: c['d'] * 1440 + c['s']
            if vc[-1]['a'] != 'A10':
                err('R03', f'{p} {v}: A10 no és l\'última')
            if 'A03' in A and 'A02' in A and not t(A['A03']) < t(A['A02']):
                err('R03', f'{p} {v}: A03 no precedeix A02')
            if 'A08' in A and not t(A['A02']) < t(A['A08']):
                err('R03', f'{p} {v}: A08 no és posterior a A02')
            if 'A09' in A and not t(A['A08']) < t(A['A09']):
                err('R05', f'{p} {v}: A09 no és posterior a A08')
            if v == 'B' and A['A09']['d'] != d0:
                err('R02', f'{p} B: A09 no és el dia D0')
            if v == 'S':
                inf = [(A['A03']['d'] + 2) * 1440 + 480,
                       (A['A05']['d'] + 1 + retard.get((p, 'S', 'A05'), 0)) * 1440 + 480,
                       (A['A06']['d'] + 1) * 1440 + 480]
                if t(A['A08']) < max(inf):
                    err('R04', f'{p} S: A08 abans dels informes d\'A03/A05/A06')
                if 'A07' in A and A['A07']['d'] == A['A06']['d']:
                    err('R06', f'{p} S: PET amiloide i tau el mateix dia')
            if v in ('W8', 'W16') and t(A['A08']) < (A['A05']['d'] + 1) * 1440 + 480:
                err('R05', f'{p} {v}: A08 abans de l\'informe de RM')

    total = sum(len(x) for x in errors.values())
    print(f'Escenari {escenari}: {len(cites)} cites, {len(participants) - len(incomplets)} itineraris complets, '
          f'{len(incomplets)} incomplets {incomplets if incomplets else ""}')
    for regla in sorted(errors):
        print(f'  {regla}: {len(errors[regla])} errors')
        for m in errors[regla][:5]:
            print('     -', m)
    print('RESULTAT:', 'VÀLIDA' if not total else f'{total} ERRORS')
    sys.exit(1 if total else 0)


if __name__ == '__main__':
    main()
