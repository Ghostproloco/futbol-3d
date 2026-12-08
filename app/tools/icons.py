# Genera los iconos y la pantalla de carga de Android a partir de icons/icon-512.png. Uso: python3 app/tools/icons.py
import os
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
res = os.path.join(here, '..', 'android', 'app', 'src', 'main', 'res')
src = Image.open(os.path.join(root, 'icons', 'icon-512.png')).convert('RGBA')
D = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, k in D.items():
    out = os.path.join(res, 'mipmap-' + d); os.makedirs(out, exist_ok=True)
    n = round(48 * k); ic = src.resize((n, n), Image.LANCZOS); ic.save(os.path.join(out, 'ic_launcher.png'))
    m = Image.new('L', (n, n), 0); ImageDraw.Draw(m).ellipse((0, 0, n - 1, n - 1), fill=255)
    r = Image.new('RGBA', (n, n), (0, 0, 0, 0)); r.paste(ic, (0, 0), m); r.save(os.path.join(out, 'ic_launcher_round.png'))
    f = round(108 * k); src.resize((f, f), Image.LANCZOS).save(os.path.join(out, 'ic_launcher_foreground.png'))
# pantalla de carga: fondo oscuro con el escudo en el centro
for name in os.listdir(res):
    p = os.path.join(res, name, 'splash.png')
    if not os.path.exists(p): continue
    w, h = Image.open(p).size
    s = Image.new('RGBA', (w, h), (10, 16, 24, 255)); n = int(min(w, h) * 0.45)
    s.paste(src.resize((n, n), Image.LANCZOS), ((w - n) // 2, (h - n) // 2)); s.convert('RGB').save(p)
print('iconos listos')
