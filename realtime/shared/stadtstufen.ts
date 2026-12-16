/*
 * Riftmere – Stadtstufen (Phase 8, Issue #102; Welt #50): eine Stadt wächst je Spieler in Stufen (Grauwacht: verlassen → abtei → burg).
 * Objekte der Welt tragen „ausbau“ (zeigt sich ab dieser Stufe) bzw. „ausbau_bis“ (verschwindet mit dieser Stufe), Questfiguren dieselben Felder.
 * Die Stufe eines Spielers ist die höchste, deren Schalter für ihn an ist (QuestDef.schalter; die erste Stufe gilt immer).
 * Was gezeigt wird, entscheidet der Browser je Spieler (3D-Dinge, Gehraster, Figuren); der Server lässt Figuren mit falscher Stufe nicht ansprechen.
 * Kollision: Objekte mit Stufe stehen nicht im gebackenen Gehraster, sondern als eigene Sperrfelder je Chunk (ChunkDaten.ausbau) – sie sperren nur, solange sie da sind.
 */
import { ETAPPE1_AN } from "./etappe1";
import { etappeHier } from "./etappen";
export interface Stadt { id: string; name: string; /** in Reihenfolge; schalter fehlt bei der ersten */ stufen: { id: string; schalter?: string }[] }
/** Schalternamen sind ein Vorschlag – die Quests (E-Reihe) setzen sie über QuestDef.schalter */
export const STAEDTE: Stadt[] = [
  { id: "grauwacht", name: "Grauwacht", stufen: [{ id: "verlassen" }, { id: "abtei", schalter: "grauwacht_abtei" }, { id: "burg", schalter: "grauwacht_burg" }] },
  /* #186 (Welt #185, welt/sperren.json): Sperren ohne Gebäude – Bergsturz am Drachenarm (9 Felsen und Trümmer), Schneesturm vor der Frostkrone (109 Sturmstücke); sie verschwinden mit der Stufe */
  { id: "drachenarm", name: "Drachenarm", stufen: [{ id: "verschuettet" }, { id: "drachenarm_frei", schalter: "drachenarm_frei" }] },
  { id: "frostkrone", name: "Frostkrone", stufen: [{ id: "sturm" }, { id: "frostkrone_frei", schalter: "frostkrone_frei" }] },
  /* #179: das zweite Boot im Hafen von Kielmund (Welt: ausbau „kielmund_boot“) erst nach der Quest „Kiel auf Stapel“ */
  { id: "kielmund", name: "Kielmund", stufen: [{ id: "kielmund_alt" }, { id: "kielmund_boot", schalter: "kielmund_neues_boot" }] },
  /* Etappe 1 (Welt/Integration 07.12.): Scheineintrag – Weltobjekte mit ausbau „etappe1“ (Jagdtafeln, Splittersteine) zeigen sich erst, wenn ETAPPE1_AN.
     Der Schalter „etappe1_an“ kommt nicht aus einer Quest, sondern aus shared/etappe1.ts (gleich für alle Spieler, Browser und Server) */
  { id: "etappe1", name: "Etappe 1", stufen: [{ id: "etappe1_aus" }, { id: "etappe1", schalter: "etappe1_an" }] },
  /* Etappe 2 (Lichtergrotte): Weltobjekte mit ausbau „etappe2“ (Grottenmund, Liam, Kisten) zeigen sich nur in Welten, in denen Etappe 2 an ist (ETAPPE2_WELTEN, shared/etappen.ts) */
  { id: "etappe2", name: "Etappe 2", stufen: [{ id: "etappe2_aus" }, { id: "etappe2", schalter: "etappe2_an" }] },
];
/** Schalter der Scheinstadt Etappe 1 */
export const ETAPPE1_SCHALTER = "etappe1_an";
let etappe1Sicht = ETAPPE1_AN;
/** Zum Testen (z. B. Admin-Welt, Tests): Etappe-1-Objekte zeigen/verstecken – Standard ETAPPE1_AN */
export const etappe1SichtSetzen = (an: boolean): void => { etappe1Sicht = an; };
/** Schalter der Scheinstadt Etappe 2: gilt, wo Etappe 2 in dieser Welt an ist (Browser: Liste vom Server) */
export const ETAPPE2_SCHALTER = "etappe2_an";
const schalterAn = (s: string, an: (schalter: string) => boolean): boolean => (s === ETAPPE1_SCHALTER ? etappe1Sicht : s === ETAPPE2_SCHALTER ? etappeHier(2) : an(s));
const JE_STUFE = new Map<string, { stadt: Stadt; i: number }>(); for (const s of STAEDTE) s.stufen.forEach((x, i) => JE_STUFE.set(x.id, { stadt: s, i }));
/** Weitere Scheinstädte aus Systemdateien (Splitternetz: eine je Stein) – doppelte Kennungen werden übergangen */
export function stadtDazu(s: Stadt): void { if (STAEDTE.some((x) => x.id === s.id) || s.stufen.some((x) => JE_STUFE.has(x.id))) return; STAEDTE.push(s); s.stufen.forEach((x, i) => JE_STUFE.set(x.id, { stadt: s, i })); }
/** Die Stufe (Index) einer Stadt für einen Spieler */
export function stufeVon(stadt: Stadt, an: (schalter: string) => boolean): number { let n = 0; stadt.stufen.forEach((x, i) => { if (!x.schalter || schalterAn(x.schalter, an)) n = Math.max(n, i); }); return n; }
/** Ist etwas mit ausbau (ab) / ausbau_bis (bis) für diesen Spieler da? Unbekannte Stufen: immer da (ein Tippfehler versteckt nichts) */
export function ausbauDa(ab: string | undefined, bis: string | undefined, an: (schalter: string) => boolean): boolean {
  if (ab) { const A = JE_STUFE.get(ab); if (A && stufeVon(A.stadt, an) < A.i) return false; }
  if (bis) { const B = JE_STUFE.get(bis); if (B && stufeVon(B.stadt, an) >= B.i) return false; }
  return true; }
/** Kurzform für gebackene Daten: „ab|bis“ (leer, wenn nichts) */
export const ausbauMarke = (ab?: string, bis?: string): string => (ab || bis ? `${ab || ""}|${bis || ""}` : "");
export const markeDa = (m: string | undefined, an: (schalter: string) => boolean): boolean => { if (!m) return true; const [a, b] = m.split("|"); return ausbauDa(a || undefined, b || undefined, an); };
/** Schlüssel der Stufen aller Städte (ändert er sich, baut der Browser neu) */
export const stufenSchluessel = (an: (schalter: string) => boolean): string => STAEDTE.map((s) => stufeVon(s, an)).join(",");
