"""Anteil veröffentlichter Änderungen, die auf allen Zielplattformen ohne App-Build gingen."""
import argparse
import csv
from pathlib import Path

PLATTFORMEN = ("ios", "android", "windows", "macos")


def quote(zeilen):
    gesehen = set()
    frei = 0
    for z in zeilen:
        nr = z["aenderung"].strip()
        if not nr or nr in gesehen or not z["nachweis"].strip():
            raise ValueError(f"Fehlender Nachweis, leere oder doppelte Änderung {nr}")
        wege = {z[p] for p in PLATTFORMEN}
        if not wege <= {"app", "paket", "server", "-"} or wege == {"-"}:
            raise ValueError(f"Auslieferungsweg für {nr} fehlt oder ist ungültig")
        gesehen.add(nr)
        frei += int("app" not in wege)
    n = len(gesehen)
    if not n:
        return "Keine veröffentlichten Änderungen erfasst. Quote offen."
    ergebnis = "erreicht" if 100 * frei >= 98 * n else "verfehlt"
    return f"{frei} von {n} Änderungen ohne App-Build ({100*frei/n:.2f} %). Ziel im erfassten Zeitraum {ergebnis}."


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("datei", type=Path, help="Freigabeprotokoll nach dem Muster buildquote.csv.example")
    with parser.parse_args().datei.open(encoding="utf-8-sig", newline="") as datei:
        print(quote(csv.DictReader(datei)))
