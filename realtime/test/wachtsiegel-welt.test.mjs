/*
 * Riftmere – einmalige Reise mit dem Wachtsiegel Ende zu Ende (#180, A5; GegenstandDef.reise, server/src/welt.ts inv tat „reisen“):
 * echter Spielserver, nachgebildete Supabase. Anna benutzt ein Wachtsiegel: es ist verbraucht (eins von zweien), sie steht am Hafen von Grauwacht
 * (Antwort „zurueck“ mit Text, Stelle gespeichert). Ein Gegenstand ohne reise geht nicht. Nina auf Ankerholm (ANKERHOLM=1, neu) kann nicht weg.
 * Aufruf: node test/wachtsiegel-welt.test.mjs   (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a001", N = "00000000-0000-0000-0000-00000000c003", TA = "tok_anna_" + "x".repeat(30), TN = "tok_nina_" + "x".repeat(30), NUTZER = { [TA]: A, [TN]: N };
const R = (/M\("wachtsiegel"[\s\S]*?reise: \{ x: ([\d.]+), y: ([\d.]+), region: "([^"]+)"/.exec(readFileSync("shared/gegenstaende.ts", "utf8")) || []).slice(1);
const ZIEL = { x: Number(R[0]), y: Number(R[1]), region: R[2] };
const roh = () => ({ geschlecht: "frau", frisur: "zopf", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert" });
const HELD = { [A]: { ...roh(), quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [{ g: "wachtsiegel", n: 2 }, "apfel"], v: 2 } }, [N]: { ...roh() } }, POS = [];
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: wer(req.url) === A ? "Anna" : "Nina" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_siege") || req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) { if (/position/.test(req.url)) POS.push(JSON.parse(b || "{}")); return send(200, true); }
  send(404, {}); }); }).listen(8910);
let log = ""; const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8909", SUPABASE_URL: "http://localhost:8910", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "1" } });
srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8909);
function spieler(token) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8909/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, inv: null, alle: [], warte: [] };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "inventar") s.inv = m.inv; for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(s); }); }); }
const warte = (s, fn, ms = 4000) => new Promise((r) => { const t = setTimeout(() => r(null), ms); s.warte.push({ f: fn, r: (x) => { clearTimeout(t); r(x); } }); });
const sende = (s, m) => s.ws.send(JSON.stringify(m)), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const siegel = (s) => (s.inv.rucksack || []).reduce((n, x) => n + (typeof x !== "string" && x.g === "wachtsiegel" ? x.n : 0), 0);
const fach = (s, g) => (s.inv.rucksack || []).findIndex((x) => (typeof x === "string" ? x : x.g) === g);
try {
  check(Number.isFinite(ZIEL.x) && ZIEL.region, `Wachtsiegel mit Ziel ${ZIEL.x}|${ZIEL.y} (${ZIEL.region})`);
  const anna = await spieler(TA); await warte(anna, (m) => m.t === "inventar"); await schlaf(300);
  sende(anna, { t: "pos", x: 0, y: 0, wx: 6440, wy: 6430 }); await schlaf(150);
  { const w = warte(anna, (m) => m.t === "chat" && m.kanal === "system"); sende(anna, { t: "inv", tat: "reisen", i: fach(anna, "apfel") }); const m = await w; check(m && /nicht reisen/.test(m.text), "ein Apfel bringt einen nirgendwohin"); }
  let ank = null; /* Teleport-Streuung (Bot-Schutz): Ankunft zufällig im Bereich 4 × 6 um das Ziel */
  { const z = warte(anna, (m) => m.t === "zurueck"); sende(anna, { t: "inv", tat: "reisen", i: fach(anna, "wachtsiegel") }); const m = await z; ank = m; await warte(anna, (x) => x.t === "inventar", 2000);
    const ci = Math.floor(ZIEL.x), cj = Math.floor(ZIEL.y), im = m && Math.floor(m.x) >= ci - 2 && Math.floor(m.x) <= ci + 1 && Math.floor(m.y) >= cj - 3 && Math.floor(m.y) <= cj + 2;
    check(im && /Siegel zerfällt/.test(m.text || ""), `Wachtsiegel benutzt: Anna steht am Hafen von Grauwacht, im Bereich 4 × 6 (${m ? m.x + "|" + m.y : "–"}, „${m ? m.text : "–"}“)`);
    check(siegel(anna) === 1, `ein Siegel verbraucht, eins bleibt (${siegel(anna)})`); }
  await schlaf(400); check(Boolean(ank) && POS.some((p) => JSON.stringify(p).includes(String(ank.x)) && JSON.stringify(p).includes(String(ank.y)) && JSON.stringify(p).includes(ZIEL.region)), "die Stelle am Ziel (die gestreute) ist gespeichert (wie beim Wegstein)");
  anna.ws.close();
  const nina = await spieler(TN); await warte(nina, (m) => m.t === "inventar"); await warte(nina, (m) => m.t === "zurueck", 3000);
  { const w = warte(nina, (m) => m.t === "chat" && m.kanal === "system"); sende(nina, { t: "inv", tat: "reisen", i: 0 }); const m = await w; check(m && /Seeschwalbe/.test(m.text), `auf Ankerholm: keine Reise („${m ? m.text : "–"}“)`); }
  nina.ws.close();
} catch (e) { console.error(e); f++; }
finally { srv.kill(); sb.close(); }
if (f && log) console.log(log.slice(-2000));
console.log(f ? `\nWachtsiegel-Welt: ${f} FEHLER` : "\nWachtsiegel-Welt: alles in Ordnung"); process.exit(f ? 1 : 0);
