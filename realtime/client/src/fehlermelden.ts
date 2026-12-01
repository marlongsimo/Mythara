/*
 * Riftmere – „Fehler melden“ für Spieler (Wunsch des Nutzers, 30.11.): kleines Fenster im Stil des Meldefensters, Senden über rpg_feedback_send (p_art „bug“,
 * Migration 032: 5–2000 Zeichen, höchstens 5 je Stunde und 20 je Tag). Mit geht ein Kontext für die Wache: Ort und Stelle, Gerät, Bildschirm, Spielstand (Build),
 * Grafikstufe und die letzten Fehler aus der Konsole – keine Chat-Inhalte. Nur mit Konto (der Knopf im Menü ist für Gäste ausgegraut).
 */
import { kontoRpc } from "./konto";
import { tafelZeigen, chatSystem } from "./welt";
import { grafikStufe } from "./welt3d/motor";

/* Die letzten Fehler aus der Konsole (kurz, damit der Kontext unter 4 KB bleibt – sonst verwirft ihn die Datenbank) */
const FEHLER: string[] = [];
const merken = (t: string) => { FEHLER.push(t.replace(/\s+/g, " ").slice(0, 160)); if (FEHLER.length > 5) FEHLER.shift(); };
{ const alt = console.error.bind(console); console.error = (...a: unknown[]) => { try { merken(a.map((x) => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x))).join(" ")); } catch { /* egal */ } alt(...a); }; }
addEventListener("error", (e) => merken(`${e.message} (${String(e.filename || "").split("/").pop()}:${e.lineno})`));
addEventListener("unhandledrejection", (e) => merken(`Promise: ${(e.reason && (e.reason as Error).message) || String(e.reason)}`));

/** Gerät/Plattform: Desktop-App, iOS, Android oder Browser */
function plattform(): string { const u = navigator.userAgent;
  if ((window as unknown as { riftmereDesktop?: unknown }).riftmereDesktop) return "Desktop-App";
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "iOS"; if (/Android/.test(u)) return "Android"; return "Browser"; }
function browser(): string { const u = navigator.userAgent, m = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(u); const n = m ? ({ Edg: "Edge", OPR: "Opera", Version: "Safari" } as Record<string, string>)[m[1]] || m[1] : "?";
  return `${n} ${m ? m[2] : ""} · ${/Windows/.test(u) ? "Windows" : /Mac OS X|Macintosh/.test(u) ? "macOS" : /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iOS" : /Linux/.test(u) ? "Linux" : "?"}`.trim(); }
/** Spielstand: das Build-Zeichen am Skript (spiel.js?v=…) */
function build(): string { const s = document.querySelector<HTMLScriptElement>('script[src*="spiel.js"]'); try { return s ? new URL(s.src).searchParams.get("v") || "" : ""; } catch { return ""; } }
/** Der Kontext für die Wache (ohne Chat) */
export function fehlerKontext(): Record<string, unknown> {
  const W = (window as unknown as { EZW?: { welt3d?: { ort?: { x: number; y: number }; regionBei?: (x: number, y: number) => { region: { id: string } } | null }; ich?: () => { ort?: string } | null } }).EZW;
  const o = W && W.welt3d && W.welt3d.ort, r = o && W!.welt3d!.regionBei ? W!.welt3d!.regionBei(o.x, o.y) : null, ich = W && W.ich ? W.ich() : null;
  return { fehlermeldung: true, ort: (r && r.region.id) || (ich && ich.ort) || "", stelle: o ? [Math.round(o.x * 10) / 10, Math.round(o.y * 10) / 10] : null,
    plattform: plattform(), browser: browser(), bildschirm: `${innerWidth}×${innerHeight} @${Math.round((devicePixelRatio || 1) * 100) / 100}`,
    build: build(), grafik: (() => { try { return grafikStufe(); } catch { return ""; } })(), adresse: location.pathname, fehler: [...FEHLER] }; }

/** Das Fenster „Fehler melden“ */
export function fehlerMeldenFenster(zu: () => void = () => { /* zu */ }): void {
  const f = tafelZeigen("melden fehlermelden", `<h2>Fehler melden</h2><div class="zier"></div><p class="klein">Beschreib kurz, was passiert ist. Ort, Gerät und Spielversion schicken wir automatisch mit.</p>
    <form class="meldung"><label>Was ist passiert?<textarea name="text" maxlength="2000" rows="5" placeholder="Zum Beispiel: Beim Öffnen der Bank in Weidenhain bleibt das Fenster leer …"></textarea></label>
    <p class="klein zaehler">0 / 2000</p>
    <div class="reihe"><button type="submit" class="haupt">Senden</button><button type="button" data-t="zu">Abbrechen</button></div><p class="klein status" aria-live="polite"></p></form>`, zu);
  const form = f.querySelector("form.meldung") as HTMLFormElement, st = f.querySelector(".status") as HTMLElement, feld = form.querySelector("textarea") as HTMLTextAreaElement, z = f.querySelector(".zaehler") as HTMLElement;
  feld.addEventListener("input", () => { z.textContent = `${feld.value.length} / 2000`; }); feld.addEventListener("keydown", (e) => e.stopPropagation()); setTimeout(() => feld.focus(), 50);
  form.onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); const text = feld.value.trim();
    if (text.length < 5) { st.textContent = "Bitte schreib ein paar Worte dazu (mindestens 5 Zeichen)."; return; }
    const knopf = form.querySelector('button[type="submit"]') as HTMLButtonElement; knopf.disabled = true; st.textContent = "Wird gesendet …";
    kontoRpc("rpg_feedback_send", { p_art: "bug", p_text: text.slice(0, 2000), p_kontext: fehlerKontext() })
      .then(() => { chatSystem("Danke – deine Fehlermeldung ist eingegangen."); (f.querySelector('[data-t="zu"]') as HTMLElement).click(); })
      .catch((x: Error) => { knopf.disabled = false; st.textContent = (x && x.message) || "Senden hat nicht geklappt. Versuch es gleich noch einmal."; }); };
}
