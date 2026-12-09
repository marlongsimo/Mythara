/**
 * Einsteiger-Tipps (O3, 09.12.): einmalige Einblendungen beim ersten Öffnen von Rucksack, Aktionsmenü, Bank, Laden, Wegstein und Angriffsstil –
 * je in einer Fassung für Handy und einer für den Rechner. Gemerkt je Gerät (localStorage „ez_tipp_<id>“); Tippen/Klicken blendet sie aus,
 * sonst verschwinden sie nach 12 Sekunden. Wartende Tipps werden nacheinander gezeigt.
 */
const HANDY = window.matchMedia("(pointer: coarse)").matches || new URLSearchParams(location.search).get("handy") === "1";
export const TIPPS: Record<string, { titel: string; pc: string; handy: string }> = {
  rucksack: { titel: "Rucksack", pc: "Klick einen Gegenstand an: Benutzen oder Anlegen. Rechtsklick zeigt alle Möglichkeiten.", handy: "Tippe einen Gegenstand an: Benutzen oder Anlegen. Langes Drücken zeigt alle Möglichkeiten." },
  aktionsmenue: { titel: "Aktionsmenü", pc: "Das Aktionsmenü (Rechtsklick) zeigt alles, was du mit einer Figur oder einem Ding tun kannst. Ein einfacher Klick führt die erste Möglichkeit aus.", handy: "Das Aktionsmenü (langes Drücken) zeigt alles, was du mit einer Figur oder einem Ding tun kannst. Ein kurzer Tipp führt die erste Möglichkeit aus." },
  bank: { titel: "Bank", pc: "Hier lagerst du Gegenstände sicher. Klick im Rucksack: einzahlen. Klick in der Bank: abheben.", handy: "Hier lagerst du Gegenstände sicher. Tippe im Rucksack: einzahlen. Tippe in der Bank: abheben." },
  laden: { titel: "Laden", pc: "Klick: untersuchen. Rechtsklick: kaufen. Im Rucksack zeigt ein Klick den Preis, Rechtsklick: verkaufen.", handy: "Tippe: untersuchen. Lange drücken: kaufen. Im Rucksack zeigt ein Tipp den Preis, langes Drücken: verkaufen." },
  wegstein: { titel: "Wegstein", pc: "Reib den Stein, wähle ein Ziel, und du reist dorthin. Jede Reise braucht eine Ladung; laden kannst du ihn am Bindestein an der Linde in Weidenhain.", handy: "Reib den Stein, wähle ein Ziel, und du reist dorthin. Jede Reise braucht eine Ladung; laden kannst du ihn am Bindestein an der Linde in Weidenhain." },
  stil: { titel: "Angriffsstil", pc: "Hier wählst du, wie deine Waffe zuschlägt. Jeder Stil ändert die Werte; unten siehst du, was sich daraus ergibt.", handy: "Hier wählst du, wie deine Waffe zuschlägt. Jeder Stil ändert die Werte; unten siehst du, was sich daraus ergibt." },
};
const gesehen = (id: string): boolean => { try { return localStorage.getItem("ez_tipp_" + id) === "1"; } catch { return true; } };
const merken = (id: string) => { try { localStorage.setItem("ez_tipp_" + id, "1"); } catch { /* privat */ } };
const warte: string[] = []; let zeigt = false, timer = 0;
function naechster(): void { const id = warte.shift(); if (!id) { zeigt = false; return; } zeigt = true; const t = TIPPS[id], tafel = box(); merken(id);
  tafel.innerHTML = `<b>${t.titel}</b><span>${HANDY ? t.handy : t.pc}</span><i aria-hidden="true">×</i>`; tafel.hidden = false;
  clearTimeout(timer); timer = window.setTimeout(zu, 12000); }
function zu(): void { clearTimeout(timer); const t = document.getElementById("ez-tipp"); if (t) t.hidden = true; window.setTimeout(naechster, 350); }
function box(): HTMLElement { let t = document.getElementById("ez-tipp"); if (t) return t;
  const st = document.createElement("style"); st.textContent = `#ez-tipp { position: fixed; left: 50%; top: 58px; transform: translateX(-50%); z-index: 9500; width: min(360px, calc(100vw - 24px)); box-sizing: border-box; padding: 9px 30px 9px 12px; border-radius: 10px; border: 1.5px solid #c9a45a; background: rgba(23,17,11,.94); color: #eadfc2; font: 400 13px/1.4 Inter, sans-serif; display: grid; gap: 2px; cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,.5); }
@media (pointer: coarse) { #ez-tipp { left: 12px; transform: none; width: min(560px, calc(100vw - 290px)); } }
#ez-tipp[hidden] { display: none; } #ez-tipp b { font: 600 13px Cinzel, Georgia, serif; color: #f0c86a; } #ez-tipp i { position: absolute; right: 10px; top: 6px; font-style: normal; font-size: 16px; opacity: .7; } body.film #ez-tipp { display: none !important; }`;
  document.head.appendChild(st); t = document.createElement("div"); t.id = "ez-tipp"; t.hidden = true; t.setAttribute("role", "status"); t.onclick = zu; document.body.appendChild(t); return t; }
/** Einmal je Gerät zeigen */
export function tippEinmal(id: string): void { if (!TIPPS[id] || gesehen(id) || warte.includes(id)) return; warte.push(id); if (!zeigt) naechster(); }
/** Rucksack und Angriffsstil über die Leiste */
export function tippsStart(): void { document.addEventListener("click", (e) => { const l = (e.target as HTMLElement | null)?.closest?.("#ez-leiste [data-l]") as HTMLElement | null; const id = l?.dataset.l; if (id === "rucksack") tippEinmal("rucksack"); else if (id === "stil") tippEinmal("stil"); }, true); }
