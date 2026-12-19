/*
 * Riftmere – Aktionsmenü vom Server (Auftrag des Nutzers 17.12., „Server statt App-Code“, Teil 2; Format von Godot-Spiel).
 * App → Server: { t: "aktionen", ziel: { art: "npc"|"figur"|"gegner"|"bank"|"spieler"|"objekt"|"ding", id, platz?: "rucksack"|"ausruestung"|"bank" } }
 *   ("npc" und "figur" bedeuten dasselbe; die App schickt "npc")
 * Server → App: { t: "aktionen", ziel, kopf, liste: [{ id, text, sym?, haupt? }] } – haupt: die Hauptaktion (z. B. groß oder beim Doppeltippen) – leer: die App zeigt ihr eigenes Menü (Rückfall)
 * Wahl: { t: "aktion", ziel, id } – der Server führt aus: als Nachricht wie von der App (z. B. „schmuck“) oder als Server-Auftrag (hingehen + dann).
 * Neue Aktionen sind reine Server-Arbeit. Erste Beispiele: Figuren „Sprechen“, Reise-Schmuck „Nach … reisen (n Ladungen)“,
 * jeder Gegenstand (Rucksack, Ausrüstung, Bank, Laden: platz "laden", id = Gegenstand) „Info“ als Server-Fenster (18.12.).
 */
import { jagdtafel } from "../../shared/jagd";
import { REGELN } from "../../shared/regeln";
import { REISE_SCHMUCK, reiseRest } from "../../shared/schmuck";
import { GEGENSTAENDE, fachG, fachD, type Fach, type Platz } from "../../shared/gegenstaende";
import { zielStelle, SERVER_KANN } from "./auftrag";
import { gegenstandInfo } from "./gegenstandinfo";
import type { FensterDef } from "./fenster";
SERVER_KANN.push("aktionen", "ding_info", "aktionen_alle"); /* aktionen_alle (18.12.): jede Zielart bekommt eine Antwort (leer = eigenes Menü) */ /* Merkmal fürs „hallo“/„ich“: Aktionsmenü; ding_info (18.12.): jeder Gegenstand hat „Info“ – die App darf für alle Gegenstände fragen und die Einträge an ihr Menü anhängen */

export interface AktionZiel { art: string; id: string; platz?: string; /** objekt: Art des Welt-Objekts (bankschalter, station, wegstein …) */ typ?: string; /** stelle, karte: Welt-Felder */ x?: number; y?: number; /** spieler */ name?: string; /** karte: Kartenpunkt */ punkt?: string }
/** Was eine Wahl auslöst: eine Nachricht wie von der App (über denselben Weg) oder ein Server-Auftrag */
export type AktionTun = { nachricht: Record<string, unknown> } | { auftrag: { ziel: { art: string; id?: string }; dann: Record<string, unknown> } } | { fenster: FensterDef };
export interface Aktion { id: string; text: string; sym?: string; haupt?: boolean; tun: AktionTun }
export const ZIEL_ARTEN_AKTION = ["npc", "figur", "gegner", "bank", "spieler", "objekt", "ding", "stelle", "karte"] as const; /* stelle/karte: Format von Godot-Spiel 18.12. („aktionen_alle“) */
interface InvSicht { angelegt: Partial<Record<Platz, string>>; angelegtD?: Partial<Record<Platz, unknown>>; rucksack: (Fach | null)[]; bank?: ([string, number, unknown?] | unknown[])[]; /** Jagd: laufender Auftrag, Marken */ jagd?: unknown; jagdmarken?: number }

const zahlOk = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6, kurz = (v: unknown, n: number) => (typeof v === "string" && v ? { ok: true, v: v.slice(0, n) } : { ok: false, v: "" });
export function zielPruefen(roh: unknown): AktionZiel | null { const z = roh as { art?: unknown; id?: unknown; platz?: unknown; typ?: unknown; x?: unknown; y?: unknown; name?: unknown; punkt?: unknown } | undefined;
  if (!z || typeof z !== "object" || !(ZIEL_ARTEN_AKTION as readonly string[]).includes(String(z.art))) return null;
  const stelle = zahlOk(z.x) && zahlOk(z.y), id = typeof z.id === "string" || typeof z.id === "number" ? String(z.id).slice(0, 80) : stelle && (z.art === "stelle" || z.art === "karte") ? `${z.x},${z.y}` : null; /* stelle/karte: ohne id gilt „x,y“ */
  if (id === null) return null; const typ = kurz(z.typ, 30), name = kurz(z.name, 40), punkt = kurz(z.punkt, 40);
  return { art: String(z.art), id, ...(typeof z.platz === "string" && ["rucksack", "ausruestung", "bank", "laden", "handel", "markt"].includes(z.platz) ? { platz: z.platz } : {}),
    ...(typ.ok ? { typ: typ.v } : {}), ...(stelle ? { x: z.x as number, y: z.y as number } : {}), ...(name.ok ? { name: name.v } : {}), ...(punkt.ok ? { punkt: punkt.v } : {}) }; }

