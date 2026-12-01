/*
 * Riftmere – Handel zwischen Spielern im Browser (#65). Der Server führt den Handel (server/src/handel.ts); hier nur Bitten und Anzeige.
 * Schnittstelle für das richtige Fenster der Oberfläche (#71): handelAnfragen(name), handelAnfrageAnnehmen(von), handelAngebot(posten, splitter),
 * handelAnnehmen(), handelAblehnen(); Ereignis „ez-handel“ (detail: Nachricht des Servers: anfrage · offen · zu · fertig · nein) und handelStand().
 * Bis das Fenster da ist: ein schlichtes Arbeitsfenster (unten).
 */
import { handelSenden, chatSystem } from "./welt";
import { inventar } from "./inventar";
import { anzeigeName, handelbar, type Daten } from "../../shared/gegenstaende";
import { grundwert } from "../../shared/laeden";
import { gegenstandMalen, rucksackUebernehmen } from "./rahmen";
import { uz } from "./uimass";
import { aktionsMenue } from "./aktionsmenue";
export interface Posten { g: string; n: number; d?: Daten }
export interface HandelStand { mit: string; stufe: 1 | 2; ich: { posten: Posten[]; splitter: number; ok: boolean }; er: { posten: Posten[]; splitter: number; ok: boolean }; freiIch: number; freiEr: number }
let stand: HandelStand | null = null; const anfragenVon = new Set<string>();
export const handelStand = (): HandelStand | null => stand;
export const handelAnfragen = (name: string): void => handelSenden({ tat: "anfrage", an: name });
export const handelAnfrageAnnehmen = (von: string): void => handelSenden({ tat: "annehmen_anfrage", von });
export const handelAngebot = (posten: Posten[], splitter: number): void => handelSenden({ tat: "angebot", posten, splitter });
export const handelAnnehmen = (): void => handelSenden({ tat: "annehmen" });
export const handelAblehnen = (von?: string): void => handelSenden({ tat: "ablehnen", ...(von ? { von } : {}) });
/** Hat dieser Spieler mich gefragt (und läuft die Anfrage noch)? */
export const hatGefragt = (name: string): boolean => anfragenVon.has(name);
addEventListener("ez-handel", (e) => { const m = (e as CustomEvent).detail as { tat: string; von?: string; grund?: string } & HandelStand;
  if (m.tat === "anfrage" && m.von) { const v = m.von; anfragenVon.add(v); setTimeout(() => anfragenVon.delete(v), 30_000); chatSystem(`${v} möchte mit dir handeln. (Lange drücken → „Handeln“)`); }
  else if (m.tat === "offen") { stand = { mit: m.mit, stufe: m.stufe, ich: m.ich, er: m.er, freiIch: m.freiIch, freiEr: m.freiEr }; anfragenVon.delete(m.mit); fensterZeigen(); }
  else if (m.tat === "zu" || m.tat === "fertig") { stand = null; fensterZu(); } });

/* ───── Handelsfenster (#71, Vorbild OSRS, Wunsch des Nutzers 01.12.) ─────
 * Schritt 1: links dein Angebot, rechts das des anderen (je mit Wert in Splittern), dazwischen freie Plätze, Annehmen/Ablehnen und der Stand.
 * Dein Rucksack ist das normale Seitenfenster – gesperrt geöffnet, solange gehandelt wird (rahmen.ts rucksackUebernehmen): antippen bietet 1 Stück an
 * (Stapel und Splitter: Menge wählen), lange drücken/Rechtsklick: 1 · 5 · 10 · Alle · Anzahl …; im eigenen Angebot antippen nimmt zurück.
 * Schritt 2: Zusammenfassung „Du gibst“ / „Du bekommst“. Fächer haben eine feste Größe, egal wie viel drin ist. */
