/*
 * Mythara Echtzeit – die Wertetabelle (Kampfsystem 0.1). Server und Client lesen dieselben Zahlen.
 * Längen in Feldern, Zeiten in Sekunden. Wer am Balancing dreht, ändert nur diese Datei.
 *
 * Treffer nach dem Prinzip von klassischen Online-Rollenspielen, zwei getrennte Würfe:
 *  1. Trefferwurf: Der Angreifer würfelt 0 bis Angriffswert (für Nahkampf, Fernkampf oder Magie), der Verteidiger 0 bis Verteidigungswert für genau diese Art. Der höhere Angriffswurf trifft.
 *  2. Schadenswurf: Bei einem Treffer wird zwischen Mindest- und Höchstschaden der Waffe gewürfelt.
 * Verteidigung senkt also die Trefferchance, nicht den Schaden. Torvalds Schild erhöht seinen Verteidigungswurf; Schutzpunkte fangen Schaden ab.
 */
import { gegnerStufe, type GegnerV3 } from "./kampfwerte";
import { etappeIrgendwo } from "./etappen";
import { anpassungAnwenden, type AnpassungsMeldung } from "./anpassung";
import ANP_GEGNER from "./anpassung/gegner.json";
import ANP_BEUTE from "./anpassung/beute.json";
/** Etappe 1 (Nutzer 02.12.: Schmuck nur als Drop): Amulett der Wacht von den Deserteuren der Wacht, etwa 1 : 200 – erst mit dem Etappe-1-Schalter */
/** Etappe 1 (Nutzer 02.12., über die Leitstelle): Trollzahn-Amulett (T70) vom Bergtroll, etwa 1 : 300 – erst mit dem Etappe-1-Schalter */
/* Etappen je Welt (shared/etappen.ts): in den Tabellen, sobald Etappe 1 irgendwo an ist; „nur: etappe1“ – fallen nur für Spieler, in deren Welt sie an ist (server: BEDINGUNGEN) */
const TROLLZAHN_AMULETT = etappeIrgendwo(1) ? [{ nur: "etappe1", wurf: [{ g: "trollzahn_amulett", chance: 100 / 300 }] }] : [];
const ABWEHRSCHUHE = etappeIrgendwo(2) ? [{ nur: "etappe2", wurf: [{ g: "fuesse_abwehr", chance: 100 / 200 }] }] : []; /* Etappe 2 (KANON 03.12.): Abwehrschuhe vom Wiedergänger und (Nordwunsch 08.12.) vom Bergtroll, je 1 : 200 */
const WACHT_AMULETT = etappeIrgendwo(1) ? [{ nur: "etappe1", wurf: [{ g: "amulett_der_wacht", chance: 100 / 200 }] }] : [];
export let TICK = 20;              // Rechenschritte je Sekunde (Server-Simulation)
export let DT = 1 / TICK;
/** Spieltakt (Wunsch des Nutzers 07.12.): Rechenschritte je Sekunde im Spieltakt – ein Schritt je Spiel-Tick (0,5 s) */
export const SPIEL_TICK = 2;
/** Den Takt der Simulation setzen (Server beim Start: SPIELTAKT=an → 2; sonst 20). Gilt für alle Importe (live gebunden). */
export function taktSetzen(n: number): void { TICK = n; DT = 1 / n; }
export const ZUSTAND_JE = 1;       // jeder Schritt geht an den Client: 20 Zustände je Sekunde
export const PROTOKOLL = 2;

export type Schadensart = "nah" | "fern" | "magie";            // physischer Nahkampf, physischer Fernkampf, Magie
export type Werte = Record<Schadensart, number>;                  // je Angriffsart ein Wert
export interface Modus { name: string; art: Schadensart | "heil"; schaden: [number, number]; /* Mindest- und Höchstschaden (oder Heilung) */ takt: number; reich: number; flug?: number; wucht?: boolean; untot?: number; schild?: boolean; text: string }
export interface Faehigkeit { name: string; zeit: number; text: string }
export interface HeldDef { name: string; titel: string; klasse: string; rolle: string; bild: string; figur?: string; lauf?: string; hieb?: string; schild?: string; /* schild: Laufbilder für die zweite Waffe */ hieb2?: string; hiebMass?: [number, number, number]; hieb2Mass?: [number, number, number]; /* hieb: Angriffsbilder der ersten Waffe, hieb2: der zweiten; Maße wie laufMass */ ruhe?: string; ruheMass?: [number, number, number]; hoehe?: number; /* ruhe: Bildblatt fürs Stehen (bewegt); hoehe: Körperhöhe am Bildschirm, sonst 84 */ schildStand?: string; schildFuss?: [number, number, number]; laufMass?: [number, number, number]; /* schildStand: Standbild der zweiten Waffe, schildFuss: Füße von links, von oben, Maßstab; laufMass: bei den Laufbildern Füße von links, von oben und Anteil des Felds, der der Körperhöhe entspricht */ fuss?: [number, number]; gross?: number; /* fuss: wo im Standbild die Füße stehen (Anteil von links, von oben); gross: Maßstab, wenn das Bild über den Kopf hinausragt */
  lp: number; tempo: number; angriff: Werte; abwehr: Werte; modi: [Modus, Modus]; q: Faehigkeit; e: Faehigkeit; r: Faehigkeit; passiv: string }

export const K = {
  /* Trefferwurf */
  TREFFERWURF: true,                       // false: jeder Angriff trifft
  /* Fähigkeiten: Der Wert in der Tabelle ist der Höchstschaden. Räumlich treffende Fähigkeiten (Flächen, Sprünge) brauchen keinen Trefferwurf. */
  FAEHIG_MIN: 0.7,                         // Mindestschaden einer Fähigkeit als Anteil am Höchstschaden
  /* Fernkampf: Wer schießt oder zaubert, steht dafür kurz still. Nahkämpfer schlagen auch im Laufen zu. */
  AUSHOLEN_FERN: 0.3,
  /* Erholung: Wer eine Weile keinen Schaden nimmt, heilt von selbst */
  ERHOLUNG: { nach: 5, jeSek: 0.015 },     // nach 5 s ohne Schaden: 1,5 % des Höchstlebens je Sekunde
  /* Torvalds Schild (zweiter Waffenmodus): von vorn wird er um diesen Anteil seltener getroffen (sein Verteidigungswurf steigt entsprechend).
     Gegen Flächen ohne Trefferwurf mindert der Schild stattdessen den Schaden um „flaeche“. */
  BLOCK: { nah: 0.6, fern: 0.4, magie: 0.2, flaeche: 0.05, winkel: 70, tempo: 0.85 }, // winkel: so viele Grad links und rechts der Blickrichtung
  BOLLWERK: { dauer: 3, plus: 0.25, hinter: 0.35 },  // zusätzliche Minderung für Torvald; Verbündete direkt hinter ihm bekommen „hinter“
  MINDERUNG_MAX: 0.8,                      // mehr als 80 % bringen Schild und Bollwerk zusammen nie
  WUCHT: 0.5,                              // Wuchtangriffe gegen Gegner mit dieser Schwäche: +50 %
  WECHSEL: 0.4,                            // so lange dauert der Waffenwechsel (Sperre)
  R_HELD: 0.36, SICHT: 7,
  AGGRO: 5.5, LEINE: 10,                   // Monster: ab wann sie angreifen, wie weit sie ihrem Lager folgen
  WIEDER_HELD: 5,
  HEIL_EP: 0.3,                            // gemeinsame Welt: Heiler bekommen so viele EP je geheiltem Lebenspunkt
  AGGRO_DAUER: 900, AGGRO_RUECKSETZEN: 20, // offene Welt: nach 15 min greifen Gegner einen Helden nicht mehr von selbst an – bis er 20 Felder weggeht oder die Region verlässt und wieder betritt (unsichtbar)
  WELT_WIEDERKEHR: 40,                     // gemeinsame Welt: Sekunden, bis ein besiegter Gegner wieder an seinem Lager steht (Lagerplan 09.12.: weniger Gegner je Lager, darum ein Drittel schneller als die früheren 60 s; Bosse und Gegner mit eigener wiederkehr unverändert)
  HEIM_HEILUNG: 0.15, HEIM_HEILUNG_BOSS: 0.02, // Monster, die niemanden mehr verfolgen, heilen an ihrem Platz so viel ihres Lebens je Sekunde
  SPLITTER: [1, 20] as [number, number],
  EINGABEN_JE_SEK: 30,
  /* Einzelne Fähigkeiten */
  FESTNAGELN: { langsam: 0.15, dauer: 1.5, sperre: 3 },
  STOSS: { weite: 2.5, schaden: 30, zurueck: 1.6 },
  SCHILD_GRAUWACHT: { radius: 6, schutz: 80, schutzDauer: 6, spott: 4 },
  FROST: { reich: 8, radius: 2, schaden: 24, langsam: 0.3, dauer: 2 },
  DONNER: { reich: 7, radius: 2, schaden: 42, zurueck: 1.5 },
  GLUT: { reich: 8, radius: 3, schaden: 85, brand: 8, dauer: 3, flug: 9 },
  WORT: { reich: 7, heilung: 55 },
  SCHUTZKREIS: { radius: 3, schutz: 35, magie: 15, dauer: 4 },   // magie: Punkte auf die Magieverteidigung
  GOETTLICH: { radius: 6, anteil: 0.3, heilig: 50 },
  BEISTAND: { radius: 3, magie: 5 },
  STICH: { weite: 3.5, schaden: 38, hinten: 0.25 },
  GIFT: { hiebe: 3, jeSek: 6, dauer: 3 },
  HINRICHTUNG: { reich: 2.2, schaden: 110, unter: 0.25, plus: 0.75 },
  NACHBLUTEN: { jeSek: 3, dauer: 3 },
  MAL: { reich: 10, dauer: 7, plus: 0.12 },
  BOLZEN: { schaden: 28, langsam: 0.4, dauer: 2.5 },
  ERLEGEN: { schaden: 100, mal: 0.25, unter: 0.35, plus: 0.4 },
  DURCHBRECHEN: { abwehr: 10, dauer: 3, sperre: 5 },              // senkt Nah- und Fernkampfverteidigung des Ziels
};

export const HELDEN: Record<string, HeldDef> = {
  schildwaechter: { name: "Torvald", titel: "Der Schildwächter", klasse: "Krieger", rolle: "Verteidiger an der Front", bild: "img/figuren/schildwaechter.jpg", figur: "img/echtzeit/torvald.webp", gross: 1.065, lauf: "img/echtzeit/torvald-lauf.webp", laufMass: [0.5, 0.946, 0.855], hieb: "img/echtzeit/torvald-hieb.webp", hiebMass: [0.5, 0.955, 0.855], schild: "img/echtzeit/torvald-schild.webp", schildStand: "img/echtzeit/torvald-schild-stand.webp", schildFuss: [0.46, 0.95, 1.15],
    lp: 320, tempo: 3.3, angriff: { nah: 100, fern: 55, magie: 25 }, abwehr: { nah: 90, fern: 80, magie: 45 },
    modi: [{ name: "Langschwert", art: "nah", schaden: [18, 30], takt: 0.9, reich: 1.6, text: "Nahkampf. Treffer verlangsamen den Gegner kurz (Festnageln)." },
      { name: "Schild", art: "nah", schaden: [0, 0], takt: 1, reich: 0, schild: true, text: "Kein Angriff. Torvald hält den Schild dem Gegner entgegen: Von vorn treffen ihn Nahkampfangriffe 60 % seltener, Fernkampf 40 %, Magie 20 %. Er läuft 15 % langsamer. Fähigkeiten gehen weiter." }],
    q: { name: "Schildstoß", zeit: 8, text: "Stürmt bis zu 2,5 Felder vor, 30 Schaden, stößt den Gegner zurück." },
    e: { name: "Bollwerk", zeit: 14, text: "3 Sekunden deutlich stärkerer Block. Verbündete direkt hinter Torvald sind mitgeschützt." },
    r: { name: "Schild von Grauwacht", zeit: 80, text: "Gegner im Umkreis von 6 Feldern greifen Torvald an. Verbündete in der Nähe bekommen 80 Schutzpunkte." },
    passiv: "Festnageln: Schwerttreffer verlangsamen um 15 % für 1,5 Sekunden (je Gegner höchstens alle 3 Sekunden)." },
  elementarist: { name: "Vaelin", titel: "Der Elementarist", klasse: "Magier", rolle: "Flächenschaden aus der Ferne", bild: "img/figuren/elementarist.jpg", figur: "img/echtzeit/vaelin.webp", fuss: [0.55, 0.96], gross: 1.075, lauf: "img/echtzeit/vaelin-lauf.webp", laufMass: [0.516, 0.91, 0.81], hieb: "img/echtzeit/vaelin-zauber.webp", hiebMass: [0.47, 0.982, 0.80], hieb2: "img/echtzeit/vaelin-schlag.webp", hieb2Mass: [0.45, 0.926, 0.824],
    lp: 210, tempo: 3.4, angriff: { nah: 25, fern: 25, magie: 115 }, abwehr: { nah: 25, fern: 35, magie: 70 },
    modi: [{ name: "Elementarstab", art: "magie", schaden: [16, 30], takt: 1.2, reich: 8, flug: 13, text: "Magisches Geschoss aus der Ferne." },
      { name: "Stabschlag", art: "nah", schaden: [5, 13], takt: 0.9, reich: 1.5, text: "Schwacher Nahkampfschlag zur Selbstverteidigung, stößt leicht zurück." }],
    q: { name: "Frosthauch", zeit: 9, text: "Eiswolke (Radius 2): 24 Magieschaden, verlangsamt um 30 % für 2 Sekunden." },
    e: { name: "Donnerwelle", zeit: 14, text: "Blitz (Radius 2): 42 Magieschaden, stößt Gegner zurück." },
    r: { name: "Glutsphäre", zeit: 75, text: "Feuerexplosion (Radius 3): 85 Magieschaden, danach 8 Schaden je Sekunde für 3 Sekunden." },
    passiv: "Zauberformung: Vaelins Flächenzauber treffen keine Verbündeten." },
  lichtbringer: { name: "Elara", titel: "Die Lichtbringerin", klasse: "Kleriker", rolle: "Heilerin, stark gegen Untote", bild: "img/figuren/lichtbringer.jpg", figur: "img/echtzeit/elara.webp", fuss: [0.42, 0.965], gross: 1.07, lauf: "img/echtzeit/elara-lauf.webp", laufMass: [0.44, 0.957, 0.875], hieb: "img/echtzeit/elara-heil.webp", hiebMass: [0.42, 0.955, 0.867], hieb2: "img/echtzeit/elara-hieb.webp", hieb2Mass: [0.42, 0.94, 0.77],
    lp: 270, tempo: 3.5, angriff: { nah: 65, fern: 25, magie: 100 }, abwehr: { nah: 65, fern: 55, magie: 65 },
    modi: [{ name: "Heilstab", art: "heil", schaden: [10, 18], takt: 2.2, reich: 6, text: "Heilt einen Verbündeten (oder Elara selbst) um 10 bis 18. Ohne gewähltes Ziel: wer am schwersten verletzt ist. Heilung braucht keinen Trefferwurf." },
      { name: "Streitkolben", art: "nah", schaden: [15, 27], takt: 1.0, reich: 1.5, untot: 0.15, text: "Nahkampf, 15 % mehr Schaden gegen Untote." }],
    q: { name: "Heilendes Wort", zeit: 8, text: "Heilt einen Verbündeten in bis zu 7 Feldern um 55." },
    e: { name: "Schutzkreis", zeit: 16, text: "Kreis (Radius 3) um Elara: Verbündete bekommen 35 Schutzpunkte und 15 Magieverteidigung für 4 Sekunden." },
    r: { name: "Göttliches Licht", zeit: 90, text: "Heilt Verbündete im Umkreis von 6 Feldern um 30 % ihres Höchstlebens. Untote dort erleiden 50 heiligen Schaden." },
    passiv: "Beistand: Verbündete im Umkreis von 3 Feldern haben 5 Magieverteidigung mehr." },
  assassine: { name: "Vex", titel: "Der Assassine", klasse: "Schurke", rolle: "Schneller Einzelschaden", bild: "img/figuren/assassine.jpg", figur: "img/echtzeit/vex.webp", fuss: [0.5, 0.95], gross: 1.07, lauf: "img/echtzeit/vex-lauf.webp", laufMass: [0.47, 0.93, 0.885], hieb: "img/echtzeit/vex-dolch.webp", hiebMass: [0.45, 0.975, 0.895], hieb2: "img/echtzeit/vex-schuss.webp", hieb2Mass: [0.46, 0.985, 0.925],
    lp: 220, tempo: 4.4, angriff: { nah: 110, fern: 90, magie: 15 }, abwehr: { nah: 45, fern: 70, magie: 30 },
    modi: [{ name: "Dolch", art: "nah", schaden: [7, 18], takt: 0.55, reich: 1.5, text: "Sehr schneller Nahkampf. Jeder Treffer lässt den Gegner nachbluten." },
      { name: "Armbrust", art: "fern", schaden: [19, 32], takt: 1.2, reich: 7.5, flug: 16, text: "Fernkampf aus sicherem Abstand." }],
    q: { name: "Schattenstich", zeit: 7, text: "Springt bis zu 3,5 Felder auf ein Ziel: 38 Schaden, von hinten 25 % mehr." },
    e: { name: "Giftklinge", zeit: 14, text: "Die nächsten 3 Dolchtreffer vergiften: 6 Schaden je Sekunde für 3 Sekunden." },
    r: { name: "Hinrichtung", zeit: 75, text: "110 Schaden an einem Ziel in Nahkampfreichweite; unter 25 % Leben 75 % mehr (nicht bei Bossen)." },
    passiv: "Nachbluten: Dolchtreffer verursachen 3 Schaden je Sekunde für 3 Sekunden (wird erneuert, nicht gestapelt)." },
  kopfgeldjaeger: { name: "Orin", titel: "Der Kopfgeldjäger", klasse: "Waldläufer", rolle: "Gezielter Fernkampf", bild: "img/figuren/kopfgeldjaeger.jpg", figur: "img/echtzeit/orin.webp", fuss: [0.46, 0.95], gross: 1.07, lauf: "img/echtzeit/orin-lauf.webp", laufMass: [0.46, 0.941, 0.854], hieb: "img/echtzeit/orin-schuss.webp", hiebMass: [0.48, 0.98, 0.925], hieb2: "img/echtzeit/orin-messer.webp", hieb2Mass: [0.47, 0.959, 0.9],
    lp: 245, tempo: 3.9, angriff: { nah: 45, fern: 115, magie: 20 }, abwehr: { nah: 55, fern: 75, magie: 40 },
    modi: [{ name: "Schwere Armbrust", art: "fern", schaden: [25, 45], takt: 1.45, reich: 9, flug: 18, text: "Hoher Einzelschaden. Treffer senken die Verteidigung des Ziels (Durchbrechen)." },
      { name: "Jagdmesser", art: "nah", schaden: [8, 16], takt: 0.85, reich: 1.5, text: "Schneller Nahkampf zur Selbstverteidigung." }],
    q: { name: "Jägermal", zeit: 10, text: "Markiert einen Gegner für 7 Sekunden: Orins Angriffe machen dort 12 % mehr Schaden." },
    e: { name: "Lähmender Bolzen", zeit: 14, text: "28 Schaden, verlangsamt das Ziel um 40 % für 2,5 Sekunden." },
    r: { name: "Erlegen", zeit: 80, text: "Schuss mit 100 Schaden; gegen ein markiertes Ziel 25 % mehr, unter 35 % Leben weitere 40 % mehr." },
    passiv: "Durchbrechen: Treffer der schweren Armbrust senken Nah- und Fernkampfverteidigung um 10 für 3 Sekunden (je Gegner höchstens alle 5 Sekunden)." },
};
export const HELDENREIHE = ["schildwaechter", "elementarist", "lichtbringer", "assassine", "kopfgeldjaeger"];

