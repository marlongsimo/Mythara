/*
 * Riftmere – Maßstab der Oberfläche (Wunsch des Nutzers 01.12., Vorbild OSRS): die Oberfläche rechnet in Bildpunkten des Geräts statt in großen „Handy-Punkten“.
 * uz = 2,1 / Pixeldichte, begrenzt auf 0,62 … 0,86: Handy (Dichte 3) ≈ 0,7 – also etwa so groß wie bei OSRS –, Tablet und Retina (2) und PC (1) ≈ 0,86.
 * CSS: zoom: var(--uz) an den Teilen des HUD (index.html). Wer ein verkleinertes Element per Code setzt (left/top/width/height), teilt durch uz(),
 * denn diese Werte gelten im verkleinerten Maß; getBoundingClientRect liefert schon sichtbare Bildpunkte.
 */
let wert = 1;
export const uz = (): number => wert;
function setzen(): void { const d = window.devicePixelRatio || 1; wert = Math.round(Math.min(0.86, Math.max(0.62, 2.1 / d)) * 100) / 100;
  document.documentElement.style.setProperty("--uz", String(wert)); }
setzen(); addEventListener("resize", setzen);
