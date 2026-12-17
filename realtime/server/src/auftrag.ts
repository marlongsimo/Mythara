/*
 * Riftmere – Hingehen und Handeln als Server-Auftrag (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 1).
 * Die App schickt { t: "auftrag", ziel: { art, id | x/y }, dann: { …Nachricht wie bisher… } }. Der Server wählt den Standplatz (shared/standplatz.ts),
 * läuft den Helden in der Kampfwelt hin (index.ts laufenMit) und gibt „dann“ bei der Ankunft in denselben Weg wie eine Nachricht der App –
 * alle Prüfungen (Nähe, Öffnung, Quest …) bleiben, wo sie sind. Jede Absage geht als { t: "auftrag", phase: "ab", text } an den Spieler, nie still.
 * Ersetzt in der App _ankunft / ankunft_aufgeben / _herstell_wartet / _sammel_wartet. Der alte Weg (lauf + Nachricht) bleibt für Build 118/119.
 */
import { standplatz, type StandZiel } from "../../shared/standplatz";
import { NPC_ORTE } from "../../shared/npc_orte";
import { QUESTS } from "../../shared/quests";
import { LAEDEN } from "../../shared/laeden";
import { WERKSTAETTEN } from "../../shared/handwerk";
import { BANKSCHALTER, BANKIERS } from "../../shared/bank";
import { KONTORE } from "../../shared/kontor";
import { SAMMEL_BERUFE } from "./sammeln";
import { nachbarfelder } from "../../shared/nebenan";

/** Was nach der Ankunft ausgeführt werden darf (die bestehenden Nachrichten der App) */
/** Was dieser Server kann – im „hallo“ der Kampfverbindung (index.ts), damit die App nur bei neuen Servern umschaltet (Godot-Spiel 17.12.) */
export const SERVER_KANN: string[] = ["auftrag", "auftrag_ohne_dann"]; /* auftrag_ohne_dann: nur hinlaufen, bei „da“ öffnet die App ihr Fenster (Laden, Kontor) */
SERVER_KANN.push("hieb_b", "fx"); /* hieb_b: Bewegungsname im „hieb“ (shared/bewegung.ts), fx: Effekt-Rezept in Ansage und Spezial */
export const DANN_ERLAUBT = new Set(["rede", "handwerk", "bank", "kaufen", "verkaufen", "markt", "aufheben", "beten", "holz", "berg", "fisch", "kraut", "licht", "pflanze", "wurm", "jagd", "salon", "splitterstein", "wegstein", "grotte", "faehre", "schiff", "abholen", "qding"]);
export const ZIEL_ARTEN = ["npc", "station", "bank", "laden", "kontor", "stelle", "sammel"] as const;
/** angekommen, wenn so nah am Standplatz (Felder) */
export const AUFTRAG_DA = 0.7;
/** ohne Fortschritt (näher um mindestens FORTSCHRITT) nach STILL_MS: bis NAH gilt das als angekommen (Fund Godot-Spiel 17.12., Laden), weiter weg als versperrt */
export const AUFTRAG_FORTSCHRITT = 0.1, AUFTRAG_NAH = 1.5;
/** so lange ohne Bewegung (ms) gilt der Weg als versperrt; so lange (ms) darf ein Auftrag höchstens dauern */
export const AUFTRAG_STILL_MS = 2500, AUFTRAG_MAX_MS = 45_000;
/** weite Wege: je Feld (Luftlinie) so viel Zeit dazu – der Held läuft etwa 2 Felder/s, Umwege eingerechnet (Fund Godot-Spiel 17.12.: 93 Felder brauchten 46 s) */
export const AUFTRAG_MS_JE_FELD = 1000;
export const TEXT = { weg: "Der Weg ist versperrt.", unbekannt: "Das gibt es hier nicht.", kein: "Dort kommt man nicht hin.", kampf: "Du kämpfst gerade.", zeit: "Das ist zu weit weg.", nicht: "Das geht so nicht.", unterwegs: "Du bist nicht in der Welt." };

