/*
 * Riftmere – Ladezeit beim Einstieg messen (Auftrag Leitstelle 01.12.): echter Spielserver, nachgebildete Supabase (Held mit Konto),
 * die Seiten über einen echten HTTP-Dienst mit gedrosseltem Netz (Chrome DevTools: Laufzeit und Bandbreite), frischer Browser je Lauf (leerer Cache).
 * Gemessen ab dem Aufruf von index.html:
 *   ws      – die Weltverbindung wird geöffnet (new WebSocket)
 *   figur   – die eigene Figur steht samt Ausrüstung (EZW.welt3d.figur.vollstaendig)
 *   bereit  – der Startbildschirm geht weg (#ez-start hidden: „Welt bereit“)
 * und was bis „bereit“ geladen wurde: Anfragen, GLB-Modelle, Bytes, Kacheln, Musik.
 * Aufruf (nach node build.mjs): node test/ladezeit.mjs [Läufe=2] [desktop|handy]   Umgebung: MBIT=50 RTT=40
 */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium, devices } = require("playwright"), fs = require("fs"), path = require("path");
const LAEUFE = Number(process.argv[2]) || 2, ART = process.argv[3] || "desktop", MBIT = Number(process.env.MBIT) || 50, RTT = Number(process.env.RTT) || 40;
/* je Lauf ein eigenes Konto (ein Konto spielt nur auf einem Gerät – der Server hält den Sitz nach dem Schließen eine Weile) */
let lauf = 0; const TOKEN = () => "tok_anna" + lauf + "_" + "x".repeat(30), ID = (t) => "00000000-0000-0000-0000-0000000" + String(5000 + Number(/tok_anna(\d+)_/.exec(t)?.[1] || 0));
const HELD = { geschlecht: "mann", frisur: "undercut", bart: "ohne", haarfarbe: "schwarz", hautfarbe: "hell", waffe: "schwert", quests: {}, inventar: { angelegt: { waffe: "ritterschwert", brust: "lederpanzer" }, rucksack: [], v: 2 } };
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const t = (req.headers.authorization || "").replace("Bearer ", ""); return /^tok_anna\d+_x+$/.test(t) ? send(200, { id: ID(t), is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [HELD]);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8798);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8786", SUPABASE_URL: "http://localhost:8798", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8764", ANKERHOLM: "0" }, stdio: ["ignore", "pipe", "pipe"] });
await new Promise((r) => setTimeout(r, 1500));
const FAKE = () => `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: "${TOKEN()}", user: { is_anonymous: false } } } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
  async rpc(fn) { if (fn === "rpg_held_lesen") return { data: { aussehen: { g: "mann", frisur: "undercut", bart: "ohne", haar: "schwarz", haut: "hell" }, waffe: "schwert" }, error: null }; if (fn === "rpg_my_profile") return { data: { handle: "Anna", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [], an_mich: [], von_mir: [] }, error: null }; if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; return { data: null, error: null }; } }; } };`;