export interface MonsterDef { name: string; /** 17.12.: Bewegungsname des Grundangriffs (Clip im Modell), nur wenn er nicht „angriff“ heißt – geht im Ereignis „hieb“ an die App */ bewegung?: string; /** angezeigte Stufe – mit Werten (v2) aus ihnen errechnet (stufeVon, KANON 0eeea8e8b), sonst von Hand */ stufe?: number; /** die von Hand gesetzte Stufe des Konzepts (Gebietsplanung) */ planStufe?: number; bild: string; figur?: string; fuss?: [number, number]; gross?: number; lauf?: string; laufMass?: [number, number, number]; hieb?: string; hiebMass?: [number, number, number]; ruhe?: string; ruheMass?: [number, number, number]; hoehe?: number; links?: boolean; /* links: die Vorlagen blicken nach links */ lp: number; tempo: number; angriffswert: Werte; abwehr: Werte; r: number; untot?: boolean; anfaellig?: "wucht"; /** #160 (Hüter der Hochlande): Schaden je Angriffsart mal (stark: 0,5, schwach: 1,5) */ widerstand?: Partial<Record<Schadensart, number>>; boss?: boolean;
  angriff: { name: string; art: Schadensart; schaden: [number, number]; takt: number; reich: number; aushol: number };
  /* Spezialangriff auf eine Fläche: Der Gegner hält inne und lädt (laden Sekunden), die Fläche ist am Boden zu sehen; dann trifft er jeden, der noch darin steht. alle: Pause bis zum nächsten Mal. */
  /* fest: bewegt sich nicht und greift nicht an (z. B. Laich). unsichtbar: kein eigenes Bild – es ist schon auf die Karte gemalt. brut: bringt alle takt Sekunden ein Junges hervor, höchstens max zugleich und gesamt insgesamt. */
  /* aufstehen: fällt der Gegner, steht er einmal wieder auf – mit diesem Anteil seines Lebens (Moorleichen) */
  aufstehen?: number;
  /** Heiler (Phase 7, Grünlicht): heilt im Kampf alle alle Sekunden den schwächsten Verbündeten (nur dieser Art, wenn nur) im Umkreis radius um anteil seines Lebens */
  heiler?: { alle: number; anteil: number; radius: number; nur?: string };
  /** Glocke (#102): friedlich gegen Helden, für die dieser Schalter an ist (der Server setzt „glocke_laeutet“ eine Minute nach jeder vollen Stunde) – greift sie nicht an und lässt von ihnen ab */
  friedlichBei?: string;
  /** Gift (#102): nach einem Treffer mit dieser Chance Schaden über Zeit (jeSek Leben je Sekunde, dauer Sekunden) */
  gift?: { chance: number; jeSek: number; dauer: number };
  /** Flackern (#102): im Kampf alle alle Sekunden für dauer Sekunden unangreifbar */
  flackern?: { alle: number; dauer: number };
  /** Sand-Auftauchen (#102): liegt eingegraben (unsichtbar, unangreifbar); kommt ein Held auf weit Felder heran, leuchtet sein Feld vorlauf Kampf-Ticks (Standard 2), dann taucht er auf und trifft, wer noch dort steht */
  eingegraben?: { weit: number; schaden: [number, number]; vorlauf?: number; name?: string };
  /** Verkleidung (#49): wer einen dieser Gegenstände angelegt hat, wird nicht von selbst angegriffen (Rabenkapuze → Novizen friedlich) – wer angreift, bekommt Gegenwehr */
  friedlichMit?: string[];
  /** Stilwechsel (#49): im Kampf reihum diese Stile, je sek Sekunden (Federmutter: Schwerter, dann Federn) – angriff und v2 ersetzen die Grundwerte, v2 Feld für Feld */
  stile?: { sek: number; name?: string; angriff?: { name: string; art: Schadensart; schaden: [number, number]; takt: number; reich: number; aushol: number }; v2?: Partial<GegnerV3>; text?: string }[];
  /** flieht einmal je Leben unter diesem Anteil seines Lebens zum nächsten Lagerkumpan und kämpft dort weiter (Banditen-Späher: 0,25) – shared/sim.ts fliehen */
  fliehen?: number;
  /** Offene Welt: greift von selbst an (Standard ja) und ab welcher Entfernung in Feldern (Standard: aggro des Gebiets, sonst 5). Nach AGGRO_DAUER greift er einen Helden nicht mehr von selbst an. */
  /** gemeinsame Welt: Sekunden, bis er nach dem Besiegen wieder dasteht (sonst WELT_WIEDERKEHR) */ wiederkehr?: number; /** Gegnerfamilie (Waffen mit „gegen“ treffen sie härter): wald = Waldgolem, Mooshocker */ familie?: string;
  aggressiv?: boolean; aggroReich?: number;
  /** sonst friedlich, aber gegen Helden, für die dieser Schalter an ist (QuestDef.schalter, setzt der Server), im Umkreis von weit Feldern aggressiv – z. B. Mooshocker nach ihrer Quest (#81) */ aggressivNach?: { schalter: string; weit: number }; /** greift nur Helden unter diesem Heldenlevel von selbst an (stärkere lässt er in Ruhe, bis sie angreifen) */ aggroBisLevel?: number;
  /** Drop-Tabelle (offene Welt) als Rolls: jeder Roll wählt höchstens einen Eintrag (Chancen in Prozent, zusammen ≤ 100; der Rest ist „nichts“).
   *  anzahl [min, max] (Standard 1). nur: der Roll zählt nur, wenn der Bezwinger diese Bedingung erfüllt (z. B. „einsteigerquest“ begonnen) – sonst fällt nichts. */
  drops?: { nur?: string; /** #160: nur in der starken Fassung eines Bosses (nicht in der Quest-Kopie) */ stark?: boolean; /** Immer-Wurf (primär): jeder Eintrag wird für sich gewürfelt, mehrere Treffer möglich (Beute-Regel, Nutzer 07.12.2026) */ alle?: boolean; wurf: { g: string; chance: number; anzahl?: [number, number]; /** nur in der starken Fassung (wie stark am Wurf) */ stark?: boolean; /** nur dieser Treffer gilt nur in Welten mit der Bedingung (z. B. etappe1) */ nur?: string }[] }[];
  /** Beute in höchstens drei Würfen (dreiWuerfe, Regel des Nutzers 07.12.2026) – gilt nur in Welten mit Sim.beuteDrei, sonst drops */ dropsDrei?: NonNullable<MonsterDef["drops"]>;
  /** Kampfregeln v3 (Wurf-Rechnung): die Skill-Level der Kampfart (Nahkampf: Geschick und Stärke; Fernkampf; Magie), Defense- und Magie-Level und Verteidigungsboni gegen alle drei Angriffsarten.
   *  Würfe und Max Hit rechnet kampfwerte.ts gegnerWerte() für Monster (Level + 9). Angriffstakt in Ticks (1 Tick = 0,5 s). */
  v2?: GegnerV3;
  /** Untersuchen (Bestiarium): kurzer Text über das Wesen */
  info?: string;
  /** Jagdaufträge (Etappe 1, shared/jagd.ts): Menge je Auftrag (min … max), aus: nie als Auftrag; Lohn je Abschuss (fehlt: aus der Stufe) – trägt Integration ein */ jagd?: { min: number; max: number; aus?: boolean; splitter?: number; marken?: number };
  fest?: boolean; unsichtbar?: boolean; /** Zielscheibe: unverwundbar, greift nicht an, keine Beute; Treffer melden sich als Ereignis „treffer“ (Phase 2) */ zielscheibe?: boolean;
  /** #190 Übungspuppe (Ankerholm): eine Zielscheibe, die nur diese Kampfart trifft – andere Angriffe gehen ins Leere („spürt nur …“) */ nurArt?: "nah" | "fern" | "magie"; brut?: { art: string; takt: number; max: number; gesamt: number };
  spezial?: { name: string; laden: number; alle: number; radius: number; reich: number; schaden: [number, number]; art: Schadensart; bild?: string; mass?: [number, number, number] } }
/* Stärke der Gegner: hängt an der Stufe der Aufgabe und an der Zahl der Helden. Die Grundwerte in MONSTER gelten für Stufe 1 … und werden hiermit malgenommen.
   Stufe 1 ist Einsteigerniveau (0,6-fach), je Stufe 0,15 mehr. Leben wächst je weiterem Helden um die Hälfte, der Schaden um ein Zehntel. Im Riss gilt 1. */
