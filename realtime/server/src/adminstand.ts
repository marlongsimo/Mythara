/*
 * Riftmere – eigener Spielstand der Admin-Welt (Entscheidung des Nutzers 07.12., Weg a; Migration 061 rpg_admin_stand).
 * In „Riftmere Admin“ spielt ein Admin unter der Kennung „admin:<uuid>“. Alle Speicher des Servers sind nach Nutzer geschlüsselt – damit sind
 * Inventar, Quests, Kampfwerte, Merker … automatisch getrennt. Alle Datenbankzugriffe dieser Kennung lenkt die Weiche (weiche) in ein Dokument je Admin:
 *  – Spielstand-Tabellen und -Funktionen (rpg_held, Inventar, Quests, Skills, LP, Position, aktiver Held, EP, Siege) → das Dokument
 *  – harmlose Lesezugriffe (Profil-Name, Admin-Liste, Freunde) → mit der echten Kennung durchgereicht (nur lesen)
 *  – Wertung (Bosssiege, Sammelbuch, Statistik): Admin-Zeilen fallen weg, der Rest geht durch
 *  – alles andere mit einer Admin-Kennung: BLOCKIERT (nie ins echte Konto), mit Meldung im Protokoll
 * Das echte Konto wird in der Admin-Welt also weder gelesen noch geschrieben (nur im Mischbetrieb stammen Aussehen und Startwaffe beim ersten Anlegen vom echten Helden).
 */
import { ADMIN_PROZESS } from "./adminschutz";

export type Sb = (pfad: string, init?: RequestInit) => Promise<unknown>;
export const ADMIN_VOR = "admin:";
export const virtuell = (id: string): string => (id.startsWith(ADMIN_VOR) ? id : ADMIN_VOR + id);
export const istVirtuell = (id: unknown): id is string => typeof id === "string" && id.startsWith(ADMIN_VOR);
export const echt = (id: string): string => (istVirtuell(id) ? id.slice(ADMIN_VOR.length) : id);

/** Eine rpg_held-Zeile (nur die Spalten, die der Server liest) */
export type HeldZeile = Record<string, unknown> & { quests: Record<string, { s: string; z: number }>; questpunkte: number; inventar: Record<string, unknown> | null; lp_stand: { lp: number; z: number } | null };
export interface AdminStand { v: 1; held: HeldZeile; ep: Record<string, number>; seelen: number; siege: { ort: string; kampf: string }[]; aktiv: string; position: { region: string; x: number | null; y: number | null; updated_at?: string } | null; voreinstellung?: string }

const SKILLS = ["geschick", "staerke", "fernkampf", "magie", "lp", "defense"] as const;
const MAX_KAMPF = Math.floor(100 * (Math.pow(100, 2.2) - 1)), MAX: Record<string, number> = { lp: 700000, defense: 1400000 };
const kappe = (k: string, v: number) => Math.max(0, Math.min(MAX[k] ?? MAX_KAMPF, Math.floor(v)));
const jetztS = () => Math.floor(Date.now() / 1000);

/** Leerer Stand (frisch): Aussehen und Startwaffe aus dem echten Helden, sonst Vorgabe; Skills 0, keine Quests, Startinventar (inventar null) */
export function frischerStand(aussehen?: Record<string, unknown> | null): AdminStand {
  const a = aussehen || {}, s = (k: string, std: string) => (typeof a[k] === "string" ? (a[k] as string) : std);
  return { v: 1, held: { geschlecht: s("geschlecht", "mann"), frisur: s("frisur", "kurz"), bart: s("bart", "ohne"), haarfarbe: s("haarfarbe", "dunkelbraun"), hautfarbe: s("hautfarbe", "hell"), oberteil: s("oberteil", "leinen"), waffe: s("waffe", "schwert"),
    skill_geschick: 0, skill_staerke: 0, skill_fernkampf: 0, skill_magie: 0, skill_lp: 0, skill_defense: 0, inventar: null, quests: {}, questpunkte: 0, lp_stand: null,
    created_at: "2020-01-01T00:00:00Z" /* nie „ganz neu“: kein Ankerholm-Start (#190) */ }, ep: {}, seelen: 0, siege: [], aktiv: "", position: null, voreinstellung: "frisch" };
}

