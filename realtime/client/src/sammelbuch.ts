/*
 * Riftmere – das Sammelbuch (Entscheidungen des Nutzers 02.12.: wie das Collection Log in OSRS; Daten: Systeme, shared/sammelbuch.ts, Migration 058).
 *  – Großes Fenster in der Mitte: oben Gesamtfortschritt und Reiter (Bosse · Gegner · Quests · Pets), links die Seiten mit „hat / von“,
 *    rechts die Plätze als Raster. Gesammeltes in Farbe, Fehlendes grau mit lesbarem Namen. Antippen zeigt unten Datum und Anzahl.
 *  – Boss-Seiten zeigen oben Siege, Bestzeit und den ersten Sieg. Altbestand (am: null): „schon vorher besessen“.
 *  – Nur das eigene Buch; beim Öffnen frisch geladen (der Server bucht alle 30 s). Ohne Daten (Gast, Migration fehlt): nur die leeren Plätze.
 */
import { SAMMEL_SEITEN, SAMMEL_PETS, sammelFortschritt, type SammelbuchDaten } from "../../shared/sammelbuch";
import { GEGENSTAENDE } from "../../shared/gegenstaende";
import { PETS } from "../../shared/pets";
import { QUESTS } from "../../shared/quests";
import { kontoRpc } from "./konto";

type Reiter = "bosse" | "gegner" | "quests" | "pets";
const LEER: SammelbuchDaten = { drops: [], pets: [], bosse: [], quests: [] };
let daten: SammelbuchDaten = LEER, hinweis = "", reiter: Reiter = "bosse", seite = "", wahl = "";
const esc = (t: string) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const zahl = (n: number) => n.toLocaleString("de-DE");
const datum = (am: string | null | undefined) => am ? new Date(am).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : "";
const zeit = (s: number | null | undefined) => s == null ? "–" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const bildUrl = (b: string | undefined) => b ? "../" + b : "";
const BOSS_SEITEN = SAMMEL_SEITEN.filter((s) => s.boss), GEGNER_SEITEN = SAMMEL_SEITEN.filter((s) => !s.boss);
/** Namen, die auf mehreren Seiten vorkommen (verschiedene Gegner gleichen Namens): dort steht die Stufe dabei */
const DOPPELT = new Set(SAMMEL_SEITEN.map((s) => s.name).filter((n, i, a) => a.indexOf(n) !== i));
const zuWahl: Record<Reiter, string> = { bosse: BOSS_SEITEN[0]?.id || "", gegner: GEGNER_SEITEN[0]?.id || "", quests: "", pets: "" };

/** Öffnet das Sammelbuch (lädt den Stand frisch) */
export async function sammelbuchFenster(): Promise<void> {
  zeichnen();
  try { const d = await kontoRpc<SammelbuchDaten | null>("rpg_sammelbuch"); daten = { ...LEER, ...(d || {}) }; hinweis = ""; }
  catch (e) { daten = LEER; hinweis = /Konto/.test(String((e as Error).message)) ? "Das Sammelbuch gibt es mit Konto." : "Dein Stand lässt sich gerade nicht laden – hier siehst du, was es zu sammeln gibt."; }
  if (document.getElementById("ez-sammelbuch")) zeichnen();
}
function zu(): void { document.getElementById("ez-sammelbuch")?.remove(); removeEventListener("keydown", taste, true); }
function taste(e: KeyboardEvent): void { if (e.key === "Escape") { e.stopPropagation(); zu(); } }

