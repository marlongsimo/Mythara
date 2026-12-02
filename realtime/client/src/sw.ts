/*
 * Riftmere – Service Worker für den Erst-Download (Auftrag 01.12., wie bei OSRS): einmal alles laden, danach aus dem Speicher des Geräts.
 * Gebaut nach echtzeit/sw.js, Bereich echtzeit/ (die Seiten dort holen über ihn auch ../img/ und ../vendor/).
 *
 * Versionsliste: echtzeit/download-liste.json (werkzeug/download-liste.mjs beim Bauen) – je Datei Pfad, Größe, Prüfsumme, Gerät.
 *  – Dateien der Liste: aus dem Speicher, wenn die gespeicherte Prüfsumme zur aktuellen Liste passt; sonst vom Netz (und dann gespeichert).
 *    Die Abfrage (?v=…, ?t=…) zählt nicht – welche Fassung gilt, sagt die Liste.
 *  – Seitenaufrufe (HTML) und die Liste selbst: immer zuerst vom Netz (ohne Netz: aus dem Speicher). Bei jedem Seitenaufruf fragt er
 *    download-stand.json; hat sich der Stand geändert, gilt sofort die neue Liste – so bleibt niemand auf einem alten Stand hängen,
 *    auch wenn das Nachladen der geänderten Dateien noch nicht lief (die holt er dann einzeln beim ersten Gebrauch).
 *  – Alles andere (Supabase, Spielserver, fremde Adressen): unverändert vom Netz.
 * Laden auf Wunsch der Seite (download.ts, Nachricht „laden“): fehlende und geänderte Dateien, je 6 zugleich, mit Fortschritt; danach Aufräumen.
 * In Abschnitten von höchstens 90 s (ABSCHNITT_MS): Chromium beendet ein Ereignis nach 5 Minuten – die Seite schickt nach „weiter“ das nächste „laden“.
 * Notschalter: steht in download-stand.json "aus": true, meldet sich der Service Worker ab und löscht seinen Speicher.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const sw = self as any;
const SPEICHER = "rift-dateien", META = "rift-meta", GLEICHZEITIG = 6;
type Eintrag = [string, number, string, number];
interface Liste { stand: string; handy: number; rechner: number; dateien: number; liste: Eintrag[] }

/** die Wurzel der Seite (eine Ebene über echtzeit/) */
const WURZEL = new URL("../", sw.registration.scope).href;
let liste: Map<string, Eintrag> | null = null, stand = "", pruefung: Promise<void> | null = null, laedt = false;
/** was im Speicher liegt: Pfad → Prüfsumme (gemerkt in META „index“, damit nicht jedes Mal 18 000 Einträge gelesen werden) */
let index: Map<string, string> | null = null, indexUhr = 0;
async function indexDa(): Promise<Map<string, string>> { if (index) return index; const m = (await metaLesen("index")) as Record<string, string> | null;
  if (m) index = new Map(Object.entries(m)); else { index = new Map(); const s = await caches.open(SPEICHER); for (const q of await s.keys()) { const r = await s.match(q); if (r) index.set(pfadVon(q.url), r.headers.get("x-rift-h") || ""); } }
  return index; }
function indexSetzen(p: string, h: string | null): void { if (!index) return; if (h === null) index.delete(p); else index.set(p, h); clearTimeout(indexUhr); indexUhr = setTimeout(() => { if (index) void metaSchreiben("index", Object.fromEntries(index)); }, 1500) as unknown as number; }

const metaLesen = async (k: string): Promise<any> => { const r = await (await caches.open(META)).match(WURZEL + "__meta/" + k); return r ? r.json() : null; };
const metaSchreiben = async (k: string, v: unknown): Promise<void> => { await (await caches.open(META)).put(WURZEL + "__meta/" + k, new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } })); };
function setzen(l: Liste): void { liste = new Map(l.liste.map((e) => [e[0], e])); stand = l.stand; }
/** die Liste aus dem Speicher (nach einem Neustart des Service Workers) */
async function listeDa(): Promise<void> { if (liste || aus) return; const l = (await metaLesen("liste")) as Liste | null; if (l && !liste) setzen(l); }
/** Stand beim Server fragen; neue Liste holen und sofort gelten lassen */
function standPruefen(): Promise<void> { if (pruefung) return pruefung;
  pruefung = (async () => { try { await listeDa(); const s = await (await fetch(WURZEL + "echtzeit/download-stand.json", { cache: "no-store" })).json();
      if (s && s.aus) { await abschalten(); return; } if (s && s.stand && s.stand !== stand) { const l = (await (await fetch(WURZEL + "echtzeit/download-liste.json", { cache: "no-store" })).json()) as Liste; setzen(l); await metaSchreiben("liste", l); } }
    catch { /* ohne Netz: die gespeicherte Liste gilt */ } finally { pruefung = null; } })(); return pruefung; }
