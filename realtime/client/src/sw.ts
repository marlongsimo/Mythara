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
/* Einzeldateien zugleich: gleichzeitig() (unten); PAKETE_ZUGLEICH: Pakete zugleich (Leitstelle 02.12.: mit 6 begrenzte die Latenz – 18 600 Dateien, meist unter 16 KB) */
const SPEICHER = "rift-dateien", META = "rift-meta", PAKETSPEICHER = "rift-pakete", PAKETE_ZUGLEICH = 4;
/** Einzeldateien zugleich: 32 (Entscheidung des Nutzers 02.12.; gemessen über HTTP/2, echte Dateien, 250 Mbit/s, 100 ms: 6 → 321 s, 16 → 121 s, 32 → 63 s, Pakete → 16,5 s) */
const gleichzeitig = (): number => 32;
/* ───── Hotfix 05.12. (Leitstelle: GitHub Pages sperrte die IP des Nutzers mit „Rate limit exceeded“): an die Seite (Pages) höchstens SEITE_ZUGLEICH Abrufe zugleich –
 * R2 (Pakete, Spieldaten) bleibt bei gleichzeitig(). Antwortet die Seite mit 429/503, macht der Service Worker eine Pause (Backoff 20 s … 5 min) und versucht es dann erneut. */
const SEITE_ZUGLEICH = 6, PAUSE_AB_MS = 20_000, PAUSE_BIS_MS = 300_000;
let seiteLaeuft = 0, pauseBis = 0, pauseMs = 0; const seiteWarten: (() => void)[] = [];
const schlafen = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Abruf an die Seite: höchstens SEITE_ZUGLEICH zugleich, während einer Pause wartet er */
async function seiteFetch(url: string, init?: RequestInit): Promise<Response> {
  while (seiteLaeuft >= SEITE_ZUGLEICH) await new Promise<void>((ok) => seiteWarten.push(ok));
  seiteLaeuft++;
  try { while (Date.now() < pauseBis) await schlafen(Math.min(5000, pauseBis - Date.now()));
    const r = await fetch(url, init);
    if ((r.status === 429 || r.status === 503) && Date.now() >= pauseBis) { pauseMs = Math.min(PAUSE_BIS_MS, pauseMs ? pauseMs * 2 : PAUSE_AB_MS); pauseBis = Date.now() + pauseMs; /* mehrere Abweisungen zugleich: eine Pause */ void anAlle({ t: "rift-download-pause", ms: pauseMs }); }
    else if (r.ok) pauseMs = 0;
    return r; }
  finally { seiteLaeuft--; const w = seiteWarten.shift(); if (w) w(); } }
/** [pfad, Bytes, Prüfsumme, Gerät, Paket?] – Paket: Index in Liste.pakete (werkzeug/download-liste.mjs) */
type Eintrag = [string, number, string, number, number?];
/** [pfad, Bytes, Gerät, Anzahl Dateien] */
type Paket = [string, number, number, number];
interface Liste { stand: string; handy: number; rechner: number; dateien: number; pakete?: Paket[]; /** woher die Pakete kommen (z. B. Cloudflare R2, ASSET_BASIS beim Bauen); fehlt: die Seite selbst */ paketBasis?: string;
  /** Stufe B (client/src/daten.ts): Dateien nach datenMuster (RegExp-Quellen) kommen von datenBasis (R2) – gespeichert unter demselben Pfad wie von der Seite */ datenBasis?: string; datenMuster?: string[]; liste: Eintrag[] }

