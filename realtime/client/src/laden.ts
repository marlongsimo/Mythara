/*
 * Mythara – Ladenfenster der Händler am Marktplatz (shared/laeden.ts): ein Pergament in der Bildschirmmitte mit dem Namen des Ladens und den Waren als Raster.
 * Kurz antippen = untersuchen. Lange drücken / Rechtsklick = Aktionsmenü: „Kaufen“, „Untersuchen“. Rechts der Rucksack zum Verkaufen (#87) (seit 25.11.2026 – vorher kaufte schon das Antippen). Bezahlt wird mit Splittern; der Server prüft Preis, Nähe und Platz.
 */
import { LAEDEN, LadenId, WAEHRUNG, ankaufPreis } from "../../shared/laeden";
import { GEGENSTAENDE, SELTENHEITEN, RUCKSACK_PLAETZE } from "../../shared/gegenstaende";
import { tafelZeigen, chatSystem } from "./welt";
import { tippEinmal } from "./einsteigertipps";
import { inventar, kaufenBitten, verkaufenBitten } from "./inventar";
import { gegenstandMalen, gegenstandUntersuchen, rucksackUebernehmen } from "./rahmen";
import { aktionsMenue, langDruecken } from "./aktionsmenue";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** Splitter im Rucksack */
const geld = (): number => { const i = inventar(); return i.rucksack.reduce((n, g, k) => n + (g === WAEHRUNG ? (i.anzahl || [])[k] || 1 : 0), 0); };
let offen: LadenId | null = null;
export const ladenOffen = (): LadenId | null => offen;
function kaufen(id: LadenId, g: string): void { const w = LAEDEN[id].waren.find((x) => x.g === g); if (!w) return;
  if (geld() < w.preis) { chatSystem(`Dafür fehlen dir ${w.preis - geld()} Splitter.`); return; }
  if (!kaufenBitten(id, g)) chatSystem("Einkaufen geht mit Konto (Menü → Anmelden)."); }
/* Verkaufen (#87): Rucksack neben den Waren. Antippen = Preis zeigen (oder „Kauft er nicht“), lange drücken = „Verkaufen“ mit Menge */
let xWert = (() => { try { return Math.max(1, Number(localStorage.getItem("ez_laden_x")) || 10); } catch { return 10; } })();
/** #208: eigene Anzahl im Ladenfenster eingeben statt mit prompt() – das gibt es in der Desktop-App (Electron) nicht (Zifferntastatur auf dem Handy; Enter/OK übernimmt, Esc bricht ab) */
let xFragen: (dann: (z: number) => void) => void = () => { /* Laden zu */ };
function verkaufen(id: LadenId, i: number, n: number | "x"): void {
  if (n === "x") { xFragen((z) => verkaufen(id, i, z)); return; }
  if (!verkaufenBitten(id, i, n)) chatSystem("Verkaufen geht mit Konto (Menü → Anmelden)."); }