/** Die Aktionen für ein Ziel (für diesen Spieler). kopf: Überschrift des Menüs */
export function aktionenFuer(z: AktionZiel, inv: InvSicht | null): { kopf: string; liste: Aktion[] } {
  if (z.art === "figur" || z.art === "npc") { const Z = zielStelle({ art: "npc", id: z.id }); if (!Z) return { kopf: "", liste: [] };
    return { kopf: "", liste: [{ id: "reden", text: "Sprechen | Talk", sym: "reden", haupt: true, tun: { auftrag: { ziel: { art: "npc", id: z.id }, dann: { t: "rede", npc: z.id } } } }] }; }
  if (z.art === "objekt" && z.typ === "jagdtafel" && jagdtafel(z.id) && inv && !inv.jagd) { const k = Math.max(0, Math.round(REGELN.jagd.neuKosten)); /* 19.12.: Angebote gegen Jagdmarken neu würfeln (ohne App-Build) */
    return { kopf: "", liste: [{ id: "jagd_neu", text: `Aufträge neu würfeln (${k} Jagdmarken) | Reroll contracts (${k} hunt marks)`, sym: "🎲", tun: { nachricht: { t: "jagd", tat: "neu", id: z.id } } }] }; }
  /* "bank" (Schalter, Kiste): das Bankfenster öffnet die App selbst – leere Liste, ihr eigenes Menü gilt */
  if (z.art === "ding" && (inv || z.platz === "laden" || z.platz === "markt")) { /* Ladenware braucht kein Inventar */
    /* Reise-Schmuck (Ringe, Amulette): je Ziel eine Reise mit den übrigen Ladungen – angelegt (platz) oder aus dem Rucksack (fach) */
    let g = "", d: unknown, wo: Record<string, unknown> = {};
    if (z.platz === "ausruestung" && inv) { g = inv.angelegt[z.id as Platz] || ""; d = (inv.angelegtD || {})[z.id as Platz]; wo = { platz: z.id }; }
    else if (z.platz === "rucksack" && inv) { const i = Number(z.id), f = Number.isInteger(i) ? inv.rucksack[i] : null; if (f) { g = fachG(f); d = fachD(f); wo = { fach: i }; } }
    else if (z.platz === "bank") { const i = Number(z.id), f = Number.isInteger(i) && inv && inv.bank ? inv.bank[i] : null; if (Array.isArray(f) && typeof f[0] === "string") { g = f[0]; d = f[2]; } } /* nur Info (Reisen aus der Bank gibt es nicht) */
    else if (z.platz === "laden" || z.platz === "markt") { if (GEGENSTAENDE[z.id]) g = z.id; } /* Ladenware, Marktangebot (id = Gegenstand): nur Info */
    const info = g ? gegenstandInfo(g, d as never) : null, I: Aktion[] = info ? [{ id: "info", text: "Info | Info", sym: "info", tun: { fenster: info } }] : []; /* 18.12.: Gegenstand-Info als Server-Fenster */
    const R = g && (z.platz === "ausruestung" || z.platz === "rucksack") ? REISE_SCHMUCK[g] : undefined; if (!R) return { kopf: "", liste: I };
    const rest = reiseRest(g, d as never), G = GEGENSTAENDE[g];
    return { kopf: `${G ? G.name : g} (${rest}/${R.ladungen})`, liste: [...R.ziele.map((ziel) => ({ id: "reise:" + ziel.id, text: `Nach ${ziel.name} reisen | Travel to ${ziel.name}`, sym: "reise", tun: { nachricht: { t: "schmuck", ...wo, ziel: ziel.id } } })), ...I] }; }
  return { kopf: "", liste: [] }; }

/** Je Spieler das zuletzt gezeigte Menü – eine Wahl gilt nur aus ihm (kein Ausführen fremder Aktionen) */
export function aktionenEinrichten<S>(H: { senden: (s: S, m: object) => void; inv: (s: S) => InvSicht | null; nachricht: (s: S, m: Record<string, unknown>) => void; auftrag: (s: S, a: { ziel: unknown; dann: unknown }) => void; fenster?: (s: S, f: FensterDef) => void }) {
  const zuletzt = new Map<S, { ziel: AktionZiel; liste: Aktion[]; zeit: number }>();
  function frage(s: S, e: { ziel?: unknown }): void { const z = zielPruefen(e.ziel); if (!z) { H.senden(s, { t: "aktionen", ziel: e.ziel ?? null, kopf: "", liste: [] }); return; }
    const A = aktionenFuer(z, H.inv(s)); zuletzt.set(s, { ziel: z, liste: A.liste, zeit: Date.now() });
    H.senden(s, { t: "aktionen", ziel: z, kopf: A.kopf, liste: A.liste.map(({ id, text, sym, haupt }) => ({ id, text, ...(sym ? { sym } : {}), ...(haupt ? { haupt: true } : {}) })) }); }
  function wahl(s: S, e: { ziel?: unknown; id?: unknown }): void { const z = zielPruefen(e.ziel), L = zuletzt.get(s); if (!z || !L || JSON.stringify(L.ziel) !== JSON.stringify(z) || Date.now() - L.zeit > 120_000) { H.senden(s, { t: "aktion", ok: false, text: "Diese Aktion gibt es nicht mehr. | This action is no longer available." }); return; }
    const A = L.liste.find((a) => a.id === String(e.id || "")); if (!A) { H.senden(s, { t: "aktion", ok: false, text: "Diese Aktion gibt es nicht mehr. | This action is no longer available." }); return; }
    if ("nachricht" in A.tun) H.nachricht(s, A.tun.nachricht); else if ("fenster" in A.tun) { if (H.fenster) H.fenster(s, A.tun.fenster); } else H.auftrag(s, A.tun.auftrag); }
  return { frage, wahl, weg: (s: S) => { zuletzt.delete(s); } };
}
