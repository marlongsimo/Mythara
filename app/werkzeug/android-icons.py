#!/usr/bin/env python3
"""Android: App-Symbole (klassisch, rund, adaptiv) und Startbilder aus den vorhandenen Riftmere-Bildern.
Aufruf: python3 app/werkzeug/android-icons.py (nach `npx cap add android`)."""
import os, glob
from PIL import Image, ImageDraw
W = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = os.path.join(W, 'app', 'android', 'app', 'src', 'main', 'res')
DUNKEL = (12, 16, 34, 255)                                        # Grund des Symbols (dunkles Blau aus dem Bild)
rund = Image.open(os.path.join(W, 'img', 'app', 'mythara-512.png')).convert('RGBA')                     # mit Goldrahmen, Ecken durchsichtig
voll = Image.open(os.path.join(W, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-512@2x.png')).convert('RGBA')  # randlos
groessen = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for d, s in groessen.items():
    o = os.path.join(R, 'mipmap-' + d)
    rund.resize((s, s), Image.LANCZOS).save(os.path.join(o, 'ic_launcher.png'))
    k = voll.resize((s, s), Image.LANCZOS); m = Image.new('L', (s * 4, s * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    k.putalpha(m.resize((s, s), Image.LANCZOS)); k.save(os.path.join(o, 'ic_launcher_round.png'))
    # adaptiv: Ebene 108 dp, sichtbar ist nur die Mitte (~72 dp) – das Bild füllt 80 dp, Rest dunkler Grund
    f = round(s * 108 / 48); v = Image.new('RGBA', (f, f), (0, 0, 0, 0)); b = round(s * 80 / 48)
    v.alpha_composite(voll.resize((b, b), Image.LANCZOS), ((f - b) // 2, (f - b) // 2)); v.save(os.path.join(o, 'ic_launcher_foreground.png'))
open(os.path.join(R, 'values', 'ic_launcher_background.xml'), 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0C1022</color>\n</resources>\n')
v24 = os.path.join(R, 'drawable-v24', 'ic_launcher_foreground.xml')
if os.path.exists(v24): os.remove(v24)                            # Capacitor-Vorlage (Android-Roboter) weg, sonst überdeckt sie unser Bild
# Startbilder: Hintergrund mit Logo, mittig zugeschnitten auf jede vorhandene Größe
h = Image.open(os.path.join(W, 'img', 'echtzeit', 'start', 'hintergrund.webp')).convert('RGB')
for p in glob.glob(os.path.join(R, 'drawable*', 'splash.*')):
    w, hh = Image.open(p).size; s = max(w / h.width, hh / h.height)
    g = h.resize((round(h.width * s), round(h.height * s)), Image.LANCZOS); x, y = (g.width - w) // 2, (g.height - hh) // 2
    g.crop((x, y, x + w, y + hh)).save(os.path.splitext(p)[0] + '.jpg', quality=82, optimize=True)
    if not p.endswith('.jpg'): os.remove(p)   # JPG: ein Zehntel der Größe
print('Android-Symbole und Startbilder geschrieben')
