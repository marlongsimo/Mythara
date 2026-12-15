/*
 * Der eigene Held: Aussehen und Startwaffe (Heldeneditor, Spiel und Spielserver gleich).
 *
 * Figuren: Grundmann und Grundfrau der Figuren-Fabrik, fürs Spiel aufbereitet von werkzeug/grundfigur.py
 * (img/figuren-fabrik/held.mann und held.frau: Körper, Haut als eigene Ebene, Frisuren, Bärte, Startwaffen).
 * Färben: Haut, Haar und Bart sind neutral gerendert; gefärbt wird „Helligkeit × Zielfarbe / Bezugshelligkeit“
 * (Bezug je Figur in held.<g>.json). Das Spiel macht das mit einer Farbmatrix, der Editor auf der Leinwand – beides mit farbMatrix().
 * Startwaffe → Ausrüstungssatz: Bis die Fertigkeiten aus dem Konzept „Ein Held. Drei Wege.“ kommen, nutzt der Held die Kampfwerte und
 * Fähigkeiten eines bisherigen Satzes (Nahkampf: Torvalds, Fernkampf: Orins, Magie: Vaelins). Die fünf Helden selbst sind nicht mehr wählbar.
 * Die erlaubten Werte stehen auch in der Datenbank (supabase/040_rpg_held.sql, seit #204 052_rpg_held_v4_frisuren.sql, seit v5 064_rpg_held_v5.sql) – bei Änderungen beide anpassen.
 * Helden v5 (Leitstelle 15.12.): neue Frisuren (Mann halbglatze, kurzhaar; Frau kurzhaar, dreads); EINE Haarfarbe (haar) für Haare, Bart und Augenbrauen;
 * neu die Farbe des Oberteils (oberteil, OBERTEILFARBEN). Fehlt oberteil (ältere Helden), gilt „leinen“ (die heutige Farbe).
 */
export type Geschlecht = "mann" | "frau";
export type Startwaffe = "schwert" | "bogen" | "stab";
export interface Aussehen { g: Geschlecht; frisur: string; bart: string; /** eine Farbe für Haare, Bart und Augenbrauen */ haar: string; haut: string; /** Farbe des Oberteils (OBERTEILFARBEN); fehlt = leinen */ oberteil?: string }
export interface Held { aussehen: Aussehen; waffe: Startwaffe }

/* #204 Helden v4 (img/figuren-echt3d/held4<g>.json: frisuren, baerte): neue Frisuren und Bärte. Gespeicherte Helden behalten ihre alten Kennungen
   (Vorgabe des Nutzers: keine Migration) – heldPruefen übersetzt sie beim Laden (FRISUR_ALT, BART_ALT = json frisur_ersetzt, bart_ersetzt). */
export const FRISUREN: Record<Geschlecht, { id: string; name: string }[]> = {
  mann: [{ id: "glatze", name: "Glatze" }, { id: "undercut", name: "Undercut" }, { id: "knoten", name: "Haarknoten" }, { id: "stachel", name: "Stachelig" }, { id: "langzopf", name: "Langer Zopf" }, { id: "offen", name: "Schulterlang" }, { id: "halbglatze", name: "Halbglatze" }, { id: "kurzhaar", name: "Kurz geschoren" }],
  frau: [{ id: "glatze", name: "Glatze" }, { id: "dutt", name: "Dutt" }, { id: "wellen", name: "Gewellt" }, { id: "bob", name: "Bob" }, { id: "seitenzopf", name: "Seitenzopf" }, { id: "pferdeschwanz", name: "Pferdeschwanz" }, { id: "kurzhaar", name: "Kurz geschoren" }, { id: "dreads", name: "Lange Dreads" }],
};
export const BAERTE: { id: string; name: string }[] = [{ id: "ohne", name: "Ohne Bart" }, { id: "kurz", name: "Kurzer Bart" }, { id: "vollbart", name: "Vollbart" }, { id: "spitzbart", name: "Spitzbart" }, { id: "lang", name: "Langer Bart" }, { id: "zoepfe", name: "Bartzöpfe" }];
/** alte Frisur (Helden v3, gespeicherte Helden) → neue */
export const FRISUR_ALT: Record<Geschlecht, Record<string, string>> = {
  mann: { militaer: "undercut", undercut_bun: "knoten", zerzaust: "stachel", zopf_eng: "langzopf", scheitel: "offen" },
  frau: { dutt_hoch: "dutt", wuschel_hoch: "wellen", pixie: "bob", zopf_wild: "seitenzopf", seitenbob: "bob" },
};
/** Frisuren, die es nur am Held v5 gibt (img/figuren-echt3d/held5/held5<g>.json frisuren_v5_ohne_spielkennung): Spielkennung → Name im Modell.
    Am Held v4 und im 2D-Ersatz gibt es sie nicht – dort steht die Figur ohne diese Frisur. */
