# Frostwitwe v002 – Eishexe in Plattenrobe (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Frostwitwe.glb` – 3.313 Dreiecke, 40 Knochen mit Spielnamen (boden, wurzel, fussziel.L/R,
stab, stern, zopf_a/b, aermel.L/R, finger_a, rock_h/v, scherbe_a–c), ein Material, 653 KB, 6 Bewegungen.
Ersetzt v001 (`frostwitwe3d`, Aktionen gehen/nova/ruhe/tod/treffer/zauber – dieselben Namen, direkter Tausch).
Die Blender-Probe (Sternenmagierin mit Goldmanschetten) liegt nur zum Vergleich in `quelle_blender_probe/`. Einbau ab 8.12.

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,7 s · nova 1,7 s · zauber 1,4 s · treffer 0,5 s · tod 2,4 s.
Alle gekeyt (22–29 bewegte Knochen). Prüfung (Blender-Bilder): `nova` Stab hoch, `zauber` Stab auf das Ziel, `tod` sackt zusammen
und fällt zur Seite; Platten und Kristalle bleiben beisammen.

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Eisfeld, Frostnova, Eissplitter-Wächter bei 60 %):
- ruhe/gehen ← ruhe/gehen · zauber (Eisfeld, Grundangriff Eislanze) ← zauber · nova (Frostnova) ← nova · treffer/tod ← treffer/tod
- ruf (zwei Eissplitter-Wächter) ← fehlt, neu bauen (Hand/Stab zum Boden, Splitter wachsen; `scherbe_a–c` bieten sich an)

Aussehen: Wünsche aus der Besprechung erfüllt (Hände sichtbar, kalte Farben mit dünnen Goldkanten, vereister Saum, Kristallkragen, Stab mit
Eiskristall). Offen/zu prüfen: kein Schleier vor dem Gesicht (Frostschleier-Rüstung greift das Motiv auf); Brustplatte wirkt klobig;
Rückseite sehr dunkel – in der Eishöhle Silhouette prüfen, ggf. Kanten stärker leuchten lassen.

Zu tun: `ruf` bauen; Trefferzeitpunkte messen (zauber, nova: Lanzenwurf/Wirkung); Höhe/Maßstab gegen v001 (MONSTER.frostwitwe.hoehe 150);
Handy-Fassung nicht nötig; Prüfung in der Eishöhle; Dateien img/figuren-echt3d/frostwitwe3d(.mobil).glb tauschen (Integration).
