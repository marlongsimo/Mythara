/*
 * Riftmere – Nias Salon im Browser (#207): echter Spielserver, nachgebildete Supabase, Anna mit Konto (gespeichert noch mit Zopf/Langbart von v3, 700 Splitter) am Salon.
 * Gespräch mit Nia → „Zeig mir den Spiegel.“ → Spiegel mit Vorschau (3D-Figur v4): Weiblich, andere Frisur, Haarfarbe → Bestätigen.
 * Der Server zieht 500 Splitter ab und speichert (rpg_held_aussehen_setzen); die eigene Figur wechselt ohne Neuladen, Nia sagt ihren Satz danach.
 * Aufruf: node test/salon-ui.test.mjs   (nach node build.mjs)
 */
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { spawn } from "node:child_process";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), fs = require("fs"), path = require("path");
let fehler = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) fehler++; return ok; };
const A = "00000000-0000-0000-0000-00000000e001", TOKEN = "tok_anna_" + "x".repeat(30), BILD = process.env.BILD || "";
const HELD = { [A]: { geschlecht: "mann", frisur: "zopf_eng", bart: "wikinger", haarfarbe: "schwarz", hautfarbe: "braun", waffe: "schwert", skill_staerke: 1234,
  quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: { angelegt: { waffe: "ritterschwert", brust: "lederpanzer" }, rucksack: [{ g: "splitter", n: 700 }], v: 2 } } }, AUFRUFE = [];
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "") === "Bearer " + TOKEN ? send(200, { id: A, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, [{ region: "waldmark", x: 6465.5, y: 6431 }]); /* vor Nias Salon */
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url === "/rest/v1/rpc/rpg_held_aussehen_setzen") { const a = JSON.parse(b); AUFRUFE.push(a);
    Object.assign(HELD[a.p_user], { geschlecht: a.p_aussehen.g, frisur: a.p_aussehen.frisur, bart: a.p_aussehen.bart, haarfarbe: a.p_aussehen.haar, hautfarbe: a.p_aussehen.haut }); return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8799);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8787", SUPABASE_URL: "http://localhost:8799", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "0" }, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await new Promise((r) => setTimeout(r, 1200));
const FAKE = `window.supabase = { createClient() { return { auth: { async getSession() { return { data: { session: { access_token: "${TOKEN}", user: { is_anonymous: false } } } }; }, onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; } },
  async rpc(fn) { if (fn === "rpg_held_lesen") return { data: { aussehen: { g: "mann", frisur: "zopf_eng", bart: "wikinger", haar: "schwarz", haut: "braun" }, waffe: "schwert" }, error: null }; if (fn === "rpg_my_profile") return { data: { handle: "Anna", konto: true }, error: null };
    if (fn === "rpg_my_friends") return { data: { freunde: [], an_mich: [], von_mir: [] }, error: null }; if (fn === "rpg_echtzeit_werte") return { data: { ep: {}, seelen: 0 }, error: null }; if (fn === "rpg_echtzeit_siege") return { data: [], error: null };
    if (fn === "rpg_echtzeit_laden") return { data: { stand: {}, version: 0 }, error: null }; if (fn === "rpg_echtzeit_speichern") return { data: { ok: true, version: 1 }, error: null }; return { data: null, error: null }; } }; } };`;
