/*
 * Der gemeinsame Spielrahmen (MMO-Oberfläche) für Waldmark, Dörfer und Kämpfe:
 * oben rechts die runde Minikarte, die dem Helden folgt, darunter Weltkarte · Teleport · Quests;
 * Rucksack und Ausrüstung als Tafeln (noch ohne Gegenstände – das Grundgerüst für das kommende Inventar).
 * Unten rechts liegen im Kampf die Aktionen 1–4 (links läuft man mit dem Steuerknüppel), unten in der Mitte der Chat (welt.ts).
 */
import { tippEinmal } from "./einsteigertipps";
import { jagdTabHtml, jagdTabKlick } from "./jagd";
import { uz } from "./uimass";
import { mengenFenster } from "./mengenfenster";
import { rucksackRezepte, rucksackRezepteFuer, benutzenHinweis, type Rezept } from "../../shared/handwerk";
import { skillPlus } from "../../shared/wirkungen";
import { BERUFE } from "../../shared/berufe";
import { questStandB, questpunkte, questVerfolgt, questVerfolgen, handwerkBitten, wegsteinReiben, schmuckReiben } from "./welt";
import { REISE_SCHMUCK, reiseRest } from "../../shared/schmuck";
import { istSchein } from "../../shared/lagerschein";
import { empfohlen } from "../../shared/quest_reihenfolge";
import { QUESTS as QUESTS_B, wegzieleFrei } from "../../shared/quests";
import { splitternetzAn } from "../../shared/splitternetz";
import { freieSteine } from "./splitternetz";
import { REISEKARTE } from "../../shared/wegstein";
import * as QB from "../../shared/questbau";
import { freundeHtml, freundKlick, freundFormular, freundeBeobachten } from "./freunde";
import { aktionsMenue, langDruecken, Aktion, menueZu } from "./aktionsmenue";
import { chatSystem, tafelZeigen } from "./welt";
import { QUESTS, merkerVon, sternText } from "./hud";
import { HELDEN } from "../../shared/config";
import { GEGENSTAENDE, PLAETZE, Platz, RUCKSACK_PLAETZE, werteVon, SELTENHEITEN, SETS, aktiveSets, anzeigeName, geladen, ablegbar, handelbar, type Daten } from "../../shared/gegenstaende";
import { aktiverHeld, gegenstandBild } from "./held";
import { teilBild, TEIL_3D } from "./welt3d/teilbild";
import { heldGanzbild } from "./welt3d/heldbild";
/** Bild eines Gegenstands: Rüstungen und Helme aus ihrem 3D-Teil, Waffen und Schilde aus den 2D-Ebenen */
/** Freigestelltes Bild (Gegenstand.bild) mittig in das Feld zeichnen */
const bilder = new Map<string, Promise<HTMLImageElement>>();
function bildLaden(url: string): Promise<HTMLImageElement> { let p = bilder.get(url); if (!p) { const q: Promise<HTMLImageElement> = new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { if (bilder.get(url) === q) bilder.delete(url); nein(new Error(url)); }; i.src = "../" + url; }); p = q; bilder.set(url, q); } return p; } /* #166: ein gescheiterter Versuch (etwa beim Vorladen während des Einloggens) wird nicht gemerkt – beim nächsten Öffnen wird neu geladen */
async function bildMalen(c: HTMLCanvasElement, url: string): Promise<void> { try { const i = await bildLaden(url); const x = c.getContext("2d"); if (!x) return; x.clearRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); } catch { /* Bild fehlt: leer */ } }
/** #139: die Bilder von Rucksack und Ausrüstung einmal malen (unsichtbar), damit sie beim ersten Öffnen schon da sind */
export async function rucksackVorladen(): Promise<void> { const I = inventar(), ids = new Set([...I.rucksack, ...Object.values(I.angelegt)].map((x) => (typeof x === "string" ? x : x && (x as { g?: string }).g)).filter((g): g is string => Boolean(g)));
  await Promise.all([...ids].map((g) => { const G = GEGENSTAENDE[g]; if (!G || !G.bild) return null; return new Promise<void>((ok) => { const i = new Image(); i.onload = i.onerror = () => ok(); i.src = "../" + G.bild; }); })); } /* #166: nur die festen Bilder in den Zwischenspeicher des Browsers */
/** #166 (Notlösung, Entscheidung des Nutzers): kein Zeichnen zur Laufzeit – das feste Bild (bild bzw. BILDER_AUS_FABRIK) als Hintergrund der Fläche, so wie ein img;
 *  ohne festes Bild ein schlichtes Ersatzsymbol. Vorher: in Canvas gemalt, Rüstungen über WebGL (teilbild) – auf dem iPhone (WKWebView) blieben die Fächer leer. */
const ERSATZ = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M24 14h16l-4 8c9 4 14 12 14 20 0 8-8 12-18 12s-18-4-18-12c0-8 5-16 14-20z" fill="#5a4426" stroke="#d8b46a" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 22h12" stroke="#d8b46a" stroke-width="2.5" stroke-linecap="round"/></svg>');
/** #166: jedes Bildfach malen, das noch kein Bild trägt – auch wenn der Reiter sein HTML nicht neu setzt (gleicher Inhalt), sonst bleiben früh gebaute Fächer leer */
function faecherMalen(wurzel: ParentNode): void { wurzel.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]").forEach((c) => { const G = GEGENSTAENDE[c.dataset.bild!]; if (!G || c.dataset.url === dingBildUrl(G)) return; if (G.symbol) { symbolMalen(c, G.symbol); c.dataset.url = dingBildUrl(G); } else dingBild(c, G); }); }
export const dingBildUrl = (G: { bild?: string }): string => (G.bild ? "../" + G.bild : ERSATZ);
/** #190 (dritter Anlauf zu #166/#188): jedes Gegenstandsbild ist ein echtes <img> – absolute Adresse, eager, sync dekodiert. Kein Canvas, kein
 *  background-image, kein Nachmalen per Zustand: WebKit zeigt ein <img> von selbst, sobald es geladen ist. Scheitert es, wird es nach 1, 3 und 8 s
 *  neu gesetzt (src mit ?r=n). Zustand je Bild in data-status (offen · ok · fehler) – für „Bilder prüfen“ in den Einstellungen. */
export const dingBildAbs = (G: { bild?: string }): string => (G.bild ? new URL("../" + G.bild, location.href).href : ERSATZ);
/** #190 Diagnose „Bilder prüfen“: alle Gegenstandsbilder im Spiel (Rucksack, Ausrüstung, Bank …) nach Zustand zählen + erste gescheiterte URL */
export function bilderPruefen(): { ok: number; fehler: number; offen: number; leinwand: number; ersteFehler: string; erstes: string } {
  const r = { ok: 0, fehler: 0, offen: 0, leinwand: document.querySelectorAll("canvas[data-bild]").length, ersteFehler: "", erstes: "" };
  document.querySelectorAll<HTMLImageElement>("img.dbild").forEach((im) => {
    const st = im.complete && im.naturalWidth > 0 ? "ok" : im.dataset.status === "fehler" || (im.complete && im.naturalWidth === 0) ? "fehler" : "offen";
    r[st]++; if (st === "fehler" && !r.ersteFehler) r.ersteFehler = im.currentSrc || im.src || im.dataset.url || ""; });
  /* erstes Rucksackbild genauer: Größe, Stil, ob es oben liegt (#188: geladen, aber nicht zu sehen) */
  const im = document.querySelector<HTMLImageElement>("#ez-rucksacktab img.dbild") || document.querySelector<HTMLImageElement>("img.dbild");
  if (im) { const b = im.getBoundingClientRect(), cs = getComputedStyle(im), f = (im.parentElement || im).getBoundingClientRect(), oben = document.elementFromPoint(f.x + f.width / 2, f.y + f.height / 2);
    r.erstes = `Erstes Bild: ${im.naturalWidth}×${im.naturalHeight} natürlich, ${Math.round(b.width)}×${Math.round(b.height)} gezeigt (Fach ${Math.round(f.width)}×${Math.round(f.height)}), opacity ${cs.opacity}, ${cs.visibility}, ${cs.display}, z ${cs.zIndex}, im DOM ${im.isConnected ? "ja" : "nein"}, sichtbar ${im.offsetParent ? "ja" : "nein"}, oben in der Fachmitte: ${oben ? oben.tagName.toLowerCase() + (oben.className && typeof oben.className === "string" ? "." + oben.className.trim().split(/\s+/).join(".") : "") : "–"}`; }
  return r; }
const WIEDER = [1000, 3000, 8000];
export function dingImg(G: { bild?: string }, klasse = "", w = 96, h = w): HTMLImageElement {
  const im = document.createElement("img"), url = dingBildAbs(G); let n = 0;
  im.className = ("dbild " + klasse).trim(); im.alt = ""; im.draggable = false; im.width = w; im.height = h; im.loading = "eager"; im.decoding = "async";
  im.dataset.url = url; im.dataset.status = "offen";
  im.onload = () => { im.dataset.status = "ok"; };
  im.onerror = () => { im.dataset.status = "fehler"; const warte = WIEDER[n]; if (warte === undefined) return; const k = ++n;
    setTimeout(() => { im.dataset.status = "offen"; im.src = url + (url.includes("?") ? "&" : "?") + "r=" + k; }, warte); };
  im.src = url; return im; }
/** Ein Bildfach (canvas data-bild aus dem HTML) durch das <img> ersetzen; ohne Elternteil (noch nicht eingehängt) das <img> zurückgeben */
function dingBild(c: HTMLCanvasElement, G: { ebenen?: string[]; platz?: string; bild?: string }): HTMLImageElement {
  const im = dingImg(G, c.getAttribute("class") || "", c.width, c.height); for (const [k, v] of Object.entries(c.dataset)) if (k !== "url") im.dataset[k] = v!;
  if (c.parentNode) c.replaceWith(im); return im; }
import { petAusGegenstand } from "../../shared/pets";
import { inventar, petBitten, ablegen, anlegen, fallenLassen, tauschenBitten, tauschenFach, rucksackFaecher, inventarAmServer, trinken, wirkungenJetzt, reisen, fachOder } from "./inventar";
import { benutzen, benutzt } from "./benutzen";
import { skillFuehrer, skillBuch, kampfFreischaltungen } from "./skillfuehrer";
import { kampfwerte, STILE, SKILLS, SKILL_NAME, TICK, heldenlevel, Skill } from "../../shared/kampfwerte";
import { skillsLesen, stilLesen, stilSetzen, kampfartJetzt, skillStand, autoLesen, autoSetzen, SKILL_ZEICHEN, BERUF_ZEICHEN, BERUF_NAME } from "./skills";

