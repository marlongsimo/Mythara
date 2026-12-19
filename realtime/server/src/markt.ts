/*
 * Riftmere – Handelskontor auf dem Server (Großmarkt; Konzept doku/konzepte/handelskontor.md, Nutzer 30.11. und 16.12.; Datenbank: Migration 067).
 * Der Server führt alles: er nimmt Ware bzw. Splitter beim Einstellen aus dem Inventar (das er selbst hält) und gibt sie über die Ablage zurück.
 * Nachrichten { t: "markt", tat, … } – nur mit Konto, nur an einem Kontor (shared/kontor.ts: Abstand, Weg und Sicht wie an der Bank), nicht im Kampf:
 *   stand                                   → { t:"markt", tat:"stand", kontor, auftraege:[{id,art,g,menge,rest,preis}], ablage:[{g,n}], plaetze }
 *   buch { g }                              → { t:"markt", tat:"buch", g, verkauf:[{preis,menge}], kauf:[…], richtpreis, verlauf:[{preis,menge,zeit}] } (anonym)
 *   einstellen { art:"kauf"|"verkauf", g, menge, preis }  → danach stand; Handel sofort als Meldung im Chat (kanal „markt“) an alle Beteiligten, die da sind
 *   zurueck { id }                          → der Rest geht in die Ablage; danach stand
 *   abholen { g, n?, ziel:"rucksack"|"bank" } → aus der Ablage (n fehlt/0 = alles, was passt); große Mengen als Lagerschein, wo die an sind; danach stand
 * Beim Anmelden: Meldungen seit dem letzten Mal (marktAnmelden).
 * Welt: Riftmere 1 und Admin-Welt haben je einen eigenen Markt (Spalte welt); in der Datenbank steht immer die echte Kennung (Admin-Weiche: adminstand.ts).
 */
import { GEGENSTAENDE, handelbar } from "../../shared/gegenstaende";
import { kontorBei, marktAn, MARKT_PLAETZE, MARKT_PREIS_MAX, MARKT_MENGE_MAX, MARKT_NIE, type Kontor } from "../../shared/kontor";
import { weltVonKennung } from "../../shared/etappen";
import { spielschalter } from "./spielschalter";
import { echt } from "./adminstand";
import { ADMIN_PROZESS } from "./adminschutz";
import { marktVorrat, marktEntnehmen, marktInRucksack, marktInBank, bezahlen, aufnehmen } from "./inventar";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export interface MarktSpieler { nutzer: string; gast: boolean; wx?: number; wy?: number }
interface Hilfe { senden: (s: MarktSpieler, m: object) => void; alleVon: (nutzer: string) => MarktSpieler[]; imKampf: (nutzer: string) => boolean }
let H: Hilfe = { senden: () => {}, alleVon: () => [], imKampf: () => false };
export function marktEinrichten(h: Hilfe): void { H = h; }

const welt = (nutzer: string): string => weltVonKennung(nutzer);
const rpc = async (sb: Sb, f: string, body: object): Promise<unknown> => sb(`/rest/v1/rpc/${f}`, { method: "POST", body: JSON.stringify(body) });
const ganz = (n: unknown, max: number): number => (Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max ? (n as number) : 0);
const name = (g: string): string => (GEGENSTAENDE[g] ? GEGENSTAENDE[g].name : g);
const chat = (s: MarktSpieler, text: string, kanal = "system"): void => H.senden(s, { t: "chat", kanal, text, zeit: Date.now() });

/** Darf dieser Gegenstand auf den Markt? (Konzept: nichts Gebundenes, Geladenes, keine Questgegenstände, Lichtmarken, Pets; Splitter sind das Geld) */
export const marktTauglich = (g: string): boolean => Boolean(GEGENSTAENDE[g]) && !MARKT_NIE.has(g) && handelbar(g);

interface Meldung { art: "kauf" | "verkauf"; g: string; menge: number; preis: number }
/** Text einer Meldung (farbig im Chat über kanal „markt“) */
export const meldungText = (m: Meldung): string => m.art === "verkauf"
  ? `Markt: ${m.menge}× ${name(m.g)} verkauft zu je ${m.preis} Splittern – der Erlös liegt im Kontor.`
  : `Markt: ${m.menge}× ${name(m.g)} gekauft zu je ${m.preis} Splittern – die Ware liegt im Kontor.`;