export const STAERKE: { lp: number; schaden: number; beute: [number, number] | null; bossMal: number; ep: number } = { lp: 1, schaden: 1, beute: null, bossMal: 6, ep: 0 };
/* ep: Erfahrung je besiegtem Gegner = seine Lebenspunkte, wie er gegen EINEN Helden wäre (Stufenfaktor), geteilt durch 10. Größere Gruppen bekommen also nicht mehr – aber jeder Held im Team bekommt sie ganz. Im Riss gibt es keine (0). */
/* Stufen der Helden: 1 bis 10. EP_BIS[s] = gesamte Erfahrung, ab der Stufe s erreicht ist. Weidenhain einmal gespielt gibt rund 190 EP. */
export const STUFE_MAX = 10;
export const EP_BIS = [0, 0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const stufeAusEp = (ep: number): number => { let s = 1; while (s < STUFE_MAX && ep >= EP_BIS[s + 1]) s++; return s; };
/** Was eine Stufe gegenüber Stufe 1 bringt */
export const STUFENBONUS = (s: number) => ({ lp: 0.05 * (s - 1), angriff: 3 * (s - 1), abwehr: 3 * (s - 1), schaden: 0.03 * (s - 1), abklingen: s >= 10 ? 0.2 : s >= 5 ? 0.1 : 0 });
/** Stufen der Helden in der laufenden Simulation (vom Spielstand gesetzt; fehlt ein Held, gilt Stufe 1) */
export const HELDENSTUFE: Record<string, number> = {};
/** Erfahrung der Helden beim Anlegen einer Simulation (vom Spielstand gesetzt). Daraus steigen sie mitten im Kampf auf. */
export const HELDENEP: Record<string, number> = {};
/* beute: Seelensplitter je besiegtem Gegner (von–bis), nach Stufe der Aufgabe: Stufe 1 gibt 2–5, jede weitere Stufe 1–2 mehr. Ein Boss gibt das Sechsfache.
   Ist beute gesetzt (Kampagne), bleiben die Splitter am Boden liegen und werden im Darüberlaufen aufgehoben; der Kampf läuft nach dem Sieg weiter, bis man ihn verlässt. */
export function setzeStaerke(stufe: number, helden: number): void { const g = 0.45 + 0.15 * stufe, n = Math.max(1, Math.min(3, helden)); STAERKE.lp = g * (0.5 + 0.5 * n); STAERKE.schaden = g * (1 + 0.1 * (n - 1)); STAERKE.beute = [1 + stufe, 3 + 2 * stufe]; STAERKE.ep = g; }
export const MONSTER: Record<string, MonsterDef> = {
  knochenwaechter: { name: "Knochenwächter", familie: "gebein", bild: "img/gegner/knochenwaechter.jpg", figur: "img/echtzeit/kw.webp", fuss: [0.62, 0.95], gross: 1.065, lauf: "img/echtzeit/kw-lauf.webp", laufMass: [0.52, 0.93, 0.65], hieb: "img/echtzeit/kw-hieb.webp", hiebMass: [0.55, 0.935, 0.75], links: true, stufe: 52, lp: 60, tempo: 3.3, angriffswert: { nah: 70, fern: 0, magie: 0 }, abwehr: { nah: 70, fern: 55, magie: 35 }, r: 0.38, untot: true, anfaellig: "wucht",
    v2: { staerke: 46, geschick: 38, defense: 40, magie: 5, ticks: 5, abwehr: { nah: 20, fern: 25, magie: -10 } }, /* 18.12. Werte (Wunsch des Nutzers): Planstufe 52 (Wachburg, Totenstadt, Gräberfelder 48–56) */
    angriff: { name: "Kurzschwert", art: "nah", schaden: [10, 20], takt: 1.2, reich: 1.5, aushol: 0.45 } }, // aushol: so lange holt er sichtbar aus – wer dann außer Reichweite ist, wird nicht getroffen
  /* Weidenhain. Werte aus dem Würfelspiel umgerechnet wie beim Knochenwächter (TP 13 → 150 LP, RK 13 → Verteidigung 70, Angriffsbonus +4 → 70, Schaden 1W6+2 → 10–20):
     Schlammkröte TP 18, RK 11, +4, 1W8+2, Reichweite 2 · Irrlicht TP 6, RK 14, +4, 1W6+1, Reichweite 4, flink · alte Unke TP 34, RK 12, +5, 1W8+3, holt vor dem Schlag Luft.
     Das Irrlicht ist im Nahkampf schwer zu treffen; Fernkampf und Zauber holen es herunter. */
  schlammkroete: { name: "Riesenkröte", bild: "img/gegner/schlammkroete.jpg", figur: "img/echtzeit/kroete.webp", fuss: [0.5, 0.9], lauf: "img/echtzeit/kroete-lauf.webp", laufMass: [0.507, 0.88, 0.604], hieb: "img/echtzeit/kroete-hieb.webp", hiebMass: [0.5, 0.87, 0.581], hoehe: 90, stufe: 18, lp: 28, tempo: 2.4, angriffswert: { nah: 70, fern: 0, magie: 0 }, abwehr: { nah: 60, fern: 50, magie: 40 }, r: 0.36,
    v2: { staerke: 16, geschick: 10, defense: 12, magie: 1, ticks: 6, abwehr: { nah: 10, fern: 5, magie: -5 } }, /* 18.12. Werte (Wunsch des Nutzers): Planstufe 18 (Krötentümpel 6–18, Mangrovenschlamm 18–38) */
    angriff: { name: "Zunge", art: "nah", schaden: [12, 24], takt: 1.6, reich: 2.5, aushol: 0.55 } }, // langsam, aber die Zunge reicht weit
  kroetchen: { name: "Junge Kröte", bild: "img/gegner/schlammkroete.jpg", figur: "img/echtzeit/kroete.webp", fuss: [0.5, 0.9], lauf: "img/echtzeit/kroete-lauf.webp", laufMass: [0.507, 0.88, 0.604], hieb: "img/echtzeit/kroete-hieb.webp", hiebMass: [0.5, 0.87, 0.581], hoehe: 58, stufe: 5, lp: 12, tempo: 2.9, angriffswert: { nah: 55, fern: 0, magie: 0 }, abwehr: { nah: 45, fern: 40, magie: 35 }, r: 0.28,
    v2: { geschick: 3, staerke: 3, defense: 3, magie: 1, ticks: 5, abwehr: { nah: 0, fern: 0, magie: 0 } }, /* 18.12. Werte (Wunsch des Nutzers): Planstufe 5 (Teichufer 1–6, Krötentümpel 6–18) */
    angriff: { name: "Zunge", art: "nah", schaden: [6, 12], takt: 1.3, reich: 1.8, aushol: 0.45 } }, // frisch geschlüpft: klein, flink, harmloser
  /* Bandit Level 1 (Kampfregeln v1): 40 LP, Nahkampf-Angriff 5 (Stärke 2 + 3), Verteidigung 5/3/2, Dolch 3–6 alle 2 s – Schild und Dolch der Figur sind nur Optik.
     Kreuzwald: Banditen mit Dolch und Beuteschild (Figur aus der Fabrik, gegner.bandit v003). Für Anfänger: wenig Leben, schnelle, schwache Stiche;
     auf der Lichtung als Gegner der Stufe 3 (setzeStaerke), damit sie zu frischen Helden passen. */
  bandit_dolch: { name: "Bandit", stufe: 1, bild: "img/echtzeit/bandit.webp", figur: "img/echtzeit/bandit.webp", fuss: [0.5, 0.94], lauf: "img/echtzeit/bandit.webp", laufMass: [0.5, 0.94, 0.84], hieb: "img/echtzeit/bandit.webp", hiebMass: [0.5, 0.94, 0.84], hoehe: 96, lp: 6, tempo: 2.9, angriffswert: { nah: 5, fern: 1, magie: 0 }, abwehr: { nah: 5, fern: 3, magie: 2 }, r: 0.3,
    angriff: { name: "Dolch", art: "nah", schaden: [1, 1], takt: 2.0, reich: 1.5, aushol: 0 },
    /* v3 (Simulation 23.11.2026, Helden starten mit 10 LP und Max Hit 1): Nahkämpfer – Geschick 5 = Trefferwert 5 · Stärke 1 → Max Hit 1 (ab Stärke 7: 2) · Abwehr 4/4/3 · 6 LP */
    v2: { geschick: 1, staerke: 1, defense: 1, magie: 1, ticks: 4, abwehr: { nah: 0, fern: 0, magie: 0 } }, /* Wurf-Rechnung: ein Level-1-Monster ohne Boni (Simulation 23.11.2026) */
    drops: [ /* 1. Splitter · 2. Ausrüstung oder Kleiner Heiltrank · 3. Hinweispergament, nur mit dem Quest-Auftrag, es zu sichern */
      { wurf: [{ g: "splitter", chance: 95, anzahl: [1, 5] }, { g: "splitter", chance: 5, anzahl: [15, 20] }] },
      { wurf: [{ g: "ritterschwert", chance: 1 }, { g: "rundschild", chance: 1 }, { g: "jagdbogen", chance: 1 }, { g: "hirtenstab", chance: 1 }, { g: "lederpanzer", chance: 1 }, { g: "trainingshose", chance: 1 }, { g: "kleiner_heiltrank", chance: 8 }] }, /* 2. Wurf: je 1 % Trainingsausrüstung, 8 % Kleiner Heiltrank */
      { nur: "einsteigerquest", wurf: [{ g: "hinweispergament", chance: 35 }] }] },
  /* #190 Ankerholm (Einsteiger-Insel, Quest „Gestrandet auf Ankerholm“): Gegner für Helden mit 10 LP und Max Hit 1 – Stufe 2 und 3, wenige Treffer.
     Modelle von Figuren (fcd9aac98): bandit3d_pluenderer (Axt), bandit3d_schwarzer_ole (Zweihänder, Rundumschlag angesagt, bosse.ts). Wer fällt, erwacht am Feuer (Systeme). */
  pluenderer: { name: "Plünderer", stufe: 2, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 8, tempo: 2.7, angriffswert: { nah: 5, fern: 0, magie: 0 }, abwehr: { nah: 4, fern: 3, magie: 2 }, r: 0.3,
    angriff: { name: "Axt", art: "nah", schaden: [1, 1], takt: 2.4, reich: 1.5, aushol: 0 },
    v2: { geschick: 2, staerke: 1, defense: 1, magie: 1, ticks: 5, abwehr: { nah: 0, fern: 0, magie: 0 } }, wiederkehr: 30,
    info: "Seeräuber mit Äxten, die am Strand von Ankerholm nach Treibgut suchen – und nach Gestrandeten.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [1, 3] }] }] },
  schwarzer_ole: { name: "Der Schwarze Ole", stufe: 3, bild: "img/echtzeit/bandit.webp", hoehe: 100, lp: 20, tempo: 2.6, angriffswert: { nah: 6, fern: 0, magie: 0 }, abwehr: { nah: 5, fern: 4, magie: 3 }, r: 0.35, boss: true, wiederkehr: 60,
    angriff: { name: "Zweihänder", art: "nah", schaden: [1, 1], takt: 2.6, reich: 1.8, aushol: 0 },
    v2: { geschick: 3, staerke: 2, defense: 2, magie: 1, ticks: 5, abwehr: { nah: 0, fern: 0, magie: 0 } },
    info: "Der Anführer der Plünderer. Er schwingt seinen Zweihänder im Kreis – wer seinen Ruf hört, tritt einen Schritt zurück.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [5, 10] }] }] },
  /* Mooshocker (Quest „Der stille Rain“, Osthof, 23.11.2026): passiver Trainingsgegner – viel Leben, Max Hit 1, langsam, greift nie von selbst an.
     Für Helden um Kampflevel 5–6 gedacht (gut eine Minute je Mooshocker), ab Level 1 machbar. Modell img/figuren-echt3d/mooshocker3d.glb. */
  mooshocker: { name: "Mooshocker", familie: "wald", stufe: 1, bild: "img/echtzeit/bandit.webp", hoehe: 62, lp: 40, tempo: 1.5, angriffswert: { nah: 1, fern: 0, magie: 0 }, abwehr: { nah: 1, fern: 1, magie: 1 }, r: 0.4, aggressiv: false,
    /* #81: nach „Der stille Rain“ greifen sie den Helden im Umkreis von 8 Feldern an (Schalter aus shared/quest02.ts); ein Wurf Beute, keine Ausrüstung (Wegerich folgt, sobald es den Gegenstand gibt) */
    aggressivNach: { schalter: "moosrain_wach", weit: 8 },
    drops: [{ wurf: [{ g: "wurm", chance: 15, anzahl: [1, 3] }, { g: "stamm_eiche", chance: 8, anzahl: [1, 2] }, { g: "stamm_tanne", chance: 4 }, { g: "erz_kupfer", chance: 6, anzahl: [1, 2] },
      { g: "erz_eisen", chance: 3 }, { g: "seelenlicht", chance: 3 }] }],
    angriff: { name: "Kopfstoß", art: "nah", schaden: [1, 1], takt: 3.0, reich: 1.5, aushol: 0 },
    v2: { geschick: 1, staerke: 1, defense: 1, magie: 1, angriffBonus: -50, ticks: 6, abwehr: { nah: 0, fern: 0, magie: 0 } }, /* trifft selten (Angriffsbonus −50): Simulation – Level 1: 98–100 % Siege, 110–150 s, −2 bis −4 LP · Kampflevel 6–7: 55–70 s (Stab 128 s), −1 LP */
    info: "Ein gedrungenes Wesen mit einem breiten, moosbewachsenen Panzer. Es bewegt sich langsam und sucht feuchte Steine, an denen es seinen Rücken reibt. Es wirkt träge, hält aber erstaunlich viel aus. Bei Bedrängnis stößt es mit dem Kopf nach seinem Angreifer." },
  /* Kuh (Handwerk, Gehege im Osthof, 25.11.2026): friedlich, Level 1, 10 Lebenspunkte, lässt immer eine Kuhhaut fallen, steht nach 20 s wieder da. Modell img/figuren-echt3d/kuh3d.glb. */
  kuh: { name: "Kuh", stufe: 1, bild: "img/echtzeit/bandit.webp", hoehe: 50, lp: 10, tempo: 1.2, angriffswert: { nah: 1, fern: 0, magie: 0 }, abwehr: { nah: 1, fern: 1, magie: 1 }, r: 0.45, aggressiv: false, wiederkehr: 20,
    angriff: { name: "Kopfstoß", art: "nah", schaden: [0, 1], takt: 3.0, reich: 1.5, aushol: 0 },
    v2: { geschick: 1, staerke: 1, defense: 1, magie: 1, angriffBonus: -60, ticks: 6, abwehr: { nah: 0, fern: 0, magie: 0 } },
    drops: [{ wurf: [{ g: "kuhhaut", chance: 100 }] }, { wurf: [{ g: "kuhfleisch", chance: 100 }] }] /* Phase 3b: Kuhfleisch für den Bauerneintopf */,
    info: "Eine gutmütige Kuh mit kastanienbraunen Flecken. Sie kaut, schaut und stößt höchstens einmal mit dem Kopf, wenn man sie ärgert." },
  /* Waldgolem (Nordwald, verfallene Feste, 24.11.2026): Level 15, wie ein klassisches Monster – schlägt selten, aber hart (Max Hit 5 aus Stärke 36), langsam (6 Ticks),
     Holz: Pfeile bleiben stecken (+20 Fern), Magie trifft gut (−10). Greift nur Helden unter Level 15 von selbst an. Modell img/figuren-echt3d/waldgolem3d.glb.
     Simulation (Heldenlevel 15, Einfach-Ausrüstung, ohne Tränke): Schwert 90 % Siege, 42 s, 62 % LP übrig · Bogen 83 %, 34 s, 45 % · Stab 89 %, 24 s, 51 %. */
  waldgolem: { name: "Waldgolem", familie: "wald", stufe: 15, bild: "img/echtzeit/bandit.webp", hoehe: 134, lp: 30, tempo: 1.6, angriffswert: { nah: 6, fern: 0, magie: 0 }, abwehr: { nah: 12, fern: 12, magie: 3 }, r: 0.5, aggroBisLevel: 15, aggroReich: 4,
    angriff: { name: "Faustschlag", art: "nah", schaden: [1, 5], takt: 3.0, reich: 1.5, aushol: 0 },
    v2: { geschick: 6, staerke: 36, defense: 12, magie: 3, ticks: 6, abwehr: { nah: 10, fern: 20, magie: -10 } },
    info: "Ein hünenhaftes Wesen aus Wurzelholz, Moos und altem Mauerstein. Es bewegt sich schwerfällig und trifft selten – doch wenn seine Faust trifft, dann mit aller Wucht. Pfeile bleiben in seiner Rinde stecken; Zauber setzen ihm sichtlich zu.",
    /* Beute (Phase 2, 26.11.2026): 1. Golemstein · 2. Splitter oder ein Eichenstamm · 3. Steintafel-Bruchstück, nur im passenden Schritt von A2 „Das Wappen mit dem Turm“ */
    drops: [{ wurf: [{ g: "golemstein", chance: 60, anzahl: [1, 2] }] },
      { wurf: [{ g: "splitter", chance: 50, anzahl: [5, 15] }, { g: "stamm_eiche", chance: 20 }] },
      { nur: "a2_steintafel", wurf: [{ g: "steintafel", chance: 30 }] }] },
  /* Zielscheibe (Phase 2 „Waldland“, A1): Strohscheibe neben dem Südturm der Waldmark – unverwundbar, greift nie an, keine Beute. Fernkampf-XP nur bis Fernkampf 10. */
  /* Phase 4 „Westmark & erster Boss“ (doku/konzepte/phase-4.md, Beute doku/konzepte/beute.md): drei Banditen-Varianten und Hauptmann Rotmantel.
     Modelle img/figuren-echt3d/bandit3d_spaeher|_schlaeger|_armbrust.glb und banditenboss3d.glb (#24). Max Hit: Späher 3, Schläger 4, Armbrustschütze 5, Rotmantel 14.
     Ausrüstung der Stufe „Einfach“ und „Episch“ aus beute.md gibt es noch nicht – dafür steht Trainings- bzw. Selten-Ausrüstung. */
  bandit_spaeher: { name: "Banditen-Späher", stufe: 18, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 22, tempo: 3.2, angriffswert: { nah: 4, fern: 18, magie: 0 }, abwehr: { nah: 10, fern: 14, magie: 4 }, r: 0.3,
    angriff: { name: "Schleuder", art: "fern", schaden: [1, 3], takt: 2.5, reich: 5.5, aushol: 0.4 }, fliehen: 0.25,
    v2: { fernkampf: 18, defense: 14, magie: 8, staerkeBonus: 10, ticks: 5, abwehr: { nah: 5, fern: 10, magie: 0 } },
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [3, 10] }] },
      { wurf: [{ g: "leder_rau", chance: 15 }, { g: "garn", chance: 10, anzahl: [5, 10] }, { g: "apfel", chance: 10, anzahl: [1, 3] }, { g: "kleiner_heiltrank", chance: 8 }] },
      { wurf: [{ g: "jagdbogen", chance: 1.5 }] },
      { nur: "b3_karrenbrief", wurf: [{ g: "karrenbrief", chance: 100 }] }], /* B3: der fünfte Späher trägt ihn (Bedingung in quest_b3.ts: Zähler ≥ 4, Brief noch offen) */
    info: "Ein hagerer Kerl in Grün mit einer Schleuder am Gürtel. Er hält Abstand – und wenn es eng wird, rennt er zu seinen Kumpanen." },
  bandit_schlaeger: { name: "Bandit-Schläger", stufe: 22, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 34, tempo: 2.6, angriffswert: { nah: 22, fern: 0, magie: 0 }, abwehr: { nah: 20, fern: 14, magie: 4 }, r: 0.34,
    angriff: { name: "Axthieb", art: "nah", schaden: [1, 4], takt: 3.0, reich: 1.5, aushol: 0 },
    v2: { geschick: 22, staerke: 24, defense: 20, magie: 5, staerkeBonus: 20, ticks: 6, abwehr: { nah: 15, fern: 10, magie: 0 } },
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [5, 12] }] },
      { wurf: [{ g: "erz_eisen", chance: 15, anzahl: [1, 3] }, { g: "heiltrank", chance: 5 }] },
      { wurf: [{ g: "eidschwert", chance: 0.2 }, { g: "eiddolch", chance: 0.2 }, { g: "eidzweihaender", chance: 0.2 }, { g: "sternbrecher", chance: 0.2 }] },
      { nur: "b4_schluessel", wurf: [{ g: "schluesselbund", chance: 100 }] }],
    info: "Breite Schultern, eine schartige Axt und kein Wort zu viel. Er schlägt langsam, aber wer stehen bleibt, spürt es." },
  bandit_armbrust: { name: "Armbrustschütze", stufe: 24, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 28, tempo: 2.8, angriffswert: { nah: 4, fern: 26, magie: 0 }, abwehr: { nah: 12, fern: 18, magie: 6 }, r: 0.3,
    angriff: { name: "Bolzen", art: "fern", schaden: [1, 5], takt: 3.0, reich: 6.5, aushol: 0.6 },
    v2: { fernkampf: 26, defense: 16, magie: 8, staerkeBonus: 30, ticks: 6, abwehr: { nah: 5, fern: 15, magie: 0 } },
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [5, 12] }] },
      { wurf: [{ g: "stamm_tanne", chance: 15, anzahl: [1, 2] }, { g: "garn", chance: 10, anzahl: [5, 10] }] },
      { wurf: [{ g: "sternarmbrust", chance: 0.4 }] }],
    info: "Ocker gekleidet, die Armbrust immer gespannt. Er zielt lange – und trifft dann härter als die anderen." },
  /* Hauptmann Rotmantel (#16): Stufe 32, 120 LP, Max Hit 14, Zweihänder. Phasen, Rundumschlag, Ruf und Heiltrank stehen in shared/bosse.ts (Boss-Baukasten).
     Als Questgegner in der eigenen Kopie der Kammer (Instanz), danach öffentlich mit 3 Minuten Wiederkehr. Beute laut beute.md (ohne Episch und Rotmantels Klinge, die es noch nicht gibt). */
  rotmantel: { name: "Hauptmann Rotmantel", stufe: 32, bild: "img/echtzeit/bandit.webp", hoehe: 104, lp: 120, tempo: 2.6, angriffswert: { nah: 34, fern: 0, magie: 0 }, abwehr: { nah: 30, fern: 24, magie: 8 }, r: 0.38, wiederkehr: 180,
    angriff: { name: "Zweihandhieb", art: "nah", schaden: [2, 14], takt: 3.0, reich: 1.8, aushol: 0.3 },
    v2: { geschick: 34, staerke: 50, defense: 30, magie: 10, staerkeBonus: 88, ticks: 6, abwehr: { nah: 30, fern: 30, magie: -5 } /* #178: schwach gegen Magie */ },
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [80, 160] }] },
      { wurf: [{ g: "barren_eisen", chance: 20, anzahl: [3, 5] }, { g: "erz_schwarzeisen", chance: 15, anzahl: [4, 8] }, { g: "leder_weich", chance: 15, anzahl: [2, 4] }, { g: "heiltrank", chance: 15, anzahl: [2, 3] },
        { g: "garn", chance: 10, anzahl: [20, 40] }, { g: "seelenlicht", chance: 10, anzahl: [3, 5] }, { g: "splitter", chance: 10, anzahl: [150, 250] }] },
      { wurf: [{ g: "eidschwert", chance: 0.4 }, { g: "eiddolch", chance: 0.4 }, { g: "eidzweihaender", chance: 0.4 }, { g: "sternbrecher", chance: 0.4 }, { g: "sterndorn", chance: 0.4 },
        { g: "mondlangbogen", chance: 0.4 }, { g: "mondkurzbogen", chance: 0.4 }, { g: "sternarmbrust", chance: 0.4 }, { g: "sternenszepter", chance: 0.4 }, { g: "sternenschild", chance: 0.4 }] },
      { wurf: [{ g: "rotes_banner", chance: 0.67 }] },
      { nur: "b4_rabenbrief", wurf: [{ g: "rabenbrief", chance: 100 }] }],
    info: "Ein Hüne im roten Mantel, der Zweihänder lehnt an seiner Schulter wie ein Spazierstock. Früher Söldner der Wacht – heute der Mann, vor dem die Westmark flüstert." },
  zielscheibe: { name: "Zielscheibe", bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 100, tempo: 0, fest: true, zielscheibe: true, aggressiv: false, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 0, fern: 0, magie: 0 }, r: 0.5,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 },
    info: "Eine Strohscheibe auf einem Holzgestell, bemalt mit drei Ringen. Hier üben die Wachen der Waldmark – bis Fernkampf 10 lernst du daran etwas, danach nicht mehr." },
  /* #190 Übungspuppen auf Ankerholm (Haukes Übungsplatz): Zielscheiben, die je nur eine Kampfart spüren – an der Farbe zu erkennen */
  puppe_nah: { name: "Rote Übungspuppe", bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 100, tempo: 0, fest: true, zielscheibe: true, nurArt: "nah", aggressiv: false, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 0, fern: 0, magie: 0 }, r: 0.5,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 }, info: "Eine Strohpuppe mit rotem Tuch. Sie spürt nur das Schwert – Nahkampf." },
  puppe_fern: { name: "Grüne Übungspuppe", bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 100, tempo: 0, fest: true, zielscheibe: true, nurArt: "fern", aggressiv: false, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 0, fern: 0, magie: 0 }, r: 0.5,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 }, info: "Eine Strohpuppe mit grünem Tuch. Sie spürt nur den Bogen – Fernkampf." },
  puppe_magie: { name: "Blaue Übungspuppe", bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 100, tempo: 0, fest: true, zielscheibe: true, nurArt: "magie", aggressiv: false, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 0, fern: 0, magie: 0 }, r: 0.5,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 }, info: "Eine Strohpuppe mit blauem Tuch. Sie spürt nur den Stab – Magie." },
  laich: { name: "Krötenlaich", bild: "img/gegner/schlammkroete.jpg", fest: true, unsichtbar: true, lp: 170, tempo: 0, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 20, fern: 35, magie: 30 }, r: 0.6,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 }, brut: { art: "kroetchen", takt: 9, max: 2, gesamt: 3 } }, // liegt im Tümpel; solange er heil ist, schlüpfen Junge
  moorleiche: { name: "Moorleiche", familie: "gebein", bild: "img/gegner/moorleiche.jpg", figur: "img/echtzeit/moorleiche.webp", fuss: [0.433, 0.957], lauf: "img/echtzeit/moorleiche-lauf.webp", laufMass: [0.433, 0.957, 0.936], hieb: "img/echtzeit/moorleiche-hieb.webp", hiebMass: [0.438, 0.945, 0.912], ruhe: "img/echtzeit/moorleiche-ruhe.webp", ruheMass: [0.482, 0.979, 0.958], hoehe: 88, stufe: 14, lp: 22, tempo: 1.9, angriffswert: { nah: 72, fern: 0, magie: 0 }, abwehr: { nah: 50, fern: 60, magie: 35 }, r: 0.38, untot: true, aufstehen: 0.5,
    v2: { staerke: 12, geschick: 8, defense: 10, magie: 1, ticks: 6, abwehr: { nah: 10, fern: 5, magie: -10 } }, /* 18.12. Werte (Wunsch des Nutzers): Planstufe 14 (Trockenmoore, Irrlichtmoor 10–16) */
    angriff: { name: "Nasser Griff", art: "nah", schaden: [16, 28], takt: 1.9, reich: 1.6, aushol: 0.6 } }, // langsam und zäh; steht einmal wieder auf
  alwine: { name: "Alwine, die Stumme", bild: "img/gegner/alwine.jpg", figur: "img/echtzeit/alwine.webp", fuss: [0.456, 1.192], lauf: "img/echtzeit/alwine-lauf.webp", laufMass: [0.456, 1.192, 0.92], hieb: "img/echtzeit/alwine-hieb.webp", hiebMass: [0.436, 1.167, 0.906], hoehe: 120, lp: 1000, tempo: 2.4, angriffswert: { nah: 0, fern: 0, magie: 78 }, abwehr: { nah: 60, fern: 60, magie: 70 }, r: 0.5, boss: true, untot: true,
    angriff: { name: "Kalte Hand", art: "magie", schaden: [14, 24], takt: 1.8, reich: 5, aushol: 0.6 },
    brut: { art: "irrlicht", takt: 13, max: 2, gesamt: 5 }, /* ruft Irrlichter herbei */
    spezial: { name: "Wehklage", laden: 3, alle: 12, radius: 3, reich: 9, schaden: [70, 100], art: "magie", bild: "img/echtzeit/alwine-spezial.webp", mass: [0.439, 1.163, 0.902] } },
  kornsack: { name: "Kornsack", bild: "img/gegner/schlammkroete.jpg", figur: "img/echtzeit/kornsack.webp", fuss: [0.5, 0.975], hoehe: 78, fest: true, lp: 150, tempo: 0, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 20, fern: 20, magie: 20 }, r: 0.4,
    angriff: { name: "–", art: "nah", schaden: [0, 0], takt: 99, reich: 0, aushol: 0 } }, // Schützling im Kornspeicher
  irrlicht: { name: "Irrlicht", bild: "img/gegner/irrlicht.jpg", figur: "img/echtzeit/irrlicht.webp", fuss: [0.5, 1.09], ruhe: "img/echtzeit/irrlicht-ruhe.webp", ruheMass: [0.482, 0.99, 0.816], hieb: "img/echtzeit/irrlicht-hieb.webp", hiebMass: [0.436, 0.983, 0.809], hoehe: 82, /* schwebt: die Bodenlinie liegt unter der Figur */ stufe: 10, lp: 16, tempo: 4.2, angriffswert: { nah: 0, fern: 0, magie: 70 }, abwehr: { nah: 85, fern: 55, magie: 50 }, r: 0.28,
    v2: { magie: 9, geschick: 2, staerke: 1, defense: 8, angriffBonus: -50, ticks: 5, abwehr: { nah: 25, fern: -10, magie: 10 } }, /* 18.12. Werte (Wunsch des Nutzers): Planstufe 10 (Irrlichtmoor 10–16, Rabenturm 4–10) */
    angriff: { name: "Kalter Funke", art: "magie", schaden: [8, 16], takt: 2.0, reich: 5.5, aushol: 0.6 } }, // bleibt auf Abstand und wirft Funken
  alte_unke: { name: "Die alte Unke", bild: "img/gegner/schlammkroete.jpg", figur: "img/echtzeit/unke.webp", fuss: [0.5, 0.9], lauf: "img/echtzeit/unke-lauf.webp", laufMass: [0.504, 0.851, 0.712], hieb: "img/echtzeit/unke-hieb.webp", hiebMass: [0.489, 0.889, 0.758], hoehe: 160, lp: 900, tempo: 2.1, angriffswert: { nah: 85, fern: 0, magie: 0 }, abwehr: { nah: 65, fern: 55, magie: 45 }, r: 0.62, boss: true,
    angriff: { name: "Zungenschlag", art: "nah", schaden: [8, 14], takt: 2.0, reich: 2.8, aushol: 0.5 }, /* viel Leben, leichter Standardangriff – gefährlich ist der Giftschwall */
    spezial: { name: "Giftschwall", laden: 4, alle: 11, radius: 2.4, reich: 5, schaden: [110, 150], art: "magie", bild: "img/echtzeit/unke-spezial.webp", mass: [0.49, 0.867, 0.803] } }, // holt lange Luft: wer dann aus der Reichweite geht, wird nicht getroffen
};

/* ───────── Phase 6 (#17, #18, #26): der Rabenorden auf Aschenwerth und im Rabengrund – Werte doku/konzepte/phase-6.md, Beute doku/konzepte/beute.md ─────────
   Kampfrechnung v3 (gegnerWerte): Max Hit aus Stärke/Fernkampf/Magie + Bonus, Treffer aus Geschick bzw. Kampfart. Modelle img/figuren-echt3d/ (Figuren #20). */
