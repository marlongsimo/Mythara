"""QA Bodenbaukasten: Nahtlosigkeit, Shader im Browser (Übersetzung, Nachbarwahl, Gegenprobe), Typprüfung, Größen."""
import base64, json, os, subprocess, sys, threading, functools, http.server
import numpy as np, cv2
from playwright.sync_api import sync_playwright

HIER = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HIER, "out"); WEB = os.path.join(HIER, "web")
bericht = {"bestanden": True, "pruefungen": {}}
def ergebnis(name, ok, **daten):
    bericht["pruefungen"][name] = dict(ok=bool(ok), **daten)
    if not ok: bericht["bestanden"] = False
    print(f"{'OK  ' if ok else 'FEHL'} {name}: {json.dumps(daten, ensure_ascii=False)[:300]}")

# 1. Nahtlos: Sprung über den Rand gegen den typischen Sprung zwischen Nachbarspalten
info = json.load(open(os.path.join(OUT, "boden_schichten.json")))
naht = {}; gegen = []; sprung = {}
def naht_mass(t):
    """Sprung über die Kante (letzte -> erste Spalte bzw. Zeile), Bildpunkt für Bildpunkt, geteilt durch die Sprünge
    in den beiden Nachbarspalten (vorletzte -> letzte, erste -> zweite) derselben Zeilen.
    Nahtlos ≈ 1 (wie jede andere Stelle), abgeschnittene Kachel ≫ 1."""
    t = t.astype(np.float32); w = []
    for ax in (1, 0):
        d = np.abs(np.roll(t, -1, axis=ax) - t)
        sp = lambda i: (d[:, i] if ax == 1 else d[i]).mean()
        median = np.median([sp(i) for i in range(t.shape[ax] - 1)])
        w.append(sp(-1) / max((sp(-2) + sp(0)) / 2, median * 0.5))
    return round(float(max(w)), 2)
def ueberschuss(t):
    """um wie viele Farbstufen (0..255) der Sprung über die Kante größer ist als in den Nachbarspalten,
    und derselbe Wert für die Stellen im Inneren (99. Perzentil) als natürliche Schwankung des Bildes"""
    t = t.astype(np.float32); kante, innen = [], []
    for ax in (1, 0):
        d = np.abs(np.roll(t, -1, axis=ax) - t)
        sp = d.mean(axis=tuple(k for k in range(d.ndim) if k != ax))
        ex = sp - (np.roll(sp, 1) + np.roll(sp, -1)) / 2
        kante.append(ex[-1]); innen.append(np.percentile(ex[:-1], 99))
    return round(float(max(kante)), 2), round(float(max(innen)), 2)