let el: HTMLElement | null = null;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const wert = (p: Posten[], s: number) => p.reduce((a, x) => a + (grundwert(x.g) || 0) * x.n, 0) + s;
const zahl = (n: number) => n.toLocaleString("de-DE");
function fensterZu(): void { if (el) el.remove(); el = null; removeEventListener("keydown", tasten, true); removeEventListener("resize", lage); rucksackUebernehmen(null); }
const tasten = (e: KeyboardEvent) => { if (e.key === "Escape" && el) { e.stopPropagation(); handelAblehnen(); } };
/** Lage: rechts neben dem (gesperrten) Rucksack bis vor die rechte Leiste */
function lage(): void { if (!el) return; const t = document.getElementById("ez-rucksacktab")?.getBoundingClientRect();
  if (document.body.classList.contains("hud-rechts") && t && t.width && !el.classList.contains("zwei")) { /* Leisten rechts: Handel links neben dem Rucksack, unter dem Chat bis unten */
    const c = document.querySelector(".ez-chat")?.getBoundingClientRect(), ob = Math.max(t.top, c && c.width && c.left < t.left ? c.bottom + 8 : 0), rechts = t.left - 10, b = Math.min(560, rechts - 10);
    const z = uz(); Object.assign(el.style, { left: `${(rechts - b) / z}px`, width: `${b / z}px`, top: `${ob / z}px`, height: `${(t.bottom - ob) / z}px`, transform: "none" }); return; }
  const r = document.getElementById("ez-leiste-r")?.getBoundingClientRect();
  const links = t && t.width ? t.right + 10 : 80, rechts = (r && r.width && r.left > links ? r.left : innerWidth - 8) - 10, b = Math.min(560, rechts - links);
  el.style.left = `${Math.round(links + (rechts - links - b) / 2)}px`; el.style.width = `${Math.round(b)}px`; el.style.top = ""; el.style.height = ""; el.style.transform = ""; }
