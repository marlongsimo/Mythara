# Jagdaufträge der Wacht: Figuren und Texte (Etappe 1, 14.12.)

Rolle Quests, 02.12.2026. Auftrag der Leitstelle.
- **Daten:** `realtime/shared/quest_jagd.ts` (`JAGD_MEISTERINNEN`). Die Tafeln selbst stehen in Systemes `shared/jagd.ts` (`JAGD_TAFELN`).
- **Einbindung:** Systeme liefert die Schnittstelle und bindet die Texte ein. Bis dahin liest sie niemand.

**Lore:** Seit die Wacht zerfallen ist, schützt niemand mehr die Wege. Was von ihr übrig ist, hängt Jagdaufträge für Wanderer aus.

## Drei Jagdmeisterinnen (freigegeben, KANON 02.12.)

Jede Tafel hat ihre eigene Figur. So bleibt man nicht im Gespräch stecken, wenn die eine Figur gerade woanders ist. Und jeder Ort bekommt eine eigene Stimme.

| Tafel | Figur | Kennung | Modell (vorläufig) | Ton |
|---|---|---|---|---|
| Weidenhain (Einstieg), `jagdtafel_weidenhain` (Tafel 6460.5 / 6690.5, Runa 6458.5 / 6690.5) | **Runa Eschwald** | `jagdmeisterin_runa` | `npc.wanderin` | jung, eifrig, glaubt noch an die Wacht |
| Grauwacht (Mitte), `jagdtafel_grauwacht` (Tafel 6712.5 / 5754.5, Thora 6710.5 / 5754.5) | **Thora Brenner** | `jagdmeisterin_thora` | `npc.bergfrau` | alt, letzte Jägerin der Burgwacht |
| Glutbrunn (spät), `jagdtafel_glutbrunn` (Tafel 7154.5 / 6956.5, Kaja 7152.5 / 6956.5) | **Kaja Hornfeld** | `jagdmeisterin_kaja` | `npc.sennerin` | Fährtenleserin in der Wüste, knapp, trocken |

Die Vornamen und Nachnamen gibt es bisher nicht im Spiel, im KANON und in den Konzepten.

## Texte je Figur

| Feld | Inhalt |
|---|---|
| `gruss` | je 3 Begrüßungen |
| `erklaerung` | Bedienung: „Tipp die Tafel an, wähl einen von drei Aufträgen …“, einer auf einmal, Abgeben ist erlaubt |
| `wacht` | Lore-Zeile über die Wacht |
| `laeuft` | wenn ein Auftrag läuft |
| `abschluss` | beim Abgeben eines erfüllten Auftrags |
| `abbruch` | beim Abbrechen |
| `leer` | wenn die Tafel leer ist |
| `schonAuftrag` | Tafel angetippt, obwohl ein Auftrag läuft: „Du hast schon einen: {n} von {m} {gegner} …“ |
| `antworten` | Knöpfe: `neu` („Ich will einen neuen ({kosten})“), `weiter` („Weiter jagen“), `kostenlos` (nur nach 1 Stunde ohne genug Marken) |
| `bestaetigen` | Rückfrage vor dem Tausch gegen Marken (der alte Auftrag verfällt) |
| `getauscht` | nach dem Bezahlen, vor den drei Angeboten |
| `zuWenigMarken` | zu wenige Marken, die Stunde ist noch nicht um |
| `kostenlosAbgegeben` | nach einer Stunde kostenlos abgegeben; erwähnt die 1,5-fachen XP |

Platzhalter (Systeme, Nachricht `{t:"jagd", dialog, auftrag:{name, soll, ist}, kosten, genug, abbruchFrei}`): `{gegner}` = auftrag.name, `{n}` = ist, `{m}` = soll, `{kosten}` = kosten, `{lohn}` = Lohn in Worten.

Vorgabe des Nutzers (02.12.): Es gibt keinen XP-Bonus beim Abschluss, sondern 1,5-fache XP während der Jagd. Jede Jagdmeisterin erwähnt das in ihrer Erklärung in einem Satz.

## Für andere Rollen

- **Systeme:** Schnittstelle (Tafel, drei Aufträge, Abschluss, Abbruch); liest `JAGD_MEISTERINNEN` (je `tafel` = Kennung in `JAGD_TAFELN`). Die Figuren sind keine Quest-Geber; sie tragen nur diese Texte.
- **Welt/Integration:** Plätze der drei Tafeln und Figuren in Weidenhain, Grauwacht und Glutbrunn.
- **Figuren:** gern später eigene Modelle; bis dahin die genannten.

## Einführungsquest „Für die Wacht“ (`weidenhain_fuer_die_wacht`)

Freigegeben von der Leitstelle am 02.12.

| Was | Inhalt |
|---|---|
| Geberin | Runa Eschwald an der Jagdtafel in Weidenhain |
| Voraussetzung | „Die gesperrte Straße“ |
| Ablauf | an der Tafel einen Auftrag annehmen (`jagd_angenommen`), den Auftrag erfüllen (`jagd_fertig`), Abgabe bei Runa |
| Lohn | 10 Jagdmarken (`belohnung.jagdmarken`), 100 Splitter, 1 QP |
| Welt-Test | `realtime/test/fuer-die-wacht-welt.test.mjs` (Ports 8891/8892, `JAGD=an`, etwa 27 s) |

Der Welt-Test spielt drei Fälle:
- Lena nimmt an der Tafel einen Auftrag an.
- Mia startet mit einem fast erfüllten Auftrag und braucht nur noch einen Abschuss.
- Tom ohne Quest 1 ist die Gegenprobe.

Ohne Tafel in `JAGD_TAFELN` endet der Test sofort grün.