function zeichnen(): void { stil();
  let el = document.getElementById("ez-sammelbuch");
  if (!el) { el = document.createElement("div"); el.id = "ez-sammelbuch"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Sammelbuch"); document.body.appendChild(el);
    for (const t of ["pointerdown", "keydown", "wheel"]) el.addEventListener(t, (e) => { e.stopPropagation(); if (t === "pointerdown" && e.target === el) zu(); });
    el.addEventListener("click", klick); addEventListener("keydown", taste, true); }
  const F = sammelFortschritt(daten), hatDrop = new Map(daten.drops.map((d) => [d.g, d])), hatPet = new Map(daten.pets.map((p) => [p.id, p]));
  const questFertig = new Map(daten.quests.map((q) => [q.quest, q])), questListe = QUESTS.filter((q) => !q.einsteiger);
  const anteil = (h: number, v: number) => `<em class="${v && h >= v ? "voll" : h ? "teil" : ""}">${h} / ${v}</em>`;
  /* je Reiter jeder Gegenstand einmal (er kann auf mehreren Seiten stehen) */
  const summe = (L: typeof SAMMEL_SEITEN) => { const alle = new Set(L.flatMap((s) => s.plaetze)); return [[...alle].filter((g) => hatDrop.has(g)).length, alle.size]; };
  const B = summe(BOSS_SEITEN), G = summe(GEGNER_SEITEN), Q = [questListe.filter((q) => questFertig.has(q.id)).length, questListe.length];
  const reiterK = ([["bosse", "Bosse", B], ["gegner", "Gegner", G], ["quests", "Quests", Q], ["pets", "Pets", F.pets]] as [Reiter, string, number[]][])
    .map(([k, n, [h, v]]) => `<button type="button" class="sbr${reiter === k ? " an" : ""}" data-r="${k}">${n} ${anteil(h, v)}</button>`).join("");
  let links = "", rechts = "";
  if (reiter === "bosse" || reiter === "gegner") {
    const L = reiter === "bosse" ? BOSS_SEITEN : GEGNER_SEITEN; if (!L.some((s) => s.id === seite)) seite = zuWahl[reiter];
    links = `<ul class="sbseiten">${L.map((s) => { const [h, v] = F.seiten[s.id]; return `<li><button type="button" class="${s.id === seite ? "an" : ""}${h >= v ? " voll" : ""}" data-s="${s.id}"><span>${esc(s.name)}${DOPPELT.has(s.name) ? ` <small>St. ${s.stufe}</small>` : ""}</span>${anteil(h, v)}</button></li>`; }).join("")}</ul>`;
    const S = L.find((s) => s.id === seite);
    if (S) { const bo = daten.bosse.find((b) => b.boss === S.id), [h, v] = F.seiten[S.id];
      const kopf = S.boss ? `<div class="sbwerte"><span>Siege <b>${zahl(bo ? bo.siege : 0)}</b></span><span>Bestzeit <b>${zeit(bo && bo.bestzeit)}</b></span><span>Erster Sieg <b>${bo ? datum(bo.am) || "–" : "–"}</b></span></div>`
        : `<div class="sbwerte"><span>Stufe <b>${S.stufe}</b></span></div>`;
      rechts = `<h3>${esc(S.name)} ${anteil(h, v)}</h3>${kopf}<div class="sbraster">${S.plaetze.map((g) => platz(g, GEGENSTAENDE[g]?.name || g, bildUrl(GEGENSTAENDE[g]?.bild), hatDrop.get(g))).join("")}</div>`; }
  } else if (reiter === "pets") {
    rechts = `<h3>Pets ${anteil(F.pets[0], F.pets[1])}</h3><div class="sbraster">${SAMMEL_PETS.map((id) => platz("pet:" + id, PETS[id]?.name || id, bildUrl(PETS[id]?.bild), hatPet.get(id))).join("")}</div>`;
  } else {
    rechts = `<h3>Quests ${anteil(Q[0], Q[1])}</h3><ul class="sbquests">${questListe.map((q) => { const f = questFertig.get(q.id);
      return `<li class="${f ? "hat" : ""}"><i aria-hidden="true">${f ? "✔" : ""}</i><span>${esc(q.titel)}</span><small>${f ? (f.am ? datum(f.am) : "erledigt") : ""}</small></li>`; }).join("")}</ul>`;
  }
  const info = infoZeile(hatDrop, hatPet);
  el.innerHTML = `<div class="sbkasten${links ? "" : " eins"}"><header><h2>Sammelbuch</h2><span class="sbges">Gesammelt ${anteil(F.gesamt[0], F.gesamt[1])}</span><button type="button" class="sbzu" aria-label="Schließen">✕</button></header>
    <nav class="sbreiter">${reiterK}</nav>${hinweis ? `<p class="sbhinweis">${esc(hinweis)}</p>` : ""}
    <div class="sbinhalt">${links ? `<div class="sblinks">${links}</div>` : ""}<div class="sbrechts">${rechts}</div></div><footer class="sbinfo">${info}</footer></div>`;
}
/** Ein Platz: Bild (grau, wenn noch nicht gefunden) und darunter der Name */
function platz(k: string, name: string, bild: string, hat?: { am: string | null; anzahl?: number }): string {
  return `<button type="button" class="sbplatz${hat ? " hat" : ""}${wahl === k ? " an" : ""}" data-p="${esc(k)}" title="${esc(name)}">${bild ? `<img src="${bild}" alt="" draggable="false" loading="lazy">` : `<i></i>`}${hat && (hat.anzahl || 0) > 1 ? `<em>${zahl(hat.anzahl!)}</em>` : ""}<small>${esc(name)}</small></button>`; }
