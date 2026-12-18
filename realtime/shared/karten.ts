/*
 * Die Kampfkarten der Kampagnen (aus dem Würfelspiel übernommen: 12 × 9 Felder, gemalte Bilder).
 * Zeilen als Text: „.“ frei, „~“ Wasser (versperrt den Weg, nicht die Sicht), Buchstaben sind Hindernisse (M Mauer, K Kiste/Sack, T Baum/Schilf).
 */
import type { Lager, Probe, KartenRaster } from "./karte";
import { WALDWEG_ZEILEN, WALDWEG_START, WALDWEG_LAGER, WALDWEG_DEKO, WALDWEG_BAEUME } from "./waldweg";
import { WELTKAMPF } from "./weltzonen";
/* Zonen Stufe 2 (25.11.2026): EINE Kampfwelt für die ganze offene Welt. Alle Regionen (werkzeug/weltzonen.py) werden zu einer Karte „welt“
   zusammengesetzt – in Weltfeldern, links oben bei (WELT_X0, WELT_Y0). Ein Held bleibt beim Gang über eine Regionsgrenze in derselben Simulation:
   kein Wechsel der Verbindung, kein Vorverbinden, Gegner und Beute sind über Grenzen hinweg sichtbar. Aggro, Leine, Streifen und Stufe
   gelten je Lager (aus dem Gebiet, aus dem es stammt); Mehrkampf-Bereiche in Feldern der ganzen Welt. */
export const WELT_X0 = Math.min(...WELTKAMPF.map((z) => z.x0)), WELT_Y0 = Math.min(...WELTKAMPF.map((z) => z.y0));
const WELT_B = Math.max(...WELTKAMPF.map((z) => z.x0 + z.b)) - WELT_X0, WELT_H = Math.max(...WELTKAMPF.map((z) => z.y0 + z.h)) - WELT_Y0;
/** Die eine Kampfwelt (gleiches Objekt für jede Region – so erkennt der Browser, dass er beim Regionswechsel in derselben bleibt) */
export const WELTZONE = { karte: "welt", x0: WELT_X0, y0: WELT_Y0, b: WELT_B, h: WELT_H };
/** Kampfgebiete der offenen Welt je Region: jede Region gehört zur einen Kampfwelt */
export const WELTZONEN: Record<string, { karte: string; x0: number; y0: number; b: number; h: number }> = Object.fromEntries(WELTKAMPF.map((z) => [z.region, WELTZONE]));
/** Region an einer Stelle der Welt (Weltfelder) – für Beute am Boden und die gemerkte Stelle */
export function weltRegionBei(wx: number, wy: number): string { let best = "", fl = Infinity; for (const z of WELTKAMPF) if (wx >= z.x0 && wy >= z.y0 && wx < z.x0 + z.b && wy < z.y0 + z.h && z.b * z.h < fl) { fl = z.b * z.h; best = z.region; } return best || "waldmark"; }
/** Das Gehraster der ganzen Welt: frei, wo irgendeine Region frei ist (erst beim ersten Gebrauch gebaut, etwa 30 Mio. Felder).
 *  Ladezeit (Leitstelle 02.12., Befund Bugs): direkt als Feld aus den Lauflängen (1 = versperrt, wie karte.ts FELS) – ohne den Umweg über Text-Zeilen,
 *  die setzeKarte wieder zerlegt (vorher etwa 2,2 s am Rechner, 7–9 s am Handy). Wird nie beschrieben (außer den Stationsfeldern beim Bau), darum teilen sich alle Simulationen dasselbe Feld. */
let weltRasterFertig: KartenRaster | null = null;
/** Kollision an Stationen (Nutzer, nach Build 104): Felder, die zusätzlich gesperrt sind – Werkstätten, Kochstellen, Bankschalter und Bankkisten
 *  (handwerk.ts und bank.ts melden ihre Stellen an, shared/stationen_kollision.ts rechnet die Felder wie die App). Kommt eine Meldung erst nach dem Bau des Rasters, gilt sie sofort. */
