/*
 * Riftmere – Sprachwahl auf dem Startbildschirm (willkommen.html, anmelden.html), BEVOR man die Welt betritt.
 * Setzt oben rechts „Deutsch | English“, speichert die Wahl je Gerät (ez_sprache, wie im Spiel) und setzt die Texte der Seite
 * ohne Neuladen um. Ersetzt wird Text, der genau einem deutschen Schlüssel aus shared/sprache/en.ts entspricht. Im Spiel gibt es keinen Wechsel.
 */
import { sprache, spracheSetzen, uebersetzen, type Sprache } from "../../shared/sprache";
import { wende } from "./domsprache";

function wendeAlles(s: Sprache): void {
  wende(document.body, s);
  const b = document.getElementById("sprachwahl"); if (b) b.setAttribute("aria-label", uebersetzen("Sprache", s));
  for (const k of Array.from(document.querySelectorAll<HTMLElement>("#sprachwahl button"))) { const an = k.dataset.s === s; k.classList.toggle("an", an); k.setAttribute("aria-pressed", String(an)); }
  document.documentElement.lang = s;
  const T = document.querySelector("title"); if (T) { const de = T.getAttribute("data-de") ?? T.textContent ?? ""; const neu = uebersetzen(de, s); if (neu !== de || T.hasAttribute("data-de")) { T.setAttribute("data-de", de); T.textContent = neu; } }
}

function starte(): void {
  const css = document.createElement("style");
  const oben = /anmelden|willkommen|held/.test(location.pathname); /* Spielseiten: oben rechts; Website und Wiki: unten rechts, damit Navigation und Suche frei bleiben */
  css.textContent = "#sprachwahl{position:fixed;" + (oben ? "top:10px;" : "bottom:12px;") + "right:12px;z-index:50;display:flex;gap:0;border:1px solid #4d3f2c;border-radius:8px;overflow:hidden;background:rgba(10,9,8,.8);font:600 13px Cinzel,Georgia,serif}"
    + "#sprachwahl button{padding:7px 12px;border:0;background:transparent;color:#eadcb6;cursor:pointer;font:inherit;min-height:34px}"
    + "#sprachwahl button+button{border-left:1px solid #4d3f2c}#sprachwahl button.an{background:#6b4f1c;color:#f0d48a}#sprachwahl button:hover{color:#f0d48a}";
  document.head.appendChild(css);
  const d = document.createElement("div"); d.id = "sprachwahl"; d.setAttribute("role", "group"); d.setAttribute("data-nicht-uebersetzen", "");
  d.innerHTML = '<button type="button" data-s="de">Deutsch</button><button type="button" data-s="en">English</button>';
  d.onclick = (e) => { const k = (e.target as HTMLElement).closest("button[data-s]") as HTMLElement | null; if (!k) return; spracheSetzen(k.dataset.s as Sprache); if (document.documentElement.hasAttribute("data-sprache-neuladen")) { location.reload(); return; } /* Seiten, die Daten/Zeiten per Skript formatieren, laden neu */ wendeAlles(sprache()); };
  document.body.appendChild(d); wendeAlles(sprache());
  const mo = new MutationObserver(() => { mo.disconnect(); wendeAlles(sprache()); mo.observe(document.body, { childList: true, subtree: true }); });
  mo.observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", starte); else starte();