/** Meldungen eines Nutzers abholen und an alle seine Verbindungen schicken (nach einem Handel und beim Anmelden) */
async function meldungenSchicken(sb: Sb, nutzer: string, dbNutzer: string, w: string): Promise<void> {
  const da = H.alleVon(nutzer); if (!da.length) return; /* wer nicht da ist, bekommt sie beim nächsten Anmelden */
  const liste = (await rpc(sb, "rpg_markt_meldungen_holen", { p_user: dbNutzer, p_welt: w })) as Meldung[] | null;
  for (const m of Array.isArray(liste) ? liste : []) for (const s of da) chat(s, meldungText(m), "markt"); }

/** Beim Anmelden: Meldungen seit dem letzten Mal (Nutzer 30.11.: gesammelt im Chat) */
export async function marktAnmelden(sb: Sb, nutzer: string): Promise<void> {
  if (ADMIN_PROZESS) return;
  if (!marktAn(process.env.HANDELSKONTOR, welt(nutzer))) return;
  try { await meldungenSchicken(sb, nutzer, echt(nutzer), welt(nutzer)); } catch (x) { console.error("Markt-Meldungen:", (x as Error).message); } }

async function standSchicken(sb: Sb, s: MarktSpieler, k: Kontor): Promise<void> {
  const r = (await rpc(sb, "rpg_markt_stand", { p_user: echt(s.nutzer), p_welt: welt(s.nutzer) })) as { auftraege?: unknown[]; ablage?: unknown[] } | null;
  H.senden(s, { t: "markt", tat: "stand", kontor: { id: k.id, name: k.name }, auftraege: (r && r.auftraege) || [], ablage: (r && r.ablage) || [], plaetze: MARKT_PLAETZE }); }