let aus = false;
async function abschalten(): Promise<void> { aus = true; liste = null; stand = ""; index = null; await caches.delete(SPEICHER); await caches.delete(META); await sw.registration.unregister(); }

/** Pfad ab der Wurzel (ohne Abfrage) oder "" für fremde Adressen */
const pfadVon = (url: string): string => { if (aus || !url.startsWith(WURZEL)) return ""; const u = new URL(url); return decodeURIComponent(u.pathname.slice(new URL(WURZEL).pathname.length)); };
const schluessel = (p: string): string => WURZEL + p;
/** Prüfsumme (SHA-1, 12 Zeichen) wie beim Bauen */
async function pruefsumme(b: ArrayBuffer): Promise<string> { const h = new Uint8Array(await crypto.subtle.digest("SHA-1", b)); let s = ""; for (let i = 0; i < 6; i++) s += h[i].toString(16).padStart(2, "0"); return s; }
/** vom Netz holen, prüfen und speichern; zurück: die Antwort für die Seite */
async function holen(p: string, e: Eintrag): Promise<Response> {
  const r = await fetch(schluessel(p), { cache: "no-cache" }); if (!r.ok) return r;
  const b = await r.arrayBuffer(), h = await pruefsumme(b), kopf = new Headers(r.headers); kopf.set("x-rift-h", h); kopf.delete("content-encoding"); kopf.set("content-length", String(b.byteLength));
  /* passt die Prüfsumme nicht (der Server lieferte noch die alte Fassung), wird sie trotzdem gezeigt, aber mit ihrer echten Summe gemerkt – beim nächsten Mal neu */
  const antwort = new Response(b, { status: r.status, statusText: r.statusText, headers: kopf }); void e;
  if (aus) return antwort; try { await indexDa(); await (await caches.open(SPEICHER)).put(schluessel(p), antwort.clone()); indexSetzen(p, h); } catch { /* Speicher voll: dann eben ohne */ } return antwort; }
async function ausSpeicher(p: string, e: Eintrag): Promise<Response | null> { const r = await (await caches.open(SPEICHER)).match(schluessel(p)); return r && r.headers.get("x-rift-h") === e[2] ? r : null; }

sw.addEventListener("install", () => { sw.skipWaiting(); });
sw.addEventListener("activate", (ev: any) => { ev.waitUntil(sw.clients.claim()); });
sw.addEventListener("fetch", (ev: any) => { const q: Request = ev.request; if (q.method !== "GET" || q.headers.has("range")) return; /* Teilanfragen (Musik): Safari spielt Medien aus dem Service Worker nur mit 206 – dann übers Netz */ const p = pfadVon(q.url); if (!p) return;
  if (q.mode === "navigate" || /^echtzeit\/download-(stand|liste)\.json$/.test(p)) {
    /* Seiten: vom Netz (vorher den Stand prüfen, damit die Dateien danach zur Seite passen), ohne Netz aus dem Speicher */
    ev.respondWith((async () => { if (q.mode === "navigate") await Promise.race([standPruefen(), new Promise((ok) => setTimeout(ok, 4000))]);
      try { const r = await fetch(q); if (r.ok && liste && liste.has(p)) { const c = r.clone(); void caches.open(SPEICHER).then(async (s) => { const b = await c.arrayBuffer(), kopf = new Headers(c.headers); const h = await pruefsumme(b); kopf.set("x-rift-h", h); kopf.delete("content-encoding"); await indexDa(); await s.put(schluessel(p), new Response(b, { status: c.status, headers: kopf })); indexSetzen(p, h); }).catch(() => undefined); } return r; }
      catch (e) { await listeDa(); const r = liste && liste.has(p) ? await (await caches.open(SPEICHER)).match(schluessel(p)) : null; if (r) return r; throw e; } })()); return; }
  ev.respondWith((async () => { await listeDa(); const e = liste && liste.get(p); if (!e) return fetch(q);
    const r = await ausSpeicher(p, e); if (r) return r; try { return await holen(p, e); } catch { const alt = await (await caches.open(SPEICHER)).match(schluessel(p)); if (alt) return alt; return fetch(q); } })()); });

