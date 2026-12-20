import wechselgegner from "./wechselgegner.json";
import type { Angriffsphase, Kombischritt, Trefferwirkung, Eigenwirkung } from "./kampfeffekte";
/*
 * Mythara Echtzeit – die Spielsimulation (Kampfsystem 0.1). Sie allein entscheidet über Bewegung, Treffer, Schaden und Tod.
 * Der Server lässt sie laufen und schickt Zustände an den Client; ohne Server kann der Browser sie ersatzweise selbst rechnen.
 * Kein Zugriff auf Browser, Netz oder Uhr: nur Zustand + Eingaben + Zeitschritt. Alle Zahlen stehen in config.ts.
 *
 * Reihenfolge bei jedem Angriff (siehe treffen): 1 prüfen (Reichweite, Sicht) · 2 Trefferwurf · 3 Schadenswurf · 4 Boni · 5 Block und Schutz · 6 Leben
 */
import { FAEHIGKEITEN } from "./faehigkeiten";
import { ANGRIFFSCLIPS } from "./angriffsclips";
import { Ausdauer } from "./sprint";
const UMWEG = 4; /* Felder: so viel länger darf der Umweg eines Gegners sein */
import { GEHEN_TEMPO, SPRINT_TEMPO_FELDER, feldAbstand, schrittLaenge, nahkampfFeld, kreuzFelder, mitte, inMitte, richtungsSchritt, schrittFrei } from "./feld";
/** Bis zu diesem Fernkampf-Level lehrt die Zielscheibe etwas (danach keine XP mehr) */
/** #190: was eine Übungspuppe anzeigt, wenn die falsche Kampfart sie trifft */
const NUR_ART = { nah: "spürt nur Nahkampf", fern: "spürt nur Fernkampf", magie: "spürt nur Magie" } as const;
export const ZIELSCHEIBE_BIS = 10;
import { Kampfwerte, SkillXp, Art, LP_XP_JE_SCHADEN, ERHOLUNG, LP_REGEN_SEK, levelAus, NULL_XP, SKILLS, schadenWurf, xpZiel, gegnerWerte, trefferChance, type GegnerV3, TICK as KAMPF_TICK } from "./kampfwerte";
import { DT, HELDEN, MONSTER, type MonsterDef, aggroGegen, K, HELDENREIHE, Modus, Schadensart, STAERKE, HELDENSTUFE, HELDENEP, STUFENBONUS, stufeAusEp } from "./config";
const SB = (w: { held: boolean; typ: string; stufe?: number }) => STUFENBONUS(w.held ? w.stufe || HELDENSTUFE[w.typ] || 1 : 1); /* gemeinsame Welt: jeder Held hat seine eigene Stufe */
import { karteJetzt, karteNehmen, KartenStand, SchleuseStand, SCHUETZ, Punkt, START, LAGER, abstand, frei, schieben, weg, naechstFrei, begehbar, fels, KB, KH } from "./karte";
import { BOSSE } from "./bosse";
import { Raster } from "./raster"; /* #244 */
import { JAGD_XP_MAL } from "./jagdxp";
/** Teleport-Streuung: so weit (Felder) sucht ankunftStreuen ein freies Feld, wenn der Bereich 4 × 6 blockiert ist */
export const STREU_SUCHE = 12;
import { PASSIVE, SEELENBRAND, type PassivId } from "./gegenstaende"; /* #151 */
import { SPEZIAL, SPEZ_KOSTEN, SPEZ_PLUS, SPEZ_ALLE_S, SPEZ_GENAU, type SpezialId } from "./spezial"; /* Etappe 2 */
import type { BossPhase } from "./boss";
import { ansageFelder, phaseBei, INSTANZ_LEER, ANSAGE_VORLAUF, QUEST_STAERKE, BOSS_BEUTE_ANTEIL, STREIF_ANTEIL, SCHWAECHE, type BossFassung, type Ansage, type Ruf, type BossDef, type InstanzDef, type InstanzGegner } from "./boss";

/** Max Hit × (1 + Bonus); der Bruchteil wird zur Chance auf +1 (sonst verpufft der Bonus bei kleinen Max Hits: 3 × 1,15 → 3) */
const mehrMax = (max: number, bonus: number, z: number): number => { const roh = max * (1 + bonus), g = Math.floor(roh); return g + (z < roh - g ? 1 : 0); };
export type Taste = "q" | "e" | "r";
export type Eingabe =
  | { t: "richtung"; x: number; y: number }  // direkt steuern: Laufrichtung in der Welt (Länge 0 bis 1), 0/0 = stehen bleiben
  | { t: "lauf"; x: number; y: number }      // zu einem Punkt laufen (Wegsuche)
  | { t: "auto"; an: boolean }               // Autoangriff: an = wer mich angreift, bekommt sofort Antwort; aus = nur angeklickte Gegner
  | { t: "ziel"; id: number }                // Ziel wählen: Gegner (angreifen in Reichweite) oder im Heilmodus ein Verbündeter; id 0 = kein Ziel
  | { t: "faehig"; taste: Taste; x: number; y: number } // Fähigkeit in Richtung des Punktes
  | { t: "modus" }                           // Kippschalter: zwischen erster und zweiter Waffe wechseln
  | { t: "halt" }
  | { t: "sprint"; an: boolean; wert?: number }  // Sprint an/aus (eigener Held, Kampfregeln v2); wert: Ausdauer in Prozent beim Betreten (nur einmal übernommen)
  | { t: "spezial"; an: boolean }
  | { t: "arbeit"; lv: number }                 // Etappe 2: ein Schlag für die Berufsphase eines Bosses in Reichweite (lv: Berufslevel, setzt der Server)               // Etappe 2: Spezialangriff für den nächsten Angriff markieren (an) oder zurücknehmen
  | { t: "neu" };

interface Dauer { t: number; jeSek: number; von: number; art: "blut" | "gift" | "brand" }
/** Boss-Baukasten: Stand eines Bosskampfes (Phase, Grundangriffe und Sekunden seit der letzten Ansage, benutzte Heilorte „Phase:Nr“, Beginn des Kampfes) */
/** Etappe 2: Reichweite (Felder) und Takt (s) der Schläge in der Berufsphase */
export const ARBEIT_WEIT = 4, ARBEIT_TAKT = 1.5;
interface BossLauf { /** Etappe 2: Berufsphase – offene Aufgaben und Schläge auf die laufende (BossPhase.aufgaben) */ aufgaben?: number; aufSchlag?: number; /** die Berufsphase, die diese Aufgaben gestellt hat (ein Treffer über die Grenze hinaus springt schon in die nächste Kampfphase) */ aufDef?: NonNullable<BossPhase["aufgaben"]>; phase: number; angriffe: number; t: number; heil: Record<string, number>; seit?: number; /** Schweben bis zu dieser Simulationszeit */ schwebBis?: number; /** eingegraben bis (BossPhase.eingraben) */ grabBis?: number; /** #160: nach dem Sturzflug am Boden bis */ bodenBis?: number; /** #175: Schwächefenster bis */ schwachBis?: number; /** #178: Sekunden je Ansage nach sek (Index in der Phase) – jede hat ihren eigenen Zähler */ tJe?: Record<number, number> }
interface Spec { wurfArt?: Schadensart; kombi?: Kombischritt; /** #151: der Nachhall selbst (löst keine Passive aus) */ nachhall?: boolean; grund: number; min?: number; /* Höchst- und Mindestschaden; ohne min: FAEHIG_MIN × grund */ art: Schadensart; flaeche?: boolean; wucht?: boolean; sicher?: boolean; mal?: number; untot?: number; nach?: string; /** Etappe 2: Spezialangriff dieses Treffers */ spezial?: SpezialId } // sicher: kein Trefferwurf (räumlich getroffen)
/** #122/#130: Gegner weiter als so viele Felder von jedem Helden ruhen (werden nicht gerechnet); jeder Spieler sieht Wesen bis SICHT_WEIT Felder */
/** #143 Streifgebiet: so weit (Felder) liegt das nächste Ziel höchstens, Pause dazwischen (s) */
/** Folge.angriff: so lange (s) ohne Ziel, dann geht der Gegner */
export const EINMAL_WEG = 20;
/** Spieltakt: rechnet die Simulation einen Schritt je Spiel-Tick (DT = 0,5 s)? Dann laufen Geschosse und Zeiten in ganzen Ticks */
export const imTickTakt = (): boolean => DT >= KAMPF_TICK - 1e-9;
/** Flugzeit eines Geschosses im Tick-Takt (eigene Riftmere-Regel): 1 Tick, dazu 1 Tick je angefangene 5 Felder über die ersten 2 hinaus – 2 Felder: 1, 6 Felder: 2, 10 Felder: 3 */
export const FLUG_FELDER_JE_TICK = 5;
/** Spieltakt: eine Zeit in Sekunden auf ganze Ticks (nächster, mindestens 1) */
export const aufTicks = (sek: number): number => Math.max(1, Math.round(sek / KAMPF_TICK)) * KAMPF_TICK;
export const flugTicks = (felder: number): number => 1 + Math.max(0, Math.ceil((felder - 2) / FLUG_FELDER_JE_TICK));
/** #212: höchstens so viele Statisten zugleich je Zone */
export const STATISTEN_MAX = 30;
/** Ab dieser Reichweite schlägt eine Nahkampfwaffe im Feldmodus über ein Feld hinweg zu (Speer, Reichweite 2) */
export const NAH_LANG = 2;
export const STREIF_SCHRITT = 18, STREIF_PAUSE: [number, number] = [3, 12];
/** Nutzer 17.12.: Kampftexte aus dem Würfelspiel (Klassen-Fähigkeiten, Monster-Kniffe) – im RPG nicht zeigen (sichtFuer filtert sie für Helden mit Kampfwerten) */
export const WUERFEL_TEXTE = new Set(["Jägermal", "Giftklinge", "von hinten", "unterbrochen!", "verwundbar!", "erstarrt!", "flieht!", "Hilfe!", "heilt"]);
const wuerfelText = (e: Ereignis): boolean => e.a === "text" && WUERFEL_TEXTE.has((e as { t?: string }).t || "");
/** Kampf-Prüfung 17.12.: so lange (s) bleibt ein toter Gegner mit tot=1 im Zustand (Todesanimation in der App; Server-Wert, App rechnet nichts) */
export const TOT_LIEGEN_S = 1.5;
export const AKTIV_WEIT = 48, SICHT_WEIT = 56, /** ab so vielen Wesen gilt das auch ohne Server (der Browser rechnet die Welt selbst) */ GROSS = 400;
export interface Wesen { cdS: number; ladeT: number; ladeX: number; ladeY: number; /* Spezialangriff: Pause, Rest der Ladezeit, Zielfläche */ id: number; held: boolean; typ: string; team: number; bot: boolean; x: number; y: number; r: number; blick: number; lp: number; max: number;
  pfad: Punkt[]; zielId: number; cdA: number; cdQ: number; cdE: number; cdR: number; cdM: number; modus: number; tot: boolean; wieder: number; heim: Punkt; gruppe: number; neuWeg: number; streifT?: number; /** #143 Streifgebiet: Rechteck x0, y0, x1, y1 – wandert für sich darin (heim = die Stelle, zu der es gerade geht) */ streif?: number[]; /** Einzelkampf: mit wem dieses Wesen gerade kämpft, bis wann (Simulationszeit) */ kampfMit?: number; kampfBis?: number; /** Held: Autoangriff (Standard an) */ auto?: boolean; rx: number; ry: number; fuehrer: number;
  aushol: number; ausholZiel: number; bollwerk: number; betaeubt: number; langsamT: number; langsamF: number; dauer: Dauer[]; dauerRest: number; malT: number; bruchT: number; bruchSperre: number; festSperre: number;
  schutz: number; schutzT: number; mrPlusT: number; spottT: number; spottId: number; giftHiebe: number; ruhe: number; /** v2: Zeit bis zum nächsten Regenerations-LP */ erholT?: number; /** Sprint (eigener Held) */ ausdauer?: Ausdauer; ausdauerDa?: boolean; wach: boolean;
  /* gemeinsame Welt: eigene Stufe und Erfahrung je Spielerheld, Rest der Heil-EP */ stufe?: number; ep?: number; heilRest?: number;
  /** gemeinsame Kampfwelt: Werte des Gebiets, aus dem das Lager stammt (sonst die der Karte) */ lagerAggro?: number; /** Jagdauftrag (Etappe 1, Held): Gegnerart des laufenden Auftrags – Treffer an ihr geben JAGD_XP_MAL Kampf-XP */ jagdTyp?: string; lagerLeine?: number; lagerWandern?: number; lagerStufe?: number;
  /** Zielscheiben: darf dieser Held dort üben (Schalter oder Questschritt, setzt der Server)? */ zielscheibeFrei?: boolean;
  /** Schalter dieses Helden, die Gegner kennen (MonsterDef.aggressivNach, setzt der Server je Sekunde) */ schalterAn?: string[];
  /** eigener Held nach den Kampfregeln v1 (shared/kampfwerte.ts): seine Werte und die seit dem letzten Abholen verdienten Skill-XP */ kw?: Kampfwerte; xpNeu?: SkillXp; /** Bruchteile noch nicht gebuchter XP je Skill */ xpRest?: SkillXp; /** offene Welt: Aggro-Zeitmesser des Helden (Ankerpunkt, Sekunden seit dort) */ aggroAnker?: Punkt; aggroZeit?: number;
  /** Fliehen (MonsterDef.fliehen): läuft gerade zu diesem Kumpan; geflohen = in diesem Leben schon einmal; heim0 = das eigene Lager (heim zieht zum Kumpan mit) */ flucht?: number; geflohen?: boolean; heim0?: Punkt;
  /** #180: Laufen mal aus Wirkungen (Leichtfuß; der Server setzt es je Sekunde) */ tempoMal?: number;
  /** Instanz (shared/boss.ts): die Kopie, zu der dieses Wesen gehört – es sieht und trifft nur Wesen derselben Kopie; welle: Nummer seiner Welle */ instanz?: string; welle?: number; /** #116: Schaden mal (Boss in der Quest-Kopie) */ schadenMal?: number; /** #160: Abwehr mal (Boss in der Quest-Kopie) */ abwehrMal?: number; /** aus den Gegnerplätzen der Welt (#130) */ gp?: boolean;
  /** vom Boss gerufen (Kennung des Bosses): kehrt nicht wieder; weg = verschwindet am Ende des Schritts */ helfer?: number; weg?: boolean; /** Folge.angriff (E3): erscheint einmal für einen Kampf, kehrt nicht wieder; einmalT: Zeit ohne Ziel */ einmal?: boolean; einmalT?: number;
  /** Boss-Baukasten: Stand des Kampfes; laufende Ansage (Rest in s, Felder, Angriff); Trinken am Heilort (Rest in s, Anteil des Lebens) */ boss?: BossLauf; ansage?: { t: number; felder: [number, number][]; a: Ansage; /** #175: wer bei der Ansage in der Gefahrenzone stand */ drin?: number[]; /** #178: Schaden während der Ansage (Unterbrechen) */ getroffen?: number }; trinkT?: number; trinkN?: number;
  /** Kampf-Prüfung 17.12.: Rest der Liegezeit eines toten Gegners (s, TOT_LIEGEN_S) */ liegT?: number; /** Etappe 2: nächster Schlag der Berufsphase frühestens */ arbeitBis?: number; /** #102: unangreifbar bis (Simulationszeit: Flackern, Eingraben des Bosses); Flackern-Takt; eingegraben (Sand-Auftauchen, nicht im Zustand) und die laufende Ansage dazu */ weg0?: number; flackerT?: number; /** Heiler: Zeit seit dem letzten Heilen */ heilT?: number; vergraben?: boolean; auftauchen?: { t: number; x: number; y: number };
  /** Stilwechsel (MonsterDef.stile): der laufende Stil und seine Zeit; Verkleidung: was der Held angelegt hat (setzt der Server, MonsterDef.friedlichMit) */ stil?: number; stilT?: number; angelegt?: string[];
  /** Türen: für diesen Helden gesperrte Felder (Rechenfelder x0, y0, x1, y1) mit Text; wann zuletzt gemeldet */ sperren?: { f: number[]; t: string }[]; sperrZ?: number;
  /** #212 Filmmodus: Statist eines Admins – keine Beute, keine XP, kein Sieg, zählt nirgends; tötet keinen Helden */ statist?: boolean;
  /** Spezialangriff (shared/spezial.ts, Etappe 1): Energie 0–100, nächster Angriff markiert, Sekunden seit dem letzten Zuwachs; Verteidigung gesenkt bis (Rest in s, Steingolembogen) */ spezE?: number; /** Filmmodus (Admin-Welt, nur gesetzt über film_spezial): dieser Spezialangriff geht immer, ohne Waffe, Ladung und Energie */ filmSpezial?: SpezialId; /** Filmmodus (Admin-Welt): verliert keine Lebenspunkte */ filmGott?: boolean; /** Filmmodus (Admin-Welt): greift den nächsten Gegner selbst an */ filmAngriff?: boolean; spezMark?: boolean; spezT?: number; senkT?: number; senkung?: number; magieSenkung?: number; /** Arkan-Siegel: Magie-Abwehr gesenkt, Rest in s */ mrSenkT?: number; /** Eisenschuss: Abwehrzuwachs (alle Arten) und Rest in s */ abwehrPlus?: number; abwehrPlusT?: number }
export interface Geschoss { id: number; x: number; y: number; zielId: number; zx: number; zy: number; tempo: number; von: number; spec: Spec; knall: number; art: string; /** Spieltakt: noch so viele Ticks im Flug; neu = in diesem Schritt abgeschossen (erst sichtbar, dann fliegen) */ ticks?: number; neu?: boolean }
export type Ereignis = { a: "schaden"; id: number; n: number; art?: string } | { a: "null"; id: number } | { a: "block"; id: number } | { a: "heil"; id: number; n: number } | { a: "hieb"; id: number; /** Ziel der visuellen Flugbahn, unabhängig vom Trefferwurf. */ ziel?: number; /** 17.12.: Bewegungsname des Angriffs (Clip im Modell) */ b?: string } | { a: "aushol"; id: number; t: number } | { a: "ep"; x: number; y: number; n: number; id?: number } | { a: "stufe"; id: number; s: number } | { a: "schleuse"; x: number; y: number } | { a: "auftauchen"; id: number; x: number; y: number } | { a: "blinzeln"; id: number; x: number; y: number } | { a: "aufstehen"; id: number; x: number; y: number } | { a: "laden"; id: number; x: number; y: number; r: number; t: number } | { a: "speien"; id: number; x: number; y: number; r: number } | { a: "anlegen"; id: number; t: number }
  /* Boss-Baukasten und Instanzen (shared/boss.ts): Felder leuchten t Sekunden vorher; neue Phase; trinkt/heilt; Boss besiegt (alle, die Schaden gemacht haben, Kampfdauer); Welle einer Kopie gefallen */
  | { a: "ansage"; id: number; name: string; felder: [number, number][]; t: number; /** #160: Bewegung des Modells */ b?: string; /** 17.12.: Effekt-Rezept (netz/effekte.json) */ fx?: string } | { a: "bossphase"; id: number; nr: number; text?: string } | { a: "trinken"; id: number; t: number; text?: string }
  | { a: "aufgabe"; id: number; rest: number; beruf?: string; text?: string } | { a: "arbeit"; besitzer: number; beruf: string; xp: number } | { a: "flackern"; id: number; t: number } | { a: "eingraben"; id: number; t: number } | { a: "boee"; id: number; t: number }
  | { a: "schweben"; id: number; t: number } | { a: "landen"; id: number; text?: string } | { a: "stil"; id: number; nr: number; name?: string; text?: string }
  | { a: "boss"; typ: string; ids: number[]; sek: number } | { a: "welle"; instanz: string; nr: number; fertig: boolean }
  | { a: "knall"; x: number; y: number; r: number; farbe: string } | { a: "erlegt"; typ: string; besitzer: number } | { a: "beteiligt"; typ: string; ids: number[]; x: number; y: number } | { a: "treffer"; typ: string; von: number; art: string } | { a: "beute"; x: number; y: number; besitzer: number; /** Gegenstand, Anzahl, Bedingung (nur wenn der Bezwinger sie erfüllt – prüft der Server) */ g: [string, number, string?][] } | { a: "tot"; id: number } | { a: "splitter"; x: number; y: number; n: number } | { a: "stoss"; id: number } | { a: "text"; id: number; t: string } | { a: "spezial"; id: number; s: SpezialId; anim: string; /** 17.12.: Effekt-Rezept */ fx?: string; z?: number } | { a: "ranken"; id: number; t: number } | { a: "bruch"; id: number; t: number };
/* Merkmale je Wesen im Zustand, als Bits */
export const BIT = { bollwerk: 1, betaeubt: 2, langsam: 4, dauer: 8, mal: 16, schild: 32, aushol: 64, schutz: 128 };
/** Essen und Trinken im Kampf (Wunsch des Nutzers 1.12., wie im Genre üblich): kostet so viele Kampf-Ticks – der nächste Angriff verschiebt sich, das Ziel bleibt */
export const ESSEN_TICKS = 3;
/** Den nächsten Angriff des Wesens um ticks Kampf-Ticks verschieben – höchstens auf so viel, nicht addiert (Essen und Trank im selben Takt: zählt einmal) */
export function angriffVerzoegern(w: Wesen, ticks = ESSEN_TICKS, dt = DT): void { w.cdA = Math.max(w.cdA, ticks * KAMPF_TICK - dt / 2); }
export interface Zustand {
  /** Optionaler visueller Zustand sichtbarer Gegner, nur in der persönlichen Serverausgabe. */
  formen?: Record<string, { stil: number; phase: number }>;
  tick: number; phase: "lauf" | "sieg"; zeit: number; splitter: number; besiegt: number; monster: number;
  w: Array<[number, number, string, number, number, number, number, number, number, number, number, number, number]>; // id, held, typ, team, x, y, blick, lp, max, bits, tot, schutz, modus
  g: Array<[number, number, number, string]>; b?: Array<[number, number, number, number]>; /* Beute am Boden: id, x, y, Anzahl */ ev: Ereignis[]; st?: Record<string, [number, number]>; sl?: [number, number, number, number]; pr?: number; /* Herausforderung: 0 läuft, 1 geschafft, 2 verfehlt */ /* Schleuse: x, y, offen (1/0), Fortschritt beim Schließen 0–1 */ /* Stufe und Erfahrung je Held im Team */ ich: { id: number; cdQ: number; cdE: number; cdR: number; zielId: number; wieder: number; modus: number; stufe?: number; ep?: number; /** Kampfregeln v2: Skill-XP gesamt und Angriffsstil (0, 1 = Normal, 2) */ xp?: SkillXp; stil?: number; /** Sprint: Ausdauer in Prozent, an (1/0) */ ausdauer?: [number, number]; /** Etappe 2: Spezialenergie (0–100), nächster Angriff markiert (1), Waffe kann Spezial (1) */ spez?: [number, number, number] } }