const RABE_INFO = "Ein Diener des Rabenordens.";
Object.assign(MONSTER, {
  /** Moorrabe: Stufe 20, 25 LP, Max Hit 4, schnell, in Schwärmen (Federgänge, Moor bei Nacht) */
  moorrabe: { name: "Moorrabe", familie: "rabe", stufe: 20, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 25, tempo: 4.2, angriffswert: { nah: 20, fern: 0, magie: 0 }, abwehr: { nah: 15, fern: 10, magie: 15 }, r: 0.35,
    angriff: { name: "Sturz", art: "nah", schaden: [1, 4], takt: 1.5, reich: 1.3, aushol: 0 },
    v2: { geschick: 22, staerke: 28, defense: 15, magie: 5, ticks: 3, abwehr: { nah: 0, fern: -5, magie: 5 } }, aggroReich: 5,
    heiler: { alle: 4, anteil: 0.03, radius: 14, nur: "federmutter" } /* #178: aus dem Nest gerufen heilen sie Ravena, bis man sie erschlägt (anderswo ist keine Federmutter in der Nähe) */,
    info: "Ein schwarzer Rabe, größer als jeder Rabe sein dürfte. Wo einer ist, sind mehr.",
    drops: [{ wurf: [{ g: "splitter", chance: 50, anzahl: [1, 3] }] }, { wurf: [{ g: "rabenfedern", chance: 40 }] }] },
  /** Rabenpriester-Novize: Stufe 28, 60 LP, Max Hit 7 (Magie), schwach gegen Fernkampf; friedlich gegen Helden mit Rabenkapuze (C2) */
  rabenpriester_novize: { name: "Novize des Rabenordens", familie: "rabe", stufe: 28, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 60, tempo: 2.8, angriffswert: { nah: 5, fern: 0, magie: 30 }, abwehr: { nah: 20, fern: 10, magie: 35 }, r: 0.4,
    angriff: { name: "Rabenfluch", art: "magie", schaden: [1, 7], takt: 2.5, reich: 5, aushol: 0 }, friedlichMit: ["rabenkapuze"],
    v2: { magie: 70, geschick: 10, staerke: 10, defense: 20, ticks: 5, abwehr: { nah: 0, fern: -10, magie: 20 } },
    info: "Ein junger Priester in schwarzer Kutte. Er murmelt ohne Pause – Silben, die in den Ohren kleben bleiben. " + RABE_INFO,
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [8, 15] }] }, { wurf: [{ g: "rabenfedern", chance: 50, anzahl: [1, 3] }, { g: "seelenlicht", chance: 10 }] }, /* Moorglöckchen 15 % kommt mit Kräuterkunde (#29) */
      { wurf: [{ g: "sternenszepter", chance: 100 / 128 }] }] },
  /** Akoluth mit Bogen: Stufe 35, 85 LP, Max Hit 9 (Fernkampf), hält Abstand */
  rabenpriester_akoluth: { name: "Akoluth des Rabenordens", stufe: 35, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 85, tempo: 3.0, angriffswert: { nah: 10, fern: 40, magie: 0 }, abwehr: { nah: 35, fern: 35, magie: 25 }, r: 0.4,
    angriff: { name: "Rabenpfeil", art: "fern", schaden: [1, 9], takt: 2.0, reich: 6, aushol: 0 },
    v2: { fernkampf: 80, geschick: 30, staerke: 30, defense: 35, magie: 20, ticks: 4, abwehr: { nah: 5, fern: 15, magie: 0 } },
    info: "Ein Krieger des Ordens mit Langbogen und Federmantel. Er schießt, bevor man ihn sieht. " + RABE_INFO,
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [10, 20] }] }, { wurf: [{ g: "rabenfedern", chance: 60, anzahl: [2, 5] }, { g: "seelenlicht", chance: 15 }] },
      { wurf: [{ g: "@selten:Bogen", chance: 100 / 96 }, { g: "@episch:Bogen", chance: 100 / 1024 }] }, { wurf: [{ g: "federsiegel", chance: 100 / 12 }] },
      { nur: "c2_federsiegel", wurf: [{ g: "federsiegel", chance: 100 }] }] },
  /** Akoluth mit Speer: Stufe 35, 95 LP, Max Hit 10 (Nahkampf), Ansturm */
  rabenpriester_akoluth_speer: { name: "Akoluth des Rabenordens", stufe: 35, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 95, tempo: 3.4, angriffswert: { nah: 40, fern: 0, magie: 0 }, abwehr: { nah: 40, fern: 30, magie: 25 }, r: 0.4,
    angriff: { name: "Speerstoß", art: "nah", schaden: [1, 10], takt: 2.5, reich: 1.9, aushol: 0 },
    v2: { staerke: 90, geschick: 50, defense: 40, magie: 20, ticks: 5, abwehr: { nah: 15, fern: 5, magie: 0 } },
    info: "Ein Krieger des Ordens mit langem Speer und Federmantel. Er stürmt, sobald er dich sieht. " + RABE_INFO,
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [10, 20] }] }, { wurf: [{ g: "rabenfedern", chance: 60, anzahl: [2, 5] }, { g: "seelenlicht", chance: 15 }] },
      { wurf: [{ g: "@selten:Speer", chance: 100 / 96 }, { g: "@episch:Speer", chance: 100 / 1024 }] }, { wurf: [{ g: "federsiegel", chance: 100 / 12 }] },
      { nur: "c2_federsiegel", wurf: [{ g: "federsiegel", chance: 100 }] }] },
  /** C3 (#118): der Kerkermeister im Kerker des Rabengrunds – ein Akoluth mit Speer, etwas zäher; trägt den Kerkerschlüssel (nur solange C3 ihn braucht) */
  kerkermeister: { name: "Kerkermeister", stufe: 38, bild: "img/echtzeit/bandit.webp", hoehe: 100, lp: 130, tempo: 3.2, angriffswert: { nah: 44, fern: 0, magie: 0 }, abwehr: { nah: 44, fern: 32, magie: 26 }, r: 0.42,
    angriff: { name: "Speerstoß", art: "nah", schaden: [1, 11], takt: 2.5, reich: 1.9, aushol: 0 },
    v2: { staerke: 98, geschick: 52, defense: 46, magie: 20, ticks: 5, abwehr: { nah: 17, fern: 6, magie: 0 } },
    info: "Er trägt einen schweren Schlüsselring am Gürtel und lacht, wenn die Käfige klirren. " + RABE_INFO,
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [15, 30] }] }, { wurf: [{ g: "rabenfedern", chance: 70, anzahl: [3, 6] }, { g: "seelenlicht", chance: 20 }] },
      { wurf: [{ g: "@selten:Speer", chance: 100 / 64 }, { g: "@episch:Speer", chance: 100 / 768 }] }, { wurf: [{ g: "federsiegel", chance: 100 / 10 }] },
      { nur: "c3_kerkerschluessel", wurf: [{ g: "kerkerschluessel", chance: 100 }] }] },
  /** Der Sandfürst (Etappe 1, Nutzer 07.12.): Anführer der Karawanenräuber in den Glutsanden, Schläger, schwach gegen Magie; Sandsturm (angezeigte Fläche, ausweichen) und ruft Karawanenräuber. Lässt den Wüstenwind fallen. */
  sandfuerst: { name: "Der Sandfürst", stufe: 62, bild: "img/echtzeit/bandit.webp", hoehe: 106, lp: 340, tempo: 2.8, angriffswert: { nah: 65, fern: 0, magie: 0 }, abwehr: { nah: 68, fern: 58, magie: 30 }, r: 0.7, boss: true, wiederkehr: 600,
    angriff: { name: "Räuberspeer", art: "nah", schaden: [1, 17], takt: 3, reich: 1.9, aushol: 0 },
    v2: { staerke: 108, geschick: 72, defense: 66, magie: 20, staerkeBonus: 28, ticks: 6, abwehr: { nah: 40, fern: 20, magie: -10 } /* schwach gegen Magie */ },
    info: "Der Anführer der Karawanenräuber. Was der Wind der Glutsande übrig lässt, trägt er am Gürtel.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [250, 500] }] }, /* höchstens drei Würfe (Nutzer 07.12.): primär Splitter, sekundär selten + Rohstoffe, tertiär episch + Etappe-1-Waffe */
      { wurf: [{ g: "@selten", chance: 100 / 8 }, { g: "wachtstein", chance: 30, anzahl: [2, 5] }, { g: "barren_splittereisen", chance: 8, anzahl: [1, 2] }] },
      { wurf: [{ g: "@episch", chance: 100 / 40 }, { g: "wuestenwind", chance: 100 / 150, nur: "etappe1" }, { g: "ring_spaeherin", chance: 100 / 400, nur: "etappe1" } /* Ring der Späherin (Nutzer 16.12.) */] }] },  /** Der Turmmeister (Etappe 1, Nutzer 07.12.): Gelehrter auf der obersten Turmebene des Grünen Turms, Taktiker, schwach gegen Nahkampf; wechselnder Schutz (Stil wechseln) und ein geladener Zauber (unterbrechen). Lässt das Arkanum fallen. */
  turmmeister: { name: "Der Turmmeister", stufe: 64, bild: "img/echtzeit/bandit.webp", hoehe: 106, lp: 330, tempo: 3.0, angriffswert: { nah: 0, fern: 0, magie: 62 }, abwehr: { nah: 40, fern: 55, magie: 60 }, r: 0.5, boss: true, wiederkehr: 600,
    angriff: { name: "Funkenwurf", art: "magie", schaden: [1, 14], takt: 2.5, reich: 6, aushol: 0 },
    v2: { magie: 105, fernkampf: 40, staerke: 40, geschick: 40, defense: 62, staerkeBonus: 30 /* Taktiker: schwächere Grundangriffe */, ticks: 5, abwehr: { nah: -10, fern: 40, magie: 45 } /* schwach gegen Nahkampf */ },
    stile: [{ sek: 20, name: "Schutz: Magie", angriff: { name: "Funkenwurf", art: "magie", schaden: [1, 14], takt: 2.5, reich: 6, aushol: 0 }, v2: { ticks: 5, abwehr: { nah: -10, fern: 40, magie: 85 } } },
      { sek: 20, name: "Schutz: Fernkampf", text: "dreht die Siegelringe: Der Schutz gilt jetzt gegen Pfeile!", angriff: { name: "Funkenwurf", art: "magie", schaden: [1, 14], takt: 2.5, reich: 6, aushol: 0 }, v2: { ticks: 5, abwehr: { nah: -10, fern: 85, magie: 45 } } },
      { sek: 20, name: "Schutz: Nahkampf", text: "dreht die Siegelringe: Der Schutz gilt jetzt gegen Klingen!", angriff: { name: "Funkenwurf", art: "magie", schaden: [1, 14], takt: 2.5, reich: 6, aushol: 0 }, v2: { ticks: 5, abwehr: { nah: 70, fern: 40, magie: 45 } } }],
    info: "Der Meister des Grünen Turms. Wer ihn schlagen will, muss lernen, wann sein Schutz gilt – und seinen Zauber rechtzeitig stören.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [250, 500] }] }, /* höchstens drei Würfe (Nutzer 07.12.): primär Splitter, sekundär selten + Rohstoffe, tertiär episch + Etappe-1-Waffe */
      { wurf: [{ g: "@selten", chance: 100 / 8 }, { g: "seelenlicht", chance: 30, anzahl: [3, 6] }, { g: "stamm_kernbaum", chance: 8, anzahl: [1, 2] }] },
      { wurf: [{ g: "@episch", chance: 100 / 40 }, { g: "arkanum", chance: 100 / 150, nur: "etappe1" }, { g: "ring_sternleser", chance: 100 / 400, nur: "etappe1" } /* Sternleser-Ring (Nutzer 16.12.) */] }] },  /** Federmutter Ravena: Mini-Boss, Stufe 40, 200 LP, Max Hit 12; wechselt alle 20 s Stab, Bogen, Speer (Stilwechsel) */
  federmutter: { name: "Federmutter Ravena", familie: "rabe", stufe: 40, bild: "img/echtzeit/bandit.webp", hoehe: 104, lp: 200, tempo: 3.0, angriffswert: { nah: 45, fern: 45, magie: 45 }, abwehr: { nah: 45, fern: 45, magie: 45 }, r: 0.45, boss: true, wiederkehr: 300,
    angriff: { name: "Rabenstab", art: "magie", schaden: [1, 12], takt: 2.5, reich: 5, aushol: 0 },
    v2: { magie: 60, fernkampf: 60, staerke: 60, geschick: 55, defense: 45, staerkeBonus: 35 /* #178 Taktikerin: schwächere Grundangriffe */, ticks: 5, abwehr: { nah: 35, fern: -5, magie: 35 } /* #178: schwach gegen Fernkampf */ },
    stile: [{ sek: 20, name: "Stab", angriff: { name: "Rabenstab", art: "magie", schaden: [1, 12], takt: 2.5, reich: 5, aushol: 0 }, v2: { ticks: 5 } },
      { sek: 20, name: "Bogen", text: "greift zum Bogen!", angriff: { name: "Federpfeil", art: "fern", schaden: [1, 12], takt: 2.0, reich: 6, aushol: 0 }, v2: { ticks: 4 } },
      { sek: 20, name: "Speer", text: "greift zum Speer!", angriff: { name: "Federspeer", art: "nah", schaden: [1, 12], takt: 2.5, reich: 1.9, aushol: 0 }, v2: { ticks: 5 } }],
    info: "Die Federmutter des Ordens. Ihre Waffe wechselt, kaum dass man sich darauf eingestellt hat – Stab, Bogen, Speer.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [100, 200] }] }, { wurf: [{ g: "rabenfedern", chance: 100, anzahl: [5, 10] }] }, { wurf: [{ g: "seelenlicht", chance: 30, anzahl: [3, 6] }] },
      { wurf: [{ g: "@selten", chance: 5 }] }] },
  /** Der Oberste Rabenpriester: Boss, Stufe 55, 350 LP, Max Hit 18 (Doppelhieb), Thronsaal als Instanz (shared/bosse.ts) */
  oberster_rabenpriester: { name: "Der Oberste Rabenpriester", stufe: 55, bild: "img/echtzeit/bandit.webp", hoehe: 106, lp: 350, tempo: 3.0, angriffswert: { nah: 60, fern: 0, magie: 40 }, abwehr: { nah: 60, fern: 55, magie: 50 }, r: 0.9, boss: true, wiederkehr: 600,
    angriff: { name: "Zwillingsklingen", art: "nah", schaden: [1, 18], takt: 2.0, reich: 2.2, aushol: 0 },
    v2: { staerke: 81, geschick: 70, defense: 60, magie: 60, staerkeBonus: 40 /* #178 Taktiker: schwächere Grundangriffe */, ticks: 4, abwehr: { nah: -5, fern: 30, magie: 35 } /* #178: Robe – schwach gegen Nahkampf */ },
    info: "Der Oberste des Rabenordens. Auf seinem Thron aus Federn und Splittern wartet er seit Jahren darauf, dass jemand kommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [300, 600] }] }, { wurf: [{ g: "rabenfedern", chance: 100, anzahl: [10, 25] }] },
      { wurf: [{ g: "barren_sterneisen", chance: 18, anzahl: [3, 6] }, { g: "erz_splittereisen", chance: 12, anzahl: [5, 10] }, { g: "stamm_moorweide", chance: 15, anzahl: [10, 20] }, { g: "stamm_kernbaum", chance: 10, anzahl: [5, 10] },
        { g: "seelenlicht", chance: 15, anzahl: [10, 20] }, { g: "heiltrank", chance: 10, anzahl: [2, 4] }, { g: "federsiegel", chance: 10, anzahl: [1, 2] }] }, /* Kräuter 35–45 (10 %) und starke Tränke kommen mit Kräuterkunde (#29); bis dahin Heiltränke */
      { wurf: [{ g: "@selten", chance: 100 / 16 }, { g: "@episch", chance: 100 / 64 }, { g: "@legendaer", chance: 100 / 512 }] },
      { stark: true, wurf: [{ g: "rabenfokus", chance: 1 }] }, /* #178: seltener Drop, etwa 1 : 100 je Sieg in der starken Fassung */
      { wurf: [{ g: "splitterkern", chance: 100 / 64 }, { g: "rabenschwinge", chance: 100 / 256 }, { g: "pet_rabenkueken", chance: 100 / 2000 } /* #180: Pet des Splitterbindens, nur hier (KANON 28.11.) */] }] },
} as Record<string, MonsterDef>);

