import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schnitt import *
fmt = sys.argv[1]
M = "/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad/musik/eclipse.ogg"
B = 0.5  # Beat (Eclipse Legion ~120 BPM ab 16,04 s)
liste = [  # (clip, Einstieg, Beats, ramp)
    ("rabe-erhebt-ui1", 0.45, 3, None),
    ("grumhold-ring-ui1", 0.55, 2, None),
    ("holz-orbit-ui0", 2.6, 2, None),
    ("holz-aufstieg-ui1", 1.5, 2, None),
    ("schmiede-riss-ui1", 0.6, 2, None),
    ("schmiede-amboss-ui1", 0.25, 2, None),
    ("markt-handel-ui1", 3.0, 3, None),
    ("grumhold-fels-ui1", 0.45, 2, None),
    ("rabe-rundum-ui1", 0.55, 2, None),
    ("rabe-tief-ui1", 0.8, 2, None),
    ("grumhold-fels-ui1", 1.5, 2, None),
    ("grumhold-faellt-ui1", 0.9, 4, [(0, 1), (0.6, 1), (0.8, 0.5)]),
    ("rabe-faellt-ui1", 0.9, 9, [(0, 1), (0.6, 1), (0.8, 0.5), (1.9, 0.5), (2.3, 0.35)]),
]
if len(sys.argv) > 2:
    exec(open(sys.argv[2]).read())  # Format-Anpassungen
segs = [dict(c=c, a=a, d=n * B, ramp=r) for c, a, n, r in liste]
od, n, starts, total = bauen("spot", fmt, segs)
t = [s / FPS for s in starts]
ende = 16.0
texte = [(f"{G}/spot-sammle-{fmt}.png", t[2] + 0.05, t[4] - 0.1), (f"{G}/spot-schmiede-{fmt}.png", t[4] + 0.05, t[6] - 0.1), (f"{G}/spot-kaempfe-{fmt}.png", t[7] + 0.05, t[9] + 0.9)]
print(fmt, n / FPS, "s", [round(x, 2) for x in t])
fertigen(od, n, fmt, f"/home/user/Mythara/videos/riftmere-spot-{fmt}.mp4", texte=texte, ende=(f"{G}/end-spot-{fmt}.png", ende), musik=(M, 16.04, 0.02, 1.8))
