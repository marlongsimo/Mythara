/*
 * Riftmere – Einsteiger-Hilfe auf Ankerholm (#190, A3; doku/konzepte/einsteiger-insel.md). Die Insel ist nur wie eine Quest gebaut und zählt nicht als Quest
 * (QuestDef.einsteiger, Entscheidung des Nutzers 28.11.): nicht im Questbuch, kein Verfolgen nötig. Solange sie läuft,
 *  – zeigt der Pfeil am Fuß des Helden und das „!“ auf der Minikarte immer auf ihr nächstes Ziel (quest3d.ts über zielQuest()),
 *  – steht unten eine kleine Tafel: Abschnitt n von 8, was jetzt zu tun ist (Questlog) und ein Satz Bedienung (ANKERHOLM_HILFE, Rechner oder Handy).
 */
import { QUESTS as QUESTS_B } from "../../shared/quests";
import { lage, naechster, questlog, type QuestDef } from "../../shared/questbau";
import { ANKERHOLM_HILFE } from "../../shared/quest_ankerholm";
import { questGeladen, questStandB, verfolgteQuest } from "./welt";
import { inventar } from "./inventar";

const ABSCHNITTE = Object.keys(ANKERHOLM_HILFE);
const TITEL: Record<string, string> = { gestrandet: "Gestrandet", mast: "Ein neuer Mast", beschlaege: "Beschläge", proviant: "Proviant", lehre: "Haukes Lehre", pluenderer: "Die Plünderer", zurueck: "Die Wahl", ablegen: "Ablegen" };

/** Die laufende Einsteiger-Quest (oder null): nur für Helden mit ihrem Merker, bis sie abgeschlossen ist */
export function einsteigerQuest(): QuestDef | null { if (!questGeladen()) return null; const merker = inventar().merker || [];
  return QUESTS_B.find((q) => q.einsteiger && lage(q, questStandB(q.id)).phase !== "fertig" && (lage(q, questStandB(q.id)).phase === "laeuft" || (q.voraussetzungen || []).every((v) => !v.wenn || !v.wenn.merker || merker.includes(v.wenn.merker as string)))) || null; }
/** Die Quest, auf die Pfeil und Kartenzeichen zeigen: die Insel, solange sie läuft, sonst die verfolgte */
export const zielQuest = (): string => { const e = einsteigerQuest(); return e ? e.id : verfolgteQuest(); };

/** Abschnitt (Gruppe) des nächsten Schritts: vor dem Start „gestrandet“, alles erledigt „ablegen“ */
function abschnitt(q: QuestDef): string { const s = questStandB(q.id), l = lage(q, s); if (l.phase === "neu") return ABSCHNITTE[0];
  const n = naechster(q, s); return (n && n.gruppe) || ABSCHNITTE[ABSCHNITTE.length - 1]; }

const handy = (): boolean => { try { return matchMedia("(pointer: coarse)").matches; } catch { return false; } };
const ZU = "ez_einsteiger_zu";
let el: HTMLElement | null = null, zuletzt = "";
/** Die Tafel aufbauen bzw. auffrischen (bei Quest- und Inventaränderungen und alle 2 s) */
function zeigen(): void {
  const q = einsteigerQuest(); if (!q) { if (el) { el.remove(); el = null; zuletzt = ""; } return; }
  const a = abschnitt(q), nr = Math.max(0, ABSCHNITTE.indexOf(a)) + 1, H = ANKERHOLM_HILFE[a], zu = (() => { try { return localStorage.getItem(ZU) === "1"; } catch { return false; } })();
  const html = `<div class="eh-kopf"><b>Ankerholm · ${TITEL[a] || a}</b><span>${nr} / ${ABSCHNITTE.length}</span><button type="button" class="eh-zu" aria-label="${zu ? "Hilfe aufklappen" : "Hilfe zuklappen"}">${zu ? "▴" : "▾"}</button></div>`
    + (zu ? "" : `<p class="eh-ziel">${lage(q, questStandB(q.id)).phase === "neu" && q.start ? q.start : questlog(q, questStandB(q.id))}</p>${H ? `<p class="eh-hilfe"><i aria-hidden="true">💡</i>${handy() ? H.handy : H.pc}</p>` : ""}`);
  if (!el) { el = document.createElement("div"); el.id = "ez-einsteiger"; el.setAttribute("role", "status"); document.body.appendChild(el); stil();
    el.addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest(".eh-zu, .eh-kopf")) return; try { localStorage.setItem(ZU, localStorage.getItem(ZU) === "1" ? "0" : "1"); } catch { /* privat */ } zuletzt = ""; zeigen(); });
    el.addEventListener("pointerdown", (e) => e.stopPropagation()); }
  el.classList.toggle("zu", zu); if (html !== zuletzt) { el.innerHTML = html; zuletzt = html; } }

let an = false;
export function einsteigerHilfe(): void { if (an) return; an = true; addEventListener("ez-quest", zeigen); addEventListener("ez-inventar", zeigen); setInterval(zeigen, 2000); zeigen(); }

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
#ez-einsteiger{--f:7px;position:fixed;left:50%;bottom:48px;transform:translateX(-50%);z-index:30;width:min(500px,calc(100vw - 200px));box-sizing:border-box;padding:8px 12px 9px;background:#c99a3c;clip-path:polygon(var(--f) 0,calc(100% - var(--f)) 0,100% var(--f),100% calc(100% - var(--f)),calc(100% - var(--f)) 100%,var(--f) 100%,0 calc(100% - var(--f)),0 var(--f));isolation:isolate;pointer-events:auto;font:13px/1.4 Inter,sans-serif;color:#f3e6c4}
#ez-einsteiger::before{content:"";position:absolute;inset:1.5px;z-index:-1;background:linear-gradient(rgba(38,29,18,.96),rgba(22,16,10,.96));clip-path:inherit}
#ez-einsteiger .eh-kopf{display:flex;align-items:center;gap:8px;cursor:pointer} #ez-einsteiger .eh-kopf b{font:700 13px Cinzel,Georgia,serif;letter-spacing:.05em;color:#ffe7b0}
#ez-einsteiger .eh-kopf span{margin-left:auto;font:600 11.5px Inter,sans-serif;color:#c9a24f} #ez-einsteiger .eh-zu{width:22px;height:22px;padding:0;border:1px solid #5a4528;border-radius:3px;background:#120d08;color:#ffd36a;font-size:12px;cursor:pointer}
#ez-einsteiger .eh-ziel{margin:5px 0 0;color:#fff3d2} #ez-einsteiger .eh-hilfe{display:flex;gap:7px;margin:6px 0 0;padding-top:6px;border-top:1px solid #4a3a22;color:#d8c69c;font-size:12.5px} #ez-einsteiger .eh-hilfe i{font-style:normal}
#ez-einsteiger.zu{width:auto;min-width:220px;padding:6px 10px}
@media (max-height:500px){#ez-einsteiger{bottom:6px;width:min(440px,calc(100vw - 190px));padding:6px 10px 7px;font-size:12px}#ez-einsteiger .eh-hilfe{font-size:11.5px;margin-top:4px;padding-top:4px}}
`; document.head.appendChild(s); }
