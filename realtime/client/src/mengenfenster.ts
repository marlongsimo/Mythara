/*
 * Riftmere – Herstell-Auswahl „Wie viele?“ (#221, Wunsch des Nutzers 01.12., Vorbild OSRS):
 * nach „Benutzen auf“ im Rucksack (in beiden Richtungen, z. B. Messer auf Stamm oder Stamm auf Messer) liegt über dem Chat ein Kasten:
 * oben die möglichen Ergebnisse (Bild + Name, z. B. Kurzbogen (u), Langbogen (u), Armbrustschaft), darunter 1 / 5 / 10 / X / Alle.
 * Erst die Menge wählen (wird gemerkt), dann das Ergebnis antippen – bei nur einem Ergebnis startet auch ein Mengenknopf sofort.
 * X öffnet ein Zahlenfeld (Zifferntastatur am Handy). Der Server prüft Level, Zutaten, Werkzeug und Stehen selbst.
 */
import { uz } from "./uimass";

type Wahl = 1 | 5 | 10 | "x" | "alle";
const SPEICHER = "ez_menge_hand";
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export interface Ergebnis { id: string; name: string; bild?: string; zeile?: string; hoechstens: number; zu?: string /* gesperrt: Grund (z. B. „Handwerk 4“) */ }

let el: HTMLElement | null = null;
/** Kasten schließen */
export function mengenFensterZu(): void { if (el) { el.remove(); el = null; removeEventListener("keydown", taste, true); removeEventListener("resize", lage); } }
function taste(e: KeyboardEvent): void { if (e.key === "Escape") { e.stopPropagation(); mengenFensterZu(); } }
/** Wie der Gesprächskasten: genau über dem Chat; ohne Chat unten in der Mitte */
function lage(): void { if (!el) return; const c = document.querySelector<HTMLElement>(".ez-chat"), r = c && c.offsetWidth ? c.getBoundingClientRect() : null, z = uz();
  if (!r || r.width < 200) { Object.assign(el.style, { left: "", top: "", bottom: "", width: "" }); el.classList.remove("imchat"); return; }
  el.classList.add("imchat"); Object.assign(el.style, { left: r.left / z + "px", top: r.top / z + "px", width: Math.max(r.width / z, 330) + "px" }); }

