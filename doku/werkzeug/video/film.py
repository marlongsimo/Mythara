import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schnitt import *
fmt = sys.argv[1]
M = "/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad/musik/nightmares.wav"
ENDE_MUSIK = 83.35  # natürliches Ende von „Fall of Nightmares“; Höhepunkt ab 62,5 s
L = float(sys.argv[2]) if len(sys.argv) > 2 else 51.0
S = ENDE_MUSIK - L
_b = json.load(open(f"{V}/beats.json"))["nightmares"]
_b = sorted(_b + [(x + y) / 2 for x, y in zip(_b, _b[1:])])  # Halbschläge
beats = [b - S for b in _b if b > S - 0.1]
ramp1 = [(0, 1), (0.85, 1), (1.05, 0.5)]
liste = [  # (clip, Einstieg, Ziel-Dauer bis zum nächsten Schnitt, Überblendung zum Vorgänger, ramp)
    ("fern-totale-ui0", 0.55, 3.9, 0, None),
    ("holz-orbit-ui0", 1.8, 2.8, 0.8, None),
    ("pet-orbit-ui0", 0.9, 1.9, 0.8, None),
    ("montur-orbit-ui0", 1.9, 2.8, 0.8, None),
    ("holz-aufstieg-ui1", 0.1, 2.75, 0, None),
    ("schmiede-riss-ui1", 0.5, 1.7, 0, None),
    ("schmiede-esse-ui0", 0.9, 2.5, 0, None),
    ("schmiede-amboss-ui1", 0.25, 1.9, 0, None),
    ("markt-handel-ui1", 0.4, 3.9, 0, None),
    ("markt-abschluss-ui1", 0.45, 2.1, 0, None),
    ("grumhold-totale-ui0", 0.6, 3.1, 0, None),
    ("rabe-erhebt-ui1", 0.4, 2.0, 0, None),
    ("grumhold-ring-ui1", 0.5, 1.6, 0, None),
    ("grumhold-fels-ui1", 0.45, 1.9, 0, None),
    ("grumhold-nah-ui1", 0.3, 1.6, 0, None),
    ("grumhold-faellt-ui1", 0.6, 3.2, 0, ramp1),
    ("rabe-rundum-ui1", 0.5, 1.9, 0, None),
    ("rabe-tief-ui1", 0.7, 1.6, 0, None),
    ("rabe-faellt-ui1", 0.6, 3.6, 0, ramp1 + [(2.6, 0.5), (3.0, 0.4)]),
    ("montur-orbit-ui0", 2.0, 4.6, 0, [(0, 0.6)]),  # Endkarte (weich, dunkel)
]
if fmt == "hoch":
    liste[2] = ("pet-orbit-ui0", 0.6, 1.9, 0.8, None)
    liste[13] = ("grumhold-fels-ui1", 0.45, 2.1, 0, None)
    del liste[14]
# Schnittpunkte auf Beats legen
segs, t = [], 0.0
for i, (c, a, d, x, r) in enumerate(liste):
    if i == len(liste) - 1:
        ende = d
    else:
        ziel = t + d
        _, fr, sf = clipinfo(c, fmt)
        frei = (len(fr) - 1) / sf - a - xn_ if False else None
        kand = [b for b in beats if b - t <= d + 0.33 and b - t >= 1.5] or [min(beats, key=lambda b: abs(b - ziel))]
        ende = min(kand, key=lambda b: abs(b - ziel)) - t
        if not r:
            maxd = (len(fr) - 2) / sf - a - (liste[i + 1][3] if i + 1 < len(liste) else 0)
            if ende > maxd:
                ende = max([b for b in beats if b - t <= maxd]) - t
    # Segmentlänge inkl. Überblendung zum Nachfolger
    xn = liste[i + 1][3] if i + 1 < len(liste) else 0
    segs.append(dict(c=c, a=a, d=round(ende + xn, 4), x=x, ramp=r, weich=bool(r)))
    t += ende
if os.environ.get("DRY"):
    print("L", round(t, 3), [(liste[i][0], round(segs[i]["d"], 2)) for i in range(len(segs))]); sys.exit()
od, n, starts, total = bauen("film", fmt, segs)
st = [s / FPS for s in starts]
print(fmt, n / FPS, "s", [(liste[i][0], round(st[i], 2), round(segs[i]["d"], 2)) for i in range(len(segs))])
ende = st[-1]
texte = [(f"{G}/film-welt-{fmt}.png", 0.8, 3.6), (f"{G}/film-sammle-{fmt}.png", st[4] + 0.3, st[5] + 1.2), (f"{G}/film-hueter-{fmt}.png", st[10] + 0.3, st[11] - 0.05)]
fertigen(od, n, fmt, f"/home/user/Mythara/videos/riftmere-film-{fmt}.mp4", texte=texte, ende=(f"{G}/end-film-{fmt}.png", ende), musik=(M, S, 1.2, 2.5))
