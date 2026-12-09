/*
 * Riftmere – Etappen je Welt (Wunsch des Nutzers 07.12., KANON): jede Etappe kann in allen Welten, nur in der Admin-Welt oder gar nicht an sein.
 * Eine zentrale Abfrage für Server und Browser: etappeAn(n, welt). Künftige Etappen hängen sich hier an (Standard aus ETAPPE<n>_AN).
 *  – Server: Umgebung ETAPPE<n>_WELTEN = alle | admin | aus (fehlt: ETAPPE<n>_AN → alle bzw. aus). Gelesen beim Laden dieses Moduls.
 *    Welt eines Spielers: Kennung „admin:<uuid>“ = Admin-Welt (server/src/adminstand.ts), sonst Riftmere 1.
 *  – Browser: eine Welt je Seite; der Server schickt beim Anmelden { t: "etappen", an: [n …] } (welche Etappen hier gelten) → etappenHierSetzen.
 * Teil-Schalter (Splitternetz, Jagd, Lagerschein, Schmuck, Reise ohne Pause, Gründer-Pet) fragen etappeAn; ihre Server-Umgebung (an/aus) übersteuert wie bisher – für alle Welten.
 * Daten, die beim Laden feststehen (Drop-Tabellen, Plätze, Quests), richten sich nach etappeIrgendwo(n) und werden bei der Nutzung je Welt geprüft.
 */
import { ETAPPE1_AN } from "./etappe1";
import { ETAPPE2_AN } from "./etappe2";

export type EtappenWelt = "beta" | "admin";
export type EtappenModus = "alle" | "admin" | "aus";
/** Standard je Etappe (Konstanten der Ausgabe) */
const STANDARD: Record<number, EtappenModus> = { 1: ETAPPE1_AN ? "alle" : "aus", 2: ETAPPE2_AN ? "alle" : "admin" }; /* Etappe 2 (Ziel 30.12.): zuerst nur in der Admin-Welt; live (alle) erst auf das Wort des Nutzers – ETAPPE2_AN bzw. ETAPPE2_WELTEN */
const istModus = (v: unknown): v is EtappenModus => v === "alle" || v === "admin" || v === "aus";
/** Modi aus einer Umgebung lesen (ETAPPE<n>_WELTEN); Unbekanntes bleibt beim Standard */
export function etappenAusUmgebung(env: Record<string, string | undefined> | undefined): Record<number, EtappenModus> {
  const m: Record<number, EtappenModus> = { ...STANDARD }; if (!env) return m;
  for (const [k, v] of Object.entries(env)) { const r = /^ETAPPE(\d+)_WELTEN$/.exec(k); if (r && istModus((v || "").trim())) m[Number(r[1])] = (v || "").trim() as EtappenModus; }
  return m; }
let modi: Record<number, EtappenModus> = etappenAusUmgebung(typeof process !== "undefined" && process.env ? (process.env as Record<string, string | undefined>) : undefined);
/** Modus einer Etappe */
export const etappenModus = (n: number): EtappenModus => modi[n] || "aus";
/** Modi setzen (Tests; der Server liest sie beim Laden aus der Umgebung) */
export function etappenModiSetzen(m: Record<number, EtappenModus>): void { modi = { ...STANDARD, ...m }; }
/** Ist Etappe n in dieser Welt an? */
export const etappeAn = (n: number, welt: EtappenWelt | string | undefined): boolean => { const m = etappenModus(n); return m === "alle" || (m === "admin" && welt === "admin"); };
/** In irgendeiner Welt an? (für Daten, die beim Laden feststehen müssen) */
export const etappeIrgendwo = (n: number): boolean => etappenModus(n) !== "aus";
/** Server: Welt eines Spielers aus seiner Kennung (Admin-Welt: „admin:<uuid>“) */
export const weltVonKennung = (nutzer: string | undefined): EtappenWelt => (typeof nutzer === "string" && nutzer.startsWith("admin:") ? "admin" : "beta");
/** Server: Etappe n für diesen Spieler an? */
export const etappeFuer = (n: number, nutzer: string | undefined): boolean => etappeAn(n, weltVonKennung(nutzer));
/** Server: welche Etappen in einer Welt an sind (für die Nachricht an den Browser) */
export const etappenIn = (welt: EtappenWelt): number[] => Object.keys(modi).map(Number).filter((n) => etappeAn(n, welt)).sort((a, b) => a - b);

/* ---------- Browser: eine Welt je Seite ---------- */
let hier: Set<number> | null = null; const hoerer: (() => void)[] = [];
/** Was hier gilt: vor der Nachricht des Servers die Standardwerte (Konstanten), danach seine Liste */
export const etappeHier = (n: number): boolean => (hier ? hier.has(n) : STANDARD[n] === "alle");
/** Liste vom Server übernehmen ({ t: "etappen", an }) und Hörer benachrichtigen */
export function etappenHierSetzen(an: number[]): void { hier = new Set(an.filter((n) => Number.isInteger(n))); for (const f of hoerer) f(); }
/** Bei jeder Änderung (z. B. Plätze Hals/Ring einblenden) */
export function etappenHoeren(f: () => void): void { hoerer.push(f); }
/** Teil-Schalter: Server-Umgebung (an/aus) übersteuert, sonst Etappe n – auf dem Server für die Welt, im Browser für diese Seite */
export const teilAn = (n: number, env: string | undefined, welt?: EtappenWelt | string): boolean => (env === "an" ? true : env === "aus" ? false : welt === undefined ? etappeHier(n) : etappeAn(n, welt));
