"""Schnittwerkzeug: baut aus einer Schnittliste eine Bildfolge (Symlinks + gemischte Überblendbilder).
Segment: dict(c=Clipname ohne Format, a=Einstieg s, d=Dauer s (Ausgabe), x=Überblendung zum Vorgänger s,
              ramp=[(u, tempo), ...] Tempo-Stützpunkte über der Ausgabezeit u (linear dazwischen))
"""
import os, json, shutil
from PIL import Image

V = "/tmp/claude-0/-home-user-Mythara/e7bfec4c-6d02-58ab-be3f-3cc2bede7605/scratchpad/video"
FPS = 30


def clipinfo(c, fmt):
    name = c.replace("-ui", f"-{fmt}-ui")  # z.B. holz-orbit-ui0 -> holz-orbit-quer-ui0
    d = f"{V}/roh/{name}"
    fr = sorted(f for f in os.listdir(d) if f.endswith(".jpg"))
    meta = json.load(open(d + "/FERTIG")) if os.path.exists(d + "/FERTIG") else {}
    fps = 60 if "faellt" in c and "ui1" in c else 30
    return d, fr, fps


def tempo(ramp, u):
    if not ramp:
        return 1.0
    if u <= ramp[0][0]:
        return ramp[0][1]
    for (u0, s0), (u1, s1) in zip(ramp, ramp[1:]):
        if u0 <= u <= u1:
            return s0 + (s1 - s0) * (u - u0) / (u1 - u0)
    return ramp[-1][1]


def segframes(seg, fmt):
    """Liste der Quellbildpfade für ein Segment (Länge = round(d*FPS) + Überblendung des Nachfolgers wird extra angehängt)."""
    d, fr, sfps = clipinfo(seg["c"], fmt)
    n = seg["_n"]
    out, st = [], seg.get("a", 0.0)
    weich = seg.get("weich", bool(seg.get("ramp")))
    for k in range(n):
        x = st * sfps
        i = int(x) if weich else int(round(x))
        f = x - i if weich else 0.0
        if f < 0.08: f = 0.0
        if f > 0.92: i, f = i + 1, 0.0
        if i + (1 if f else 0) >= len(fr):
            raise SystemExit(f"Clip {seg['c']} ({fmt}) zu kurz: Bild {i} von {len(fr)} (Einstieg {seg.get('a')}, Dauer {seg['d']})")
        out.append([(f"{d}/{fr[i]}", 1 - f)] + ([(f"{d}/{fr[i+1]}", f)] if f else []))
        st += tempo(seg.get("ramp"), k / FPS) / FPS
    return out


def bauen(name, fmt, segs, schnitt_ab=0, schnitt_bis=None):
    """Segmente mit Überblendungen: Segment i beginnt x_i vor dem Ende von i-1. Gibt Ausgabeordner und Bildzahl zurück."""
    # Segment i: D_i Bilder (inkl. Überblendanteile), Start S_{i+1} = S_i + D_i - X_{i+1}
    starts, st = [], 0
    for i, s in enumerate(segs):
        s["_x"] = int(round(s.get("x", 0) * FPS)) if i else 0
        s["_n"] = int(round(s["d"] * FPS))
        if i:
            st = starts[-1] + segs[i - 1]["_n"] - s["_x"]
        starts.append(st)
    total = starts[-1] + segs[-1]["_n"]
    lagen = [[] for _ in range(total)]
    for st, s in zip(starts, segs):
        for k, p in enumerate(segframes(s, fmt)):
            lagen[st + k].append((p, s, k))
    od = f"{V}/seq/{name}-{fmt}"
    shutil.rmtree(od, ignore_errors=True)
    os.makedirs(od)
    bis = total if schnitt_bis is None else schnitt_bis
    n = 0
    import numpy as np
    for t in range(schnitt_ab, bis):
        L = lagen[t]
        ziel = f"{od}/f{n:05d}.jpg"
        if not L:
            raise SystemExit(f"Lücke bei Bild {t}")
        teile = []
        if len(L) == 1:
            teile = [(p, w) for p, w in L[0][0]]
        elif len(L) == 2:
            (pa, sa, ka), (pb, sb, kb) = L
            al = (kb + 1) / (sb["_x"] + 1)
            al = al * al * (3 - 2 * al)
            teile = [(p, w * (1 - al)) for p, w in pa] + [(p, w * al) for p, w in pb]
        else:
            raise SystemExit(f"Überlappung bei Bild {t}: {len(L)}")
        if len(teile) == 1:
            os.symlink(teile[0][0], ziel)
        else:
            acc = None
            for p, w in teile:
                a_ = np.asarray(Image.open(p).convert("RGB"), dtype=np.float32) * w
                acc = a_ if acc is None else acc + a_
            Image.fromarray(np.clip(acc + 0.5, 0, 255).astype(np.uint8)).save(ziel, quality=95)
        n += 1
    return od, n, starts, total