/** Sicherheit 16.12.: so weit (Felder) darf ein Laufziel höchstens vom Helden entfernt sein */
export const LAUF_WEIT_MAX = 200;
// Neue Modelle behalten ID, Attribute und Angriffstakt der bestehenden Begegnung.
const wechselArten = new Map<string, Schadensart>();
for (const [typ, { art }] of Object.entries(wechselgegner)) {
  if (art !== "nah" && art !== "fern" && art !== "magie") throw Error("wechselgegner.json: unbekannte Angriffsart für " + typ);
  wechselArten.set(typ, art);
}
export class Sim {
  /** Nur die serverseitige Einrichtung des dedizierten Adminprozesses aktiviert die Umstellung. */
  wechselgegnerAn = false;
  private wechselAngriffe = new WeakMap<MonsterDef["angriff"], MonsterDef["angriff"]>();
  /** Optionaler Beobachter für tatsächlich wirksame Grundangriffe eines Gegners. */
  gegnerTrefferBild?: (typ: string, art: Schadensart, zielId: number) => void;
  eventXpMal = 1; /** Serverereignisse skalieren nur neu erworbene Kampf-XP. */
  /** Takt dieser Simulation (s je Schritt): beim Anlegen der globale (config DT); Kampagnenkämpfe auf dem Server behalten 1/20 auch im Spieltakt der Welt */
  dt = DT;
  /** Schritte je Sekunde für diese Simulation setzen (vor dem ersten Schritt) */
  taktSetzen(n: number): void { this.dt = 1 / n; }
  /** Spieltakt dieser Simulation: ein Schritt je Spiel-Tick */
  tickTakt(): boolean { return this.dt >= KAMPF_TICK - 1e-9; }
  tick = 0; zeit = 0; phase: "lauf" | "sieg" = "lauf"; splitter = 0; besiegt = 0; monsterZahl = 0;
  wesen: Wesen[] = []; geschosse: Geschoss[] = []; ev: Ereignis[] = []; beute: { id: number; x: number; y: number; n: number }[] = [];
  private lauf = 1; private zs: number; private begleiter: string[];
  /** heldTyp: der Held des Spielers. begleiter: bis zu zwei weitere Helden, die der Rechner spielt. */
  /* eigene Karte, Gegnerstärke und Heldenstufen dieser Partie (beim Anlegen übernommen, vor jedem Schritt wieder eingesetzt) */
  /* Schleuse dieses Kampfes (oder keine): offen, Fortschritt beim Schließen, Zeit bis zur nächsten Welle */
  sl: (SchleuseStand & { offen: boolean; fort: number; warte: number; raus: number }) | null = null;
  /* Brut (Laich): je Mutter die Zeit bis zum nächsten Jungen, wie viele schon geschlüpft sind, und die Kennungen der Jungen */
  /** Herausforderung dieses Kampfes: 0 läuft, 1 geschafft, 2 verfehlt */
  probe = 0;
  private brut = new Map<number, { t: number; n: number; junge: number[] }>();
  /* wer noch einmal davonhuschen kann (Irrlichter am Teich) */
  private blinzler = new Set<number>();
  /* wer schon einmal wieder aufgestanden ist (Moorleichen) */
  private erhoben = new Set<number>();
  private karte: KartenStand = karteJetzt(); private staerke = { ...STAERKE }; private stufen: Record<string, number> = { ...HELDENSTUFE }; private epStand: Record<string, number> = { ...HELDENEP };
  private bereit(): void { karteNehmen(this.karte); Object.assign(STAERKE, this.staerke); for (const k of Object.keys(HELDENSTUFE)) delete HELDENSTUFE[k]; Object.assign(HELDENSTUFE, this.stufen); }
  constructor(public heldTyp = "schildwaechter", seed = 1, begleiter: string[] = []) { this.zs = (seed >>> 0) || 1; if (!HELDEN[this.heldTyp]) this.heldTyp = "schildwaechter";
    this.begleiter = (Array.isArray(begleiter) ? begleiter : []).filter((b, i, l) => HELDEN[b] && b !== this.heldTyp && l.indexOf(b) === i).slice(0, 2); this.aufbau(); }
  zf(): number { this.zs = (this.zs + 0x6d2b79f5) >>> 0; let t = this.zs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private neu(held: boolean, typ: string, team: number, p: Punkt, bot: boolean, gruppe = 0): Wesen {
    const lp = held ? Math.round(HELDEN[typ].lp * (1 + STUFENBONUS(HELDENSTUFE[typ] || 1).lp)) : Math.round(MONSTER[typ].lp * STAERKE.lp);
    const w: Wesen = { id: this.lauf++, held, typ, team, bot, x: p.x, y: p.y, r: held ? K.R_HELD : MONSTER[typ].r, blick: 0, lp, max: lp, pfad: [], zielId: 0, cdA: 0, cdQ: 0, cdE: 0, cdR: 0, cdM: 0, cdS: 5, ladeT: 0, ladeX: 0, ladeY: 0, modus: 0, tot: false, wieder: 0, heim: { x: p.x, y: p.y }, gruppe, neuWeg: 0, rx: 0, ry: 0, fuehrer: 0,
      aushol: 0, ausholZiel: 0, bollwerk: 0, betaeubt: 0, langsamT: 0, langsamF: 0, dauer: [], dauerRest: 0, malT: 0, bruchT: 0, bruchSperre: 0, festSperre: 0, schutz: 0, schutzT: 0, mrPlusT: 0, spottT: 0, spottId: 0, giftHiebe: 0, ruhe: 99, wach: false };
    if (!held && MONSTER[typ].eingegraben) w.vergraben = true; /* Sand-Auftauchen (#102) */
    this.wesen.push(w); this.wesenStand++; return w;
  }
  private aufbau(): void {
    this.wesen = []; this.geschosse = []; this.beute = []; this.tick = 0; this.zeit = 0; this.phase = "lauf"; this.splitter = 0; this.besiegt = 0; this.lauf = 1;
    const ich = this.neu(true, this.heldTyp, 0, START[0], false);
    this.begleiter.forEach((b, i) => { this.neu(true, b, 0, START[i + 1], true).fuehrer = ich.id; });
    this.blinzler.clear(); this.erhoben.clear(); for (const l of LAGER) { const m = this.neu(false, l.art, 1, l, true, l.gruppe); if (l.blinzeln) this.blinzler.add(m.id); if (l.aggro !== undefined) m.lagerAggro = l.aggro; if (l.leine !== undefined) m.lagerLeine = l.leine; if (l.wandern !== undefined) m.lagerWandern = l.wandern; if (l.stufe !== undefined) m.lagerStufe = l.stufe; if (l.gp) m.gp = true; if (l.streif) m.streif = l.streif; } this.monsterZahl = LAGER.length;
    this.brut.clear(); this.probe = 0; for (const l of SCHUETZ) this.neu(false, l.art, 0, l, true, 0); /* Schützlinge stehen auf der Seite der Helden */
    const S0 = this.karte.SCHLEUSE; this.sl = S0 ? { ...S0, offen: true, fort: 0, warte: S0.erst, raus: 0 } : null;
  }
  get ich(): Wesen { return this.weltZeit ? this.wesen.find((w) => w.held) || this.wesen[0] : this.wesen[0]; }
  /* ---------- Gemeinsame Welt (MMO): beliebig viele Spieler, Gegner kehren zurück, EP nach Schadensanteil ---------- */
  /** Ursprung der Karte in Weltfeldern: Instanzen, Türen und Heilorte stehen in Weltfeldern (der Server setzt ihn für die Kampfwelt) */ ursprung: [number, number] = [0, 0];
  /** Instanzen: je Kopie der Raum, die laufende Welle, ob sie steht, Pause bis zur nächsten, Sekunden ohne Spieler, alle Wellen gefallen */
  private inst = new Map<string, { def: InstanzDef; welle: number; da: boolean; pause: number; leer: number; fertig: boolean; fassung: BossFassung }>();
  weltZeit = 0; private anteile = new Map<number, Map<number, number>>(); private wiederkehr: { w: Wesen; t: number; blinz: boolean }[] = []; private splitterJe = new Map<number, number>(); private blinzStart = new Set<number>();
  /** Eine gemeinsame Welt: die Karte mit ihren Lagern, ohne Helden. Spieler kommen mit beitreten() dazu. */
  /** eigeneWerte (Kampfregeln v1, Weltzonen): Gegner mit ihren eigenen Werten aus MONSTER – ohne die Stufen-Skalierung (STAERKE) */
  static welt(seed: number, wiederkehrSek = K.WELT_WIEDERKEHR, eigeneWerte = false): Sim { const s = new Sim("schildwaechter", seed, []); s.wesen.shift(); s.weltZeit = wiederkehrSek; s.blinzStart = new Set(s.blinzler);
    if (eigeneWerte) s.eigeneWerteSetzen(); return s; }
  /** Gegner mit ihren eigenen Werten (ohne Stufen-Skalierung) – Weltzonen mit Kampfregeln v1, auch beim Rechnen im Browser */
  eigeneWerteSetzen(): void { this.eigeneWerte = true; for (const w of this.wesen) if (!w.held) { w.lp = w.max = MONSTER[w.typ].lp; const m = mitte(w); w.x = m.x; w.y = m.y; w.heim = mitte(w.heim); } }
  /** Feldbewegung („Felder und Schräge“, shared/feld.ts): in den Weltzonen (Kampfregeln v1/v2) läuft alles von Feldmitte zu Feldmitte, 1 Feld je Tick (Sprint 2),
   *  Nahkampf nur von N/O/S/W, Fernkampf nach Feldabstand. Die alten Kampagnenszenen bleiben stufenlos. */
  get felder(): boolean { return this.weltZeit > 0 && this.eigeneWerte; }
  private wegZu(a: Punkt, b: Punkt): Punkt[] { return weg(a, b, 0.3, this.felder); }
  /** Folge.angriff (E3, Tjark): ein Gegner erscheint an dieser Stelle und greift diesen Helden an; er kehrt nach dem Kampf nicht wieder und geht,
   *  wenn er EINMAL_WEG Sekunden kein Ziel hat */
  /** Etappe 1: einen Gegner an Weltfeld (x, y) hinstellen wie die Lager der Karte (die Welt hat ihn nur dort, wo Etappe 1 gilt; shared/etappe1_gegner.ts). Zurück: seine Kennung (0: unbekannte Art) */
  etappeGegner(art: string, x: number, y: number): number { if (!MONSTER[art]) return 0; const p0 = { x: x - this.ursprung[0], y: y - this.ursprung[1] }, p = this.felder ? mitte(p0) : p0, m = this.neu(false, art, 1, p, true, 0);
    if (this.eigeneWerte) m.lp = m.max = MONSTER[art].lp; m.heim = { x: p.x, y: p.y }; return m.id; }
  /** #212 Filmmodus: Statisten (Gegner) um p0 – ohne Beute, XP und Wertung; verschwinden nach dem Tod. Zurück: ihre Kennungen */
  statisten(art: string, p0: Punkt, anzahl: number): number[] { if (!MONSTER[art] || MONSTER[art].boss || BOSSE[art]) return []; const ids: number[] = [];
    for (let i = 0; i < Math.max(1, Math.min(STATISTEN_MAX, Math.floor(anzahl) || 1)); i++) { const a = (i / Math.max(1, anzahl)) * 2 * Math.PI, q = naechstFrei({ x: p0.x + Math.cos(a) * (2 + i * 0.4), y: p0.y + Math.sin(a) * (2 + i * 0.4) }), p = this.felder ? mitte(q) : q;
      if (this.wesen.filter((w) => w.statist && !w.tot).length >= STATISTEN_MAX) break;
      const m = this.neu(false, art, 1, p, true, 0); if (this.eigeneWerte) m.lp = m.max = MONSTER[art].lp; Object.assign(m, { statist: true, heim: { x: p.x, y: p.y }, streifT: 1e9 }); this.ev.push({ a: "auftauchen", id: m.id, x: m.x, y: m.y }); ids.push(m.id); }
    return ids; }
  /** #212: alle Statisten weg (ids: nur diese) */
  statistenWeg(ids?: number[]): number { let n = 0; for (const w of this.wesen) if (w.statist && !w.tot && (!ids || ids.includes(w.id))) { w.tot = true; w.weg = true; w.lp = 0; w.liegT = 0; /* weggeschickt, nicht besiegt: ohne Liegezeit */ this.ev.push({ a: "tot", id: w.id }); n++; } return n; }
  angreifer(art: string, p0: Punkt, zielId: number): Wesen | null { if (!MONSTER[art]) return null; const q = naechstFrei(p0), p = this.felder ? mitte(q) : q;
    const m = this.neu(false, art, 1, p, true, 0); if (this.eigeneWerte) m.lp = m.max = MONSTER[art].lp; Object.assign(m, { einmal: true, wach: true, zielId, heim: { x: p.x, y: p.y } }); this.monsterZahl++;
    this.ev.push({ a: "auftauchen", id: m.id, x: m.x, y: m.y }); return m; }
  /** #143 Streifgebiet: von Ziel zu Ziel (je STREIF_SCHRITT Felder weit, im Rechteck), dazwischen eine Pause. heim wandert mit dem Tier: die Leine gilt ab der Stelle,
   *  an der ein Kampf beginnt, danach geht es dorthin zurück; die Wiederkehr steht an der letzten Stelle im Gebiet */
  private streifen(w: Wesen): void { const [x0, y0, x1, y1] = w.streif!;
    if (w.lp < w.max) w.lp = Math.min(w.max, w.lp + w.max * K.HEIM_HEILUNG * this.dt);
    if (w.pfad.length) { w.heim.x = w.x; w.heim.y = w.y; return; }
    if (abstand(w, w.heim) > 1.5) { w.neuWeg -= this.dt; if (w.neuWeg <= 0) { w.pfad = this.wegZu(w, w.heim); w.neuWeg = 1; } return; } /* nach dem Kampf: zurück */
    w.streifT = (w.streifT ?? this.zf() * STREIF_PAUSE[1]) - this.dt; if (w.streifT > 0) return;
    w.streifT = STREIF_PAUSE[0] + this.zf() * (STREIF_PAUSE[1] - STREIF_PAUSE[0]);
    for (let i = 0; i < 6; i++) { const a = this.zf() * Math.PI * 2, r = 4 + this.zf() * STREIF_SCHRITT, k = (v: number, lo: number, hi: number) => Math.floor(Math.min(hi - 0.5, Math.max(lo + 0.5, v))) + 0.5;
      const p = { x: k(w.x + Math.cos(a) * r, x0, x1), y: k(w.y + Math.sin(a) * r, y0, y1) }; if (!begehbar(p.x, p.y)) continue;
      const pf = this.wegZu(w, p); if (pf.length) { w.pfad = pf; return; } } }
  /** Felder je Sekunde: Gehen 2, Sprint 4; Gegner 2 (Feste 0); Verlangsamung wirkt weiter */
  private feldTempo(w: Wesen): number { if (!w.held && !MONSTER[w.typ].tempo) return 0; return (w.ausdauer && w.ausdauer.faktor > 1 ? SPRINT_TEMPO_FELDER : GEHEN_TEMPO) * (w.langsamT > 0 ? 1 - w.langsamF : 1) * (w.tempoMal || 1); /* #180 Leichtfuß */ }
  /** In Reichweite? Feldmodus: Nahkampf nur N/O/S/W (locker: beim Treffen auch schräg daneben); Nahkampf mit Reichweite 2 (Speer) bis 2 Felder weit bei freier Sicht;
   *  sonst Feldabstand ≤ Reichweite und freie Sicht */
  private inReich(w: Wesen, z: Wesen, A: { art: string; reich: number }, locker = false): boolean {
    if (!this.felder) return abstand(w, z) - z.r <= A.reich + (locker ? (w.held ? 0.6 : 0.35) : 0) && frei(w, z);
    /* #229: die Sicht im Feldmodus von Feldmitte zu Feldmitte – mitten im Schritt streifte sie sonst an einer Säulenecke vorbei: der Gegner galt als in Reichweite,
       blieb stehen, ging zurück auf seine Feldmitte (dort verdeckt) und wieder los – ohne je zuzuschlagen (Oberster Rabenpriester an den Säulen des Thronsaals) */
    if (A.art === "nah" && A.reich >= NAH_LANG) { const d = feldAbstand(w, z); return d > 0 && d <= Math.floor(A.reich) && (d === 1 || frei(mitte(w), mitte(z))); } /* Speer: auch über ein Feld hinweg */
    if (A.art === "nah") return locker ? feldAbstand(w, z) <= 1 : nahkampfFeld(w, z);
    return feldAbstand(w, z) <= Math.max(1, Math.floor(A.reich)) + (locker ? 1 : 0) && feldAbstand(w, z) > 0 && frei(mitte(w), mitte(z)); }
  /** Wohin laufen, um z anzugreifen: Nahkampf das freie N/O/S/W-Feld, das am nächsten liegt (nicht von einem anderen Gegner belegt), sonst das Ziel selbst */
  private zielFeld(w: Wesen, z: Wesen, nah: boolean): Punkt {
    if (!this.felder || !nah) return { x: z.x, y: z.y };
    const belegt = (p: Punkt) => this.wesen.some((o) => o !== w && o !== z && !o.tot && !o.held && !w.held && feldAbstand(o.pfad.length ? o.pfad[o.pfad.length - 1] : o, p) === 0);
    const k = kreuzFelder(z).filter((p) => !fels(Math.floor(p.x), Math.floor(p.y))).sort((a, b) => schrittLaenge(w, a) - schrittLaenge(w, b));
    return k.find((p) => !belegt(p)) || k[0] || { x: z.x, y: z.y }; }
  /** Gegner im Feldmodus: ein Schritt direkt aufs Ziel – schräg, sonst waagerecht oder senkrecht. Geht das nicht, nur ein kurzer Umweg
   *  (höchstens UMWEG Felder länger als der gerade Abstand); sonst bleibt er stehen – Safespots bleiben möglich, aber nicht trivial */
  private dummerSchritt(w: Wesen, ziel: Punkt): Punkt[] {
    const i = Math.floor(w.x), j = Math.floor(w.y), zi = Math.floor(ziel.x), zj = Math.floor(ziel.y), dx = Math.sign(zi - i), dy = Math.sign(zj - j); if (!dx && !dy) return [];
    const ok = (a: number, b: number) => !fels(a, b);
    for (const [a, b] of [[dx, dy], [dx, 0], [0, dy]] as [number, number][]) if ((a || b) && schrittFrei(ok, i, j, a, b)) return [{ x: i + a + 0.5, y: j + b + 0.5 }];
    const um = this.wegZu(w, ziel); return um.length && um.length <= Math.max(Math.abs(zi - i), Math.abs(zj - j)) + UMWEG ? um : []; }
  /** Gerade gesteuert (Tasten/Stick): der nächste Schritt aufs Nachbarfeld in diese Richtung (schräg nur ohne Ecken zu schneiden; sonst die gerade Hälfte) */
  private richtungsFeld(w: Wesen): Punkt | null {
    const r = richtungsSchritt(w.rx, w.ry); if (!r) return null; const i = Math.floor(w.x), j = Math.floor(w.y), ok = (a: number, b: number) => !fels(a, b);
    for (const [dx, dy] of [r, [r[0], 0], [0, r[1]]] as [number, number][]) if ((dx || dy) && schrittFrei(ok, i, j, dx, dy)) return { x: i + dx + 0.5, y: j + dy + 0.5 };
    return null; }
  /** Einen schon vorhandenen Helden auf die Kampfregeln v1 stellen (Rechnen im Browser: der Held entsteht dort mit der Simulation) */
  heldV1(id: number, kw: Kampfwerte): void { const w = this.nach(id); if (!w || !w.held) return; w.kw = kw; w.ausdauer = w.ausdauer || new Ausdauer(); if (w.spezE === undefined) w.spezE = 100; w.xpNeu = { ...NULL_XP }; w.stufe = kw.heldenlevel; w.max = kw.max; w.lp = kw.max; }
  eigeneWerte = false; /** #212 Admin-Welt (Filmstudio): nichts zählt – keine Beute, XP, Splitter, Siege; Helden fallen nicht unter 1 LP */ ohneWertung = false; /** Admin-Welt mit eigenem Spielstand (Migration 061): Helden fallen nicht unter 1 LP, sonst zählt alles (im Admin-Stand) */ keinTod = false; /** Spezialangriffe an (Server: je Welt, Etappe 1) */ spezialAn = false; /** Nutzer 17.12.: in der Admin-Welt geht der Spezialangriff auch ohne Ladung (server/src/index.ts setzt es je Zone) */ spezialOhneLadung = false; /** Beute in höchstens drei Würfen (Server: je Welt, Etappe 1) */ beuteDrei = false; /** in diesem Rechenschritt beginnt ein Kampf-Tick (alle 0,5 s) */ aufTick = true;
  /** Ein Spieler betritt die Welt mit seinem Helden und dessen Erfahrung. Zurück: Kennung des Helden. */
  /** Teleport-Ankunft streuen (Schutz gegen Bots, Nutzer 02.12.): ein zufälliges Feld im Bereich 4 × 6 Felder um p (Spalten −2 … +1, Zeilen −3 … +2 um das Feld von p),
   *  begehbar (kein Fels, kein Wasser, keine Wand), von keinem Wesen belegt, außer Reichweite aller Gegner (ihre Aggro-Reichweite + 1 Feld). Ist der Bereich blockiert,
   *  das nächste solche Feld (bis STREU_SUCHE Felder weit), zuletzt das nächste begehbare. zufall: [0, 1) – nur der Server würfelt. */
  ankunftStreuen(p: Punkt, zufall: () => number = Math.random): Punkt { this.bereit();
    const ci = Math.floor(p.x), cj = Math.floor(p.y), nah = this.wesen.filter((w) => !w.tot && Math.abs(w.x - p.x) < STREU_SUCHE + 20 && Math.abs(w.y - p.y) < STREU_SUCHE + 20);
    const reich = (w: Wesen): number => { if (w.held || w.team === 0) return -1; /* Helden und ihre Verbündeten */ const D = MONSTER[w.typ]; return !D || D.aggressiv === false ? -1 : (D.aggroReich ?? w.lagerAggro ?? this.karte.AGGRO ?? K.AGGRO) + 1; };
    const gut = (i: number, j: number): boolean => { if (fels(i, j)) return false; const x = i + 0.5, y = j + 0.5;
      return !nah.some((w) => { const d = Math.hypot(w.x - x, w.y - y); return d < w.r + K.R_HELD || d <= reich(w); }); };
    const bereich: Punkt[] = []; for (let i = ci - 2; i <= ci + 1; i++) for (let j = cj - 3; j <= cj + 2; j++) if (gut(i, j)) bereich.push({ x: i + 0.5, y: j + 0.5 });
    if (bereich.length) return bereich[Math.min(bereich.length - 1, Math.floor(zufall() * bereich.length))];
    let best: Punkt | null = null, bd = Infinity; for (let i = ci - STREU_SUCHE; i <= ci + STREU_SUCHE; i++) for (let j = cj - STREU_SUCHE; j <= cj + STREU_SUCHE; j++) {
      const d = Math.hypot(i + 0.5 - p.x, j + 0.5 - p.y); if (d < bd && gut(i, j)) { bd = d; best = { x: i + 0.5, y: j + 0.5 }; } }
    return best || naechstFrei(p); }
  beitreten(typ: string, ep: number, wo?: Punkt, kw?: Kampfwerte): number { this.bereit(); if (!HELDEN[typ]) typ = "schildwaechter"; const n = this.wesen.filter((w) => w.held).length;
    const p = wo && Number.isFinite(wo.x) && Number.isFinite(wo.y) ? naechstFrei({ x: Math.max(0.5, Math.min(KB - 0.5, wo.x)), y: Math.max(0.5, Math.min(KH - 0.5, wo.y)) }) : null; /* wo: dort hinein, wo man in der Welt steht */
    const w = this.neu(true, typ, 0, p || START[n % START.length] || START[0], false);
    w.ep = Math.max(0, ep); w.stufe = stufeAusEp(w.ep); w.max = Math.round(HELDEN[typ].lp * (1 + STUFENBONUS(w.stufe).lp)); w.lp = w.max;
    if (kw) { w.kw = kw; w.xpNeu = { ...NULL_XP }; w.stufe = kw.heldenlevel; w.max = kw.max; w.lp = w.max; w.ausdauer = new Ausdauer(); w.spezE = 100; } return w.id; }
  /** Jagdauftrag des Helden setzen (typ: Gegnerart, undefined: keiner) – der Server ruft es beim Betreten und bei jeder Änderung */
  jagdSetzen(id: number, typ?: string): void { const w = this.nach(id); if (w && w.held) w.jagdTyp = typ; }
  /** Kampfregeln v1: Ausrüstung oder Skills haben sich geändert – Werte neu setzen (Leben im selben Verhältnis) */
  kampfwerteSetzen(id: number, kw: Kampfwerte): void { const w = this.nach(id); if (!w || !w.held || !w.kw) return; const q = w.lp / w.max; w.kw = kw; w.stufe = kw.heldenlevel; w.max = kw.max; w.lp = Math.max(1, Math.round(w.max * q)); }
  /** Kampfregeln v1: die seit dem letzten Aufruf verdienten Skill-XP abholen (der Server bucht sie ins Konto) */
  xpAbholen(id: number): SkillXp | null { const w = this.nach(id); if (!w || !w.xpNeu) return null; const x = w.xpNeu; if (!SKILLS.some((k) => x[k])) return null; w.xpNeu = { ...NULL_XP }; return x; }
  /** Ein Spieler verlässt die Welt: sein Held verschwindet, Gegner suchen sich ein neues Ziel */
  /** Steht dieser Held gerade im Kampf? (gebunden, greift einen Feind an oder wird angegriffen) – für Abmelden und Verbindungsabbruch */
  imKampf(id: number): boolean { const h = this.nach(id); if (!h || !h.held || h.tot) return false; if (this.gebunden(h)) return true;
    if (h.zielId) { const z = this.nach(h.zielId); if (z && !z.tot && z.team !== h.team) return true; }
    if (this.wesen.length < Sim.RASTER_AB) return this.wesen.some((o) => !o.tot && o.team !== h.team && o.zielId === id);
    if (this.zielTick !== this.tick || this.zielN !== this.wesen.length) { this.zielTick = this.tick; this.zielN = this.wesen.length; this.zielAuf.clear(); /* #244: wer zielt auf wen – einmal je Schritt statt je Abfrage */
      for (const o of this.wesen) if (!o.tot && o.zielId) { const l = this.zielAuf.get(o.zielId); if (l) l.push(o); else this.zielAuf.set(o.zielId, [o]); } }
    const l = this.zielAuf.get(id); return Boolean(l && l.some((o) => !o.tot && o.team !== h.team && o.zielId === id)); }
  private zielAuf = new Map<number, Wesen[]>(); private zielTick = -1; private zielN = -1;
  verlassen(id: number): void { this.zielTick = -1; const i = this.wesen.findIndex((w) => w.id === id && w.held); if (i < 0) return; this.wesenStand++; this.wesen.splice(i, 1);
    for (const w of this.wesen) { if (w.zielId === id) { w.zielId = 0; w.pfad = []; } if (w.spottId === id) { w.spottId = 0; w.spottT = 0; } } for (const a of this.anteile.values()) a.delete(id); }
  /** Seelensplitter, die dieser Held in der Welt aufgehoben hat */
  splitterVon(id: number): number { return this.splitterJe.get(id) || 0; }
  /** Erfahrung für einen einzelnen Helden (gemeinsame Welt) */
  private erfahrungFuer(w: Wesen, n: number): void { if (n <= 0 || w.kw) return; /* eigene Helden (Kampfregeln v2): keine alten EP und Stufen – sie steigen über ihre Skills auf */ w.ep = (w.ep || 0) + n; const vor = w.stufe || 1, nach = Math.max(vor, stufeAusEp(w.ep)); if (nach <= vor) return;
    w.stufe = nach; w.max = Math.round(HELDEN[w.typ].lp * (1 + STUFENBONUS(nach).lp)); if (!w.tot) w.lp = w.max; this.ev.push({ a: "stufe", id: w.id, s: nach }); }
  /** EP eines besiegten Gegners nach Schadensanteil verteilen; wer nichts getroffen hat, bekommt nichts */
  private epVerteilen(z: Wesen, e: number): void { const a = this.anteile.get(z.id); this.anteile.delete(z.id); if (!a) return; let summe = 0; for (const v of a.values()) summe += v; if (summe <= 0) return;
    for (const [id, d] of a) { const h = this.nach(id); if (!h || !h.held || h.kw) continue; const n = Math.max(1, Math.round(e * d / summe)); this.ev.push({ a: "ep", x: z.x, y: z.y, n, id }); this.erfahrungFuer(h, n); } }
  /** Erfahrung für jeden Helden im Team; wer dabei eine Stufe erreicht, wird sofort stärker und bekommt sein Leben ganz zurück */
  private erfahrung(n: number): void {
    for (const w of this.wesen) { if (!w.held || w.team !== 0) continue; const vor = this.stufen[w.typ] || 1; this.epStand[w.typ] = (this.epStand[w.typ] || 0) + n; const nach = Math.max(vor, stufeAusEp(this.epStand[w.typ]));
      if (nach <= vor) continue; this.stufen[w.typ] = nach; HELDENSTUFE[w.typ] = nach; w.max = Math.round(HELDEN[w.typ].lp * (1 + STUFENBONUS(nach).lp)); if (!w.tot) w.lp = w.max; this.ev.push({ a: "stufe", id: w.id, s: nach }); }
  }
  /** #244: Wesen nach Kennung – Tabelle, neu gebaut, wenn sich die Liste geändert hat (neues Array, andere Länge, push/splice zählen wesenStand) */
  nach(id: number): Wesen | undefined { if (this.idArr !== this.wesen || this.idN !== this.wesen.length || this.idStand !== this.wesenStand) { this.idJe.clear(); for (const w of this.wesen) if (!this.idJe.has(w.id)) this.idJe.set(w.id, w); this.idArr = this.wesen; this.idN = this.wesen.length; this.idStand = this.wesenStand; } return this.idJe.get(id); }
  private idJe = new Map<number, Wesen>(); private idArr: Wesen[] | null = null; private idN = -1; private idStand = -1; private wesenStand = 0;
  /** #244: Helden in Zellen (einmal je Schritt): steht ein Held (je Achse) höchstens weit entfernt? lebend: nur lebende Helden */
  private heldZellen = new Map<number, Wesen[]>(); private hzTick = -1; private hzN = -1; private static HZ = 32;
  heldIn(x: number, y: number, weit: number, lebend: boolean): boolean { const C = Sim.HZ, k = (cx: number, cy: number) => (cx + 32768) * 65536 + (cy + 32768);
    if (this.hzTick !== this.tick || this.hzN !== this.wesen.length) { this.hzTick = this.tick; this.hzN = this.wesen.length; this.heldZellen.clear(); for (const o of this.wesen) if (o.held) { const kk = k(Math.floor(o.x / C), Math.floor(o.y / C)), l = this.heldZellen.get(kk); if (l) l.push(o); else this.heldZellen.set(kk, [o]); } }
    const R = Math.ceil((weit + 1) / C), cx = Math.floor(x / C), cy = Math.floor(y / C); /* + 1: Helden bewegen sich im Schritt höchstens 1 Feld seit dem Bau */
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const l = this.heldZellen.get(k(cx + i, cy + j)); if (l) for (const o of l) if ((!lebend || !o.tot) && Math.abs(o.x - x) <= weit && Math.abs(o.y - y) <= weit) return true; } return false; }
  private wert(w: Wesen) { return w.held ? HELDEN[w.typ] : MONSTER[w.typ]; }
  /** Der Angriff, der gerade gilt: beim Helden der gewählte Waffenmodus */
  waffe(w: Wesen): Modus | { art: Schadensart; schaden: [number, number]; takt: number; reich: number; aushol: number } { if (w.kw) return { name: "Waffe", text: "", ...w.kw.waffe } as Modus; return w.held ? HELDEN[w.typ].modi[w.modus] : this.angVon(w); }
  /** Stilwechsel (#49): Angriff und v3-Werte eines Gegners im laufenden Stil */
  private grundAngriff(w: Wesen): MonsterDef["angriff"] {
    const D = MONSTER[w.typ];
    return (w.stil !== undefined && D.stile?.[w.stil]?.angriff) || D.angriff;
  }
  private angVon(w: Wesen): MonsterDef["angriff"] {
    const basis = this.grundAngriff(w);
    if (!this.wechselgegnerAn || MONSTER[w.typ].zielscheibe) return basis;
    const art = wechselArten.get(w.typ);
    if (!art || art === basis.art) return basis;
    let neu = this.wechselAngriffe.get(basis);
    if (!neu || neu.art !== art) {
      neu = { ...basis, art, reich: art === "nah" ? 1.5 : 5 };
      this.wechselAngriffe.set(basis, neu);
    }
    return neu;
  }
  private v2Cache = new Map<string, GegnerV3>();
  v2Von(w: Wesen): GegnerV3 | undefined { if (w.held) return undefined; const D = MONSTER[w.typ]; if (!D) return undefined; const S = D.stile && w.stil !== undefined ? D.stile[w.stil] : undefined;
    if (!S || !S.v2) return D.v2; const k = w.typ + ":" + w.stil; let v = this.v2Cache.get(k); if (!v) { v = { ...(D.v2 || { ticks: 4, abwehr: { nah: 0, fern: 0, magie: 0 } }), ...S.v2 } as GegnerV3; this.v2Cache.set(k, v); } return v; }
  /** Schwebt dieser Boss gerade (BossPhase.schweben)? Dann erreicht ihn kein Nahkampf */
  schwebt(w: Wesen): boolean { return Boolean(w.boss && w.boss.schwebBis !== undefined && w.boss.schwebBis > this.zeit); }
  /** Etappe 2 (Skilling-Bosse): ein Schlag für die Berufsphase des nächsten Bosses im Umkreis (ARBEIT_WEIT). Schläge einer Aufgabe = aufgerundet schlaege × (1 − lv ÷ 200), mindestens 1;
   *  alle Helden im Umkreis zählen auf dieselbe Aufgabe; höchstens ein Schlag je ARBEIT_TAKT Sekunden. Berufs-XP je Schlag gehen als Ereignis an den Server. */
  arbeiten(h: Wesen, lv: number): void {
    if (!h.held || h.tot || (h.arbeitBis !== undefined && h.arbeitBis > this.zeit)) return;
    for (const w of this.wesen) { const B = w.boss && !w.tot ? BOSSE[w.typ] : undefined; if (!B || !w.boss || !(w.boss.aufgaben || 0) || !this.gleich(h, w) || Math.hypot(w.x - h.x, w.y - h.y) > ARBEIT_WEIT) continue;
      const A = w.boss.aufDef; if (!A) continue; h.arbeitBis = this.zeit + ARBEIT_TAKT; h.pfad = []; h.rx = 0; h.ry = 0;
      w.boss.aufSchlag = (w.boss.aufSchlag || 0) + 1; this.ev.push({ a: "arbeit", besitzer: h.id, beruf: A.beruf, xp: A.xp });
      if (w.boss.aufSchlag >= Math.max(1, Math.ceil(A.schlaege * (1 - lv / 200)))) { w.boss.aufSchlag = 0; w.boss.aufgaben = (w.boss.aufgaben || 1) - 1; this.ev.push(w.boss.aufgaben ? { a: "aufgabe", id: w.id, rest: w.boss.aufgaben, beruf: A.beruf } : { a: "aufgabe", id: w.id, rest: 0, beruf: A.beruf, ...(A.text ? { text: A.text } : {}) }); }
      return; } }
  /** Gerade für alles unangreifbar (Flackern, eingegraben)? */
  unangreifbar(w: Wesen): boolean { return Boolean(w.vergraben || (w.weg0 !== undefined && w.weg0 > this.zeit) || (w.boss && w.boss.grabBis !== undefined && w.boss.grabBis > this.zeit) || (w.boss && (w.boss.aufgaben || 0) > 0)); }
  /* ---------- Wind (#102): Böe mit Ansage, danach Fernkampf schwächer ---------- */
  /** liegt diese Stelle (Rechenfelder) im Wind-Gebiet? (setzt der Server nach shared/weltereignisse.ts) */
  windBei: (x: number, y: number) => boolean = () => false;
  private wind = { an: -1, bis: -1, minder: 0, dauer: 0 };
  /** Eine Böe: in vorlauf Sekunden setzt sie ein und schwächt dauer Sekunden lang den Fernkampf um minder (Anteil) */
  boee(vorlauf: number, dauer: number, minder: number): void { this.wind = { an: this.zeit + vorlauf, bis: this.zeit + vorlauf + dauer, minder, dauer };
    for (const h of this.wesen) if (h.held && !h.tot && this.windBei(h.x, h.y)) this.ev.push({ a: "boee", id: h.id, t: vorlauf }); }
  /** Weht gerade Wind an dieser Stelle? */
  imWind(w: Wesen): boolean { return this.zeit >= this.wind.an && this.zeit < this.wind.bis && this.windBei(w.x, w.y); }
  private tempo(w: Wesen): number { return this.wert(w).tempo * (w.ausdauer ? w.ausdauer.faktor : 1) * (w.langsamT > 0 ? 1 - w.langsamF : 1) * (w.tempoMal || 1) * (w.held && !w.kw && HELDEN[w.typ].modi[w.modus].schild ? K.BLOCK.tempo : 1); }
  /* ---------- Einzel- und Mehrkampf (nur in der offenen Welt) ----------
     Einzelkampf (Standard): Ein Gegner kämpft nur mit einem Helden und ein Held nur mit einem Gegner. Wer gebunden ist, kann von anderen
     weder angegriffen werden noch andere angreifen, bis der Kampf endet (Tod, Gehen) oder EINZEL_BINDUNG Sekunden lang kein Treffer fällt.
     Mehrkampf: in den Gebieten der Karte (MEHRKAMPF) – dort viele gegen viele. Kampagnen und Riss bleiben, wie sie sind. */
  static EINZEL_BINDUNG = 6;
  mehrkampfBei(p: Punkt): boolean { return !this.weltZeit || this.karte.MEHRKAMPF.some(([x0, y0, x1, y1]) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1); }
  private gebunden(w: Wesen): Wesen | null { if (!w.kampfMit || (w.kampfBis || 0) <= this.zeit) return null; const p = this.nach(w.kampfMit); return p && !p.tot ? p : null; }
  /** Darf a gegen z kämpfen? (Verbündete: immer – Heilen und Schützen bleiben erlaubt) */
  /** Gehören zwei Wesen zur selben Welt (dieselbe Kopie oder beide in keiner)? Sonst sehen und treffen sie einander nicht */
  gleich(a: Wesen, b: Wesen): boolean { return (a.instanz || "") === (b.instanz || ""); }
  /** Boss-Baukasten und Instanzen: Bosskämpfe (Boss, gerufene Helfer) und alles in einer Kopie sind immer Mehrkampf – keine Bindung an einen Gegner */
  private ohneBindung(a: Wesen, z: Wesen): boolean { const boss = (w: Wesen) => !w.held && Boolean(MONSTER[w.typ].boss || BOSSE[w.typ]); return Boolean(a.instanz || z.instanz || a.helfer || z.helfer || boss(a) || boss(z)); }
  darf(a: Wesen, z: Wesen): boolean { if (!this.gleich(a, z)) return false; if (a.team === z.team || this.mehrkampfBei(z) || this.ohneBindung(a, z)) return true; const ga = this.gebunden(a), gz = this.gebunden(z); return (!ga || ga === z) && (!gz || gz === a); }
  private binden(a: Wesen, z: Wesen): void { if (a.team === z.team || this.mehrkampfBei(z) || this.ohneBindung(a, z)) return; const bis = this.zeit + Sim.EINZEL_BINDUNG; a.kampfMit = z.id; z.kampfMit = a.id; a.kampfBis = bis; z.kampfBis = bis; }
  /** #244: Wesen nahe (x, y) – ab RASTER_AB Wesen aus dem räumlichen Raster (Obermenge im Rechteck ± r, Reihenfolge wie this.wesen), sonst alle */
  private raster = new Raster<Wesen>();
  private nahe(x: number, y: number, r: number): Wesen[] { if (this.wesen.length < Sim.RASTER_AB || !(r < 200)) return this.wesen; if (!this.raster.gueltig(this.wesen, this.tick)) this.raster.bauen(this.wesen, this.tick); return this.raster.um(x, y, r); }
  static RASTER_AB = 300;
  /** Feinde (lebend, sichtbar, dieselbe Welt); mit r nur die im Umkreis r um bei (sonst um w) – den genauen Abstand prüft der Aufrufer */
  private feinde(w: Wesen, r?: number, bei?: Punkt): Wesen[] { return (r === undefined ? this.wesen : this.nahe(bei ? bei.x : w.x, bei ? bei.y : w.y, r)).filter((o) => !o.tot && !o.vergraben && o.team !== w.team && this.gleich(o, w) && !this.verborgen(w, o)); }
  /** Zielscheibe (#55): für einen Helden ohne Freigabe gibt es sie nicht – kein Ziel, kein Treffer, kein Gegenangriff (der Browser blendet sie aus) */
  private verborgen(w: Wesen, o: Wesen): boolean { return w.held && !w.zielscheibeFrei && !o.held && Boolean(MONSTER[o.typ] && MONSTER[o.typ].zielscheibe); }
  private freunde(w: Wesen, r?: number, bei?: Punkt): Wesen[] { return (r === undefined ? this.wesen : this.nahe(bei ? bei.x : w.x, bei ? bei.y : w.y, r)).filter((o) => !o.tot && o.team === w.team && this.gleich(o, w)); }
  private untot(w: Wesen): boolean { return !w.held && Boolean(MONSTER[w.typ].untot); }