function infoZeile(hatDrop: Map<string, { am: string | null; anzahl: number }>, hatPet: Map<string, { am: string | null }>): string {
  if (!wahl) return `<span class="leise">Platz antippen für Einzelheiten.</span>`;
  const pet = wahl.startsWith("pet:"), id = pet ? wahl.slice(4) : wahl, name = pet ? PETS[id]?.name || id : GEGENSTAENDE[id]?.name || id, h: { am: string | null; anzahl?: number } | undefined = pet ? hatPet.get(id) : hatDrop.get(id);
  if (!h) return `<b>${esc(name)}</b> · noch nicht gefunden`;
  return `<b>${esc(name)}</b> · ${h.am ? `zuerst gefunden am ${datum(h.am)}` : "schon vorher besessen"}${"anzahl" in h && h.anzahl ? ` · ${zahl(h.anzahl)}× gefallen` : ""}`; }
function klick(e: Event): void { const t = e.target as HTMLElement; e.stopPropagation();
  if (t.closest(".sbzu")) { zu(); return; }
  const r = t.closest<HTMLElement>("[data-r]"); if (r) { reiter = r.dataset.r as Reiter; wahl = ""; seite = zuWahl[reiter]; zeichnen(); return; }
  const s = t.closest<HTMLElement>("[data-s]"); if (s) { seite = s.dataset.s!; zuWahl[reiter] = seite; wahl = ""; const lst = document.querySelector("#ez-sammelbuch .sblinks"), top = lst ? lst.scrollTop : 0; zeichnen(); const l2 = document.querySelector("#ez-sammelbuch .sblinks"); if (l2) l2.scrollTop = top; return; }
  const p = t.closest<HTMLElement>("[data-p]"); if (p) { wahl = wahl === p.dataset.p ? "" : p.dataset.p!; const lst = document.querySelector("#ez-sammelbuch .sblinks"), top = lst ? lst.scrollTop : 0; zeichnen(); const l2 = document.querySelector("#ez-sammelbuch .sblinks"); if (l2) l2.scrollTop = top; } }