export const FRISUREN_V5: Record<Geschlecht, Record<string, string>> = { mann: { halbglatze: "balding", kurzhaar: "buzzed" }, frau: { kurzhaar: "buzzedfemale", dreads: "longdreads" } };
/** alter Bart → neuer */
export const BART_ALT: Record<string, string> = { stoppeln: "kurz", hufeisen: "spitzbart", schnurrbart: "spitzbart", wikinger: "lang" };
/** Für die Bilder von v3 (2D-Ersatz, wenn kein 3D geht): neue Frisur/neuer Bart → eine alte, die es als Bild gibt */
const FRISUR_BILD: Record<Geschlecht, Record<string, string>> = { mann: { undercut: "militaer", knoten: "undercut_bun", stachel: "zerzaust", langzopf: "zopf_eng", offen: "scheitel" }, frau: { dutt: "dutt_hoch", wellen: "wuschel_hoch", bob: "seitenbob", seitenzopf: "zopf_wild", pferdeschwanz: "zopf_wild" } };
const BART_BILD: Record<string, string> = { kurz: "stoppeln", spitzbart: "hufeisen", lang: "wikinger", zoepfe: "wikinger" };
export const frisurBild = (g: Geschlecht, id: string): string => FRISUR_BILD[g][id] || id;
export const bartBild = (id: string): string => BART_BILD[id] || id;
export const HAARFARBEN: Record<string, { name: string; rgb: [number, number, number] }> = {
  schwarz: { name: "Schwarz", rgb: [34, 30, 28] }, dunkelbraun: { name: "Dunkelbraun", rgb: [72, 46, 28] }, hellbraun: { name: "Hellbraun", rgb: [156, 108, 64] },
  grau: { name: "Grau", rgb: [158, 156, 152] }, orange: { name: "Rotorange", rgb: [200, 100, 44] },
};
export const HAUTFARBEN: Record<string, { name: string; rgb: [number, number, number] }> = {
  hell: { name: "Hell", rgb: [232, 190, 160] }, mittel: { name: "Mittel", rgb: [212, 160, 122] }, oliv: { name: "Oliv", rgb: [190, 140, 98] },
  braun: { name: "Braun", rgb: [146, 98, 66] }, dunkel: { name: "Dunkel", rgb: [100, 66, 46] },
};
/** Farbe des Oberteils (Helden v5; Grundkleidung und Trainings-Oberteil). Palette und Texturen von Figuren (img/figuren-echt3d/held5/held5<g>.json „oberteil“):
    Grundkleidung held5<g>.oberteil.grund.<kennung>.webp auf Material „grundkleidung“ (Netz koerper.rumpf), Training held5<g>.oberteil.training.<kennung>.webp
    auf Material „ruestung“ im Teil ruestung.brust.training (Handy: .halb vor .webp). rgb = mittlerer Stoffton (Vorschau, 2D). leinen = die heutige Farbe. */
export const OBERTEILFARBEN: Record<string, { name: string; rgb: [number, number, number] }> = {
  leinen: { name: "Leinen", rgb: [132, 119, 99] }, himmelblau: { name: "Himmelblau", rgb: [70, 97, 131] }, marine: { name: "Marine", rgb: [43, 48, 72] },
  schwarz: { name: "Schwarz", rgb: [45, 45, 44] }, senf: { name: "Senf", rgb: [119, 91, 29] }, steingrau: { name: "Steingrau", rgb: [96, 76, 75] },
  terrakotta: { name: "Terrakotta", rgb: [106, 58, 36] }, violett: { name: "Violett", rgb: [82, 51, 79] }, waldgruen: { name: "Waldgrün", rgb: [61, 78, 50] },
  weinrot: { name: "Weinrot", rgb: [101, 45, 43] },
};
/** Standardfarbe des Oberteils (ältere Helden ohne Feld) */
export const OBERTEIL_STANDARD = "leinen";
export const STARTWAFFEN: Record<Startwaffe, { name: string; weg: string; text: string; waffen: string[]; angriff: string; satz: string }> = {
  schwert: { name: "Schwert und Schild", weg: "Nahkampf", text: "Druck auf kurze Distanz: binden, unterbrechen, Treffer mit dem Schild abwehren.", waffen: ["waffe.schwert.ritter", "schild.rund"], angriff: "stich", satz: "schildwaechter" },
  bogen: { name: "Bogen", weg: "Fernkampf", text: "Reichweite und Präzision: früher Schaden aus sicherer Entfernung.", waffen: ["waffe.bogen.jagd"], angriff: "bogen", satz: "kopfgeldjaeger" },
  stab: { name: "Stab", weg: "Magie", text: "Kontrolle und Fläche: verlangsamen, zurückstoßen, mehrere Gegner treffen.", waffen: ["waffe.stab.hirte"], angriff: "zauber_stab", satz: "elementarist" },
};
export const STANDARD: Held = { aussehen: { g: "mann", frisur: "undercut", bart: "ohne", haar: "dunkelbraun", haut: "mittel", oberteil: OBERTEIL_STANDARD }, waffe: "schwert" };