  /** Eine Eingabe des Spielers. Alles wird geprüft und begrenzt – der Client bestimmt nie ein Ergebnis. */
  eingabe(e: Eingabe, wer = 0): void { this.bereit();
    const h0 = wer ? this.nach(wer) : this.ich; if (!h0 || !h0.held || h0.bot) return; const h = h0; if (!e || typeof e !== "object") return; /* wer: Kennung des Helden eines Mitspielers (Koop) */
    if (e.t === "neu") { if (this.phase === "sieg") this.aufbau(); return; }
    if (h.tot || (this.phase !== "lauf" && !STAERKE.beute)) return;
    const zahl = (v: unknown) => typeof v === "number" && Number.isFinite(v);
    if (e.t === "richtung") { if (!zahl(e.x) || !zahl(e.y)) return; const l = Math.hypot(e.x, e.y); if (l < 0.05) { h.rx = 0; h.ry = 0; } else { const k = Math.min(1, l) / l; h.rx = e.x * k; h.ry = e.y * k; h.pfad = this.felder ? h.pfad.slice(0, 1) : []; } }
    else if (e.t === "lauf") { if (!zahl(e.x) || !zahl(e.y) || Math.hypot(e.x - h.x, e.y - h.y) > LAUF_WEIT_MAX) return; /* Sicherheit 16.12.: kein Weg quer über die ganze Welt */ h.zielId = 0; h.rx = 0; h.ry = 0; h.pfad = this.wegZu(h, { x: e.x, y: e.y }); }
    else if (e.t === "ziel") { if (e.id === 0) { h.zielId = 0; return; } const z = this.nach(e.id); if (!z || z.tot || !this.gleich(h, z) || this.verborgen(h, z)) return; if (this.weltZeit && !this.darf(h, z)) { this.ev.push({ a: "text", id: z.id, t: "Kämpft schon mit jemand anderem" }); return; } const heilt = this.waffe(h).art === "heil"; if (z.team !== h.team ? !heilt : heilt) h.zielId = z.id; }
    else if (e.t === "modus") { if (!h.kw) this.wechsel(h); } /* v1: nur Angreifen – kein Waffenwechsel */
    else if (e.t === "auto") { h.auto = e.an !== false; }
    else if (e.t === "halt") { h.pfad = []; h.zielId = 0; h.rx = 0; h.ry = 0; }
    else if (e.t === "sprint") { if (!h.ausdauer) return; if (!h.ausdauerDa && zahl(e.wert)) { h.ausdauer.wert = Math.max(0, Math.min(100, e.wert as number)); h.ausdauerDa = true; } h.ausdauer.setzen(e.an === true); }
    else if (e.t === "arbeit") { if (zahl(e.lv)) this.arbeiten(h, Math.max(1, Math.min(200, Math.floor(e.lv as number)))); }
    else if (e.t === "spezial") { if (!this.spezialAn || !h.kw) return; h.spezMark = e.an === true && this.spezialBereit(h); }
    else if (e.t === "faehig") { if (h.kw) return; /* v1: keine Fähigkeiten */ if ((e.taste !== "q" && e.taste !== "e" && e.taste !== "r") || !zahl(e.x) || !zahl(e.y)) return; this.faehigkeit(h, e.taste, { x: e.x, y: e.y }); }
  }
  private wechsel(w: Wesen): void { if (w.cdM > 0 || w.aushol > 0 || w.betaeubt > 0) return; w.modus = w.modus ? 0 : 1; w.cdM = K.WECHSEL; w.zielId = 0; w.cdA = Math.max(w.cdA, 0.25); }

