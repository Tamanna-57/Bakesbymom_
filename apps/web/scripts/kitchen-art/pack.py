"""Trims the cut-outs from render.mjs and packs them onto one sheet, with a map of where each sits on the stage.

python3 scripts/kitchen-art/pack.py <folder> public/kitchen/family.webp src/sections/mom-kitchen-family.json
"""
import json
import sys
from pathlib import Path

from PIL import Image

folder, sheet, table = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
SCALE, LEFT, GAP, WIDTH = 1.6, -700, 4, 2048
cuts = []
for layer in json.loads((folder / 'layers.json').read_text()):
    file = folder / f"{layer['id']}.png"
    if not file.exists():
        continue
    art = Image.open(file).convert('RGBA')
    box = art.getchannel('A').point(lambda a: 255 if a > 3 else 0).getbbox()
    cuts.append((layer, box, art.crop(box)))

x = y = tall = 0
spots = {}
for layer, box, art in sorted(cuts, key=lambda c: -c[2].height):
    if x + art.width > WIDTH:
        x, y, tall = 0, y + tall + GAP, 0
    spots[layer['id']] = (x, y)
    x, tall = x + art.width + GAP, max(tall, art.height)
out = Image.new('RGBA', (WIDTH, y + tall))
rows = {}
for layer, box, art in cuts:
    sx, sy = spots[layer['id']]
    out.paste(art, (sx, sy))
    rows[layer['id']] = {
        'from': [sx, sy, art.width, art.height],
        'to': [round(box[0] / SCALE + LEFT, 2), round(box[1] / SCALE, 2), round(art.width / SCALE, 2), round(art.height / SCALE, 2)],
        'pivot': layer['pivot'],
    }
out.save(sheet, quality=88, method=6, alpha_quality=95)
Path(table).write_text(json.dumps(rows, indent=2) + '\n')
print(len(rows), 'cut-outs', out.size)
