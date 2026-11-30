# Heldengenerator (Vorschauseite)

Seite zum Durchklicken von Helden v4: Figur, Haut- und Haarfarbe, Frisur, Bart, alle Rüstungsteile in Stufen, Waffen, Schilde, Umhänge, alle Bewegungen.
Sie setzt die Figur aus den Spieldateien so zusammen wie das Spiel (Regeln `verdeckt`, `haar`, `bart`; Sehne des Trainingsbogens über die Form `Draw`).

Veröffentlicht als Artifact: https://claude.ai/artifact/AEh2cHYL628UW3rhtsNqPt (privat, nur für den Nutzer).

Neben `index.html` erwartet die Seite je Figur (`mann/`, `frau/`):
- `held4<g>.glb.txt` – Grunddatei als Base64-Text (`base64 -w0 img/figuren-echt3d/held4<g>.glb`)
- `held4.json` – Kopie von `img/figuren-echt3d/held4<g>.json`
- `haut.<farbe>.webp` – Kopien von `held4<g>.haut.<farbe>.webp`
- `teile/<datei>.glb.txt` – alle Dateien aus `held4<g>.teile/` ohne `.mobil`, als Base64-Text

(Modelle als Text, weil Artifacts keine `.glb`-Dateien annehmen.) Die Daten selbst liegen nicht hier – sie werden aus den Spieldateien erzeugt.
