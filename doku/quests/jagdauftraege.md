# Jagdaufträge der Wacht: Figuren und Texte (Etappe 1, 14.12.)

Rolle Quests, 02.12.2026. Auftrag der Leitstelle.
- **Daten:** `realtime/shared/quest_jagd.ts` (`JAGD_TAFELN`)
- **Einbindung:** Systeme liefert die Schnittstelle und bindet die Texte ein. Bis dahin liest sie niemand.

**Lore:** Seit die Wacht zerfallen ist, schützt niemand mehr die Wege. Was von ihr übrig ist, hängt Jagdaufträge für Wanderer aus.

## Vorschlag: drei Jagdmeisterinnen statt einer wandernden

Jede Tafel hat ihre eigene Figur. So bleibt man nicht im Gespräch stecken, wenn die eine Figur gerade woanders ist. Und jeder Ort bekommt eine eigene Stimme.

| Tafel | Figur | Kennung | Modell (vorläufig) | Ton |
|---|---|---|---|---|
| Waldmark | **Runa Eschwald** | `jagdmeisterin_runa` | `npc.wanderin` | jung, eifrig, glaubt noch an die Wacht |
| Graufurt | **Kaja Hornfeld** | `jagdmeisterin_kaja` | `npc.sennerin` | Fährtenleserin, knapp, trocken |
| Grauwacht | **Thora Brenner** | `jagdmeisterin_thora` | `npc.bergfrau` | alt, letzte Jägerin der Burgwacht |

Die Vornamen und Nachnamen gibt es bisher nicht im Spiel, im KANON und in den Konzepten.

## Texte je Figur

| Feld | Inhalt |
|---|---|
| `gruss` | 3 Begrüßungen (bei Thora 3, bei Kaja 3) |
| `erklaerung` | Bedienung: „Tipp die Tafel an, wähl einen von drei Aufträgen …“, einer auf einmal, Abgeben ist erlaubt |
| `wacht` | Lore-Zeile über die Wacht |
| `laeuft` | wenn ein Auftrag läuft |
| `abschluss` | beim Abgeben eines erfüllten Auftrags |
| `abbruch` | beim Abbrechen |
| `leer` | wenn die Tafel leer ist |

Platzhalter, die die Schnittstelle einsetzt: `{auftrag}` (Name des Auftrags), `{lohn}` (Lohn in Worten).

## Für andere Rollen

- **Systeme:** Schnittstelle (Tafel, drei Aufträge, Abschluss, Abbruch); liest `JAGD_TAFELN`. Die Figuren sind keine Quest-Geber; sie tragen nur diese Texte.
- **Welt/Integration:** Plätze der drei Tafeln und Figuren in Waldmark, Graufurt und Grauwacht.
- **Figuren:** gern später eigene Modelle; bis dahin die genannten.
