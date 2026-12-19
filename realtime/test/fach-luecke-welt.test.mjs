/*
 * Riftmere – #220 feste Fächer: Fallen lassen, Verkaufen, Anlegen, Trinken und Reisen schicken das Fach (data-fach), nicht den kompakten Index.
 * Fall: Beute bzw. ein Kauf landet zwischen Anzeigen und Klick in einer Lücke – der kompakte Index verschiebt sich, das Fach nicht.
 * Echter Spielserver gegen nachgebildete Supabase. Aufruf (im Ordner realtime, nach node build.mjs): node test/fach-luecke-welt.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a001";
const B = "00000000-0000-0000-0000-00000000b002";
const NUTZER = { ["tok_anna_" + "x".repeat(30)]: A, ["tok_ben__" + "x".repeat(30)]: B }, NAME = { [A]: "Anna", [B]: "Ben" }, LP = [];
const held = () => ({ geschlecht: "mann", frisur: "scheitel", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", skill_lp: 0, lp_stand: null,
  inventar: { angelegt: {}, rucksack: [{ g: "splitter", n: 100 }, null, "ritterschwert", ...Array(21).fill(null)], v: 3 } }); /* #220: Fach 1 ist eine Lücke */
const HELD = { [A]: held(), [B]: held() };
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, NAME[wer(req.url)] ? [{ handle: NAME[wer(req.url)] }] : []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpc/rpg_echtzeit_held_setzen") || req.url.startsWith("/rest/v1/rpc/rpg_echtzeit_position_setzen")) return send(200, { ok: true });
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url === "/rest/v1/rpc/rpg_held_lp_setzen") { const a = JSON.parse(b); LP.push(a); HELD[a.p_user].lp_stand = a.p_lp === null ? null : { lp: a.p_lp, z: Date.now() / 1000 }; return send(200, true); }
  send(404, {}); }); }).listen(8793);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8783", SUPABASE_URL: "http://localhost:8793", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
await serverBereit(srv, 8783);
function spieler(token) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8783/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, inv: null, chat: [], warte: [] };
  ws.on("message", (roh) => { const m = JSON.parse(String(roh)); if (m.t === "inventar") s.inv = m.inv; if (m.t === "chat" && m.kanal === "system") s.chat.push(m.text); for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } });
  ws.on("open", () => { ws.send(JSON.stringify(token ? { t: "anmeldung", token, geraet: "test-" + String(token).slice(4, 12).replace(/[^A-Za-z0-9]/g, "x") } : { t: "anmeldung" })); fertig(s); }); }); }
const warte = (s, f, ms = 4000) => new Promise((r) => { const t = setTimeout(() => r(null), ms); s.warte.push({ f, r: (m) => { clearTimeout(t); r(m); } }); });
const sende = (s, m) => s.ws.send(JSON.stringify(m));
const geld = (inv) => inv.rucksack.reduce((n, x) => n + (typeof x !== "string" && x.g === "splitter" ? x.n : 0), 0);
const zahl = (inv, g) => inv.rucksack.reduce((n, x) => n + ((typeof x === "string" ? x : x.g) === g ? (typeof x === "string" ? 1 : x.n) : 0), 0);
const system = (s) => warte(s, (m) => m.t === "chat" && m.kanal === "system");
try {
  const anna = await spieler("tok_anna_" + "x".repeat(30)), ben = await spieler("tok_ben__" + "x".repeat(30)); await warte(anna, (m) => m.t === "inventar"); await warte(ben, (m) => m.t === "inventar");
  const fach = (s) => (s.inv.faecher || []).map((x) => (x ? (typeof x === "string" ? x : x.g) : null));
  check(JSON.stringify(fach(anna).slice(0, 3)) === JSON.stringify(["splitter", null, "ritterschwert"]), `Rucksack mit Lücke: Splitter, (leer), Ritterschwert (${JSON.stringify(fach(anna).slice(0, 3))})`);
  /* Angezeigt: Ritterschwert = kompakter Index 1, Fach 2. Bevor der Klick ankommt, landet ein Kauf in der Lücke (Fach 1) */
  for (const s of [anna, ben]) { sende(s, { t: "pos", x: 0, y: 0, wx: 6456.5, wy: 6441.5 }); await new Promise((r) => setTimeout(r, 300)); sende(s, { t: "kaufen", laden: "traenke", g: "kleiner_heiltrank" }); await warte(s, (m) => m.t === "gekauft"); await new Promise((r) => setTimeout(r, 300)); }
  check(fach(anna)[1] === "kleiner_heiltrank" && fach(ben)[1] === "kleiner_heiltrank", "Der Kauf liegt jetzt in der Lücke (Fach 1)");
  sende(anna, { t: "inv", tat: "fallen", i: 1 }); sende(ben, { t: "inv", tat: "fallen", fach: 2 }); await warte(anna, (m) => m.t === "inventar"); await warte(ben, (m) => m.t === "inventar"); await new Promise((r) => setTimeout(r, 300));
  check(fach(ben)[2] === null && fach(ben)[1] === "kleiner_heiltrank", `Neuer Client (fach 2): das gesehene Ritterschwert fällt, der neue Trank bleibt (${JSON.stringify(fach(ben).slice(0, 3))})`);
  check(fach(anna)[1] === null && fach(anna)[2] === "ritterschwert", `Alter Client (kompakter Index 1): es trifft den neuen Trank – darum schickt der Browser jetzt das Fach (${JSON.stringify(fach(anna).slice(0, 3))})`);
} catch (e) { check(false, "Abbruch: " + (e && e.stack || e)); }
srv.kill(); sb.close(); if (f) console.log(log.slice(-2000));
console.log(f ? `${f} Prüfung(en) fehlgeschlagen` : "Fach statt Index (#220): alles in Ordnung"); process.exit(f ? 1 : 0);