const $ = (s: string) => document.querySelector(s) as HTMLElement;
const SVG = (inhalt: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inhalt}</svg>`;
/** Gemalte Symbole (img/echtzeit/leiste/<zeichen>.webp, mit eigenem Goldring) – wo vorhanden, statt des gezeichneten Zeichens */
export const RBILD = new Set(["karte", "sprint", "teleport", "spieler", "einstellungen", "jagd", "sammelbuch"]);
export const rbild = (zeichen: string): string => `<img class="rbild" src="../img/echtzeit/leiste/${zeichen}.webp" alt="" draggable="false">`;
export const RZEICHEN = {
  sammelbuch: SVG('<path d="M4 5.5c2.6-1 5.4-1 8 .8 2.6-1.8 5.4-1.8 8-.8v13c-2.6-1-5.4-1-8 .8-2.6-1.8-5.4-1.8-8-.8z"/><path d="M12 6.3v13.5"/><circle cx="8" cy="11" r="1.6"/><circle cx="16" cy="11" r="1.6"/>'), /* Sammelbuch (Platzhalter, bis ein gemaltes Symbol da ist) */
  jagd: SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>'), /* Etappe 1: Jagdauftrag (Fadenkreuz) */
  karte: SVG('<path d="M3 6.2 9 4l6 2.2L21 4v13.8L15 20l-6-2.2L3 20z"/><path d="M9 4v13.8M15 6.2V20"/>'),
  teleport: SVG('<path d="M12 3c3.3 3 5 5.8 5 8.5a5 5 0 0 1-10 0C7 8.8 8.7 6 12 3z"/><path d="M12 9.5v6M9.5 13 12 15.5 14.5 13"/><path d="M5 20.5h14"/>'),
  quests: SVG('<path d="M6 3.5h10.5a2 2 0 0 1 2 2V19a1.5 1.5 0 0 1-1.5 1.5H7.5A1.5 1.5 0 0 1 6 19z"/><path d="M9 8h6.5M9 11.5h6.5M9 15h4"/><path d="M4 3.5h2"/>'),
  rucksack: SVG('<path d="M8 7V5.5a4 4 0 0 1 8 0V7"/><rect x="5" y="7" width="14" height="13.5" rx="3"/><path d="M8.5 13h7v4h-7z"/>'),
  spieler: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c0-3.6 2.7-6.2 6-6.2s6 2.6 6 6.2"/><circle cx="16.6" cy="7.4" r="2.6"/><path d="M15.4 12.7c3.1-.5 5.8 1.9 5.8 5.6"/>'),
  held: SVG('<path d="M5 19 15.5 8.5M14 5l5 5M12.5 6.5l5 5M6.5 15.5l2 2M4 20l2-2"/>'),
  ausruestung: SVG('<path d="M12 3 5 6v5.5c0 4.4 3 7.8 7 9.5 4-1.7 7-5.1 7-9.5V6z"/><path d="M12 8v8M9 11h6"/>'),
  /* gekreuzte Schwerter (Angriffsstil) */
  schwerter: SVG('<path d="M4 4l10.5 10.5M4 4h3.2l9 9M4 4v3.2l9 9"/><path d="M20 4 9.5 14.5M20 4h-3.2l-3.4 3.4M20 4v3.2l-3.4 3.4"/><path d="M12.6 16.4 16.4 12.6M15.4 18.4l3-3M17.6 17.6 20 20"/><path d="M11.4 16.4 7.6 12.6M8.6 18.4l-3-3M6.4 17.6 4 20"/>'),
  /* Schriftrolle mit Ausrufezeichen (Quests) */
  quest: SVG('<path d="M7 4h10.5a2 2 0 0 1 0 4H17v10.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1 0-4H7z"/><path d="M7 16.5V4M15.5 4a2 2 0 0 0-2 2"/><path d="M12 9v4.2"/><circle cx="12" cy="15.6" r=".6" fill="currentColor"/>'),
  /* Stern mit Aufstieg (Skills) */
  skills: SVG('<path d="m12 3.5 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.9l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/><path d="M12 20.5v0"/>'),
  /* laufender Stiefel mit Fahrtlinien (Sprint) */
  sprint: SVG('<path d="M9 5.5h4l.6 5.2 4.8 2.3a2 2 0 0 1 1.1 1.8V17H8.5z"/><path d="M8.5 17h11M13 7.6h-2.4M13.3 9.8h-2.6"/><path d="M2.5 10h4M3.5 13h3.5M2.5 16h4"/>'),
  einstellungen: SVG('<circle cx="12" cy="12" r="3"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M5.4 18.6l1.8-1.8M16.8 7.2l1.8-1.8"/><circle cx="12" cy="12" r="6.6"/>'),
};
export interface RKnopf { name: string; zeichen: keyof typeof RZEICHEN; tat: () => void; taste?: string }

/* ---------- Runde Minikarte ---------- */
let zoomK = 2.4, knoepfeJetzt: RKnopf[] = [];
/** Die Minikarte rund machen (einmal je Seite) und die Knöpfe darunter setzen. zoom: wie viele Kartenbreiten der Kreis zeigt (Kehrwert) */
export function rundeKarte(zoom: number, knoepfe: RKnopf[]): void {
  const r = $("#ez-kartenrahmen"), k = $("#ez-karte"); if (!r || !k) return; zoomK = zoom; knoepfeJetzt = knoepfe; r.classList.add("rund-an");
  let rund = r.querySelector(".rund") as HTMLElement | null; if (!rund) { rund = document.createElement("div"); rund.className = "rund"; r.insertBefore(rund, r.firstChild); rund.appendChild(k); }
  k.style.setProperty("--zk", String(zoom));
  let leiste = r.querySelector(".rknoepfe") as HTMLElement | null; if (!leiste) { leiste = document.createElement("div"); leiste.className = "rknoepfe"; r.appendChild(leiste);
    leiste.onpointerdown = (e) => e.stopPropagation(); leiste.onclick = (e) => { e.stopPropagation(); const b = (e.target as HTMLElement).closest("[data-i]") as HTMLElement | null; if (b) knoepfeJetzt[Number(b.dataset.i)].tat(); }; }
  /* Halbmond-Dock links an der Karte: die Knöpfe sitzen auf dem Bogen (Lage aus der Form berechnet, siehe dock()) */
  const D = dock(knoepfe.length);
  leiste.innerHTML = D.svg + knoepfe.map((b, i) => `<button type="button" data-i="${i}" aria-label="${b.name}" title="${b.name}${b.taste ? ` (${b.taste})` : ""}" style="left:${D.lage[i][0].toFixed(2)}%;top:${D.lage[i][1].toFixed(2)}%"><span${RBILD.has(b.zeichen) ? ` class="mitbild"` : ""}>${RBILD.has(b.zeichen) ? rbild(b.zeichen) : RZEICHEN[b.zeichen]}</span><small>${b.name}</small></button>`).join("");
  /* Zier am Kartenring: Goldring und blaue Rauten links und rechts */
  if (!r.querySelector(".ring")) { const ring = document.createElement("i"); ring.className = "ring"; rund.after(ring);
    for (const seite of ["l", "r"]) { const ra = document.createElement("i"); ra.className = "raute " + seite; r.appendChild(ra); } }
  rund.onpointerdown = (e) => e.stopPropagation();
}
/** Das Halbmond-Dock als SVG und die Lage seiner Knöpfe (in Prozent der Dock-Fläche).
    Maße in Einheiten des Kartenradius (100): Kartenmitte (0, 0), die Fläche reicht von x −200 bis 0 und y −120 bis 120.
    Innen folgt der Bogen dem Kartenring, außen ein weiterer Kreis durch die beiden Spitzen und den äußersten Punkt links. */
function dock(n: number): { svg: string; lage: number[][] } {
  const ri = 106, links = 196, spitze = 100 * Math.PI / 180;
  const px = ri * Math.cos(spitze), py = ri * Math.sin(spitze), sag = links + px, /* px ist negativ */ rho = (py * py + sag * sag) / (2 * sag), cx = -links + rho;
  const weg = `M${px.toFixed(1)} ${(-py).toFixed(1)}A${rho.toFixed(1)} ${rho.toFixed(1)} 0 1 0 ${px.toFixed(1)} ${py.toFixed(1)}A${ri} ${ri} 0 0 1 ${px.toFixed(1)} ${(-py).toFixed(1)}Z`;
  const schritt = n <= 3 ? 40 : n === 4 ? 32 : 26, lage: number[][] = [];
  for (let i = 0; i < n; i++) { const g = (180 + (i - (n - 1) / 2) * schritt) * Math.PI / 180, ux = Math.cos(g), uy = Math.sin(g);
    const b = ux * cx, t = b + Math.sqrt(b * b - (cx * cx - rho * rho)), m = (ri + t) / 2 + 2; /* Mitte zwischen Kartenring und Außenbogen */
    lage.push([(ux * m + 200) / 200 * 100, (uy * m + 120) / 240 * 100]); }
  const svg = `<svg class="dock" viewBox="-200 -120 200 240" aria-hidden="true"><defs><linearGradient id="dgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dd92"/><stop offset=".35" stop-color="#b98a35"/><stop offset=".6" stop-color="#f0cf7a"/><stop offset="1" stop-color="#7a5420"/></linearGradient>
    <radialGradient id="dgrund" cx="-60" cy="0" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b2116"/><stop offset="1" stop-color="#0d0a06"/></radialGradient></defs>
    <path d="${weg}" fill="url(#dgrund)" stroke="#000" stroke-width="9" stroke-linejoin="round" opacity=".85"/><path d="${weg}" fill="url(#dgrund)" stroke="url(#dgold)" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="${weg}" fill="none" stroke="#3a2a12" stroke-width="1.2" transform="translate(-6 0) scale(.955)" opacity=".9"/></svg>`;
  return { svg, lage };
}
/** Wie groß die Karte im Kreis erscheint (Kartenbreiten je Kreisbreite) – je Region, damit der Kreis immer etwa gleich viel Umgebung zeigt */
export function karteZoom(zoom: number): void { zoomK = zoom; const k = document.getElementById("ez-karte"); if (k) k.style.setProperty("--zk", String(zoom)); window.dispatchEvent(new Event("ez-kartenzoom")); }
/** Die Karte so schieben, dass der Held (fx, fy: Anteil 0…1 der Kartenbreite und -höhe) in der Mitte des Kreises steht */
export function karteFolgen(fx: number, fy: number): void {
  const k = document.getElementById("ez-karte"), rund = k && k.parentElement; if (!k || !rund || !rund.classList.contains("rund")) return;
  const R = rund.clientWidth, w = k.offsetWidth, h = k.offsetHeight; if (!R || !w) return;
  const x = R / 2 - fx * w, y = R / 2 - fy * h; /* der eigene Held steht immer genau in der Mitte – am Rand der Karte zeigt der Kreis dahinter Dunkel */
  k.style.transformOrigin = `${(fx * w).toFixed(1)}px ${(fy * h).toFixed(1)}px`; /* gedreht wird um den Helden (3D-Welt: mit der Kamera) */
  k.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (drehung ? ` rotate(${drehung.toFixed(4)}rad)` : "");
  const nord = rund.parentElement && rund.parentElement.querySelector(".nord") as HTMLElement | null; /* das N wandert am Ring mit und zeigt nach Norden */
  if (nord) { if (!drehung) { if (nordVersatz.x || nordVersatz.y) { nord.style.transform = ""; nordVersatz = { x: 0, y: 0 }; } }
    else { const n = nord.getBoundingClientRect(), r = rund.getBoundingClientRect(), bx = n.left + n.width / 2 - nordVersatz.x, by = n.top + n.height / 2 - nordVersatz.y; /* Lage ohne Verschiebung */
      const ra = r.width / 2 + 4 * uz(), zx = r.left + r.width / 2 + Math.sin(drehung) * ra, zy = r.top + r.height / 2 - Math.cos(drehung) * ra; /* Radius sichtbar gemessen */ nordVersatz = { x: zx - bx, y: zy - by };
      nord.style.transform = `translate(${(nordVersatz.x / uz()).toFixed(1)}px, ${(nordVersatz.y / uz()).toFixed(1)}px)`; } } /* Versatz in sichtbaren Bildpunkten, translate gilt im verkleinerten Maß (--uz) */
}
/** 3D-Welt: Drehung der Minikarte (Bogenmaß, im Uhrzeigersinn) – oben ist die Blickrichtung der Kamera */
let drehung = 0, nordVersatz = { x: 0, y: 0 };
export function karteDrehen(rad: number): void { drehung = rad; }
/** Tastenkürzel der Knöpfe unter der Karte und für Rucksack/Ausrüstung (nicht beim Tippen) */
let tastenDa = false;
export function rahmenTasten(extra: Record<string, () => void>): void { tastenExtra = extra; if (tastenDa) return; tastenDa = true;
  window.addEventListener("keydown", (e) => { if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    const b = knoepfeJetzt.find((x) => x.taste && x.taste.toLowerCase() === k); if (b) { b.tat(); return; } if (tastenExtra[k]) tastenExtra[k](); }); }
let tastenExtra: Record<string, () => void> = {};

/* ---------- Tafeln ---------- */
let altesEsc: ((e: KeyboardEvent) => void) | null = null;
export function tafel(klasse: string, inhalt: string, zu: () => void): HTMLElement { /* auch für Nias Salon (salon.ts) */
  const f = $("#ez-konto"); f.hidden = false; if (altesEsc) removeEventListener("keydown", altesEsc, true); /* eine Tafel ersetzt die vorige: deren Esc-Taste nicht mehr */
  const schliessen = () => { removeEventListener("keydown", esc, true); if (altesEsc === esc) altesEsc = null; f.hidden = true; f.innerHTML = ""; f.onclick = null; zu(); };
  const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); schliessen(); } }; addEventListener("keydown", esc, true); altesEsc = esc;
  f.innerHTML = `<div class="tafel ${klasse}"><i class="ecke a"></i><i class="ecke b"></i><i class="ecke c"></i><i class="ecke d"></i><button type="button" class="schliessen" data-t="zu" aria-label="Schließen">✕</button>${inhalt}</div>`;
  f.onpointerdown = (e) => e.stopPropagation(); f.onkeydown = (e) => e.stopPropagation(); f.onkeyup = (e) => e.stopPropagation();
  f.onclick = (e) => { if (e.target === f || (e.target as HTMLElement).closest('[data-t="zu"]')) schliessen(); };
  return f;
}
/* ---------- Ausrüstung und Rucksack des eigenen Helden ---------- */
const PLATZBILD: Record<Platz, string> = {
  kopf: SVG('<path d="M5 14c0-5 3-9 7-9s7 4 7 9v5h-4l-1-5h-4l-1 5H5z"/><path d="M9 10h6"/>'), beine: SVG('<path d="M7 3h10l1 7-2 11h-3l-1-9-1 9H8L6 10z"/>'),
  waffe: SVG('<path d="M5 19 15.5 8.5M14 5l5 5M12.5 6.5l5 5M6.5 15.5l2 2M4 20l2-2"/>'),
  brust: SVG('<path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 1.5-2.4 2-4 2s-3-.5-4-2z"/>'), nebenhand: SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>'),
  /* Etappe 1 (hinter dem Schalter): Hals und Ring – Zeichen vorläufig, die Oberfläche gestaltet das Ausrüstungsfenster; Hände und Füße bleiben unsichtbar */
  hals: SVG('<path d="M6 4c0 6 3 9 6 9s6-3 6-9"/><circle cx="12" cy="16.5" r="3"/>'), ring: SVG('<circle cx="12" cy="14" r="5.5"/><path d="M10 6.5 12 4l2 2.5"/>'),
  haende: SVG('<path d="M8 20v-8l-2-3 1-2 3 3V5h2v6h1V4h2v7h1V6h2v9l-2 5z"/>'), fuesse: SVG('<path d="M8 4h4v9l6 3v3H6z"/>'),
};
function eigeneTasche(art: "rucksack" | "ausruestung", zu: () => void, ohneReiter = false): void {
  const inv = inventar(), menge = (wo: string) => (wo.startsWith("r") ? (inv.anzahl || [])[Number(wo.slice(1))] || 1 : 1), feld = (g: string | undefined, wo: string, platz?: Platz) => `<button type="button" class="ifeld${g ? " voll s-" + GEGENSTAENDE[g].seltenheit : ""}" data-wo="${wo}"${g ? ` data-g="${g}"` : ""} aria-label="${g ? GEGENSTAENDE[g].name : platz ? PLAETZE.find((p) => p.id === platz)!.name + " (leer)" : "leer"}">
      ${g ? `<canvas width="120" height="120" data-bild="${g}"></canvas>` : platz ? `<span class="leer">${PLATZBILD[platz]}</span>` : ""}${platz ? `<small>${PLAETZE.find((p) => p.id === platz)!.name}</small>` : ""}${g && menge(wo) > 1 ? `<em class="menge">${menge(wo)}</em>` : ""}</button>`;
  const reiter = ohneReiter ? "" : `<div class="treiter"><button type="button" data-a="ausruestung" class="${art === "ausruestung" ? "an" : ""}">Ausrüstung</button><button type="button" data-a="rucksack" class="${art === "rucksack" ? "an" : ""}">Rucksack</button></div>`;
  const inhalt = art === "ausruestung"
    ? `<h2>Ausrüstung</h2><div class="zier"></div>${reiter}<div class="iplaetze"><div class="p-kopf">${feld(inv.angelegt.kopf, "kopf", "kopf")}</div><div class="p-waffe">${feld(inv.angelegt.waffe, "waffe", "waffe")}</div>
       <div class="p-brust">${feld(inv.angelegt.brust, "brust", "brust")}</div><div class="p-nebenhand">${feld(inv.angelegt.nebenhand, "nebenhand", "nebenhand")}</div><div class="p-beine">${feld(inv.angelegt.beine, "beine", "beine")}</div></div><p class="klein">Tippe auf einen Gegenstand: untersuchen oder ablegen.</p>`
    : `<h2>Rucksack</h2><div class="zier"></div>${reiter}<div class="faecher">${Array.from({ length: RUCKSACK_PLAETZE }, (_, i) => feld(inv.rucksack[i], "r" + i)).join("")}</div><p class="klein">${inv.rucksack.length ? "Tippe auf einen Gegenstand: untersuchen oder anlegen." : "Leer – abgelegte Ausrüstung und Beute landen hier."}</p>`;
  const f = tafel("taschen eigen", inhalt + `<div class="iwahl" hidden></div>`, zu);
  f.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]").forEach((c) => { const G = GEGENSTAENDE[c.dataset.bild!]; if (G.symbol) symbolMalen(c, G.symbol); else dingBild(c, G); });
  const neu = (a: "rucksack" | "ausruestung") => { f.hidden = true; f.innerHTML = ""; eigeneTasche(a, zu, ohneReiter); };
  f.querySelectorAll<HTMLElement>(".treiter [data-a]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const a = b.dataset.a as "rucksack" | "ausruestung"; if (a !== art) neu(a); }));
  const wahl = f.querySelector(".iwahl") as HTMLElement;
  /** neu zeichnen, sobald das geänderte Inventar da ist (vom Server oder sofort vom Gerät); zurück: abbrechen */
  const nachher = () => { let fertig = false; const g = () => { if (fertig) return; fertig = true; removeEventListener("ez-inventar", g); if (!f.hidden) neu(art); }; addEventListener("ez-inventar", g); const u = setTimeout(g, 2000); return () => { fertig = true; clearTimeout(u); removeEventListener("ez-inventar", g); }; };
  f.querySelectorAll<HTMLElement>(".ifeld.voll").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const g = b.dataset.g!, G = GEGENSTAENDE[g], angelegt = !b.dataset.wo!.startsWith("r");
    f.querySelectorAll(".ifeld").forEach((x) => x.classList.toggle("gewaehlt", x === b));
    const fallen = !angelegt && inventarAmServer() ? `<button type="button" data-t="fallen">Fallen lassen</button>` : "", n = menge(b.dataset.wo!);
    const haupt = angelegt ? `<button type="button" class="haupt" data-t="ablegen">Ablegen</button>` : G.platz ? `<button type="button" class="haupt" data-t="anlegen">Anlegen</button>` : "";
    wahl.hidden = false; wahl.innerHTML = `<b>${G.name}${n > 1 ? " ×" + n : ""}</b><div class="reihe"><button type="button" data-t="untersuchen">Untersuchen</button>${fallen}${haupt}</div>`;
    wahl.onclick = (ev) => { ev.stopPropagation(); const t = (ev.target as HTMLElement).closest<HTMLElement>("[data-t]")?.dataset.t; if (!t) return;
      if (t === "untersuchen") untersuchen(g, () => neu(art), zu);
      else if (t === "ablegen" && G.platz) { const n = nachher(); if (!ablegen(G.platz)) { n(); wahl.innerHTML = `<b>Der Rucksack ist voll.</b>`; return; } }
      else if (t === "anlegen") { nachher(); anlegen(g); }
      else if (t === "fallen") { nachher(); fallenLassen(Number(b.dataset.wo!.slice(1))); } }; })); /* mit Server-Inventar kommt das neue Inventar gleich zurück */
}
/** Untersuchen: die Werte eines Gegenstands */
/** Aktionsmenü zu einem Gegenstand im Rucksack (wo = "r0" …) oder in der Ausrüstung (wo = Platz): Ausrüsten bzw. Ablegen zuerst, dann Untersuchen, Fallen lassen */
/** #79: Tooltip eines Fachs – Name „… (s)“, Ladungen, gebundener Questlohn */
const dingTitel = (g: string, d?: { ladungen?: number; gebunden?: boolean; ladungArt?: "gruen"; reise?: number }): string => [anzeigeName(g, d), REISE_SCHMUCK[g] ? `Ladungen: ${reiseRest(g, d)} / ${REISE_SCHMUCK[g].ladungen} – reiben: ${REISE_SCHMUCK[g].ziele.map((z) => z.name).join(", ")}` : "", geladen(d) ? (d!.ladungArt === "gruen" ? `Grüne Ladungen: ${d!.ladungen} / 1000 – Treffer heilen selten 1 LP` : `Ladungen: ${d!.ladungen} / 1000`) : "", d && d.gebunden ? "Questlohn – nicht handelbar" : ""].filter(Boolean).join(" · ").replace(/"/g, "&quot;");
/** Aktionen eines Gegenstands im Tab; die erste führt kurzes Antippen aus */
function dingAktionen(wo: string, g: string): { kopf: string; farbe?: string; a: Aktion[] } | null {
  const G = GEGENSTAENDE[g]; if (!G) return null; const imRucksack = wo.startsWith("r"), n = imRucksack ? (inventar().anzahl || [])[Number(wo.slice(1))] || 1 : 1, a: Aktion[] = [];
  if (imRucksack) { const ds = (inventar().daten || [])[Number(wo.slice(1))]; if (istSchein(ds)) { /* Etappe 1: Lagerschein – nicht benutzbar; nur Untersuchen und Fallen lassen (Einzahlen in der Bank) */
    a.push({ text: "Untersuchen", sym: "🔍", tat: () => untersuchen(g, () => { /* zurück */ }, () => { /* zu */ }, ds) });
    if (inventarAmServer()) a.push({ text: "Fallen lassen", sym: "⬇️", tat: () => fallenLassen(Number(wo.slice(1))) });
    return { kopf: `Lagerschein: ${n.toLocaleString("de-DE")} × ${G.name}`, farbe: "#d8c69c", a }; } }
  { const pet = imRucksack ? petAusGegenstand(g) : null; /* #170 (KANON fd1014fd0): Pet als Gegenstand – aus dem Rucksack folgen lassen oder wegschicken */
    if (pet) a.push(inventar().petAktiv === pet ? { text: "Wegschicken", sym: "👋", tat: () => petBitten(null) } : { text: "Folgen lassen", sym: "🐾", tat: () => petBitten(pet) }); }
  if (!imRucksack && G.platz) a.push({ text: "Ablegen", sym: "⤵️", tat: () => { if (!ablegen(G.platz!)) chatSystem("Der Rucksack ist voll."); } });
  if (imRucksack && G.platz) a.push({ text: "Ausrüsten", sym: "🛡️", tat: () => anlegen(g) });
  if (imRucksack && G.trank) a.push(G.art === "Essen" ? { text: "Essen", sym: "🍞", tat: () => trinken(Number(wo.slice(1))) } : { text: "Trinken", sym: "🧪", tat: () => trinken(Number(wo.slice(1))) });
  /* Benutzen: bei Dingen ohne eigenen Zweck (Stämme, Erze, Leder …) die erste Aktion; danach Werkstatt oder anderen Gegenstand antippen */
  if (imRucksack && G.reise) { const i = Number(wo.slice(1)); /* #180: einmalige Reise (Wachtsiegel) – erst nachfragen, dann verbraucht; der Server prüft (Kampf, Ankerholm, Freigabe) und antwortet mit einem Text */
    a.push({ text: "Benutzen", sym: "🧭", tat: () => setTimeout(() => aktionsMenue(innerWidth / 2, innerHeight / 2, [{ kopf: `${G.name} benutzen? Es zerfällt dabei.`, farbe: SELTENHEITEN[G.seltenheit] ? SELTENHEITEN[G.seltenheit].farbe : undefined,
      aktionen: [{ text: "Reisen", sym: "🧭", tat: () => { reisen(i); } }, { text: "Abbrechen", sym: "✕", tat: () => { /* nichts */ } }] }]), 0) }); }
  if (g === REISEKARTE) a.push({ text: "Reisen", sym: "🗺", tat: () => setTimeout(() => wegsteinMenue(true), 0) }); /* Phase 9 (#102): einmal am Tag frei – der Server weiß, ob heute noch */
  if (imRucksack && g === "wegstein") a.push({ text: "Reiben", sym: "✨", tat: () => setTimeout(wegsteinMenue, 0) /* erst nach dem Schließen dieses Menüs */ });
  if (REISE_SCHMUCK[g] && inventarAmServer()) a.push({ text: "Reiben", sym: "✨", tat: () => setTimeout(() => schmuckMenue(g, wo), 0) }); /* Etappe 1: Amulett der Wacht – angelegt oder im Rucksack */   /* Phase 3a: Ziele wählen, der Server reist */
  if (imRucksack && !G.platz && !G.trank && !G.reise && g !== "splitter" && g !== "wegstein" && !petAusGegenstand(g)) a.push({ text: "Benutzen", sym: "✋", tat: () => { benutzen({ wo, g }); chatSystem(`${G.name} benutzen mit … (Werkstatt oder Gegenstand antippen)`); } });
  if (imRucksack && inventarAmServer()) { const eigen = rucksackRezepteFuer(g); /* #221: aus dem Gegenstand allein (Flachs → Sehne drehen) – der erste Klick bleibt „Benutzen“ */
    if (eigen.length) a.push({ text: eigen.length === 1 && eigen[0].ergebnis === "bogensehne" ? "Sehne drehen" : "Herstellen", sym: "🧵", tat: () => setTimeout(() => herstellAuswahl(eigen), 0) }); }
  const d = imRucksack ? (inventar().daten || [])[Number(wo.slice(1))] : (inventar().angelegtD || {})[wo as Platz]; /* #79 / #197: Daten des Exemplars */
  a.push({ text: "Untersuchen", sym: "🔍", tat: () => untersuchen(g, () => { /* zurück */ }, () => { /* zu */ }, d) });
  if (imRucksack && inventarAmServer() && ablegbar(g, d)) a.push({ text: "Fallen lassen", sym: "⬇️", tat: () => { if (!fallenGeschuetzt(g, d)) { fallenLassen(Number(wo.slice(1))); return; } /* wertvoll: erst bestätigen */
    setTimeout(() => aktionsMenue(innerWidth / 2, innerHeight / 2, [{ kopf: `${anzeigeName(g, d)} wirklich fallen lassen?`, farbe: SELTENHEITEN[G.seltenheit] ? SELTENHEITEN[G.seltenheit].farbe : undefined, aktionen: [{ text: "Ja, fallen lassen", sym: "⬇️", tat: () => fallenLassen(Number(wo.slice(1))) }, { text: "Abbrechen", sym: "✕", tat: () => { /* nichts */ } }] }]), 0); } }); /* #79: geladene Waffen nicht */
  return { kopf: anzeigeName(g, d) + (n > 1 ? ` ×${n}` : ""), farbe: SELTENHEITEN[G.seltenheit] ? SELTENHEITEN[G.seltenheit].farbe : undefined, a }; }
/** Wegstein reiben: die freigeschalteten Ziele (shared/wegstein.ts) zur Wahl – oder warum es nicht geht */
/** Etappe 1: Reise-Schmuck reiben – Ziele zur Wahl, darüber die übrigen Ladungen (leer: Hinweis auf den Bindestein) */
function schmuckMenue(g: string, wo: string): void { const R = REISE_SCHMUCK[g]; if (!R) return; const imRucksack = wo.startsWith("r");
  const d = imRucksack ? (inventar().daten || [])[Number(wo.slice(1))] : (inventar().angelegtD || {})[wo as Platz], rest = reiseRest(g, d), G = GEGENSTAENDE[g];
  if (rest <= 0) { chatSystem(`${G ? G.name : "Der Schmuck"} ist leer. Am Bindestein lädst du ihn wieder auf.`); return; }
  const ort = imRucksack ? fachOder(Number(wo.slice(1))) : { platz: wo };
  aktionsMenue(innerWidth / 2, innerHeight / 2, [{ kopf: `${G ? G.name : g} · ${rest} / ${R.ladungen} ${rest === 1 ? "Ladung" : "Ladungen"}`, farbe: G && SELTENHEITEN[G.seltenheit] ? SELTENHEITEN[G.seltenheit].farbe : undefined,
    aktionen: R.ziele.map((z) => ({ text: z.name, sym: "✨", tat: () => schmuckReiben(z.id, ort) })) }]); }
export function wegsteinMenue(karte = false): void { tippEinmal("wegstein"); const l = (inventar().ladungen || {}).wegstein || 0, ziele: { id: string; name: string }[] = splitternetzAn() ? freieSteine() : wegzieleFrei((id) => questStandB(id)); /* Etappe 1: das Splitternetz statt der alten Ziele */
  if (!ziele.length) { chatSystem("Der Stein bleibt kalt – er kennt noch keinen Ort. Agnes an der Linde in Weidenhain weiß mehr."); return; }
  if (karte) { aktionsMenue(innerWidth / 2, innerHeight / 2, [{ kopf: "Reisekarte · einmal am Tag frei", farbe: SELTENHEITEN.selten.farbe, aktionen: ziele.map((z) => ({ text: z.name, sym: "🗺", tat: () => wegsteinReiben(z.id) })) }]); return; }
  if (!l) { chatSystem("Der Wegstein ist leer. Lade ihn am Bindestein an der Linde in Weidenhain – 2 Splitter je Ladung."); return; }
  aktionsMenue(innerWidth / 2, innerHeight / 2, [{ kopf: `Wegstein · ${l} ${l === 1 ? "Ladung" : "Ladungen"}`, farbe: SELTENHEITEN.selten.farbe, aktionen: ziele.map((z) => ({ text: z.name, sym: "🧭", tat: () => wegsteinReiben(z.id) })) }]); }
/** Benutzen: Gegenstand a auf b im Rucksack (z. B. Bogensehne auf ungespannten Bogen) – ein Rezept „im Rucksack“ (shared/handwerk.ts), so oft es geht; der Server prüft Level und Zutaten */
/** #221: auch Werkzeug auf Zutat (Messer auf Stamm); passen mehrere Rezepte, wählt man (Mengenfenster: Oberfläche) */
function zusammensetzen(a: string, b: string): void {
  /* #221: in beiden Richtungen (Messer auf Stamm = Stamm auf Messer): alle Rucksack-Rezepte mit a und b als Zutat oder Werkzeug (shared/handwerk.ts) */
  const rs = rucksackRezepte(a, b); if (!rs.length) { chatSystem(benutzenHinweis(a, b)); return; } /* #221 Bugfix: sagen, was geht */
  herstellAuswahl(rs); }
/** Herstell-Auswahl über dem Chat für Rucksack-Rezepte (Schnitzen, Spannen, Sehne drehen): wie viele, bei mehreren Ergebnissen welches */
function herstellAuswahl(rs: Rezept[]): void {
  const inv = inventar(), hat = (g: string) => inv.rucksack.reduce((n, x, i) => n + (x === g ? (inv.anzahl && inv.anzahl[i]) || 1 : 0), 0);
  const L = skillStand((inv.berufe || {}).holzkunst || 0).L, wie = (r: Rezept) => Math.min(...r.zutaten.map((z) => Math.floor(Math.max(...z.g.map(hat)) / z.n)));
  const erg = rs.map((r) => { const G = GEGENSTAENDE[r.ergebnis]; return { id: r.id, name: G ? G.name : r.ergebnis, bild: G && G.bild, zeile: `${r.xp} XP · ${r.ticks} Ticks`, hoechstens: Math.max(1, wie(r)), zu: (r.beruf ? skillStand((inv.berufe || {})[r.beruf] || 0).L : L) < r.level ? `Level ${r.level}` : undefined }; });
  if (erg.length === 1 && !erg[0].zu && erg[0].hoechstens <= 1) { handwerkBitten("start", erg[0].id, 1); return; } /* nur eins möglich: gleich los */
  mengenFenster({ titel: "Was willst du herstellen?", ergebnisse: erg, los: (id, n) => handwerkBitten("start", id, n) }); }
function dingMenue(wo: string, g: string, px: number, py: number): void { const d = dingAktionen(wo, g); if (d) aktionsMenue(px, py, [{ kopf: d.kopf, farbe: d.farbe, aktionen: d.a }]); }
/* ---- Quests: Liste im Tab (nur Titel, Farbe nach Stand), Details als Pergament in der Bildschirmmitte ---- */
type QuestArt = "neu" | "aktiv" | "verfolgt" | "fertig";
interface QuestZeile { id: string; titel: string; ort: string; art: QuestArt; voraussetzungen: string[]; /** wie man sie beginnt (fehlt bei der ersten Quest: Jori kommt von selbst) */ start?: string; /** erledigte Schritte (durchgestrichen) und der aktuelle */ erledigt: string[]; jetzt: string; /** Questpunkte */ punkte: number; belohnung?: string }
const QART_TEXT: Record<QuestArt, string> = { neu: "nicht gestartet", aktiv: "gestartet", verfolgt: "wird verfolgt", fertig: "abgeschlossen" };
/* Questbuch: Filter und Sortierung (Wunsch des Nutzers 02.12.), je Gerät gemerkt */
type QFilter = "alle" | "offen" | "laufend" | "erledigt"; type QSort = "empfohlen" | "az" | "punkte";
const lokal = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
let questReiter: QFilter = (["alle", "offen", "laufend", "erledigt"] as const).find((x) => x === lokal("ez_quest_filter")) || "alle";
let questSort: QSort = (["empfohlen", "az", "punkte"] as const).find((x) => x === lokal("ez_quest_sort")) || "empfohlen";
const QFILTER: [QFilter, string, (q: QuestZeile) => boolean][] = [["alle", "Alle", () => true], ["offen", "Offen", (q) => q.art === "neu"], ["laufend", "Laufend", (q) => q.art === "aktiv" || q.art === "verfolgt"], ["erledigt", "Erledigt", (q) => q.art === "fertig"]];
const QSORT: [QSort, string][] = [["empfohlen", "Empfohlen"], ["az", "A–Z"], ["punkte", "Questpunkte"]];
function questSortieren(l: QuestZeile[]): QuestZeile[] { const az = (a: QuestZeile, b: QuestZeile) => a.titel.localeCompare(b.titel, "de");
  return [...l].sort(questSort === "az" ? az : questSort === "punkte" ? (a, b) => b.punkte - a.punkte || az(a, b) : (a, b) => empfohlen(a.id) - empfohlen(b.id) || az(a, b)); }
/** Alle Quests mit ihrem Stand – alles aus den Quest-Daten (shared/quests.ts, shared/questbau.ts) */
function questListe(): QuestZeile[] {
  return QUESTS_B.filter((q) => !q.einsteiger /* #190: Ankerholm zählt nicht als Quest – nicht im Questbuch */).map((q) => { const st = questStandB(q.id), l = QB.lage(q, st);
    return { id: q.id, titel: q.titel, ort: q.ort, art: l.phase === "fertig" ? "fertig" : questVerfolgt(q.id) ? "verfolgt" : l.phase === "laeuft" ? "aktiv" : "neu", voraussetzungen: (q.voraussetzungen || []).map((v) => v.text),
      start: q.start, erledigt: QB.erledigteSchritte(q, st), jetzt: QB.questlog(q, st), punkte: q.punkte || 0, belohnung: q.belohnungText + (q.punkte ? ` · ${q.punkte} ${q.punkte > 1 ? "Questpunkte" : "Questpunkt"}` : "") }; }); }
/** Aktionsmenü einer Quest (lange drücken / Rechtsklick): Details öffnen, Verfolgen */
function questMenue(id: string, px: number, py: number): void { const q = questListe().find((x) => x.id === id); if (!q) return;
  const a: Aktion[] = [{ text: "Details öffnen", sym: "📜", tat: () => questDetails(id) }];
  if (q.art !== "fertig") a.push({ text: q.art === "verfolgt" ? "Nicht mehr verfolgen" : "Verfolgen", sym: "🧭", tat: () => questVerfolgen(q.art !== "verfolgt", id) });
  aktionsMenue(px, py, [{ kopf: q.titel, farbe: FARBE_QUEST, aktionen: a }]); }
const FARBE_QUEST = "#ffd86a";
/** Quest im Detail auf Pergament in der Bildschirmmitte; frischt sich auf, solange es offen ist (erledigte Schritte durchgestrichen, darunter der aktuelle) */
function questDetails(id: string): void {
  const html = (): string => { const q = questListe().find((x) => x.id === id); if (!q) return "";
    /* Kopf in einer Zeile (Titel, Ort · Stand, Verfolgen), darunter zwei Spalten: links die Aufgabe (aktueller Schritt groß, erledigte darunter), rechts Start, Voraussetzungen, Belohnung */
    return `<div class="qkopf"><i class="qpunkt ${q.art}" aria-hidden="true"></i><div class="qtitel"><h2>${q.titel}</h2><p class="qort">${q.ort} · ${QART_TEXT[q.art]}</p></div>
      ${q.art !== "fertig" ? `<button type="button" class="qverfolgen${q.art === "verfolgt" ? " an" : ""}" data-qv="1" aria-pressed="${q.art === "verfolgt"}">🧭 ${q.art === "verfolgt" ? "Wird verfolgt" : "Verfolgen"}</button>` : ""}</div>
      <div class="qspalten"><div class="qlinks"><h3>${q.art === "fertig" ? "Abschluss" : "Aufgabe"}</h3><p class="qjetzt ${q.art === "fertig" ? "ende" : ""}">${q.jetzt}</p>
        ${q.erledigt.length ? `<h3>Erledigt <small>${q.erledigt.length}</small></h3><ol class="qschritte">${q.erledigt.map((t) => `<li>${t}</li>`).join("")}</ol>` : ""}</div>
      <div class="qrechts">${q.start ? `<h3>So startest du</h3><p>${q.start}</p>` : ""}
        <h3>Voraussetzungen</h3>${q.voraussetzungen.length ? `<ul class="qvor">${q.voraussetzungen.map((v) => `<li>${v}</li>`).join("")}</ul>` : `<p class="qkeine">Keine</p>`}
        ${q.belohnung ? `<h3>Belohnung${q.art === "fertig" ? " <small>erhalten</small>" : ""}</h3><p class="qbelohnung">${q.belohnung.replace(/^Belohnung:\s*/, "")}</p>` : ""}</div></div>`; };
  let inh: HTMLElement | null = null; const neu = () => { if (!inh) return; if (!inh.isConnected) { removeEventListener("ez-quest", neu); return; } const h = html(); if ((inh as HTMLElement & { _h?: string })._h !== h) { (inh as HTMLElement & { _h?: string })._h = h; inh.innerHTML = h; } };
  const f = tafelZeigen("questinfo", `<div class="qinhalt"></div>`, () => removeEventListener("ez-quest", neu)); inh = f.querySelector(".qinhalt") as HTMLElement;
  inh.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("[data-qv]")) { e.stopPropagation(); questVerfolgen(!questVerfolgt(id), id); } });
  addEventListener("ez-quest", neu); neu(); }
/** Infoblatt zu einem Skill (in der Bildschirmmitte): wofür er gut ist, wie man XP bekommt, Stand */
const SKILL_INFO: Record<Skill, { wofuer: string; xp: string }> = {
  geschick: { wofuer: "Wie oft du im Nahkampf triffst (Angriffswurf = (Geschick + Stilbonus + 8) × (Geschick-Bonus der Ausrüstung + 64)). Beim Sprinten: wie lange die Ausdauer reicht und wie schnell sie zurückkommt.", xp: "Nahkampf im Stil Akkurat: 4 XP je abgezogenem Lebenspunkt. Im Stil Ausgewogen: 1,33 XP." },
  staerke: { wofuer: "Wie hart du im Nahkampf zuschlägst: dein höchster Schaden (Max Hit) steigt mit der Stärke und dem Stärke-Bonus der gesamten Ausrüstung.", xp: "Nahkampf im Stil Aggressiv: 4 XP je abgezogenem Lebenspunkt. Im Stil Ausgewogen: 1,33 XP." },
  fernkampf: { wofuer: "Wie oft du mit Bogen oder Armbrust triffst und wie hoch dein höchster Schaden (Max Hit) ist – zusammen mit der Fernkampf-Stärke der Ausrüstung.", xp: "Fernkampf in den Stilen Akkurat und Schnell: 4 XP je abgezogenem Lebenspunkt. Im Stil Fern: 2 XP." },
  magie: { wofuer: "Wie oft du mit dem Stab triffst und wie hoch dein höchster Schaden (Max Hit) ist – zusammen mit der Magie-Stärke der Ausrüstung. Außerdem zählt sie zu 70 % für deine Verteidigung gegen Magie.", xp: "Magie in den Stilen Akkurat und Schnell: 2 XP je abgezogenem Lebenspunkt. Im Stil Defensiv: 1,33 XP." },
  lp: { wofuer: "Deine Lebenspunkte: so viele wie dein Lebenspunkte-Level (du startest auf Level 10). Sie regenerieren 1 LP je 50 Sekunden.", xp: "Mit jeder Waffe und in jedem Stil: 1,33 XP je Schadenspunkt, den du verursachst." },
  defense: { wofuer: "Deine Verteidigung gegen Nah- und Fernkampf und zu 30 % gegen Magie (dazu kommen die Boni deiner Rüstung und des Stils).", xp: "Je abgezogenem Lebenspunkt: Nahkampf Verteidigung 4 XP, Ausgewogen 1,33 XP · Fernkampf Fern 2 XP · Magie Defensiv 1 XP. Ein Block gibt keine XP mehr." },
};
function skillInfo(k: Skill): void { /* Kampf-Skills: dasselbe Skillbuch wie die Berufe, mit dem Reiter „Info“ */
  skillBuch({ zeichen: SKILL_ZEICHEN[k], name: k === "lp" ? "Lebenspunkte" : SKILL_NAME[k], S: skillStand(skillsLesen()[k], k), reiter: k === "lp" ? [] : kampfFreischaltungen(k), text: [SKILL_INFO[k].wofuer, SKILL_INFO[k].xp] }); }
/** Info-Fenster der Berufe: Wofür, So steigst du auf */
const BERUF_TEXT: Record<string, [string, string]> = Object.fromEntries(BERUFE.map((b) => [b.id, [b.wofuer, b.aufstieg]]));
function berufInfo(k: string): void {
  const S = skillStand((inventar().berufe || {})[k] || 0);
  tafelZeigen("skillinfo", `<div class="skopf"><span class="sz gross">${BERUF_ZEICHEN[k]}</span><div><h2>${BERUF_NAME[k]}</h2><small>Level ${S.L}${S.L < 100 ? ` · ${S.im} / ${S.bis} XP bis Level ${S.L + 1}` : " · höchstes Level"}</small></div></div><div class="zier"></div>
    <h3>Wofür</h3><p>${BERUF_TEXT[k] ? BERUF_TEXT[k][0] : ""}</p>
    <h3>So steigst du auf</h3><p>${BERUF_TEXT[k] ? BERUF_TEXT[k][1] : ""}</p>`, () => { /* zu */ }); }
/** Untersuchen-Fenster eines Gegenstands (auch aus dem Aktionsmenü am Boden) */
export function gegenstandUntersuchen(g: string, zurueck: () => void = () => { /* zurück */ }): void { untersuchen(g, zurueck, () => { /* zu */ }); }
/** Bild eines Gegenstands auf eine Leinwand (Symbol oder Figurenebene/3D-Teil) – für das Ladenfenster */
export function gegenstandMalen(c: HTMLCanvasElement, g: string): void { const G = GEGENSTAENDE[g]; if (!G) return; if (G.symbol) symbolMalen(c, G.symbol); else dingBild(c, G); }
/** #197: Besonderheiten eines Gegenstands, die werteVon nicht zeigt – aus den Effekt-Feldern gebaut (Schaden gegen Familien, Fähigkeit an Rüstung,
 *  Ladung des Exemplars, nicht tauschbar/gebunden). d: Daten des Exemplars (Ladungen, gebunden), wenn bekannt */
const FAMILIE_NAME: Record<string, string> = { wald: "Wesen des Waldes", untot: "Untote", wild: "wilde Tiere" };
function besonderheiten(g: string, d?: { ladungen?: number; gebunden?: boolean; ladungArt?: string }): [string, string][] {
  const G = GEGENSTAENDE[g]; if (!G) return []; const z: [string, string][] = [];
  for (const [f, v] of Object.entries((G.waffe && G.waffe.gegen) || {})) z.push([`Gegen ${FAMILIE_NAME[f] || f}`, `+${Math.round(v * 100)} % Schaden`]);
  if (G.passiv && !G.waffe) z.push(["Geladen", `${G.passiv.name}: ${Math.round(G.passiv.chance * 100)} % je Treffer – ${G.passiv.text}`]);
  if (d && d.ladungen && d.ladungen > 0) z.push(["Ladung", d.ladungArt === "gruen" ? `${d.ladungen} / 1000 grün – Treffer heilen selten 1 LP` : `${d.ladungen} / 1000 (s)`]);
  if (G.untauschbar) z.push(["Handel", "Nicht tauschbar"]); else if (d && d.gebunden) z.push(["Handel", "Gebunden – nicht handelbar"]);
  return z; }
function untersuchen(g: string, zurueck: () => void, zu: () => void, d?: { ladungen?: number; gebunden?: boolean }): void {
  const G = GEGENSTAENDE[g], f = $("#ez-konto"); f.hidden = true; f.innerHTML = "";
  const t = tafel("taschen eigen untersuchen", `<h2>${G.name}</h2><div class="zier"></div><p class="iart"><span class="isel s-${G.seltenheit}">${SELTENHEITEN[G.seltenheit].name}</span> · ${G.art}${G.platz ? " · " + PLAETZE.find((p) => p.id === G.platz)!.name : ""}</p>
    <canvas class="igross" width="220" height="220" data-bild="${g}"></canvas><dl class="iwerte">${werteVon(G).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}${besonderheiten(g, d).map(([k, v]) => `<dt class="ibes">${k}</dt><dd class="ibes">${v}</dd>`).join("")}</dl>${Object.values(SETS).filter((st) => st.teile.includes(g)).map((st) => { const an = aktiveSets(Object.values(inventar().angelegt)).includes(st), n = st.teile.filter((t) => Object.values(inventar().angelegt).includes(t)).length; return `<p class="iset${an ? " an" : ""}"><b>${st.name} (${n}/${st.teile.length})</b><br>${st.text}</p>`; }).join("")}
    <p class="klein">${G.text}</p><div class="reihe"><button type="button" class="haupt" data-t="zurueck">Zurück</button></div>`, zu); /* ✕ oder Esc: ganz schließen – das Spiel läuft weiter (früher blieb es gesperrt) */
  { const c = t.querySelector("canvas") as HTMLCanvasElement; if (G.symbol) symbolMalen(c, G.symbol); else dingBild(c, G); }
  (t.querySelector('[data-t="zurueck"]') as HTMLElement).addEventListener("click", (e) => { e.stopPropagation(); t.hidden = true; t.innerHTML = ""; zurueck(); });
}
/** Rucksack und Ausrüstung: mit eigenem Helden das echte Inventar, sonst (Kampagnen ohne eigenen Helden) das bisherige Grundgerüst */
export function taschenTafel(art: "rucksack" | "ausruestung", held: string, zu: () => void, ohneReiter = false): void {
  if (aktiverHeld()) { eigeneTasche(art, zu, ohneReiter); return; }
  const D = HELDEN[held] || HELDEN.schildwaechter, PLAETZE = ["Kopf", "Hals", "Schultern", "Brust", "Hände", "Gürtel", "Beine", "Füße", "Waffe", "Nebenhand", "Ring", "Ring"];
  const reiter = `<div class="treiter"><button type="button" data-a="ausruestung" class="${art === "ausruestung" ? "an" : ""}">Ausrüstung</button><button type="button" data-a="rucksack" class="${art === "rucksack" ? "an" : ""}">Rucksack</button></div>`;
  const inhalt = art === "rucksack"
    ? `<h2>Rucksack</h2><div class="zier"></div>${reiter}<div class="faecher">${Array.from({ length: 24 }, () => "<i></i>").join("")}</div><p class="klein">Noch leer – Gegenstände und Beute kommen mit dem Inventar.</p>`
    : `<h2>Ausrüstung</h2><div class="zier"></div>${reiter}<div class="puppe"><div class="plaetze l">${PLAETZE.slice(0, 6).map((p) => `<i title="${p}"><small>${p}</small></i>`).join("")}</div>
       <img src="../${D.bild}" alt="${D.name}"><div class="plaetze r">${PLAETZE.slice(6).map((p) => `<i title="${p}"><small>${p}</small></i>`).join("")}</div></div><p class="klein">${D.name} · ${D.klasse}. Ausrüstung kommt mit dem Inventar.</p>`;
  const f = tafel("taschen", inhalt, zu);
  f.querySelectorAll<HTMLElement>(".treiter [data-a]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const a = b.dataset.a as "rucksack" | "ausruestung"; if (a !== art) { f.hidden = true; f.innerHTML = ""; taschenTafel(a, held, zu); } }));
}
/** Alle Quests auf einen Blick: je Kampagne der nächste Schritt und die Sterne */
/** Laden eines Händlers (24.11.2026): Sortiment mit Seltenheit und Preis in Seelensplittern, dazu der eigene Splitter-Stand.
    Kaufen prüft den Stand; das eigentliche Kaufen (Splitter abziehen, Gegenstand in den Rucksack) kommt mit dem Inventar auf dem Server. */
const WARENBILD: Record<string, string> = {
  beil: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 6l3 3-17 31-4-2z" fill="#8a5a32"/><path d="M27 7c6-3 14 0 17 7-5 1-10 1-14-2l-3-5z" fill="currentColor"/><path d="M27 7l3 5" stroke="#00000055" stroke-width="1.5"/></svg>',
  spitzhacke: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M25 12l3 2-14 28-4-2z" fill="#8a5a32"/><path d="M8 14c8-8 22-10 34-4-1 2-2 3-3 3-10-4-20-3-28 3z" fill="currentColor"/></svg>',
  hammer: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 18l4 0 0 26-4 0z" fill="#8a5a32"/><rect x="12" y="8" width="24" height="11" rx="2" fill="currentColor"/></svg>' };
export function ladenTafel(laden: { name: string; haendler: string; gruss: string; waren: { id: string; name: string; art: string; seltenheit: string; preis: number; text: string }[] }, zu: () => void): void {
  let splitter = 0; try { splitter = Number(localStorage.getItem("ez_seelen")) || 0; } catch { /* privat */ }
  if (!document.getElementById("ez-laden-stil")) { const st = document.createElement("style"); st.id = "ez-laden-stil"; st.textContent = `