/* ---------- Speicher: ein Dokument je Admin (echte Kennung), verzögert gesichert ---------- */
const staende = new Map<string, AdminStand>(), laedt = new Map<string, Promise<AdminStand>>(), offen = new Map<string, ReturnType<typeof setTimeout>>();
let sbEcht: Sb | null = null;
const objekt = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
/** Nur eine erfolgreiche, leere Abfrage bedeutet Erstanmeldung. Andernfalls
 * würde ein Ersatzstand beim nächsten Speichern das Original überschreiben. */
async function standAbrufen(e: string): Promise<AdminStand> {
  const sb = sbEcht;
  if (!sb) throw new Error("Admin-Datenbank nicht eingerichtet");
  const zeilen = await sb(`/rest/v1/rpg_admin_stand?user_id=eq.${e}&select=stand`);
  if (!Array.isArray(zeilen) || zeilen.length > 1) throw new Error("Admin-Stand: unerwartete Datenbankantwort");
  if (zeilen.length === 1) {
    const st = zeilen[0]?.stand as AdminStand | undefined;
    if (!st || st.v !== 1 || !objekt(st.held) || !objekt(st.held.quests) || !objekt(st.ep) || !Array.isArray(st.siege))
      throw new Error("Admin-Stand: unbekanntes oder unvollständiges Format");
    const inv = st.held.inventar;
    if (inv !== null && (!objekt(inv) || !objekt(inv.angelegt) || !Array.isArray(inv.rucksack)))
      throw new Error("Admin-Stand: ungültiges Inventar");
    return st;
  }
  // Der getrennte Adminprozess liest niemals aus dem regulären Helden.
  const personen = ADMIN_PROZESS ? [] : await sb(`/rest/v1/rpg_held?user_id=eq.${e}&select=geschlecht,frisur,bart,haarfarbe,hautfarbe,waffe`);
  if (!Array.isArray(personen) || personen.length > 1 || (personen.length && !objekt(personen[0])))
    throw new Error("Admin-Stand: Aussehen konnte nicht geladen werden");
  const frisch = frischerStand(personen[0]);
  merken(e);
  return frisch;
}

