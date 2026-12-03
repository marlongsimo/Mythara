/* Riftmere – Handy-Grafik (Leitstelle 02.12., Wunsch des Nutzers): mitwachsende Auflösung, Schattenflecken statt Schatten, kürzere Sichtweite mit weichem Nebel.
   Im Spiel (Browser, echter Spielserver, nachgebildete Supabase; Gerüst aus quest03-ui.test.mjs): Anna einmal als Handy (Touch), einmal am Rechner.
   Handy: Renderskala sinkt bei 30 Bildern/s in Schritten von 0,1 bis 0,8 (höchstens alle 2,5 s), steigt bei 60 Bildern/s nach je 6 s wieder bis 1;
   keine echten Schatten, aber ein Fleck unter dem Helden; Nebel endet spätestens bei 36 + 1,1 × Kameraabstand. Rechner: Skala bleibt 1, Schatten an, kein Fleck.
   Aufruf: node test/handy-grafik-ui.test.mjs (BILD=pfad/ für Fotos) */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; };
const NUTZER = { ["tok_anna_" + "x".repeat(30)]: "00000000-0000-0000-0000-00000000a001", ["tok_ben__" + "x".repeat(30)]: "00000000-0000-0000-0000-00000000b002" };
const WERTE = { "00000000-0000-0000-0000-00000000a001": { ep: { schildwaechter: 300 }, seelen: 0 }, "00000000-0000-0000-0000-00000000b002": { ep: { kopfgeldjaeger: 120 }, seelen: 0 } }, SIEGE = [], buchungen = [];
const EINL = []; const PROFIL = { "00000000-0000-0000-0000-00000000a001": "Anna", "00000000-0000-0000-0000-00000000b002": "Ben" }, AKTIV = { "00000000-0000-0000-0000-00000000b002": "kopfgeldjaeger" }, HELDSETZEN = [];
const STELLE = {}; const HELD = { "00000000-0000-0000-0000-00000000a001": { geschlecht: "mann", frisur: "scheitel", bart: "vollbart", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", skill_geschick: 0, skill_staerke: 0, skill_fernkampf: 0, skill_magie: 0, inventar: { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: [{ g: "holzbeil_training", n: 1 }], v: 2 }, quests: { die_gesperrte_strasse: { s: "fertig" } } } } /* Quest 1 erledigt: Jori läuft nicht herbei */, XPBUCH = []; const wer = (url) => (url.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url.startsWith("/fake/")) { res.setHeader("access-control-allow-origin", "*"); if (req.url === "/fake/einladen") { const a = JSON.parse(b || "{}"); EINL.push({ id: "e" + EINL.length, von: a.von, an: a.an, code: a.code }); return send(200, { ok: true }); }
    if (req.url.startsWith("/fake/einladungen")) return send(200, EINL.filter((e) => e.an === new URL(req.url, "http://x").searchParams.get("an")));
    if (req.url.startsWith("/fake/weg")) { const id = new URL(req.url, "http://x").searchParams.get("id"); const i = EINL.findIndex((e) => e.id === id); if (i >= 0) EINL.splice(i, 1); return send(200, { ok: true }); } }
  if (req.headers.apikey !== "sb_secret_test" || (req.url !== "/auth/v1/user" && req.headers.authorization !== "Bearer sb_secret_test")) return send(401, { message: "anon" });
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: (WERTE[wer(req.url)] || { ep: {} }).ep }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_siege")) return send(200, SIEGE.filter((s) => s.user === wer(req.url)));
  if (req.url === "/rest/v1/rpc/rpg_echtzeit_sieg") { const a = JSON.parse(b); SIEGE.push({ user: a.p_user, ort: a.p_ort, kampf: a.p_kampf }); return send(200, { ok: true }); }
  if (req.url === "/rest/v1/rpc/rpg_echtzeit_gutschrift") { const a = JSON.parse(b); buchungen.push(a); const W = WERTE[a.p_user]; for (const [h, n] of Object.entries(a.p_ep)) W.ep[h] = (W.ep[h] || 0) + n; W.seelen += a.p_seelen; return send(200, { ep: W.ep, seelen: W.seelen }); }
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, STELLE[wer(req.url)] ? [STELLE[wer(req.url)]] : []); /* gemerkte Stelle (Migration 039) */
  if (req.url === "/rest/v1/rpc/rpg_echtzeit_position_setzen") { const a = JSON.parse(b); STELLE[a.p_user] = { region: a.p_region, x: a.p_x, y: a.p_y }; return send(200, { ok: true }); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, PROFIL[wer(req.url)] ? [{ handle: PROFIL[wer(req.url)] }] : []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, AKTIV[wer(req.url)] ? [{ held: AKTIV[wer(req.url)] }] : []);
  if (req.url === "/rest/v1/rpc/rpg_echtzeit_held_setzen") { const a = JSON.parse(b); AKTIV[a.p_user] = a.p_held; HELDSETZEN.push(a); return send(200, { ok: true, held: a.p_held }); }
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); if (HELD[a.p_user]) HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url === "/rest/v1/rpc/rpg_held_skill_gutschrift") { const a = JSON.parse(b); XPBUCH.push(a); const H = HELD[a.p_user]; if (!H) return send(200, null); for (const k of ["geschick", "staerke", "fernkampf", "magie"]) H["skill_" + k] += a["p_" + k]; return send(200, { geschick: H.skill_geschick, staerke: H.skill_staerke, fernkampf: H.skill_fernkampf, magie: H.skill_magie }); }
  send(404, {}); }); }).listen(8898);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8897", SUPABASE_URL: "http://localhost:8898", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", BUCHUNG_RUHE_MS: "800", BUCHUNG_SPAETESTENS_MS: "3000", HOLZ_FALL: "0", HOLZ_KERN: "0" }, stdio: ["ignore", "pipe", "pipe"] }); let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
