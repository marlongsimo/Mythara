/* Rucksack umsortieren im Spiel: Gegenstand auf ein anderes Fach ziehen = tauschen, auf ein leeres Fach = ans Ende; danach kein versehentliches Antippen. Aufruf: node test/rucksack-ziehen-ui.test.mjs
   Gerüst aus quest03-ui.test.mjs (Quest 03 im Spiel, Gerüst aus holz-ui.test.mjs): Anna im Nordwald zwischen Förster Hartwig, dem Baum des Waldgottes und dem Waldstein.
   Förster sichtbar mit „!“ (Quest verfolgt), Antippen → „Mit Hartwig sprechen“, Baum und Stein stehen da. Aufruf: node test/quest03-ui.test.mjs (BILD=pfad/ für Fotos)
   Herkunft des Gerüsts: Holzfällerei im Spiel (Browser, echter Spielserver, nachgebildete Supabase; Grundgerüst aus bank-ui.test.mjs): Anna steht auf der Lichtung südlich der Waldmark,
   ein Trainings-Holzbeil im Rucksack, Ritterschwert in der Hand. Eiche antippen → „Eiche fällen“, Hiebe mit dem Beil (das Schwert verschwindet währenddessen),
   Stamm im Rucksack, Holzfällerei-XP unter Skills → Berufe. Aufruf: node test/holz-ui.test.mjs (BILD=pfad/ für Fotos) */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; };
const NUTZER = { ["tok_anna_" + "x".repeat(30)]: "00000000-0000-0000-0000-00000000a001", ["tok_ben__" + "x".repeat(30)]: "00000000-0000-0000-0000-00000000b002" };
const WERTE = { "00000000-0000-0000-0000-00000000a001": { ep: { schildwaechter: 300 }, seelen: 0 }, "00000000-0000-0000-0000-00000000b002": { ep: { kopfgeldjaeger: 120 }, seelen: 0 } }, SIEGE = [], buchungen = [];
const EINL = []; const PROFIL = { "00000000-0000-0000-0000-00000000a001": "Anna", "00000000-0000-0000-0000-00000000b002": "Ben" }, AKTIV = { "00000000-0000-0000-0000-00000000b002": "kopfgeldjaeger" }, HELDSETZEN = [];
const STELLE = {}; const HELD = { "00000000-0000-0000-0000-00000000a001": { geschlecht: "mann", frisur: "scheitel", bart: "vollbart", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", skill_geschick: 0, skill_staerke: 0, skill_fernkampf: 0, skill_magie: 0, inventar: { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: ["holzbeil_training", "spitzhacke_training", "hammer", "stamm_eiche"], v: 2 }, quests: { die_gesperrte_strasse: { s: "fertig" } } } } /* Quest 1 erledigt: Jori läuft nicht herbei */, XPBUCH = []; const wer = (url) => (url.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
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
  send(404, {}); }); }).listen(8798);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8786", SUPABASE_URL: "http://localhost:8798", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", BUCHUNG_RUHE_MS: "800", BUCHUNG_SPAETESTENS_MS: "3000", HOLZ_FALL: "0", HOLZ_KERN: "0" }, stdio: ["ignore", "pipe", "pipe"] }); let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
await new Promise((r) => setTimeout(r, 1200));
const FAKE = (name) => `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: sessionStorage.getItem("fake_token") || "", user: { is_anonymous: false } } } }; } },
  async rpc(fn, a) { if (fn === "rpg_held_lesen") return { data: JSON.parse(localStorage.getItem("ez_mein_held") || "null"), error: null }; if (fn === "rpg_my_profile") return { data: { handle: "${name}", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [{ handle: "${name}" === "Anna" ? "Ben" : "Anna" }], an_mich: [], von_mir: [] }, error: null };
    if (fn === "rpg_echtzeit_einladen") { await fetch("http://localhost:8798/fake/einladen", { method: "POST", body: JSON.stringify({ von: "${name}", an: a.p_handle, code: a.p_code }) }); return { data: { ok: true }, error: null }; }
    if (fn === "rpg_echtzeit_einladungen") return { data: await (await fetch("http://localhost:8798/fake/einladungen?an=${name}")).json(), error: null };
    if (fn === "rpg_echtzeit_einladung_weg") { await fetch("http://localhost:8798/fake/weg?id=" + a.p_id); return { data: { ok: true }, error: null }; } if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; if (fn === "rpg_echtzeit_speichern") return { data: { ok: true, version: 1 }, error: null }; return { data: null, error: null }; } }; } };`;
