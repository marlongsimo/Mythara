/*
 * Mythara – Handwerk (seit 25.11.2026, Konzept doku/berufe/Mythara-Handwerk.pdf). Der Server rechnet alles (server/src/handwerk.ts).
 *   · Drei Werkstätten in der Waldmark: Esse (Erz + Brennholz → Barren), Amboss (Barren … → Klingen, schwere Rüstung, Werkzeuge),
 *     Werkbank (Flachs → Bogensehne, Hanf → Garn, Kuhhaut → Leder, Garn → Stoff, Holz → Bögen/Stäbe/Schilde, Leder/Stoff → leichte und Stoffrüstung).
 *   · Flachs und Hanf wachsen auf Feldern im Osthof (Pflücken ohne Werkzeug, gemeinsamer Sammel-Kern), Kuhhaut lassen die Kühe im Gehege fallen.
 *   · Herstellen gelingt immer; „Glut“ (12 %): wer binnen 1,5 s antippt, spart beim nächsten Stück eine Einheit der häufigsten Zutat und bekommt 50 % mehr XP.
 *   · XP fürs Verarbeiten = 50 % der Sammel-XP, die in den Zutaten steckt; Schmelzen 30 % der Erz-XP. Nur Garn stapelt.
 * Die XP stehen im Inventar des Helden (Feld „berufe“, Schlüssel „handwerk“) – keine neue Tabelle.
 */
import { PRODUKTION_BALANCE, type Bratfisch, type Sud } from "./produktion_balance";
import { SAMMEL_BALANCE } from "./sammel_balance";
import { HANDWERK_BALANCE } from "./handwerk_balance";
import HOF_PFLANZEN from "./hof_pflanzen.json";
import type { LadungArt } from "./gegenstaende";
import { berufAn } from "./berufe";
import { BERUF_KRAEUTER, KESSEL, SUD_FEHLSCHLAG } from "./kraeuter";
import { H_QUESTS } from "./hochlande";
import { SammelArt } from "./sammeln";
import { zwischenteil } from "./gegenstaende";
import { WAFFE_LADEN, AN_WAFFE } from "./splitterbinden";
import { etappeIrgendwo } from "./etappen";
import { SPEZ_LADEN_AB } from "./spezial";
import KOCHSTELLEN from "./kochstellen.json";
import { STATIONEN_ORTE, stelleSetzen, stellenAbgleichen } from "./stationen_orte";
import { weltRegionBei, weltFelderSperren } from "./karten";
import { stationsFelder } from "./stationen_kollision";
import { WELTKAMPF } from "./weltzonen";

/** Flachs und Hanf (Fasern für Garn und Stoff): die XP zählen zur Schneiderei (Handwerk ist seit 09.12.2026 in Holzkunst und Schneiderei geteilt, shared/berufe.ts) */
export const BERUF_HAND = "schneiderei";
/** Werkstätten in der Welt; „hand“ = im Rucksack (Benutzen: Sehne auf ungespannten Bogen) */
export type WeltStation = "esse" | "amboss" | "werkbank" | "schneidertisch" | "bindestein" | "feuer" | "backofen" | "herd" | "kessel" | "brunnen" | "raeucherhuette";
export type StationId = WeltStation | "hand";
/** Werkstätten (Weltfelder; Esse und Amboss stehen in der Schmiede der Waldmark, die Werkbank im Osthof beim Kuhgehege) */
export const STATIONEN: Record<WeltStation, { id: WeltStation; name: string; x: number; y: number; tun: string }> = {
  esse: { id: "esse", name: "Esse", x: 6474.4, y: 6426.8, tun: "Schmelzen" },
  amboss: { id: "amboss", name: "Amboss", x: 6477.4, y: 6426.6, tun: "Schmieden" },
  werkbank: { id: "werkbank", name: "Werkbank", x: 6530.5, y: 6426.5, /* die einzige Werkbank steht im Osthof (die in der Waldmark ist entfernt) */ tun: "Werken" },
  /* Schneiderei (Handwerkteilung 09.12.2026): Webstuhl mit Gerbrahmen, neben jeder Werkbank (Standort des Osthofs; die anderen in WERKSTAETTEN) */
  schneidertisch: { id: "schneidertisch", name: "Schneidertisch", x: 6533.5, y: 6426.5, tun: "Schneidern" },
  /* Splitterbinden (Phase 3a): Bindestein an der Linde im Steinring in Weidenhain – nutzbar nach B1 „Der Wegstein“ (Schalter bindestein_linde) */
  bindestein: { id: "bindestein", name: "Bindestein", x: 6453.2, y: 6679.4, tun: "Binden" },
  /* Kochen (Phase 3b): Standorte in kochstellen.json – hier nur der erste je Station (für Texte); Backofen, Herd und Kessel stehen erst, wenn die Welt sie gebaut hat */
  feuer: { id: "feuer", name: "Feuer", x: 6442, y: 6687.25, tun: "Kochen" },
  backofen: { id: "backofen", name: "Backofen", x: 0, y: 0, tun: "Backen" },
  herd: { id: "herd", name: "Herd", x: 0, y: 0, tun: "Kochen" },
  kessel: { id: "kessel", name: "Kessel", x: 0, y: 0, tun: "Kochen" },
  brunnen: { id: "brunnen", name: "Brunnen", x: 6448, y: 6431.85, tun: "Schöpfen" },
  /* Phase 10 (#102): Räucherhütte der Möwenbucht – Kochstation mit Wartezeit (Rezept.warten); Standort trägt die Integration in kochstellen.json ein */
  raeucherhuette: { id: "raeucherhuette", name: "Räucherhütte", x: 0, y: 0, tun: "Räuchern" },
};
/** Am Amboss braucht man einen Hammer im Rucksack */
export const WERKZEUG_AN: Partial<Record<StationId, string>> = { amboss: "hammer" };
/** Die Werkstätten in der Welt: eine Station kann mehrere Standorte haben (die Werkbank steht auch im Osthof) */
export interface Werkstatt { id: string; station: WeltStation; x: number; y: number; ort: string; /** nutzbar nur mit diesem Quest-Schalter (shared/quests.ts schalterAn) – sonst dieser Text */ schalter?: string; gesperrt?: string;
  /** nur von hier aus bedienbar (Weltfelder x0, y0, x1, y1) – wo das Gehraster die Seite nicht kennt, etwa ein Schuppen, der im Raster ein voller Block ist (#57) */ bereich?: [number, number, number, number];
  /** #167 Zunft: nutzbar erst ab dieser Berufsstufe (sonst gesperrt) */ beruf?: { id: string; level: number };
  /** eigener Name statt des Stationsnamens (#167: Schmelzofen und Brennofen arbeiten wie die Esse) */ name?: string }
/** Esse und Amboss in Schmieden (dorf_schmiede_01): Lage aus dem Bauplan – Esse = Kamin über dem Essenblock (x −1,6, d 2,2), Amboss = Möbel (x 1,4, d 2,4) –
 *  also Gebäude-Ursprung + (−1,6 | −2,2) bzw. (+1,4 | −2,4). Prüft test/werkstatt-modelle.test.mjs (#227: in Lehmfurt, Kielmund und im Bergwerk standen sie in der Tür). */
export const WERKSTAETTEN: Werkstatt[] = [
  { id: "esse", station: "esse", x: STATIONEN.esse.x, y: STATIONEN.esse.y, ort: "waldmark" },
  { id: "amboss", station: "amboss", x: STATIONEN.amboss.x, y: STATIONEN.amboss.y, ort: "waldmark" },
  { id: "werkbank_osthof", station: "werkbank", x: 6530.5, y: 6426.5, ort: "osthof" },
  { id: "schneidertisch_osthof", station: "schneidertisch", x: STATIONEN.schneidertisch.x, y: STATIONEN.schneidertisch.y, ort: "osthof" },
  /* Stofftisch in der Waldmark (Nutzer 10.12.): in der Hütte im Südwesten; Werkbank und Schneidertisch stehen immer in einem Haus und nie im selben */
  { id: "schneidertisch_waldmark", station: "schneidertisch", x: 6434, y: 6447, ort: "waldmark" },
  { id: "bindestein_linde", station: "bindestein", x: STATIONEN.bindestein.x, y: STATIONEN.bindestein.y, ort: "weidenhain", schalter: "bindestein_linde",
    gesperrt: "Ein glatter Stein zwischen den Wurzeln der Linde. Agnes weiß, was es mit ihm auf sich hat." },
  /* Phase 5 (#80): zweiter Bindestein am Obelisk auf dem Friedhof im Nordwald (Welt: ort_p5_bindestein_obelisk) – nutzbar nach A2 „Das Wappen mit dem Turm“ (Schalter bindestein_obelisk) */
  { id: "bindestein_obelisk", station: "bindestein", x: 6371.5, y: 6372.5, ort: "nordwald", schalter: "bindestein_obelisk",
    gesperrt: "Ein Bindestein am Fuß des Obelisken. Solange der Friedhof keine Ruhe hat, bleibt er kalt." },   /* südlich des Kuhgeheges beim Tor, links neben der Scheune – nicht unter ihrem Dach (handwerk_welt.json) */
];
/* Kochen (Phase 3b): Feuer, Brunnen – und später Backofen, Herd, Kessel – aus kochstellen.json */
for (const k of (KOCHSTELLEN as unknown as { stellen: (Werkstatt & { name: string })[] }).stellen) WERKSTAETTEN.push({ id: k.id, station: k.station, x: k.x, y: k.y, ort: k.ort, ...(k.schalter ? { schalter: k.schalter, gesperrt: k.gesperrt } : {}) });
export const HANDWERK_WEIT = 2.6;           // so nah muss man an der Werkstatt stehen (Felder)
/** Versperrt das Gehraster der Kampfwelt dieses Weltfeld? (wie karten.ts weltZeilen: frei, wo irgendeine Region frei ist; außerhalb aller Regionen: unbekannt = nicht versperrt) */
export function versperrt(i: number, j: number): boolean { let drin = false;
  for (const z of WELTKAMPF) { const x = i - z.x0, y = j - z.y0; if (x < 0 || y < 0 || x >= z.b || y >= z.h) continue; drin = true; if (z.zeilen[y].charCodeAt(x) === 46) return false; } return drin; }
