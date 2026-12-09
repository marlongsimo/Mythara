/*
 * Riftmere – Lichtergrotte im Browser (Etappe 2, Konzept doku/konzepte/lichtergrotte.md). Der Server rechnet alles (server/src/grotte.ts, shared/lichtergrotte.ts);
 * hier nur Anzeige und Bedienung: ein Fenster mit Einstieg (Hineingehen, Lichtkiste, Liams Laden) und eine Draufsicht auf die Grotte.
 * Bedienung: auf ein Feld tippen = dorthin laufen; auf einen Irrwisch tippen = verscheuchen. Sammeln, Binden und Bringen geschehen von selbst im Vorbeilaufen bzw. Stehen.
 * Nachrichten: Server → Ereignis „ez-grotte“ (welt.ts); Browser → Ereignis „ez-grotte-befehl“ (welt.ts sendet { t: "grotte", … }).
 * Raum in der Welt (doku/konzepte/lichtergrotte-raum.md): wer am Grottenmund hineingeht, läuft mit seinem eigenen Helden in der Spielwelt (welt3d/grotteimraum.ts zeichnet Lichter,
 * Kristalle und Irrwische); hier bleibt dann nur eine schmale Leiste oben. Das Fenster mit Draufsicht/3D ist der Rückfall (Start aus dem Fenster).
 */
import { etappeHier, etappenHoeren } from "../../shared/etappen";
import { Grotte3D, webglDa } from "./grotte3d";
import { chatSystem } from "./welt";

type L = { i: number; a: string; x: number; y: number; r: number; g: boolean };
interface Karte { welt?: boolean; ox?: number; oy?: number; b: number; h: number; wasser: { x: number; y: number; rx: number; ry: number }[]; laternen: [number, number][]; steine: [number, number][]; dauer: number; tragen: number; lichter: { id: string; name: string; level: number }[] }
interface Stand { s: number; held: { x: number; y: number; l: string[]; k: string[] }; lichter: L[]; laternen: { h: number; aus: boolean }[]; stein: number; vorlauf: number; wische: { l: number }[]; punkte: number; xp: number; ev: string[] }
const FARBE: Record<string, string> = { irrlicht: "#c9ffe0", nebellicht: "#6fe0c8", mondlicht: "#cfe3ff", sternlicht: "#ffe9a8" };
const befehl = (m: Record<string, unknown>) => window.dispatchEvent(new CustomEvent("ez-grotte-befehl", { detail: m }));
const CSS = `
#ez-grotte-knopf { position: fixed; left: 10px; bottom: 120px; z-index: 40; padding: 6px 10px; font: 600 12px Cinzel, Georgia, serif; color: #cfe; background: #0d2a2c; border: 1px solid #3a8a80; border-radius: 8px; cursor: pointer; }
#ez-grotte { position: fixed; inset: 0; z-index: 90; background: rgba(4, 12, 14, .94); display: none; color: #d8efe6; font: 14px Georgia, serif; }
#ez-grotte.an { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
#ez-grotte canvas { max-width: 98vw; max-height: 74vh; border: 1px solid #2c5a58; border-radius: 8px; touch-action: none; background: #0b1416; }
#ez-grotte .leiste { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; font-size: 13px; } #ez-grotte .leiste b { color: #9fe8c8; }
#ez-grotte .fenster { max-width: min(92vw, 440px); background: #10262a; border: 1px solid #3a8a80; border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }
#ez-grotte button { font: inherit; color: #e6fff4; background: #1b4a44; border: 1px solid #4aa090; border-radius: 8px; padding: 6px 10px; cursor: pointer; } #ez-grotte button:disabled { opacity: .45; cursor: default; }
#ez-grotte h3 { margin: 0; font: 600 16px Cinzel, Georgia, serif; color: #9fe8c8; } #ez-grotte .laden { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; align-items: center; font-size: 13px; }
#ez-grotte-hud { position: fixed; top: 8px; left: 50%; transform: translateX(-50%); z-index: 45; display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; align-items: center; padding: 5px 10px; font: 12px Georgia, serif; color: #d8efe6; background: rgba(8, 24, 26, .82); border: 1px solid #2c5a58; border-radius: 8px; max-width: 96vw; } #ez-grotte-hud b { color: #9fe8c8; } #ez-grotte-hud[hidden] { display: none; } #ez-grotte-hud button { font: inherit; color: #e6fff4; background: #1b4a44; border: 1px solid #4aa090; border-radius: 6px; padding: 2px 8px; cursor: pointer; }
#ez-grotte [hidden] { display: none !important; } #ez-grotte .meldung { min-height: 1.3em; color: #ffd9a0; font-size: 13px; }`;