/** Den Laden in der Bildschirmmitte zeigen */
export function ladenZeigen(id: LadenId): void {
  tippEinmal("laden"); const L = LAEDEN[id]; offen = id; let aus = () => { /* abmelden */ };
  const vorname = L.haendler.split(" ")[0];
  const f = tafelZeigen("laden", `<h2>${esc(L.name)}</h2><p class="lspruch">${esc(L.spruch)}</p><div class="zier"></div>
    <div class="lkopf"><span>${esc(L.haendler)}</span><b class="lgeld">◆ <i>${geld()}</i> Splitter</b></div>
    <div class="lkoerper"><div class="lraster">${L.waren.map((w) => { const G = GEGENSTAENDE[w.g], S = SELTENHEITEN[G.seltenheit];
      return `<button type="button" class="lware s-${G.seltenheit}" data-g="${w.g}" title="${esc(G.name)} – ${w.preis} Splitter (antippen: untersuchen · lang drücken: kaufen)"><canvas width="96" height="96" data-bild="${w.g}"></canvas>
        <span class="lname" style="color:${S.farbe}">${esc(G.name)}</span><span class="lpreis${geld() < w.preis ? " zuteuer" : ""}">◆ ${w.preis}</span></button>`; }).join("")}</div>
    </div>
    <p class="lpreiszeile" aria-live="polite">Tippe rechts im Rucksack auf einen Gegenstand: ${esc(vorname)} sagt dir, was er zahlt.</p>
    <form class="lxein" hidden><label>Wie viele verkaufen? <input class="lxzahl" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="9" autocomplete="off" enterkeyhint="done"></label><button type="submit" class="lxok">OK</button></form>`, () => { offen = null; xFragen = () => { /* Laden zu */ }; aus(); rucksackUebernehmen(null); const k = document.getElementById("ez-konto"); if (k) { k.classList.remove("mitrucksack"); k.style.paddingRight = ""; k.style.removeProperty("--rs"); } removeEventListener("resize", lageRs); removeEventListener("ez-massneu", lageRs); });
  { const form = f.querySelector(".lxein") as HTMLFormElement, feld = form.querySelector(".lxzahl") as HTMLInputElement; let danach: ((z: number) => void) | null = null;
    const zu = () => { form.hidden = true; danach = null; };
    xFragen = (dann) => { danach = dann; feld.value = String(xWert); form.hidden = false; feld.focus(); feld.select(); };
    feld.addEventListener("input", () => { const z = feld.value.replace(/[^\d]/g, ""); if (z !== feld.value) feld.value = z; });
    feld.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); zu(); } }); /* Tasten gehören dem Feld, nicht dem Spiel */
    form.addEventListener("click", (e) => e.stopPropagation());
    form.addEventListener("submit", (e) => { e.preventDefault(); const z = Math.min(999_999_999, Math.floor(Number(feld.value))); if (!(z >= 1)) { feld.focus(); return; }
      xWert = z; try { localStorage.setItem("ez_laden_x", String(z)); } catch { /* privat */ } const d = danach; zu(); if (d) d(z); }); }
  const zeile = f.querySelector(".lpreiszeile") as HTMLElement; let gewaehlt = -1;
  /* Dein Rucksack ist das normale Seitenfenster rechts (wie beim Handel: gesperrt geöffnet, die übrigen Leistensymbole ruhen): antippen = Preis, lange drücken = verkaufen */
  const fachNr = (wo: string): number => { const n = Number(wo.slice(1)); return wo[0] === "r" && n >= 0 && n < 100 ? n : -1; };
  const preisZeigen = (i: number) => { const inv = inventar(), g = inv.rucksack[i]; if (!g) return; const G = GEGENSTAENDE[g], n = (inv.anzahl || [])[i] || 1, d = ((inv as { daten?: unknown[] }).daten || [])[i], p = ankaufPreis(L, g, d as never);
    gewaehlt = i; rucksackUebernehmen(uebernahme);
    zeile.innerHTML = p === null ? `<b>${esc(G.name)}</b> – <span class="nein">${g === WAEHRUNG ? "Splitter sind Geld." : "Kauft er nicht."}</span>`
      : `<b>${esc(G.name)}</b> – ${esc(vorname)} zahlt <span class="ja">◆ ${p}</span>${n > 1 ? ` je Stück (alle ${n}: ◆ ${p * n})` : ""} · lange drücken: verkaufen`; };
  const uebernahme = { titel: "Verkaufen – antippen: Preis, lange drücken: verkaufen",
    klasse: (wo: string) => { const i = fachNr(wo), inv = inventar(), g = i >= 0 ? inv.rucksack[i] : undefined; if (!g) return ""; const p = ankaufPreis(L, g, ((inv as { daten?: unknown[] }).daten || [])[i] as never); return (p === null ? "aus" : "") + (i === gewaehlt ? " gewaehlt" : ""); },
    klick: (wo: string, _g: string, px: number, py: number, lang: boolean) => { const i = fachNr(wo), inv = inventar(), g = i >= 0 ? inv.rucksack[i] : undefined; if (!g) return; preisZeigen(i); if (!lang) return;
      const G = GEGENSTAENDE[g], n = (inv.anzahl || [])[i] || 1, p = ankaufPreis(L, g, ((inv as { daten?: unknown[] }).daten || [])[i] as never);
      const a = p === null ? [] : n > 1 ? [...[1, 5, 10].filter((m) => m < n).map((m) => ({ text: `Verkaufen: ${m} (◆ ${p * m})`, sym: "💰", tat: () => verkaufen(id, i, m) })), { text: "Verkaufen: X", sym: "💰", tat: () => verkaufen(id, i, "x") }, { text: `Verkaufen: Alle ${n} (◆ ${p * n})`, sym: "💰", tat: () => verkaufen(id, i, n) }]
        : [{ text: `Verkaufen (◆ ${p})`, sym: "💰", tat: () => verkaufen(id, i, 1) }];
      aktionsMenue(px, py, [{ kopf: G.name, farbe: SELTENHEITEN[G.seltenheit].farbe, aktionen: [...a, { text: "Untersuchen", sym: "🔍", tat: () => gegenstandUntersuchen(g, () => ladenZeigen(id)) }] }]); } };
  rucksackUebernehmen(uebernahme);
  /* der Laden steht links, der Rucksack rechts daneben; der Hintergrund dunkelt das Spiel nicht mehr ab */
  const lageRs = () => { const k = document.getElementById("ez-konto"), t = document.getElementById("ez-rucksacktab"); if (!k || !t || offen !== id) return; const r = t.getBoundingClientRect(); const px = r.width ? Math.round(innerWidth - r.left + 12) : 0; k.style.paddingRight = px ? px + "px" : ""; if (px) k.style.setProperty("--rs", px + "px"); else k.style.removeProperty("--rs"); };
  { const k = document.getElementById("ez-konto"); if (k) k.classList.add("mitrucksack"); } lageRs(); addEventListener("resize", lageRs); addEventListener("ez-massneu", lageRs); setTimeout(lageRs, 60);
  f.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]").forEach((c) => gegenstandMalen(c, c.dataset.bild!));
  const raster = f.querySelector(".lraster") as HTMLElement;
  raster.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>(".lware"); if (!b) return; e.stopPropagation(); const g = b.dataset.g!; gegenstandUntersuchen(g, () => ladenZeigen(id)); });
  langDruecken(raster, (e) => { const b = (e.target as HTMLElement | null)?.closest<HTMLElement>(".lware"); if (!b) return false; const g = b.dataset.g!, G = GEGENSTAENDE[g], w = L.waren.find((x) => x.g === g)!;
    aktionsMenue(e.clientX, e.clientY, [{ kopf: G.name, farbe: SELTENHEITEN[G.seltenheit].farbe, aktionen: [
      { text: `Kaufen (◆ ${w.preis})`, sym: "🛒", tat: () => kaufen(id, g) }, { text: "Untersuchen", sym: "🔍", tat: () => gegenstandUntersuchen(g, () => ladenZeigen(id)) }] }]); return true; });
  /* Splitter und „zu teuer“ frisch halten, solange der Laden offen ist */
  const neu = () => { if (!f.isConnected || offen !== id) { aus(); return; } const n = geld(), z = f.querySelector(".lgeld i"); if (z) z.textContent = String(n);
    f.querySelectorAll<HTMLElement>(".lware").forEach((b) => { const w = L.waren.find((x) => x.g === b.dataset.g); const p = b.querySelector(".lpreis"); if (w && p) p.classList.toggle("zuteuer", n < w.preis); });
    if (gewaehlt >= 0 && !inventar().rucksack[gewaehlt]) gewaehlt = -1; rucksackUebernehmen(uebernahme); lageRs(); };
  addEventListener("ez-inventar", neu); aus = () => removeEventListener("ez-inventar", neu); }
