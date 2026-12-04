# Wrackkapitän v002 – Geisterkapitän mit Säbel (vorgemerkt, Nutzer 4.12.)

Modell des Nutzers: `quelle/Gegner_Wrackkapitaen.glb` (Wrack_Rig, 21 Knochen mit Sword an Hand_R, 7 Bewegungen, schwebt 0,15 m;
Liesmich und Vorschau daneben). Ersetzt v001 (`wrackkapitaen3d`). Einbau ab 8.12. (Tokensparen bis 7.12.).

Aussehen ergänzen (mit dem Nutzer abgesprochen):
- langer Geister-Kapitänsrock mit Schößen, Aufschlägen und Knöpfen (wie der kapitaensrock von v001), an das Rig gewichtet –
  ohne Rock wirkt er wie ein Matrose
- Leuchten verstärken, Gesicht weniger maskenhaft (Augenhöhlen tiefer, Glühen)
- Durchsichtigkeit in der dunklen Kajüte prüfen (Sortierfehler, Verschwimmen); Körper notfalls deckender

Zuordnung der Bewegungen (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Säbelwirbel, Ruf, Geisterflut):
- ruhe ← Idle · gehen/laufen ← Glide
- angriff (Geistersäbel) ← Attack_Slash (Treffer ca. 0,5 s); Attack_Lunge als zweite Fassung (0,8 m Vorschub im Spiel prüfen)
- ruf („Alle Mann an Deck!“) ← Taunt
- treffer ← Hit · tod ← Death (verweht, Root skaliert auf 0)
- saebelwirbel (Rundumschlag) ← fehlt, neu bauen (Drehung im Schweben)
- geisterflut (unter 30 %) ← fehlt, neu bauen (Arme hoch, Wasser beschwören)

Zu tun: Rock und Bewegungen bauen; Texturen 1024 WebP; Meshopt; Handy-Fassung ca. 6.000 Dreiecke; Fingerprüfung;
Spielmaßstab wie v001; Prüfung in der Kajüte; Dateien img/figuren-echt3d/wrackkapitaen3d(.mobil).glb tauschen (Integration).
