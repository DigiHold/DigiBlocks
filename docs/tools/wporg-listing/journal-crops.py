# Cuts the three ODO photographs to 4:3, so the cards of the journal share one shape.
# Usage: python3 journal-crops.py <folder of the mockup assets> <out folder>
import os, sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
# Name of the photograph, then the point of it that stays in the middle of the crop.
for name, (fx, fy) in {'belt': (0.5, 0.5), 'cockpit': (0.45, 0.55), 'street': (0.62, 0.6)}.items():
    im = Image.open(f'{src}/{name}.jpg').convert('RGB')
    w, h = im.size
    cw = min(w, round(h * 4 / 3))
    ch = round(cw * 3 / 4)
    left = min(max(0, round(fx * w - cw / 2)), w - cw)
    top = min(max(0, round(fy * h - ch / 2)), h - ch)
    im.crop((left, top, left + cw, top + ch)).resize((1600, 1200), Image.LANCZOS).save(f'{out}/odo-journal-{name}.jpg', quality=88)
