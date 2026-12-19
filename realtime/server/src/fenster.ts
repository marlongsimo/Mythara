/*
 * Riftmere – Server-Fenster (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 1; Format von Godot-Spiel, App-Seite PR #676).
 * Der Server beschreibt ein einfaches Fenster, die App zeichnet es – neue Fenster (Belohnung wählen, Event, Auskunft …) brauchen keinen Build.
 * Server → App: { t: "fenster", id, titel, farbe?: "#rrggbb" (Titelfarbe, 18.12.), breite?, schliessbar?, teile: [ …Bausteine… ] } · schließen: { t: "fenster", id, zu: true }
 * App → Server: { t: "fenster", id, knopf, werte: { <eingabe-/liste-id>: wert } } bzw. { t: "fenster", id, zu: true }
 * Bausteine: text (stil titel|klein|hinweis) · bild (ding | gegner | url aus vorhandenen Paketen) · liste (eintraege, wahl) · knopf (stil haupt|neben|gefahr, zu)
 *            · eingabe (zahl, min, max) · trenner · reihe (teile). Texte zweisprachig als „Deutsch | English“.
 * Ein Fenster kann an eine Stelle gebunden sein (nahAn): entfernt sich der Spieler weiter als weit, schließt der Server es.
 */
import { SERVER_KANN } from "./auftrag";
SERVER_KANN.push("fenster"); /* Merkmal fürs „hallo“/„ich“: Server-Fenster */
export type Baustein =
  | { art: "text"; text: string; stil?: "titel" | "klein" | "hinweis"; fortschritt?: number }
  | { art: "bild"; ding?: string; gegner?: string; url?: string; hoehe?: number }
  | { art: "liste"; id: string; eintraege: { id: string; text: string; bild?: string; rechts?: string }[]; wahl?: boolean; gewaehlt?: string }
  | { art: "knopf"; id: string; text: string; stil?: "haupt" | "neben" | "gefahr"; zu?: boolean }
  | { art: "eingabe"; id: string; text?: string; wert?: string | number; zahl?: boolean; min?: number; max?: number }
  | { art: "trenner" }
  | { art: "reihe"; teile: Baustein[] };
export interface FensterDef { id: string; titel: string; /** Titelfarbe „#rrggbb“ (App #695) */ farbe?: string; breite?: "schmal" | "mittel" | "breit"; schliessbar?: boolean; teile: Baustein[]; /** Weitere Seiten nach der ersten. Nur der Server verwaltet die Navigation. */ seiten?: Baustein[][] }
export interface FensterWahl { knopf: string; werte: Record<string, string | number> }
/** Grenzen gegen Überlauf: Bausteine je Fenster, Listeneinträge, Textlänge */
export const FENSTER_GRENZEN = { teile: 40, eintraege: 60, text: 600, id: 40 };
/** Bilder per url nur aus den Paketen des Spiels (keine fremden Adressen) */
export const BILD_URL = /^godot\/hud\/bilder\/[a-z0-9_\-/.]{1,160}\.(webp|png)$/;
const ID = /^[a-z0-9_\-:.]{1,40}$/i;
const t = (v: unknown, max = FENSTER_GRENZEN.text): string => String(v ?? "").slice(0, max);

