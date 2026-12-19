/*
 * Gegenstände des eigenen Helden (Ausrüstung und Rucksack) – mit ihren Kampfwerten nach den Regeln v2 (shared/kampfwerte.ts).
 * Plätze im Ausrüstungsfenster: Waffe links, Brust (Rüstung) in der Mitte – zu Beginn leer, der Grundkörper trägt Hemd und Hose fest –, Nebenhand (Schild) rechts.
 * Waffe: Kampfart, Takt in Ticks (1 Tick = 0,5 s), Reichweite und die Werte ihrer Art – Nahkampf: Geschick- und Stärke-Bonus; Fernkampf: Fernkampfstärke;
 * Magie: Magische Genauigkeit und Schadensbereich. Schild und Rüstung: Verteidigungsboni je Angriffsart.
 * Startausrüstung bewusst schwach, aber klar verschieden: Upgrades sollen sich deutlich bemerkbar machen, die Heldenwerte zählen von Anfang an.
 */
import archetypen from "./gegenstaende_archetypen.json";
import neueDaten from "./gegenstaende_neu.json";
import { neueGegenstaende } from "./gegenstaende_register";
import { etappeIrgendwo } from "./etappen";
import { ETAPPE1_AN } from "./etappe1";
import type { SpezialId } from "./spezial";
import { Startwaffe } from "./aussehen";
import { NAMEN_AUS_DATENBLAETTERN } from "./gegenstand_namen";
import { BILDER_AUS_FABRIK } from "./gegenstand_bilder";
import { PETS, petGegenstand } from "./pets";

export type Seltenheit = "anfaenger" | "gewoehnlich" | "set" | "selten" | "episch" | "legendaer" | "mythisch";
/** Seltenheitsstufen: Name und Farbe (Rahmen im Ausrüstungsfenster) */
export const SELTENHEITEN: Record<Seltenheit, { name: string; farbe: string }> = {
  anfaenger: { name: "Training", farbe: "#8e8a82" }, gewoehnlich: { name: "Einfach", farbe: "#b9b4a8" }, set: { name: "Set", farbe: "#b08ad8" }, selten: { name: "Selten", farbe: "#5fcf6a" }, episch: { name: "Episch", farbe: "#6f8cff" },
  legendaer: { name: "Legendär", farbe: "#ff9a2e" }, mythisch: { name: "Mythisch", farbe: "#ff4fd8" },
};
/** Etappe 1 (Nutzer 02.12.): Hals und Ring (je einer); Hände und Füße vorbereitet, unsichtbar (kommen mit Handschuhen und Schuhen) */
export type Platz = "kopf" | "waffe" | "brust" | "beine" | "nebenhand" | "hals" | "ring" | "haende" | "fuesse";
export type Art = "nah" | "fern" | "magie";
export type AnfSkill = "geschick" | "staerke" | "fernkampf" | "magie" | "defense";
export const ANF_NAME: Record<AnfSkill, string> = { geschick: "Geschick", staerke: "Stärke", fernkampf: "Fernkampf", magie: "Magie", defense: "Defense" };
/** Die sichtbaren Plätze (Ausrüstungsfenster, gültige Plätze beim Laden); Hals und Ring erst mit dem Etappe-1-Schalter */
export const PLAETZE: { id: Platz; name: string }[] = [{ id: "kopf", name: "Kopf" }, { id: "waffe", name: "Waffe" }, { id: "brust", name: "Brust" }, { id: "beine", name: "Beine" }, { id: "nebenhand", name: "Nebenhand" },
  ...(etappeIrgendwo(1) ? [{ id: "hals" as Platz, name: "Hals" }, { id: "ring" as Platz, name: "Ring" }] : []),
  ...(etappeIrgendwo(2) ? [{ id: "haende" as Platz, name: "Hände" }, { id: "fuesse" as Platz, name: "Füße" }] : [])]; /* Etappe 2: Hände und Füße (Lichtergrotte-Laden) */ /* Etappen je Welt: Server je Spieler (inventar.ts platzOffen), Browser je Seite (etappenbrowser.ts blendet ein/aus) */
/** Alle Plätze, die im Kampf zählen (auch die unsichtbaren) */
export const ALLE_PLAETZE: Platz[] = ["waffe", "kopf", "nebenhand", "brust", "beine", "hals", "ring", "haende", "fuesse"];
export interface WaffenWerte { art: Art; /** Mehr Schaden gegen eine Gegnerfamilie (MONSTER.familie), z. B. { wald: 0.15 } = +15 % Max Hit */ gegen?: Record<string, number>; /** Takt in Ticks (Normal-Stil) */ ticks: number; reich: number; flug?: number; geschick?: number; staerke?: number; /** Fernkampf: Angriffsbonus (Trefferwurf) und Stärkebonus (Max Hit, die Pfeile/Bolzen stecken in der Waffe); Magie: genau = magischer Angriffsbonus */ fernAngriff?: number; fernStaerke?: number; genau?: number; /** Magie: Stärkebonus (Max Hit) */ magieStaerke?: number }
/** platz fehlt: nicht anlegbar (Währung, Questgegenstand). stapel: so viele passen in ein Rucksackfach (mit Zähler). modell3d: 3D-Modell am Boden. symbol: Bild im Rucksack ohne Figurenebene */
export interface Gegenstand { id: string; name: string; /** 17.12.: eigener Bewegungsname des Hiebs (sonst nach art, shared/bewegung.ts) */ bewegung?: string; platz?: Platz; art: string; seltenheit: Seltenheit; ebenen?: string[]; waffe?: WaffenWerte; abwehr?: Record<Art, number>; /** Etappe 2: je angelegtem Teil mehr Berufs-XP bei dieser Tätigkeit (0,005 = +0,5 %) */ berufXp?: { beruf: string; anteil: number }; /** Etappe 2: Anteil weniger Ausdauer-Verbrauch beim Sprinten (Schuhe der Leichtigkeit: 0,1) */ sprintSpar?: number; /** Boni von Rüstung/Schmuck auf Trefferwert und Max Hit (v3: die Ausrüstung zählt gesamt) */ bonus?: { geschick?: number; staerke?: number; fernAngriff?: number; fernStaerke?: number; genau?: number; magieStaerke?: number; /** #160: Magieschaden in Prozent (Max Hit der Magie × (1 + p/100)) */ magieSchaden?: number }; text: string;
  /** #151 Waffen der Stufe 70: passive Fähigkeit, solange die Waffe Ladungen hat (chance je Treffer) – geladen wird sie mit 1 Splitter je Ladung, Laden bindet sie */ passiv?: Passiv;
  /** Etappe 2: Spezialangriff der Waffe (shared/spezial.ts) – nur geladen, über den Spezial-Knopf */ spezial?: SpezialId;
  /** nicht tauschbar (Questgegenstände) */ untauschbar?: boolean; /** Grundwert in Splittern für den Trödler (#88), wenn kein Laden ihn führt */ wert?: number;
  /** A3 Tod (shared/tod.ts): interner Wert für „die 5 wertvollsten“, wo es keinen Ladenwert gibt (Rohstoffe) – trägt Integration ein */ todWert?: number;
  /** #180: einmalige Reise (Wachtsiegel): benutzen verbraucht den Gegenstand und versetzt an diese Stelle (Weltfelder, Region) */ reise?: { x: number; y: number; region: string; text?: string }; stapel?: number; modell3d?: string; symbol?: "kristall" | "pergament" | "trank" | "trankrot"; /** Bild im Rucksack (freigestelltes Bild statt Figurenebene) */ bild?: string; /** zum Anlegen nötiges Skill-Level (Balancing 23.11.2026) */ anforderung?: { skill: AnfSkill; level: number }; /** belegt Waffe und Nebenhand (kein Schild) */ zweihand?: boolean; /** Verbrauch: Trank (VERBRAUCH[trank]) – im Rucksack trinken */ trank?: string }

const KAMPFART: Record<Art, string> = { nah: "Nahkampf", fern: "Fernkampf", magie: "Magie" };
const zahl = (v: number) => String(v).replace(".", ",");
const vz = (v: number | undefined) => ((v || 0) < 0 ? "−" + -(v || 0) : "+" + (v || 0));
/** Die Werte eines Gegenstands als Zeilen fürs Untersuchen-Fenster */
export function werteVon(G: Gegenstand): [string, string][] {
  if (G.waffe) { const W = G.waffe, z: [string, string][] = [["Kampfart", KAMPFART[W.art]]];
    if (W.art === "nah") z.push(["Geschick", `+${W.geschick || 0}`], ["Stärke", `+${W.staerke || 0}`]);
    else if (W.art === "fern") z.push(["Fernkampf-Angriff", `+${W.fernAngriff || 0}`], ["Fernkampf-Stärke", `+${W.fernStaerke || 0}`]);
    else z.push(["Magische Genauigkeit", `+${W.genau || 0}`], ["Magie-Stärke", `+${W.magieStaerke || 0}`]);
    z.push(["Angriffstempo", `${W.ticks} Ticks (${zahl(W.ticks * 0.5)} s)`], ["Reichweite", W.art === "nah" ? (W.reich >= 2 ? `${Math.floor(W.reich)} Felder (Nahkampf)` : W.reich <= 1 ? "1 Feld (Nahkampf)" : "Nahkampf") : `${zahl(W.reich)} Felder`]);
    if (G.abwehr) z.push(["Eigene Abwehr", `Nah ${G.abwehr.nah} · Fern ${G.abwehr.fern} · Magie ${G.abwehr.magie}`]); if (G.zweihand) z.push(["Hände", "zweihändig (kein Schild)"]);
    if (G.passiv) z.push(["Geladen", `${G.passiv.name}: ${Math.round(G.passiv.chance * 100)} % je Treffer – ${G.passiv.text}`], ["Laden", "Bindestein, 1 Splitter je Ladung (höchstens 1.000) · bindet die Waffe"]); /* #151 */
    if (G.anforderung) z.push(["Benötigt", `${ANF_NAME[G.anforderung.skill]} ${G.anforderung.level}`]); return z; }
  if (G.trank && VERBRAUCH[G.trank]) return VERBRAUCH[G.trank].werte;
  if (G.abwehr) return [["Verteidigung Nahkampf", vz(G.abwehr.nah)], ["Verteidigung Fernkampf", vz(G.abwehr.fern)], ["Verteidigung Magie", vz(G.abwehr.magie)], ...(G.bonus && G.bonus.fernAngriff ? [["Fernkampf-Angriff", vz(G.bonus.fernAngriff)] as [string, string]] : []), ...(G.bonus && G.bonus.genau ? [["Magische Genauigkeit", vz(G.bonus.genau)] as [string, string]] : []),
    /* #160: Angriffsboni an Rüstung und Schild (Stufe 70, Glutsteinschild) */ ...(G.bonus && G.bonus.geschick ? [["Geschick", vz(G.bonus.geschick)] as [string, string]] : []), ...(G.bonus && G.bonus.staerke ? [["Stärke", vz(G.bonus.staerke)] as [string, string]] : []),
    ...(G.bonus && G.bonus.fernStaerke ? [["Fernkampf-Stärke", vz(G.bonus.fernStaerke)] as [string, string]] : []), ...(G.bonus && G.bonus.magieSchaden ? [["Magieschaden", `+${G.bonus.magieSchaden} %`] as [string, string]] : []), ...(G.anforderung ? [["Benötigt", `${ANF_NAME[G.anforderung.skill]} ${G.anforderung.level}`] as [string, string]] : [])];
  return G.platz === "waffe" ? [["Kampfwerte", "Werte folgen (bis dahin wie Fäuste)"]] : G.platz ? [["Verteidigung", "Werte folgen"]] : [];
}