/* ───────── Nachrichten der Seite (download.ts) ───────── */
const passt = (e: Eintrag, geraet: string): boolean => e[3] === 0 || (geraet === "handy" ? e[3] === 1 : e[3] === 2);
/** was für dieses Gerät noch fehlt oder veraltet ist */
async function fehlend(geraet: string): Promise<{ fehlt: Eintrag[]; gesamt: number; installiert: boolean }> {
  await standPruefen(); await listeDa(); if (!liste) return { fehlt: [], gesamt: 0, installiert: false };
  const da = await indexDa(), fehlt = [...liste.values()].filter((e) => passt(e, geraet) && da.get(e[0]) !== e[2]);
  return { fehlt, gesamt: fehlt.reduce((n, e) => n + e[1], 0), installiert: Boolean(await metaLesen("installiert")) }; }
const anAlle = async (m: unknown): Promise<void> => { for (const c of await sw.clients.matchAll({ includeUncontrolled: true, type: "window" })) c.postMessage(m); };
/** Laden in Abschnitten (App & Desktop 02.12.: Chromium beendet ein einzelnes Ereignis nach 5 Minuten – Android-WebView brach genau bei 300 s ab):
 *  ein „laden“ arbeitet höchstens ABSCHNITT_MS, meldet dann weiter: true, und die Seite schickt das nächste „laden“ (jedes Ereignis hat wieder 5 Minuten).
 *  bisher: Stand des ganzen Downloads aus den Abschnitten davor (für einen durchgehenden Fortschritt). */
const ABSCHNITT_MS = 90_000;
interface Bisher { gesamt: number; geladen: number; fertig: number; dateien: number }
async function laden(geraet: string, bisher: Bisher | null = null, abschnittMs = ABSCHNITT_MS): Promise<void> { if (laedt) return; laedt = true;
  try { const f0 = await fehlend(geraet), fehlt = f0.fehlt, n = fehlt.length, b0 = bisher || { gesamt: f0.gesamt, geladen: 0, fertig: 0, dateien: n };
    const gesamt = Math.max(b0.gesamt, b0.geladen + f0.gesamt), dateienGesamt = Math.max(b0.dateien, b0.fertig + n), bis = Date.now() + abschnittMs;
    let geladen = b0.geladen, fertig = b0.fertig, fehler = 0, zuletzt = 0, i = 0, diesmal = 0;
    const melden = (ende = false) => { const j = Date.now(); if (!ende && j - zuletzt < 250) return; zuletzt = j; void anAlle({ t: "rift-download", gesamt, geladen, dateien: { fertig, gesamt: dateienGesamt }, fertig: ende, fehler: ende && fehler ? `${fehler} Dateien konnten nicht geladen werden.` : undefined }); };
    melden(true && n === 0);
    const arbeiter = async () => { while (i < n && (i === 0 || Date.now() < bis)) { const e = fehlt[i++]; diesmal++; /* nach ABSCHNITT_MS keine neue Datei mehr anfangen */ for (let v = 0; v < 3; v++) { try { const r = await holen(e[0], e); if (!r.ok && r.status !== 404) throw new Error(String(r.status)); break; } catch { if (v === 2) fehler++; else await new Promise((ok) => setTimeout(ok, 800 * (v + 1))); } }
      geladen += e[1]; fertig++; melden(); } };
    await Promise.all(Array.from({ length: GLEICHZEITIG }, arbeiter));
    if (i < n && diesmal > 0) { void anAlle({ t: "rift-download", gesamt, geladen, dateien: { fertig, gesamt: dateienGesamt }, fertig: false, weiter: true, bisher: { gesamt, geladen, fertig, dateien: dateienGesamt } }); return; } /* Abschnitt um: die Seite schickt das nächste „laden“ */
    if (!fehler) { await metaSchreiben("installiert", { stand, geraet, zeit: Date.now() }); await aufraeumen(); }
    melden(true); }
  finally { laedt = false; } }
/** Dateien, die nicht mehr in der Liste stehen, aus dem Speicher werfen */
async function aufraeumen(): Promise<void> { if (!liste) return; const s = await caches.open(SPEICHER), gilt = new Set([...liste.keys()].map(schluessel));
  for (const q of await s.keys()) if (!gilt.has(q.url)) { await s.delete(q); indexSetzen(pfadVon(q.url), null); } }
sw.addEventListener("message", (ev: any) => { const m = ev.data || {}, port = ev.ports && ev.ports[0];
  if (m.t === "stand") ev.waitUntil(fehlend(String(m.geraet)).then((f) => port && port.postMessage({ stand, gesamt: f.gesamt, dateien: f.fehlt.length, installiert: f.installiert })).catch(() => port && port.postMessage({ fehler: true })));
  else if (m.t === "laden") ev.waitUntil(laden(String(m.geraet), m.bisher && typeof m.bisher === "object" ? m.bisher as Bisher : null, Number(m.abschnittMs) >= 0 && m.abschnittMs !== undefined ? Number(m.abschnittMs) : ABSCHNITT_MS)); });
