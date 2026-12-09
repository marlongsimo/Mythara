# Quellen der Big-Update-Konzepte (Arbeitsstand)

Skripte, mit denen die Zahlen in `../abkuerzungen.md`, `../lager-quests.md` und die Karte `../abkuerzungen-karte.png` entstanden sind. Pfade (Scratchpad, `/tmp/lp/`) sind fest eingetragen und müssen angepasst werden; das Repo-Layout ist unverändert.

Reihenfolge Abkürzungen: `grid.py` (Gehraster aus `echtzeit/welt/*.json`) → `graph.py` (Graph, Komponenten) → `hubs.py` (Fußwege von 30 Orten) → `cand.py` (Lücken zwischen begehbaren Feldern) → `sites.py` (Kandidaten je Gebiet) → `final.py` (28 gewählte Stellen, echter Fußweg) → `karte.py` (Karte). Benötigt numpy, scipy, Pillow.
Lager gegen Quests: `extrahiere_quests.mjs` (esbuild, liest `shared/quests.ts`), `extrahiere_monster.mjs`, `pruefen_lager.py` (Abstände Lager ↔ Orte, Questfiguren, Questorte, Kampforte; Verschiebungsvorschlag).
