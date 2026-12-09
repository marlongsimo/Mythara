/*
 * Mythara – das Bankfenster (shared/bank.ts): links die Bank als Raster (alles stapelt, Mengen in Gelb/Weiß/Grün), rechts daneben der eigene Rucksack (4 × 7); im schmalen Hochformat darunter.
 * Kurz antippen: in der Bank = abheben, im Rucksack = einzahlen – jeweils so viel, wie bei „Menge“ gewählt ist (1, 5, 10, X oder Alle).
 * Lange drücken / Rechtsklick: Menü mit allen Mengen und „Untersuchen“. Dazu Suche, „Rucksack einzahlen“ und „Ausrüstung einzahlen“.
 * Der Server prüft alles (Nähe zum Schalter, Platz, Mengen) und schickt das neue Inventar mit der Bank zurück.
 */
import { lagerscheinAn, scheinMoeglich, istSchein } from "../../shared/lagerschein";
import { GEGENSTAENDE, SELTENHEITEN, RUCKSACK_PLAETZE } from "../../shared/gegenstaende";
import { BANK_PLAETZE, BANK_REITER } from "../../shared/bank";
import { tafelZeigen, chatSystem } from "./welt";
import { kontoName } from "./konto";
import { tippEinmal } from "./einsteigertipps";
/** Warum es gerade keine Bank gibt: ohne Konto – oder (mit Konto) noch keine Verbindung zum Spielserver */
const LUPE = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>`;
const keineBank = (): string => (kontoName() ? "Keine Verbindung zum Spielserver – die Bank öffnet sich, sobald er wieder erreichbar ist. Versuch es gleich noch einmal." : "Eine Bank gibt es mit Konto (Menü → Anmelden).");
import { inventar, bankBitten, inventarAmServer } from "./inventar";
import { gegenstandMalen, gegenstandUntersuchen, dingImg, rucksackUebernehmen } from "./rahmen";
import { aktionsMenue, langDruecken, menueZu } from "./aktionsmenue";

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
type Menge = 1 | 5 | 10 | "x" | "alle";
const SPEICHER = "ez_bank_menge";
let menge: Menge = (() => { try { const v = localStorage.getItem(SPEICHER); return v === "5" ? 5 : v === "10" ? 10 : v === "x" ? "x" : v === "alle" ? "alle" : 1; } catch { return 1; } })();
let xWert = (() => { try { return Math.max(1, Number(localStorage.getItem(SPEICHER + "_x")) || 50); } catch { return 50; } })();
let offen = false, suche = "", reiter = 0; /* offener Reiter: 0 = alle */
/* Gegenstandsbilder einmal zeichnen und danach nur umhängen: das 3D-Bild je Gegenstand ist teuer, das Fenster zeichnet sich bei jeder Änderung neu */
const bilder = new Map<string, HTMLElement>();
/** #190: ein echtes <img> je Gegenstand (Symbol-Gegenstände weiter als Leinwand) – einmal anlegen, danach nur umhängen */
function bild(schluessel: string, g: string): HTMLElement { let c = bilder.get(schluessel); if (!c) { const G = GEGENSTAENDE[g];
    if (G && !G.symbol) c = dingImg(G, "", 72, 72); else { const k = document.createElement("canvas"); k.width = k.height = 72; gegenstandMalen(k, g); c = k; } bilder.set(schluessel, c); } return c; }
export const bankOffen = (): boolean => offen;

/** Mengen: bis 99.999 gelb, ab 100.000 weiß in K, ab 10 Mio. grün in M */
export function mengeText(n: number): { t: string; farbe: string } {
  if (n >= 10_000_000) return { t: Math.floor(n / 1_000_000) + "M", farbe: "#4be06a" };
  if (n >= 100_000) return { t: Math.floor(n / 1000) + "K", farbe: "#ffffff" };
  return { t: String(n), farbe: "#ffe14d" };
}
/** Die gewählte Menge in eine Zahl für den Server (0 = alle) */
function stueck(m: Menge): number | null {
  if (m === "alle") return 0;
  if (m === "x") return xWert; /* #208: die Anzahl wird vorher im Feld neben „X“ eingegeben (xFragen), nicht bei jedem Klick */
  return m;
}
/** #208: eigene Anzahl im Fenster eingeben statt mit prompt() – das gibt es in der Desktop-App (Electron) nicht und wird in eingebetteten Browsern oft blockiert.
 *  Zifferntastatur auf dem Handy (inputmode numeric); Enter oder OK übernimmt, Esc bricht ab. dann: nach der Eingabe ausführen (Rechtsklick-Menü „X“) */
let xFragen: (dann?: (n: number) => void) => void = () => { /* Bank zu */ };
/** Etappe 1: „als Lagerschein abheben“ – Schalter nur im Browser gemerkt (wie die Menge) */
let scheinModus = (() => { try { return localStorage.getItem("ez_bank_schein") === "1"; } catch { return false; } })();
function bitte(tat: "ein" | "ab", g: string, m: Menge) { const n = stueck(m); if (n === null) return;
  const schein = tat === "ab" && lagerscheinAn() && scheinModus; if (schein && !scheinMoeglich(g)) { chatSystem(`${GEGENSTAENDE[g] ? GEGENSTAENDE[g].name : g} kann kein Lagerschein werden.`); return; }
  if (!bankBitten({ tat, g, menge: n, ...(tat === "ein" && reiter ? { tab: reiter } : {}), ...(schein ? { schein: true } : {}) })) chatSystem(keineBank()); }
const mengeName = (m: Menge) => (m === "alle" ? "Alle" : m === "x" ? `X (${xWert})` : String(m));

/** Das Bankfenster zeigen (vom Schalter oder aus dem Gespräch mit einem Bankmitarbeiter) */
export function bankZeigen(ort = "Bank der Splitterlande", kiste = false /* #167: Bankkiste der Zunft – nur ablegen und abheben */): void {
  if (!inventarAmServer()) { chatSystem(keineBank()); return; }
  tippEinmal("bank"); offen = true; suche = ""; let aus = () => { /* abmelden */ };
  const f = tafelZeigen("bank", `<h2>${esc(ort)}</h2><div class="zier"></div>
    <div class="bkoerper"><div class="blinks">
    <div class="bkopf"><div class="breiter" role="tablist" aria-label="Reiter der Bank"></div><input type="search" class="bsuche" placeholder="Suchen …" aria-label="In der Bank suchen"><span class="bplatz"></span><button type="button" class="bsuchknopf" aria-label="Suchen" title="Suchen">${LUPE}</button></div>
    <div class="braster" role="list" aria-label="Bank"></div>
    <div class="bleiste"><span class="bmengen" role="group" aria-label="Menge">${([1, 5, 10, "x", "alle"] as Menge[]).map((m) => `<button type="button" class="bmenge" data-m="${m}">${m === "x" ? "X" : m === "alle" ? "Alle" : m}</button>`).join("")}</span><form class="bxein" hidden><input class="bxzahl" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="9" autocomplete="off" enterkeyhint="done" aria-label="Eigene Anzahl"><button type="submit" class="bxok">OK</button></form>
      <span class="bluecke"></span><button type="button" class="bplatzh" aria-pressed="false" title="Platzhalter an/aus: Hebst du alles ab, bleibt das Feld stehen" aria-label="Platzhalter"><span class="bpsym" aria-hidden="true"></span><span class="bptext">Platzhalter</span></button>${lagerscheinAn() ? `<button type="button" class="bschein" aria-pressed="false" title="Als Lagerschein abheben: alles in einem Fach (nicht benutzbar, zum Tragen und Handeln)" aria-label="Lagerschein"><span class="bssym" aria-hidden="true"></span><span class="bptext">Lagerschein</span></button>` : ""}<button type="button" class="balles" data-was="rucksack" title="Den ganzen Rucksack einzahlen" aria-label="Rucksack einzahlen"><img src="../img/echtzeit/leiste/rucksack.webp" alt=""><i>⬆</i></button><button type="button" class="balles" data-was="ausruestung" title="Alles Angelegte einzahlen" aria-label="Ausrüstung einzahlen"><img src="../img/echtzeit/leiste/ausruestung.webp" alt=""><i>⬆</i></button></div>
    </div></div>`, () => { offen = false; xFragen = () => { /* Bank zu */ }; aus(); rucksackUebernehmen(null); const k = document.getElementById("ez-konto"); if (k) { k.classList.remove("mitrucksack"); k.style.paddingRight = ""; k.style.removeProperty("--rs"); } removeEventListener("resize", lageRs); removeEventListener("ez-massneu", lageRs); });
  /* Suche: hinter der Lupe, damit die Reiter Platz haben; Esc oder leer + Lupe schließt sie */
  { const kopf = f.querySelector(".bkopf") as HTMLElement, feld = f.querySelector(".bsuche") as HTMLInputElement;
    (f.querySelector(".bsuchknopf") as HTMLElement).addEventListener("click", (e) => { e.stopPropagation(); const an = !kopf.classList.contains("sucht"); kopf.classList.toggle("sucht", an);
      if (an) feld.focus(); else if (suche) { suche = ""; feld.value = ""; zeichnen(); } }); }
  if (kiste) { f.classList.add("kiste"); reiter = 0; const R = f.querySelector(".breiter") as HTMLElement | null; if (R) R.style.display = "none"; } /* #167: Bankkiste – keine Reiter */
  const raster = f.querySelector(".braster") as HTMLElement;
  const zeichnen = () => {
    const inv = inventar(), bank = inv.bank || [], q = suche.trim().toLowerCase();
    (f.querySelector(".bplatz") as HTMLElement).textContent = `${bank.length} / ${BANK_PLAETZE}`; { const pz = f.querySelector(".bplatzh") as HTMLElement, an = Boolean(inv.bankPlatzhalter); pz.classList.toggle("an", an); pz.setAttribute("aria-pressed", String(an)); } { const sc = f.querySelector<HTMLElement>(".bschein"); if (sc) { sc.classList.toggle("an", scheinModus); sc.setAttribute("aria-pressed", String(scheinModus)); } f.classList.toggle("scheinmodus", lagerscheinAn() && scheinModus); }
    /* Reiter: „Alle“, je Reiter das Bild seines ersten Gegenstands, „+“ für einen neuen (Gegenstand hineinziehen oder lange drücken) */
    const tabs = inv.bankTabs || {}, anzahlReiter = Math.max(0, ...Object.values(tabs)); if (reiter > anzahlReiter) reiter = 0;
    const erster = (t: number) => (bank.find(([g]) => tabs[g] === t) || [""])[0];
    (f.querySelector(".breiter") as HTMLElement).innerHTML = `<button type="button" class="breit${reiter === 0 ? " an" : ""}" data-r="0" role="tab" aria-selected="${reiter === 0}" title="Alle Gegenstände">∞</button>`
      + Array.from({ length: anzahlReiter }, (_, i) => { const t = i + 1, g = erster(t); return `<button type="button" class="breit${reiter === t ? " an" : ""}" data-r="${t}" role="tab" aria-selected="${reiter === t}" title="Reiter ${t}">${g ? `<i data-bild="t${t}:${g}" data-g2="${g}"></i>` : t}</button>`; }).join("")
      + (anzahlReiter < BANK_REITER ? `<button type="button" class="breit neu" data-r="neu" title="Neuer Reiter: einen Gegenstand hierher ziehen oder lange drücken → In neuen Reiter">+</button>` : "");
    const ordnung = (g: string) => tabs[g] || 99, sicht = bank.map((b, i) => ({ b, i })).filter(({ b: [g] }) => (!q || GEGENSTAENDE[g].name.toLowerCase().includes(q)) && (!reiter || tabs[g] === reiter))
      .sort((a, z) => (reiter ? 0 : ordnung(a.b[0]) - ordnung(z.b[0])) || a.i - z.i); /* i = Platz in inv.bank (zum Tauschen, #117) */
    let vorher = -1; raster.innerHTML = sicht.length ? sicht.map(({ b: [g, n], i }) => { const G = GEGENSTAENDE[g], M = mengeText(n), o = ordnung(g), trenn = !reiter && vorher !== -1 && o !== vorher ? `<span class="btrenn" aria-hidden="true"></span>` : ""; vorher = o;
      return `${trenn}<button type="button" class="bfach s-${G.seltenheit}${n ? "" : " platz"}${lagerscheinAn() && !scheinMoeglich(g) ? " keinschein" : ""}" data-g="${g}" data-i="${i}" role="listitem" title="${esc(G.name)} ${n ? "×" + n.toLocaleString("de-DE") : "(Platzhalter)"}"><i data-bild="b:${g}" data-g2="${g}"></i><b style="color:${n ? M.farbe : "#9c8a66"}">${n ? M.t : "0"}</b></button>`; }).join("")
      : `<p class="bleer">${bank.length ? "Nichts gefunden." : "Deine Bank ist leer. Tippe rechts im Rucksack etwas an, um es einzuzahlen."}</p>`;
    const anz = inv.anzahl || [];

    f.querySelectorAll<HTMLElement>("i[data-bild]").forEach((p) => p.replaceWith(bild(p.dataset.bild!, p.dataset.g2!)));
    f.querySelectorAll<HTMLElement>(".bmenge").forEach((b) => b.classList.toggle("an", b.dataset.m === String(menge)));
    const xb = f.querySelector<HTMLElement>('.bmenge[data-m="x"]'); if (xb) xb.textContent = menge === "x" ? `X (${xWert})` : "X"; };
  zeichnen();
  (f.querySelector(".bsuche") as HTMLInputElement).addEventListener("input", (e) => { suche = (e.target as HTMLInputElement).value; zeichnen(); });
  f.querySelectorAll<HTMLElement>(".bmenge").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const m = b.dataset.m!; menge = m === "x" ? "x" : m === "alle" ? "alle" : (Number(m) as 1 | 5 | 10);
    if (menge === "x") { xFragen(); return; } try { localStorage.setItem(SPEICHER, String(menge)); } catch { /* privat */ } zeichnen(); }));
  { const form = f.querySelector(".bxein") as HTMLFormElement, feld = form.querySelector(".bxzahl") as HTMLInputElement; let danach: ((n: number) => void) | undefined, vorher: Menge = menge;
    const zu = () => { form.hidden = true; danach = undefined; };
    xFragen = (dann) => { vorher = menge === "x" ? vorher : menge; danach = dann; feld.value = String(xWert); form.hidden = false; feld.focus(); feld.select(); };
    feld.addEventListener("input", () => { const z = feld.value.replace(/[^\d]/g, ""); if (z !== feld.value) feld.value = z; });
    feld.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); if (menge === "x" && !danach) { menge = vorher; zeichnen(); } zu(); } }); /* Tasten gehören dem Feld, nicht dem Spiel */
    form.addEventListener("click", (e) => e.stopPropagation());
    form.addEventListener("submit", (e) => { e.preventDefault(); const n = Math.min(999_999_999, Math.floor(Number(feld.value))); if (!(n >= 1)) { feld.focus(); return; }
      xWert = n; menge = "x"; const d = danach; zu(); try { localStorage.setItem(SPEICHER + "_x", String(n)); localStorage.setItem(SPEICHER, "x"); } catch { /* privat */ } zeichnen(); if (d) d(n); }); }
  f.querySelectorAll<HTMLElement>(".balles").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); bankBitten({ tat: "alles", was: b.dataset.was as "rucksack" | "ausruestung" }); }));
  raster.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>(".bfach[data-g]"); if (!b) return; e.stopPropagation(); if (b.classList.contains("platz")) return; /* Platzhalter: nichts abzuheben */ bitte("ab", b.dataset.g!, menge); });
  (f.querySelector(".bplatzh") as HTMLElement).addEventListener("click", (e) => { e.stopPropagation(); bankBitten({ tat: "platzhalter", platzhalter: !inventar().bankPlatzhalter }); }); /* #117 */
  f.querySelector(".bschein")?.addEventListener("click", (e) => { e.stopPropagation(); scheinModus = !scheinModus; try { localStorage.setItem("ez_bank_schein", scheinModus ? "1" : "0"); } catch { /* privat */ } zeichnen(); }); /* Etappe 1 */
  const menue = (tat: "ein" | "ab", wort: string) => (e: { clientX: number; clientY: number; target: EventTarget | null }) => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>(".bfach[data-g]"); if (!b) return false; const g = b.dataset.g!, G = GEGENSTAENDE[g];
    if (b.classList.contains("platz")) { aktionsMenue(e.clientX, e.clientY, [{ kopf: G.name + " · Platzhalter", farbe: "#9c8a66", aktionen: [ /* #117 */
      { text: "Platzhalter entfernen", sym: "✖", tat: () => bankBitten({ tat: "platzhalter_entfernen", fach: Number(b.dataset.i) }) },
      { text: "Alle Platzhalter entfernen", sym: "🧹", tat: () => bankBitten({ tat: "platzhalter_entfernen", alle: true }) },
      { text: "Untersuchen", sym: "🔍", tat: () => gegenstandUntersuchen(g, () => bankZeigen(ort)) }] }]); return true; }
    aktionsMenue(e.clientX, e.clientY, [{ kopf: G.name, farbe: SELTENHEITEN[G.seltenheit].farbe, aktionen: [
      ...([1, 5, 10, "x", "alle"] as Menge[]).map((m) => ({ text: `${wort}: ${mengeName(m)}`, sym: tat === "ab" ? "⬇" : "⬆", tat: () => (m === "x" ? xFragen(() => bitte(tat, g, "x")) : bitte(tat, g, m)) })),
      ...(tat === "ab" ? reiterAktionen(g) : []),
      { text: "Untersuchen", sym: "🔍", tat: () => gegenstandUntersuchen(g, () => bankZeigen(ort)) }] }]); return true; };
  /* Reiter: per Menü (Handy) oder Ziehen auf einen Reiter (Maus) */
  const reiterAktionen = (g: string) => { const tabs = inventar().bankTabs || {}, n = Math.max(0, ...Object.values(tabs)), jetzt = tabs[g] || 0, a: { text: string; sym: string; tat: () => void }[] = [];
    for (let t = 1; t <= n; t++) if (t !== jetzt) a.push({ text: `In Reiter ${t}`, sym: "🗂", tat: () => bankBitten({ tat: "tab", g, tab: t }) });
    if (n < BANK_REITER) a.push({ text: "In neuen Reiter", sym: "➕", tat: () => bankBitten({ tat: "tab", g, tab: n + 1 }) });
    if (jetzt) a.push({ text: "Aus dem Reiter nehmen", sym: "↩", tat: () => bankBitten({ tat: "tab", g, tab: 0 }) }); return a; };
  const leiste = f.querySelector(".breiter") as HTMLElement;
  leiste.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>(".breit"); if (!b || b.dataset.r === "neu") return; e.stopPropagation(); reiter = Number(b.dataset.r) || 0; zeichnen(); });
  bankZiehen(raster, (von, ziel) => { /* #117: auf ein anderes Feld = die beiden tauschen; auf einen Reiter = in diesen Reiter */
    const r = ziel.closest<HTMLElement>(".breit"), g = (inventar().bank || [])[von]?.[0]; if (!g) return;
    if (r) { const n = Math.max(0, ...Object.values(inventar().bankTabs || {})); bankBitten({ tat: "tab", g, tab: r.dataset.r === "neu" ? n + 1 : Number(r.dataset.r) || 0 }); return; }
    const b = ziel.closest<HTMLElement>(".bfach[data-i]"); if (b && Number(b.dataset.i) !== von) bankBitten({ tat: "tauschen", a: von, b: Number(b.dataset.i) }); });
  langDruecken(raster, menue("ab", "Abheben"));
  /* Dein Rucksack ist das normale Seitenfenster rechts (wie beim Handel, gesperrt geöffnet; die übrigen Leistensymbole ruhen): antippen = einzahlen, lange drücken = Menü */
  const einMenue = menue("ein", "Einzahlen");
  rucksackUebernehmen({ titel: "Bank – antippen: einzahlen, lange drücken: Menü",
    klasse: (wo) => { const i = Number(wo.slice(1)), inv = inventar(); return wo[0] === "r" && i >= 0 && i < 100 && inv.rucksack[i] && istSchein((inv.daten || [])[i]) ? "schein" : ""; },
    klick: (wo, g, px, py, lang) => { if (wo[0] !== "r" || Number(wo.slice(1)) >= 100 || !g) return; if (!lang) { bitte("ein", g, menge); return; }
      const t = document.createElement("span"); t.className = "bfach"; t.dataset.g = g; einMenue({ clientX: px, clientY: py, target: t }); } });
  const lageRs = () => { const k = document.getElementById("ez-konto"), t = document.getElementById("ez-rucksacktab"); if (!k || !t || !offen) return; const r = t.getBoundingClientRect(); const px = r.width ? Math.round(innerWidth - r.left + 12) : 0; k.style.paddingRight = px ? px + "px" : ""; if (px) k.style.setProperty("--rs", px + "px"); else k.style.removeProperty("--rs"); };
  { const k = document.getElementById("ez-konto"); if (k) k.classList.add("mitrucksack"); } lageRs(); addEventListener("resize", lageRs); addEventListener("ez-massneu", lageRs); setTimeout(lageRs, 60);
  const neu = () => { if (!f.isConnected || !offen) { aus(); return; } zeichnen(); };
  addEventListener("ez-inventar", neu); aus = () => removeEventListener("ez-inventar", neu);
}

