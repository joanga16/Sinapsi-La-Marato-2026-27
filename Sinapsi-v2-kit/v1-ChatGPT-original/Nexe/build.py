import json,csv,pathlib
data={f.stem:list(csv.DictReader(f.open(encoding='utf-8-sig'))) for f in pathlib.Path('data').glob('*.csv')}
pathlib.Path('data.js').write_text('const D='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
