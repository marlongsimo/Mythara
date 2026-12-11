/*
 * Test-Seite „Original-HUD in der WebView über Godot“ (Machbarkeitstest, Zweig claude/godot-webview).
 *
 * Kein Nachbau: Leiste, rechte Leiste, Minikarte, Bögen, Chat und Rucksack baut der ORIGINAL-Code aus realtime/client/src
 * (welt/anschluss.ts menue3D, welt.ts chatAnzeigen, rahmen.ts seitenTab/taschenTafel, inventar.ts), Markup und Stile aus
 * realtime/client/index.html (bauen_web.mjs übernimmt sie unverändert). Statt der 3D-Welt (welt3d/spielwelt.ts) steht hier
 * ein schlanker Stellvertreter „GodotWelt“, der die Schnittstelle WeltKern erfüllt – so sähe die Umstellung im Großen aus.
 */
import { anschluss3D, type WeltKern } from "../../../../realtime/client/src/welt/anschluss";
import { chatAnzeigen, chatSystem } from "../../../../realtime/client/src/welt";
import { heldSetzen } from "../../../../realtime/client/src/held";
import { inventarVomServer } from "../../../../realtime/client/src/inventar";
import { lebenAnzeigen, gelbAnzeigen } from "../../../../realtime/client/src/welt3d/oberflaeche";
import { tatZeigen } from "../../../../realtime/client/src/welt3d/spielwelt";
import { aktionsMenue, FARBE } from "../../../../realtime/client/src/aktionsmenue";
import { GEGENSTAENDE } from "../../../../realtime/shared/gegenstaende";
import { senden, inApp, flaechenBeobachten, flaechenMelden, istHud, statistik } from "./bruecke";

const $ = (s: string) => document.querySelector(s) as HTMLElement | null;

/** Stellvertreter der 3D-Welt: Lage und Zustand kommen von Godot (Brücke), Befehle gehen an Godot */
class GodotWelt implements WeltKern {
  gesperrt = false; hier = "waldmark"; held = "schildwaechter"; ort = { x: 6400, y: 6400 }; pfad: { x: number; y: number }[] = []; laeuft = false; gemerkteStelle = false;
  halt() { senden({ art: "halt" }); }
  profil() { /* Profilbild: im Test nicht nötig */ }
  szeneStarten() { /* Riss: nicht im Test */ }
  abblenden(ms: number, dann: () => void) { setTimeout(dann, ms); }
  teleportAbreise() { return 0; }
  blick() { return 0; }
  sprint() { senden({ art: "sprint" }); chatSystem("Sprint (an Godot gemeldet)."); }
}
const welt = new GodotWelt();

/* ───────── Start ───────── */
document.body.classList.add("dorf", "stadt", "welt3d");
for (const id of ["ez-start", "ez-laden"]) { const e = document.getElementById(id); if (e) e.remove(); }
{ const h = $("#ez-dorf-hilfe"); if (h) h.textContent = "Tippen: dorthin gehen · ziehen: Kamera drehen · zwei Finger: Zoom"; }
heldSetzen({ aussehen: { g: "mann", frisur: "undercut", bart: "kurz", haar: "#6b4a2b", haut: "#e0b48f" }, waffe: "schwert" });
{ /* Rucksack mit echten Gegenständen (die ersten mit Bild), wie ihn der Server schickt */
  const mitBild = Object.keys(GEGENSTAENDE).filter((g) => (GEGENSTAENDE[g] as { bild?: string }).bild).slice(0, 18);
  inventarVomServer({ rucksack: mitBild.map((g, i) => (i % 5 === 3 ? { g, n: 12 } : g)) }); }
anschluss3D.menue(welt);
chatAnzeigen();
chatSystem("Willkommen in der Waldmark. (Test: Original-HUD in der WebView über Godot)");
chatSystem("Tippe auf die Welt: Godot läuft. Tippe auf Leiste, Chat oder Rucksack: die Seite antwortet.");
lebenAnzeigen(37, 50); gelbAnzeigen(0.8);

/* ───────── Messfeld (nur Test) ───────── */
const feld = document.createElement("div"); feld.id = "gw-mess";
feld.style.cssText = "position:fixed;left:calc(env(safe-area-inset-left) + 8px);bottom:8px;z-index:9999;font:11px/1.35 ui-monospace,Menlo,monospace;color:#f3ead2;background:rgba(10,8,6,.78);border:1px solid #a8843f;border-radius:6px;padding:6px 8px;max-width:300px;white-space:pre-wrap";
document.body.appendChild(feld);
const knopf = (text: string, f: () => void) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.style.cssText = "margin:4px 4px 0 0;font:11px Inter,sans-serif;padding:3px 6px"; b.onclick = (e) => { e.stopPropagation(); f(); }; return b; };
const leiste = document.createElement("div");
leiste.append(knopf("Messlauf", () => senden({ art: "messlauf" })), knopf("Ping ×50", () => pingReihe(50)), knopf("Kamera 60 Hz", () => senden({ art: "kamera_umschalten" })), knopf("Karte", () => senden({ art: "karte_umschalten" })), knopf("Schilder 50/100/200", () => senden({ art: "schilder_umschalten" })));
const text = document.createElement("div"); feld.append(text, leiste);

