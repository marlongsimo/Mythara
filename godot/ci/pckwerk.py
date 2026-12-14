#!/usr/bin/env python3
"""Lesen, Prüfen und Säubern von Godot-Ressourcenpaketen (.pck, Format 3 wie Godot 4.4–4.6).
Godot packt bei JEDEM --export-pack zwangsläufig project.binary, die Autoload-Skripte (.gd) und Zwischenspeicher-Dateien mit ein – das wäre nachgeladener Code
(Apple-Bedingung). Darum werden fertige Pakete hier SOFORT gesäubert: alle Einträge mit verbotener Endung und die Projekteinstellungen fliegen heraus, der Rest
bleibt unverändert (Offsets/MD5 werden neu gesetzt)."""
import hashlib, os, struct

KOPF = 20            # Magic + Format + Version(3 × uint32)
AUSRICHTUNG = 16
# Dinge, die zwar keine Skripte sind, aber das Projekt der App verändern würden, wenn sie das Paket überschreibt
ZUSATZ_VERBOTEN = ("project.binary", "override.cfg", ".godot/uid_cache.bin", ".godot/global_script_class_cache.cfg", ".godot/extension_list.cfg", ".godot/editor/", "export_presets.cfg", "project.godot")


def lesen(pfad):
    d = open(pfad, "rb").read()
    if d[:4] != b"GDPC":
        raise ValueError("%s: kein Godot-Paket (GDPC fehlt)" % pfad)
    fmt, major, minor, patch, flags = struct.unpack_from("<IIIII", d, 4)
    if fmt != 3:
        raise ValueError("%s: Paketformat %d (erwartet 3, Godot 4.4–4.6)" % (pfad, fmt))
    filebase, dirofs = struct.unpack_from("<QQ", d, 24)
    n = struct.unpack_from("<I", d, dirofs)[0]
    p = dirofs + 4
    eintraege = []
    for _ in range(n):
        ln = struct.unpack_from("<I", d, p)[0]; p += 4
        name = d[p:p + ln].rstrip(b"\0").decode("utf8"); p += ln
        off, size = struct.unpack_from("<QQ", d, p); p += 16
        md5 = d[p:p + 16]; p += 16
        fl = struct.unpack_from("<I", d, p)[0]; p += 4
        eintraege.append({"pfad": name, "daten": d[filebase + off:filebase + off + size], "md5": md5, "flags": fl})
    return {"format": fmt, "version": (major, minor, patch), "flags": flags, "eintraege": eintraege}


def verboten(pfad, endungen):
    p = pfad.replace("res://", "").lstrip("/")
    return p.lower().endswith(tuple(endungen)) or any(p == z or p.startswith(z) for z in ZUSATZ_VERBOTEN)


def schreiben(ziel, paket, eintraege):
    kopf = bytearray(b"GDPC" + struct.pack("<IIIII", paket["format"], *paket["version"], paket["flags"]))
    pos = KOPF + 4 + 8 + 8 + 64
    filebase = (pos + AUSRICHTUNG - 1) // AUSRICHTUNG * AUSRICHTUNG
    daten = bytearray()
    verz = []
    for e in eintraege:
        off = len(daten)
        daten += e["daten"]
        daten += b"\0" * ((-len(daten)) % AUSRICHTUNG)
        verz.append((e["pfad"], off, len(e["daten"]), e["md5"] if len(e["md5"]) == 16 else hashlib.md5(e["daten"]).digest(), e["flags"]))
    dirofs = filebase + len(daten)
    v = bytearray(struct.pack("<I", len(verz)))
    for pfad, off, size, md5, fl in verz:
        b = pfad.encode("utf8")
        pad = (-len(b)) % 4
        v += struct.pack("<I", len(b) + pad) + b + b"\0" * pad + struct.pack("<QQ", off, size) + md5 + struct.pack("<I", fl)
    kopf += struct.pack("<QQ", filebase, dirofs) + b"\0" * 64
    kopf += b"\0" * (filebase - len(kopf))
    open(ziel, "wb").write(bytes(kopf) + bytes(daten) + bytes(v))


def saeubern(pfad, endungen):
    p = lesen(pfad)
    behalten = [e for e in p["eintraege"] if not verboten(e["pfad"], endungen)]
    entfernt = [e["pfad"] for e in p["eintraege"] if verboten(e["pfad"], endungen)]
    schreiben(pfad + ".neu", p, behalten)
    os.replace(pfad + ".neu", pfad)
    return len(behalten), entfernt
