/*
 * Riftmere – Countdown-Band vor einem Update (#209; Server: server/src/update.ts, Ablauf: server/update-ablauf.md).
 * 15 Minuten vor 19:00 erscheint oben in der Mitte ein schmales Band: „Update um 19:00 · 14:32“, darunter „Neu: …“.
 * Erinnerungen bei 10, 5 und 1 Minute: das Band leuchtet kurz auf; ab 10 Minuten der Hinweis „Keine neuen Instanzen mehr“; in der letzten Minute rot.
 * Die Chatzeilen schickt der Server selbst. Der Text („Neu: …“) wird für die Willkommensseite (?grund=update) gemerkt.
 */
import { updateJetzt, type UpdateStand } from "./welt";

let el: HTMLElement | null = null, uhr = 0;
const uhrzeit = (ms: number) => new Date(ms).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const rest = (ms: number) => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function zeichnen(): void {
  const u = updateJetzt(); if (!u || u.stufe === "live" || u.stufe === "laeuft") { if (el && (!u || u.rest <= 0)) { el.classList.add("weg"); } return; }
  if (!el) { el = document.createElement("div"); el.id = "ez-updateband"; el.setAttribute("role", "status"); document.body.appendChild(el); stil();
    el.addEventListener("pointerdown", (e) => e.stopPropagation()); el.addEventListener("click", () => el && el.classList.toggle("auf")); }
  lage(); const letzte = u.rest <= 60_000;
  el.classList.toggle("rot", letzte); el.classList.remove("weg");
  el.innerHTML = `<div class="ub-zeile"><span class="ub-sym" aria-hidden="true">⟳</span><b>Update um ${uhrzeit(u.um)}</b><span class="ub-zeit">${rest(u.rest)}</span></div>`
    + (u.text ? `<div class="ub-neu">Neu: ${esc(u.text)}</div>` : "")
    + (u.sperre ? `<div class="ub-sperre">Keine neuen Instanzen mehr bis zum Update</div>` : "");
}
/** Mittig in die Lücke zwischen Chat (oben links) und Lebensbalken/Minikarte (oben rechts) – nichts überdecken */
function lage(): void { if (!el) return; const oben = (r: DOMRect) => r.width > 0 && r.top < 140;
  const c = document.getElementById("ez-chat"), cr = c ? c.getBoundingClientRect() : null, links = cr && oben(cr) ? cr.right : 0;
  const rechts = Math.min(innerWidth, ...[...document.querySelectorAll(".ez-werte, #ez-karte")].map((e) => e.getBoundingClientRect()).filter(oben).map((r) => r.left));
  const platz = rechts - links - 16; el.style.left = `${Math.round((links + rechts) / 2)}px`; el.style.maxWidth = `${Math.max(160, Math.min(420, platz))}px`; }
function erinnern(u: UpdateStand): void { if (!el) return; el.classList.remove("blitz"); void el.offsetWidth; el.classList.add("blitz", "auf"); setTimeout(() => el && el.classList.remove("auf"), 6000); void u; }

addEventListener("ez-update", (e) => { const u = (e as CustomEvent).detail as UpdateStand | null; if (!u) return;
  try { if (u.text) sessionStorage.setItem("rift_update_text", u.text); } catch { /* privat */ }
  zeichnen(); if (u.stufe === "erinnerung") erinnern(u);
  if (!uhr) uhr = window.setInterval(() => { zeichnen(); const j = updateJetzt(); if (!j || j.rest <= 0) { clearInterval(uhr); uhr = 0; } }, 1000); });

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
#ez-updateband{--f:6px;position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:40;max-width:min(420px,calc(100vw - 20px));width:max-content;box-sizing:border-box;padding:6px 12px 7px;background:#c99a3c;clip-path:polygon(var(--f) 0,calc(100% - var(--f)) 0,100% var(--f),100% calc(100% - var(--f)),calc(100% - var(--f)) 100%,var(--f) 100%,0 calc(100% - var(--f)),0 var(--f));isolation:isolate;font:12.5px/1.35 Inter,sans-serif;color:#f3e6c4;text-align:center;cursor:pointer;transition:opacity .4s}
#ez-updateband::before{content:"";position:absolute;inset:1.5px;z-index:-1;background:linear-gradient(rgba(42,32,18,.97),rgba(22,16,10,.97));clip-path:inherit}
#ez-updateband .ub-zeile{display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap} #ez-updateband .ub-sym{color:#ffd36a;font-size:14px}
#ez-updateband b{font:700 13px Cinzel,Georgia,serif;letter-spacing:.04em;color:#ffe7b0} #ez-updateband .ub-zeit{font:700 15px Inter,sans-serif;font-variant-numeric:tabular-nums;color:#ffd36a;min-width:3.2em;text-align:right}
#ez-updateband .ub-neu{margin-top:2px;color:#d8c69c;font-size:12px} #ez-updateband .ub-sperre{margin-top:3px;padding-top:3px;border-top:1px solid #4a3a22;color:#ffb48a;font-size:11.5px}
#ez-updateband.rot{background:#d0483a} #ez-updateband.rot .ub-zeit,#ez-updateband.rot .ub-sym{color:#ff8a76}
#ez-updateband.blitz{animation:ub-blitz 1.1s ease-out 3} @keyframes ub-blitz{0%{filter:brightness(1.9) drop-shadow(0 0 10px #ffd36a)}100%{filter:none}}
#ez-updateband.weg{opacity:0;pointer-events:none}
@media (max-height:500px){#ez-updateband{top:4px;padding:4px 9px 5px}#ez-updateband b{font-size:11.5px}#ez-updateband .ub-zeit{font-size:13px}#ez-updateband .ub-neu{display:none;font-size:11px}#ez-updateband.auf .ub-neu{display:block}#ez-updateband .ub-sperre{font-size:11px;white-space:normal}}
`; document.head.appendChild(s); }
