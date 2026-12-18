> **Abgelöst am 12.12.2026** durch `fabrik/npc_baukasten_v4/` (Heldenkörper v4 und Heldenskelett). Diese Liste und die Rezept-Dateien hier bleiben als Vorlage der Rezepte (die Rezepte liegen jetzt zusammengeführt in `fabrik/assets/npc.baukasten.v4/rezepte.json`).

# NPC-Modelle im Spiel (Stand 7.12.): Dreiecke und Verwendung

Quelle: img/figuren-echt3d/npc*.glb (volle Fassung), Verwendung = Fundstellen in realtime/shared und client (Zahl, Dateien, Beispiele). Spalte „neu“ = schon auf dem neuen Baukasten.

**Nicht mit „npc.“ benannt, aber NPCs:** `npcfrau3d` (43 513 Dreiecke, 22 Fundstellen: Mette Heider, Äbtissin Gunhild, Selma Dornfeld, Gretes Backstube …), `npcmann3d` (85 348, 9 Fundstellen), `stadtwache3d` (9 972, 22 Fundstellen, Wigand Fels u. a.; `turmwaechter3d` und `wacht_graufurt3d` sind dasselbe Modell). Dazu Tiere (`schaf3d`, `ziege3d`), die nicht umgestellt werden.
Bei Fundstellen 0 (z. B. npc.wigand, npc.liam, npc.runa, npc.thora): Modell vorhanden, aber nirgends über „modell:“ angesprochen – vermutlich ungenutzt oder über eine ID in Quests/Welt (Integration/Welt prüfen).