await new Promise((r) => setTimeout(r, 1200));
const FAKE = (name) => `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: sessionStorage.getItem("fake_token") || "", user: { is_anonymous: false } } } }; } },
  async rpc(fn, a) { if (fn === "rpg_held_lesen") return { data: JSON.parse(localStorage.getItem("ez_mein_held") || "null"), error: null }; if (fn === "rpg_my_profile") return { data: { handle: "${name}", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [{ handle: "${name}" === "Anna" ? "Ben" : "Anna" }], an_mich: [], von_mir: [] }, error: null };
    if (fn === "rpg_echtzeit_einladen") { await fetch("http://localhost:8898/fake/einladen", { method: "POST", body: JSON.stringify({ von: "${name}", an: a.p_handle, code: a.p_code }) }); return { data: { ok: true }, error: null }; }
    if (fn === "rpg_echtzeit_einladungen") return { data: await (await fetch("http://localhost:8898/fake/einladungen?an=${name}")).json(), error: null };
    if (fn === "rpg_echtzeit_einladung_weg") { await fetch("http://localhost:8898/fake/weg?id=" + a.p_id); return { data: { ok: true }, error: null }; } if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; if (fn === "rpg_echtzeit_speichern") return { data: { ok: true, version: 1 }, error: null }; return { data: null, error: null }; } }; } };`;
const fs = require("fs"), path = require("path"), WURZEL = path.resolve(process.cwd(), ".."), TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WURZEL, decodeURIComponent(u)); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
const FAKE_GAST = `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: null } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } }, async rpc() { return { data: null, error: { message: "anon" } }; } }; } };`;
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] }), S = "?welt3d=1&schatten=0&zeitraffer=1&server=ws://localhost:8897", B = "http://localhost:8765/echtzeit/", fehlerSeite = [];
async function spieler(name, token, stelle, mobil = false) { const ctx = await br.newContext(mobil ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(); p.on("pageerror", (e) => fehlerSeite.push(name + ": " + e));
  await ctx.route("http://localhost:8765/**", dateien); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: token ? FAKE(name) : FAKE_GAST }));
  await ctx.addInitScript(([t, st]) => { if (t) sessionStorage.setItem("fake_token", t); sessionStorage.setItem("ez__gefragt", "1"); if (!localStorage.getItem("ez_mein_held")) localStorage.setItem("ez_mein_held", JSON.stringify({ aussehen: { g: "mann", frisur: "scheitel", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, waffe: "schwert" })); sessionStorage.setItem("ez__hilfe", "1"); localStorage.setItem("ez_quest_verfolgt", "nordwald_waldsaebel"); if (st && !sessionStorage.getItem("st")) { localStorage.setItem("ez_welt_pos", JSON.stringify(st)); sessionStorage.setItem("st", "1"); } }, [token, stelle]);
  return p; }
const bereit = (p) => p.waitForFunction(() => window.EZK && window.EZK.bereit && window.EZK.z && window.EZW && window.EZW.welt3d, null, { timeout: 120000 });

const schirm = (p, x, y, h = 1.0) => p.evaluate(([x, y, h]) => { const W = window.EZW.welt3d; return W.motor.bildschirm(x, W.motor.hoehe(x, y) + h, y); }, [x, y, h]);
const lauf = (p) => p.evaluate(() => { const M = window.EZW.welt3d.motor; return { skala: M.skala, pr: M.r.getPixelRatio(), schatten: M.r.shadowMap.enabled, nebel: M.szene.fog.far, nah: M.szene.fog.near, abstand: M.abstand,
  flecken: (() => { let n = 0; M.szene.traverse((o) => { if (o.name === "schattenfleck") n++; }); return n; })(), heldFleck: (() => { const g = window.EZW.welt3d.figur && window.EZW.welt3d.figur.bild && window.EZW.welt3d.figur.bild.gruppe; return Boolean(g && g.children.some((c) => c.name === "schattenfleck")); })() }; });
