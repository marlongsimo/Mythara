# Sturmschwinge v002 – Adlerkrieger mit Speer (vorgemerkt, Nutzer 4.12.)

Modell des Nutzers: `quelle/Gegner_Sturmschwinge.glb` (Adler_Rig, 31 Knochen, 10 Bewegungen; Liesmich und Vorschau daneben).
Ersetzt v001 (gepanzerter Greif, 8 Knochen). Grün-gold wie bisher, Speer statt Krallen. Einbau ab 8.12. (Tokensparen bis 7.12.).

Zuordnung der Bewegungen (Spiel ← Modell):
- kreisen, fliegen ← Fly_Forward (Kreisbahn macht das Spiel) · ruhe/am_boden ← Idle · gehen ← Walk
- sturzflug ← Attack_Dive (2,4 s, Treffer ca. 1,23 s, ca. 1,9 m vor dem Ursprung; endet am Startpunkt)
- landen ← Land · abheben ← Takeoff (neu nutzbar nach den 4 s am Boden)
- angriff ← Attack_Stab (Speerstoß am Boden, Treffer ca. 0,43 s)
- treffer ← Hit · tod ← Death (Absturz)
- sturmböe ← fehlt, neu bauen (Flügelschlag nach vorn)

Zu tun: sturmböe bauen; Flughöhe der Flug-Clips (1,6 m) an die bisherige anpassen (v001: rig_flieger flughoehe=4 im Modellmaßstab);
Spielmaßstab so, dass er als Boss wirkt (Spannweite 4,2 m statt 5,5 m); Federn zusammenfassen, ca. 15.000 Dreiecke (Handy ca. 8.000),
Texturen 1024 WebP, Meshopt; Prüfung in einer Szene; Datei img/figuren-echt3d/sturmschwinge3d(.mobil).glb tauschen (Integration).
Hinweis an Integration: Grundangriff „Krallen“ → „Speerstoß“ (config.ts, Inhalt).