/** Höchstens so viele Schritte (über freie Felder) vom Helden bis neben die Werkstatt – um eine Mauer herum durch die Tür sind es viel mehr */
export const WERKSTATT_SCHRITTE = 4;
/** Keine Wand zwischen Held und Werkstatt (#57): vom Feld des Helden in wenigen Schritten über freie Felder (acht Richtungen, nicht um Ecken schneiden)
 *  auf ein Feld neben der Station (oder ihr eigenes). So bedient man die Esse nicht durch die Mauer der Schmiede, wohl aber die Werkbank von allen Seiten (Server und Browser gleich) */
export function werkstattErreichbar(hx: number, hy: number, W: { x: number; y: number; bereich?: [number, number, number, number] }): boolean {
  if (W.bereich) { const [x0, y0, x1, y1] = W.bereich; return hx >= x0 && hx <= x1 && hy >= y0 && hy <= y1; } /* Stehbereich aus der Welt (#64) */
  const si = Math.floor(W.x), sj = Math.floor(W.y), neben = (i: number, j: number) => Math.abs(i - si) <= 1 && Math.abs(j - sj) <= 1;
  let rand: [number, number][] = [[Math.floor(hx), Math.floor(hy)]]; const gesehen = new Set([rand[0].join()]);
  for (let schritt = 0; schritt <= WERKSTATT_SCHRITTE; schritt++) { const neu: [number, number][] = [];
    for (const [i, j] of rand) { if (neben(i, j)) return true; if (schritt === WERKSTATT_SCHRITTE) continue;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const a = i + dx, b = j + dy, k = a + "," + b; if ((!dx && !dy) || gesehen.has(k) || versperrt(a, b) || (dx && dy && (versperrt(i + dx, j) || versperrt(i, j + dy)))) continue; gesehen.add(k); neu.push([a, b]); } }
    rand = neu; }
  return false; }
export const GLUT_CHANCE = 0.12, GLUT_MS = 1500, TICK_MS = 500;

const { level: LV, holzXp: HXP, erzXp: EXP, erzJeBarren: ERZ_JE_BARREN, haeuteJeLeder: HAEUTE, lederXp: GXP,
  garnJeStoff: GARNE, stoffXp: WXP, pflueckWert: PFLUECK_XP, garnXp: GARN_XP, sehneXp: SEHNE_XP,
  schmelzAnteil, verarbeitungsAnteil } = HANDWERK_BALANCE;
const HOLZ = ["stamm_eiche", "stamm_tanne", "stamm_eibe", "stamm_moorweide", "stamm_kernbaum", "stamm_weltenbaum"];
const ERZ = ["kupfer", "eisen", "schwarzeisen", "sterneisen", "splittereisen", "ureisen"];
const LEDER = ["leder_rau", "leder_weich", "leder_gehaertet", "leder_moor", "leder_splitter", "leder_ur"];
const STOFF = ["stoff_hanf", "stoff_grob", "stoff_fein", "stoff_mond", "stoff_splitter", "stoff_welten"];
const r5 = (x: number) => (x >= 20 ? 5 * Math.round(x / 5) : Math.round(x));

export interface Zutat { /** eine der Sorten (z. B. jedes Holz ab Eibe) */ g: string[]; n: number }
export interface Rezept { id: string; station: StationId; ergebnis: string; level: number; zutaten: Zutat[]; xp: number; ticks: number; stufe: number; gruppe: string; /** nur mit dieser Quest (shared/quest03.ts) */ quest?: string; /** … oder mit einer dieser Quests (Süden #126: Eisenbänder auch für S4) */ auchQuest?: string[];
  /** Gegenstand, der nach dem Herstellen in den Rucksack zurückkommt (Kochen mit Wasser: der leere Krug) */ zurueck?: string;
  /** Kochen: kann anbrennen – dann dieser Gegenstand, ohne XP (brennChance) */ verbrannt?: string;
  /** Kräuterkunde (#133): XP und Level dieses Berufs statt des Berufs der Werkstatt (Brauen am Kessel) */ beruf?: string;
  /** Fehlschlag statt Anbrennen: Grundchance auf Rezeptstufe und ab wie vielen Leveln darüber nie (Trüber Sud: 25 %, 20) */ brenn?: { grund: number; bis: number };
  /** so viele Stück je Herstellen (Standard 1; Eisenbänder: 2 je Barren) */ menge?: number;
  /** #180: Laden an der Waffe (ergebnis „ladung:@waffe“) mit dieser Art – z. B. „gruen“ (Grünlicht-Kern) */ ladungArt?: LadungArt;
  /** #180 Aufwertung (Fellfutter, Chitinplatten, Wachtstahl): das Ergebnis übernimmt die Daten (gebunden) der ersten Zutat – dem Stück, das aufgewertet wird */ aufwertung?: boolean;
  /** Waffe laden (ergebnis „ladung:@waffe“ / „entladen:@waffe“): nur für eine angelegte Waffe dieser Seltenheit (Phase 5b) */ fuer?: string;
  /** #221: zählt für Quests wie dieses Rezept (Rucksack-Weg derselben Sache: Spannen = die Waffe, Sehne von Hand = Bogensehne) */ wie?: string;
  /** #221: dieses Werkzeug muss im Rucksack liegen (wird nicht verbraucht), z. B. „messer“ zum Schnitzen im Rucksack */ werkzeug?: string;
  /** Station mit Wartezeit (Räucherhütte, #102): die Zutaten gehen sofort hinein, nach so vielen Sekunden holt man alles ab (XP beim Abholen, brennt nicht an); ein Auftrag je Spieler */ warten?: number }
export const REZEPTE: Rezept[] = [];
/** Welche Bewegung der Held beim Werken macht: Ofen (Esse), Hämmern (Amboss), Weben (Sehne, Garn, Stoff, Leder), Schnitzen (Holzwaren), Zusammenfügen (Rüstung aus Leder und Stoff) */
export type WerkTat = "ofen" | "haemmern" | "weben" | "schnitzen" | "fuegen" | "naehen" | "messer" | "spannen";
/** #221: im Rucksack mit dem Messer schnitzen („messer“, Bewegung „schnitzen“) bzw. die Sehne auf den Bogen ziehen („spannen“, Bewegung „bogen_spannen“) */
export const werkTat = (r: { station: StationId; gruppe: string; werkzeug?: string; zutaten?: Zutat[] }): WerkTat => r.station === "hand" && r.werkzeug === MESSER ? "messer"
  : r.station === "hand" && (r.zutaten || []).some((z) => z.g.includes("bogensehne")) ? "spannen" : r.station === "hand" && r.gruppe === "Sehne und Garn" ? "weben" : r.station === "esse" || r.station === "feuer" || r.station === "backofen" || r.station === "herd" ? "ofen" : r.station === "kessel" || r.station === "brunnen" ? "fuegen" : r.station === "amboss" ? "haemmern" : r.station === "hand" || r.station === "bindestein" ? "fuegen"
  : ["Sehne und Garn", "Leder", "Stoff"].includes(r.gruppe) ? "weben" : /Kapuze|Hose|Rock|Wams|Robe/.test(r.gruppe) ? "naehen" : "schnitzen";
/** #221: das Werkzeug zum Schnitzen im Rucksack (Gegenstand trägt die Integration ein) */
export const MESSER = "messer";
/** #221: Rucksack-Rezepte, bei denen a auf b benutzt wird – Zutat oder Werkzeug (Messer auf Stamm: alle Schnitzereien aus diesem Stamm; die Oberfläche lässt wählen) */
export const rucksackRezepte = (a: string, b: string): Rezept[] => REZEPTE.filter((x) => x.station === "hand" && a !== b && [a, b].every((g) => x.werkzeug === g || x.zutaten.some((z) => z.g.includes(g))));
const dazu = (r: Rezept) => { if (r.station !== "brunnen" && r.zutaten.some((z) => z.g.includes("krug_wasser"))) r.zurueck = "krug"; /* der leere Krug kommt zurück */ if (!REZEPTE.some((x) => x.id === r.id)) REZEPTE.push(r); };

