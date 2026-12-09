# Sandmutter v002 – Sandwurm mit Panzersegmenten und Sicheln (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Sandmutter.glb` – 3.025 Dreiecke, 20 Knochen mit Spielnamen (boden, sockel, wurzel, k0–k7 als Rumpfglieder,
arm.L/R, sichel.L/R, kopf, kiefer.L/R, fx_sand, fx_wirbel), ein Material, 560 KB, 10 Bewegungen. Ersetzt v001 (`sandmutter3d`, 2.374 Dreiecke, 8 Aktionen).
Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · angriff 1,0 s · rundumschlag 1,5 s · ruf 1,7 s · bruellen 1,7 s · eingraben 1,7 s ·
auftauchen 1,5 s · treffer 0,5 s · tod 2,7 s. Alle gekeyt (12–17 bewegte Knochen). Prüfung (Blender-Bilder): aufrecht stehender Wurm aus
gepanzerten Gliedern mit schwarzen Stacheln, Sicheln an den Armen, Kopf mit zwei Kiefern und Haube, Sockel aus Steinplatten; `eingraben` legt den Wurm
nieder, `auftauchen`/`ruf` wirbeln Sandsplitter (fx_sand, fx_wirbel).

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Sandschlag rundum, Eingraben ab 60 % und 30 %, Ruf zweier Sandkriecher, Treibsand):
- ruhe/gehen/treffer/tod ← gleichnamig · Grundangriff ← angriff · Sandschlag (Rundumschlag) ← rundumschlag
- eingraben/auftauchen ← eingraben/auftauchen · bruellen („Die Sandmutter brüllt!“ ab 30 %) ← bruellen
- ruf („Der Sand bebt überall!“, zwei Sandkriecher) ← ruf (neu gegenüber v001)
- Treibsand (am Ziel, 2–3 s Vorlauf) ← keine eigene Bewegung; ruf/angriff mit fx_sand nutzen oder bei Bedarf eine ergänzen
- laufen ← nicht vorhanden (v001 auch nicht; gehen reicht)

Aufgefallen: Die Figur ist sehr hoch; in meinen Blender-Bildern (auf menschliche Höhe eingestellt) ist der Kopf meist angeschnitten.
Die Ausdehnung im Ruhezustand habe ich nicht verlässlich gelesen (Bind-Pose scheint liegend). **Höhe und Maßstab gegen v001 (hoehe 150, Radius 0,9)
im Spiel messen** und passend skalieren. Ein Sockel aus Steinplatten gehört zur Figur – Boden und Schatten in der Kammer prüfen.
Effektknochen (fx_*): Sichtbarkeit je Bewegung prüfen.

Zu tun: Höhe messen; Trefferzeitpunkte messen (angriff, rundumschlag); Prüfung in der Kammer (Region tempel_kammer);
Dateien img/figuren-echt3d/sandmutter3d(.mobil).glb tauschen (Integration). Handy-Fassung nicht nötig. Fingerprüfung entfällt (keine Hände).