  /* ---------- Treffen und Schaden ---------- */
  private heilen(z: Wesen, menge: number, von?: Wesen): void { if (z.tot) return; const v = z.lp; z.lp = Math.min(z.max, z.lp + Math.round(menge)); if (z.lp > v) this.ev.push({ a: "heil", id: z.id, n: z.lp - v });
    if (this.weltZeit && von && von.held && z.lp > v) { von.heilRest = (von.heilRest || 0) + (z.lp - v) * K.HEIL_EP; const n = Math.floor(von.heilRest); if (n >= 1) { von.heilRest -= n; this.ev.push({ a: "ep", x: von.x, y: von.y, n, id: von.id }); this.erfahrungFuer(von, n); } } } /* Heilen gibt in der Welt EP */
  private schutzGeben(z: Wesen, punkte: number, dauer: number): void { z.schutz = Math.max(z.schutz, punkte); z.schutzT = dauer; }
  /** Direkter Schaden ohne Würfe (Gift, Blutung, Brand, heiliges Licht): nur Schutzpunkte fangen ihn ab */
  private abziehen(z: Wesen, menge: number, von: Wesen | undefined, art?: string): void {
    if (z.tot || menge <= 0 || (z.held && z.filmGott)) return; if (von && von.schadenMal !== undefined && !von.held) menge *= von.schadenMal;
    if (z.held && ((von && von.statist) || this.ohneWertung || this.keinTod)) { menge = Math.min(menge, Math.max(0, z.lp - 1)); if (menge <= 0) { this.ev.push({ a: "schaden", id: z.id, n: 0 }); return; } } /* #212: Statisten töten keinen Helden */
    if (von && von.held && z.boss && z.boss.schwachBis !== undefined && z.boss.schwachBis > this.zeit) menge *= SCHWAECHE.mal; /* #175: Schwächefenster */
    if (z.ansage && z.ansage.a.unterbrechen && von && von.held) { z.ansage.getroffen = (z.ansage.getroffen || 0) + menge; /* #178 Unterbrechen: genug Schaden während der Ansage bricht sie ab */
      if (z.ansage.getroffen >= z.ansage.a.unterbrechen) { z.ansage = undefined; this.ev.push({ a: "text", id: z.id, t: "unterbrochen!" }); if (z.boss) { z.boss.schwachBis = this.zeit + SCHWAECHE.sek; this.ev.push({ a: "text", id: z.id, t: "verwundbar!" }); } } } let m = Math.max(1, Math.round(menge)); /* #116: Quest-Fassung */
    if (!z.held && MONSTER[z.typ].zielscheibe) { /* Zielscheibe (Phase 2): unverwundbar, keine Beute – nur Fernkampf-XP bis Fernkampf-Level 10, Treffer zählen für Quests */
      const nur = MONSTER[z.typ].nurArt, kampfartVon = von && von.kw ? von.kw.waffe.art : "nah";
      if (nur && von && von.held && art !== "dauer" && kampfartVon !== nur) { this.ev.push({ a: "text", id: z.id, t: NUR_ART[nur] }); return; } /* #190 Übungspuppe: andere Kampfart geht ins Leere */
      if (von && von.held && art !== "dauer") { const kampfart = kampfartVon; this.ev.push({ a: "treffer", typ: z.typ, von: von.id, art: kampfart });
        if (!this.ohneWertung && von.kw && von.xpNeu && von.zielscheibeFrei && kampfart === "fern" && levelAus(von.kw.skills.fernkampf || 0, "fernkampf") < ZIELSCHEIBE_BIS) { const ziel = xpZiel("fern", von.kw.stil), rest = von.xpRest || (von.xpRest = { ...NULL_XP });
          for (const k of SKILLS) { const rate = ziel[k] || 0; if (!rate) continue; rest[k] += m * rate * this.eventXpMal; const n = Math.floor(rest[k] + 1e-9); if (n) { rest[k] -= n; von.xpNeu[k] += n; von.kw.skills[k] += n; } } } }
      this.ev.push({ a: "schaden", id: z.id, n: m }); z.lp = z.max; return; }
    if (z.schutz > 0) { const a = Math.min(z.schutz, m); z.schutz -= a; m -= a; if (m <= 0) { this.ev.push({ a: "block", id: z.id }); return; } }
    if (this.weltZeit && !z.held && !z.statist && !this.ohneWertung && von && von.held) { const a = this.anteile.get(z.id) || new Map<number, number>(); a.set(von.id, (a.get(von.id) || 0) + Math.min(m, Math.max(0, z.lp))); this.anteile.set(z.id, a); } /* Schadensanteil für die EP */
    if (von && von.kw && von.xpNeu && art !== "dauer" && !z.statist && !this.ohneWertung) { const echt = Math.min(m, Math.max(0, z.lp)), ziel = xpZiel(von.kw.waffe.art, von.kw.stil); 
      /* v3: XP je tatsächlich abgezogenem Lebenspunkt nach Stil (z. B. 4 Geschick, oder je 1,33 an drei Skills) plus 1,33 LP-XP; Bruchteile bleiben als Rest stehen, gebucht werden ganze XP */
      const rest = von.xpRest || (von.xpRest = { ...NULL_XP });
      const mal = von.jagdTyp && von.jagdTyp === z.typ ? JAGD_XP_MAL : 1; /* Jagdauftrag (Etappe 1): ×1,5 Kampf-XP je Treffer am Auftragsgegner */
      for (const k of SKILLS) { const rate = (ziel[k] || 0) + (k === "lp" ? LP_XP_JE_SCHADEN : 0); if (!rate) continue; rest[k] += echt * rate * mal * this.eventXpMal; const n = Math.floor(rest[k] + 1e-9); if (n) { rest[k] -= n; von.xpNeu[k] += n; von.kw.skills[k] += n; } } }
    z.lp -= m; z.ruhe = 0; this.ev.push(art ? { a: "schaden", id: z.id, n: m, art } : { a: "schaden", id: z.id, n: m });
    if (z.held && z.kw && z.kw.set && !art && z.lp > 0 && this.zf() < z.kw.set.chance) this.heilen(z, Math.round(m * z.kw.set.anteil)); /* Set-Bonus (Phase 5d, Rabenset): ein Treffer, der Schaden macht, heilt mit chance um anteil – nie über das Leben */
    if (!z.held) { z.wach = true; if (von && von.held && !z.zielId) z.zielId = von.id; this.wecken(z); }
    if (z.lp > 0 && z.lp < z.max * 0.4 && this.blinzler.delete(z.id)) { /* fast besiegt: huscht ein Stück vom Angreifer weg */ const v = von || this.ich, dx = z.x - v.x, dy = z.y - v.y, l = Math.hypot(dx, dy) || 1, a = Math.atan2(dy / l, dx / l) + (this.zf() - 0.5) * 1.2;
      const p = naechstFrei({ x: z.x + Math.cos(a) * 5, y: z.y + Math.sin(a) * 5 }); z.x = p.x; z.y = p.y; z.pfad = []; z.aushol = 0; this.ev.push({ a: "blinzeln", id: z.id, x: p.x, y: p.y }); }
    if (z.lp > 0) return;
    if (!z.held && z.team === 0) { z.lp = 0; z.tot = true; this.ev.push({ a: "tot", id: z.id }); const P = this.karte.PROBE; if (P && P.art === "schuetzlinge" && this.probe === 0 && this.wesen.filter((w) => !w.held && w.team === 0 && !w.tot).length < (P.wert || 0)) this.probe = 2; return; } /* Schützling verloren */
    { const A = !z.held && MONSTER[z.typ].aufstehen; if (A && !this.erhoben.has(z.id)) { this.erhoben.add(z.id); z.lp = Math.round(z.max * A); z.betaeubt = 2.5; z.aushol = 0; z.dauer = []; this.ev.push({ a: "aufstehen", id: z.id, x: z.x, y: z.y }); return; } } /* liegt kurz, dann steht er wieder */
    z.lp = 0; z.tot = true; z.pfad = []; z.zielId = 0; z.dauer = []; z.aushol = 0; this.ev.push({ a: "tot", id: z.id });
    if (z.held) { z.wieder = K.WIEDER_HELD; return; }
    if (z.statist) { z.weg = true; this.anteile.delete(z.id); return; }
    if (this.ohneWertung) { this.anteile.delete(z.id); if (this.weltZeit && !z.instanz && !z.helfer && !z.einmal) this.wiederkehr.push({ w: z, t: MONSTER[z.typ].wiederkehr ?? this.weltZeit, blinz: this.blinzStart.has(z.id) }); else z.weg = true; return; } /* #212 Admin-Welt: Gegner kehren wieder, aber nichts wird vergeben */ /* #212: keine Beute, keine Splitter, kein Sieg, zählt nirgends */
    this.besiegt++; const B = STAERKE.beute && z.lagerStufe !== undefined ? [1 + z.lagerStufe, 3 + 2 * z.lagerStufe] : STAERKE.beute, [a, b] = B || K.SPLITTER; /* gemeinsame Kampfwelt: Splitter nach der Stufe des Gebiets */ let n = a + Math.floor(this.zf() * (b - a + 1)); if (B && MONSTER[z.typ].boss) n *= STAERKE.bossMal;
    if (this.weltZeit) { /* Drop-Tabelle: die Beute gehört dem, der am meisten Schaden gemacht hat – bei Gleichstand dem, der den letzten Schlag gemacht hat (der Server legt sie auf den Boden) */
      const D = this.beuteDrei ? MONSTER[z.typ].dropsDrei || MONSTER[z.typ].drops : MONSTER[z.typ].drops, a = this.anteile.get(z.id); let besitzer = von && von.held ? von.id : 0, best = -1;
      if (a) for (const [id, n] of a) if (n > best || (n === best && von && id === von.id)) { best = n; besitzer = id; }
      const istBoss = Boolean(MONSTER[z.typ].boss || BOSSE[z.typ]); /* #116: beim Boss bekommt jeder einen eigenen Wurf (und den Sieg), der genug Schaden gemacht hat */
      const alle = istBoss && a ? [...a].filter(([id, n]) => id !== besitzer && n >= z.max * BOSS_BEUTE_ANTEIL && Boolean(this.nach(id)?.held)).map(([id]) => id) : [], empf = besitzer ? [besitzer, ...alle] : alle;
      for (const b of empf) this.ev.push({ a: "erlegt", typ: z.typ, besitzer: b });
      { const ids = a ? [...a.keys()].filter((id) => Boolean(this.nach(id)?.held)) : besitzer ? [besitzer] : []; if (ids.length) this.ev.push({ a: "beteiligt", typ: z.typ, ids, x: z.x, y: z.y }); } /* Jagdaufträge (Etappe 1): jeder Held mit Schaden zählt den Abschuss */
      if ((MONSTER[z.typ].boss || BOSSE[z.typ]) && a) { const ids = [...a.keys()].filter((id) => { const h = this.nach(id); return Boolean(h && h.held); }); /* Bosszähler: alle, die Schaden gemacht haben, und wie lange der Kampf ging */
        if (ids.length) this.ev.push({ a: "boss", typ: z.typ, ids, sek: Math.round((this.zeit - (z.boss && z.boss.seit !== undefined ? z.boss.seit : this.zeit)) * 10) / 10 }); } /* Quests zählen Siege (wer am meisten Schaden gemacht hat) */
      const questKopie = Boolean(z.instanz && this.inst.get(z.instanz)?.fassung === "quest"); /* #160: Würfe mit stark nur außerhalb der Quest-Kopie */
      if (D && D.length) for (const b of empf.length ? empf : [besitzer]) {
        const g: [string, number, string?][] = []; for (const R of D) { if (R.stark && questKopie) continue; let z = this.zf() * 100; for (const d of R.wurf) { if (d.stark && questKopie) continue; if (R.alle) { if (this.zf() * 100 < d.chance) { const [lo, hi] = d.anzahl || [1, 1], n = lo + Math.floor(this.zf() * (hi - lo + 1)); const nur = R.nur || d.nur; g.push(nur ? [d.g, n, nur] : [d.g, n]); } continue; } if (z < d.chance) { const [lo, hi] = d.anzahl || [1, 1], n = lo + Math.floor(this.zf() * (hi - lo + 1)); { const nur = R.nur || d.nur; g.push(nur ? [d.g, n, nur] : [d.g, n]); } break; } z -= d.chance; } } /* je Roll höchstens ein Treffer */
        if (g.length) this.ev.push({ a: "beute", x: z.x, y: z.y, besitzer: b, g }); } }
    if (STAERKE.ep > 0) { const e = Math.max(1, Math.round(MONSTER[z.typ].lp * STAERKE.ep / 10)); if (this.weltZeit) this.epVerteilen(z, e); else { this.ev.push({ a: "ep", x: z.x, y: z.y, n: e }); this.erfahrung(e); } }
    if (this.weltZeit) { this.anteile.delete(z.id); if (z.helfer || z.einmal) z.weg = true; else if (!z.instanz) this.wiederkehr.push({ w: z, t: MONSTER[z.typ].wiederkehr ?? this.weltZeit, blinz: this.blinzStart.has(z.id) }); } /* Gerufene und Gegner einer Kopie kehren nicht wieder */ /* Schadensanteile gelten nur für dieses Leben */ /* kommt nach einer Weile zurück */
    if (B) this.beute.push({ id: this.lauf++, x: z.x, y: z.y, n }); /* bleibt liegen, bis ein Held darüberläuft */ else { this.splitter += n; this.ev.push({ a: "splitter", x: z.x, y: z.y, n }); }
    if (!this.weltZeit && this.besiegt >= this.monsterZahl && !(this.sl && this.sl.offen)) this.sieg(); /* die Welt hat kein Ende */ /* bei offener Schleuse kommen noch welche */
  }
  /** Ein Angriff trifft auf ein Ziel. Zurück: Schaden (0 = abgewehrt oder verfehlt). */
  treffen(von: Wesen, z: Wesen, s: Spec): number {
    if (z.tot || !this.gleich(von, z) || this.verborgen(von, z)) return 0; if (this.unangreifbar(z)) { this.ev.push({ a: "text", id: z.id, t: "unerreichbar" }); return 0; } if (s.art === "nah" && this.schwebt(z)) { this.ev.push({ a: "text", id: z.id, t: "unerreichbar" }); return 0; } /* Schweben: Nahkampf reicht nicht hinauf */
    if (this.weltZeit) { if (!this.darf(von, z)) return 0; this.binden(von, z); } /* Einzelkampf: kein Dritter dazwischen */
    // Schild und Bollwerk: von vorn wird Torvald seltener getroffen; Verbündete direkt hinter einem Bollwerk ebenso
    let minder = 0; const winkel = (a: number, b: number) => { let d = Math.abs(a - b) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d; };
    if (von.kw || z.kw) { von.ruhe = 0; z.ruhe = 0; } /* Kampfregeln v1: jeder Angriff (auch ein geblockter) zählt als Kampf – keine Erholung */
    if (z.held && !z.kw && HELDEN[z.typ].modi[z.modus].schild) { if (winkel(Math.atan2(von.y - z.y, von.x - z.x), z.blick) <= K.BLOCK.winkel * Math.PI / 180) minder = K.BLOCK[s.art] + (z.bollwerk > 0 ? K.BOLLWERK.plus : 0); }
    else if (z.held && !z.kw) { const t = this.freunde(z, 1.8).find((o) => o.bollwerk > 0 && o !== z && abstand(o, z) <= 1.8); if (t && winkel(Math.atan2(von.y - t.y, von.x - t.x), Math.atan2(z.y - t.y, z.x - t.x)) > Math.PI / 2) minder = K.BOLLWERK.hinter; }
    minder = Math.min(K.MINDERUNG_MAX, minder);
    // 2 Trefferwurf: Angriffswert des Angreifers gegen den Verteidigungswert des Ziels für diese Angriffsart
    const wurf = (!s.sicher || Boolean(von.kw || z.kw)) && K.TREFFERWURF; /* v1: jeder Angriff würfelt */
    if (wurf) {
      const v2a = this.v2Von(von), v2z = this.v2Von(z), V2a = v2a ? gegnerWerte(v2a, s.wurfArt ?? s.art) : undefined, V2z = v2z ? gegnerWerte(v2z, "nah") : undefined; /* v3: Gegner nach denselben Regeln wie die Helden (Skills + Ausrüstung) */
      let a = von.kw ? von.kw.angriff[s.art as Art] : V2a ? V2a.treffer / (z.kw ? 1 : 64) /* gegen alte Heldentypen ohne Skills: Trefferwurf auf die alte Skala */ : (von.held ? HELDEN[von.typ].angriff : MONSTER[von.typ].angriffswert)[s.wurfArt ?? s.art] + (z.kw ? 0 : SB(von).angriff);
      let d = z.kw ? z.kw.abwehr[s.art as Art] : V2z ? (V2z.abwehr[s.art as Art] ?? 0) / (von.kw ? 1 : 64) : this.wert(z).abwehr[s.art] + (von.kw ? 0 : SB(z).abwehr); if (s.art === "magie") d += (z.mrPlusT > 0 ? K.SCHUTZKREIS.magie : 0) + (z.held && this.freunde(z).some((o) => o.typ === "lichtbringer" && abstand(o, z) <= K.BEISTAND.radius) ? K.BEISTAND.magie : 0); else if (z.bruchT > 0) d -= K.DURCHBRECHEN.abwehr;
      if (s.spezial) a *= SPEZ_GENAU; /* Etappe 2: Spezialangriff +15 % Trefferwert (relativ) */ if (z.senkT && z.senkT > 0) d *= 1 - (z.senkung ?? SPEZIAL.bruch.senkung ?? 0); /* Steingolembogen: alle Verteidigungen −15 % */
      if (s.art === "magie" && z.mrSenkT && z.mrSenkT > 0) d *= 1 - (z.magieSenkung ?? SPEZIAL.arkansiegel.magieSenkung ?? 0); /* Arkanum: Magie-Abwehr −10 % */ if (z.abwehrPlusT && z.abwehrPlusT > 0 && z.abwehrPlus) d += z.abwehrPlus; /* Eisenwacht: Abwehr + verursachter Schaden */
      if (z.abwehrMal !== undefined) d *= z.abwehrMal; /* #160: Quest-Fassung leichter zu treffen */
      d = Math.max(0, d) / (1 - minder); // ein Block von 60 % heißt: der Verteidigungswurf reicht 2,5-mal so hoch
      const v1 = Boolean(von.kw || z.kw); /* v1: Angriffswurf Zufall(0, Angriff) gegen Blockwurf Zufall(0, Verteidigung); Blockwurf ≥ Angriffswurf → geblockt */
      if (!(v1 ? this.zf() * a > this.zf() * d : this.zf() * (a + 1) > this.zf() * (d + 1))) { /* v3: ein Block gibt keine Defense-XP mehr (Defense steigt über die Stile) */ this.ev.push(v1 || minder >= 0.4 ? { a: "block", id: z.id } : { a: "null", id: z.id }); if (!z.held) { z.wach = true; if (!z.zielId && von.held) z.zielId = von.id; this.wecken(z); } return 0; }
    }
    // 3 Schadenswurf zwischen Mindest- und Höchstschaden
    const min = s.min != null ? s.min : s.grund * K.FAEHIG_MIN; const v3 = this.v2Von(von), V3 = v3 ? gegnerWerte(v3, s.wurfArt ?? s.art) : undefined;
    const fam = !z.held && MONSTER[z.typ] ? (MONSTER[z.typ] as { familie?: string }).familie : undefined, gegen = von.kw && von.kw.waffe.gegen && fam ? von.kw.waffe.gegen[fam] || 0 : 0; /* Waldsäbel: mehr Max Hit gegen Wesen des Waldes */
    let m = von.kw ? schadenWurf(gegen ? { ...von.kw.waffe, schaden: [von.kw.waffe.schaden[0], mehrMax(von.kw.waffe.schaden[1], gegen, this.zf())] } : von.kw.waffe, this.zf()) /* Wurf 1 … Max Hit */ : V3 ? 1 + Math.floor(this.zf() * V3.maxHit) /* Gegner v3: 1 … Max Hit aus Stärke und Waffe */ : z.kw ? min + Math.floor(this.zf() * (s.grund - min + 1)) : (min + this.zf() * (s.grund - min)) * (1 + SB(von).schaden);
    // 4 Boni
    if (s.kombi?.schadenMal) m *= s.kombi.schadenMal;
    if (s.spezial && SPEZIAL[s.spezial].schadenMal) m *= SPEZIAL[s.spezial].schadenMal!; /* Waldgottstab: 75 % */
    if (s.mal && z.malT > 0) m *= 1 + s.mal;
    if (von.held && von.kw && von.kw.wut && von.lp < von.max * von.kw.wut.unter) m *= 1 + von.kw.wut.mal; /* Etappe 1: Berserker-Amulett – wenig Leben, mehr Schaden */
    if (s.wucht && !z.held && MONSTER[z.typ].anfaellig === "wucht") m *= 1 + K.WUCHT;
    if (s.untot && this.untot(z)) m *= 1 + s.untot;
    if (!z.held && MONSTER[z.typ] && MONSTER[z.typ].widerstand) m *= MONSTER[z.typ].widerstand![s.art as Schadensart] ?? 1; /* #160: Hüter – stark (0,5) und schwach (1,5) je Angriffsart */
    if (s.art === "fern" && this.wind.minder && this.imWind(von)) m *= 1 - this.wind.minder; /* Wind (#102): Fernkampf schwächer */
    // 5 ohne Trefferwurf (Flächen, Sprünge) mindert der Schild stattdessen den Schaden
    if (!wurf && minder > 0) { m *= 1 - (s.flaeche ? Math.min(minder, K.BLOCK.flaeche + (z.bollwerk > 0 ? K.BOLLWERK.plus : 0)) : minder); }
    // 6 Leben
    const vor = z.lp + z.schutz; this.abziehen(z, m, von); const n = Math.max(0, vor - (z.lp + z.schutz));
    if (n > 0) {
      const effekte = s.kombi?.effekte ?? (s.spezial ? SPEZIAL[s.spezial].effekte : undefined);
      if (effekte) this.trefferwirkung(von, z, n, effekte);
    }
    if (s.spezial) this.spezialWirkung(von, z, s.spezial, n, m);
    if (n > 0 && !von.held && !z.tot) { const G = MONSTER[von.typ] && MONSTER[von.typ].gift; if (G && this.zf() < G.chance) this.dauerSchaden(z, "gift", G.jeSek, G.dauer, von); } /* Gift (#102) */
    if (n > 0 && von.kw && von.kw.passiv && !s.nachhall && this.zf() < von.kw.passiv.chance) this.passiv(von, z, n, von.kw.passiv.id); /* #151: geladene Stufe-70-Waffe */
    if (n > 0 && von.kw && von.kw.gruen && !von.tot && this.zf() < von.kw.gruen.chance) this.heilen(von, von.kw.gruen.heilt, von); /* #180: grüne Ladung heilt selten */
    return n;
  }
  /** #151 Passive der Stufe-70-Waffen: Nachhall (zweiter Treffer, halber Schaden), Seelenzug (ein Viertel heilt), Seelenbrand (6 s brennen, alle 2 s 3) */
  private passiv(von: Wesen, z: Wesen, n: number, id: string): void { this.ev.push({ a: "text", id: von.id, t: PASSIVE[id as PassivId] ? PASSIVE[id as PassivId].name : id });
    if (id === "nachhall" && !z.tot) this.abziehen(z, Math.max(1, Math.round(n / 2)), von);
    else if (id === "seelenzug") this.heilen(von, Math.max(1, Math.round(n / 4)), von);
    else if (id === "seelenbrand" && !z.tot) this.dauerSchaden(z, "brand", SEELENBRAND.jeSek, SEELENBRAND.dauer, von);
  }
  /** Wer ein Monster weckt, weckt seine Gruppe */
  private wecken(m: Wesen): void { if (!m.gruppe || !m.zielId) return; for (const o of this.wesen) if (!o.tot && !o.held && o.gruppe === m.gruppe && !o.zielId && this.gleich(o, m)) { o.zielId = m.zielId; o.wach = true; } }
  private langsam(z: Wesen, f: number, t: number): void { if (f >= z.langsamF || z.langsamT <= 0) { z.langsamF = f; z.langsamT = Math.max(z.langsamT, t); } }
  private dauerSchaden(z: Wesen, art: Dauer["art"], jeSek: number, t: number, von: Wesen): void { const d = z.dauer.find((x) => x.art === art); if (d) { d.t = t; d.jeSek = Math.max(d.jeSek, jeSek); d.von = von.id; } else z.dauer.push({ t, jeSek, von: von.id, art }); }
  private stossen(z: Wesen, dx: number, dy: number, weite: number): void { const l = Math.hypot(dx, dy) || 1; for (let s = 0; s < weite; s += 0.15) { const nx = z.x + dx / l * 0.15, ny = z.y + dy / l * 0.15; if (!begehbar(nx + dx / l * z.r, ny + dy / l * z.r)) break; z.x = nx; z.y = ny; } schieben(z); z.pfad = []; z.aushol = 0; }
  private sprung(w: Wesen, richtung: number, weite: number, beiGegner?: (o: Wesen) => void): void {
    const dx = Math.cos(richtung), dy = Math.sin(richtung);
    for (let s = 0; s < weite; s += 0.15) { const nx = w.x + dx * 0.15, ny = w.y + dy * 0.15; if (!begehbar(nx + dx * w.r, ny + dy * w.r)) break; w.x = nx; w.y = ny;
      if (beiGegner) { const o = this.feinde(w, w.r + 3).find((o) => abstand(w, o) < w.r + o.r + 0.15); if (o) { beiGegner(o); break; } } }
    schieben(w); w.pfad = [];
  }
  private flaeche(von: Wesen, ort: Punkt, radius: number, s: Spec, je?: (o: Wesen) => void): void { for (const o of this.feinde(von, radius + 2, ort)) if (Math.hypot(o.x - ort.x, o.y - ort.y) <= radius + o.r) { this.treffen(von, o, Object.assign({ flaeche: true, sicher: true }, s)); if (je && !o.tot) je(o); } }
  /** Das Ziel einer gezielten Fähigkeit: das gewählte Ziel, sonst der Gegner am nächsten zum angegebenen Punkt, sonst der nächste überhaupt – immer in Reichweite und mit Sicht */
  private zielBei(w: Wesen, punkt: Punkt, reich: number): Wesen | null {
    const ok = (o: Wesen | undefined) => Boolean(o && !o.tot && o.team !== w.team && abstand(w, o) - o.r <= reich && frei(w, o)); const g = this.nach(w.zielId); if (ok(g)) return g as Wesen;
    let best: Wesen | null = null, bd = 2.5; for (const o of this.feinde(w, 2.5, punkt)) { const d = Math.hypot(o.x - punkt.x, o.y - punkt.y); if (d < bd && ok(o)) { bd = d; best = o; } } if (best) return best;
    bd = reich + 1; for (const o of this.feinde(w, reich + 1)) { const d = abstand(w, o); if (d < bd && ok(o)) { bd = d; best = o; } } return best;
  }
  private schwaechster(w: Wesen, reich: number, unter = 1): Wesen | null { let best: Wesen | null = null, bq = unter; for (const o of this.freunde(w, reich)) { const q = o.lp / o.max; if (q < bq && abstand(w, o) <= reich && (o === w || frei(w, o))) { bq = q; best = o; } } return best; }
  private schuss(von: Wesen, z: Wesen | null, ort: Punkt, tempo: number, spec: Spec, art: string, knall = 0): void { const g: Geschoss = { id: this.lauf++, x: von.x, y: von.y, zielId: z ? z.id : 0, zx: ort.x, zy: ort.y, tempo, von: von.id, spec, knall, art };
    if (this.tickTakt()) { g.ticks = flugTicks(Math.hypot(ort.x - von.x, ort.y - von.y)); g.neu = true; } this.geschosse.push(g); }

