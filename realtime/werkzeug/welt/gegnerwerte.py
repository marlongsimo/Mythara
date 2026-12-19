"""Aggro der Weltgegner wie in shared/gegnerki.ts, ohne Spielbau."""
import json
from pathlib import Path
import re


def gegnerwerte(rt):
    shared = Path(rt) / "shared"
    # K.AGGRO ist der globale Standard. Einzelwerte stehen seit der KI-Migration in JSON.
    config = (shared / "config.ts").read_text(encoding="utf8")
    standard = float(re.search(r"\bAGGRO:\s*([\d.]+)", config).group(1))
    ki = json.loads((shared / "gegnerki.json").read_text(encoding="utf8"))
    return standard, {
        art: (daten.get("aggroReich"), daten.get("aggressiv") is False)
        for art, daten in ki.items()
    }
