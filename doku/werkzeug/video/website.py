import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schnitt import *
fmt = sys.argv[1]; test = sys.argv[2:3] == ["test"]
X = 1.0; SP = 0.75
# (clip, Einstieg, Inhaltslänge in Quellsekunden)
shots = [("fern-totale-ui0", 0.55, 5.0), ("holz-orbit-ui0", 2.0, 3.55), ("schmiede-esse-ui0", 0.6, 4.35),
         ("markt-orbit-ui0", 0.6, 4.9), ("grumhold-totale-ui0", 0.55, 5.0), ("fern-orbit-ui0", 0.6, 4.9), ("montur-orbit-ui0", 2.0, 3.55)]
shots = [s for s in shots if os.path.exists(f"{V}/roh/" + s[0].replace("-ui", f"-{fmt}-ui") + "/FERTIG")]
segs = [dict(c=c, a=a, d=round(l / SP, 3) - 0.04, x=X, ramp=[(0, SP)], weich=True) for c, a, l in shots]
segs.append(dict(segs[0]))  # Schleife: erster Shot noch einmal
segs[0]["x"] = 0
od, n, starts, total = bauen(f"website", fmt, segs)
# Ausgabe: von X bis zum gleichen Punkt im zweiten Durchlauf
a = int(round(X * FPS)); b = starts[-1] + a
od, n, starts, total = bauen(f"website", fmt, segs, schnitt_ab=a, schnitt_bis=b)
print(fmt, "Bilder", n, "=", n / FPS, "s", [s["c"] for s in segs])
grade = "eq=contrast=1.06:saturation=1.1,colorbalance=rm=0.03:bm=-0.03:rh=0.015:bh=-0.015,vignette=angle=0.38"
if not test:
    out = f"/home/user/Mythara/videos/riftmere-website-{fmt}"
    web(od, n, out, int(sys.argv[2]) if len(sys.argv) > 2 else 1700, grade)
else:
    import subprocess
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{od}/f%05d.jpg", "-vf", f"format=gbrp,{grade},format=yuv420p", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", f"{V}/test-website-{fmt}.mp4"], check=True)
