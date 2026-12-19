"""Release-Hinweis für PRs und lokale Diffs. Löst selbst keine Veröffentlichung aus."""
import json
from pathlib import Path
import sys
from pakete_bauen import glob_regex

REGELN = [(p["name"], [glob_regex(m) for m in p["muster"]])
          for p in json.loads(Path(__file__).with_name("pakete.json").read_text())["pakete"]]


def plan(dateien):
    schritte = set()
    for pfad in dateien:
        if pfad.startswith(("realtime/test/", "godot/hud/test/", "godot/netz/test/", ".codex/")) or pfad.endswith(".md"):
            continue
        if pfad.startswith(("godot/ci/", "godot/werkstatt/", ".github/")):
            schritte.add("Build- oder Prüfwerkzeuge prüfen")
        elif pfad.startswith(("godot/export/", "godot/welt/", "godot/netz/werkzeug/", "godot/hud/werkzeug/")) or pfad.startswith("godot/bauen_"):
            schritte.add("Godot-Daten erzeugen und bei Änderungen als Pakete liefern")
        elif pfad.startswith("godot/"):
            rel = pfad[6:]
            if rel.endswith((".gd", ".gd.uid", ".tscn", ".tres", ".gdshader", ".godot", ".gdextension")):
                schritte.add("App-Build für geänderten Clientcode oder Szenen einplanen")
                continue
            paket = next((name for name, rx in REGELN if any(r.match(rel) for r in rx)), None)
            if paket and rel.endswith((".json", ".bild", ".bin", ".png", ".glb", ".ogg", ".webp", ".txt", ".mp3", ".woff2")):
                schritte.add("Godot-Inhaltspaket prüfen – " + paket)
            else:
                schritte.add("App-Bedarf für nicht zugeordnete Godot-Dateien manuell prüfen")
        elif pfad.startswith(("realtime/server/", "supabase/")):
            schritte.add("Server und Datenbank prüfen")
        elif pfad.startswith("realtime/client/"):
            schritte.add("Web-Ausgabe prüfen")
        elif pfad.startswith(("realtime/shared/", "realtime/welt/")):
            schritte.update(["Server prüfen", "Godot-Daten erzeugen und bei Änderungen als Pakete liefern"])
        elif pfad.startswith("img/"):
            schritte.add("Modelle und Inhalte erzeugen und Paketabdeckung prüfen")
        else:
            schritte.add("Unbekannte Änderung manuell auf App-Bedarf prüfen")
    return sorted(schritte)


if __name__ == "__main__":
    dateien = sys.stdin.read().splitlines()
    print("### Riftmere · Updateplan")
    if not dateien or len(dateien) >= 300:
        print("Dateiliste eventuell unvollständig. Gesamten Diff prüfen.")
    else:
        for schritt in plan(dateien) or ["Nur Dokumentation oder Tests"]:
            print("- " + schritt)
    print("\nVor Freigabe Kompatibilität mit installierten Apps prüfen.")
