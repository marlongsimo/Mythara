/*
 * Riftmere – Spielstand der Admin-Welt wählen und setzen (Migration 061, Wunsch des Nutzers 07.12.). Bedienung baut Oberfläche gegen window.RIFT_ADMIN.
 *  – RIFT_ADMIN.spielstand()            → fragt den Überblick ab (Antwort: Ereignis „ez-admin-stand“, detail.stand)
 *  – RIFT_ADMIN.voreinstellung(name)    → "frisch" | "mittel" | "max"
 *  – RIFT_ADMIN.setzen(wert)            → { tat: "skill", skill, level } | { tat: "splitter", anzahl } | { tat: "gegenstand", id, anzahl } |
 *                                         { tat: "quest", id, stand } ("" = zurücksetzen, "fertig") | { tat: "alleQuests", stand: "fertig" | "" } | { tat: "merker", id, an }
 *  – RIFT_ADMIN.bossFassung(name)      → "stark" | "quest": Fassung der Bosse in den Boss-Kammern (ohne Neuladen)
 * Antwort immer als „ez-admin-stand“ mit { ok, text, stand }. Nach jeder Änderung lädt die Seite neu (Inventar, Quests und Kampfwerte frisch vom Server).
 * Der Server prüft Admin und Admin-Welt; außerhalb antwortet er mit ok: false.
 */
import { ADMIN_SPEICHER_VOR, adminSpeicherAn } from "./adminspeicher";

const befehl = (m: Record<string, unknown>) => { window.dispatchEvent(new CustomEvent("ez-admin-stand-befehl", { detail: { t: "admin_stand", ...m } })); };
/** nach einer Voreinstellung: den eigenen Namensraum im Speicher leeren (bis auf die Stelle), damit nichts vom alten Stand übrig bleibt */
function namensraumLeeren(): void { try { const weg: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || ""; if (k.startsWith(ADMIN_SPEICHER_VOR) && !k.endsWith("ez_welt_pos")) weg.push(k); }
  for (const k of weg) Storage.prototype.removeItem.call(localStorage, k.slice(ADMIN_SPEICHER_VOR.length)); /* über die Abbildung: k ohne Vorsatz */ } catch { /* privat */ } }

if (typeof window !== "undefined") {
  const api = { spielstand: () => befehl({ tat: "lesen" }), voreinstellung: (name: string) => befehl({ tat: "voreinstellung", name: String(name) }),
    /** Boss-Kammern der Admin-Welt: "stark" (Standard, wie nach der Quest) oder "quest" (schwächere Quest-Fassung, allein) */ bossFassung: (name: string) => befehl({ tat: "bossfassung", name: String(name) }),
    setzen: (w: Record<string, unknown>) => { if (w && typeof w === "object" && typeof w.tat === "string" && w.tat !== "lesen" && w.tat !== "voreinstellung" && w.tat !== "bossfassung") befehl(w); } };
  (window as unknown as { RIFT_ADMIN: typeof api }).RIFT_ADMIN = api;
  window.addEventListener("ez-admin-stand", (e) => { const d = (e as CustomEvent<{ ok?: boolean; neuLaden?: boolean; text?: string }>).detail || {};
    if (d.neuLaden && adminSpeicherAn()) { if (d.ok && /^Spielstand:/.test(d.text || "")) namensraumLeeren(); setTimeout(() => location.reload(), 700); } });
}
