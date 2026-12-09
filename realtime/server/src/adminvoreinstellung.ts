/*
 * Riftmere – Spielstand der Admin-Welt wählen und setzen (Wunsch des Nutzers 07.12.; Bedienung: Oberfläche im Admin-/Filmmenü).
 * Voreinstellungen: „frisch“ (Stufe 1, Startausrüstung), „mittel“ (alle Skills und Berufe 40, Ausrüstung bis Selten in der Bank, 5.000 Splitter),
 * „max“ (alles auf SKILL_MAX, alle Ausrüstung aller Stufen in der Bank, 1.000.000 Splitter). Quests bleiben offen (zum Testen) – sie setzt man einzeln.
 * Einzelwerte: Skill/Beruf-Level, Splitter, Gegenstand in die Bank, Quest-Stand, alle Quests, Merker.
 * Alles wirkt nur auf das Dokument (adminstand.ts); der Aufrufer (welt.ts) nimmt Inventar und Quests danach aus dem Speicher, und der Browser lädt neu.
 */
import { frischerStand, type AdminStand } from "./adminstand";
import { invPruefen, type Inv, type BankFach } from "./inventar";
import { GEGENSTAENDE, type Fach } from "../../shared/gegenstaende";
import { BANK_PLAETZE, BANK_MAX } from "../../shared/bank";
import { BERUFE } from "../../shared/berufe";
import { xpFuer, levelAus, SKILL_MAX, LP_START_LEVEL } from "../../shared/kampfwerte";
import { QUESTS } from "../../shared/quests";
import type { Startwaffe } from "../../shared/aussehen";

export const VOREINSTELLUNGEN = ["frisch", "mittel", "max"] as const;
export type Voreinstellung = (typeof VOREINSTELLUNGEN)[number];
export const KAMPF_SKILLS = ["geschick", "staerke", "fernkampf", "magie", "lp", "defense"] as const;
const BIS_SELTEN = new Set(["anfaenger", "gewoehnlich", "set", "selten"]);

/** gespeicherte XP für ein Level (LP zählt ab Level 10: gespeichert wird nur, was darüber liegt – wie xpEffektiv) */
export const kampfXp = (skill: string, L: number): number => { const l = Math.max(1, Math.min(SKILL_MAX, Math.floor(L))); return skill === "lp" ? Math.max(0, xpFuer(l) - xpFuer(LP_START_LEVEL)) : xpFuer(l); };
const istBeruf = (id: string): boolean => BERUFE.some((b) => b.id === id);
const inv = (st: AdminStand): Inv => invPruefen(st.held.inventar, String(st.held.waffe || "schwert") as Startwaffe);
const zurueck = (st: AdminStand, i: Inv): void => { st.held.inventar = i as unknown as Record<string, unknown>; };

/** Eine Voreinstellung anlegen (Aussehen und Startwaffe bleiben) */
export function voreinstellung(name: Voreinstellung, alt: AdminStand): AdminStand {
  const st = frischerStand(alt.held); st.voreinstellung = name; if (name === "frisch") return st;
  const L = name === "max" ? SKILL_MAX : 40; for (const k of KAMPF_SKILLS) st.held["skill_" + k] = kampfXp(k, L);
  const i = inv(st); i.berufe = Object.fromEntries(BERUFE.map((b) => [b.id, xpFuer(L)]));
  const ausruestung = Object.values(GEGENSTAENDE).filter((g) => g.platz && (name === "max" || BIS_SELTEN.has(g.seltenheit))).map((g) => g.id);
  i.bank = ausruestung.slice(0, BANK_PLAETZE).map((g) => [g, 1] as BankFach);
  splitterSetzen(i, name === "max" ? 1_000_000 : 5000); zurueck(st, i); return st; }

/** Splitter im Rucksack auf genau n (ein Stapel; ohne freies Fach nicht möglich) */
function splitterSetzen(i: Inv, n: number): string | null { const S = GEGENSTAENDE.splitter, max = (S && S.stapel) || 1_000_000;
  i.rucksack = i.rucksack.map((f) => (f && (typeof f === "string" ? f : f.g) === "splitter" ? null : f)); if (n <= 0) return null;
  const p = i.rucksack.indexOf(null); if (p < 0) return "Kein freies Fach im Rucksack."; i.rucksack[p] = { g: "splitter", n: Math.min(max, Math.floor(n)) } as Fach; return null; }