/** Eine Markt-Nachricht. Zurück: Fehlertext für den Chat oder null */
export async function marktNachricht(sb: Sb, s: MarktSpieler, e: Record<string, unknown>): Promise<string | null> {
  if (ADMIN_PROZESS) return "Auf dem getrennten Adminserver ist das Handelskontor geschlossen.";
  const w = welt(s.nutzer); if (!marktAn(process.env.HANDELSKONTOR, w)) return "Das Handelskontor ist noch geschlossen.";
  if (s.gast) return "Handeln am Kontor geht mit Konto (Menü → Anmelden).";
  const k = s.wx !== undefined && s.wy !== undefined ? kontorBei(s.wx, s.wy) : null; if (!k) return "Geh näher an ein Handelskontor.";
  if (H.imKampf(s.nutzer)) return "Mitten im Kampf geht das nicht.";
  const db = echt(s.nutzer), tat = String(e.tat || "");
  try {
    if (tat === "stand") { await standSchicken(sb, s, k); return null; }
    if (tat === "buch") { const g = String(e.g || ""); if (!GEGENSTAENDE[g]) return "Diesen Gegenstand gibt es nicht.";
      const b = (await rpc(sb, "rpg_markt_buch", { p_welt: w, p_g: g })) as Record<string, unknown> | null; H.senden(s, { t: "markt", tat: "buch", g, ...(b || {}) }); return null; }
    if (tat === "einstellen") { const art = e.art === "kauf" || e.art === "verkauf" ? e.art : null, g = String(e.g || ""), menge = ganz(e.menge, MARKT_MENGE_MAX), preis = ganz(e.preis, MARKT_PREIS_MAX);
      const regeln = spielschalter();
      if (!regeln.marktauftraege) return "Neue Marktaufträge sind vorübergehend pausiert.";
      if (regeln.marktwertMax && menge * preis > regeln.marktwertMax)
        return `Der Auftragswert darf höchstens ${regeln.marktwertMax} Splitter betragen.`;
      if (!art || !menge || !preis) return "Menge und Preis müssen ganze Zahlen ab 1 sein."; if (!marktTauglich(g)) return `${name(g)} kann man nicht am Markt handeln.`;
      /* zurückhalten: Ware oder Splitter (zuerst nehmen, bei einem Fehler der Datenbank zurückgeben) */
      if (art === "verkauf") { if (marktVorrat(s.nutzer, g) < menge) return `So viel ${name(g)} hast du nicht im Rucksack.`; if (!marktEntnehmen(sb, s.nutzer, g, menge)) return "Das ging nicht."; }
      else { const f = bezahlen(sb, s.nutzer, "splitter", menge * preis); if (f) return f; }
      const zurueck = () => { if (art === "verkauf") marktZurueck(sb, s.nutzer, g, menge); else marktZurueck(sb, s.nutzer, "splitter", menge * preis); };
      type Antwort = { ok?: boolean; fehler?: string; beteiligt?: string[]; gehandelt?: unknown[] } | null; let r: Antwort;
      try { r = (await rpc(sb, "rpg_markt_einstellen", { p_user: db, p_welt: w, p_art: art, p_g: g, p_menge: menge, p_preis: preis })) as Antwort; } catch (x) { zurueck(); throw x; }
      if (!r || !r.ok) { zurueck(); return r && r.fehler === "plaetze" ? `Du hast schon ${MARKT_PLAETZE} offene Aufträge.` : "Der Auftrag ging nicht – nichts ist verloren."; }
      for (const u of r.beteiligt || []) { const wer = w === "admin" ? "admin:" + u : u; await meldungenSchicken(sb, wer, u, w).catch((x) => console.error("Markt-Meldungen:", (x as Error).message)); }
      if (!(r.gehandelt || []).length) chat(s, `Auftrag eingestellt: ${menge}× ${name(g)} zu je ${preis} Splittern (${art === "kauf" ? "Kauf" : "Verkauf"}).`, "markt");
      await standSchicken(sb, s, k); return null; }
    if (tat === "zurueck") { const id = Number(e.id); if (!Number.isInteger(id) || id < 1) return "Diesen Auftrag gibt es nicht.";
      const r = (await rpc(sb, "rpg_markt_zurueckziehen", { p_user: db, p_welt: w, p_id: id })) as { ok?: boolean } | null; if (!r || !r.ok) return "Diesen Auftrag gibt es nicht (mehr).";
      chat(s, "Auftrag zurückgezogen – der Rest liegt in deiner Ablage im Kontor.", "markt"); await standSchicken(sb, s, k); return null; }
    if (tat === "abholen") { const g = String(e.g || ""), ziel = e.ziel === "bank" ? "bank" : "rucksack"; if (!GEGENSTAENDE[g]) return "Diesen Gegenstand gibt es nicht.";
      const st = (await rpc(sb, "rpg_markt_stand", { p_user: db, p_welt: w })) as { ablage?: { g: string; n: number }[] } | null, hat = ((st && st.ablage) || []).find((a) => a.g === g);
      if (!hat || hat.n < 1) return "Davon liegt nichts in deiner Ablage."; const will = Math.min(hat.n, ganz(e.n, Number.MAX_SAFE_INTEGER) || hat.n);
      const k2 = Number(await rpc(sb, "rpg_markt_abholen", { p_user: db, p_welt: w, p_g: g, p_n: will })) || 0; if (!k2) return "Davon liegt nichts in deiner Ablage.";
      const rein = ziel === "bank" ? marktInBank(sb, s.nutzer, g, k2) : marktInRucksack(sb, s.nutzer, g, k2);
      if (rein < k2) await rpc(sb, "rpg_markt_ablegen", { p_user: db, p_welt: w, p_g: g, p_n: k2 - rein }); /* was nicht passte, bleibt in der Ablage */
      if (rein < k2) chat(s, rein ? `Nur ${rein} abgeholt – ${ziel === "bank" ? "die Bank" : "der Rucksack"} ist voll. Der Rest bleibt im Kontor.` : `${ziel === "bank" ? "Deine Bank" : "Dein Rucksack"} ist voll.`);
      await standSchicken(sb, s, k); return null; }
    return "Unbekannte Markt-Aktion.";
  } catch (x) { console.error("Markt:", (x as Error).message); return "Das Kontor ist gerade nicht erreichbar – versuch es gleich noch einmal."; } }

/** Zurückgehaltenes wieder ins Inventar (Datenbank lehnte ab oder war nicht erreichbar) */
function marktZurueck(sb: Sb, nutzer: string, g: string, n: number): void {
  const k = g === "splitter" ? aufnehmen(sb, nutzer, g, n, true) : marktInRucksack(sb, nutzer, g, n);
  if (k < n) { const rest = n - k, b = marktInBank(sb, nutzer, g, rest); if (b < rest) console.error(`Markt: ${rest - b}× ${g} für ${nutzer} passten nirgends hin`); } }