/** Herstell-Auswahl öffnen; los(id, n) startet das Rezept */
export function mengenFenster(q: { titel?: string; ergebnisse: Ergebnis[]; los: (id: string, n: number) => void }): void {
  mengenFensterZu(); stil();
  let wahl: Wahl = 1; try { const v = localStorage.getItem(SPEICHER); wahl = v === "5" ? 5 : v === "10" ? 10 : v === "x" ? "x" : v === "alle" ? "alle" : 1; } catch { /* privat */ }
  let xWert = 0; const offen = q.ergebnisse.filter((e) => !e.zu), allein = offen.length === 1 ? offen[0] : null;
  el = document.createElement("div"); el.id = "ez-herstellen"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Herstellen: wie viele?");
  el.innerHTML = `<div class="hkopf"><b>${esc(q.titel || "Was willst du herstellen?")}</b><button type="button" class="hzu" aria-label="Schließen">✕</button></div>
    <div class="herg">${q.ergebnisse.map((e) => `<button type="button" class="hding${e.zu ? " zu" : ""}" data-id="${esc(e.id)}"${e.zu ? " disabled" : ""} title="${esc(e.name)}${e.zu ? ` – braucht ${esc(e.zu)}` : ""}">${e.bild ? `<img src="../${esc(e.bild)}" alt="" draggable="false">` : ""}<span>${esc(e.name)}</span><small>${esc(e.zu ? `braucht ${e.zu}` : e.zeile || "")}</small></button>`).join("")}</div>
    <div class="hmengen" role="group" aria-label="Anzahl">${([1, 5, 10, "x", "alle"] as Wahl[]).map((m) => `<button type="button" class="hmenge" data-m="${m}">${m === "x" ? "X" : m === "alle" ? "Alle" : m}</button>`).join("")}
      <form class="hx" hidden><input type="number" inputmode="numeric" min="1" value="10" aria-label="Anzahl"><button type="submit">OK</button></form></div>
    <p class="hhinweis">${allein ? "Menge antippen – oder das Bild." : "Menge wählen, dann antippen, was du herstellen willst."}</p>`;
  document.body.appendChild(el); lage(); addEventListener("resize", lage); addEventListener("keydown", taste, true);
  const k = el, form = k.querySelector("form.hx") as HTMLFormElement, feld = form.querySelector("input") as HTMLInputElement;
  const markieren = () => { k.querySelectorAll<HTMLElement>(".hmenge").forEach((b) => b.classList.toggle("an", b.dataset.m === String(wahl))); const xb = k.querySelector<HTMLElement>('.hmenge[data-m="x"]'); if (xb) xb.textContent = wahl === "x" && xWert ? `X (${xWert})` : "X"; };
  const anzahl = (e: Ergebnis) => Math.max(1, Math.min(e.hoechstens, wahl === "alle" ? e.hoechstens : wahl === "x" ? xWert || 1 : wahl));
  const starten = (e: Ergebnis) => { try { localStorage.setItem(SPEICHER, String(wahl)); } catch { /* privat */ } const n = anzahl(e); mengenFensterZu(); q.los(e.id, n); };
  k.addEventListener("pointerdown", (e) => e.stopPropagation()); k.addEventListener("keydown", (e) => e.stopPropagation());
  k.querySelector(".hzu")!.addEventListener("click", (e) => { e.stopPropagation(); mengenFensterZu(); });
  k.querySelectorAll<HTMLButtonElement>(".hding").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const r = q.ergebnisse.find((x) => x.id === b.dataset.id); if (r && !r.zu) starten(r); }));
  k.querySelectorAll<HTMLButtonElement>(".hmenge").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const m = b.dataset.m!;
    if (m === "x") { wahl = "x"; markieren(); form.hidden = false; feld.focus(); feld.select(); return; }
    wahl = m === "alle" ? "alle" : (Number(m) as Wahl); form.hidden = true; markieren(); if (allein) starten(allein); }));
  form.onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); const n = Math.floor(Number(feld.value)); if (n < 1) return; xWert = n; form.hidden = true; markieren(); if (allein) starten(allein); };
  markieren();
}

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
#ez-herstellen{--f:7px;position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(520px,calc(100vw - 20px));z-index:13;zoom:var(--uz,1);box-sizing:border-box;padding:8px 10px 8px;background:linear-gradient(rgba(42,32,18,.97),rgba(20,14,9,.97));border:1.5px solid #c99a3c;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.6);color:#f3e3b5;font:13px/1.35 Inter,sans-serif}
#ez-herstellen.imchat{transform:none;bottom:auto}
#ez-herstellen .hkopf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px} #ez-herstellen .hkopf b{font:600 14px Cinzel,Georgia,serif;color:#ffe7b0;letter-spacing:.03em}
#ez-herstellen .hzu{width:26px;height:26px;border-radius:50%;border:1.5px solid #c99a3c;background:#1a120a;color:#f0d48a;cursor:pointer;font-size:13px;line-height:1;padding:0}
#ez-herstellen .herg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px} #ez-herstellen .herg::-webkit-scrollbar{display:none}
#ez-herstellen .hding{flex:1 0 96px;max-width:150px;display:grid;justify-items:center;gap:2px;padding:6px 4px;border-radius:7px;border:1.5px solid #8a6a3a;background:radial-gradient(#2a2117,#15100b);color:#f3e3b5;cursor:pointer;font:inherit}
#ez-herstellen .hding img{width:40px;height:40px;object-fit:contain} #ez-herstellen .hding span{font:600 12.5px Cinzel,Georgia,serif;color:#ffe7b0;text-align:center} #ez-herstellen .hding small{font-size:10.5px;color:#b9a57c;text-align:center}
#ez-herstellen .hding:hover:not(:disabled){border-color:#ffd36a;filter:brightness(1.15)} #ez-herstellen .hding.zu{filter:grayscale(1) brightness(.55);cursor:default}
#ez-herstellen .hmengen{display:flex;gap:5px;margin-top:7px;flex-wrap:wrap} #ez-herstellen .hmenge{flex:1 1 0;min-width:40px;padding:6px 0;font:700 13.5px Inter,sans-serif;color:#f3e3b5;background:linear-gradient(#2a2016,#16100a);border:1.5px solid #8a6a3a;border-radius:7px;cursor:pointer;white-space:nowrap}
#ez-herstellen .hmenge.an{border-color:#ffd36a;color:#ffe7a8;box-shadow:0 0 8px rgba(255,211,106,.45)}
#ez-herstellen form.hx{display:flex;gap:5px;flex:1 0 100%} #ez-herstellen form.hx[hidden]{display:none}
#ez-herstellen form.hx input{flex:1;min-width:0;font:600 15px Inter,sans-serif;color:#f3e3b5;background:#1a140e;border:1px solid #8a6a3a;border-radius:7px;padding:5px 8px}
#ez-herstellen form.hx button{padding:5px 14px;font:700 13px Inter,sans-serif;color:#1a120a;background:linear-gradient(#ffd36a,#c99a3c);border:0;border-radius:7px;cursor:pointer}
#ez-herstellen .hhinweis{margin:6px 0 0;font-size:11.5px;color:#a8966a;text-align:center}
`; document.head.appendChild(s); }