const WELT_SPERREN: [number, number][][] = [];
const sperrenIn = (R: KartenRaster, felder: [number, number][]): void => { for (const [x, y] of felder) { const i = x - WELT_X0, j = y - WELT_Y0; if (i >= 0 && j >= 0 && i < R.b && j < R.h) R.fels[j * R.b + i] = 1; } };
export function weltFelderSperren(felder: [number, number][]): void { WELT_SPERREN.push(felder); if (weltRasterFertig) sperrenIn(weltRasterFertig, felder); }
export function weltRaster(): KartenRaster { if (weltRasterFertig) return weltRasterFertig;
  const fels = new Uint8Array(WELT_B * WELT_H).fill(1);
  for (const z of WELTKAMPF) { const dx = z.x0 - WELT_X0, dy = z.y0 - WELT_Y0; (((z as { lauf?: string[] }).lauf) || z.zeilen).forEach((l, j) => { /* (alte weltzonen.ts ohne Lauflängen: dieselbe Schleife, nur längere Läufe) */
    const o = (dy + j) * WELT_B; let i = dx, n = 0;
    for (let k = 0; k < l.length; k++) { const c = l.charCodeAt(k); if (c >= 48 && c <= 57) { n = n * 10 + c - 48; continue; } const m = n || 1; n = 0; if (c === 46) fels.fill(0, o + i, o + i + m); i += m; } }); }
  weltRasterFertig = { b: WELT_B, h: WELT_H, fels }; for (const f of WELT_SPERREN) sperrenIn(weltRasterFertig, f);
  return weltRasterFertig; }
/** Nur für Alt-Leser: das Raster als Text-Zeilen („.“ frei, „T“ versperrt) – langsam, setzeKarte nimmt das Raster direkt */
let weltZeilenFertig: string[] | null = null;
function weltZeilen(): string[] { if (weltZeilenFertig) return weltZeilenFertig; const R = weltRaster(), z: string[] = [];
  for (let j = 0; j < R.h; j++) { let t = ""; for (let i = 0; i < R.b; i += 4096) t += String.fromCharCode(...Array.from(R.fels.subarray(j * R.b + i, j * R.b + Math.min(R.b, i + 4096)), (v) => (v ? 84 : 46))); z.push(t); }
  return (weltZeilenFertig = z); }
/** Lager aller Gebiete in der einen Kampfwelt (Positionen in halben Weltfeldern wie in weltzonen.ts, setzeKarte rechnet mit FEIN um) */
const WELT_LAGER: Lager[] = (() => { let g = 0; return WELTKAMPF.flatMap((z) => { const dx = (z.x0 - WELT_X0) / 2, dy = (z.y0 - WELT_Y0) / 2, basis = g; g += z.lager.length + 1;
  return z.lager.map((l) => ({ ...l, x: l.x + dx, y: l.y + dy, ...(l.streif ? { streif: [l.streif[0] + dx, l.streif[1] + dy, l.streif[2] + dx, l.streif[3] + dy] } : {}) /* #143 */, gruppe: basis + l.gruppe, aggro: l.aggro ?? z.aggro, leine: l.leine ?? z.leine, wandern: l.wandern ?? z.wandern, stufe: z.stufe })); /* je Lager vor Region (LAGER_REICH, lager.json wandern/leine, 15.12.) */ }); })();
const WELT_MEHRKAMPF = WELTKAMPF.flatMap((z) => z.mehrkampf.map(([a, b, c, d]) => [a + z.x0 - WELT_X0, b + z.y0 - WELT_Y0, c + z.x0 - WELT_X0, d + z.y0 - WELT_Y0]));
/** Eine Schleuse: Solange sie offen ist, kriechen alle `takt` Sekunden Gegner aus dem Wasser (an den Quellen, höchstens `max` zugleich).
 *  Schließen: drei Sekunden ungestört am Hebel stehen. Erst wenn sie zu ist, kann der Kampf gewonnen werden. */