/** Nur erlaubte Werte; sonst null. Alte Frisuren und Bärte (v3) werden in die neuen übersetzt – gespeichert bleibt die alte Kennung */
export function heldPruefen(roh: unknown): Held | null {
  const h = roh as { aussehen?: Partial<Aussehen>; waffe?: string } | null; if (!h || typeof h !== "object" || !h.aussehen) return null; const a = h.aussehen;
  if (a.g !== "mann" && a.g !== "frau") return null;
  const frisur = FRISUR_ALT[a.g][a.frisur || ""] || a.frisur;
  if (!FRISUREN[a.g].some((f) => f.id === frisur) || !HAARFARBEN[a.haar || ""] || !HAUTFARBEN[a.haut || ""]) return null;
  const bart = a.g === "mann" ? BART_ALT[a.bart || ""] || a.bart : "ohne"; if (!BAERTE.some((b) => b.id === bart)) return null;
  if (!h.waffe || !(h.waffe in STARTWAFFEN)) return null;
  const oberteil = a.oberteil === undefined || a.oberteil === null ? OBERTEIL_STANDARD : a.oberteil; if (!Object.prototype.hasOwnProperty.call(OBERTEILFARBEN, oberteil)) return null;
  return { aussehen: { g: a.g, frisur: frisur!, bart: bart!, haar: a.haar!, haut: a.haut!, oberteil }, waffe: h.waffe as Startwaffe };
}
/** Der Ausrüstungssatz (Kampfwerte und Fähigkeiten in shared/config.ts HELDEN) zur Startwaffe */
export const satzVon = (h: Held | null): string => (h ? STARTWAFFEN[h.waffe].satz : "schildwaechter");
/** Figur der Fabrik zum Geschlecht */
export const figurVon = (a: Aussehen): string => "held." + a.g;
/** Ebenen der Figur in Zeichenreihenfolge (ohne Waffen) und welche davon gefärbt werden */
export function ebenenVon(a: Aussehen): { ebene: string; faerben?: "haut" | "haar" | "bart" }[] {
  const e: { ebene: string; faerben?: "haut" | "haar" | "bart" }[] = [{ ebene: "koerper" }, { ebene: "haut", faerben: "haut" }];
  if (a.g === "mann" && a.bart !== "ohne") e.push({ ebene: "kopf.bart." + bartBild(a.bart), faerben: "bart" }); /* Bilder gibt es nur von v3 (#204) */
  if (a.frisur !== "glatze") e.push({ ebene: "kopf.haar." + frisurBild(a.g, a.frisur), faerben: "haar" });
  return e;
}
/** Zielfarbe einer gefärbten Ebene */
export function farbeVon(a: Aussehen, art: "haut" | "haar" | "bart"): [number, number, number] { return art === "haut" ? HAUTFARBEN[a.haut].rgb : HAARFARBEN[a.haar].rgb; }
/** Kennung des Oberteils (fehlt = leinen) */
export const oberteilVon = (a: Aussehen): string => (a.oberteil && Object.prototype.hasOwnProperty.call(OBERTEILFARBEN, a.oberteil) ? a.oberteil : OBERTEIL_STANDARD);
/** Farbmatrix (4 × 5, Zeilen R, G, B, A) für „Helligkeit × Zielfarbe / Bezugshelligkeit“ – für Phaser (ColorMatrix) und die Leinwand */
export function farbMatrix(ziel: [number, number, number], bezug: number): number[] {
  const z = (c: number) => c / Math.max(1, bezug), zeile = (k: number) => [0.299 * k, 0.587 * k, 0.114 * k, 0, 0];
  return [...zeile(z(ziel[0])), ...zeile(z(ziel[1])), ...zeile(z(ziel[2])), 0, 0, 0, 1, 0];
}
/** Kurzer Schlüssel eines Aussehens (Zwischenspeicher, Vergleich) */
export const aussehenSchluessel = (h: Held): string => [h.aussehen.g, h.aussehen.frisur, h.aussehen.bart, h.aussehen.haar, h.aussehen.haut, h.aussehen.oberteil || OBERTEIL_STANDARD, h.waffe].join(".");