/** die Wurzel der Seite (eine Ebene über echtzeit/) */
const WURZEL = new URL("../", sw.registration.scope).href;
let liste: Map<string, Eintrag> | null = null, pakete: Paket[] = [], paketBasis = "", datenBasis = "", datenMuster: RegExp[] = [], stand = "", pruefung: Promise<void> | null = null, laedt = false;
/** was im Speicher liegt: Pfad → Prüfsumme (gemerkt in META „index“, damit nicht jedes Mal 18 000 Einträge gelesen werden) */
let index: Map<string, string> | null = null, indexUhr = 0;
async function indexDa(): Promise<Map<string, string>> { if (index) return index; const m = (await metaLesen("index")) as Record<string, string> | null;
  if (m) index = new Map(Object.entries(m)); else { index = new Map(); for (const [p, o] of await paketOrtDa()) index.set(p, o[3]); const s = await caches.open(SPEICHER); for (const q of await s.keys()) { const r = await s.match(q); if (r) index.set(pfadVon(q.url), r.headers.get("x-rift-h") || ""); } }
  return index; }
function indexSetzen(p: string, h: string | null): void { if (!index) return; if (h === null) index.delete(p); else index.set(p, h); clearTimeout(indexUhr); indexUhr = setTimeout(() => { if (index) void metaSchreiben("index", Object.fromEntries(index)); if (paketOrt) void metaSchreiben("paketort", Object.fromEntries(paketOrt)); }, 1500) as unknown as number; }
/* Plan B (App & Desktop 02.12.: 17 000 einzelne cache.put brauchen unter Windows/WebView2 77 s): Pakete werden ganz abgelegt (PAKETSPEICHER, Schlüssel __paket/<name>),
   eine Datei daraus wird beim Abruf herausgeschnitten. paketOrt: Pfad → [Paket, Anfang, Länge, Prüfsumme] (gemerkt in META „paketort“) */
let paketOrt: Map<string, [string, number, number, string]> | null = null;
async function paketOrtDa(): Promise<Map<string, [string, number, number, string]>> { if (paketOrt) return paketOrt; const m = (await metaLesen("paketort")) as Record<string, [string, number, number, string]> | null; paketOrt = new Map(m ? Object.entries(m) : []); return paketOrt; }
const paketSchluessel = (name: string): string => WURZEL + "__paket/" + name;
/** die zuletzt gebrauchten Pakete als Blob (vom Gerätespeicher, nicht im Arbeitsspeicher kopiert) */
const blobs = new Map<string, Blob>();
async function paketBlob(name: string): Promise<Blob | null> { const da = blobs.get(name); if (da) { blobs.delete(name); blobs.set(name, da); return da; }
  const r = await (await caches.open(PAKETSPEICHER)).match(paketSchluessel(name)); if (!r) return null; const b = await r.blob(); blobs.set(name, b); if (blobs.size > 8) blobs.delete(blobs.keys().next().value as string); return b; }

const metaLesen = async (k: string): Promise<any> => { const r = await (await caches.open(META)).match(WURZEL + "__meta/" + k); return r ? r.json() : null; };
const metaSchreiben = async (k: string, v: unknown): Promise<void> => { await (await caches.open(META)).put(WURZEL + "__meta/" + k, new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } })); };
function setzen(l: Liste): void { liste = new Map(l.liste.map((e) => [e[0], e])); pakete = l.pakete || []; paketBasis = typeof l.paketBasis === "string" && /^https:\/\/|^http:\/\/localhost(:\d+)?\//.test(l.paketBasis) /* localhost nur für Tests */ ? l.paketBasis.replace(/\/?$/, "/") : ""; stand = l.stand;
  datenBasis = typeof l.datenBasis === "string" && /^https:\/\/|^http:\/\/localhost(:\d+)?\//.test(l.datenBasis) /* localhost nur für Tests */ ? l.datenBasis.replace(/\/?$/, "/") : ""; datenMuster = [];
  for (const m of l.datenMuster || []) { try { datenMuster.push(new RegExp(m)); } catch { /* ungültig: weglassen */ } } }
