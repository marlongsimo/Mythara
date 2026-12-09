/*
 * Mythara – Gespräche mit Questfiguren im Stil der klassischen Chatbox: unten ein Pergamentkasten, immer eine Aussage auf einmal.
 * Spricht die Figur, steht ihr Kopfbild links und ihr Name oben; sprichst du, steht dein Bildnis rechts. Darunter „Klicke hier, um fortzufahren“
 * (oder Leertaste). Nach der letzten Aussage: „Wähle eine Antwort“ mit den Antworten als Liste (auch Tasten 1–9) – die gewählte sagt dein Held,
 * dann antwortet die Figur. Privat: der Server schickt Gespräche nur an den, der spricht ({t:"dialog", npc, dialog?, zeilen?, ende?}, welt.ts → „ez-dialog“).
 */
import { antworte, dialogZu } from "./welt";
import type { Dialog, Zeile, Antwort } from "../../shared/questbau";

type Nachricht = { oeffne?: string; npc: string; dialog?: Dialog; zeilen?: Zeile[]; ende?: boolean };
/** Kopfbild zu einem Sprecher („Du“ = der eigene Held); die 3D-Welt setzt das (welt3d/quest3d.ts) */
let bildnisFuer: (wer: string, npc: string) => Promise<string> = async () => "";
export function bildnisseVon(f: typeof bildnisFuer): void { bildnisFuer = f; }

/** schlange: die Aussagen, die noch kommen (die erste wird gezeigt); wahl: Antworten danach; wartet: die eigene Antwort ist unterwegs */
let npcJetzt = "", schlange: Zeile[] = [], wahl: Antwort[] | null = null, wartet = false;
/** Gespräch ohne Server (Händler am Marktplatz): die Wahl beantwortet der Browser selbst – Zeilen danach oder "zu" (Gespräch schließen) */
let lokal: ((id: string) => Zeile[] | "zu") | null = null;
export function lokalesGespraech(wer: string, zeilen: Zeile[], antworten: Antwort[], beiWahl: (id: string) => Zeile[] | "zu"): void {
  schliessen(true); npcJetzt = "lokal:" + wer; lokal = beiWahl; schlange = zeilen; wahl = antworten; wartet = false; zeichnen(); }
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Antworten in Seiten (kein Scrollen): wseiten = Indizes der Antworten je Seite, wseite = aktuelle Seite */
let wseiten: number[][] = [[]], wseite = 0;
function mehr(): void { wseite = (wseite + 1) % wseiten.length; wahlSeiteZeigen(); }
function wahlSeiteZeigen(): void { const d = document.getElementById("ez-gespraech"); if (!d) return; const L = d.querySelector<HTMLElement>(".antworten"); if (!L) return;
  const sicht = new Set(wseiten[wseite] || []); L.querySelectorAll<HTMLElement>("[data-i]").forEach((b) => { b.hidden = !sicht.has(Number(b.dataset.i)); });
  const m = d.querySelector<HTMLElement>('[data-w="mehr"]'), n = d.querySelector<HTMLElement>(".seiten"); if (m) m.hidden = wseiten.length < 2; if (n) n.textContent = wseiten.length > 1 ? `${wseite + 1}/${wseiten.length}` : ""; }
/** gemessen im echten Fenster: so viele Antworten je Seite, wie vollständig hineinpassen (eine einzelne zu hohe Antwort bekommt eine Seite für sich in kleinerer Schrift) */
function wahlPaginieren(): void { const d = document.getElementById("ez-gespraech"), L = d && d.querySelector<HTMLElement>(".antworten"); if (!L) return;
  const B = [...L.querySelectorAll<HTMLElement>("[data-i]")]; B.forEach((b) => { b.hidden = false; }); const H = L.clientHeight; B.forEach((b) => { b.classList.remove("eng", "enger"); if (b.offsetHeight > H) { b.classList.add("eng"); if (b.offsetHeight > H) b.classList.add("enger"); } }); wseiten = []; let cur: number[] = [], top0 = 0;
  B.forEach((b, i) => { const unten = b.offsetTop + b.offsetHeight; if (cur.length && unten - top0 > H + 1) { wseiten.push(cur); cur = []; } if (!cur.length) top0 = b.offsetTop; cur.push(i); });
  if (cur.length) wseiten.push(cur); if (!wseiten.length) wseiten = [[]]; wseite = 0; wahlSeiteZeigen(); }