let hud: HTMLElement, weltModus = false;
let wurzel: HTMLElement, knopf: HTMLButtonElement, cv: HTMLCanvasElement, leiste: HTMLElement, fenster: HTMLElement, meldung: HTMLElement;
let g3: Grotte3D | null = null, ansicht3d = true;
let karte: Karte | null = null, stand: Stand | null = null, laeuft = false, heldAnz = { x: 0, y: 0 }, info: { marken: number; funken: number; level: number; eintritt: number; frei: boolean; laden: { id: string; name: string; preis: number }[] } | null = null;
let ende: { ende: string; punkte: number; aktionsXp: number; bonusXp: number; marken: number; funke: boolean; laternen: number; aufstieg: number } | null = null, kisteText = "", fehler = "";

function bauen(): void {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  knopf = document.createElement("button"); knopf.id = "ez-grotte-knopf"; knopf.textContent = "Lichtergrotte"; knopf.hidden = true; document.body.appendChild(knopf);
  wurzel = document.createElement("div"); wurzel.id = "ez-grotte"; document.body.appendChild(wurzel);
  cv = document.createElement("canvas"); leiste = document.createElement("div"); leiste.className = "leiste"; fenster = document.createElement("div"); fenster.className = "fenster"; meldung = document.createElement("div"); meldung.className = "meldung";
  cv.hidden = true; leiste.hidden = true; wurzel.append(fenster, leiste, cv, meldung);
  hud = document.createElement("div"); hud.id = "ez-grotte-hud"; hud.hidden = true; document.body.appendChild(hud);
  const oeffnen = () => { wurzel.classList.add("an"); ende = null; kisteText = ""; fehler = ""; befehl({ tat: "info" }); fensterZeigen(); };
  knopf.onclick = oeffnen; addEventListener("ez-grotte-oeffnen", oeffnen);
  const wahl = (e: PointerEvent) => { if (!g3) return; const w = g3.waehlen(e.clientX, e.clientY); if (!w) return; if (w.wisch !== undefined) befehl({ tat: "tippe", i: w.wisch }); else if (w.feld) befehl({ tat: "gehe", x: w.feld[0], y: w.feld[1] }); };
  wurzel.addEventListener("pointerdown", (e) => { if (g3 && e.target === g3.cv) wahl(e); });
  cv.addEventListener("pointerdown", (e) => { if (!karte || !stand) return; const r = cv.getBoundingClientRect(), z = cv.width / karte.b, px = ((e.clientX - r.left) / r.width) * cv.width, py = ((e.clientY - r.top) / r.height) * cv.height;
    const wi = stand.wische.findIndex((w) => { const [lx, ly] = karte!.laternen[w.l]; return Math.hypot(px - (lx + 0.5) * z, py - (ly + 1.6) * z) < z * 1.3; });
    if (wi >= 0) befehl({ tat: "tippe", i: wi }); else befehl({ tat: "gehe", x: Math.floor(px / z), y: Math.floor(py / z) }); });
  addEventListener("ez-grotte", ((e: CustomEvent<Record<string, unknown>>) => nachricht(e.detail)) as EventListener);
  etappenHoeren(sichtbar); sichtbar(); requestAnimationFrame(schleife);
}
const sichtbar = () => { if (knopf) knopf.hidden = !etappeHier(2); };

