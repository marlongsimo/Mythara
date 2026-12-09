/*
 * Riftmere – Sprachwahl auf dem Startbildschirm (willkommen.html, anmelden.html), BEVOR man die Welt betritt.
 * Setzt oben rechts „Deutsch | English“, speichert die Wahl je Gerät (ez_sprache, wie im Spiel) und setzt die Texte der Seite
 * ohne Neuladen um. Ersetzt wird Text, der genau einem deutschen Schlüssel aus shared/sprache/en.ts entspricht. Im Spiel gibt es keinen Wechsel.
 */
import { sprache, spracheSetzen, uebersetzen, type Sprache } from "../../shared/sprache";

const ORIG = new WeakMap<Node, string>();
const ATTR = ["title", "aria-label", "placeholder"];

function wende(s: Sprache): void {
  document.documentElement.lang = s;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.parentElement; if (!el || el.closest("script,style,[data-nicht-uebersetzen]")) continue;
    const roh = ORIG.get(n) ?? (n.nodeValue || ""); const kern = roh.trim(); if (!kern) continue;
    const neu = uebersetzen(kern, s); if (neu === kern && !ORIG.has(n)) continue;
    ORIG.set(n, roh); n.nodeValue = roh.replace(kern, neu);
  }
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[title],[aria-label],[placeholder]"))) for (const a of ATTR) {
    const k = "data-de-" + a, de = el.getAttribute(k) ?? el.getAttribute(a); if (!de) continue;
    const neu = uebersetzen(de, s); if (neu === de && !el.hasAttribute(k)) continue;
    el.setAttribute(k, de); el.setAttribute(a, neu);
  }
  const t = uebersetzen("Sprache", s); const b = document.getElementById("sprachwahl"); if (b) b.setAttribute("aria-label", t);
  for (const k of Array.from(document.querySelectorAll<HTMLElement>("#sprachwahl button"))) { const an = k.dataset.s === s; k.classList.toggle("an", an); k.setAttribute("aria-pressed", String(an)); }
}

function starte(): void {
  const css = document.createElement("style");
  css.textContent = "#sprachwahl{position:fixed;top:10px;right:12px;z-index:50;display:flex;gap:0;border:1px solid #4d3f2c;border-radius:8px;overflow:hidden;background:rgba(10,9,8,.8);font:600 13px Cinzel,Georgia,serif}"
    + "#sprachwahl button{padding:7px 12px;border:0;background:transparent;color:#eadcb6;cursor:pointer;font:inherit;min-height:34px}"
    + "#sprachwahl button+button{border-left:1px solid #4d3f2c}#sprachwahl button.an{background:#6b4f1c;color:#f0d48a}#sprachwahl button:hover{color:#f0d48a}";
  document.head.appendChild(css);
  const d = document.createElement("div"); d.id = "sprachwahl"; d.setAttribute("role", "group"); d.setAttribute("data-nicht-uebersetzen", "");
  d.innerHTML = '<button type="button" data-s="de">Deutsch</button><button type="button" data-s="en">English</button>';
  d.onclick = (e) => { const k = (e.target as HTMLElement).closest("button[data-s]") as HTMLElement | null; if (!k) return; spracheSetzen(k.dataset.s as Sprache); wende(sprache()); };
  document.body.appendChild(d); wende(sprache());
  const mo = new MutationObserver(() => { mo.disconnect(); wende(sprache()); mo.observe(document.body, { childList: true, subtree: true }); });
  mo.observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", starte); else starte();