let stilDa = false;
function stil(): void { if (stilDa) return; stilDa = true; const s = document.createElement("style"); s.textContent = `
#ez-sammelbuch{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(8,6,4,.5)}
#ez-sammelbuch .sbkasten{zoom:var(--uz,1);width:min(780px,calc(100vw / var(--uz,1) - 24px));height:min(560px,calc(100vh / var(--uz,1) - 20px));display:flex;flex-direction:column;box-sizing:border-box;padding:10px 12px;background:linear-gradient(#2a2016,#140e09);border:1.5px solid #c99a3c;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.7);color:#f3e3b5;font:13px/1.35 Inter,sans-serif}
#ez-sammelbuch header{display:flex;align-items:center;gap:12px} #ez-sammelbuch h2{margin:0;font:600 18px Cinzel,Georgia,serif;color:#ffe7b0;letter-spacing:.04em}
#ez-sammelbuch .sbges{margin-left:auto;color:#b9a57c;font-size:12.5px} #ez-sammelbuch .sbzu{width:28px;height:28px;border-radius:50%;border:1.5px solid #c99a3c;background:#1a120a;color:#f0d48a;cursor:pointer;padding:0}
#ez-sammelbuch em{font-style:normal;font-weight:700;color:#cdb98a} #ez-sammelbuch em.teil{color:#ffcf6a} #ez-sammelbuch em.voll{color:#8fe07a}
#ez-sammelbuch .sbreiter{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:8px 0 6px}
#ez-sammelbuch .sbr{padding:6px 4px;border-radius:7px;border:1.5px solid #6d5632;background:#1a140d;color:#a8946a;font:600 12.5px Cinzel,Georgia,serif;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ez-sammelbuch .sbr.an{border-color:#c99a3c;background:linear-gradient(#3a2e1c,#2a2014);color:#ffe7b0} #ez-sammelbuch .sbr em{font-family:Inter,sans-serif;font-size:11px;margin-left:3px}
#ez-sammelbuch .sbhinweis{margin:0 0 6px;padding:5px 8px;border-radius:6px;background:rgba(201,154,60,.12);color:#e8d6a8;font-size:12px}
#ez-sammelbuch .sbinhalt{flex:1;display:grid;grid-template-columns:190px minmax(0,1fr);gap:10px;min-height:0} #ez-sammelbuch .eins .sbinhalt{grid-template-columns:minmax(0,1fr)}
#ez-sammelbuch .sblinks,#ez-sammelbuch .sbrechts{min-height:0;overflow-y:auto;overscroll-behavior:contain;border:1px solid #4a3c26;border-radius:8px;background:rgba(10,8,6,.45)}
#ez-sammelbuch .sbseiten{list-style:none;margin:0;padding:4px} #ez-sammelbuch .sbseiten button{display:flex;align-items:center;gap:6px;width:100%;padding:6px 7px;border:0;border-radius:5px;background:none;color:#d8c69a;font:600 12.5px Inter,sans-serif;text-align:left;cursor:pointer}
#ez-sammelbuch .sbseiten button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} #ez-sammelbuch .sbseiten button em{font-size:11px} #ez-sammelbuch .sbseiten small{color:#8a7a5a;font-weight:400;font-size:11px}
#ez-sammelbuch .sbseiten button.voll span{color:#a8e090} #ez-sammelbuch .sbseiten button.an{background:linear-gradient(90deg,rgba(201,154,60,.3),rgba(201,154,60,.08));color:#fff3cf}
#ez-sammelbuch .sbrechts{padding:8px 10px} #ez-sammelbuch h3{margin:0 0 4px;font:600 15px Cinzel,Georgia,serif;color:#ffe7b0} #ez-sammelbuch h3 em{font:700 12px Inter,sans-serif;margin-left:6px}
#ez-sammelbuch .sbwerte{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 8px;color:#b9a57c;font-size:12px} #ez-sammelbuch .sbwerte b{color:#fff3cf}
#ez-sammelbuch .sbraster{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px}
#ez-sammelbuch .sbplatz{position:relative;display:grid;justify-items:center;gap:2px;padding:5px 3px 4px;border-radius:7px;border:1.5px solid #3e3220;background:#17120c;color:#7d7462;cursor:pointer;font:inherit;min-width:0}
#ez-sammelbuch .sbplatz img,#ez-sammelbuch .sbplatz i{width:44px;height:44px;object-fit:contain;display:block} #ez-sammelbuch .sbplatz:not(.hat) img{filter:grayscale(1) brightness(.55);opacity:.55}
#ez-sammelbuch .sbplatz small{max-width:100%;font-size:10.5px;line-height:1.15;text-align:center;overflow-wrap:anywhere;hyphens:auto;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#ez-sammelbuch .sbplatz.hat{border-color:#8a6a3a;background:radial-gradient(#2c2218,#120d08);color:#f3e3b5} #ez-sammelbuch .sbplatz.an{border-color:#ffd36a;box-shadow:0 0 8px rgba(255,211,106,.4)}
#ez-sammelbuch .sbplatz em{position:absolute;left:5px;top:3px;font:700 11px Inter,sans-serif;color:#ffe26a;text-shadow:0 1px 2px #000}
#ez-sammelbuch .sbquests{list-style:none;margin:0;padding:0;display:grid;gap:3px} #ez-sammelbuch .sbquests li{display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:5px;color:#7d7462}
#ez-sammelbuch .sbquests li.hat{color:#f3e3b5;background:rgba(143,224,122,.06)} #ez-sammelbuch .sbquests i{width:16px;font-style:normal;color:#8fe07a;text-align:center} #ez-sammelbuch .sbquests span{flex:1;min-width:0} #ez-sammelbuch .sbquests small{color:#b9a57c}
#ez-sammelbuch .sbinfo{margin-top:6px;min-height:20px;font-size:12.5px;color:#e8d6a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} #ez-sammelbuch .sbinfo .leise{color:#8a7a5a}
@media (max-height:500px){#ez-sammelbuch .sbinhalt{grid-template-columns:160px minmax(0,1fr)} #ez-sammelbuch .sbraster{grid-template-columns:repeat(auto-fill,minmax(64px,1fr))} #ez-sammelbuch .sbplatz img,#ez-sammelbuch .sbplatz i{width:36px;height:36px} #ez-sammelbuch .sbreiter{margin:6px 0 4px}}
`; document.head.appendChild(s); }