export const GEGENSTAENDE: Record<string, Gegenstand> = {
  ritterschwert: { id: "ritterschwert", name: "Trainingsschwert", platz: "waffe", art: "Einhandschwert", seltenheit: "anfaenger", ebenen: ["waffe.schwert.ritter"],
    waffe: { art: "nah", ticks: 3, reich: 1.5, geschick: 5, staerke: 5 }, text: "Eine schlichte, gut ausgewogene Klinge der Waldmark-Schmiede. Ein solider Allrounder." },
  jagdbogen: { id: "jagdbogen", name: "Trainingsbogen", platz: "waffe", art: "Kurzbogen", seltenheit: "anfaenger", ebenen: ["waffe.bogen.jagd"],
    waffe: { art: "fern", ticks: 4, reich: 6, flug: 18, fernAngriff: 10, fernStaerke: 10 }, text: "Ein kurzer Eibenbogen, wie ihn die Jäger des Kreuzwalds führen." },
  hirtenstab: { id: "hirtenstab", name: "Trainingsstab", platz: "waffe", art: "Stab", seltenheit: "anfaenger", ebenen: ["waffe.stab.hirte"],
    waffe: { art: "magie", ticks: 5, reich: 6, flug: 13, genau: 5, magieStaerke: 9 }, text: "Ein knorriger Stab mit gekrümmtem Kopf. In den richtigen Händen bündelt er die Kräfte der Splitter." },
  rundschild: { id: "rundschild", name: "Trainingsschild", platz: "nebenhand", art: "Schild", seltenheit: "anfaenger", ebenen: ["schild.rund"],
    abwehr: { nah: 3, fern: 3, magie: 2 }, text: "Holz mit Eisenbeschlag. Eine kleine defensive Ergänzung – aus allen Richtungen." },
  lederpanzer: { id: "lederpanzer", name: "Trainings-Lederpanzer", platz: "brust", art: "Leichte Rüstung", seltenheit: "anfaenger", ebenen: ["ruestung.brust.lederpanzer"],
    abwehr: { nah: 3, fern: 3, magie: 3 }, text: "Gehärtetes Leder mit Messingschnallen und dem Eichenbaum der Waldmark. Schützt, ohne die Bewegung zu hemmen." },
  magiepanzer: { id: "magiepanzer", name: "Trainingsrobe", platz: "brust", art: "Leichte Rüstung", seltenheit: "anfaenger", ebenen: ["ruestung.brust.magiepanzer"],
    abwehr: { nah: 2, fern: 2, magie: 4 }, text: "Nachtblauer Stoff mit goldenen Sternzeichen und einem Splitterstein am Kragen. Lenkt Zauber besser ab als Klingen." },
  /* Trainingshose (Nutzer 14.12.): ersetzt die Trainingsrobe der Magier (gleiche Werte, Platz Beine statt Brust). Modellebene vorläufig die des Magierrocks, bis Held v5 eine eigene mitbringt. */
  trainingshose: { id: "trainingshose", name: "Trainingshose", platz: "beine", art: "Leichte Rüstung", seltenheit: "anfaenger", ebenen: ["ruestung.beine.trainingshose"], bild: "img/objekte3d/ausruestung/bilder/trainingshose.webp",
    abwehr: { nah: 2, fern: 2, magie: 4 }, text: "Nachtblauer Stoff mit goldenen Sternzeichen am Saum. Lenkt Zauber besser ab als Klingen." },
  splitter: { id: "splitter", name: "Splitter", art: "Währung", seltenheit: "gewoehnlich", stapel: 1_000_000, modell3d: "img/objekte3d/splitter.glb", symbol: "kristall",
    text: "Ein schimmernder Splitter der zerbrochenen Lande. Die kleinen sind taub: erloschen, ihre Seelenkraft längst verflogen – darum harmlos. Als Kleingeld nimmt sie jeder Bäcker." },
  /* Tränke (Figuren-Fabrik, Werte in VERBRAUCH): im Rucksack kurz antippen = trinken. Der kleine liegt je einzeln in einem Fach, der normale stapelt */
  kleiner_heiltrank: { id: "kleiner_heiltrank", name: "Kleiner Heiltrank", art: "Trank", seltenheit: "gewoehnlich", modell3d: "img/objekte3d/heiltrank-klein.glb", symbol: "trank", trank: "kleiner_heiltrank",
    text: "Ein Fläschchen grüner Kräutersud. Lindert Kratzer – für mehr reicht es nicht." },
  heiltrank: { id: "heiltrank", name: "Heiltrank", art: "Trank", seltenheit: "gewoehnlich", stapel: 1000, modell3d: "img/objekte3d/heiltrank.glb", symbol: "trankrot", trank: "heiltrank",
    text: "Ein rotes Elixier in bauchiger Flasche, mit dem Kreuz der Heiler auf dem Beschlag. Schließt Wunden, ersetzt aber keinen Rückzug." },
  hinweispergament: { id: "hinweispergament", name: "Hinweispergament", art: "Questgegenstand", seltenheit: "gewoehnlich", symbol: "pergament",
    text: "Ein zerknittertes Pergament mit einer hastig gekritzelten Nachricht. Gehört zum Einsteiger-Quest." },
  /* Seltenes Eisenwacht-Set (Figuren-Fabrik): anlegbar, Werte folgen */
  eisenwacht: { id: "eisenwacht", name: "Eisenwacht-Brustpanzer", platz: "brust", art: "Schwere Rüstung", seltenheit: "selten", ebenen: ["ruestung.brust.eisenwacht"],
    text: "Geschwärzte Eisenplatten über Leder, mit Schulterstücken und Plattenschößen. Gehört zu den Schwarzeisen-Beinschienen." },
  eisenbeinschienen: { id: "eisenbeinschienen", name: "Eisenbeinschienen", platz: "beine", art: "Schwere Rüstung", seltenheit: "selten", ebenen: ["ruestung.beine.eisenschienen"],
    text: "Eisenplatten über Oberschenkel, Knie und Schienbein, auf schwerem Leder genietet. Gehört zum Schwarzeisen-Brustpanzer." },
  eisenwachthelm: { id: "eisenwachthelm", name: "Eisenwacht-Helm", platz: "kopf", art: "Schwere Rüstung", seltenheit: "selten", ebenen: ["kopf.helm.eisenwacht"],
    text: "Geschlossener Helm mit Nackenschirm und Halsschutz, die Kanten in Bronze gefasst. Gehört zu Schwarzeisen-Brustpanzer und -Beinschienen." },
  jaegerwams: { id: "jaegerwams", name: "Jägerwams", platz: "brust", art: "Leichte Rüstung", seltenheit: "gewoehnlich", ebenen: ["ruestung.brust.jaeger"],
    text: "Dunkles, vielfach geschnürtes Leder mit grünem Halstuch – leise im Unterholz. Gehört zu Weichleder-Hose und -Kapuze." },
  jaegerhose: { id: "jaegerhose", name: "Jägerhose", platz: "beine", art: "Leichte Rüstung", seltenheit: "gewoehnlich", ebenen: ["ruestung.beine.jaeger"],
    text: "Lederhose mit Knieschützern und Taschen am Gürtel. Gehört zu Weichleder-Wams und -Kapuze." },
  jaegerkapuze: { id: "jaegerkapuze", name: "Jägerkapuze", platz: "kopf", art: "Leichte Rüstung", seltenheit: "gewoehnlich", ebenen: ["kopf.helm.jaegerkapuze"],
    text: "Moosgrüne Kapuze mit Blattschnalle; wirft einen Schatten über das Gesicht. Gehört zu Weichleder-Wams und -Hose." },
  magierrobe: { id: "magierrobe", name: "Magierrobe", platz: "brust", art: "Stoffrüstung", seltenheit: "gewoehnlich", ebenen: ["ruestung.brust.magier"],
    text: "Nachtblaue Robe mit Goldborte und einem Splitterstein an der Brust. Gehört zu Grobtuch-Rock und -Kapuze." },
  magierrock: { id: "magierrock", name: "Magierrock", platz: "beine", art: "Stoffrüstung", seltenheit: "gewoehnlich", ebenen: ["ruestung.beine.magierrock"],
    text: "Langer, geschichteter Rock mit Quasten am Gürtel. Gehört zu Grobtuch-Robe und -Kapuze." },
  magierkapuze: { id: "magierkapuze", name: "Magierkapuze", platz: "kopf", art: "Stoffrüstung", seltenheit: "gewoehnlich", ebenen: ["kopf.helm.magierkapuze"],
    text: "Spitze Kapuze mit leuchtendem Stirnstein. Gehört zu Grobtuch-Robe und -Rock." },
  eidschwert: { id: "eidschwert", name: "Seltenes Schwert", platz: "waffe", art: "Einhandschwert", seltenheit: "selten", ebenen: ["waffe.eidschwert"],
    waffe: { art: "nah", ticks: 3, reich: 1.5, geschick: 5, staerke: 5 }, /* vorläufig wie das Startschwert – Werte folgen */ text: "Eine schlanke Klinge mit vergoldetem Korb, auf die Eide der Waldmark geschworen werden." },
  waldsaebel: { id: "waldsaebel", name: "Gesegneter Waldsäbel", platz: "waffe", art: "Einhandschwert", seltenheit: "selten", ebenen: ["waffe.waldsaebel"],
    waffe: { art: "nah", ticks: 3, reich: 1.5, geschick: 5, staerke: 5 }, /* vorläufig wie das Startschwert – Werte folgen */ text: "Eine geschwungene Klinge, um deren Griff sich lebendige Dornenranken winden – vom Segen des Waldes durchdrungen." },
  eiddolch: { id: "eiddolch", name: "Seltener Dolch", platz: "waffe", art: "Dolch", seltenheit: "selten", ebenen: ["waffe.eiddolch"],
    waffe: { art: "nah", ticks: 2, reich: 1.5, geschick: 4, staerke: 3 }, /* vorläufig: Kurzwaffe, 2 Ticks – Werte folgen */ text: "Breit und kurz, mit lederumwickeltem Griff – das kleine Gegenstück zum Schwarzeisenschwert." },
  eidzweihaender: { id: "eidzweihaender", name: "Seltener Zweihänder", platz: "waffe", art: "Zweihandschwert", seltenheit: "selten", ebenen: ["waffe.eidzweihaender"],
    waffe: { art: "nah", ticks: 4, reich: 1.5, geschick: 5, staerke: 8 }, /* vorläufig: Zweihänder, 4 Ticks – Werte folgen */ text: "Ein langes Schwert für zwei Hände, die Parierstange wie gebogene Äste." },
  sternenschild: { id: "sternenschild", name: "Seltener Schild", platz: "nebenhand", art: "Schild", seltenheit: "selten", ebenen: ["schild.sternen"],
    text: "Ein Drachenschild aus dunklem Eibenholz mit goldenem Stern auf nachtblauem Grund." },
  sternbrecher: { id: "sternbrecher", name: "Seltener Streitkolben", platz: "waffe", art: "Streitkolben", seltenheit: "selten", ebenen: ["waffe.sternbrecher"],
    waffe: { art: "nah", ticks: 3, reich: 1.5, geschick: 4, staerke: 6 }, /* vorläufig: Streitkolben, 3 Ticks – Werte folgen */
    text: "Ein Streitkolben mit sternförmigem Kopf aus dunklem Stahl, der Schaft grün lackiert und bronzebeschlagen." },
  sterndorn: { id: "sterndorn", name: "Seltener Speer", platz: "waffe", art: "Speer", seltenheit: "selten", ebenen: ["waffe.sterndorn"],
    waffe: { art: "nah", ticks: 4, reich: 2, geschick: 6, staerke: 6 }, /* Speer: Nahkampf aus 2 Feldern (sim.ts NAH_LANG); Werte aus BALANCING */
    text: "Ein langer Speer mit schlanker Spitze und grünem Wimpel – für zwei Hände und große Reichweite." },
  mondlangbogen: { id: "mondlangbogen", name: "Seltener Langbogen", platz: "waffe", art: "Bogen", seltenheit: "selten", ebenen: ["waffe.mondbogen.lang"],
    waffe: { art: "fern", ticks: 5, reich: 7, flug: 18, fernAngriff: 12, fernStaerke: 12 }, /* vorläufig: Langbogen – Werte folgen */
    text: "Ein hoher Bogen mit geschwungenen Wurfarmen, bronzebeschlagen und mit grünen Steinen besetzt." },
  mondkurzbogen: { id: "mondkurzbogen", name: "Seltener Kurzbogen", platz: "waffe", art: "Bogen", seltenheit: "selten", ebenen: ["waffe.mondbogen.kurz"],
    waffe: { art: "fern", ticks: 4, reich: 6, flug: 18, fernAngriff: 10, fernStaerke: 10 }, /* vorläufig wie der Startbogen – Werte folgen */
    text: "Die handliche Schwester des Eiben-Langbogens – schneller gezogen, weniger Reichweite." },
  sternarmbrust: { id: "sternarmbrust", name: "Seltene Armbrust", platz: "waffe", art: "Armbrust", seltenheit: "selten", ebenen: ["waffe.sternarmbrust"],
    waffe: { art: "fern", ticks: 5, reich: 6, flug: 22, fernAngriff: 12, fernStaerke: 12 }, /* vorläufig: Armbrust – Werte folgen */
    text: "Eine schwere Armbrust mit sternförmigem Bügel und grün lackiertem Schaft." },
  sternenszepter: { id: "sternenszepter", name: "Seltener Zauberstab", platz: "waffe", art: "Stab", seltenheit: "selten", ebenen: ["waffe.sternenszepter"],
    waffe: { art: "magie", ticks: 5, reich: 6, flug: 13, genau: 5, magieStaerke: 9 }, /* vorläufig wie der Startstab – Werte folgen */
    text: "Ein schlanker Zauberstab, dessen bronzene Krone einen blau leuchtenden Kristall umfasst." },
  /* Holzfällerei (shared/holz.ts, 24.11.2026): Stämme stapeln nicht; Holzbeile fällen (Holzfällerei-Level, Beilstufe) und taugen als schwache Einhandwaffe (≈ ⅔ der Klinge derselben Stufe) */
  stamm_eiche: { id: "stamm_eiche", name: "Eichenstamm", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/stamm_eiche.webp", text: "Ein frischer Eichenstamm mit hellem Kern. Gutes Holz für Bögen und Stäbe der ersten Stufe – und Brennstoff für die Esse." },
  stamm_tanne: { id: "stamm_tanne", name: "Tannenstamm", art: "Rohstoff", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/erzeugnisse/stamm_tanne.webp", text: "Ein harziger Tannenstamm, gerade gewachsen. Daraus werden einfache Bögen, Stäbe und Schilde." },
  stamm_eibe: { id: "stamm_eibe", name: "Eibenstamm", art: "Rohstoff", seltenheit: "selten", bild: "img/objekte3d/skilling/erzeugnisse/stamm_eibe.webp", text: "Zähes, rötliches Eibenholz – das klassische Holz für gute Bögen." },
  stamm_moorweide: { id: "stamm_moorweide", name: "Moorweidenstamm", art: "Rohstoff", seltenheit: "episch", bild: "img/objekte3d/skilling/erzeugnisse/stamm_moorweide.webp", text: "Ein knorriger Stamm aus dem Rabenmoor, feucht und biegsam. Seine Adern glimmen noch schwach." },
  stamm_kernbaum: { id: "stamm_kernbaum", name: "Kernbaumstamm", art: "Rohstoff", seltenheit: "legendaer", bild: "img/objekte3d/skilling/erzeugnisse/stamm_kernbaum.webp", text: "Uraltes Holz aus den Ruinen des Nordwalds. Im Kern schimmert ein goldenes Licht." },
  stamm_weltenbaum: { id: "stamm_weltenbaum", name: "Weltenbaumstamm", art: "Rohstoff", seltenheit: "mythisch", bild: "img/objekte3d/skilling/erzeugnisse/stamm_weltenbaum.webp", text: "Holz eines jungen Weltenbaums, gewachsen an den Rissen. Es fühlt sich warm an und summt leise." },
  messer: { id: "messer", name: "Messer", art: "Werkzeug", seltenheit: "anfaenger", ebenen: ["waffe.messer"], bild: "img/objekte3d/skilling/utensilien/symbole/messer.webp", modell3d: "img/objekte3d/skilling/utensilien/messer.glb", text: "Ein kleines Schnitzmesser. Mit ihm schnitzt du im Rucksack aus einem Stamm einen Bogen oder einen Armbrustschaft." }, /* #221 (Nutzer 1.12.) */
  hammer: { id: "hammer", name: "Hammer", art: "Werkzeug", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/utensilien/symbole/hammer.webp", modell3d: "img/objekte3d/skilling/utensilien/hammer.glb", text: "Ein schwerer Schmiedehammer. Ohne ihn im Rucksack geht am Amboss nichts." },
  holzbeil_training: { id: "holzbeil_training", name: "Trainings-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil.training"], art: "Holzbeil", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.training.webp",
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 5, staerke: 4 }, text: "Ein rostiges Beil mit ausgeblichenem Stiel. Fällt Eichen – und taugt im Notfall zur Verteidigung." },
  holzbeil_einfach: { id: "holzbeil_einfach", name: "Eisen-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil.gewoehnlich"], art: "Holzbeil", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.einfach.webp", anforderung: { skill: "geschick", level: 10 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 12, staerke: 11 }, text: "Ein solides Beil aus Eisen. Fällt Bäume bis zur Tanne zügiger." },
  holzbeil_selten: { id: "holzbeil_selten", name: "Schwarzeisen-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil"], art: "Holzbeil", seltenheit: "selten", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.selten.webp", anforderung: { skill: "geschick", level: 20 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 15, staerke: 15 }, text: "Ein scharfes Beil mit gehärteter Klinge und Nussbaumstiel." },
  holzbeil_episch: { id: "holzbeil_episch", name: "Sterneisen-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil.episch"], art: "Holzbeil", seltenheit: "episch", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.episch.webp", anforderung: { skill: "geschick", level: 35 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 19, staerke: 19 }, text: "Blau glimmende Metallkanten – es beißt sich tief ins Holz." },
  holzbeil_legendaer: { id: "holzbeil_legendaer", name: "Splittereisen-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil.legendaer"], art: "Holzbeil", seltenheit: "legendaer", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.legendaer.webp", anforderung: { skill: "geschick", level: 45 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 25, staerke: 26 }, text: "Orange glühende Schneide, Stiel aus rotbraunem Holz. Ein Meisterwerkzeug." },
  holzbeil_mythisch: { id: "holzbeil_mythisch", name: "Ureisen-Holzbeil", platz: "waffe", ebenen: ["waffe.holzbeil.mythisch"], art: "Holzbeil", seltenheit: "mythisch", bild: "img/objekte3d/skilling/utensilien/symbole/holzbeil.mythisch.webp", anforderung: { skill: "geschick", level: 65 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 46, staerke: 47 }, text: "Türkis bis magenta leuchtende Kanten, Ebenholzstiel. Selbst Weltenbaumholz gibt ihm nach." },
  /* Handwerk (shared/handwerk.ts, 25.11.2026): Barren (Esse), Flachs und Hanf (Felder im Osthof), Bogensehne und Garn (Werkbank), Kuhhaut (Kühe im Osthof), Leder und Stoff je Stufe (Werkbank). Nur Garn stapelt */
  barren_kupfer: { id: "barren_kupfer", name: "Kupferbarren", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/barren_kupfer.webp", text: "Ein rötlich schimmernder Barren. Weich genug für Übungsklingen und erste Werkzeuge." },
  barren_eisen: { id: "barren_eisen", name: "Eisenbarren", art: "Rohstoff", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/erzeugnisse/barren_eisen.webp", text: "Ein grauer, schwerer Barren. Der Grundstoff des einfachen Schmiedens." },
  barren_schwarzeisen: { id: "barren_schwarzeisen", name: "Schwarzeisenbarren", art: "Rohstoff", seltenheit: "selten", bild: "img/objekte3d/skilling/erzeugnisse/barren_schwarzeisen.webp", text: "Ein fast schwarzer Barren mit stumpfem Glanz. Hart und zäh." },
  barren_sterneisen: { id: "barren_sterneisen", name: "Sterneisenbarren", art: "Rohstoff", seltenheit: "episch", bild: "img/objekte3d/skilling/erzeugnisse/barren_sterneisen.webp", text: "Ein Barren mit hellen Sprenkeln, als wären Sterne eingeschmolzen." },
  barren_splittereisen: { id: "barren_splittereisen", name: "Splittereisenbarren", art: "Rohstoff", seltenheit: "legendaer", bild: "img/objekte3d/skilling/erzeugnisse/barren_splittereisen.webp", text: "Blau geäderter Barren. Die Splitteradern glimmen noch." },
  barren_ureisen: { id: "barren_ureisen", name: "Ureisenbarren", art: "Rohstoff", seltenheit: "mythisch", bild: "img/objekte3d/skilling/erzeugnisse/barren_ureisen.webp", text: "Ein dunkler, warmer Barren aus Ureisen. Er fühlt sich lebendig an." },
  flachs: { id: "flachs", name: "Flachs", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/flachs.webp", modell3d: "img/objekte3d/skilling/sammeln/flachs.glb", text: "Ein Bündel Flachs mit blauen Blüten. An der Werkbank wird daraus eine Bogensehne." },
  hanf: { id: "hanf", name: "Hanf", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/hanf.webp", modell3d: "img/objekte3d/skilling/sammeln/hanf.glb", text: "Zäher Hanf mit gezackten Blättern. An der Werkbank wird daraus Garn." },
  bogensehne: { id: "bogensehne", name: "Bogensehne", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/bogensehne.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/bogensehne.glb", text: "Eine gedrehte Sehne aus Flachs. Für Kurz-, Langbögen und Armbrüste." },
  garn: { id: "garn", name: "Garn", art: "Rohstoff", seltenheit: "anfaenger", stapel: 1000, bild: "img/objekte3d/skilling/erzeugnisse/garn.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/garn.glb", text: "Eine Spule Hanfgarn. Daraus wird Stoff gewebt – und Rüstung genäht." },
  kuhhaut: { id: "kuhhaut", name: "Kuhhaut", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/kuhhaut.webp", modell3d: "img/objekte3d/kuhhaut.glb", text: "Ein Fell mit kastanienbraunen Flecken, noch ungegerbt. An der Werkbank wird daraus Leder." },
  leder_rau: { id: "leder_rau", name: "Raues Leder", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/leder_rau.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_rau.glb", text: "Steifes, grob gegerbtes Leder. Für erste Kapuzen und Wämser." },
  leder_weich: { id: "leder_weich", name: "Weiches Leder", art: "Rohstoff", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/erzeugnisse/leder_weich.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_weich.glb", text: "Geschmeidig gegerbtes Leder in Sattelbraun." },
  leder_gehaertet: { id: "leder_gehaertet", name: "Gehärtetes Leder", art: "Rohstoff", seltenheit: "selten", bild: "img/objekte3d/skilling/erzeugnisse/leder_gehaertet.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_gehaertet.glb", text: "In Wachs gehärtetes, waldgrünes Leder. Hält Hiebe ab." },
  leder_moor: { id: "leder_moor", name: "Moorleder", art: "Rohstoff", seltenheit: "episch", bild: "img/objekte3d/skilling/erzeugnisse/leder_moor.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_moor.glb", text: "Nachtblaues Leder, im Moorwasser gegerbt. Die Nähte glimmen blau." },
  leder_splitter: { id: "leder_splitter", name: "Splitterleder", art: "Rohstoff", seltenheit: "legendaer", bild: "img/objekte3d/skilling/erzeugnisse/leder_splitter.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_splitter.glb", text: "Ochsenblutrotes Leder mit golden glühenden Nähten." },
  leder_ur: { id: "leder_ur", name: "Urleder", art: "Rohstoff", seltenheit: "mythisch", bild: "img/objekte3d/skilling/erzeugnisse/leder_ur.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/leder_ur.glb", text: "Schillernd violettes Leder. Türkis und Magenta wandern über die Nähte." },
  stoff_hanf: { id: "stoff_hanf", name: "Hanftuch", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/stoff_hanf.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_hanf.glb", text: "Ungefärbtes, festes Tuch aus Hanfgarn." },
  stoff_grob: { id: "stoff_grob", name: "Grobtuch", art: "Rohstoff", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/erzeugnisse/stoff_grob.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_grob.glb", text: "Graubraunes, dicht gewebtes Tuch." },
  stoff_fein: { id: "stoff_fein", name: "Feintuch", art: "Rohstoff", seltenheit: "selten", bild: "img/objekte3d/skilling/erzeugnisse/stoff_fein.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_fein.glb", text: "Smaragdgrünes, feines Tuch – leicht und weich." },
  stoff_mond: { id: "stoff_mond", name: "Mondtuch", art: "Rohstoff", seltenheit: "episch", bild: "img/objekte3d/skilling/erzeugnisse/stoff_mond.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_mond.glb", text: "Purpurnes Tuch mit blau schimmerndem Saum." },
  stoff_splitter: { id: "stoff_splitter", name: "Splittertuch", art: "Rohstoff", seltenheit: "legendaer", bild: "img/objekte3d/skilling/erzeugnisse/stoff_splitter.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_splitter.glb", text: "Karmesinrotes Tuch mit golden glühendem Saum." },
  stoff_welten: { id: "stoff_welten", name: "Weltentuch", art: "Rohstoff", seltenheit: "mythisch", bild: "img/objekte3d/skilling/erzeugnisse/stoff_welten.webp", modell3d: "img/objekte3d/skilling/handwerk/zwischen/stoff_welten.glb", text: "Nachtviolettes Tuch, in dessen Saum Türkis und Magenta pulsieren." },
  /* Bergbau (shared/bergbau.ts, 24.11.2026): Erze stapeln nicht (wie die Stämme); Spitzhacken bauen ab (Bergbau-Level, Hackenstufe) und taugen als schwache Waffe wie die Holzbeile */
  erz_kupfer: { id: "erz_kupfer", name: "Kupfererz", art: "Rohstoff", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/erzeugnisse/erz_kupfer.webp", text: "Grünlich angelaufenes Kupfererz aus dem Steinbruch. Mit Holz in der Esse wird ein Kupferbarren daraus." },
  erz_eisen: { id: "erz_eisen", name: "Eisenerz", art: "Rohstoff", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/erzeugnisse/erz_eisen.webp", text: "Schweres, rostrotes Eisenerz. Der Grundstoff für einfache Waffen und Rüstungen." },
  erz_schwarzeisen: { id: "erz_schwarzeisen", name: "Schwarzeisenerz", art: "Rohstoff", seltenheit: "selten", bild: "img/objekte3d/skilling/erzeugnisse/erz_schwarzeisen.webp", text: "Dunkles, fast schwarzes Erz vom Flussufer. Härter als Eisen und schwer zu schmelzen." },
  erz_sterneisen: { id: "erz_sterneisen", name: "Sterneisenerz", art: "Rohstoff", seltenheit: "episch", bild: "img/objekte3d/skilling/erzeugnisse/erz_sterneisen.webp", text: "Erz mit hellen, funkelnden Einschlüssen – als wäre ein Stück Nachthimmel darin gefangen." },
  erz_splittereisen: { id: "erz_splittereisen", name: "Splittereisenerz", art: "Rohstoff", seltenheit: "legendaer", bild: "img/objekte3d/skilling/erzeugnisse/erz_splittereisen.webp", text: "Erz von den Rissen, durchzogen von blau glimmenden Splitteradern. Es summt leise in der Hand." },
  erz_ureisen: { id: "erz_ureisen", name: "Ureisenerz", art: "Rohstoff", seltenheit: "mythisch", bild: "img/objekte3d/skilling/erzeugnisse/erz_ureisen.webp", text: "Uraltes Erz aus der Tiefe. Es ist schwerer, als es aussieht, und fühlt sich warm an." },
  spitzhacke_training: { id: "spitzhacke_training", name: "Trainings-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke.training"], art: "Spitzhacke", seltenheit: "anfaenger", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.training.webp",
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 5, staerke: 4 }, text: "Eine stumpfe Hacke mit wackligem Stiel. Bricht Kupfererz – und taugt im Notfall zur Verteidigung." },
  spitzhacke_einfach: { id: "spitzhacke_einfach", name: "Eisen-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke.gewoehnlich"], art: "Spitzhacke", seltenheit: "gewoehnlich", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.einfach.webp", anforderung: { skill: "geschick", level: 10 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 12, staerke: 11 }, text: "Eine solide Hacke aus Eisen. Kommt bis zum Eisenerz zügiger voran." },
  spitzhacke_selten: { id: "spitzhacke_selten", name: "Schwarzeisen-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke"], art: "Spitzhacke", seltenheit: "selten", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.selten.webp", anforderung: { skill: "geschick", level: 20 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 15, staerke: 15 }, text: "Gehärtete Spitze, Stiel aus Eisenholz. Beißt sich durch Schwarzeisen." },
  spitzhacke_episch: { id: "spitzhacke_episch", name: "Sterneisen-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke.episch"], art: "Spitzhacke", seltenheit: "episch", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.episch.webp", anforderung: { skill: "geschick", level: 35 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 19, staerke: 19 }, text: "Blau glimmende Kanten – das Gestein gibt nach, bevor sie es trifft." },
  spitzhacke_legendaer: { id: "spitzhacke_legendaer", name: "Splittereisen-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke.legendaer"], art: "Spitzhacke", seltenheit: "legendaer", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.legendaer.webp", anforderung: { skill: "geschick", level: 45 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 25, staerke: 26 }, text: "Orange glühende Spitze. Ein Meisterwerkzeug für die Splitterfelsen." },
  spitzhacke_mythisch: { id: "spitzhacke_mythisch", name: "Ureisen-Spitzhacke", platz: "waffe", ebenen: ["waffe.spitzhacke.mythisch"], art: "Spitzhacke", seltenheit: "mythisch", bild: "img/objekte3d/skilling/utensilien/symbole/spitzhacke.mythisch.webp", anforderung: { skill: "geschick", level: 65 },
    waffe: { art: "nah", ticks: 4, reich: 1, geschick: 46, staerke: 47 }, text: "Türkis bis magenta leuchtende Kanten. Selbst Ureisen bricht unter ihr." },
};
/* Das Eisenwacht-Set in allen Stufen (gleiche Form, anderes Material: fabrik/seltenheit.py, fabrik/stufen_bauen.sh). „selten“ sind die Grundteile oben;
   die übrigen Stufen tragen die Ebene <teil>.<stufe> (eigene Datei <figur>.teile/<teil>.<stufe>.glb, erst beim Anlegen geladen). */
const SET_STUFEN: { s: Seltenheit; m: string; p: string; text: string }[] = [
  { s: "gewoehnlich", m: "Rostiger", p: "Rostige", text: "Stumpfes Eisen mit Rost in den Fugen, die Beschläge längst nicht mehr aus Messing." },
  { s: "episch", m: "Geschwärzter", p: "Geschwärzte", text: "Nachtschwarzer Stahl mit blauem Schimmer, die Kanten in Gold gefasst – sie glimmen schwach im Dunkeln." },
  { s: "legendaer", m: "Glutgoldener", p: "Glutgoldene", text: "Dunkler Stahl, schwer vergoldet; die Kanten glühen, als käme die Rüstung gerade aus der Esse." },
  { s: "mythisch", m: "Sternenschimmernder", p: "Sternenschimmernde", text: "Obsidian, der wie Öl auf Wasser schillert. Durch die Platten ziehen sich leuchtende Adern – niemand weiß, wer sie geschmiedet hat." },
];
for (const st of SET_STUFEN) for (const [basis, nomen, mehrzahl] of [["eisenwacht", "Eisenwacht-Brustpanzer", false], ["eisenbeinschienen", "Eisenbeinschienen", true], ["eisenwachthelm", "Eisenwacht-Helm", false]] as const) {
  const B = GEGENSTAENDE[basis], id = `${basis}_${st.s}`;
  GEGENSTAENDE[id] = { ...B, id, name: `${mehrzahl ? st.p : st.m} ${nomen}`, seltenheit: st.s, ebenen: (B.ebenen || []).map((e) => `${e}.${st.s}`), text: st.text };
}
/* Das Jäger-Set (Grundstufe gewöhnlich): höhere Stufen über die Lederfarbe (fabrik/seltenheit.py art=leder) */
const JAEGER_STUFEN: { s: Seltenheit; w: string; text: string }[] = [
  { s: "selten", w: "Waldgrün", text: "Waldgrün gegerbtes Leder – im Unterholz kaum zu sehen." },
  { s: "episch", w: "Nachtblau", text: "Nachtblaues Leder mit Silberschnallen, die im Mondlicht schwach glimmen." },
  { s: "legendaer", w: "Blutrot", text: "Ochsenblutrotes Leder, goldbeschlagen; die Schnallen glühen wie Kohlen." },
  { s: "mythisch", w: "Schattenschimmernd", text: "Leder, das zwischen Violett und Nachtblau schillert. Seine Nähte leuchten, als wäre Sternenlicht hineingewebt." },
];
for (const st of JAEGER_STUFEN) for (const [basis, nomen, endung] of [["jaegerwams", "Jägerwams", "es"], ["jaegerhose", "Jägerhose", "e"], ["jaegerkapuze", "Jägerkapuze", "e"]] as const) {
  const B = GEGENSTAENDE[basis], id = `${basis}_${st.s}`;
  GEGENSTAENDE[id] = { ...B, id, name: `${st.w}${endung} ${nomen}`, seltenheit: st.s, ebenen: (B.ebenen || []).map((e) => `${e}.${st.s}`), text: st.text };
}
/* Das Magier-Set (Grundstufe gewöhnlich): höhere Stufen über die Stofffarbe (fabrik/seltenheit.py art=stoff) */
const MAGIER_STUFEN: { s: Seltenheit; w: string; text: string }[] = [
  { s: "selten", w: "Smaragdgrün", text: "Smaragdgrüner Stoff, golden bestickt." },
  { s: "episch", w: "Purpurn", text: "Tiefer Purpur mit Silberborten, die im Dunkeln schwach glimmen." },
  { s: "legendaer", w: "Karmesinrot", text: "Karmesinroter Samt, schwer vergoldet; die Borten glühen wie Glut." },
  { s: "mythisch", w: "Sternenschimmernd", text: "Stoff, der wie der Nachthimmel schillert. Seine Nähte leuchten, als hielten sie Sternenlicht fest." },
];
for (const st of MAGIER_STUFEN) for (const [basis, nomen, endung] of [["magierrobe", "Magierrobe", "e"], ["magierrock", "Magierrock", "er"], ["magierkapuze", "Magierkapuze", "e"]] as const) {
  const B = GEGENSTAENDE[basis], id = `${basis}_${st.s}`, w = st.w === "Purpurn" ? (endung === "er" ? "Purpurner" : "Purpurne") : st.w + endung;
  GEGENSTAENDE[id] = { ...B, id, name: `${w} ${nomen}`, seltenheit: st.s, ebenen: (B.ebenen || []).map((e) => `${e}.${st.s}`), text: st.text };
}
/* Die Waffen jeder Klasse (benannt nach Stufe und Klasse: Einfaches, Seltenes, Episches, Legendäres, Mythisches Schwert): übrige Stufen wie beim Eisenwacht-Set. Die Anfängerwaffen haben keine Stufen. */
/* holz: Text für Bögen, Armbrust, Stab und Schild (Holz statt Metall: Tanne, Moorweide, Kernholz, Weltenbaum) */
const WAFFEN_STUFEN: { s: Seltenheit; w: string; text: string; holz: string }[] = [
  { s: "gewoehnlich", w: "Einfach", text: "Schlicht gearbeitet, ohne Zierrat – solide Ware vom Dorfschmied.", holz: "Schlicht gearbeitetes Tannenholz, ohne Zierrat – solide Ware aus der Dorfwerkstatt." },
  { s: "episch", w: "Episch", text: "Nachtschwarzer Stahl mit Goldbeschlägen, die im Dunkeln schwach blau glimmen.", holz: "Dunkle Moorweide, biegsam und zäh, mit Silberbeschlägen. Ihre Adern glimmen im Dunkeln noch schwach." },
  { s: "legendaer", w: "Legendär", text: "Schwer vergoldet; Kanten und Beschläge glühen wie frisch aus der Esse.", holz: "Uraltes Kernholz, hart wie Stein und schwer vergoldet. In der Maserung glimmt es wie Glut unter der Asche." },
  { s: "mythisch", w: "Mythisch", text: "Schillernder Obsidian mit leuchtenden Adern – als hätte jemand einen Stern hineingeschmiedet.", holz: "Weltenbaumholz, gewachsen an den Rissen. Es liegt warm in der Hand, summt leise, und durch die Maserung ziehen sich leuchtende Adern." },
];
const HOLZWAFFEN = new Set(["sternenschild", "mondlangbogen", "mondkurzbogen", "sternarmbrust", "sternenszepter"]);
for (const st of WAFFEN_STUFEN) for (const [basis, nomen, endung] of [["eidschwert", "Schwert", "es"], ["eiddolch", "Dolch", "er"], ["eidzweihaender", "Zweihänder", "er"], ["sternenschild", "Schild", "er"], ["sternbrecher", "Streitkolben", "er"], ["sterndorn", "Speer", "er"], ["mondlangbogen", "Langbogen", "er"], ["mondkurzbogen", "Kurzbogen", "er"], ["sternarmbrust", "Armbrust", "e"], ["sternenszepter", "Zauberstab", "er"]] as const) {
  const B = GEGENSTAENDE[basis], id = `${basis}_${st.s}`;
  GEGENSTAENDE[id] = { ...B, id, name: `${st.w}${endung} ${nomen}`, seltenheit: st.s, ebenen: (B.ebenen || []).map((e) => `${e}.${st.s}`), text: HOLZWAFFEN.has(basis) ? st.holz : st.text };
}
/* Rüstungen: Name nach Stufe und Teil, wie bei den Waffen (Einfacher Helm, Seltene Kapuze, Epische Robe …). Gruppe: Nahkampf, Fernkampf, Magie */
export const RUESTUNGSGRUPPE: Record<string, "nahkampf" | "fernkampf" | "magie" | "rabenset"> = {};
{
  const TEIL: Record<string, [string, "m" | "n" | "f" | "pl", "nahkampf" | "fernkampf" | "magie"]> = {
    eisenwachthelm: ["Helm", "m", "nahkampf"], eisenwacht: ["Brustpanzer", "m", "nahkampf"], eisenbeinschienen: ["Beinschienen", "pl", "nahkampf"],
    jaegerkapuze: ["Kapuze", "f", "fernkampf"], jaegerwams: ["Wams", "n", "fernkampf"], jaegerhose: ["Hose", "f", "fernkampf"],
    magierkapuze: ["Magierkapuze", "f", "magie"], magierrobe: ["Robe", "f", "magie"], magierrock: ["Rock", "m", "magie"],
  };
  const STAMM: Partial<Record<Seltenheit, string>> = { gewoehnlich: "Einfach", selten: "Selten", episch: "Episch", legendaer: "Legendär", mythisch: "Mythisch" };
  const ENDUNG = { m: "er", n: "es", f: "e", pl: "e" };
  for (const g of Object.values(GEGENSTAENDE)) { const basis = g.id.split("_")[0], t = TEIL[basis]; if (!t || !STAMM[g.seltenheit]) continue; g.name = `${STAMM[g.seltenheit]}${ENDUNG[t[1]]} ${t[0]}`; RUESTUNGSGRUPPE[g.id] = t[2]; }
  RUESTUNGSGRUPPE.lederpanzer = "nahkampf"; RUESTUNGSGRUPPE.magiepanzer = "magie"; RUESTUNGSGRUPPE.trainingshose = "magie";
}
/* ---------- Rabenset: Belohnung der Raben-Trilogie (je Abschnitt ein Teil). Defensiv ausgewogen, schwächer als „selten“ (zwischen einfach und selten),
   dafür ein Set-Bonus, wenn alle drei Teile angelegt sind. Abwehr nach festem Maßstab (v4, zwischen Hartleder und beschlagenem Leder, ohne Angriffsabzug), Defense 15 – vorläufig.
   Der Set-Bonus (Heilung) steht als Daten und Anzeige bereit, die Kampfsimulation rechnet ihn noch nicht. ---------- */
GEGENSTAENDE.rabenkapuze = { id: "rabenkapuze", name: "Rabenkapuze", platz: "kopf", art: "Leichte Rüstung", seltenheit: "set", ebenen: ["kopf.helm.rabe"], anforderung: { skill: "defense", level: 15 },
  abwehr: { nah: 7, fern: 7, magie: 5 }, text: "Schwarzes Leder unter einem Kragen aus Rabenfedern. Teil 1 des Rabensets – Belohnung aus dem ersten Abschnitt der Raben-Trilogie." };
GEGENSTAENDE.rabenpanzer = { id: "rabenpanzer", name: "Rabenpanzer", platz: "brust", art: "Leichte Rüstung", seltenheit: "set", ebenen: ["ruestung.brust.rabe"], anforderung: { skill: "defense", level: 15 },
  abwehr: { nah: 19, fern: 20, magie: 14 }, text: "Federbesetzte Schulterstücke, das Leder bronzen gesäumt. Teil 2 des Rabensets – Belohnung aus dem zweiten Abschnitt der Raben-Trilogie." };
GEGENSTAENDE.rabenbeinschuetzer = { id: "rabenbeinschuetzer", name: "Rabenbeinschützer", platz: "beine", art: "Leichte Rüstung", seltenheit: "set", ebenen: ["ruestung.beine.rabe"], anforderung: { skill: "defense", level: 15 },
  abwehr: { nah: 11, fern: 11, magie: 8 }, text: "Gehärtetes Leder mit Federsaum und einem Rabenwappen am Gürtel. Teil 3 des Rabensets – Belohnung aus dem dritten Abschnitt der Raben-Trilogie." };
RUESTUNGSGRUPPE.rabenkapuze = RUESTUNGSGRUPPE.rabenpanzer = RUESTUNGSGRUPPE.rabenbeinschuetzer = "rabenset";
export interface SetBonus { id: string; name: string; teile: string[]; text: string; /** Etappe 2: unsichtbare Stufen im Beruf, wenn alle Teile angelegt sind (nur beim Erfolg des Schlags, nicht in Anzeige und Voraussetzungen) */ berufStufen?: { beruf: string; plus: number }; /** Treffer gegen den Helden heilen (Rabenset) */ heilung?: { chance: number; anteil: number };
  /** #160: Boni wie Gegenstand.bonus, wenn alle Teile angelegt sind (Stufe 70: +2 Stärke, +2 Fernkampf-Stärke, +2 % Magieschaden) */ bonus?: Gegenstand["bonus"] }
export const SETS: Record<string, SetBonus> = {
  rabenset: { id: "rabenset", name: "Rabenset", teile: ["rabenkapuze", "rabenpanzer", "rabenbeinschuetzer"], heilung: { chance: 0.15, anteil: 0.5 },
    text: "Alle drei Teile angelegt: Jeder Treffer, der Schaden macht, heilt mit 15 % Wahrscheinlichkeit um 50 % dieses Schadens (nicht über das maximale Leben)." },
  /* #160: die Rüstung der Stufe 70 hat keinen Set-Bonus (Entscheidung des Nutzers, 27.11.) – die Boni stecken in den Teilen */
};
/** Aktive Set-Boni bei diesen angelegten Gegenständen */
export const aktiveSets = (angelegt: (string | undefined)[]) => Object.values(SETS).filter((s) => s.teile.every((t) => angelegt.includes(t)));
/** Heilung durch den Set-Bonus für einen Treffer (zufall: 0..1, z. B. Math.random()); 0 bei Schaden 0 oder ohne Glück */
export const setHeilung = (s: SetBonus, schaden: number, zufall: number) => (s.heilung && schaden > 0 && zufall < s.heilung.chance ? Math.round(schaden * s.heilung.anteil) : 0);
/* Nischenwaffen Stufe 40–55 (Nutzer 03.12./07.12., Konzept doku/konzepte/waffen-spezial.md auf claude/konzept; Etappe 1, nur mit dem Schalter je Welt – die Drops stehen in config.ts).
   Werte vorläufig (zwischen Hartwigs Eibenbogen/Lindenstab, Stufe 30, und den Stufe-70-Waffen); Modelle vom Nutzer, Handy-Fassung rund 500 Dreiecke (fabrik/assets/waffe.*).
   Mondsichel (einhändig, Hieb wie der Säbel, mit Schild möglich): kein Spezialangriff, stattdessen +25 % Max Hit gegen Untote und Rabenkreaturen (gegen: untot = Rabenorden, Grabwächter, Wiedergänger …; gebein = Knochenwächter, Moorleiche, Knochenfürst; rabe = Novizen, Moorraben, Federmutter). */
GEGENSTAENDE.mondsichel = { id: "mondsichel", bild: "img/objekte3d/ausruestung/bilder/mondsichel.webp", name: "Mondsichel", platz: "waffe", art: "Sense", seltenheit: "episch", ebenen: ["waffe.sense.mondsichel"],
  anforderung: { skill: "staerke", level: 40 }, waffe: { art: "nah", ticks: 4, reich: 1, geschick: 34, staerke: 40, gegen: { untot: 0.25, rabe: 0.25, gebein: 0.25 } },
  text: "Eine lange Sense mit bleicher Klinge, die im Mondlicht schimmert. Untote und Rabenkreaturen fürchten sie – +25 % gegen sie." };
GEGENSTAENDE.wuestenwind = { id: "wuestenwind", bild: "img/objekte3d/ausruestung/bilder/wuestenwind.webp", name: "Wüstenwind", platz: "waffe", art: "Speer", seltenheit: "episch", zweihand: true, ebenen: ["waffe.speer.wuestenwind"],
  anforderung: { skill: "geschick", level: 50 }, waffe: { art: "nah", ticks: 4, reich: 2, geschick: 60, staerke: 58 }, spezial: "wirbelwind",
  text: "Der Speer des Sandfürsten, vom Wind der Glutsande geschliffen. Spezialangriff Wirbelwind: der Speer kreist, dann folgen zwei Stöße." };
GEGENSTAENDE.arkanum = { id: "arkanum", bild: "img/objekte3d/ausruestung/bilder/arkanum.webp", name: "Arkanum", platz: "waffe", art: "Zauberbuch", seltenheit: "episch", ebenen: ["waffe.buch.arkanum"],
  anforderung: { skill: "magie", level: 55 }, waffe: { art: "magie", ticks: 5, reich: 7, flug: 13, genau: 22, magieStaerke: 184 }, spezial: "arkansiegel",
  text: "Das Zauberbuch des Turmmeisters. Spezialangriff Arkan-Siegel: das Ziel wehrt Magie 8 Sekunden lang um 10 % schlechter ab." };
GEGENSTAENDE.eisenwacht_schildbogen = { id: "eisenwacht_schildbogen", bild: "img/objekte3d/ausruestung/bilder/eisenwacht_schildbogen.webp", name: "Eisenwacht-Schildbogen", platz: "waffe", art: "Schildbogen", seltenheit: "episch", ebenen: ["waffe.bogen.eisenwacht"],
  anforderung: { skill: "fernkampf", level: 55 }, waffe: { art: "fern", ticks: 6, reich: 6, flug: 18, fernAngriff: 21, fernStaerke: 75 } /* Nischenwaffen 18.12.: Takt 6 (klobiger als der Langbogen), harte Treffer, DPS auf dem Niveau der epischen Armbrust */, spezial: "eisenschuss",
  text: "Ein Bogen mit eisernem Schild am Griff, Tjark Söldes Erbe. Spezialangriff Eisenschuss: trifft er, steigt deine Abwehr 15 Sekunden lang um den verursachten Schaden." };
/** Angriffsbewegung der 3D-Figur je Waffenart (nur Darstellung – der Kampf rechnet weiter mit dem Ausrüstungssatz der Startwaffe) */
export const ANGRIFF_JE_ART: Record<string, string> = { Holzbeil: "angriff", Spitzhacke: "angriff", Einhandschwert: "hieb1h", /* 1.12.: seitlicher Hieb (Figuren, held4 „hieb1h“); ohne die Bewegung: stich (ANGRIFF_ERSATZ) */ Streitkolben: "hieb_kolben", /* 1.12.: Rückhand von links unten nach rechts oben; ohne die Bewegung: angriff */ Speer: "stich2h", Dolch: "stich", Zweihandschwert: "hieb2h", Bogen: "bogen", Kurzbogen: "bogen", Stab: "zauber_stab", Armbrust: "armbrust1h", Sense: "hieb1h" /* Einhandwaffe: der normale Säbel-Hieb (Nutzer 07.12.) */, Zauberbuch: "zauber_buch", Schildbogen: "bogen" };
/** Figuren ohne eine Bewegung nehmen diese (vor der Startwaffen-Bewegung) */
export const ANGRIFF_ERSATZ: Record<string, string> = { hieb1h: "stich", hieb_kolben: "angriff", zauber_buch: "zauber_stab" };
/** Angriffsbewegung zu den angelegten Figurenebenen (die Waffe in der Hand) – oder null, wenn keine bekannte Waffe angelegt ist */
export function angriffFuer(ebenen: string[]): string | null {
  for (const g of Object.values(GEGENSTAENDE)) if (g.platz === "waffe" && g.ebenen && g.ebenen.some((e) => ebenen.includes(e)) && ANGRIFF_JE_ART[g.art]) return ANGRIFF_JE_ART[g.art];
  return null;
}
/* Anzeigenamen kommen aus den Datenblättern der Figuren-Fabrik (Trainings-, Einfache, Seltene … Stücke) – eine Quelle, von build.mjs erzeugt. Die IDs bleiben (gespeicherte Inventare). */
for (const [id, n] of Object.entries(NAMEN_AUS_DATENBLAETTERN)) if (GEGENSTAENDE[id]) GEGENSTAENDE[id].name = n;
/* Rucksack-Bilder der Waffen und Rüstungen (werkzeug/ausruestung_bilder.py): ein festes Bild statt jedes Mal aus dem 3D-Modell gerendert; eigene Bilder bleiben */
for (const [id, b] of Object.entries(BILDER_AUS_FABRIK)) if (GEGENSTAENDE[id] && !GEGENSTAENDE[id].bild && !GEGENSTAENDE[id].symbol) GEGENSTAENDE[id].bild = b;
/* Quest 03 „Der Säbel des Waldgottes“ (shared/quest03.ts): Holz, Erz, Barren und der Waldsäbel – nicht tauschbar */
{ const Q = "img/objekte3d/skilling/erzeugnisse/";
  GEGENSTAENDE.holz_waldgott = { id: "holz_waldgott", name: "Holz des Waldgottes", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: Q + "holz_waldgott.webp", modell3d: "img/objekte3d/skilling/holzfaellerei/stamm_weltenbaum.glb",
    text: "Helles, warmes Holz vom Baum des Waldgottes. Kein Splitter hat diesen Baum je berührt." };
  GEGENSTAENDE.erz_waldstein = { id: "erz_waldstein", name: "Waldstein", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: Q + "erz_waldstein.webp",
    text: "Ein grünlich schimmernder Stein aus dem Nordwald. Er fühlt sich kühl an – wie Erde nach Regen." };
  GEGENSTAENDE.barren_waldstein = { id: "barren_waldstein", name: "Waldsteinbarren", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: Q + "barren_waldstein.webp",
    text: "Geschmolzener Waldstein. Das Metall nimmt keine Splitter an." };
  GEGENSTAENDE.waldsaebel = { ...GEGENSTAENDE.waldsaebel /* der vorhandene Gesegnete Waldsäbel: eigenes Modell (waffe.waldsaebel) und Bild */, untauschbar: true,
    anforderung: { skill: "geschick", level: 5 }, waffe: { art: "nah", ticks: 3, reich: 1, geschick: 12, staerke: 5 /* Nischenwaffen 18.12. (Nutzer: Takt 3 bleibt): ohne Bonus etwa wie das seltene Schwert, mit +15 % gegen Waldgeborene klar darüber */, gegen: { wald: 0.15 } } /* Balancing 27.11.: knapp unter dem Eidschwert der Stufe 10 (18/16) */,
    text: "Eine geschwungene Klinge aus Waldstein, der Griff aus dem Holz des Waldgottes, umrankt von lebendigen Dornen. Er trifft, was die Splitter verändert haben, härter: +15 % Schaden gegen Wesen des Waldes (Waldgolems, Mooshocker). Nicht tauschbar." }; }
/* Phase 2 „Waldland“ (26.11.2026): Gegenstände der Einsteigerquests A1–A3, Essen und Golem-Beute (Bilder: fabrik/waldland_dinge.py) */
{ const Q = "img/objekte3d/skilling/erzeugnisse/";
  /* A1 „Sehnen für den Wachturm“: Wachbogen – zwischen Training und Einfach, nicht tauschbar */
  GEGENSTAENDE.wachbogen = { id: "wachbogen", name: "Wachbogen", platz: "waffe", art: "Kurzbogen", seltenheit: "anfaenger", ebenen: ["waffe.bogen.wache"] /* Helden v4 (#205): eigenes Teil in den Farben der Wacht */, untauschbar: true, bild: "img/objekte3d/ausruestung/bilder/jagdbogen.webp",
    waffe: { art: "fern", ticks: 4, reich: 6, flug: 18, fernAngriff: 11, fernStaerke: 11 },
    text: "Der erste selbst gebaute Bogen: Eiche, Flachssehne und Gesas strenger Blick. Etwas besser als ein Trainingsbogen. Nicht tauschbar." };
  GEGENSTAENDE.wachbogen_ungespannt = { id: "wachbogen_ungespannt", name: "Wachbogen (ungespannt)", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "wachbogen_ungespannt.webp",
    text: "Geschnitzt, aber noch ohne Sehne. Benutze eine Bogensehne darauf, dann wird daraus ein Wachbogen." };
  /* A2 „Das Wappen mit dem Turm“ */
  GEGENSTAENDE.pergament = { id: "pergament", name: "Leeres Pergament", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, symbol: "pergament",
    text: "Ein Bogen festes Pergament aus Bruder Anselms Truhe. Für einen Abrieb gedacht." };
  GEGENSTAENDE.kohle = { id: "kohle", name: "Holzkohle", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "kohle.webp",
    text: "Ein schwarzes, leichtes Stück Kohle aus Ulfs Meiler. Färbt die Finger und alles, was man damit berührt." };
  GEGENSTAENDE.wappenabrieb = { id: "wappenabrieb", name: "Wappenabrieb", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: Q + "wappenabrieb.webp",
    text: "Kohle auf Pergament: ein Turm über drei Wellen, abgerieben vom Stein der Gruft im Nordwald." };
  GEGENSTAENDE.steintafel = { id: "steintafel", name: "Steintafel-Bruchstück", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 3, bild: Q + "steintafel.webp",
    text: "Ein Stück einer beschrifteten Steintafel, eingewachsen in den Leib eines Waldgolems. Die Bruchkanten sind scharf." };
  GEGENSTAENDE.golemstein = { id: "golemstein", name: "Golemstein", art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, bild: Q + "golemstein.webp",
    text: "Mauerstein, durchzogen von Wurzeln und Moos – was von einem Waldgolem übrig bleibt. Handwerksmaterial; Kräuterkundige sollen ihn eines Tages schätzen." };
  /* A3 „Die Mühle steht still“ */
  GEGENSTAENDE.muehlenachslager = { id: "muehlenachslager", name: "Mühlenachslager", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "muehlenachslager.webp",
    text: "Ein Lagerring aus zwei Kupferbarren, frisch vom Amboss. Hält, bis die Mühle umfällt – sagt Tills Vater." };
  GEGENSTAENDE.mehlsack = { id: "mehlsack", name: "Mehlsack", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "mehlsack.webp",
    text: "Ein Sack frisches Mehl aus der Mühle im Osthof. Grete Korn wartet darauf." };
  /* Essen: heilt fest, stapelt nicht (Werte in VERBRAUCH) */
  GEGENSTAENDE.brot = { id: "brot", name: "Brot", art: "Essen", seltenheit: "anfaenger", bild: Q + "brot.webp", trank: "brot",
    text: "Ein runder Laib aus Gretes Ofen, die Kruste noch warm. Heilt 4 Lebenspunkte." };
  /* Phase 3a Splitterbinden und B1 „Der Wegstein“ (shared/splitterbinden.ts, shared/wegstein.ts). Der Wegstein trägt seine Ladungen nicht selbst – sie stehen im Inventar (inventar.ladungen.wegstein) */
  GEGENSTAENDE.wegstein = { id: "wegstein", name: "Wegstein", art: "Splitterbinden", seltenheit: "selten", untauschbar: true, bild: "img/objekte3d/splitterbinden/symbole/wegstein.webp",
    text: "Ein glatter Quellstein, gefasst in Lindenholz, ein geweihter Splitter in der Mitte. Reib ihn, und er bringt dich zu einem Ort, den du kennst – eine Ladung je Reise. Laden am Bindestein an der Linde." };
  GEGENSTAENDE.wegstein_ungeweiht = { id: "wegstein_ungeweiht", name: "Wegstein (ungeweiht)", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: "img/objekte3d/splitterbinden/symbole/wegstein_ungeweiht.webp",
    text: "Gefügt, aber noch stumm. Quellwasser darauf, über dem Erntefeuer in Weidenhain – so hat Agnes es gesagt." };
  GEGENSTAENDE.seelenlicht = { id: "seelenlicht", name: "Seelenlicht", art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, bild: Q + "seelenlicht.webp",
    text: "Ein eingefangenes Licht, warm in der Hand. Am Bindestein ersetzt es einen der zwei Splitter einer Ladung." };
  GEGENSTAENDE.quellstein = { id: "quellstein", name: "Glatter Quellstein", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "quellstein.webp",
    text: "Ein flacher, glatter Stein aus der Quelle der Obstwiesen, vom Wasser rund geschliffen." };
  GEGENSTAENDE.quellwasser = { id: "quellwasser", name: "Quellwasser", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: "img/objekte3d/splitterbinden/symbole/quellwasser.webp",
    text: "Eine Flasche klares Wasser aus der Quelle der Obstwiesen. Agnes braucht es zum Weihen." };
  GEGENSTAENDE.lindenspan = { id: "lindenspan", name: "Lindenspan", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: Q + "lindenspan.webp",
    text: "Ein Span vom Totholz der alten Linde in Weidenhain. Er riecht nach Honig." };
  GEGENSTAENDE.geweihter_splitter = { id: "geweihter_splitter", name: "Geweihter Splitter", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, symbol: "kristall",
    text: "Einer der 250 Splitter, die Agnes in die Wurzeln der Linde gelegt hat – er schimmert jetzt grünlich." };
  /* Phase 4 „Westmark & erster Boss“: Beute und Questgegenstände aus B3 „Fallobst“ und B4 „Das rote Banner“ (Bilder von Figuren & 3D, #24) */
  const P4 = "img/objekte3d/beute/symbole/";
  GEGENSTAENDE.karrenbrief = { id: "karrenbrief", name: "Karrenbrief", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: P4 + "karrenbrief.webp",
    text: "Ein zerknitterter Zettel: Äpfel, Silberleuchter, Stoffballen aus Graufurt. Unten: „An R., Westmark, bei den Fässern.“" };
  GEGENSTAENDE.apfelkisten = { id: "apfelkisten", name: "Gisberts Apfelkisten", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: P4 + "apfelkorb.webp",
    text: "Drei Kisten, auf jeder ein eingebranntes „A“. Halb leer, aber es sind die vom Großvater." };
  GEGENSTAENDE.apfel = { id: "apfel", name: "Apfel", art: "Essen", seltenheit: "anfaenger", stapel: 1000, bild: P4 + "apfel.webp", trank: "apfel", wert: 1,
    text: "Ein Apfel aus Gisberts Obstwiesen. Heilt 2 Lebenspunkte." };
  GEGENSTAENDE.schluesselbund = { id: "schluesselbund", name: "Schlüsselbund", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: P4 + "schluesselbund.webp",
    text: "Ein Ring mit fünf schweren Schlüsseln. Einer davon passt zur Tür des Beutelagers im Unterschlupf." };
  GEGENSTAENDE.silberleuchter = { id: "silberleuchter", name: "Silberleuchter", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: P4 + "silberleuchter.webp",
    text: "Zwei silberne Kerzenleuchter, in Sackleinen gewickelt. Die aus Gisberts Karrenbrief – Othmar wird sie zurückhaben wollen." };
  GEGENSTAENDE.rabenbrief = { id: "rabenbrief", name: "Brief mit Rabensiegel", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: P4 + "rabenbrief.webp",
    text: "Schwarzes Wachs, ein Rabe darin, das Siegel gebrochen. „Für jeden Splitter, den ihr bringt, eine Feder. Die Insel wartet. – Der Oberste.“" };
  GEGENSTAENDE.rotes_banner = { id: "rotes_banner", name: "Rotes Banner", art: "Zierde", seltenheit: "episch", bild: P4 + "rotes_banner.webp",
    text: "Rotmantels Banner, schwerer roter Stoff, an den Rändern verbrannt. Ein Sammelstück – wer es besitzt, hat Rotmantel fallen sehen." };
  /* Phase 3b Fischen und Kochen (shared/fischen.ts, Kochen in shared/handwerk.ts). Bilder von Figuren & 3D (#39) */
  const A = "img/objekte3d/skilling/angeln/symbole/", K = "img/objekte3d/skilling/kochen/symbole/", U = "img/objekte3d/skilling/utensilien/";
  GEGENSTAENDE.angelrute = { id: "angelrute", name: "Angelrute", art: "Werkzeug", seltenheit: "anfaenger", bild: A + "angelrute.webp", modell3d: U + "angelrute.glb",
    text: "Eine biegsame Rute mit Schnur und Haken. Mit Würmern im Rucksack fängst du damit Bachlinge und Mühlbarsche. Eine bessere gibt es nicht – den Fisch fängt, wer sie hält." };
  GEGENSTAENDE.reuse = { id: "reuse", name: "Fischreuse", art: "Werkzeug", seltenheit: "gewoehnlich", bild: A + "fischreuse.webp", modell3d: U + "fischreuse.glb",
    text: "Ein Korb aus Tannenruten und Garn. Im Moorwasser fängt er Moorhechte, ganz ohne Köder. Ab Fischen 20." };
  GEGENSTAENDE.wurm = { id: "wurm", name: "Wurm", art: "Köder", seltenheit: "anfaenger", stapel: 1000, bild: A + "wuermer.webp",
    text: "Fett und lebendig, frisch aus dem Acker im Osthof. Ein Wurm je Fisch." };
  const FN: Record<string, string> = { bachling: "Bachling", muehlbarsch: "Mühlbarsch", moorhecht: "Moorhecht" }, HEIL: Record<string, number> = { bachling: 3, muehlbarsch: 5, moorhecht: 7 };
  for (const f of Object.keys(FN)) {
    GEGENSTAENDE[`fisch_${f}_roh`] = { id: `fisch_${f}_roh`, name: `${FN[f]} (roh)`, art: "Rohstoff", seltenheit: "anfaenger", bild: A + `fisch_${f}_roh.webp`,
      text: `Ein frisch gefangener ${FN[f]}. Roh isst ihn niemand – am Feuer gebraten heilt er ${HEIL[f]} Lebenspunkte.` };
    GEGENSTAENDE[`fisch_${f}_gebraten`] = { id: `fisch_${f}_gebraten`, name: f === "moorhecht" ? "Moorhecht am Spieß" : `Gebratener ${FN[f]}`, art: "Essen", seltenheit: "anfaenger", bild: A + `fisch_${f}_gebraten.webp`, trank: `fisch_${f}_gebraten`,
      text: `Knusprig gebraten. Heilt ${HEIL[f]} Lebenspunkte.` };
    GEGENSTAENDE[`fisch_${f}_verbrannt`] = { id: `fisch_${f}_verbrannt`, name: `Verbrannter ${FN[f]}`, art: "Abfall", seltenheit: "anfaenger", bild: A + `fisch_${f}_verbrannt.webp`,
      text: "Schwarz bis auf die Gräten. Den will niemand essen." }; }
  GEGENSTAENDE.fischsuppe = { id: "fischsuppe", name: "Fischsuppe", art: "Essen", seltenheit: "gewoehnlich", bild: K + "fischsuppe.webp", trank: "fischsuppe",
    text: "Mühlbarsch, Wasser und Geduld. Heilt 6 Lebenspunkte und gibt 5 Minuten lang Defense +2." };
  GEGENSTAENDE.bauerneintopf = { id: "bauerneintopf", name: "Bauerneintopf", art: "Essen", seltenheit: "gewoehnlich", bild: K + "bauerneintopf.webp", trank: "bauerneintopf",
    text: "Kuhfleisch, Mehl und Wasser, lange auf dem Herd. Heilt 8 Lebenspunkte; 10 Minuten lang erholt sich die Ausdauer 25 % schneller." };
  GEGENSTAENDE.suppe_verbrannt = { id: "suppe_verbrannt", name: "Angebrannter Topf", art: "Abfall", seltenheit: "anfaenger", bild: K + "suppe_verbrannt.webp", text: "Am Boden klebt etwas Schwarzes. Es war einmal Essen." };
  GEGENSTAENDE.brot_verbrannt = { id: "brot_verbrannt", name: "Verbranntes Brot", art: "Abfall", seltenheit: "anfaenger", bild: K + "brot_verbrannt.webp", text: "Hart wie ein Stein und genauso schmackhaft." };
  GEGENSTAENDE.mehl = { id: "mehl", name: "Mehl", art: "Rohstoff", seltenheit: "anfaenger", stapel: 1000, bild: K + "mehl.webp", text: "Fein gemahlen in der Mühle im Osthof. Zum Backen und für den Eintopf." };
  GEGENSTAENDE.krug = { id: "krug", name: "Krug", art: "Werkzeug", seltenheit: "anfaenger", bild: K + "krug.webp", text: "Ein leerer Tonkrug. Am Brunnen füllst du ihn mit Wasser." };
  GEGENSTAENDE.krug_wasser = { id: "krug_wasser", name: "Krug mit Wasser", art: "Rohstoff", seltenheit: "anfaenger", bild: K + "krug_wasser.webp", text: "Frisches Brunnenwasser. Für Brot, Suppe und Eintopf." };
  /* Phase 3c B2 „Wasser auf die Mühle“ – Bilder vorläufig aus vorhandenen (Issue an Figuren) */
  GEGENSTAENDE.schuetztafel = { id: "schuetztafel", name: "Schütztafel", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/stamm_tanne.webp",
    text: "Zwei Tannenbohlen, verzapft und gewachst. Passt in einen Überlauf am Wehr von Weidenhain." };
  GEGENSTAENDE.eisenband = { id: "eisenband", name: "Eisenband", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, stapel: 100, bild: "img/objekte3d/skilling/erzeugnisse/barren_eisen.webp",
    text: "Ein geschmiedetes Band mit zwei Nagellöchern. Zwei halten eine Schütztafel im Wehr." };
  GEGENSTAENDE.hanftau = { id: "hanftau", name: "Hanftau", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/garn.webp",
    text: "Ein dickes Tau aus vier Strängen Garn. Für die obere Tafel – dort zieht das Wasser am stärksten." };
  GEGENSTAENDE.kuhfleisch = { id: "kuhfleisch", name: "Kuhfleisch", art: "Rohstoff", seltenheit: "anfaenger", bild: K + "kuhfleisch.webp", text: "Ein gutes Stück vom Rind. Roh nichts für den Magen – im Eintopf schon." }; }
/* Zwischenteile des Handwerks: ungespannte Bögen und Armbrustschäfte – an der Werkbank geschnitzt, im Rucksack mit einer Bogensehne zur Waffe (Bilder: werkzeug/zwischenteile_bilder.py) */
const ZW_STUFEN = ["_gewoehnlich", "", "_episch", "_legendaer", "_mythisch"];
export const ZWISCHEN_BOEGEN = ["jagdbogen" /* #221 Bugfix: Trainingsbogen auch im Rucksack (Messer + Eichenstamm) */, ...ZW_STUFEN.map((s) => "mondkurzbogen" + s), ...ZW_STUFEN.map((s) => "mondlangbogen" + s)], ZWISCHEN_ARMBRUESTE = ZW_STUFEN.map((s) => "sternarmbrust" + s);
/** Das Zwischenteil zu einer Fernkampfwaffe ("" = keins) */
export const zwischenteil = (g: string): string => (ZWISCHEN_BOEGEN.includes(g) ? "ungespannt_" + g : ZWISCHEN_ARMBRUESTE.includes(g) ? "schaft_" + g : "");
for (const g of [...ZWISCHEN_BOEGEN, ...ZWISCHEN_ARMBRUESTE]) { const W = GEGENSTAENDE[g]; if (!W) continue; const id = zwischenteil(g), bogen = id.startsWith("ungespannt_");
  GEGENSTAENDE[id] = { id, name: `${W.name} (u)` /* #221: kurz „(u)“ = ungespannt bzw. Schaft ohne Sehne */, art: "Rohstoff", seltenheit: W.seltenheit, bild: `img/objekte3d/skilling/erzeugnisse/${id}.webp`,
    text: bogen ? `Geschnitzt, aber noch ohne Sehne. Benutze eine Bogensehne darauf, dann wird daraus: ${W.name}.` : `Schaft und Bogenarme sind fertig, die Sehne fehlt. Benutze eine Bogensehne darauf, dann wird daraus: ${W.name}.` }; }
/* ───────── Ausrüstung (Vorgabe 23.11.2026): Stufen Training (Level 1), Einfach (10), Selten (20) ─────────
   Treffer und Abwehr rechnen Wurf = (Level + Stil + 8) × (Bonus + 64) – die Boni sind feste Tabellenwerte.
   Nahkampf: ein Angriffsbonus (der passende Angriffsstil der Waffe). Fernkampf: Bogen und Munition in einem (Pfeil-/Bolzenstärke in fernStaerke).
   Magie: der Zauber steckt im Stab (magieStaerke). Rüstung: Abwehr nah = Mittel aus Stich/Hieb/Wucht; Metall senkt Fernkampf- und Magie-Angriff.
   Anforderungen, Ticks und Reichweiten aus dem Balancing-Dokument. Höhere Stufen: Episch (35), Legendär (45), Mythisch (65). */
type Bal = { a?: [AnfSkill, number]; w?: Partial<WaffenWerte>; ab?: [number, number, number]; /** Angriffsboni der Rüstung: [Fernkampf, Magie] */ mal?: [number, number]; zweihand?: boolean };
/* Abzüge der Metallrüstung auf Fernkampf- und Magie-Angriff (Volle Helme, Plattenpanzer, Beinschienen, Kite-Schilde) */
const HELM: [number, number] = [-3, -6], PANZER: [number, number] = [-15, -30], BEINE: [number, number] = [-11, -21], KITE: [number, number] = [-2, -8];
const BALANCING: Record<string, Bal> = {
  /* Training (Level 1): Bronze-Säbel, Kurzbogen + Bronzepfeile, Luftstab, Bronze-Kiteschild, Lederwams, Zauberrobe */
  ritterschwert: { w: { geschick: 7, staerke: 6 } }, jagdbogen: { w: { fernAngriff: 8, fernStaerke: 7 } }, hirtenstab: { w: { genau: 10 } },
  rundschild: { ab: [6, 6, -1], mal: KITE }, lederpanzer: { ab: [9, 9, 4], mal: [2, -2] }, magiepanzer: { ab: [0, 0, 3], mal: [0, 3] }, trainingshose: { ab: [0, 0, 3], mal: [0, 3] },
  /* Nahkampf: Einfach (Level 10) / Selten (Level 20) – Langschwert, Dolch, Zweihänder, Streitkolben, Speer */
  eidschwert_gewoehnlich: { a: ["geschick", 10], w: { ticks: 3, reich: 1, geschick: 18, staerke: 16 } }, eidschwert: { a: ["geschick", 20], w: { ticks: 3, reich: 1, geschick: 22, staerke: 22 } },
  eiddolch_gewoehnlich: { a: ["geschick", 10], w: { ticks: 2, reich: 1, geschick: 13, staerke: 8 } }, eiddolch: { a: ["geschick", 20], w: { ticks: 2, reich: 1, geschick: 15, staerke: 11 } },
  eidzweihaender_gewoehnlich: { a: ["staerke", 10], w: { ticks: 4, reich: 1, geschick: 17, staerke: 30 }, zweihand: true }, eidzweihaender: { a: ["staerke", 20], w: { ticks: 4, reich: 1, geschick: 20, staerke: 44 }, zweihand: true },
  sternbrecher_gewoehnlich: { a: ["staerke", 10], w: { ticks: 3, reich: 1, geschick: 18, staerke: 23 } }, sternbrecher: { a: ["staerke", 20], w: { ticks: 3, reich: 1, geschick: 20, staerke: 37 } },
  sterndorn_gewoehnlich: { a: ["geschick", 10], w: { ticks: 4, reich: 2, geschick: 23, staerke: 30 }, ab: [5, 5, 0], zweihand: true }, sterndorn: { a: ["geschick", 20], w: { ticks: 4, reich: 2, geschick: 28, staerke: 44 }, ab: [7, 7, 0], zweihand: true },
  /* Fernkampf: Kurzbögen der Stufen Einfach/Selten mit Eisen-/Stahlpfeilen, Langbogen, Armbrust mit Bolzen */
  mondkurzbogen_gewoehnlich: { a: ["fernkampf", 10], w: { ticks: 3, reich: 5, fernAngriff: 14, fernStaerke: 16 } }, mondkurzbogen: { a: ["fernkampf", 20], w: { ticks: 3, reich: 5, fernAngriff: 20, fernStaerke: 22 } },
  mondlangbogen_gewoehnlich: { a: ["fernkampf", 10], w: { ticks: 5, reich: 7, fernAngriff: 18, fernStaerke: 27 } }, mondlangbogen: { a: ["fernkampf", 20], w: { ticks: 5, reich: 7, fernAngriff: 25, fernStaerke: 41 } },
  sternarmbrust_gewoehnlich: { a: ["fernkampf", 10], w: { ticks: 6, reich: 6, fernAngriff: 13, fernStaerke: 34 } }, sternarmbrust: { a: ["fernkampf", 20], w: { ticks: 6, reich: 6, fernAngriff: 19, fernStaerke: 54 } },
  /* Magie: Elementarstab; der eingebaute Zauber in der Magie-Stärke – Einfach trifft auf Magie 10 bis 4, Selten auf Magie 20 bis 8 */
  sternenszepter_gewoehnlich: { a: ["magie", 10], w: { ticks: 5, reich: 6, genau: 10, magieStaerke: 139 } }, sternenszepter: { a: ["magie", 20], w: { ticks: 5, reich: 6, genau: 12, magieStaerke: 153 } },
  /* Schilde und Metallrüstung: Einfach / Selten */
  sternenschild_gewoehnlich: { a: ["defense", 10], ab: [22, 22, -1], mal: KITE }, sternenschild: { a: ["defense", 20], ab: [25, 25, -1], mal: KITE },
  eisenwachthelm_gewoehnlich: { a: ["defense", 10], ab: [12, 12, -1], mal: HELM }, eisenwacht_gewoehnlich: { a: ["defense", 10], ab: [37, 40, -6], mal: PANZER }, eisenbeinschienen_gewoehnlich: { a: ["defense", 10], ab: [20, 20, -4], mal: BEINE },
  eisenwachthelm: { a: ["defense", 20], ab: [14, 14, -1], mal: HELM }, eisenwacht: { a: ["defense", 20], ab: [43, 44, -6], mal: PANZER }, eisenbeinschienen: { a: ["defense", 20], ab: [22, 22, -4], mal: BEINE },
  /* Jäger: Hartleder (Einfach) / Beschlagenes Leder (Selten) – Fernkampf-Angriff plus, Magie minus */
  jaegerkapuze: { a: ["defense", 10], ab: [6, 4, 4], mal: [2, -1] }, jaegerwams: { a: ["defense", 10], ab: [15, 15, 6], mal: [8, -4] }, jaegerhose: { a: ["defense", 10], ab: [4, 4, 2], mal: [4, -2] },
  jaegerkapuze_selten: { a: ["defense", 20], ab: [8, 8, 4], mal: [4, -1] }, jaegerwams_selten: { a: ["defense", 20], ab: [22, 25, 8], mal: [8, -4] }, jaegerhose_selten: { a: ["defense", 20], ab: [16, 16, 6], mal: [6, -5] },
  /* Magier: Zauberroben (Einfach) / leichte Gelehrtenroben (Selten) – Magie-Angriff und Magie-Abwehr */
  magierkapuze: { a: ["defense", 10], ab: [0, 0, 2], mal: [0, 2] }, magierrobe: { a: ["defense", 10], ab: [0, 0, 3], mal: [0, 3] }, magierrock: { a: ["defense", 10], ab: [0, 0, 2], mal: [0, 2] },
  magierkapuze_selten: { a: ["defense", 20], ab: [2, 2, 4], mal: [0, 4] }, magierrobe_selten: { a: ["defense", 20], ab: [6, 6, 12], mal: [0, 12] }, magierrock_selten: { a: ["defense", 20], ab: [4, 4, 8], mal: [0, 8] },
  /* ───── Episch (Level 35) · Legendär (Level 45) · Mythisch (Level 65) (Vorgabe 23.11.2026) ─────
     Nahkampf: Langschwert, Dolch, Zweihänder, Streitkolben, Speer. Fernkampf: Bögen und Armbrüste je Stufe mit Pfeilen bzw. Bolzen der gleichen Stufe.
     Magie: Stäbe mit steigender Genauigkeit je Stufe; die Zauberstärke steigt nur leicht (die Magie-Formel skaliert schon mit dem Level). Rüstung: Metall der drei höchsten Stufen, Leder-Sätze und Roben je Stufe. */
  eidschwert_episch: { a: ["geschick", 35], w: { ticks: 3, reich: 1, geschick: 29, staerke: 28 } }, eidschwert_legendaer: { a: ["geschick", 45], w: { ticks: 3, reich: 1, geschick: 38, staerke: 39 } }, eidschwert_mythisch: { a: ["geschick", 65], w: { ticks: 3, reich: 1, geschick: 69, staerke: 71 } },
  eiddolch_episch: { a: ["geschick", 35], w: { ticks: 2, reich: 1, geschick: 20, staerke: 14 } }, eiddolch_legendaer: { a: ["geschick", 45], w: { ticks: 2, reich: 1, geschick: 27, staerke: 20 } }, eiddolch_mythisch: { a: ["geschick", 65], w: { ticks: 2, reich: 1, geschick: 48, staerke: 37 } },
  eidzweihaender_episch: { a: ["staerke", 35], w: { ticks: 4, reich: 1, geschick: 28, staerke: 51 }, zweihand: true }, eidzweihaender_legendaer: { a: ["staerke", 45], w: { ticks: 4, reich: 1, geschick: 35, staerke: 72 }, zweihand: true }, eidzweihaender_mythisch: { a: ["staerke", 65], w: { ticks: 4, reich: 1, geschick: 55, staerke: 121 }, zweihand: true },
  sternbrecher_episch: { a: ["staerke", 35], w: { ticks: 3, reich: 1, geschick: 29, staerke: 44 } }, sternbrecher_legendaer: { a: ["staerke", 45], w: { ticks: 3, reich: 1, geschick: 34, staerke: 65 } }, sternbrecher_mythisch: { a: ["staerke", 65], w: { ticks: 3, reich: 1, geschick: 59, staerke: 107 } },
  sterndorn_episch: { a: ["geschick", 35], w: { ticks: 4, reich: 2, geschick: 36, staerke: 51 }, ab: [9, 9, 0], zweihand: true }, sterndorn_legendaer: { a: ["geschick", 45], w: { ticks: 4, reich: 2, geschick: 48, staerke: 72 }, ab: [12, 12, 0], zweihand: true }, sterndorn_mythisch: { a: ["geschick", 65], w: { ticks: 4, reich: 2, geschick: 86, staerke: 107 }, ab: [15, 15, 0], zweihand: true },
  mondkurzbogen_episch: { a: ["fernkampf", 35], w: { ticks: 3, reich: 5, fernAngriff: 29, fernStaerke: 31 } }, mondkurzbogen_legendaer: { a: ["fernkampf", 45], w: { ticks: 3, reich: 5, fernAngriff: 47, fernStaerke: 49 } }, mondkurzbogen_mythisch: { a: ["fernkampf", 65], w: { ticks: 3, reich: 5, fernAngriff: 69, fernStaerke: 60 } },
  mondlangbogen_episch: { a: ["fernkampf", 35], w: { ticks: 5, reich: 7, fernAngriff: 36, fernStaerke: 61 } }, mondlangbogen_legendaer: { a: ["fernkampf", 45], w: { ticks: 5, reich: 7, fernAngriff: 59, fernStaerke: 88 } }, mondlangbogen_mythisch: { a: ["fernkampf", 65], w: { ticks: 5, reich: 7, fernAngriff: 86, fernStaerke: 95 } },
  sternarmbrust_episch: { a: ["fernkampf", 35], w: { ticks: 6, reich: 6, fernAngriff: 23, fernStaerke: 75 } }, sternarmbrust_legendaer: { a: ["fernkampf", 45], w: { ticks: 6, reich: 6, fernAngriff: 38, fernStaerke: 115 } }, sternarmbrust_mythisch: { a: ["fernkampf", 65], w: { ticks: 6, reich: 6, fernAngriff: 55, fernStaerke: 122 } },
  sternenszepter_episch: { a: ["magie", 35], w: { ticks: 5, reich: 6, genau: 15, magieStaerke: 160 } }, sternenszepter_legendaer: { a: ["magie", 45], w: { ticks: 5, reich: 6, genau: 20, magieStaerke: 167 } }, sternenszepter_mythisch: { a: ["magie", 65], w: { ticks: 5, reich: 6, genau: 25, magieStaerke: 181 } },
  sternenschild_episch: { a: ["defense", 35], ab: [32, 32, -1], mal: KITE }, sternenschild_legendaer: { a: ["defense", 45], ab: [46, 46, -1], mal: KITE }, sternenschild_mythisch: { a: ["defense", 65], ab: [59, 60, 0], mal: KITE },
  eisenwachthelm_episch: { a: ["defense", 35], ab: [19, 19, -1], mal: HELM }, eisenwacht_episch: { a: ["defense", 35], ab: [61, 63, -6], mal: PANZER }, eisenbeinschienen_episch: { a: ["defense", 35], ab: [31, 31, -4], mal: BEINE },
  eisenwachthelm_legendaer: { a: ["defense", 45], ab: [30, 30, -1], mal: HELM }, eisenwacht_legendaer: { a: ["defense", 45], ab: [78, 80, -6], mal: PANZER }, eisenbeinschienen_legendaer: { a: ["defense", 45], ab: [49, 49, -4], mal: BEINE },
  eisenwachthelm_mythisch: { a: ["defense", 65], ab: [45, 46, -1], mal: HELM }, eisenwacht_mythisch: { a: ["defense", 65], ab: [104, 106, -6], mal: PANZER }, eisenbeinschienen_mythisch: { a: ["defense", 65], ab: [66, 66, -4], mal: BEINE },
  jaegerkapuze_episch: { a: ["defense", 35], ab: [10, 10, 7], mal: [4, -1] }, jaegerwams_episch: { a: ["defense", 35], ab: [36, 37, 28], mal: [15, -15] }, jaegerhose_episch: { a: ["defense", 35], ab: [21, 21, 12], mal: [8, -10] },
  jaegerkapuze_legendaer: { a: ["defense", 45], ab: [12, 12, 9], mal: [6, -1] }, jaegerwams_legendaer: { a: ["defense", 45], ab: [46, 46, 46], mal: [20, -15] }, jaegerhose_legendaer: { a: ["defense", 45], ab: [23, 23, 16], mal: [11, -10] },
  jaegerkapuze_mythisch: { a: ["defense", 65], ab: [14, 14, 12], mal: [10, -1] }, jaegerwams_mythisch: { a: ["defense", 65], ab: [62, 63, 57], mal: [30, -15] }, jaegerhose_mythisch: { a: ["defense", 65], ab: [29, 31, 28], mal: [17, -10] },
  magierkapuze_episch: { a: ["defense", 35], ab: [0, 0, 4], mal: [0, 4] }, magierrobe_episch: { a: ["defense", 35], ab: [0, 0, 20], mal: [0, 20] }, magierrock_episch: { a: ["defense", 35], ab: [0, 0, 15], mal: [0, 15] },
  magierkapuze_legendaer: { a: ["defense", 45], ab: [5, 5, 6], mal: [0, 6] }, magierrobe_legendaer: { a: ["defense", 45], ab: [9, 9, 22], mal: [0, 22] }, magierrock_legendaer: { a: ["defense", 45], ab: [7, 7, 17], mal: [0, 17] },
  magierkapuze_mythisch: { a: ["defense", 65], ab: [11, 11, 6], mal: [0, 6] }, magierrobe_mythisch: { a: ["defense", 65], ab: [35, 35, 30], mal: [0, 30] }, magierrock_mythisch: { a: ["defense", 65], ab: [23, 23, 22], mal: [0, 22] },
};
for (const [id, b] of Object.entries(BALANCING)) { const G = GEGENSTAENDE[id]; if (!G) continue;
  if (b.a) G.anforderung = { skill: b.a[0], level: b.a[1] }; if (b.w && G.waffe) G.waffe = { ...G.waffe, ...b.w }; if (b.ab) G.abwehr = { nah: b.ab[0], fern: b.ab[1], magie: b.ab[2] }; if (b.zweihand) G.zweihand = true;
  if (b.mal) G.bonus = { ...G.bonus, ...(b.mal[0] ? { fernAngriff: b.mal[0] } : {}), ...(b.mal[1] ? { genau: b.mal[1] } : {}) }; }
/* Bögen (Kurz-, Lang-, Jagdbogen …) brauchen beide Hände: kein Schild dazu – beim Anlegen geht die Nebenhand in den Rucksack (25.11.2026) */
for (const G of Object.values(GEGENSTAENDE)) if (G.platz === "waffe" && /bogen/i.test(G.art || "") && !/armbrust/i.test(G.art || "")) G.zweihand = true;
/* Angriffstakt je Waffenart in Ticks (26.11.2026, Vorgabe): gilt für alle Seltenheitsstufen. Der Stil „Schnell“ zieht davon wie bisher 1 Tick ab. */
const TAKT_JE_ART: [RegExp, number][] = [[/^(hirtenstab|sternenszepter)/, 5], [/^(ritterschwert|eidschwert)/, 4], [/^waldsaebel/, 3], [/^eiddolch/, 3], [/^eidzweihaender/, 5], [/^sterndorn/, 5] /* Speer wie der Zweihänder (Balance 18.12.: 7 → 5) */,
  [/^sternbrecher/, 5], [/^(jagdbogen|mondkurzbogen)/, 4], [/^mondlangbogen/, 5] /* Balance 18.12.: 6 → 5 */, [/^sternarmbrust/, 6]];
for (const G of Object.values(GEGENSTAENDE)) { if (!G.waffe) continue; const t = TAKT_JE_ART.find(([r]) => r.test(G.id)); if (t) G.waffe = { ...G.waffe, ticks: t[1] }; }
/* Beil und Spitzhacke (26.11.2026, Vorgabe): Kampfwerte wie der Dolch eine Stufe darunter (Selten = Dolch Gewöhnlich …), immer 5 Ticks.
   Training: die halben Werte des Trainingsschwerts. Gewöhnlich: darunter gibt es keinen Dolch – dort die Werte des Trainingsschwerts. */
{ const W = (id: string) => GEGENSTAENDE[id] && GEGENSTAENDE[id].waffe, halb = (n: number) => Math.round(n / 2), T = W("ritterschwert");
  const vorlage: Record<string, { geschick: number; staerke: number } | undefined> = { training: T && { geschick: halb(T.geschick ?? 0), staerke: halb(T.staerke ?? 0) }, einfach: T && { geschick: T.geschick ?? 0, staerke: T.staerke ?? 0 },
    selten: W("eiddolch_gewoehnlich") as never, episch: W("eiddolch") as never, legendaer: W("eiddolch_episch") as never, mythisch: W("eiddolch_legendaer") as never };
  for (const G of Object.values(GEGENSTAENDE)) { const m = /^(holzbeil|spitzhacke)_(training|einfach|selten|episch|legendaer|mythisch)$/.exec(G.id), v = m && vorlage[m[2]]; if (!m || !v || !G.waffe) continue;
    G.waffe = { ...G.waffe, ticks: 5, geschick: v.geschick, staerke: v.staerke }; } }
/** Darf ein Held mit diesen Skill-Leveln den Gegenstand anlegen? Zurück: Fehlertext oder null */
export function anforderungFehlt(G: Gegenstand, level: (s: AnfSkill) => number): string | null {
  const a = G.anforderung; return a && level(a.skill) < a.level ? `Dafür brauchst du ${ANF_NAME[a.skill]} ${a.level} (du hast ${level(a.skill)}).` : null; }
/** Die Gegenstände, mit denen ein neuer Held beginnt (nach der Startwaffe) */
export function startAusruestung(w: Startwaffe): Partial<Record<Platz, string>> {
  return w === "schwert" ? { waffe: "ritterschwert", nebenhand: "rundschild" } : w === "bogen" ? { waffe: "jagdbogen", brust: "lederpanzer" } : { waffe: "hirtenstab", beine: "trainingshose" };
}
export const RUCKSACK_PLAETZE = 24;
/** Daten je Exemplar (Phase 5a): ladungen = Ladungen einer Waffe (Splitterbinden, Phase 5b); gebunden = Questlohn, gehört dem Spieler (nicht handelbar, #65) */
export interface Daten { /** Etappe 1: Reise-Schmuck (Amulett der Wacht) – übrige Ladungen; fehlt = voll (shared/schmuck.ts) */ reise?: number; /** 16.12.: fehlt = leer, ab 1 Ladung nicht handelbar; frei: altes Stück mit Bestandsschutz (handelbar, bis es geladen oder benutzt wird) */ frei?: boolean; ladungen?: number; gebunden?: boolean; /** Etappe 1 (Entwurf, shared/lagerschein.ts): ein Lagerschein – stapelt in einem Fach, ist nicht benutzbar, an der Bank einzulösen */ schein?: boolean; /** #180: Art der Ladung (fehlt: Splitter; „gruen“: Treffer heilen selten 1 LP) – geht mit der letzten Ladung */ ladungArt?: LadungArt }
/** #180: Arten der Waffenladung außer der gewöhnlichen (Splitter) */
export type LadungArt = "gruen";
/** #180 Grüne Ladung: so oft heilt ein Treffer, und so viel */
export const GRUENE_LADUNG = { chance: 0.1, heilt: 1 };
/** Ein Rucksackfach: eine Gegenstands-id oder ein Stapel { g, n }, mit Daten { g, n, d } (stapeln nur mit gleichen Daten; Geladenes nie) */
export type Fach = string | { g: string; n: number; d?: Daten };
export const fachG = (f: Fach): string => (typeof f === "string" ? f : f.g);
export const fachN = (f: Fach): number => (typeof f === "string" ? 1 : f.n);
export const fachD = (f: Fach): Daten | undefined => (typeof f === "string" ? undefined : f.d);
/** Daten aus unbekannter Quelle prüfen (Speicherstand, Bank, Boden): nur bekannte Felder, Ladungen 1 … 1000; leer = undefined */
export function datenPruefen(roh: unknown): Daten | undefined { if (!roh || typeof roh !== "object") return undefined; const o = roh as Record<string, unknown>, d: Daten = {};
  const l = Math.floor(Number(o.ladungen)); if (l > 0) { d.ladungen = Math.min(1000, l); if (o.ladungArt === "gruen") d.ladungArt = "gruen"; /* #180 */ } if (o.gebunden === true) d.gebunden = true; if (o.schein === true) d.schein = true; { const r = Math.floor(Number(o.reise)); if (Number.isFinite(r) && r >= 1 && r < 1000) d.reise = r; if (o.frei === true && d.reise) d.frei = true; } /* 16.12.: 0 Ladungen = ohne Merker (leer) */ return Object.keys(d).length ? d : undefined; }
/** Gleiche Daten (beide ohne = gleich) */
export const datenGleich = (a?: Daten, b?: Daten): boolean => (a?.ladungen || 0) === (b?.ladungen || 0) && Boolean(a?.gebunden) === Boolean(b?.gebunden) && (a?.ladungArt || "") === (b?.ladungArt || "") && Boolean(a?.schein) === Boolean(b?.schein) && a?.reise === b?.reise && Boolean(a?.frei) === Boolean(b?.frei);
/** Geladen (Splitterbinden): Ladungen > 0 */
export const geladen = (d?: Daten): boolean => Boolean(d && d.ladungen && d.ladungen > 0);
/** Darf das gehandelt werden? Nicht: Questgegenstände (untauschbar), gebundener Questlohn, geladene Waffen */
export const handelbar = (g: string, d?: Daten): boolean => Boolean(GEGENSTAENDE[g]) && !GEGENSTAENDE[g].untauschbar && !(d && (d.gebunden || geladen(d) || (typeof d.reise === "number" && d.reise > 0 && !d.frei))); /* Reise-Schmuck geladen: nicht handelbar (Nutzer 16.12.; „frei“: altes Stück mit Bestandsschutz) */
/** Darf das auf den Boden? Geladene Waffen nicht (Kanon) */
export const ablegbar = (_g: string, d?: Daten): boolean => !geladen(d);
/** Name zum Anzeigen: geladene Waffen heißen „… (s)“ */
export const anzeigeName = (g: string, d?: Daten): string => (d && d.schein ? "Lagerschein: " : "") + (GEGENSTAENDE[g] ? GEGENSTAENDE[g].name : g) + (geladen(d) ? " (s)" : "");

/* ---------- Verbrauchsgegenstände (Tränke) ----------
 * Noch nicht im Rucksack und noch ohne Wirkung im Kampf: das Leben im Kampf rechnet der Spielserver (shared/sim.ts) – das Trinken braucht dort einen eigenen Befehl.
 * Hier stehen schon Werte, Text und Modell (img/objekte3d, fabrik/drehobjekt.py: schwebt und dreht sich, Animation „drehen“). */
/** Verbrauchsgegenstand. stapelbar: mehrere liegen in einem Rucksackfeld (false = jeder belegt ein eigenes Feld). Heilung nie über das maximale Leben hinaus */
export interface Verbrauch { id: string; name: string; art: string; seltenheit: Seltenheit; heilt: { fest: number; anteil: number }; /** Wirkung beim Essen (shared/wirkungen.ts) */ wirkung?: string;
  /** Kräuterkunde (#133): Ausdauer sofort + so viele Prozent · kostet so viele LP beim Trinken (Nebenwirkung) · hebt Trank-Nebenwirkungen auf · gibt das leere Fläschchen zurück */
  ausdauer?: number; kostet?: number; nebenAuf?: boolean; flaeschchen?: boolean; stapelbar: boolean; modell: string; werte: [string, string][]; text: string }
export const VERBRAUCH: Record<string, Verbrauch> = {
  apfel: { id: "apfel", name: "Apfel", art: "Essen", seltenheit: "anfaenger", heilt: { fest: 2, anteil: 0 }, stapelbar: true, modell: "",
    werte: [["Heilung", "2 (nicht über das maximale Leben)"], ["Stapelbar", "ja"]], text: "Ein Apfel aus Gisberts Obstwiesen." },
  kleiner_heiltrank: { id: "kleiner_heiltrank", name: "Kleiner Heiltrank", art: "Trank", seltenheit: "gewoehnlich", heilt: { fest: 5, anteil: 0 }, stapelbar: false, modell: "img/objekte3d/heiltrank-klein.glb",
    werte: [["Heilung", "5 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]],
    text: "Ein Fläschchen grüner Kräutersud. Lindert Kratzer – für mehr reicht es nicht." },
  brot: { id: "brot", name: "Brot", art: "Essen", seltenheit: "anfaenger", heilt: { fest: 4, anteil: 0 }, stapelbar: false, modell: "",
    werte: [["Heilung", "4 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]],
    text: "Ein runder Laib aus Gretes Ofen, die Kruste noch warm." },
  fisch_bachling_gebraten: { id: "fisch_bachling_gebraten", name: "Gebratener Bachling", art: "Essen", seltenheit: "anfaenger", heilt: { fest: 3, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "3 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Knusprig gebraten." },
  fisch_muehlbarsch_gebraten: { id: "fisch_muehlbarsch_gebraten", name: "Gebratener Mühlbarsch", art: "Essen", seltenheit: "anfaenger", heilt: { fest: 5, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "5 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Knusprig gebraten." },
  fisch_moorhecht_gebraten: { id: "fisch_moorhecht_gebraten", name: "Moorhecht am Spieß", art: "Essen", seltenheit: "anfaenger", heilt: { fest: 7, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "7 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Knusprig gebraten." },
  fischsuppe: { id: "fischsuppe", name: "Fischsuppe", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 6, anteil: 0 }, stapelbar: false, modell: "", wirkung: "fischsuppe",
    werte: [["Heilung", "6 (nicht über das maximale Leben)"], ["Wirkung", "Defense +2 für 5 Minuten (ersetzt anderes Essen)"], ["Stapelbar", "nein"]], text: "Mühlbarsch, Wasser und Geduld." },
  bauerneintopf: { id: "bauerneintopf", name: "Bauerneintopf", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 8, anteil: 0 }, stapelbar: false, modell: "", wirkung: "bauerneintopf",
    werte: [["Heilung", "8 (nicht über das maximale Leben)"], ["Wirkung", "Ausdauer erholt sich 10 Minuten lang 25 % schneller (ersetzt anderes Essen)"], ["Stapelbar", "nein"]], text: "Kuhfleisch, Mehl und Wasser." },
  heiltrank: { id: "heiltrank", name: "Heiltrank", art: "Trank", seltenheit: "gewoehnlich", heilt: { fest: 10, anteil: 0.05 }, stapelbar: true, modell: "img/objekte3d/heiltrank.glb",
    werte: [["Heilung", "10 + 5 % des maximalen Lebens (nicht darüber)"], ["Stapelbar", "ja"]],
    text: "Ein rotes Elixier in bauchiger Flasche, mit dem Kreuz der Heiler auf dem Beschlag. Schließt Wunden, ersetzt aber keinen Rückzug." },
};
/* ---------- Rohstoffe (Beute, Sammeln) ----------
 * Noch nicht im Rucksack und noch ohne Beute-Tabelle: was ein Gegner fallen lässt, entscheidet der Spielserver (shared/sim.ts).
 * modell: liegt am Boden (img/objekte3d), ohne Animation. */
export interface Rohstoff { id: string; name: string; art: string; seltenheit: Seltenheit; stapelbar: boolean; modell: string; quelle: string; werte: [string, string][]; text: string }
export const ROHSTOFFE: Record<string, Rohstoff> = {
  kuhhaut: { id: "kuhhaut", name: "Kuhhaut", art: "Rohstoff", seltenheit: "gewoehnlich", stapelbar: true, modell: "img/objekte3d/kuhhaut.glb", quelle: "Beute der Kuh",
    werte: [["Verwendung", "Handwerk (Leder)"], ["Stapelbar", "ja"]],
    text: "Ein Fell mit kastanienbraunen Flecken, noch ungegerbt. Beim Gerber wird daraus Leder." },
};
/** Wie viel ein Trank heilt, bei diesem maximalen Leben (gerundet) */
export const trankHeilung = (v: Verbrauch, maxLp: number) => Math.round(v.heilt.fest + v.heilt.anteil * maxLp);
/** Wie viel ein Trank bei diesem Leben tatsächlich heilt: nie über das maximale Leben hinaus (kein Überheilen) */
export const trankHeilungBei = (v: Verbrauch, lp: number, maxLp: number) => Math.max(0, Math.min(trankHeilung(v, maxLp), maxLp - lp));

/* ───────── Phase 6 (#17, #18, #26): Beute des Rabenordens – Bilder img/objekte3d/beute/symbole/ (Figuren #20) ───────── */
{ const B = "img/objekte3d/beute/symbole/";
  GEGENSTAENDE.rabenfedern = { id: "rabenfedern", name: "Rabenfedern", art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, bild: B + "rabenfedern.webp",
    text: "Schwarze Federn, länger als eine Hand, mit violettem Schimmer. Am Bindestein werden 25 davon mit 50 Splittern zu einem Federsiegel." };
  GEGENSTAENDE.federsiegel = { id: "federsiegel", name: "Federsiegel", art: "Splitterbinden", seltenheit: "selten", stapel: 100, bild: B + "federsiegel.webp",
    text: "Ein Siegel aus gepressten Rabenfedern um einen Splitter. Der Altar vor dem Thronsaal verlangt eines – für jeden Versuch." };
  GEGENSTAENDE.splitterkern = { id: "splitterkern", name: "Splitterkern", art: "Splitterbinden", seltenheit: "episch", bild: B + "splitterkern.webp",
    text: "Das pochende Herz eines großen Splitters. Am Bindestein in den Wegstein gesetzt, fasst er 200 statt 100 Ladungen – einmal je Held." };
  GEGENSTAENDE.rabenschwinge = { id: "rabenschwinge", name: "Rabenschwinge", platz: "waffe", art: "Einhandschwert", seltenheit: "episch", ebenen: ["waffe.eidschwert"], bild: B + "rabenschwinge.webp",
    anforderung: { skill: "geschick", level: 35 }, waffe: { art: "nah", ticks: 4, reich: 1, geschick: 29, staerke: 16 } /* Nischenwaffen 18.12.: ~−7 % ggü. epischem Schwert (mit Takt 3 nicht erreichbar), Vorteil über die Passive */, abwehr: { nah: 0, fern: 0, magie: 12 },
    text: "Eine Klinge, schwarz wie eine Feder, aus dem Hort des Obersten Rabenpriesters. Sie fängt Zauber, als wären sie Wind." };
  GEGENSTAENDE.rabenkueken = { id: "rabenkueken", name: "Raveolo", art: "Sammelstück", seltenheit: "legendaer", bild: B + "rabenkueken.webp",
    text: "Ein winziger Rabe mit viel zu großen Augen. Er hat sich dich ausgesucht – ein Andenken, kein Begleiter. Den lebenden Raben bewacht der Oberste Rabenpriester." };
  /* C1 „Schwarze Federn“ (quest_c1.ts), Meilerpech auch für D1 „Die Fährkette“: Questgegenstände, Bilder aus dem Bestand */
  GEGENSTAENDE.meilerpech = { id: "meilerpech", name: "Meilerpech", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/kohle.webp",
    text: "Ein Topf schwarzes Pech aus Köhler Ulfs Meiler, noch warm. Es dichtet Fugen, Planken und Ketten – und klebt an allem." };
  GEGENSTAENDE.novizenkapuze = { id: "novizenkapuze", name: "Novizenkapuze", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: B + "rabenfedern.webp",
    text: "Eine Kapuze aus schwarzen Federn, sorgfältig vernäht. Innen ist ein Zeichen eingestickt: ein Rabe über einem Kreis aus Steinen." };
  GEGENSTAENDE.brueckenplanke = { id: "brueckenplanke", name: "Brückenplanke", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 8, bild: "img/objekte3d/skilling/erzeugnisse/stamm_moorweide.webp",
    text: "Eine dicke Planke aus Moorweide, an Harms Werkbank geschnitten. Für die alte Brücke nach Aschenwerth." };
  /* C3 „Der Oberste Rabenpriester“: Schlüssel des Kerkermeisters, Heddas Moorwasser – erst an der Linde geweiht trübt es das Splitterbecken */
  GEGENSTAENDE.kerkerschluessel = { id: "kerkerschluessel", name: "Kerkerschlüssel", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: B + "schluesselbund.webp",
    text: "Ein schwerer Ring mit vier rostigen Schlüsseln, einer für jeden Käfig im Kerker des Rabengrunds." };
  GEGENSTAENDE.moorwasser = { id: "moorwasser", name: "Moorwasser", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/kraeuterkunde/symbole/trueber_sud.webp",
    text: "Eine Phiole braunes Wasser aus Heddas Moor. Es riecht nach Torf. Hedda sagt, es muss erst an der Linde geweiht werden." };
  GEGENSTAENDE.moorwasser_geweiht = { id: "moorwasser_geweiht", name: "Geweihtes Moorwasser", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: "img/objekte3d/kraeuterkunde/symbole/lindentau_stark.webp",
    text: "Das Moorwasser ist klar geworden und leuchtet schwach grün, wie das Licht unter der Linde. Es trübt das Splitterbecken." }; }

/* ───────── #151 Waffen der Stufe 70 (doku/konzepte/waffen-70.md, Entscheidung des Nutzers): Echoschneide, Seelenbogen, Seelenfokus ─────────
   Mythisch mit Anforderung 70 (Rahmen wie Mythisch). Am Bindestein mit 1 Splitter je Ladung laden (höchstens 1.000), Laden bindet die Waffe, jeder Angriff kostet 1 Ladung;
   solange Ladung da ist: 15 % je Treffer die Passive (sim.ts treffen). Geladen wirkt nur die Passive (kein × 1,1 wie bei den anderen geladenen Waffen).
   Herkunft: nur das Minispiel Rissgrube (später, Entscheidung des Nutzers 27.11.2026) – vorbereitet in STUFE70_BEUTE, noch in keiner Drop-Tabelle. Modelle aus den Vorlagen des Nutzers (Figuren d50193d6e): Teile waffe.<name>, Bilder img/objekte3d/ausruestung/stufe70/. */
export type PassivId = "nachhall" | "seelenzug" | "seelenbrand";
export interface Passiv { id: PassivId; name: string; chance: number; text: string }
export const PASSIVE: Record<PassivId, Passiv> = {
  nachhall: { id: "nachhall", name: "Nachhall", chance: 0.15, text: "Der Schlag trifft ein zweites Mal mit halbem Schaden." },
  seelenzug: { id: "seelenzug", name: "Seelenzug", chance: 0.15, text: "Ein Viertel des Schadens heilt dich." },
  seelenbrand: { id: "seelenbrand", name: "Seelenbrand", chance: 0.15, text: "Das Ziel brennt 6 s: alle 2 s 3 Schaden." },
};
/** Seelenbrand: Schaden je Sekunde und Dauer (der Dauerschaden der Simulation zahlt in Stößen zu 3 aus – alle 2 s) */
export const SEELENBRAND = { jeSek: 1.5, dauer: 6 };
export const WAFFEN_STUFE70 = ["echoschneide", "seelenbogen", "seelenfokus"];
{ const B = "img/objekte3d/ausruestung/stufe70/", T = "Mit Splittern geladen erwacht in ihr eine Kraft – solange die Ladung reicht.";
  GEGENSTAENDE.echoschneide = { id: "echoschneide", name: "Echoschneide", platz: "waffe", art: "Einhandschwert", seltenheit: "mythisch", ebenen: ["waffe.echoschneide"], bild: B + "echoschneide.webp",
    anforderung: { skill: "geschick", level: 70 }, waffe: { art: "nah", ticks: 3, reich: 1, geschick: 64, staerke: 51 } /* Nischenwaffen 18.12.: ~+18 % ggü. mythischem Schwert, Passive obendrauf */, passiv: PASSIVE.nachhall,
    text: "Eine Klinge, die nachklingt. Jeder Hieb hallt in ihr wider. " + T };
  GEGENSTAENDE.seelenbogen = { id: "seelenbogen", name: "Seelenbogen", platz: "waffe", art: "Kurzbogen", seltenheit: "mythisch", ebenen: ["waffe.seelenbogen"], bild: B + "seelenbogen.webp", zweihand: true,
    anforderung: { skill: "fernkampf", level: 70 }, waffe: { art: "fern", ticks: 4, reich: 5, flug: 18, fernAngriff: 74, fernStaerke: 75 } /* Nischenwaffen 18.12.: ~+17 % ggü. mythischem Kurzbogen, Passive obendrauf */, passiv: PASSIVE.seelenzug,
    text: "Die Sehne summt wie ein Atemzug. Was der Pfeil nimmt, gibt er dem Schützen zurück. " + T };
  GEGENSTAENDE.seelenfokus = { id: "seelenfokus", name: "Seelenfokus", platz: "waffe", art: "Stab", seltenheit: "mythisch", ebenen: ["waffe.seelenfokus"], bild: B + "seelenfokus.webp", zweihand: true /* Zweihand-Stab (Figuren) */,
    anforderung: { skill: "magie", level: 70 }, waffe: { art: "magie", ticks: 5, reich: 6, flug: 13, genau: 30, magieStaerke: 188 }, passiv: PASSIVE.seelenbrand,
    text: "Ein Stab mit einem Herz aus kaltem Feuer. Wen er trifft, der brennt von innen. " + T }; }
/* ───────── #160 (Block H): Rüstung der Stufe 70 – je Hüter der Hochlande ein Satz (doku/konzepte/phase-11.md, Richtwerte aus gipfelgericht.md) ─────────
   Anforderung Defense 70; Entscheidung des Nutzers (27.11.): defensiv etwa 85 % von Mythisch, dafür Angriffsboni in den Teilen, kein Set-Bonus, kein Schild –
   Löwenwacht (Nahkampf, Kennungen steinvogt_*) +2/+3/+3 Stärke, Sturmfeder +2/+3/+3 Fernkampf-Stärke, Frostschleier +1/+2/+2 % Magieschaden (neu, kampfwerte.ts). Nur aus der starken Fassung der Hüter (HUETER_BEUTE in shared/bosse.ts, insgesamt 1 : 75 je Sieg), handelbar.
   Teile und Rucksackbilder von Figuren (#159, abe4736cc: img/figuren-echt3d/<figur>.teile/<ebene>.glb, img/objekte3d/ausruestung/stufe70/<ebene>.webp). Namen sind Vorschläge. */
export const RUESTUNG_STUFE70: Record<"steinvogt" | "sturmfeder" | "frostschleier", string[]> = {
  steinvogt: ["steinvogt_helm", "steinvogt_platte", "steinvogt_beinschienen"],
  sturmfeder: ["sturmfeder_haube", "sturmfeder_wams", "sturmfeder_hose"],
  frostschleier: ["frostschleier_kapuze", "frostschleier_robe", "frostschleier_rock"] };
{ const EBENE70: Record<string, string> = { steinvogt_helm: "kopf.helm.steinvogt", steinvogt_platte: "ruestung.brust.steinvogt", steinvogt_beinschienen: "ruestung.beine.steinvogt",
    sturmfeder_haube: "kopf.helm.sturmfeder", sturmfeder_wams: "ruestung.brust.sturmfeder", sturmfeder_hose: "ruestung.beine.sturmfeder",
    frostschleier_kapuze: "kopf.helm.frostschleier", frostschleier_robe: "ruestung.brust.frostschleier", frostschleier_rock: "ruestung.beine.frostschleier" };
  const T = (id: string, name: string, platz: Platz, art: string, vorbild: string, ab: [number, number, number], bonus: Gegenstand["bonus"], text: string, gruppe: "nahkampf" | "fernkampf" | "magie") => {
    const V = GEGENSTAENDE[vorbild], ebene = EBENE70[id]; /* #159: eigene Teile von Figuren (abe4736cc); sonst die mythischen */
    GEGENSTAENDE[id] = { id, name, platz, art, seltenheit: "mythisch", ebenen: ebene ? [ebene] : V ? V.ebenen : [], ...(ebene ? { bild: "img/objekte3d/ausruestung/stufe70/" + ebene + ".webp" } : V && V.bild ? { bild: V.bild } : {}), anforderung: { skill: "defense", level: 70 },
      abwehr: { nah: ab[0], fern: ab[1], magie: ab[2] }, bonus, text }; RUESTUNGSGRUPPE[id] = gruppe; };
  const S = "Teil der Löwenwacht. Die Rüstung eines Wacht-Champions, den Grumhold vor Jahrhunderten zerschlug – er bewacht sie mit dem Kern.", F = "Teil der Sturmfeder – aus dem Horst der Sturmschwinge.", E = "Teil des Frostschleiers – kalt wie der Atem der Frostwitwe.";
  /* Balance 18.12.: Sturmfeder und Frostschleier mit denselben Faktoren wie Jäger- bzw. Magierkleidung, damit sie bei etwa 85 % von Mythisch bleiben */
  /* Entscheidung des Nutzers (27.11.): defensiv etwa 85 % von Mythisch, dafür Angriffsboni in den Teilen (+8 Stärke / +8 Fernkampf-Stärke / +5 % Magieschaden je Satz); Treffer-Boni und Abzüge wie Mythisch */
  T("steinvogt_helm", "Löwenwacht-Helm", "kopf", "Schwere Rüstung", "eisenwachthelm_mythisch", [38, 39, -1], { fernAngriff: -3, genau: -6, staerke: 2 }, "Ein Helm mit Löwenkopf und Lorbeer, schwer wie ein Fels. " + S, "nahkampf");
  T("steinvogt_platte", "Löwenwacht-Harnisch", "brust", "Schwere Rüstung", "eisenwacht_mythisch", [88, 90, -6], { fernAngriff: -15, genau: -30, staerke: 3 }, "Ein Harnisch mit Löwenköpfen auf den Schultern, darüber ein roter Umhang. " + S, "nahkampf");
  T("steinvogt_beinschienen", "Löwenwacht-Beinschutz", "beine", "Schwere Rüstung", "eisenbeinschienen_mythisch", [56, 56, -4], { fernAngriff: -11, genau: -21, staerke: 3 }, "Beinschutz mit goldenem Lorbeer. " + S, "nahkampf");
  T("sturmfeder_haube", "Sturmfeder-Haube", "kopf", "Leichte Rüstung", "jaegerkapuze_mythisch", [12, 12, 9], { fernAngriff: 10, genau: -1, fernStaerke: 2 }, "Leder mit grauen Schwungfedern, leicht wie ein Windstoß. " + F, "fernkampf");
  T("sturmfeder_wams", "Sturmfeder-Wams", "brust", "Leichte Rüstung", "jaegerwams_mythisch", [53, 54, 48], { fernAngriff: 30, genau: -15, fernStaerke: 3 }, "Federn in Lagen, die jeden Windhauch spüren. " + F, "fernkampf");
  T("sturmfeder_hose", "Sturmfeder-Hose", "beine", "Leichte Rüstung", "jaegerhose_mythisch", [24, 26, 23], { fernAngriff: 17, genau: -10, fernStaerke: 3 }, "Gehärtetes Leder, gesäumt mit Sturmfedern. " + F, "fernkampf");
  T("frostschleier_kapuze", "Frostschleier-Kapuze", "kopf", "Stoffrüstung", "magierkapuze_mythisch", [9, 9, 5], { genau: 6, magieSchaden: 1 }, "Ein Schleier aus Eisfäden, der nie taut. " + E, "magie");
  T("frostschleier_robe", "Frostschleier-Robe", "brust", "Stoffrüstung", "magierrobe_mythisch", [30, 30, 26], { genau: 30, magieSchaden: 2 }, "Eine Robe, auf der Raureif wächst. " + E, "magie");
  T("frostschleier_rock", "Frostschleier-Rock", "beine", "Stoffrüstung", "magierrock_mythisch", [20, 20, 19], { genau: 22, magieSchaden: 2 }, "Weißer Stoff, schwer wie Schnee. " + E, "magie"); }

/* Glutsteinschild (Entscheidung des Nutzers, 27.11.): seltener Schild, Defense 40, als einziger Schild mit Angriffsboni (+5 Geschick, +3 Stärke), handelbar.
   Nur von der Sandmutter in der starken Fassung (nach F3), etwa 1 : 100 je Sieg (config.ts). Modell von Figuren (#165, e94e69282): Ebene schild.glutstein. */
GEGENSTAENDE.glutsteinschild = { id: "glutsteinschild", name: "Glutsteinschild", platz: "nebenhand", art: "Schild", seltenheit: "selten", ebenen: ["schild.glutstein"],
  bild: "img/objekte3d/ausruestung/stufe40/schild.glutstein.webp", anforderung: { skill: "defense", level: 40 }, abwehr: { nah: 34, fern: 34, magie: -1 }, bonus: { geschick: 5, staerke: 3 },
  text: "Ein Schild aus Glutstein, in dem noch die Hitze des Tempels glimmt. Er schützt – und er treibt den Arm nach vorn." };
/* Etappe 1 (Nutzer 02.12.): Amulett der Wacht – Reise-Schmuck, ENTWEDER Teleport ODER Boni, daher keine Werte. 5 Ladungen (shared/schmuck.ts),
   Ziele Graufurt, Grauwacht, Passwacht. Nur als Drop (Quelle folgt), Aufladen am Bindestein (handwerk.ts). Sichtbar erst mit dem Etappe-1-Schalter. */
GEGENSTAENDE.amulett_der_wacht = { id: "amulett_der_wacht", name: "Amulett der Wacht", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.amulett_wacht"],
  bild: "img/objekte3d/schmuck/symbole/amulett_wacht.webp",
  text: "Ein Amulett mit dem Zeichen der Wacht. Reibt man es, trägt es einen nach Graufurt, Grauwacht oder zur Passwacht. Am Bindestein lädt es sich wieder auf." };
/* Etappe 1 (Nutzer 02.12., über die Leitstelle): Trollzahn-Amulett, T70 – +8 auf die Genauigkeit aller Angriffsarten, keine Abwehr.
   Drop vom Bergtroll etwa 1 : 300 (config.ts), sichtbar erst mit dem Etappe-1-Schalter.  Rucksackbild von Figuren (ae96ec177). */
GEGENSTAENDE.trollzahn_amulett = { id: "trollzahn_amulett", name: "Trollzahn-Amulett", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.trollzahn_amulett"],
  bild: "img/objekte3d/schmuck/symbole/trollzahn_amulett.webp", bonus: { geschick: 8, fernAngriff: 8, genau: 8 },
  text: "Ein gelber Hauer an einer Lederschnur, noch rau vom Fels. Wer ihn trägt, trifft – ob mit Klinge, Pfeil oder Zauber." };
/* Etappe 1 (Nutzer 02.12., über die Leitstelle): weitere Amulette – nur als Drop (config.ts), Platz Hals, keine Abwehr; Bilder folgen von Figuren.
   Hafenanhänger ist Reise-Schmuck (keine Werte, Ladungen in shared/schmuck.ts), das Berserker-Amulett hat eine Sonderwirkung (baut Systeme). */
GEGENSTAENDE.amulett_bernstein = { id: "amulett_bernstein", name: "Bernsteinamulett", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.amulett_bernstein"], bild: "img/objekte3d/schmuck/symbole/amulett_bernstein.webp",
  bonus: { geschick: 3, fernAngriff: 3, genau: 3 },
  text: "Ein Tropfen Bernstein an einer Lederschnur, darin eine Mücke, älter als der Riss. Späher tragen ihn für ein ruhiges Auge." };
GEGENSTAENDE.rabenanhaenger = { id: "rabenanhaenger", name: "Rabenanhänger", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.rabenanhaenger"], bild: "img/objekte3d/schmuck/symbole/rabenanhaenger.webp",
  bonus: { magieStaerke: 4 },
  text: "Ein Rabenschädel in schwarzem Draht. Die Akoluthen des Rabenordens tragen ihn, bis sie eine eigene Feder verdient haben." };
GEGENSTAENDE.hafenanhaenger = { id: "hafenanhaenger", name: "Hafenanhänger", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.hafenanhaenger"], bild: "img/objekte3d/schmuck/symbole/hafenanhaenger.webp",
  text: "Ein kleiner Anker aus Messing, blank gerieben von vielen Daumen. Reibt man ihn, riecht man Teer und Salz – und steht in Kielmund. Am Bindestein lädt er sich wieder auf." };
GEGENSTAENDE.amulett_berserker = { id: "amulett_berserker", name: "Amulett des Berserkers", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.amulett_berserker"], bild: "img/objekte3d/schmuck/symbole/amulett_berserker.webp",
  bonus: { staerke: 7 },
  text: "Ein Wolfszahn, mit Eisen gefasst. Wer fast am Ende ist, schlägt damit härter zu – doch Brot und Braten wollen nicht mehr recht nähren." };
/* Etappe 1 (Freigabe des Nutzers 03.12.): zwei mythische Boss-Drops, keine Abwehr. Federamulett vom Obersten Rabenpriester, Söldnerring von Tjark Sölde (config.ts).
   Söldnerring: Rucksackbild von Figuren (84b32c458); Ringe sind am Helden nicht sichtbar. */
GEGENSTAENDE.federamulett = { id: "federamulett", name: "Federamulett", platz: "hals", art: "Amulett", seltenheit: "mythisch", ebenen: ["amulett.federamulett"], bild: "img/objekte3d/schmuck/symbole/federamulett.webp",
  anforderung: { skill: "magie", level: 45 }, bonus: { genau: 7, magieStaerke: 5 },
  text: "Eine einzelne schwarze Feder in Silber gefasst, vom Mantel des Obersten Rabenpriesters. Sie liegt kühl auf der Haut und lenkt jeden Zauber ein Stück genauer." };
GEGENSTAENDE.soeldnerring = { id: "soeldnerring", name: "Söldnerring", platz: "ring", art: "Ring", seltenheit: "mythisch", bild: "img/objekte3d/schmuck/symbole/ring_soeldner.webp",
  anforderung: { skill: "geschick", level: 40 }, bonus: { geschick: 5, staerke: 5 },
  text: "Ein schwerer Siegelring mit eingeritztem Schwert, Tjark Söldes Zeichen. Wer ihn trägt, schlägt sicherer und fester zu – für wen auch immer gerade zahlt." };
/* Etappe 1 (Nutzer 16.12., über die Leitstelle): Amulett des Tapferen – bewusste AUSNAHME von „Schmuck nur Angriff“: nur Abwehr, kein Angriffsbonus.
   Kein Drop, nur im Jagdmarken-Laden (shared/jagd.ts, JAGD_PREIS_TAPFER). Getragenes Modell: Schwarzeisen-Amulett. */
GEGENSTAENDE.amulett_tapfer = { id: "amulett_tapfer", name: "Amulett des Tapferen", platz: "hals", art: "Amulett", seltenheit: "selten", ebenen: ["amulett.amulett_schwarzeisen"],
  bild: "img/objekte3d/schmuck/symbole/amulett_schwarzeisen.webp", anforderung: { skill: "defense", level: 40 }, abwehr: { nah: 4, fern: 4, magie: 4 },
  text: "Schwarzes Eisen um einen roten Stein. Die Jäger der Wacht tragen es, wenn sie zu den großen Tieren hinausgehen. Es stärkt den Mut nicht – aber es hält, was ihn trifft." };
/* Etappe 1 (Auftrag des Nutzers 16.12., über die Leitstelle): drei neue Ringe. Späherin und Sternleser: mythische Boss-Drops 1 : 400 (Sandfürst bzw. Turmmeister, config.ts),
   Ring der Waage: Reise-Schmuck zu den Handelskontoren (shared/schmuck.ts), zu kaufen bei den Kontor-Schreiberinnen (laeden.ts) für 2.500 Splitter. */
GEGENSTAENDE.ring_spaeherin = { id: "ring_spaeherin", name: "Ring der Späherin", platz: "ring", art: "Ring", seltenheit: "mythisch", bild: "img/objekte3d/schmuck/symbole/ring_spaeherin.webp",
  anforderung: { skill: "fernkampf", level: 40 }, bonus: { fernAngriff: 5, fernStaerke: 4 },
  text: "Ein schmaler Ring aus dunklem Horn, eingefasst in Sandgold. Der Sandfürst nahm ihn einer Späherin ab, die zu nah an sein Lager kam. Der Pfeil fliegt damit ruhiger und trifft härter." };
GEGENSTAENDE.ring_sternleser = { id: "ring_sternleser", name: "Sternleser-Ring", platz: "ring", art: "Ring", seltenheit: "mythisch", bild: "img/objekte3d/schmuck/symbole/ring_sternleser.webp",
  anforderung: { skill: "magie", level: 40 }, bonus: { genau: 5, magieStaerke: 4 },
  text: "Ein silberner Ring mit einem winzigen Stern aus Glas. Der Turmmeister las mit ihm die Nächte über dem Turm. Zauber finden ihr Ziel genauer und schlagen fester ein." };
GEGENSTAENDE.ring_waage = { id: "ring_waage", name: "Ring der Waage", platz: "ring", art: "Ring", seltenheit: "selten", bild: "img/objekte3d/schmuck/symbole/ring_waage.webp",
  text: "Ein Messingring mit zwei winzigen Waagschalen. Reibt man ihn, steht man vor einem Handelskontor – in Sandwaage oder in Steinhag. Am Bindestein lädt er sich wieder auf." };
/* #178: seltener Drop des Obersten Rabenpriesters (Rabenfokus, Modell von Figuren 3d4383bac), nur in der starken Fassung, etwa 1 : 100 je Sieg (config.ts).
   Die übrigen Boss-Drops (Umhänge, Federamulett, Söldnerring, Kompass) warten auf die Plätze Hals/Ring/Umhang (A6). */
GEGENSTAENDE.rabenfokus = { id: "rabenfokus", name: "Rabenfokus", platz: "nebenhand", art: "Fokus", seltenheit: "selten", ebenen: ["waffe.rabenfokus"],
  bild: "img/objekte3d/beute/symbole/rabenfokus.webp", anforderung: { skill: "magie", level: 45 }, abwehr: { nah: 0, fern: 0, magie: 6 }, bonus: { genau: 6, magieStaerke: 4 },
  text: "Eine schwarze Feder in einem Ring aus Splitterglas. Der Oberste Rabenpriester hat ihn nie aus der Hand gelegt." };

/* #160 (Block H): Bausteine der Hochlande-Quests (shared/hochlande.ts, Kennungen nach doku/quests/h-bausteine.md) – Bilder vorerst aus dem Bestand */
{ const E = "img/objekte3d/skilling/erzeugnisse/", K = "img/objekte3d/skilling/kochen/symbole/", P = (g: string, f: string) => (GEGENSTAENDE[g] && GEGENSTAENDE[g].bild) || f;
  GEGENSTAENDE.ziegenmilch = { id: "ziegenmilch", name: "Ziegenmilch", art: "Rohstoff", seltenheit: "gewoehnlich", bild: P("krug_wasser", K + "krug_wasser.webp"), wert: 5,
    text: "Ein Krug frischer Milch von den Ziegen der Hohen Alm. Mit Lab am Herd wird daraus Käse." };
  GEGENSTAENDE.lab = { id: "lab", name: "Lab", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/kraeuterkunde/symbole/leeres_flaeschchen.webp" /* wie leeres_flaeschchen (#188) */,
    text: "Ein Fläschchen Lab von Mette Heider. Ein paar Tropfen, und die Milch wird dick." };
  GEGENSTAENDE.kaeselaib = { id: "kaeselaib", name: "Käselaib", art: "Essen", seltenheit: "selten", bild: P("bauerneintopf", K + "bauerneintopf.webp"), trank: "kaeselaib", wert: 30,
    text: "Ein Laib Käse von der Hohen Alm, würzig und fest. Die Passwacht schwört darauf. Heilt 15 Lebenspunkte." };
  VERBRAUCH.kaeselaib = { id: "kaeselaib", name: "Käselaib", art: "Essen", seltenheit: "selten", heilt: { fest: 15, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "15 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]],
    text: "Ein Laib Käse von der Hohen Alm, würzig und fest." };
  GEGENSTAENDE.grubenstempel = { id: "grubenstempel", name: "Grubenstempel", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 10, bild: E + "stamm_kernbaum.webp",
    text: "Ein zugeschnittener Stempel aus Kernbaum. Er hält einen Stollen, wenn der Berg drückt." };
  GEGENSTAENDE.erzprobe_leuchtend = { id: "erzprobe_leuchtend", name: "Leuchtende Erzprobe", art: "Questgegenstand", seltenheit: "episch", untauschbar: true, bild: E + "erz_splittereisen.webp",
    text: "Ein Brocken aus der Tiefe des Erzbergs. Im Dunkeln glimmt er – Hedda wird wissen, was das bedeutet." };
  GEGENSTAENDE.eisrunen_abschrift = { id: "eisrunen_abschrift", name: "Abschrift der Eisrunen", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/schriften/symbole/hinweispergament.webp" /* wie hinweispergament (#188) */,
    text: "Die Runen vom Höhlenmund am Hochpass, mit klammen Fingern abgezeichnet. Der Einsiedler kann sie lesen." }; }

/** Vorbereitet für das Minispiel Rissgrube (später): Würfe je Waffe 1 : 100 – noch nicht eingetragen, bleibt inaktiv, bis die Rissgrube gebaut wird (nicht beim Mini-Boss der Hochlande) */
export const STUFE70_BEUTE = { wurf: WAFFEN_STUFE70.map((g) => ({ g, chance: 1 })) };

/* ───────── Beute „Ausrüstung einer Stufe“ (beute.md ③): Drop-Einträge „@selten“, „@episch:Bogen“ … wählt der Server beim Fallen zufällig ───────── */
/** Ist das eine Platzhalter-Beute („@<seltenheit>[:<Art>]“)? */
export const beutePlatzhalter = (g: string): boolean => g.startsWith("@");
/** Platzhalter auflösen: eine zufällige Waffe oder Rüstung dieser Seltenheit (ohne Werkzeuge, Questlohn und Set-Teile); Art-Filter über GegenstandDef.art (Teilwort) */
export function beuteAufloesen(g: string, zufall: () => number = Math.random): string | null { if (!beutePlatzhalter(g)) return g;
  const [sel, art] = g.slice(1).split(":"), werkzeug = /^(holzbeil|spitzhacke|angel)/;
  const L = Object.values(GEGENSTAENDE).filter((G) => G.seltenheit === sel && G.platz && G.platz !== "nebenhand" && !G.untauschbar && !G.passiv /* #151: Stufe 70 nur aus der Rissgrube (später) */ && !(G.anforderung && G.anforderung.level >= 70) /* #160: Rüstung 70 nur von den Hütern */ && !werkzeug.test(G.id) && !/^raben/.test(G.id) && (!art || (G.art || "").toLowerCase().includes(art.toLowerCase())));
  return L.length ? L[Math.floor(zufall() * L.length)].id : null; }

/* ───────── Phase 7 (#40): Graufurt, Ostufer, Turm – Bilder img/objekte3d/graufurt/symbole/ und Wels img/objekte3d/skilling/angeln/symbole/ (Figuren #37) ───────── */
{ const G7 = "img/objekte3d/graufurt/symbole/", A7 = "img/objekte3d/skilling/angeln/symbole/";
  GEGENSTAENDE.kettenglied = { id: "kettenglied", name: "Kettenglied", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 8, bild: G7 + "kettenglied.webp",
    text: "Ein schweres Glied aus Splittereisen, frisch vom Amboss. Acht davon braucht die Winde am Westanleger." };
  GEGENSTAENDE.kettenschloss = { id: "kettenschloss", name: "Kettenschloss", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: G7 + "kettenschloss.webp",
    text: "Ein Schloss, das zwei Kettenenden für immer verbindet. Von der Schmiedin aus Graufurt." };
  GEGENSTAENDE.splitterkern_gruen = { id: "splitterkern_gruen", name: "Grüner Splitterkern", art: "Questgegenstand", seltenheit: "episch", untauschbar: true, bild: G7 + "splitterkern_gruen.webp",
    text: "Der Kern des Signalfeuers. Er ist warm und pulsiert grün – als wartete er noch auf eine Antwort." };
  GEGENSTAENDE.krebsschere = { id: "krebsschere", name: "Krebsschere", art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, bild: G7 + "krebsschere.webp", wert: 6,
    text: "Die Schere eines Schlickkrebses, hart wie Stein. Köche sagen, das Fleisch darin sei das beste am ganzen Fluss." };
  GEGENSTAENDE.wachtstein = { id: "wachtstein", name: "Wachtstein", art: "Rohstoff", seltenheit: "selten", stapel: 1000, bild: G7 + "wachtstein.webp", wert: 25,
    text: "Ein Stück der Steinfiguren aus dem Turm, das Wappen der Wacht noch zu erkennen. Die Wacht in Grauwacht würde dafür bezahlen." };
  GEGENSTAENDE.fisch_wels_roh = { id: "fisch_wels_roh", name: "Graufurter Wels (roh)", art: "Rohstoff", seltenheit: "gewoehnlich", bild: A7 + "fisch_wels_roh.webp",
    text: "Ein großer Wels aus dem Fährhafen, schwer und glitschig. Am Feuer gebraten heilt er 11 Lebenspunkte – oder er wird zu Almas Welspastete." };
  GEGENSTAENDE.fisch_wels_gebraten = { id: "fisch_wels_gebraten", name: "Gebratener Wels", art: "Essen", seltenheit: "gewoehnlich", bild: A7 + "fisch_wels_gebraten.webp", trank: "fisch_wels_gebraten",
    text: "Dick, fett und knusprig. Heilt 11 Lebenspunkte." };
  GEGENSTAENDE.fisch_wels_verbrannt = { id: "fisch_wels_verbrannt", name: "Verbrannter Wels", art: "Abfall", seltenheit: "anfaenger", bild: A7 + "fisch_wels_verbrannt.webp", text: "Schwarz bis auf die Gräten. Den will niemand essen." };
  GEGENSTAENDE.welspastete = { id: "welspastete", name: "Welspastete", art: "Essen", seltenheit: "selten", bild: G7 + "welspastete.webp", trank: "welspastete",
    text: "Almas Pastete aus Wels und Mehl, das Rezept der Taverne „Zur Furt“. Heilt 14 Lebenspunkte." };
  VERBRAUCH.fisch_wels_gebraten = { id: "fisch_wels_gebraten", name: "Gebratener Wels", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 11, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "11 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Dick, fett und knusprig." };
  VERBRAUCH.welspastete = { id: "welspastete", name: "Welspastete", art: "Essen", seltenheit: "selten", heilt: { fest: 14, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "14 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Almas Pastete aus Wels und Mehl." }; }

/* ───────── Phase 8 (#58): Grauwacht – Klöppel (E2) und die Klinge des Grauen Hauptmanns (E4-Lohn); die Wachtrüstung vorerst nicht (Entscheidung 26.11.) ───────── */
{ const G8 = "img/objekte3d/grauwacht/symbole/";
  GEGENSTAENDE.kloeppel = { id: "kloeppel", name: "Klöppel", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: G8 + "kloeppel.webp",
    text: "Ein Klöppel aus Kernbaum, schwer und gerade. Er gehört in die Glocke von Grauwacht." };
  GEGENSTAENDE.klinge_hauptmann = { id: "klinge_hauptmann", name: "Klinge des Grauen Hauptmanns", platz: "waffe", art: "Einhandschwert", seltenheit: "selten", untauschbar: true, ebenen: ["waffe.klinge_hauptmann"], bild: G8 + "klinge_hauptmann.webp",
    anforderung: { skill: "geschick", level: 40 }, waffe: { art: "nah", ticks: 4, reich: 1, geschick: 20, staerke: 30 } /* Nischenwaffen 18.12.: Takt 4, ~+13 % ggü. seltenem Schwert */ /* Balancing 27.11.: zwischen Stufe 35 und 45, nur Lohn aus E4 */,
    text: "Das Langschwert des letzten Hauptmanns von Grauwacht. Grau wie Nebel – und doch scharf wie am ersten Tag." }; }
/* Ausgabe 1: zwei Quest-Waffen (Entscheidung des Nutzers, Quests 9d3174ba2, doku/quests/waffen-bausteine.md; Bilder und Handteile von Figuren) –
   Questlohn, nicht handelbar; gegen: Schaden gegen eine Gegnerfamilie (config.ts → familie) wie beim Waldsäbel */
{ const B = "img/objekte3d/ausruestung/bilder/";
  GEGENSTAENDE.eibenbogen_hartwig = { id: "eibenbogen_hartwig", name: "Hartwigs Eibenbogen", platz: "waffe", art: "Bogen", seltenheit: "selten", untauschbar: true, ebenen: ["waffe.bogen.hartwig"], bild: B + "hartwigs_eibenbogen.webp",
    anforderung: { skill: "fernkampf", level: 30 }, waffe: { art: "fern", ticks: 5, reich: 7, flug: 18, fernAngriff: 27, fernStaerke: 29, gegen: { wild: 0.15 } },
    text: "Hartwigs alter Jagdbogen aus Kreuzwald-Eibe. Wolf, Bär und Widder kennen sein Lied – +15 % gegen Wildtiere." };
  GEGENSTAENDE.lindenstab = { id: "lindenstab", name: "Lindenstab", platz: "waffe", art: "Stab", seltenheit: "selten", untauschbar: true, ebenen: ["waffe.lindenstab"], bild: B + "lindenstab.webp",
    anforderung: { skill: "magie", level: 30 }, waffe: { art: "magie", ticks: 5, reich: 6, flug: 13, genau: 14, magieStaerke: 158, gegen: { untot: 0.15 } },
    text: "Der Stab der Linde, aus dem Holz des alten Baums geschnitten. Was nicht mehr leben sollte, weicht vor ihm – +15 % gegen Untote und den Rabenorden." }; }

/* ───────── Phase 9 (#86): Glutsande und Glutbrunn – Bilder img/objekte3d/glutsande/symbole/, Glutwels img/objekte3d/skilling/angeln/symbole/ (Figuren #75) ───────── */
{ const G9 = "img/objekte3d/glutsande/symbole/", A9 = "img/objekte3d/skilling/angeln/symbole/", R = ["I", "II", "III", "IV", "V"];
  for (let i = 1; i <= 5; i++) GEGENSTAENDE["kartenstueck_" + i] = { id: "kartenstueck_" + i, name: `Kartenstück ${R[i - 1]}`, art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: G9 + `kartenstueck_${i}.webp`,
    text: `Ein Stück einer alten Karte mit dem Siegel der Wacht, Nummer ${R[i - 1]}. Alle fünf zusammen ergeben die Reisekarte.` };
  GEGENSTAENDE.reisekarte = { id: "reisekarte", name: "Reisekarte", art: "Splitterbinden", seltenheit: "episch", untauschbar: true, bild: G9 + "reisekarte.webp",
    text: "Die ganze Karte mit dem Siegel der Wacht. Einmal am Tag bringt sie dich ohne Ladung zu einem Wegstein-Ziel – im Rucksack „Reisen“." };
  GEGENSTAENDE.salz = { id: "salz", name: "Salz", art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, bild: G9 + "salz.webp", wert: 4,
    text: "Grobes Salz aus der Salzpfanne der Glutsande. In Glutbrunn kocht man damit den Glutwels in der Kruste." };
  GEGENSTAENDE.fisch_glutwels_roh = { id: "fisch_glutwels_roh", name: "Glutwels (roh)", art: "Rohstoff", seltenheit: "selten", bild: A9 + "fisch_glutwels_roh.webp",
    text: "Ein Wels aus dem braunen Strom, die Haut rot wie Glut. Gebraten heilt er 15 Lebenspunkte, in der Salzkruste 18." };
  GEGENSTAENDE.fisch_glutwels_gebraten = { id: "fisch_glutwels_gebraten", name: "Gebratener Glutwels", art: "Essen", seltenheit: "selten", bild: A9 + "fisch_glutwels_gebraten.webp", trank: "fisch_glutwels_gebraten",
    text: "Feurig und fett. Heilt 15 Lebenspunkte." };
  GEGENSTAENDE.fisch_glutwels_verbrannt = { id: "fisch_glutwels_verbrannt", name: "Verbrannter Glutwels", art: "Abfall", seltenheit: "anfaenger", bild: A9 + "fisch_glutwels_verbrannt.webp", text: "Kohle mit Gräten." };
  GEGENSTAENDE.glutwels_salzkruste = { id: "glutwels_salzkruste", name: "Glutwels in Salzkruste", art: "Essen", seltenheit: "episch", bild: G9 + "glutwels_salzkruste.webp", trank: "glutwels_salzkruste",
    text: "Das Gericht von Glutbrunn: Glutwels, im Salz gegart. Heilt 18 Lebenspunkte." };
  VERBRAUCH.fisch_glutwels_gebraten = { id: "fisch_glutwels_gebraten", name: "Gebratener Glutwels", art: "Essen", seltenheit: "selten", heilt: { fest: 15, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "15 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Feurig und fett." };
  VERBRAUCH.glutwels_salzkruste = { id: "glutwels_salzkruste", name: "Glutwels in Salzkruste", art: "Essen", seltenheit: "episch", heilt: { fest: 18, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "18 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Das Gericht von Glutbrunn." }; }

/* ───────── Phase 10 (#92): Smaragdküste und Kielmund – Fische img/objekte3d/skilling/angeln/symbole/, Gerichte und Wrackkiste img/objekte3d/kueste/symbole/ (Figuren #83) ───────── */
{ const A10 = "img/objekte3d/skilling/angeln/symbole/", K10 = "img/objekte3d/kueste/symbole/";
  const F10: [string, string, string, number, string][] = [["hering", "Hering", "Gebratener Hering", 6, "Silbrig und fett, frisch vom Kai."], ["klippenbarsch", "Klippenbarsch", "Gebratener Klippenbarsch", 9, "Fest und weiß, aus dem Kehrwasser unter der Klippe."], ["seeaal", "Seeaal", "Gebratener Seeaal", 11, "Lang und zäh, aus dem Wrack gezogen."]];
  for (const [f, n, nb, heil, t] of F10) {
    GEGENSTAENDE[`fisch_${f}_roh`] = { id: `fisch_${f}_roh`, name: `${n} (roh)`, art: "Rohstoff", seltenheit: "gewoehnlich", bild: A10 + `fisch_${f}_roh.webp`, text: `${t} Gebraten heilt er ${heil} Lebenspunkte.` };
    GEGENSTAENDE[`fisch_${f}_gebraten`] = { id: `fisch_${f}_gebraten`, name: nb, art: "Essen", seltenheit: "gewoehnlich", bild: A10 + `fisch_${f}_gebraten.webp`, trank: `fisch_${f}_gebraten`, text: `Knusprig gebraten. Heilt ${heil} Lebenspunkte.` };
    GEGENSTAENDE[`fisch_${f}_verbrannt`] = { id: `fisch_${f}_verbrannt`, name: `Verbrannter ${n}`, art: "Abfall", seltenheit: "anfaenger", bild: A10 + `fisch_${f}_verbrannt.webp`, text: "Kohle mit Gräten." };
    VERBRAUCH[`fisch_${f}_gebraten`] = { id: `fisch_${f}_gebraten`, name: nb, art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: heil, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", `${heil} (nicht über das maximale Leben)`], ["Stapelbar", "nein"]], text: "Knusprig gebraten." }; }
  /* #176 Zunft-Fische und ihre Gerichte: Heilung fest + Anteil des Höchstlebens (18 + 3 %, 20 + 4 %, 22 + 5 %) */
  const F176: [string, string, string, string, string, number, number, Seltenheit, string][] = [
    ["silberbarsch", "Silberbarsch", "fisch_silberbarsch_gebraten", "Gebratener Silberbarsch", "Glänzt wie eine neue Münze. Beißt nur am Steg der Fischerzunft.", 18, 0.03, "episch", "Am Feuer gebraten, mit Meersalz."],
    ["sturmhecht", "Sturmhecht", "sturmhecht_kraeuterkruste", "Sturmhecht in Kräuterkruste", "Ein Hecht, der bei Sturm an die Oberfläche kommt. Zäh und kräftig.", 20, 0.04, "episch", "Am Herd in einer Kruste aus Wegerich gegart."],
    ["tiefseeaal", "Tiefseeaal", "tiefseeaal_suppe", "Tiefseeaal-Suppe", "Ein Aal aus der Tiefe vor Kielmund, schwarz wie die See bei Nacht.", 22, 0.05, "legendaer", "Die Suppe der Zunftfischer, im Kessel gezogen."]];
  /* Bilder und Modelle von Figuren (#176, claude/tender-heisenberg-bruby2): rohe Fische in skilling/angeln, Gerichte in skilling/kochen; verbrannt wie Klippenbarsch bzw. Seeaal */
  const KO = "img/objekte3d/skilling/kochen/", AN = "img/objekte3d/skilling/angeln/";
  for (const [f, n, gid, gname, t, fest, anteil, selt, gt] of F176) { const heil = `${fest} Lebenspunkte und ${Math.round(anteil * 100)} % des Höchstlebens`, datei = gid.replace(/^fisch_/, "");
    GEGENSTAENDE[`fisch_${f}_roh`] = { id: `fisch_${f}_roh`, name: `${n} (roh)`, art: "Rohstoff", seltenheit: "selten", bild: A10 + `fisch_${f}_roh.webp`, modell3d: AN + `fisch_${f}_roh.glb`, text: `${t}` };
    GEGENSTAENDE[`fisch_${f}_verbrannt`] = { id: `fisch_${f}_verbrannt`, name: `Verbrannter ${n}`, art: "Abfall", seltenheit: "anfaenger", bild: A10 + (f === "silberbarsch" ? "fisch_klippenbarsch_verbrannt.webp" : "fisch_seeaal_verbrannt.webp"), text: "Kohle mit Gräten." };
    GEGENSTAENDE[gid] = { id: gid, name: gname, art: "Essen", seltenheit: selt, bild: KO + "symbole/" + datei + ".webp", modell3d: KO + datei + ".glb", trank: gid, text: `${gt} Heilt ${heil}.` };
    VERBRAUCH[gid] = { id: gid, name: gname, art: "Essen", seltenheit: selt, heilt: { fest, anteil }, stapelbar: false, modell: "", werte: [["Heilung", `${heil} (nicht über das maximale Leben)`], ["Stapelbar", "nein"]], text: gt }; }
  GEGENSTAENDE.raeucherhering = { id: "raeucherhering", name: "Räucherhering", art: "Essen", seltenheit: "gewoehnlich", bild: K10 + "raeucherhering.webp", modell3d: "img/objekte3d/kueste/raeucherhering.glb", trank: "raeucherhering",
    text: "Goldbraun aus der Räucherhütte der Möwenbucht, hält wochenlang. Heilt 8 Lebenspunkte; 20 Minuten lang erholt sich die Ausdauer 15 % schneller." };
  GEGENSTAENDE.barsch_salzkruste = { id: "barsch_salzkruste", name: "Barsch in Salzkruste", art: "Essen", seltenheit: "selten", bild: K10 + "barsch_salzkruste.webp", modell3d: "img/objekte3d/kueste/barsch_salzkruste.glb", trank: "barsch_salzkruste",
    text: "Klippenbarsch, in Salz aus den Glutsanden in der Glut gegart. Heilt 12 Lebenspunkte." };
  GEGENSTAENDE.aalsuppe = { id: "aalsuppe", name: "Aalsuppe", art: "Essen", seltenheit: "selten", bild: K10 + "aalsuppe.webp", modell3d: "img/objekte3d/kueste/aalsuppe.glb", trank: "aalsuppe",
    text: "Die Suppe der Hafenleute von Kielmund. Heilt 13 Lebenspunkte." };
  GEGENSTAENDE.wrackkiste = { id: "wrackkiste", name: "Kiste mit dem Rabensiegel", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: K10 + "wrackkiste.webp",
    text: "Eine Kiste aus dem Wrack, versiegelt mit dem Zeichen des Rabenordens. Darin Rechnungen über Splitter – gekauft über Kielmund." };
  VERBRAUCH.raeucherhering = { id: "raeucherhering", name: "Räucherhering", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 8, anteil: 0 }, wirkung: "raeucherhering", stapelbar: false, modell: "",
    werte: [["Heilung", "8 (nicht über das maximale Leben)"], ["Wirkung", "Ausdauer erholt sich 20 Minuten lang 15 % schneller (ersetzt anderes Essen)"], ["Stapelbar", "nein"]], text: "Goldbraun geräuchert." };
  VERBRAUCH.barsch_salzkruste = { id: "barsch_salzkruste", name: "Barsch in Salzkruste", art: "Essen", seltenheit: "selten", heilt: { fest: 12, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "12 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "In der Glut gegart." };
  VERBRAUCH.aalsuppe = { id: "aalsuppe", name: "Aalsuppe", art: "Essen", seltenheit: "selten", heilt: { fest: 13, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "13 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Die Suppe der Hafenleute." }; }

/* ───────── Beute Phase 7–10 (doku/konzepte/beute.md, 27.11.): neue Rohstoffe – vorerst nur zum Verkauf an den Trödler (Verwendung kommt mit den Berufen); Bilder folgen (Figuren) ───────── */
{ const R = (id: string, name: string, wert: number, text: string) => { GEGENSTAENDE[id] = { id, name, art: "Rohstoff", seltenheit: "gewoehnlich", stapel: 1000, wert, symbol: "kristall", text }; };
  R("federn", "Federn", 3, "Weiße und graue Federn von Reihern und Seevögeln. Leicht, aber zu irgendetwas gut.");
  R("wolfsfell", "Wolfsfell", 10, "Das graue Fell eines Heidewolfs, dicht und rau.");
  R("chitin", "Chitin", 14, "Panzerplatten eines Sandkriechers, hart wie Horn.");
  R("giftdruese", "Giftdrüse", 18, "Die Drüse aus dem Stachel eines Glutskorpions. Vorsichtig anfassen."); }
GEGENSTAENDE.splitterkern_gruen.wert = 40; GEGENSTAENDE.rabenfedern.wert = 3; /* Grundwert für den Trödler (#88) */

/* ───────── Süden (#126, doku/konzepte/sueden.md „Fleisch und Gerichte“): Fleisch (einzige neue Rohstoffe), Braten und Gulasch; der alte Hecht (S3). Bilder folgen (Figuren) ───────── */
{ const R = (id: string, name: string, wert: number, text: string) => { GEGENSTAENDE[id] = { id, name, art: "Rohstoff", seltenheit: "anfaenger", wert, symbol: "kristall", text }; };
  R("hasenfleisch", "Hasenfleisch", 2, "Mageres Fleisch von einem Feldhasen. Am Feuer gebraten heilt es 3 Lebenspunkte.");
  R("wildschweinfleisch", "Wildschweinfleisch", 6, "Dunkles, kräftiges Fleisch eines Keilers aus dem Erlengrund.");
  R("wolfsfleisch", "Wolfsfleisch", 9, "Zähes Fleisch eines Wolfs. Lange im Kessel geschmort wird es ein gutes Gulasch.");
  GEGENSTAENDE.fleisch_verbrannt = { id: "fleisch_verbrannt", name: "Verbranntes Fleisch", art: "Abfall", seltenheit: "anfaenger", symbol: "kristall", text: "Außen Kohle, innen nichts mehr." };
  const E = (id: string, name: string, heil: number, wirkung: string | undefined, wtext: string | undefined, text: string, selten = false) => {
    GEGENSTAENDE[id] = { id, name, art: "Essen", seltenheit: selten ? "gewoehnlich" : "anfaenger", symbol: "kristall", trank: id, text: `${text} Heilt ${heil} Lebenspunkte${wtext ? "; " + wtext : ""}.` };
    VERBRAUCH[id] = { id, name, art: "Essen", seltenheit: selten ? "gewoehnlich" : "anfaenger", heilt: { fest: heil, anteil: 0 }, ...(wirkung ? { wirkung } : {}), stapelbar: false, modell: "",
      werte: [["Heilung", `${heil} (nicht über das maximale Leben)`], ...(wtext ? [["Wirkung", `${wtext} (ersetzt anderes Essen)`] as [string, string]] : []), ["Stapelbar", "nein"]], text }; };
  E("hasenbraten", "Hasenbraten", 3, undefined, undefined, "Ein kleiner Braten vom Feuer, knusprig und heiß.");
  E("rinderbraten", "Rinderbraten", 5, undefined, undefined, "Kuhfleisch, lange auf dem Herd.");
  E("wildschweinbraten", "Wildschweinbraten", 7, "wildschweinbraten", "Stärke +1 für 5 Minuten", "Kräftiger Braten vom Keiler.", true);
  E("wolfsgulasch", "Wolfsgulasch", 9, "wolfsgulasch", "Defense +2 für 5 Minuten", "Wolfsfleisch, im Kessel geschmort.", true);
  GEGENSTAENDE.alter_hecht = { id: "alter_hecht", name: "Der alte Hecht", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, symbol: "kristall",
    text: "Ein Hecht, so lang wie ein Arm, mit Narben am Maul. Die Fischerin vom Schilfsee wird staunen – und Lambert erst." }; }

/* ───────── Kräuterkunde (Phase 5c, #133): Kräuter, Sichel, leeres Fläschchen, Trüber Sud und die Tränke (schwach/stark) – Bilder von Figuren (#28) ───────── */
{ const KS = "img/objekte3d/skilling/kraeuter/symbole/", TS = "img/objekte3d/kraeuterkunde/symbole/", TM = "img/objekte3d/kraeuterkunde/";
  const KR: [string, string, number, string][] = [["wegerich", "Wegerich", 2, "Breite Blätter vom Wegrand. Die Grundlage jedes Heiltranks."], ["ringelblume", "Ringelblume", 4, "Orange Blüten aus den Obstwiesen. Heilt Wunden, sagt Mira."],
    ["moorgloeckchen", "Moorglöckchen", 8, "Kleine blaue Glocken aus dem Rabenmoor. Wer daran riecht, atmet freier."], ["eisenhut", "Eisenhut", 12, "Dunkle Blüten vom Friedhof im Nordwald. Giftig – nur gebraut zu gebrauchen."],
    ["nebelkraut", "Nebelkraut", 18, "Ein graues Kraut aus den Nebelfeldern des Rabenmoors. Es riecht nach Regen."], ["lindenbluete", "Lindenblüte", 30, "Eine Blüte der alten Linde in Weidenhain. Sie wächst nur langsam nach."]];
  /* #176: Zunft-Kräuter (nur im Kräutergarten der Heilkundigen) */
  KR.push(["mondsalbei", "Mondsalbei", 45, "Silbrige Blätter, die nachts schimmern. Wächst nur im Kräutergarten der Heilkundigen."],
    ["glutwurz", "Glutwurz", 65, "Eine rote Wurzel, warm in der Hand. Wer sie kaut, spürt Feuer in den Armen."],
    ["splitterlilie", "Splitterlilie", 90, "Eine Lilie, die blau leuchtet wie ein Splitter. Die Heilkundigen hüten sie wie einen Schatz."]);
  for (const [id, name, wert, text] of KR) GEGENSTAENDE[id] = { id, name, art: "Kraut", seltenheit: "anfaenger", bild: KS + id + ".webp", wert, text };
  /* Questgegenstände um die Kräuter: Miras Rezeptbuch (quest_mira.ts) und der Kräuterhof (quest_kraeuterhof.ts) */
  GEGENSTAENDE.rezeptheft = { id: "rezeptheft", name: "Miras Rezeptheft", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, symbol: "pergament",
    text: "Ein dünnes Heft voller Flecken, die Ecken vom Kesseldampf gewellt. Auf dem Umschlag steht „Mira“, darunter: „Nicht für Hedda.“" };
  GEGENSTAENDE.ringelblumensamen = { id: "ringelblumensamen", name: "Ringelblumensamen", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: KS + "ringelblume.webp",
    text: "Ein Tütchen Samen, sorgfältig gefaltet. Nicht zu nass halten, steht darauf." };
  GEGENSTAENDE.moorgloeckchen_ableger = { id: "moorgloeckchen_ableger", name: "Moorglöckchen-Ableger", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: KS + "moorgloeckchen.webp",
    text: "Drei kleine Pflanzen mit Moorerde an den Wurzeln, in ein feuchtes Tuch geschlagen." };
  GEGENSTAENDE.sichel = { id: "sichel", name: "Sichel", art: "Werkzeug", seltenheit: "anfaenger", bild: TS + "sichel.webp", modell3d: "img/figuren-echt3d/basemann3d.teile/waffe.sichel.glb", wert: 10,
    text: "Eine kleine Sichel. Kräuter pflückt man inzwischen mit der Hand – beim Trödler bekommt man noch ein paar Münzen dafür." };
  GEGENSTAENDE.leeres_flaeschchen = { id: "leeres_flaeschchen", name: "Leeres Fläschchen", art: "Rohstoff", seltenheit: "anfaenger", stapel: 1000, bild: TS + "leeres_flaeschchen.webp", modell3d: TM + "leeres_flaeschchen.glb", wert: 2,
    text: "Ein Fläschchen aus grünem Glas. Am Kessel wird ein Trank daraus; getrunken bekommt man es zurück." };
  GEGENSTAENDE.trueber_sud = { id: "trueber_sud", name: "Trüber Sud", art: "Abfall", seltenheit: "anfaenger", bild: TS + "trueber_sud.webp", modell3d: TM + "trueber_sud.glb", text: "Ein Fläschchen grauer Brühe. Nicht trinkbar." };
  const T: [string, string, string, number, string | undefined, Partial<Verbrauch>, string][] = [
    ["atemtrank_schwach", "Atemtrank (schwach)", "gewoehnlich", 0, undefined, { ausdauer: 20 }, "Ausdauer sofort +20 %"],
    ["atemtrank_stark", "Atemtrank (stark)", "gewoehnlich", 0, undefined, { ausdauer: 40 }, "Ausdauer sofort +40 %"],
    ["steinhaut_schwach", "Steinhaut (schwach)", "gewoehnlich", 0, "steinhaut_schwach", {}, "Defense +2 für 3 Minuten"],
    ["steinhaut_stark", "Steinhaut (stark)", "selten", 0, "steinhaut_stark", {}, "Defense +4 für 5 Minuten"],
    ["moorfeuer_schwach", "Moorfeuer (schwach)", "gewoehnlich", 0, "moorfeuer_schwach", {}, "Stärke +2 für 3 Minuten"],
    ["moorfeuer_stark", "Moorfeuer (stark)", "selten", 0, "moorfeuer_stark", { kostet: 5 }, "Stärke +5 für 3 Minuten · Nebenwirkung: kostet 5 Lebenspunkte"],
    ["nebelschleier_schwach", "Nebelschleier (schwach)", "gewoehnlich", 0, "nebelschleier_schwach", {}, "Gegner bemerken dich ein Viertel später (5 Minuten)"],
    ["nebelschleier_stark", "Nebelschleier (stark)", "selten", 0, "nebelschleier_stark", {}, "Gegner bemerken dich erst halb so weit (5 Minuten) · Nebenwirkung: Fernkampf −3"],
    ["lindentau_schwach", "Lindentau (schwach)", "selten", 15, undefined, {}, "heilt 15"],
    ["lindentau_stark", "Lindentau (stark)", "episch", 20, undefined, { nebenAuf: true }, "heilt 20 und hebt Nebenwirkungen auf"],
    /* #176: Zunft-Tränke (Kräuterkunde 70–90) */
    ["mondsalbei_elixier", "Mondsalbei-Elixier", "episch", 25, undefined, {}, "heilt 25"],
    ["staerketrank_stark", "Trank der Stärke (stark)", "episch", 0, "staerketrank_stark", {}, "Stärke +7 für 5 Minuten"],
    ["glutwurz_feuertrank", "Glutwurz-Feuertrank", "episch", 0, "glutwurz_feuertrank", {}, "Fernkampf +7 für 5 Minuten"],
    ["splittersicht", "Splittersicht", "episch", 0, "splittersicht", {}, "Magieschaden +5 % für 5 Minuten"],
    ["splitterlilien_trank", "Splitterlilien-Trank", "legendaer", 30, undefined, { nebenAuf: true }, "heilt 30 und hebt alle Nebenwirkungen auf"]];
  for (const [id, name, selt, heil, wirkung, mehr, w] of T) {
    GEGENSTAENDE[id] = { id, name, art: "Trank", seltenheit: selt as Seltenheit, bild: TS + id + ".webp", modell3d: TM + id + ".glb", trank: id, text: `${w}.` };
    VERBRAUCH[id] = { id, name, art: "Trank", seltenheit: selt as Seltenheit, heilt: { fest: heil, anteil: 0 }, ...(wirkung ? { wirkung } : {}), ...mehr, flaeschchen: true, stapelbar: false, modell: TM + id + ".glb",
      werte: [...(heil ? [["Heilung", `${heil} (nicht über das maximale Leben)`] as [string, string]] : []), ["Wirkung", w], ["Danach", "leeres Fläschchen"]], text: w }; }
  VERBRAUCH.kleiner_heiltrank.flaeschchen = true; VERBRAUCH.heiltrank.flaeschchen = true; /* getrunkene Tränke geben das Fläschchen zurück */ }

/* ───────── Vorbereitet (#130): Wildbret – Fleisch von Hyäne, Widder, Bär und Elch (einziger neuer Rohstoff der zehn neuen Gegner); Bild folgt (Figuren) ───────── */
GEGENSTAENDE.wildbret = { id: "wildbret", name: "Wildbret", art: "Rohstoff", seltenheit: "gewoehnlich", wert: 12, symbol: "kristall", text: "Dunkles Fleisch vom Wild der Hochlande. Am Herd geschmort wird ein kräftiger Braten daraus." };
GEGENSTAENDE.wildbretbraten = { id: "wildbretbraten", name: "Wildbretbraten", art: "Essen", seltenheit: "gewoehnlich", symbol: "kristall", trank: "wildbretbraten", text: "Ein kräftiger Braten aus den Hochlanden. Heilt 12 Lebenspunkte." };
VERBRAUCH.wildbretbraten = { id: "wildbretbraten", name: "Wildbretbraten", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 12, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "12 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Ein kräftiger Braten aus den Hochlanden." };

/* ───────── Phase 8, E-Quests (#118): Briefe, Glocke, Tjarks Eid, Mettes Schafe, Grablichter – Bilder aus dem Bestand, wo eines passt ───────── */
{ const E = "img/objekte3d/skilling/erzeugnisse/", K = "img/objekte3d/skilling/kochen/symbole/";
  GEGENSTAENDE.othmars_brief = { id: "othmars_brief", name: "Othmars Brief", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/beute/symbole/othmars_brief.webp",
    text: "Ein gefaltetes Blatt, oft gestrichen, eng beschrieben. Außen steht nur: „Für Gunhild.“" };
  GEGENSTAENDE.barren_glockenbronze = { id: "barren_glockenbronze", name: "Glockenbronze", art: "Rohstoff", seltenheit: "selten", untauschbar: true, stapel: 8, bild: "img/objekte3d/skilling/erzeugnisse/barren_glockenbronze.webp",
    text: "Vier Teile Kupfer, ein Teil Splittereisen. Wenn man daran klopft, singt der Barren." };
  GEGENSTAENDE.glocke_neu = { id: "glocke_neu", name: "Neue Glocke", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: "img/objekte3d/grauwacht/symbole/glocke_neu.webp",
    text: "Die neue Glocke von Grauwacht, noch warm aus der Form. Schwer genug, dass man sie mit beiden Armen tragen muss." };
  GEGENSTAENDE.tjarks_eid = { id: "tjarks_eid", name: "Tjarks Eid", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/beute/symbole/tjarks_eid.webp",
    text: "Ein Eid, aufgeschrieben und mit „Tjark Sölde“ unterzeichnet: Die Freien vom Grenzposten kehren zur Wacht zurück." };
  GEGENSTAENDE.hammelfleisch = { id: "hammelfleisch", name: "Hammelfleisch", art: "Rohstoff", seltenheit: "anfaenger", bild: K + "kuhfleisch.webp", wert: 4,
    text: "Fleisch von einem der Schafe aus Heidrast. Mit Wasser im Herd wird ein Eintopf daraus." };
  GEGENSTAENDE.hammeleintopf = { id: "hammeleintopf", name: "Hammeleintopf", art: "Essen", seltenheit: "gewoehnlich", bild: K + "bauerneintopf.webp",
    text: "Ein dicker Eintopf aus Hammelfleisch. Heilt 9 Lebenspunkte." };
  VERBRAUCH.hammeleintopf = { id: "hammeleintopf", name: "Hammeleintopf", art: "Essen", seltenheit: "gewoehnlich", heilt: { fest: 9, anteil: 0 }, stapelbar: false, modell: "", werte: [["Heilung", "9 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "Ein dicker Eintopf aus Hammelfleisch." };
  GEGENSTAENDE.grablicht = { id: "grablicht", name: "Grablicht", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 3, bild: E + "seelenlicht.webp",
    text: "Ein kaltes, blasses Licht aus den Hügelgräbern. Es will zurück auf seinen Stein." }; }

/* ───────── Phase 9, F-Quests (#118): Kords Brief, Pfannenblech, Tempelabschrift ───────── */
GEGENSTAENDE.kords_brief = { id: "kords_brief", name: "Kords Brief", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/beute/symbole/kords_brief.webp",
  text: "Ein Brief von Kord Weller, dem Fährmann aus Graufurt, an seine Schwester in Glutbrunn. Der Umschlag ist voller Sand." };
GEGENSTAENDE.pfannenblech = { id: "pfannenblech", name: "Pfannenblech", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/barren_splittereisen.webp",
  text: "Ein breites, dickes Blech aus Splittereisen für Ruwens Siedepfanne. Es hält die Glut aus." };
GEGENSTAENDE.tempelabschrift = { id: "tempelabschrift", name: "Tempelabschrift", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, symbol: "pergament",
  text: "Die Inschrift aus dem versandeten Tempel, Zeichen für Zeichen abgeschrieben. Lesen kann sie hier niemand." };

/* ───────── Phase 10, G-Quests (#118): Frachtbrief, Lampenöl, Splitterglut, Fischernetz ───────── */
GEGENSTAENDE.frachtbrief = { id: "frachtbrief", name: "Frachtbrief", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/beute/symbole/karrenbrief.webp",
  text: "Ein Frachtbrief aus dem umgestürzten Wagen: „Salz und Tuch, von Weidenhain nach Kielmund.“ Darunter ein Siegel der Küstenhäuser." };
GEGENSTAENDE.lampenoel = { id: "lampenoel", name: "Lampenöl", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/lampenoel.webp",
  text: "Ein Krug trübes, gelbes Öl, aus Heringen ausgekocht. Es riecht streng und brennt lange." };
GEGENSTAENDE.splitterglut = { id: "splitterglut", name: "Splitterglut", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/seelenlicht.webp",
  text: "Ein Seelenlicht, mit fünf Splittern zu einer Glut gebunden. Sie wärmt die Hand und erlischt nicht." };
GEGENSTAENDE.fischernetz = { id: "fischernetz", name: "Fischernetz", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/garn.webp",
  text: "Ein frisch geknüpftes Netz aus Garn, eng und fest. Für Bente in der Möwenbucht." };

/* ───────── C2 „Der Gesang der Spiralsteine“ (#118): Moorglöckchen-Wachs von Hedda – Questgegenstand, nicht handelbar; Bild vorerst das Moorglöckchen ───────── */
GEGENSTAENDE.moorwachs = { id: "moorwachs", name: "Moorglöckchen-Wachs", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, bild: "img/objekte3d/skilling/kraeuter/symbole/moorgloeckchen.webp",
  text: "Ein Klumpen weiches Wachs, das nach Moorglöckchen riecht. Hedda sagt, man solle es sich in die Ohren drücken, bevor die Steine singen." };

/* ───────── #166: feste Rucksackbilder für die Gegenstände, die bisher zur Laufzeit gezeichnet wurden (symbol) – Pfade aus fabrik/vorlagen/rucksackbilder_pfade.json (Figuren) ───────── */
const RUCKSACKBILDER: Record<string, string> = {
  splitter: "img/objekte3d/symbole/splitter.webp",
  kleiner_heiltrank: "img/objekte3d/symbole/kleiner_heiltrank.webp",
  heiltrank: "img/objekte3d/symbole/heiltrank.webp",
  hinweispergament: "img/objekte3d/schriften/symbole/hinweispergament.webp",
  pergament: "img/objekte3d/schriften/symbole/pergament.webp",
  geweihter_splitter: "img/objekte3d/symbole/geweihter_splitter.webp",
  federn: "img/objekte3d/rohstoffe/symbole/federn.webp",
  wolfsfell: "img/objekte3d/rohstoffe/symbole/wolfsfell.webp",
  chitin: "img/objekte3d/rohstoffe/symbole/chitin.webp",
  giftdruese: "img/objekte3d/rohstoffe/symbole/giftdruese.webp",
  hasenfleisch: "img/objekte3d/skilling/kochen/symbole/hasenfleisch.webp",
  wildschweinfleisch: "img/objekte3d/skilling/kochen/symbole/wildschweinfleisch.webp",
  wolfsfleisch: "img/objekte3d/skilling/kochen/symbole/wolfsfleisch.webp",
  fleisch_verbrannt: "img/objekte3d/skilling/kochen/symbole/fleisch_verbrannt.webp",
  hasenbraten: "img/objekte3d/skilling/kochen/symbole/hasenbraten.webp",
  rinderbraten: "img/objekte3d/skilling/kochen/symbole/rinderbraten.webp",
  wildschweinbraten: "img/objekte3d/skilling/kochen/symbole/wildschweinbraten.webp",
  wolfsgulasch: "img/objekte3d/skilling/kochen/symbole/wolfsgulasch.webp",
  alter_hecht: "img/objekte3d/skilling/angeln/symbole/alter_hecht.webp",
  rezeptheft: "img/objekte3d/schriften/symbole/rezeptheft.webp",
  wildbret: "img/objekte3d/skilling/kochen/symbole/wildbret.webp",
  wildbretbraten: "img/objekte3d/skilling/kochen/symbole/wildbretbraten.webp",
  tempelabschrift: "img/objekte3d/schriften/symbole/tempelabschrift.webp",
};
for (const [id, b] of Object.entries(RUCKSACKBILDER)) if (GEGENSTAENDE[id]) { GEGENSTAENDE[id].bild = b; delete GEGENSTAENDE[id].symbol; }
/* ───────── #170 Pets als Gegenstände (KANON fd1014fd0): im Rucksack, „Folgen lassen“ oder „Wegschicken“, in die Bank – gebunden, festes Bild ───────── */
for (const P of Object.values(PETS)) GEGENSTAENDE[petGegenstand(P.id)] = { id: petGegenstand(P.id), name: P.name, art: "Begleiter", seltenheit: "legendaer", untauschbar: true, bild: P.bild,
  text: P.text || `Ein kleiner Begleiter, gefunden ${P.tat}. Aus dem Rucksack heraus folgt er dir – alle sehen ihn. Gebunden: nicht handelbar.` };

/* ───────── A3 Tod (doku/konzepte/tod.md): interne Werte für „die 5 wertvollsten“ – Regel des Nutzers (KANON, gegnerbeute-berufe.md a1e651530):
   Rohstoffe ohne Ladenwert ≈ 2 × Berufsstufe (Stämme, Erze, rohe Fische: Stufe zum Sammeln; Stoffe, ungespannte Bögen, Schäfte, Federsiegel: Stufe des Rezepts),
   Barren und Leder das Doppelte ihres Rohstoffs (Barren: 2 × Erz; Leder: 2 × (2 × Gerbstufe)). Splitterkern: 2 × 55 (Drop des Obersten Rabenpriesters).
   Gegenstände mit Ladenpreis oder eigenem „wert“ behalten diesen. Ausgerechnet aus BAEUME, ADERN, FISCHE und REZEPTE (Stand A3). */
{ const TW: Record<string, number> = { stamm_eiche: 2, stamm_tanne: 20, stamm_eibe: 40, stamm_moorweide: 70, stamm_kernbaum: 90, stamm_weltenbaum: 130, barren_kupfer: 4, barren_eisen: 40, barren_schwarzeisen: 80, barren_sterneisen: 140, barren_splittereisen: 180, barren_ureisen: 260, bogensehne: 2, leder_weich: 40, leder_gehaertet: 80, leder_moor: 140, leder_splitter: 180, leder_ur: 260, stoff_hanf: 2, stoff_fein: 40, stoff_mond: 70, stoff_splitter: 90, stoff_welten: 130, erz_kupfer: 2, erz_eisen: 20, erz_schwarzeisen: 40, erz_sterneisen: 70, erz_splittereisen: 90, erz_ureisen: 130, fisch_bachling_roh: 2, fisch_muehlbarsch_roh: 20, fisch_moorhecht_roh: 40, ungespannt_mondkurzbogen_gewoehnlich: 22, ungespannt_mondkurzbogen: 42, ungespannt_mondkurzbogen_episch: 72, ungespannt_mondkurzbogen_legendaer: 92, ungespannt_mondkurzbogen_mythisch: 132, ungespannt_mondlangbogen_gewoehnlich: 28, ungespannt_mondlangbogen: 48, ungespannt_mondlangbogen_episch: 78, ungespannt_mondlangbogen_legendaer: 98, ungespannt_mondlangbogen_mythisch: 138, schaft_sternarmbrust_gewoehnlich: 32, schaft_sternarmbrust: 52, schaft_sternarmbrust_episch: 82, schaft_sternarmbrust_legendaer: 102, schaft_sternarmbrust_mythisch: 142, federsiegel: 60, fisch_wels_roh: 90, fisch_glutwels_roh: 130, fisch_klippenbarsch_roh: 70, fisch_seeaal_roh: 90, fisch_silberbarsch_roh: 140, fisch_sturmhecht_roh: 160, fisch_tiefseeaal_roh: 180, splitterkern: 110 };
  for (const [g, w] of Object.entries(TW)) if (GEGENSTAENDE[g]) GEGENSTAENDE[g].todWert = w; }

/* #190 Ankerholm (Quest „Gestrandet auf Ankerholm“): Kiefernstamm für den Mast, Schiffsbeschläge vom Amboss – beides Questgegenstände (Bilder vorerst aus dem Bestand) */
GEGENSTAENDE.stamm_kiefer = { id: "stamm_kiefer", name: "Kiefernstamm", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, stapel: 10, bild: "img/objekte3d/skilling/erzeugnisse/stamm_tanne.webp",
  text: "Ein gerader Kiefernstamm von der Insel. Telse braucht drei davon für den neuen Mast der Seeschwalbe." };
GEGENSTAENDE.schiffsbeschlaege = { id: "schiffsbeschlaege", name: "Schiffsbeschläge", art: "Questgegenstand", seltenheit: "anfaenger", untauschbar: true, bild: "img/objekte3d/skilling/erzeugnisse/barren_kupfer.webp",
  text: "Kupferne Beschläge für Mast und Ruder der Seeschwalbe, frisch vom Amboss. Telse wartet darauf." };

/* ───────── A5 (#180, gegnerbeute-berufe.md): Ergebnisse der neuen Rezepte aus Gegnerbeute – alle handelbar; Bilder und Modelle von Figuren (342b9fe40) ───────── */
{ const KO = "img/objekte3d/skilling/kochen/", KR = "img/objekte3d/kraeuterkunde/", BE = "img/objekte3d/beute/";
  GEGENSTAENDE.krebsscheren_salzkruste = { id: "krebsscheren_salzkruste", name: "Krebsscheren in Salzkruste", art: "Essen", seltenheit: "selten", bild: KO + "symbole/krebsscheren_salzkruste.webp", modell3d: KO + "krebsscheren_salzkruste.glb", trank: "krebsscheren_salzkruste",
    text: "Krebsscheren, in Salz in der Glut gegart und mit dem Messerrücken geknackt. Heilt 11 Lebenspunkte." };
  VERBRAUCH.krebsscheren_salzkruste = { id: "krebsscheren_salzkruste", name: "Krebsscheren in Salzkruste", art: "Essen", seltenheit: "selten", heilt: { fest: 11, anteil: 0 }, stapelbar: false, modell: "",
    werte: [["Heilung", "11 (nicht über das maximale Leben)"], ["Stapelbar", "nein"]], text: "In der Glut gegart." };
  GEGENSTAENDE.scherenragout = { id: "scherenragout", name: "Scherenragout", art: "Essen", seltenheit: "selten", bild: KO + "symbole/scherenragout.webp", modell3d: KO + "scherenragout.glb", trank: "scherenragout",
    text: "Krebsfleisch und Wolfsfleisch, lange im Kessel geschmort. Heilt 15 Lebenspunkte; Defense +3 für 5 Minuten." };
  VERBRAUCH.scherenragout = { id: "scherenragout", name: "Scherenragout", art: "Essen", seltenheit: "selten", heilt: { fest: 15, anteil: 0 }, wirkung: "scherenragout", stapelbar: false, modell: "",
    werte: [["Heilung", "15 (nicht über das maximale Leben)"], ["Wirkung", "Defense +3 für 5 Minuten (ersetzt anderes Essen)"], ["Stapelbar", "nein"]], text: "Lange im Kessel geschmort." };
  for (const [id, name, selt, w, text] of [
    ["panzersud", "Panzersud", "gewoehnlich", "Defense +3 für 5 Minuten", "Ein grauer Sud aus Eisenhut und gemahlener Krebsschere. Schmeckt nach Kalk und Meer."],
    ["steinhaut_sehr_stark", "Steinhaut (sehr stark)", "episch", "Defense +6 für 5 Minuten", "Steinhaut mit Chitin statt Golemstein gebraut. Die Haut wird hart wie ein Panzer."]] as [string, string, Seltenheit, string, string][]) {
    GEGENSTAENDE[id] = { id, name, art: "Trank", seltenheit: selt, bild: KR + "symbole/" + id + ".webp", modell3d: KR + id + ".glb", trank: id, text: `${text} ${w}.` };
    VERBRAUCH[id] = { id, name, art: "Trank", seltenheit: selt, heilt: { fest: 0, anteil: 0 }, wirkung: id, flaeschchen: true, stapelbar: false, modell: KR + id + ".glb",
      werte: [["Wirkung", w], ["Danach", "leeres Fläschchen"]], text: w }; }
  GEGENSTAENDE.fellhaube = { id: "fellhaube", name: "Fellhaube", platz: "kopf", art: "Leichte Rüstung", seltenheit: "selten", ebenen: ["kopf.helm.fellhaube"], bild: BE + "symbole/fellhaube.webp", modell3d: BE + "fellhaube.glb",
    anforderung: { skill: "defense", level: 40 }, abwehr: { nah: 10, fern: 12, magie: 7 } /* Balance 18.12.: wie die Jägerkleidung ×1,15 (bleibt zwischen Jägerkapuze episch und legendär) */, bonus: { fernAngriff: 5, genau: -1 },
    text: "Eine Haube aus grauem Wolfsfell, innen mit Garn gesteppt. Warm, leicht und leise – für Schützen." }; }

/* ───────── A5 (#180) mit den Bausteinen von Systeme: Federköder, Leichtfuß-Trank, Aufwertungsmittel und aufgewertete Stücke, Wachtsiegel, Grünlicht-Kern.
   Aufwertung „+1 Stufe“ (Konzept): das legendäre Stück bekommt die Abwehr der mythischen Stufe (Chitinplatten nur die Fernkampf-Abwehr),
   Anforderung = Stufe des Rezepts; Boni, Modell und Bild bleiben. Liste deckungsgleich mit AUFWERTUNGEN in handwerk.ts (Test gegnerbeute-berufe). ───────── */
{ const BE = "img/objekte3d/beute/", KR = "img/objekte3d/kraeuterkunde/";
  const M = (id: string, name: string, art: string, selt: Seltenheit, text: string, mehr: Partial<Gegenstand> = {}) => {
    GEGENSTAENDE[id] = { id, name, art, seltenheit: selt, bild: BE + "symbole/" + id + ".webp", modell3d: BE + id + ".glb", text, ...mehr }; };
  M("federkoeder", "Federköder", "Köder", "gewoehnlich", "Ein bunter Köder aus Federn und Garn. Hering, Klippenbarsch und Seeaal beißen darauf öfter als auf den Wurm – er wird zuerst verbraucht.", { stapel: 1000 });
  M("fellfutter", "Fellfutter", "Rohstoff", "selten", "Wolfsfell, zugeschnitten und mit Garn gesteppt. An der Werkbank unter eine legendäre Jägerrüstung genäht, hält sie mehr aus.", { stapel: 1000 });
  M("chitinplatten", "Chitinplatten", "Rohstoff", "selten", "Chitin, in feste Platten geschnitten. Auf einen Kernholzschild genietet, fängt er Pfeile besser ab.", { stapel: 1000 });
  M("wachtstahl", "Wachtstahl", "Rohstoff", "selten", "Eisen, mit dem Staub eines Wachtsteins geschmolzen. Damit wird legendäre Splittereisen-Rüstung härter.", { stapel: 1000 });
  M("wachtsiegel", "Wachtsiegel", "Siegel", "selten", "Ein Wachtstein, mit Splittern gebunden. Einmal benutzt, bringt er dich zum Hafen von Grauwacht – dann zerfällt er.",
    { stapel: 100, reise: { x: 6741.5, y: 5754.5, region: "fl_201_169", text: "Das Siegel zerfällt. Du stehst am Hafen von Grauwacht." } });
  M("gruenlicht_kern", "Grünlicht-Kern", "Rohstoff", "selten", "Ein kleiner, warmer Kern aus einem Grünlicht. Am Bindestein lädt er eine Waffe grün: Treffer heilen dann manchmal.", { stapel: 1000, bild: BE + "symbole/gruene_ladung.webp", modell3d: BE + "gruene_ladung.glb" });
  GEGENSTAENDE.leichtfuss_trank = { id: "leichtfuss_trank", name: "Leichtfuß-Trank", art: "Trank", seltenheit: "gewoehnlich", bild: KR + "symbole/leichtfuss_trank.webp", modell3d: KR + "leichtfuss_trank.glb", trank: "leichtfuss_trank",
    text: "Federn und Wegerich, hell und prickelnd. 10 % schneller laufen für 3 Minuten." };
  VERBRAUCH.leichtfuss_trank = { id: "leichtfuss_trank", name: "Leichtfuß-Trank", art: "Trank", seltenheit: "gewoehnlich", heilt: { fest: 0, anteil: 0 }, wirkung: "leichtfuss_trank", flaeschchen: true, stapelbar: false, modell: KR + "leichtfuss_trank.glb",
    werte: [["Wirkung", "10 % schneller laufen für 3 Minuten"], ["Danach", "leeres Fläschchen"]], text: "10 % schneller laufen für 3 Minuten" };
  const AUF: [string, string, number, string, boolean][] = [ /* Stück, Endung, Stufe, Zusatz im Namen, nur Fernkampf-Abwehr */
    ["jaegerkapuze_legendaer", "_fell", 55, "mit Fellfutter", false], ["jaegerwams_legendaer", "_fell", 55, "mit Fellfutter", false], ["jaegerhose_legendaer", "_fell", 55, "mit Fellfutter", false],
    ["sternenschild_legendaer", "_chitin", 60, "mit Chitinplatten", true],
    ["eisenwachthelm_legendaer", "_wachtstahl", 60, "aus Wachtstahl", false], ["eisenwacht_legendaer", "_wachtstahl", 60, "aus Wachtstahl", false], ["eisenbeinschienen_legendaer", "_wachtstahl", 60, "aus Wachtstahl", false]];
  for (const [basis, endung, level, zusatz, nurFern] of AUF) { const B = GEGENSTAENDE[basis], Y = GEGENSTAENDE[basis.replace("_legendaer", "_mythisch")]; if (!B || !B.abwehr || !Y || !Y.abwehr) continue;
    const abwehr = nurFern ? { ...B.abwehr, fern: Y.abwehr.fern } : { ...Y.abwehr };
    GEGENSTAENDE[basis + endung] = { ...B, id: basis + endung, name: `${B.name} ${zusatz}`, anforderung: { skill: "defense", level }, abwehr,
      text: `${B.text} Aufgewertet ${zusatz} – ${nurFern ? "hält Pfeile so gut ab wie die mythische Stufe" : "Abwehr wie die mythische Stufe"}.` }; } }

/* Lichtergrotte (Etappe 2, Konzept doku/konzepte/lichtergrotte.md, etappe2-werte.md): Lichtmarken und die sechs Ladenteile (T1). Gibt es nur über die Grotte (Server prüft Etappe 2 je Welt);
   die Daten stehen immer da, damit der Browser sie kennt. Lichtmarken: stapelbar, nicht tauschbar, nicht auf den Boden. Teile: Voraussetzung Defense 10, Modelle von Figuren (Ebenen ruestung.haende.* / ruestung.fuesse.*). */
{
  GEGENSTAENDE.lichtmarke = { id: "lichtmarke", name: "Lichtmarke", art: "Questgegenstand", seltenheit: "selten", untauschbar: true, stapel: 100000, bild: "img/objekte3d/symbole/lichtmarke.webp", modell3d: "img/objekte3d/lichtergrotte/lichtmarke.glb",
    text: "Ein kleiner, warmer Stein aus gebundenem Seelenlicht. Liam der Weise tauscht ihn in der Lichtergrotte gegen Schuhe. Nicht handelbar." };
  GEGENSTAENDE.lichtfunke = { id: "lichtfunke", name: "Lichtfunke", art: "Questgegenstand", seltenheit: "gewoehnlich", untauschbar: true, stapel: 10, bild: "img/objekte3d/symbole/lichtfunke.webp",
    text: "Das bekommst du für einen geschafften Durchgang in der Lichtergrotte. An der Lichtkiste löst du ihn ein. Höchstens 10 auf Vorrat." };
  GEGENSTAENDE.lichtschweif = { id: "lichtschweif", name: "Lichtschweif", art: "Questgegenstand", seltenheit: "legendaer", untauschbar: true, stapel: 1, bild: "img/objekte3d/symbole/lichtmarke.webp", modell3d: "img/objekte3d/lichtergrotte/lichtschweif.glb",
    text: "Ein Funkenschweif aus gebundenem Seelenlicht, ein Dank der Lichtergrotte. Nur ein Schmuckstück, es gibt ihn selten aus der Lichtkiste." };
  const L = (id: string, name: string, platz: "haende" | "fuesse", ebene: string, ab: [number, number, number], bonus: Gegenstand["bonus"], text: string) => {
    GEGENSTAENDE[id] = { id, name, platz, art: ab[2] > 0 && ab[0] === 0 ? "Stoffrüstung" : "Leichte Rüstung", seltenheit: "gewoehnlich", untauschbar: true, ebenen: [ebene], anforderung: { skill: "defense", level: 10 },
      abwehr: { nah: ab[0], fern: ab[1], magie: ab[2] }, bonus, text, bild: `img/objekte3d/ausruestung/lichtergrotte/${id}.webp` }; };
  L("haende_staerke", "Handschuhe der Stärke", "haende", "ruestung.haende.staerke", [3, 3, 0], { geschick: 2, staerke: 2 }, "Feste Handschuhe, die den Griff stärken. Bei den Jagdmeisterinnen gegen Jagdmarken.");
  L("fuesse_staerke", "Stiefel der Stärke", "fuesse", "ruestung.fuesse.staerke", [4, 4, -1], { staerke: 2 }, "Schwere Stiefel für einen sicheren Stand. Aus dem Laden der Lichtergrotte.");
  L("haende_waldlaeufer", "Waldläufer-Handschuhe", "haende", "ruestung.haende.waldlaeufer", [2, 2, 1], { fernAngriff: 3, fernStaerke: 1 }, "Weiche Handschuhe für eine ruhige Sehne. Bei den Jagdmeisterinnen gegen Jagdmarken.");
  L("fuesse_fernkampf", "Waldläufer-Schuhe", "fuesse", "ruestung.fuesse.fernkampf", [2, 2, 1], { fernAngriff: 2, fernStaerke: 1 }, "Leise Schuhe für Schützen. Aus dem Laden der Lichtergrotte.");
  L("haende_magie", "Magie-Handschuhe", "haende", "ruestung.haende.magie", [0, 0, 2], { genau: 3 }, "Dünne Handschuhe, durch die die Magie leichter fließt. Bei den Jagdmeisterinnen gegen Jagdmarken.");
  L("fuesse_magie", "Magie-Schnabelschuhe", "fuesse", "ruestung.fuesse.magie", [0, 0, 2], { genau: 2, magieSchaden: 1 }, "Spitze Schuhe mit leisem Leuchten. Aus dem Laden der Lichtergrotte.");
  /* Die zwei übrigen Schuhe (KANON 03.12.): Abwehrschuhe als Drop vom Wiedergänger (1 : 200), Schuhe der Leichtigkeit als Lohn der Kielmund-Quest „Der Brief des Ratsherrn“.
     Bild: vorläufig das der Stärke-Stiefel, bis Figuren eigene Symbole liefert */
  GEGENSTAENDE.fuesse_abwehr = { id: "fuesse_abwehr", name: "Abwehrschuhe", platz: "fuesse", art: "Schwere Rüstung", seltenheit: "gewoehnlich", ebenen: ["ruestung.fuesse.abwehr"], anforderung: { skill: "defense", level: 20 },
    abwehr: { nah: 6, fern: 6, magie: -1 }, text: "Schwere Stiefel aus Platte, wie die alten Stiefel der Wacht. Selten bei den Wiedergängern der Fahlen Weiten zu finden.", bild: "img/objekte3d/ausruestung/lichtergrotte/fuesse_staerke.webp" };
  GEGENSTAENDE.fuesse_leichtigkeit = { id: "fuesse_leichtigkeit", name: "Schuhe der Leichtigkeit", platz: "fuesse", art: "Leichte Rüstung", seltenheit: "gewoehnlich", untauschbar: true, ebenen: ["ruestung.fuesse.leichtigkeit"], sprintSpar: 0.1,
    text: "Geflügelte Laufschuhe ohne jeden Schutz. Beim Sprinten verbrauchen sie 10 % weniger Ausdauer. Lohn für den Boten von Kielmund.", bild: "img/objekte3d/ausruestung/lichtergrotte/fuesse_magie.webp" };
}

/* ---------- Etappe 2: Beute der Skilling-Bosse (KANON 03.12., Werte doku/konzepte/etappe2-werte.md §4) ----------
   Nischenteile T50–65: andere Werteaufteilung, je Teil +0,5 % Berufs-XP, beide Teile +3 unsichtbare Stufen im Beruf. Die Modelle baut der Nutzer über Figuren:
   bis dahin tragen die Teile die Ebenen ähnlicher Stücke (Platzhalter). Gesetzt wird nur, was die Server-Welt per Etappe-2-Bedingung fallen lässt. */
{ const B2 = "img/objekte3d/ausruestung/bilder/";
  GEGENSTAENDE.waldgottstab = { id: "waldgottstab", name: "Waldgottstab", platz: "waffe", art: "Stab", seltenheit: "legendaer", zweihand: true, ebenen: ["waffe.lindenstab"], bild: B2 + "lindenstab.webp", spezial: "ranken",
    anforderung: { skill: "magie", level: 60 }, waffe: { art: "magie", ticks: 5, reich: 6, flug: 13, genau: 22, magieStaerke: 172 },
    text: "Ein Stab aus dem Holz des Waldgottes. Spezialangriff Rankengriff: Ranken halten das Ziel 4 Sekunden fest, der Treffer macht dafür nur drei Viertel Schaden." };
  GEGENSTAENDE.steingolembogen = { id: "steingolembogen", name: "Steingolembogen", platz: "waffe", art: "Bogen", seltenheit: "legendaer", zweihand: true, ebenen: ["waffe.mondbogen.lang"], bild: B2 + "mondlangbogen.webp", spezial: "bruch",
    anforderung: { skill: "fernkampf", level: 60 }, waffe: { art: "fern", ticks: 6, reich: 8, flug: 18, fernAngriff: 55, fernStaerke: 128 } /* Nischenwaffen 18.12.: Takt 6 bleibt, härter: ~+3 % ggü. legendärem Langbogen */,
    text: "Ein schwerer Bogen aus Golemstein und Eibe. Weiter und härter als ein Langbogen, aber einen Tick langsamer. Spezialangriff Steinbruch: senkt alle Verteidigungen des Ziels 10 Sekunden lang um 15 %." };
  const T = (id: string, name: string, platz: "brust" | "beine", art: string, ebene: string, ab: [number, number, number], bonus: Gegenstand["bonus"], beruf: string, text: string) => {
    GEGENSTAENDE[id] = { id, name, platz, art, seltenheit: "episch", ebenen: [ebene], anforderung: { skill: "defense", level: 55 }, abwehr: { nah: ab[0], fern: ab[1], magie: ab[2] }, bonus, berufXp: { beruf, anteil: 0.005 }, text, bild: B2 + "magierrobe.webp" }; };
  T("waldmagier_robe", "Waldmagier-Robe", "brust", "Stoffrüstung", "ruestung.brust.waldmagier", [8, 8, 24], { genau: 28, magieSchaden: 1 }, "holzfaellerei", "Eine Robe aus Bast und grünem Stoff, die nach Harz riecht. Viel Zauberkraft, kaum Schutz. Je Teil +0,5 % Holzfällerei-XP.");
  T("waldmagier_rock", "Waldmagier-Rock", "beine", "Stoffrüstung", "ruestung.beine.waldmagier", [6, 6, 18], { genau: 22 }, "holzfaellerei", "Ein Rock aus Bast und Blättern. Mit der Robe zusammen: +3 unsichtbare Stufen Holzfällerei. Je Teil +0,5 % Holzfällerei-XP.");
  T("bergmann_jacke", "Bergmann-Jacke", "brust", "Leichte Rüstung", "ruestung.brust.bergmann", [55, 48, 30], { fernAngriff: 18, genau: -15 }, "bergbau", "Zähes Leder mit Erzplättchen. Viel Schutz im Nahkampf, wenig Angriff. Je Teil +0,5 % Bergbau-XP.");
  T("bergmann_hose", "Bergmann-Hose", "beine", "Leichte Rüstung", "ruestung.beine.bergmann", [30, 24, 15], { fernAngriff: 11, genau: -10 }, "bergbau", "Eine Lederhose mit Knieplatten aus Erz. Mit der Jacke zusammen: +3 unsichtbare Stufen Bergbau. Je Teil +0,5 % Bergbau-XP.");
  /* Symbolbilder der neuen Modelle des Nutzers (Godot-Spiel #625, 16.12.): Mann-Fassung je Ebene, für alle 12 Teile (Hände, Füße, Waldmagier, Bergmann) */
  for (const id of ["haende_staerke", "haende_waldlaeufer", "haende_magie", "fuesse_staerke", "fuesse_fernkampf", "fuesse_magie", "fuesse_abwehr", "fuesse_leichtigkeit", "waldmagier_robe", "waldmagier_rock", "bergmann_jacke", "bergmann_hose"]) {
    const G = GEGENSTAENDE[id]; if (G && G.ebenen && G.ebenen[0]) G.bild = `img/figuren-echt3d/held5/held5mann.teile/${G.ebenen[0]}.symbol.webp`; }
  SETS.waldmagier = { id: "waldmagier", name: "Waldmagier", teile: ["waldmagier_robe", "waldmagier_rock"], berufStufen: { beruf: "holzfaellerei", plus: 3 }, text: "Robe und Rock angelegt: +3 unsichtbare Stufen Holzfällerei, die Schläge gelingen öfter." };
  SETS.bergmann = { id: "bergmann", name: "Bergmann", teile: ["bergmann_jacke", "bergmann_hose"], berufStufen: { beruf: "bergbau", plus: 3 }, text: "Jacke und Hose angelegt: +3 unsichtbare Stufen Bergbau, die Schläge gelingen öfter." };
}

// Nach allen Vorlagen, ihren Balancing- und Bildkorrekturen registrieren.
export const NEUE_GEGENSTAENDE = neueGegenstaende(neueDaten, GEGENSTAENDE, PASSIVE, SELTENHEITEN, archetypen);
Object.assign(GEGENSTAENDE, NEUE_GEGENSTAENDE);