export interface Schleuse { x: number; y: number; quellen: number[][]; art: string; takt: number; erst: number; max: number; gesamt: number /* danach ist der Graben leer */ }
/** Ein Ausgang einer begehbaren Strecke: Wer mit dem Helden im Bereich steht (gemalte Felder), kann weiterreisen */
/* nach "welt": zurück in die offene Welt an genau die Stelle, an der man den Ausschnitt verlässt (sofort, ohne Knopf) */
export interface Ausgang { x0: number; x1: number; y0: number; y1: number; nach: "waldmark" | "weidenhain" | "welt"; text: string }
export interface KampfKarte { name: string; bild: string; zeilen: string[]; start: number[][]; lager: Lager[]; schleuse?: Schleuse; probe?: Probe; schuetz?: Lager[];
  /** Strecke statt Kampf: kein Sieg nötig, man verlässt sie über die Ausgänge */ weg?: boolean; ausgaenge?: Ausgang[];
  /** Raster schon in Rechenfeldern; Aggro- und Leinenweite der Monster (Rechenfelder) */ feinZeilen?: boolean; /** fertiges Gehraster (große Karten, nur mit feinZeilen): setzeKarte nimmt es statt der Zeilen */ raster?: () => KartenRaster; aggro?: number; leine?: number;
  /** Gegner streifen ohne Ziel um ihr Lager (Rechenfelder) */ wandern?: number;
  /** Mehrkampf-Gebiete [x0, y0, x1, y1] in Rechenfeldern; sonst gilt in der offenen Welt Einzelkampf */ mehrkampf?: number[][];
  /** Teil der offenen Welt: Weltfeld der linken oberen Ecke und Region (für den Rückweg und die gemerkte Stelle) */ ursprung?: [number, number]; weltRegion?: string;
  /** Bäume als einzelne Bilder mit Verdeckung (gemalte Felder, s = Maßstab, f = gespiegelt) */ deko?: { b: string; x: number; y: number; s: number; f?: boolean }[]; dekoBilder?: Record<string, { fuss: number[]; w: number; h: number }> }
const L = (art: string, x: number, y: number, gruppe: number): Lager => ({ art, x: x + 0.5, y: y + 0.5, gruppe });

