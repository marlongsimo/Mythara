/*
 * Riftmere – Sammelbuch auf dem Server (shared/sammelbuch.ts, Migration 058).
 *  – Drops zählen ab dem FALL: index.ts meldet jede Beute des Besitzers (sammelFund), gezählt wird, was im Buch einen Platz hat.
 *  – Pets: beim Fund (sammeln.ts) und als Beute (Rabenküken).
 *  – Altbestand: einmal je Konto beim Anmelden (Merker sammelbuch_alt) – was im Rucksack, angelegt oder in der Bank liegt, und die gefundenen Pets, ohne Datum.
 *  – Erster Fund: Chat „Neu im Sammelbuch: …“ (nur, wenn der Stand des Kontos geladen ist – sonst wüssten wir nicht, ob es neu ist).
 *  – Gebucht wird gebündelt (rpg_sammlung_buchen, alle 30 s); fehlt Migration 058, bleibt es im Speicher (höchstens SAMMEL_MAX Zeilen).
 */
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { PETS, petAusGegenstand } from "../../shared/pets";
import { dropZaehlt, sammelAnsage } from "../../shared/sammelbuch";
import type { Inv } from "./inventar";

type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export interface SammelZeile { user_id: string; art: "drop" | "pet"; schluessel: string; anzahl: number; zeit: string | null }
export const SAMMEL_MAX = 20000;
export const SAMMEL_ALT_MERKER = "sammelbuch_alt";
const FLUSH_MS = Number(process.env.SAMMEL_FLUSH_MS) || 30_000;

let H: { sb: Sb; ansage: (nutzer: string, text: string) => void; merker: (nutzer: string, m: string) => boolean; merkerHat: (nutzer: string, m: string) => boolean } | null = null;
/** Je Konto, was schon im Buch steht („drop:g“, „pet:id“); fehlt das Konto, ist sein Stand (noch) nicht geladen */
const bekannt = new Map<string, Set<string>>();
const laedt = new Map<string, Promise<boolean>>();
let offen: SammelZeile[] = [], ohne058 = false;

export function sammelbuchEinrichten(h: NonNullable<typeof H>): () => void { H = h; const t = setInterval(() => { void sammelBuchen(); }, FLUSH_MS); if (typeof t.unref === "function") t.unref(); return () => clearInterval(t); }

/** Den Stand eines Kontos laden (einmal je Serverstart). Zurück: ob er da ist */
function standLaden(nutzer: string): Promise<boolean> {
  if (bekannt.has(nutzer)) return Promise.resolve(true); const l = laedt.get(nutzer); if (l) return l; if (!H || ohne058) return Promise.resolve(false);
  const p = (H.sb(`/rest/v1/rpg_sammlung?user_id=eq.${nutzer}&select=art,schluessel`) as Promise<{ art: string; schluessel: string }[]>)
    .then((z) => { const s = bekannt.get(nutzer) || new Set<string>(); for (const r of z || []) s.add(r.art + ":" + r.schluessel); bekannt.set(nutzer, s); return true; })
    .catch((e) => { const t = (e as Error).message; if (/PGRST205|42P01|404|rpg_sammlung/.test(t)) { if (!ohne058) console.error("Migration 058 fehlt noch: Sammelbuch bleibt im Speicher."); ohne058 = true; } else console.error("Sammelbuch laden:", t); return false; })
    .finally(() => laedt.delete(nutzer));
  laedt.set(nutzer, p); return p;
}
function vormerken(z: SammelZeile): void {
  const da = offen.find((o) => o.user_id === z.user_id && o.art === z.art && o.schluessel === z.schluessel && (o.zeit === null) === (z.zeit === null));
  if (da) { da.anzahl += z.anzahl; return; } if (offen.length >= SAMMEL_MAX) offen.shift(); offen.push(z);
}
function eintragen(nutzer: string, art: "drop" | "pet", schluessel: string, anzahl: number, name: string, jetzt: number): void {
  const s = bekannt.get(nutzer), k = art + ":" + schluessel, neu = s ? !s.has(k) : false;
  if (art === "pet" && s && !neu) return; /* jedes Pet einmal */
  vormerken({ user_id: nutzer, art, schluessel, anzahl: art === "pet" ? 1 : anzahl, zeit: new Date(jetzt).toISOString() });
  if (s && neu) { s.add(k); if (H) H.ansage(nutzer, sammelAnsage(name)); }
}

