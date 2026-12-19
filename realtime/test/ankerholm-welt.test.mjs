/*
 * Riftmere – Ankerholm Ende zu Ende (#190): echter Spielserver mit ANKERHOLM=1 (Schalter an), nachgebildete Supabase, Welt-Verbindung.
 * Nina ist neu (kein Inventar, keine Quests): Merker „ankerholm“, keine Waffe, beim Anmelden ans Feuer der Insel; Teleport, Wegstein und „zu Freund“ gehen nicht.
 * Otto ist ein alter Held: kein Merker, bleibt, wo er ist; sein Teleport geht.
 * Aufruf: node test/ankerholm-welt.test.mjs   (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const N = "00000000-0000-0000-0000-00000000c003", O = "00000000-0000-0000-0000-00000000d004", TN = "tok_nina_" + "x".repeat(30), TO = "tok_otto_" + "x".repeat(30), NUTZER = { [TN]: N, [TO]: O }, NAME = { [N]: "Nina", [O]: "Otto" };
const FEUER = (/feuer: \[([\d.]+), ([\d.]+)\]/.exec(readFileSync("shared/ankerholm.ts", "utf8")) || []).slice(1).map(Number);
const roh = () => ({ geschlecht: "frau", frisur: "zopf", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert" });
const HELD = { [N]: { ...roh() }, [O]: { ...roh(), quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 2 } } };
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, NAME[wer(req.url)] ? [{ handle: NAME[wer(req.url)] }] : []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8908);
let log = ""; const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8907", SUPABASE_URL: "http://localhost:8908", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "1" } });
srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8907);
function spieler(token) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8907/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, inv: null, alle: [], warte: [] };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "inventar") s.inv = m.inv; for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(s); }); }); }
const warte = (s, fn, ms = 4000) => new Promise((r) => { const m = s.alle.find(fn); if (m) return r(m); const t = setTimeout(() => r(null), ms); s.warte.push({ f: fn, r: (x) => { clearTimeout(t); r(x); } }); });
const sende = (s, m) => s.ws.send(JSON.stringify(m)), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const nina = await spieler(TN), otto = await spieler(TO); await warte(nina, (m) => m.t === "inventar"); await warte(otto, (m) => m.t === "inventar");
  check((nina.inv.merker || []).includes("ankerholm") && !nina.inv.angelegt.waffe, "Nina (neu): Merker „ankerholm“, keine Waffe");
  const z = await warte(nina, (m) => m.t === "zurueck", 5000); check(z && z.x === FEUER[0] && z.y === FEUER[1], `Nina steht beim Anmelden am Feuer der Insel (${z ? z.x + "|" + z.y : "nichts"})`);
  check(!(otto.inv.merker || []).includes("ankerholm") && otto.inv.angelegt.waffe === "ritterschwert", "Otto (alt): kein Merker, Waffe wie bisher");
  await schlaf(400); check(!otto.alle.some((m) => m.t === "zurueck"), "Otto wird nicht auf die Insel versetzt");
  sende(nina, { t: "teleport" }); const t = await warte(nina, (m) => m.t === "teleport"); check(t && !t.ok && /Seeschwalbe/.test(t.text || ""), "Nina: kein Teleport von der Insel (mit Hinweis)");
  sende(nina, { t: "wegstein", ziel: "weidenhain" }); const w = await warte(nina, (m) => m.t === "wegstein"); check(w && !w.ok && /Seeschwalbe/.test(w.text || ""), "Nina: kein Wegstein");
  sende(nina, { t: "zufreund", n: "Otto" }); const zf = await warte(nina, (m) => m.t === "zufreund"); check(zf && !zf.ok && /Seeschwalbe/.test(zf.text || ""), "Nina: nicht „zu Freund“");
  sende(otto, { t: "teleport" }); const t2 = await warte(otto, (m) => m.t === "teleport"); check(t2 && t2.ok, "Otto: Teleport geht");
  await schlaf(1800); check((HELD[N].inventar && HELD[N].inventar.merker || []).includes("ankerholm"), "Ninas Merker ist gespeichert");
  nina.ws.close(); otto.ws.close();
} catch (e) { console.error(e); f++; }
finally { srv.kill(); sb.close(); }
if (f && log) console.log(log.slice(-2500));
console.log(f ? `\nAnkerholm-Welt: ${f} FEHLER` : "\nAnkerholm-Welt: alles in Ordnung"); process.exit(f ? 1 : 0);
