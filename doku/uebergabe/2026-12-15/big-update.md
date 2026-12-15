# Übergabe Big Update (Konzept und Planung) – 15.12.2026

Rolle entfällt mit dem Chat-Umbau. Alles liegt auf dem Zweig `claude/big-update`, Ordner `doku/konzepte/big-update/` (Quellskripte in `quelle/`).

## Konzipiert (fertig, vom Nutzer gesehen/freigegeben)
- **Lager gegen Quests** (`lager-quests.md`): Quests behalten ihre Gegner (Kampforte bleiben), 40 Lager lagen zu nah an Orten/Questfiguren/Kampforten → Verschiebungen mit Koordinaten (von Welt übernommen). Die Questlager (`questlager.json`, 21 Einträge, 17 Plätze) hat Welt in `welt/lager.json` ergänzt.
- **Abkürzungen** (`abkuerzungen.md`, Karte `abkuerzungen-karte.png`): 28 Stellen aus dem echten Gehraster berechnet; Kielmund-Mauerspalte ersetzt durch Wall-Schlupfe der Welt.
- **Gaunerei** (`trickserei.md`, Name „Gaunerei“, EN Roguery): Beklauen, Truhen/Dietrich, Abkürzungen; Stufentabelle, XP, Beute, Einführungsquest „Flinke Finger“, Meister-Zeichen „Silberelster“. Zeitpunkt: Etappe 4a (08.02.) und 4b.
- **Handwerk-Teilung** (`handwerk-teilung.md`, `handwerk-rezepte.csv`): Holzkunst und Schneiderei. **Gebaut und live**: PR #339 (gemergt); Migration 063 (Bestenliste) muss der Nutzer einspielen, falls noch nicht geschehen.

## Gebaut, noch nicht live (Zweig `claude/gaunerei`, alles hinter Schalter `GAUNEREI_AN` bzw. `ETAPPE4_WELTEN`, Standard aus)
- `shared/gaunerei.ts` + `test/gaunerei.test.mjs` (Schalter, Dietrich, Zielklassen, Chancen, Folgen, Beute mit Tagesdeckel, XP-Kurve, Truhen bis Stufe 40), Gegenstände Dietrich ×6/Wurfseil/Glückskiesel, `shared/abkuerzungen.json` (26 Stellen), Modelle und Bewegungen von Figuren (PR #345).
- Basis des Zweigs war `claude/handwerk-teilung`: vor Weiterarbeit auf `feature/realtime-engine` umhängen (rebase/merge).

## Offen
1. **Gaunerei-Server** (nicht begonnen): Beruf in der Skill-Leiste nur bei Schalter, Schleichen, Beklauen mit Weißliste und Folgen, Truhen mit Dietrich, Abkürzungs-Mechanik, Quest-Ereignisse `beklauen`/`knacken`/`abkuerzung` in questbau, Tests. Schätzung 9–11 Tage; erste Admin-Vorschau war für Mi 16.12. genannt, ist jetzt nicht mehr haltbar.
2. **Welt (Issue #344):** Marker und Modelle der 38 Abkürzungen, 30 Truhen Stufe ≤ 40 (Vorschlag liegt vor), 76 Figurenklassen (Daten auf Weltzweig `doku/welt/gaunerei/`), Glutbrunn/Rotbucht-Stellen; Lücken-Regel jetzt ≤ 55, Quest-Abstand ≥ 15 (Kampforte ≥ 45).
3. **Quests:** Entwurf `flinke_finger.ts.txt` auf `claude/riftmere-quests` wartet auf meine Ereignisse; Folgeaufgaben und Meisterin Lene Nimmer fehlen.
4. **Figuren:** 4b nur auf Auftrag (Klettern, Springen, Seil, Wurfseil, Truhen ab Stufe 45, Meister-Zeichen Silberelster).
5. **Englisch:** neue Begriffe über `shared/sprache/en/neu.json` (Woodcraft, Tailoring, Tailor's Table; Gaunerei später).
6. **Entscheidungen des Nutzers noch offen:** Stufen 73–100 über Elite-Ziele (Lager enden bei Stufe 72), XP-Kurve der Berufe angleichen, Etappe 4a/4b.