# 1a. Generator: verlustfreies Bild muss nahtlos sein (Kante wie jede andere Stelle)
L = cv2.imread(os.path.join(OUT, "boden_farbe_512_verlustfrei.png")).astype(np.float32)
for i, s in enumerate(info["schichten"]):
    t = L[(i // 4) * 512:(i // 4 + 1) * 512, (i % 4) * 512:(i % 4 + 1) * 512]
    naht[s["name"]] = naht_mass(t)
    gegen.append(naht_mass(cv2.resize(t[:, 512 // 20:], (512, 512), interpolation=cv2.INTER_LINEAR)))  # Gegenprobe: 5 % abgeschnitten, gestreckt
GRENZE = 1.3
schlecht = {k: v for k, v in naht.items() if v > GRENZE}
ergebnis("nahtlos_generator", not schlecht, schichten=len(naht), grenze=GRENZE, schlechteste=max(naht.values()), ueber_grenze=schlecht)
ergebnis("gegenprobe_naht_erkannt", min(gegen) > GRENZE, kaputte_kacheln=len(gegen), erkannt=sum(v > GRENZE for v in gegen), kleinster_wert=min(gegen))
# 1b. Ausgabe (WebP mit Rand, so wie der Lader die Kachel ausschneidet): kein sichtbarer Sprung an der Kante
for g in (512, 256):
    F = cv2.imread(os.path.join(OUT, f"boden_farbe_{g}.webp")).astype(np.float32)
    H = cv2.imread(os.path.join(OUT, f"boden_hoehe_{g}.webp"), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    rd = g * 3 // 64; zg = g + 2 * rd
    for i, s in enumerate(info["schichten"]):
        for nm, B in (("farbe", F), ("hoehe", H)):
            by, bx = (i // 4) * zg + rd, (i % 4) * zg + rd
            sprung[f"{s['name']}_{nm}_{g}"] = ueberschuss(B[by:by + g, bx:bx + g])
# Farbe: ab etwa 2 Stufen sichtbar. Höhe wirkt nur auf die Mischkante (0,24 m je volle Stufe 255 bei scharfen Rändern):
# 8 Stufen verschieben die Kante um weniger als 1 cm.
SICHTBAR = {"farbe": 2.0, "hoehe": 8.0}
# Eine Kante fällt durch, wenn ihr Sprung über der Sichtgrenze UND über der natürlichen Schwankung im Inneren liegt.
schlecht = {k: v for k, v in sprung.items() if v[0] > max(SICHTBAR["hoehe" if "_hoehe_" in k else "farbe"], v[1])}
ergebnis("nahtlos_ausgabe_webp", not schlecht, kacheln=len(sprung), grenze_farbstufen=SICHTBAR,
         groesster_ueberschuss_farbe=max(v[0] for k, v in sprung.items() if "_farbe_" in k), groesster_ueberschuss_hoehe=max(v[0] for k, v in sprung.items() if "_hoehe_" in k), ueber_grenze=schlecht)

# 2. Typprüfung (TypeScript, streng)
r = subprocess.run(["npx", "tsc", "--noEmit", "--strict", "--target", "es2022", "--module", "esnext", "--moduleResolution", "bundler", "--resolveJsonModule", "--skipLibCheck", "--lib", "es2022,dom", "src/boden3d.ts"], cwd=WEB, capture_output=True, text=True)
ergebnis("typpruefung_boden3d_ts", r.returncode == 0, ausgabe=(r.stdout + r.stderr).strip()[:800])

# 3. Browser
class Leise(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Leise, directory=WEB))
threading.Thread(target=srv.serve_forever, daemon=True).start()
def lin(c): c = c / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    for g in ("512", "256"):
        pg = b.new_page(); log = []
        pg.on("console", lambda m: log.append(f"{m.type}: {m.text}")); pg.on("pageerror", lambda e: log.append(f"pageerror: {e}"))
        pg.goto(f"http://127.0.0.1:8766/index.html?g={g}"); pg.wait_for_function("window.bereit !== undefined", timeout=60000); pg.evaluate("window.bereit")
        pg.evaluate("() => window.zeige({x: 46, z: 18})")
        fehler = [l for l in log if (l.startswith("error") or l.startswith("pageerror") or "WebGLProgram" in l or "warning" in l.lower()) and "404" not in l and "GPU stall" not in l]
        ergebnis(f"shader_uebersetzt_{g}", not fehler, meldungen=fehler[:5])
        if g == "512":
            hell = {}
            for nm, o in {"platz": {"x": 46, "z": 18}, "west": {"x": 14, "z": 36, "gieren": 1.2}, "sued": {"x": 38, "z": 50, "gieren": 0.2}, "berg": {"x": 74, "z": 34, "gieren": -0.4}}.items():
                m = []
                for modus in ("alt", "neu"):
                    url = pg.evaluate("o => window.zeige(o)", dict(o, modus=modus))
                    im = cv2.imdecode(np.frombuffer(base64.b64decode(url.split(",")[1]), np.uint8), cv2.IMREAD_COLOR).astype(np.float32)
                    m.append(float(lin(im[..., ::-1]).mean()))
                hell[nm] = round(m[1] / m[0], 3)
            # Der Berg wird absichtlich dunkler: am Steilhang liegt jetzt Fels statt Schnee/Geröll-Farbe. Er zählt nur als Angabe.
            ergebnis("helligkeit_wie_vorher", all(0.9 <= v <= 1.1 for k, v in hell.items() if k != "berg"), verhaeltnis_neu_zu_alt=hell, erlaubt="0,9 bis 1,1 (ohne Berg)")
            K = pg.evaluate("() => window.karte()"); Z = K["zeilen"]; IX = K["index"]; Hh, Ww = len(Z), len(Z[0])
            art = lambda x, y: Z[y][x] if 0 <= x < Ww and 0 <= y < Hh else "."
            proben = [(0.2, 0.2), (0.8, 0.2), (0.2, 0.8), (0.8, 0.8), (0.5, 0.5), (0.35, 0.65), (0.65, 0.35)]
            for kaputt in (False, True):
                falsch = gesamt = 0
                for ecke in range(4):
                    url = pg.evaluate("([e, k]) => window.pruefe(e, k)", [ecke, kaputt])
                    img = cv2.imdecode(np.frombuffer(base64.b64decode(url.split(",")[1]), np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32)
                    L = lin(img)
                    for y in range(Hh):
                        for x in range(Ww):
                            for fx, fy in proben:
                                px, py = x + fx, y + fy
                                cx, cy = int(np.floor(px - 0.5)) + (ecke % 2), int(np.floor(py - 0.5)) + (ecke // 2)
                                soll = IX[art(cx, cy)]
                                c = L[int(py * 8), int(px * 8)]
                                ist = int(round(c[0] * 7)) + 8 * int(round(c[1] * 7))
                                gesamt += 1; falsch += ist != soll
                if not kaputt:
                    ergebnis("nachbarwahl_im_shader", falsch == 0, proben=gesamt, falsch=falsch)
                else:
                    ergebnis("gegenprobe_vertauschte_reihen_erkannt", falsch > 0, proben=gesamt, falsch=falsch)
        pg.close()
    b.close()
srv.shutdown()

# 4. Größen
gr = {f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT)) if f.startswith("boden_") and not f.endswith("verlustfrei.png")}
n = len(info["schichten"])
vram = {g: round(g * g * 4 * n * 4 / 3 / 2**20, 1) for g in (256, 512)}
ergebnis("groessen", True, dateien_kb={k: round(v / 1024) for k, v in gr.items()}, grafikspeicher_mb_mit_mipmaps=vram,
         download_handy_kb=round((gr["boden_farbe_256.webp"] + gr["boden_hoehe_256.webp"]) / 1024),
         download_rechner_kb=round((gr["boden_farbe_512.webp"] + gr["boden_hoehe_512.webp"]) / 1024))
bericht["naht_generator_je_schicht"] = naht; bericht["kantensprung_ausgabe_farbstufen"] = sprung
json.dump(bericht, open(os.path.join(OUT, "qa_boden.json"), "w"), ensure_ascii=False, indent=1)
print("BESTANDEN" if bericht["bestanden"] else "NICHT BESTANDEN")
