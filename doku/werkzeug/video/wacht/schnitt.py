"""Schnitt „Die Wacht ruft“: python3 schnitt.py <quer|hoch> <rohordner> <grafikordner> <musik.mp3> <ausgabe.mp4> [segmentliste.py]
Hartes Schneiden auf Taktschlägen (B), Textkarten ein-/ausgeblendet, Endtafel, Musik als Schleife (beat-genau, 105 Schläge + Wiederholung ab Schlag 49)."""
import sys, json, subprocess, os, importlib.util
fmt, ROH, G, MUSIK, OUT = sys.argv[1:6]
SEG = sys.argv[6] if len(sys.argv) > 6 else os.path.join(os.path.dirname(__file__), "plan.py")
spec = importlib.util.spec_from_file_location("plan", SEG); P = importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
CLIP = os.environ.get("CLIP"); LISTE = (P.SHORTS2.get(CLIP) or P.SHORTS[CLIP]) if CLIP else P.QUER
Q = fmt == "quer"; W, H = (1920, 1080) if Q else (1080, 1920); FPS = 30; B = P.B
GRADE0 = ("eq=contrast=1.07:saturation=1.12:brightness=0.005,colorbalance=rs=-0.02:bs=0.03:rm=0.035:gm=0.01:bm=-0.035:rh=0.02:bh=-0.02,vignette=angle=0.42")
ST = getattr(P, "STYLE", {}).get(os.environ.get("CLIP") or "", {}); GRADE = ST.get("grade", GRADE0); GRAIN = ST.get("grain", 0)
BT = json.load(open(os.path.join(os.path.dirname(__file__), "..", "vorstellung", "beats.json")))["legend.mp3"]
t, zeiten = 0.0, []
for s in LISTE:
    t0 = t; t += s[4] * B; zeiten.append((t0, t))
TOTAL = t; fr = [round(b * FPS) - round(a * FPS) for a, b in zeiten]
args = ["ffmpeg", "-y", "-loglevel", "error"]; fc = []
for i, (s, n) in enumerate(zip(LISTE, fr)):
    args += ["-framerate", str(FPS), "-i", f"{ROH}/{s[0]}-{fmt}/f%05d.jpg"]
    fc.append(f"[{i}:v]trim=end_frame={n},setpts=PTS-STARTPTS,scale={W}:{H}:flags=lanczos,setsar=1,format=gbrp,{GRADE}{(",noise=alls=" + str(GRAIN) + ":allf=t") if GRAIN else ""},format=yuv420p[s{i}]")
fc.append("".join(f"[s{i}]" for i in range(len(LISTE))) + f"concat=n={len(LISTE)}:v=1:a=0,format=rgb24[v0]")
last, k = "v0", len(LISTE)
KARTEN = []
for (s, (a, b)) in zip(LISTE, zeiten):
    tx = s[5]
    if not tx: continue
    if isinstance(tx, (list, tuple)):
        for (nm, b0, b1) in tx: KARTEN.append((nm, a + b0 * B, (a + b1 * B) if b1 is not None else TOTAL, "frei"))
        continue
    ENDK = tx in ("ende", "cta", "cta2", "ctaw") or tx.endswith("frage"); HOOK = tx.startswith("hook")
    ein, aus = a + (3.0 if tx == "ende" else 0.4 if ENDK else 0.05 if HOOK else 0.35), (TOTAL if ENDK else min(a + 3.2, b - 0.3) if HOOK else b - 0.3)
    KARTEN.append((tx, ein, aus, "ende" if ENDK else "hook" if HOOK else "norm"))
for (tx, ein, aus, art) in KARTEN:
    args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{TOTAL:.3f}", "-i", f"{G}/{tx}-{fmt}.png"]
    f = f"[{k}:v]format=rgba,fade=t=in:st={ein:.3f}:d={'1.4' if tx == 'ende' else '0.4' if art == 'ende' else '0.25' if art in ('hook', 'frei') else '0.45'}:alpha=1"
    if art != "ende": f += f",fade=t=out:st={aus - 0.3:.3f}:d=0.3:alpha=1"
    fc.append(f + f"[t{k}]"); fc.append(f"[{last}][t{k}]overlay=x=0:y='max(0,22*(1-(t-{ein:.3f})/0.4))':enable='between(t,{ein:.3f},{aus:.3f})'[v{k}]"); last = f"v{k}"; k += 1
fc.append(f"[{last}]fade=t=out:st={TOTAL - 0.4 if CLIP else TOTAL - 1.5:.3f}:d={0.4 if CLIP else 1.5},format=yuv420p[vout]")
# Musik: Schläge b0 .. b105, dann Schleife ab Schlag 49 (gleiche Taktlage, weil ganze Schläge)
b0, e1, l0 = (BT[ST.get('musik', 24)] if CLIP else BT[0]), BT[105], BT[49]; teile = [(b0, e1)]; dauer = e1 - b0
while dauer < TOTAL + 1: teile.append((l0, BT[min(len(BT) - 1, 105)] if False else 69.0)); dauer += 69.0 - l0
m = k
for (a, b) in teile: args += ["-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", MUSIK]
an = "".join(f"[{m + j}:a]afade=t=in:st=0:d=0.12,afade=t=out:st={teile[j][1] - teile[j][0] - 0.12:.3f}:d=0.12[a{j}];" for j in range(len(teile)))
an += "".join(f"[a{j}]" for j in range(len(teile))) + f"concat=n={len(teile)}:v=0:a=1,atrim=end={TOTAL:.3f},afade=t=in:st=0:d={0.2 if CLIP else 1.5},afade=t=out:st={TOTAL - (1.2 if CLIP else 4):.3f}:d={1.2 if CLIP else 4},volume={ST.get("vol", 0.9)}[aout]"
args += ["-filter_complex", ";".join(fc) + ";" + an, "-map", "[vout]", "-map", "[aout]", "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT]
os.makedirs(os.path.dirname(OUT), exist_ok=True); subprocess.run(args, check=True); print("fertig", OUT, round(TOTAL, 1), "s")