/** Ein Fach mit fester Größe: Bild, Menge */
const fach = (g: string, n: number, d: Daten | undefined, attr: string) => `<button type="button" class="hfach" ${attr} title="${esc(anzeigeName(g, d))}"><canvas width="64" height="64" data-bild="${g}"></canvas>${n > 1 ? `<b>${zahl(n)}</b>` : ""}</button>`;
function fensterZeigen(): void { const S = stand; if (!S) return;
  if (!el) { el = document.createElement("div"); el.className = "ez-handel"; el.setAttribute("role", "dialog"); document.body.appendChild(el); stil(); addEventListener("keydown", tasten, true); addEventListener("resize", lage);
    for (const t of ["pointerdown", "keydown", "keyup", "wheel"]) el.addEventListener(t, (e) => e.stopPropagation()); }
  const inv = inventar(), daten = inv.daten || [], zwei = S.stufe === 2;
  const gleich = (a?: Daten, b?: Daten) => JSON.stringify(a || null) === JSON.stringify(b || null);
  const angeboten = (g: string, d?: Daten) => S.ich.posten.filter((q) => q.g === g && gleich(q.d, d)).reduce((a, q) => a + q.n, 0);
  const fachVon = (wo: string) => { const i = Number(wo.slice(1)); return { g: inv.rucksack[i], n: (inv.anzahl || [])[i] || 1, d: daten[i], i }; };
  const splitterGesamt = inv.rucksack.reduce((a, g, i) => a + (g === "splitter" ? (inv.anzahl || [])[i] || 1 : 0), 0);
  const rest = (x: { g: string; n: number; d?: Daten }) => (x.g === "splitter" ? splitterGesamt - S.ich.splitter : x.n - angeboten(x.g, x.d));
  const seite = (wer: string, p: Posten[], s: number, ok: boolean, eigen: boolean) => `<section class="hseite${ok ? " ok" : ""}"><header><b>${wer}</b><small>◆ ${zahl(wert(p, s))}</small></header>
    <div class="hfaecher">${s ? fach("splitter", s, undefined, eigen ? `data-weg="splitter"` : "") : ""}${p.map((x, k) => fach(x.g, x.n, x.d, eigen ? `data-weg="${k}"` : "")).join("")}${!p.length && !s ? `<p class="hleer">${eigen ? "Tippe im Rucksack auf etwas." : "Noch nichts."}</p>` : ""}</div></section>`;
  const standText = S.ich.ok && S.er.ok ? "" : S.ich.ok ? `Warte auf ${esc(S.mit)} …` : S.er.ok ? `${esc(S.mit)} hat angenommen.` : "";
  const liste = (p: Posten[], s: number) => [...(s ? [`<li>${fach("splitter", 1, undefined, "")}<span>${zahl(s)} Splitter</span></li>`] : []), ...p.map((x) => `<li>${fach(x.g, 1, x.d, "")}<span>${x.n > 1 ? zahl(x.n) + " × " : ""}${esc(anzeigeName(x.g, x.d))}</span></li>`)].join("") || `<li class="hleer">nichts</li>`;
  const mitte = (oben: string) => `<div class="hmitte"><p class="hinfo">${oben}</p><button type="button" class="ja"${S.ich.ok ? " disabled" : ""}>Annehmen</button><button type="button" class="nein">Ablehnen</button><p class="hstand">${standText}</p></div>`;
  el.classList.toggle("zwei", zwei);
  el.innerHTML = `<div class="hkopf"><b>Handel mit ${esc(S.mit)}${zwei ? " – Zusammenfassung" : ""}</b><button type="button" class="hzu nein" aria-label="Ablehnen und schließen">✕</button></div><div class="hrumpf">`
    + (zwei ? `<section class="hseite${S.ich.ok ? " ok" : ""}"><header><b>Du gibst</b><small>◆ ${zahl(wert(S.ich.posten, S.ich.splitter))}</small></header><ul>${liste(S.ich.posten, S.ich.splitter)}</ul></section>
        ${mitte("Prüfe genau, was du bekommst.")}<section class="hseite${S.er.ok ? " ok" : ""}"><header><b>Du bekommst</b><small>◆ ${zahl(wert(S.er.posten, S.er.splitter))}</small></header><ul>${liste(S.er.posten, S.er.splitter)}</ul></section>`
      : `${seite("Dein Angebot", S.ich.posten, S.ich.splitter, S.ich.ok, true)}${mitte(`${esc(S.mit)} hat ${S.freiEr} freie Plätze`)}${seite(`${esc(S.mit)} bietet`, S.er.posten, S.er.splitter, S.er.ok, false)}`) + `</div>`;
  el.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]").forEach((c) => gegenstandMalen(c, c.dataset.bild!));
  const neu = (p: Posten[], s: number) => handelAngebot(p, s);
  const dazu = (x: { g: string; n: number; d?: Daten }, n: number) => { if (x.g === "splitter") { neu(S.ich.posten, Math.min(splitterGesamt, S.ich.splitter + n)); return; }
    const k = Math.max(0, Math.min(n, rest(x))); if (!k) return; const p = S.ich.posten.map((q) => ({ ...q })), da = p.find((q) => q.g === x.g && gleich(q.d, x.d));
    if (da) da.n += k; else p.push({ g: x.g, n: k, ...(x.d ? { d: x.d } : {}) }); neu(p, S.ich.splitter); };
  const weg = (key: string, n: number) => { if (key === "splitter") { neu(S.ich.posten, Math.max(0, S.ich.splitter - n)); return; } const p = S.ich.posten.map((q) => ({ ...q })), q = p[Number(key)]; if (!q) return; q.n -= Math.min(n, q.n); neu(p.filter((r) => r.n > 0), S.ich.splitter); };
  const anzahl = (t: string, f: (n: number) => void) => { const v = window.prompt(t); const n = Math.floor(Number(String(v || "").replace(/\./g, "")) || 0); if (n > 0) f(n); };
  const menge = (px: number, py: number, kopf: string, f: (n: number) => void, alle: number, sym: string) => aktionsMenue(px, py, [{ kopf, aktionen: [1, 5, 10].filter((n) => n < alle).map((n) => ({ text: `${n}`, sym, tat: () => f(n) }))
    .concat([{ text: `Alle (${zahl(alle)})`, sym, tat: () => f(alle) }, { text: "Anzahl …", sym: "✎", tat: () => setTimeout(() => anzahl(`${kopf}: wie viele?`, f), 0) }]) }]);
  /* Rucksack: gesperrt geöffnet, Antippen bietet an */
  if (!zwei) rucksackUebernehmen({ titel: "Handel – antippen zum Anbieten",
    klasse: (wo) => { const x = fachVon(wo); if (!x.g) return ""; if (!handelbar(x.g, x.d)) return "aus"; return rest(x) <= 0 ? "imhandel" : ""; },
    klick: (wo, _g, px, py, lang) => { const x = fachVon(wo); if (!x.g) return; if (!handelbar(x.g, x.d)) { chatSystem(`${anzeigeName(x.g, x.d)} kann man nicht handeln.`); return; } const r = rest(x); if (r <= 0) return;
      if (lang || r > 1) menge(px, py, `${anzeigeName(x.g, x.d)} anbieten`, (n) => dazu(x, n), r, "＋"); else dazu(x, 1); } });
  else rucksackUebernehmen(null);
  if (!zwei) el.querySelectorAll<HTMLButtonElement>("[data-weg]").forEach((b) => { const key = b.dataset.weg!, n = key === "splitter" ? S.ich.splitter : (S.ich.posten[Number(key)] || { n: 0 }).n;
    b.onclick = (e) => { if (n > 1) menge(e.clientX, e.clientY, "Zurücknehmen", (k) => weg(key, k), n, "－"); else weg(key, 1); }; });
  el.querySelectorAll<HTMLButtonElement>(".ja").forEach((b) => b.onclick = () => handelAnnehmen()); el.querySelectorAll<HTMLButtonElement>(".nein").forEach((b) => b.onclick = () => handelAblehnen());
  lage(); }

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
.ez-handel{--f:8px;--z:40px;position:fixed;top:50%;transform:translateY(-50%);z-index:80;max-height:calc(100vh - 16px);box-sizing:border-box;display:flex;flex-direction:column;padding:8px 10px 10px;background:#c99a3c;clip-path:polygon(var(--f) 0,calc(100% - var(--f)) 0,100% var(--f),100% calc(100% - var(--f)),calc(100% - var(--f)) 100%,var(--f) 100%,0 calc(100% - var(--f)),0 var(--f));isolation:isolate;color:#f3e6c4;font:11.5px/1.3 Inter,sans-serif}
.ez-handel::before{content:"";position:absolute;inset:1.5px;z-index:-1;background:linear-gradient(#2a2014,#15100a);clip-path:inherit}
.ez-handel .hkopf{display:flex;align-items:center;justify-content:center;position:relative;padding-bottom:5px;margin-bottom:6px;border-bottom:1px solid #5a4528}
.ez-handel .hkopf b{font:700 13px Cinzel,Georgia,serif;letter-spacing:.05em;color:#ffe7b0} .ez-handel .hzu{position:absolute;right:0;top:-2px;width:22px;height:22px;padding:0;border-radius:50%;border:1.5px solid #c99a3c;background:#1a120a;color:#ffe7b0;font-size:11px;cursor:pointer}
.ez-handel .hrumpf{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 96px minmax(0,1fr);gap:6px}
.ez-handel .hseite{min-height:0;display:flex;flex-direction:column;border:1px solid #5a4528;border-radius:4px;background:rgba(0,0,0,.22);padding:5px}
.ez-handel .hseite.ok{border-color:#5fd06a;box-shadow:inset 0 0 0 1px #5fd06a,0 0 8px rgba(95,208,106,.3)}
.ez-handel header{display:grid;justify-items:center;margin-bottom:4px} .ez-handel header b{font:700 11px Cinzel,Georgia,serif;color:#ffe7b0;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .ez-handel header small{color:#c9a24f;font-size:10.5px;white-space:nowrap}
.ez-handel .hfaecher{flex:1;min-height:calc(var(--z) * 2 + 4px);overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,var(--z));grid-auto-rows:var(--z);gap:4px;align-content:start}
.ez-handel .hfach{position:relative;width:var(--z);height:var(--z);padding:0;border:1px solid #4a3a22;border-radius:4px;background:radial-gradient(#2e2416,#140e08);cursor:pointer;display:grid;place-items:center}
.ez-handel .hfach canvas,.ez-handel .hfach img{width:80%;height:80%;object-fit:contain} .ez-handel .hfach b{position:absolute;left:2px;top:0;font:700 9.5px Inter,sans-serif;color:#ffe066;text-shadow:0 1px 2px #000}
.ez-handel .hfach:hover{border-color:#c99a3c}
.ez-handel .hleer{grid-column:1/-1;margin:6px 2px;color:#9c8a66;font-size:10.5px;text-align:center}
.ez-handel .hmitte{display:flex;flex-direction:column;justify-content:center;gap:6px;text-align:center}
.ez-handel .hinfo{margin:0;padding:4px;border:1px solid #4a3a22;border-radius:4px;background:#120d08;color:#e9cf8e;font-size:10.5px}
.ez-handel .ja,.ez-handel .hmitte .nein{padding:5px 4px;font:700 11px Cinzel,Georgia,serif;letter-spacing:.04em;border-radius:3px;cursor:pointer}
.ez-handel .ja{color:#d8ffd8;background:linear-gradient(#2f6a32,#1b3f1d);border:1px solid #5fd06a} .ez-handel .ja:disabled{opacity:.5;cursor:default}
.ez-handel .hmitte .nein{color:#ffd8d0;background:linear-gradient(#7a2a20,#4a1510);border:1px solid #d05a48}
.ez-handel .hstand{margin:0;min-height:1.3em;color:#8fe39a;font-size:10.5px}
.ez-handel ul{list-style:none;margin:0;padding:0;overflow-y:auto;max-height:calc(var(--z) * 3 + 12px);display:grid;gap:3px} .ez-handel li{display:flex;align-items:center;gap:6px;font-size:11px} .ez-handel li .hfach{--z:26px;flex:none;cursor:default} .ez-handel li span{min-width:0}
`; document.head.appendChild(s); }
