#!/usr/bin/env python3
"""Baut den Riftmere-Lorefilm (oder einen Teil davon).

Aufruf:  python3 doku/film/bauen.py <liste> <ziel.mp4> [--musik-ab SEK]
  <liste>  = Name einer Szenenliste aus szenen.json (z. B. "roh" oder "ganz")

Schritte je Szene:
  3d    -> Godot (doku/film/3d) schreibt PNG-Bilder, 30 fps
  spiel -> fertiger Clip aus dem Spiel (Pfad in szenen.json)
  2d    -> Zeichnung aus zeichnung/szenen.html (z. B. Titel)
Dann Texttafel (Cinzel, wie im HUD) darüberblenden, Szenen aneinanderreihen, Musik anlegen.
Zwischenstände liegen in $FILM_ARBEIT (Standard: /tmp/lorefilm) und werden wiederverwendet.
"""
import json, os, subprocess, sys, pathlib

HIER = pathlib.Path(__file__).resolve().parent
REPO = HIER.parent.parent
ARBEIT = pathlib.Path(os.environ.get("FILM_ARBEIT", "/tmp/lorefilm"))
GODOT = os.environ.get("GODOT", os.path.expanduser("~/godot/Godot_v4.6.2-stable_linux.x86_64"))
MUSIK = REPO / "echtzeit/musik/heiligtum.mp3"
FPS = 30


def lauf(cmd, **kw):
    print("  >", " ".join(map(str, cmd))[:160], flush=True)
    subprocess.run(cmd, check=True, **kw)


def bilder_3d(name, dauer):
    ziel = ARBEIT / "bilder" / name
    n = int(round(dauer * FPS))
    if ziel.exists() and len(list(ziel.glob("f*.png"))) >= n:
        return ziel
    ziel.mkdir(parents=True, exist_ok=True)
    for f in ziel.glob("*"):
        f.unlink()
    env = dict(os.environ, VK_ICD_FILENAMES="/opt/lavapipe/lvp_icd.json")
    lauf(["xvfb-run", "-a", "-s", "-screen 0 1920x1080x24", GODOT, "--path", str(HIER / "3d"),
          "--rendering-driver", "vulkan", "--resolution", "1920x1080", "--write-movie", str(ziel / "f.png"),
          "--fixed-fps", str(FPS), "--quit-after", str(n), "--", f"szene={name}"], env=env,
         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return ziel


def tafel(zeilen, art, datei):
    if datei.exists():
        return
    js = HIER / "zeichnung" / "tafel.cjs"
    lauf(["node", str(js), str(HIER / "zeichnung" / "szenen.html"), str(datei), json.dumps(zeilen), art])


def szene_clip(sz, i):
    name, dauer = sz["name"], sz["dauer"]
    clip = ARBEIT / "clips" / f"{i:02d}_{name}.mp4"
    if clip.exists() and not os.environ.get("NEU"):
        return clip
    clip.parent.mkdir(parents=True, exist_ok=True)
    art = sz.get("art", "3d")
    if art == "3d":
        quelle = ["-framerate", str(FPS), "-i", str(bilder_3d(name, dauer) / "f%08d.png")]
    elif art == "spiel":
        quelle = ["-ss", str(sz.get("ab", 0)), "-i", sz["datei"]]
    elif art == "bild":
        # Standbild (z. B. Logo) mit langsamer Fahrt heran
        n = int(dauer * FPS)
        quelle = ["-loop", "1", "-t", str(dauer), "-i", str(REPO / sz["datei"])]
        vor = (f"[0]scale=1500:-1,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black,scale=3840:2160,"
               f"zoompan=z='1+0.0005*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={FPS}[z]")
    else:
        raise SystemExit(f"unbekannte Art {art}")
    filter_ = (vor + ";[z]") if art == "bild" else "[0]"
    filter_ += f"scale=1920:1080,fps={FPS},trim=duration={dauer},setpts=PTS-STARTPTS[v0]"
    eingaben = quelle
    letztes = "v0"
    if sz.get("text"):
        tp = ARBEIT / "tafeln" / f"{i:02d}_{name}.png"
        tp.parent.mkdir(parents=True, exist_ok=True)
        tafel(sz["text"], sz.get("tafel", "unten"), tp)
        ein, aus = sz.get("text_ab", 1.0), sz.get("text_bis", dauer - 1.2)
        eingaben += ["-loop", "1", "-t", str(dauer), "-i", str(tp)]
        filter_ += (f";[1]format=rgba,fade=in:st={ein}:d=0.9:alpha=1,fade=out:st={aus - 0.9}:d=0.9:alpha=1[t]"
                    f";[v0][t]overlay=shortest=1[v1]")
        letztes = "v1"
    filter_ += f";[{letztes}]fade=in:d={sz.get('ein', 0.6)},fade=out:st={dauer - sz.get('aus', 0.6)}:d={sz.get('aus', 0.6)},format=yuv420p[v]"
    lauf(["ffmpeg", "-v", "error", "-y", *eingaben, "-filter_complex", filter_, "-map", "[v]",
          "-t", str(dauer), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", str(FPS), str(clip)])
    return clip


def main():
    liste, ziel = sys.argv[1], pathlib.Path(sys.argv[2])
    musik_ab = float(sys.argv[sys.argv.index("--musik-ab") + 1]) if "--musik-ab" in sys.argv else 0.0
    szenen = json.loads((HIER / "szenen.json").read_text())[liste]
    clips = [szene_clip(sz, i) for i, sz in enumerate(szenen)]
    gesamt = sum(sz["dauer"] for sz in szenen)
    kette = ARBEIT / f"kette_{liste}.txt"
    kette.write_text("".join(f"file '{c}'\n" for c in clips))
    stumm = ARBEIT / f"stumm_{liste}.mp4"
    lauf(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(kette), "-c", "copy", str(stumm)])
    # Musik: ab musik_ab; ist der Film länger als das Stück, wird der ruhige Anfang weich angehängt
    lauf(["ffmpeg", "-v", "error", "-y", "-i", str(stumm), "-ss", str(musik_ab), "-i", str(MUSIK), "-i", str(MUSIK),
          "-filter_complex",
          f"[1]afade=in:d=1.5[m1];[2]atrim=0:120,afade=in:d=4[m2];[m1][m2]acrossfade=d=6[m];"
          f"[m]atrim=0:{gesamt},afade=out:st={gesamt - 4}:d=4[a]",
          "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", str(ziel)])
    print("fertig:", ziel, f"{gesamt:.0f} s")


if __name__ == "__main__":
    main()