export interface AuftragSpieler { nutzer: string; gast?: boolean; wx?: number; wy?: number; ws: { emit: (ev: string, d: unknown) => unknown } }
interface Laufend { ziel: { art: string; id?: string; x?: number; y?: number }; dann: Record<string, unknown> | null; stand: { x: number; y: number }; /** wo das Ziel selbst steht (die App dreht den Helden dorthin) */ zx: number; zy: number; seit: number; still: number; /** die beste Nähe zum Standplatz bisher (Fortschritt statt Bewegung: Ruckeln vor dem Ziel zählt nicht) */ best: number; /** Zeitgrenze dieses Auftrags (ms): wächst mit dem Weg */ max: number }
export interface AuftragHilfen<S extends AuftragSpieler> { senden: (s: S, m: object) => void; laufen: (nutzer: string, x: number, y: number) => "ok" | "kein" | "weg"; imKampf: (nutzer: string) => boolean }

/** Wo steht das Ziel (Weltfelder) – und gibt es einen festen Stehplatz? */
/** Sammelstellen: an Bäumen und Adern eines der vier Nachbarfelder (#214), sonst höchstens so nah (Kräuter, Fische …) – Godot-Spiel 17.12. */
export const SAMMEL_STAND_MAX = 1.8;
export function zielStelle(z: { art: string; id?: string; x?: number; y?: number }, t?: string): StandZiel | null {
  const id = String(z.id || "");
  if (z.art === "sammel") { const B = t ? SAMMEL_BERUFE.get(t) : undefined, S = B && B.ziel(id); if (!B || !S) return null;
    return B.nurNebenan ? { x: S.x, y: S.y, felder: nachbarfelder(S.x, S.y) } : { x: S.x, y: S.y, max: Math.min(B.weit, SAMMEL_STAND_MAX) }; }
  if (z.art === "stelle") return typeof z.x === "number" && typeof z.y === "number" && isFinite(z.x) && isFinite(z.y) ? { x: z.x, y: z.y, vor: [z.x, z.y] } : null;
  if (z.art === "station") { const W = WERKSTAETTEN.find((w) => w.id === id); return W ? { x: W.x, y: W.y, ...(W.bereich ? { bereich: W.bereich } : {}) } : null; }
  if (z.art === "bank") { const B = BANKSCHALTER.find((b) => b.id === id) || BANKIERS.find((b) => b.id === id); return B ? { x: B.x, y: B.y, vor: [B.x, B.y] } : null; }
  if (z.art === "kontor") { const K = KONTORE.find((k) => k.id === id); return K ? { x: K.x, y: K.y, vor: [K.x, K.y] } : null; }
  if (z.art === "laden") { const L = (LAEDEN as Record<string, { x: number; y: number; vor?: [number, number] } | undefined>)[id]; return L ? { x: L.x, y: L.y, ...(L.vor ? { vor: L.vor } : {}) } : null; }
  if (z.art === "npc") {
    for (const g of Object.values(NPC_ORTE as unknown as Record<string, unknown>)) if (g && typeof g === "object" && !Array.isArray(g)) { const o = (g as Record<string, { x?: number; y?: number; vor?: [number, number] }>)[id];
      if (o && typeof o.x === "number" && typeof o.y === "number") return { x: o.x, y: o.y, ...(o.vor ? { vor: o.vor } : {}) }; }
    for (const q of QUESTS) for (const f of q.figuren || []) if (f.id === id && typeof f.x === "number") return { x: f.x, y: f.y };
    const L = (LAEDEN as Record<string, { x: number; y: number; vor?: [number, number] } | undefined>)[id]; if (L) return { x: L.x, y: L.y, ...(L.vor ? { vor: L.vor } : {}) }; }
  return null; }