/** Ein Fenster prüfen und säubern (nur bekannte Bausteine und Felder). Zurück: das saubere Fenster oder ein Fehlertext */
export function fensterPruefen(f: FensterDef): FensterDef | string {
  if (!f || typeof f.id !== "string" || !ID.test(f.id)) return "Fenster ohne gültige id"; let n = 0;
  const baustein = (b: Baustein, tiefe = 0): Baustein | null => { if (!b || typeof b !== "object" || ++n > FENSTER_GRENZEN.teile) return null;
    switch (b.art) {
      case "text": return { art: "text", text: t(b.text), ...(typeof b.fortschritt === "number" && Number.isFinite(b.fortschritt) ? { fortschritt: Math.max(0, Math.min(1, b.fortschritt)) } : {}), ...(b.stil && ["titel", "klein", "hinweis"].includes(b.stil) ? { stil: b.stil } : {}) };
      case "bild": { const o: Baustein = { art: "bild" }; if (b.ding && ID.test(b.ding)) o.ding = b.ding; else if (b.gegner && ID.test(b.gegner)) o.gegner = b.gegner; else if (typeof b.url === "string" && !b.url.includes("..") && BILD_URL.test(b.url)) o.url = b.url; else return null;
        if (typeof b.hoehe === "number" && b.hoehe > 0) o.hoehe = Math.min(400, Math.round(b.hoehe)); return o; }
      case "liste": if (typeof b.id !== "string" || !ID.test(b.id) || !Array.isArray(b.eintraege)) return null;
        return { art: "liste", id: b.id, eintraege: b.eintraege.filter((e) => e && typeof e.id === "string" && ID.test(e.id)).slice(0, FENSTER_GRENZEN.eintraege).map((e) => ({ id: e.id, text: t(e.text, 200), ...(e.bild && ID.test(e.bild) ? { bild: e.bild } : {}), ...(e.rechts ? { rechts: t(e.rechts, 40) } : {}) })), ...(typeof b.wahl === "boolean" ? { wahl: b.wahl } : {}) };
      case "knopf": if (typeof b.id !== "string" || !ID.test(b.id)) return null; return { art: "knopf", id: b.id, text: t(b.text, 80), ...(b.stil && ["haupt", "neben", "gefahr"].includes(b.stil) ? { stil: b.stil } : {}), ...(b.zu ? { zu: true } : {}) };
      case "eingabe": if (typeof b.id !== "string" || !ID.test(b.id)) return null; return { art: "eingabe", id: b.id, ...(b.text ? { text: t(b.text, 120) } : {}), ...(b.wert !== undefined ? { wert: typeof b.wert === "number" ? b.wert : t(b.wert, 200) } : {}), ...(b.zahl ? { zahl: true } : {}), ...(typeof b.min === "number" ? { min: b.min } : {}), ...(typeof b.max === "number" ? { max: b.max } : {}) };
      case "trenner": return { art: "trenner" };
      case "reihe": if (tiefe > 0 || !Array.isArray(b.teile)) return null; return { art: "reihe", teile: b.teile.map((x) => baustein(x, tiefe + 1)).filter((x): x is Baustein => Boolean(x)) };
      default: return null; } };
  const teile = (Array.isArray(f.teile) ? f.teile : []).map((b) => baustein(b)).filter((x): x is Baustein => Boolean(x));
  if (!teile.length) return "Fenster ohne Inhalt";
  // Seiten getrennt säubern, ohne rekursive Unterseiten. Pro Seite bleiben fünf Plätze für Navigation.
  let seiten: Baustein[][] | undefined;
  if (f.seiten !== undefined) {
    if (!Array.isArray(f.seiten) || f.seiten.length > 11) return "Ungültige Seitenzahl";
    seiten = [];
    for (const inhalt of f.seiten) {
      const seite = fensterPruefen({ id: f.id, titel: f.titel, teile: inhalt });
      if (typeof seite === "string") return seite;
      seiten.push(seite.teile);
    }
    const ids = new Set<string>();
    for (const seite of [teile, ...seiten]) {
      const alle = seite.flatMap(b => b.art === "reihe" ? [b, ...b.teile] : [b]);
      if (alle.length > FENSTER_GRENZEN.teile - 5) return "Seite zu lang";
      for (const b of alle) {
        if (!("id" in b)) continue;
        if (b.id.startsWith("seite:") || ids.has(b.id)) return "Doppelte oder reservierte id";
        ids.add(b.id);
      }
    }
  }
  return { ...(seiten?.length ? { seiten } : {}), id: f.id, titel: t(f.titel, 120), ...(typeof f.farbe === "string" && /^#[0-9a-fA-F]{6}$/.test(f.farbe) ? { farbe: f.farbe } : {}), ...(f.breite && ["schmal", "mittel", "breit"].includes(f.breite) ? { breite: f.breite } : {}), ...(f.schliessbar === false ? { schliessbar: false } : {}), teile }; }

/** Welche Werte darf die Antwort tragen? Nur die ids der Eingaben und Listen dieses Fensters; Zahlen in ihren Grenzen; Listenwahl nur aus den Einträgen */
export function werteSaeubern(f: FensterDef, roh: unknown): Record<string, string | number> {
  const aus: Record<string, string | number> = {}, w = roh && typeof roh === "object" ? (roh as Record<string, unknown>) : {};
  const alle = (L: Baustein[]): Baustein[] => L.flatMap((b) => (b.art === "reihe" ? alle(b.teile) : [b]));
  for (const b of alle(f.teile)) { if (b.art !== "eingabe" && b.art !== "liste") continue; if (!(b.id in w)) continue; const v = w[b.id];
    if (b.art === "eingabe") { if (b.zahl) { const n = Number(v); if (Number.isFinite(n)) aus[b.id] = Math.min(b.max ?? Infinity, Math.max(b.min ?? -Infinity, n)); } else aus[b.id] = t(v, 200); }
    else if (b.art === "liste" && typeof v === "string" && b.eintraege.some((e) => e.id === v)) aus[b.id] = v; }
  return aus; }

/** Auch alte Apps erhalten nur die bekannte Fenster-Nachricht für die aktuelle Seite.
 * Die Herkunftsseite in der Knopf-id verhindert, dass ein Doppelklick zwei Seiten überspringt. */
function seitenAnsicht(buch: FensterDef, index: number, werte: FensterWahl["werte"]): FensterDef {
  const { seiten = [], teile, ...kopf } = buch;
  const knoepfe: Baustein[] = [];
  if (index > 0) knoepfe.push({ art: "knopf", id: `seite:${index}:zurueck`, text: "Zurück | Back" });
  if (index < seiten.length) knoepfe.push({ art: "knopf", id: `seite:${index}:weiter`, text: "Weiter | Next", stil: "haupt" });
  const mitWert = (b: Baustein): Baustein => {
    if (b.art === "reihe") return { ...b, teile: b.teile.map(mitWert) };
    if (b.art === "liste" && typeof werte[b.id] === "string") return { ...b, gewaehlt: String(werte[b.id]) };
    if (b.art === "eingabe" && Object.prototype.hasOwnProperty.call(werte, b.id)) return { ...b, wert: werte[b.id] };
    return b;
  };
  return { ...kopf, teile: [
    { art: "text", stil: "hinweis", text: `${index + 1} / ${seiten.length + 1}`, fortschritt: (index + 1) / (seiten.length + 1) },
    ...(index === 0 ? teile : seiten[index - 1]).map(mitWert),
    { art: "reihe", teile: knoepfe }
  ] };
}

interface Offen { def: FensterDef; buch?: FensterDef; index: number; werte: FensterWahl["werte"]; beiWahl?: (w: FensterWahl) => void; beiZu?: () => void; nahAn?: { x: number; y: number; weit: number } }
export interface FensterSpieler { wx?: number; wy?: number }
/** Fenster je Spieler (in welt.ts einrichten) */
export function fensterEinrichten<S extends FensterSpieler>(H: { senden: (s: S, m: object) => void }) {
  const offen = new Map<S, Map<string, Offen>>();
  /** Fenster zeigen. Zurück: Fehlertext oder null */
  function zeigen(s: S, def: FensterDef, o: { beiWahl?: (w: FensterWahl) => void; beiZu?: () => void; nahAn?: { x: number; y: number; weit: number } } = {}): string | null {
    const f = fensterPruefen(def); if (typeof f === "string") return f;
    let m = offen.get(s);
    if (!m) offen.set(s, (m = new Map()));
    const ansicht = f.seiten ? seitenAnsicht(f, 0, {}) : f;
    m.set(f.id, { def: ansicht, buch: f.seiten ? f : undefined, index: 0, werte: {}, ...o });
    H.senden(s, { t: "fenster", ...ansicht });
    return null;
  }
  /** vom Server schließen (Ende, Abstand) */
  function schliessen(s: S, id: string): void { const m = offen.get(s); if (!m || !m.has(id)) return; m.delete(id); H.senden(s, { t: "fenster", id, zu: true }); }
  /** Antwort der App: Knopf (mit Werten) oder geschlossen */
  function antwort(s: S, e: { id?: unknown; knopf?: unknown; werte?: unknown; zu?: unknown }): void {
    const m = offen.get(s), id = String(e.id || ""), O = m && m.get(id); if (!O) return;
    if (e.zu === true) { m!.delete(id); if (O.beiZu) O.beiZu(); return; }
    const knopf = String(e.knopf || ""), K = (function such(L: Baustein[]): Baustein | undefined { for (const b of L) { if (b.art === "knopf" && b.id === knopf) return b; if (b.art === "reihe") { const x = such(b.teile); if (x) return x; } } return undefined; })(O.def.teile);
    if (!K) return; if ((K as { zu?: boolean }).zu) m!.delete(id);
    const werte = werteSaeubern(O.def, e.werte);
    if (O.buch) {
      Object.assign(O.werte, werte);
      if (knopf.startsWith("seite:")) {
        O.index += knopf.endsWith(":weiter") ? 1 : -1;
        O.def = seitenAnsicht(O.buch, O.index, O.werte);
        H.senden(s, { t: "fenster", ...O.def });
        return;
      }
    }
    O.beiWahl?.({ knopf, werte: O.buch ? { ...O.werte } : werte });
  }
  /** alle 500 ms: Fenster an einer Stelle schließen, wenn der Spieler weggeht */
  function takt(): void { for (const [s, m] of offen) for (const [id, O] of m) if (O.nahAn && typeof s.wx === "number" && typeof s.wy === "number" && Math.hypot(s.wx - O.nahAn.x, s.wy - O.nahAn.y) > O.nahAn.weit) { schliessen(s, id); if (O.beiZu) O.beiZu(); } }
  function weg(s: S): void { offen.delete(s); }
  return { zeigen, schliessen, antwort, takt, weg, offen: (s: S, id: string) => Boolean(offen.get(s)?.has(id)) };
}