#ez-konto .tafel.laden { width: min(620px, 100%); text-align: left; }
#ez-konto .laden .gruss { margin: 8px 0 12px; font-style: italic; color: #d9c9a2; text-align: center; }
#ez-konto .laden .stand { display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 10px; font: 600 15px Cinzel, Georgia, serif; color: #f0d48a; }
#ez-konto .laden .stand em { font-style: normal; color: #8fc6ff; }
#ez-konto .laden ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
#ez-konto .laden li { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 8px 10px; border: 1px solid #5d4a2e; border-radius: 8px; background: rgba(0,0,0,.28); }
#ez-konto .laden li .bild { width: 52px; height: 52px; display: grid; place-items: center; border-radius: 8px; border: 2px solid #9a9a9a; background: radial-gradient(#2b2a2a, #141313); color: #cfd3d8; }
#ez-konto .laden li.selten .bild { border-color: #4f8fe8; box-shadow: 0 0 10px rgba(79,143,232,.5); color: #b9d4ff; }
#ez-konto .laden li .bild svg { width: 40px; height: 40px; }
#ez-konto .laden li b { display: block; font: 600 16px Cinzel, Georgia, serif; color: #efe2c4; } #ez-konto .laden li.selten b { color: #8fc6ff; }
#ez-konto .laden li small { display: block; color: #a8966a; } #ez-konto .laden li .art { font: 600 11px Inter, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #9a9a9a; } #ez-konto .laden li.selten .art { color: #4f8fe8; }
#ez-konto .laden li .kauf { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
#ez-konto .laden li .preis { font: 600 16px Cinzel, Georgia, serif; color: #f0d48a; white-space: nowrap; } #ez-konto .laden li .preis.zuwenig { color: #d9776a; }
#ez-konto .laden li button { font: 600 13px Cinzel, Georgia, serif; letter-spacing: .05em; padding: 6px 14px; border-radius: 6px; border: 1px solid #d6b066; background: linear-gradient(#4b2a78, #2c1748); color: #efe2c4; cursor: pointer; }
#ez-konto .laden li button:disabled { opacity: .5; cursor: default; } #ez-konto .laden .meldung { min-height: 1.4em; margin: 10px 0 0; text-align: center; color: #d9c9a2; }`; document.head.appendChild(st); }
  const zeile = (w: { id: string; name: string; art: string; seltenheit: string; preis: number; text: string }) => `<li class="${w.seltenheit}"><span class="bild">${WARENBILD[w.art] || ""}</span>
    <span><b>${w.name}</b><span class="art">${w.seltenheit === "selten" ? "Selten" : "Einfach"}</span><small>${w.text}</small></span>
    <span class="kauf"><span class="preis${splitter < w.preis ? " zuwenig" : ""}">◈ ${w.preis}</span><button type="button" data-kauf="${w.id}"${splitter < w.preis ? " disabled" : ""}>Kaufen</button></span></li>`;
  const f = tafel("laden", `<h2>${laden.name}</h2><div class="zier"></div><p class="gruss">${laden.haendler}: „${laden.gruss}“</p>
    <p class="stand">Deine Splitter: <em>◈ ${splitter}</em></p><ul>${laden.waren.map(zeile).join("")}</ul><p class="meldung" role="status"></p>
    <p class="klein">Preise in Seelensplittern. Gekaufte Werkzeuge landen im Rucksack, sobald das Inventar da ist.</p>`, zu);
  f.querySelectorAll<HTMLButtonElement>("[data-kauf]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const w = laden.waren.find((q) => q.id === b.dataset.kauf); if (!w) return;
    (f.querySelector(".meldung") as HTMLElement).textContent = `„${w.name}“ für ◈ ${w.preis}: Kaufen wird freigeschaltet, sobald der Rucksack Gegenstände speichert.`; }));
}