/** gehört der Pfad zu den Spieldaten von R2? */
const vonDaten = (p: string): boolean => !!datenBasis && datenMuster.some((m) => m.test(p));
/** die Liste aus dem Speicher (nach einem Neustart des Service Workers) */
async function listeDa(): Promise<void> { if (liste || aus) return; const l = (await metaLesen("liste")) as Liste | null; if (l && !liste) setzen(l); }
/** Stand beim Server fragen; neue Liste holen und sofort gelten lassen */
function standPruefen(): Promise<void> { if (pruefung) return pruefung;
  pruefung = (async () => { try { await listeDa(); const s = await (await fetch(WURZEL + "echtzeit/download-stand.json", { cache: "no-store" })).json();
      if (s && s.aus) { await abschalten(); return; } if (s && s.stand && s.stand !== stand) { const l = (await (await fetch(WURZEL + "echtzeit/download-liste.json", { cache: "no-store" })).json()) as Liste; setzen(l); await metaSchreiben("liste", l); } }
    catch { /* ohne Netz: die gespeicherte Liste gilt */ } finally { pruefung = null; } })(); return pruefung; }
let aus = false;
async function abschalten(): Promise<void> { aus = true; liste = null; stand = ""; index = null; paketOrt = null; blobs.clear(); await caches.delete(SPEICHER); await caches.delete(PAKETSPEICHER); await caches.delete(META); await sw.registration.unregister(); }

/** Pfad ab der Wurzel (ohne Abfrage) oder "" für fremde Adressen */
const pfadVon = (url: string): string => { if (aus) return "";
  if (datenBasis && url.startsWith(datenBasis)) { const p = decodeURIComponent(new URL(url).pathname.slice(new URL(datenBasis).pathname.length)); return vonDaten(p) ? p : ""; } /* R2: derselbe Pfad wie auf der Seite */
  if (!url.startsWith(WURZEL)) return ""; const u = new URL(url); return decodeURIComponent(u.pathname.slice(new URL(WURZEL).pathname.length)); };
const schluessel = (p: string): string => WURZEL + p;
/** Prüfsumme (SHA-1, 12 Zeichen) wie beim Bauen */
async function pruefsumme(b: ArrayBuffer | Uint8Array<ArrayBuffer>): Promise<string> { const h = new Uint8Array(await crypto.subtle.digest("SHA-1", b)); let s = ""; for (let i = 0; i < 6; i++) s += h[i].toString(16).padStart(2, "0"); return s; }
/** vom Netz holen, prüfen und speichern; zurück: die Antwort für die Seite */
async function holen(p: string, e: Eintrag): Promise<Response> {
  let r: Response | null = null;
  if (vonDaten(p)) { try { r = await fetch(datenBasis + p.split("/").map(encodeURIComponent).join("/"), { cache: "no-cache", mode: "cors" }); if (!r.ok) r = null; } catch { r = null; } } /* Stufe B: erst R2, sonst die Seite */
  if (!r) r = await seiteFetch(schluessel(p), { cache: "no-cache" }); if (!r.ok) return r; /* Hotfix 05.12.: Seite begrenzt */
  const b = await r.arrayBuffer(), h = await pruefsumme(b), kopf = new Headers(r.headers); kopf.set("x-rift-h", h); kopf.delete("content-encoding"); kopf.set("content-length", String(b.byteLength));
  /* passt die Prüfsumme nicht (der Server lieferte noch die alte Fassung), wird sie trotzdem gezeigt, aber mit ihrer echten Summe gemerkt – beim nächsten Mal neu */
  const antwort = new Response(b, { status: r.status, statusText: r.statusText, headers: kopf }); void e;
  if (aus) return antwort; try { await indexDa(); await (await caches.open(SPEICHER)).put(schluessel(p), antwort.clone()); indexSetzen(p, h); } catch { /* Speicher voll: dann eben ohne */ } return antwort; }
async function ausSpeicher(p: string, e: Eintrag): Promise<Response | null> { const r = await (await caches.open(SPEICHER)).match(schluessel(p)); if (r && r.headers.get("x-rift-h") === e[2]) return r;
  const o = (await paketOrtDa()).get(p); if (!o || o[3] !== e[2]) return null; const b = await paketBlob(o[0]); if (!b) return null; /* aus dem Paket herausschneiden */
  return new Response(b.slice(o[1], o[1] + o[2]), { status: 200, headers: { "content-type": artVon(p), "content-length": String(o[2]), "x-rift-h": o[3] } }); }