export function auftragEinrichten<S extends AuftragSpieler>(H: AuftragHilfen<S>) {
  const laufend = new Map<S, Laufend>();
  const ab = (s: S, ziel: unknown, text?: string) => { laufend.delete(s); H.senden(s, { t: "auftrag", phase: "ab", ziel, ...(text ? { text } : {}) }); };
  const ausfuehren = (s: S, L: Laufend) => { laufend.delete(s); H.senden(s, { t: "auftrag", phase: "da", ziel: L.ziel, x: L.stand.x, y: L.stand.y, zx: L.zx, zy: L.zy }); /* Endstelle und Blickziel (Godot-Spiel 17.12.) */ if (L.dann) s.ws.emit("message", Buffer.from(JSON.stringify(L.dann))); };
  /** { t: "auftrag", ziel, dann } bzw. { t: "auftrag", stop: true } */
  function auftrag(s: S, e: { ziel?: unknown; dann?: unknown; stop?: unknown }): void {
    if (e.stop === true) { const L = laufend.get(s); if (L) ab(s, L.ziel); return; }
    const z = e.ziel as { art?: unknown; id?: unknown; x?: unknown; y?: unknown } | undefined, d = e.dann as Record<string, unknown> | undefined;
    const ziel = z && typeof z === "object" && (ZIEL_ARTEN as readonly string[]).includes(String(z.art)) ? { art: String(z.art), ...(typeof z.id === "string" ? { id: z.id.slice(0, 80) } : {}), ...(typeof z.x === "number" ? { x: z.x } : {}), ...(typeof z.y === "number" ? { y: z.y } : {}) } : null;
    if (!ziel) { H.senden(s, { t: "auftrag", phase: "ab", text: TEXT.unbekannt }); return; }
    if (d !== undefined && d !== null && (typeof d !== "object" || typeof d.t !== "string" || !DANN_ERLAUBT.has(d.t))) { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: TEXT.nicht }); return; }
    if (H.imKampf(s.nutzer)) { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: TEXT.kampf }); return; }
    const Z = zielStelle(ziel, d ? String(d.t) : undefined); if (!Z) { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: TEXT.unbekannt }); return; }
    if (typeof s.wx !== "number" || typeof s.wy !== "number") { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: TEXT.unterwegs }); return; }
    const stand = standplatz(Z, s.wx, s.wy); if (!stand) { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: TEXT.kein }); return; }
    { const alt = laufend.get(s); if (alt) laufend.delete(s); }
    const L: Laufend = { ziel, dann: d || null, stand, zx: Z.x, zy: Z.y, seit: Date.now(), still: Date.now(), best: Math.hypot(s.wx - stand.x, s.wy - stand.y), max: Math.max(AUFTRAG_MAX_MS, Math.hypot(s.wx - stand.x, s.wy - stand.y) * AUFTRAG_MS_JE_FELD + AUFTRAG_MAX_MS / 3) };
    if (Math.hypot(s.wx - stand.x, s.wy - stand.y) <= AUFTRAG_DA) { ausfuehren(s, L); return; } /* schon da */
    const r = H.laufen(s.nutzer, stand.x, stand.y); if (r !== "ok") { H.senden(s, { t: "auftrag", phase: "ab", ziel, text: r === "weg" ? TEXT.weg : TEXT.unterwegs }); return; }
    laufend.set(s, L); H.senden(s, { t: "auftrag", phase: "unterwegs", ziel, x: stand.x, y: stand.y }); }
  /** Der Spieler läuft selbst, wählt ein Ziel oder geht: der Auftrag endet (ohne Fehlertext) */
  function stop(nutzer: string): void { for (const [s, L] of laufend) if (s.nutzer === nutzer) ab(s, L.ziel); }
  function weg(s: S): void { laufend.delete(s); }
  /** alle 250 ms: angekommen? versperrt? zu lange? im Kampf? */
  function takt(jetzt = Date.now()): void { for (const [s, L] of laufend) {
    if (typeof s.wx !== "number" || typeof s.wy !== "number") continue;
    if (H.imKampf(s.nutzer)) { ab(s, L.ziel, TEXT.kampf); continue; }
    const d = Math.hypot(s.wx - L.stand.x, s.wy - L.stand.y);
    if (d <= AUFTRAG_DA) { ausfuehren(s, L); continue; }
    if (d < L.best - AUFTRAG_FORTSCHRITT) { L.best = d; L.still = jetzt; }
    else if (jetzt - L.still > AUFTRAG_STILL_MS) { if (d <= AUFTRAG_NAH) ausfuehren(s, L); else { console.log(`Auftrag versperrt: ${L.ziel.art}/${L.ziel.id ?? ""} Held ${s.wx}|${s.wy} Platz ${L.stand.x}|${L.stand.y}`); ab(s, L.ziel, TEXT.weg); } continue; } /* kein Fortschritt: knapp davor (Kampfwelt hält kurz vorher) = da, sonst versperrt */
    if (jetzt - L.seit > L.max) { console.log(`Auftrag zu lang: ${L.ziel.art}/${L.ziel.id ?? ""} Held ${s.wx}|${s.wy} Platz ${L.stand.x}|${L.stand.y}`); ab(s, L.ziel, TEXT.zeit); } } }
  return { auftrag, stop, weg, takt, laeuft: (s: S) => laufend.has(s) };
}
