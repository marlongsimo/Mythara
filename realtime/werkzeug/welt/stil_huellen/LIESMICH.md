# Häuser-Hüllen (Design-Overhaul)

Baut je Bauplan und Regionsstil eine Hülle (Wände, Dach, Türen, Fenster) aus den Außenmodulen der eigenen Gebäudepipeline und legt sie unter `img/objekte3d/stil/<bauplan>@<stil>.glb` ab.
Das Spiel nimmt sie in den Gebieten aus `img/objekte3d/stil/huellen.json` statt der selbst gezeichneten Wände und Dächer (`client/src/welt3d/stilhaus.ts`, `bauten.ts`).

- **Einheitlich je Region** (Julian 15.12.): jede Region bekommt genau eine Wandart und eine Deckung, ohne Ausnahmen je Haus. Welche, steht in `welt/bibliothek/stile.json` (`stile.<stil>.wand`, `.dach`; erzeugt von `werkzeug/welt/stile_erzeugen.py`).
- Die Module liegen nicht im Repo; die Seite erwartet sie unter `/pak/gebaeude/module_aussen/<wand_…|dach_…|gemeinsam>/…_Aussen.glb` auf einem lokalen Server (`python3 -m http.server 8790` in einem Ordner mit `pak/`, `three/`, `vorschau/roll/`).
- Ablauf:
  1. `python3 -I werkzeug/welt/stil_huellen/plaene_je_stil.py <server>/vorschau/roll` (Baupläne je Stil aus den Gebieten)
  2. je Stil `node export.cjs <stil> <ausgabeordner> "wand=<wand>&deckung=<deckung>&q=20&liste=roll/<stil>.json"` (`q`: Farbstufen; 20 hält die meisten Hüllen unter 120 KB, große Häuser mit `q=14` (grauwacht_kaserne_01, hochland_stadthaus_04, hochland_zunfthaus_01, kielmund_hafenmeisterei_01) bzw. `q=10` (lehm_taverne_01, ocker_lehmfeste_01, waldmark_rathaus_holz_01))
  3. je Datei `npx @gltf-transform/cli@4 meshopt <ein> <aus>` nach `img/objekte3d/stil/`, Liste in `huellen.json` unter `plaene`.
- Inhalt je Datei: Gruppen `huelle` und `dach`, je Muster und Farbe ein Netz; Farbschwankung und Abnutzung der Pipeline stecken in den Farben der Netze.
- Größe und Lage wie im Bauplan (Körper, Türen, Fenster); Wand 2,6 m, Sockel 0,3 m, Tür 1,0 × 2,05 m. Zeltdächer ab 2 × 2 m, Pultdächer steigen zum Haupthaus.
- Abschalten: `huellen.json` leeren (`"gebiete": []`) – dann baut das Spiel wie bisher.

## Objekte (Bäume, Felsen, Zäune, Mauern, Props, Brücken)

- `objekte_zuordnung.py`: Objektart (auch `art@stil`) → Modell aus den eigenen Pipelines (`nat:` Naturpipeline, `prop:` Props, `mauer:`/`mauer2:` Mauerbaukasten, `bm:`/`bruecke` Brückenbaukasten), Zielhöhe, `baum` (zufällig gedreht), `reihe` (auf Nachbarabstand gestreckt), `skala`, `nur` (Knoten-Auswahl). Schreibt `vorschau/objekt_alle.json`.
- `objekte.html` + `node export_objekte.cjs` (gleicher Server, Pakete unter `pak/`): setzt den Fußpunkt unten in die Mitte, bringt das Modell auf Zielhöhe, verkleinert Texturen (Bäume 256 px) und exportiert je Objektart eine glb.
- Danach je Datei `npx @gltf-transform/cli@4 meshopt <ein> <aus>` nach `img/objekte3d/stil/obj/<objektart>.glb` (≤ 200 KB); die Liste steht in `huellen.json` unter `objekte`. Welche Objektarten unser bisheriges Modell behalten, steht in `welt/bibliothek/stile.json` (`eigen`).
- Abschalten: `objekte` aus `huellen.json` entfernen – dann zeigt das Spiel die bisherigen Modelle.
