// Aufnahme echter Spielszenen: lokaler Spielserver (Stand feature/realtime-engine = live) mit verlangsamter Uhr,
// Browser mit schrittweiser Uhr (zeit.js), Bild für Bild synchron. Szenen in szenen.mjs.
// Aufruf: node rec.mjs <szene> [sek]   Ausgabe: roh/<szene>/f00000.jpg ...
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire("/home/user/Mythara/realtime/package.json"), { chromium } = require("playwright");
const HIER = path.dirname(new URL(import.meta.url).pathname), WT = path.resolve(HIER, "../../live-wt"), RT = WT + "/realtime";
const W = +(process.env.BW || 1920), H = +(process.env.BH || 1920), AUF = process.env.AUF || "0.75", FPS = 30, K = +(process.env.K || 0.06);
const PORT_SB = 8898, PORT_SRV = 8886;
const A = "00000000-0000-0000-0000-00000000a001";
export const BOTS = ["00000000-0000-0000-0000-00000000b002", "00000000-0000-0000-0000-00000000c003", "00000000-0000-0000-0000-00000000d004"];
const NAMEN = { [A]: "Arven", [BOTS[0]]: "Lysa", [BOTS[1]]: "Doran", [BOTS[2]]: "Mira" };
const TOK = (id) => "tok_" + id.slice(-4) + "_" + "x".repeat(30); const NUTZER = Object.fromEntries(Object.keys(NAMEN).map((id) => [TOK(id), id]));
const SK = 37224; // Level 40
const held = (angelegt, rucksack, aussehen) => ({ ...aussehen, waffe: "schwert", skill_geschick: SK, skill_staerke: SK, skill_fernkampf: 0, skill_magie: 0, inventar: { angelegt, rucksack, v: 2 }, quests: { die_gesperrte_strasse: { s: "fertig" } } });
const RUESTUNG = { waffe: "eidschwert", nebenhand: "glutsteinschild", brust: "eisenwacht", beine: "eisenbeinschienen" };
export const HELD = {
  [A]: held(RUESTUNG, [{ g: "holzbeil_training", n: 1 }, { g: "spitzhacke_training", n: 1 }, "angelrute", { g: "wurm", n: 40 }], { geschlecht: "mann", frisur: "scheitel", bart: "vollbart", haarfarbe: "dunkelbraun", hautfarbe: "mittel" }),
  [BOTS[0]]: held({ waffe: "mondlangbogen", kopf: "fellhaube" }, [], { geschlecht: "frau", frisur: "zopf", bart: "ohne", haarfarbe: "blond", hautfarbe: "hell" }),
  [BOTS[1]]: held({ waffe: "eidzweihaender", brust: "eisenwacht", beine: "eisenbeinschienen" }, [], { geschlecht: "mann", frisur: "kurz", bart: "kinnbart", haarfarbe: "schwarz", hautfarbe: "dunkel" }),
  [BOTS[2]]: held({ waffe: "hirtenstab", nebenhand: "rabenfokus" }, [], { geschlecht: "frau", frisur: "offen", bart: "ohne", haarfarbe: "rot", hautfarbe: "mittel" }),
};
const STELLE = {}; const WERTE = {};
const wer = (u) => (u.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  const u = req.url;
  if (u === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (u.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: (WERTE[wer(u)] || {}) }]);
  if (u.startsWith("/rest/v1/rpg_echtzeit_siege")) return send(200, []);
  if (u.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, STELLE[wer(u)] ? [STELLE[wer(u)]] : []);
  if (u === "/rest/v1/rpc/rpg_echtzeit_position_setzen") { const a = JSON.parse(b); STELLE[a.p_user] = { region: a.p_region, x: a.p_x, y: a.p_y }; return send(200, { ok: true }); }
  if (u.startsWith("/rest/v1/rpg_profiles")) return send(200, NAMEN[wer(u)] ? [{ handle: NAMEN[wer(u)] }] : []);
  if (u.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, []);
  if (u.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(u)] ? [HELD[wer(u)]] : []);
  if (u === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); if (HELD[a.p_user]) HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (u === "/rest/v1/rpc/rpg_held_skill_gutschrift") { const a = JSON.parse(b); const Hh = HELD[a.p_user]; if (!Hh) return send(200, null); for (const k of ["geschick", "staerke", "fernkampf", "magie"]) Hh["skill_" + k] += a["p_" + k] || 0; return send(200, { geschick: Hh.skill_geschick, staerke: Hh.skill_staerke, fernkampf: Hh.skill_fernkampf, magie: Hh.skill_magie }); }
  if (u.startsWith("/rest/v1/rpc/")) return send(200, { ok: true });
  if (u.startsWith("/rest/v1/")) return send(200, []);
  send(404, {}); }); });