/* Vorstufen */
dazu({ id: "bogensehne", station: "werkbank", ergebnis: "bogensehne", level: 1, zutaten: [{ g: ["flachs"], n: 1 }], xp: SEHNE_XP, ticks: 2, stufe: 0, gruppe: "Sehne und Garn" });
/* #221 (Nutzer 1.12.): die Sehne auch von Hand im Rucksack – ohne Werkzeug, im Stehen, 2 Ticks, gleiche XP wie an der Werkbank */
dazu({ id: "bogensehne_hand", station: "hand", ergebnis: "bogensehne", level: 1, zutaten: [{ g: ["flachs"], n: 1 }], xp: SEHNE_XP, ticks: 2, stufe: 0, gruppe: "Sehne und Garn", wie: "bogensehne" });
dazu({ id: "garn", station: "werkbank", ergebnis: "garn", level: 1, zutaten: [{ g: ["hanf"], n: 1 }], xp: GARN_XP, ticks: 2, stufe: 0, gruppe: "Sehne und Garn" });
for (let t = 0; t < 6; t++) {
  dazu({ id: "barren_" + ERZ[t], station: "esse", ergebnis: "barren_" + ERZ[t], level: LV[t], zutaten: [{ g: ["erz_" + ERZ[t]], n: ERZ_JE_BARREN[t] }, { g: HOLZ.slice(Math.max(0, t - 2)), n: 1 }],
    xp: r5(schmelzAnteil * EXP[t] * ERZ_JE_BARREN[t]), ticks: 3, stufe: t, gruppe: "Barren" });
  dazu({ id: LEDER[t], station: "werkbank", ergebnis: LEDER[t], level: LV[t], zutaten: [{ g: ["kuhhaut"], n: HAEUTE[t] }, { g: HOLZ, n: 1 }], xp: GXP[t], ticks: 3, stufe: t, gruppe: "Leder" });
  dazu({ id: STOFF[t], station: "werkbank", ergebnis: STOFF[t], level: LV[t], zutaten: [{ g: ["garn"], n: GARNE[t] }], xp: WXP[t], ticks: 3, stufe: t, gruppe: "Stoff" });
}
/* Endprodukte: Familie, Werkstatt, Gegenstand je Stufe (– = gibt es auf dieser Stufe nicht), Level-Versatz, Zutaten (B Barren, S Stamm, L Leder, G Garn, N Sehne, T Stoff) */
const ST = ["_gewoehnlich", "", "_episch", "_legendaer", "_mythisch"];   // Stufe 1–5 bei Klingen, Bögen, Schild, Stab, schwerer Rüstung (Selten ohne Endung)
const kette = (b: string, training = "-") => [training, ...ST.map((e) => b + e)];
const leicht = (b: string, training = "-") => [training, b, b + "_selten", b + "_episch", b + "_legendaer", b + "_mythisch"];   // leichte/Stoff-Rüstung: Einfach ohne Endung
const werkzeug = (b: string) => ["training", "einfach", "selten", "episch", "legendaer", "mythisch"].map((e) => b + "_" + e);
type E = "B" | "S" | "L" | "G" | "N" | "T";
const FAMILIEN: [string, StationId, string[], number, Partial<Record<E, number>>][] = [
  ["Dolch", "amboss", kette("eiddolch"), 0, { B: 2 }], /* #210 (Nutzer 30.11.): Nahkampf und Schild nur aus Barren, Fern und Magie nur aus Stämmen */
  ["Holzbeil", "amboss", werkzeug("holzbeil"), 1, { B: 1, S: 1 }],
  ["Spitzhacke", "amboss", werkzeug("spitzhacke"), 1, { B: 1, S: 1 }],
  ["Einhandschwert", "amboss", kette("eidschwert", "ritterschwert"), 2, { B: 3 }],
  ["Speer", "amboss", kette("sterndorn"), 3, { B: 3 }],
  ["Helm", "amboss", kette("eisenwachthelm"), 3, { B: 2, L: 1 }],
  ["Streitkolben", "amboss", kette("sternbrecher"), 5, { B: 4 }],
  ["Beinschienen", "amboss", kette("eisenbeinschienen"), 6, { B: 3, L: 1 }],
  ["Zweihänder", "amboss", kette("eidzweihaender"), 7, { B: 5 }],
  ["Brustpanzer", "amboss", kette("eisenwacht"), 9, { B: 5, L: 1 }],
  ["Kurzbogen", "werkbank", kette("mondkurzbogen", "jagdbogen"), 1, { S: 2, N: 1 }],
  ["Langbogen", "werkbank", kette("mondlangbogen"), 4, { S: 3, N: 1 }],
  ["Schild", "amboss", kette("sternenschild", "rundschild"), 5, { B: 4 }], /* #210: am Amboss */
  ["Stab", "werkbank", kette("sternenszepter", "hirtenstab"), 6, { S: 4 }],
  ["Armbrust", "werkbank", kette("sternarmbrust"), 6, { S: 3, N: 1 }],
  ["Kapuze (Leder)", "werkbank", leicht("jaegerkapuze"), 1, { L: 2, G: 1 }],
  ["Kapuze (Stoff)", "werkbank", leicht("magierkapuze"), 1, { T: 2, G: 1 }],
  ["Hose (Leder)", "werkbank", leicht("jaegerhose"), 3, { L: 3, G: 1 }],
  ["Rock (Stoff)", "werkbank", leicht("magierrock"), 3, { T: 3, G: 1 }],
  ["Wams (Leder)", "werkbank", leicht("jaegerwams", "lederpanzer"), 8, { L: 4, G: 1 }],
  ["Robe (Stoff)", "werkbank", leicht("magierrobe"), 8, { T: 4, G: 1 }],
];
const einheit = (e: E, t: number): string => ({ B: "barren_" + ERZ[t], S: HOLZ[t], L: LEDER[t], G: "garn", N: "bogensehne", T: STOFF[t] })[e];
const wert = (e: E, t: number): number => ({ B: EXP[t] * ERZ_JE_BARREN[t], S: HXP[t], L: GXP[t] * 2, G: (PFLUECK_XP + GARN_XP) * 2, N: (PFLUECK_XP + SEHNE_XP) * 2, T: WXP[t] * 2 })[e];
for (const [gruppe, station, ids, versatz, zut] of FAMILIEN) for (let t = 1; t < 6; t++) { const g = ids[t]; if (!g || g === "-") continue; /* Trainingsteile (Stufe 0) kann man nicht herstellen */
  const z = Object.entries(zut) as [E, number][], einheiten = z.reduce((s, [, n]) => s + n, 0);
  const level = Math.min(99, LV[t] + versatz), xp = r5(verarbeitungsAnteil * z.reduce((s, [e, n]) => s + wert(e, t) * n, 0)), teil = zwischenteil(g);
  if (teil) { /* #221 (Nutzer 1.12.): im Rucksack zweistufig – Messer + Stamm → ungespannter Bogen / Armbrustschaft, dann die Sehne darauf (je 2 Ticks, nur im Stehen);
       die XP verteilen sich, zusammen so viel wie an der Werkbank. An der Werkbank: Stamm + Sehne in einem Schritt (unten), ohne Messer und ohne Zwischenstufe */
    const ohneSehne = z.filter(([e]) => e !== "N"), xpA = Math.floor(xp / 2); /* #221 (Nutzer 1.12.): Schnitzen und Spannen je die Hälfte – zusammen genau die Werkbank */
    dazu({ id: teil, station: "hand", ergebnis: teil, level, zutaten: ohneSehne.map(([e, n]) => ({ g: [einheit(e, t)], n })), werkzeug: MESSER, xp: xpA, ticks: 2, stufe: t, gruppe });
    dazu({ id: g + "_spannen", station: "hand", ergebnis: g, level, zutaten: [{ g: [teil], n: 1 }, { g: ["bogensehne"], n: 1 }], xp: xp - xpA, ticks: 2, stufe: t, gruppe, wie: g }); }
  dazu({ id: g, station, ergebnis: g, level, zutaten: z.map(([e, n]) => ({ g: [einheit(e, t)], n })), xp, ticks: 3 + 2 * einheiten, stufe: t, gruppe }); }
/* #221 (Nutzer 1.12.): das Messer am Amboss aus 1 Kupferbarren (Schmieden 1), der Trainingsbogen an der Werkbank ab Handwerk 1 in einem Schritt */
dazu({ id: "messer", station: "amboss", ergebnis: "messer", level: 1, zutaten: [{ g: ["barren_kupfer"], n: 1 }], xp: r5(verarbeitungsAnteil * EXP[0] * ERZ_JE_BARREN[0]), ticks: 5, stufe: 0, gruppe: "Werkzeug" });
dazu({ id: "jagdbogen", station: "werkbank", ergebnis: "jagdbogen", level: 1, zutaten: [{ g: [HOLZ[0]], n: 1 }, { g: ["bogensehne"], n: 1 }], xp: r5(verarbeitungsAnteil * (HXP[0] + (PFLUECK_XP + SEHNE_XP) * 2)), ticks: 7, stufe: 0, gruppe: "Kurzbogen" });
/* Quest 03 „Der Säbel des Waldgottes“: Waldstein schmelzen, Waldsäbel schmieden – nur mit dem Auftrag des Försters */
dazu({ id: "barren_waldstein", station: "esse", ergebnis: "barren_waldstein", ...PRODUKTION_BALANCE.barren_waldstein, zutaten: [{ g: ["erz_waldstein"], n: 1 }], stufe: 0, gruppe: "Auftrag des Försters", quest: "nordwald_waldsaebel" });
dazu({ id: "waldsaebel", station: "amboss", ergebnis: "waldsaebel", ...PRODUKTION_BALANCE.waldsaebel, zutaten: [{ g: ["barren_waldstein"], n: 1 }, { g: ["holz_waldgott"], n: 1 }], stufe: 0, gruppe: "Auftrag des Försters", quest: "nordwald_waldsaebel" });
/* Phase 2 „Waldland“: Quest-Rezepte (nur mit dem Auftrag) – A1 Wachbogen an der Werkbank und im Rucksack, A3 Mühlenachslager am Amboss */
dazu({ id: "wachbogen_ungespannt", station: "werkbank", ergebnis: "wachbogen_ungespannt", ...PRODUKTION_BALANCE.wachbogen_ungespannt, zutaten: [{ g: ["stamm_eiche"], n: 1 }], stufe: 0, gruppe: "Auftrag der Wachführerin", quest: "waldmark_sehnen_fuer_den_wachturm" });
dazu({ id: "wachbogen", station: "hand", ergebnis: "wachbogen", ...PRODUKTION_BALANCE.wachbogen, zutaten: [{ g: ["wachbogen_ungespannt"], n: 1 }, { g: ["bogensehne"], n: 1 }], stufe: 0, gruppe: "Auftrag der Wachführerin", quest: "waldmark_sehnen_fuer_den_wachturm" });
dazu({ id: "muehlenachslager", station: "amboss", ergebnis: "muehlenachslager", ...PRODUKTION_BALANCE.muehlenachslager, zutaten: [{ g: ["barren_kupfer"], n: 2 }], stufe: 0, gruppe: "Auftrag des Müllerjungen", quest: "osthof_die_muehle_steht_still" });
/* #221 Bugfix: jede Fernkampfwaffe mit Zwischenteil, die an der Werkbank aus Stamm + Sehne entsteht, geht auch im Rucksack (Messer + Stamm → Teil, + Sehne → Waffe),
   je 2 Ticks, gleiches Level, XP aufgeteilt (60 % Schnitzen, Rest Spannen) – auch Rezepte, die nach den Familien eingetragen werden (Trainingsbogen) */
for (const w of [...REZEPTE]) { const teil = zwischenteil(w.ergebnis); if (w.station !== "werkbank" || !teil || w.quest || REZEPTE.some((r) => r.station === "hand" && r.ergebnis === teil)) continue;
  const ohneSehne = w.zutaten.filter((z) => !z.g.includes("bogensehne")), sehne = w.zutaten.find((z) => z.g.includes("bogensehne")); if (!sehne || !ohneSehne.length) continue;
  const xpA = Math.floor(w.xp / 2); /* je die Hälfte (s. o.) */
  dazu({ id: teil, station: "hand", ergebnis: teil, level: w.level, zutaten: ohneSehne.map((z) => ({ g: [...z.g], n: z.n })), werkzeug: MESSER, xp: xpA, ticks: 2, stufe: w.stufe, gruppe: w.gruppe });
  dazu({ id: w.ergebnis + "_spannen", station: "hand", ergebnis: w.ergebnis, level: w.level, zutaten: [{ g: [teil], n: 1 }, { g: ["bogensehne"], n: sehne.n }], xp: w.xp - xpA, ticks: 2, stufe: w.stufe, gruppe: w.gruppe, wie: w.id }); }