  /* ---------- Fähigkeiten ---------- */
  private faehigkeit(w: Wesen, taste: Taste, ziel: Punkt): boolean {
    if (w.tot || w.betaeubt > 0 || !w.held || w.aushol > 0) return false; const D = HELDEN[w.typ], cd = taste === "q" ? "cdQ" : taste === "e" ? "cdE" : "cdR"; if (w[cd] > 0) return false;
    const richtung = Math.atan2(ziel.y - w.y, ziel.x - w.x), nahBei = (reich: number): Punkt => { const d = Math.min(reich, abstand(w, ziel)); return { x: w.x + Math.cos(richtung) * d, y: w.y + Math.sin(richtung) * d }; };
    const rezept: { aktion: string; beiEinsatz?: Eigenwirkung } = FAEHIGKEITEN.helden[w.typ as keyof typeof FAEHIGKEITEN.helden][taste];
    const aktion = rezept.aktion;
    let ok = true;
    if (aktion === "STOSS") { w.blick = richtung; this.ev.push({ a: "stoss", id: w.id }); this.sprung(w, richtung, K.STOSS.weite, (o) => { this.treffen(w, o, { grund: K.STOSS.schaden, art: "nah", wucht: true, sicher: true }); if (!o.tot) this.stossen(o, Math.cos(richtung), Math.sin(richtung), K.STOSS.zurueck); w.zielId = o.id; }); }
    else if (aktion === "BOLLWERK") w.bollwerk = K.BOLLWERK.dauer;
    else if (aktion === "SCHILD_GRAUWACHT") { const S = K.SCHILD_GRAUWACHT; for (const o of this.feinde(w, S.radius)) if (abstand(w, o) <= S.radius) { o.spottT = S.spott; o.spottId = w.id; o.zielId = w.id; o.wach = true; } for (const o of this.freunde(w, S.radius)) if (abstand(w, o) <= S.radius) this.schutzGeben(o, S.schutz, S.schutzDauer); this.ev.push({ a: "knall", x: w.x, y: w.y, r: S.radius, farbe: "licht" }); }
    else if (aktion === "FROST") { const o = nahBei(K.FROST.reich); this.ev.push({ a: "knall", x: o.x, y: o.y, r: K.FROST.radius, farbe: "eis" }); this.flaeche(w, o, K.FROST.radius, { grund: K.FROST.schaden, art: "magie" }, (g) => this.langsam(g, K.FROST.langsam, K.FROST.dauer)); }
    else if (aktion === "DONNER") { const o = nahBei(K.DONNER.reich); this.ev.push({ a: "knall", x: o.x, y: o.y, r: K.DONNER.radius, farbe: "blitz" }); this.flaeche(w, o, K.DONNER.radius, { grund: K.DONNER.schaden, art: "magie" }, (g) => this.stossen(g, g.x - o.x || 0.01, g.y - o.y, K.DONNER.zurueck)); }
    else if (aktion === "GLUT") this.schuss(w, null, nahBei(K.GLUT.reich), K.GLUT.flug, { grund: K.GLUT.schaden, art: "magie", nach: "brand" }, "feuer", K.GLUT.radius);
    else if (aktion === "WORT") { const g = this.nach(w.zielId), z = g && !g.tot && g.team === w.team && abstand(w, g) <= K.WORT.reich ? g : this.schwaechster(w, K.WORT.reich); if (!z) ok = false; else this.heilen(z, K.WORT.heilung, w); }
    else if (aktion === "SCHUTZKREIS") { const S = K.SCHUTZKREIS; for (const o of this.freunde(w, S.radius)) if (abstand(w, o) <= S.radius) { this.schutzGeben(o, S.schutz, S.dauer); o.mrPlusT = S.dauer; } this.ev.push({ a: "knall", x: w.x, y: w.y, r: S.radius, farbe: "licht" }); }
    else if (aktion === "GOETTLICH") { const S = K.GOETTLICH; for (const o of this.freunde(w, S.radius)) if (abstand(w, o) <= S.radius) this.heilen(o, o.max * S.anteil, w); for (const o of this.feinde(w, S.radius)) if (abstand(w, o) <= S.radius && this.untot(o)) this.abziehen(o, S.heilig, w, "licht"); this.ev.push({ a: "knall", x: w.x, y: w.y, r: S.radius, farbe: "licht" }); }
    else if (aktion === "STICH") { const z = this.zielBei(w, ziel, K.STICH.weite); if (!z) ok = false; else { const hin = Math.atan2(z.y - w.y, z.x - w.x); let d = Math.abs(Math.atan2(w.y - z.y, w.x - z.x) - z.blick) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; const hinten = d > Math.PI * 2 / 3;
          this.sprung(w, hin, Math.max(0, abstand(w, z) - w.r - z.r - 0.1)); w.blick = hin; this.ev.push({ a: "stoss", id: w.id }); this.treffen(w, z, { grund: K.STICH.schaden * (hinten ? 1 + K.STICH.hinten : 1), art: "nah", sicher: true }); if (hinten) this.ev.push({ a: "text", id: z.id, t: "von hinten" }); w.zielId = z.id; } }
    else if (aktion === "GIFT") { w.giftHiebe = K.GIFT.hiebe; this.ev.push({ a: "text", id: w.id, t: "Giftklinge" }); }
    else if (aktion === "HINRICHTUNG") { const z = this.zielBei(w, ziel, K.HINRICHTUNG.reich); if (!z) ok = false; else { const H = K.HINRICHTUNG, mehr = z.lp / z.max < H.unter && !(MONSTER[z.typ] && MONSTER[z.typ].boss); w.blick = Math.atan2(z.y - w.y, z.x - w.x); this.ev.push({ a: "hieb", id: w.id }); this.treffen(w, z, { grund: H.schaden * (mehr ? 1 + H.plus : 1), art: "nah", sicher: true }); } }
    else {
      const z = this.zielBei(w, ziel, aktion === "MAL" ? K.MAL.reich : HELDEN[w.typ].modi[0].reich); if (!z) ok = false;
      else if (aktion === "MAL") { for (const o of this.wesen) o.malT = 0; z.malT = K.MAL.dauer; w.zielId = z.id; this.ev.push({ a: "text", id: z.id, t: "Jägermal" }); }
      else if (aktion === "BOLZEN") { w.blick = Math.atan2(z.y - w.y, z.x - w.x); this.schuss(w, z, z, 20, { grund: K.BOLZEN.schaden, art: "fern", mal: K.MAL.plus, nach: "laehmen" }, "bolzen"); }
      else { const E = K.ERLEGEN; w.blick = Math.atan2(z.y - w.y, z.x - w.x); this.schuss(w, z, z, 24, { grund: E.schaden * (z.lp / z.max < E.unter ? 1 + E.plus : 1), art: "fern", mal: E.mal, sicher: true }, "erlegen"); }
    }
    if (ok) {
      w[cd] = D[taste].zeit * (1 - SB(w).abklingen);
      if (rezept.beiEinsatz) this.eigenwirkung(w, rezept.beiEinsatz);
    }
    return ok;
  }

  private eigenwirkung(w: Wesen, e: Eigenwirkung): void {
    if (w.tot) return;
    if (e.heilung) this.heilen(w, e.heilung, w);
    if (e.schutz) this.schutzGeben(w, e.schutz.punkte, e.schutz.dauer);
  }
  private trefferwirkung(von: Wesen, z: Wesen, n: number, e: Trefferwirkung): void {
    this.eigenwirkung(von, e);
    if (e.raub && !von.tot) this.heilen(von, n * e.raub, von);
    if (z.tot) return;
    if (e.langsam) this.langsam(z, e.langsam.anteil, e.langsam.dauer);
    if (e.stoss) this.stossen(z, z.x - von.x, z.y - von.y, e.stoss);
    for (const art of ["gift", "brand", "blut"] as const) {
      const schaden = e[art];
      if (schaden) this.dauerSchaden(z, art, schaden.jeSek, schaden.dauer, von);
    }
  }