const fs = require("fs"), path = require("path"), WURZEL = path.resolve(process.cwd(), ".."), TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WURZEL, decodeURIComponent(u)); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
const FAKE_GAST = `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: null } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } }, async rpc() { return { data: null, error: { message: "anon" } }; } }; } };`;
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] }), S = "?welt3d=1&schatten=0&zeitraffer=1&server=ws://localhost:8786", B = "http://localhost:8765/echtzeit/", fehlerSeite = [];
async function spieler(name, token, stelle) { const ctx = await br.newContext({ hasTouch: true, viewport: process.env.VIEW ? { width: +process.env.VIEW.split("x")[0], height: +process.env.VIEW.split("x")[1] } : { width: 1280, height: 720 } }), p = await ctx.newPage(); p.on("pageerror", (e) => fehlerSeite.push(name + ": " + e));
  await ctx.route("http://localhost:8765/**", dateien); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: token ? FAKE(name) : FAKE_GAST }));
  await ctx.addInitScript(() => { const t = setInterval(() => { const f = window.EZ_UNTAETIG; if (f) { f(-864e5); clearInterval(t); } }, 200); }); /* wach halten (#109): mit ?server= läuft der Untätigkeitswächter nicht, die letzte Eingabe bliebe beim Laden stehen – nach 70 s kein Lebenszeichen „da“ mehr, und der Server meldet nach 5½ Minuten ab. Unter Last dauert der Test länger. */ await ctx.addInitScript(([t, st]) => { if (t) sessionStorage.setItem("fake_token", t); sessionStorage.setItem("ez__gefragt", "1"); if (!localStorage.getItem("ez_mein_held")) localStorage.setItem("ez_mein_held", JSON.stringify({ aussehen: { g: "mann", frisur: "scheitel", bart: "vollbart", haar: "dunkelbraun", haut: "mittel" }, waffe: "schwert" })); sessionStorage.setItem("ez__hilfe", "1"); localStorage.setItem("ez_quest_verfolgt", "nordwald_waldsaebel"); if (st && !sessionStorage.getItem("st")) { localStorage.setItem("ez_welt_pos", JSON.stringify(st)); sessionStorage.setItem("st", "1"); } }, [token, stelle]);
  return p; }
const bereit = (p) => p.waitForFunction(() => window.EZK && window.EZK.bereit && window.EZK.z && window.EZW && window.EZW.welt3d, null, { timeout: 120000 });