/** #221: Rucksack-Rezepte aus einem einzelnen Gegenstand ohne Werkzeug (Flachs → Bogensehne von Hand) – für eine Aktion am Gegenstand selbst */
export const rucksackRezepteFuer = (g: string): Rezept[] => REZEPTE.filter((x) => x.station === "hand" && !x.werkzeug && x.zutaten.length === 1 && x.zutaten[0].g.includes(g));
/** #221 Bugfix: was „Benutzen auf“ sagt, wenn a und b zusammen kein Rucksack-Rezept ergeben (statt nur „Nichts Interessantes passiert.“) */
export function benutzenHinweis(a: string, b: string): string {
  const stamm = (g: string) => /^stamm_/.test(g), teil = (g: string) => /^ungespannt_|^schaft_/.test(g), [x, y] = a === MESSER ? [a, b] : [b, a];
  if (x === MESSER) return stamm(y) ? "Aus diesem Holz lässt sich im Rucksack nichts schnitzen." : "Mit dem Messer schnitzt du Holzstämme – zu Bögen und Armbrustschäften.";
  if ((a === "bogensehne" && stamm(b)) || (b === "bogensehne" && stamm(a))) return "Schnitz den Stamm erst mit einem Messer – oder bring beides an eine Werkbank.";
  if (a === "bogensehne" || b === "bogensehne") return teil(a) || teil(b) ? "Diese Sehne passt hier nicht." : "Die Sehne gehört auf einen ungespannten Bogen oder einen Armbrustschaft.";
  return "Nichts Interessantes passiert."; }
export const rezept = (id: string): Rezept | undefined => REZEPTE.find((r) => r.id === id);
export const rezepteAn = (st: StationId): Rezept[] => REZEPTE.filter((r) => r.station === st).sort((a, b) => a.level - b.level || a.gruppe.localeCompare(b.gruppe));

/* Flachs- und Hanffelder im Osthof (Pflücken ohne Werkzeug, Sammel-Kern) */
export type PflanzenArt = "flachs" | "hanf";
export interface PflanzenDef extends SammelArt { art: PflanzenArt; modell: string; leer: string; hoehe: number }
const P = "img/objekte3d/skilling/sammeln/";
export const PFLANZEN: Record<PflanzenArt, PflanzenDef> = {
  flachs: { art: "flachs", name: "Flachs", ...SAMMEL_BALANCE.flachs, ertrag: "flachs", modell: P + "flachs.glb", leer: P + "flachs-geerntet.glb", hoehe: 1.0 },
  hanf: { art: "hanf", name: "Hanf", ...SAMMEL_BALANCE.hanf, ertrag: "hanf", modell: P + "hanf.glb", leer: P + "hanf-geerntet.glb", hoehe: 1.3 },
};
export interface Pflanze { id: string; art: PflanzenArt; x: number; y: number }
/** Osthof: Flachs auf dem westlichen, Hanf auf dem mittleren Acker (je 8 Pflanzen); dazu der Heckenhof (je 8) */
export const PFLANZEN_STANDORTE: Pflanze[] = [
  ...[6506.5, 6509.5, 6512.5, 6515.5].flatMap((x, i) => [6412.5, 6416.5].map((y, j) => ({ id: `flachs_${i * 2 + j + 1}`, art: "flachs" as const, x, y }))),
  ...[6546.5, 6549.5, 6552.5, 6555.5].flatMap((x, i) => [6410.5, 6414.5].map((y, j) => ({ id: `hanf_${i * 2 + j + 1}`, art: "hanf" as const, x, y }))),
  /* Heckenhof (Wunsch des Nutzers 1.12.: „Heckenhof pflückbar machen“): Acker südlich des Zauns, Felder von Welt (jede zweite Spalte frei als Gasse,
     Reihe 6815 frei am Zaun, Vogelscheuche und die Krähen-Stelle von „Saat und Krähen“ frei) – Flachs im Westen, Hanf im Osten, je 8 */
  ...([[6470, 6816], [6472, 6816], [6474, 6816], [6476, 6816], [6470, 6819], [6472, 6819], [6474, 6819], [6476, 6819]] as const).map(([x, y], i) => ({ id: `flachs_hh_${i + 1}`, art: "flachs" as const, x: x + 0.5, y: y + 0.5 })),
  ...([[6482, 6816], [6484, 6816], [6486, 6816], [6488, 6816], [6482, 6819], [6484, 6819], [6482, 6822], [6484, 6822]] as const).map(([x, y], i) => ({ id: `hanf_hh_${i + 1}`, art: "hanf" as const, x: x + 0.5, y: y + 0.5 })),
  /* Gehöfte (Nutzer 10.12.: jedes Gehöft hat einen Acker mit Flachs oder Hanf oder ein Kuhgehege): Standorte von Welt, erzeugt von werkzeug/welt/hoefe_wirtschaft.py */
  ...(HOF_PFLANZEN as Pflanze[]),
];
export const pflanze = (id: string): Pflanze | undefined => PFLANZEN_STANDORTE.find((p) => p.id === id);
export const PFLUECK_TAKT_MS = 1500, PFLUECK_WEIT = 1.8;

/* Phase 3a Splitterbinden (shared/splitterbinden.ts): den Wegstein am Bindestein laden – „ladung:wegstein“ ist kein Gegenstand, sondern zählt die Ladungen im Inventar hoch */
dazu({ id: "wegstein_laden", station: "bindestein", ergebnis: "ladung:wegstein", ...PRODUKTION_BALANCE.wegstein_laden, zutaten: [{ g: ["splitter"], n: 2 }], stufe: 0, gruppe: "Wegstein" });
/* Phase 5b: Waffen ab Selten laden – die angelegte Waffe (ladung:@waffe); 2 Splitter oder 1 Splitter + 1 Seelenlicht je Ladung, Stufe und XP nach Seltenheit (Kanon) */
for (const [sel, W] of Object.entries(WAFFE_LADEN)) {
  dazu({ id: `waffe_laden_${sel}`, station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: sel, level: W.level, zutaten: [{ g: ["splitter"], n: 2 }], xp: W.xp, ticks: 1, stufe: 0, gruppe: "Waffe laden" });
  dazu({ id: `waffe_laden_${sel}_licht`, station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: sel, level: W.level, zutaten: [{ g: ["splitter"], n: 1 }, { g: ["seelenlicht"], n: 1 }], xp: W.xp, ticks: 1, stufe: 0, gruppe: "Waffe laden" }); }
/* #151: Waffen der Stufe 70 (GegenstandDef.passiv) – 1 Splitter je Ladung, Splitterbinden 70; nur für sie (fuer „stufe70“), die übrigen Lade-Rezepte nehmen sie nicht */
dazu({ id: "waffe_laden_stufe70", station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: "stufe70", ...PRODUKTION_BALANCE.waffe_laden_stufe70, zutaten: [{ g: ["splitter"], n: 1 }], stufe: 0, gruppe: "Waffe laden" });
/* Etappe 1 (Nutzer 07.12.): Waffen mit Spezialangriff (GegenstandDef.spezial) lädt man erst ab Splitterbinden 60 – nur mit diesen Rezepten (fuer „spezial“) */
if (etappeIrgendwo(1)) { dazu({ id: "waffe_laden_spezial", station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: "spezial", level: SPEZ_LADEN_AB, zutaten: [{ g: ["splitter"], n: 2 }], xp: 10, ticks: 1, stufe: 0, gruppe: "Waffe laden" });
  dazu({ id: "waffe_laden_spezial_licht", station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: "spezial", level: SPEZ_LADEN_AB, zutaten: [{ g: ["splitter"], n: 1 }, { g: ["seelenlicht"], n: 1 }], xp: 10, ticks: 1, stufe: 0, gruppe: "Waffe laden" }); }
/* Entladen: nur am Bindestein, die Splitter verfallen */
/* Phase 6 (#17, #18): Federsiegel herstellen (zweiter Weg zum Thronsaal) und den Splitterkern in den Wegstein setzen (200 Ladungen, einmal) */
/* Etappe 1 (Nutzer 02.12.): Amulett der Wacht aufladen – je Ladung 2 Splitter ODER 1 Seelenlicht (shared/schmuck.ts, nur mit dem Etappe-1-Schalter) */
dazu({ id: "wacht_laden", station: "bindestein", ergebnis: "reise:amulett_der_wacht", ...PRODUKTION_BALANCE.wacht_laden, zutaten: [{ g: ["splitter"], n: 2 }], stufe: 0, gruppe: "Amulett der Wacht" });
dazu({ id: "wacht_laden_licht", station: "bindestein", ergebnis: "reise:amulett_der_wacht", ...PRODUKTION_BALANCE.wacht_laden_licht, zutaten: [{ g: ["seelenlicht"], n: 1 }], stufe: 0, gruppe: "Amulett der Wacht" });
/* Etappe 1 (Nutzer 02.12.): Hafenanhänger aufladen – wie das Amulett der Wacht */
dazu({ id: "hafen_laden", station: "bindestein", ergebnis: "reise:hafenanhaenger", ...PRODUKTION_BALANCE.hafen_laden, zutaten: [{ g: ["splitter"], n: 2 }], stufe: 0, gruppe: "Hafenanhänger" });
dazu({ id: "hafen_laden_licht", station: "bindestein", ergebnis: "reise:hafenanhaenger", ...PRODUKTION_BALANCE.hafen_laden_licht, zutaten: [{ g: ["seelenlicht"], n: 1 }], stufe: 0, gruppe: "Hafenanhänger" });
dazu({ id: "waage_laden", station: "bindestein", ergebnis: "reise:ring_waage", ...PRODUKTION_BALANCE.waage_laden, zutaten: [{ g: ["splitter"], n: 2 }], stufe: 0, gruppe: "Ring der Waage" });
dazu({ id: "waage_laden_licht", station: "bindestein", ergebnis: "reise:ring_waage", ...PRODUKTION_BALANCE.waage_laden_licht, zutaten: [{ g: ["seelenlicht"], n: 1 }], stufe: 0, gruppe: "Ring der Waage" });
/* Reise-Schmuck entladen (Nutzer 16.12., wie bei den Waffen): die Ladungen verfallen, danach ist das Stück wieder handelbar */
for (const [id, g, gruppe] of [["wacht_entladen", "amulett_der_wacht", "Amulett der Wacht"], ["hafen_entladen", "hafenanhaenger", "Hafenanhänger"], ["waage_entladen", "ring_waage", "Ring der Waage"]])
  dazu({ id, station: "bindestein", ergebnis: "reiseleer:" + g, level: 1, zutaten: [], xp: 0, ticks: 1, stufe: 0, gruppe });
