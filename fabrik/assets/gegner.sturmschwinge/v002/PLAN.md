# Sturmschwinge v002 – Sturmadler in Rüstung (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Sturmschwinge.glb` – 3.914 Dreiecke, 32 Knochen mit Spielnamen (boden, wurzel, fussziel.L/R,
fluegel_*, schwinge_a–c.L/R, schwanz, kamm, schnabel_u), ein Material, 718 KB, 8 Bewegungen.
Ersetzt v001. Der Adlerkrieger mit Speer (Blender) liegt nur zum Vergleich in `quelle_adlerkrieger_probe/`. Einbau ab 8.12.

Bewegungen im Modell (Dauer): am_boden 2,0 s · angriff 1,0 s · fliegen 1,0 s · kreisen 1,7 s · landen 1,3 s · sturzflug 1,4 s ·
treffer 0,5 s · tod 1,9 s. Alle gekeyt (15–23 bewegte Knochen). Prüfung (Blender-Bilder): Seiten- und Flugansichten gut
(großer goldener Hakenschnabel, geschichtete Federn, weiße Handschwingen, Eiskristalle, Schulterstacheln).

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Sturzflug, Sturmböe, flug: true, landen):
- kreisen/fliegen ← kreisen/fliegen · sturzflug ← sturzflug · landen ← landen · am_boden ← am_boden
- angriff ← angriff (Krallen; **kein Speer im Modell**, Angriff bleibt „Krallen“, die Umbenennung in „Speerstoß“ entfällt)
- treffer ← treffer · tod ← tod
- abheben ← fehlt, neu bauen (Start vom Boden)
- sturmböe (Rundum, schiebt 3 Felder) ← fehlt, neu bauen (Flügel weit, kräftige Schläge am Boden oder in der Luft)

Befunde: Von vorn bei ausgebreiteten Flügeln wirken diese sehr dünn (Kante); Körper rund, Beine kurz – eher gedrungen. Wunsch des Nutzers
offen: Gesicht grimmiger, mehr Kontrast Metall/Feder. In der Boss-Szene prüfen, wie er im Flug von unten aussieht (Spielersicht).
Handy-Fassung nicht nötig (unter 4.000 Dreiecke). Transparenz: Material ist nicht blendend, die Durchsichtigkeit auf den Vorschaubildern
scheint von sich überlagernden Federn zu kommen – im Spiel prüfen.

Zu tun: abheben und sturmboe bauen; Trefferzeitpunkte messen (angriff, sturzflug); Höhe/Maßstab gegen v001 (MONSTER.sturmschwinge);
Fingerprüfung entfällt (keine Hände); Prüfung in Szene sturmschwinge;
Dateien img/figuren-echt3d/sturmschwinge3d(.mobil).glb tauschen (Integration).

## Stand 5.12. (Figuren)
- `abheben` (1,25 s: Flügel hoch, drei Schläge, Körper steigt auf Flughöhe 1,73 m, endet in der Pose von `fliegen`) und `sturmboe` (1,5 s: Flügel weit, Schläge, 360°-Drehung um die Hochachse, zurück in die Flugpose) gebaut mit `fabrik/boss_sturmschwinge_neu.py`.
- Datei mit allen 10 Bewegungen: `Gegner_Sturmschwinge_mit_abheben_sturmboe.glb`; die acht alten unverändert.
- Flughöhe = Knochen `boden` (Ort y = 1,73) in fliegen/landen/sturzflug; Spiel prüfen, ob es die Höhe selbst setzt (Doppelhöhe vermeiden).
- Trefferzeitpunkte (angriff, sturzflug) und Höhe/Maßstab gegen v001 noch offen; Einbau durch Integration.
