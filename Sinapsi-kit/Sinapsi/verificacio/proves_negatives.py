#!/usr/bin/env python3
"""Proves negatives i de frontera per al validador independent.

Parteix d'agendes vàlides exportades per Sinapsi i hi introdueix errors deliberats. Cada prova
indica la regla que s'espera que el validador detecti. També inclou les proves de frontera de
l'avaria de RM: marge que acaba just a l'inici del bloqueig (vàlid) i solapament de 5 min (invàlid).

Ús: python3 -I proves_negatives.py DADES CARPETA_AGENDES
"""
import csv, sys, os, subprocess, tempfile, shutil

DADES, CARP = sys.argv[1], sys.argv[2]
VAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validador_independent.py')


def llegeix(nom):
    with open(os.path.join(CARP, nom), encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def valida(files, extra=(), dades=DADES):
    with tempfile.NamedTemporaryFile('w', suffix='.csv', delete=False, encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(files[0].keys()))
        w.writeheader()
        w.writerows(files)
    r = subprocess.run([sys.executable, '-I', VAL, dades, f.name, *extra], capture_output=True, text=True)
    os.unlink(f.name)
    return r.returncode, r.stdout


def troba(rows, **kw):
    return next(i for i, r in enumerate(rows) if all(r[k] == v for k, v in kw.items()))


def hhmm(t):
    return f'{t // 60:02d}:{t % 60:02d}'


def mn(s):
    return int(s[:2]) * 60 + int(s[3:5])


base = llegeix('agenda_BASE_compact.csv')
e01 = llegeix('agenda_E01_compact.csv')
casos = []


def cas(nom, esperat, rows, extra=(), dades=DADES):
    casos.append((nom, esperat, rows, extra, dades))


r = [x for x in base if not (x['participant'] == 'P002' and x['activitat'] == 'A06')]
cas('Eliminar el PET amiloide obligatori de P002', 'SoA', r)

r = [dict(x) for x in base]; i = troba(r, participant='P001', visita='S', activitat='A08')
j = troba(r, participant='P001', visita='S', activitat='A06'); r[i]['data'] = r[j]['data']
cas('A08 de selecció el mateix dia del PET (informe no disponible)', 'R04', r)

r = [dict(x) for x in base]; i = troba(r, participant='P004', visita='W4', activitat='A03'); j = troba(r, participant='P004', visita='W4', activitat='A02')
for k in ('data', 'inici', 'fi'): pass
r[i]['data'], r[j]['data'] = r[j]['data'], r[i]['data']
r[i]['inici'], r[j]['inici'] = r[j]['inici'], r[i]['inici']
r[i]['fi'] = hhmm(mn(r[i]['inici']) + 30); r[j]['fi'] = hhmm(mn(r[j]['inici']) + 45)
cas('A02 abans d\'A03 a W4', 'R03', r)

r = [dict(x) for x in base]; i = troba(r, participant='P005', visita='B', activitat='A09')
from datetime import date, timedelta
r[i]['data'] = (date.fromisoformat(r[i]['data']) + timedelta(days=1)).isoformat()
cas('Administració basal fora de D0', 'R02', r)

r = [dict(x) for x in base]; i = troba(r, participant='P001', visita='B', activitat='A02')
j = next(k for k, x in enumerate(r) if x['participant'] != 'P001' and x['activitat'] in ('A01', 'A02', 'A08', 'A10') and x['data'] != r[i]['data'])
r[j]['data'], r[j]['inici'], r[j]['fi'], r[j]['recursos'] = r[i]['data'], r[i]['inici'], hhmm(mn(r[i]['inici']) + int(mn(r[j]['fi']) - mn(r[j]['inici']))), r[i]['recursos']
cas('Dues persones al mateix neuròleg i consulta alhora', 'R07', r)

r = [x for x in base if x['cita_id'] != 'AP001']
cas('Perdre la reserva confirmada AP001', 'R10', r)

r = [dict(x) for x in base]; i = troba(r, participant='P003', visita='S', activitat='A01'); j = troba(r, participant='P003', visita='S', activitat='A10')
r[i]['data'] = r[j]['data']; r[i]['inici'] = hhmm(mn(r[j]['fi']) + 15); r[i]['fi'] = hhmm(mn(r[i]['inici']) + 30)
cas('Consentiment després d\'altres proves', 'R01', r)

r = [dict(x) for x in base]; i = troba(r, participant='P002', visita='S', activitat='A06'); x = dict(r[i]); x['activitat'] = 'A07'; r.append(x)
cas('PET tau a una persona que no l\'ha acceptat', 'SoA', r)

r = [dict(x) for x in base]; i = troba(r, participant='P007', visita='W4', activitat='A10')
r[i]['data'] = (date.fromisoformat(r[i]['data']) + timedelta(days=20)).isoformat()
cas('Tancament de W4 fora de finestra', 'R02', r)

r = [dict(x) for x in base]
rows_p = sorted([k for k, x in enumerate(r) if x['participant'] == 'P001' and x['visita'] == 'S'], key=lambda k: (r[k]['data'], r[k]['inici']))
for a, b in zip(rows_p, rows_p[1:]):
    if r[a]['data'] == r[b]['data']:
        d = mn(r[b]['fi']) - mn(r[b]['inici']); r[b]['inici'] = r[a]['fi']; r[b]['fi'] = hhmm(mn(r[a]['fi']) + d); break
cas('Activitat consecutiva sense temps de trasllat', 'R08', r)

r = [dict(x) for x in base]; i = troba(r, participant='P009', visita='W12', activitat='A10'); r[i]['data'] = '2027-06-24'
cas('Cita en un dia de tancament', 'R07', r)

r = [dict(x) for x in base]; i = troba(r, participant='P010', visita='W20', activitat='A10')
d = date.fromisoformat(r[i]['data']); r[i]['data'] = (d + timedelta(days=(5 - d.weekday()) % 7 or 7)).isoformat()
cas('Cita en dissabte (fora de disponibilitat)', 'R09', r)

tmp = tempfile.mkdtemp(); shutil.copytree(DADES, tmp + '/d')
with open(tmp + '/d/participants.csv', encoding='utf-8-sig') as f: txt = f.read()
with open(tmp + '/d/participants.csv', 'w', encoding='utf-8-sig') as f: f.write(txt.replace(',240,', ',120,'))
cas('Límit diari reduït a 120 min (dades alterades)', 'R08', base, dades=tmp + '/d')

# Frontera de l'avaria (E01): la RM de P001 queda 08:00–08:50; el marge acaba a les 09:00.
i = troba(e01, participant='P001', visita='S', activitat='A05')
assert e01[i]['inici'] == '08:00' and e01[i]['fi'] == '08:50', e01[i]
cas('FRONTERA E01: marge acaba exactament a l\'inici de l\'avaria', None, e01)
r = [dict(x) for x in e01]; r[i]['inici'], r[i]['fi'] = '08:05', '08:55'
cas('FRONTERA E01: marge se solapa 5 min amb l\'avaria', 'R07', r)
r = [dict(x) for x in e01]; i2 = troba(r, participant='P002', visita='S', activitat='A01'); r[i2]['data'] = '2027-02-01'; r[i2]['inici'] = '10:00'; r[i2]['fi'] = '10:30'
cas('E01: cita nova abans de l\'avís (01/02 12:00)', 'R10', r)

ok_total = 0
print('| # | Cas | Esperat | Observat | Estat |')
print('|---|---|---|---|---|')
for n, (nom, esperat, rows, extra, dades) in enumerate(casos, 1):
    code, out = valida(rows, extra, dades)
    regles = sorted({l.split(':')[0].strip() for l in out.splitlines() if l.startswith('  ') and 'errors' in l})
    if esperat is None:
        ok = code == 0; obs = 'vàlida' if code == 0 else 'errors ' + ','.join(regles)
    else:
        ok = esperat in regles; obs = 'rebutjada (' + ','.join(regles) + ')' if code else 'acceptada'
    ok_total += ok
    print(f"| {n} | {nom} | {'vàlida' if esperat is None else 'rebutjar ' + esperat} | {obs} | {'OK' if ok else 'FALLA'} |")
shutil.rmtree(tmp)
print(f'\n{ok_total}/{len(casos)} proves negatives i de frontera correctes')
sys.exit(0 if ok_total == len(casos) else 1)
