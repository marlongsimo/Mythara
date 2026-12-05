# Grumhold v002 – Uralter Bergtroll aus Steinblöcken (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Grumhold.glb` – nur 3.003 Dreiecke, 42 Knochen mit Spielnamen (wurzel, boden, fussziel.L/R,
kette_a/b.L, keule, finger_a/b, schurz_*), ein Material, WebP-Texturen, 647 KB, 7 Bewegungen.
Ersetzt v001 (gepanzerter Troll, 9 Knochen). Der glatte Bergtroll aus Blender liegt nur zum Vergleich in `quelle_bergtroll_probe/`.
Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,5 s · angriff 1,3 s · stampfen 1,4 s · werfen 1,4 s · treffer 0,5 s · tod 2,4 s.
Alle sauber gekeyt, 22–29 bewegte Knochen je Bewegung. Prüfung (Blender-Bilder): Steinplatten bleiben in allen Posen beisammen;
`tod` fällt in einem Haufen aus Felsen zusammen (passt zum Steintroll); `werfen` und `stampfen` lesen sich klar.

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` / phase-11.md (Stampf-Ring, Felsbrocken, Wächter bei 50 %):
- ruhe ← ruhe · gehen/laufen ← gehen (laufen ggf. beschleunigt)
- angriff ← angriff (Trefferzeitpunkt messen) · stampfen ← stampfen · werfen ← werfen
- treffer ← treffer · tod ← tod (fällt als Steinhaufen: Boden und Höhe in der Trollhalle prüfen)
- ruf (zwei Felsbrocken-Wächter bei halbem Leben) ← fehlt, neu bauen (Brüllen/Fäuste auf den Boden), nutzt kopf/kiefer

Aussehen: bereits im Stil der Spielwelt (kantig, wenige Farben, Kristalle). Wunsch des Nutzers: orange Splitterkristalle als zweite
Hauptfarbe (Emissive prüfen, Kristalle an Kopf, Rücken, Faust), Kontrast gegen die graue Haut; Kette/Keule als Erkennungsmerkmal.

Zu tun: `ruf` bauen; Trefferzeitpunkte messen; Maßstab/Höhe gegen v001 (MONSTER.grumhold.hoehe); Handy-Fassung nicht nötig
(3.000 Dreiecke); Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`); Prüfung in Szene grumhold;
Dateien img/figuren-echt3d/grumhold3d(.mobil).glb tauschen (Integration).

## Stand 5.12. (Figuren)
- `ruf` gebaut (`fabrik/boss_grumhold_ruf.py`): 2,33 s, Brüllen mit Kopf zurück und Armen hoch (Bild 11–29), dann Vorbeugen mit Fäusten nach unten (Aufschlag bei ≈1,45 s). Datei mit allen 8 Bewegungen: `Gegner_Grumhold_mit_ruf.glb` (3.003 Dreiecke, 42 Knochen, 705 KB). Vorhandene sieben unverändert.
- Höhe des Modells 3,66 m (für MONSTER.grumhold.hoehe von Integration abzugleichen). Trefferzeitpunkte angriff/stampfen/werfen noch nicht gemessen.
- Einbau: als img/figuren-echt3d/grumhold3d.glb tauschen (Integration).