const schirm = (p, x, y, h = 1.0) => p.evaluate(([x, y, h]) => { const W = window.EZW.welt3d; return W.motor.bildschirm(x, W.motor.hoehe(x, y) + h, y); }, [x, y, h]);
try {
  const anna = await spieler("Anna", "tok_anna_" + "x".repeat(30), [6475.5, 6501.4, "waldweg"]); anna.setDefaultTimeout(60000);
  anna.on("crash", () => console.log("ABSTURZ der Seite")); anna.on("console", (m) => { if (m.type() === "error") console.log("KONSOLE", m.text().slice(0, 200)); });
  await anna.goto(B + S + "&vorwaermen=0"); await anna.waitForFunction(() => window.EZW && window.EZW.welt3d && window.EZW.welt3d.figur && window.EZW.welt3d.figur.geladen, null, { timeout: 120000 });
  await anna.waitForFunction(() => (JSON.parse(localStorage.getItem("ez_inventar") || "{}").rucksack || []).length >= 1, null, { timeout: 30000 });
  /* Rucksack: ziehen tauscht zwei Fächer */
  await anna.click('#ez-leiste [data-l="rucksack"]'); await anna.waitForSelector('#ez-rucksacktab .ifeld[data-wo="r0"]');
  const ordnung = () => anna.evaluate(() => (JSON.parse(localStorage.getItem("ez_inventar") || "{}").rucksack || []).map((x) => (typeof x === "string" ? x : x.g)));
  const warteNeu = async (alt) => { for (let i = 0; i < 40; i++) { const o = await ordnung(); if (o.join() !== alt.join()) return o; await anna.waitForTimeout(150); } return ordnung(); };
  const o0 = await ordnung(); const mitte = async (wo) => { const b = await (await anna.$(`#ez-rucksacktab .ifeld[data-wo="${wo}"]`)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const mitteF = async (f) => { const b = await (await anna.$(`#ez-rucksacktab .ifeld[data-fach="${f}"]`)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const a0 = await mitte("r0"), a2 = await mitte("r2"); await anna.mouse.move(a0.x, a0.y); await anna.mouse.down(); await anna.mouse.move(a0.x + 15, a0.y + 5, { steps: 3 }); await anna.mouse.move(a2.x, a2.y, { steps: 8 });
  if (process.env.BILD) await anna.screenshot({ path: process.env.BILD + "rucksack-ziehen.png" });
  await anna.mouse.up(); const o1 = await warteNeu(o0);
  check(o1[0] === o0[2] && o1[2] === o0[0] && o1.length === o0.length, `Rucksack: Fach 1 auf Fach 3 gezogen → getauscht (${o0.slice(0, 3).join(",")} → ${o1.slice(0, 3).join(",")})`);
  const leer = await mitteF(20); /* #220: festes Fach 21 (leer) */ const b1 = await mitte("r0"); await anna.mouse.move(b1.x, b1.y); await anna.mouse.down(); await anna.mouse.move(b1.x + 15, b1.y, { steps: 3 }); await anna.mouse.move(leer.x, leer.y, { steps: 8 }); const vorLos = await anna.evaluate(() => ({ geist: !!document.querySelector(".ez-ziehgeist"), ziel: (document.querySelector(".ifeld.ziel") || {}).dataset?.wo, zieht: (document.querySelector(".ifeld.zieht") || {}).dataset?.wo })); await anna.mouse.up();
  const o2 = await warteNeu(o1); check(o2[o2.length - 1] === o1[0] && o2.length === o1.length, `Auf ein leeres Fach gezogen → kompakt am Ende (${JSON.stringify(vorLos)} ${o1.join(",")} → ${o2.join(",")}; Ziel ${JSON.stringify(leer)})`);
  await anna.waitForTimeout(300); const f20 = await anna.evaluate(() => ({ g: document.querySelector('#ez-rucksacktab .ifeld[data-fach="20"]').dataset.g, leer0: !document.querySelector('#ez-rucksacktab .ifeld[data-fach="0"]').dataset.g }));
  if (process.env.BILD) await anna.screenshot({ path: process.env.BILD + "rucksack-fach.png" });
  check(f20.g === o1[0] && f20.leer0, `#220: liegt genau im gezogenen Fach 21, Fach 1 bleibt leer (${JSON.stringify(f20)})`);
  /* #109: erst halten (langes Drücken öffnet das Menü), dann ziehen – das Menü geht zu, das Zielfach nimmt den Gegenstand */
  { const a = await mitte("r0"), c = await mitte("r1"), alt = await ordnung(); await anna.mouse.move(a.x, a.y); await anna.mouse.down(); await anna.waitForTimeout(900);
    const menue = await anna.evaluate(() => Boolean(document.querySelector(".ez-aktionen"))); await anna.mouse.move(a.x + 15, a.y, { steps: 3 }); await anna.mouse.move(c.x, c.y, { steps: 8 });
    const offen = await anna.evaluate(() => Boolean(document.querySelector(".ez-aktionen"))); await anna.mouse.up(); const neu = await warteNeu(alt);
    check(!offen && neu[0] === alt[1] && neu[1] === alt[0], `Gehalten, dann gezogen: Menü ging auf (${menue}) und beim Ziehen wieder zu (${!offen}), Fach 1 und 2 getauscht (${alt.slice(0, 2).join(",")} → ${neu.slice(0, 2).join(",")})`); }
  /* iPhone: dasselbe mit dem Finger (Touch-Ereignisse über CDP) */
  { const cdp = await anna.context().newCDPSession(anna), finger = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
    const a = await mitte("r0"), c = await mitte("r1"), alt = await ordnung(); await finger("touchStart", a);
    for (let k = 1; k <= 10; k++) { await finger("touchMove", { x: a.x + (c.x - a.x) * k / 10, y: a.y + (c.y - a.y) * k / 10 + (k < 3 ? 6 : 0) }); await anna.waitForTimeout(30); }
    await finger("touchEnd"); const neu = await warteNeu(alt);
    check(neu[0] === alt[1] && neu[1] === alt[0], `Mit dem Finger: Fach 1 auf Fach 2 → getauscht (${alt.slice(0, 2).join(",")} → ${neu.slice(0, 2).join(",")})`);
    check(await anna.evaluate(() => ![...document.querySelectorAll(".ez-aktionen")].some((m) => m.offsetParent)), "Kein Menü vom langen Drücken beim Ziehen"); }
  const g0 = await anna.$('#ez-rucksacktab .twahl'); check(!g0, "Nach dem Ziehen kein versehentliches Antippen (keine Auswahl offen)");
  /* Tippen zum Fallenlassen (Wunsch des Nutzers 01.12.): Knopf an → kurzer Tipp lässt fallen; Shift + Klick am PC; gemerkt */
  { const alt = await ordnung(); await anna.click('#ez-rucksacktab .tfallen'); await anna.waitForTimeout(200);
    const an = await anna.evaluate(() => ({ knopf: document.querySelector("#ez-rucksacktab .tfallen").classList.contains("an"), rand: document.getElementById("ez-rucksacktab").classList.contains("tippfallen"), merk: localStorage.getItem("ez_tipp_fallen") }));
    check(an.knopf && an.rand && an.merk === "1", `Tippen zum Fallenlassen an: Knopf leuchtet, roter Rand, gemerkt (${JSON.stringify(an)})`);
    await anna.click('#ez-rucksacktab .ifeld[data-wo="r0"]'); const neu = await warteNeu(alt);
    check(neu.length === alt.length - 1 && !neu.includes(alt[0]) || neu.filter((g) => g === alt[0]).length < alt.filter((g) => g === alt[0]).length, `Tipp lässt fallen (${alt.join(",")} → ${neu.join(",")})`);
    await anna.click('#ez-rucksacktab .tfallen'); await anna.waitForTimeout(200);
    const alt2 = await ordnung(); await anna.click('#ez-rucksacktab .ifeld[data-wo="r0"]', { modifiers: ["Shift"] }); const neu2 = await warteNeu(alt2);
    check(neu2.length === alt2.length - 1, `Aus, aber Shift + Klick lässt fallen (${alt2.join(",")} → ${neu2.join(",")})`);
    check(await anna.evaluate(() => localStorage.getItem("ez_tipp_fallen") === "0" && !document.getElementById("ez-rucksacktab").classList.contains("tippfallen")), "Wieder aus: kein roter Rand, gemerkt"); }
  check(!fehlerSeite.length, "Keine Fehler im Browser " + fehlerSeite.join(" | "));
} catch (e) { check(false, "Abbruch: " + (e && e.stack || e)); }
await br.close(); srv.kill(); sb.close(); if (fehler) console.log(log.slice(-2500));
console.log(fehler ? fehler + " Fehler" : "Rucksack ziehen: alles in Ordnung"); process.exit(fehler ? 1 : 0);
