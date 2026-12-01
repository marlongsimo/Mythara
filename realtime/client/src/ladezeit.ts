/*
 * Riftmere – Ladezeit beim Einstieg (Auftrag 01.12.): was nicht für das erste Bild gebraucht wird, wartet bis „Welt bereit“
 * (der Startbildschirm geht weg, die eigene Figur steht). Danach lädt es im Hintergrund nach.
 * Wer etwas aufschieben will: nachWeltBereit(f). Die Spielwelt meldet weltBereitMelden(), sobald sie steht.
 * Kommt die Meldung nicht (2D-Welt, Fehler), laufen die Aufträge spätestens nach SPAETESTENS_MS.
 */
const SPAETESTENS_MS = 20000;
let bereit = false; const warten: (() => void)[] = [];
/** f jetzt (Welt steht schon) oder sobald die Welt bereit ist */
export function nachWeltBereit(f: () => void): void { if (bereit) f(); else warten.push(f); }
/** Die Welt steht: alles Aufgeschobene der Reihe nach anstoßen */
export function weltBereitMelden(): void { if (bereit) return; bereit = true; for (const f of warten.splice(0)) { try { f(); } catch (e) { console.warn("nach Welt bereit:", e); } }
  if (typeof window !== "undefined") { (window as unknown as { EZ_WELT_BEREIT?: boolean }).EZ_WELT_BEREIT = true; window.dispatchEvent(new CustomEvent("ez-welt-bereit")); } }
export const weltIstBereit = (): boolean => bereit;
if (typeof window !== "undefined") setTimeout(weltBereitMelden, SPAETESTENS_MS);
