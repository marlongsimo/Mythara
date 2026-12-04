# Oberster Rabenpriester v002 – Rabenmann mit Zwillingsklingen (vorgemerkt, Nutzer 4.12.)

Modell des Nutzers: `quelle/Gegner_Rabenpriester.glb` (Rabe_Rig, 32 Knochen mit Sword_L/Sword_R, 8 Bewegungen; Liesmich und Vorschau daneben).
Ersetzt v001 (`oberster_rabenpriester3d`, 17 Knochen, nur doppelhieb/gehen/ruhe/tod/treffer) und die Flugfassung
`oberster_rabenpriester_flug3d` (abheben, fliegen, fluegelschlag, flug_hieb, flug_tod, flug_treffer, sturzraben_rufen),
damit Boden- und Flugphase gleich aussehen. Einbau ab 8.12. (Tokensparen bis 7.12.).

Zuordnung der Bewegungen (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Rundumschlag, BECKEN, schweben):
- ruhe ← Idle · gehen ← Walk · laufen ← Run
- doppelhieb ← Attack_Doppelhieb (Treffer ca. 0,7 s)
- rundumschlag ← Attack_Kreuzhieb + Körperdrehung um 360° (neu einrichten, Treffer passend zur Ansage)
- erhebt sich / Ansage ← Kreischen (Flügel gespreizt, Schnabel offen)
- treffer ← Hit · tod ← Death (fällt auf den Rücken, Flügel ausgebreitet)
- trinken (Heilung am Splitterbecken) ← fehlt, neu bauen
- Flugphase ← fehlt, neu bauen auf demselben Rig: abheben, fliegen/schweben (Flügelschlag-Schleife), flug_hieb,
  flug_treffer, flug_tod, sturzraben_rufen (aus Kreischen in der Luft), landen

Zu tun: Bewegungen oben bauen; auf ca. 15.000 Dreiecke (Handy ca. 8.000); Texturen 2048 → 1024 WebP; Meshopt;
Robe gegen durchstoßende Beine beim Gehen nachgewichten; abstehenden Flügel in Ruhe prüfen (Thronsaal-Wände);
Fingerprüfung mit `fabrik/haende_umhaengen.mjs pruefen`; Spielmaßstab wie v001; Prüfung in der Szene rabe;
Dateien img/figuren-echt3d/oberster_rabenpriester3d(.mobil).glb und …_flug3d tauschen (Integration).