/* ───────── Phase 7 (#40): Graufurt, Ostufer und der Turm mit dem grünen Licht – Werte doku/konzepte/phase-7.md (Beute: Vorschläge des Konzepts, beute.md folgt) ───────── */
Object.assign(MONSTER, {
  /** Schlickkrebs: Stufe 45, langsam, hohe Defense (Ufer, Schilf) */
  schlickkrebs: { name: "Schlickkrebs", stufe: 45, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 80, tempo: 1.6, angriffswert: { nah: 40, fern: 0, magie: 0 }, abwehr: { nah: 70, fern: 70, magie: 40 }, r: 0.5,
    angriff: { name: "Scherenhieb", art: "nah", schaden: [1, 9], takt: 3, reich: 1.5, aushol: 0 },
    v2: { staerke: 80, geschick: 45, defense: 75, magie: 10, ticks: 6, abwehr: { nah: 40, fern: 35, magie: 0 } }, aggroReich: 3,
    info: "Ein Krebs so groß wie ein Hund, der Panzer voller Schlick. Langsam – aber an seinen Scheren beißt man sich die Zähne aus.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [12, 25] }] }, { wurf: [{ g: "krebsschere", chance: 40, anzahl: [1, 2] }] }, { wurf: [{ g: "erz_splittereisen", chance: 8, anzahl: [1, 2] }] }, { wurf: [{ g: "@selten", chance: 100 / 200 }] }] },
  /** Splitterreiher: Stufe 50, Fernkampf (Splitter-Stoß), flieht nicht (Ostufer-Wiesen) */
  splitterreiher: { name: "Splitterreiher", stufe: 50, bild: "img/echtzeit/bandit.webp", hoehe: 110, lp: 75, tempo: 3.4, angriffswert: { nah: 10, fern: 50, magie: 0 }, abwehr: { nah: 45, fern: 50, magie: 35 }, r: 0.45,
    angriff: { name: "Splitter-Stoß", art: "fern", schaden: [1, 11], takt: 2, reich: 6, aushol: 0 },
    v2: { fernkampf: 100, geschick: 40, staerke: 20, defense: 50, magie: 20, ticks: 4, abwehr: { nah: 0, fern: 20, magie: 5 } },
    info: "Ein grauer Reiher mit Splittern statt Federn am Hals. Er schleudert sie, bevor man nah genug ist.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [15, 30] }] }, { wurf: [{ g: "federn", chance: 50, anzahl: [2, 4] }] }, { wurf: [{ g: "seelenlicht", chance: 10 }] }, { wurf: [{ g: "@selten", chance: 100 / 160 }] }] },
  /** Turmwächter: Stufe 58, gerüstete Steinfigur der Wacht, Rundumschlag mit Ansage (Fläche um sein Ziel) */
  turmwaechter: { name: "Turmwächter", stufe: 58, bild: "img/echtzeit/bandit.webp", hoehe: 100, lp: 120, tempo: 2.2, angriffswert: { nah: 60, fern: 0, magie: 0 }, abwehr: { nah: 80, fern: 70, magie: 45 }, r: 0.55,
    angriff: { name: "Speerhieb", art: "nah", schaden: [1, 13], takt: 2.5, reich: 1.9, aushol: 0 },
    spezial: { name: "Rundumschlag", laden: 1, alle: 9, radius: 2.2, reich: 2, schaden: [8, 14], art: "nah" },
    v2: { staerke: 105, geschick: 70, defense: 85, magie: 20, ticks: 5, abwehr: { nah: 40, fern: 30, magie: -5 } }, aggroReich: 4,
    info: "Eine gerüstete Steinfigur mit dem Wappen der Wacht auf der Brust. Wer den Turm betritt, wird gestellt.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [25, 45] }] }, { wurf: [{ g: "wachtstein", chance: 30 }] }, { wurf: [{ g: "erz_ureisen", chance: 6 }] }, { wurf: [{ g: "@selten", chance: 100 / 64 }, { g: "@episch", chance: 100 / 512 }] }] },
  /** Grünlicht: Stufe 60, Irrlicht auf dem Turmdach, heilt Turmwächter in der Nähe */
  gruenlicht: { name: "Grünlicht", stufe: 60, bild: "img/gegner/irrlicht.jpg", hoehe: 90, lp: 60 /* #150: 90 → 60, auf dem Dach mit dem Turmwächter zusammen (D2, Heldenlevel 45) */, tempo: 3.0, angriffswert: { nah: 0, fern: 0, magie: 60 }, abwehr: { nah: 60, fern: 40, magie: 80 }, r: 0.4,
    angriff: { name: "Grünes Feuer", art: "magie", schaden: [1, 10], takt: 2.5, reich: 5, aushol: 0 }, heiler: { alle: 6, anteil: 0.15, radius: 8, nur: "turmwaechter" },
    v2: { magie: 95, geschick: 30, staerke: 10, defense: 60, ticks: 5, abwehr: { nah: 10, fern: -10, magie: 40 } },
    info: "Ein grünes Licht, das schwebt und flüstert. Wo es ist, stehen die Turmwächter wieder auf.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [20, 40] }] }, { wurf: [{ g: "seelenlicht", chance: 60, anzahl: [2, 5] }] }, { wurf: [{ g: "splitterkern_gruen", chance: 100 / 100 }] }, { wurf: [{ g: "gruenlicht_kern", chance: 25 }] } /* #180: handelbar, für die grüne Ladung */] },
} as Record<string, MonsterDef>);

/* ───────── Phase 8 (#58): die Fahlen Weiten und Grauwacht – Werte doku/konzepte/phase-8.md (Beute: Vorschläge des Konzepts, ohne Wachtrüstung – vorerst nicht, Entscheidung 26.11.) ───────── */
Object.assign(MONSTER, {
  /** Heidewolf: Stufe 32, im Rudel (offene Heide) */
  heidewolf: { name: "Heidewolf", stufe: 32, bild: "img/echtzeit/bandit.webp", hoehe: 80, lp: 45, tempo: 4.4, angriffswert: { nah: 30, fern: 0, magie: 0 }, abwehr: { nah: 25, fern: 20, magie: 20 }, r: 0.45,
    angriff: { name: "Sprungbiss", art: "nah", schaden: [1, 6], takt: 2, reich: 1.4, aushol: 0 },
    v2: { staerke: 50, geschick: 35, defense: 25, magie: 5, ticks: 4, abwehr: { nah: 5, fern: 0, magie: 0 } }, aggroReich: 6,
    info: "Ein grauer Wolf der Heide, mager und zäh. Wo einer heult, antworten drei.",
    drops: [{ wurf: [{ g: "splitter", chance: 80, anzahl: [6, 14] }] }, { wurf: [{ g: "wolfsfell", chance: 50 }] }, { wurf: [{ g: "wolfsfleisch", chance: 40 }] }] },
  /** Rudelführer: Stufe 36, führt das Rudel (E1) */
  rudelfuehrer: { name: "Rudelführer", stufe: 36, bild: "img/echtzeit/bandit.webp", hoehe: 95, lp: 80, tempo: 4.4, angriffswert: { nah: 40, fern: 0, magie: 0 }, abwehr: { nah: 35, fern: 30, magie: 25 }, r: 0.5,
    angriff: { name: "Reißen", art: "nah", schaden: [1, 8], takt: 2, reich: 1.5, aushol: 0 },
    v2: { staerke: 70, geschick: 45, defense: 35, magie: 5, ticks: 4, abwehr: { nah: 10, fern: 5, magie: 0 } }, aggroReich: 6,
    info: "Der größte Wolf der Heide, das Fell grau wie Asche. Er heult – und das Rudel kommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [20, 40] }] }, { wurf: [{ g: "leder_gehaertet", chance: 30, anzahl: [1, 2] }] }, { wurf: [{ g: "@selten", chance: 100 / 64 }] }] },
  /** Wiedergänger: Stufe 38, langsam und zäh; friedlich, solange die Glocke läutet (shared/weltereignisse.ts) */
  wiedergaenger: { name: "Wiedergänger", stufe: 38, bild: "img/gegner/moorleiche.jpg", hoehe: 118, lp: 110, tempo: 1.4, angriffswert: { nah: 35, fern: 0, magie: 0 }, abwehr: { nah: 40, fern: 45, magie: 20 }, r: 0.45, untot: true,
    angriff: { name: "Rostklinge", art: "nah", schaden: [1, 8], takt: 3, reich: 1.6, aushol: 0 }, friedlichBei: "glocke_laeutet",
    v2: { staerke: 70, geschick: 40, defense: 40, magie: 10, ticks: 6, abwehr: { nah: 15, fern: 25, magie: -10 } }, aggroReich: 4,
    info: "Ein Toter in rostiger Wachtrüstung. Er geht, als hätte er noch einen Befehl. Wenn die Glocke von Grauwacht schlägt, bleibt er stehen und lauscht.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [8, 18] }] }, { wurf: [{ g: "seelenlicht", chance: 15 }] }, { wurf: [{ g: "@selten", chance: 100 / 256 }] }, ...ABWEHRSCHUHE] },
  /** Deserteur mit Schwert: Stufe 42, flieht zum Lager (Grenzposten) */
  deserteur_schwert: { name: "Deserteur", stufe: 42, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 85, tempo: 3.2, angriffswert: { nah: 45, fern: 0, magie: 0 }, abwehr: { nah: 45, fern: 40, magie: 30 }, r: 0.4, fliehen: 0.25,
    angriff: { name: "Wachtschwert", art: "nah", schaden: [1, 9], takt: 2.5, reich: 1.6, aushol: 0 },
    v2: { staerke: 80, geschick: 55, defense: 45, magie: 10, ticks: 5, abwehr: { nah: 20, fern: 15, magie: 0 } },
    info: "Ein Wachtmann in grauem Wappenrock, das Wappen abgerissen. Er hat die Wacht verlassen – und verteidigt jetzt nur noch sich selbst.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [10, 22] }] }, { wurf: [{ g: "barren_eisen", chance: 15 }] }, { wurf: [{ g: "heiltrank", chance: 8 }] }, { wurf: [{ g: "@selten:Schwert", chance: 100 / 128 }] }, ...WACHT_AMULETT] },
  /** Deserteur mit Armbrust: Stufe 44, Fernkampf */
  deserteur_armbrust: { name: "Deserteur", stufe: 44, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 75, tempo: 3.0, angriffswert: { nah: 10, fern: 50, magie: 0 }, abwehr: { nah: 35, fern: 45, magie: 30 }, r: 0.4,
    angriff: { name: "Bolzen", art: "fern", schaden: [1, 10], takt: 3, reich: 6, aushol: 0 },
    v2: { fernkampf: 90, geschick: 30, staerke: 20, defense: 40, magie: 10, ticks: 6, abwehr: { nah: 5, fern: 20, magie: 0 } },
    info: "Ein Wachtmann mit schwerer Armbrust. Er lädt langsam – aber er trifft.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [10, 22] }] }, { wurf: [{ g: "barren_eisen", chance: 15 }] }, { wurf: [{ g: "heiltrank", chance: 8 }] }, { wurf: [{ g: "@selten:Armbrust", chance: 100 / 128 }] }, ...WACHT_AMULETT] },
  /** Tjark Sölde: Anführer der Deserteure (E3, „besiegen“) – wie Rotmantel: Rundumschlag, ruft seine Leute, trinkt */
  tjark: { name: "Tjark Sölde", stufe: 46, bild: "img/echtzeit/bandit.webp", hoehe: 104, lp: 220, tempo: 3.2, angriffswert: { nah: 55, fern: 0, magie: 0 }, abwehr: { nah: 55, fern: 50, magie: 35 }, r: 0.5, boss: true, wiederkehr: 600,
    angriff: { name: "Zweihänder", art: "nah", schaden: [1, 13], takt: 3, reich: 1.9, aushol: 0 },
    v2: { staerke: 95, geschick: 60, defense: 55, magie: 15, staerkeBonus: 6, ticks: 6, abwehr: { nah: -5, fern: 35, magie: 30 } /* #178: leichte Söldnerrüstung – schwach gegen Nahkampf */ },
    info: "Der Anführer der Deserteure. Einst ein guter Wachtmann, sagen sie in Grauwacht.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [120, 220] }] }, { wurf: [{ g: "wachtstein", chance: 60, anzahl: [2, 4] }] }, { wurf: [{ g: "@selten", chance: 10 }, { g: "@episch", chance: 1 }] }] },
  /** Grabwächter: Stufe 48, Steinfigur der Grabkammern, Rundumschlag mit Ansage */
  grabwaechter: { name: "Grabwächter", stufe: 48, bild: "img/echtzeit/bandit.webp", hoehe: 135, lp: 105, tempo: 2.0, angriffswert: { nah: 50, fern: 0, magie: 0 }, abwehr: { nah: 75, fern: 65, magie: 40 }, r: 0.55,
    angriff: { name: "Steinspeer", art: "nah", schaden: [1, 11], takt: 3, reich: 1.9, aushol: 0 }, spezial: { name: "Rundumschlag", laden: 1, alle: 10, radius: 2.2, reich: 2, schaden: [7, 12], art: "nah" },
    v2: { staerke: 90, geschick: 55, defense: 75, magie: 15, ticks: 6, abwehr: { nah: 35, fern: 30, magie: -5 } }, aggroReich: 4,
    info: "Eine Steinfigur am Eingang einer Grabkammer. Sie hält Wache, seit es keine Wacht mehr gibt.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [18, 35] }] }, { wurf: [{ g: "wachtstein", chance: 25 }] }, { wurf: [{ g: "erz_schwarzeisen", chance: 10, anzahl: [1, 2] }] }, { wurf: [{ g: "@selten", chance: 100 / 80 }] }] },
  /** Der Graue Hauptmann: Mini-Boss, Stufe 52, Geist in Wachtrüstung (Gruft, Instanz – shared/bosse.ts) */
  grauer_hauptmann: { name: "Der Graue Hauptmann", stufe: 52, bild: "img/echtzeit/bandit.webp", hoehe: 135, lp: 260, tempo: 3.0, angriffswert: { nah: 60, fern: 0, magie: 0 }, abwehr: { nah: 60, fern: 55, magie: 45 }, r: 0.55, untot: true, boss: true, wiederkehr: 600,
    angriff: { name: "Glefe", art: "nah", schaden: [1, 15], takt: 2.5, reich: 1.9, aushol: 0 },
    v2: { staerke: 100, geschick: 70, defense: 60, magie: 40, staerkeBonus: 30, ticks: 5, abwehr: { nah: 30, fern: 30, magie: -5 } /* #178: schwach gegen Magie */ },
    info: "Der letzte Hauptmann von Grauwacht. Er hat seine Wacht nie beendet – und lässt die Toten nicht ruhen.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [150, 300] }] }, { wurf: [{ g: "wachtstein", chance: 100, anzahl: [2, 4] }] }, { wurf: [{ g: "seelenlicht", chance: 40, anzahl: [3, 6] }] }, { wurf: [{ g: "@selten", chance: 100 / 12 }, { g: "@episch", chance: 100 / 48 }, { g: "@legendaer", chance: 100 / 600 }] }] },
} as Record<string, MonsterDef>);

/* ───────── Phase 9 (#86): die Glutsande und Glutbrunn – Werte doku/konzepte/phase-9.md (Beute: Vorschläge des Konzepts, beute.md folgt) ───────── */
Object.assign(MONSTER, {
  /** Sandkriecher: Stufe 42, liegt eingegraben und taucht mit Ansage-Feld unter dem Helden auf (Dünen) */
  sandkriecher: { name: "Sandkriecher", stufe: 42, bild: "img/echtzeit/bandit.webp", hoehe: 80, lp: 90, tempo: 2.6, angriffswert: { nah: 45, fern: 0, magie: 0 }, abwehr: { nah: 50, fern: 45, magie: 30 }, r: 0.55,
    angriff: { name: "Kieferbiss", art: "nah", schaden: [1, 9], takt: 2.5, reich: 1.6, aushol: 0 }, eingegraben: { weit: 3, schaden: [6, 12], name: "Der Sand bebt" },
    v2: { staerke: 80, geschick: 50, defense: 50, magie: 10, ticks: 5, abwehr: { nah: 20, fern: 15, magie: 0 } },
    info: "Ein Wurm aus Panzerplatten, so lang wie ein Wagen. Man sieht ihn erst, wenn der Sand unter den Füßen nachgibt.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [10, 20] }] }, { wurf: [{ g: "chitin", chance: 40 }] }, { wurf: [{ g: "salz", chance: 20, anzahl: [1, 3] }] }] },
  /** Glutskorpion: Stufe 48, Gift (Schaden über Zeit), Salzpfanne und Kanal */
  glutskorpion: { name: "Glutskorpion", stufe: 48, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 95, tempo: 3.0, angriffswert: { nah: 50, fern: 0, magie: 0 }, abwehr: { nah: 60, fern: 55, magie: 35 }, r: 0.5,
    angriff: { name: "Stachel", art: "nah", schaden: [1, 10], takt: 2.5, reich: 1.5, aushol: 0 }, gift: { chance: 0.3, jeSek: 1, dauer: 8 },
    v2: { staerke: 85, geschick: 60, defense: 60, magie: 10, ticks: 5, abwehr: { nah: 25, fern: 20, magie: 0 } },
    info: "Ein Skorpion mit glühendem Stachel. Wen er trifft, dem brennt das Gift noch lange in den Adern.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [14, 28] }] }, { wurf: [{ g: "giftdruese", chance: 30 }] }, { wurf: [{ g: "salz", chance: 25, anzahl: [1, 3] }] }, { wurf: [{ g: "@selten", chance: 100 / 200 }] }] },
  /** Karawanenräuber mit Säbel: Stufe 50, wie Banditen, flieht (Kanal-Lager) */
  karawanenraeuber_saebel: { name: "Karawanenräuber", stufe: 50, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 95, tempo: 3.4, angriffswert: { nah: 55, fern: 0, magie: 0 }, abwehr: { nah: 50, fern: 45, magie: 30 }, r: 0.4, fliehen: 0.25,
    angriff: { name: "Säbel", art: "nah", schaden: [1, 11], takt: 2, reich: 1.6, aushol: 0 },
    v2: { staerke: 95, geschick: 70, defense: 50, magie: 10, ticks: 4, abwehr: { nah: 20, fern: 15, magie: 0 } },
    info: "Ein Räuber in Tüchern gegen den Sand, mit krummem Säbel. Wer die Karawanen überfällt, kennt keine Gnade – und läuft, wenn es eng wird.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [15, 30] }] }, { wurf: [{ g: "barren_splittereisen", chance: 12 }] }, { wurf: [{ g: "fisch_glutwels_roh", chance: 10 }] }, { wurf: [{ g: "@selten:Schwert", chance: 100 / 96 }, { g: "@episch:Schwert", chance: 100 / 800 }] }] },
  /** Karawanenräuber mit Bogen: Stufe 52, Fernkampf */
  karawanenraeuber_bogen: { name: "Karawanenräuber", stufe: 52, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 85, tempo: 3.2, angriffswert: { nah: 10, fern: 55, magie: 0 }, abwehr: { nah: 40, fern: 50, magie: 30 }, r: 0.4, fliehen: 0.25,
    angriff: { name: "Wüstenbogen", art: "fern", schaden: [1, 11], takt: 2, reich: 6, aushol: 0 },
    v2: { fernkampf: 100, geschick: 40, staerke: 20, defense: 45, magie: 10, ticks: 4, abwehr: { nah: 5, fern: 20, magie: 0 } },
    info: "Ein Räuber mit Kurzbogen, das Gesicht hinter Tüchern. Er schießt aus dem Schatten der Kanalmauer.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [15, 30] }] }, { wurf: [{ g: "barren_splittereisen", chance: 12 }] }, { wurf: [{ g: "fisch_glutwels_roh", chance: 10 }] }, { wurf: [{ g: "@selten:Bogen", chance: 100 / 96 }, { g: "@episch:Bogen", chance: 100 / 800 }] }] },
  /** Glutgeist: Stufe 56, Magie, flackert (kurz unangreifbar) – Tempel, nachts in den Dünen */
  glutgeist: { name: "Glutgeist", stufe: 56, bild: "img/gegner/irrlicht.jpg", hoehe: 110, lp: 85, tempo: 3.0, angriffswert: { nah: 0, fern: 0, magie: 60 }, abwehr: { nah: 55, fern: 45, magie: 70 }, r: 0.45,
    angriff: { name: "Glutstrahl", art: "magie", schaden: [1, 12], takt: 2.5, reich: 5, aushol: 0 }, flackern: { alle: 7, dauer: 1.5 },
    v2: { magie: 100, geschick: 30, staerke: 10, defense: 55, ticks: 5, abwehr: { nah: 10, fern: -5, magie: 35 } },
    info: "Eine Gestalt aus Hitze und Licht. Sie flackert – und für einen Atemzug ist da nichts, was man treffen könnte.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [20, 40] }] }, { wurf: [{ g: "seelenlicht", chance: 40, anzahl: [2, 4] }] }, { wurf: [{ g: "erz_ureisen", chance: 6 }] }, { wurf: [{ g: "@selten", chance: 100 / 120 }] }] },
  /** Die Sandmutter: Mini-Boss, Stufe 60, riesiger Sandkriecher – gräbt sich ein, Ansage-Felder (Kammer im Tempel, Instanz) */
  sandmutter: { name: "Die Sandmutter", stufe: 60, bild: "img/echtzeit/bandit.webp", hoehe: 150, lp: 320, tempo: 2.6, angriffswert: { nah: 65, fern: 0, magie: 0 }, abwehr: { nah: 70, fern: 60, magie: 45 }, r: 0.9, boss: true, wiederkehr: 600,
    angriff: { name: "Kieferbiss", art: "nah", schaden: [1, 16], takt: 2.5, reich: 2.2, aushol: 0 },
    v2: { staerke: 110, geschick: 75, defense: 70, magie: 20, staerkeBonus: 30, ticks: 5, abwehr: { nah: 40, fern: -5, magie: 30 } /* #178: schwach gegen Fernkampf */ },
    info: "Die Mutter aller Sandkriecher. Sie schläft in der Kammer unter dem Tempel – bis jemand das Auge öffnet.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [300, 600] }] }, { wurf: [{ g: "chitin", chance: 100, anzahl: [3, 6] }] }, { wurf: [{ g: "erz_ureisen", chance: 25, anzahl: [2, 4] }] }, { wurf: [{ g: "stamm_weltenbaum", chance: 10, anzahl: [1, 2] }] }, { wurf: [{ g: "@selten", chance: 100 / 10 }, { g: "@episch", chance: 100 / 40 }, { g: "@legendaer", chance: 100 / 400 }] }, { stark: true, wurf: [{ g: "glutsteinschild", chance: 100 / 60 }] } /* Glutsteinschild: nur in der starken Fassung, 1 : 100 je Sieg (Entscheidung des Nutzers) */] },
  /* ───── Phase 10 (#92): Smaragdküste, Kielmund, Klippenhöhlen (doku/konzepte/phase-10.md; Beute nach den Vorschlägen, beute.md folgt) ───── */
  /** Strandkrabbe: Stufe 22, Panzer (stark gegen Nahkampf), Strände und Wrack */
  strandkrabbe: { name: "Strandkrabbe", stufe: 22, bild: "img/echtzeit/bandit.webp", hoehe: 55, lp: 32, tempo: 2.8, angriffswert: { nah: 22, fern: 0, magie: 0 }, abwehr: { nah: 30, fern: 15, magie: 10 }, r: 0.4,
    angriff: { name: "Zwicken", art: "nah", schaden: [1, 4], takt: 2, reich: 1.3, aushol: 0 },
    v2: { staerke: 26, geschick: 22, defense: 30, magie: 1, ticks: 4, abwehr: { nah: 15, fern: 5, magie: -10 } },
    info: "Eine Krabbe so groß wie ein Schild. Am Strand rennen sie seitwärts davon – bis eine zurückzwickt.",
    drops: [{ wurf: [{ g: "splitter", chance: 70, anzahl: [3, 8] }] }, { wurf: [{ g: "krebsschere", chance: 40 }] }, { wurf: [{ g: "fisch_hering_roh", chance: 20 }] }] },
  /** Riesenkrabbe: Stufe 34, Panzer, Wrack und Buchten */
  riesenkrabbe: { name: "Riesenkrabbe", stufe: 34, bild: "img/echtzeit/bandit.webp", hoehe: 85, lp: 65, tempo: 2.6, angriffswert: { nah: 35, fern: 0, magie: 0 }, abwehr: { nah: 50, fern: 25, magie: 15 }, r: 0.6,
    angriff: { name: "Scherenschlag", art: "nah", schaden: [1, 7], takt: 2.5, reich: 1.5, aushol: 0 },
    v2: { staerke: 45, geschick: 32, defense: 50, magie: 1, ticks: 5, abwehr: { nah: 25, fern: 10, magie: -10 } },
    info: "Seepocken und Tang auf dem Panzer – die hier ist älter als das Wrack, unter dem sie wohnt.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [6, 14] }] }, { wurf: [{ g: "krebsschere", chance: 40 }] }, { wurf: [{ g: "fisch_hering_roh", chance: 20 }] }, { wurf: [{ g: "@selten", chance: 100 / 400 }] }] },
  /** Seevogel: Stufe 26, Sturzflug von den Klippen (wie der Moorrabe), schwach gegen Fernkampf */
  seevogel: { name: "Seevogel", stufe: 26, bild: "img/echtzeit/bandit.webp", hoehe: 75, lp: 30, tempo: 4.6, angriffswert: { nah: 26, fern: 0, magie: 0 }, abwehr: { nah: 20, fern: 10, magie: 20 }, r: 0.4,
    angriff: { name: "Sturzflug", art: "nah", schaden: [1, 5], takt: 2, reich: 1.4, aushol: 0 },
    v2: { geschick: 30, staerke: 32, defense: 18, magie: 5, ticks: 4, abwehr: { nah: 0, fern: -10, magie: 5 } }, aggroReich: 6,
    info: "Eine Möwe mit der Spannweite eines Mannes. Sie stößt herab, wo jemand ihren Klippen zu nahe kommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 60, anzahl: [2, 6] }] }, { wurf: [{ g: "federn", chance: 50, anzahl: [1, 3] }] }] },
  /** Strandräuber mit Säbel: Stufe 30, wie Banditen, Wrack und Klippenhöhlen (G1, G3) */
  strandraeuber_saebel: { name: "Strandräuber", stufe: 30, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 52, tempo: 3.2, angriffswert: { nah: 32, fern: 0, magie: 0 }, abwehr: { nah: 28, fern: 26, magie: 20 }, r: 0.4,
    angriff: { name: "Säbelhieb", art: "nah", schaden: [1, 6], takt: 2.4, reich: 1.5, aushol: 0 },
    v2: { staerke: 40, geschick: 36, defense: 28, magie: 5, ticks: 4, abwehr: { nah: 10, fern: 5, magie: 0 } },
    info: "Was das Meer anspült, gehört ihnen – und was die Straße bringt, nehmen sie sich.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [6, 15] }] }, { wurf: [{ g: "stamm_eibe", chance: 15 }] }, { wurf: [{ g: "erz_kupfer", chance: 8 }, { g: "erz_eisen", chance: 7 }] }, { wurf: [{ g: "@selten:Schwert", chance: 100 / 160 }] }] },
  /** Strandräuber mit Armbrust: Stufe 32, Fernkampf */
  strandraeuber_armbrust: { name: "Strandräuber", stufe: 32, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 48, tempo: 3.0, angriffswert: { nah: 10, fern: 36, magie: 0 }, abwehr: { nah: 24, fern: 32, magie: 20 }, r: 0.4,
    angriff: { name: "Bolzen", art: "fern", schaden: [1, 7], takt: 3, reich: 6, aushol: 0 },
    v2: { fernkampf: 55, geschick: 25, staerke: 15, defense: 28, magie: 5, ticks: 6, abwehr: { nah: 0, fern: 15, magie: 0 } },
    info: "Er hockt hinter Treibholz und wartet, bis jemand den Kopf hebt.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [6, 15] }] }, { wurf: [{ g: "stamm_eibe", chance: 15 }] }, { wurf: [{ g: "erz_kupfer", chance: 8 }, { g: "erz_eisen", chance: 7 }] }, { wurf: [{ g: "@selten:Armbrust", chance: 100 / 160 }] }] },
  /** Mangrovenlurch: Stufe 38, leichtes Gift, Mangroven */
  mangrovenlurch: { name: "Mangrovenlurch", stufe: 38, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 75, tempo: 2.8, angriffswert: { nah: 40, fern: 0, magie: 0 }, abwehr: { nah: 35, fern: 30, magie: 25 }, r: 0.55,
    angriff: { name: "Schnappen", art: "nah", schaden: [1, 8], takt: 2.5, reich: 1.5, aushol: 0 }, gift: { chance: 0.2, jeSek: 1, dauer: 5 },
    v2: { staerke: 55, geschick: 40, defense: 35, magie: 5, ticks: 5, abwehr: { nah: 10, fern: 5, magie: 0 } },
    info: "Ein Lurch, halb so lang wie ein Boot, schleimig und still. Sein Biss brennt noch lange nach.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [8, 18] }] }, { wurf: [{ g: "fisch_seeaal_roh", chance: 15 }] }, { wurf: [{ g: "@selten", chance: 100 / 200 }] }] },
  /** Der Wrackkapitän: Stufe 40, Geist, Mini-Boss in der Kajüte (Instanz wrack_kajuete, G3); ruft Strandräuber */
  wrackkapitaen: { name: "Der Wrackkapitän", stufe: 40, bild: "img/echtzeit/bandit.webp", hoehe: 130, lp: 200, tempo: 3.0, angriffswert: { nah: 48, fern: 0, magie: 0 }, abwehr: { nah: 45, fern: 40, magie: 35 }, r: 0.5, untot: true, boss: true, wiederkehr: 600,
    angriff: { name: "Geistersäbel", art: "nah", schaden: [1, 12], takt: 2.5, reich: 1.7, aushol: 0 },
    v2: { staerke: 75, geschick: 55, defense: 45, magie: 30, staerkeBonus: 20, ticks: 5, abwehr: { nah: 30, fern: 30, magie: -5 } /* #178: schwach gegen Magie */ },
    info: "Der Kapitän des Wracks. Er ist mit seinem Schiff untergegangen – und hat es nie verlassen.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [120, 250] }] }, { wurf: [{ g: "fisch_seeaal_roh", chance: 50, anzahl: [2, 4] }] }, { wurf: [{ g: "barren_eisen", chance: 30, anzahl: [3, 6] }] }, { wurf: [{ g: "@selten", chance: 100 / 12 }, { g: "@episch", chance: 100 / 60 }] }] },
  /* ───── Süden (#126, doku/konzepte/sueden.md): Heckenhof bis Lehmfurt, Stufe 2–30; Beute nach beute.md (nur Fleisch neu) ───── */
  /** Feldhase: Stufe 3, Heckenhof-Felder, Hasenfleisch für den Hasenbraten (S1) */
  feldhase: { name: "Feldhase", stufe: 3, bild: "img/echtzeit/bandit.webp", hoehe: 40, lp: 8, tempo: 3.6, angriffswert: { nah: 3, fern: 0, magie: 0 }, abwehr: { nah: 3, fern: 2, magie: 2 }, r: 0.3, aggressiv: false,
    angriff: { name: "Tritt", art: "nah", schaden: [0, 1], takt: 2.4, reich: 1.2, aushol: 0 },
    v2: { geschick: 3, staerke: 3, defense: 2, magie: 1, ticks: 4, abwehr: { nah: 0, fern: 0, magie: 0 } },
    info: "Ein brauner Feldhase. Er duckt sich in die Furche – bis man zu nah kommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 40, anzahl: [1, 2] }] }, { wurf: [{ g: "hasenfleisch", chance: 100 }] }] },
  /** Krähenschwarm: Stufe 4, stiehlt Saat (S1), fliegt wie der Moorrabe */
  kraehenschwarm: { name: "Krähenschwarm", stufe: 4, bild: "img/echtzeit/bandit.webp", hoehe: 60, lp: 10, tempo: 4.0, angriffswert: { nah: 4, fern: 0, magie: 0 }, abwehr: { nah: 3, fern: 1, magie: 3 }, r: 0.35,
    angriff: { name: "Hacken", art: "nah", schaden: [1, 2], takt: 2, reich: 1.3, aushol: 0 },
    v2: { geschick: 4, staerke: 4, defense: 3, magie: 1, ticks: 4, abwehr: { nah: 0, fern: -5, magie: 0 } }, aggroReich: 4,
    info: "Ein Dutzend schwarze Krähen, die aufflattern und gleich wieder landen. Auf den Feldern des Heckenhofs bleibt kein Korn liegen.",
    drops: [{ wurf: [{ g: "splitter", chance: 50, anzahl: [1, 3] }] }, { wurf: [{ g: "federn", chance: 30 }] }] },
  /** Wildbienen-Schwarm: Stufe 8, greift nur an, wer den Stöcken zu nah kommt */
  wildbienen_schwarm: { name: "Wildbienen-Schwarm", stufe: 8, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 14, tempo: 3.4, angriffswert: { nah: 9, fern: 0, magie: 0 }, abwehr: { nah: 10, fern: 4, magie: 6 }, r: 0.4,
    angriff: { name: "Stiche", art: "nah", schaden: [1, 3], takt: 2, reich: 1.3, aushol: 0 },
    v2: { geschick: 10, staerke: 8, defense: 6, magie: 1, ticks: 4, abwehr: { nah: 10, fern: -5, magie: 0 } }, aggroReich: 2,
    info: "Eine summende Wolke über der Wiese. Wer die Stöcke in Ruhe lässt, den lassen sie in Ruhe.",
    drops: [{ wurf: [{ g: "splitter", chance: 60, anzahl: [2, 4] }] }] },
  /** Schilfkröte: Stufe 12, langsam und zäh – Trainingsgegner wie der Mooshocker (Schilfsee) */
  schilfkroete: { name: "Schilfkröte", stufe: 12, bild: "img/echtzeit/bandit.webp", hoehe: 55, lp: 45, tempo: 1.4, angriffswert: { nah: 10, fern: 0, magie: 0 }, abwehr: { nah: 20, fern: 15, magie: 8 }, r: 0.45, aggressiv: false,
    angriff: { name: "Kopfstoß", art: "nah", schaden: [1, 2], takt: 3, reich: 1.4, aushol: 0 },
    v2: { geschick: 8, staerke: 10, defense: 22, magie: 1, angriffBonus: -20, ticks: 6, abwehr: { nah: 15, fern: 10, magie: -5 } },
    info: "Eine Kröte mit einem Panzer aus Schlick und Schilf. Sie hat keine Eile – und hält viel aus.",
    drops: [{ wurf: [{ g: "splitter", chance: 70, anzahl: [3, 6] }] }, { wurf: [{ g: "wurm", chance: 25, anzahl: [1, 3] }] }] },
  /** Fuchs: Stufe 14, Erlengrund-Wald */
  fuchs: { name: "Fuchs", stufe: 14, bild: "img/echtzeit/bandit.webp", hoehe: 50, lp: 24, tempo: 4.0, angriffswert: { nah: 14, fern: 0, magie: 0 }, abwehr: { nah: 10, fern: 8, magie: 8 }, r: 0.35,
    angriff: { name: "Biss", art: "nah", schaden: [1, 3], takt: 2, reich: 1.3, aushol: 0 },
    v2: { geschick: 16, staerke: 14, defense: 10, magie: 1, ticks: 4, abwehr: { nah: 0, fern: 0, magie: 0 } }, aggroReich: 4,
    info: "Ein roter Fuchs, schlau und schnell. Er beißt lieber zuerst.",
    drops: [{ wurf: [{ g: "splitter", chance: 75, anzahl: [3, 7] }] }, { wurf: [{ g: "leder_rau", chance: 20 }] }] },
  /** Wildschwein: Stufe 18, Erlengrund-Wald, Wildschweinfleisch */
  wildschwein: { name: "Wildschwein", stufe: 18, bild: "img/echtzeit/bandit.webp", hoehe: 70, lp: 38, tempo: 3.4, angriffswert: { nah: 18, fern: 0, magie: 0 }, abwehr: { nah: 16, fern: 12, magie: 10 }, r: 0.5,
    angriff: { name: "Hauer", art: "nah", schaden: [1, 4], takt: 2.4, reich: 1.4, aushol: 0 },
    v2: { staerke: 22, geschick: 16, defense: 16, magie: 1, ticks: 5, abwehr: { nah: 5, fern: 0, magie: 0 } }, aggroReich: 4,
    info: "Ein borstiger Keiler mit gelben Hauern. Er bricht durchs Unterholz wie ein Karren.",
    drops: [{ wurf: [{ g: "splitter", chance: 80, anzahl: [4, 9] }] }, { wurf: [{ g: "wildschweinfleisch", chance: 70 }] }, { wurf: [{ g: "leder_rau", chance: 20 }] }] },
  /** Wegelagerer mit Knüppel: Stufe 20, Südstraße, flieht */
  wegelagerer_knueppel: { name: "Wegelagerer", stufe: 20, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 40, tempo: 3.0, angriffswert: { nah: 20, fern: 0, magie: 0 }, abwehr: { nah: 18, fern: 16, magie: 12 }, r: 0.4, fliehen: 0.25,
    angriff: { name: "Knüppel", art: "nah", schaden: [1, 4], takt: 2.4, reich: 1.5, aushol: 0 },
    v2: { staerke: 24, geschick: 20, defense: 18, magie: 1, ticks: 5, abwehr: { nah: 5, fern: 0, magie: 0 } },
    info: "Ein Mann mit einem Knüppel und schlechten Absichten. Wenn es eng wird, ist er schneller weg als gekommen.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [5, 11] }] }, { wurf: [{ g: "brot", chance: 15 }, { g: "kleiner_heiltrank", chance: 8 }] }, { wurf: [{ g: "@selten", chance: 100 / 256 }] }] },
  /** Wegelagerer mit Schleuder: Stufe 22, Fernkampf, flieht */
  wegelagerer_schleuder: { name: "Wegelagerer", stufe: 22, bild: "img/echtzeit/bandit.webp", hoehe: 96, lp: 36, tempo: 3.0, angriffswert: { nah: 6, fern: 22, magie: 0 }, abwehr: { nah: 14, fern: 20, magie: 12 }, r: 0.4, fliehen: 0.25,
    angriff: { name: "Schleuderstein", art: "fern", schaden: [1, 4], takt: 2.6, reich: 5, aushol: 0 },
    v2: { fernkampf: 28, geschick: 15, staerke: 10, defense: 16, magie: 1, ticks: 5, abwehr: { nah: 0, fern: 5, magie: 0 } },
    info: "Er wirft Steine aus dem Gebüsch und rennt, sobald jemand auf ihn zukommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [5, 11] }] }, { wurf: [{ g: "brot", chance: 15 }, { g: "kleiner_heiltrank", chance: 8 }] }, { wurf: [{ g: "@selten:Bogen", chance: 100 / 256 }] }] },
  /** Steinschlucker: Stufe 26, kleiner Golem, eigene Familie „stein“ (Steinbruch Lehmfurt) */
  steinschlucker: { name: "Steinschlucker", familie: "stein", stufe: 26, bild: "img/echtzeit/bandit.webp", hoehe: 100, lp: 60, tempo: 1.8, angriffswert: { nah: 26, fern: 0, magie: 0 }, abwehr: { nah: 32, fern: 28, magie: 12 }, r: 0.55,
    angriff: { name: "Faustschlag", art: "nah", schaden: [1, 5], takt: 3, reich: 1.6, aushol: 0 }, anfaellig: "wucht",
    v2: { staerke: 32, geschick: 18, defense: 32, magie: 5, ticks: 6, abwehr: { nah: 20, fern: 15, magie: -10 } },
    info: "Ein Klumpen aus Lehm und Bruchstein, der Erz frisst. Schläge mit Wucht bringen ihn ins Wanken.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [6, 14] }] }, { wurf: [{ g: "erz_kupfer", chance: 15, anzahl: [1, 2] }, { g: "erz_eisen", chance: 12, anzahl: [1, 2] }, { g: "erz_schwarzeisen", chance: 4 }] }, { wurf: [{ g: "@selten", chance: 100 / 200 }] }] },
  /** Der Graupelz: Stufe 30, Alpha-Wolf (Mini-Gegner, kein Boss), mit zwei Wölfen in der Waldsenke; kommt nur alle 15 Minuten wieder (S8) */
  graupelz: { name: "Der Graupelz", stufe: 30, bild: "img/echtzeit/bandit.webp", hoehe: 95, lp: 110, tempo: 4.2, angriffswert: { nah: 32, fern: 0, magie: 0 }, abwehr: { nah: 28, fern: 24, magie: 20 }, r: 0.55, wiederkehr: 900,
    angriff: { name: "Reißen", art: "nah", schaden: [1, 7], takt: 2.2, reich: 1.5, aushol: 0 },
    v2: { staerke: 45, geschick: 38, defense: 28, magie: 5, ticks: 4, abwehr: { nah: 5, fern: 0, magie: 0 } }, aggroReich: 6,
    info: "Ein grauer Wolf, größer als die anderen, mit einer Narbe über dem Auge. Das Rudel folgt ihm.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [40, 80] }] }, { wurf: [{ g: "wolfsfleisch", chance: 100, anzahl: [1, 2] }] }, { wurf: [{ g: "wolfsfell", chance: 100 }] }, { wurf: [{ g: "@selten", chance: 100 / 24 }, { g: "@episch", chance: 100 / 240 }] }] },
  /* Tiere zur Stimmung (friedlich wie die Kuh): Schafe am Heckenhof, Enten am Schilfsee */
  schaf: { name: "Schaf", stufe: 1, bild: "img/echtzeit/bandit.webp", hoehe: 50, lp: 8, tempo: 1.4, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 1, fern: 1, magie: 1 }, r: 0.4, aggressiv: false, wiederkehr: 30,
    angriff: { name: "Stoß", art: "nah", schaden: [0, 1], takt: 3, reich: 1.3, aushol: 0 },
    v2: { geschick: 1, staerke: 1, defense: 1, magie: 1, angriffBonus: -60, ticks: 6, abwehr: { nah: 0, fern: 0, magie: 0 } },
    info: "Ein wolliges Schaf vom Heckenhof. Es kaut und schaut.", drops: [{ wurf: [{ g: "garn", chance: 30, anzahl: [1, 2] }] }] },
  ente: { name: "Ente", stufe: 1, bild: "img/echtzeit/bandit.webp", hoehe: 30, lp: 4, tempo: 2.0, angriffswert: { nah: 0, fern: 0, magie: 0 }, abwehr: { nah: 1, fern: 1, magie: 1 }, r: 0.25, aggressiv: false, wiederkehr: 30,
    angriff: { name: "Schnabel", art: "nah", schaden: [0, 1], takt: 3, reich: 1.2, aushol: 0 },
    v2: { geschick: 1, staerke: 1, defense: 1, magie: 1, angriffBonus: -60, ticks: 6, abwehr: { nah: 0, fern: 0, magie: 0 } },
    info: "Eine Ente vom Schilfsee. Sie watschelt, wohin sie will.", drops: [{ wurf: [{ g: "federn", chance: 30 }] }] },
  /* ───── Vorbereitet (#130, Modelle vom Nutzer, Figuren baut sie): zehn Gegner der Ockerlande, Hochlande, Frostkrone und des Drachenarms nach beute.md.
     Noch ohne Lager – die Gegnerplätze mit quelle „fehlt“ bleiben aus, bis Figuren die Modelle liefert und die Gebiete stehen. Neu ist nur Wildbret (Fleisch). ───── */
  steppenwolf: { name: "Steppenwolf", stufe: 46, bild: "img/echtzeit/bandit.webp", hoehe: 85, lp: 90, tempo: 4.6, angriffswert: { nah: 46, fern: 0, magie: 0 }, abwehr: { nah: 40, fern: 35, magie: 30 }, r: 0.45,
    angriff: { name: "Biss", art: "nah", schaden: [1, 9], takt: 2, reich: 1.4, aushol: 0 },
    v2: { staerke: 78, geschick: 60, defense: 42, magie: 5, ticks: 4, abwehr: { nah: 5, fern: 0, magie: 0 } }, aggroReich: 6,
    info: "Ein sandfarbener Wolf der Steppe. Sie jagen zu zweit und kreisen ihre Beute ein.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [12, 24] }] }, { wurf: [{ g: "wolfsfleisch", chance: 50 }] }, { wurf: [{ g: "wolfsfell", chance: 40 }] }, { wurf: [{ g: "@selten", chance: 100 / 220 }] }] },
  ockerhyaene: { name: "Ockerhyäne", stufe: 50, bild: "img/echtzeit/bandit.webp", hoehe: 80, lp: 100, tempo: 4.2, angriffswert: { nah: 50, fern: 0, magie: 0 }, abwehr: { nah: 45, fern: 38, magie: 32 }, r: 0.45,
    angriff: { name: "Zerren", art: "nah", schaden: [1, 10], takt: 2.2, reich: 1.4, aushol: 0 }, gift: { chance: 0.15, jeSek: 1, dauer: 5 },
    v2: { staerke: 85, geschick: 62, defense: 48, magie: 5, ticks: 4, abwehr: { nah: 5, fern: 0, magie: 0 } }, aggroReich: 6,
    info: "Eine gefleckte Hyäne der Ockerlande. Ihr Biss entzündet sich, wenn man ihn nicht auswäscht.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [14, 26] }] }, { wurf: [{ g: "wildbret", chance: 40 }] }, { wurf: [{ g: "leder_gehaertet", chance: 15 }] }, { wurf: [{ g: "@selten", chance: 100 / 200 }] }] },
  hochlandwidder: { name: "Hochlandwidder", stufe: 52, bild: "img/echtzeit/bandit.webp", hoehe: 95, lp: 115, tempo: 3.6, angriffswert: { nah: 52, fern: 0, magie: 0 }, abwehr: { nah: 55, fern: 45, magie: 35 }, r: 0.5, aggressiv: false,
    angriff: { name: "Rammstoß", art: "nah", schaden: [1, 11], takt: 2.6, reich: 1.5, aushol: 0 }, anfaellig: "wucht",
    v2: { staerke: 90, geschick: 50, defense: 58, magie: 5, ticks: 5, abwehr: { nah: 15, fern: 5, magie: 0 } },
    info: "Ein Widder mit geschwungenen Hörnern. Er lässt einen in Ruhe – bis man ihm zu nahe kommt.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [14, 26] }] }, { wurf: [{ g: "wildbret", chance: 70 }] }, { wurf: [{ g: "garn", chance: 40, anzahl: [4, 10] }] }, { wurf: [{ g: "@selten", chance: 100 / 220 }] }] },
  hochlandbaer: { name: "Hochlandbär", stufe: 54, bild: "img/echtzeit/bandit.webp", hoehe: 140, lp: 150, tempo: 3.2, angriffswert: { nah: 56, fern: 0, magie: 0 }, abwehr: { nah: 55, fern: 48, magie: 38 }, r: 0.7,
    angriff: { name: "Prankenhieb", art: "nah", schaden: [1, 13], takt: 2.8, reich: 1.7, aushol: 0 },
    v2: { staerke: 100, geschick: 55, defense: 58, magie: 5, ticks: 5, abwehr: { nah: 10, fern: 5, magie: 0 } }, aggroReich: 5,
    info: "Ein Bär mit silbrigem Fell. Im Hochland ist er der König, und er weiß es.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [16, 30] }] }, { wurf: [{ g: "wildbret", chance: 80, anzahl: [1, 2] }] }, { wurf: [{ g: "leder_gehaertet", chance: 25 }] }, { wurf: [{ g: "@selten", chance: 100 / 160 }] }] },
  klippenadler: { name: "Klippenadler", stufe: 56, bild: "img/echtzeit/bandit.webp", hoehe: 90, lp: 95, tempo: 5.0, angriffswert: { nah: 58, fern: 0, magie: 0 }, abwehr: { nah: 45, fern: 30, magie: 45 }, r: 0.45,
    angriff: { name: "Sturzflug", art: "nah", schaden: [1, 11], takt: 2, reich: 1.4, aushol: 0 },
    v2: { geschick: 70, staerke: 88, defense: 45, magie: 10, ticks: 4, abwehr: { nah: 0, fern: -10, magie: 5 } }, aggroReich: 7,
    info: "Ein Adler, der von den Klippen stößt. Gegen Pfeile ist er schutzlos – wenn man ihn trifft.",
    drops: [{ wurf: [{ g: "splitter", chance: 85, anzahl: [14, 28] }] }, { wurf: [{ g: "federn", chance: 60, anzahl: [2, 5] }] }, { wurf: [{ g: "@selten:Bogen", chance: 100 / 200 }] }] },
  bergtroll: { name: "Bergtroll", stufe: 58, bild: "img/echtzeit/bandit.webp", hoehe: 190, lp: 190, tempo: 2.6, angriffswert: { nah: 60, fern: 0, magie: 0 }, abwehr: { nah: 62, fern: 55, magie: 30 }, r: 0.8,
    angriff: { name: "Keulenhieb", art: "nah", schaden: [1, 15], takt: 3, reich: 1.9, aushol: 0 }, spezial: { name: "Felsbrocken", reich: 6, laden: 1.5, radius: 1.5, schaden: [8, 16], alle: 12, art: "nah" },
    v2: { staerke: 110, geschick: 45, defense: 65, magie: 5, ticks: 6, abwehr: { nah: 20, fern: 15, magie: -10 } },
    info: "Ein Troll aus Stein und Moos. Wer ihm zu lange zusieht, bekommt einen Felsbrocken.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [25, 45] }] }, { wurf: [{ g: "erz_splittereisen", chance: 20, anzahl: [1, 3] }, { g: "erz_ureisen", chance: 6 }] }, { wurf: [{ g: "@selten", chance: 100 / 80 }, { g: "@episch", chance: 100 / 600 }] }, ...TROLLZAHN_AMULETT, ...ABWEHRSCHUHE] },
  /* ───── #160 (Block H): die drei Hüter der Hochlande (Bosse nach #116, Mechaniken in shared/bosse.ts) und ihre Helfer – Dreieck aus stark und schwach (widerstand).
     Werte der starken Fassung; Stufe nach den Boss-Regeln (#175) aus den Werten (kampfwerte.ts gegnerStufe): 150–200. Die Quest-Fassung (H4) ist schwächer (QUEST_MILDE in bosse.ts). Rüstung der Stufe 70 nur in der starken Fassung: der letzte Wurf (stark) – insgesamt 1 : 75 je Sieg, welches Teil gleich verteilt (Entscheidung des Nutzers, #160). Modelle vorerst Platzhalter (#159). ───── */
  /** Grumhold: uralter Bergtroll in der Trollhalle – Steinhaut (Nahkampf −50 %), schwach gegen Magie; Stampf-Ring, Felsbrocken, bei halbem Leben zwei Felsbrocken-Wächter, die ihn heilen */
  grumhold: { name: "Grumhold", stufe: 200, bild: "img/echtzeit/bandit.webp", hoehe: 230, lp: 440, tempo: 2.4, angriffswert: { nah: 72, fern: 0, magie: 0 }, abwehr: { nah: 80, fern: 70, magie: 40 }, r: 1.0, boss: true, wiederkehr: 600, aggressiv: false, aggressivNach: { schalter: "grumhold_danach", weit: 8 } /* öffentlich nur gegen die, die H4 abgeschlossen haben */,
    angriff: { name: "Keulenhieb", art: "nah", schaden: [1, 18], takt: 3, reich: 2.2, aushol: 0 }, widerstand: { nah: 0.5, magie: 1.5 },
    v2: { staerke: 130, geschick: 85, defense: 82, magie: 20, staerkeBonus: 5 /* #175: Grundangriff höchstens ~15 % des Höchstlebens (Max Hit 15) */, ticks: 6, abwehr: { nah: 45, fern: 35, magie: -10 } },
    info: "Der älteste Troll des Erzbergs, mit Steinplatten statt Haut. Klingen prallen an ihm ab – Zauber nicht.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [400, 800] }] }, { wurf: [{ g: "erz_ureisen", chance: 40, anzahl: [2, 5] }, { g: "erz_splittereisen", chance: 60, anzahl: [3, 6] }] }, { wurf: [{ g: "@episch", chance: 100 / 20 }, { g: "@legendaer", chance: 100 / 120 }] }, { stark: true, wurf: [{ g: "steinvogt_helm", chance: 100 / 75 / 3 }, { g: "steinvogt_platte", chance: 100 / 75 / 3 }, { g: "steinvogt_beinschienen", chance: 100 / 75 / 3 }] }] },
  /** Felsbrocken-Wächter: stehen still, werfen Geröll und heilen Grumhold, bis man sie zerschlägt */
  felsbrocken_waechter: { name: "Felsbrocken-Wächter", stufe: 64, bild: "img/echtzeit/bandit.webp", hoehe: 120, lp: 90, tempo: 0, angriffswert: { nah: 0, fern: 50, magie: 0 }, abwehr: { nah: 50, fern: 50, magie: 20 }, r: 0.6,
    angriff: { name: "Geröll", art: "fern", schaden: [1, 8], takt: 3, reich: 8, aushol: 0 }, heiler: { alle: 4, anteil: 0.03, radius: 14, nur: "grumhold" },
    v2: { fernkampf: 70, defense: 60, magie: 10, ticks: 6, abwehr: { nah: 30, fern: 30, magie: -20 } },
    info: "Ein Felsbrocken mit glühenden Adern. Solange er steht, wachsen Grumhold die Platten nach.", drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [10, 20] }] }] },
  /** Die Sturmschwinge: Riesenadler auf dem Grauhorn – Wind lenkt Zauber ab (Magie −50 %), schwach gegen Fernkampf; kreist außer Nahkampf-Reichweite, Sturzflug, danach 4 s am Boden, Sturmböen schieben */
  sturmschwinge: { name: "Die Sturmschwinge", stufe: 184, bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 400, tempo: 4.5, angriffswert: { nah: 72, fern: 0, magie: 0 }, abwehr: { nah: 70, fern: 55, magie: 75 }, r: 0.9, boss: true, wiederkehr: 600, aggressiv: false, aggressivNach: { schalter: "sturmschwinge_danach", weit: 8 } /* öffentlich nur gegen die, die H4 abgeschlossen haben */,
    angriff: { name: "Krallen", art: "nah", schaden: [1, 16], takt: 2.4, reich: 1.6, aushol: 0 }, widerstand: { magie: 0.5, fern: 1.5 },
    v2: { geschick: 90, staerke: 115, defense: 72, magie: 40, staerkeBonus: 8 /* #175: Max Hit 14 */, ticks: 4, abwehr: { nah: 30, fern: -5, magie: 45 } },
    info: "Ein Adler, so groß wie eine Hütte. Wer auf dem Grauhorn steht, sieht zuerst ihren Schatten.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [400, 800] }] }, { wurf: [{ g: "federn", chance: 100, anzahl: [10, 20] }] }, { wurf: [{ g: "@episch", chance: 100 / 20 }, { g: "@legendaer", chance: 100 / 120 }] }, { stark: true, wurf: [{ g: "sturmfeder_haube", chance: 100 / 75 / 3 }, { g: "sturmfeder_wams", chance: 100 / 75 / 3 }, { g: "sturmfeder_hose", chance: 100 / 75 / 3 }] }] },
  /** Die Frostwitwe: Eismagierin in der Eishöhle am Hochpass – Eiswand (Fernkampf −50 %), schwach gegen Nahkampf; Eisfelder (verlangsamen, Erstarren), Eissplitter-Wächter, Frostnova */
  frostwitwe: { name: "Die Frostwitwe", stufe: 171, bild: "img/echtzeit/bandit.webp", hoehe: 150, lp: 380, tempo: 2.8, angriffswert: { nah: 0, fern: 0, magie: 75 }, abwehr: { nah: 55, fern: 80, magie: 80 }, r: 0.6, boss: true, wiederkehr: 600, aggressiv: false, aggressivNach: { schalter: "frostwitwe_danach", weit: 8 } /* öffentlich nur gegen die, die H4 abgeschlossen haben */,
    angriff: { name: "Eislanze", art: "magie", schaden: [1, 16], takt: 3, reich: 6, aushol: 0 }, widerstand: { fern: 0.5, nah: 1.5 },
    v2: { magie: 120, defense: 70, staerkeBonus: -16, ticks: 5, abwehr: { nah: -10, fern: 50, magie: 50 } } /* #175 Taktikerin: schwächere Grundangriffe (Max Hit 9, ~9 % des Höchstlebens) */,
    info: "Sie wartet seit dem letzten Winter, der nie zu Ende ging. Pfeile zerspringen an ihrer Eiswand – eine Klinge nicht.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [400, 800] }] }, { wurf: [{ g: "seelenlicht", chance: 80, anzahl: [3, 8] }] }, { wurf: [{ g: "@episch", chance: 100 / 20 }, { g: "@legendaer", chance: 100 / 120 }] }, { stark: true, wurf: [{ g: "frostschleier_kapuze", chance: 100 / 75 / 3 }, { g: "frostschleier_robe", chance: 100 / 75 / 3 }, { g: "frostschleier_rock", chance: 100 / 75 / 3 }] }] },
  /** Eissplitter-Wächter: kleine Eisfiguren, die die Frostwitwe ruft */
  eissplitter_waechter: { name: "Eissplitter-Wächter", stufe: 62, bild: "img/echtzeit/bandit.webp", hoehe: 110, lp: 70, tempo: 2.4, angriffswert: { nah: 55, fern: 0, magie: 0 }, abwehr: { nah: 50, fern: 50, magie: 40 }, r: 0.5,
    angriff: { name: "Eissplitter", art: "nah", schaden: [1, 10], takt: 2.5, reich: 1.5, aushol: 0 },
    v2: { geschick: 70, staerke: 85, defense: 60, ticks: 4, abwehr: { nah: 20, fern: 20, magie: 0 } },
    info: "Ein Splitter Eis mit Armen. Er zerspringt, wenn man fest genug zuschlägt.", drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [8, 16] }] }] },
  tundraelch: { name: "Tundraelch", stufe: 62, bild: "img/echtzeit/bandit.webp", hoehe: 170, lp: 170, tempo: 3.8, angriffswert: { nah: 62, fern: 0, magie: 0 }, abwehr: { nah: 60, fern: 50, magie: 40 }, r: 0.7, aggressiv: false,
    angriff: { name: "Geweih", art: "nah", schaden: [1, 14], takt: 2.6, reich: 1.8, aushol: 0 },
    v2: { staerke: 108, geschick: 60, defense: 62, magie: 5, ticks: 5, abwehr: { nah: 10, fern: 5, magie: 0 } },
    info: "Ein Elch mit einem Geweih wie ein Baum. Friedlich – solange man ihn friedlich lässt.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [18, 34] }] }, { wurf: [{ g: "wildbret", chance: 90, anzahl: [1, 3] }] }, { wurf: [{ g: "leder_gehaertet", chance: 30 }] }, { wurf: [{ g: "@selten", chance: 100 / 180 }] }] },
  frostwolf: { name: "Frostwolf", stufe: 64, bild: "img/echtzeit/bandit.webp", hoehe: 95, lp: 140, tempo: 4.8, angriffswert: { nah: 64, fern: 0, magie: 0 }, abwehr: { nah: 55, fern: 48, magie: 50 }, r: 0.5,
    angriff: { name: "Eisbiss", art: "nah", schaden: [1, 13], takt: 2, reich: 1.4, aushol: 0 },
    v2: { staerke: 112, geschick: 80, defense: 58, magie: 20, ticks: 4, abwehr: { nah: 5, fern: 0, magie: 10 } }, aggroReich: 7,
    info: "Ein weißer Wolf der Frostkrone. Sein Atem gefriert in der Luft.",
    drops: [{ wurf: [{ g: "splitter", chance: 90, anzahl: [18, 34] }] }, { wurf: [{ g: "wolfsfleisch", chance: 50 }] }, { wurf: [{ g: "wolfsfell", chance: 50 }] }, { wurf: [{ g: "seelenlicht", chance: 15, anzahl: [1, 3] }] }, { wurf: [{ g: "@selten", chance: 100 / 150 }] }] },
  drakling: { name: "Drakling", stufe: 66, bild: "img/echtzeit/bandit.webp", hoehe: 120, lp: 160, tempo: 3.6, angriffswert: { nah: 60, fern: 0, magie: 66 }, abwehr: { nah: 62, fern: 60, magie: 55 }, r: 0.6, /* Bodengegner – der Drakling fliegt nicht (Entscheidung) */
    angriff: { name: "Glutatem", art: "magie", schaden: [1, 14], takt: 2.6, reich: 4, aushol: 0 },
    v2: { staerke: 90, geschick: 60, defense: 64, magie: 115, ticks: 5, abwehr: { nah: 15, fern: 15, magie: 5 } }, aggroReich: 6,
    info: "Ein junger Drache, noch ohne Flügel, die ihn tragen. Sein Atem brennt trotzdem.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [24, 44] }] }, { wurf: [{ g: "erz_ureisen", chance: 12, anzahl: [1, 2] }] }, { wurf: [{ g: "seelenlicht", chance: 30, anzahl: [2, 4] }] }, { wurf: [{ g: "@selten", chance: 100 / 90 }, { g: "@episch", chance: 100 / 500 }] }] },
  eisgolem: { name: "Eisgolem", familie: "stein", stufe: 72, bild: "img/echtzeit/bandit.webp", hoehe: 180, lp: 230, tempo: 2.2, angriffswert: { nah: 72, fern: 0, magie: 0 }, abwehr: { nah: 75, fern: 70, magie: 40 }, r: 0.8,
    angriff: { name: "Eisfaust", art: "nah", schaden: [1, 17], takt: 3, reich: 1.8, aushol: 0 }, anfaellig: "wucht",
    v2: { staerke: 125, geschick: 40, defense: 80, magie: 10, ticks: 6, abwehr: { nah: 25, fern: 20, magie: -15 } },
    info: "Ein Golem aus blauem Eis. Hämmer und Keulen sprengen ihn, Klingen gleiten ab.",
    drops: [{ wurf: [{ g: "splitter", chance: 100, anzahl: [30, 55] }] }, { wurf: [{ g: "erz_ureisen", chance: 20, anzahl: [1, 3] }] }, { wurf: [{ g: "golemstein", chance: 40, anzahl: [1, 2] }] }, { wurf: [{ g: "@selten", chance: 100 / 70 }, { g: "@episch", chance: 100 / 400 }] }] },
} as Record<string, MonsterDef>);





/** Trefferchance aus Angriffs- und Verteidigungswert (beide würfeln 0 bis Wert, der höhere Angriffswurf trifft) */
export const trefferchance = (a: number, d: number) => (a > d ? 1 - (d + 2) / (2 * (a + 1)) : a / (2 * (d + 1)));

/* ───────── Entscheidung des Nutzers (27.11., KANON 0eeea8e8b, #175): die Stufe jedes Gegners wird aus seinen Werten errechnet (kampfwerte.ts gegnerStufe) –
   ein von Hand gesetztes stufe zählt nicht mehr, sobald der Gegner Werte (v2) hat. Nur die Anzeige; das Gleichgewicht bleibt. ───────── */
/** Stufe eines Gegners: aus seinen Werten; lp = sein Höchstleben (die Quest-Fassung eines Bosses hat weniger – Schnappschuss: max); ohne v2 die gesetzte Stufe */
export const stufeVon = (art: string, lp?: number): number => { const M = MONSTER[art]; if (!M) return 1; return M.v2 ? gegnerStufe(M.v2, lp ?? M.lp) : M.stufe ?? 1; };
/** Aggro (Entscheidung des Nutzers 02.12.): ein Gegner greift einen Helden in der offenen Welt nur von selbst an, wenn dessen Kampfstufe höchstens doppelt
 *  so hoch ist wie seine eigene Stufe. Bosse (und Instanzen, sim.ts) ausgenommen; aggressiv: false bleibt friedlich; aggroBisLevel gilt zusätzlich (strengere Grenze);
 *  die Mooshocker nach „Der stille Rain“ (aggressivNach) greifen weiter unabhängig vom Level an. Zurück: bis zu welcher Kampfstufe er von selbst angreift (0 = nie, Infinity = immer) */
export function aggroBisStufe(art: string): number { const M = MONSTER[art]; if (!M || M.aggressiv === false) return 0; if (M.boss) return Infinity;
  const os = 2 * Math.max(1, Math.round(M.stufe ?? stufeVon(art))); return M.aggroBisLevel ? Math.min(os, M.aggroBisLevel - 1) : os; }
/** Greift diese Gegnerart einen Helden dieser Kampfstufe von selbst an? */
export const aggroGegen = (art: string, heldenlevel: number): boolean => heldenlevel <= aggroBisStufe(art);
/* die gesetzte Stufe bleibt als planStufe (Stufe des Gebiets im Konzept, für die Planung und die Inhaltstests) */
/** Werkstatt-Anpassungen (shared/anpassung.ts, 18.12.): Gegnerwerte vor allem Abgeleiteten (Stufe aus v2 …); Meldungen fürs Server-Log */
export const ANPASSUNG_MELDUNGEN: AnpassungsMeldung[] = anpassungAnwenden("gegner", ANP_GEGNER, MONSTER as unknown as Record<string, unknown>);
for (const art of Object.keys(MONSTER)) { const M = MONSTER[art]; if (M.v2) { M.planStufe = M.stufe; M.stufe = stufeVon(art); } }
/* ───── Ausgabe 1: Gegnerfamilien für die Quest-Waffen (gegen: wild / untot, Quests 9d3174ba2). Hier gesetzt und nicht im Eintrag selbst –
   Werkzeuge der Welt (gegnerplaetze) und Tests lesen die Einträge als Text und erwarten „name:“ vorn. ───── */
const FAMILIEN_AUSGABE1: Record<string, string[]> = {
  wild: ["heidewolf", "steppenwolf", "rudelfuehrer", "hochlandbaer", "hochlandwidder", "ockerhyaene", "frostwolf"],
  untot: ["wiedergaenger", "grabwaechter", "grauer_hauptmann", "rabenpriester_akoluth", "rabenpriester_akoluth_speer", "oberster_rabenpriester"],
};
for (const [familie, arten] of Object.entries(FAMILIEN_AUSGABE1)) for (const art of arten) { const M = MONSTER[art] as { familie?: string } | undefined;
  if (!M) throw new Error("FAMILIEN_AUSGABE1: unbekannter Gegner " + art); M.familie = familie; }
/* ───── Ausgabe 1 (Entscheidung des Nutzers, 27.11.): Legendär und Mythisch als seltene Drops – je Kill ein eigener Wurf zusätzlich zu den bestehenden.
   Starke Gegner (Kampfstufe ≥ 100) Legendär 1:400, die drei stärksten zusätzlich Mythisch 1:1.500; mittlere (80–99) Legendär 1:600;
   Bosse (starke Fassung): die sechs mit Legendär zusätzlich Mythisch 1:400, Tjark, Wrackkapitän und Federmutter neu Legendär 1:150. Unter 80 nichts. ───── */
const LEGENDAER_DROPS: [string[], string, number, boolean?][] = [
  [["eisgolem", "bergtroll", "tundraelch", "frostwolf", "drakling", "turmwaechter", "hochlandbaer"], "@legendaer", 400],
  [["eisgolem", "bergtroll", "tundraelch"], "@mythisch", 1500],
  [["kerkermeister", "grabwaechter", "karawanenraeuber_saebel", "karawanenraeuber_bogen", "hochlandwidder", "klippenadler", "glutskorpion", "ockerhyaene", "glutgeist", "eissplitter_waechter"], "@legendaer", 600],
  [["grumhold", "sturmschwinge", "frostwitwe", "sandmutter", "oberster_rabenpriester", "grauer_hauptmann"], "@mythisch", 400, true],
  [["tjark", "wrackkapitaen", "federmutter"], "@legendaer", 150, true],
];
for (const [arten, g, eins, stark] of LEGENDAER_DROPS) for (const art of arten) { const M = MONSTER[art]; if (!M) throw new Error("LEGENDAER_DROPS: unbekannter Gegner " + art);
  (M.drops ??= []).push({ ...(stark ? { stark: true } : {}), wurf: [{ g, chance: 100 / eins }] }); }
/* ───── #226 Beutetabellen (Konzept doku/konzepte/beutetabellen.md, vom Nutzer abgesegnet 1.12.): je Gegner und Seltenheit 2–4 feste Gegenstände.
   Der allgemeine Zufallswurf („@selten“, „@episch:Bogen“ …) entfällt: jeder Platzhalter in den drops (auch aus LEGENDAER_DROPS) wird durch die Teile
   der Tabelle ersetzt – im selben Wurf, die Gesamtchance bleibt und verteilt sich gleichmäßig (1 : 256 mit 2 Teilen → je 1 : 512).
   Fehlt einem Gegner mit Platzhalter die Tabelle (oder umgekehrt), bricht das Laden ab – so rutscht kein Zufallswurf durch (Test beutetabellen). ───── */
export const BEUTE_TABELLE: Record<string, Partial<Record<"selten" | "episch" | "legendaer" | "mythisch", string[]>>> = {
  wegelagerer_schleuder: { selten: ["mondkurzbogen", "mondlangbogen"] },
  wegelagerer_knueppel: { selten: ["sternbrecher", "jaegerkapuze_selten", "jaegerhose_selten"] },
  steinschlucker: { selten: ["eisenwachthelm", "eisenbeinschienen", "sternbrecher"] },
  strandraeuber_saebel: { selten: ["eidschwert", "eiddolch"] },
  strandraeuber_armbrust: { selten: ["sternarmbrust", "jaegerkapuze_selten"] },
  riesenkrabbe: { selten: ["eisenwacht", "eisenbeinschienen", "eisenwachthelm"] },
  mangrovenlurch: { selten: ["jaegerwams_selten", "jaegerhose_selten", "magierkapuze_selten"] },
  graupelz: { selten: ["jaegerwams_selten", "jaegerhose_selten", "jaegerkapuze_selten"], episch: ["jaegerwams_episch", "jaegerkapuze_episch", "mondkurzbogen_episch"] },
  rudelfuehrer: { selten: ["jaegerkapuze_selten", "jaegerwams_selten", "mondkurzbogen"] },
  rabenpriester_akoluth: { selten: ["mondkurzbogen", "mondlangbogen", "magierkapuze_selten"], episch: ["mondkurzbogen_episch", "mondlangbogen_episch"] },
  deserteur_armbrust: { selten: ["sternarmbrust", "jaegerhose_selten"] },
  wiedergaenger: { selten: ["eidschwert", "eisenwachthelm", "eisenwacht"] },
  deserteur_schwert: { selten: ["eidschwert", "eidzweihaender", "eisenbeinschienen"] },
  steppenwolf: { selten: ["jaegerhose_selten", "jaegerkapuze_selten"] },
  rabenpriester_akoluth_speer: { selten: ["sterndorn", "magierrobe_selten"], episch: ["sterndorn_episch", "magierrock_episch"] },
  schlickkrebs: { selten: ["eisenwacht", "eisenbeinschienen", "eiddolch"] },
  splitterreiher: { selten: ["mondlangbogen", "jaegerkapuze_selten", "magierkapuze_selten"] },
  karawanenraeuber_bogen: { selten: ["mondkurzbogen", "sternarmbrust", "jaegerwams_selten"], episch: ["mondkurzbogen_episch", "sternarmbrust_episch", "jaegerhose_episch"], legendaer: ["mondkurzbogen_legendaer", "mondlangbogen_legendaer", "jaegerwams_legendaer"] },
  eissplitter_waechter: { legendaer: ["magierrobe_legendaer", "magierkapuze_legendaer", "sternenszepter_legendaer"] },
  glutgeist: { selten: ["sternenszepter", "magierrobe_selten", "magierrock_selten"], legendaer: ["sternenszepter_legendaer", "magierrock_legendaer", "magierkapuze_legendaer"] },
  ockerhyaene: { selten: ["jaegerhose_selten", "jaegerwams_selten"], legendaer: ["jaegerhose_legendaer", "jaegerkapuze_legendaer"] },
  glutskorpion: { selten: ["eiddolch", "sterndorn", "jaegerhose_selten"], legendaer: ["eiddolch_legendaer", "sterndorn_legendaer"] },
  klippenadler: { selten: ["mondlangbogen", "mondkurzbogen"], legendaer: ["mondlangbogen_legendaer", "jaegerkapuze_legendaer"] },
  hochlandwidder: { selten: ["jaegerwams_selten", "jaegerkapuze_selten", "eisenwachthelm"], legendaer: ["jaegerwams_legendaer", "jaegerhose_legendaer"] },
  karawanenraeuber_saebel: { selten: ["eidschwert", "eiddolch", "jaegerwams_selten"], episch: ["eidschwert_episch", "eiddolch_episch"], legendaer: ["eidschwert_legendaer", "eiddolch_legendaer", "jaegerhose_legendaer"] },
  kerkermeister: { selten: ["sterndorn", "eisenbeinschienen"], episch: ["sterndorn_episch", "eisenwachthelm_episch"], legendaer: ["sterndorn_legendaer", "magierrobe_legendaer", "magierrock_legendaer"] },
  grabwaechter: { selten: ["eisenwachthelm", "eisenbeinschienen", "sternbrecher"], legendaer: ["eisenwachthelm_legendaer", "eisenbeinschienen_legendaer", "sternbrecher_legendaer"] },
  federmutter: { selten: ["mondkurzbogen", "mondlangbogen", "jaegerkapuze_selten", "jaegerwams_selten"], legendaer: ["mondlangbogen_legendaer", "mondkurzbogen_legendaer", "jaegerkapuze_legendaer"] },
  hochlandbaer: { selten: ["jaegerwams_selten", "jaegerhose_selten", "eidzweihaender"], legendaer: ["jaegerwams_legendaer", "jaegerhose_legendaer", "eidzweihaender_legendaer"] },
  wrackkapitaen: { selten: ["eidschwert", "eiddolch", "sternarmbrust"], episch: ["eidschwert_episch", "sternarmbrust_episch", "jaegerkapuze_episch"], legendaer: ["eidschwert_legendaer", "sternarmbrust_legendaer", "eiddolch_legendaer"] },
  sandfuerst: { selten: ["sterndorn", "eiddolch", "jaegerwams_selten", "jaegerhose_selten"], episch: ["sterndorn_episch", "eiddolch_episch", "jaegerwams_episch"] },
  turmmeister: { selten: ["sternenszepter", "magierrobe_selten", "magierkapuze_selten", "magierrock_selten"], episch: ["sternenszepter_episch", "magierrobe_episch", "magierkapuze_episch"] },
  turmwaechter: { selten: ["sternarmbrust", "eisenwacht", "sternenszepter"], episch: ["sternarmbrust_episch", "sternenszepter_episch", "eisenwacht_episch"], legendaer: ["sternarmbrust_legendaer", "eisenwacht_legendaer", "eisenwachthelm_legendaer"] },
  frostwolf: { selten: ["jaegerkapuze_selten", "jaegerhose_selten"], legendaer: ["jaegerkapuze_legendaer", "jaegerwams_legendaer"] },
  drakling: { selten: ["eisenwacht", "eidschwert", "mondkurzbogen"], episch: ["eisenwacht_episch", "eisenbeinschienen_episch", "eidschwert_episch"], legendaer: ["eisenwacht_legendaer", "eidschwert_legendaer"] },
  tundraelch: { selten: ["jaegerwams_selten", "jaegerhose_selten"], legendaer: ["jaegerhose_legendaer", "jaegerwams_legendaer", "mondlangbogen_legendaer"], mythisch: ["jaegerwams_mythisch", "jaegerhose_mythisch", "jaegerkapuze_mythisch"] },
  bergtroll: { selten: ["sternbrecher", "eidzweihaender", "eisenbeinschienen"], episch: ["sternbrecher_episch", "eidzweihaender_episch", "eisenwacht_episch"], legendaer: ["sternbrecher_legendaer", "eidzweihaender_legendaer", "eisenbeinschienen_legendaer"], mythisch: ["sternbrecher_mythisch", "eidzweihaender_mythisch", "eisenwacht_mythisch"] },
  tjark: { selten: ["eidzweihaender", "eidschwert", "eisenwachthelm"], episch: ["eidzweihaender_episch", "eisenbeinschienen_episch", "eisenwachthelm_episch"], legendaer: ["eidzweihaender_legendaer", "eidschwert_legendaer", "eisenwachthelm_legendaer"] },
  eisgolem: { selten: ["eisenwachthelm", "eisenwacht", "eisenbeinschienen", "sternbrecher"], episch: ["eisenwachthelm_episch", "eisenwacht_episch", "eisenbeinschienen_episch"], legendaer: ["eisenwachthelm_legendaer", "eisenwacht_legendaer"], mythisch: ["eisenwachthelm_mythisch", "eisenbeinschienen_mythisch", "eisenwacht_mythisch"] },
  grauer_hauptmann: { selten: ["eidschwert", "eisenwacht", "eisenwachthelm"], episch: ["eidschwert_episch", "eisenwacht_episch", "eisenbeinschienen_episch", "eisenwachthelm_episch"], legendaer: ["eidschwert_legendaer", "eisenwacht_legendaer", "eisenbeinschienen_legendaer"], mythisch: ["eidschwert_mythisch", "eisenwacht_mythisch", "eisenwachthelm_mythisch", "eisenbeinschienen_mythisch"] },
  oberster_rabenpriester: { selten: ["sternenszepter", "magierrobe_selten", "magierkapuze_selten"], episch: ["sternenszepter_episch", "magierrobe_episch", "magierrock_episch"], legendaer: ["sternenszepter_legendaer", "magierrobe_legendaer", "magierrock_legendaer"], mythisch: ["sternenszepter_mythisch", "magierrobe_mythisch", "magierrock_mythisch", "magierkapuze_mythisch"] },
  sandmutter: { selten: ["sterndorn", "sternbrecher", "eiddolch"], episch: ["sterndorn_episch", "sternbrecher_episch", "eiddolch_episch"], legendaer: ["sterndorn_legendaer", "sternbrecher_legendaer"], mythisch: ["sterndorn_mythisch", "sternbrecher_mythisch", "eidzweihaender_mythisch", "eiddolch_mythisch"] },
  frostwitwe: { episch: ["sternenszepter_episch", "magierrobe_episch", "magierrock_episch", "magierkapuze_episch"], legendaer: ["sternenszepter_legendaer", "magierrobe_legendaer", "magierrock_legendaer", "magierkapuze_legendaer"], mythisch: ["sternenszepter_mythisch", "magierrobe_mythisch", "magierrock_mythisch", "magierkapuze_mythisch"] },
  sturmschwinge: { episch: ["mondlangbogen_episch", "mondkurzbogen_episch", "sternarmbrust_episch", "jaegerwams_episch"], legendaer: ["mondlangbogen_legendaer", "mondkurzbogen_legendaer", "sternarmbrust_legendaer", "jaegerhose_legendaer"], mythisch: ["mondlangbogen_mythisch", "mondkurzbogen_mythisch", "sternarmbrust_mythisch", "jaegerwams_mythisch"] },
  grumhold: { episch: ["eidzweihaender_episch", "sternbrecher_episch", "eisenwacht_episch", "eisenbeinschienen_episch"], legendaer: ["eidzweihaender_legendaer", "sternbrecher_legendaer", "eisenwacht_legendaer", "eisenwachthelm_legendaer"], mythisch: ["eidzweihaender_mythisch", "sternbrecher_mythisch", "eisenwacht_mythisch", "eisenbeinschienen_mythisch"] },
};
for (const [art, M] of Object.entries(MONSTER)) for (const d of M.drops || []) {
  if (!d.wurf.some((w) => w.g.startsWith("@"))) continue;
  const T = BEUTE_TABELLE[art]; if (!T) throw new Error("BEUTE_TABELLE: Platzhalter ohne Tabelle bei " + art);
  d.wurf = d.wurf.flatMap((w) => { if (!w.g.startsWith("@")) return [w]; const s = w.g.slice(1).split(":")[0] as keyof typeof T, teile = T[s];
    if (!teile || !teile.length) throw new Error(`BEUTE_TABELLE: ${art} hat keine Teile für ${s}`);
    return teile.map((g) => ({ ...w, g, chance: w.chance / teile.length })); }); }
for (const art of Object.keys(BEUTE_TABELLE)) if (!MONSTER[art]) throw new Error("BEUTE_TABELLE: unbekannter Gegner " + art);

/* Etappe 1 (Nutzer 02.12., über die Leitstelle): Schmuck nur als Drop, erst mit dem Etappe-1-Schalter.
   Bernsteinamulett (T1) vom Banditen-Späher, Rabenanhänger (T50) von den Akoluthen, Hafenanhänger (T50, Reise nach Kielmund) von den Strandräubern,
   Berserker-Amulett (T50) von Tjark Sölde – passt zum Söldner, der im Nahkampf alles auf eine Karte setzt. */
if (etappeIrgendwo(1)) for (const [art, g, n] of [["bandit_spaeher", "amulett_bernstein", 150], ["rabenpriester_akoluth", "rabenanhaenger", 200], ["rabenpriester_akoluth_speer", "rabenanhaenger", 200],
  ["strandraeuber_saebel", "hafenanhaenger", 150], ["strandraeuber_armbrust", "hafenanhaenger", 150], ["tjark", "amulett_berserker", 50],
  /* Nischenwaffen (Nutzer 07.12.): Mondsichel von den Rabenpriester-Akolythen 1 : 250, Eisenwacht-Schildbogen von Tjark 1 : 200 (Wüstenwind und Arkanum fallen bei den neuen Bossen) */
  ["rabenpriester_akoluth", "mondsichel", 250], ["rabenpriester_akoluth_speer", "mondsichel", 250], ["tjark", "eisenwacht_schildbogen", 200],
  /* mythisch (Freigabe 03.12.): wie die übrigen mythischen Boss-Drops 1 : 400 je Sieg */ ["oberster_rabenpriester", "federamulett", 400], ["tjark", "soeldnerring", 400]] as const) {
  const M = MONSTER[art]; if (!M) throw new Error("Etappe-1-Schmuck: Gegner fehlt " + art); M.drops = [...(M.drops || []), { nur: "etappe1", wurf: [{ g, chance: 100 / n }] }]; }

/* ───── Etappe 2: die Skilling-Bosse (Konzept doku/konzepte/skilling-bosse.md, Beute KANON 03.12. / doku/konzepte/etappe2-werte.md §3–4) ─────
   Niveau eines höheren Midgame-Bosses. Die Modelle baut der Nutzer: bis dahin der Platzhalter-Gegner. Erreichbar nur über die Arena-Zugänge der Welt (Stufe „etappe2“). */
if (etappeIrgendwo(2)) {
  MONSTER.kernbaum = { name: "Der Kranke Kernbaum", stufe: 143 /* aus den Kampfwerten berechnet (KANON 27.11.) */, bild: "img/echtzeit/bandit.webp", hoehe: 170, lp: 300, tempo: 2.2, angriffswert: { nah: 60, fern: 0, magie: 0 }, abwehr: { nah: 65, fern: 55, magie: 20 }, r: 1.2, boss: true, wiederkehr: 600,
    angriff: { name: "Astschlag", art: "nah", schaden: [1, 15], takt: 2.5, reich: 2.4, aushol: 0 },
    v2: { staerke: 100, geschick: 60, defense: 65, magie: 15, staerkeBonus: 25, ticks: 5, abwehr: { nah: 40, fern: 10, magie: -15 } /* schwach gegen Magie (Feuer gegen Holz) */ },
    info: "Ein uralter Kernbaum mit einem Splitter in der Rinde. Er ist erwacht und wütet gegen alles, was eine Axt trägt.",
    /* Beute KANON 09.12. („Ja perfekt“, angepasst: Legendäres 1:480, Immer-Menge halbiert): drei Würfe – immer / Haupttabelle (primär gängige Stämme, sekundär Seltener Kurzbogen oder Seltener Zauberstab je 1:64 und größere Mengen) / tertiär; keine Axt. Splitter wie bei allen Etappe-2-Bossen. */
    drops: [{ alle: true, wurf: [{ g: "splitter", chance: 100, anzahl: [80, 160] }, { g: "stamm_kernbaum", chance: 100, anzahl: [2, 4] }] },
      { wurf: [{ g: "stamm_eibe", chance: 16.71875, anzahl: [5, 15] }, { g: "stamm_eiche", chance: 16.71875, anzahl: [5, 15] }, { g: "stamm_tanne", chance: 16.71875, anzahl: [5, 15] }, { g: "stamm_moorweide", chance: 16.71875, anzahl: [5, 15] },
        { g: "mondkurzbogen", chance: 100 / 64 }, { g: "sternenszepter", chance: 100 / 64 }, { g: "stamm_kernbaum", chance: 10, anzahl: [10, 20] }, { g: "stamm_eibe", chance: 10, anzahl: [20, 40] }, { g: "barren_waldstein", chance: 10, anzahl: [15, 30] }] },
      { wurf: [{ g: "waldmagier_robe", chance: 100 / 128 }, { g: "waldmagier_rock", chance: 100 / 128 }, { g: "waldgottstab", chance: 100 / 200 }, { g: "pet_kernsetzling", chance: 100 / 400 } /* Pet (Nutzer 09.12., Modell Figuren #316) */, { g: "magierkapuze_legendaer", chance: 100 / 480 }, { g: "magierrobe_legendaer", chance: 100 / 480 }] }] };
  MONSTER.bohrwurm = { name: "Der Steinbohrer", stufe: 144 /* aus den Kampfwerten berechnet (KANON 27.11.) */, bild: "img/echtzeit/bandit.webp", hoehe: 160, lp: 300, tempo: 2.4, angriffswert: { nah: 60, fern: 0, magie: 0 }, abwehr: { nah: 70, fern: 60, magie: 45 }, r: 1.2, boss: true, wiederkehr: 600,
    angriff: { name: "Schwanzhieb", art: "nah", schaden: [1, 15], takt: 2.5, reich: 2.4, aushol: 0 },
    v2: { staerke: 100, geschick: 60, defense: 70, magie: 15, staerkeBonus: 25, ticks: 5, abwehr: { nah: 40, fern: -15, magie: 30 } /* schwach gegen Fernkampf (Augen und Panzerfugen) */ },
    info: "Der Urahn aller Steinschlucker. Er frisst sich durch den Berg, und der Stollen der Bergmannszunft droht einzustürzen.",
    /* Beute KANON 09.12. („Ja perfekt“, angepasst: Legendäres 1:480, Immer-Menge halbiert): drei Würfe – immer / Haupttabelle (primär gängige Erze und Barren, sekundär Seltener Langbogen oder Seltener Speer je 1:64 und größere Mengen) / tertiär; keine Spitzhacke. Splitter wie bei allen Etappe-2-Bossen. */
    drops: [{ alle: true, wurf: [{ g: "splitter", chance: 100, anzahl: [80, 160] }, { g: "erz_splittereisen", chance: 100, anzahl: [1, 3] }] },
      { wurf: [{ g: "erz_kupfer", chance: 9.553571, anzahl: [5, 15] }, { g: "barren_kupfer", chance: 9.553571, anzahl: [5, 15] }, { g: "erz_waldstein", chance: 9.553571, anzahl: [5, 15] }, { g: "barren_waldstein", chance: 9.553571, anzahl: [5, 15] },
        { g: "erz_eisen", chance: 9.553571, anzahl: [5, 15] }, { g: "barren_eisen", chance: 9.553571, anzahl: [5, 15] }, { g: "barren_glockenbronze", chance: 9.553572, anzahl: [5, 15] },
        { g: "mondlangbogen", chance: 100 / 64 }, { g: "sterndorn", chance: 100 / 64 }, { g: "barren_splittereisen", chance: 10, anzahl: [4, 8] }, { g: "barren_eisen", chance: 10, anzahl: [15, 30] }, { g: "erz_waldstein", chance: 10, anzahl: [20, 40] }] },
      { wurf: [{ g: "bergmann_jacke", chance: 100 / 128 }, { g: "bergmann_hose", chance: 100 / 128 }, { g: "steingolembogen", chance: 100 / 200 }, { g: "pet_steinbohrer", chance: 100 / 400 } /* Pet (Nutzer 09.12., Modell Figuren #316) */, { g: "jaegerkapuze_legendaer", chance: 100 / 480 }, { g: "jaegerwams_legendaer", chance: 100 / 480 }] }] };
}
/* ───── Beute-Regel (Nutzer 07.12.2026): höchstens drei Würfe je Gegner.
   Primär = „Immer“ (alle sicheren Treffer, jeder für sich), sekundär = Haupttabelle (ein gewichteter Treffer: Rohstoffe, Fänge, seltene Teile),
   tertiär = seltenes Extra (episch und höher, Unikate, Pets, Etappe-1-Stücke). Die Einzelchancen bleiben; passt ein Wurf nicht (Summe über 100 %), wirft das der Test. */
export function dreiWuerfe(drops: NonNullable<MonsterDef["drops"]>): NonNullable<MonsterDef["drops"]> {
  if (drops.length <= 3 && drops.every((R) => !R.alle)) return drops;
  const immer: typeof drops[number]["wurf"] = [], haupt: typeof immer = [], extra: typeof immer = [];
  for (const R of drops) { const summe = R.wurf.reduce((a, d) => a + d.chance, 0);
    for (const d of R.wurf) { const e = { ...d, ...(R.nur && !d.nur ? { nur: R.nur } : {}), ...(R.stark && !d.stark ? { stark: true } : {}) };
      if (d.chance >= 100 || d.g === "splitter") immer.push(e); else if (/_(episch|legendaer|mythisch)$/.test(d.g) || /^pet_/.test(d.g) || e.nur === "etappe1" || summe < 6) extra.push(e); else haupt.push(e); } }
  /* passt die Haupttabelle nicht in 100 %, wird der größte Treffer für sich gewürfelt (zu den „Immer“) – seine Chance bleibt */
  while (haupt.reduce((a, d) => a + d.chance, 0) > 100) { haupt.sort((a, b) => b.chance - a.chance); immer.push(haupt.shift()!); }
  return [{ alle: true, wurf: immer }, ...(haupt.length ? [{ wurf: haupt }] : []), ...(extra.length ? [{ wurf: extra }] : [])]; }
/* Nur in den Welten mit dem Schalter (Server: Sim.beuteDrei, je Welt wie Etappe 1; Umgebung BEUTE_DREI=an|aus): die neue Tabelle liegt NEBEN der alten (drops bleibt, wie sie war – normale Welten und das Wiki ändern sich nicht). */
ANPASSUNG_MELDUNGEN.push(...anpassungAnwenden("beute", ANP_BEUTE, MONSTER as unknown as Record<string, unknown>)); /* Werkstatt: Beute nach allen Erweiterungen, vor den drei Würfen */
for (const M of Object.values(MONSTER)) if (M.drops) M.dropsDrei = dreiWuerfe(M.drops);