/** Beute gefallen (für den Besitzer). Zurück: ob sie im Buch zählt */
export function sammelFund(nutzer: string, g: string, n = 1, jetzt = Date.now()): boolean {
  if (!nutzer || !GEGENSTAENDE[g]) return false;
  const pet = petAusGegenstand(g); if (pet) { sammelPet(nutzer, pet, jetzt); return true; }
  if (!dropZaehlt(g)) return false; eintragen(nutzer, "drop", g, Math.max(1, Math.floor(n)), GEGENSTAENDE[g].name, jetzt); return true;
}
/** Ein Pet gefunden */
export function sammelPet(nutzer: string, id: string, jetzt = Date.now()): void { if (nutzer && PETS[id] && !PETS[id].gruender) eintragen(nutzer, "pet", id, 1, PETS[id].name, jetzt); }

/** Beim Anmelden: Stand laden und – einmal je Konto – den Altbestand eintragen (ohne Datum, Anzahl 0: besessen, aber nicht als Fall gezählt) */
export async function sammelbuchAnmelden(nutzer: string, inv: Inv | null): Promise<number> {
  if (!H || !nutzer || !(await standLaden(nutzer))) return 0; if (!inv || H.merkerHat(nutzer, SAMMEL_ALT_MERKER)) return 0;
  const s = bekannt.get(nutzer)!, gs = new Set<string>();
  for (const f of inv.rucksack) if (f) gs.add(typeof f === "string" ? f : f.g);
  for (const g of Object.values(inv.angelegt)) if (g) gs.add(g);
  for (const b of inv.bank || []) gs.add(b[0]);
  let n = 0;
  for (const g of gs) { const pet = petAusGegenstand(g); const [art, k] = pet ? (["pet", pet] as const) : (["drop", g] as const);
    if ((pet ? !PETS[pet].gruender : dropZaehlt(g)) && !s.has(art + ":" + k)) { s.add(art + ":" + k); vormerken({ user_id: nutzer, art, schluessel: k, anzahl: 0, zeit: null }); n++; } }
  for (const p of inv.pets || []) if (PETS[p] && !PETS[p].gruender && !s.has("pet:" + p)) { s.add("pet:" + p); vormerken({ user_id: nutzer, art: "pet", schluessel: p, anzahl: 0, zeit: null }); n++; }
  H.merker(nutzer, SAMMEL_ALT_MERKER); return n;
}

/** Alles Vorgemerkte buchen; schlägt es fehl, bleibt es im Speicher */
export async function sammelBuchen(): Promise<boolean> {
  if (!H || !offen.length) return true; const alt = offen; offen = [];
  try { await H.sb("/rest/v1/rpc/rpg_sammlung_buchen", { method: "POST", body: JSON.stringify({ p: alt }) }); ohne058 = false; return true; }
  catch (e) { const t = (e as Error).message; if (!ohne058) console.error(/PGRST202|404|sammlung/.test(t) ? "Migration 058 fehlt noch: Sammelbuch bleibt im Speicher." : "Sammelbuch buchen: " + t); ohne058 = true;
    const neu = offen; offen = []; for (const z of [...alt, ...neu]) vormerken(z); return false; }
}
/** nur für Tests */
export const sammelOffen = (): SammelZeile[] => offen.map((z) => ({ ...z }));
export function sammelZuruecksetzen(): void { offen = []; bekannt.clear(); laedt.clear(); ohne058 = false; H = null; }
