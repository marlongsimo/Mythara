/*
 * Riftmere – Erst-Download auf der Seite (Auftrag 01.12.): meldet den Service Worker an (echtzeit/sw.js) und steuert das Laden.
 * Gebaut als eigene kleine Datei echtzeit/download.js, eingebunden in willkommen.html und index.html (vor allem anderen).
 *
 * Schnittstelle für die Oberfläche (Ladefenster, abgestimmt 01.12.):
 *  – Ereignis „ez-download“ auf window, detail: { art: "erst" | "update", gesamt, geladen (Bytes), dateien: { fertig, gesamt }, wartet?, fertig, fehler?, persist? }
 *    beim Start, dann höchstens alle 250 ms, einmal mit fertig: true. Ist schon alles da, kommt keins.
 *  – window.EZDownload = { stand(), starten(), GRENZE }: stand() liefert denselben Stand oder null; starten() beginnt das Laden.
 *  – wartet: true bei „erst“ immer, bei „update“ ab GRENZE (20 MB) – erst nach starten() wird geladen. Kleinere Updates laden sofort
 *    (im Spiel erst nach „Welt bereit“, damit sie dem Einstieg keine Bandbreite nehmen).
 * Ohne Service Worker (z. B. die iOS-App vor dem Update, alte Browser) passiert nichts – das Spiel lädt wie bisher übers Netz.
 * Diagnose: window.EZDownload.grund nennt, warum nichts angeboten wird (kein Service Worker, Anmeldung gescheitert, keine Antwort …), dazu console.warn;
 * mit ?sw_diagnose=1 kommt der Grund auch als „ez-download“ mit fehler (für die App auf dem Gerät).
 * Testbrowser (navigator.webdriver) melden ihn nur mit ?sw=1 an. ?sw=0 meldet den Service Worker auf diesem Gerät ab und leert seinen Speicher (Notbremse zum Testen).
 */
export interface DownloadStand { art: "erst" | "update"; gesamt: number; geladen: number; dateien: { fertig: number; gesamt: number }; wartet?: boolean; fertig: boolean; fehler?: string; persist?: boolean }
export const GRENZE = 20 * 1024 * 1024;
const GERAET = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches ? "handy" : "rechner";
let stand: DownloadStand | null = null, zuletzt = 0, laeuft = false, arbeiter: ServiceWorker | null = null;

/** der aktuelle Stand (oder null: nichts zu laden bzw. noch nicht bekannt) */
export function downloadStand(): DownloadStand | null { return stand ? { ...stand, dateien: { ...stand.dateien } } : null; }
function melden(s: DownloadStand, sofort = false): void { stand = s; const j = Date.now(); if (!sofort && !s.fertig && j - zuletzt < 250) return; zuletzt = j;
  window.dispatchEvent(new CustomEvent("ez-download", { detail: downloadStand() })); }
/** im Spiel (index.html) statt auf der Willkommensseite? */
const imSpiel = (): boolean => !/\/(willkommen|anmelden|held)\.html$/.test(location.pathname);

/** Das Laden beginnen (Knopf „Download starten“ bzw. „Ins Spiel“) */
export async function downloadStarten(): Promise<void> { if (!stand || laeuft || stand.fertig || !arbeiter) return;
  /* Platz prüfen (iOS: eine App darf etwa 15 % des Gerätespeichers nutzen) */
  try { const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    if (e && e.quota && e.quota - (e.usage || 0) < stand.gesamt * 1.1) { melden({ ...stand, wartet: false, fertig: true, fehler: `Nicht genug Speicherplatz: ${mb(stand.gesamt)} nötig, ${mb(e.quota - (e.usage || 0))} frei.` }, true); return; } } catch { /* unbekannt: versuchen */ }
  laeuft = true; melden({ ...stand, wartet: false }, true); arbeiter.postMessage({ t: "laden", geraet: GERAET, ...abschnitt() }); }
/** nur Tests: ?abschnitt=<ms> – kurze Abschnitte im Service Worker */
const abschnitt = (): { abschnittMs?: number } => { const a = new URLSearchParams(location.search).get("abschnitt"); return a !== null && Number(a) >= 0 ? { abschnittMs: Number(a) } : {}; };
const mb = (b: number): string => `${Math.max(1, Math.round(b / 1048576))} MB`;

function frage(w: ServiceWorker, m: unknown, ms = 20000): Promise<{ stand?: string; gesamt?: number; dateien?: number; installiert?: boolean; fehler?: boolean } | null> {
  return new Promise((ok) => { const k = new MessageChannel(), t = setTimeout(() => ok(null), ms); k.port1.onmessage = (e) => { clearTimeout(t); ok(e.data); }; w.postMessage(m, [k.port2]); }); }
function aktiv(reg: ServiceWorkerRegistration): Promise<ServiceWorker | null> {
  return new Promise((ok) => { if (reg.active) { ok(reg.active); return; } const w = reg.installing || reg.waiting; if (!w) { ok(null); return; }
    const t = setTimeout(() => ok(reg.active), 15000); w.addEventListener("statechange", () => { if (w.state === "activated") { clearTimeout(t); ok(w); } }); }); }