/** Parallele Zugriffe teilen eine Abfrage. Nach einem Fehler bleibt der Cache leer und die nächste Anmeldung versucht es erneut. */
export function standLaden(id: string): Promise<AdminStand> {
  const e = echt(id), da = staende.get(e);
  if (da) return Promise.resolve(da);
  const laufend = laedt.get(e);
  if (laufend) return laufend;
  const p = standAbrufen(e).then(st => {
    staende.set(e, st);
    return st;
  }).finally(() => laedt.delete(e));
  laedt.set(e, p);
  return p;
}
/** Stand ersetzen (Voreinstellung, Zurücksetzen) – Aufrufer laden danach Inventar/Quests neu */
export function standSetzen(id: string, st: AdminStand): void { staende.set(echt(id), st); merken(echt(id)); }
/** geladener Stand (oder undefined) */
export const standVon = (id: string): AdminStand | undefined => staende.get(echt(id));
/** verzögert sichern (2 s); beim Beenden sofort (sichernAlle) */
function merken(e: string): void { const t = offen.get(e); if (t) clearTimeout(t); offen.set(e, setTimeout(() => { offen.delete(e); void sichern(e); }, 2000)); }
async function sichern(e: string): Promise<void> { const st = staende.get(e), sb = sbEcht; if (!st || !sb) return;
  await sb("/rest/v1/rpg_admin_stand?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ user_id: e, stand: st }) }).catch((x) => console.error("Admin-Stand sichern:", (x as Error).message)); }
export async function sichernAlle(): Promise<void> { for (const [e, t] of offen) { clearTimeout(t); offen.delete(e); await sichern(e); } }

/* ---------- Weiche ---------- */
const ID = /user_id=eq\.(admin:[0-9a-fA-F-]{36})/;
/** Admin-Zeilen aus einer gebündelten Buchung ({ p: [...] }) entfernen */
function ohneAdmin(body: string): string | null { try { const o = JSON.parse(body) as { p?: unknown }; if (!Array.isArray(o.p)) return null; const rest = o.p.filter((z) => !JSON.stringify(z).includes(ADMIN_VOR)); return rest.length ? JSON.stringify({ ...o, p: rest }) : ""; } catch { return null; } }
export let blockiert = 0;
/** Die Weiche um den echten Datenbankzugriff legen */
export function weiche(sb: Sb): Sb {
  sbEcht = sb;
  return async (pfad: string, init: RequestInit = {}) => {
    const body = typeof init.body === "string" ? init.body : "";
    if (!pfad.includes(ADMIN_VOR) && !body.includes(ADMIN_VOR)) return sb(pfad, init); /* gewöhnlicher Zugriff: unverändert */
    const m = /^\/rest\/v1\/(rpc\/)?([a-z0-9_]+)/.exec(pfad), name = m ? m[2] : "", rpc = Boolean(m && m[1]);
    let a: Record<string, unknown> = {}; if (rpc && body) { try { a = JSON.parse(body) as Record<string, unknown>; } catch { a = {}; } }
    const idQ = (ID.exec(pfad) || [])[1], idP = istVirtuell(a.p_user) ? (a.p_user as string) : undefined, id = idQ || idP;
    /* harmlos: nur lesen, mit der echten Kennung */
    if (!rpc && id && (name === "rpg_profiles" || name === "rpg_admins") && (!init.method || init.method === "GET")) return sb(pfad.replace(id, echt(id)), init);
    if (rpc && name === "rpg_freunde_von" && id) return sb(pfad, { ...init, body: JSON.stringify({ ...a, p_user: echt(id) }) });
    /* Wertung: Admin-Zeilen fallen weg */
    if (rpc && (name === "rpg_sammlung_buchen" || name === "rpg_stat_buchen" || name === "rpg_stat_bildzeit_buchen")) { const b = ohneAdmin(body); if (b === null) return blocken(name); return b ? sb(pfad, { ...init, body: b }) : null; }
    if (rpc && name === "rpg_held_boss_sieg" && id) { const st = await standLaden(id), k = "boss_" + String(a.p_boss || ""), alt = (st.held[k] as { siege: number; bestzeit: number | null } | undefined) || { siege: 0, bestzeit: null }, s = Number(a.p_sekunden) || 0;
      const neu = { siege: alt.siege + 1, bestzeit: s > 0 && (alt.bestzeit === null || s < alt.bestzeit) ? s : alt.bestzeit }; st.held[k] = neu; merken(echt(id)); return neu; } /* Bestzeiten nur im Admin-Stand – keine Bestenliste */
    if (!id) return blocken(name);
    const st = await standLaden(id), H = st.held, e = echt(id), fertig = <T>(v: T): T => { merken(e); return v; };
    if (!rpc) { if (init.method && init.method !== "GET") return blocken(name);
      if (name === "rpg_held") return [H];
      if (name === "rpg_echtzeit_werte") return [{ ep: st.ep, seelen: st.seelen }];
      if (name === "rpg_echtzeit_siege") return st.siege.slice();
      if (name === "rpg_echtzeit_aktiver_held") return st.aktiv ? [{ held: st.aktiv }] : [];
      if (name === "rpg_echtzeit_position") return st.position ? [st.position] : [];
      if (name === "rpg_sammlung") return [];
      return blocken(name, []); }
    switch (name) {
      case "rpg_held_lp_setzen": H.lp_stand = a.p_lp === null || a.p_lp === undefined ? null : { lp: Number(a.p_lp), z: jetztS() }; return fertig(true);
      case "rpg_held_inventar_setzen": if (!a.p_inventar || typeof a.p_inventar !== "object") return false; H.inventar = a.p_inventar as Record<string, unknown>; return fertig(true);
      case "rpg_held_skill_gutschrift": for (const k of SKILLS) H["skill_" + k] = kappe(k, Number(H["skill_" + k] || 0) + Math.min(5000, Math.max(0, Number(a["p_" + k]) || 0)));
        merken(e); return Object.fromEntries(SKILLS.map((k) => [k, H["skill_" + k]]));
      case "rpg_held_quest_setzen": { const q = String(a.p_quest || ""); if (H.quests[q] && H.quests[q].s === "fertig") return false; H.quests[q] = { s: String(a.p_stand || ""), z: jetztS() }; return fertig(true); }
      case "rpg_held_questpunkte_setzen": H.questpunkte = Math.max(0, Number(a.p_punkte) || 0); return fertig(true);
      case "rpg_held_quest_abschluss": case "rpg_held_quest_abschluss_v2": { const q = String(a.p_quest || ""); if (H.quests[q] && H.quests[q].s === "fertig") return false;
        H.quests[q] = { s: "fertig", z: jetztS() }; const x = (a.p_xp as Record<string, number>) || Object.fromEntries(SKILLS.map((k) => [k, Number(a["p_" + k]) || 0]));
        for (const k of SKILLS) H["skill_" + k] = kappe(k, Number(H["skill_" + k] || 0) + Math.max(0, Number(x[k]) || 0));
        const b = (a.p_berufe as Record<string, number>) || {}; if (Object.keys(b).length && H.inventar) { const B = { ...((H.inventar.berufe as Record<string, number>) || {}) }; for (const [k, v] of Object.entries(b)) B[k] = Math.min(200000000, (B[k] || 0) + Math.max(0, Math.floor(Number(v) || 0))); H.inventar = { ...H.inventar, berufe: B }; }
        H.questpunkte = (H.questpunkte || 0) + Math.min(10, Math.max(0, Number(a.p_punkte) || 0)); return fertig(true); }
      case "rpg_echtzeit_position_setzen": st.position = { region: String(a.p_region || ""), x: a.p_x === null ? null : Number(a.p_x), y: a.p_y === null ? null : Number(a.p_y), updated_at: new Date().toISOString() }; return fertig(null);
      case "rpg_echtzeit_held_setzen": st.aktiv = String(a.p_held || ""); return fertig(null);
      case "rpg_held_aussehen_setzen": { const p = (a.p_aussehen as Record<string, unknown>) || {}; for (const [k, sp] of [["g", "geschlecht"], ["frisur", "frisur"], ["bart", "bart"], ["haar", "haarfarbe"], ["haut", "hautfarbe"], ["oberteil", "oberteil"]]) { const w = p[k] ?? p[sp]; if (typeof w === "string") H[sp] = w; } if (p.oberteil === undefined && p.g !== undefined) H.oberteil = "leinen"; return fertig(true); } /* Salon schickt g/haar/haut (wie rpg_held_aussehen_setzen) */
      case "rpg_echtzeit_gutschrift": { const ep = (a.p_ep as Record<string, number>) || {}; for (const [k, v] of Object.entries(ep)) st.ep[k] = (st.ep[k] || 0) + Math.max(0, Math.floor(Number(v) || 0)); st.seelen += Math.max(0, Number(a.p_seelen) || 0); return fertig({ ep: st.ep, seelen: st.seelen }); }
      case "rpg_echtzeit_sieg": { const o = String(a.p_ort || ""), k = String(a.p_kampf || ""); if (!st.siege.some((s) => s.ort === o && s.kampf === k)) st.siege.push({ ort: o, kampf: k }); return fertig({ ok: true }); }
    }
    return blocken(name);
  };
}
function blocken<T = null>(name: string, leer: T = null as T): T { blockiert++; console.warn("Admin-Weiche: blockiert", name || "?", "– die Admin-Welt erreicht das echte Konto nicht"); return leer; }
