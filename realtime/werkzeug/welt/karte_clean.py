#!/usr/bin/env python3
"""World Pipeline – „cleane“ Karte (Nutzer 17.12.): Karte und Minikarte aus den Weltdaten gemalt, ruhig und klar, im Riftmere-Stil.

Ersetzt 1:1 die bisherigen Bilder (gleiche Dateinamen, gleiche Pixelgröße, gleicher Maßstab und Ursprung wie karte.py):
  echtzeit/welt/karte-<region>.webp, karte2-<region>.webp, karte-welt.webp (aus karte.py weltbild) und für Godot godot/hud/bilder/karte_gegend.webp, karte_welt.webp.
Gemalt wird nur, was das Bild trägt: Bodenflächen (weich gerundet, sanft abgestuft), Gebäude als Grundriss (helle Wandlinien, dunklerer Innenboden, Türen als rotes Strichlein,
keine Dächer), Mauern, Zäune, Palisaden und Hecken als dünne Linien, Bäume als ein einheitliches Bildchen, Fels, Stege und Brücken.
NICHT gemalt: Symbole, Ortsnamen, Punkte – die zeichnen die Apps selbst darüber (godot/hud/daten/karte.json, Web: welt.json), sonst gäbe es Doppelte.

Aufruf (im Ordner realtime): python3 werkzeug/welt/karte_clean.py <region> [<region> …]     (Gebiete, in denen gespielt wird: --spiel)
                                       ohne Region: alle Regionen der Oberwelt.   --godot: danach die Godot-Bilder neu zusammensetzen.
Danach (wenn Regionen fehlen, bleiben ihre alten Bilder): python3 werkzeug/welt/karte.py --nur-welt  (Weltbild neu aus den karte2-Bildern) – das erledigt dieses Skript selbst.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import karte as K   # _palette, _feld, RAND, CHUNK, WELT, REALTIME, weltbild (alte Karte bleibt für --alt)

CHUNK, FELD = K.CHUNK, K.FELD


def _regionen_mit_draussen():
    """Wie karte._regionen, aber auch Gebiete mit ebene „draussen“ (Ankerholm): sonst wäre die Insel Meer."""
    liste = []
    for n in os.listdir(os.path.join(K.REALTIME, 'welt', 'regionen')):
        p = os.path.join(K.REALTIME, 'welt', 'regionen', n, 'region.json')
        if not os.path.exists(p): continue
        r = json.load(open(p, encoding='utf8'))
        if r.get('ebene') not in (None, 'draussen') or r.get('entwurf'): continue
        liste.append({'id': n, 'x0': r['ursprung'][0] * CHUNK, 'y0': r['ursprung'][1] * CHUNK, 'b': r['chunks'][0] * CHUNK, 'h': r['chunks'][1] * CHUNK, 'z': None, 'hh': None})
    return liste
K._REG = _regionen_mit_draussen()
REALTIME, WELT = K.REALTIME, K.WELT
REGIONEN = os.path.join(REALTIME, 'welt', 'regionen')
SPIEL = ['ankerholm', 'waldmark', 'osthof', 'graufurt', 'weidenhain', 'fl_216_169', 'fl_216_183', 'fl_216_198', 'fl_216_211', 'fl_186_225', 'fl_201_225']   # Schritt 1 (Leitstelle 17.12.)

# --- Farben (ruhig, hell); fehlende Zeichen werden aus der 3D-Palette aufgehellt
GRUPPE = {',': '.', 'k': 'p'}                       # Blumenwiese = Wiese, Steinweg = Pflaster (eine Fläche)
FARBEN = {'.': (172, 203, 142), 'f': (142, 176, 118), 'p': (224, 216, 194), 'e': (222, 198, 154), 's': (234, 222, 172), '~': (128, 178, 206), 'w': (140, 188, 212), 'o': (110, 150, 150),
          'M': (112, 163, 198), 'F': (160, 160, 158), 'g': (178, 172, 156), 'a': (206, 184, 144), 'h': (150, 140, 128), 'd': (205, 170, 125), 'X': (60, 60, 60),
          'u': (238, 218, 168), 'y': (206, 198, 138), 'l': (218, 176, 128), 'L': (208, 164, 120), 'j': (122, 168, 112), 'T': (180, 190, 156), 'S': (240, 244, 248),
          'i': (214, 232, 244), 'I': (176, 204, 226), 't': (140, 122, 98), 'm': (160, 136, 104), 'v': (168, 184, 128)}
WEISS = np.array((236, 232, 216), np.float32)
INNEN, WAND, TUER = (176, 163, 138), (250, 246, 234), (217, 69, 47)
HOLZ, HOLZRAND = (200, 166, 118), (112, 86, 58)
BAUM_NAMEN = ('baum', 'eiche', 'linde', 'tanne', 'birke', 'akazie', 'palme', 'weide', 'buche', 'fichte', 'kiefer', 'laub', 'herbst', 'kernbaum', 'eibe')

_B = None
def bib():
    global _B
    if _B is None: _B = {o['id']: o for o in json.load(open(os.path.join(REALTIME, 'welt', 'bibliothek', 'objekte.json'), encoding='utf8'))['objekte']}
    return _B


def farbe(c):
    c = GRUPPE.get(c, c)
    if c in FARBEN: return np.array(FARBEN[c], np.float32)
    P = K._palette(); p = np.array(P.get(c, P['.']), np.float32); return p * 0.6 + WEISS * 0.4


def boden(R, pf):
    """Bodenflächen: je Zeichen weich aufgelöst und dann die stärkste Fläche – runde ruhige Formen statt Treppenkanten; sanfte Abstufung und Hangschatten."""
    W0, H0 = R['chunks'][0] * CHUNK, R['chunks'][1] * CHUNK; X0, Y0 = R['ursprung'][0] * CHUNK - K.RAND, R['ursprung'][1] * CHUNK - K.RAND
    z, hh = K._feld(X0, Y0, W0 + 2 * K.RAND, H0 + 2 * K.RAND); H, W = z.shape
    z = np.vectorize(lambda c: GRUPPE.get(c, c))(z); zeichen = sorted(set(np.unique(z).tolist()))
    f = max(1, int(round(pf)))
    if f < pf - 0.01 or f > pf + 0.01: f = max(1, int(round(pf)))
    stapel = []; wasser = np.isin(z, list('M~wo'))
    for c in zeichen:
        m = (z == c).astype(np.float32); hoch = ndimage.zoom(m, f, order=1); stapel.append(ndimage.gaussian_filter(hoch, f * 0.8, mode='nearest'))
    k = np.argmax(np.stack(stapel), axis=0); farben = np.stack([farbe(c) for c in zeichen]); out = farben[k]
    h = (hh[:-1, :-1] + hh[1:, :-1] + hh[:-1, 1:] + hh[1:, 1:]) / 4
    gy, gx = np.gradient(ndimage.gaussian_filter(h, 1.5)); schatten = np.clip(1 - (gx * 0.55 + gy * 0.75) * 0.35, 0.86, 1.12); schatten[wasser] = 1
    schatten = ndimage.zoom(ndimage.gaussian_filter(schatten, 1.0), f, order=1)
    yy, xx = np.mgrid[0:out.shape[0], 0:out.shape[1]]; X = (xx / f + X0); Y = (yy / f + Y0)
    wel = 1 + 0.03 * np.sin(X / 9.0 + 0.7) * np.cos(Y / 7.0 - 0.4) + 0.018 * np.sin((X + Y) / 13.0)      # sanfte Abstufung in Weltkoordinaten (nahtlos)
    out = np.clip(out * (schatten * wel)[..., None], 0, 255)
    r0 = K.RAND * f; return Image.fromarray(out[r0:r0 + H0 * f, r0:r0 + W0 * f].astype(np.uint8)), f


def drehe(dx, dy, d):
    d = (d or 0) % 360
    return (-dy, dx) if d == 90 else (-dx, -dy) if d == 180 else (dy, -dx) if d == 270 else (dx, dy)


class Maler:
    def __init__(self, bild, pf):
        self.im = bild.convert('RGBA'); self.pf = pf; self.g = ImageDraw.Draw(self.im, 'RGBA')
        self.w = 2 if pf >= 6 else 1                                    # Linienstärke

    def p(self, o, dx=0.0, dy=0.0):
        rx, ry = drehe(dx * (o.get('s', 1)), dy * (o.get('s', 1)), o.get('dreh')); return ((o['x'] + rx) * self.pf, (o['y'] + ry) * self.pf)

    def rechteck(self, o, x0, y0, x1, y1, fuell=True):
        ecken = [self.p(o, x0, y0), self.p(o, x1, y0), self.p(o, x1, y1), self.p(o, x0, y1)]
        if fuell: self.g.polygon(ecken, fill=INNEN + (255,))
        self.g.line(ecken + [ecken[0]], fill=WAND + (255,), width=self.w)

    def gebaeude(self, o, D):
        k = D.get('kollision') or {}
        if k.get('art') == 'gebaeude':
            for c in k['koerper']:
                if (c['x1'] - c['x0']) * (c['y1'] - c['y0']) < 2.5:      # kleine Steine (Stein der Wacht) als Punkt statt Haus
                    cx, cy = self.p(o, (c['x0'] + c['x1']) / 2, (c['y0'] + c['y1']) / 2); r = max(1.6, 0.45 * self.pf)
                    self.g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(150, 150, 148, 255), outline=(98, 98, 96, 255)); continue
                self.rechteck(o, c['x0'], c['y0'], c['x1'], c['y1'])
            for t in k.get('tueren', []):
                a, b = self.p(o, t['x0'] + 0.15, t['y']), self.p(o, t['x1'] - 0.15, t['y']); self.g.line([a, b], fill=TUER + (255,), width=self.w + 1)
        elif k.get('art') == 'rechteck': self.rechteck(o, k['x'], k['y'], k['x'] + k['b'], k['y'] + k['h'])
        elif k.get('art') == 'kreis':
            cx, cy = self.p(o, k.get('dx', 0), k.get('dy', 0)); r = k['r'] * self.pf
            self.g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=INNEN + (255,), outline=WAND + (255,), width=self.w)

    def linie(self, o, n, D):
        k = D.get('kollision') or {}
        if k.get('art') == 'rechteck': bb, hh = k['b'], k['h']; lang = max(bb, hh); quer = bb >= hh
        else: bb, hh = 2, 0.5; lang = 2; quer = True
        if (o.get('dreh') or 0) % 180 == 90: quer = not quer
        l = lang * self.pf / 2; cx, cy = o['x'] * self.pf, o['y'] * self.pf
        f = (86, 134, 74) if 'hecke' in n else TUER if 'tor' in n else (96, 82, 62) if 'mauer' in n else (118, 96, 68)
        w = self.w + (1 if 'mauer' in n and self.pf >= 6 else 0)
        self.g.line([(cx - l, cy), (cx + l, cy)] if quer else [(cx, cy - l), (cx, cy + l)], fill=f + (255,), width=w)

    def baum(self, o, n):
        pf = self.pf; busch = 'busch' in n or 'strauch' in n; r = max(1.6, (0.32 if busch else 0.62) * o.get('s', 1) * pf); cx, cy = o['x'] * pf, o['y'] * pf - r * 0.4
        f = (86, 140, 78) if not busch else (104, 156, 88)
        if 'tanne' in n or 'fichte' in n or 'kiefer' in n: f = (62, 116, 80)
        elif 'herbst' in n: f = (214, 150, 70)
        elif 'linde' in n or 'birke' in n: f = (112, 164, 90)
        if pf >= 5: self.g.ellipse((cx - r + 2, cy - r + 3, cx + r + 2, cy + r + 3), fill=(60, 90, 60, 70))
        self.g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=f + (255,), outline=(52, 96, 56, 255) if pf >= 4 else None, width=1)
        if r >= 3: self.g.ellipse((cx - r * 0.5, cy - r * 0.6, cx - r * 0.05, cy - r * 0.15), fill=(150, 196, 120, 190))

    def fels(self, o, D):
        k = D.get('kollision') or {}; r = (k['r'] if k.get('art') == 'kreis' else (max(k['b'], k['h']) / 2 if k.get('art') == 'rechteck' else 0.8)) * o.get('s', 1) * self.pf
        r = max(1.6, min(r, 3 * self.pf)); cx, cy = o['x'] * self.pf, o['y'] * self.pf - r * 0.2
        pts = [(cx + r * math.cos(a), cy + r * 0.82 * math.sin(a)) for a in (0.2, 1.2, 2.3, 3.4, 4.5, 5.5)]
        self.g.polygon(pts, fill=(150, 150, 148, 255), outline=(98, 98, 96, 255)); self.g.polygon([pts[0], pts[1], (cx, cy)], fill=(190, 190, 186, 200))

    def steg(self, o, D):
        w, h = D.get('groesse', [96, 48]); lang = min(14.0, max(2.0, w * o.get('s', 1) / FELD)); tief = 1.8 if 'bruecke' not in D['id'] else 3.0
        quer = (o.get('dreh') or 0) % 180 != 90
        a, b = (lang, tief) if quer else (tief, lang)
        x0, y0 = o['x'] * self.pf - a * self.pf / 2, o['y'] * self.pf - b * self.pf / 2
        self.g.rectangle((x0, y0, x0 + a * self.pf, y0 + b * self.pf), fill=HOLZ + (255,), outline=HOLZRAND + (255,), width=1)
        k = D.get('kollision') or {}
        if k.get('art') == 'kreis':      # Leuchtturm am Molenkopf u. ä.: Turm als Kreis
            cx, cy = self.p(o, k.get('dx', 0), k.get('dy', 0)); r = k['r'] * self.pf
            self.g.ellipse((cx - r, cy - r, cx + r, cy + r), fill=INNEN + (255,), outline=WAND + (255,), width=self.w)



def region_bild(rid, index):
    R = index['regionen'][rid]['region']; cb, ch = R['chunks']
    k = 4 if max(cb, ch) <= 4 else 8; n = CHUNK * FELD // k
    if max(cb, ch) > 8: n = 16 if R.get('biom') == 'meer' else 96       # wie karte.py: große Festland-Kacheln 3 Bildpunkte je Feld, reines Meer 0,5
    pf = n / CHUNK
    bild, f = boden(R, pf)
    if bild.size != (cb * n, ch * n): bild = bild.resize((cb * n, ch * n), Image.LANCZOS)
    m = Maler(bild, pf); B = bib()
    try: objekte = json.load(open(os.path.join(REGIONEN, rid, 'objekte.json'), encoding='utf8'))
    except OSError: objekte = []
    gebaeude, linien, baeume, felsen, stege = [], [], [], [], []
    for o in objekte:
        D = B.get(o['objekt']);
        if not D: continue
        n_, kat = o['objekt'], D.get('kategorie')
        if kat == 'wasserbau': stege.append(o)
        elif kat in ('gebaeude', 'sonderort') and (D.get('kollision') or {}).get('art') in ('gebaeude', 'rechteck', 'kreis') and (kat == 'gebaeude' or D.get('kollision', {}).get('art') == 'gebaeude'): gebaeude.append((o, D))
        elif any(s in n_ for s in ('palisade', 'zaun', 'mauer', 'hecke')) and 'eckturm' not in n_: linien.append((o, n_, D))
        elif 'eckturm' in n_ or ('turm' in n_ and kat == 'bauteil'): gebaeude.append((o, D))
        elif kat == 'fels': felsen.append((o, D))
        elif kat == 'bewuchs' and any(s in n_ for s in BAUM_NAMEN + ('busch', 'strauch')) and 'hecke' not in n_: baeume.append((o, n_))
    for o in stege: m.steg(o, B[o['objekt']])
    for o, D in sorted(gebaeude, key=lambda t: t[0]['y']): m.gebaeude(o, D)
    for o, n_, D in linien: m.linie(o, n_, D)
    for o, D in felsen: m.fels(o, D)
    for o, n_ in sorted(baeume, key=lambda t: t[0]['y']): m.baum(o, n_)
    return m.im.convert('RGB'), (cb, ch)


def karte_clean(rid, index):
    bild, (cb, ch) = region_bild(rid, index)
    bild.save(os.path.join(WELT, f'karte-{rid}.webp'), quality=84)
    bild.resize((cb * CHUNK * 2, ch * CHUNK * 2), Image.LANCZOS).save(os.path.join(WELT, f'karte2-{rid}.webp'), quality=84)
    print(f'  karte-{rid}.webp: {bild.size[0]}×{bild.size[1]} (clean)')


def godot_bilder(index):
    """karte_gegend.webp (1,2 px je Feld, Ursprung 5952|5950, 1800×1200) aus den karte2-Bildern, karte_welt.webp = karte-welt.webp – wie hud/minikarte.gd und fenster_karte.gd sie lesen."""
    ziel = os.path.join(REALTIME, '..', 'godot', 'hud', 'bilder'); PF, X0, Y0 = 1.2, 5952, 5950
    out = Image.new('RGB', (1800, 1200), (38, 102, 128)); reg = [r['region'] for r in index['regionen'].values() if not r['region'].get('ebene')]
    for r in sorted(reg, key=lambda r: r['chunks'][0] * r['chunks'][1], reverse=True):
        q = os.path.join(WELT, f"karte2-{r['id']}.webp")
        if not os.path.exists(q): q = os.path.join(WELT, f"karte-{r['id']}.webp")
        if not os.path.exists(q): continue
        w, h = round(r['chunks'][0] * CHUNK * PF), round(r['chunks'][1] * CHUNK * PF)
        out.paste(Image.open(q).convert('RGB').resize((w, h), Image.LANCZOS), (round((r['ursprung'][0] * CHUNK - X0) * PF), round((r['ursprung'][1] * CHUNK - Y0) * PF)))
    out.save(os.path.join(ziel, 'karte_gegend.webp'), quality=85)
    Image.open(os.path.join(WELT, 'karte-welt.webp')).convert('RGB').save(os.path.join(ziel, 'karte_welt.webp'), quality=85)
    print('  godot/hud/bilder/karte_gegend.webp und karte_welt.webp neu zusammengesetzt')


def main():
    index = json.load(open(os.path.join(WELT, 'welt.json'))); a = [x for x in sys.argv[1:] if not x.startswith('--')]
    ids = SPIEL if '--spiel' in sys.argv else (a or [i for i, r in index['regionen'].items() if not r['region'].get('ebene')])
    for rid in ids: karte_clean(rid, index)
    K.weltbild(index)
    if '--godot' in sys.argv or '--spiel' in sys.argv: godot_bilder(index)


if __name__ == '__main__':
    main()
