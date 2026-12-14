"""Pfad-Modul für alle Python-Skripte: findet die Repo-Wurzel (Ordner mit CLAUDE.md und realtime/) von dort aus, wo dieses Modul liegt – unabhängig davon,
wie tief der Godot-Ordner im Repo liegt. Benutzung: `from pfade import WURZEL` (vorher den Ordner des Moduls in sys.path legen, siehe bauen_*.py)."""
import os


def finde_wurzel(start):
    p = os.path.abspath(start)
    while True:
        if os.path.isfile(os.path.join(p, "CLAUDE.md")) and os.path.isdir(os.path.join(p, "realtime")):
            return p
        eltern = os.path.dirname(p)
        if eltern == p:
            raise RuntimeError("Repo-Wurzel (CLAUDE.md + realtime/) über %s nicht gefunden" % start)
        p = eltern


GODOT = os.path.dirname(os.path.abspath(__file__))
WURZEL = finde_wurzel(GODOT)
