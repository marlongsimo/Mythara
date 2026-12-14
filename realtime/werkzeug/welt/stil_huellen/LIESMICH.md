# Häuser-Hüllen (Design-Overhaul, Pilot Grenzland)

Baut je Bauplan eine Hülle (Wände, Dach) aus den Castle-Grounds-Modulen und legt sie unter `img/objekte3d/stil/<bauplan>.glb` ab.
Das Spiel nimmt sie in den Gebieten aus `img/objekte3d/stil/huellen.json` statt der selbst gezeichneten Wände und Dächer (`client/src/welt3d/stilhaus.ts`, `bauten.ts`).

- Die Rohpakete (Castle Grounds, Village Pro) liegen nicht im Repo; die Seite erwartet sie unter `/pak/…` auf einem lokalen Server (`python3 -m http.server 8790` in einem Ordner mit `pak/`, `three/`, `mo3/` (meshoptimizer 1.3), `vorschau/huellen_plaene.json` und `vorschau/weidenhain.json`).
- Ablauf: `node export.cjs` (schreibt die GLBs), danach je Datei `npx @gltf-transform/cli@4 meshopt <ein> <aus>`.
- Inhalt je Datei: Gruppen `huelle` und `dach`, je Muster (holz, putz, stein, ziegel, schindel, stroh, glatt) und Farbe ein Netz nur mit Positionen; Normalen, Farben und UVs rechnet das Spiel wie bei allen Gebäuden.
- Türen: echte Öffnungen (2,3 m) genau an den Türen des Bauplans; den Flügel setzt das Spiel. Wände 3,0 m hoch, Grundfläche wie im Bauplan.
- Regionsstil: `huelle.html?mix=1&stil=<stil>` baut Häuser anderer Familien im Stil der Region; Datei `<bauplan>@<stil>.glb`, Gebiet in `huellen.json` mit Stil als 5. Eintrag.
- Abschalten: `huellen.json` leeren (`"gebiete": []`) – dann baut das Spiel wie bisher.

## Objekte (Bäume, Zäune, Palisaden, Brunnen, Kleinkram) – Pilot Waldlande

- `objekt_ersatz.json`: Objektart → Modell (`cg:` Castle Grounds, `nat:` Stylized Nature), Zielhöhe, `baum` (zufällig gedreht, eigene Vereinfachung, Laubnormalen nach außen), `skala`.
- `objekte.html` + `node export_objekte.cjs` (gleicher Server, erwartet `vorschau/objekt_ersatz.json`): vereinfacht (meshoptimizer 1.3), setzt den Fußpunkt unten in die Mitte, bringt das Modell auf Zielhöhe, verkleinert Texturen auf 256 px und füllt durchsichtige Laubpixel mit Laubfarbe.
- Danach je Datei `npx @gltf-transform/cli@4 meshopt <ein> <aus>` nach `img/objekte3d/stil/obj/<objektart>.glb`; die Liste steht in `huellen.json` unter `objekte` (gleiche Gebiete wie die Hüllen).
- Abschalten: `objekte` aus `huellen.json` entfernen – dann zeigt das Spiel die bisherigen Modelle.
