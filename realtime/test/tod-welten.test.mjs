/*
 * Riftmere – Tod je Welt (Entscheidung des Nutzers 07.12.): zwei normale Welten (zwei Spielserver, WELT_NAME r1/r2) teilen sich das Konto (Inventar in der Datenbank).
 *  – Anna stirbt in Welt A: die fallenden Sachen verlassen das Konto sofort; der Todeshaufen liegt nur in A.
 *  – Wechsel nach B (wo sie vorher schon war – alter Stand im Speicher von B!): dort fehlen die Sachen, kein Haufen, nichts am Boden.
 *  – Zurück in A: der Haufen ist da und lässt sich aufheben – die Sachen sind wieder im Inventar (keine Doppelung, kein Verlust).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/tod-welten.test.mjs
 */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
import { QUESTS, gebietBei, roh } from "./questwelt.mjs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a0b1", TA = "tok_anna_" + "x".repeat(30);
const HELD = { [A]: { ...roh(), skill_geschick: 0, skill_staerke: 0, skill_defense: 0, skill_fernkampf: 0, skill_magie: 0, created_at: "2020-01-01T00:00:00Z",
  inventar: { v: 2, angelegt: { waffe: "ritterschwert" }, rucksack: ["rundschild", "lederpanzer", "brot", { g: "splitter", n: 500 }] } } };
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "").includes(TA) ? send(200, { id: A, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [JSON.parse(JSON.stringify(HELD[wer(req.url)]))] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(200, []); }); }).listen(8921);
const server = (port, name) => { const p = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: String(port), WELT_NAME: name, TOD: "1", SUPABASE_URL: "http://localhost:8921", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", KAMPF_RUHE_MS: "2000" }, stdio: ["ignore", "pipe", "pipe"] }); p.stdout.on("data", () => {}); p.stderr.on("data", () => {}); return p; };
const SA = server(8922, "r1"), SB = server(8923, "r2");
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const welt = (port) => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:${port}/?welt=1&ort=waldmark`, { origin: "http://localhost:8765" }), s = { ws, alle: [], chat: [], boden: [] };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "chat" && m.kanal === "system") s.chat.push(m.text); if (m.t === "boden") s.boden = m.liste; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token: TA, geraet: "test-anna" })); ok(s); }); });
const kampf = (port, wx, wy) => new Promise((ok) => { const G = gebietBei(wx, wy); const ws = new WebSocket(`ws://localhost:${port}/?kampf=${G.karte}&ort=${G.karte}&lx=${wx - G.x0}&ly=${wy - G.y0}`, { origin: "http://localhost:8765" }), Z = { ws, w: [], G };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "z") Z.w = m.z.w; }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token: TA, geraet: "test-anna" })); setTimeout(() => ok(Z), 1500); }); });
const pos = (s, x, y) => s.ws.send(JSON.stringify({ t: "pos", x: 0, y: 0, wx: x, wy: y }));
const inv = (s) => ([...s.alle].reverse().find((m) => m.t === "inventar") || {}).inv || {}, splitter = (i) => (i.rucksack || []).reduce((n, x) => n + (x && typeof x !== "string" && x.g === "splitter" ? x.n : 0), 0);
const haufen = (s) => ([...s.alle].reverse().find((m) => m.t === "todeshaufen") || { liste: [] }).liste;
const zu = async (s) => { s.ws.close(); await warte(2500); };
await warte(1500);
try {
  console.log("\nVorher in Welt B (B hat Annas Stand jetzt im Speicher)");
  let b = await welt(8923); await warte(2500); check(splitter(inv(b)) === 500, "Welt B: 500 Splitter"); await zu(b);
  console.log("\nTod in Welt A");
  const F1 = QUESTS.find((q) => q.id === "glutsande_ende_des_grases"), [x, y] = F1.schritte.find((q) => q.id === "raeuber_saebel").wo;
  let a = await welt(8922); await warte(2500); pos(a, x, y); await warte(200); const z = await kampf(8922, x, y), lx = x - z.G.x0, ly = y - z.G.y0, t0 = Date.now(); let ort = null;
  while (!a.chat.some((t) => /Du bist gefallen/.test(t)) && Date.now() - t0 < 300000) { const ich = z.w.find((w) => w[1] === 1); if (ich && ich[7] > 0) ort = [ich[4] + z.G.x0, ich[5] + z.G.y0];
    const g = z.w.filter((w) => /karawanenraeuber/.test(w[2]) && !w[10] && Math.hypot(w[4] - lx, w[5] - ly) <= 15).sort((p, q) => Math.hypot(p[4] - lx, p[5] - ly) - Math.hypot(q[4] - lx, q[5] - ly))[0];
    if (g) z.ws.send(JSON.stringify({ t: "ziel", id: g[0] })); await warte(1000); }
  await warte(2500); const nachTod = splitter(inv(a)), tod = ort || [x, y];
  check(a.chat.some((t) => /Du bist gefallen/.test(t)) && haufen(a).length === 1 && nachTod < 500, `Welt A: gefallen, ein Todeshaufen, Splitter im Inventar ${nachTod}`);
  check(splitter(HELD[A].inventar) === nachTod, `die Sachen haben das Konto sofort verlassen (Datenbank: ${splitter(HELD[A].inventar)} Splitter)`);
  z.ws.close(); await zu(a);
  console.log("\nWechsel nach Welt B");
  b = await welt(8923); await warte(2500); pos(b, tod[0], tod[1]); await warte(2600);
  check(splitter(inv(b)) === nachTod, `Welt B: frischer Stand aus dem Konto (${splitter(inv(b))} Splitter) – kein alter Stand mit 500`);
  check(haufen(b).length === 0 && !b.boden.some((d) => d.g === "splitter"), "Welt B: kein Todeshaufen, nichts am Boden");
  await zu(b);
  console.log("\nZurück in Welt A");
  a = await welt(8922); await warte(2500); const H = haufen(a); pos(a, tod[0], tod[1]); await warte(2600);
  const ding = a.boden.find((d) => d.g === "splitter");
  check(H.length === 1 && Boolean(ding), "Welt A: der Haufen ist da, die Splitter liegen am Todesort");
  if (ding) { a.ws.send(JSON.stringify({ t: "aufheben", ids: a.boden.map((d) => d.i), x: ding.x, y: ding.y })); await warte(2500); }
  check(splitter(inv(a)) === 500, `aufgehoben: wieder 500 Splitter (keine Doppelung, kein Verlust: ${splitter(inv(a))})`);
  await zu(a); await warte(500);
  check(splitter(HELD[A].inventar) === 500, "Konto am Ende: 500 Splitter");
} finally { SA.kill(); SB.kill(); sb.close(); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
