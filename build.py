#!/usr/bin/env python3
"""Bundle page.html, engine.js, and game.js into a single self-contained index.html."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
page = (ROOT / 'page.html').read_text(encoding='utf-8')
engine = (ROOT / 'engine.js').read_text(encoding='utf-8')
game = (ROOT / 'game.js').read_text(encoding='utf-8')

for name, src in (('engine.js', engine), ('game.js', game)):
    if re.search(r'</script', src, re.IGNORECASE):
        raise SystemExit(f'Error: {name} contains a literal </script tag')

markers = {'/*ENGINE*/': engine, '/*GAME*/': game}
for marker in markers:
    count = page.count(marker)
    if count != 1:
        raise SystemExit(f'Error: expected exactly 1 {marker} marker in page.html, found {count}')

built = re.sub(r'/\*(?:ENGINE|GAME)\*/', lambda m: markers[m.group(0)], page)
(ROOT / 'index.html').write_text(built, encoding='utf-8')