sw.addEventListener("install", () => { sw.skipWaiting(); });
sw.addEventListener("activate", (ev: any) => { ev.waitUntil(sw.clients.claim()); });
sw.addEventListener("fetch", (ev: any) => { const q: Request = ev.request; if (q.method !== "GET" || q.headers.has("range")) return; /* Teilanfragen (Musik): Safari spielt Medien aus dem Service Worker nur mit 206 – dann übers Netz */ const p = pfadVon(q.url); if (!p) return;
  if (q.mode === "navigate" || /^echtzeit\/download-(stand|liste)\.json$/.test(p)) {
    /* Seiten: vom Netz (vorher den Stand prüfen, damit die Dateien danach zur Seite passen), ohne Netz aus dem Speicher */
    ev.respondWith((async () => { if (q.mode === "navigate") await Promise.race([standPruefen(), new Promise((ok) => setTimeout(ok, 4000))]);
      try { const r = await fetch(q); if (r.ok && liste && liste.has(p)) { const c = r.clone(); void caches.open(SPEICHER).then(async (s) => { const b = await c.arrayBuffer(), kopf = new Headers(c.headers); const h = await pruefsumme(b); const e = liste && liste.get(p); if (!e || h !== e[2]) return; /* nur die Fassung der Liste ablegen – Cloudflare (Web Analytics) fügt bei Seitenaufrufen ein Skript ein; sonst galt die Seite bei jedem Besuch als veraltet (App & Desktop 05.12.) */ kopf.set("x-rift-h", h); kopf.delete("content-encoding"); await indexDa(); await s.put(schluessel(p), new Response(b, { status: c.status, headers: kopf })); indexSetzen(p, h); }).catch(() => undefined); } return r; }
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
/** Inhaltsart nach der Endung (Dateien aus Paketen haben keine Kopfzeilen vom Server) */
const ART: Record<string, string> = { js: "text/javascript", mjs: "text/javascript", json: "application/json", html: "text/html", css: "text/css", webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  svg: "image/svg+xml", gif: "image/gif", glb: "model/gltf-binary", gltf: "model/gltf+json", bin: "application/octet-stream", mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", wasm: "application/wasm", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", txt: "text/plain" };
const artVon = (p: string): string => ART[(p.split(".").pop() || "").toLowerCase()] || "application/octet-stream";
/** ein Paket laden und die Dateien daraus einzeln speichern, die gebraucht werden (wollen: Pfad → Eintrag). Zurück: gespeicherte Einträge (der Rest wird einzeln nachgeholt) */
async function paketLaden(pk: Paket, wollen: Map<string, Eintrag>): Promise<Eintrag[]> {
  const r = paketBasis ? await fetch(paketBasis + pk[0], { cache: "no-cache", mode: "cors" }) : await seiteFetch(WURZEL + pk[0], { cache: "no-cache" }); /* Pakete können von einer anderen Quelle kommen (paketBasis) */ if (!r.ok) throw new Error(String(r.status)); const b = await r.arrayBuffer(), v = new DataView(b);
  if (b.byteLength < 8 || String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)) !== "RPK1") throw new Error("kein Paket");
  const kl = v.getUint32(4, true), kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, kl))) as [string, number, string][], name = pk[0].split("/").pop() || pk[0];
  await indexDa(); const ort = await paketOrtDa(), aus: Eintrag[] = [], treffer: [Eintrag, number, string][] = []; let o = 8 + kl;
  for (const [p, n] of kopf) { const e = wollen.get(p), von = o; o += n; if (!e || e[1] !== n) continue;
    const h = await pruefsumme(new Uint8Array(b, von, n)); if (h === e[2]) treffer.push([e, von, h]); } /* veraltet im Paket: einzeln nachholen */
  if (!treffer.length) return aus;
  await (await caches.open(PAKETSPEICHER)).put(paketSchluessel(name), new Response(b, { status: 200, headers: { "content-type": "application/octet-stream" } })); blobs.delete(name); /* das Paket ganz ablegen: ein Schreibvorgang statt Hunderter */
  for (const [e, von, h] of treffer) { ort.set(e[0], [name, von, e[1], h]); indexSetzen(e[0], h); aus.push(e); }
  return aus; }
/** Laden in Abschnitten (App & Desktop 02.12.: Chromium beendet ein einzelnes Ereignis nach 5 Minuten – Android-WebView brach genau bei 300 s ab):
 *  ein „laden“ arbeitet höchstens ABSCHNITT_MS, meldet dann weiter: true, und die Seite schickt das nächste „laden“ (jedes Ereignis hat wieder 5 Minuten).
 *  bisher: Stand des ganzen Downloads aus den Abschnitten davor (für einen durchgehenden Fortschritt).
 *  Pakete (Leitstelle 02.12., Tempo): fehlt von einem Paket mindestens ein Viertel (Erstbesuch, große Updates), kommt das ganze Paket; sonst die Dateien einzeln. */
const ABSCHNITT_MS = 90_000;
interface Bisher { gesamt: number; geladen: number; fertig: number; dateien: number }
async function laden(geraet: string, bisher: Bisher | null = null, abschnittMs = ABSCHNITT_MS): Promise<void> { if (laedt) return; laedt = true;
  try { const f0 = await fehlend(geraet), fehlt = f0.fehlt, n = fehlt.length, b0 = bisher || { gesamt: f0.gesamt, geladen: 0, fertig: 0, dateien: n };
    const gesamt = Math.max(b0.gesamt, b0.geladen + f0.gesamt), dateienGesamt = Math.max(b0.dateien, b0.fertig + n), bis = Date.now() + abschnittMs;
    let geladen = b0.geladen, fertig = b0.fertig, fehler = 0, zuletzt = 0, diesmal = 0;
    const melden = (ende = false) => { const j = Date.now(); if (!ende && j - zuletzt < 250) return; zuletzt = j; void anAlle({ t: "rift-download", gesamt, geladen, dateien: { fertig, gesamt: dateienGesamt }, fertig: ende, fehler: ende && fehler ? `${fehler} Dateien konnten nicht geladen werden.` : undefined }); };
    melden(true && n === 0);
    /* Aufträge: zuerst die Pakete, in denen mindestens ein Viertel fehlt, dann die übrigen Dateien einzeln */
    const jePaket = new Map<number, Map<string, Eintrag>>();
    for (const e of fehlt) if (e[4] !== undefined && pakete[e[4]]) { let m = jePaket.get(e[4]); if (!m) jePaket.set(e[4], (m = new Map())); m.set(e[0], e); }
    const paketAuftraege: [Paket, Map<string, Eintrag>][] = [], imPaket = new Set<string>();
    for (const [k, m] of jePaket) if (m.size >= Math.max(1, Math.ceil(pakete[k][3] / 4))) { /* ab einem Viertel des Pakets: das ganze Paket (05.12.: auch große Updates kommen gebündelt, Weltdaten-Update mit 6.700 Dateien) */ paketAuftraege.push([pakete[k], m]); for (const p of m.keys()) imPaket.add(p); }
    const einzeln: Eintrag[] = fehlt.filter((e) => !imPaket.has(e[0])).sort((a, b) => Number(vonDaten(b[0])) - Number(vonDaten(a[0]))); /* Hotfix 05.12.: erst R2 (32 zugleich), dann die Seite (6 zugleich) */
    let ip = 0, ie = 0; const zeitDa = () => diesmal === 0 || Date.now() < bis; /* nach ABSCHNITT_MS keinen neuen Auftrag mehr anfangen */
    const paketArbeiter = async () => { while (ip < paketAuftraege.length && zeitDa()) { const [pk, m] = paketAuftraege[ip++]; diesmal++; let da: Eintrag[] = [];
      for (let v = 0; v < 3; v++) { try { da = await paketLaden(pk, m); break; } catch { if (v < 2) await new Promise((ok) => setTimeout(ok, 800 * (v + 1))); } }
      const gesehen = new Set(da.map((e) => e[0])); for (const e of da) { geladen += e[1]; fertig++; } for (const e of m.values()) if (!gesehen.has(e[0])) einzeln.push(e); /* was fehlte: einzeln */ melden(); } };
    const arbeiter = async () => { for (;;) { if (ie >= einzeln.length) { if (ip >= paketAuftraege.length || !zeitDa()) return; await new Promise((ok) => setTimeout(ok, 50)); continue; } if (!zeitDa()) return;
      const e = einzeln[ie++]; diesmal++; for (let v = 0, rl = 0; v < 3; v++) { try { const r = await holen(e[0], e); if ((r.status === 429 || r.status === 503) && rl++ < 12) { v--; continue; } /* Rate-Limit: nach der Pause erneut, zählt nicht als Fehlversuch */ if (!r.ok && r.status !== 404) throw new Error(String(r.status)); break; } catch { if (v === 2) fehler++; else await new Promise((ok) => setTimeout(ok, 800 * (v + 1))); } }
      geladen += e[1]; fertig++; melden(); } };
    await Promise.all([...Array.from({ length: PAKETE_ZUGLEICH }, paketArbeiter), ...Array.from({ length: gleichzeitig() }, arbeiter)]);
    if ((ip < paketAuftraege.length || ie < einzeln.length) && diesmal > 0) { void anAlle({ t: "rift-download", gesamt, geladen, dateien: { fertig, gesamt: dateienGesamt }, fertig: false, weiter: true, bisher: { gesamt, geladen, fertig, dateien: dateienGesamt } }); return; } /* Abschnitt um: die Seite schickt das nächste „laden“ */
    if (!fehler) { await metaSchreiben("installiert", { stand, geraet, zeit: Date.now() }); await aufraeumen(); }
    melden(true); }
  finally { laedt = false; } }
/** Dateien, die nicht mehr in der Liste stehen, aus dem Speicher werfen */
async function aufraeumen(): Promise<void> { if (!liste) return; const s = await caches.open(SPEICHER), gilt = new Set([...liste.keys()].map(schluessel));
  for (const q of await s.keys()) if (!gilt.has(q.url)) { await s.delete(q); indexSetzen(pfadVon(q.url), null); }
  /* Pakete: Einträge, die nicht mehr gelten, weg; Pakete, auf die kein Eintrag mehr zeigt, weg */
  const ort = await paketOrtDa(), L = liste; for (const [p, o] of [...ort]) { const e = L.get(p); if (!e || e[2] !== o[3]) ort.delete(p); }
  const gebraucht = new Set([...ort.values()].map((o) => paketSchluessel(o[0]))), ps = await caches.open(PAKETSPEICHER);
  for (const q of await ps.keys()) if (!gebraucht.has(q.url)) { await ps.delete(q); blobs.delete(q.url.split("/").pop() || ""); }
  await metaSchreiben("paketort", Object.fromEntries(ort)); }
sw.addEventListener("message", (ev: any) => { const m = ev.data || {}, port = ev.ports && ev.ports[0];
  if (m.t === "stand") ev.waitUntil(fehlend(String(m.geraet)).then((f) => port && port.postMessage({ stand, gesamt: f.gesamt, dateien: f.fehlt.length, installiert: f.installiert })).catch(() => port && port.postMessage({ fehler: true })));
  else if (m.t === "laden") ev.waitUntil(laden(String(m.geraet), m.bisher && typeof m.bisher === "object" ? m.bisher as Bisher : null, Number(m.abschnittMs) >= 0 && m.abschnittMs !== undefined ? Number(m.abschnittMs) : ABSCHNITT_MS)); });
