# Oberster Rabenpriester v002 – Rabenkönig mit Zwillingsklingen (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, im Spielformat): `quelle/Gegner_Rabenkoenig.glb` – 49 Knochen mit Spielnamen (klinge.L/R, hand.L/R, fussziel.L/R,
schwinge_*, fluegel_*, umhang_*, krone, schnabel, banner_*), ca. 21.900 Dreiecke, 2,8 MB, WebP-Texturen, 9 Bewegungen.
Ersetzt v001 (`oberster_rabenpriester3d`, 17 Knochen) und die Flugfigur `oberster_rabenpriester_flug3d`.
Die glatte Blender-Probe (Rabe_Rig) liegt nur zum Vergleich in `quelle_blender_probe/` und wird nicht verwendet.
Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · angriff 1,2 s · rundumschlag 1,7 s · schrei 1,7 s ·
fluegelsturm 1,4 s · sturzflug 2,0 s · treffer 0,5 s · tod 2,4 s. Alle sauber gekeyt (keine Fehler in den Kanälen).

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Rundumschlag 3×, BECKEN, schweben):
- ruhe ← ruhe · gehen/laufen ← gehen (laufen ggf. beschleunigt)
- doppelhieb ← angriff (Trefferzeitpunkt noch messen) · rundumschlag ← rundumschlag
- „erhebt sich über das Becken“ / Ansage ← schrei
- treffer ← treffer · tod ← tod
- Flugphase (ersetzt …_flug3d): fluegelschlag ← fluegelsturm · flug_hieb ← sturzflug (Füße s. u.) · sturzraben_rufen ← schrei (in der Luft)
  · abheben, fliegen (Schleife), landen, flug_treffer, flug_tod ← fehlen, neu bauen
- trinken (Heilung am Splitterbecken) ← fehlt, neu bauen

Befund der Prüfung: In `sturzflug` steigt die Wurzel um 1 m und läuft 1,75 m nach vorn, die Fußziele bleiben aber unten
(z 0,16–0,36) – die Krallenfüße bleiben am Boden zurück. Beim Einbau die Fußziele mitführen oder hochziehen.
Sehr dunkles Modell (Violett/Schwarz/Gold): im Thronsaal Silhouette prüfen, ggf. Augen und Krone stärker leuchten lassen.

Zu tun: fehlende Bewegungen bauen, Füße im Flug, Maßstab/Höhe gegen v001 (MONSTER.oberster_rabenpriester.hoehe 160),
Handy-Fassung ca. 10.000 Dreiecke, Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`), Prüfung in Szene rabe,
Dateien img/figuren-echt3d/oberster_rabenpriester3d(.mobil).glb und …_flug3d tauschen (Integration).
