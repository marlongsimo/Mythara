/*
 * Riftmere – Sprachwahl auf dem Startbildschirm (willkommen.html, anmelden.html), BEVOR man die Welt betritt.
 * Setzt oben rechts „Deutsch | English“, speichert die Wahl je Gerät (ez_sprache, wie im Spiel) und setzt die Texte der Seite
 * ohne Neuladen um. Ersetzt wird Text, der genau einem deutschen Schlüssel aus shared/sprache/en.ts entspricht. Im Spiel gibt es keinen Wechsel.
 */
import { sprache, spracheSetzen, uebersetzen, type Sprache } from "../../shared/sprache";
import { wende } from "./domsprache";

/** Rechtstexte (meta rechtshinweis): auf Englisch oben ein gut sichtbarer Hinweis – maßgeblich bleibt die deutsche Fassung */
function rechtshinweis(s: Sprache): void {
  if (!document.querySelector('meta[name="rechtshinweis"]')) return;
  let h = document.getElementById("rechtshinweis");
  if (s !== "en") { if (h) h.remove(); return; }
  if (!h) { h = document.createElement("div"); h.id = "rechtshinweis"; h.setAttribute("role", "note"); h.setAttribute("data-nicht-uebersetzen", "");
    h.style.cssText = "position:sticky;top:0;z-index:40;margin:0;padding:12px 16px;background:#3a2a0c;border-bottom:2px solid #c9a24f;color:#f6e3b0;font:600 15px/1.4 Inter,system-ui,sans-serif;text-align:center";
    h.textContent = "This English translation is provided for convenience only. The German version prevails."; document.body.insertBefore(h, document.body.firstChild); }
}
function wendeAlles(s: Sprache): void {
  rechtshinweis(s);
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
    + "#sprachwahl button{padding:7px 11px;border:0;background:transparent;color:#eadcb6;cursor:pointer;font:inherit;min-height:34px}"
    + "#sprachwahl button+button{border-left:1px solid #4d3f2c}#sprachwahl button.an{background:#6b4f1c;color:#f0d48a}#sprachwahl button:hover{color:#f0d48a}";
  document.head.appendChild(css);
  const d = document.createElement("div"); d.id = "sprachwahl"; d.setAttribute("role", "group"); d.setAttribute("data-nicht-uebersetzen", "");
  d.innerHTML = '<button type="button" data-s="de" lang="de" title="Deutsch" aria-label="Deutsch" data-nicht-uebersetzen>DE</button><button type="button" data-s="en" lang="en" title="English" aria-label="English" data-nicht-uebersetzen>EN</button>';
  d.onclick = (e) => { const k = (e.target as HTMLElement).closest("button[data-s]") as HTMLElement | null; if (!k) return; spracheSetzen(k.dataset.s as Sprache); if (document.documentElement.hasAttribute("data-sprache-neuladen")) { location.reload(); return; } /* Seiten, die Daten/Zeiten per Skript formatieren, laden neu */ wendeAlles(sprache()); };
  /* Startseite: der Schalter steht in der Kopfzeile links neben dem Menüknopf (☰) bzw. links neben den Menü-Links */
  const knopf = document.querySelector<HTMLElement>(".kopf .menueknopf");
  if (knopf && knopf.parentElement) {
    d.classList.add("inline"); css.textContent += "#sprachwahl.inline{position:static;margin-left:auto;margin-right:8px;flex:none}#sprachwahl.inline button{padding:6px 10px;min-height:32px;font-size:12px}.kopf .menueknopf{margin-left:0!important}.kopf .menue{margin-left:0!important}";
    knopf.parentElement.insertBefore(d, knopf);
  } else document.body.appendChild(d);
  wendeAlles(sprache());
  const mo = new MutationObserver(() => { mo.disconnect(); wendeAlles(sprache()); mo.observe(document.body, { childList: true, subtree: true }); });
  mo.observe(document.body, { childList: true, subtree: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", starte); else starte();
