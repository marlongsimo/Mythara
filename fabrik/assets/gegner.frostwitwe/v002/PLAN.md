# Frostwitwe v002 – Eismagierin mit Sternenstab (vorgemerkt, Nutzer 4.12.)

Modell des Nutzers: `quelle/Gegner_Frostwitwe.glb` (Frost_Rig, 23 Knochen mit Staff, Spell, Lance; 6 Bewegungen;
Liesmich und Vorschau daneben). Ersetzt v001 (`frostwitwe3d`). Einbau ab 8.12. (Tokensparen bis 7.12.).

Aussehen überarbeiten (mit dem Nutzer abgesprochen):
- Hände sichtbar machen, Goldmanschetten schmal (wirken jetzt wie gelbe Fäustlinge)
- Farben kälter: Eisblau, Weiß, Silber statt Gold; nur wenige Sterne behalten (Beute Sternenszepter passt dazu)
- Witwenschleier (Eis oder dunkler Tüll), ggf. Eiskrone
- Robensaum vereist (Eiszapfen, auslaufender Reif), Silhouette weniger kegelförmig; Gesicht ausdrucksvoller
- Frostnebel am Boden als Effekt (Integration/Oberfläche, falls nicht im Modell)

Zuordnung der Bewegungen (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Eisfeld, Frostnova, Eissplitter-Wächter):
- ruhe ← Idle · gehen ← Walk
- angriff (Eislanze) ← Cast_Eislanze (Wurf ca. 0,9 s, Lanze dort ausblenden, Geschoss vom Spiel)
- nova ← Attack_Frostnova (Wirkung ca. 0,77 s)
- treffer ← Hit · tod ← Death
- zauber (Eisfeld am Ziel) ← fehlt, neu bauen (Stab auf den Spieler richten)
- ruf (Eissplitter-Wächter ab 60 %) ← fehlt, neu bauen (Hand über den Boden, Splitter wachsen)

Zu tun: Aussehen und Bewegungen; Texturen 1024 WebP; Meshopt; Handy-Fassung ca. 6.000 Dreiecke; Fingerprüfung;
Spielmaßstab wie v001; Prüfung in der Eishöhle; Dateien img/figuren-echt3d/frostwitwe3d(.mobil).glb tauschen (Integration).
