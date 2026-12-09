/*
 * Riftmere – Tod in der Admin-Welt (Entscheidung des Nutzers 07.12.): Sterben wie in Riftmere 1 (tod-welt.test.mjs), aber nur im Admin-Spielstand
 * und am Boden der Admin-Welt. Echter Spielserver mit TOD=1 gegen eine mitschreibende Ersatz-Datenbank.
 *  – Anna (Admin, schwach, im Admin-Stand 500 Splitter) fällt in Riftmere Admin am Karawanenlager: Meldung, Todeshaufen, Splitter weg aus dem Admin-Stand.
 *  – Gegenprobe: Anna sieht ihre Sachen am Boden der Admin-Welt; Ben (Riftmere 1) an derselben Stelle sieht nichts davon;
 *    das echte Konto von Anna (rpg_held, Inventar, LP …) wird weder gelesen noch geschrieben (bis auf Aussehen beim ersten Anlegen) – ihr echter Stand ist unverändert.
 * Riftmere 1 selbst prüft tod-welt.test.mjs (unverändert grün).
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/tod-admin-welt.test.mjs
 */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
import { QUESTS, gebietBei, roh, starkerHeld } from "./questwelt.mjs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a091", B = "00000000-0000-0000-0000-00000000b091", TA = "tok_anna_" + "x".repeat(30), TB = "tok_ben__" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B };
const schwach = (inventar) => ({ ...roh(), skill_geschick: 0, skill_staerke: 0, skill_defense: 0, skill_fernkampf: 0, skill_magie: 0, created_at: "2020-01-01T00:00:00Z", inventar: { v: 2, ...inventar } });
const ECHT_ANNA = schwach({ angelegt: { waffe: "ritterschwert" }, rucksack: ["brot", { g: "splitter", n: 77 }] }), ECHT_KOPIE = JSON.stringify(ECHT_ANNA);
const ADMIN = { v: 1, held: schwach({ angelegt: { waffe: "eidschwert_legendaer" }, rucksack: ["rundschild", "lederpanzer", "brot", { g: "splitter", n: 500 }] }), ep: {}, seelen: 0, siege: [], aktiv: "", position: null };
ADMIN.held.questpunkte = 0;
const HELD = { [A]: ECHT_ANNA, [B]: starkerHeld({}) }, log = [], wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(o === null ? "" : JSON.stringify(o)); };
  log.push({ url: req.url, methode: req.method, body: b });
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(req.url) === A ? [{ user_id: A }] : []);
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: wer(req.url) === A ? "Anna" : "Ben" }]);
  if (req.url.startsWith("/rest/v1/rpg_admin_stand?user_id")) return send(200, wer(req.url) === A ? [{ stand: ADMIN }] : []);
  if (req.url.startsWith("/rest/v1/rpg_admin_stand?on_conflict")) { res.writeHead(201); return res.end(); }
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); if (HELD[a.p_user]) HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(200, []); }); }).listen(8941);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8942", TOD: "1", SUPABASE_URL: "http://localhost:8941", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", BUCHUNG_RUHE_MS: "500", KAMPF_RUHE_MS: "2000" }, stdio: ["ignore", "pipe", "pipe"] });
let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const welt = (token, wahl) => new Promise((ok) => { const ws = new WebSocket("ws://localhost:8942/?welt=1&ort=waldmark" + (wahl ? "&weltid=" + wahl : ""), { origin: "http://localhost:8765" }), s = { ws, alle: [], chat: [], boden: [] };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "chat" && m.kanal === "system") s.chat.push(m.text); if (m.t === "boden") s.boden = m.liste; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); ok(s); }); });
const kampf = (token, wx, wy) => new Promise((ok) => { const G = gebietBei(wx, wy); const ws = new WebSocket(`ws://localhost:8942/?kampf=${G.karte}&ort=${G.karte}&lx=${wx - G.x0}&ly=${wy - G.y0}`, { origin: "http://localhost:8765" }), Z = { ws, w: [], G };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "z") Z.w = m.z.w; }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); setTimeout(() => ok(Z), 1500); }); });
const pos = (s, x, y) => s.ws.send(JSON.stringify({ t: "pos", x: 0, y: 0, wx: x, wy: y }));
const inv = (s) => ([...s.alle].reverse().find((m) => m.t === "inventar") || {}).inv || {}, splitter = (i) => (i.rucksack || []).reduce((n, x) => n + (x && typeof x !== "string" && x.g === "splitter" ? x.n : 0), 0);
const echtAnna = (von) => log.slice(von).filter((l) => (l.url.includes(A) || l.body.includes(A)) && !l.url.startsWith("/rest/v1/rpg_admin_stand") && !l.url.startsWith("/rest/v1/rpg_admins") && !l.url.startsWith("/rest/v1/rpg_profiles") && !(l.url.includes("select=geschlecht") && l.methode === "GET"));
await warte(1300);
try {
  const start = log.length, anna = await welt(TA, "admin"), ben = await welt(TB, ""); await warte(2500);
  check((anna.alle.find((m) => m.t === "weltid") || {}).id === "admin" && splitter(inv(anna)) === 500, "Anna in Riftmere Admin mit ihrem Admin-Stand (500 Splitter)");
  const F1 = QUESTS.find((q) => q.id === "glutsande_ende_des_grases"), [x, y] = F1.schritte.find((q) => q.id === "raeuber_saebel").wo;
  pos(anna, x, y); await warte(200); const z = await kampf(TA, x, y), lx = x - z.G.x0, ly = y - z.G.y0, chat0 = anna.chat.length, t0 = Date.now(); let ort = null;
  const gefallen = () => anna.chat.slice(chat0).some((t) => /Du bist gefallen/.test(t));
  while (!gefallen() && Date.now() - t0 < 300000) { const ich = z.w.find((w) => w[1] === 1); if (ich && ich[7] > 0) ort = [ich[4] + z.G.x0, ich[5] + z.G.y0];
    const g = z.w.filter((w) => /karawanenraeuber/.test(w[2]) && !w[10] && Math.hypot(w[4] - lx, w[5] - ly) <= 15).sort((a, b) => Math.hypot(a[4] - lx, a[5] - ly) - Math.hypot(b[4] - lx, b[5] - ly))[0];
    if (g) z.ws.send(JSON.stringify({ t: "ziel", id: g[0] })); await warte(1000); }
  await warte(2000);
  console.log("\nTod in Riftmere Admin");
  check(gefallen(), "Anna fällt im echten Kampf in Riftmere Admin");
  check(anna.alle.some((m) => m.t === "todeshaufen" && m.neu) && splitter(inv(anna)) < 500, `Todeshaufen angelegt, die Splitter sind aus dem Admin-Stand gefallen (jetzt ${splitter(inv(anna))})`);
  const tod = ort || [x, y]; pos(anna, tod[0], tod[1]); pos(ben, tod[0], tod[1]); await warte(2600);
  const hatSplitter = (s) => s.boden.some((d) => d.g === "splitter");
  check(hatSplitter(anna), "Anna sieht ihre Sachen am Boden der Admin-Welt");
  console.log("\nGegenprobe: Riftmere 1 und echtes Konto");
  check(!hatSplitter(ben) && !ben.chat.some((t) => /gefallen/.test(t)), "Ben (Riftmere 1) an derselben Stelle: kein Haufen, keine Meldung");
  check(echtAnna(start).length === 0 && JSON.stringify(HELD[A]) === ECHT_KOPIE, `das echte Konto von Anna unberührt (${echtAnna(start).map((l) => l.methode + " " + l.url.slice(0, 50)).join(" | ") || "kein Zugriff"})`);
  z.ws.close(); anna.ws.close(); await warte(1500);
  const a1 = await welt(TA, ""); await warte(2500); pos(a1, tod[0], tod[1]); await warte(2600);
  check(splitter(inv(a1)) === 77 && !hatSplitter(a1) && !(a1.alle.find((m) => m.t === "todeshaufen") || { liste: [] }).liste.length, "Anna in Riftmere 1: echter Stand (77 Splitter), kein Haufen, nichts am Boden");
  check(!/Admin-Weiche: blockiert/.test(srvLog), "die Weiche musste nichts blockieren");
  a1.ws.close(); ben.ws.close(); await warte(300);
} finally { srv.kill(); sb.close(); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
