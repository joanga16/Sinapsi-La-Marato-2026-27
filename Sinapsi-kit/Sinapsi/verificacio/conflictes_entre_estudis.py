# Comprovació independent (E11): dues agendes d'estudis diferents sobre els mateixos recursos.
# Llegeix el calendari oficial i comprova, per a totes les cites dels dos estudis:
#  - cada reserva nova cap dins una franja FREE del recurs, amb els 10 min de neteja;
#  - cap recurs té dues reserves solapades (marge inclòs), ni dins un estudi ni entre estudis.
# No reutilitza codi de l'app. Ús: python3 -I conflictes_entre_estudis.py DATA_DIR AGENDA1.csv AGENDA2.csv
import csv, sys
from collections import defaultdict
M = 10
def mins(t): h, m = t.split(':'); return int(h) * 60 + int(m)
data, files = sys.argv[1], sys.argv[2:]
free = defaultdict(list)
for r in csv.DictReader(open(data + '/calendaris_2027.csv', encoding='utf-8-sig')):
    if r['status'] == 'FREE': free[(r['resource_id'], r['data'])].append((mins(r['inici']), mins(r['fi'])))
# franges FREE consecutives es fusionen
for k, v in free.items():
    v.sort(); out = []
    for s, e in v:
        if out and s <= out[-1][1]: out[-1] = (out[-1][0], max(out[-1][1], e))
        else: out.append((s, e))
    free[k] = out
initial = {r['appointment_id'] for r in csv.DictReader(open(data + '/cites_inicials.csv', encoding='utf-8-sig'))}
book, errors, n = defaultdict(list), [], 0
for f in files:
    for r in csv.DictReader(open(f, encoding='utf-8-sig')):
        n += 1
        s, e = mins(r['inici']), mins(r['fi'])
        label = f"{f.split('/')[-1]}:{r['participant']}-{r['visita']}-{r['activitat']}"
        for res in r['recursos'].split('+'):
            if r.get('cita_id') not in initial and not any(a <= s and e + M <= b for a, b in free[(res, r['data'])]):
                errors.append(label + ' fora de FREE ' + res)
            book[(res, r['data'])].append((s, e + M, label))
for k, v in book.items():
    v.sort()
    for (s1, e1, l1), (s2, e2, l2) in zip(v, v[1:]):
        if s2 < e1: errors.append(f'solapament {k[0]} {k[1]}: {l1} / {l2}')
print(n, 'cites de', len(files), 'agendes ·', len(errors), 'errors')
for x in errors[:20]: print(' ', x)
print('RESULTAT:', 'SENSE CONFLICTES' if not errors else 'AMB CONFLICTES')
sys.exit(1 if errors else 0)
