# Lichtergrotte: Liam der Weise und die Einführung (Etappe 2, 30.12.)

Rolle Quests, 07.12.2026. Grundlage: `doku/konzepte/splitterbinden-minispiel.md`, `doku/konzepte/etappe2-werte.md`.

- **Daten:** `realtime/shared/quest_lichtergrotte.ts` (`LICHTERHUETER`).
- **Figur:** Liam der Weise, Kennung `lichterhueter_liam`, Modell vorläufig `npc.wanderer`, vor der Grotte am Rand des Rabenmoors. Den Platz legt Welt fest.
- **Ton:** alt, freundlich, leise; nennt jeden „Kind“. Hütet die Grotte seit dem Himmelsriss.
- **Lore:** Seelenlichter sind Seelen, die nach dem Zerbrechen des Seelensterns ihren Weg verloren haben. Wer sie bindet, trägt sie ein Stück weiter zur Ruhe (Lore-Kern).

| Feld | Wofür |
|---|---|
| `gruss` | Ansprechen |
| `erklaerung` | „Wie funktioniert die Grotte?“: sammeln, binden, bringen, Irrwische, Ende |
| `lore` | „Was ist das hier?“ |
| `eintritt`, `zuArm` | Rückfrage zum Eintritt (`{eintritt}`), zu wenig Splitter |
| `erfolg`, `verloren` | nach dem Durchgang (`{marken}`, `{laternen}`) |
| `laden`, `kiste`, `kisteLeer` | Laden (Lichtmarken), Lichtkiste |
| `tschuess` | Abschied |

**Für andere Rollen:**
- Systeme bindet die Texte an Grotte, Laden und Kiste.
- Welt legt Liams Platz fest.
- Integration trägt den Laden ein.
- Einführungsquest und „Der Brief des Ratsherrn“ (Schuhe der Leichtigkeit) folgen, sobald Ereignis und Gegenstand feststehen.

## Stand 07.12.: Etappe 2 vorerst angehalten (Nutzer)

- **Liams Texte:** fertig (`quest_lichtergrotte.ts`).
- **Einführung „Was die Lichter wissen“** (`rabenmoor_was_die_lichter_wissen`): als Text vorbereitet in `doku/quests/entwuerfe/was_die_lichter_wissen.ts.txt`.
  - Noch nicht im Code, weil die Ereignisse `grotte_betreten`/`grotte_erfolg` von Systeme fehlen. Kommen voraussichtlich um den 16.12.
  - Einschalten über den Schalter `ETAPPE2_AN` (Server: `LICHTERGROTTE=an/aus`).
- **„Der Brief des Ratsherrn“:** Der Lohn `schuhe_leichtigkeit` wartet auf den Gegenstand von Integration und das Feld für die Sprint-Wirkung (#243).
