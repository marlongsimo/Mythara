/*
 * Riftmere – Sicherheitsprüfung 16.12. (Speichern): Schlägt das Speichern des Inventars fehl, versucht der Server es wieder, bis es klappt; Schreibvorgänge
 * eines Kontos laufen der Reihe nach, ein langsamer älterer Stand überschreibt keinen neueren. Echter Spielserver (localhost:8890), nachgebildete Supabase
 * (localhost:8889), die die ersten Speicherversuche ablehnt bzw. verzögert. Aufruf (nach node build.mjs): node test/speichern-sicher.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const WebSocket = createRequire(import.meta.url)("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a0b1", TOK = "tok_anna_" + "x".repeat(30), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const HELD = { geschlecht: "mann", frisur: "scheitel", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", quests: { die_gesperrte_strasse: { s: "fertig" } },
  inventar: { angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: [{ g: "splitter", n: 100 }], v: 2 } };
let ablehnen = 0, langsam = 0; const DB = []; /* was in der Datenbank landet, in der Reihenfolge des Schreibens */
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", async () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return send(200, { id: A, is_anonymous: false });
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [HELD]);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b);
    if (ablehnen > 0) { ablehnen--; return send(500, { message: "Datenbank weg" }); }
    if (langsam > 0) { langsam--; await schlaf(1500); } DB.push(JSON.stringify(a.p_inventar.angelegt)); HELD.inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/")) return send(200, []);
  send(404, {}); }); }).listen(8889);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8890", SUPABASE_URL: "http://localhost:8889", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", SPEICHERN_PAUSE_MS: "300" }, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8890);
const ws = new WebSocket("ws://localhost:8890/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }); let inv = null;
ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "inventar") inv = m.inv; });
await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ t: "anmeldung", token: TOK, geraet: "test-annaxxxx" })); await schlaf(1500);
try {
  /* 1. zwei Fehlschläge, dann klappt es */
  ablehnen = 2; ws.send(JSON.stringify({ t: "inv", tat: "ablegen", platz: "nebenhand" })); await schlaf(1500 + 300 + 600 + 1200);
  check(/Versuch 2/.test(log) && DB.length >= 1 && !JSON.parse(DB[DB.length - 1]).nebenhand, `nach 2 Fehlschlägen gespeichert (Versuche im Protokoll, ${DB.length} Schreibvorgang)`);
  /* 2. der Reihe nach: der erste (langsame) Stand darf den zweiten nicht überschreiben */
  langsam = 1; ws.send(JSON.stringify({ t: "inv", tat: "ablegen", platz: "waffe" })); await schlaf(1700); /* erstes Speichern läuft (langsam) */
  const fach = (inv.rucksack || []).findIndex((x) => (typeof x === "string" ? x : x && x.g) === "ritterschwert"); ws.send(JSON.stringify({ t: "inv", tat: "anlegen", fach })); await schlaf(1700 + 2000);
  check(JSON.parse(DB[DB.length - 1]).waffe === "ritterschwert" && JSON.stringify(HELD.inventar.angelegt).includes("ritterschwert"), `der neueste Stand liegt zuletzt in der Datenbank (${DB.slice(-2).join(" → ")})`);
} catch (e) { check(false, "Ausnahme: " + (e && e.stack || e)); }
ws.close(); srv.kill(); sb.close(); if (f) console.log(log.split("\n").slice(-15).join("\n"));
console.log(f ? `\nSpeichern: ${f} FEHLER` : "\nSpeichern: alles in Ordnung"); process.exit(f ? 1 : 0);