export function questTafel(zu: () => void): void {
  const zeilen = Object.entries(QUESTS).map(([ort, Q]) => { const m = merkerVon(ort), offen = Q.haupt.find((s) => !m[s.fertig]), begonnen = Object.keys(m).length > 0;
    return `<li class="${offen ? "" : "fertig"}"><b>${Q.titel}</b><small>${Q.ort} · Stufe ${Q.stufe} · <span class="sterne">${sternText(ort)}</span></small><span>${!begonnen ? "Noch nicht begonnen – über die Weltkarte aufbrechen" : offen ? "Als Nächstes: " + offen.text : "Abgeschlossen"}</span></li>`; }).join("");
  tafel("quests", `<h2>Quests</h2><div class="zier"></div><ul class="qliste">${zeilen}</ul><p class="klein">Die Schritte im Einzelnen siehst du im jeweiligen Dorf.</p>`, zu);
}
/** Eine Tafel für das, was noch kommt (Angriffsstil, Quests, Skills): Name, Zeichen und ein kurzer Hinweis */
export function baldTafel(titel: string, zeichen: keyof typeof RZEICHEN, zu: () => void): void {
  tafel("bald", `<h2>${titel}</h2><div class="zier"></div><div class="bald-zeichen">${RZEICHEN[zeichen]}</div><p class="klein">Kommt bald – hier entsteht gerade etwas.</p>`, zu); }