/** #117: Bank umsortieren durch Ziehen, wie im Rucksack. Maus: ab 10 px Bewegung. Finger: erst kurz halten (250 ms), dann ziehen – sonst bleibt es Wischen = Scrollen (nur von oben nach unten).
    Ziel ist ein anderes Feld (tauschen) oder ein Reiter oben. */
function bankZiehen(raster: HTMLElement, fertig: (von: number, ziel: HTMLElement) => void): void {
  let z: { id: number; von: number; x: number; y: number; t: number; touch: boolean; geist: HTMLElement | null; ueber: HTMLElement | null } | null = null, gezogen = false;
  const ziel = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>(".bfach[data-i], .breit") || null;
  raster.addEventListener("pointerdown", (e) => { gezogen = false; if (e.button !== 0) return; const b = (e.target as HTMLElement).closest<HTMLElement>(".bfach[data-i]"); if (!b) return;
    z = { id: e.pointerId, von: Number(b.dataset.i), x: e.clientX, y: e.clientY, t: e.timeStamp, touch: e.pointerType !== "mouse", geist: null, ueber: null }; });
  /* Finger nach dem Halten: nicht scrollen, sondern ziehen (touchmove muss dafür abgefangen werden) */
  raster.addEventListener("touchmove", (e) => { if (z && (z.geist || e.timeStamp - z.t >= 250)) e.preventDefault(); }, { passive: false });
  raster.addEventListener("pointermove", (e) => { if (!z || e.pointerId !== z.id) return;
    if (!z.geist) { if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return; if (z.touch && e.timeStamp - z.t < 250) { z = null; return; } /* schnell gewischt: scrollen */
      const b = raster.querySelector<HTMLElement>(`.bfach[data-i="${z.von}"]`); if (!b) { z = null; return; } const r = b.getBoundingClientRect(), g = b.cloneNode(true) as HTMLElement;
      const c0 = b.querySelector("canvas"), c1 = g.querySelector("canvas"); if (c0 && c1) (c1 as HTMLCanvasElement).getContext("2d")?.drawImage(c0, 0, 0);
      g.classList.add("bgeist"); g.style.cssText = `position:fixed;left:0;top:0;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:120;opacity:.92;display:grid;place-items:center;padding:0;border:0;border-radius:5px;background:radial-gradient(#2a2014,#120d08);box-shadow:0 0 0 2px #ffd36a,0 6px 14px rgba(0,0,0,.7);transform:translate(${e.clientX - r.width / 2}px,${e.clientY - r.height / 2}px) scale(1.1)`;
      { const c = g.querySelector("canvas") as HTMLElement | null, z0 = b.querySelector("canvas") as HTMLElement | null; if (c && z0) { c.style.width = z0.offsetWidth + "px"; c.style.height = z0.offsetHeight + "px"; } const n = g.querySelector("b") as HTMLElement | null; if (n) n.style.cssText += ";position:absolute;left:4px;top:1px;font:700 11px Inter,sans-serif;text-shadow:0 1px 2px #000"; } /* der Geist liegt außerhalb der Bank: Rahmen und Zahl hier setzen */
      document.body.appendChild(g); z.geist = g; b.classList.add("zieht"); menueZu(); try { raster.setPointerCapture(e.pointerId); } catch { /* egal */ } }
    e.preventDefault(); const g = z.geist; g.style.transform = `translate(${e.clientX - g.offsetWidth / 2}px,${e.clientY - g.offsetHeight / 2}px) scale(1.1)`;
    const u = ziel(e.clientX, e.clientY); if (u !== z.ueber) { z.ueber?.classList.remove("ziel"); z.ueber = u; u?.classList.add("ziel"); } });
  const ende = (e: PointerEvent, ok: boolean) => { if (!z || e.pointerId !== z.id) return; const q = z; z = null; if (!q.geist) return;
    q.geist.remove(); q.ueber?.classList.remove("ziel"); raster.querySelector(".zieht")?.classList.remove("zieht"); gezogen = true; const u = ok ? ziel(e.clientX, e.clientY) : null; if (u) fertig(q.von, u); };
  raster.addEventListener("pointerup", (e) => ende(e, true)); raster.addEventListener("pointercancel", (e) => ende(e, false));
  raster.addEventListener("click", (e) => { if (gezogen) { gezogen = false; e.stopPropagation(); e.preventDefault(); } }, true); }
