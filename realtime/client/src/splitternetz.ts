/*
 * Riftmere – Splitternetz in der Oberfläche (Etappe 1, hinter splitternetzAn(); Server: Systeme, shared/splitternetz.ts; Steine: Welt).
 *  – Stein antippen: noch nicht gebunden → „Binden (250 Splitter)“ ({t:"splitterstein", id}); gebunden/frei → „Reisen“ (Wegstein-Menü mit den freien Steinen).
 *  – Sandwaage (spaeter): „Handelskontor im Bau“. Gesperrte Quest-Steine: ihr Hinweis.
 *  – Welt- und Minikarte: je gesetzter Stein ein Symbol, gebundene/freie leuchten (splitterstein_gebunden).
 *  – Antwort des Servers: Chatzeile; beim Binden kurz ein Leuchten über dem Bild.
 */
import { SPLITTERSTEINE, splitterstein, splitternetzAn, steinGesetzt, STEIN_PREIS, type Splitterstein } from "../../shared/splitternetz";
import { steinFreiStand, steineFrei } from "../../shared/splitternetzfrei";
import { inventar } from "./inventar";
import { questStandB, chatSystem, steinBinden } from "./welt";
import { aktionsMenue } from "./aktionsmenue";

const merker = (m: string): boolean => (inventar().merker || []).includes(m);
const stand = (id: string): string => questStandB(id);
/** Ist dieser Stein für den Spieler frei (gebunden, über Quest oder Übergang)? */
export const steinIstFrei = (st: Splitterstein): boolean => steinFreiStand(st, stand, merker);
/** Freie, gesetzte Steine fürs Wegstein-Menü */
export const freieSteine = (): Splitterstein[] => steineFrei(stand, merker).filter(steinGesetzt);
/** Kartensymbole: alle gesetzten Steine, frei = leuchtend */
export function steinSymbole(): { s: string; x: number; y: number; region: string; n: string }[] {
  if (!splitternetzAn()) return [];
  return SPLITTERSTEINE.filter(steinGesetzt).map((st) => { const f = steinIstFrei(st); return { s: f ? "splitterstein_gebunden" : "splitterstein", x: st.x!, y: st.y! - 2, region: st.region, n: `Splitterstein ${st.name}${f ? " (gebunden)" : ""}` }; }); }
export const STEIN_SYMBOL_NAMEN: Record<string, string> = { splitterstein: "Splitterstein", splitterstein_gebunden: "Splitterstein (gebunden)" };

/** Modell je Spieler (motor.ausbauDa): Marke „ab|bis“ mit splitterstein_<id> – ab: nur gebunden sichtbar, bis: nur ungebunden. Sonst undefined (andere Marken) */
export function steinMarkeDa(m: string | undefined): boolean | undefined {
  if (!m || !m.includes("splitterstein_")) return undefined; const [ab, bis] = m.split("|"), frei = (x: string) => { const st = splitterstein(x.slice("splitterstein_".length)); return Boolean(st && splitternetzAn() && steinIstFrei(st)); };
  if (ab && ab.startsWith("splitterstein_") && !frei(ab)) return false; if (bis && bis.startsWith("splitterstein_") && frei(bis)) return false; return true; }
/** Ändert sich, sobald ein Stein gebunden wird (dann zeichnet die Welt neu) */
export const steinSchluessel = (): string => (splitternetzAn() ? SPLITTERSTEINE.map((st) => (steinIstFrei(st) ? 1 : 0)).join("") : "");

/** Stein in der Welt angetippt: Binden oder Reisen */
export function steinAntippen(id: string, reisen: () => void): void {
  const st = splitterstein(id); if (!st) return;
  if (st.spaeter) { chatSystem("Handelskontor im Bau – " + st.spaeter); return; }
  if (steinIstFrei(st)) { reisen(); return; }
  if (st.quest) { chatSystem(st.sperre); return; } /* Quest-Steine kann man nicht kaufen */
  const r = innerWidth / 2, h = innerHeight / 2;
  aktionsMenue(r, h, [{ kopf: `Splitterstein · ${st.name}`, farbe: "#7fd0ff", aktionen: [
    { text: `Binden (${STEIN_PREIS} Splitter)`, sym: "🔷", tat: () => steinBinden(id) }, { text: "Nicht jetzt", sym: "✖", tat: () => { /* nichts */ } }] }]); }

/** Leuchten beim Binden (kurz, über dem ganzen Bild) */
function leuchten(): void { const d = document.createElement("div"); d.className = "ez-steinlicht"; document.body.appendChild(d); setTimeout(() => d.remove(), 1600);
  if (!document.getElementById("ez-steinlicht-stil")) { const s = document.createElement("style"); s.id = "ez-steinlicht-stil";
    s.textContent = ".ez-steinlicht{position:fixed;inset:0;z-index:40;pointer-events:none;background:radial-gradient(circle at 50% 55%,rgba(120,210,255,.55),rgba(60,140,255,.18) 35%,transparent 65%);animation:steinlicht 1.6s ease-out forwards}@keyframes steinlicht{0%{opacity:0}20%{opacity:1}100%{opacity:0}}"; document.head.appendChild(s); } }
addEventListener("ez-splitterstein", (e) => { const m = (e as CustomEvent).detail as { ok: boolean; text?: string };
  if (m.text) chatSystem(m.text); if (m.ok) { leuchten(); dispatchEvent(new Event("ez-inventar")); } });