dazu({ id: "federsiegel", station: "bindestein", ergebnis: "federsiegel", ...PRODUKTION_BALANCE.federsiegel, zutaten: [{ g: ["rabenfedern"], n: 25 }, { g: ["splitter"], n: 50 }], stufe: 2, gruppe: "Siegel" });
dazu({ id: "splitterkern_einsetzen", station: "bindestein", ergebnis: "merker:splitterkern_wegstein", ...PRODUKTION_BALANCE.splitterkern_einsetzen, zutaten: [{ g: ["splitterkern"], n: 1 }], stufe: 2, gruppe: "Wegstein" });
dazu({ id: "waffe_entladen", station: "bindestein", ergebnis: "entladen:" + AN_WAFFE, ...PRODUKTION_BALANCE.waffe_entladen, zutaten: [], stufe: 0, gruppe: "Waffe laden" });
dazu({ id: "wegstein_laden_licht", station: "bindestein", ergebnis: "ladung:wegstein", ...PRODUKTION_BALANCE.wegstein_laden_licht, zutaten: [{ g: ["splitter"], n: 1 }, { g: ["seelenlicht"], n: 1 }], stufe: 0, gruppe: "Wegstein" });
/* B1 „Der Wegstein“: Quellstein, Lindenspan und geweihter Splitter an der Werkbank zum ungeweihten Wegstein fügen (Handwerk 10) */
dazu({ id: "wegstein_ungeweiht", station: "werkbank", ergebnis: "wegstein_ungeweiht", ...PRODUKTION_BALANCE.wegstein_ungeweiht, zutaten: [{ g: ["quellstein"], n: 1 }, { g: ["lindenspan"], n: 1 }, { g: ["geweihter_splitter"], n: 1 }], stufe: 0, gruppe: "Auftrag von Agnes", quest: "weidenhain_der_wegstein" });

/* Phase 3b Kochen (doku/konzepte/phase-3.md, Tabelle „Kochen“): Fisch am Feuer, Brot im Backofen, Suppe im Kessel, Eintopf am Herd. Wasser schöpft man am Brunnen in einen Krug.
 * Anbrennen: Chance sinkt mit dem Kochen-Level über dem Rezept, ab +30 brennt nichts mehr. Garpunkt (der Moment wie die Glut): das Stück brennt sicher nicht an und gibt 50 % mehr XP. */
export const BRENN_GRUND = 0.35, BRENN_BIS = 30;
export const brennChance = (level: number, r: Rezept): number => (r.verbrannt ? Math.max(0, (r.brenn ? r.brenn.grund : BRENN_GRUND) * (1 - (level - r.level) / (r.brenn ? r.brenn.bis : BRENN_BIS))) : 0);
/** Beruf eines Rezepts: eigener (Brauen → Kräuterkunde) oder der der Werkstatt */
export const rezeptBeruf = (r: Rezept): string => r.beruf || berufAn(r.station);
const fisch = (f: Bratfisch) => dazu({ id: `fisch_${f}_gebraten`, station: "feuer", ergebnis: `fisch_${f}_gebraten`, ...PRODUKTION_BALANCE[`fisch_${f}_gebraten`], zutaten: [{ g: [`fisch_${f}_roh`], n: 1 }], stufe: 0, gruppe: "Fisch", verbrannt: `fisch_${f}_verbrannt` });
fisch("bachling");
fisch("muehlbarsch");
fisch("moorhecht");
fisch("wels"); /* Phase 7 (#40) */
fisch("glutwels"); /* Phase 9 (#86): Kochen 65 */
/* Phase 10 (#92): Küstenfische und -gerichte. Räucherhering in der Räucherhütte der Möwenbucht (Wartezeit statt Anbrennen, nach G4) */
/* Kräuterkunde (#133, phase-5.md 5c): Brauen am Kessel – feste Rezepte je Level, Zutaten + leeres Fläschchen; Fehlschlag „Trüber Sud“ (25 % auf Rezeptstufe, 0 % ab +20),
   Moment „Siedepunkt“ (der Garpunkt des Kessels): kein Fehlschlag, 50 % mehr XP. XP und Level der Kräuterkunde */
{ const B = (id: Sud, z: [string, number][]) => dazu({ id: "brauen_" + id, station: "kessel", ergebnis: id, ...PRODUKTION_BALANCE[`brauen_${id}`], stufe: 0, gruppe: "Brauen", beruf: BERUF_KRAEUTER,
    zutaten: [...z.map(([g, n]) => ({ g: [g], n })), { g: ["leeres_flaeschchen"], n: 1 }], verbrannt: "trueber_sud", brenn: SUD_FEHLSCHLAG });
  B("kleiner_heiltrank", [["wegerich", 1]]); B("heiltrank", [["ringelblume", 1], ["wegerich", 1]]);
  B("atemtrank_schwach", [["moorgloeckchen", 1]]); B("steinhaut_schwach", [["eisenhut", 1], ["golemstein", 1]]);
  B("atemtrank_stark", [["moorgloeckchen", 2]]); B("steinhaut_stark", [["eisenhut", 2], ["golemstein", 1]]);
  B("moorfeuer_schwach", [["nebelkraut", 1], ["eisenhut", 1]]); B("nebelschleier_schwach", [["nebelkraut", 1], ["moorgloeckchen", 1]]);
  B("moorfeuer_stark", [["nebelkraut", 2], ["eisenhut", 1]]); B("nebelschleier_stark", [["nebelkraut", 2], ["moorgloeckchen", 1]]);
  B("lindentau_schwach", [["lindenbluete", 1], ["seelenlicht", 1]]); B("lindentau_stark", [["lindenbluete", 2], ["seelenlicht", 1]]);
  /* #176 Zunft-Tränke aus den Kräutern des Kräutergartens (Mondsalbei 70, Glutwurz 80, Splitterlilie 90) */
  B("mondsalbei_elixier", [["mondsalbei", 1], ["wegerich", 1]]); B("staerketrank_stark", [["mondsalbei", 1], ["eisenhut", 2]]);
  B("glutwurz_feuertrank", [["glutwurz", 1], ["nebelkraut", 1]]); B("splittersicht", [["glutwurz", 1], ["seelenlicht", 1]]);
  B("splitterlilien_trank", [["splitterlilie", 1], ["mondsalbei", 1]]);
  for (const K of KESSEL) WERKSTAETTEN.push({ id: K.id, station: "kessel", x: K.x, y: K.y, ort: K.region }); /* Kräuterhaus Waldmark, Heddas Hütte (Welt #35, #45) */
  /* A5 (KANON „Kräuter mit der Hand“): die Sichel fällt weg – kein Rezept mehr; vorhandene Sicheln bleiben als Gegenstand und lassen sich verkaufen */ }
