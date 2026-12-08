"""Werbevideo A – Die große Vorstellung. Aufruf: python3 schnitt_a.py hoch|quer
Neue Szenen: live/roh/<szene>/f*.jpg (1920x1920, echte Spielaufnahmen), ergänzt um zwei Boss-Momente aus dem alten Film.
Musik: „A Legend Will Rise (Orchestral)“ (CC0), Schnitte auf den Schlägen (~99,4 BPM)."""
import sys, json, subprocess, os
fmt = sys.argv[1]
Q = fmt == "quer"
W, H = (1920, 1080) if Q else (1080, 1920)
SP = "/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad"
D = SP + "/vorst"; ROH = D + "/live/roh"; G = D + "/grafik"
MUSIK = SP + "/musik/legend.mp3"
FPS = 30
beats = json.load(open(D + "/beats.json"))["legend.mp3"]
B = 0.60333
GRADE = ("eq=contrast=1.07:saturation=1.12:brightness=0.005,"
         "colorbalance=rs=-0.02:bs=0.03:rm=0.035:gm=0.01:bm=-0.035:rh=0.02:bh=-0.02,vignette=angle=0.42")
FILM = f"/home/user/Mythara/videos/riftmere-film-{fmt}.mp4"
# Schnittliste: (quelle, einstieg s, beats, opt) – quelle "szene" = neue Aufnahme, "FILM" = alter Film (Boss)
# opt: dx/dy = Verschiebung des Ausschnitts (Pixel in der 1920er-Aufnahme), zoom = >1 näher, blur = Endkarte
from liste_a import LISTE, TEXTE, S0, ENDE_BEATS
segs, t = [], 0.0
# Zeitachse: Schnitt k liegt auf dem Schlag; Schläge aus der Analyse relativ zum Musikstart S0
bt = [b - S0 for b in beats if b >= S0 - 0.01]
def schlag(n):  # Zeit des n-ten Schlags nach Start (über die Analyse hinaus extrapoliert)
    return bt[n] if n < len(bt) else bt[-1] + (n - len(bt) + 1) * B
k = 0; zeiten = []
for (q, a, n, o) in LISTE:
    t0 = schlag(k) if k else 0.0; k += n; t1 = schlag(k)
    zeiten.append((t0, t1)); segs.append((q, a, t1 - t0, o))
T_ENDE = zeiten[-1][0]
TOTAL = zeiten[-1][1]
fr = [round(t1 * FPS) - round(t0 * FPS) for t0, t1 in zeiten]
args = ["ffmpeg", "-y", "-loglevel", "error"]
fc = []
for i, ((q, a, d, o), n) in enumerate(zip(segs, fr)):
    z = o.get("zoom", 1.0)
    if q == "FILM":
        args += ["-ss", f"{a:.3f}", "-t", f"{n / FPS + 0.2:.3f}", "-i", FILM]
        f = f"[{i}:v]fps={FPS},setpts=PTS-STARTPTS,trim=end_frame={n},scale={W}:{H},setsar=1"
    else:
        st = int(round(a * FPS))
        args += ["-framerate", str(FPS), "-start_number", str(st), "-i", f"{ROH}/{q}/f%05d.jpg"]
        cw, ch = int(W / z), int(H / z)
        cx = (1920 - cw) // 2 + o.get("dx", 0); cy = (1920 - ch) // 2 + o.get("dy", 0)
        cx = max(0, min(1920 - cw, cx)); cy = max(0, min(1920 - ch, cy))
        f = f"[{i}:v]trim=end_frame={n},setpts=PTS-STARTPTS,crop={cw}:{ch}:{cx}:{cy},scale={W}:{H}:flags=lanczos,setsar=1,format=gbrp,{GRADE}"
    if o.get("blur"):
        f += ",boxblur=luma_radius=16:luma_power=2,eq=brightness=-0.14:saturation=0.85"
    fc.append(f + f",format=yuv420p[s{i}]")
fc.append("".join(f"[s{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=0,format=rgb24[v0]")
last, k = "v0", len(segs)
for (name, b0, b1, fin) in TEXTE:  # Textkarten: von Schlag b0 bis Schlag b1
    ein, aus = schlag(b0) + 0.04, schlag(b1) - 0.04
    args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{TOTAL:.3f}", "-i", f"{G}/{name}-{fmt}.png"]
    f = f"[{k}:v]format=rgba,fade=t=in:st={ein:.3f}:d={fin}:alpha=1"
    if aus < TOTAL - 0.1: f += f",fade=t=out:st={aus - 0.22:.3f}:d=0.22:alpha=1"
    fc.append(f + f"[t{k}]")
    hub = 26
    y = f"'max(0,{hub}*(1-(t-{ein:.3f})/0.35))'"
    fc.append(f"[{last}][t{k}]overlay=x=0:y={y}:enable='between(t,{ein:.3f},{aus:.3f})'[v{k}]")
    last = f"v{k}"; k += 1
fc.append(f"[{last}]format=yuv420p[vout]")
args += ["-ss", f"{S0:.3f}", "-t", f"{TOTAL:.3f}", "-i", MUSIK]
fc.append(f"[{k}:a]afade=t=in:st=0:d=0.03,afade=t=out:st={TOTAL - 1.6:.3f}:d=1.6,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]")
out = f"/home/user/Mythara/videos/riftmere-vorstellung-{fmt}.mp4"
args += ["-filter_complex", ";".join(fc), "-map", "[vout]", "-map", "[aout]", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS), "-movflags", "+faststart", "-t", f"{TOTAL:.3f}", out]
print(fmt, "Länge", round(TOTAL, 2), "s; Schnitte", [round(z[0], 2) for z in zeiten])
if os.environ.get("DRY"): sys.exit()
subprocess.run(args, check=True)
