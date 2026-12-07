/*
 * Riftmere – Hintergrundmusik im Spiel (26.11.2026): „Sanctuary of the Ancient“ in Dauerschleife, leise.
 * Startet mit der ersten Berührung oder Taste (Browser und iOS spielen erst nach einer Bedienung Ton ab), pausiert, wenn das Spiel
 * im Hintergrund ist (App verlassen, anderer Tab). Abschalten: Einstellungen im Spiel → „Musik“ (merkt sich das Gerät).
 */
import { datenUrl } from "./daten";
const AUS = "ez_musik_aus", DATEI = "musik/heiligtum.mp3", LAUT = 0.35;
let el: HTMLAudioElement | null = null, gestartet = false, laeuft = false;
export function musikAus(): boolean { try { return localStorage.getItem(AUS) === "1"; } catch { return false; } }
function spielen(): void { if (!gestartet || musikAus() || document.hidden) return;
  if (!el) { el = new Audio(); el.preload = "none"; el.loop = true; el.volume = LAUT; el.src = datenUrl(DATEI); el.addEventListener("error", () => { if (el && el.src !== new URL(DATEI, location.href).href) { el.src = DATEI; if (laeuft) void el.play().catch(() => undefined); } }, { once: true }); } /* von R2, sonst einmal von der Seite (Leitstelle 05.12.) */ /* Ladezeit 01.12.: nicht vorab die ganze Datei (2,9 MB) – gestreamt, erst wenn gespielt wird */
  if (laeuft && !el.paused) return; void el.play().then(() => { laeuft = true; }).catch(() => { laeuft = false; /* noch keine Bedienung: beim nächsten Antippen */ }); }
function anhalten(): void { if (el) el.pause(); laeuft = false; }
/** Musik ein- oder ausschalten (Einstellungen) */
export function musikAusSetzen(aus: boolean): void { try { localStorage.setItem(AUS, aus ? "1" : "0"); } catch { /* privat */ } if (aus) anhalten(); else spielen(); }
/** Einmal, wenn die eigene Figur steht (Ladezeit 01.12.: nicht schon beim Betreten – die Musik soll dem Laden der Welt keine Bandbreite nehmen) */
export function musikStarten(): void { if (gestartet) return; gestartet = true; spielen();
  const bedienung = () => { if (!laeuft) spielen(); }; for (const t of ["pointerdown", "keydown", "touchend"]) addEventListener(t, bedienung, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) anhalten(); else spielen(); });
  addEventListener("pagehide", anhalten); }
