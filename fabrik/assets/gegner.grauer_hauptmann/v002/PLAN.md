# Grauer Hauptmann v002 – Geisterritter mit Glefe und Schild (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_GrauerHauptmann.glb` – 3.334 Dreiecke, 36 Knochen mit Spielnamen (glefe, umhang, wappenrock, kiefer,
fx_bogen, fx_ruf, fx_sturm, fussziel.L/R), ein Material, 687 KB, 9 Bewegungen. Ersetzt v001 (`grauer_hauptmann3d`, 9.972 Dreiecke, 7 Aktionen).
Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · laufen 0,9 s · stich2h 1,0 s · rundumschlag 1,5 s · ruf 2,0 s · grabessturm 2,0 s ·
treffer 0,5 s · tod 2,7 s. Alle gekeyt (12–22 bewegte Knochen). Prüfung (Blender-Bilder): graue Plattenrüstung mit Stachelschultern, Schild mit
goldenem Zeichen und türkisen Leuchtlinien, Glefe, zerfetzter Umhang; `grabessturm` hebt die Glefe, Eissplitter wirbeln und ein Kreis
liegt am Boden, `ruf` zeigt einen Kreis mit Stacheln (Effektknochen fx_ruf, fx_sturm).

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Rundumschlag, Ruf „Steht auf, Wacht!“ ab 60 %, Grabessturm ab 30 %):
- ruhe/gehen/laufen/treffer/tod ← gleichnamig · Grundangriff ← stich2h · Rundumschlag ← rundumschlag
- ruf (zwei Wiedergänger) ← ruf · grabessturm (Gruft, Deckung) ← grabessturm (neu gegenüber v001, deckt die dritte Phase ab)

Aufgefallen: Die Waffe ist eine **Glefe** (Stangenwaffe mit Klinge), das Spiel nennt den Angriff „Geisterklinge“ – Namen/Texte mit Integration abstimmen
(Beute/Beschreibung). Das Modell ist dunkelgrau mit türkisen Leuchtlinien; Silhouette in der Gruft prüfen. Effektknochen (fx_*): Sichtbarkeit je
Bewegung prüfen.

Zu tun: Trefferzeitpunkte messen (stich2h, rundumschlag, grabessturm); Maßstab gegen v001; Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`);
Prüfung in der Gruft; Dateien img/figuren-echt3d/grauer_hauptmann3d(.mobil).glb tauschen (Integration). Handy-Fassung nicht nötig.