/* Bildzeiten vorspielen (statt der echten Grafikkarte): sek Sekunden mit fps Bildern/s ab Zeitpunkt t; zurück: Zeitpunkte der Skalenschritte */
const vorspielen = (p, t, sek, fps, neu = false) => p.evaluate(([t, sek, fps, neu]) => { const M = window.EZW.welt3d.motor, schritte = []; if (neu) { M.skala = 1; M.fenster = []; M.skalaZeit = -1e9; M.gutSeit = 0; } let s = M.skala;
  for (let i = 0; i < sek * fps; i++) { t += 1000 / fps; M.aufloesungPruefen(1 / fps, t); if (M.skala !== s) { schritte.push([Math.round(t), M.skala]); s = M.skala; } } return { t, schritte, skala: M.skala, pr: M.r.getPixelRatio() }; }, [t, sek, fps, neu]);
try {
  const ort = [6448.5, 6436.5, "waldmark"]; /* Waldmark-Markt */
  { const anna = await spieler("Anna", "tok_anna_" + "x".repeat(30), ort, true); anna.setDefaultTimeout(90000);
    await anna.goto(B + S + "&vorwaermen=0"); await anna.waitForFunction(() => window.EZW && window.EZW.welt3d && window.EZW.welt3d.figur && window.EZW.welt3d.figur.geladen, null, { timeout: 120000 }); await anna.waitForFunction(() => { const s = document.getElementById("ez-start"); return !s || s.hidden; }, null, { timeout: 60000 }).catch(() => {}); await anna.waitForTimeout(3000);
    if (process.env.BILD) await anna.screenshot({ path: process.env.BILD + "handy-markt.png" });
    const a = await lauf(anna); check(!a.schatten && a.heldFleck && a.flecken >= 1, `Handy: keine echten Schatten, Fleck unter dem Helden (${a.flecken} Flecken in der Szene)`);
    check(a.nebel <= 36 + 1.1 * a.abstand + 0.01 && Math.abs(a.nah - a.nebel * 0.6) < 0.1, `Handy: Sichtweite ${a.nebel.toFixed(1)} (höchstens 36 + 1,1 × ${a.abstand.toFixed(1)}), Nebel beginnt bei ${a.nah.toFixed(1)}`);
    const t0 = 1e7; /* weit weg von echten Bildzeiten des Laufs */ const r1 = await vorspielen(anna, t0, 12, 30, true); /* neu: die echte (langsame) Grafik des Testrechners hat die Skala evtl. schon gesenkt */
    const abst = r1.schritte.slice(1).map((s, i) => s[0] - r1.schritte[i][0]);
    check(r1.schritte.map((s) => s[1]).join(",") === "0.9,0.8" && abst.every((d) => d >= 2500) && Math.abs(r1.pr - 0.8) < 0.01, `30 Bilder/s: Skala in Schritten ${r1.schritte.map((s) => s[1]).join(" → ")}, Abstände ${abst.join("/")} ms, Pixelverhältnis ${r1.pr}`);
    const r2 = await vorspielen(anna, r1.t, 4, 50); check(r2.schritte.length === 0, "50 Bilder/s (zwischen den Schwellen): keine Änderung (Hysterese)");
    const r3 = await vorspielen(anna, r2.t, 20, 60); const ab3 = r3.schritte.slice(1).map((s, i) => s[0] - r3.schritte[i][0]);
    check(r3.schritte.map((s) => s[1]).join(",") === "0.9,1" && ab3.every((d) => d >= 6000) && Math.abs(r3.pr - 1) < 0.01, `60 Bilder/s: langsam zurück ${r3.schritte.map((s) => s[1]).join(" → ")} (je ≥ 6 s: ${ab3.join("/")} ms)`);
    await anna.context().close(); }
  { const anna = await spieler("Ben", "tok_ben__" + "x".repeat(30), ort, false); anna.setDefaultTimeout(90000); /* anderes Konto: Annas Sitz ist noch kurz belegt */
    await anna.goto(B + S + "&vorwaermen=0"); await anna.waitForFunction(() => window.EZW && window.EZW.welt3d && window.EZW.welt3d.figur && window.EZW.welt3d.figur.geladen, null, { timeout: 120000 }); await anna.waitForTimeout(3000);
    const a = await lauf(anna); const r = await vorspielen(anna, 1e7, 12, 30, true);
    check(r.schritte.length === 0 && a.skala === 1 && !a.heldFleck && a.flecken === 0, `Rechner: Skala bleibt 1 bei 30 Bildern/s, kein Fleck (Schatten ${a.schatten ? "an" : "aus – ?schatten=0"})`);
    await anna.context().close(); }
} catch (e) { check(false, "Abbruch: " + (e && e.stack || e)); }
check(!fehlerSeite.length, "Keine Fehler im Browser " + fehlerSeite.slice(0, 3).join(" | "));
await br.close(); srv.kill(); sb.close(); if (fehler) console.log(log.slice(-2500));
console.log(fehler ? fehler + " Fehler" : "Handy-Grafik: alles in Ordnung"); process.exit(fehler ? 1 : 0);
