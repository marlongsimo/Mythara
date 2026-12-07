/*
 * Riftmere – Schalter Gastzugang (shared/gaeste.ts, vorbereitet 01.12., Standard: Gäste erlaubt), echter Spielserver, nachgebildete Supabase:
 *  – Standard: GET /gaeste → an: true; ein Gast (Anmeldung ohne Token) kommt in die Welt
 *  – GAESTE=aus: GET /gaeste → an: false mit Text; ein Gast bekommt „gast_aus“ und wird mit 4403 getrennt; ein Konto kommt weiter hinein
 *  – Anmeldeseite (echtzeit/anmelden.html): bei an: false kein „Als Gast spielen“; ?ansicht=registrieren&grund=gast öffnet „Konto erstellen“ mit dem Hinweis
 * Aufruf: node test/gaeste.test.mjs   (nach node build.mjs)
 */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire(import.meta.url), WebSocket = require("ws"), { chromium } = require("playwright");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000c001", TA = "tok_anna_" + "x".repeat(30), PORT = 8941, SB = 8942, WEB = 8943, TEXT = "Bitte registriere dich, dein Fortschritt bleibt erhalten.";
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "").replace("Bearer ", "") === TA ? send(200, { id: A, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "frau", frisur: "bob", bart: "ohne", haarfarbe: "schwarz", hautfarbe: "hell", waffe: "schwert", quests: { x: { s: "fertig" } }, inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 3 } }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/")) return send(200, req.url.includes("rpc/") ? true : []);
  send(404, {}); }); }).listen(SB);
const WURZEL = new URL("../../", import.meta.url).pathname, TYP = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml" };
const web = createServer((req, res) => { const p = join(WURZEL, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (!p.startsWith(WURZEL) || !existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYP[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p)); }).listen(WEB);
let srv = null, log = ""; const starten = async (extra = {}) => { srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: String(PORT), SUPABASE_URL: `http://localhost:${SB}`, SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: `http://localhost:${WEB}`, ANKERHOLM: "0", ...extra } });
  srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await new Promise((r) => setTimeout(r, 1300)); };
const stoppen = async () => { srv.kill(); await new Promise((r) => setTimeout(r, 400)); };
const gaeste = async () => (await fetch(`http://localhost:${PORT}/gaeste`)).json();
function anmelden(token) { return new Promise((fertig) => { const ws = new WebSocket(`ws://localhost:${PORT}/?welt=1&ort=waldmark`, { origin: `http://localhost:${WEB}` }), s = { ws, alle: [], zu: null };
  ws.on("message", (r) => s.alle.push(JSON.parse(String(r)))); ws.on("close", (code, grund) => { s.zu = { code, grund: String(grund) }; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", ...(token ? { token } : {}), held: "schildwaechter", geraet: "test" })); setTimeout(() => fertig(s), 900); }); }); }
const br = await chromium.launch({ args: ["--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessPermissionPrompt"] });
const seite = async (q) => { const p = await br.newPage(); await p.goto(`http://localhost:${WEB}/echtzeit/anmelden.html?server=ws://localhost:${PORT}${q}`); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => ({ gast: Boolean(document.querySelector("#gast")), titel: document.querySelector("#titel") && document.querySelector("#titel").textContent, meldung: document.querySelector("#meldung") && document.querySelector("#meldung").textContent })); await p.close(); return r; };
try {
  console.log("\nStandard (Schalter nicht scharf)");
  await starten();
  { const j = await gaeste(); check(j.an === true && j.text === TEXT, `GET /gaeste: an (${JSON.stringify(j)})`); }
  { const g = await anmelden(null); check(g.alle.some((m) => m.t === "ich" && m.gast) && !g.zu, "ein Gast kommt in die Welt"); g.ws.close(); }
  { const s = await seite(""); check(s.gast, "Anmeldeseite: „Als Gast spielen“ ist da"); }
  await stoppen();
  console.log("\nGAESTE=aus");
  await starten({ GAESTE: "aus" });
  { const j = await gaeste(); check(j.an === false && j.text === TEXT, "GET /gaeste: aus, mit Hinweis"); }
  { const g = await anmelden(null); await new Promise((r) => setTimeout(r, 300));
    check(g.alle.some((m) => m.t === "gast_aus" && m.text === TEXT) && !g.alle.some((m) => m.t === "ich") && g.zu && g.zu.code === 4403, `Gast: „gast_aus“ und getrennt (${g.zu && g.zu.code}), nicht in der Welt`); }
  { const a = await anmelden(TA); check(a.alle.some((m) => m.t === "ich" && !m.gast) && !a.zu, "ein Konto kommt weiter hinein"); a.ws.close(); }
  { const s = await seite(""); check(!s.gast && s.titel === "Anmelden", "Anmeldeseite: kein „Als Gast spielen“ (Anmelden und Registrieren bleiben)"); }
  { const s = await seite("&ansicht=registrieren&grund=gast"); check(s.titel === "Konto erstellen" && s.meldung === TEXT, `vom Spiel abgewiesen: „${s.titel}“ mit Hinweis`); }
  await stoppen();
} catch (e) { check(false, "Ausnahme: " + (e && e.stack || e)); }
finally { if (srv) srv.kill(); sb.close(); web.close(); await br.close(); }
if (f) console.log(log.split("\n").slice(-15).join("\n"));
console.log(f ? `\nGastzugang: ${f} FEHLER` : "\nGastzugang: alles in Ordnung"); process.exit(f ? 1 : 0);
