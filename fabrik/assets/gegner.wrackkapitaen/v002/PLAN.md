# Wrackkapitän v002 – Geisterkapitän in Splitterrüstung (vorgemerkt, Nutzer 4.12.)

Quelle (Nutzer, Spielformat): `quelle/Gegner_Wrackkapitaen.glb` – 3.110 Dreiecke, 36 Knochen mit Spielnamen (saebel, laterne, hut, kiefer,
rock.L/R/rock_h, fussziel.L/R), ein Material, 672 KB, 9 Bewegungen. Ersetzt v001 (`wrackkapitaen3d`, 17.758 Dreiecke).
Frühere Fassungen (Matrose, Geisterkapitän mit Alpha-Mantel, 13.100 Dreiecke, 8 MB) liegen in `quelle_erste_fassung/` und
`quelle_geisterkapitaen_probe/` nur zum Vergleich. Einbau ab 8.12.

Bewegungen im Modell (Dauer): ruhe 2,7 s · gehen 1,4 s · laufen 0,9 s · angriff 1,3 s · block 1,0 s · rundumschlag 1,5 s · ruf 1,7 s ·
treffer 0,5 s · tod 2,7 s. Alle gekeyt (15–25 bewegte Knochen). Prüfung (Blender-Bilder): Dreispitz mit roter Feder, goldene
Schulterplatten, rote Schärpe, Laterne am Gürtel, türkise Geisterscherben am Mantelsaum; Säbel bleibt in der Hand.

Zuordnung (Spiel ← Modell), Mechanik siehe `realtime/shared/bosse.ts` (Säbelwirbel rundum, Ruf zweier Strandräuber, Geisterflut):
- ruhe/gehen/laufen ← ruhe/gehen/laufen · angriff (Geistersäbel) ← angriff · treffer/tod ← treffer/tod
- Säbelwirbel (Rundumschlag, alle 3–4 s) ← rundumschlag
- ruf („Alle Mann an Deck!“) ← ruf · block ← block (im Spiel bisher ohne Verwendung; für Ankündigung o. Ä. nutzbar)
- geisterflut (unter 30 %, Wasser flutet die Kajüte) ← fehlt, neu bauen (Arme hoch, Wasser beschwören; Laterne hebt sich)

Aufgefallen: Das Modell ist vollständig undurchsichtig (kein Alpha-Mischen) – dadurch kein Sortierproblem in der dunklen Kajüte, aber auch
weniger „durchsichtig“ als der Text im Spiel („jemand, durch den man hindurchsieht“); ggf. Kajütentext anpassen oder Leuchten/Nebel als Effekt.
Wirkt dunkel (Schwarz/Blaugrau mit Gold): Silhouette in der Kajüte prüfen.

Zu tun: `geisterflut` bauen; Trefferzeitpunkte messen (angriff, rundumschlag); Höhe/Maßstab gegen v001 (MONSTER.wrackkapitaen.hoehe 130);
Handy-Fassung nicht nötig; Fingerprüfung (`fabrik/haende_umhaengen.mjs pruefen`); Prüfung in der Kajüte;
Dateien img/figuren-echt3d/wrackkapitaen3d(.mobil).glb tauschen (Integration).