function nachricht(m: Record<string, unknown>): void {
  switch (m.tat) {
    case "start": karte = m.karte as Karte; stand = null; laeuft = true; ende = null; fehler = ""; weltModus = Boolean(karte.welt); heldAnz = { x: karte.b / 2, y: karte.h - 2 }; leisteLetzt = "";
      if (weltModus) { wurzel.classList.remove("an"); hud.hidden = false; fenster.hidden = true; leiste.hidden = true; cv.hidden = true; chatSystem(String(m.erster ? "Lichtergrotte: der erste Durchgang ist frei." : "Lichtergrotte: Eintritt bezahlt.")); break; }
      fenster.hidden = true; leiste.hidden = false; ansichtSetzen(); passen(); break;
    case "stand": stand = m as unknown as Stand; if (weltModus) { leisteZeigen(); if (stand.ev.includes("laterne_aus")) chatSystem("Eine Laterne ist erloschen. Bring ihr drei Kristalle."); return; } if (g3) g3.stand(stand); if (!heldAnz.x && !heldAnz.y) heldAnz = { x: stand.held.x, y: stand.held.y }; if (stand.ev.includes("laterne_aus") || stand.ev.includes("gebunden")) meldung.textContent = stand.ev.includes("laterne_aus") ? "Eine Laterne ist erloschen. Bring ihr drei Kristalle." : ""; break;
    case "ende": if (weltModus) { weltModus = false; hud.hidden = true; wurzel.classList.add("an"); } laeuft = false; g3?.abbauen(); g3?.cv.remove(); g3 = null; ende = m as unknown as typeof ende; stand = null; break;
    case "info": info = m as unknown as typeof info; break;
    case "kiste": kisteText = `Lichtkiste (${m.wuerfe} Wurf${m.wuerfe === 1 ? "" : "e"}): ` + (m.beute as { n: number; name: string }[]).map((b) => `${b.n}× ${b.name}`).join(", "); break;
    case "nein": fehler = String(m.text || ""); if (!wurzel.classList.contains("an")) { chatSystem(fehler); return; } break;
    case "text": meldung.textContent = String(m.text || ""); if (weltModus) { chatSystem(String(m.text || "")); return; } break;
  }
  fensterZeigen();
}
/** 3D (mit den Modellen) oder Draufsicht; ohne WebGL immer die Draufsicht */
function ansichtSetzen(): void { if (!karte) return; g3?.abbauen(); g3?.cv.remove(); g3 = null;
  if (ansicht3d && webglDa()) { try { g3 = new Grotte3D(karte); g3.cv.id = "ez-grotte-3d"; wurzel.insertBefore(g3.cv, cv); } catch { g3 = null; } }
  cv.hidden = Boolean(g3); passen(); }
function passen(): void { if (!karte) return; if (g3) { const z = Math.max(12, Math.floor(Math.min(innerWidth * 0.96 / karte.b, innerHeight * 0.7 / karte.h))); g3.groesse(karte.b * z, karte.h * z); } const z = Math.max(12, Math.floor(Math.min(innerWidth * 0.96 / karte.b, innerHeight * 0.7 / karte.h))); cv.width = karte.b * z; cv.height = karte.h * z; }
function fensterZeigen(): void {
  const zeigen = !laeuft; fenster.hidden = !zeigen; if (zeigen) { cv.hidden = true; leiste.hidden = true; }
  if (laeuft) return; fenster.textContent = "";
  const h = (t: string) => { const e = document.createElement("h3"); e.textContent = t; fenster.appendChild(e); }, p = (t: string) => { const e = document.createElement("div"); e.textContent = t; fenster.appendChild(e); };
  const b = (t: string, f: () => void, aus = false) => { const e = document.createElement("button"); e.textContent = t; e.disabled = aus; e.onclick = f; fenster.appendChild(e); return e; };
  if (ende) { h(ende.ende === "erfolg" ? "Geschafft!" : ende.ende === "verloren" ? "Alle Laternen sind erloschen" : "Durchgang beendet");
    p(`Punkte ${ende.punkte} · Sofort-XP ${ende.aktionsXp}` + (ende.ende === "erfolg" ? ` · Bonus-XP ${ende.bonusXp} · ${ende.marken} Lichtmarken · ${ende.laternen} Laternen brennen${ende.funke ? " · ein Lichtfunke" : ""}` : " · kein Bonus, keine Marken"));
    if (ende.aufstieg) p(`Splitterbinden Stufe ${ende.aufstieg}!`); }
  else { h("Die Lichtergrotte"); p("Sammle die Lichter, binde sie am leuchtenden Stein und bring die Kristalle zu den Laternen. Nach zehn Minuten muss noch eine Laterne brennen."); }
  if (info) { p(`Stufe ${info.level} · Lichtmarken ${info.marken} · Lichtfunken ${info.funken}`);
    b(info.frei ? "Hineingehen (der erste Durchgang ist frei)" : `Hineingehen (${info.eintritt} Splitter)`, () => { fehler = ""; befehl({ tat: "start" }); });
    b(`Lichtkiste öffnen (${info.funken} Funke${info.funken === 1 ? "" : "n"})`, () => { kisteText = ""; befehl({ tat: "kiste" }); }, info.funken < 1);
    if (kisteText) p(kisteText);
    const l = document.createElement("div"); l.className = "laden"; for (const t of info.laden) { const s = document.createElement("span"); s.textContent = `${t.name} · ${t.preis} Marken`; const k = document.createElement("button"); k.textContent = "Kaufen"; k.disabled = info.marken < t.preis; k.onclick = () => befehl({ tat: "kaufen", id: t.id }); l.append(s, k); }
    h("Liams Laden"); fenster.appendChild(l); }
  if (fehler) p(fehler);
  b("Schließen", () => { wurzel.classList.remove("an"); });
}