export type Setzen = { tat: "skill"; skill: string; level: number } | { tat: "splitter"; anzahl: number } | { tat: "gegenstand"; id: string; anzahl?: number }
  | { tat: "quest"; id: string; stand: string } | { tat: "alleQuests"; stand: "fertig" | "" } | { tat: "merker"; id: string; an: boolean };
/** Einen Wert setzen; zurück: Fehlertext oder null */
export function setzen(st: AdminStand, w: Setzen): string | null {
  if (w.tat === "skill") { const L = Math.floor(Number(w.level)); if (!(L >= 1 && L <= SKILL_MAX)) return `Level 1 bis ${SKILL_MAX}.`;
    if ((KAMPF_SKILLS as readonly string[]).includes(w.skill)) { st.held["skill_" + w.skill] = kampfXp(w.skill, L); return null; }
    if (istBeruf(w.skill)) { const i = inv(st); i.berufe = { ...(i.berufe || {}), [w.skill]: xpFuer(L) }; zurueck(st, i); return null; } return "Diesen Skill gibt es nicht."; }
  if (w.tat === "splitter") { const i = inv(st), f = splitterSetzen(i, Math.max(0, Number(w.anzahl) || 0)); if (!f) zurueck(st, i); return f; }
  if (w.tat === "gegenstand") { const G = GEGENSTAENDE[w.id]; if (!G) return "Diesen Gegenstand gibt es nicht."; const n = Math.max(1, Math.min(BANK_MAX, Math.floor(Number(w.anzahl) || 1))), i = inv(st), b = i.bank || [];
    const k = b.findIndex((x) => x[0] === w.id && x.length === 2); if (k >= 0) b[k] = [w.id, Math.min(BANK_MAX, b[k][1] + n)]; else { if (b.length >= BANK_PLAETZE) return "Die Bank ist voll."; b.push([w.id, n]); }
    i.bank = b; zurueck(st, i); return null; }
  if (w.tat === "quest") { if (!QUESTS.some((q) => q.id === w.id)) return "Diese Quest gibt es nicht."; if (!w.stand) delete st.held.quests[w.id]; else st.held.quests[w.id] = { s: String(w.stand).slice(0, 24), z: Math.floor(Date.now() / 1000) };
    st.held.questpunkte = Object.values(st.held.quests).filter((q) => q.s === "fertig").length; return null; }
  if (w.tat === "alleQuests") { st.held.quests = w.stand === "fertig" ? Object.fromEntries(QUESTS.map((q) => [q.id, { s: "fertig", z: Math.floor(Date.now() / 1000) }])) : {}; st.held.questpunkte = w.stand === "fertig" ? QUESTS.length : 0; return null; }
  if (w.tat === "merker") { if (!/^[a-z0-9_]{1,60}$/.test(String(w.id))) return "Unzulässiger Merker."; const i = inv(st), m = new Set(i.merker || []); if (w.an) m.add(w.id); else m.delete(w.id); i.merker = [...m]; zurueck(st, i); return null; }
  return "Unbekannte Einstellung."; }

/** Überblick für die Oberfläche */
export function ueberblick(st: AdminStand): { voreinstellung: string; skills: Record<string, number>; berufe: Record<string, number>; splitter: number; bank: number; quests: { fertig: number; gesamt: number }; merker: string[] } {
  const i = inv(st), lv = (k: string) => levelAus(Number(st.held["skill_" + k] || 0), k as never);
  const splitter = i.rucksack.reduce((n, f) => n + (f && typeof f !== "string" && f.g === "splitter" ? f.n : 0), 0);
  return { voreinstellung: st.voreinstellung || "", skills: Object.fromEntries(KAMPF_SKILLS.map((k) => [k, lv(k)])), berufe: Object.fromEntries(BERUFE.map((b) => [b.id, levelAus((i.berufe || {})[b.id] || 0)])),
    splitter, bank: (i.bank || []).length, quests: { fertig: Object.values(st.held.quests).filter((q) => q.s === "fertig").length, gesamt: QUESTS.length }, merker: [...(i.merker || [])] }; }