/** Angriffsstil: die Stile der angelegten Waffe mit den Werten, die sich daraus ergeben (Kampfregeln v3) */
export function stilTafel(zu: () => void): void {
  const zeichnen = () => { const art = kampfartJetzt(), jetzt = stilLesen(art), x = skillsLesen(), an = inventar().angelegt, w = an.waffe ? GEGENSTAENDE[an.waffe] : null, z = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",");
    const zeile = (i: number) => { const k = kampfwerte(x, an, i, skillPlus(wirkungenJetzt())), W = k.waffe, schaden = W.art === "magie" ? `${Math.max(1, Math.round(W.schaden[0] + W.plus))}–${Math.max(1, Math.round(W.schaden[1] + W.plus))}` : `${W.schaden[0]}–${W.schaden[1]}`;
      return `<button type="button" class="stil${i === jetzt ? " an" : ""}" data-s="${i}"><b>${STILE[art][i].name}</b><small>${STILE[art][i].text}</small>
        <span class="werte"><em>Treffer ${z(k.angriff[art])}</em><em>Schaden ${schaden}</em><em>${W.ticks} Ticks · ${z(W.ticks * TICK)} s</em><em>${art === "nah" ? "Nahkampf" : z(W.reich) + " Felder"}</em></span></button>`; };
    return `<h2>Angriffsstil</h2><div class="zier"></div><p class="klein">${w ? w.name : "Fäuste"} · ${art === "nah" ? "Nahkampf" : art === "fern" ? "Fernkampf" : "Magie"}</p><div class="stile">${STILE[art].map((_, i) => zeile(i)).join("")}</div>
      <p class="klein">Der Stil gilt für alle Waffen dieser Kampfart. Getroffen wird, wenn dein Trefferwurf höher ist als der Abwehrwurf des Gegners.</p>`; };
  const f = tafel("stiltafel", zeichnen(), zu), neu = () => { const t = f.querySelector(".tafel") as HTMLElement; t.innerHTML = t.innerHTML.replace(/<h2>[\s\S]*$/, "") + zeichnen(); binden(); };
  const binden = () => f.querySelectorAll<HTMLElement>("[data-s]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); stilSetzen(kampfartJetzt(), Number(b.dataset.s)); neu(); }));
  binden(); }
/* ---------- Tabs neben der Leiste (3D-Welt): Angriffsstil, Rucksack, Ausrüstung, Skills ----------
 * Oben bündig mit dem obersten Knopf, unten mit dem untersten, rechts mit dem Chat. Immer nur einer offen; nochmal antippen schließt; der Knopf leuchtet. */
export type TabArt = "stil" | "rucksack" | "ausruestung" | "skills" | "quests" | "freunde" | "jagd";
let tabJetzt: TabArt | null = null;
const tabEl = () => document.getElementById("ez-" + tabJetzt + "tab");
/** Tab öffnen/schließen. false: geht nicht (ohne eigenen Helden gibt es Rucksack und Ausrüstung nur als Tafel) */
/** Handel (#71): solange gesetzt, bleibt der Rucksack offen und gesperrt (kein anderer Reiter, kein ✕); Antippen/lange drücken geht an den Handel.
 *  klasse(wo): zusätzliche Klasse je Fach (z. B. „imhandel“ = schon ganz angeboten, „aus“ = nicht handelbar) */
interface RucksackUebernahme { titel: string; klick: (wo: string, g: string, x: number, y: number, lang: boolean) => void; klasse?: (wo: string) => string }
let uebernahme: RucksackUebernahme | null = null;
export function rucksackUebernehmen(u: RucksackUebernahme | null): void { const war = uebernahme; uebernahme = u; document.body.classList.toggle("rucksack-gesperrt", Boolean(u)); /* übrige Leistensymbole ruhen, solange ein Fenster den Rucksack übernimmt */
  if (u && tabJetzt !== "rucksack") seitenTab("rucksack"); else if (!u && war && tabJetzt === "rucksack") { tabZu(); return; } const el = tabEl(); if (el) { (el as HTMLElement & { _html?: string })._html = ""; tabZeichnen(); } }
export function seitenTab(art: TabArt): boolean {
  if (uebernahme && tabJetzt === "rucksack") return true; /* Handel offen: der Rucksack bleibt, andere Reiter warten („erledigt“ – sonst öffnet die Leiste ersatzweise das große Fenster) */
  if ((art === "rucksack" || art === "ausruestung") && !aktiverHeld()) return false;
  const war = tabJetzt; tabZu(); tabWahl = null; if (war === art) return true;
  tabJetzt = art; const el = document.createElement("aside"); el.id = "ez-" + art + "tab"; el.className = "seitentab tab-" + art; el.setAttribute("aria-label", TAB_NAME[art]); document.body.appendChild(el);
  document.querySelector(`#ez-leiste [data-l="${art}"], #ez-leiste-r [data-l="${art}"]`)?.classList.add("an");
  for (const t of ["pointerdown", "keydown", "keyup", "wheel"]) el.addEventListener(t, (e) => e.stopPropagation());
  { /* mit dem Finger ziehen = scrollen (die Seite sperrt Wischgesten für die Kamera, deshalb hier selbst); wer gezogen hat, tippt danach nichts an */
    let zug: { id: number; y: number; top: number; weit: number } | null = null, gezogen = false;
    el.addEventListener("pointerdown", (e) => { gezogen = false; zug = e.pointerType === "mouse" || (art === "rucksack" && (e.target as HTMLElement).closest(".ifeld.voll")) /* auf einem Gegenstand: ziehen = umsortieren, nicht scrollen */ ? null : { id: e.pointerId, y: e.clientY, top: (el.querySelector<HTMLElement>(".qliste") || el.querySelector<HTMLElement>(".tinhalt") || el).scrollTop, weit: 0 }; });
    el.addEventListener("pointermove", (e) => { if (!zug || e.pointerId !== zug.id) return; const dy = e.clientY - zug.y; zug.weit = Math.max(zug.weit, Math.abs(dy)); if (zug.weit > 6) { gezogen = true; const i = el.querySelector<HTMLElement>(".qliste") || el.querySelector<HTMLElement>(".tinhalt") || el; i.scrollTop = zug.top - dy; } });
    const ende = (e: PointerEvent) => { if (zug && e.pointerId === zug.id) zug = null; }; el.addEventListener("pointerup", ende); el.addEventListener("pointercancel", ende);
    el.addEventListener("click", (e) => { if (gezogen) { gezogen = false; e.stopPropagation(); e.preventDefault(); } }, true); }
  if (art === "rucksack") rucksackZiehen(el);
  langDruecken(el, (e) => { const qz = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-quest]"); if (qz) { questMenue(qz.dataset.quest!, e.clientX, e.clientY); return true; }
    const sk = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-skill],[data-beruf]"); if (sk) { skillMenue(sk.dataset.skill ? "skill" : "beruf", (sk.dataset.skill || sk.dataset.beruf)!, e.clientX, e.clientY); return true; }
    const f = (e.target as HTMLElement | null)?.closest<HTMLElement>(".ifeld.voll"); if (!f) return false; if (uebernahme && tabJetzt === "rucksack") { uebernahme.klick(f.dataset.wo!, f.dataset.g!, e.clientX, e.clientY, true); return true; } dingMenue(f.dataset.wo!, f.dataset.g!, e.clientX, e.clientY); return true; }); /* lange drücken (Handy, auch iPhone-Safari) oder Rechtsklick = Aktionsmenü */
  el.addEventListener("change", (e) => { const sel = (e.target as HTMLElement).closest<HTMLSelectElement>("select[data-qs]"); if (!sel) return; questSort = (sel.value as QSort) || "empfohlen"; try { localStorage.setItem("ez_quest_sort", questSort); } catch { /* privat */ } tabZeichnen(); });
  el.addEventListener("click", tabKlick); addEventListener("ez-benutzen", () => tabZeichnen()); tabZeichnen(); tabLage(); addEventListener("resize", tabLage);
  for (const t of ["ez-inventar", "ez-skills", "ez-stil", "ez-quest", "ez-freunde-neu", "ez-jagd-stand"]) addEventListener(t, tabZeichnen);
  if (art === "freunde") { freundeBeobachten(true); el.addEventListener("submit", (e) => { e.preventDefault(); freundFormular(e.target as HTMLFormElement); }); document.querySelector('[aria-label="Freunde"]')?.classList.add("an"); }
  return true; }