const WURZEL = path.resolve(process.cwd(), ".."), TYP = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const dateien = (r) => { let u = new URL(r.request().url()).pathname; if (u.endsWith("/")) u += "index.html"; const f = path.join(WURZEL, decodeURIComponent(u)); if (!f.startsWith(WURZEL) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYP[path.extname(f)] || "application/octet-stream" }); };
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] }), fehlerSeite = [];
try {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); p.on("pageerror", (e) => fehlerSeite.push(String(e)));
  await ctx.route("http://localhost:8765/**", dateien); await ctx.route("**/vendor/supabase-js-*.js", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  await ctx.addInitScript(() => { sessionStorage.setItem("ez__gefragt", "1"); sessionStorage.setItem("ez__hilfe", "1"); sessionStorage.setItem("ez__lager", "1"); localStorage.setItem("ez_welt3d", "1");
    const t = setInterval(() => { const f = window.EZ_UNTAETIG; if (f) { f(-864e5); clearInterval(t); } }, 200); });
  await p.goto("http://localhost:8765/echtzeit/?welt3d=1&schatten=0&aufloesung=0.5&vorwaermen=0&server=ws://localhost:8787");
  await p.waitForFunction(() => window.EZW && window.EZW.welt3d && window.EZW.welt3d.figur && window.EZW.welt3d.figur.vollstaendig, null, { timeout: 120000 });
  await p.waitForFunction(() => { const i = JSON.parse(localStorage.getItem("ez_inventar") || "null"); return i && i.rucksack && i.rucksack.includes("splitter"); }, null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1500);
  const vorher = await p.evaluate(() => window.EZW.welt3d.figur); void vorher;
  check(await p.evaluate(() => window.EZW.welt3d.figur.held.aussehen.frisur === "langzopf"), "Anna (gespeichert mit Zopf von v3) erscheint mit Langem Zopf");
  /* Gespräch mit Nia */
  await p.evaluate(() => window.EZSalon.oeffnen()); await p.waitForSelector("#ez-gespraech:not([hidden])", { timeout: 10000 });
  check(/500 Splitter mach ich aus dir/.test(await p.textContent("#ez-gespraech")), "Nia begrüßt mit ihrem Satz");
  for (let i = 0; i < 12 && !(await p.$('#ez-gespraech button:has-text("Zeig mir den Spiegel.")')); i++) { await p.click("#ez-gespraech .kasten"); await p.waitForTimeout(150); }
  check(Boolean(await p.$('#ez-gespraech button:has-text("Ein andermal.")')), "Antworten: „Zeig mir den Spiegel.“ oder „Ein andermal.“");
  await p.click('#ez-gespraech button:has-text("Zeig mir den Spiegel.")'); await p.waitForSelector("#ez-konto .salon", { timeout: 10000 });
  check(await p.isDisabled('#ez-konto [data-t="bestaetigen"]'), "Spiegel offen – ohne Änderung kein Bezahlen");
  /* Aussehen wählen */
  await p.click('#ez-konto [data-g="frau"]'); await p.click('#ez-konto [data-w="frisur"][data-d="1"]'); await p.click('#ez-konto [data-haar="orange"]'); await p.waitForTimeout(6000);
  const wahl = await p.evaluate(() => window.EZS.neu.aussehen); check(wahl.g === "frau" && wahl.bart === "ohne" && wahl.haar === "orange", `Wahl: ${JSON.stringify(wahl)}`);
  const bild = await p.evaluate(() => [...document.querySelectorAll("#ez-konto canvas[data-bild]")].map((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; }));
  check(bild.length === 2 && bild.every((n) => n > 2000), `Vorschau aus der 3D-Figur (Nah und ganz: ${bild.join(", ")} Bildpunkte)`);
  check(/◈ 700/.test(await p.textContent("#ez-konto .preis")) && !(await p.isDisabled('#ez-konto [data-t="bestaetigen"]')), "Preis 500, Splitter 700 – Bestätigen geht");
  if (BILD) await p.screenshot({ path: BILD + "salon-spiegel.png" });
  await p.click('#ez-konto [data-t="bestaetigen"]');
  await p.waitForFunction(() => window.EZW.welt3d.figur.held && window.EZW.welt3d.figur.held.aussehen.g === "frau", null, { timeout: 15000 }).catch(() => {});
  check(await p.evaluate(() => window.EZW.welt3d.figur.held.aussehen.g === "frau" && JSON.parse(localStorage.getItem("ez_mein_held")).aussehen.g === "frau"), "Die eigene Figur ist jetzt eine Frau – ohne Neuladen");
  check(AUFRUFE.length === 1 && HELD[A].geschlecht === "frau" && HELD[A].haarfarbe === "orange" && HELD[A].waffe === "schwert" && HELD[A].skill_staerke === 1234, "Server hat gespeichert: neues Aussehen, Startwaffe und Werte unverändert");
  await p.waitForFunction(() => { const i = JSON.parse(localStorage.getItem("ez_inventar") || "{}"); return i.anzahl && i.anzahl[i.rucksack.indexOf("splitter")] === 200; }, null, { timeout: 10000 }).catch(() => {});
  check(await p.evaluate(() => { const i = JSON.parse(localStorage.getItem("ez_inventar") || "{}"); return i.anzahl[i.rucksack.indexOf("splitter")] === 200; }), "500 Splitter bezahlt (200 übrig)");
  await p.waitForSelector("#ez-gespraech:not([hidden])", { timeout: 5000 }).catch(() => {}); check(/Steht dir/.test((await p.textContent("#ez-gespraech")) || ""), "Nia danach: „Steht dir. …“");
  await p.waitForTimeout(4000); check(await p.evaluate(() => window.EZW.welt3d.figur.vollstaendig && window.EZW.welt3d.figur.V && window.EZW.welt3d.figur.V.figur === "held4frau"), "Die neue Figur (held4frau) ist geladen, mit der angelegten Rüstung");
  if (BILD) await p.screenshot({ path: BILD + "salon-danach.png" });
} catch (e) { console.error(e); fehler++; }
finally { await br.close(); srv.kill(); sb.close(); }
check(!fehlerSeite.length, "Keine Fehler im Browser " + fehlerSeite.slice(0, 3).join(" | "));
if (fehler && log) console.log(log.slice(-1500));
console.log(fehler ? `\nSalon im Browser (#207): ${fehler} FEHLER` : "\nSalon im Browser (#207): alles in Ordnung"); process.exit(fehler ? 1 : 0);
