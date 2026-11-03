from pathlib import Path
import json,re
model=re.sub(r'^export ', '', Path('worker/model.mjs').read_text(),flags=re.M)
page=Path('worker/page.html').read_text().replace('/*__MODEL__*/',model).replace('/*__CLIENT__*/',Path('worker/client.js').read_text())
Path('worker/index.js').write_text('const HTML = '+json.dumps(page)+';\n'+Path('worker/api.js').read_text())