GRADE = ("eq=contrast=1.07:saturation=1.12:brightness=0.005,"
         "colorbalance=rs=-0.02:bs=0.03:rm=0.035:gm=0.01:bm=-0.035:rh=0.02:bh=-0.02,"
         "vignette=angle=0.42")
G = V + "/grafik"


def fertigen(seq, n, fmt, out, texte=(), ende=None, musik=None, enc="film", grade=GRADE, extra_v=""):
    """texte: [(png, ein, aus)], ende: (png, t0) -> Hintergrund ab t0 weich + dunkel, png blendet ein.
    musik: (datei, ab, ein_fade, aus_fade). enc: film|web-mp4|web-webm"""
    import subprocess
    T = n / FPS
    args = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{seq}/f%05d.jpg"]
    fc, last, k = [f"[0:v]format=gbrp,{grade}" + extra_v], None, 1
    if ende:
        t0 = ende[1]
        fc[0] += f",boxblur=luma_radius=18:luma_power=2:enable='gte(t,{t0})',eq=brightness=-0.13:saturation=0.85:enable='gte(t,{t0})'"
    fc[0] += ",format=rgb24[v0]"
    last = "v0"
    for (png, ein, aus) in list(texte) + ([(ende[0], ende[1] + 0.15, T + 1)] if ende else []):
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{T:.3f}", "-i", png]
        fin = 0.35 if png.endswith(("film-welt-quer.png", "film-welt-hoch.png", "film-sammle-quer.png", "film-sammle-hoch.png", "film-hueter-quer.png", "film-hueter-hoch.png")) else 0.12
        if "/end-" in png:
            fin = 0.6
        f = f"[{k}:v]format=rgba,fade=t=in:st={ein}:d={fin}:alpha=1"
        if aus < T:
            f += f",fade=t=out:st={aus - 0.25:.3f}:d=0.25:alpha=1"
        f += f"[t{k}]"
        fc.append(f)
        hub = 40 if "/spot-" in png else (18 if "/film-" in png else 0)
        y = f"'max(0,{hub}*(1-(t-{ein})/{max(fin*2,0.3)}))'" if hub else "0"
        fc.append(f"[{last}][t{k}]overlay=x=0:y={y}:enable='between(t,{ein},{aus})'[v{k}]")
        last = f"v{k}"
        k += 1
    fc.append(f"[{last}]format=yuv420p[vout]")
    if musik:
        datei, ab, fi, fo = musik
        args += ["-ss", f"{ab:.3f}", "-t", f"{T:.3f}", "-i", datei]
        fc.append(f"[{k}:a]afade=t=in:st=0:d={fi},afade=t=out:st={T - fo:.3f}:d={fo},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]")
    args += ["-filter_complex", ";".join(fc), "-map", "[vout]"]
    if musik:
        args += ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    if enc == "film":
        args += ["-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS), "-movflags", "+faststart", "-t", f"{T:.3f}", out]
        subprocess.run(args, check=True)
    else:
        raise SystemExit("enc?")
    return out


def web(seq, n, out_base, kbps, grade):
    """Website-Hintergrund: ohne Ton, H.264 + VP9, Zwei-Pass auf Zielrate"""
    import subprocess
    T = n / FPS
    vf = f"format=gbrp,{grade},format=yuv420p"
    inp = ["-framerate", str(FPS), "-i", f"{seq}/f%05d.jpg"]
    lg = f"{V}/pass-{os.path.basename(out_base)}"
    for p in (1, 2):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-vf", vf, "-an", "-c:v", "libx264", "-preset", "slow", "-b:v", f"{kbps}k", "-maxrate", f"{int(kbps*1.6)}k", "-bufsize", f"{kbps*3}k",
                        "-pix_fmt", "yuv420p", "-profile:v", "high", "-pass", str(p), "-passlogfile", lg + "-x264", "-movflags", "+faststart", "-r", str(FPS)] + (["-f", "null", "/dev/null"] if p == 1 else [out_base + ".mp4"]), check=True)
    for p in (1, 2):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-vf", vf, "-an", "-c:v", "libvpx-vp9", "-b:v", f"{kbps}k", "-row-mt", "1", "-deadline", "good", "-cpu-used", "2" if p == 2 else "4",
                        "-tile-columns", "2", "-auto-alt-ref", "1", "-lag-in-frames", "25", "-pass", str(p), "-passlogfile", lg + "-vp9", "-r", str(FPS)] + (["-f", "null", "/dev/null"] if p == 1 else [out_base + ".webm"]), check=True)