const zeigtWahl = () => Boolean(wahl) && schlange.length === 0;
function kasten(): HTMLElement { let d = document.getElementById("ez-gespraech"); if (d) return d;
  const neu = document.createElement("section"); neu.id = "ez-gespraech"; neu.hidden = true; neu.setAttribute("aria-live", "polite"); document.body.appendChild(neu);
  for (const t of ["pointerdown", "pointerup", "keydown", "keyup", "wheel"]) neu.addEventListener(t, (e) => e.stopPropagation());
  neu.addEventListener("click", (e) => { e.stopPropagation(); const b = (e.target as HTMLElement).closest<HTMLElement>("[data-a]");
    if (b && b.dataset.a === "__zu") { schliessen(true); return; }
    if (zeigtWahl()) { if ((e.target as HTMLElement).closest('[data-w="mehr"]')) { mehr(); return; } if (b) waehlen(b.dataset.a!); return; } weiter(); });
  return neu; }
export function schliessen(melden = false): void { const d = document.getElementById("ez-gespraech"); if (d) { d.hidden = true; d.innerHTML = ""; } if (melden && npcJetzt && !npcJetzt.startsWith("lokal:")) dialogZu(); npcJetzt = ""; schlange = []; wahl = null; wartet = false; lokal = null; }
/** Mit wem gerade gesprochen wird: Quest-Id (jori, raban …) oder „lokal:Name“ (Händler) */
export const gespraechMit = (): string => npcJetzt;
export const dialogOffen = (): boolean => { const d = document.getElementById("ez-gespraech"); return !!d && !d.hidden; };
/** Weiter: nächste Aussage, dann die Antworten, sonst schließen */
function weiter(): void { if (wartet) return; if (seite < seiten.length - 1) { seite++; seiteZeigen(); return; } if (schlange.length > 1 || (schlange.length === 1 && wahl)) { schlange.shift(); zeichnen(); return; } schliessen(); }
function waehlen(id: string): void { const a = wahl && wahl.find((x) => x.id === id); if (!a) return;
  if (lokal) { const f = lokal, r = f(a.id); if (r === "zu") { schliessen(); return; } wahl = null; lokal = null; schlange = [{ wer: "Du", text: a.text }, ...r]; zeichnen(); return; } wahl = null; wartet = true; schlange = [{ wer: "Du", text: a.text.replace(/\s*\([^)]*\)\s*$/, "") }]; zeichnen(); antworte(npcJetzt, a.id); }
/** Feste Größe (09.12.): genau so groß und so gelegen wie das ausgeklappte Chatfenster, bei jeder Textlänge gleich; ohne Chat unten in der Mitte (540 × 170) */
function chatMass(): DOMRect | null { const c = document.querySelector<HTMLElement>(".ez-chat"); if (!c || !c.offsetWidth) return null;
  const zu = c.classList.contains("zu"); if (zu) c.classList.remove("zu"); const r = c.getBoundingClientRect(); if (zu) c.classList.add("zu"); return r; }
function lage(): void { const d = document.getElementById("ez-gespraech"); if (!d) return; const r = chatMass();
  if (!r || r.width < 200) { d.classList.remove("imchat"); Object.assign(d.style, { left: "", top: "", width: "", height: "170px", minHeight: "" }); return; }
  d.classList.add("imchat"); Object.assign(d.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: Math.max(r.height, 130) + "px", minHeight: "" }); }
