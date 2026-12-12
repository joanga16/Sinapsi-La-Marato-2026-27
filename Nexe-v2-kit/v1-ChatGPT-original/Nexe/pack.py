from pathlib import Path
s=Path('index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+Path('style.css').read_text()+'</style>')
for n in ('data','motor','validate','app'):
 s=s.replace(f'<script src="{n}.js"></script>','<script>'+Path(n+'.js').read_text()+'</script>')
Path('../Nexe.html').write_text(s)
