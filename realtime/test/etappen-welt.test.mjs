/*
 * Riftmere – Etappen je Welt mit dem Spielserver (ETAPPE1_WELTEN=admin): Etappe 1 nur in Riftmere Admin, in Riftmere 1 scheint nichts durch.
 * Je Stelle Admin (an) und Riftmere 1 (aus), dazu derselbe Admin in Riftmere 1 als Gegenprobe.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/etappen-welt.test.mjs
 */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a071", B = "00000000-0000-0000-0000-00000000b071", TA = "tok_anna_" + "x".repeat(30), TB = "tok_ben__" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B };
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(req.url) === A ? [{ user_id: A }] : []);
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: wer(req.url) === A ? "Anna" : "Ben" }]);
  if (req.url.startsWith("/rest/v1/rpg_admin_stand")) { res.writeHead(200, { "content-type": "application/json" }); return res.end(req.method === "GET" ? "[]" : ""); }
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "frau", frisur: "kurz", bart: "ohne", haarfarbe: "grau", hautfarbe: "hell", waffe: "schwert", inventar: null, quests: {}, questpunkte: 0, created_at: "2026-01-01T00:00:00Z" }]);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(200, []); }); }).listen(8971);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8972", ETAPPE1_WELTEN: "admin", JAGD: "", SPLITTERNETZ: "", SCHMUCK: "", LAGERSCHEIN: "", REISE_OHNE_PAUSE: "", SUPABASE_URL: "http://localhost:8971", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const verbinden = (token, wahl) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8972/?welt=1&ort=waldmark" + (wahl ? "&weltid=" + wahl : ""), { origin: "http://localhost:8765" }), x = { ws, alle: [] };
  ws.on("message", (r) => x.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(x); }); });
const antwort = async (x, m, t) => { const vor = x.alle.length; x.ws.send(JSON.stringify(m)); for (let i = 0; i < 20; i++) { await warte(100); const a = x.alle.slice(vor).find((n) => n.t === t); if (a) return a; } return null; };
await warte(1300);
try {
  const a = await verbinden(TA, "admin"), b = await verbinden(TB, ""); await warte(2500);
  const et = (x) => (x.alle.find((m) => m.t === "etappen") || {}).an;
  console.log("\nNachricht an den Browser");
  check(JSON.stringify(et(a)) === "[1,2]" && JSON.stringify(et(b)) === "[]", `Admin-Welt bekommt Etappen [1,2] (Etappe 2 standardmäßig nur Admin-Welt), Riftmere 1 [] (${JSON.stringify(et(a))} / ${JSON.stringify(et(b))})`);
  console.log("\nSchmuck (Reise-Schmuck reiben)");
  { const ra = await antwort(a, { t: "schmuck", ziel: "x" }, "schmuck"), rb = await antwort(b, { t: "schmuck", ziel: "x" }, "schmuck");
    check(ra && ra.text !== "Das geht noch nicht." && rb && rb.text === "Das geht noch nicht.", `Admin: geprüft (${ra && ra.text}) · Riftmere 1: „Das geht noch nicht.“`); }
  console.log("\nJagdtafel");
  { const ra = await antwort(a, { t: "jagd", tat: "tafel", id: "gibtsnicht" }, "jagd"), rb = await antwort(b, { t: "jagd", tat: "tafel", id: "gibtsnicht" }, "jagd");
    check(ra && !/noch leer/.test(ra.fehler || ra.text || "") && rb && /noch leer/.test(rb.fehler || rb.text || ""), `Admin: Jagd an (${ra && (ra.fehler || ra.text)}) · Riftmere 1: „noch leer“`); }
  console.log("\nSplitterstein binden");
  { const ra = await antwort(a, { t: "splitterstein", id: "gibtsnicht" }, "splitterstein"), rb = await antwort(b, { t: "splitterstein", id: "gibtsnicht" }, "splitterstein");
    check(ra && !/kennt man noch nicht/.test(ra.text) && rb && /kennt man noch nicht/.test(rb.text), `Admin: Splitternetz an (${ra && ra.text}) · Riftmere 1: „kennt man noch nicht“`); }
  console.log("\nTeleport-Ziele Etappe 1");
  { const za = await antwort(a, { t: "admin_ziele" }, "admin_ziele"), ids = ((za && za.liste) || []).map((z) => z.id);
    check(ids.includes("boss:sandfuerst@fl_216_198") && ids.includes("boss:turmmeister@turm_ebene3"), `Admin-Welt mit Etappe 1: Sandfürst und Turmmeister stehen in der Zielliste (${ids.filter((i) => /sandfuerst|turmmeister/.test(i)).join(", ")})`); }
  a.ws.close(); await warte(1500);
  console.log("\nGegenprobe: derselbe Admin in Riftmere 1");
  { const a1 = await verbinden(TA, ""); await warte(2500); const r = await antwort(a1, { t: "schmuck", ziel: "x" }, "schmuck"), s = await antwort(a1, { t: "splitterstein", id: "x" }, "splitterstein");
    check(JSON.stringify(et(a1)) === "[]" && r && r.text === "Das geht noch nicht." && s && /kennt man noch nicht/.test(s.text), "Anna in Riftmere 1: Etappen [], Schmuck und Splitternetz aus"); a1.ws.close(); }
  b.ws.close(); await warte(300);
} finally { srv.kill(); sb.close(); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
