# Llegeix els CSV oficials de data/ i genera data.js (const D). Font única de dades per a web i proves.
import json, csv, pathlib
here = pathlib.Path(__file__).parent
data = {f.stem: list(csv.DictReader(f.open(encoding='utf-8-sig'))) for f in sorted((here / 'data').glob('*.csv'))}
(here / 'data.js').write_text('// Generat per build.py a partir de data/*.csv. No editar a mà.\nconst D=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print('data.js:', {k: len(v) for k, v in data.items()})