/* ───────── Brücke: Godot → Seite ───────── */
let godotWerte: Record<string, unknown> = {}, kameraZahl = 0, kameraSeit = performance.now(), weltTipps = 0, falschTipps = 0, hudTipps = 0, falschGodot = 0, falschWeb = 0;
const falschListe: string[] = [];
const wasDa = (x: number, y: number) => { const e = document.elementFromPoint(x, y); return e ? (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0] : "")) : "–"; };
const falschMerken = (art: string, x: number, y: number) => { falschListe.push(`${art} ${Math.round(x)},${Math.round(y)} ${wasDa(x, y)}`); if (falschListe.length > 6) falschListe.shift(); };
const rtt: number[] = [];
const B = {
  /** Godot misst die Rundreise Godot → Seite → Godot */
  ping(t: number) { senden({ art: "pong", t }); },
  /** Rundreise Seite → Godot → Seite (Godot antwortet mit pong2) */
  pong2(t: number) { rtt.push(performance.now() - t); },
  /** Messwerte von Godot (FPS, Speicher, Latenzen) zum Anzeigen */
  werte(w: Record<string, unknown>) { godotWerte = w; },
  /** Kamera je Bild: [16 Zahlen Sicht-Projektion, Breite, Höhe] – Grundlage für Schilder über Figuren (schildAn) */
  kamera(_m: number[]) { kameraZahl++; },
  /** Godot meldet einen Tipp in die Welt (CSS-Pixel): war dort wirklich kein HUD? */
  weltTipp(x: number, y: number, ziel?: string) { weltTipps++; if (istHud(x, y)) { falschTipps++; falschGodot++; falschMerken("G", x, y); senden({ art: "falsch", x, y }); }
    /* wie ein Tipp auf die alte 3D-Leinwand: Fenster-Lauscher (z. B. Aktionsmenü „daneben tippen schließt“) bekommen ihn mit */
    synthetisch = true; (document.getElementById("ez-feld") || document.body).dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y, bubbles: true, pointerType: "touch", isPrimary: true })); synthetisch = false;
    if (ziel) tatZeigen(ziel); },
  /** Langes Drücken in der Welt: Godot meldet nur Art/Ziel, die Einträge baut die Seite (hier mit dem ORIGINAL-Aktionsmenü) */
  lang(x: number, y: number, art: string, name: string) {
    const gehen = { text: "Hierhin gehen", sym: "👣", tat: () => senden({ art: "gehe", x, y }) };
    aktionsMenue(x, y, art === "boden" ? [{ kopf: "", aktionen: [gehen] }] : [{ kopf: name, farbe: art === "gegner" ? FARBE.gegner : FARBE.figur, aktionen: [{ text: art === "gegner" ? "Angreifen" : "Sprechen", sym: art === "gegner" ? "⚔️" : "💬", tat: () => { tatZeigen(`${art === "gegner" ? "Angriff" : "Sprechen"}: ${name}`); senden({ art: "tat", was: art, name }); } }] }, { kopf: "", aktionen: [gehen] }]);
    flaechenMelden(true); },
  /** Schilder über Figuren: Godot schickt je Bild die Bildschirmstellen (CSS-Pixel, -1 = hinter der Kamera) von n Figuren.
   *  Gesetzt werden die ORIGINAL-Elemente (.ez-balken3d, .ez-splat in .ez-ebene3d) genau wie schildAn() in welt3d/mitspieler.ts. */
  schilder(f: number, z: number[]) { const t0 = performance.now(), n = z.length / 2; schildEbene();
    while (schildEls.length < n) { const i = schildEls.length, el = document.createElement("div");
      if (i % 4 === 3) { el.className = "ez-splat " + (i % 8 === 3 ? "rot" : "blau"); el.innerHTML = `<b>${(i * 7) % 23}</b>`; }
      else { el.className = "ez-balken3d" + (i % 3 ? " feind" : ""); el.innerHTML = `<i style="width:${30 + (i * 13) % 70}%"></i>`; }
      ebene!.appendChild(el); schildEls.push(el); }
    for (let i = 0; i < schildEls.length; i++) { const el = schildEls[i]; if (i >= n || z[2 * i] < 0) { if (!el.hidden) el.hidden = true; continue; }
      if (el.hidden) el.hidden = false; el.style.transform = `translate(${Math.round(z[2 * i])}px, ${Math.round(z[2 * i + 1])}px) translate(-50%, -100%)`; }
    schildMs.push(performance.now() - t0); if (schildMs.length > 120) schildMs.shift(); schildFrame = f; },
  /** Minikarte: Bild von oben aus Godot (data-URL) in die runde Karte */
  karte(url: string) { const r = document.querySelector("#ez-kartenrahmen .rund, #ez-kartenrahmen") as HTMLElement | null; if (!r) return;
    let img = r.querySelector("img.gw-karte") as HTMLImageElement | null; if (!img) { img = document.createElement("img"); img.className = "gw-karte"; img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover;pointer-events:none;z-index:0"; r.insertBefore(img, r.firstChild); }
    img.src = url; },
};
(window as unknown as { __bruecke: typeof B }).__bruecke = B;
let ebene: HTMLElement | null = null, schildFrame = -1, schildGemeldet = -1; const schildEls: HTMLElement[] = [], schildMs: number[] = [];
function schildEbene() { if (ebene) return; ebene = document.createElement("div"); ebene.className = "ez-ebene3d"; (document.getElementById("ez-feld") || document.body).appendChild(ebene); }
/* je Bild der Seite: welcher Godot-Frame ist gerade gesetzt? → Godot rechnet daraus das Nachhinken in Frames */
const rafSchleife = () => { if (schildFrame >= 0 && schildFrame !== schildGemeldet) { schildGemeldet = schildFrame; senden({ art: "schild_frame", f: schildFrame, ms: schildMs.length ? schildMs.reduce((a, b) => a + b, 0) / schildMs.length : 0 }); } requestAnimationFrame(rafSchleife); };
requestAnimationFrame(rafSchleife);

