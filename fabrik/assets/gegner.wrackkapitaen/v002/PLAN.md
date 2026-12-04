# Wrackkapitän v002 – Geisterkapitän mit Krummsäbel (vorgemerkt, Nutzer 4.12.)

Modell des Nutzers: `quelle/Gegner_Geisterkapitaen.glb` (zweite Fassung; Wrack_Rig, 21 Knochen, Sword an Hand_R, 7 Bewegungen,
schwebt 0,1 m, ca. 13.100 Dreiecke, 8 MB mit 2048er Texturen; Liesmich, Vorschau, Bewegungsblatt daneben).
Die erste Fassung (Matrose ohne Rock) liegt in `quelle_erste_fassung/` und wird nicht verwendet.
Ersetzt v001 (`wrackkapitaen3d`). Einbau ab 8.12. (Tokensparen bis 7.12.).

Aussehen ist jetzt in Ordnung: Gehrock mit Goldborten, Epauletten, zerfetzte Schöße (Alpha), Dreispitz mit Totenkopf, Rauschebart,
Nebel am Boden. Nur prüfen: Durchsichtigkeit/Sortierfehler in der dunklen Kajüte (viele Alpha-Blend-Materialien), Nebel im Spiel.

Zuordnung der Bewegungen (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Säbelwirbel, Ruf, Geisterflut):
- ruhe ← Idle · gehen/laufen ← Glide
- angriff (Geistersäbel) ← Attack_Slash (Treffer ca. 0,5 s); Attack_Lunge als zweite Fassung (0,8 m Vorschub im Spiel prüfen)
- ruf („Alle Mann an Deck!“) ← Taunt
- treffer ← Hit · tod ← Death (verweht, Root skaliert auf 0)
- saebelwirbel (Rundumschlag) ← fehlt, neu bauen (Drehung im Schweben)
- geisterflut (unter 30 %) ← fehlt, neu bauen (Arme hoch, Wasser beschwören)

Zu tun: zwei Bewegungen bauen; Texturen 2048 → 1024 WebP (8 MB → 2–3 MB); Meshopt; Handy-Fassung ca. 7.000 Dreiecke
(Mantelschöße/Fransen zusammenfassen); Fingerprüfung; Spielmaßstab wie v001; Prüfung in der Kajüte;
Dateien img/figuren-echt3d/wrackkapitaen3d(.mobil).glb tauschen (Integration).