function schleife(): void { requestAnimationFrame(schleife); if (!wurzel || !wurzel.classList.contains("an") || !laeuft || !karte || !stand) return; if (g3) { g3.zeichnen(); leisteZeigen(); return; } zeichnen(); }
function zeichnen(): void {
  if (!karte || !stand || !laeuft) return; const c = cv.getContext("2d")!, z = cv.width / karte.b, t = performance.now() / 1000;
  heldAnz.x += (stand.held.x - heldAnz.x) * 0.25; heldAnz.y += (stand.held.y - heldAnz.y) * 0.25;
  c.fillStyle = "#17262a"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#0e1a1c"; c.fillRect(0, 0, z, cv.height); c.fillRect(cv.width - z, 0, z, cv.height); c.fillRect(0, 0, cv.width, z); c.fillRect(0, cv.height - z, cv.width, z);
  for (const w of karte.wasser) { c.beginPath(); c.ellipse((w.x + 0.5) * z, (w.y + 0.5) * z, w.rx * z, w.ry * z, 0, 0, 7); c.fillStyle = "#0a2a33"; c.fill(); c.strokeStyle = "#1d5560"; c.lineWidth = 2; c.stroke(); }
  const glow = (x: number, y: number, r: number, col: string, a = 0.8) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; };
  karte.steine.forEach(([x, y], i) => { const an = i === stand!.stein, vor = i === stand!.vorlauf; if (an || vor) glow((x + 0.5) * z, (y + 0.5) * z, z * (an ? 2.4 : 1.6), "#7fe0a8", an ? 0.8 : 0.35 + 0.2 * Math.sin(t * 6));
    c.beginPath(); c.arc((x + 0.5) * z, (y + 0.5) * z, z * 0.7, 0, 7); c.fillStyle = "#2a3b3f"; c.fill(); c.lineWidth = 3; c.strokeStyle = an ? "#7fe0a8" : "#556"; c.stroke(); });
  karte.laternen.forEach(([x, y], i) => { const L = stand!.laternen[i], f = L.aus ? 0 : L.h / 100; if (f > 0) glow((x + 0.5) * z, (y + 0.5) * z, z * (1 + 2.2 * f), "#ffb347", 0.25 + 0.5 * f);
    c.fillStyle = L.aus ? "#3a3a3a" : `rgb(255,${Math.round(120 + 80 * f)},${Math.round(40 + 40 * f)})`; c.fillRect((x + 0.5) * z - z * 0.25, (y + 0.5) * z - z * 0.45, z * 0.5, z * 0.9);
    c.fillStyle = "#0008"; c.fillRect((x + 0.5) * z - z * 0.5, (y + 1.3) * z, z, z * 0.12); c.fillStyle = L.h < 25 ? "#ff7050" : "#ffb347"; c.fillRect((x + 0.5) * z - z * 0.5, (y + 1.3) * z, z * (L.aus ? 0 : L.h / 100), z * 0.12); });
  for (const l of stand.lichter) { const bob = Math.sin(t * 3 + l.i) * 0.15, a = Math.min(1, l.r / 8), col = FARBE[l.a] || "#fff"; glow((l.x + 0.5) * z, (l.y + 0.5 + bob) * z, z * 1.1, col, 0.8 * a);
    c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc((l.x + 0.5) * z, (l.y + 0.5 + bob) * z, z * (l.g ? 0.2 : 0.28), 0, 7); c.fill(); if (l.g) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect((l.x + 0.5) * z - z * 0.18, (l.y + 0.5 + bob) * z - z * 0.1, z * 0.36, z * 0.3); } c.globalAlpha = 1; }
  for (const w of stand.wische) { const [lx, ly] = karte.laternen[w.l], x = (lx + 0.5 + Math.sin(t * 2) * 0.4) * z, y = (ly + 1.6 + Math.cos(t * 2.4) * 0.2) * z; glow(x, y, z * 1.1, "#8a8a50", 0.7); c.fillStyle = "#6a6a50"; c.beginPath(); c.ellipse(x, y, z * 0.55, z * 0.4, 0, 0, 7); c.fill();
    c.fillStyle = "#222"; c.fillRect(x - z * 0.25, y - z * 0.08, z * 0.14, z * 0.1); c.fillRect(x + z * 0.11, y - z * 0.08, z * 0.14, z * 0.1); }
  const hx = (heldAnz.x + 0.5) * z, hy = (heldAnz.y + 0.5) * z; c.fillStyle = "#e8d9a8"; c.beginPath(); c.arc(hx, hy, z * 0.4, 0, 7); c.fill(); c.strokeStyle = "#3b2f12"; c.lineWidth = 2; c.stroke();
  [...stand.held.l.map((a) => [a, 0.3] as const), ...stand.held.k.map((a) => [a, 0.5] as const)].slice(0, 12).forEach(([a, r], i) => { const w = (i / 12) * 6.283 + t; c.fillStyle = FARBE[a] || "#fff"; c.globalAlpha = r === 0.5 ? 1 : 0.75; c.beginPath(); c.arc(hx + Math.cos(w) * z * 0.75, hy + Math.sin(w) * z * 0.75, z * (r === 0.5 ? 0.16 : 0.1), 0, 7); c.fill(); c.globalAlpha = 1; });
  leisteZeigen();
}
let leisteLetzt = "";
function leisteZeigen(): void {
  if (!karte || !stand) return;
  const rest = Math.max(0, karte.dauer - stand.s), min = Math.floor(rest / 120), sek = Math.floor((rest / 2) % 60), brenn = stand.laternen.filter((l) => !l.aus).length;
  const ziel = weltModus ? hud : leiste, html = `<span>Zeit <b>${min}:${String(sek).padStart(2, "0")}</b></span><span>Trägst <b>${stand.held.l.length}</b> Lichter · <b>${stand.held.k.length}</b> Kristalle</span><span>Laternen <b>${brenn}/${karte.laternen.length}</b></span><span>Punkte <b>${stand.punkte}</b> · XP <b>${stand.xp}</b></span>${weltModus ? "" : `<button data-a="ansicht">${g3 ? "Draufsicht" : "3D"}</button>`}<button data-a="ende">Aufgeben</button>`;
  if (html === leisteLetzt) return; leisteLetzt = html; ziel.innerHTML = html;
  (ziel.querySelector("[data-a=ende]") as HTMLButtonElement).onclick = () => befehl({ tat: "ende" });
  const av = ziel.querySelector("[data-a=ansicht]") as HTMLButtonElement | null; if (av) av.onclick = () => { ansicht3d = !g3; leisteLetzt = ""; ansichtSetzen(); if (stand && g3) g3.stand(stand); };
}
if (typeof window !== "undefined" && typeof document !== "undefined") { if (document.body) bauen(); else addEventListener("DOMContentLoaded", bauen); }
