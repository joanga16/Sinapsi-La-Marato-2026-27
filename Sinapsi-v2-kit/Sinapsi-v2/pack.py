# Genera ../Sinapsi-v2.html: un sol fitxer autònom (sense internet) a partir del mateix codi font.
from pathlib import Path
here = Path(__file__).parent
s = (here / 'index.html').read_text(encoding='utf-8')
s = s.replace('<link rel="stylesheet" href="style.css">', '<style>' + (here / 'style.css').read_text(encoding='utf-8') + '</style>')
for n in ('data', 'protocol', 'motor', 'validate', 'repair', 'estudis', 'engine-src', 'app'):
    tag = f'<script src="{n}.js"></script>'
    assert tag in s, tag
    s = s.replace(tag, '<script>' + (here / f'{n}.js').read_text(encoding='utf-8') + '</script>')
(here.parent / 'Sinapsi-v2.html').write_text(s, encoding='utf-8')
print('Sinapsi-v2.html generat:', len(s), 'bytes')