/** Rucksack umsortieren: einen Gegenstand mit Finger oder Maus auf ein anderes Fach ziehen – die beiden tauschen (auf ein leeres Fach: ans Ende).
    Erst ab 10 px Bewegung (sonst bleibt es Antippen bzw. langes Drücken = Menü); der Server tauscht und schickt das Inventar zurück. */
function rucksackZiehen(el: HTMLElement): void {
  let z: { id: number; von: number; vonFach: number; x: number; y: number; geist: HTMLElement | null; ueber: HTMLElement | null } | null = null, gezogen = false;
  const fachBei = (x: number, y: number): HTMLElement | null => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>(".ifeld[data-fach]") || null; /* #220: auch leere Fächer */
  el.addEventListener("pointerdown", (e) => { gezogen = false; if (e.button !== 0) return; const f = (e.target as HTMLElement).closest<HTMLElement>('.ifeld.voll[data-wo^="r"]'); if (!f) return;
    z = { id: e.pointerId, von: Number(f.dataset.wo!.slice(1)), vonFach: Number(f.dataset.fach ?? -1), x: e.clientX, y: e.clientY, geist: null, ueber: null }; });
  el.addEventListener("pointermove", (e) => { if (!z || e.pointerId !== z.id) return;
    if (!z.geist) { if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 10) return; const f = el.querySelector<HTMLElement>(`.ifeld[data-wo="r${z.von}"]`); if (!f) { z = null; return; }
      const r = f.getBoundingClientRect(), g = f.cloneNode(true) as HTMLElement; const c0 = f.querySelector("canvas"), c1 = g.querySelector("canvas"); if (c0 && c1) (c1 as HTMLCanvasElement).getContext("2d")?.drawImage(c0, 0, 0);
      g.className = "ifeld voll ez-ziehgeist"; g.style.cssText = `position:fixed;left:0;top:0;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:90;opacity:.85;transform:translate(${e.clientX - r.width / 2}px,${e.clientY - r.height / 2}px) scale(1.1)`;
      document.body.appendChild(g); z.geist = g; f.classList.add("zieht"); menueZu(); /* erst gehalten, dann gezogen: das Menü des langen Drückens läge sonst über dem Zielfach (#109) */ try { el.setPointerCapture(e.pointerId); } catch { /* egal */ } }
    e.preventDefault(); const g = z.geist; g.style.transform = `translate(${e.clientX - g.offsetWidth / 2}px,${e.clientY - g.offsetHeight / 2}px) scale(1.1)`;
    const u = fachBei(e.clientX, e.clientY); if (u !== z.ueber) { z.ueber?.classList.remove("ziel"); z.ueber = u; u?.classList.add("ziel"); } });
  const ende = (e: PointerEvent, ok: boolean) => { if (!z || e.pointerId !== z.id) return; const q = z; z = null; if (!q.geist) return;
    q.geist.remove(); q.ueber?.classList.remove("ziel"); el.querySelector(".zieht")?.classList.remove("zieht"); gezogen = true;
    const u = ok ? fachBei(e.clientX, e.clientY) : null; if (u) { const nach = Number(u.dataset.fach); if (q.vonFach >= 0 && nach >= 0) { if (nach !== q.vonFach) tauschenFach(q.vonFach, nach); } else { const j = Number(u.dataset.wo!.slice(1)); if (j !== q.von) tauschenBitten(q.von, j); } } }; /* #220: Fach → Fach (leer: verschieben) */
  el.addEventListener("pointerup", (e) => ende(e, true)); el.addEventListener("pointercancel", (e) => ende(e, false));
  el.addEventListener("click", (e) => { if (gezogen) { gezogen = false; e.stopPropagation(); e.preventDefault(); } }, true);
  el.style.touchAction = "none"; }
const TAB_NAME: Record<TabArt, string> = { stil: "Angriffsstil", rucksack: "Rucksack", ausruestung: "Ausrüstung", skills: "Skills", quests: "Quests", freunde: "Freunde", jagd: "Jagdauftrag" };
function tabZu(): void { werteZu(); const el = tabEl(); if (el) el.remove(); if (tabJetzt) document.querySelector(`#ez-leiste [data-l="${tabJetzt}"], #ez-leiste-r [data-l="${tabJetzt}"]`)?.classList.remove("an"); tabJetzt = null;
  removeEventListener("resize", tabLage); for (const t of ["ez-inventar", "ez-skills", "ez-stil", "ez-quest", "ez-freunde-neu", "ez-jagd-stand"]) removeEventListener(t, tabZeichnen); freundeBeobachten(false); document.querySelector('[aria-label="Freunde"]')?.classList.remove("an"); }
/** Angriffsstil-Tab (alter Name) */
export const stilTab = (): void => { seitenTab("stil"); };
function tabLage(): void {
  const el = tabEl(), k = [...document.querySelectorAll<HTMLElement>("#ez-leiste [data-l]")]; if (!el || !k.length) return;
  if (document.body.classList.contains("hud-rechts")) { /* Seitenfenster links an den Leisten rechts: von unter der Minikarte bis unten */
    const leiste = document.getElementById("ez-leiste")!.getBoundingClientRect(), rund = document.querySelector("#ez-kartenrahmen .rund")?.getBoundingClientRect(), werte = document.querySelector(".ez-werte")?.getBoundingClientRect();
    const orb = document.querySelector("#ez-kartenrahmen .ez-kartenorb")?.getBoundingClientRect(); const oben = Math.max(8, (rund ? rund.bottom : 0) + 8, orb ? orb.bottom + 6 : 0, werte && werte.width ? werte.bottom + 8 : 0), unten = leiste.bottom, rechts = leiste.left - 6, b = Math.min((innerHeight < 520 ? 250 : 300) * uz(), rechts - 10); /* Breite im verkleinerten Maß wie bisher */
    const z = uz(); Object.assign(el.style, { left: (rechts - b) / z + "px", top: oben / z + "px", height: Math.max(120, unten - oben) / z + "px", width: b / z + "px" }); el.classList.toggle("eng", (unten - oben) / z < 300); return; }
  const chat = document.querySelector<HTMLElement>(".ez-chat");
  const oben = k[0].getBoundingClientRect(), unten = k[k.length - 1].getBoundingClientRect(), links = Math.max(...k.map((b) => b.getBoundingClientRect().right)) + 12;
  const rechts = chat && chat.offsetWidth ? chat.getBoundingClientRect().right : links + 340;
  const h = Math.max(120, unten.bottom - oben.top); Object.assign(el.style, { left: links + "px", top: oben.top + "px", height: h + "px", width: Math.max(200, rechts - links) + "px" }); el.classList.toggle("eng", h < 300); /* niedrig (Handy): ohne Erklärzeilen */ }
let tabWahl: { wo: string; g: string } | null = null;
/** gewählter Skill im Skills-Tab ("skill:geschick" / "beruf:fischen"): seine XP-Leiste steht unten */
let skillWahl: string | null = null;
const skillName = (art: "skill" | "beruf", k: string): string => art === "skill" ? (k === "lp" ? "Leben" : SKILL_NAME[k as Skill]) : BERUF_NAME[k];
/** Ausrüstungskreuz für alle (auch künftige) Plätze, 3 × 5 wie vom Nutzer vorgegeben (02.12.): Reihen ohne sichtbaren Platz fallen weg, leere Felder bleiben unsichtbar.
 *  Umhang, Hände und Füße erscheinen erst, wenn ihr Schalter sie in PLAETZE aufnimmt. */
const KREUZ = [[".", "kopf", "."], ["umhang", "hals", "."], ["waffe", "brust", "nebenhand"], ["haende", "beine", "ring"], [".", "fuesse", "."]]; /* Nutzer 02.12.: Hände und Ring neben den Beinen, Umhang neben dem Hals */
function kreuzRaster(): string { const da = new Set<string>(PLAETZE.map((p) => p.id)), reihen = KREUZ.map((r) => r.map((x) => (da.has(x) ? x : "."))).filter((r) => r.some((x) => x !== "."));
  return `grid-template-areas:${reihen.map((r) => `'${r.join(" ")}'`).join(" ")};--zeilen:${reihen.length}`; }
/** Feld mit dem Heldenlevel (Skills-Tab, Ausrüstung) */
const heldKachel = (hl: number): string => `<div class="skachel held" title="Heldenlevel ${hl}" aria-label="Heldenlevel ${hl}"><small>Held</small><strong>${hl}</strong></div>`;
/** Aktionsmenü eines Skills (lange drücken / Rechtsklick): Skillbuch öffnen – Kampf-Skills: Infoblatt, Berufe: Skill-Übersicht (skillfuehrer.ts) */
function skillMenue(art: "skill" | "beruf", k: string, px: number, py: number): void {
  const S = art === "skill" ? skillStand(skillsLesen()[k as Skill], k as Skill) : skillStand((inventar().berufe || {})[k] || 0);
  aktionsMenue(px, py, [{ kopf: skillName(art, k), farbe: "#ffd86a", lv: { text: "Level " + S.L, farbe: "#ffe7b0" }, aktionen: [{ text: "Skillbuch öffnen", sym: "📖", tat: () => { if (art === "skill") skillInfo(k as Skill); else skillFuehrer(k, BERUF_TEXT[k]); } }] }]); }
