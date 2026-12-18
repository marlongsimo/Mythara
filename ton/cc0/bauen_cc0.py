#!/usr/bin/env python3
"""Baut die CC0-Töne für Godot (godot/autoload/Ton.gd) aus den Originalen: lädt sie von OpenGameArt (nur Seiten mit ausdrücklich CC0),
schneidet, gleicht die Lautstärke an und kodiert klein (Ogg Vorbis, mono). Ergebnis: ton/cc0/*.ogg (eingecheckt, damit kein Download nötig ist).
Aufruf: python3 ton/cc0/bauen_cc0.py [Zwischenspeicher-Ordner]   (braucht ffmpeg). Quellen und Lizenzen: ton/cc0/QUELLEN.md"""
import os, subprocess, sys, urllib.request, zipfile, shutil, tempfile
HIER = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), "ton_cc0_cache")
os.makedirs(CACHE, exist_ok=True)
OGA = "https://opengameart.org/sites/default/files/"

def hole(datei):
    z = os.path.join(CACHE, datei.replace("/", "_"))
    if not os.path.exists(z):
        urllib.request.urlretrieve(OGA + datei.replace(" ", "%20"), z)
    return z

def entpacke(datei):
    z = hole(datei); ziel = z + "_x"
    if not os.path.isdir(ziel):
        os.makedirs(ziel)
        if datei.endswith(".7z"):
            import py7zr
            py7zr.SevenZipFile(z).extractall(ziel)
        else:
            zipfile.ZipFile(z).extractall(ziel)
    return ziel

def dauer(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())

def kodiere(quelle, name, ziel_lufs=-24.0, ab=0.0, bis=None, rate=32000, fade=0.03, schleife=False, q=3):
    """quelle: Datei (oder Liste für Mischung [(datei, dB), …]); schleife: nahtlos (Überblendung 1 s)"""
    aus = os.path.join(HIER, name + ".ogg")
    f = []
    if schleife:
        D = (bis or dauer(quelle)) - ab; c = 1.0
        f.append(f"atrim=start={ab}:end={ab + D},asetpts=PTS-STARTPTS,asplit=3[a1][a2][a3];[a1]atrim={c}:{D - c},asetpts=PTS-STARTPTS[mitte];[a2]atrim={D - c}:{D},asetpts=PTS-STARTPTS[ende];[a3]atrim=0:{c},asetpts=PTS-STARTPTS[kopf];[ende][kopf]acrossfade=d={c}[kreuz];[mitte][kreuz]concat=n=2:v=0:a=1")
        kette = f[0]
    else:
        kette = (f"atrim=start={ab}" + (f":end={bis}" if bis else "") + ",asetpts=PTS-STARTPTS")
        if fade:
            d = (bis - ab) if bis else dauer(quelle) - ab
            kette += f",afade=t=in:d=0.005,afade=t=out:st={max(0.0, d - fade)}:d={fade}"
    kette += f",pan=mono|c0=0.5*c0+0.5*c1" if False else ",aformat=channel_layouts=mono"
    kette += f",loudnorm=I={ziel_lufs}:TP=-3:LRA=11"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", quelle, "-filter_complex", kette if schleife else None, "-ar", str(rate), "-c:a", "libvorbis", "-q:a", str(q), aus] if schleife else
                   ["ffmpeg", "-y", "-v", "error", "-i", quelle, "-af", kette, "-ar", str(rate), "-c:a", "libvorbis", "-q:a", str(q), aus], check=True)
    print("%-22s %6.1f KB  %5.2f s" % (name, os.path.getsize(aus) / 1024, dauer(aus)))

kenney = os.path.join(entpacke("RPGsounds_Kenney.zip"), "OGG")
ui = os.path.join(entpacke("kenney_interfaceSounds.zip"), "Audio")
fanto = os.path.join(entpacke("Fantozzi-footsteps.7z"), "Fantozzi-footsteps", "ogg")
wasser = entpacke("water-splash-slime-sfx.zip")
wind = os.path.join(entpacke("wind.zip"), "wind")
pack = os.path.join(entpacke("rpg_sound_pack.zip"), "RPG Sound Pack")