/* Reihenfolge der Kampagnen (wie auf der Weltkarte) und ihrer Kämpfe. Danach richtet sich, was freigeschaltet ist – auf dem Server und im Spiel gleich. */
export const ORTREIHE = ["weidenhain", "rabenmoor", "graufurt", "grauwacht", "hochwacht", "krone"];
export const KAMPFFOLGE: Record<string, string[]> = { weidenhain: ["speicher", "muehle", "wehr"], rabenmoor: ["bohlenweg", "ried", "totenpfad", "schrein"] };
/** Stufe der Aufgabe je Ort: bestimmt mit der Gruppengröße die Stärke der Gegner (Server und Spiel gleich). Rabenmoor ist für Helden auf Stufe 1 anspruchsvoll. */
export const ORTSTUFE: Record<string, number> = { weidenhain: 1, rabenmoor: 2, ...Object.fromEntries(WELTKAMPF.map((z) => [z.karte, z.stufe])), welt: 1 /* die eine Kampfwelt: Stufe je Lager */ }; /* Kreuzwald: Stufe 3 (BESONDERS) */
/** Gebiete der offenen Welt mit gemeinsamen Kampfzonen (keine Kampagne): immer frei */
export const WELTGEBIETE = new Set([...WELTKAMPF.map((z) => z.karte), "welt"]);
/* Nebenkämpfe: freiwillig, frei, sobald der Ort selbst offen ist; sie zählen nicht für das Ende der Kampagne */
export const NEBENKAEMPFE: Record<string, string[]> = { weidenhain: ["nest", "ufer"] };
/** Strecken zwischen den Orten: immer begehbar */
export const STRECKEN = new Set(["waldweg", ...WELTKAMPF.map((z) => z.karte), "welt"]); /* die Kampfgebiete der offenen Welt teilen sich je eine Simulation */
const geschafft = (siege: Set<string>, ort: string) => { const f = KAMPFFOLGE[ort]; return Boolean(f && f.length && siege.has(ort + "/" + f[f.length - 1])); };
/** Wie viele Kampagnen der Reihe nach geschafft sind (Siege als „ort/kampf“) */
export function geschaffteKampagnen(siege: Set<string>): number { let n = 0; while (n < ORTREIHE.length && geschafft(siege, ORTREIHE[n])) n++; return n; }
/** Darf dieser Kampf begonnen werden? Erster Kampf eines Ortes: die vorige Kampagne ist geschafft. Sonst: der Kampf davor ist gewonnen. Gewonnene Kämpfe darf man wiederholen. */
export function darfKaempfen(siege: Set<string>, ort: string, kampf: string): boolean {
  if (STRECKEN.has(kampf)) return ORTREIHE.includes(ort) || WELTGEBIETE.has(ort);
  const f = KAMPFFOLGE[ort], o = ORTREIHE.indexOf(ort); if (o >= 0 && (NEBENKAEMPFE[ort] || []).includes(kampf)) return o === 0 || geschafft(siege, ORTREIHE[o - 1]);
  const i = f ? f.indexOf(kampf) : -1; if (i < 0 || o < 0) return false;
  if (i > 0) return siege.has(ort + "/" + f[i - 1]); return o === 0 || geschafft(siege, ORTREIHE[o - 1]);
}
/** Rechenfelder je gemaltem Feld (siehe setzeKarte) */
export const FEIN = 2;
export const KARTEN: Record<string, KampfKarte> = {
  /* Der Waldweg von der Waldmark nach Weidenhain (werkzeug/waldweg.py): links die Waldmark, rechts Weidenhain. An der Kreuzung führt ein Pfad nach oben auf eine Lichtung,
     auf der zwei Krötengruppen hausen. Sie greifen an, sobald ein Held auf 7 Rechenfelder herankommt, und verfolgen ihn ein gutes Stück. */
  waldweg: { name: "Der Waldweg", bild: "img/welt/waldweg.webp", zeilen: WALDWEG_ZEILEN, feinZeilen: true, start: WALDWEG_START, aggro: 7, leine: 16, weg: true,
    lager: WALDWEG_LAGER.map((l) => ({ ...l })), deko: WALDWEG_DEKO, dekoBilder: WALDWEG_BAEUME,
    ausgaenge: [{ x0: 0, x1: 0.8, y0: 0, y1: 18, nach: "waldmark", text: "Zurück in die Waldmark" }, { x0: 39.2, x1: 40, y0: 0, y1: 18, nach: "weidenhain", text: "Weiter nach Weidenhain" }] },
  /* Die Kampfgebiete der offenen Welt (werkzeug/weltzonen.py): je Region eine gemeinsame Simulation über die ganze Region. Kein eigenes Bild –
     die offene Welt zeigt Gegner und Treffer an derselben Stelle. Im Kreuzwald streifen auf der Lichtung vier Dolch-Banditen der Stufe 3 umher
     und greifen an, sobald ein Held auf 5 Rechenfelder herankommt. */
  ...Object.fromEntries(WELTKAMPF.map((z): [string, KampfKarte] => [z.karte, { name: z.name, bild: "", zeilen: z.zeilen, feinZeilen: true, start: z.start, aggro: z.aggro, leine: z.leine, wandern: z.wandern, weg: true,
    ursprung: [z.x0, z.y0], weltRegion: z.region, lager: z.lager.map((l) => ({ ...l })), mehrkampf: z.mehrkampf }])),
  /* Die eine Kampfwelt (Zonen Stufe 2): alle Gebiete in einer Simulation. Grundwerte wie die meisten Regionen; je Lager die Werte seines Gebiets. */
  welt: { name: "Die Splitterlande", bild: "", get zeilen() { return weltZeilen(); }, raster: weltRaster, feinZeilen: true,
    start: [[(WELTKAMPF[0].start[0][0] + (WELTKAMPF[0].x0 - WELT_X0) / 2), (WELTKAMPF[0].start[0][1] + (WELTKAMPF[0].y0 - WELT_Y0) / 2)]], aggro: 5, leine: 14, wandern: 4, weg: true,
    ursprung: [WELT_X0, WELT_Y0], lager: WELT_LAGER.map((l) => ({ ...l })), mehrkampf: WELT_MEHRKAMPF } as KampfKarte,
  /* Der Kornspeicher: links das Tor, rechts das Loch zum Graben, dazwischen Säcke und Fässer */
  speicher: { name: "Der Kornspeicher", bild: "img/weidenhain/speicher.webp",
    zeilen: ["MMMMMMMMMMMM", "MMKK.....KMM", "M..KK..KK.MM", "M..KK..KK.MM", "............", "M..KK..KK.MM", "M.........MM", "MMKK.....KMM", "MMMMMMMMMMMM"],
    start: [[1, 4], [1, 3], [1, 5]],
    lager: [L("schlammkroete", 6, 4, 1), L("schlammkroete", 6, 6, 1), L("schlammkroete", 9, 3, 2), L("schlammkroete", 10, 4, 2)],
    /* sechs Kornsäcke vor den Stapeln: Die Kröten fressen sich hinein */
    schuetz: [L("kornsack", 2, 2, 0), L("kornsack", 5, 3, 0), L("kornsack", 6, 3, 0), L("kornsack", 2, 5, 0), L("kornsack", 5, 5, 0), L("kornsack", 9, 5, 0)],
    probe: { text: "Mindestens 4 Kornsäcke retten", art: "schuetzlinge", wert: 4 } },
  /* Am Mühlgraben: der Graben teilt die Wiese, in der Mitte ein Steg, oben rechts das Mühlhaus */
  muehle: { name: "Am Mühlgraben", bild: "img/weidenhain/muehle.webp",
    zeilen: ["TTT...~~.MMM", "TTTKK.~~KMMM", "TT....~~..MM", "..K...~~..K.", "............", "..K...~~....", "TT....~~.KKT", "TT....~~..TT", "TTT...~~..TT"],
    start: [[0, 4], [1, 3], [1, 5]],
    lager: [L("schlammkroete", 4, 2, 1), L("schlammkroete", 5, 4, 1), L("irrlicht", 8, 4, 2), L("schlammkroete", 9, 5, 2), L("irrlicht", 9, 7, 3), L("schlammkroete", 11, 5, 3)],
    /* der Hebel am Ufer vor dem Mühlhaus; die Kröten kriechen an beiden Ufern aus dem Graben */
    schleuse: { x: 8.5, y: 3.2, quellen: [[5.5, 7.5], [8.5, 7.5], [5.5, 1.5], [8.5, 6.5]], art: "schlammkroete", takt: 10, erst: 7, max: 3, gesamt: 8 },
    probe: { text: "Die Schleuse in unter 60 s schließen", art: "schleuse", wert: 60 } },
  /* Hinter der Scheune (Nebenkampf): ein Tümpel unter dem alten Baum voller Krötenlaich. 16 × 9 Felder, der Tümpel ist flach und begehbar. */
  nest: { name: "Hinter der Scheune", bild: "img/weidenhain/nest.webp",
    zeilen: ["MMMMMMMMMMTTTTTT", "MMMMMMMMMMTTTTTT", "MMMMMMMMMMTTTTTT", "MMMMMMT.....TTTT", ".KKKKKK......KTT", ".KK...K......K.T", "....KK.....KKKTT", "T.....K...TTTTTT", "TTTT......TTTTTT"],
    start: [[1, 6], [2, 7], [0, 5]],
    lager: [{ art: "laich", x: 9.6, y: 4.55, gruppe: 9 }, { art: "laich", x: 10.4, y: 3.4, gruppe: 9 }, { art: "laich", x: 11.6, y: 3.9, gruppe: 9 },
      L("schlammkroete", 8, 5, 1), L("kroetchen", 7, 4, 1), L("kroetchen", 11, 5, 2), L("kroetchen", 12, 4, 2)] },
  /* Am Mühlteich (Nebenkampf): Mettes Kräuterufer, rechts das Wasser. Die Irrlichter huschen einmal davon, wenn sie fast besiegt sind. */
  ufer: { name: "Am Mühlteich", bild: "img/weidenhain/ufer.webp",
    zeilen: ["TTTTTTTTTT....TT", "TTTT.TT....TTTTT", "TTT.........TT~~", "T........T...~~~", ".......KTTK~~~~~", "...........T~~~~", ".KT..........~~T", "TT...........TTT", "TTTT...........T"],
    start: [[1, 4], [1, 5], [2, 3]],
    lager: [{ ...L("irrlicht", 9, 2, 1), blinzeln: true }, { ...L("irrlicht", 11, 3, 1), blinzeln: true }, { ...L("irrlicht", 8, 6, 2), blinzeln: true }, { ...L("irrlicht", 11, 6, 2), blinzeln: true }, L("schlammkroete", 10, 6, 2),
      { ...L("irrlicht", 12, 7, 3), blinzeln: true }, { ...L("irrlicht", 13, 0, 3), blinzeln: true }, L("schlammkroete", 11, 7, 3)] },
  /* ---------- Rabenmoor (gemalte Karten aus dem Würfelspiel, 12 × 9) ---------- */
  /* Der Bohlenweg: ein Steg, nur eine Feldreihe breit; links und rechts eine Insel. Hinter dir im Schilf warten Kröten – wer losläuft, ist eingekesselt. */
  bohlenweg: { name: "Der Bohlenweg", bild: "img/rabenmoor/bohlenweg.webp",
    zeilen: ["~~~~~~~~~~~~", "~..~~~~~~~~~", "T..~~~~~~~.T", "...~~~~~~~..", "............", "K..~~~~~~~.K", "K..~~~~~~~K.", ".~~~~~~~~~~~", "~~~~~~~~~~~~"],
    start: [[1, 3], [2, 3], [1, 5]],
    lager: [L("schlammkroete", 6, 4, 1), L("irrlicht", 5, 4, 1), L("schlammkroete", 10, 4, 2), L("irrlicht", 10, 3, 2), L("irrlicht", 10, 5, 2), L("schlammkroete", 10, 2, 2), L("schlammkroete", 11, 3, 2)] },
  /* Das Ried: Schlamminseln zwischen gewundenen Wasserläufen; Kröten in drei Gruppen, Irrlichter, die davonhuschen */
  ried: { name: "Das Ried", bild: "img/rabenmoor/ried.webp",
    zeilen: ["TTTTT~~..TTT", "TT..~~~...TT", "........K~~.", "...~T....~~.", "~~~...~~~...", "...~........", "...~~....K~T", "TT..~.~~~.TT", "TTT...~~.TTT"],
    start: [[1, 3], [1, 2], [2, 3]],
    lager: [L("schlammkroete", 6, 2, 1), L("schlammkroete", 7, 3, 1), { ...L("irrlicht", 8, 1, 1), blinzeln: true }, L("schlammkroete", 10, 4, 2), L("schlammkroete", 11, 5, 2), { ...L("irrlicht", 10, 5, 2), blinzeln: true },
      L("schlammkroete", 6, 6, 3), L("kroetchen", 7, 5, 3), L("kroetchen", 8, 6, 3)] },
  /* Der Totenpfad: ein Damm aus Wurzeln zwischen schwarzen Tümpeln. Die Ertrunkenen stehen einmal wieder auf. */
  totenpfad: { name: "Der Totenpfad", bild: "img/rabenmoor/totenpfad.webp",
    zeilen: ["~~~~~~~~~~~~", "~T~~~~TT~~T~", ".T..~T....M.", "...T~..K.~..", "............", "...~T..~~..T", "TK.....~~.KT", "T~~~~~~T.~~T", "~~~~~~~~~~~~"],
    start: [[1, 4], [0, 4], [1, 3]],
    lager: [L("moorleiche", 5, 4, 1), L("moorleiche", 6, 3, 1), L("irrlicht", 8, 2, 2), L("moorleiche", 9, 4, 2), L("moorleiche", 10, 3, 2), L("irrlicht", 11, 4, 2)] },
  /* Der versunkene Schrein: Alwine, die Stumme, zwischen sechs Spiralsteinen. Ihre Wehklage trifft alles in der Nähe; sie ruft Irrlichter. */
  schrein: { name: "Der versunkene Schrein", bild: "img/rabenmoor/schrein.webp",
    zeilen: ["~~~~~~~~~~~~", "~~~~.....T~~", "~~T.M...M.~~", "~~...MM....~", "~~M..KK..M.~", "~T........K~", "~~..M..M.T~~", "~~~T....T~~~", "~~~~~~~~~~~~"],
    start: [[5, 7], [6, 7], [4, 7]],
    lager: [L("alwine", 6, 2, 1), L("moorleiche", 3, 3, 1), L("moorleiche", 8, 3, 1), L("irrlicht", 5, 1, 1)] },
  /* Das alte Wehr: ein Streifen Ufer zwischen Mühlteich oben und dem Abfluss unten */
  wehr: { name: "Das alte Wehr", bild: "img/weidenhain/wehr.webp",
    zeilen: ["TT~~~~~~~~~T", "TTT~~~~~~MMT", ".TT......MM.", "............", ".T..........", "TTT.......K.", "............", "MMMMMMMMMMMM", "T~~~~~~~~~~~"],
    start: [[0, 3], [1, 3], [0, 4]],
    lager: [L("alte_unke", 9, 4, 1), L("irrlicht", 8, 2, 1), L("irrlicht", 10, 6, 1), L("schlammkroete", 7, 5, 1)],
    probe: { text: "Kein Held vom Giftschwall getroffen", art: "ausweichen" } },
};
