/*
 * Riftmere – Maßstab der Oberfläche (Wunsch des Nutzers 01.12.): die Oberfläche rechnet in Bildpunkten des Geräts statt in großen „Handy-Punkten“.
 * uz = 2,1 / Pixeldichte, begrenzt auf 0,62 … 0,86: Handy (Dichte 3) ≈ 0,7 – also etwa so groß –, Tablet und Retina (2) und PC (1) ≈ 0,86.
 * CSS: zoom: var(--uz) an den Teilen des HUD (index.html). Wer ein verkleinertes Element per Code setzt (left/top/width/height), teilt durch uz(),
 * denn diese Werte gelten im verkleinerten Maß; getBoundingClientRect liefert schon sichtbare Bildpunkte.
 */
let wert = 1;
export const uz = (): number => wert;
/** Mit dem Schalter „Leder-Look (Test)“ (body.leder) passt sich die Oberfläche der Bildschirmhöhe an: 0,86 × Höhe/720, begrenzt auf 0,82 … 1,5 – bei 720 px (PC) und 390 px (Handy quer) wie bisher (0,86 bzw. ≈0,7), auf größeren Bildschirmen größer. */
export function massNeu(): void { const d = window.devicePixelRatio || 1, auto = document.body && document.body.classList.contains("leder");
  wert = auto ? Math.round(0.86 * Math.min(1.5, Math.max(0.82, innerHeight / 720)) * 100) / 100 : Math.round(Math.min(0.86, Math.max(0.62, 2.1 / d)) * 100) / 100;
  document.documentElement.style.setProperty("--uz", String(wert)); window.dispatchEvent(new Event("ez-massneu")); }
massNeu(); addEventListener("resize", massNeu);