function tabZeichnen(): void {
  const el = tabEl(); if (!el || !tabJetzt) return; let neu = ""; el.classList.toggle("handel", Boolean(uebernahme && tabJetzt === "rucksack")); /* #71: gesperrt, ohne ✕ */
  /* nur neu zeichnen, wenn sich der Inhalt ändert – im Kampf kommen ständig XP, sonst würde ein Knopf mitten im Antippen ersetzt */
  const setzen = (): boolean => { if ((el as HTMLElement & { _html?: string })._html === neu) return false; (el as HTMLElement & { _html?: string })._html = neu; el.innerHTML = `<button type="button" class="tzu" data-tzu="1" aria-label="Schließen">✕</button><div class="tinhalt">${neu}</div>`; el.classList.toggle("tippfallen", tabJetzt === "rucksack" && tippFallen && !uebernahme); return true; }; /* Inhalt eigens (scrollt), der Rahmen mit Rauten bleibt außen */
  if (tabJetzt === "stil") { const art = kampfartJetzt(), jetzt = stilLesen(art), x = skillsLesen(), an = inventar().angelegt, wid = an.waffe, w = wid ? GEGENSTAENDE[wid] : null, auto = autoLesen(), n = STILE[art].length;
    /* Kopf: Waffe als Bild, Kampfart und Heldenlevel; darunter die Stile als Felder mit den Symbolen der Skills, die sie trainieren; unten der Autoangriff */
    const feld = (i: number) => { const St = STILE[art][i], sk = Object.keys(St.xp || {}) as Skill[];
      return `<button type="button" class="stil${i === jetzt ? " an" : ""}" data-s="${i}" aria-pressed="${i === jetzt}" title="${St.name}: ${St.text}"><b>${St.name}</b><span class="szeichen">${[...sk, ...(sk.includes("lp" as Skill) ? [] : ["lp" as Skill])].map((k) => SKILL_ZEICHEN[k]).join("")}</span></button>`; }; /* flach: Name, darunter die Symbole (Lebenspunkte steigen immer mit) */
    neu = `<div class="kopf"><span class="swaffe">${wid ? `<canvas width="96" height="96" data-bild="${wid}"></canvas>` : `<span class="leer">${PLATZBILD.waffe}</span>`}</span><span class="skampf" title="Kampflevel (Heldenlevel)"><small>Kampflevel</small><em>${heldenlevel(x)}</em></span><span class="stitel"><b>${w ? w.name : "Fäuste"}</b><small>${art === "nah" ? "Nahkampf" : art === "fern" ? "Fernkampf" : "Magie"}</small></span></div>
      <div class="stile n${n}">${STILE[art].map((_, i) => feld(i)).join("")}</div>
      <button type="button" class="spezial" disabled aria-disabled="true" title="Spezialangriff – kommt später"><b>Spezialangriff</b><span class="sbalken"><i style="width:0%"></i><em>0 %</em></span></button>
      <button type="button" class="kipp${auto ? " an" : ""}" data-auto="1" role="switch" aria-checked="${auto}"><i></i><span><b>Autoangriff</b><small>${auto ? "Greift dich ein Gegner an, schlägst du sofort zurück." : "Aus: Gegner antippen, um sie anzugreifen."}</small></span></button>`;
    setzen(); faecherMalen(el); return; }
  if (tabJetzt === "freunde") { neu = freundeHtml(); setzen(); return; }
  if (tabJetzt === "jagd") { neu = jagdTabHtml(); setzen(); return; } /* Etappe 1: Jagdauftrag (jagd.ts), Symbol in der rechten Leiste */
  if (tabJetzt === "quests") { const alle = questListe(), F = QFILTER.find((f) => f[0] === questReiter)!, zeigen = questSortieren(alle.filter(F[2]));
    /* eine Spalte schmaler Zeilen mit vollem Namen; die Liste scrollt (Wunsch des Nutzers), Kopf, Filter und Sortierung bleiben stehen */
    neu = `<div class="kopf"><b>Quests</b><small>${questpunkte()} ${questpunkte() === 1 ? "Questpunkt" : "Questpunkte"}</small></div>
      <div class="qreiter" role="tablist">${QFILTER.map(([k, n, f]) => `<button type="button" role="tab" data-qr="${k}" aria-selected="${questReiter === k}" class="${questReiter === k ? "an" : ""}">${n} <em>${alle.filter(f).length}</em></button>`).join("")}</div>
      <label class="qsort"><span>Sortieren</span><select data-qs="1" aria-label="Quests sortieren">${QSORT.map(([k, n]) => `<option value="${k}"${questSort === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      ${zeigen.length ? `<ul class="qliste">${zeigen.map((q) => `<li><button type="button" class="qzeile ${q.art}" data-quest="${q.id}" title="${q.titel} – ${QART_TEXT[q.art]}"><i class="qpunkt" aria-hidden="true"></i><span>${q.titel}</span>${questSort === "punkte" && q.punkte ? `<em class="qqp">${q.punkte} QP</em>` : ""}</button></li>`).join("")}</ul>`
      : `<div class="tleer"><span>${RZEICHEN.quest}</span><p>${questReiter === "erledigt" ? "Noch keine Quest abgeschlossen." : questReiter === "laufend" ? "Gerade läuft keine Quest." : "Keine Quests hier."}</p></div>`}`;
    setzen(); return; }
  if (tabJetzt === "skills") { const x = skillsLesen(), be = inventar().berufe || {};
    /* ein Raster ohne Scrollen: zuerst die Kampf-Skills, dahinter die Berufe (zwei Reihen, das Heldenlevel steht in der Ausrüstung); antippen = XP-Leiste unten, lange drücken = Skillbuch */
    const kachel = (art: "skill" | "beruf", k: string): string => { const S = art === "skill" ? skillStand(x[k as Skill], k as Skill) : skillStand(be[k] || 0), name = skillName(art, k);
      return `<button type="button" class="skachel${skillWahl === art + ":" + k ? " an" : ""}" data-${art}="${k}" aria-label="${name} ${S.L}" title="${name}: Level ${S.L}">${art === "skill" ? SKILL_ZEICHEN[k as Skill] : BERUF_ZEICHEN[k]}<em>${S.L}</em><u><i style="width:${S.anteil}%"></i></u></button>`; };
    let fuss = document.body.classList.contains("hud-rechts") ? (() => { const summe = SKILLS.reduce((a, k) => a + skillStand(x[k as Skill], k as Skill).L, 0) + BERUFE.reduce((a, b) => a + skillStand(be[b.id] || 0).L, 0);
      return `<div class="sfuss leer"><b>Gesamtlevel ${summe}</b><small>Antippen zeigt die XP eines Skills</small></div>`; })() : ""; /* Leisten rechts: unten immer eine Leiste (Wunsch des Nutzers) */ if (skillWahl) { const [art, k] = skillWahl.split(":") as ["skill" | "beruf", string], S = art === "skill" ? skillStand(x[k as Skill], k as Skill) : skillStand(be[k] || 0);
      fuss = `<div class="sfuss"><b>${skillName(art, k)} ${S.L}</b><i class="ez-balken"><u style="width:${S.anteil}%"></u></i><small>${S.L < 100 ? `${S.im} / ${S.bis} XP bis Level ${S.L + 1}` : "höchstes Level"}</small></div>`; }
    neu = `<div class="kopf"><b>Skills</b></div><div class="sraster" style="--zeilen:${Math.ceil((SKILLS.length + BERUFE.length) / 7)}">${SKILLS.map((k) => kachel("skill", k)).join("")}${BERUFE.map((b) => kachel("beruf", b.id)).join("")}</div>${fuss}`;
    el.classList.toggle("mitfuss", Boolean(fuss)); setzen(); return; }
  const inv = inventar(), menge = (i: number) => (inv.anzahl || [])[i] || 1;
  const datenVon = (wo: string) => (wo.startsWith("r") ? (inv.daten || [])[Number(wo.slice(1))] : (inv.angelegtD || {})[wo as Platz]); /* #79 */
  const feld = (g: string | undefined, wo: string, platz?: Platz) => { const d = g ? datenVon(wo) : undefined, gl = geladen(d);
    return `<button type="button" class="ifeld${g ? " voll" : ""}${istSchein(d) ? " schein" : ""}${tabWahl && tabWahl.wo === wo ? " gewaehlt" : ""}${benutzt() && benutzt()!.wo === wo ? " benutzt" : ""}" data-wo="${wo}"${g ? ` data-g="${g}"` : ""}${g ? ` title="${istSchein(d) && wo.startsWith("r") ? `Lagerschein: ${menge(Number(wo.slice(1))).toLocaleString("de-DE")} × ${GEGENSTAENDE[g!] ? GEGENSTAENDE[g!].name : g}` : dingTitel(g!, d)}"` : ""} aria-label="${g ? anzeigeName(g, d) : platz ? PLAETZE.find((p) => p.id === platz)!.name + " (leer)" : "leer"}">${gl ? `<span class="iladung${d!.ladungArt === "gruen" ? " gruen" : ""}" aria-hidden="true"><img src="../img/echtzeit/abzeichen_geladen.webp" alt=""><i>${d!.ladungen}</i></span>` : ""}${g && REISE_SCHMUCK[g] ? `<span class="ireise" aria-label="Ladungen">${reiseRest(g, d)}</span>` : ""}${g ? `<canvas width="96" height="96" data-bild="${g}"></canvas>` : platz ? `<span class="leer">${PLATZBILD[platz]}</span>` : ""}${g && wo.startsWith("r") && menge(Number(wo.slice(1))) > 1 ? `<em class="menge">${menge(Number(wo.slice(1)))}</em>` : ""}</button>`; };
  let wahl = ""; if (tabWahl) { const G = GEGENSTAENDE[tabWahl.g], angelegt = !tabWahl.wo.startsWith("r"), n = angelegt ? 1 : menge(Number(tabWahl.wo.slice(1)));
    wahl = `<div class="twahl"><b>${G ? G.name : ""}${n > 1 ? " ×" + n : ""}</b><span class="reihe"><button type="button" data-t="untersuchen">Untersuchen</button>${angelegt ? `<button type="button" class="haupt" data-t="ablegen">Ablegen</button>` : `${inventarAmServer() ? `<button type="button" data-t="fallen">Fallen lassen</button>` : ""}${G && G.platz ? `<button type="button" class="haupt" data-t="anlegen">Anlegen</button>` : ""}`}<button type="button" data-t="weg" aria-label="Auswahl schließen">✕</button></span></div>`; }
  if (tabJetzt === "rucksack") neu = `<div class="kopf"><b>Rucksack</b>${uebernahme || !inventarAmServer() ? "" : `<button type="button" class="tfallen${tippFallen ? " an" : ""}" data-t="tippfallen" aria-pressed="${tippFallen}" title="Tippen zum Fallenlassen ${tippFallen ? "(an)" : "(aus)"}" aria-label="Tippen zum Fallenlassen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg></button>`}<small>${inv.rucksack.length} / ${RUCKSACK_PLAETZE}</small></div>${uebernahme ? `<p class="tuebernahme">${uebernahme.titel}</p>` : ""}<div class="traster">${rucksackFaecher().map((i, fach) => { /* #220: feste Fächer – i ist der Gegenstand (kompakter Index) oder -1 für ein leeres Fach */
    const wo = i >= 0 ? "r" + i : "r" + (100 + fach), h = feld(i >= 0 ? inv.rucksack[i] : undefined, wo).replace("<button ", `<button data-fach="${fach}" `), k = i >= 0 && uebernahme && uebernahme.klasse ? uebernahme.klasse(wo) : ""; return k ? h.replace('class="ifeld', `class="ifeld ${k}`) : h; }).join("")}</div>${uebernahme ? "" : wahl}`;
  else neu = `<div class="kopf"><b>Ausrüstung</b><button type="button" class="info" data-t="werte" aria-label="Werte der Ausrüstung" title="Werte der Ausrüstung">i</button></div>
    <div class="kreuz" style="${kreuzRaster()}">${PLAETZE.map((p) => feld(inv.angelegt[p.id], p.id, p.id)).join("")}</div>${wahl}`; /* ohne Heldenlevel-Kachel (steht bei den Stilen, Nutzer 02.12.) */
  setzen(); faecherMalen(el); }
function tabKlick(e: Event): void {
  e.stopPropagation(); const t = e.target as HTMLElement;
  if (uebernahme && tabJetzt === "rucksack") { const f0 = t.closest<HTMLElement>(".ifeld.voll"); if (f0) { const r = f0.getBoundingClientRect(); uebernahme.klick(f0.dataset.wo!, f0.dataset.g!, (e as MouseEvent).clientX || r.x + r.width / 2, (e as MouseEvent).clientY || r.y + r.height / 2, false); } return; } /* Handel */
  if (t.closest("[data-tzu]")) { tabZu(); return; } /* rotes ✕ oben rechts */
  if (tabJetzt === "freunde") { freundKlick(t); return; }
  if (tabJetzt === "jagd") { jagdTabKlick(t); return; }
  if (tabJetzt === "quests") { const r = t.closest<HTMLElement>("[data-qr]"); if (r) { questReiter = (r.dataset.qr as QFilter) || "alle"; try { localStorage.setItem("ez_quest_filter", questReiter); } catch { /* privat */ } tabZeichnen(); return; }
    if (t.closest("[data-qs]")) return; /* Auswahl der Sortierung: change (unten) */
    const q = t.closest<HTMLElement>("[data-quest]"); if (q) questDetails(q.dataset.quest!); return; } /* kurz antippen: erste Aktion = Details */
  if (tabJetzt === "stil") { const b = t.closest<HTMLElement>("[data-s],[data-auto]"); if (!b) return; if (b.dataset.s) stilSetzen(kampfartJetzt(), Number(b.dataset.s)); else autoSetzen(!autoLesen()); tabZeichnen(); return; }
  { const b = benutzt(); if (b && tabJetzt === "rucksack") { const f2 = t.closest<HTMLElement>(".ifeld"); if (f2) { benutzen(null); if (f2.dataset.wo !== b.wo && f2.dataset.g) zusammensetzen(b.g, f2.dataset.g); tabZeichnen(); return; } } }
  if (tabJetzt === "rucksack" && t.closest('[data-t="tippfallen"]')) { tippFallen = !tippFallen; try { localStorage.setItem("ez_tipp_fallen", tippFallen ? "1" : "0"); } catch { /* privat */ } tabWahl = null; tabZeichnen(); return; }
  { const f1 = t.closest<HTMLElement>('.ifeld.voll[data-wo^="r"]'); if (f1 && tabJetzt === "rucksack" && inventarAmServer() && (tippFallen || (e as MouseEvent).shiftKey)) { const i = Number(f1.dataset.wo!.slice(1)), d = (inventar().daten || [])[i];
    if (fallenGeschuetzt(f1.dataset.g!, d) || !ablegbar(f1.dataset.g!, d)) { chatSystem(`${anzeigeName(f1.dataset.g!, d)} lässt du so nicht fallen – lange drücken, dann „Fallen lassen“.`); return; } fallenLassen(i); return; } }
  const f = t.closest<HTMLElement>(".ifeld.voll"); if (f) { const d = dingAktionen(f.dataset.wo!, f.dataset.g!); if (d && d.a[0]) d.a[0].tat(); return; } /* Gegenstand kurz antippen: erste Aktion (Ausrüsten / Ablegen / Untersuchen) */
  { const sk = t.closest<HTMLElement>("[data-skill],[data-beruf]"); if (sk) { const id = sk.dataset.skill ? "skill:" + sk.dataset.skill : "beruf:" + sk.dataset.beruf; skillWahl = skillWahl === id ? null : id; tabZeichnen(); return; } } /* kurz antippen: XP-Leiste unten auf/zu */
  const a = t.closest<HTMLElement>("[data-t]")?.dataset.t; if (!a) return;
  if (a === "werte") { ausruestungsWerte(); return; }
  const w = tabWahl; if (!w) return; const G = GEGENSTAENDE[w.g];
  if (a === "weg") tabWahl = null;
  else if (a === "untersuchen") { untersuchen(w.g, () => { /* zurück: der Tab bleibt offen */ }, () => { /* schließen */ }, w.wo.startsWith("r") ? (inventar().daten || [])[Number(w.wo.slice(1))] : (inventar().angelegtD || {})[w.wo as Platz]); return; }
  else if (a === "ablegen" && G && G.platz) { if (!ablegen(G.platz)) { chatHinweis("Der Rucksack ist voll."); return; } tabWahl = null; }
  else if (a === "anlegen") { anlegen(w.g); tabWahl = null; }
  else if (a === "fallen") { fallenLassen(Number(w.wo.slice(1))); tabWahl = null; }
  tabZeichnen(); }
/* „Tippen zum Fallenlassen“ (Wunsch des Nutzers 01.12., wie üblich auf Mobilgeräten): an = kurzer Tipp lässt fallen; am PC immer Shift + Klick. Pro Gerät gemerkt */
let tippFallen = (() => { try { return localStorage.getItem("ez_tipp_fallen") === "1"; } catch { return false; } })();
/** Geschützt: ab Episch, Questgegenstände, gebundene bzw. untauschbare Dinge und Splitter – nie per Tipp, nur über das Menü mit Bestätigung */
function fallenGeschuetzt(g: string, d?: Daten): boolean { const G = GEGENSTAENDE[g]; return !G || g === "splitter" || ["episch", "legendaer", "mythisch"].includes(G.seltenheit) || !handelbar(g, d); }
const chatHinweis = (t: string) => { const el = tabEl(); const p = el && el.querySelector(".twahl b"); if (p) p.textContent = t; };
/* ---------- Werte der Ausrüstung („i“ im Ausrüstungs-Tab) ----------
 * Großes Fenster neben dem Seitenfenster: links die Plätze (antippen = ablegen, lange drücken = Menü), in der Mitte die eigene Figur, rechts die Werte
 * der Gegenstände zusammengezählt. Dabei wechselt das Seitenfenster auf den Rucksack – so legt man direkt an und sieht die Werte dazu. */
let werteEl: HTMLElement | null = null;
const werteNeu = () => werteZeichnen(), werteLageNeu = () => werteLage(), werteEsc = (e: KeyboardEvent) => { if (e.key === "Escape" && werteEl) { e.stopPropagation(); werteZu(); } };
export function ausruestungsWerte(): void {
  if (!aktiverHeld()) return; if (tabJetzt !== "rucksack") seitenTab("rucksack"); werteZu();
  const el = document.createElement("aside"); el.id = "ez-wertefenster"; el.className = "wertefenster ausruestungswerte"; el.setAttribute("aria-label", "Werte der Ausrüstung"); document.body.appendChild(el); werteEl = el;
  for (const t of ["pointerdown", "keydown", "keyup", "wheel"]) el.addEventListener(t, (e) => e.stopPropagation());
  langDruecken(el, (e) => { const f = (e.target as HTMLElement | null)?.closest<HTMLElement>(".ifeld.voll"); if (!f) return false; dingMenue(f.dataset.wo!, f.dataset.g!, e.clientX, e.clientY); return true; });
  el.addEventListener("click", (e) => { e.stopPropagation(); const t = e.target as HTMLElement; if (t.closest("[data-wzu]")) { werteZu(); return; }
    if (tabJetzt === "rucksack" && t.closest('[data-t="tippfallen"]')) { tippFallen = !tippFallen; try { localStorage.setItem("ez_tipp_fallen", tippFallen ? "1" : "0"); } catch { /* privat */ } tabWahl = null; tabZeichnen(); return; }
  { const f1 = t.closest<HTMLElement>('.ifeld.voll[data-wo^="r"]'); if (f1 && tabJetzt === "rucksack" && inventarAmServer() && (tippFallen || (e as MouseEvent).shiftKey)) { const i = Number(f1.dataset.wo!.slice(1)), d = (inventar().daten || [])[i];
    if (fallenGeschuetzt(f1.dataset.g!, d) || !ablegbar(f1.dataset.g!, d)) { chatSystem(`${anzeigeName(f1.dataset.g!, d)} lässt du so nicht fallen – lange drücken, dann „Fallen lassen“.`); return; } fallenLassen(i); return; } }
  const f = t.closest<HTMLElement>(".ifeld.voll"); if (f) { const d = dingAktionen(f.dataset.wo!, f.dataset.g!); if (d && d.a[0]) d.a[0].tat(); } }); /* kurz antippen: erste Aktion (Ablegen) */
  addEventListener("ez-inventar", werteNeu); addEventListener("ez-skills", werteNeu); addEventListener("resize", werteLageNeu); addEventListener("keydown", werteEsc, true);
  werteZeichnen(); werteLage(); }
function werteZu(): void { if (!werteEl) return; werteEl.remove(); werteEl = null;
  removeEventListener("ez-inventar", werteNeu); removeEventListener("ez-skills", werteNeu); removeEventListener("resize", werteLageNeu); removeEventListener("keydown", werteEsc, true); }
/** Lage: rechts neben dem Seitenfenster bis vor die rechte Leiste, unten bündig mit dem Seitenfenster (auf dem Handy die ganze Höhe) */
function werteLage(): void {
  const el = werteEl, tab = tabEl(); if (!el || !tab) return; const r = tab.getBoundingClientRect(), lr = document.getElementById("ez-leiste-r")?.getBoundingClientRect();
  if (document.body.classList.contains("hud-rechts")) { /* Leisten rechts: links neben dem Seitenfenster, unter dem Chat bis unten */ const z = uz(), c = document.querySelector(".ez-chat")?.getBoundingClientRect();
    const ob = Math.max(r.top, c && c.width ? c.bottom + 8 : 0), rechts2 = r.left - 10, b2 = Math.min(560, rechts2 - 10);
    Object.assign(el.style, { left: (rechts2 - b2) / z + "px", top: ob / z + "px", width: b2 / z + "px", height: (r.bottom - ob) / z + "px" }); el.classList.toggle("eng", (r.bottom - ob) / z < 400 || b2 / z < 420); el.classList.toggle("ohneplaetze", b2 / z < 330); return; }
  const rechts = (lr && lr.width && lr.left > r.right ? lr.left : innerWidth - 8) - 10, links = r.right + 10, b = Math.min(rechts - links, 660), h = Math.min(innerHeight - 16, 420);
  const oben = innerHeight < 560 ? 8 : Math.max(8, r.bottom - h);
  { const z = uz(); Object.assign(el.style, { left: Math.round(links + (rechts - links - b) / 2) / z + "px", top: Math.round(oben) / z + "px", width: Math.round(b) / z + "px", height: Math.round(innerHeight < 560 ? innerHeight - 16 : h) / z + "px" }); }
  el.classList.toggle("eng", innerHeight < 560 || b < 420); el.classList.toggle("ohneplaetze", b < 330); }
function werteZeichnen(): void {
  const el = werteEl; if (!el) return; const an = inventar().angelegt, teile = PLAETZE.map((p) => an[p.id]).filter(Boolean).map((g) => GEGENSTAENDE[g!]).filter(Boolean), W = teile.find((G) => G.waffe)?.waffe;
  const z = (v: number) => String(Math.round(v * 100) / 100).replace(".", ","), vz = (v: number) => (v < 0 ? "−" + -v : "+" + v);
  const sum = { geschick: 0, staerke: 0, fernAngriff: 0, fernStaerke: 0, genau: 0, magieStaerke: 0 }, ab = { nah: 0, fern: 0, magie: 0 };
  for (const G of teile) { for (const k of Object.keys(sum) as (keyof typeof sum)[]) sum[k] += ((G.waffe as Record<string, unknown> | undefined)?.[k] as number || 0) + ((G.bonus as Record<string, number> | undefined)?.[k] || 0);
    if (G.abwehr) { ab.nah += G.abwehr.nah; ab.fern += G.abwehr.fern; ab.magie += G.abwehr.magie; } }
  const zeile = (k: string, v: number) => `<span>${k}</span><b class="${v < 0 ? "minus" : v === 0 ? "null" : ""}">${vz(v)}</b>`;
  const werte = `<dl class="wwerte"><dt>Angriff</dt><dd>${zeile("Geschick", sum.geschick)}${zeile("Stärke", sum.staerke)}${zeile("Fernkampf", sum.fernAngriff)}${sum.fernStaerke ? zeile("Fern-Stärke", sum.fernStaerke) : ""}${zeile("Magie", sum.genau)}${sum.magieStaerke ? zeile("Magie-Stärke", sum.magieStaerke) : ""}</dd>
    <dt>Abwehr</dt><dd>${zeile("Nahkampf", ab.nah)}${zeile("Fernkampf", ab.fern)}${zeile("Magie", ab.magie)}</dd>
    <dt>Waffe</dt><dd>${W ? `<span>Tempo</span><b>${W.ticks} Ticks</b><span>Reichweite</span><b>${W.art === "nah" || !(W.reich > 0) ? 1 : z(W.reich)}</b>` : `<span>Fäuste</span><b class="null">–</b>`}</dd>${(() => { /* #197, Wunsch des Nutzers: kurz – „+15 % gegen Wesen des Waldes“, beim kompletten Satz nur der Effekt */
      const kurz: string[] = []; for (const p of PLAETZE) { const G = an[p.id] ? GEGENSTAENDE[an[p.id]!] : undefined; if (!G) continue;
        for (const [f, v] of Object.entries((G.waffe && G.waffe.gegen) || {})) kurz.push(`+${Math.round(v * 100)} % gegen ${FAMILIE_NAME[f] || f}`);
        if (G.passiv) kurz.push(`${G.passiv.name}: ${Math.round(G.passiv.chance * 100)} % je Treffer`); }
      for (const x of aktiveSets(Object.values(an))) kurz.push(x.heilung ? `${x.name}: ${Math.round(x.heilung.chance * 100)} % Chance, Treffer heilen ${Math.round(x.heilung.anteil * 100)} %` : `${x.name}: ${x.text}`);
      return kurz.length ? `<dt>Besonderheiten</dt><dd>${kurz.map((t) => `<span class="wbes">${t}</span>`).join("")}</dd>` : ""; })()}</dl>`;
  const feld = (g: string | undefined, p: Platz) => { const d = g ? (inventar().angelegtD || {})[p] : undefined; /* #79: geladen – Abzeichen und Ladungen */
    return `<button type="button" class="ifeld${g ? " voll" : ""}" data-wo="${p}"${g ? ` data-g="${g}" title="${dingTitel(g, d)}"` : ""} aria-label="${g ? anzeigeName(g, d) : PLAETZE.find((x) => x.id === p)!.name + " (leer)"}">${geladen(d) ? `<span class="iladung${d!.ladungArt === "gruen" ? " gruen" : ""}" aria-hidden="true"><img src="../img/echtzeit/abzeichen_geladen.webp" alt=""><i>${d!.ladungen}</i></span>` : ""}${g && REISE_SCHMUCK[g] ? `<span class="ireise" aria-label="Ladungen">${reiseRest(g, d)}</span>` : ""}${g ? `<canvas width="96" height="96" data-bild="${g}"></canvas>` : `<span class="leer">${PLATZBILD[p]}</span>`}</button>`; };
  const html = `<div class="kopf"><b>Werte der Ausrüstung</b><button type="button" class="tzu" data-wzu="1" aria-label="Schließen">✕</button></div>
    <div class="wrumpf"><div class="kreuz" style="${kreuzRaster()}">${PLAETZE.map((p) => feld(an[p.id], p.id)).join("")}</div><div class="buehne"><img alt="" hidden></div>${werte}</div>`;
  if ((el as HTMLElement & { _h?: string })._h !== html) { (el as HTMLElement & { _h?: string })._h = html; el.innerHTML = html;
    el.querySelectorAll<HTMLCanvasElement>("canvas[data-bild]").forEach((c) => { const G = GEGENSTAENDE[c.dataset.bild!]; if (G.symbol) symbolMalen(c, G.symbol); else dingBild(c, G); }); }
  /* die Figur: angelegte Teile laden kurz nach – darum noch zweimal nachzeichnen */
  const bild = () => { const img = el.querySelector<HTMLImageElement>(".buehne img"), url = heldGanzbild(); if (img && url) { img.src = url; img.hidden = false; } };
  bild(); setTimeout(bild, 600); setTimeout(bild, 1800); }
/** Skills: die vier Skills mit Level und Fortschritt, dazu Heldenlevel, Leben und Abwehr (Kampfregeln v2) */
export function skillTafel(zu: () => void): void {
  const x = skillsLesen(), hl = heldenlevel(x), k = kampfwerte(x, inventar().angelegt, 1, skillPlus(wirkungenJetzt())), WAS: Record<string, string> = { geschick: "Nahkampf: Trefferwert", staerke: "Nahkampf: Schaden", fernkampf: "Fernkampf: Trefferwert", magie: "Magie: Trefferwert, Schaden und 70 % der Magieabwehr", lp: "Max-LP = Level (Start 10) · 1,33 XP je Schadenspunkt", defense: "Abwehr gegen alle Angriffe (gegen Magie zu 30 %)" };
  const zeilen = SKILLS.map((s) => { const S = skillStand(x[s], s); return `<li><b>${SKILL_NAME[s]}</b><span class="lv">${S.L}</span><i class="ez-balken"><u style="width:${S.anteil}%"></u></i><small>${WAS[s]} · ${S.L < 100 ? `${S.im} / ${S.bis} XP bis Level ${S.L + 1}` : "höchstes Level"}</small></li>`; }).join("");
  const z = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
  tafel("skilltafel", `<h2>Skills</h2><div class="zier"></div><ul class="skills">${zeilen}</ul>
    <p class="klein">Heldenlevel ${hl} (wie das Kampflevel: Defense und Leben, dazu die stärkste Kampfart) · ${k.max} Lebenspunkte · Abwehrwurf Nahkampf ${z(k.abwehr.nah)}, Fernkampf ${z(k.abwehr.fern)}, Magie ${z(k.abwehr.magie)}</p>
    <p class="klein">Jeder Lebenspunkt Schaden bringt XP: Nah- und Fernkampf 4, Magie 2 – verteilt nach dem gewählten Stil – und dazu 1,33 Lebenspunkte-XP.</p>`, zu); }
/** Bild für Gegenstände ohne Figurenteil: Kristall (Splitter) oder Pergament */
function symbolMalen(c: HTMLCanvasElement, art: "kristall" | "pergament" | "trank" | "trankrot"): void {
  const x = c.getContext("2d"); if (!x) return; const W = c.width, H = c.height; x.clearRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); x.scale(W / 120, H / 120); x.lineJoin = "round";
  if (art === "kristall") { const g = x.createLinearGradient(-20, -40, 20, 40); g.addColorStop(0, "#e6d8ff"); g.addColorStop(0.45, "#9a6cf0"); g.addColorStop(1, "#4a2a9a");
    x.shadowColor = "rgba(170,120,255,.8)"; x.shadowBlur = 14; x.fillStyle = g; x.strokeStyle = "#2a1650"; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(0, -44); x.lineTo(20, -10); x.lineTo(12, 38); x.lineTo(-12, 38); x.lineTo(-20, -10); x.closePath(); x.fill(); x.shadowBlur = 0; x.stroke();
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -44); x.lineTo(-4, 36); x.moveTo(-20, -10); x.lineTo(20, -10); x.stroke(); }
  else if (art === "trank" || art === "trankrot") { const gruen = art === "trank", g = x.createRadialGradient(-8, 8, 4, 0, 14, 34);
    g.addColorStop(0, gruen ? "#c9f59a" : "#ff9a8a"); g.addColorStop(0.6, gruen ? "#4fae3a" : "#c8282a"); g.addColorStop(1, gruen ? "#1f5a1a" : "#5a0c10");
    x.shadowColor = gruen ? "rgba(120,230,90,.7)" : "rgba(255,80,70,.7)"; x.shadowBlur = 12; x.fillStyle = g; x.strokeStyle = "#2a1d10"; x.lineWidth = 2.5;
    const r = gruen ? 22 : 28; x.beginPath(); x.moveTo(-7, -30); x.lineTo(-7, -14); x.arc(0, 14 - (gruen ? 4 : 0), r, -Math.PI / 2 - 0.32, Math.PI * 1.5 + 0.32); x.lineTo(7, -30); x.closePath(); x.fill(); x.shadowBlur = 0; x.stroke();
    x.fillStyle = "#8a5a2a"; x.fillRect(-9, -42, 18, 13); x.strokeRect(-9, -42, 18, 13); x.fillStyle = "rgba(255,255,255,.45)"; x.beginPath(); x.ellipse(-r * 0.42, 6, 4, 9, 0.4, 0, Math.PI * 2); x.fill(); }
  else { x.fillStyle = "#e9d7a8"; x.strokeStyle = "#7a5a2a"; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-30, -36); x.lineTo(30, -36); x.lineTo(30, 30); x.quadraticCurveTo(0, 22, -30, 30); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#c9ad72"; for (const y of [-36, 30]) { x.beginPath(); x.ellipse(0, y, 34, 7, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
    x.strokeStyle = "rgba(90,60,20,.7)"; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-20, -18 + i * 11); x.lineTo(14 - (i % 2) * 8, -18 + i * 11); x.stroke(); } }
  x.restore(); }