/* HUD-Tipps zählen (landen sie wirklich in der Seite?) */
let synthetisch = false;
/* Fängt die Seite einen Tipp, unter dem nur Welt liegt (Ecke einer runden Form, Fläche veraltet), gibt sie ihn an Godot weiter – kein verlorener Tipp */
let webStart: { x: number; y: number; t: number; welt: boolean } | null = null;
addEventListener("pointerdown", (e) => { if (synthetisch) return; const welt = !istHud(e.clientX, e.clientY); webStart = { x: e.clientX, y: e.clientY, t: performance.now(), welt };
  if (!welt) hudTipps++; else { falschTipps++; falschWeb++; falschMerken("W", e.clientX, e.clientY); senden({ art: "falsch_web", x: e.clientX, y: e.clientY }); } }, true);
addEventListener("pointerup", (e) => { const s0 = webStart; webStart = null; if (!s0 || !s0.welt || synthetisch) return;
  if (performance.now() - s0.t < 500 && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) < 12) senden({ art: "welt_tipp", x: e.clientX, y: e.clientY }); }, true);

function pingReihe(n: number) { let i = 0; const los = () => { if (i++ >= n) return; senden({ art: "ping2", t: performance.now() }); setTimeout(los, 30); }; los(); }
const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const p95 = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };

setInterval(() => {
  const jetzt = performance.now(), hz = (kameraZahl * 1000) / Math.max(1, jetzt - kameraSeit); kameraZahl = 0; kameraSeit = jetzt;
  const w = godotWerte as Record<string, number | string>;
  text.textContent = [
    `Godot FPS ${w.fps ?? "–"}  (ohne WebView: ${w.fps_ohne ?? "–"})`,
    `App-Speicher ${w.mb ?? "–"} MB (ohne WebContent-Prozess)`,
    `Godot→Seite→Godot: Median ${w.rtt_med ?? "–"} ms, p95 ${w.rtt_p95 ?? "–"} ms`,
    `Seite→Godot→Seite: Median ${median(rtt).toFixed(1)} ms, p95 ${p95(rtt).toFixed(1)} ms (n=${rtt.length})`,
    `Kamera-Takt an Seite: ${hz.toFixed(0)} Hz`,
    `Flächen: ${statistik.rechtecke} Rechtecke, Abtasten ${statistik.msLetzt.toFixed(1)} ms (max ${statistik.msMax.toFixed(1)})`,
    w.schilder ? `Schilder ${w.schilder}: Seite ${(schildMs.reduce((a, b) => a + b, 0) / Math.max(1, schildMs.length)).toFixed(2)} ms/Bild, Nachhinken ${w.schild_lag ?? "–"} Godot-Frames` : "",
    `Tipps: Welt ${weltTipps}, HUD ${hudTipps}, falsch ${falschTipps} (G ${falschGodot} = Godot bekam HUD-Stelle, W ${falschWeb} = Seite bekam Welt-Stelle)`,
    falschListe.length ? `Letzte falsche: ${falschListe.join(" | ")}` : "",
    `Seite ${innerWidth}×${innerHeight}, Godot ${w.vp ?? "–"}`,
    w.messlauf ? `Messlauf: ${w.messlauf}` : "",
    inApp() ? "" : "(Browser: keine App-Brücke)",
  ].filter(Boolean).join("\n");
}, 500);

flaechenBeobachten();
senden({ art: "bereit", breite: innerWidth, hoehe: innerHeight });