/** Diagnose (App & Desktop 02.12., iOS-App): warum kein Download angeboten wird – window.EZDownload.grund, dazu console.warn; mit ?sw_diagnose=1 auch als „ez-download“-Ereignis mit fehler */
let grund = "";
function abbruch(g: string): void { grund = g; console.warn("Riftmere Download:", g);
  if (new URLSearchParams(location.search).get("sw_diagnose") === "1") window.dispatchEvent(new CustomEvent("ez-download", { detail: { art: "erst", gesamt: 0, geladen: 0, dateien: { fertig: 0, gesamt: 0 }, fertig: true, fehler: "Diagnose: " + g } })); }
async function anfangen(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator) || typeof caches === "undefined") { abbruch(typeof navigator !== "undefined" && !("serviceWorker" in navigator) ? "kein Service Worker in diesem Browser" : "kein Cache-Speicher (caches) in diesem Browser"); return; }
  /* automatisch gesteuerte Testbrowser nur mit ?sw=1 (die älteren Tests liefern die Dateien selbst aus, ein Service Worker ginge daran vorbei) */
  if (navigator.webdriver && new URLSearchParams(location.search).get("sw") !== "1") return;
  if (new URLSearchParams(location.search).get("sw") === "0") { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith("rift-")) await caches.delete(k); return; }
  /* Notschalter (download-stand.json "aus": true): abmelden und Speicher leeren, nicht wieder anmelden */
  const k = await fetch("download-stand.json", { cache: "no-store" }).then((r) => r.json()).catch(() => null) as { aus?: boolean } | null;
  if (k && k.aus) { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const n of await caches.keys()) if (n.startsWith("rift-")) await caches.delete(n); grund = "abgeschaltet (download-stand.json: aus)"; return; }
  let reg: ServiceWorkerRegistration; try { reg = await navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" }); } catch (e) { abbruch("Anmeldung des Service Workers gescheitert: " + String(e && (e as Error).message || e)); return; }
  arbeiter = await aktiv(reg); if (!arbeiter) { abbruch("Service Worker nicht aktiv geworden (15 s)"); return; }
  navigator.serviceWorker.addEventListener("message", (ev) => { const m = ev.data; if (!m || m.t !== "rift-download" || !stand) return;
    const neu: DownloadStand = { ...stand, gesamt: m.gesamt || stand.gesamt, geladen: m.geladen, dateien: m.dateien, wartet: false, fertig: Boolean(m.fertig), ...(m.fehler ? { fehler: m.fehler } : {}) };
    if (m.weiter && arbeiter) { melden(neu); if (!laeuft) return; /* nur die Seite, die das Laden begonnen hat, schickt weiter */ arbeiter.postMessage({ t: "laden", geraet: GERAET, bisher: m.bisher, ...abschnitt() }); return; } /* Abschnitt fertig (5-Minuten-Grenze je Ereignis): weiter */
    if (!m.fertig) { melden(neu); return; } laeuft = false;
    /* fertig: den Speicher als dauerhaft erbitten (schützt unter Speicherdruck vor dem Löschen), dann einmal „fertig“ melden */
    const dauerhaft = !m.fehler && navigator.storage && navigator.storage.persist ? Promise.race([navigator.storage.persist().catch(() => false), new Promise<boolean>((ok) => setTimeout(() => ok(false), 1500))]) : Promise.resolve(undefined);
    void dauerhaft.then((p) => { if (p !== undefined) console.log("Riftmere: Speicher dauerhaft", p); melden(p === undefined ? neu : { ...neu, persist: p }, true); }); });
  const f = await frage(arbeiter, { t: "stand", geraet: GERAET }); if (!f) { abbruch("keine Antwort des Service Workers auf „stand“ (20 s)"); return; } if (f.fehler) { abbruch("Service Worker: Fehler bei „stand“ (Liste nicht ladbar?)"); return; }
  if (!f.dateien) { grund = f.stand ? "alles schon geladen" : "keine Versionsliste"; return; } /* alles da (oder keine Liste): kein Fenster */
  const art = f.installiert ? "update" : "erst", wartet = art === "erst" || (f.gesamt || 0) >= GRENZE;
  melden({ art, gesamt: f.gesamt || 0, geladen: 0, dateien: { fertig: 0, gesamt: f.dateien }, wartet, fertig: false }, true);
  if (!wartet) { if (imSpiel() && !(window as unknown as { EZ_WELT_BEREIT?: boolean }).EZ_WELT_BEREIT) addEventListener("ez-welt-bereit", () => void downloadStarten(), { once: true }); else void downloadStarten(); }
}
(window as unknown as { EZDownload?: unknown }).EZDownload = { stand: downloadStand, starten: downloadStarten, GRENZE, get grund() { return grund; } };
void anfangen();