/* Süden (#126): Fleisch und Gerichte (Heil-Staffel wie die Fische: 3 · 5 · 7 · 9) */
dazu({ id: "hasenbraten", station: "feuer", ergebnis: "hasenbraten", ...PRODUKTION_BALANCE.hasenbraten, zutaten: [{ g: ["hasenfleisch"], n: 1 }], stufe: 0, gruppe: "Braten", verbrannt: "fleisch_verbrannt" });
dazu({ id: "rinderbraten", station: "herd", ergebnis: "rinderbraten", ...PRODUKTION_BALANCE.rinderbraten, zutaten: [{ g: ["kuhfleisch"], n: 1 }], stufe: 0, gruppe: "Braten", verbrannt: "fleisch_verbrannt" });
dazu({ id: "wildschweinbraten", station: "feuer", ergebnis: "wildschweinbraten", ...PRODUKTION_BALANCE.wildschweinbraten, zutaten: [{ g: ["wildschweinfleisch"], n: 1 }], stufe: 0, gruppe: "Braten", verbrannt: "fleisch_verbrannt" });
dazu({ id: "wolfsgulasch", station: "kessel", ergebnis: "wolfsgulasch", ...PRODUKTION_BALANCE.wolfsgulasch, zutaten: [{ g: ["wolfsfleisch"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Suppe", verbrannt: "suppe_verbrannt" }); /* „mit Kräutern“ folgt mit der Kräuterkunde (#29) */
dazu({ id: "wildbretbraten", station: "herd", ergebnis: "wildbretbraten", ...PRODUKTION_BALANCE.wildbretbraten, zutaten: [{ g: ["wildbret"], n: 1 }], stufe: 0, gruppe: "Braten", verbrannt: "fleisch_verbrannt" }); /* #130: Hochlande, Heil-Staffel wie Fische (45 → 11, 65 → 15) */
fisch("hering"); fisch("klippenbarsch"); fisch("seeaal");
dazu({ id: "raeucherhering", station: "raeucherhuette", ergebnis: "raeucherhering", ...PRODUKTION_BALANCE.raeucherhering, zutaten: [{ g: ["fisch_hering_roh"], n: 1 }], stufe: 0, gruppe: "Räuchern", warten: 180 });
dazu({ id: "barsch_salzkruste", station: "feuer", ergebnis: "barsch_salzkruste", ...PRODUKTION_BALANCE.barsch_salzkruste, zutaten: [{ g: ["fisch_klippenbarsch_roh"], n: 1 }, { g: ["salz"], n: 1 }], stufe: 0, gruppe: "Kruste", verbrannt: "fisch_klippenbarsch_verbrannt" });
dazu({ id: "aalsuppe", station: "kessel", ergebnis: "aalsuppe", ...PRODUKTION_BALANCE.aalsuppe, zutaten: [{ g: ["fisch_seeaal_roh"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Suppe", verbrannt: "suppe_verbrannt" });
/* #176 Zunft-Fische (nur am Steg der Fischerzunft, Fischen 60): Silberbarsch 70 gebraten, Sturmhecht 80 in Kräuterkruste (Herd), Tiefseeaal 90 als Suppe (Kessel) */
fisch("silberbarsch");
dazu({ id: "sturmhecht_kraeuterkruste", station: "herd", ergebnis: "sturmhecht_kraeuterkruste", ...PRODUKTION_BALANCE.sturmhecht_kraeuterkruste, zutaten: [{ g: ["fisch_sturmhecht_roh"], n: 1 }, { g: ["wegerich"], n: 2 }], stufe: 0, gruppe: "Kruste", verbrannt: "fisch_sturmhecht_verbrannt" });
dazu({ id: "tiefseeaal_suppe", station: "kessel", ergebnis: "tiefseeaal_suppe", ...PRODUKTION_BALANCE.tiefseeaal_suppe, zutaten: [{ g: ["fisch_tiefseeaal_roh"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Suppe", verbrannt: "suppe_verbrannt" });
dazu({ id: "glutwels_salzkruste", station: "herd", ergebnis: "glutwels_salzkruste", ...PRODUKTION_BALANCE.glutwels_salzkruste, zutaten: [{ g: ["fisch_glutwels_roh"], n: 1 }, { g: ["salz"], n: 2 }], stufe: 0, gruppe: "Kruste", verbrannt: "fisch_glutwels_verbrannt" });
/* Phase 7 (#40): D3 Welspastete am Herd (Kochen 45), D1 Kettenglieder am Amboss (Schmieden 45, Quest-Rezept: 1 Splittereisenbarren → 1 Glied) */
dazu({ id: "welspastete", station: "herd", ergebnis: "welspastete", ...PRODUKTION_BALANCE.welspastete, zutaten: [{ g: ["fisch_wels_roh"], n: 1 }, { g: ["mehl"], n: 1 }], stufe: 0, gruppe: "Pastete", verbrannt: "fisch_wels_verbrannt" });
/* #174 Hauptstadt Kielmund (Welt 7a15f6624, kielmund_orte.json → stationen): Esse, Amboss und Werkbank der Werkstatt am Markt, Herd der Taverne,
   Räucherhütte am Hafen, Kessel im Fischerquartier */
WERKSTAETTEN.push({ id: "esse_kielmund", station: "esse", x: 6447.4, y: 7321.8, ort: "fl_201_225" }, { id: "amboss_kielmund", station: "amboss", x: 6450.4, y: 7321.6, ort: "fl_201_225" },
  { id: "werkbank_kielmund", station: "werkbank", x: 6456, y: 7327.4, ort: "fl_201_225" }, { id: "herd_kielmund_taverne", station: "herd", x: 6440, y: 7297.4, ort: "fl_201_225" },
  { id: "raeucherhuette_kielmund", station: "raeucherhuette", x: 6400.5, y: 7320.6, ort: "fl_186_225" }, { id: "kessel_kielmund", station: "kessel", x: 6472, y: 7365.4, ort: "fl_201_225" });
/* #141: Haferstedt und Netzbucht (Welt #140, 6a116f04) – Stationen an denselben Stellen der Baupläne wie in der Waldmark (welt/bedienstellen.json):
   Schmiede (dorf_schmiede_01) Esse und Amboss, Taverne (dorf_taverne_01) Herd und Kessel, Bäckerei (dorf_baeckerei_01) Backofen, der Brunnen am Markt; Netzbucht Feuer und Räucherhütte */
WERKSTAETTEN.push({ id: "esse_haferstedt", station: "esse", x: 6201.4, y: 6992.8, ort: "fl_186_211" }, { id: "amboss_haferstedt", station: "amboss", x: 6204.4, y: 6992.6, ort: "fl_186_211" },
  { id: "herd_haferstedt", station: "herd", x: 6209.2, y: 6967, ort: "fl_186_211" }, { id: "kessel_haferstedt", station: "kessel", x: 6211.5, y: 6967, ort: "fl_186_211" },
  { id: "backofen_haferstedt", station: "backofen", x: 6236.8, y: 6975.4, ort: "fl_186_211" }, { id: "brunnen_haferstedt", station: "brunnen", x: 6215, y: 6977.35, ort: "fl_186_211" },
  { id: "feuer_netzbucht", station: "feuer", x: 6147, y: 6933.25, ort: "fl_186_211" }, { id: "raeucherhuette_netzbucht", station: "raeucherhuette", x: 6132, y: 6932, ort: "fl_186_211" });
/* #190 Ankerholm (Welt 0b38c32d): Esse und Amboss in der Schmiede der Insel (Bauplan dorf_schmiede_01 bei 12276|9674, gleiche Stellen wie in Haferstedt) */
WERKSTAETTEN.push({ id: "esse_ankerholm", station: "esse", x: 12274.4, y: 9671.8, ort: "ankerholm" }, { id: "amboss_ankerholm", station: "amboss", x: 12277.4, y: 9671.6, ort: "ankerholm" });
/* Phase 11: Stationen der Hochlande, wo die Welt sie gebaut hat – Steinhag: Esse und Amboss (Schmiede, Bauplan wie in der Waldmark), Werkbank, Herd und Kessel (Taverne),
   Bindestein und Brunnen; Hohe Alm: Kessel der Käserei, Herd und Brunnen; Bergwerk: Esse, Amboss und Feuer; Feuer an der Passwacht; Kessel an der Einsiedelei
   (Welt d344565a, hochlande_orte.json → stationen) */
WERKSTAETTEN.push({ id: "esse_steinhag", station: "esse", x: 7002.4, y: 5913.8, ort: "fl_216_183" }, { id: "amboss_steinhag", station: "amboss", x: 7005.4, y: 5913.6, ort: "fl_216_183" },
  { id: "werkbank_steinhag", station: "werkbank", x: 7011, y: 5916.6 /* Welt: steinhag_werkbank 7011|5915,4, davor stehen */, ort: "fl_216_183" }, { id: "herd_steinhag", station: "herd", x: 7008.2, y: 5874, ort: "fl_216_183" },
  { id: "kessel_steinhag", station: "kessel", x: 7010.5, y: 5874, ort: "fl_216_183" }, { id: "bindestein_steinhag", station: "bindestein", x: 6996.5, y: 5889.5, ort: "fl_216_183" },
  { id: "brunnen_steinhag", station: "brunnen", x: 6990, y: 5888.35, ort: "fl_216_183" }, { id: "kessel_alm", station: "kessel", x: 7198, y: 6002, ort: "fl_216_183" },
  { id: "brunnen_alm", station: "brunnen", x: 7191, y: 6005.35, ort: "fl_216_183" }, { id: "feuer_passwacht", station: "feuer", x: 6959, y: 5614.6, ort: "fl_216_169" },
  { id: "feuer_bergwerk", station: "feuer", x: 7126.5, y: 5810.5, ort: "fl_216_169" }, { id: "esse_bergwerk", station: "esse", x: 7139.4, y: 5820.8, ort: "fl_216_169" },
  { id: "amboss_bergwerk", station: "amboss", x: 7142.4, y: 5820.6, ort: "fl_216_169" }, { id: "herd_alm", station: "herd", x: 7178, y: 6007.4, ort: "fl_216_183" },
  { id: "kessel_einsiedelei", station: "kessel", x: 7336, y: 5669.4, ort: "fl_216_169" });
/* Phase 10, G-Quests (#118): G2 Lampenöl im Kessel am Wärterhaus des Leuchtturms und die Splitterglut am Bindestein; G4 das Fischernetz an der Werkbank */
WERKSTAETTEN.push({ id: "kessel_leuchtturm", station: "kessel", x: 6190, y: 7039.5, ort: "fl_186_211" });
dazu({ id: "lampenoel", station: "kessel", ergebnis: "lampenoel", ...PRODUKTION_BALANCE.lampenoel, zutaten: [{ g: ["fisch_hering_roh"], n: 5 }], stufe: 0, gruppe: "Das Leuchtfeuer", quest: "kueste_das_leuchtfeuer" });
dazu({ id: "splitterglut", station: "bindestein", ergebnis: "splitterglut", ...PRODUKTION_BALANCE.splitterglut, zutaten: [{ g: ["seelenlicht"], n: 1 }, { g: ["splitter"], n: 5 }], stufe: 0, gruppe: "Das Leuchtfeuer", quest: "kueste_das_leuchtfeuer" });
dazu({ id: "fischernetz", station: "werkbank", ergebnis: "fischernetz", ...PRODUKTION_BALANCE.fischernetz, zutaten: [{ g: ["garn"], n: 4 }], stufe: 0, gruppe: "Netze für die Möwenbucht", quest: "kueste_netze_fuer_die_moewenbucht" });
/* Phase 9, F-Quests (#118): Glutbrunn – Esse und Amboss in der Schmiede (dorf_schmiede_01 wie in der Waldmark), der Herd daneben (Welt: glutbrunn_herd, für F4),
   die Werkbank (glutbrunn_werkbank); F2: das Pfannenblech für Ruwens Siedepfanne (Amboss, Schmieden 50, nur in der Quest) */
WERKSTAETTEN.push({ id: "esse_glutbrunn", station: "esse", x: 7114.4, y: 6947.8, ort: "fl_216_211" }, { id: "amboss_glutbrunn", station: "amboss", x: 7117.4, y: 6947.6, ort: "fl_216_211" },
  { id: "herd_glutbrunn", station: "herd", x: 7121, y: 6946, ort: "fl_216_211" }, { id: "werkbank_glutbrunn", station: "werkbank", x: 7123, y: 6953, ort: "fl_216_211" });
dazu({ id: "pfannenblech", station: "amboss", ergebnis: "pfannenblech", ...PRODUKTION_BALANCE.pfannenblech, zutaten: [{ g: ["barren_splittereisen"], n: 2 }], stufe: 0, gruppe: "Ruwens Siederei", quest: "glutsande_salz_und_feuer" });
/* Phase 8, E-Quests (#118): Glocke von Grauwacht (E2, Quest-Rezepte), Hammeleintopf („Mettes Schafe“); Herd und Kessel der Abteiküche ab Stadtstufe „abtei“ (E1) */
WERKSTAETTEN.push({ id: "herd_abtei", station: "herd", x: 6684.5, y: 5783.5, ort: "fl_201_169", schalter: "grauwacht_abtei", gesperrt: "Die Küche der Abtei ist kalt. Hier kocht erst wieder jemand, wenn die Schwestern zurück sind." },
  { id: "kessel_abtei", station: "kessel", x: 6678, y: 5784, ort: "fl_201_169", schalter: "grauwacht_abtei", gesperrt: "Die Küche der Abtei ist kalt. Hier kocht erst wieder jemand, wenn die Schwestern zurück sind." });
dazu({ id: "glockenbronze", station: "esse", ergebnis: "barren_glockenbronze", ...PRODUKTION_BALANCE.glockenbronze, zutaten: [{ g: ["erz_kupfer"], n: 4 }, { g: ["erz_splittereisen"], n: 1 }], stufe: 0, gruppe: "Die Glocke von Grauwacht", quest: "grauwacht_die_glocke" });
/* #156: gegossen wird am Herd der Abtei, es zählt aber zum Schmieden (E2 setzt Schmieden 45 voraus, nicht Kochen) */
dazu({ id: "glocke", station: "herd", ergebnis: "glocke_neu", ...PRODUKTION_BALANCE.glocke, zutaten: [{ g: ["barren_glockenbronze"], n: 4 }], stufe: 0, gruppe: "Die Glocke von Grauwacht", quest: "grauwacht_die_glocke", beruf: "schmieden" });
dazu({ id: "kloeppel", station: "hand", ergebnis: "kloeppel", ...PRODUKTION_BALANCE.kloeppel, zutaten: [{ g: ["stamm_kernbaum"], n: 1 }], stufe: 0, gruppe: "Die Glocke von Grauwacht", quest: "grauwacht_die_glocke" });
/* #160 (Block H, Kennungen nach doku/quests/h-bausteine.md): Käselaib (H2, Herd der Alm) und Grubenstempel (H3) – nur über die Quests (QuestDef.sperren.herstellen; der Käse bleibt nach H2 frei, wenn die Quest es so sperrt) */
dazu({ id: "kaeselaib", station: "herd", ergebnis: "kaeselaib", ...PRODUKTION_BALANCE.kaeselaib, zutaten: [{ g: ["ziegenmilch"], n: 3 }, { g: ["lab"], n: 1 }], stufe: 0, gruppe: "Käse", quest: H_QUESTS.h2, verbrannt: "suppe_verbrannt" });
dazu({ id: "grubenstempel", station: "werkbank", ergebnis: "grubenstempel", ...PRODUKTION_BALANCE.grubenstempel, zutaten: [{ g: ["stamm_kernbaum"], n: 1 }], stufe: 0, gruppe: "Tiefer als erlaubt", quest: H_QUESTS.h3 });
dazu({ id: "hammeleintopf", station: "herd", ergebnis: "hammeleintopf", ...PRODUKTION_BALANCE.hammeleintopf, zutaten: [{ g: ["hammelfleisch"], n: 1 }, { g: ["ringelblume"], n: 1 } /* #156: Querverbindung 8 – Ringelblume aus den Obstwiesen */, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Eintopf", verbrannt: "suppe_verbrannt" });
/* D3 „Wels im Trüben“: Herd und Kessel in der Taverne „Zur Furt“ in Graufurt (dorf_taverne_01 wie in der Waldmark), offen für alle */
WERKSTAETTEN.push({ id: "herd_zur_furt", station: "herd", x: 6698.2, y: 6536, ort: "graufurt" }, { id: "kessel_zur_furt", station: "kessel", x: 6700.5, y: 6536, ort: "graufurt" });
/* C1 „Schwarze Federn“: Brückenplanken aus Moorweide an Harms Werkbank in Rabenmoor (Handwerk 25, nur während der Quest) */
WERKSTAETTEN.push({ id: "werkbank_rabenmoor", station: "werkbank", x: 6309.5, y: 6703.5, ort: "rabenmoor" });
dazu({ id: "brueckenplanke", station: "werkbank", ergebnis: "brueckenplanke", ...PRODUKTION_BALANCE.brueckenplanke, zutaten: [{ g: ["stamm_moorweide"], n: 1 }], stufe: 0, gruppe: "Auftrag des Schulzen", quest: "rabenmoor_schwarze_federn" });
dazu({ id: "kettenglied", station: "amboss", ergebnis: "kettenglied", ...PRODUKTION_BALANCE.kettenglied, zutaten: [{ g: ["barren_splittereisen"], n: 1 }], stufe: 0, gruppe: "Auftrag der Wacht", quest: "graufurt_die_faehrkette" });
dazu({ id: "krug_wasser", station: "brunnen", ergebnis: "krug_wasser", ...PRODUKTION_BALANCE.krug_wasser, zutaten: [{ g: ["krug"], n: 1 }], stufe: 0, gruppe: "Wasser" });
dazu({ id: "brot_backen", station: "backofen", ergebnis: "brot", ...PRODUKTION_BALANCE.brot_backen, zutaten: [{ g: ["mehl"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Brot", verbrannt: "brot_verbrannt" });
dazu({ id: "fischsuppe", station: "kessel", ergebnis: "fischsuppe", ...PRODUKTION_BALANCE.fischsuppe, zutaten: [{ g: ["fisch_muehlbarsch_roh"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Suppe", verbrannt: "suppe_verbrannt" });
dazu({ id: "bauerneintopf", station: "herd", ergebnis: "bauerneintopf", ...PRODUKTION_BALANCE.bauerneintopf, zutaten: [{ g: ["kuhfleisch"], n: 1 }, { g: ["mehl"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Eintopf", verbrannt: "suppe_verbrannt" });
/* Fischen: Angelrute (Handwerk 1) und Reuse (Handwerk 20) an der Werkbank */
dazu({ id: "angelrute", station: "werkbank", ergebnis: "angelrute", ...PRODUKTION_BALANCE.angelrute, zutaten: [{ g: ["stamm_eiche"], n: 1 }, { g: ["garn"], n: 1 }], stufe: 0, gruppe: "Fischen" });
dazu({ id: "reuse", station: "werkbank", ergebnis: "reuse", ...PRODUKTION_BALANCE.reuse, zutaten: [{ g: ["stamm_tanne"], n: 2 }, { g: ["garn"], n: 3 }], stufe: 0, gruppe: "Fischen" });

/* Phase 3c B2 „Wasser auf die Mühle“ (shared/quest_b2.ts): Quest-Rezepte – Schütztafeln und Hanftau an der Werkbank, Eisenbänder am Amboss (1 Barren → 2 Bänder) */
const B2 = "weidenhain_wasser_auf_die_muehle";
dazu({ id: "schuetztafel", station: "werkbank", ergebnis: "schuetztafel", ...PRODUKTION_BALANCE.schuetztafel, zutaten: [{ g: ["stamm_tanne"], n: 2 }], stufe: 0, gruppe: "Auftrag des Müllers", quest: B2 });
dazu({ id: "eisenbaender", station: "amboss", ergebnis: "eisenband", menge: 2, ...PRODUKTION_BALANCE.eisenbaender, zutaten: [{ g: ["barren_eisen"], n: 1 }], stufe: 0, gruppe: "Auftrag des Müllers", quest: B2, auchQuest: ["erlengrund_klemmende_saege"] }); /* S4 (#126): Eisenbänder für das Wasserrad der Sägemühle */
dazu({ id: "schiffsbeschlaege", station: "amboss", ergebnis: "schiffsbeschlaege", ...PRODUKTION_BALANCE.schiffsbeschlaege, zutaten: [{ g: ["barren_kupfer"], n: 1 }], stufe: 0, gruppe: "Auftrag von Telse", quest: "ankerholm_gestrandet" }); /* #190 Ankerholm: Beschläge für die Seeschwalbe */
dazu({ id: "hanftau", station: "werkbank", ergebnis: "hanftau", ...PRODUKTION_BALANCE.hanftau, zutaten: [{ g: ["garn"], n: 4 }], stufe: 0, gruppe: "Auftrag des Müllers", quest: B2 });
/* Werkstatt Weidenhain in Tebbes Schuppen: erst nach B2 (Schalter werkstatt_weidenhain); Esse und Amboss folgen, sobald die Welt sie aufstellt (#64) */
/* Süden (#126): Werkbank in der Sägemühle (nach S4: saegemuehle_frei), Esse und Amboss in der Schmiede von Lehmfurt (Stellen aus welt/festland/plan_sueden.json) */
WERKSTAETTEN.push({ id: "werkbank_saegemuehle", station: "werkbank", x: 6395, y: 7007.6, ort: "fl_186_211", schalter: "saegemuehle_frei", gesperrt: "Bodos Werkbank. Solange das Wasserrad klemmt, steht hier alles still." },
  { id: "esse_lehmfurt", station: "esse", x: 6466.4, y: 7239.8, ort: "fl_201_225" }, { id: "amboss_lehmfurt", station: "amboss", x: 6469.4, y: 7239.6, ort: "fl_201_225" });
WERKSTAETTEN.push({ id: "werkbank_weidenhain", station: "werkbank", x: 6447, y: 6671.5, ort: "weidenhain", schalter: "werkstatt_weidenhain", gesperrt: "Tebbes Werkbank. Er lässt erst jemanden ran, wenn das Wehr wieder hält.",
  bereich: [6443.5, 6672.9, 6448.5, 6675] /* nur von vorn (Welt, #64): der Schuppen ist im Gehraster ein voller Block, hinten liegt die Rückwand */ });

/* ───────── A5 (#180, doku/konzepte/gegnerbeute-berufe.md, vom Nutzer abgesegnet 27./28.11.): Gegnerbeute in die Berufe – nur neue Rezepte, keine neuen Rohstoffe.
   Hier die fünf, die ohne neue Bausteine auskommen; Köder, Leichtfuß, Aufwertungen, Wachtsiegel und grüne Ladung folgen mit Systeme. Werte und XP: Integration (Staffel der Nachbarrezepte). ───────── */
dazu({ id: "krebsscheren_salzkruste", station: "feuer", ergebnis: "krebsscheren_salzkruste", ...PRODUKTION_BALANCE.krebsscheren_salzkruste, zutaten: [{ g: ["krebsschere"], n: 1 }, { g: ["salz"], n: 1 }], stufe: 0, gruppe: "Kruste", verbrannt: "fleisch_verbrannt" });
dazu({ id: "scherenragout", station: "kessel", ergebnis: "scherenragout", ...PRODUKTION_BALANCE.scherenragout, zutaten: [{ g: ["krebsschere"], n: 1 }, { g: ["wolfsfleisch"], n: 1 }, { g: ["krug_wasser"], n: 1 }], stufe: 0, gruppe: "Suppe", verbrannt: "suppe_verbrannt" });
for (const [id, z] of [["panzersud", [["eisenhut", 1], ["krebsschere", 1]]], ["steinhaut_sehr_stark", [["eisenhut", 2], ["chitin", 1]]]] as [Sud, [string, number][]][])
  dazu({ id: "brauen_" + id, station: "kessel", ergebnis: id, ...PRODUKTION_BALANCE[`brauen_${id}`], stufe: 0, gruppe: "Brauen", beruf: BERUF_KRAEUTER,
    zutaten: [...z.map(([g, n]) => ({ g: [g], n })), { g: ["leeres_flaeschchen"], n: 1 }], verbrannt: "trueber_sud", brenn: SUD_FEHLSCHLAG });
dazu({ id: "fellhaube", station: "werkbank", ergebnis: "fellhaube", ...PRODUKTION_BALANCE.fellhaube, zutaten: [{ g: ["wolfsfell"], n: 3 }, { g: ["garn"], n: 1 }], stufe: 0, gruppe: "Fell" });

/* ───────── A5 (#180) mit den Bausteinen von Systeme (351fcc2ed): Federköder, Leichtfuß-Trank, Aufwertungen (Fellfutter, Chitinplatten, Wachtstahl),
   Wachtsiegel (einmalige Reise nach Grauwacht) und grüne Ladung. Aufwertung „+1 Stufe“: legendäre Stücke bekommen die Abwehr der mythischen Stufe
   (Chitin nur die Fernkampf-Abwehr), Anforderung = Rezeptstufe – Werte in gegenstaende.ts (A5-Block) ───────── */
export const AUFWERTUNGEN: { mittel: string; station: StationId; level: number; stuecke: [string, number][]; endung: string }[] = [
  { mittel: "fellfutter", station: "werkbank", level: 55, stuecke: [["jaegerkapuze_legendaer", 1], ["jaegerwams_legendaer", 2], ["jaegerhose_legendaer", 1]], endung: "_fell" },
  { mittel: "chitinplatten", station: "amboss", level: 60, stuecke: [["sternenschild_legendaer", 2]], endung: "_chitin" },
  { mittel: "wachtstahl", station: "amboss", level: 60, stuecke: [["eisenwachthelm_legendaer", 1], ["eisenwacht_legendaer", 2], ["eisenbeinschienen_legendaer", 2]], endung: "_wachtstahl" },
];
dazu({ id: "fellfutter", station: "werkbank", ergebnis: "fellfutter", ...PRODUKTION_BALANCE.fellfutter, zutaten: [{ g: ["wolfsfell"], n: 2 }, { g: ["garn"], n: 1 }], stufe: 0, gruppe: "Fell" });
dazu({ id: "chitinplatten", station: "amboss", ergebnis: "chitinplatten", ...PRODUKTION_BALANCE.chitinplatten, zutaten: [{ g: ["chitin"], n: 2 }, { g: ["barren_splittereisen"], n: 1 }], stufe: 0, gruppe: "Beschläge" });
dazu({ id: "wachtstahl", station: "esse", ergebnis: "wachtstahl", ...PRODUKTION_BALANCE.wachtstahl, zutaten: [{ g: ["barren_eisen"], n: 1 }, { g: ["wachtstein"], n: 1 }], stufe: 0, gruppe: "Barren" });
for (const A of AUFWERTUNGEN) for (const [stueck, n] of A.stuecke)
  dazu({ id: stueck + A.endung, station: A.station, ergebnis: stueck + A.endung, level: A.level, zutaten: [{ g: [stueck], n: 1 }, { g: [A.mittel], n }], xp: 60 * n, ticks: 4, stufe: 0, gruppe: "Aufwertung", aufwertung: true });
dazu({ id: "federkoeder", station: "werkbank", ergebnis: "federkoeder", ...PRODUKTION_BALANCE.federkoeder, zutaten: [{ g: ["federn"], n: 1 }, { g: ["garn"], n: 1 }], stufe: 0, gruppe: "Köder", beruf: "fischen", menge: 5 });
dazu({ id: "brauen_leichtfuss_trank", station: "kessel", ergebnis: "leichtfuss_trank", ...PRODUKTION_BALANCE.brauen_leichtfuss_trank, stufe: 0, gruppe: "Brauen", beruf: BERUF_KRAEUTER,
  zutaten: [{ g: ["federn"], n: 1 }, { g: ["wegerich"], n: 1 }, { g: ["leeres_flaeschchen"], n: 1 }], verbrannt: "trueber_sud", brenn: SUD_FEHLSCHLAG });
dazu({ id: "wachtsiegel", station: "bindestein", ergebnis: "wachtsiegel", ...PRODUKTION_BALANCE.wachtsiegel, zutaten: [{ g: ["wachtstein"], n: 1 }, { g: ["splitter"], n: 25 }], stufe: 0, gruppe: "Siegel" });
for (const [sel, W] of Object.entries(WAFFE_LADEN))
  dazu({ id: `waffe_laden_${sel}_gruen`, station: "bindestein", ergebnis: "ladung:" + AN_WAFFE, fuer: sel, level: Math.max(55, W.level), zutaten: [{ g: ["splitter"], n: 1 }, { g: ["gruenlicht_kern"], n: 1 }],
    xp: W.xp + 3, ticks: 1, stufe: 0, gruppe: "Waffe laden", ladungArt: "gruen" });
/* A3 (KANON „Schmieden ab Stufe 1“, Wunsch des Nutzers 28.11.): auf Schmieden 1 gab es außer Quest-Teilen nichts am Amboss –
   Trainingsschwert und Trainingsschild aus je einem Kupferbarren, kleine XP; die Gegenstände bleiben, wie sie sind */
dazu({ id: "ritterschwert", station: "amboss", ergebnis: "ritterschwert", ...PRODUKTION_BALANCE.ritterschwert, zutaten: [{ g: ["barren_kupfer"], n: 1 }], stufe: 0, gruppe: "Training" });
dazu({ id: "rundschild", station: "amboss", ergebnis: "rundschild", ...PRODUKTION_BALANCE.rundschild, zutaten: [{ g: ["barren_kupfer"], n: 1 }], stufe: 0, gruppe: "Training" });

/* Handwerkteilung (Nutzer 09.12.2026): Holzkunst behält die Werkbank, die Schneiderei bekommt den Schneidertisch neben jeder Werkbank.
   Standorte als Vorschlag (nächstes begehbares Feld neben der Werkbank), Welt bestätigt sie und baut die Modelle. */
for (const [id, ort, dx, dy] of [["kielmund", "fl_201_225", -3, 0], ["steinhag", "fl_216_183", 3, 0], ["glutbrunn", "fl_216_211", 3, 0], ["rabenmoor", "rabenmoor", -3, 0], ["saegemuehle", "fl_186_211", 3, 0], ["weidenhain", "weidenhain", 3, 0]] as [string, string, number, number][]) {
  const W = WERKSTAETTEN.find((w) => w.id === "werkbank_" + id); if (W) WERKSTAETTEN.push({ id: "schneidertisch_" + id, station: "schneidertisch", x: W.x + dx, y: W.y + dy, ort, ...(W.schalter ? { schalter: W.schalter, gesperrt: W.gesperrt } : {}) }); } /* Weidenhain: wie Tebbes Werkbank erst nutzbar, wenn das Wehr hält */
/** Was die Schneiderei herstellt: Garn, Stoff, Leder, Fell, Roben, Kapuzen, Hosen, Röcke, Wämser, Aufwertungen und die Netze und Taue der Aufträge (Rezept-Zuordnung: doku/konzepte/big-update/handwerk-rezepte.csv) */
export const istSchneiderei = (r: { id: string; gruppe: string }): boolean => ["garn", "stoff_hanf", "fischernetz", "hanftau"].includes(r.id) || ["Leder", "Stoff", "Fell", "Aufwertung"].includes(r.gruppe) || /^(Kapuze|Hose|Rock|Wams|Robe) /.test(r.gruppe);
for (const r of REZEPTE) if (r.station === "werkbank" && !r.beruf && istSchneiderei(r)) r.station = "schneidertisch";

/** Die Hölzer vom schwächsten zum stärksten (Stufe der Bäume in shared/holz.ts) */
const HOELZER = ["stamm_eiche", "stamm_tanne", "stamm_eibe", "stamm_moorweide", "stamm_kernbaum", "stamm_weltenbaum"];
/** Wie eine Zutat im Herstellfenster heißt: eine Sorte mit ihrem Namen, jedes Holz „Irgendein Holz“, ab einer Stufe „Eibenstamm oder besser“, sonst die Sorten mit „ / “ */
export function zutatText(g: string[], name: (g: string) => string): string {
  if (g.length === 1) return name(g[0]);
  const i = HOELZER.indexOf(g[0]);
  if (i >= 0 && g.length === HOELZER.length - i && g.every((x, k) => x === HOELZER[i + k])) return i === 0 ? "Irgendein Holz" : `${name(g[0])} oder besser`;
  return g.map(name).join(" / "); }
/* Positionen aus realtime/welt/stationen_orte.json (Leitstelle 15.12., Werkstatt); die Texte in STATIONEN folgen dem ersten Standort jeder Station */
/** Stationen, die die Werkstatt neu setzen darf (ws_…, „station“ in der Datei) */
export const NEU_STATIONEN: WeltStation[] = ["amboss", "esse", "werkbank", "schneidertisch", "bindestein"];
stellenAbgleichen(WERKSTAETTEN, STATIONEN_ORTE.werkstaetten, (id, o) => NEU_STATIONEN.includes(o.station as WeltStation) ? { id, station: o.station as WeltStation, x: o.x, y: o.y, ort: weltRegionBei(o.x, o.y) || "waldmark" } : null);
for (const [st, id] of [["esse", "esse"], ["amboss", "amboss"], ["werkbank", "werkbank_osthof"], ["schneidertisch", "schneidertisch_osthof"], ["bindestein", "bindestein_linde"]] as [WeltStation, string][]) stelleSetzen(STATIONEN[st], STATIONEN_ORTE.werkstaetten[id]);
/* Kollision an Stationen (Nutzer, nach Build 104): die Felder unter allen Werkstätten und Kochstellen sind im Gehraster der Welt gesperrt – dieselbe Liste, die die App
   bekommt (godot/netz/werkzeug/handwerk.mjs: WERKSTAETTEN dieser Datei), dieselben Maße (shared/stationen_kollision.ts). Test: test/stationen-kollision.test.mjs */
weltFelderSperren(WERKSTAETTEN.flatMap((w) => stationsFelder(w.station, w.x, w.y)));