  /* ---------- Grundangriff ---------- */
  /** Eine Folge je Gegner. Der Schritt bleibt während des Ausholens und für alle Teiltreffer gleich. */
  private kombis = new WeakMap<Wesen, { phase: Angriffsphase; index: number }>();
  private kombiBeginnen(w: Wesen): Kombischritt | undefined {
    const phasen = MONSTER[w.typ].phasen;
    if (!phasen) return;
    let phase = phasen[0];
    for (const p of phasen) {
      if (w.lp > p.ab * w.max) break;
      phase = p;
    }
    const alt = this.kombis.get(w);
    const index = alt?.phase === phase ? (alt.index + 1) % phase.folge.length : 0;
    this.kombis.set(w, { phase, index });
    return phase.folge[index];
  }
  private kombiVon(w: Wesen): Kombischritt | undefined {
    const k = this.kombis.get(w);
    return k?.phase.folge[k.index];
  }
  /** Angriff beginnen: Nahkämpfer treffen sofort, Fernkämpfer und Monster holen erst aus */
  private angriff(w: Wesen, z: Wesen): void {
    const A = this.waffe(w); if (w.held && (A as Modus).schild) return; /* mit erhobenem Schild wird nicht angegriffen */
    const V2 = this.v2Von(w), tick = Boolean(w.kw || V2);
    if (tick && !this.aufTick) return; /* v2: Angriffe fallen auf einen Kampf-Tick (0,5 s) – sonst beim nächsten Tick */
    w.cdA = tick ? (V2 ? V2.ticks * KAMPF_TICK : A.takt) - this.dt / 2 : this.tickTakt() ? aufTicks(A.takt) - this.dt / 2 : A.takt; /* Spieltakt: auch ältere Gegner im ganzen Tick */ w.blick = Math.atan2(z.y - w.y, z.x - w.x); /* knapp unter dem vollen Takt: der nächste Angriff fällt genau auf seinen Tick */
    const schritt = w.held ? undefined : this.kombiBeginnen(w);
    if (schritt?.ticks) w.cdA = schritt.ticks * KAMPF_TICK - this.dt / 2;
    if (w.boss) w.boss.angriffe++; /* Boss-Baukasten: Ansagen nach so vielen Grundangriffen */
    const aus0 = tick ? 0 /* v2: kein Ausholen */ : w.held ? (A.art === "nah" ? 0 : K.AUSHOLEN_FERN) : (A as { aushol: number }).aushol, aus = aus0 > 0 && this.tickTakt() ? aufTicks(aus0) : aus0; /* Spieltakt: Ausholen ganze Ticks (mindestens 1) */
    if (aus > 0) { w.aushol = aus; w.ausholZiel = z.id; w.pfad = []; this.ev.push({ a: w.held ? "anlegen" : "aushol", id: w.id, t: aus }); } /* Monster: sichtbare Warnung; Helden: die Schuss- oder Heilbewegung beginnt */
    else { const n = this.hiebeVon(w); for (let i = 0; i < n; i++) this.ausloesen(w, z); } /* Doppelhieb (BossPhase.hiebe): mehrere Treffer in einem Tick */
  }
  /** Treffer je Grundangriff: 1, beim Boss nach seiner Phase (BossPhase.hiebe) */
  private hiebeVon(w: Wesen): number { const n = this.kombiVon(w)?.hiebe; if (n) return n; if (!w.boss) return 1; const B = BOSSE[w.typ], P = B && B.phasen[w.boss.phase]; return Math.max(1, Math.min(5, Math.floor((P && P.hiebe) || 1))); }
  private ausloesen(w: Wesen, z: Wesen): void {
    const A = this.waffe(w);
    const kombi = this.kombiVon(w);
    const b = kombi?.clip ?? ANGRIFFSCLIPS.waehle(w, w.kw?.waffe.clipWaffe, w.held ? undefined : w.typ, w.boss?.phase)
      ?? (w.kw ? w.kw.waffe.bewegung : MONSTER[w.typ] && MONSTER[w.typ].bewegung);
    const hieb: Ereignis = b ? { a: "hieb", id: w.id, b } : { a: "hieb", id: w.id };
    // Das Geschoss startet beim Hieb, auch wenn der Trefferwurf später scheitert.
    const art = kombi?.art ?? A.art;
    if (this.wechselgegnerAn && !w.held && (art === "fern" || art === "magie")) hieb.ziel = z.id;
    this.ev.push(hieb);
    if (A.art === "heil") { if (z.team === w.team && abstand(w, z) <= A.reich + 1) this.heilen(z, A.schaden[0] + this.zf() * (A.schaden[1] - A.schaden[0]), w); return; }
    if (z.tot || !this.inReich(w, z, A, true)) return; // wer inzwischen weg ist, wird nicht getroffen
    const sp = w.held && w.kw && w.spezMark ? this.spezialNehmen(w, z) : undefined;
    const M = w.held && !w.kw ? (A as Modus) : null, spec: Spec = { ...(kombi ? { kombi } : {}), ...(sp ? { spezial: sp } : {}), grund: A.schaden[1] * (w.held || this.eigeneWerte ? 1 : STAERKE.schaden), min: A.schaden[0] * (w.held || this.eigeneWerte ? 1 : STAERKE.schaden), art: art as Schadensart, wucht: Boolean(M && M.wucht), untot: M ? M.untot : 0, mal: w.typ === "kopfgeldjaeger" && !w.kw ? K.MAL.plus : 0 }; /* v1: keine Zusatzwirkungen der alten Helden */
    if (w.held && A.art !== "nah") { spec.nach = w.typ === "kopfgeldjaeger" && w.modus === 0 && !w.kw ? "durchbrechen" : ""; this.schuss(w, z, z, (A as Modus).flug || 14, spec, A.art === "magie" ? "blitz" : (w.kw && w.kw.waffe.geschoss) || "bolzen"); return; } /* die Art des Geschosses geht an alle Zuschauer (Pfeil oder Bolzen nach der Waffe) */
    // Nur die Angriffsart gegen die Zielabwehr und die Darstellung wechseln.
    // Für Genauigkeit und Max Hit die bisherigen v2-Werte nutzen. Magie ist auch ein
    // Verteidigungswert und darf beim Umstellen einer Kreatur nicht erhöht werden.
    if (this.wechselgegnerAn && !w.held && !kombi?.art && wechselArten.has(w.typ)) {
      spec.wurfArt = this.grundAngriff(w).art;
    }
    const n = this.treffen(w, z, spec);
    if (n > 0 && !w.held) this.gegnerTrefferBild?.(w.typ, spec.art, z.id);
    if (n > 0 && !z.tot && !w.kw) this.nachTreffer(w, z, w.typ === "schildwaechter" ? (w.modus === 0 ? "festnageln" : "schildhieb") : w.typ === "assassine" && w.modus === 0 ? "dolch" : w.typ === "elementarist" ? "rueckstoss" : "");
  }
  /** Etappe 2: Kann der Held einen Spezialangriff markieren? (Waffe mit Spezial, geladen, genug Energie; waffe: nur die Waffe prüfen) */
  spezialBereit(h: Wesen, waffe = false): boolean { if (h.filmSpezial && h.kw) return true; /* Filmmodus (Admin-Welt): Spezialangriff ohne passende Waffe */ return Boolean(h.kw && h.kw.waffe.spezial && (h.kw.geladen || this.spezialOhneLadung) && (waffe || (h.spezE || 0) >= SPEZ_KOSTEN)); }
  /** Der markierte Angriff wird zum Spezialangriff: 50 % Energie weg (die Ladung kostet er wie jeder Angriff, auch bei Fehlschlag) */
  private spezialNehmen(w: Wesen, z?: Wesen): SpezialId | undefined { w.spezMark = false; if (!this.spezialAn || !this.spezialBereit(w)) return undefined;
    const id = w.filmSpezial || w.kw!.waffe.spezial!; if (!w.filmSpezial) w.spezE = (w.spezE || 0) - SPEZ_KOSTEN; /* Filmmodus: kostenlos */ this.ev.push({ a: "spezial", id: w.id, s: id, anim: SPEZIAL[id].anim, fx: SPEZIAL[id].fx || id, ...(z ? { z: z.id } : {}) }); /* 17.12.: fx = Effekt-Rezept der App */ return id; }
  /** Wirkung eines getroffenen Spezialangriffs: Ranken halten fest (auch Bosse), Steinbruch senkt die Verteidigung (frischt nur auf) */
  private spezialWirkung(von: Wesen, z: Wesen, id: SpezialId, n: number, m: number): void { const S = SPEZIAL[id];
    if (S.zweiter && !z.tot) { this.abziehen(z, m, von); this.ev.push({ a: "text", id: von.id, t: S.name }); } /* Wirbelwind: zweiter Stoß gleich danach, selber Schaden */
    if (z.tot) return;
    if (S.fest) { this.langsam(z, 1, S.fest); z.pfad = []; this.ev.push({ a: "ranken", id: z.id, t: S.fest }); }
    if (S.senkung && S.dauer) { z.senkT = S.dauer; z.senkung = S.senkung; this.ev.push({ a: "bruch", id: z.id, t: S.dauer }); }
    if (S.magieSenkung && S.magieDauer) { z.mrSenkT = S.magieDauer; z.magieSenkung = S.magieSenkung; this.ev.push({ a: "text", id: z.id, t: S.name }); } /* Arkan-Siegel */
    if (S.abwehrDauer && n > 0) { von.abwehrPlus = n; von.abwehrPlusT = S.abwehrDauer; this.ev.push({ a: "text", id: von.id, t: S.name + " +" + n }); } /* Eisenschuss: nicht stapelnd, ein neuer Treffer ersetzt */ }
  /** Was ein Treffer zusätzlich auslöst */
  private nachTreffer(von: Wesen, z: Wesen, was: string): void {
    if (was === "festnageln") { if (z.festSperre <= 0) { this.langsam(z, K.FESTNAGELN.langsam, K.FESTNAGELN.dauer); z.festSperre = K.FESTNAGELN.sperre; } }
    else if (was === "schildhieb") { z.aushol = 0; z.cdA = Math.max(z.cdA, 0.5); }
    else if (was === "dolch") { this.dauerSchaden(z, "blut", K.NACHBLUTEN.jeSek, K.NACHBLUTEN.dauer, von); if (von.giftHiebe > 0) { von.giftHiebe--; this.dauerSchaden(z, "gift", K.GIFT.jeSek, K.GIFT.dauer, von); } }
    else if (was === "rueckstoss") this.stossen(z, z.x - von.x, z.y - von.y, 0.6);
    else if (was === "durchbrechen") { if (z.bruchSperre <= 0) { z.bruchT = K.DURCHBRECHEN.dauer; z.bruchSperre = K.DURCHBRECHEN.sperre; } }
    else if (was === "laehmen") this.langsam(z, K.BOLZEN.langsam, K.BOLZEN.dauer);
  }
  /** Auf ein Ziel zugehen und angreifen, sobald es in Reichweite ist (Monster und Begleiter) */
  private jagen(w: Wesen, z: Wesen, reich: number): void {
    const art = this.waffe(w).art, nah = art === "nah";
    if (this.felder ? this.inReich(w, z, { art, reich }) : abstand(w, z) - z.r <= reich && frei(w, z)) { w.pfad = []; w.blick = Math.atan2(z.y - w.y, z.x - w.x); if (w.cdA <= 0) this.angriff(w, z); return; }
    if (this.felder && !w.held) { if (!w.pfad.length) w.pfad = this.dummerSchritt(w, this.zielFeld(w, z, nah)); return; } /* Gegner: „dumm“ aufs Ziel zu, kurze Umwege */
    w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, this.zielFeld(w, z, nah)); w.neuWeg = 0.3; }
  }
  /** aggro: nur Helden, die der Gegner noch von selbst angreift (offene Welt: höchstens AGGRO_DAUER, dann erst wieder nach 20 Feldern oder neuem Betreten der Region) */
  private naechsterGegner(w: Wesen, weit: number, aggro = false): Wesen | null { let best: Wesen | null = null, bd = weit; for (const o of this.feinde(w, weit + 1)) { if (this.weltZeit && !this.darf(w, o)) continue; if (aggro && this.weltZeit && o.held && (o.aggroZeit ?? 0) >= K.AGGRO_DAUER) continue; if (aggro && o.held && !w.held) { const bis = MONSTER[w.typ] && MONSTER[w.typ].aggroBisLevel; if (bis && (o.kw ? o.kw.heldenlevel : 1) >= bis) continue; if (this.weltZeit && !w.instanz && !BOSSE[w.typ] && !aggroGegen(w.typ, o.kw ? o.kw.heldenlevel : 1)) continue; /* Aggro (Nutzer 02.12.): nur bis zur doppelten Stufe des Gegners – nicht Bosse, nicht in Instanzen */ const F = MONSTER[w.typ] && MONSTER[w.typ].friedlichMit; if (F && o.angelegt && o.angelegt.some((g) => F.includes(g))) continue; /* Verkleidung (#49) */
      const GL = MONSTER[w.typ] && MONSTER[w.typ].friedlichBei; if (GL && (o.schalterAn || []).includes(GL)) continue; /* Glocke (#102) */ } /* starke Helden lässt er in Ruhe (bis sie angreifen) */ const d = this.felder ? feldAbstand(w, o) : abstand(w, o);
      if (aggro && o.held && o.kw && o.kw.bemerken !== undefined && d > weit * o.kw.bemerken) continue; /* Nebelschleier (#133): man wird erst später bemerkt */ if (d < bd && frei(w, o)) { bd = d; best = o; } } return best; }

  /* ---------- Begleiter (vom Rechner gespielte Helden) ---------- */
  private begleiterZug(w: Wesen): void {
    const f = this.nach(w.fuehrer), D = HELDEN[w.typ]; let ziel: Wesen | undefined;
    const folgen = () => { if (f && !f.tot && abstand(w, f) > 2.4) { w.neuWeg -= this.dt; if (w.neuWeg <= 0) { w.pfad = this.wegZu(w, { x: f.x - Math.cos(f.blick) * 1.2, y: f.y - Math.sin(f.blick) * 1.2 }); w.neuWeg = 0.4; } } };
    /* Gefahr am Boden: Lädt ein Gegner einen Flächenangriff und der Begleiter steht darin, läuft er auf dem kürzesten Weg hinaus – in Richtung des Anführers, wenn der schon draußen ist. */
    for (const g of this.wesen) { if (g.held || g.tot || g.ladeT <= 0) continue; const S = MONSTER[g.typ].spezial!, d = Math.hypot(w.x - g.ladeX, w.y - g.ladeY), rand = S.radius + w.r + 0.5; if (d >= rand) continue;
      let wx = w.x - g.ladeX, wy = w.y - g.ladeY; if (f && !f.tot && Math.hypot(f.x - g.ladeX, f.y - g.ladeY) > rand) { wx = f.x - g.ladeX; wy = f.y - g.ladeY; } const l = Math.hypot(wx, wy) || 1;
      w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, naechstFrei({ x: g.ladeX + wx / l * (rand + 0.8), y: g.ladeY + wy / l * (rand + 0.8) })); w.neuWeg = 0.5; } w.zielId = 0; return; }
    if (f && !f.tot && abstand(w, f) > 8) { w.zielId = 0; folgen(); return; }
    if (w.typ === "lichtbringer") { // heilen, wer es braucht; sonst mit dem Streitkolben helfen
      const v = this.schwaechster(w, 12, 0.92), feind = this.naechsterGegner(w, 2.6);
      if (v && v.lp / v.max < 0.6 && w.cdQ <= 0 && abstand(w, v) <= K.WORT.reich) { w.zielId = v.id; this.faehigkeit(w, "q", v); }
      if (w.cdR <= 0 && this.freunde(w).filter((o) => o.lp / o.max < 0.45 && abstand(w, o) <= K.GOETTLICH.radius).length >= (this.freunde(w).length > 1 ? 2 : 1)) this.faehigkeit(w, "r", w);
      if (feind && w.cdE <= 0 && w.lp / w.max < 0.8) this.faehigkeit(w, "e", w);
      if (v) { if (w.modus !== 0) this.wechsel(w); if (w.modus === 0) { if (abstand(w, v) > D.modi[0].reich - 0.5) { w.neuWeg -= this.dt; if (w.neuWeg <= 0) { w.pfad = this.wegZu(w, v); w.neuWeg = 0.3; } } else { w.pfad = []; if (w.cdA <= 0 && w.aushol <= 0) this.angriff(w, v); } } return; }
      if (feind) { if (w.modus !== 1) this.wechsel(w); if (w.modus === 1) this.jagen(w, feind, D.modi[1].reich); return; }
      folgen(); return;
    }
    const fz = f && f.zielId ? this.nach(f.zielId) : undefined; ziel = w.zielId ? this.nach(w.zielId) : undefined; if (ziel && (ziel.tot || ziel.team === w.team)) ziel = undefined;
    if (!ziel) ziel = (fz && !fz.tot && fz.team !== w.team ? fz : this.naechsterGegner(w, K.SICHT)) || undefined; w.zielId = ziel ? ziel.id : 0;
    if (!ziel) { folgen(); return; }
    const d = abstand(w, ziel);
    if (w.typ === "schildwaechter") { const soll = w.lp / w.max < 0.35 ? 1 : w.lp / w.max > 0.6 ? 0 : w.modus; if (w.modus !== soll) this.wechsel(w); if (w.modus === 1) w.blick = Math.atan2(ziel.y - w.y, ziel.x - w.x); /* angeschlagen: Schild hoch, bis er sich erholt hat */ if (w.cdQ <= 0 && d < K.STOSS.weite && d > 1.2) this.faehigkeit(w, "q", ziel); if (w.cdE <= 0 && w.modus === 1) this.faehigkeit(w, "e", ziel); if (w.cdR <= 0 && this.feinde(w).filter((o) => abstand(w, o) < 5 && o.zielId && o.zielId !== w.id).length >= 2) this.faehigkeit(w, "r", w); }
    else if (w.typ === "elementarist") { if (d < 8 && frei(w, ziel)) { const viele = this.feinde(w, 2.5, ziel).filter((o) => abstand(o, ziel as Wesen) < 2.5).length; if (w.cdR <= 0 && viele >= 2) this.faehigkeit(w, "r", ziel); if (w.cdQ <= 0) this.faehigkeit(w, "q", ziel); if (w.cdE <= 0 && d < 7) this.faehigkeit(w, "e", ziel); } }
    else if (w.typ === "assassine") { if (w.cdE <= 0 && d < 3) this.faehigkeit(w, "e", ziel); if (w.cdQ <= 0 && d < K.STICH.weite && d > 1.4) this.faehigkeit(w, "q", ziel); if (w.cdR <= 0 && d < K.HINRICHTUNG.reich && ziel.lp / ziel.max < 0.6) this.faehigkeit(w, "r", ziel); }
    else if (w.typ === "kopfgeldjaeger") { if (d < 9 && frei(w, ziel)) { if (w.cdQ <= 0) this.faehigkeit(w, "q", ziel); if (w.cdE <= 0) this.faehigkeit(w, "e", ziel); if (w.cdR <= 0 && ziel.lp > 60) this.faehigkeit(w, "r", ziel); } }
    const A = D.modi[w.modus];
    if (A.art !== "nah" && d < 2.4 && w.aushol <= 0) { const fort = Math.atan2(w.y - ziel.y, w.x - ziel.x); w.pfad = [naechstFrei({ x: w.x + Math.cos(fort) * 2.5, y: w.y + Math.sin(fort) * 2.5 })]; return; } // Fernkämpfer weichen zurück
    this.jagen(w, ziel, A.reich - (A.art === "nah" ? 0 : 0.5));
  }

  /* ---------- ein Rechenschritt (DT Sekunden) ---------- */
  schritt(): void { this.bereit();
    for (const w of this.wesen) if (w.held && !w.tot && w.filmGott) { if (w.lp < w.max) w.lp = w.max; } /* Filmmodus (Admin-Welt): unverwundbar */
    if (this.aufTick) for (const w of this.wesen) if (w.held && !w.tot && w.filmAngriff && !w.bot) { const z = w.zielId ? this.nach(w.zielId) : undefined; if (z && !z.tot) continue; let best: Wesen | undefined, bd = 14; for (const o of this.feinde(w, 14)) { if (o.held) continue; const d = abstand(w, o); if (d < bd) { bd = d; best = o; } } if (best) this.eingabe({ t: "ziel", id: best.id }, w.id); } /* Filmmodus (Admin-Welt): nächsten Gegner selbst angreifen */
    this.tick++; this.aufTick = this.tick % Math.round(KAMPF_TICK / this.dt) === 0; if (this.phase !== "lauf" && !STAERKE.beute) return; if (this.phase === "lauf") this.zeit += this.dt;
    { const P = this.karte.PROBE; if (P && P.art === "schleuse" && this.probe === 0 && this.sl && this.sl.offen && this.zeit > (P.wert || 0)) this.probe = 2; } /* zu spät */
    if (this.beute.length) this.beute = this.beute.filter((b) => { const h = this.wesen.find((w) => w.held && !w.tot && Math.hypot(w.x - b.x, w.y - b.y) < 0.9); if (!h) return true; this.splitter += b.n; if (this.weltZeit) this.splitterJe.set(h.id, this.splitterVon(h.id) + b.n); this.ev.push({ a: "splitter", x: b.x, y: b.y, n: b.n }); return false; });
    if (this.wiederkehr.length) { for (const q of this.wiederkehr) q.t -= this.dt; for (const q of this.wiederkehr.filter((x) => x.t <= 0)) { const w = q.w; /* der Gegner steht wieder an seinem Lager */ if (w.heim0) { w.heim = w.heim0; w.heim0 = undefined; }
        Object.assign(w, { tot: false, lp: w.max, x: w.heim.x, y: w.heim.y, pfad: [], zielId: 0, wach: false, dauer: [], dauerRest: 0, aushol: 0, ladeT: 0, betaeubt: 0, spottT: 0, schutz: 0, flucht: 0, geflohen: false, boss: undefined, ansage: undefined, trinkT: 0, weg0: undefined, flackerT: 0, auftauchen: undefined, vergraben: Boolean(MONSTER[w.typ].eingegraben) }); this.erhoben.delete(w.id); if (q.blinz) this.blinzler.add(w.id); if (!w.vergraben) this.ev.push({ a: "auftauchen", id: w.id, x: w.x, y: w.y }); }
      this.wiederkehr = this.wiederkehr.filter((x) => x.t > 0); }
    if (this.weltZeit) for (const w of this.wesen) if (w.held && !w.tot) { /* Aggro-Zeitmesser: läuft, solange der Held in der Nähe seines Ankers bleibt */
      if (!w.aggroAnker || Math.hypot(w.x - w.aggroAnker.x, w.y - w.aggroAnker.y) >= K.AGGRO_RUECKSETZEN) { w.aggroAnker = { x: w.x, y: w.y }; w.aggroZeit = 0; } else w.aggroZeit = (w.aggroZeit ?? 0) + this.dt; }
    if (this.inst.size) this.instanzSchritt();
    /* #122/#130: in der großen Kampfwelt ruhen Gegner fern aller Helden (nicht wach, ohne Ziel, ohne Dauerschaden) – sie werden erst gerechnet, wenn jemand näher als AKTIV_WEIT kommt */
    const helden = this.weltZeit || this.wesen.length > GROSS ? this.wesen.filter((o) => o.held && !o.tot) : null, ruht = (w: Wesen) => Boolean(helden && helden.length) && !w.held && !w.zielId && !w.dauer.length && !w.helfer && !w.instanz && w.lp >= w.max && !this.heldIn(w.x, w.y, AKTIV_WEIT, true); /* #244: Heldenzellen statt aller Helden */
    for (const w of this.wesen) {
      if (!w.tot && ruht(w)) continue;
      if (w.tot) { if (w.held) { w.wieder -= this.dt; if (w.wieder <= 0) { w.tot = false; w.lp = w.max; const p = START[Math.max(0, this.wesen.filter((o) => o.held).indexOf(w))] || START[0]; w.x = p.x; w.y = p.y; w.pfad = []; w.zielId = 0; w.ruhe = 99; } } continue; }
      for (const k of ["cdA", "cdQ", "cdE", "cdR", "cdM", "cdS", "bollwerk", "langsamT", "malT", "bruchT", "bruchSperre", "festSperre", "mrPlusT", "spottT"] as const) if (w[k] > 0) w[k] = Math.max(0, w[k] - this.dt);
      if (w.schutzT > 0) { w.schutzT -= this.dt; if (w.schutzT <= 0) w.schutz = 0; }
      // Gift, Blutung, Brand: läuft weiter, wird alle halbe Sekunde abgezogen
      if (w.dauer.length) { for (const d of w.dauer) { w.dauerRest += d.jeSek * this.dt; d.t -= this.dt; } const art = w.dauer[0].art, von = this.nach(w.dauer[0].von); w.dauer = w.dauer.filter((d) => d.t > 0); if (w.dauerRest >= 3 || !w.dauer.length) { const n = w.dauerRest; w.dauerRest = 0; this.abziehen(w, n, von, art); if (w.tot) continue; } }
      // Erholung
      w.ruhe += this.dt; if (w.kw) { if (w.held) { w.erholT = (w.erholT || 0) + this.dt; if (w.erholT >= LP_REGEN_SEK) { w.erholT -= LP_REGEN_SEK; if (w.lp < w.max) w.lp = Math.min(w.max, w.lp + 1); } } /* v2: 1 LP je 100 Ticks */ } else { const E = K.ERHOLUNG; if (w.held && w.ruhe >= E.nach && w.lp < w.max) w.lp = Math.min(w.max, w.lp + w.max * E.jeSek * this.dt); } /* v1: 5 s nach dem letzten Angriff 4 % je Sekunde */
      if (w.ausdauer && w.kw) { w.ausdauer.verbrauchMal = 1 - (w.kw.sprintSpar || 0); } if (w.ausdauer && w.kw) w.ausdauer.schritt(this.dt, w.rx !== 0 || w.ry !== 0 || w.pfad.length > 0, levelAus(w.kw.skills.geschick || 0, "geschick")); /* Sprint: Ausdauer im Game-Tick */
      if (w.senkT && w.senkT > 0) w.senkT = Math.max(0, w.senkT - this.dt); if (w.mrSenkT && w.mrSenkT > 0) w.mrSenkT = Math.max(0, w.mrSenkT - this.dt); if (w.abwehrPlusT && w.abwehrPlusT > 0) { w.abwehrPlusT = Math.max(0, w.abwehrPlusT - this.dt); if (w.abwehrPlusT <= 0) w.abwehrPlus = 0; }
      if (w.spezE !== undefined && w.spezE < 100) { w.spezT = (w.spezT || 0) + this.dt; if (w.spezT >= SPEZ_ALLE_S - this.dt / 2) { w.spezT = 0; w.spezE = Math.min(100, w.spezE + SPEZ_PLUS); } } else if (w.spezE !== undefined) w.spezT = 0; /* Etappe 2: +10 % alle 30 s */
      if (w.betaeubt > 0) { w.betaeubt = Math.max(0, w.betaeubt - this.dt); continue; }
      if (w.ladeT > 0) { w.ladeT -= this.dt; if (w.ladeT <= 0) { { const P = this.karte.PROBE, Sz = MONSTER[w.typ].spezial!; if (P && P.art === "ausweichen" && this.probe === 0 && this.wesen.some((o) => o.held && !o.tot && Math.hypot(o.x - w.ladeX, o.y - w.ladeY) <= Sz.radius + o.r)) this.probe = 2; } const S = MONSTER[w.typ].spezial!; this.ev.push({ a: "speien", id: w.id, x: w.ladeX, y: w.ladeY, r: S.radius }); this.flaeche(w, { x: w.ladeX, y: w.ladeY }, S.radius, { grund: S.schaden[1] * STAERKE.schaden, min: S.schaden[0] * STAERKE.schaden, art: S.art }); w.cdS = S.alle; } continue; } // wer lädt, steht
      if (w.ansage) { w.ansage.t -= this.dt; if (w.ansage.t <= 0) this.ansageTreffen(w); continue; } /* Boss: wer ansagt, steht */
      if (w.trinkT && w.trinkT > 0) { w.trinkT -= this.dt; if (w.trinkT <= 0) this.heilen(w, (w.trinkN || 0) * w.max); continue; } /* Heilort: wer trinkt, steht */
      if (w.aushol > 0) { w.aushol -= this.dt; if (w.aushol <= 0) { const z = this.nach(w.ausholZiel); if (z) for (let i = this.hiebeVon(w); i > 0; i--) this.ausloesen(w, z); } continue; } // wer ausholt, steht
      let ziel = w.zielId ? this.nach(w.zielId) : undefined; if (ziel && ziel.tot) { ziel = undefined; w.zielId = 0; }
      if (!w.held && MONSTER[w.typ].fest) { const B = MONSTER[w.typ].brut; if (B) this.brueten(w, B); continue; } /* Laich: bewegt sich nicht, greift nicht an, brütet */
      if (!w.held && MONSTER[w.typ].brut && w.wach) this.brueten(w, MONSTER[w.typ].brut!); /* Bosse, die Hilfe rufen */
      if (!w.held) {
        if (ziel && this.weltZeit && !this.darf(w, ziel)) { ziel = undefined; w.zielId = 0; w.pfad = []; } /* Einzelkampf: der Held kämpft schon mit einem anderen */
        if (!ziel && w.lp >= w.max && MONSTER[w.typ].phasen) this.kombis.delete(w);
        const D = MONSTER[w.typ]; if (w.spottT > 0) { const s = this.nach(w.spottId); if (s && !s.tot) { ziel = s; w.zielId = s.id; } }
        if (w.vergraben || w.auftauchen) { this.grabSchritt(w, D); continue; } /* Sand-Auftauchen (#102) */
        if (D.friedlichBei) { if (ziel && ziel.held && (ziel.schalterAn || []).includes(D.friedlichBei)) { ziel = undefined; w.zielId = 0; w.wach = false; w.pfad = []; } } /* Glocke (#102) */
        if (D.heiler && ziel) { const Hh = D.heiler; w.heilT = (w.heilT || 0) + this.dt; if (w.heilT >= Hh.alle) { /* Heiler (Grünlicht): der schwächste Verbündete in der Nähe */
          let o: Wesen | null = null; for (const f of this.freunde(w, Hh.radius)) if (!f.held && f !== w && (!Hh.nur || f.typ === Hh.nur) && f.lp < f.max * (Hh.unter ?? 0.85) && abstand(w, f) <= Hh.radius && (!o || f.lp / f.max < o.lp / o.max)) o = f;
          if (o) { w.heilT = 0; this.heilen(o, o.max * Hh.anteil, w); this.ev.push({ a: "text", id: w.id, t: "heilt" }); } } }
        if (D.flackern && ziel) { w.flackerT = (w.flackerT || 0) + this.dt; if (w.flackerT >= D.flackern.alle) { w.flackerT = 0; w.weg0 = this.zeit + D.flackern.dauer; this.ev.push({ a: "flackern", id: w.id, t: D.flackern.dauer }); } }
        if (D.stile && D.stile.length) this.stilSchritt(w, D, ziel);
        if (this.fliehen(w, D, ziel)) { /* läuft zum Kumpan */ }
        else if (BOSSE[w.typ] && this.bossSchritt(w, BOSSE[w.typ], ziel)) { /* Boss: Ansage, Heilort */ }
        else {
        const LEINE = w.lagerLeine ?? this.karte.LEINE ?? K.LEINE, WANDERN = w.lagerWandern ?? this.karte.WANDERN;
        if (ziel && (this.felder ? feldAbstand(ziel, w.heim) : abstand(ziel, w.heim)) > LEINE && w.spottT <= 0) { ziel = undefined; w.zielId = 0; w.wach = false; w.pfad = []; }
        if (!ziel && D.aggressiv === false && D.aggressivNach) { const A = D.aggressivNach; let best: Wesen | null = null, bd = A.weit + 0.01; /* #81: nur gegen Helden mit diesem Schalter */
          for (const o of this.feinde(w, A.weit + 1)) { if (!o.held || !(o.schalterAn || []).includes(A.schalter) || (this.weltZeit && !this.darf(w, o))) continue; const d = this.felder ? feldAbstand(o, w) : abstand(o, w); if (d < bd && frei(w, o)) { bd = d; best = o; } }
          if (best) { ziel = best; w.zielId = best.id; w.wach = true; } }
        if (!ziel && D.aggressiv !== false && !w.statist) { const o = this.naechsterGegner(w, D.aggroReich ?? w.lagerAggro ?? this.karte.AGGRO ?? K.AGGRO, true); if (o && (this.felder ? feldAbstand(o, w.heim) : abstand(o, w.heim)) <= LEINE) { ziel = o; w.zielId = o.id; w.wach = true; this.wecken(w); } }
        if (ziel && D.spezial && w.cdS <= 0 && abstand(w, ziel) <= D.spezial.reich) { w.ladeT = D.spezial.laden; w.ladeX = ziel.x; w.ladeY = ziel.y; w.pfad = []; w.blick = Math.atan2(ziel.y - w.y, ziel.x - w.x); this.ev.push({ a: "laden", id: w.id, x: ziel.x, y: ziel.y, r: D.spezial.radius, t: D.spezial.laden }); }
        else if (ziel) this.jagen(w, ziel, this.angVon(w).reich);
        else if (w.einmal && (w.einmalT = (w.einmalT || 0) + this.dt) > EINMAL_WEG) { w.tot = true; w.weg = true; this.ev.push({ a: "tot", id: w.id }); } /* Folge.angriff: ohne Gegner geht er */
        else if (w.streif) this.streifen(w); /* #143: Streifgebiet – jedes Tier für sich */
        else if (WANDERN > 0 && abstand(w, w.heim) <= WANDERN + 1.5) { /* streifen: ab und zu zu einer neuen Stelle um das Lager, dazwischen stehen bleiben */
          if (w.lp < w.max) w.lp = Math.min(w.max, w.lp + w.max * K.HEIM_HEILUNG * this.dt);
          if (!w.pfad.length) { w.streifT = (w.streifT ?? this.zf() * 3) - this.dt; if (w.streifT <= 0) { const a = this.zf() * Math.PI * 2, r = this.zf() * WANDERN, p = { x: w.heim.x + Math.cos(a) * r, y: w.heim.y + Math.sin(a) * r };
            if (begehbar(p.x, p.y)) w.pfad = this.wegZu(w, p); w.streifT = 2.5 + this.zf() * 4.5; } } }
        else if (abstand(w, w.heim) > 0.3) { w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, w.heim); w.neuWeg = 1; } }
        else if (w.lp < w.max) w.lp = Math.min(w.max, w.lp + w.max * (D.boss ? K.HEIM_HEILUNG_BOSS : K.HEIM_HEILUNG) * this.dt); }
      } else if (w.bot) this.begleiterZug(w);
      else { // der Held des Spielers: Er läuft nur, wohin gesteuert wird
        const A = this.waffe(w), faehrt = w.rx !== 0 || w.ry !== 0, v = this.tempo(w);
        if (faehrt) { if (this.felder) { if (!w.pfad.length) { const n = this.richtungsFeld(w); if (n) w.pfad = [n]; } } else w.x += w.rx * v * this.dt, w.y += w.ry * v * this.dt; w.blick = Math.atan2(w.ry, w.rx); }
        if (w.held && (A as Modus).schild) { // Schild erhoben: kein Angriff. Torvald wendet den Schild dem gewählten Gegner zu, sonst dem nächsten in der Nähe.
          const g = ziel && ziel.team !== w.team && abstand(w, ziel) < 10 ? ziel : this.naechsterGegner(w, 5); if (g) w.blick = Math.atan2(g.y - w.y, g.x - w.x);
        } else if (A.art === "heil") { // Heilstab: gewählter Verbündeter, sonst wer am schwersten verletzt ist
          const z = ziel && ziel.team === w.team && ziel.lp < ziel.max ? ziel : this.schwaechster(w, A.reich); if (z && !faehrt && w.cdA <= 0 && abstand(w, z) <= A.reich && (z === w || frei(w, z))) this.angriff(w, z);
        } else { if (ziel && ziel.team === w.team) { ziel = undefined; w.zielId = 0; }
          if (ziel && this.weltZeit && !this.darf(w, ziel)) { ziel = undefined; w.zielId = 0; this.ev.push({ a: "text", id: w.id, t: "Kämpft schon mit jemand anderem" }); }
          const nah = A.art === "nah", darf = nah || !faehrt; // Fernkämpfer schießen nur im Stehen
          /* Autoangriff: wer steht, kein Ziel hat und angegriffen wird, schlägt zurück (nur gegen den, der ihn angreift) */
          if (!ziel && !faehrt && !w.pfad.length && w.auto !== false) ziel = this.feinde(w, Math.max(2.2, A.reich) + 3).filter((o) => o.zielId === w.id && (this.felder ? feldAbstand(w, o) <= Math.max(1, Math.floor(A.reich)) : abstand(w, o) - o.r <= Math.max(nah ? 2.2 : 0, A.reich) + 0.3)).sort((a, b) => abstand(w, a) - abstand(w, b))[0];
          /* angeklickter Gegner außer Reichweite: hinlaufen (der Weg wird alle 0,4 s neu gesucht, das Ziel bewegt sich), in Reichweite stehen bleiben und angreifen */
          if (ziel && ziel.id === w.zielId && !faehrt) { const weit = this.felder ? !this.inReich(w, ziel, A) : abstand(w, ziel) - ziel.r > A.reich - 0.15 || !frei(w, ziel); if (weit) { w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, this.zielFeld(w, ziel, nah)); w.neuWeg = 0.4; } } else if (w.pfad.length) w.pfad = []; }
          if (ziel && darf && (this.felder ? this.inReich(w, ziel, A) : abstand(w, ziel) - ziel.r <= A.reich && frei(w, ziel))) { if (!faehrt || nah) w.blick = Math.atan2(ziel.y - w.y, ziel.x - w.x); if (w.cdA <= 0) this.angriff(w, ziel); } }
      }
      if (this.felder && !w.pfad.length && !inMitte(w) && w.aushol <= 0) w.pfad = [mitte(w)]; /* Feldmodus: wer steht, steht auf einer Feldmitte */
      if (w.pfad.length && w.aushol <= 0) { const F = this.felder; let rest = (F ? this.feldTempo(w) : this.tempo(w)) * this.dt; // laufen (Wegpunkte; Feldmodus: Schritte, schräg = gerade)
        while (rest > 1e-9 && w.pfad.length) { const p = w.pfad[0]; if (w.sperren && this.gesperrt(w, p) && !this.gesperrt(w, w)) { w.pfad = []; this.sperrMelden(w, p); break; } /* Tür zu (nur für diesen Helden) */ const d = F ? schrittLaenge(w, p) : abstand(w, p); if (d <= rest + 1e-9) { w.x = p.x; w.y = p.y; rest -= d; w.pfad.shift();
            if (F && !w.pfad.length && w.held && !w.bot && (w.rx || w.ry)) { const n = this.richtungsFeld(w); if (n) { w.pfad = [n]; w.blick = Math.atan2(w.ry, w.rx); } } } else { w.blick = Math.atan2(p.y - w.y, p.x - w.x); w.x += (p.x - w.x) / d * rest; w.y += (p.y - w.y) / d * rest; rest = 0; } } }
    }
    if (this.sl && this.sl.offen && this.phase === "lauf") this.schleuse(this.sl);
    const rempeln = (a: Wesen, b: Wesen) => { if (a.tot || b.tot) return; const d = abstand(a, b), soll = a.r + b.r; if (d < soll && d > 1e-4) { const s = (soll - d) / 2, dx = (b.x - a.x) / d, dy = (b.y - a.y) / d; a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s; } };
    if (!this.felder && this.wesen.length <= GROSS) for (let i = 0; i < this.wesen.length; i++) for (let j = i + 1; j < this.wesen.length; j++) rempeln(this.wesen[i], this.wesen[j]);
    else if (!this.felder) { /* große Welt (#130): nach x sortiert, nur Nachbarn vergleichen (statt aller Paare) */ const L = this.wesen.filter((w) => !w.tot).sort((a, b) => a.x - b.x), R = 2 * Math.max(...L.map((w) => w.r), 0.5);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].x - L[i].x < R; j++) rempeln(L[i], L[j]); }
    if (!this.felder) for (const w of this.wesen) if (!w.tot) schieben(w); /* Feldmodus: keine Rempler, Figuren bleiben auf ihren Feldern */
    for (const w of this.wesen) if (!w.held && !w.tot && MONSTER[w.typ].fest) { w.x = w.heim.x; w.y = w.heim.y; } /* Festes bleibt, wo es ist, auch wenn jemand dagegenläuft */
    for (const g of this.geschosse) { const z = g.zielId ? this.nach(g.zielId) : undefined; if (z && !z.tot) { g.zx = z.x; g.zy = z.y; }
      if (g.ticks !== undefined) { /* Spieltakt: feste Flugzeit in Ticks (flugTicks) – im Schussschritt sichtbar, dann je Tick ein gleiches Stück, im letzten Tick der Treffer */
        if (g.neu) { g.neu = false; continue; } if (g.ticks > 1) { const f = 1 / g.ticks; g.x += (g.zx - g.x) * f; g.y += (g.zy - g.y) * f; g.ticks--; continue; } g.x = g.zx; g.y = g.zy; }
      const d = Math.hypot(g.zx - g.x, g.zy - g.y), s = g.ticks !== undefined ? Infinity : g.tempo * this.dt;
      if (d > s) { g.x += (g.zx - g.x) / d * s; g.y += (g.zy - g.y) / d * s; if (g.knall && !begehbar(g.x, g.y)) { g.zx = g.x; g.zy = g.y; } else continue; }
      g.tempo = 0; const von = this.nach(g.von); if (!von) continue;
      if (g.knall) { this.ev.push({ a: "knall", x: g.zx, y: g.zy, r: g.knall, farbe: "feuer" }); this.flaeche(von, { x: g.zx, y: g.zy }, g.knall, g.spec, (o) => { if (g.spec.nach === "brand") this.dauerSchaden(o, "brand", K.GLUT.brand, K.GLUT.dauer, von); }); }
      else if (z && !z.tot) { const n = this.treffen(von, z, g.spec); if (n > 0 && !z.tot && g.spec.nach) this.nachTreffer(von, z, g.spec.nach); } }
    this.geschosse = this.geschosse.filter((g) => g.tempo > 0);
    /* Kampf-Prüfung 17.12. (Godot-Spiel, „mehr auf dem Server“): ein toter Gegner bleibt TOT_LIEGEN_S mit tot=1 in w (wie Helden) – die App zeigt nur w */
    for (const w of this.wesen) if (!w.held) { if (w.tot) { if (w.liegT === undefined) w.liegT = TOT_LIEGEN_S; else if (w.liegT > 0) w.liegT = Math.max(0, w.liegT - this.dt); } else if (w.liegT !== undefined) w.liegT = undefined; }
    if (this.wesen.some((w) => w.weg && w.tot && !(w.liegT! > 0))) this.wesen = this.wesen.filter((w) => !(w.weg && w.tot && !(w.liegT! > 0))); /* Gerufene verschwinden nach dem Tod (nach der Liegezeit) */
  }

  /* ---------- Fliehen (MonsterDef.fliehen, z. B. Banditen-Späher): einmal je Leben zum nächsten Kumpan laufen, dort weiterkämpfen ---------- */
  /** Der nächste Kumpan (kein Held, nicht fest, greift selbst an, dieselbe Welt), höchstens 20 Felder weit – aus dem eigenen Lager zuerst */
  private kumpan(w: Wesen): Wesen | null { let best: Wesen | null = null, bd = 20;
    for (const o of this.freunde(w, 21)) { if (o === w || o.held || o.flucht) continue; const M = MONSTER[o.typ]; if (!M || M.fest || M.zielscheibe || M.aggressiv === false) continue;
      const d = abstand(w, o) - (w.gruppe && o.gruppe === w.gruppe ? 0.5 : 0); if (d < bd) { bd = d; best = o; } }
    return best; }
  /** true: das Wesen flieht gerade (läuft zum Kumpan und greift nicht an) */
  private fliehen(w: Wesen, D: MonsterDef, ziel: Wesen | undefined): boolean {
    const nah = (k: Wesen) => (this.felder ? feldAbstand(w, k) : abstand(w, k) - k.r - w.r) <= 1.2;
    const mitnehmen = (k: Wesen) => { const z = ziel || this.nach(w.zielId); if (z && !z.tot && !k.zielId) { k.zielId = z.id; k.wach = true; } };
    if (w.flucht) { const k = this.nach(w.flucht);
      if (!k || k.tot || !this.gleich(w, k)) { w.flucht = 0; return false; }
      if (nah(k)) { w.flucht = 0; w.pfad = []; mitnehmen(k); this.ev.push({ a: "text", id: k.id, t: "Hilfe!" }); return false; } /* angekommen: der Kumpan kämpft mit */
      w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, this.felder ? this.zielFeld(w, k, true) : k); w.neuWeg = 0.4; } return true; }
    if (!D.fliehen || w.geflohen || !ziel || w.lp <= 0 || w.lp / w.max >= D.fliehen) return false;
    w.geflohen = true; const k = this.kumpan(w); if (!k) return false;
    if (nah(k)) { mitnehmen(k); return false; }
    w.flucht = k.id; if (!w.heim0) w.heim0 = { x: w.heim.x, y: w.heim.y }; w.heim = { x: k.heim.x, y: k.heim.y }; /* die Leine gilt jetzt am Lager des Kumpans */
    w.pfad = []; w.neuWeg = 0; w.aushol = 0; this.ev.push({ a: "text", id: w.id, t: "flieht!" }); return this.fliehen(w, D, ziel); }

  /* ---------- Boss-Baukasten (shared/boss.ts, Daten in shared/bosse.ts): Phasen nach Leben, Ansagen, Helfer, Heilorte ---------- */
  /** true: der Boss tut gerade etwas Eigenes (eine Ansage beginnt, er läuft zum Heilort oder trinkt) – kein Grundangriff in diesem Schritt */
  private bossSchritt(w: Wesen, B: BossDef, ziel: Wesen | undefined): boolean {
    if (!B.phasen.length) return false; const L = w.boss || (w.boss = { phase: 0, angriffe: 0, t: 0, heil: {} });
    if (!ziel) { if (w.lp >= w.max && (L.phase || L.seit !== undefined)) this.bossZurueck(w); return false; } /* abgeschüttelt und wieder heil: alles von vorn */
    if (L.seit === undefined) L.seit = this.zeit;
    const soll = Math.min(B.phasen.length - 1, phaseBei(B, w.lp / w.max));
    while (L.phase < soll) { L.phase++; L.tJe = {}; const N = B.phasen[L.phase]; this.ev.push(N.text ? { a: "bossphase", id: w.id, nr: L.phase, text: N.text } : { a: "bossphase", id: w.id, nr: L.phase }); if (N.ruf) this.rufen(w, N.ruf); L.angriffe = 0; L.t = 0;
      if (N.eingraben && N.eingraben > 0) { L.grabBis = this.zeit + N.eingraben; w.pfad = []; w.aushol = 0; this.ev.push({ a: "eingraben", id: w.id, t: N.eingraben }); }
      if (N.aufgaben) { L.aufgaben = N.aufgaben.n; L.aufSchlag = 0; L.aufDef = N.aufgaben; this.ev.push({ a: "aufgabe", id: w.id, rest: N.aufgaben.n, beruf: N.aufgaben.beruf }); } /* Etappe 2: Berufsphase */
      if (N.schweben && N.schweben > 0) { L.schwebBis = this.zeit + N.schweben; w.pfad = []; w.aushol = 0; this.ev.push({ a: "schweben", id: w.id, t: N.schweben }); } else L.schwebBis = undefined; }
    if (L.schwebBis !== undefined && L.schwebBis <= this.zeit) { L.schwebBis = undefined; const T = B.phasen[L.phase].landen; this.ev.push(T ? { a: "landen", id: w.id, text: T } : { a: "landen", id: w.id }); }
    const P = B.phasen[L.phase]; L.t += this.dt;
    if (P.flug && L.schwebBis === undefined && !(L.bodenBis !== undefined && L.bodenBis > this.zeit)) { L.schwebBis = this.zeit + 1e6; L.bodenBis = undefined; w.pfad = []; w.aushol = 0; this.ev.push({ a: "schweben", id: w.id, t: 0 }); } /* #160: steigt (wieder) auf */
    for (const [i, H] of (P.heilorte || []).entries()) { const k = L.phase + ":" + i; if ((L.heil[k] || 0) >= (H.mal ?? 1) || w.lp / w.max >= H.unter) continue;
      if (H.ausser && (ziel.schalterAn || []).includes(H.ausser)) continue; /* Becken getrübt (Schalter des Ziels) */
      const hx = H.x - this.ursprung[0], hy = H.y - this.ursprung[1];
      if (Math.hypot(w.x - hx, w.y - hy) <= H.r) { L.heil[k] = (L.heil[k] || 0) + 1; w.trinkT = H.dauer ?? 1.5; w.trinkN = H.menge; w.pfad = []; this.ev.push(H.text ? { a: "trinken", id: w.id, t: w.trinkT, text: H.text } : { a: "trinken", id: w.id, t: w.trinkT }); return true; }
      if (H.hingehen) { w.neuWeg -= this.dt; if (w.neuWeg <= 0 || !w.pfad.length) { w.pfad = this.wegZu(w, { x: hx, y: hy }); w.neuWeg = 0.5; } return true; } }
    const tJe = L.tJe || (L.tJe = {}); (P.ansagen || []).forEach((A, i) => { if (A.sek) tJe[i] = (tJe[i] || 0) + this.dt; });
    for (const [i, A] of (P.ansagen || []).entries()) { if (!(A.alle ? L.angriffe >= A.alle : A.sek ? (tJe[i] || 0) >= A.sek : false)) continue;
      if (A.alle) L.angriffe = 0; else { L.t = 0; tJe[i] = 0; } /* #160: je Auslöser eigener Zähler – eine Ansage nach Sekunden setzt die nach Angriffen nicht zurück */ const I = w.instanz ? this.inst.get(w.instanz) : undefined, o = this.ursprung, R = I ? [I.def.feld[0] - o[0], I.def.feld[1] - o[1], I.def.feld[2] - o[0], I.def.feld[3] - o[1]] as [number, number, number, number] : undefined;
      const t = (A.vorlauf ?? ANSAGE_VORLAUF) * KAMPF_TICK, felder = ansageFelder(A, w.x, w.y, ziel.x, ziel.y, R).filter(([x, y]) => !fels(Math.floor(x), Math.floor(y)) && (!A.deckung || frei(w, { x, y }))); /* Deckung: Windschatten hinter Säulen bleibt frei */
      const zone = new Set(felder.map(([x, y]) => Math.floor(x) + "," + Math.floor(y))), drin = this.feinde(w).filter((o) => zone.has(Math.floor(o.x) + "," + Math.floor(o.y))).map((o) => o.id);
      w.ansage = { t, felder, a: A, drin }; w.pfad = []; w.aushol = 0; w.blick = Math.atan2(ziel.y - w.y, ziel.x - w.x); this.ev.push({ a: "ansage", id: w.id, name: A.name, felder, t, fx: A.fx || A.name, ...(A.bewegung ? { b: A.bewegung } : {}) }); return true; } /* 17.12.: fx = Effekt-Rezept der App */
    if (this.schwebt(w) || (L.grabBis !== undefined && L.grabBis > this.zeit)) { w.pfad = []; w.blick = Math.atan2(ziel.y - w.y, ziel.x - w.x); return true; } /* schwebt / eingegraben: kein Grundangriff, kein Laufen */
    if (L.grabBis !== undefined) { L.grabBis = undefined; this.ev.push({ a: "auftauchen", id: w.id, x: w.x, y: w.y }); }
    return false; }
  /** Sand-Auftauchen: eingegraben warten, bis ein Held nah ist; dann sein Feld ansagen, auftauchen und treffen */
  private grabSchritt(w: Wesen, D: MonsterDef): void { const E = D.eingegraben; if (!E) { w.vergraben = false; w.auftauchen = undefined; return; }
    if (w.auftauchen) { w.auftauchen.t -= this.dt; if (w.auftauchen.t > 0) return; const A = w.auftauchen; w.auftauchen = undefined; w.vergraben = false; w.x = A.x; w.y = A.y; this.ev.push({ a: "auftauchen", id: w.id, x: w.x, y: w.y }); this.ev.push({ a: "hieb", id: w.id });
      const mal = this.eigeneWerte ? 1 : STAERKE.schaden, fx = Math.floor(A.x), fy = Math.floor(A.y);
      for (const o of this.feinde(w)) if (Math.floor(o.x) === fx && Math.floor(o.y) === fy) { this.abziehen(o, Math.round((E.schaden[0] + Math.floor(this.zf() * (E.schaden[1] - E.schaden[0] + 1))) * mal), w); o.ruhe = 0; if (!w.zielId) w.zielId = o.id; }
      if (!w.zielId) { const o = this.naechsterGegner(w, E.weit + 2); if (o) w.zielId = o.id; } w.wach = true; w.cdA = Math.max(w.cdA, KAMPF_TICK * 2); return; }
    const o = this.naechsterGegner(w, E.weit, true); if (!o) return; const t = (E.vorlauf ?? ANSAGE_VORLAUF) * KAMPF_TICK, x = Math.floor(o.x) + 0.5, y = Math.floor(o.y) + 0.5;
    w.auftauchen = { t, x, y }; this.ev.push({ a: "ansage", id: w.id, name: E.name || "Etwas regt sich im Sand", felder: [[x, y]], t }); }
  /** Stilwechsel: im Kampf reihum die Stile, je sek Sekunden; ohne Ziel und wieder heil zurück zum ersten */
  private stilSchritt(w: Wesen, D: MonsterDef, ziel: Wesen | undefined): void { const S = D.stile!;
    if (!ziel) { if (w.stil !== undefined && w.lp >= w.max) { w.stil = undefined; w.stilT = 0; } return; }
    if (w.stil === undefined) { w.stil = 0; w.stilT = 0; } w.stilT = (w.stilT || 0) + this.dt; if (w.stilT < S[w.stil].sek) return;
    w.stilT = 0; w.stil = (w.stil + 1) % S.length; const N = S[w.stil]; w.aushol = 0;
    const e: Ereignis = { a: "stil", id: w.id, nr: w.stil }; if (N.name) e.name = N.name; if (N.text) e.text = N.text; this.ev.push(e); }
  /** Die Ansage schlägt zu: jeder Gegner, der noch auf einem der Felder steht, nimmt Schaden (kein Trefferwurf) */
  private ansageTreffen(w: Wesen): void { const S = w.ansage; w.ansage = undefined; if (!S) return; const A = S.a, [lo, hi] = A.schaden, mal = this.eigeneWerte ? 1 : STAERKE.schaden;
    const auf = new Set(S.felder.map(([x, y]) => Math.floor(x) + "," + Math.floor(y))); this.ev.push({ a: "hieb", id: w.id });
    for (const o of this.feinde(w)) if (auf.has(Math.floor(o.x) + "," + Math.floor(o.y))) { this.abziehen(o, Math.round((lo + Math.floor(this.zf() * (hi - lo + 1))) * mal), w); o.ruhe = 0;
      const W = A.wirkung; if (W && !o.tot) { /* #160: Sturmböe schiebt, Eisfeld verlangsamt, wer schon langsam ist, erstarrt */
        if (W.schieben) this.stossen(o, o.x - w.x, o.y - w.y, W.schieben);
        if (W.erstarren && o.langsamT > 0) { o.betaeubt = Math.max(o.betaeubt, W.erstarren); o.pfad = []; this.ev.push({ a: "text", id: o.id, t: "erstarrt!" }); }
        if (W.langsam) this.langsam(o, W.langsam[0], W.langsam[1]); } }
    { /* #175 Boss-Regeln: wer bei der Ansage in der Zone stand und jetzt draußen ist, hat den Großangriff gemeistert – Schwächefenster; beim Taktiker trotzdem Streifschaden */
      const B = BOSSE[w.typ], raus = (S.drin || []).map((id) => this.nach(id)).filter((o): o is Wesen => Boolean(o && !o.tot && !auf.has(Math.floor(o.x) + "," + Math.floor(o.y))));
      if (raus.length && w.boss) { w.boss.schwachBis = this.zeit + SCHWAECHE.sek; this.ev.push({ a: "text", id: w.id, t: "verwundbar!" }); }
      if (B && B.art === "taktiker") { const v = MONSTER[w.typ].v2, art = (A.art === "magie" || A.art === "fern" ? A.art : "nah") as Art;
        for (const o of raus) { const voll = (lo + Math.floor(this.zf() * (hi - lo + 1))) * mal, p = o.kw && v ? trefferChance(gegnerWerte(v, art).treffer, o.kw.abwehr[art]) : 1; /* Rüstung mindert bis auf die Hälfte */
          this.abziehen(o, voll * STREIF_ANTEIL * (0.5 + 0.5 * p), w); o.ruhe = 0; } } }
    if (A.ruf) this.rufen(w, A.ruf); /* #178 Sammelruf: nicht unterbrochen – die Helfer kommen */
    if (A.ansturm && S.felder.length) { let best: [number, number] | null = null, bd = -1; for (const [fx, fy] of S.felder) { const d = Math.hypot(fx - w.x, fy - w.y); if (d > bd && !fels(Math.floor(fx), Math.floor(fy))) { bd = d; best = [fx, fy]; } }
      if (best) { w.x = best[0]; w.y = best[1]; w.pfad = []; } } /* #178 Ansturm: der Boss steht danach am Ende der Linie */
    if (A.landen && w.boss && w.boss.schwebBis !== undefined) { w.boss.schwebBis = undefined; if (S.felder.length) { const mx = S.felder.reduce((a, f) => a + f[0], 0) / S.felder.length, my = S.felder.reduce((a, f) => a + f[1], 0) / S.felder.length; if (!fels(Math.floor(mx), Math.floor(my))) { w.x = mx; w.y = my; } } /* stößt dort herab, wo der Schatten war */ w.boss.bodenBis = this.zeit + A.landen; this.ev.push({ a: "landen", id: w.id, text: "landet – jetzt!" }); } /* #160: nach dem Sturzflug am Boden */
    w.cdA = Math.max(w.cdA, KAMPF_TICK * 2); }
  /** Helfer rufen: n Gegner neben dem Boss, mit seinem Ziel; sie kehren nicht wieder */
  private rufen(w: Wesen, R: Ruf): void { if (!MONSTER[R.art]) return; const z = this.nach(w.zielId);
    for (let i = 0; i < R.n; i++) { const a = (i / Math.max(1, R.n)) * Math.PI * 2 + this.zf(), r = R.weite ?? 2, p0 = naechstFrei({ x: w.x + Math.cos(a) * r, y: w.y + Math.sin(a) * r }), p = this.felder ? mitte(p0) : p0;
      const m = this.neu(false, R.art, w.team, p, true, w.gruppe); if (this.eigeneWerte) m.lp = m.max = MONSTER[R.art].lp;
      Object.assign(m, { helfer: w.id, instanz: w.instanz, heim: { x: w.heim.x, y: w.heim.y }, wach: true, zielId: z && !z.tot ? z.id : 0, lagerAggro: w.lagerAggro, lagerLeine: w.lagerLeine, lagerWandern: 0, lagerStufe: w.lagerStufe }); if (w.schadenMal !== undefined) m.schadenMal = w.schadenMal; /* #156: in der Quest-Fassung sind auch die gerufenen Helfer schwächer */
      this.ev.push({ a: "auftauchen", id: m.id, x: m.x, y: m.y }); }
    if (R.text) this.ev.push({ a: "text", id: w.id, t: R.text }); }
  /** Der Boss ist abgeschüttelt und wieder heil: Phasen, Heilorte und Zeit von vorn, seine Helfer gehen */
  private bossZurueck(w: Wesen): void { w.boss = undefined; for (const o of this.wesen) if (o.helfer === w.id && !o.tot) { o.tot = true; o.weg = true; this.ev.push({ a: "tot", id: o.id }); } }

  /* ---------- Instanzen (shared/boss.ts): eine Kopie eines Raums je Spieler ---------- */
  /** Einen Helden in eine Kopie setzen (key) oder zurück in die gemeinsame Welt (undefined). def: der Raum – beim ersten Betreten entstehen seine Gegner.
   *  Der Server entscheidet, wer in welcher Kopie steht (Raum + Schalter); hier gilt nur: verschiedene Kopien sehen und treffen einander nicht. */
  instanzSetzen(id: number, key: string | undefined, def?: InstanzDef, fassung: BossFassung = "quest"): void { const h = this.nach(id); if (!h || !h.held) return; key = key || undefined;
    if (key && def && !this.inst.has(key)) { this.inst.set(key, { def, welle: 0, da: false, pause: 0, leer: 0, fertig: !(def.wellen && def.wellen.length) || fassung === "leer", fassung }); if (fassung !== "leer") for (const g of def.gegner || []) this.instanzGegner(key, g); } /* #116: leere Kopie vor der Quest */
    if (h.instanz === key) return; h.instanz = key; h.zielId = 0; h.kampfMit = 0; h.kampfBis = 0;
    for (const o of this.wesen) { if (o.zielId === h.id && !this.gleich(o, h)) { o.zielId = 0; o.pfad = []; } if (o.spottId === h.id) { o.spottId = 0; o.spottT = 0; } if (o.kampfMit === h.id) { o.kampfMit = 0; o.kampfBis = 0; } }
    this.geschosse = this.geschosse.filter((g) => g.zielId !== h.id && g.von !== h.id); }
  /** Die Kopie, in der ein Held steht (undefined: die gemeinsame Welt) */
  instanzVon(id: number): string | undefined { const h = this.nach(id); return h ? h.instanz : undefined; }
  /** Eine Kopie sofort abbauen (Instanz mit Eintritt: der Versuch ist vorbei); ihre Helden stehen wieder in der gemeinsamen Welt */
  instanzWeg(key: string): void { if (!this.inst.has(key)) return; this.inst.delete(key); for (const h of this.wesen) if (h.held && h.instanz === key) this.instanzSetzen(h.id, undefined);
    this.wesen = this.wesen.filter((w) => w.held || w.instanz !== key); }
  /** Gibt es diese Kopie (noch)? */
  instanzDa(key: string): boolean { return this.inst.has(key); }
  private instanzGegner(key: string, g: InstanzGegner, welle?: number): Wesen | null { if (!MONSTER[g.art]) return null;
    const p0 = { x: g.x - this.ursprung[0], y: g.y - this.ursprung[1] }, p = this.felder ? mitte(p0) : p0, m = this.neu(false, g.art, 1, p, true, 0);
    if (this.eigeneWerte) m.lp = m.max = MONSTER[g.art].lp; m.instanz = key; m.heim = { x: p.x, y: p.y }; if (welle !== undefined) m.welle = welle;
    { const I = this.inst.get(key); if (I) { const F = I.def.feld; m.lagerLeine = Math.max(14, Math.hypot(F[2] - F[0], F[3] - F[1]) + 2);
      if (I.fassung === "quest" && (MONSTER[g.art].boss || BOSSE[g.art])) { const Q = I.def.questStaerke || QUEST_STAERKE; m.lp = m.max = Math.max(1, Math.round(m.max * Q.leben)); m.schadenMal = Q.schaden; if (Q.abwehr !== undefined) m.abwehrMal = Q.abwehr; } } } /* #116: in der Quest allein und schwächer */ /* in der Kopie: die Leine reicht durch den ganzen Raum (Boss im Thronsaal) */
    this.ev.push({ a: "auftauchen", id: m.id, x: m.x, y: m.y }); return m; }
  /** Je Kopie: Wellen nachschicken (die nächste, wenn die vorige gefallen ist), leere Kopien nach INSTANZ_LEER Sekunden abbauen */
  private instanzSchritt(): void {
    for (const [key, I] of [...this.inst]) { const helden = this.wesen.filter((w) => w.held && w.instanz === key);
      if (!helden.length) { I.leer += this.dt; if (I.leer >= INSTANZ_LEER) { this.wesen = this.wesen.filter((w) => w.held || w.instanz !== key); this.inst.delete(key); } continue; }
      if (I.def.eintritt && helden.every((h) => h.tot)) { this.instanzWeg(key); continue; } /* Eintritt je Versuch: wer darin fällt, beginnt von vorn (mit neuem Siegel) */
      I.leer = 0; const W = I.def.wellen; if (!W || I.fertig) continue;
      if (I.da) { if (this.wesen.some((w) => !w.held && !w.tot && w.instanz === key && w.welle === I.welle)) continue;
        I.da = false; I.welle++; I.fertig = I.welle >= W.length; I.pause = I.def.pause ?? 3; this.ev.push({ a: "welle", instanz: key, nr: I.welle, fertig: I.fertig }); continue; }
      I.pause -= this.dt; if (I.pause > 0) continue; I.da = true; const ziel = helden.find((h) => !h.tot);
      for (const g of W[I.welle]) { const m = this.instanzGegner(key, g, I.welle); if (m && ziel) { m.wach = true; m.zielId = ziel.id; } } } }
  /** Der Zustand für einen Spieler: nur seine Instanz; in der Weltzone nur, was in SICHT_WEIT Feldern um seinen Helden liegt –
   *  Wesen (auch fremde Helden, #244), Geschosse und Ereignisse (nach der Stelle ihres Wesens bzw. ihrer x/y). Vorher bekam jeder alle Helden und alle Ereignisse der Welt (Bandbreite wuchs mit dem Quadrat der Spieler). */
  sichtFuer(z0: Zustand, id: number): Zustand { const ich = this.ichVon(id), h = this.nach(id), welt = Boolean(this.weltZeit && h);
    const z = h && h.kw && z0.ev.some(wuerfelText) ? { ...z0, ev: z0.ev.filter((e) => !wuerfelText(e)) } : z0; /* Nutzer 17.12.: Kampftexte des Würfelspiels nicht im RPG (Helden mit Kampfwerten) */
    const nahP = (x: number, y: number) => !h || (Math.abs(x - h.x) <= SICHT_WEIT && Math.abs(y - h.y) <= SICHT_WEIT);
    if (this.instTick !== this.tick) { this.instTick = this.tick; this.instDa = this.inst.size > 0 || this.wesen.some((w) => w.instanz); }
    let fremd: Set<number> | null = null, fremdG: Set<number> | null = null;
    if (this.instDa) { const k = this.instanzVon(id) || ""; fremd = new Set(this.wesen.filter((w) => (w.instanz || "") !== k).map((w) => w.id)); const f = fremd; fremdG = new Set(this.geschosse.filter((g) => f.has(g.von)).map((g) => g.id)); }
    if (!welt && !fremd) return { ...z, ich };
    const w = z.w.filter((e) => (!fremd || !fremd.has(e[0])) && (!welt || e[0] === id || nahP(e[4] as number, e[5] as number)));
    const g = z.g.filter((x) => (!fremdG || !fremdG.has(x[0])) && (!welt || nahP(x[1] as number, x[2] as number)));
    const ev = z.ev.filter((e) => { const o = e as { id?: number; x?: number; y?: number };
      if (typeof o.id === "number") { if (fremd && fremd.has(o.id)) return false; if (!welt || o.id === id) return true; const q = this.nach(o.id); return !q || nahP(q.x, q.y); }
      return !welt || typeof o.x !== "number" || typeof o.y !== "number" || nahP(o.x, o.y); });
    return { ...z, ich, w, g, ev }; }
  private instTick = -1; private instDa = false;

  /* ---------- Türen (shared/boss.ts): je Held gesperrte Felder ---------- */
  /** Die für diesen Helden geschlossenen Türen (Weltfelder x0, y0, x1, y1, Ecken eingeschlossen) mit ihrem Text – setzt der Server nach dem Queststand */
  sperrenSetzen(id: number, tueren: { feld: [number, number, number, number]; zu: string }[]): void { const h = this.nach(id); if (!h || !h.held) return; const [ox, oy] = this.ursprung;
    h.sperren = tueren.length ? tueren.map((t) => ({ f: [t.feld[0] - ox, t.feld[1] - oy, t.feld[2] - ox, t.feld[3] - oy], t: t.zu })) : undefined; }
  private sperreBei(w: Wesen, p: Punkt): { f: number[]; t: string } | undefined { const i = Math.floor(p.x), j = Math.floor(p.y); return (w.sperren || []).find(({ f }) => i >= f[0] && i <= f[2] && j >= f[1] && j <= f[3]); }
  private gesperrt(w: Wesen, p: Punkt): boolean { return Boolean(this.sperreBei(w, p)); }
  private sperrMelden(w: Wesen, p: Punkt): void { const S = this.sperreBei(w, p); if (!S || !S.t || this.zeit - (w.sperrZ ?? -99) < 3) return; w.sperrZ = this.zeit; this.ev.push({ a: "text", id: w.id, t: S.t }); }

  /** Offene Schleuse: Gegner kriechen in Wellen aus dem Wasser und sammeln sich am Hebel. Wer drei Sekunden ungestört am Hebel steht, schließt sie; ein Treffer fängt von vorn an. */
  private schleuse(sl: SchleuseStand & { offen: boolean; fort: number; warte: number; raus: number }): void {
    const nah = this.wesen.some((h) => h.held && !h.bot && !h.tot && h.ruhe > 0.05 && Math.hypot(h.x - sl.x, h.y - sl.y) < 1.4); /* jeder Spieler kann den Hebel halten */
    if (nah) { sl.fort = Math.min(1, sl.fort + this.dt / 3); if (sl.fort >= 1) { sl.offen = false; { const P = this.karte.PROBE; if (P && P.art === "schleuse" && this.probe === 0) this.probe = this.zeit <= (P.wert || 0) ? 1 : 2; } this.ev.push({ a: "schleuse", x: sl.x, y: sl.y }); if (this.besiegt >= this.monsterZahl) this.sieg(); return; } } else sl.fort = 0;
    sl.warte -= this.dt; if (sl.warte > 0 || sl.raus >= sl.gesamt) return; sl.warte = sl.takt;
    if (this.wesen.filter((w) => !w.held && !w.tot && w.gruppe >= 100).length >= sl.max) return;
    const p = sl.quellen[Math.floor(this.zf() * sl.quellen.length)], m = this.neu(false, sl.art, 1, { x: p.x, y: p.y }, true, 100 + this.lauf);
    m.wach = true; m.heim = { x: sl.x, y: sl.y }; /* sie ziehen zum Hebel und verteidigen ihn */ this.monsterZahl++; sl.raus++; this.ev.push({ a: "auftauchen", id: m.id, x: p.x, y: p.y });
  }
  /** Laich: Sobald ein Held in der Nähe ist, schlüpft alle takt Sekunden ein Junges – höchstens max zugleich, gesamt insgesamt. */
  private brueten(w: Wesen, B: { art: string; takt: number; max: number; gesamt: number }): void {
    let b = this.brut.get(w.id); if (!b) { b = { t: B.takt * 0.4, n: 0, junge: [] }; this.brut.set(w.id, b); }
    if (b.n >= B.gesamt || !this.wesen.some((h) => h.held && !h.tot && abstand(h, w) < 9)) return;
    b.t -= this.dt; if (b.t > 0) return; b.t = B.takt; b.junge = b.junge.filter((id) => { const j = this.nach(id); return j && !j.tot; }); if (b.junge.length >= B.max) return;
    const a = this.zf() * Math.PI * 2, p = naechstFrei({ x: w.x + Math.cos(a) * 1.1, y: w.y + Math.sin(a) * 1.1 }), j = this.neu(false, B.art, 1, p, true, 200 + this.lauf);
    j.wach = true; j.heim = { x: w.x, y: w.y }; b.n++; b.junge.push(j.id); this.monsterZahl++; this.ev.push({ a: "auftauchen", id: j.id, x: p.x, y: p.y });
  }
  /** Sieg: die Herausforderung ist geschafft, wenn sie bis hierher nicht verfehlt wurde */
  private sieg(): void { this.phase = "sieg"; if (this.karte.PROBE && this.probe === 0) this.probe = 1; }
  /** Die Angaben zum eigenen Helden (für jeden Spieler einer Koop-Gruppe seine eigenen) */
  ichVon(id: number): Zustand["ich"] { const r = (v: number) => Math.round(v * 100) / 100, h = this.nach(id) || this.ich;
    return { id: h.id, cdQ: r(h.cdQ), cdE: r(h.cdE), cdR: r(h.cdR), zielId: h.zielId, wieder: r(Math.max(0, h.wieder)), modus: h.modus, stufe: h.stufe || this.stufen[h.typ] || 1, ep: h.ep ?? (this.epStand[h.typ] || 0), ...(h.kw ? { xp: h.kw.skills, stil: h.kw.stil } : {}), ...(h.ausdauer ? { ausdauer: [Math.round(h.ausdauer.wert * 10) / 10, h.ausdauer.an ? 1 : 0] as [number, number] } : {}), ...(this.spezialAn && h.kw && h.spezE !== undefined ? { spez: [Math.floor(h.spezE), h.spezMark ? 1 : 0, this.spezialBereit(h, true) ? 1 : 0] as [number, number, number] } : {}) }; }
  /** Stufe eines Helden aus seiner Erfahrung setzen (Koop: jeder bringt seine eigene mit) – Leben passt sich an */
  setzeErfahrung(typ: string, ep: number): void { this.bereit(); this.epStand[typ] = ep; this.stufen[typ] = stufeAusEp(ep); HELDENSTUFE[typ] = this.stufen[typ];
    for (const w of this.wesen) if (w.held && w.typ === typ) { const q = w.lp / w.max; w.max = Math.round(HELDEN[typ].lp * (1 + STUFENBONUS(this.stufen[typ]).lp)); w.lp = Math.max(1, Math.round(w.max * q)); } }
  /** Koop: Ein Mitspieler übernimmt einen Helden. Erst einen Begleiter desselben Helden, sonst einen neuen (bis drei), sonst irgendeinen Begleiter. Zurück: Kennung oder 0. */
  uebernehmen(typ: string): number { this.bereit(); const helden = this.wesen.filter((w) => w.held && w.team === 0);
    let w = helden.find((o) => o.bot && o.typ === typ);
    if (!w && HELDEN[typ] && helden.length < 3 && !helden.some((o) => o.typ === typ)) { const p = START[helden.length] || START[0]; w = this.neu(true, typ, 0, p, false); this.begleiter.push(typ); }
    if (!w) w = helden.find((o) => o.bot); if (!w) return 0; w.bot = false; w.pfad = []; w.zielId = 0; w.rx = 0; w.ry = 0; return w.id; }
  /** Koop: Ein Mitspieler geht – sein Held läuft als Begleiter weiter */
  freigeben(id: number): void { const w = this.nach(id); if (!w || !w.held || w === this.ich) return; w.bot = true; w.fuehrer = this.ich.id; w.rx = 0; w.ry = 0; }
  /** Der Zustand für den Client (kompakt). Die Ereignisse seit dem letzten Abruf sind enthalten und werden danach geleert. */
  zustand(): Zustand { this.bereit();
    const r = (v: number) => Math.round(v * 100) / 100, h = this.ich, ev = this.ev; this.ev = [];
    const bits = (w: Wesen) => (w.bollwerk > 0 ? BIT.bollwerk : 0) | (w.betaeubt > 0 ? BIT.betaeubt : 0) | (w.langsamT > 0 ? BIT.langsam : 0) | (w.dauer.length ? BIT.dauer : 0) | (w.malT > 0 ? BIT.mal : 0) | (w.held && HELDEN[w.typ].modi[w.modus].schild ? BIT.schild : 0) | (w.aushol > 0 ? BIT.aushol : 0) | (w.schutz > 0 ? BIT.schutz : 0);
    return { tick: this.tick, phase: this.phase, zeit: Math.round(this.zeit * 10) / 10, splitter: this.splitter, besiegt: this.besiegt, monster: this.monsterZahl, b: this.beute.map((q) => [q.id, q.x, q.y, q.n]),
      w: ((G) => this.wesen.filter((w) => w.held || ((!w.tot || w.liegT! > 0) && !w.vergraben && (!G || (G === true ? this.heldIn(w.x, w.y, SICHT_WEIT, false) : G.some((o) => Math.abs(w.x - o.x) <= SICHT_WEIT && Math.abs(w.y - o.y) <= SICHT_WEIT))))))(this.wesen.length > GROSS ? (this.weltZeit ? true as const : [h]) : null).map( /* große Welt: nur Wesen in Sicht irgendeines Helden (ohne Server: des eigenen) */ /* ohne Server (Browser rechnet selbst) in der großen Welt: nur die Nähe */(w) => [w.id, w.held ? 1 : 0, w.typ, w.team, r(w.x), r(w.y), r(w.blick), Math.round(w.lp), w.max, bits(w), w.tot ? 1 : 0, Math.round(w.schutz), w.modus]),
      g: this.geschosse.map((g) => [g.id, r(g.x), r(g.y), g.art]), ev, ich: this.ichVon(h.id),
      pr: this.karte.PROBE ? this.probe : undefined,
      sl: this.sl ? [r(this.sl.x), r(this.sl.y), this.sl.offen ? 1 : 0, r(this.sl.fort)] : undefined,
      st: Object.fromEntries(this.wesen.filter((w) => w.held && w.team === 0).map((w) => [w.typ, [this.stufen[w.typ] || 1, this.epStand[w.typ] || 0]])) };
  }
}
export { HELDENREIHE };