| Modell | Dreiecke | Fundstellen | Dateien | Beispiele | neu |
|---|---|---|---|---|---|
| npcmann3d | 85348 | 10 | laeden.ts, quest_a2.ts, quest_e3.ts | Bruder Anselm, Hasim Tal, Jasper Kranich |  |
| npc.wigand | 75729 | 0 |  |  |  |
| npc.merit | 70260 | 7 | quest_d1.ts, quest_d2.ts, quest_e1.ts | Merit Stahl |  |
| npcfrau3d | 43513 | 23 | laeden.ts, quest02.ts, quest_a3.ts | Bente Möller, Brida Wegner, Frieda Saat |  |
| npc.gisbert | 36734 | 3 | laeden.ts, quest_b3.ts, quest_c1.ts | Gisbert Ast, Gisberts Äpfel |  |
| npc.joost | 35190 | 1 | quest_c1.ts | Joost |  |
| npc.bertold | 33393 | 3 | quest_c1.ts, quest_c3.ts, quest_g3.ts | Bertold Krähe |  |
| npc.harm | 33115 | 1 | quest_c1.ts | Harm |  |
| npc.foerster | 32895 | 3 | quest03.ts, quest_s_orte.ts, quest_waffen.ts | Förster Hartwig |  |
| npc.hirte2 | 32609 | 2 | laeden.ts, quest_h_orte.ts | Der Einsiedler, Einsiedler |  |
| npc.kord | 31027 | 3 | quest_d1.ts, quest_d2.ts, quest_f1.ts | Kord Weller |  |
| npc.hirte1 | 31008 | 2 | laeden.ts, quest_s_orte.ts | Senn, Tamme |  |
| npc.ebbo | 30852 | 1 | quest_c1.ts | Ebbo |  |
| npc.liam | 28923 | 0 |  |  |  |
| npc.schmied_lehmfurt | 28525 | 1 | quest_s_orte.ts | Kuno Lehm |  |
| npc.passwaechter | 28067 | 3 | laeden.ts, quest_ankerholm.ts, quest_h_orte.ts | Hauke Morn, Passwächter, Wächter Ansgar |  |
| npc.runa | 27018 | 0 |  |  |  |
| npc.thora | 24841 | 0 |  |  |  |
| npc.hilde | 23968 | 1 | quest_taverne.ts | Hilde Krug |  |
| npc.lambert | 23557 | 2 | quest_s_orte.ts, quest_schilf.ts | Lambert Schilf |  |
| npc.agnes | 23334 | 3 | quest_b1.ts, quest_s_orte.ts, quest_waffen.ts | Agnes |  |
| npc.junge | 22382 | 3 | quest02.ts, quest_a3.ts, quest_steinhag.ts | Fenn, Till Mahler, Wenzel |  |
| npc.tebbe | 22382 | 2 | quest_b2.ts, quest_s_orte.ts | Tebbe |  |
| npc.ysolde | 22198 | 2 | quest_d2.ts, quest_karte.ts | Ysolde |  |
| npc.hedda | 21026 | 7 | quest_c2.ts, quest_c3.ts, quest_h_orte.ts | Mutter Hedda |  |
| npc.moewen_fischerin | 20828 | 3 | laeden.ts, quest_ankerholm.ts | Fischfrau, Merle Haff, Swantjes Räucherkate |  |
| npc.nalia | 20828 | 0 |  |  |  |
| npc.schilffischerin | 20828 | 1 | quest_s_orte.ts | Ebba Ried |  |
| npc.alma | 20603 | 2 | laeden.ts, quest_d3.ts | Alma Furtner, Zur Furt |  |
| npc.kraeuterfrau | 20409 | 9 | laeden.ts, quest_h_orte.ts, quest_kraeuterhof.ts | Heiltränke, Kräuter der Abtei, Mira Kräuterlieb |  |
| npc.mette | 20177 | 0 |  |  |  |
| npc.fischer | 19999 | 7 | laeden.ts, npc3d.ts | Am Weiher, Fisch vom Steinhagsee, Meisterfischer |  |
| npc.alter_bauer | 19034 | 13 | laeden.ts, npc3d.ts, quest01.ts | Moorkram, Odo Kern, Othmar Rehn |  |
| npc.bergfrau | 18446 | 8 | laeden.ts, quest_h3.ts, quest_h_orte.ts | Bergfrau, Bergfrau Gesche, Grubenproviant |  |
| npc.liske | 18308 | 1 | quest_c3.ts | Liske |  |
| npc.maedchen | 18308 | 1 | quest01.ts | Jori |  |
| npc.imkerin | 18304 | 2 | laeden.ts, quest_s_orte.ts | Imme Sommer, Immes Honigstand |  |
| npc.merle_haff | 18304 | 0 |  |  |  |
| npc.selma | 18304 | 0 |  |  |  |
| npc.wanderin | 17996 | 2 | quest_pechtann.ts, reisende.ts | Jägerin Sigrun Fähr |  |
| npc.telse_brack | 17943 | 0 |  |  |  |
| npc.kaja | 17778 | 0 |  |  |  |
| npc.bergmann | 17565 | 5 | laeden.ts, quest_h3.ts, quest_h_orte.ts | Lehrhauer Pit, Steiger, Steiger Wendel |  |
| npc.bergmann2 | 17565 | 3 | laeden.ts, quest_h3.ts, reisende.ts | Bergmann, Hauer Jost |  |
| npc.saegemueller | 17563 | 2 | quest_pechtann.ts, quest_s_orte.ts | Bodo Span, Pechsieder Gerlach Ruß |  |
| npc.bauer | 17212 | 5 | laeden.ts | Brot der Abtei, Gerberei, Harz und Horn |  |
| npc.waerterin | 17100 | 0 |  |  |  |
| npc.kapitaen | 17062 | 3 | schiffe.ts, schiffe3d.ts |  |  |
| npc.hauke_morn | 17026 | 0 |  |  |  |
| npc.kraeuterhof | 16896 | 0 |  |  |  |
| npc.sennerin | 16896 | 4 | laeden.ts, quest_h_orte.ts | Hof von Dornhag, Sennerin, Sennerin Afra |  |
| npc.gunhild | 16840 | 0 |  |  |  |
| npc.moewen_fischer | 16666 | 1 | laeden.ts | Leuchtturmwärter |  |
| npc.quellwaechterin | 16664 | 0 |  |  |  |
| npc.nonne | 16488 | 2 | laeden.ts, quest_kielmund.ts | Priesterin, Schwester Maren |  |
| npc.hasim | 15890 | 0 |  |  |  |
| npc.karawane | 15694 | 4 | laeden.ts, quest_ockerlande.ts | Karawanenlager, Karawanenmeisterin Nadira Sandweg, Karawanentausch |  |
| npc.arvid_thorn | 15682 | 0 |  |  |  |
| npc.hafen_mann | 15682 | 6 | laeden.ts, quest_kielmund.ts, reisende.ts | Krämerei am Fischmarkt, Matrose, Tau und Teer |  |
| npc.baecker | 14688 | 2 | laeden.ts, quest_kielmund.ts | Hanne Kombüse, Kombüse |  |
| npc.glutbrunn_mann | 14002 | 6 | laeden.ts, quest_ockerlande.ts | Basar am Brunnen, Brunnenwächter Tarik, Herberge Zur kühlen Quelle |  |
| npc.ruwen | 12689 | 0 |  |  |  |
| npc.hafen_frau | 11391 | 7 | laeden.ts, quest_ankerholm.ts, quest_kielmund.ts | Fang vom Kai, Hafenmeisterin Ilka Brandt, Kapitänin Telse Brack |  |
| npc.junger_knecht | 10704 | 1 | npc3d.ts |  |  |
| npc.nia | 10329 | 1 | npc3d.ts |  |  |
| npc.glutbrunn_frau | 9957 | 5 | laeden.ts, quest_ockerlande.ts | Ayla Dünenruh, Hirtin Malika Dorn, Quellwächterin |  |
| npc.buergermeister_waldmark | 9771 | 3 | npc3d.ts, quest01.ts, quest_karte.ts | Hagan Voss |  |
| npc.bankmitarbeiter | 2366 | 7 | bank.ts | Barbara Schlägel, Edwin Pfennig, Lorenz Gülden | ja |
| npc.marktschreier | 2087 | 3 | laeden.ts | Blech & Bänder, Marktrufer, Marktvogt | ja |
| npc.kaufmann | 2017 | 7 | laeden.ts, quest_kielmund.ts | Allerlei vom Markt, Am Furtmarkt, Kram am Brunnen | ja |
| npc.wache_dorf | 1994 | 0 |  |  | ja |
| npc.haendler | 1950 | 0 |  |  | ja |
| npc.wanderer | 1907 | 1 | reisende.ts |  | ja |
| npc.schmied | 1892 | 12 | laeden.ts, quest_a2.ts, quest_ankerholm.ts | Arvid Thorn, Grauhorn-Klingen, Hammer und Stollen | ja |
| npc.schmiedin | 1824 | 6 | laeden.ts, quest_d1.ts | Bergwacht-Harnische, Die Schmiedin, Esse am Markt | ja |
| npc.haendler_sued | 1765 | 5 | laeden.ts, quest_steinhag.ts, reisende.ts | Bergmarkt, Jakob Kiesel, Krug und Kram | ja |
| npc.troedler | 1755 | 3 | laeden.ts | Strandgut, Trödelstand | ja |
| npc.bankmitarbeiterin | 1702 | 0 |  |  | ja |
| npc.baeuerin | 1574 | 1 | quest_s_orte.ts | Rike Heck | ja |
| npc.kauffrau | 1468 | 12 | laeden.ts, quest_h_orte.ts, quest_kielmund.ts | Almuts Dorfladen, Bergkräuter und Tränke, Bergvögtin | ja |
| npc.marktfrau | 1296 | 7 | laeden.ts, npc3d.ts, quest01.ts | Fenna Ried, Früchte der Ockerlande, Hügelgrunder Markt | ja |
| npc.troedlerin | 1288 | 2 | laeden.ts | Trödelstand | ja |

## Angleich nach Stil-Leitfaden (9.12.)

Die 17 hochpoligen NPCs (arvid_thorn, hasim, hauke_morn, kaja, kraeuterhof, liam, merle_haff, mette, nalia, quellwaechterin, runa, ruwen, selma, telse_brack, thora, waerterin, wigand) sind auf dem Baukasten neu gebaut (1.700–2.130 Dreiecke, Bewegungen ruhe, gehen, reden, winken).
Rezepte: `rezepte_angleich.json`. Gegenstände (Stab, Speer, Bogen, Laterne, Eimer, Reuse, Dreispitz, Wigands Schild, Schwert und Schulterplatten): `zubehoer.py`.

```
B=<blender-python>
$B lauf.py bau_npc.py rezepte_angleich.json <name> <name>.modell.blend
$B lauf2.py <name>.modell.blend rig_npc.py <name>.blend
$B lauf2.py <name>.blend zubehoer.py <name> <name>_z.blend
$B export_npc.py -- <name>_z.blend npc.<name>.glb npc.<name>.json   # danach meshopt, .mobil.glb = gleiche Datei
```