/** Langer Text: in Seiten teilen, an Satzgrenzen (nur wenn ein einzelner Satz nicht passt, an Wortgrenzen); gemessen wird im echten Fenster */
let seiten: string[] = [""], seite = 0, seitenFuer: Zeile | null = null;
function paginieren(t: HTMLElement, text: string): string[] {
  const passt = (x: string) => { t.textContent = x; return t.scrollHeight <= t.clientHeight + 1; };
  if (passt(text)) return [text];
  const saetze = (text.match(/[^.!?…]+[.!?…]+["“”»«)]*\s*|[^.!?…]+$/g) || [text]).map((x) => x.trim()).filter(Boolean), out: string[] = []; let cur = "";
  const anfuegen = (x: string) => { const cand = cur ? cur + " " + x : x; if (passt(cand)) { cur = cand; return true; } return false; };
  for (const satz of saetze) { if (anfuegen(satz)) continue; if (cur) { out.push(cur); cur = ""; } if (anfuegen(satz)) continue;
    for (const w of satz.split(/\s+/)) { if (anfuegen(w)) continue; if (cur) out.push(cur); cur = ""; anfuegen(w); } }
  if (cur) out.push(cur); return out.length ? out : [text]; }
/** die aktuelle Seite und der Hinweis „1/3“ */
function seiteZeigen(): void { const d = document.getElementById("ez-gespraech"), t = d && d.querySelector<HTMLElement>(".text"), n = d && d.querySelector<HTMLElement>(".seiten"); if (!t) return;
  t.textContent = seiten[seite] || ""; if (n) n.textContent = seiten.length > 1 ? `${seite + 1}/${seiten.length}` : ""; }
addEventListener("resize", () => { lage(); if (dialogOffen()) { seitenFuer = null; zeichnen(); } });
function zeichnen(): void {
  const d = kasten(), x = `<button type="button" class="zu" data-a="__zu" aria-label="Gespräch beenden">✕</button>`;
  if (zeigtWahl()) { d.className = "wahl"; d.innerHTML = `<div class="kasten"><div class="antworten">${wahl!.map((a, i) => `<button type="button" data-a="${esc(a.id)}" data-i="${i}"><i>${i + 1}.</i> ${esc(a.text)}</button>`).join("")}</div><div class="fuss"><b class="titel">Wähle eine Antwort</b><em class="seiten"></em><button type="button" class="mehr" data-w="mehr" hidden>Mehr</button></div></div>${x}`; d.hidden = false; lage(); wahlPaginieren(); return; }
  const z = schlange[0]; if (!z) { schliessen(); return; }
  const ich = z.wer === "Du"; d.className = ich ? "ich" : "npc";
  d.innerHTML = `<div class="kasten"><span class="rahmen"><img class="bild" alt=""></span><div class="mitte"><b class="name">${esc(ich ? "Du" : z.wer)}</b><p class="text">${esc(z.text)}</p><div class="fuss"><em class="seiten"></em><span class="weiter">${wartet ? "…" : "Weiter"}</span></div></div></div>${x}`;
  d.hidden = false; lage(); { const t = d.querySelector<HTMLElement>(".text")!; if (seitenFuer !== z) { seiten = paginieren(t, z.text); seite = 0; seitenFuer = z; } seiteZeigen(); }
  const img = d.querySelector(".bild") as HTMLImageElement, wer = z.wer, zeile = z;
  void bildnisFuer(wer, npcJetzt).then((u) => { if (u && schlange[0] === zeile && img.isConnected) img.src = u; }); }
/** Eine Nachricht des Servers aufnehmen: Aussagen hinten an die Schlange, danach die Antworten (oder Ende) */
function aufnehmen(m: Nachricht): void {
  if (m.oeffne === "grotte") window.dispatchEvent(new CustomEvent("ez-grotte-oeffnen")); /* Liam: Fenster der Lichtergrotte (grotte.ts) */
  if (m.dialog) npcJetzt = m.npc;
  if (m.ende && !m.zeilen) { if (!wartet) { schliessen(); return; } }
  const eigene = wartet ? schlange.slice(0, 1) : []; wartet = false;
  /* weiter=true schickt Antwortzeilen und den Dialog (dessen Zeilen schon gezeigt wurden): dann nur die Antwortzeilen */
  const neu = m.zeilen ? m.zeilen : m.dialog ? m.dialog.zeilen : [];
  schlange = [...eigene, ...neu]; wahl = m.dialog && !m.ende ? m.dialog.antworten : null;
  if (!schlange.length && !wahl) { schliessen(); return; } zeichnen(); }
addEventListener("ez-dialog", (e) => aufnehmen((e as CustomEvent).detail as Nachricht));
addEventListener("keydown", (e) => { if (!dialogOffen()) return; if (e.key === "Escape") { schliessen(true); return; }
  if (zeigtWahl()) { if (/^[1-9]$/.test(e.key) && wahl![Number(e.key) - 1]) waehlen(wahl![Number(e.key) - 1].id); else if ((e.key === " " || e.key === "Enter") && wseiten.length > 1) { e.preventDefault(); mehr(); } return; }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); weiter(); } });
