/*
 * Riftmere – kleine Stadt-Quests der Hauptstadt Steinhag (#167, doku/konzepte/hauptstaedte.md), Daten für den Quest-Baukasten (shared/questbau.ts).
 * Entscheidung des Nutzers (27.11.): 3–5 kleine Stadt-Quests, quer zu bekannten Orten. Stellen aus der gebauten Stadt (Welt 726587099, welt/regionen/fl_216_183):
 * Bergmarkt (6982 | 5897), Fischerhäuser am Seeufer (6954–6969 | 5862–5865), Burgplatz (7053 | 5865), Ringmauer mit Ecktürmen (6936–7074 × 5861–5951),
 * Eingang zum Stollen der Bergmannszunft (7066 | 5945), Taverne mit Herd (7010 | 5879).
 *  – „Die Burgwache“: Hauptfrau der Vogtsburg – nachts die vier Posten der Ringmauer abgehen, einen schlafenden Wächter wecken, dazu der Dieb vom Bergmarkt
 *    (Jakob Kiesel vermisst einen Beutel Sterneisen, drei Spuren, ein Junge am Steg). QUER: Bericht an Wigand Fels in Grauwacht, der Fenn bei Merit Stahl unterbringt.
 *    Seit der Questprüfung (09.12.) mit „Der Dieb vom Bergmarkt“ (steinhag_dieb_vom_bergmarkt) zusammengelegt.
 *  – „Eintopf für die Kumpel“: Wirt Ruprecht Talg schickt heißen Eintopf zur Zunftwache am Stollen und zu Steiger Wendel am Erzberg (Kochen).
 * Alle nach H1 („Über den Pass“, die Stadt ist offen). Entwurf (shared/quest_entwuerfe.ts), bis die Stadt gebaut ist (#167: Welt, Figuren, Systeme).
 * Keine neuen Gegenstände: Sterneisen-Erz, Bauerneintopf (Rezept am Herd) gibt es schon.
 */
import type { QuestDef, Bed, QuestFigur, Voraussetzung } from "./questbau";
import { H_QUESTS } from "./hochlande";
import { WIGAND, WENDEL } from "./quest_h_orte";

type Feld = [number, number];
const NEU: Bed = { phase: ["neu"] }, FERTIG: Bed = { phase: ["fertig"] }, LAEUFT: Bed = { phase: ["laeuft"] };
const NACH_H1: Voraussetzung = { text: "„Über den Pass“ abgeschlossen", wenn: { quest: { id: H_QUESTS.h1, phase: ["fertig"] } } };

/* ───── Stellen (Plan der Welt, a29fc0ee) ───── */
const SPUREN: Feld[] = [[6984, 5898.5], [6975.5, 5880.5], [6962.5, 5867.5]];   /* hinter dem Bergmarkt · Gasse zum See · bei den Fischerhäusern */
const FENN_XY: Feld = [6949.5, 5866.5];                                      /* am Fischerhaus am Seeufer */
const POSTEN: Feld[] = [[6938.5, 5863.5], [7071.5, 5931.5], [7071.5, 5948.5], [6938.5, 5948.5]]; /* Ecktürme der Ringmauer: Nordwest (am See), Ost, Südost, Südwest */
const SCHLAEFER_XY: Feld = [7069.5, 5946.5];
const BURGPLATZ: Feld = [7053, 5868];
const ZUNFT_ABSTIEG: Feld = [7065.5, 5944.5];

/* ───── Figuren (Bewohner aus shared/laeden.ts behalten Namen, Modell und Platz) ───── */
const JAKOB: QuestFigur = { id: "jakob", name: "Jakob Kiesel", modell: "npc.haendler_sued", x: 6982, y: 5897.4, blick: [0, -1] };        /* steinhag_allerlei */
const FENN: QuestFigur = { id: "fenn", name: "Fenn", modell: "npc.junge", x: FENN_XY[0], y: FENN_XY[1], blick: [1, 0] };
const RAGNHILD: QuestFigur = { id: "ragnhild", name: "Hauptfrau Ragnhild", modell: "stadtwache3d", x: BURGPLATZ[0], y: BURGPLATZ[1] - 1.5, blick: [0, 1] };
const SCHLAEFER: QuestFigur = { id: "wachmann_kuno", name: "Wachmann Kuno", modell: "stadtwache3d", x: SCHLAEFER_XY[0], y: SCHLAEFER_XY[1], blick: [-1, 0] };
const RUPRECHT: QuestFigur = { id: "ruprecht", name: "Ruprecht Talg", modell: "npc.alter_bauer", x: 7010, y: 5879.8, blick: [0, 1] };     /* steinhag_taverne */
const ZUNFTWACHE: QuestFigur = { id: "zunftwache", name: "Zunftwächter Bodo", modell: "stadtwache3d", x: ZUNFT_ABSTIEG[0] - 2, y: ZUNFT_ABSTIEG[1], blick: [1, 0] };