# Schritte (leise, kurz): Gras = Fantozzi „Sand“ (laut Seite „klingt wie Gras“), Stein = Fantozzi „Stone“, Holz = Kenney footstep (Bodenart dort nicht benannt)
for i, n in enumerate(["SandL1", "SandR1", "SandL2", "SandR2"], 1):
    kodiere(os.path.join(fanto, f"Fantozzi-{n}.ogg"), f"schritt_gras_{i}", -30)
for i, n in enumerate(["StoneL1", "StoneR1", "StoneL2", "StoneR2"], 1):
    kodiere(os.path.join(fanto, f"Fantozzi-{n}.ogg"), f"schritt_stein_{i}", -30)
for i in range(1, 5):
    kodiere(os.path.join(kenney, f"footstep0{i + 2}.ogg"), f"schritt_holz_{i}", -30)
# Oberfläche
kodiere(os.path.join(ui, "click_001.ogg"), "klick_1", -28)
kodiere(os.path.join(ui, "toggle_001.ogg"), "klick_2", -28)
kodiere(os.path.join(ui, "open_002.ogg"), "fenster_auf", -28)
kodiere(os.path.join(ui, "close_002.ogg"), "fenster_zu", -28)
kodiere(os.path.join(ui, "bong_001.ogg"), "spezial_warnung", -22)
# Sammeln
kodiere(os.path.join(kenney, "chop.ogg"), "beil_hieb", -22, fade=0.02)
kodiere(hole("chop-tree-fall.ogg"), "baum_faellt", -22, fade=0.1)
mine = hole("mining_1.ogg")
kodiere(mine, "spitzhacke", -22, ab=0.0, bis=1.5, fade=0.08)
kodiere(mine, "erz", -22, ab=2.1, bis=3.4, fade=0.08)
kodiere(os.path.join(wasser, "splash_01.ogg"), "angel_aus", -26, fade=0.15)
kodiere(os.path.join(wasser, "splash_05.ogg"), "fang", -26, fade=0.15)
kodiere(os.path.join(kenney, "cloth2.ogg"), "kraeuter", -28)
# Ereignisse
kodiere(hole("achievement.wav"), "stufenaufstieg", -22, ab=0.0, bis=0.95, fade=0.1)
kodiere(hole("fanfare1_0.ogg"), "quest_fertig", -22, ab=0.0, bis=3.6, fade=0.5)
kodiere(os.path.join(kenney, "handleSmallLeather.ogg"), "beute", -26)
kodiere(os.path.join(kenney, "handleCoins.ogg"), "muenzen", -24)
kodiere(hole("teleport.wav"), "teleport", -24, fade=0.2)
kodiere(os.path.join(pack, "NPC", "giant", "giant2.wav"), "boss_ansage", -20, fade=0.2)
# Umgebung (nahtlose Schleifen, sehr leise, kleiner)
kodiere(hole("Forest_Ambience.mp3"), "umgebung_wald", -38, schleife=True, rate=24000, q=1)
kodiere(os.path.join(wind, "Wind2.ogg"), "umgebung_wind", -38, schleife=True, rate=24000, q=1)
kodiere(os.path.join(wasser, "loop_water_02.ogg"), "umgebung_wasser", -38, schleife=True, rate=24000, q=1)
# Dorf: Vögel mit leisem Stimmengemurmel (zwei CC0-Aufnahmen gemischt)
voegel, leute = hole("birds-isaiah658_0.ogg"), hole("crowd_shouting_0.ogg")
mix = os.path.join(CACHE, "dorf_mix.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", voegel, "-i", leute, "-filter_complex", "[0]atrim=0:27,asetpts=PTS-STARTPTS[v];[1]atrim=0:27,asetpts=PTS-STARTPTS,volume=0.25[l];[v][l]amix=inputs=2:duration=first:normalize=0", mix], check=True)
kodiere(mix, "umgebung_dorf", -38, schleife=True, rate=24000, q=1)
