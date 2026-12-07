# Dibuja una situación medida por tools/situaciones.cjs: atacantes azules, defensores rojos, poseedor amarillo y
# líneas de pase (verde = opción buena, gris = tapada, naranja = fuera de juego) con su margen en metros.
# python3 tools/esquema.py carpeta   -> carpeta/<id>-<modo>.png
import json, sys, glob, os
from PIL import Image, ImageDraw
S = 7
def px(x, z): return (int((x + 55) * S), int((z + 36) * S))
for f in glob.glob(os.path.join(sys.argv[1], '*.json')):
    d = json.load(open(f)); im = Image.new('RGB', (110 * S, 72 * S), (34, 110, 52)); g = ImageDraw.Draw(im)
    g.rectangle([px(-52.5, -34), px(52.5, 34)], outline='white'); g.line([px(0, -34), px(0, 34)], fill='white')
    g.rectangle([px(36, -20), px(52.5, 20)], outline='white'); g.rectangle([px(-52.5, -20), px(-36, 20)], outline='white')
    ox, oz = d['o']
    names = d['names']
    for o in d['list']:
        if o['n'] not in names: continue
        i = names.index(o['n']); x, z = d['a'][i]
        col = (255, 150, 0) if o['off'] else (60, 255, 90) if o['good'] else (170, 170, 170)
        g.line([px(ox, oz), px(x, z)], fill=col, width=3 if o['good'] else 1)
        mx, mz = px((ox + x) / 2, (oz + z) / 2); g.text((mx + 3, mz), f"{o['lane']:.1f}", fill=col)
    for x, z in d['d']: c = px(x, z); g.ellipse([c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6], fill=(230, 60, 60))
    for x, z in d['a']: c = px(x, z); g.ellipse([c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6], fill=(70, 130, 255))
    c = px(ox, oz); g.ellipse([c[0] - 8, c[1] - 8, c[0] + 8, c[1] + 8], outline=(255, 220, 0), width=3)
    g.text((8, 6), os.path.basename(f)[:-5] + '  (ataca hacia la derecha)', fill='white')
    im.save(f[:-5] + '.png')
