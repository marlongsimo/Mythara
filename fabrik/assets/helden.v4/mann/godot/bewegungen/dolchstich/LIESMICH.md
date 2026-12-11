# Dolchstich (Meshy Text-zu-Bewegung, schnelle Stufe) auf dem v4-Skelett

Stand 11.12.2026, Figuren. **Nur Vorschau, nicht im Spiel, kein PR.** Nutzungsrechte (Meshy-Plan, Mixamo/Adobe-Vorlagen) sind nicht geprüft.

- `dolchstich.glb`: v4-Skelett mit **einer** Aktion, 2,47 s, 30 Bilder/s. Nur Skelett und Bewegung, keine Waffe, kein Schild.
- `vorschau.gif`: gerüsteter Held mit Dolch in der rechten Faust und Schild am linken Unterarm (Schildspitze nach oben, wie vom Nutzer gewählt).
- Die rechte Faust um den Dolchgriff ist in der Aktion enthalten. Die linke Hand folgt dem Meshy-Clip (offen).

## Waffensitz (Skript `fabrik/v4_bewegung_umlegen.py`, Umgebungsvariablen)
- Dolch (`Weapon_Dagger_Basis.glb`): Griff 13 cm (z −0,09 bis 0,04), Handfläche in der Griffmitte: `VERS=-0.02`.
- Schild (`Weapon_Shield_Basis.glb`): starr am Knochen `LeftLowerArm`, Mitte am Handgelenk 8,5 cm auf der Außenseite, Buckel nach außen, `SCHILD_ROT=270` (lange Seite quer zum Unterarm, Spitze nach oben; 90 = Spitze nach unten).

## Herkunft
Meshy Text-zu-Bewegung, Modus `swift` (3 Credits), 2,5 s, danach Animation auf den Meshy-Rig des v4-Körpers (3 Credits), Übertragung per Skript. Ein erster Versuch in Stufe `prime` war schlechter (Arm ging nach oben, Sprung). Text: *A rogue holds a short dagger in his right hand and performs one fast stab: from a low guard stance he steps forward with the right foot and thrusts the dagger straight ahead at chest height with the right arm fully extended, staying on the ground, then pulls the arm back to the guard stance.*

## Was die Bewegung macht
Tiefe Guard, Ausfallschritt mit gestrecktem Arm, Rückkehr. Der Dolch zeigt im Ausfallschritt teils schräg nach oben (eher Kopf- als Brusthöhe). Der Stoß macht nur etwa die Hälfte der Zeit aus.

## Offen
Finger sind für die Ruhepose berechnet und nicht nachgeführt. Linke Hand hält das Schild nicht. Keine Überblendung zu Idle.
