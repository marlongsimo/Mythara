# Übergabe Figuren & 3D (15.12.2026)

Die Rolle entfällt nach Build 106. Neue Modelle macht der Nutzer selbst, das Einbauen übernimmt „Welt & Werkstatt“.

## 1. Wo was liegt
- **Held v5** (nur Godot, nicht in der Web-Downloadliste): `img/figuren-echt3d/held5/held5{mann,frau}.glb/.json`, Handy `.halb.glb`, Tauschtexturen `held5<g>.oberteil.{grund,training}.<farbe>.webp` (+ `.halb.webp`). Quelle und Skripte: `fabrik/held5_spiel/` (LIESMICH), Bewegungs-Pipeline des Nutzers in `fabrik/held5_spiel/bewegungen/` (`riftmere_anim`, 65 Clips). Skelett Quaternius (65 Knochen) + Griffknochen RightHand/LeftHand/LeftLowerArm in der Handfläche. Waffen/Schilde sind die v4-Teile, sie hängen an diesen Knochen.
- **Held v4** (Web): `img/figuren-echt3d/held4{mann,frau}*`, Quelle `fabrik/assets/helden.v4/`.
- **NPCs v5** (Quaternius-Outfits, Mix & Match, ohne Kopfbedeckung): `img/figuren-echt3d/npc5/` (84 Dateien, `hoehen.json`), Rezepte in `fabrik/assets/npc.baukasten.v5/`. Ältere Baukästen: `fabrik/npc_baukasten_v4`, `npc_baukasten_neu`.
- **Gegner**: `img/figuren-echt3d/<datei>.glb/.json/.mobil.glb`. Zuordnung über `GEGNER3D` in `realtime/client/src/welt3d/held3d.ts` (Godot liest das in `godot/bauen_gegner.py`). Seit #490 sind die Waldlande-Gegner drin (Bandit, Wegelagerer, Rabenpriester, Moorleiche, Wiedergänger, Waldgolem, Irrlicht).
- **Stationen/Objekte**: `img/objekte3d/` (Werkstatt, Regionsbauten, Wälle, Deko). **Pets**: `img/figuren-echt3d/pet.*`.
- **Kartensymbole**: `fabrik/karten_symbole.py` → `img/karte/symbole/*.webp` (143 × 160).

## 2. Was gilt
- Dreiecke: normaler Gegner ≈ 3.000–3.500, Boss ≈ 3.500–5.000, NPC bis 5.000, Ritter-NPC 5.000. Stil: `doku/stil/STILLEITFADEN.md`.
- Handy: Godot nimmt „halb“ (60 %, Texturen halbiert). Web nimmt `.mobil.glb`, wenn vorhanden (bei Gegnern oft dieselbe Datei).
- Clipnamen ohne „-loop“ (der Web-Client spielt genaue Namen). Beim Tausch eines Gegners Dateiname, Teilnamen (`waffe.*`, `schild.*`), Varianten und Clipnamen beibehalten, dann braucht es keinen Code. Das Körpernetz heißt `koerper`. `json.aktionen` = {bilder, rate, schleife}.

## 3. Offen
- **Banditen auf Scout/Krieger** (Meshy-Rig) und **Krieger als Schwarzer Ole**: vertagt, nur im Scratch, durch die Waldlande-Banditen wohl überholt.
- **Vorschaubilder der Frisuren** für den Editor fehlen noch.
- **Moorleiche**: Die Bewegung „auftauchen“ ist vorerst Ruhe. **Wiedergänger**: Der Stich ist ein Schlag (keine Waffe). **Waldgolem**: 2,6 m, im Spiel prüfen.
- QA-Warnungen der Bewegungs-Pipeline (Mann: armbrust1h, block, bogen, spezial_bogen, spezial_schildbogen) sind nur wenige Zentimeter.

## 4. Stolperfallen
- Alle GLBs unter `img/` müssen Meshopt-komprimiert sein (`node .github/scripts/glb-pruefen.mjs`). Weg: dedup → prune → WebP (q82) → meshopt. Rohpakete (Quaternius, Meshy) nie ins Repo.
- Tests vor dem PR: glb-pruefen, gegner-hoehe, gegner-vorbereitet, modelle-laden, modelle-mobil, teile-netze, download-sw, aussehen-v5. `ladezeit` braucht einen gebauten Server.
- Große Pakete vorher bei der Integration ankündigen (Repo wächst). Godot-only-Dateien in `held5/` stehen nicht in der Web-Downloadliste.
- Blender-Export: Waffenknoten unter den gleichnamigen Knochen hängen. Gemischte meshopt-Pakete vorher entpacken (gltf-transform), sonst gehen Teile verloren.

## 5. Offene Zweige (ohne PR, nichts davon ist Pflicht)
- `claude/held-v5`: komplettes Quellpaket `fabrik/assets/helden.v5/` (Rüstungs-Sets voll/halb, Haare, Grundkleidung). Liegt nicht auf `feature/realtime-engine`, nur das Spielpaket ist gemergt.
- `claude/ruestung-v5-grundset`: früheres Rüstungs-Grundset v5 (überholt durch held-v5).
- `claude/quaternius-baukasten`: Katalog- und Bauskript für den Quaternius-NPC-Baukasten.
- `claude/npc-kleidung`: NPC-Kleidungsbibliothek auf dem v4-Körper (überholt durch npc5).
- `claude/prototyp-modelle`: 16 reduzierte Meshy-Modelle (Waffen, Gegner) unter `fabrik/assets/prototyp/`.
