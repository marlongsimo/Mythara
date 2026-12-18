/*
 * Riftmere – Ladezeit beim Einstieg (Auftrag 01.12.): prüft die Reihenfolge im Browser mit echtem Spielserver und nachgebildeter Supabase.
 *  – Die Weltverbindung geht auf, bevor die Welt gebaut ist (nicht erst nach allen Kacheln).
 *  – Vor „Welt bereit“ werden nur Figurenmodelle in der Nähe geladen: keine fernen Bewohner (Hafen, Süden, Hochlande), nicht die festen Gegner (Waldgolem, Banditenboss).
 *  – Die Musik lädt nicht vor „Figur geladen“; die Karten ferner Regionen (Minikarte) nicht vor „Welt bereit“.
 *  – Nach „Welt bereit“ kommen die übrigen Figuren im Hintergrund nach (npcOffen → 0), die eigene Figur steht samt Ausrüstung.
 *  – index.html ohne „Ins Spiel“ in diesem Tab: gleich zur Willkommensseite, ohne spiel.js zu laden.
 * Aufruf: node test/ladezeit.test.mjs   (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), fs = require("fs"), path = require("path");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const A = "00000000-0000-0000-0000-00000000e011", TOKEN = "tok_lade_" + "x".repeat(30);
const HELD = { geschlecht: "frau", frisur: "pferdeschwanz", bart: "ohne", haarfarbe: "braun", hautfarbe: "hell", waffe: "schwert", quests: {}, inventar: { angelegt: { waffe: "ritterschwert", brust: "lederpanzer" }, rucksack: [], v: 2 } };
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "") === "Bearer " + TOKEN ? send(200, { id: A, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Lena" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege") || req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [HELD]);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8797);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8785", SUPABASE_URL: "http://localhost:8797", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8763", ANKERHOLM: "0" }, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await new Promise((r) => setTimeout(r, 1200));
const FAKE = `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: "${TOKEN}", user: { is_anonymous: false } } } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
  async rpc(fn) { if (fn === "rpg_held_lesen") return { data: { aussehen: { g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "braun", haut: "hell" }, waffe: "schwert" }, error: null }; if (fn === "rpg_my_profile") return { data: { handle: "Lena", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [], an_mich: [], von_mir: [] }, error: null }; if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; return { data: null, error: null }; } }; } };`;
const WURZEL = path.resolve(process.cwd(), ".."), TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".css": "text/css", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".svg": "image/svg+xml" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WURZEL, decodeURIComponent(u)); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] }), fehlerSeite = [];
try {
  /* 1. ohne „Ins Spiel“: gleich zur Willkommensseite, spiel.js wird nicht geholt */
  { const ctx = await br.newContext(), p = await ctx.newPage(), geholt = []; await ctx.route("http://localhost:8763/**", (r) => { geholt.push(new URL(r.request().url()).pathname); return dateien(r); }); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE }));
    await p.goto("http://localhost:8763/echtzeit/?app=desktop"); await p.waitForURL(/willkommen\.html/, { timeout: 15000 }).catch(() => {});
    check(/willkommen\.html\?weiter=%3Fapp%3Ddesktop/.test(p.url()), "index.html ohne „Ins Spiel“ → Willkommensseite (Adresse bleibt als weiter)");
    check(!geholt.some((u) => /spiel\.js$/.test(u)), "dabei wird spiel.js nicht geladen"); await ctx.close(); }
  /* 2. Einstieg mit Konto */
  const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), anfragen = []; p.on("pageerror", (e) => fehlerSeite.push(String(e)));
  await ctx.route("http://localhost:8763/**", (r) => { anfragen.push({ u: new URL(r.request().url()).pathname, t: Date.now() }); return dateien(r); }); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  await ctx.addInitScript(() => { sessionStorage.setItem("ez__gefragt", "1"); sessionStorage.setItem("ez__hilfe", "1"); sessionStorage.setItem("ez__lager", "1"); localStorage.setItem("ez_welt3d", "1");
    const W = window.WebSocket; window.__ws = 0; window.WebSocket = class extends W { constructor(...a) { super(...a); if (!window.__ws) window.__ws = performance.now(); } };
    const t = setInterval(() => { if (window.EZ_UNTAETIG) { window.EZ_UNTAETIG(-864e5); clearInterval(t); } }, 200); });
  const T0 = Date.now(); await p.goto("http://localhost:8763/echtzeit/?welt3d=1&schatten=0&aufloesung=0.5&server=ws://localhost:8785");
  await p.waitForFunction(() => performance.getEntriesByName("ez:bereit").length > 0, null, { timeout: 120000 });
  const m = await p.evaluate(() => ({ ws: window.__ws, ...Object.fromEntries(performance.getEntriesByType("mark").filter((x) => x.name.startsWith("ez:")).map((x) => [x.name.slice(3), x.startTime])), t0: performance.timeOrigin }));
  const bis = (marke) => anfragen.filter((a) => a.t - m.t0 <= m[marke]).map((a) => a.u);
  check(m.ws > 0 && m.ws < m.motor, `Weltverbindung geht vor dem Bau der Welt auf (${Math.round(m.ws)} ms, Welt gebaut ${Math.round(m.motor)} ms)`);
  const vorBereit = bis("bereit"), glb = vorBereit.filter((u) => /\.glb$/.test(u));
  const fern = ["npc.hafen_frau", "npc.kapitaen", "npc.glutbrunn_mann", "npc.bergmann", "npc.sennerin", "npc.karawane", "waldgolem3d", "banditenboss3d"];
  check(!glb.some((u) => fern.some((f) => u.endsWith("/" + f + ".glb"))), `vor „Welt bereit“ keine fernen Figuren und keine festen Gegner (${glb.length} Modelle, ${glb.filter((u) => fern.some((f) => u.endsWith("/" + f + ".glb"))).join(", ") || "keins fern"})`);
  check(glb.some((u) => /held4(frau|mann)\.glb$/.test(u)) && glb.some((u) => /npc\.(marktfrau|nia)\.glb$/.test(u)), "die eigene Figur und die Leute am Marktplatz sind vor „Welt bereit“ geladen");
  check(!bis("figur").some((u) => /\.mp3$/.test(u)), "die Musik lädt nicht vor „Figur geladen“");
  check(!vorBereit.some((u) => /karte-(ankerholm|hochlande_bergwerk|ockerhoehle)\.webp$/.test(u)), "Karten ferner Regionen (Minikarte) erst nach „Welt bereit“");
  check(await p.evaluate(() => { const f = window.EZW.welt3d.figur; return Boolean(f.vollstaendig && f.V && /^held4/.test(f.V.figur)); }), "die eigene Figur steht samt Ausrüstung");
  if (process.env.DEBUG) console.log(glb.join("\n"), await p.evaluate(() => { const f = window.EZW.welt3d.figur; return JSON.stringify({ v: f.vollstaendig, g: f.geladen, V: f.V && f.V.figur, h: f.held && f.held.aussehen }); }));
  /* im Testbrowser (Software-Grafik, wenige Bilder je Sekunde) dauert das Vorladen aller Dateien Minuten – geprüft wird, dass es vorankommt */
  const n0 = anfragen.length; await p.waitForFunction(() => window.EZW.npcOffen() > 0, null, { timeout: 90000, polling: 250 }).catch(() => {}); /* unter Last (CI) sind die übrigen Figuren nach „Welt bereit“ erst später angemeldet: erst dann messen */ const offen0 = await p.evaluate(() => window.EZW.npcOffen()); await p.waitForTimeout(30000); const offen1 = await p.evaluate(() => window.EZW.npcOffen());
  const fernGeholt = anfragen.slice(n0).filter((a) => /figuren-echt3d\/(npc\.[a-z_0-9]+|npc(mann|frau)3d)\.glb$/.test(a.u)).length;
  check(offen0 > 0 && offen1 < offen0 && fernGeholt >= 3, `nach „Welt bereit“ kommen die Modelle der übrigen Figuren im Hintergrund nach (offen ${offen0} → ${offen1}, ${fernGeholt} Dateien in 30 s)`);
  await p.waitForTimeout(1500); check(anfragen.some((a) => /\/(waldgolem3d|banditenboss3d)\.glb$/.test(a.u)) && anfragen.some((a) => /karte-ankerholm\.webp$/.test(a.u)), "danach auch die festen Gegner und die fernen Karten");
  console.log(`   (Zeiten: Verbindung ${Math.round(m.ws)} ms · Welt ${Math.round(m.motor)} ms · Figur ${Math.round(m.figur)} ms · bereit ${Math.round(m.bereit)} ms · ${glb.length} Modelle vorher, gesamt ${Math.round((Date.now() - T0) / 1000)} s)`);
} catch (e) { console.error(e); fehler++; }
finally { await br.close(); srv.kill(); sb.close(); }
check(!fehlerSeite.length, "Keine Fehler im Browser " + fehlerSeite.slice(0, 3).join(" | "));
if (fehler && log) console.log(log.slice(-1500));
console.log(fehler ? `\nLadezeit beim Einstieg: ${fehler} FEHLER` : "\nLadezeit beim Einstieg: alles in Ordnung"); process.exit(fehler ? 1 : 0);