/* die Dateien über echtes HTTP (damit die Drosselung greift) */
const WURZEL = path.resolve(process.cwd(), ".."), TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
const web = createServer((req, res) => { let u = decodeURIComponent(new URL(req.url, "http://x").pathname); if (u.endsWith("/")) u += "index.html";
  if (/supabase-js-/.test(u)) { res.writeHead(200, { "content-type": "text/javascript" }); return res.end(FAKE()); }
  if (process.env.SPIEL_DIR && /^\/echtzeit\/(spiel\.js|index\.html)$/.test(u)) { res.writeHead(200, { "content-type": TYP[path.extname(u)], "cache-control": "no-cache" }); return fs.createReadStream(path.join(process.env.SPIEL_DIR, path.basename(u))).pipe(res); } /* Vergleich mit einem älteren Stand */
  const f = path.join(WURZEL, u); if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYP[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); fs.createReadStream(f).pipe(res); }).listen(8764);
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt", "--autoplay-policy=no-user-gesture-required"] });
const ergebnisse = [];
try {
  for (lauf = 0; lauf < LAEUFE; lauf++) {
    const ctx = await br.newContext(ART === "handy" ? { ...devices["Pixel 7"], viewport: { width: 915, height: 412 } } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(), fehler = [];
    p.on("pageerror", (e) => fehler.push(String(e)));
    const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: RTT, downloadThroughput: MBIT * 125000, uploadThroughput: 10 * 125000 });
    const anfragen = new Map(); cdp.on("Network.requestWillBeSent", (e) => anfragen.set(e.requestId, { url: e.request.url, t0: e.timestamp, bytes: 0, ende: 0 }));
    cdp.on("Network.loadingFinished", (e) => { const a = anfragen.get(e.requestId); if (a) { a.bytes = e.encodedDataLength; a.ende = e.timestamp; } });
    if (process.env.OHNE_MUSIK) await ctx.addInitScript(() => localStorage.setItem("ez_musik_aus", "1"));
    await ctx.addInitScript(() => { sessionStorage.setItem("ez__gefragt", "1"); sessionStorage.setItem("ez__hilfe", "1"); sessionStorage.setItem("ez__lager", "1"); localStorage.setItem("ez_welt3d", "1");
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) (window.__loaf ||= []).push({ t: Math.round(e.startTime - (performance.getEntriesByName("ez:bereit")[0]?.startTime || 0)), d: Math.round(e.duration), render: Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), s: (e.scripts || []).map((x) => [x.invoker, x.sourceURL.split("/").pop(), x.sourceCharPosition, Math.round(x.duration)]) }); }).observe({ type: "long-animation-frame", buffered: true }); } catch {}
      const M = (window.__mess = { ws: 0, figur: 0, bereit: 0, bilder: 0 }), W = window.WebSocket; const zaehle = () => { if (!M.bereit) { M.bilder++; requestAnimationFrame(zaehle); } }; requestAnimationFrame(zaehle);
      window.WebSocket = class extends W { constructor(...a) { super(...a); if (!M.ws) M.ws = performance.now(); } };
      const t = setInterval(() => { const w = window.EZW && window.EZW.welt3d; if (!M.figur && w && w.figur && w.figur.vollstaendig) M.figur = performance.now();
        const s = document.getElementById("ez-start"); if (!M.bereit && s && (s.hidden || s.classList.contains("weg"))) M.bereit = performance.now(); if (M.figur && M.bereit) clearInterval(t);
        if (window.EZ_UNTAETIG) window.EZ_UNTAETIG(-864e5); }, 20); });
    const start = Date.now(); let t0 = 0; cdp.once("Network.requestWillBeSent", (e) => { t0 = e.timestamp; });
    await p.goto("http://localhost:8764/echtzeit/?welt3d=1&schatten=0&aufloesung=0.5&server=ws://localhost:8786");
    if (process.env.PROFIL) { await p.waitForFunction(() => performance.getEntriesByName("ez:leute").length > 0, null, { timeout: 90000 }).catch(() => {}); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 }); await cdp.send("Profiler.start");
      await p.waitForTimeout(4000); const { profile } = await cdp.send("Profiler.stop"); const selbst = new Map(), dt = profile.timeDeltas, idx = new Map(profile.nodes.map((n) => [n.id, n]));
      profile.samples.forEach((id, i) => { const n = idx.get(id), k = n.callFrame.functionName + " " + (n.callFrame.url.split("/").pop() || "") + ":" + n.callFrame.lineNumber; selbst.set(k, (selbst.get(k) || 0) + (dt[i] || 0)); });
      console.log("PROFIL", [...selbst].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => Math.round(v / 1000) + "ms " + k).join("\n")); }
    await p.waitForFunction(() => window.__mess.bereit && window.__mess.figur, null, { timeout: 90000 }).catch(() => {});
    /* Bildrate: 60 s nach „Welt bereit“ stehen, dann 30 s in einen neuen Bereich laufen – Zeiten zwischen zwei Bildern (ms) */
    let bilder = null;
    if (process.env.FPS) { const messen = (ms) => p.evaluate((ms) => new Promise((ok) => { const d = []; let t = performance.now(); const ende = t + ms; const f = (j) => { d.push(j - t); if (j - t > 400) (window.__lang ||= []).push([Math.round(t - (performance.getEntriesByName("ez:bereit")[0]?.startTime || 0)), Math.round(j - t)]); t = j; if (j < ende) requestAnimationFrame(f); else ok(d); }; requestAnimationFrame(f); }), ms);
      const kenn = (d) => { const s = [...d].sort((a, b) => a - b), q = (x) => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * x))]); return { bilder: d.length, fps: Math.round(d.length / (d.reduce((a, b) => a + b, 0) / 1000) * 10) / 10, p50: q(0.5), p95: q(0.95), max: Math.round(s[s.length - 1]), ueber100: d.filter((x) => x > 100).length, ueber250: d.filter((x) => x > 250).length }; };
      const stehen = kenn(await messen(Number(process.env.FPS_MS) || 60000)); if (process.env.FPS_MS) { bilder = { stehen }; } else {
      await p.evaluate(() => { const o = window.EZW.ort(); window.EZW.gehe(o.x + 70, o.y + 10); });
      const laufen = kenn(await messen(30000)); const weg = await p.evaluate(() => window.EZW.ort());
      if (process.env.LANG_BILD) console.log("   LoAF:", JSON.stringify(await p.evaluate(() => (window.__loaf || []).filter((e) => e.d > 400))));
      if (process.env.LANG_BILD) console.log("   lange Bilder (ms nach bereit, Dauer):", JSON.stringify(await p.evaluate(() => window.__lang || [])));
      bilder = { stehen, laufen, ziel: { x: Math.round(weg.x), y: Math.round(weg.y) } }; } }
    if (process.env.PROGRAMME) { const progs = () => p.evaluate(() => (window.EZW.welt3d.motor.r.info.programs || []).map((x) => x.name + "|" + String(x.cacheKey).slice(0, 160)));
      const a = await progs(); await p.waitForTimeout(5000); const b = await progs(); console.log("NEUE PROGRAMME", JSON.stringify(b.filter((x) => !a.includes(x)), null, 1)); 
      console.log("WER", JSON.stringify(await p.evaluate(() => { const w = window.EZW.welt3d, aus = {}; w.motor.szene.traverse((o) => { const m = o.material; if (!m || !["schild", "bart.001", "dunkelholz", "M_Weapon_Sword_Basis.004"].includes(m.name)) return; let t = o; while (t.parent && t.parent !== w.motor.szene) t = t.parent; const k = (t.name || t.type) + " " + Object.keys(t.userData).join(",") + " @" + Math.round(t.position.x - w.ort.x) + "," + Math.round(t.position.z - w.ort.y); aus[k] = (aus[k] || 0) + 1; }); return aus; }))); }
    const m = await p.evaluate(() => ({ ...window.__mess, marken: Object.fromEntries(performance.getEntriesByType("mark").filter((x) => x.name.startsWith("ez:")).map((x) => [x.name.slice(3), Math.round(x.startTime)])) })); await p.waitForTimeout(300);
    const bisBereit = [...anfragen.values()].filter((a) => a.ende && (a.ende - t0) * 1000 <= m.bereit), kb = (l) => Math.round(l.reduce((s, a) => s + a.bytes, 0) / 1024);
    const glb = bisBereit.filter((a) => /\.glb(\?|$)/.test(a.url)), kacheln = bisBereit.filter((a) => /welt3d\/.*\.(json|webp|bin)(\?|$)|\/welt\/c_/.test(a.url)), musik = bisBereit.filter((a) => /\.(mp3|ogg)(\?|$)/.test(a.url));
    const e = { ws: Math.round(m.ws), figur: Math.round(m.figur), bereit: Math.round(m.bereit), anfragen: bisBereit.length, kb: kb(bisBereit), glb: glb.length, glbKb: kb(glb), kacheln: kacheln.length, musikKb: kb(musik), fehler: fehler.length, bilder: m.bilder, marken: m.marken, ...(bilder ? { bildrate: bilder } : {}), gesamtS: Math.round((Date.now() - start) / 100) / 10 };
    ergebnisse.push(e); console.log(`Lauf ${lauf + 1} (${ART}, ${MBIT} Mbit/s, ${RTT} ms):`, JSON.stringify(e));
    if (process.env.LISTE) for (const a of glb.sort((x, y) => x.t0 - y.t0)) console.log("   ", Math.round((a.t0 - t0) * 1000), Math.round(a.bytes / 1024) + " KB", a.url.replace(/^.*\/img\//, ""));
    if (process.env.GROSS) { const art = new Map(); for (const a of bisBereit) { const k = (/\.(\w+)(\?|$)/.exec(new URL(a.url).pathname) || [, "?"])[1] + " " + (new URL(a.url).pathname.split("/").slice(-2, -1)[0] || ""); const v = art.get(k) || [0, 0]; v[0]++; v[1] += a.bytes; art.set(k, v); }
      if (process.env.GROSS === "2") for (const a of bisBereit.filter((a) => /welt\/.*webp/.test(a.url)).slice(0, 80)) console.log("     ", Math.round((a.t0 - t0) * 1000), Math.round(a.bytes / 1024), a.url.replace(/^.*?echtzeit\//, ""));
      for (const [k, v] of [...art].sort((x, y) => y[1][1] - x[1][1]).slice(0, 15)) console.log("   ", k.padEnd(30), v[0], Math.round(v[1] / 1024) + " KB"); }
    if (process.env.ALLE_LISTE) require("fs").writeFileSync(process.env.ALLE_LISTE, JSON.stringify([...anfragen.values()].filter((a) => a.ende).map((a) => [a.url.replace(/^http:\/\/localhost:8764\//, "").replace(/\?.*$/, ""), a.bytes, Math.round((a.t0 - t0) * 1000), (a.ende - t0) * 1000 <= m.bereit]))); /* #215: alle Anfragen */
    if (fehler.length) console.log("   Fehler:", fehler.slice(0, 3).join(" | "));
    await ctx.close(); }
} finally { await br.close(); srv.kill(); sb.close(); web.close(); }
const mitte = (k) => { const l = ergebnisse.map((e) => e[k]).sort((a, b) => a - b); return l[Math.floor(l.length / 2)]; };
console.log(`\nMittel (Median) ${ART}: ws ${mitte("ws")} ms · Figur ${mitte("figur")} ms · Welt bereit ${mitte("bereit")} ms · bis dahin ${mitte("anfragen")} Anfragen, ${mitte("kb")} KB, davon ${mitte("glb")} GLB (${mitte("glbKb")} KB), Musik ${mitte("musikKb")} KB`);
