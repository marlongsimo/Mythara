/*
 * Riftmere – Schmuck (Etappe 1, Entscheidung des Nutzers 02.12.; hinter dem Etappe-1-Schalter, shared/etappe1.ts).
 *  – Plätze „hals“ und „ring“ (je einer), nur Angriffsboni, keine Abwehr (Werte und Rezepte trägt die Integration ein:
 *    Fassung an der Esse aus Barren, dann am Bindestein den Splitter einsetzen – gewöhnliche Rezepte mit station "bindestein").
 *  – Reise-Schmuck mit Ladungen: „Amulett der Wacht“ – 5 Ladungen, reiben (angelegt oder im Rucksack) → Graufurt, Grauwacht oder Passwacht; leer bleibt es erhalten;
 *    am Bindestein wieder aufladen (Rezept mit ergebnis „reise:<gegenstand>“, je Stück eine Ladung, mit Splittern oder Seelenlichtern).
 *    Die Ladungen stehen in den Daten des Exemplars (Daten.reise); fehlt der Wert, ist es voll.
 */
import type { Daten } from "./gegenstaende";
import { splitterstein } from "./splitternetz";

export interface ReiseZiel { id: string; name: string; x: number; y: number; region: string }
export interface ReiseSchmuck { /** Höchstzahl Ladungen */ ladungen: number; ziele: ReiseZiel[] }
const stein = (id: string, name?: string): ReiseZiel => { const z = splitterstein(id)!; return { id, name: name || z.name, x: z.x!, y: z.y!, region: z.region }; };
export const AMULETT_DER_WACHT = "amulett_der_wacht";
export const REISE_SCHMUCK: Record<string, ReiseSchmuck> = {
  /* Passwacht: am Splitterstein Hochpass, gleich südlich der Sperre der Passwacht (Welt, 01.12.; bestätigt 02.12.). Aufladen: 2 Splitter oder 1 Seelenlicht je Ladung (Rezepte: Integration) */
  [AMULETT_DER_WACHT]: { ladungen: 5, ziele: [stein("graufurt"), stein("grauwacht"), stein("hochpass", "Passwacht")] },
};
/** Übrige Ladungen eines Exemplars (fehlt der Wert: voll); 0 für Gegenstände, die kein Reise-Schmuck sind */
export const reiseRest = (g: string, d?: Daten): number => { const R = REISE_SCHMUCK[g]; if (!R) return 0; return d && d.reise !== undefined ? Math.max(0, Math.min(R.ladungen, d.reise)) : R.ladungen; };
/** Daten nach einer Änderung der Ladungen (voll: ohne Merker, damit volle Stücke gleich aussehen) */
export function reiseDaten(g: string, d: Daten | undefined, rest: number): Daten | undefined { const R = REISE_SCHMUCK[g], x: Daten = { ...(d || {}) };
  if (!R || rest >= R.ladungen) delete x.reise; else x.reise = Math.max(0, rest); return Object.keys(x).length ? x : undefined; }
/** Rezept-Ergebnis „reise:<gegenstand>“: am Bindestein eine Ladung auf den Reise-Schmuck */
export const reiseZiel = (ergebnis: string): string | null => (ergebnis.startsWith("reise:") ? ergebnis.slice(6) : null);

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