/* ══════════════ „Die Burgwache“ (mit „Der Dieb vom Bergmarkt“) ══════════════
 * Seit der Questprüfung (Nutzer 09.12., doku/quests/questpruefung.html) eine Quest: Hauptfrau Ragnhild schickt dich nachts auf die Ringmauer.
 * Kuno, der schlafende Wachmann, hat „mit geschlossenen Augen“ einen kleinen Dieb vom Bergmarkt zum See laufen hören – Jakob Kiesel vermisst
 * einen Beutel Sterneisen. Drei Spuren, Fenn am Steg, Jakob bekommt sein Eisen zurück. Den Wachbericht bringst du Wigand Fels in Grauwacht;
 * Wigand legt bei seiner Hauptfrau Merit Stahl ein Wort für Fenn ein (der frühere Weg nach Graufurt entfällt).
 * Die alten Schritte der Burgwache stehen vorn in unveränderter Reihenfolge (Umrechnung nach Position, shared/quest_umbau.ts),
 * die des Diebs sind angehängt (spur_1–3, fenn, dazu jakob für die frühere Abgabe); der alte Schritt „merit“ entfällt. */
export const STEINHAG_BURGWACHE = "steinhag_die_burgwache";
const PO = ["posten_1", "posten_2", "posten_3", "posten_4"];
const POSTEN_TEXT = [
  "Der Nordwestturm am See. Der Wind kommt vom Pass, kalt und still. Ein Fischer rudert spät heim.",
  "Der Ostturm beim Erzberg-Tor. In der Ferne glimmen die Laternen am Bergwerk.",
  "Die Südostecke. Hier sollte Kuno stehen.",
  "Die Südwestecke. Von hier sieht man die Laternen am Furt-Tor. Alles ruhig.",
];
const SP = ["spur_1", "spur_2", "spur_3"];
const SPUR_TEXT = [
  "Hinter dem Stand liegt eine Kiste umgekippt. Im Staub: kleine Schuhabdrücke, barfuß fast. Sie führen zur Gasse hinunter zum See.",
  "In der Gasse hängt ein Fetzen Stoff an einem Nagel. Grob gewebt, voller Fischschuppen.",
  "Am Steg: nasse Fußspuren, die zu den Fischerhäusern führen. Und ein Sterneisen-Brocken, der jemandem aus der Tasche gefallen ist.",
];
export const QUEST_STEINHAG_BURGWACHE: QuestDef = {
  id: STEINHAG_BURGWACHE, titel: "Die Burgwache", ort: "Steinhag · Ringmauer · Bergmarkt · Seeufer · Grauwacht", start: "Sprich mit Hauptfrau Ragnhild auf dem Burgplatz in Steinhag.",
  logNeu: "Auf dem Burgplatz von Steinhag sucht eine Hauptfrau Leute für die Nachtwache.",
  logAngeboten: "Hauptfrau Ragnhild braucht jemanden, der die Ringmauer abgeht.",
  logAbgabe: "Wigand Fels hat den Bericht. Geh zurück zu Hauptfrau Ragnhild auf dem Burgplatz.",
  logFertig: "Die Mauer von Steinhag ist bewacht, Jakob hat sein Sterneisen zurück, und Fenn geht im Frühjahr nach Graufurt – als Lehrling, nicht als Dieb.",
  geber: "ragnhild",
  figuren: [RAGNHILD, SCHLAEFER, JAKOB, FENN, WIGAND],
  voraussetzungen: [NACH_H1],
  schritte: [
    ...PO.map((id, i) => ({ id, text: "Die vier Posten der Ringmauer abgehen", ereignis: { art: "objekt" as const, id: "bw_" + id }, gruppe: "posten", wo: POSTEN[i],
      log: "Geh die Ringmauer ab und sieh an den vier Ecktürmen nach dem Rechten – Nordwest am See, Ost, Südost, Südwest ({n:posten})." })),
    { id: "kuno", text: "Den schlafenden Wachmann wecken", ereignis: { art: "antwort" }, nach: ["posten_3"], bei: "wachmann_kuno",
      log: "An der Südostecke fehlt der Wachmann. Er kann nicht weit sein." },
    { id: "wigand", text: "Wigand Fels in Grauwacht den Wachbericht bringen", ereignis: { art: "antwort" }, nach: [...PO, "kuno", "jakob"], bei: "wigand",
      log: "Ragnhild schickt den Wachbericht nach Grauwacht – zu Wigand Fels, über die Furt. Und vielleicht hat Wigand ein Wort für Fenn übrig." },
    /* angehängt: „Der Dieb vom Bergmarkt“ */
    ...SP.map((id, i) => ({ id, text: "Den Spuren des Diebs folgen", ereignis: { art: "objekt" as const, id: "sd_" + id }, gruppe: "spuren", wo: SPUREN[i], nach: [i ? SP[i - 1] : "kuno"],
      log: "Kuno hat einen kleinen Dieb vom Bergmarkt zum See laufen hören. Jakob Kiesel fehlt ein Beutel Sterneisen. Folg den Spuren hinter seinem Stand ({n:spuren})." })),
    { id: "fenn", text: "Den Dieb stellen", ereignis: { art: "antwort" }, nach: ["spur_3"], bei: "fenn",
      log: "Die Spuren führen zu den Fischerhäusern am Seeufer. Dort hockt ein Junge am Steg." },
    { id: "jakob", text: "Jakob Kiesel das Sterneisen zurückbringen", ereignis: { art: "antwort" }, nach: ["fenn"], bei: "jakob",
      log: "Fenn hat dir den Beutel gegeben. Bring Jakob Kiesel am Bergmarkt sein Sterneisen zurück." },
  ],
  objekte: [
    ...PO.map((id, i) => ({ id: "bw_" + id, name: "Wachposten", x: POSTEN[i][0], y: POSTEN[i][1], modell: "stelle", tat: "benutzen" as const, tatText: "Nach dem Rechten sehen", weit: 3,
      text: POSTEN_TEXT[i] + " ({n:posten})", schon: "Dieser Posten ist abgegangen.",
      sonst: [{ wenn: NEU, text: "Ein Wachposten auf der Mauer." }, { wenn: FERTIG, text: "Ein Wachposten auf der Mauer. Kuno ist wach. Meistens." }] })),
    ...SP.map((id, i) => ({ id: "sd_" + id, name: ["Umgekippte Kiste", "Stofffetzen", "Nasse Spuren"][i], x: SPUREN[i][0], y: SPUREN[i][1], modell: "stelle", tat: "untersuchen" as const,
      tatText: "Genauer ansehen", weit: 2.5, text: SPUR_TEXT[i] + " ({n:spuren})", schon: "Hier warst du schon.",
      sonst: [{ wenn: NEU, text: "Nichts Besonderes." }, { wenn: FERTIG, text: "Nichts Besonderes mehr." }, { wenn: { offen: [i ? SP[i - 1] : "kuno"] }, text: "Hier ist nichts – noch nicht." }] })),
  ],
  /* Ragnhild: Hauptfrau der Vogtsburg, streng, trockener Humor, kennt Wigand aus alten Zeiten. Kuno: schläfrig, ehrlich, verlegen.
   * Jakob: Händler, laut, rechnet alles in Kupfer, im Herzen weich. Fenn: zwölf, frech, verzweifelt. */
  dialoge: {
    ragnhild: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Eine Mauer ist nur so gut wie der, der darauf steht. Und meine Leute stehen seit Wochen doppelt.",
          "Geh heute Nacht die vier Ecktürme ab. Und wenn einer schläft – weck ihn. Freundlich. Beim ersten Mal."], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Halt dich an die Gassen. Die Mauer ist für die Wache."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Wigand schreibt zurück. Zwei Seiten, die Hälfte über das Wetter. Er wird alt.", "Kuno steht jetzt freiwillig an der Südostecke. Er sagt, dort ist der Wind am lautesten."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Du warst in Grauwacht? Was sagt der alte Fels?"], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, erledigt: ["jakob"] }, zeilen: ["Jakob hat sein Eisen, Kuno ist wach. Bleibt der Bericht.", "Bring ihn nach Grauwacht, zu Wigand Fels. Über die Furt, die Straße hinunter. Und wegen des Jungen: Frag Wigand. Merit Stahl ist seine Hauptfrau."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["fenn"] }, zeilen: ["Ein Fischerjunge, der Sterneisen stiehlt, um Schmied zu werden? Bring Jakob erst sein Eisen zurück. Dann reden wir weiter."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kuno"] }, zeilen: ["Kuno hat einen Dieb gehört? Mit geschlossenen Augen, nehm ich an.", "Geh trotzdem nachsehen. Jakob Kiesel schreit am Bergmarkt schon seit einer Stunde."], antworten: ["tschuess"] },
        { zeilen: ["Nordwest am See, Ost, Südost, Südwest. In der Reihenfolge, die dir passt."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich gehe die Mauer ab. (Quest annehmen)", folge: [{ f: { start: true, zeilen: ["Gut. Vier Ecktürme: Nordwest am See, Ost beim Erzberg-Tor, Südost und Südwest.", "Und morgen früh bringst du den Bericht nach Grauwacht. Wigand Fels soll wissen, dass Steinhag wach ist."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Die Nacht kommt so oder so."] } }] },
        { id: "fertig", text: "Wigand Fels lässt grüßen. Grauwacht hält, die Furt gehört beiden – und Fenn darf im Frühjahr zu Merit Stahl.", folge: [{ f: { abschluss: true,
          zeilen: ["Ragnhild lacht kurz, zum ersten Mal.", "Der alte Fels. Wir haben zusammen am Pass gestanden, bevor die Wacht zerfiel. …Gut, dass er noch steht.",
            "Und der Junge geht in die Lehre statt in den Turm. Das ist mehr, als die meisten Nachtwachen schaffen. Die Wache von Steinhag schuldet dir was."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Augen auf."] } }] },
      ],
    },
    wachmann_kuno: {
      reden: [
        { wenn: { ...LAEUFT, offen: ["kuno"], erledigt: ["posten_3"] }, zeilen: ["Chrrr … chrrr …"], antworten: ["wecken", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kuno"] }, zeilen: ["Ich steh. Ich steh ja schon. Sag Ragnhild nichts. Oder … nur das Nötigste."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Hellwach! Seit Tagen! Fast."], antworten: ["tschuess"] },
        { zeilen: ["Halt. Wer da? …Ach so. Weitergehen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "wecken", text: "Ihn an der Schulter rütteln.", folge: [{ f: { erledige: ["kuno"], zeilen: ["Kuno fährt hoch, den Speer verkehrt herum. „Wer da! …Ach. Ich hab nicht geschlafen. Ich hab gehorcht. Mit geschlossenen Augen.“",
          "„Und ich hab was gehört! Vorhin hat Jakob am Bergmarkt geschrien, und dann ist einer an der Mauer vorbei zum See gerannt. Klein. Barfuß. Mit einem Beutel, der geklirrt hat.“",
          "„Zwei Nächte Wache, eine Nacht Schlaf. So geht das seit dem Pass. Du sagst es doch nicht der Hauptfrau?“"] } }] },
        { id: "tschuess", text: "Weitergehen.", folge: [{ f: { zeilen: ["Augen auf. Meine auch."] } }] },
      ],
    },
    jakob: {
      reden: [
        { wenn: FERTIG, zeilen: ["Fenn kommt jetzt jeden Morgen und fegt meinen Stand. Umsonst. Ich hab nicht gefragt.", "Der Junge wird mal was. Bei Merit sowieso."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["jakob"] }, zeilen: ["Alles da. Bis auf einen Brocken, der im See liegt, schätz ich."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["fenn"] }, zeilen: ["Und? Hast du den Halunken?"], antworten: ["beutel", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["kuno"] }, zeilen: ["Dieb! Ein Dieb mitten in der Nacht! Ein ganzer Beutel Sterneisen, weg, während ich den Stand zugemacht hab.",
          "Die Wache? Die Wache bist ja wohl du. Hinter dem Stand ging's los. Schau dir den Boden an."], antworten: ["tschuess"] },
        { zeilen: ["Krüge, Angeln, Würmer, Äpfel aus dem Tal – alles den Pass herauf getragen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "beutel", text: "Hier ist dein Sterneisen. Es war Fenn, der Fischerjunge. Er will nach Graufurt, in die Lehre.", folge: [{ f: { erledige: ["jakob"],
          zeilen: ["Jakob nimmt den Beutel, zählt die Brocken, zählt sie noch einmal.", "Alles da. Bis auf einen, der im See liegt, schätz ich.",
            "Fenn, vom Fischer Arne? Ein Lehrling will er werden … Na. Bis dahin fegt er meinen Stand. Dann sind wir quitt.", "Sag der Hauptfrau, sie soll ihn nicht in den Turm stecken. Der Junge braucht einen Hammer, keine Zelle."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Komm wieder, wenn die Wagen fahren."] } }] },
      ],
    },
    fenn: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["spur_3"], offen: ["fenn"] }, zeilen: ["Was willst du? Ich hab nichts gemacht. Ich sitz hier nur."], antworten: ["stellen", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["fenn"], offen: ["wigand"] }, zeilen: ["Legst du ein Wort für mich ein? Wirklich? …Sag ihnen, ich kann schon einen Hammer halten."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["fenn", "wigand"] }, zeilen: ["Im Frühjahr? Bei Merit Stahl? …Ich fang heute schon an zu packen."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Noch hundertzwölf Tage bis zum Frühjahr. Ich zähl mit."], antworten: ["tschuess"] },
        { zeilen: ["Platz da, ich angle."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "stellen", text: "Der Brocken Sterneisen am Steg. Und Fischschuppen an Jakobs Kiste. Gib den Beutel her.", folge: [{ f: { erledige: ["fenn"],
          zeilen: ["Fenn sieht dich lange an. Dann zieht er einen Beutel unter dem Steg hervor.", "Ich wollte nach Graufurt. Zur Hauptfrau, Merit Stahl. Sie hat eine Schmiede, sagen die Kutscher. Da lernt man was.",
          "Aber keiner nimmt einen Fischerjungen ohne Geld. Also hab ich gedacht … Sterneisen ist Geld.", "Er drückt dir den Beutel in die Hand. „Bringst du mich zur Wache? …Oder legst du ein Wort für mich ein?“"] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Hm."] } }] },
      ],
    },
    wigand: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: [...PO, "kuno", "jakob"], offen: ["wigand"] }, zeilen: ["Aus Steinhag? Mit Staub vom Pass auf den Stiefeln. Was bringst du?"], antworten: ["bericht_steinhag", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["wigand"] }, zeilen: ["Grüß Ragnhild. Und sag ihr, sie schuldet mir noch ein Bier vom Pass."], antworten: ["tschuess"] },
        { zeilen: ["Für die Wacht."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "bericht_steinhag", text: "Den Wachbericht von Hauptfrau Ragnhild aus Steinhag. Und eine Bitte: Ein Fischerjunge will bei Merit Stahl in die Lehre.", folge: [{ f: { erledige: ["wigand"],
          zeilen: ["Wigand liest. Bei einer Stelle hebt er die Brauen.", "Ragnhild. Sie lebt und hält die Mauer von Steinhag. …Und ein Wachmann schläft. Das hätte sie früher auch nicht durchgehen lassen.",
            "Ein Junge, der gestohlen hat, um Schmied zu werden? Merit hat mit vierzehn einem Hauptmann das Pferd gestohlen, um zur Wacht zu kommen. Ich schreib ihr. Im Frühjahr – er arbeitet das Sterneisen vorher ab.",
            "Sag Ragnhild: Grauwacht hält. Und die Furt gehört beiden Wachen. Wie früher."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Für die Wacht."] } }] },
      ],
    },
  },
  glueckwunsch: "Eine gute Nacht auf der Mauer – und ein Dieb weniger, ein Lehrling mehr. Die Wache von Steinhag vergisst so etwas nicht.",
  belohnungText: "Belohnung: Geschick 1.500, Defense 1.500 XP, 500 Splitter",
  belohnung: { xp: { geschick: 1500, defense: 1500 }, splitter: 500 },
  punkte: 2,
  /* Questprüfung 09.12. (#307): „steinhag_dieb_vom_bergmarkt“ ist hier aufgegangen – alte Stände rechnet der Motor beim Login um; „(abgabe)“ = die alte Abgabe von A, gesetzt, wenn A fertig war; „merit“ (Rückweg nach Graufurt) entfällt */
  nimmtAuf: [{ id: "steinhag_dieb_vom_bergmarkt", punkte: 1, schritte: [{ alt: "spur_1", neu: "spur_1" }, { alt: "spur_2", neu: "spur_2" }, { alt: "spur_3", neu: "spur_3" }, { alt: "fenn", neu: "fenn" }, { alt: "merit", neu: "merit" }, { alt: "(abgabe)", neu: "jakob" }] }],
  belohnungAlt: { xp: { defense: 1500 }, splitter: 250 },
};

/* ══════════════ „Eintopf für die Kumpel“ ══════════════ */
export const STEINHAG_EINTOPF = "steinhag_eintopf_fuer_die_kumpel";
export const QUEST_STEINHAG_EINTOPF: QuestDef = {
  id: STEINHAG_EINTOPF, titel: "Eintopf für die Kumpel", ort: "Steinhag · Zunftviertel · Erzberg", start: "Sprich mit Wirt Ruprecht Talg in der Taverne „Zum Grubenlicht“.",
  logNeu: "In der Taverne „Zum Grubenlicht“ dampft ein großer Topf, und der Wirt hat keine Zeit.",
  logAngeboten: "Wirt Ruprecht Talg braucht einen Boten für heißen Eintopf.",
  logAbgabe: "Beide Töpfe sind angekommen. Sag Ruprecht Talg in der Taverne Bescheid.",
  logFertig: "Die Kumpel am Stollen und am Erzberg haben warm gegessen. Ruprecht kocht jetzt jeden Tag einen Topf mehr.",
  geber: "ruprecht",
  figuren: [RUPRECHT, ZUNFTWACHE, WENDEL],
  voraussetzungen: [NACH_H1, { text: "Kochen 25", wenn: { skill: { k: "kochen", min: 25 } } }],
  schritte: [
    { id: "kochen", text: "Zwei Bauerneintöpfe am Herd der Taverne kochen", ereignis: { art: "herstellen", rezept: "bauerneintopf" }, anzahl: 2, wo: [7008, 5879],
      log: "Koch am Herd der Taverne zwei Bauerneintöpfe ({n:kochen}). Ruprecht hat keine Hand frei." },
    { id: "zunft", text: "Der Zunftwache am Stollen einen Eintopf bringen", ereignis: { art: "antwort" }, nach: ["kochen"], bei: "zunftwache", gruppe: "boten",
      log: "Bring einen Eintopf zur Zunftwache am Abstieg zum Stollen der Bergmannszunft im Zunftviertel." },
    { id: "wendel", text: "Steiger Wendel am Erzberg einen Eintopf bringen", ereignis: { art: "antwort" }, nach: ["kochen"], bei: "wendel", gruppe: "boten",
      log: "Bring einen Eintopf zu Steiger Wendel am Eingang des Bergwerks am Erzberg, östlich der Stadt." },
  ],
  /* Ruprecht: Wirt, laut, gutmütig, kocht für alle. Bodo: Zunftwächter, streng an der Tür, weich beim Essen. Wendel: Steiger, Glück auf. */
  dialoge: {
    ruprecht: {
      reden: [
        { wenn: { ...NEU, voraussetzungen: true }, zeilen: ["Setz dich zu den Kumpeln! …Nein, warte. Steh wieder auf.",
          "Die Zunftwache am Stollen und der Steiger am Erzberg kriegen jeden Tag einen Topf Eintopf. Heute hab ich keine Hand frei. Kannst du kochen?"], antworten: ["annehmen", "spaeter"] },
        { wenn: NEU, zeilen: ["Setz dich zu den Kumpeln! Eintopf, Braten, Bier – such dir was aus."], antworten: ["tschuess"] },
        { wenn: FERTIG, zeilen: ["Bodo hat den Topf ausgeleckt, sagen sie. Und Wendel will das Rezept. Kriegt er nicht."], antworten: ["tschuess"] },
        { wenn: { ...LAEUFT, alle: true }, zeilen: ["Zurück! Und? Haben sie gemeckert?"], antworten: ["fertig"] },
        { wenn: { ...LAEUFT, erledigt: ["kochen"] }, zeilen: ["Riecht gut! Jetzt los, bevor's kalt wird. Einer zur Zunftwache, einer zum Erzberg."], antworten: ["tschuess"] },
        { zeilen: ["Der Herd steht da. Zwei Töpfe Bauerneintopf. Nicht anbrennen lassen."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "annehmen", text: "Ich koche und bringe sie hin. (Aufgabe annehmen)", folge: [{ f: { start: true, zeilen: ["Herrlich! Zwei Bauerneintöpfe am Herd da hinten.",
          "Einen für Bodo, die Zunftwache am Stollen im Zunftviertel. Einen für Steiger Wendel draußen am Erzberg. Heiß, wenn's geht."] } }] },
        { id: "spaeter", text: "Jetzt nicht.", folge: [{ f: { anbieten: true, zeilen: ["Dann kriegen sie eben Brot. Und schimpfen."] } }] },
        { id: "fertig", text: "Beide haben gegessen. Und nicht gemeckert.", folge: [{ f: { abschluss: true, zeilen: ["Ruprecht klopft dir auf die Schulter, dass es staubt.",
          "Nicht gemeckert! Das ist bei Kumpeln das höchste Lob. Komm, iss selbst was. Geht aufs Haus."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Glück auf!"] } }] },
      ],
    },
    zunftwache: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["kochen"], offen: ["zunft"], anzahl: { g: "bauerneintopf", min: 1 } }, zeilen: ["Halt. Der Stollen der Zunft ist nur für Bergleute ab Stufe 60. …Was riecht hier so gut?"], antworten: ["eintopf_bodo", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["zunft"] }, zeilen: ["Sag Ruprecht, mehr Speck nächstes Mal."], antworten: ["tschuess"] },
        { zeilen: ["Halt. Der Stollen der Zunft ist nur für Bergleute ab Stufe 60."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "eintopf_bodo", text: "Eintopf von Ruprecht. Noch heiß.", wenn: { anzahl: { g: "bauerneintopf", min: 1 } }, folge: [{ f: { erledige: ["zunft"], nehmen: [{ g: "bauerneintopf" }],
          zeilen: ["Bodo stellt den Speer an die Wand und nimmt den Topf mit beiden Händen.", "Ruprecht. Der gute Mann. Ich steh hier seit dem Morgengrauen."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Glück auf."] } }] },
      ],
    },
    wendel: {
      reden: [
        { wenn: { ...LAEUFT, erledigt: ["kochen"], offen: ["wendel"], anzahl: { g: "bauerneintopf", min: 1 } }, zeilen: ["Glück auf! Du riechst nach Taverne. Bringst du etwa …?"], antworten: ["eintopf_wendel", "tschuess"] },
        { wenn: { ...LAEUFT, erledigt: ["wendel"] }, zeilen: ["Sag Ruprecht, ich will das Rezept. Er gibt's mir eh nicht."], antworten: ["tschuess"] },
        { zeilen: ["Glück auf."], antworten: ["tschuess"] },
      ],
      optionen: [
        { id: "eintopf_wendel", text: "Bauerneintopf von Ruprecht.", wenn: { anzahl: { g: "bauerneintopf", min: 1 } }, folge: [{ f: { erledige: ["wendel"], nehmen: [{ g: "bauerneintopf" }],
          zeilen: ["Wendel setzt sich auf eine Lore und löffelt. Eine Weile sagt er gar nichts.", "Das ist der erste warme Mittag seit dem Einsturz. Danke. Und Glück auf."] } }] },
        { id: "tschuess", text: "Auf Wiedersehen.", folge: [{ f: { zeilen: ["Glück auf."] } }] },
      ],
    },
  },
  glueckwunsch: "Nicht gemeckert! Das ist das höchste Lob in Steinhag. Glück auf, Kumpel.",
  belohnungText: "Belohnung: Kochen 600 XP, 60 Splitter, ein Bauerneintopf",
  /* Questprüfung 09.12.: eine Aufgabe, keine Quest – keine Questpunkte für neue Spieler, kleine Belohnung */
  belohnung: { berufe: { kochen: 600 }, splitter: 60, gegenstaende: [{ g: "bauerneintopf" }] },
  aufgabe: true, aufgabeSeit: "2026-12-09T18:00:00Z", punkte: 1, /* wer sie vorher fertig hatte, behält den Questpunkt */
};