export const R0 = Date.now();
export const V = () => R0 + (Date.now() - R0) * K; // virtuelle Server-Zeit
let srv, slog = "";
export async function starten(env = {}) {
  await new Promise((r) => sb.listen(PORT_SB, r));
  srv = spawn(process.execPath, ["--require", HIER + "/zeitdehnung.cjs", "server/dist/server.js"], { cwd: RT, env: { ...process.env, ZEIT_K: String(K), ZEIT_R0: String(R0), PORT: String(PORT_SRV), SUPABASE_URL: "http://localhost:" + PORT_SB, SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", BUCHUNG_RUHE_MS: "800", BUCHUNG_SPAETESTENS_MS: "3000", ...env }, stdio: ["ignore", "pipe", "pipe"] });
  srv.stdout.on("data", (d) => (slog += d)); srv.stderr.on("data", (d) => (slog += d));
  await new Promise((r) => setTimeout(r, 2500));
}
export const serverLog = () => slog;
const FAKE = (name) => `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: sessionStorage.getItem("fake_token") || "", user: { is_anonymous: false } } } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
  async rpc(fn, a) { if (fn === "rpg_held_lesen") return { data: JSON.parse(localStorage.getItem("ez_mein_held") || "null"), error: null }; if (fn === "rpg_my_profile") return { data: { handle: "${name}", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [], an_mich: [], von_mir: [] }, error: null }; if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; if (fn === "rpg_echtzeit_speichern") return { data: { ok: true, version: 1 }, error: null }; return { data: null, error: null }; } }; } };`;
const TYP = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WT, decodeURIComponent(u)); if (!f.startsWith(WT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
let br;
export async function oeffnen(stelle, extra = "") {
  br = br || await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--autoplay-policy=no-user-gesture-required", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] });
  STELLE[A] = { region: stelle[2], x: stelle[0], y: stelle[1] };
  const ctx = await br.newContext({ viewport: { width: W, height: H } }), p = await ctx.newPage(); p.fehler = [];
  p.on("pageerror", (e) => p.fehler.push(String(e))); p.on("response", (r) => { if (r.status() >= 400) console.error("  404", r.url().slice(0, 150)); }); p.on("console", (m) => { if (m.type() === "error") p.fehler.push("c:" + m.text().slice(0, 200)); });
  await ctx.route("http://localhost:8765/**", dateien); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE(NAMEN[A]) }));
  await ctx.addInitScript({ path: HIER + "/zeit.js" });
  await ctx.addInitScript(([t, st, b]) => { window.__basis(b); sessionStorage.setItem("fake_token", t); sessionStorage.setItem("ez__gefragt", "1"); sessionStorage.setItem("ez__hilfe", "1"); localStorage.setItem("ez_mein_held", JSON.stringify({ aussehen: { g: "mann", frisur: "scheitel", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, waffe: "schwert" })); localStorage.setItem("ez_welt_pos", JSON.stringify(st)); localStorage.setItem("ez_grafik", "scharf"); }, [TOK(A), stelle, R0]);
  await p.goto(`http://localhost:8765/echtzeit/?welt3d=1&grafik=scharf&aufloesung=${AUF}&vorwaermen=0&server=ws://localhost:${PORT_SRV}${extra}`);
  const t0 = Date.now();
  const geladen = () => p.evaluate(() => { const W = window.EZW && window.EZW.welt3d; return !!(W && W.figur && W.figur.geladen && W.motor && W.motor.ladeschirm === false); }).catch(() => false);
  while (!(await geladen())) { await p.evaluate(() => window.__step(100)).catch(() => {}); await p.waitForTimeout(40); if (Date.now() - t0 > +(process.env.LADE || 600) * 1000) { await p.screenshot({ path: HIER + "/roh/lade.png" }); throw new Error("Ladezeit"); }
    if ((Date.now() - t0) % 30000 < 60) console.error("  lade", ((Date.now() - t0) / 1000).toFixed(0), await p.evaluate(() => { const W = window.EZW && window.EZW.welt3d; return JSON.stringify({ ezw: !!window.EZW, w3: !!W, fig: !!(W && W.figur && W.figur.geladen), lade: W && W.motor && W.motor.ladeschirm, start: (document.getElementById("ez-start") || {}).hidden, txt: (document.body.innerText || "").slice(0, 120) }); }).catch((e) => String(e)), p.fehler.slice(-2)); }
  console.error("geladen nach", ((Date.now() - t0) / 1000).toFixed(0), "s");
  // noch etwas Zeit zum Nachladen (Bäume, Gegner, Texturen): 6 s Spielzeit synchron
  await p.evaluate((b) => window.__basis(b), V());
  p.cdp = await ctx.newCDPSession(p);
  return p;
}
// Spielzeit synchron vorlaufen lassen; cb(t) vor jedem Bild; aus=Ordner -> speichern
export async function laufe(p, sek, { aus = null, cb = null, ab = 0 } = {}) {
  const N = Math.round(sek * FPS); let v0 = V(); await p.evaluate((b) => window.__basis(b), v0);
  if (aus) fs.mkdirSync(aus, { recursive: true });
  const t1 = Date.now();
  for (let n = 0; n < N; n++) {
    const ziel = v0 + (n + 1) * 1000 / FPS; while (V() < ziel) await new Promise((r) => setTimeout(r, 2));
    if (cb) await cb(n / FPS, n);
    await p.evaluate((d) => window.__step(d), 1000 / FPS);
    if (aus) { const r = await p.cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93, optimizeForSpeed: true }); fs.writeFileSync(`${aus}/f${String(ab + n).padStart(5, "0")}.jpg`, Buffer.from(r.data, "base64")); }
    if (n % 30 === 29) { const v = V(); if (v - (v0 + (n + 1) * 1000 / FPS) > 400) console.error("  hinterher um", (v - (v0 + (n + 1) * 1000 / FPS)).toFixed(0), "ms (K zu groß?)"); }
  }
  const te = (Date.now() - t1) / 1000; console.error(`  ${N} Bilder in ${te.toFixed(0)} s (${(te / N).toFixed(2)} s/Bild)`);
}
export async function ende() { try { await br.close(); } catch {} srv && srv.kill(); sb.close(); }
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { try { srv && srv.kill(); } catch {} process.exit(1); });
process.on("exit", () => { try { srv && srv.kill(); } catch {} });
export const HUD_WEG = `#ez-dorf-hilfe,#ez-kartenrahmen,#ez-chat,#ez-leiste-r,#ez-leiste{display:none!important}`;
export const setzeStelle = (i, x, y, reg) => { STELLE[BOTS[i]] = { region: reg, x, y }; };
HELD[A].inventar.rucksack.push("wegstein"); HELD[A].inventar.ladungen = { wegstein: 5 }; HELD[A].quests.weidenhain_der_wegstein = { s: "fertig" };
if (process.env.OUTFIT) HELD[A].inventar.angelegt = JSON.parse(process.env.OUTFIT);
