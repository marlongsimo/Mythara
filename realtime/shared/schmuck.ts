/*
 * Riftmere – Schmuck (Etappe 1, Entscheidung des Nutzers 02.12.; hinter dem Etappe-1-Schalter, shared/etappe1.ts).
 *  – Plätze „hals“ und „ring“ (je einer), nur Angriffsboni, keine Abwehr (Werte trägt die Integration ein).
 *  – Schmuck gibt es vorerst NUR als Beute, keine Herstellung (Nutzer 02.12.): kein Rezept darf Schmuck ergeben (Server lehnt ab, Test prüft die Liste).
 *    Erlaubt bleibt nur das Aufladen des Reise-Schmucks (ergebnis „reise:<g>“).
 *  – Reise-Schmuck mit Ladungen: „Amulett der Wacht“ – 5 Ladungen, reiben (angelegt oder im Rucksack) → Graufurt, Grauwacht oder Passwacht; leer bleibt es erhalten;
 *    am Bindestein wieder aufladen (Rezept mit ergebnis „reise:<gegenstand>“, je Stück eine Ladung, mit Splittern oder Seelenlichtern).
 *    Die Ladungen stehen in den Daten des Exemplars (Daten.reise); fehlt der Wert, ist es voll.
 */
import type { Daten } from "./gegenstaende";
import { ausbauDa } from "./stadtstufen";

/** Ziel eines Reise-Schmucks: eigene Ankunft im Ort, unabhängig von den Splittersteinen (Nutzer 02.12.).
 *  ausgebaut: andere Ankunft ab dieser Ausbaustufe (shared/stadtstufen.ts) – Grauwacht: vor dem Tor, bis die Burg ausgebaut ist */
export interface ReiseZiel { id: string; name: string; x: number; y: number; region: string; ausgebaut?: { stufe: string; x: number; y: number } }
export interface ReiseSchmuck { /** Höchstzahl Ladungen */ ladungen: number; ziele: ReiseZiel[] }
/* Ankünfte im Ort von Welt (02.12.), begehbar und außer Reichweite von Gegnern */
export const AMULETT_DER_WACHT = "amulett_der_wacht";
export const REISE_SCHMUCK: Record<string, ReiseSchmuck> = {
  /* Aufladen: 2 Splitter oder 1 Seelenlicht je Ladung (Rezepte: Integration) */
  [AMULETT_DER_WACHT]: { ladungen: 5, ziele: [
    { id: "graufurt", name: "Graufurt", x: 6688.5, y: 6515.5, region: "graufurt" } /* Markt am Brunnen */,
    { id: "grauwacht", name: "Grauwacht", x: 6704.5, y: 5716.5, region: "fl_201_169" /* vor dem Burgtor */, ausgebaut: { stufe: "burg", x: 6707.5, y: 5707.5 } /* Burghof zwischen Bergfried und Tor */ },
    { id: "passwacht", name: "Passwacht", x: 6962.5, y: 5608.5, region: "fl_216_169" } /* zwischen Wachstube und Turm hinter der Sperre */,
  ] },
};
/** Ankunft für diesen Spieler: mit Ausbaustufe die Stelle im ausgebauten Ort, sonst die Grundstelle. an: Stadtstufen-Schalter des Spielers */
export function reiseStelle(z: ReiseZiel, an: (schalter: string) => boolean): { x: number; y: number; region: string } {
  return z.ausgebaut && ausbauDa(z.ausgebaut.stufe, undefined, an) ? { x: z.ausgebaut.x, y: z.ausgebaut.y, region: z.region } : { x: z.x, y: z.y, region: z.region }; }
/** Übrige Ladungen eines Exemplars (fehlt der Wert: voll); 0 für Gegenstände, die kein Reise-Schmuck sind */
export const reiseRest = (g: string, d?: Daten): number => { const R = REISE_SCHMUCK[g]; if (!R) return 0; return d && d.reise !== undefined ? Math.max(0, Math.min(R.ladungen, d.reise)) : R.ladungen; };
/** Daten nach einer Änderung der Ladungen (voll: ohne Merker, damit volle Stücke gleich aussehen) */
export function reiseDaten(g: string, d: Daten | undefined, rest: number): Daten | undefined { const R = REISE_SCHMUCK[g], x: Daten = { ...(d || {}) };
  if (!R || rest >= R.ladungen) delete x.reise; else x.reise = Math.max(0, rest); return Object.keys(x).length ? x : undefined; }
/** Rezept-Ergebnis „reise:<gegenstand>“: am Bindestein eine Ladung auf den Reise-Schmuck */
export const reiseZiel = (ergebnis: string): string | null => (ergebnis.startsWith("reise:") ? ergebnis.slice(6) : null);

/** Schmuck = Gegenstand für Hals oder Ring */
export const istSchmuck = (G: { platz?: string } | undefined): boolean => Boolean(G && (G.platz === "hals" || G.platz === "ring"));
/** Vorerst nur als Beute (Nutzer 02.12.) – auf true, sobald es Schmuck-Rezepte geben soll */
export const SCHMUCK_HERSTELLBAR = false;
/** Rezepte, die Schmuck ergeben, solange er nicht herstellbar ist (leer = in Ordnung; Aufladen „reise:…“ zählt nicht) */
export function schmuckRezeptFehler(rezepte: { id: string; ergebnis: string }[], gegenstaende: Record<string, { platz?: string } | undefined>): string[] {
  return SCHMUCK_HERSTELLBAR ? [] : rezepte.filter((r) => !reiseZiel(r.ergebnis) && istSchmuck(gegenstaende[r.ergebnis])).map((r) => `Rezept ${r.id}: ergibt Schmuck (${r.ergebnis}) – Schmuck gibt es vorerst nur als Beute.`); }

/* Regel des Nutzers (02.12.): Schmuck hat ENTWEDER Teleport ODER Boni, nie beides. Reise-Schmuck hat keine Boni und keine Abwehr,
 * Werte-Schmuck kann nicht reisen. Geprüft im Test (test/schmuck.test.mjs) über alle Gegenstände; der Server reist mit einem Verstoß nicht. */
type MitWerten = { bonus?: Record<string, number | undefined>; abwehr?: Record<string, number> };
/** Trägt der Gegenstand Werte (ein Bonus oder eine Abwehr ungleich 0)? */
export const hatWerte = (G: MitWerten | undefined): boolean => Boolean(G && [G.bonus, G.abwehr].some((w) => w && Object.values(w).some((v) => Boolean(v))));
/** Darf g teleportieren? Nur Reise-Schmuck ohne Werte */
export const reiseErlaubt = (g: string, G: MitWerten | undefined): boolean => Boolean(REISE_SCHMUCK[g]) && !hatWerte(G);
/** Verstöße gegen „Teleport ODER Boni“ in der Gegenstandsliste (leer = in Ordnung) */
export function schmuckRegelFehler(gegenstaende: Record<string, MitWerten & { name?: string }>): string[] {
  return Object.keys(REISE_SCHMUCK).filter((g) => hatWerte(gegenstaende[g])).map((g) => `${(gegenstaende[g] && gegenstaende[g].name) || g}: Reise-Schmuck mit Boni – Schmuck hat entweder Teleport oder Boni, nie beides.`); }
