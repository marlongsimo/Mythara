# Tjark Sölde v002 – Deserteur-Hauptmann in Stachelplatte (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Tjark.glb` – 3.286 Dreiecke, 36 Knochen mit Spielnamen (schwert, griff_l, umhang, flasche, horn,
wappenrock, fussziel.L/R, finger_a), ein Material, 749 KB, 11 Bewegungen. Ersetzt v001 (`tjark3d`, 10.500 Dreiecke).
Einbau ab 8.12. (Tokensparen bis 7.12.).

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · laufen 0,9 s · hieb2h 1,2 s · ansturm 0,7 s · rundumschlag 1,5 s · block 1,0 s ·
ruf 3,0 s · trinken 2,4 s · treffer 0,5 s · tod 2,7 s. Alle gekeyt (11–22 bewegte Knochen). Prüfung (Blender-Bilder): Silberplatte mit
Stacheln, rotes Federbüschel und roter Umhang, Zweihänder bleibt in der Hand, Horn und Flasche als eigene Knochen, `ruf` hebt das Horn.

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Ansturm in der Linie, Sammelruf mit Horn, unterbrechbar):
- ruhe/gehen/laufen/block/treffer/tod/trinken ← gleichnamig (die zehn bisherigen Aktionen von v001 sind alle abgedeckt)
- Grundangriff (Eidzweihänder) ← hieb2h · Ansturm (Linie, 6 Felder) ← ansturm (neu gegenüber v001; kurz, 0,7 s, Vorlauf des Spiels 3 s
  bleibt Standbild/ruhe – ggf. Ansage-Haltung ergänzen)
- Sammelruf (Horn, 8 s unterbrechbar) ← ruf (3,0 s; im Spiel länger als die Bewegung → Schleife oder Haltung am Ende)
- rundumschlag ← im Spiel nicht belegt; verfügbar

Aufgefallen: Zweihänder wirkt in der Seitenansicht dünn. Die Figur ist hell (Silber) vor dunklen Räumen – gut lesbar. Tjark ist ein
Mensch: Höhe/Maßstab gegen v001 prüfen (hoehe 128).

Zu tun: Trefferzeitpunkte messen (hieb2h, ansturm, rundumschlag); Ansage-Haltung für Ansturm und Sammelruf mit dem Spiel abstimmen;
Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`); Prüfung in Szene (Grenzposten/Boss-Kammer);
Dateien img/figuren-echt3d/tjark3d(.mobil).glb tauschen (Integration). Handy-Fassung nicht nötig.
