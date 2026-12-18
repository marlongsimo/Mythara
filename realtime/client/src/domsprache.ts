/*
 * Riftmere – setzt Seitentexte (DOM) in die Sprache des Geräts um, ohne dass jede Stelle im Code umgebaut werden muss.
 * Text und title/aria-label/placeholder, der einem deutschen Schlüssel (oder Muster) aus shared/sprache/en.ts entspricht, wird ersetzt.
 * Auf Deutsch tut dieses Modul nichts. Das Original bleibt gemerkt (für den Sprachwechsel auf dem Startbildschirm).
 */
import { uebersetzen, type Sprache } from "../../shared/sprache";

const ORIG = new WeakMap<Node, string>();
const ATTR = ["title", "aria-label", "placeholder", "alt"];
const AUS = "script,style,[data-nicht-uebersetzen]";
const BUCHSTABE = /[A-Za-zÄÖÜäöü]/;

function text(n: Node, s: Sprache): void {
  const el = n.parentElement; if (!el || el.closest(AUS)) return;
  const roh = ORIG.get(n) ?? (n.nodeValue || ""); if (!BUCHSTABE.test(roh)) return;
  const kern = roh.trim(); if (!kern) return;
  const schluessel = kern.replace(/\s+/g, " "); /* Zeilenumbrüche im HTML-Quelltext zählen als ein Leerzeichen */
  const neu = uebersetzen(schluessel, s); if (neu === schluessel) return;
  const aktuell = n.nodeValue || ""; if (!ORIG.has(n) || aktuell === roh) ORIG.set(n, roh);
  const wert = roh.replace(kern, () => neu); if (aktuell !== wert) n.nodeValue = wert;
}
function attribute(el: Element, s: Sprache): void {
  if (el.closest(AUS)) return;
  for (const a of ATTR) {
    const k = "data-de-" + a, v = el.getAttribute(a); if (!v) continue;
    const de = el.getAttribute(k) ?? v; const neu = uebersetzen(de, s); if (neu === de) continue;
    if (el.getAttribute(k) === null) el.setAttribute(k, de); if (v !== neu) el.setAttribute(a, neu);
  }
}
/** Einen Teilbaum (oder die ganze Seite) umsetzen */
export function wende(wurzel: Node, s: Sprache): void {
  if (wurzel.nodeType === 3) { text(wurzel, s); return; }
  if (wurzel.nodeType !== 1 && wurzel.nodeType !== 11) return;
  if (wurzel.nodeType === 1) attribute(wurzel as Element, s);
  const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) text(n, s); else attribute(n as Element, s); }
}
let beobachter: MutationObserver | null = null;
/** Ab jetzt alles Neue automatisch umsetzen (Spiel auf Englisch) */
export function beobachten(s: Sprache): void {
  document.documentElement.lang = s; wende(document.body, s);
  if (beobachter) beobachter.disconnect();
  beobachter = new MutationObserver((l) => { for (const m of l) { if (m.type === "childList") m.addedNodes.forEach((n) => wende(n, s)); else if (m.type === "characterData") text(m.target, s); else if (m.type === "attributes") attribute(m.target as Element, s); } });
  beobachter.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
}

/** Phaser-Texte (Leinwand, nicht DOM): setText ersetzen, damit auch Beschriftungen in der Spielwelt Englisch werden */
export function phaserTexteUebersetzen(Phaser: { GameObjects: { Text: { prototype: { setText: (v: string | string[]) => unknown } } } }, s: Sprache): void {
  if (s !== "en") return; const T = Phaser.GameObjects.Text.prototype, alt = T.setText;
  const eins = (x: string): string => { const g = uebersetzen(x, s); return g !== x || !x.includes("\n") ? g : x.split("\n").map((z) => uebersetzen(z, s)).join("\n"); };
  T.setText = function (this: unknown, v: string | string[]) { return alt.call(this, typeof v === "string" ? eins(v) : Array.isArray(v) ? v.map(eins) : v); };
}
