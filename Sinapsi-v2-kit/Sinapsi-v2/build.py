# Llegeix els CSV oficials de data/ i genera data.js (const D). Font única de dades per a web i proves.
import json, csv, pathlib
here = pathlib.Path(__file__).parent
data = {f.stem: list(csv.DictReader(f.open(encoding='utf-8-sig'))) for f in sorted((here / 'data').glob('*.csv'))}
(here / 'data.js').write_text('// Generat per build.py a partir de data/*.csv. No editar a mà.\nconst D=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print('data.js:', {k: len(v) for k, v in data.items()})
# E11: altres estudis com a configuració independent (estudis/<ID>/*.csv + protocol.json).
studies = {}
for d in sorted((here / 'estudis').glob('*/')):
    studies[d.name] = {'D': {f.stem: list(csv.DictReader(f.open(encoding='utf-8-sig'))) for f in sorted(d.glob('*.csv'))},
                       'PROTOCOL': json.loads((d / 'protocol.json').read_text(encoding='utf-8'))}
(here / 'estudis.js').write_text('// Generat per build.py a partir de estudis/*/. No editar a mà.\nconst STUDIES=' + json.dumps(studies, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
# El mateix motor i validador, com a text, per instanciar-los amb les dades i el protocol d'un altre estudi.
src = (here / 'motor.js').read_text(encoding='utf-8') + '\n' + (here / 'validate.js').read_text(encoding='utf-8')
(here / 'engine-src.js').write_text('// Generat per build.py: còpia literal de motor.js + validate.js. No editar a mà.\nconst ENGINE_SRC=' + json.dumps(src, ensure_ascii=False) + ';\n', encoding='utf-8')
print('estudis.js:', list(studies), '· engine-src.js:', len(src), 'caràcters')
