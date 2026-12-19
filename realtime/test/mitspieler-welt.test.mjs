/*
 * Riftmere – sichtbare Ausrüstung der Mitspieler (Wort des Nutzers 11.12.): die „namen“-Meldung trägt je Held ang
 * (sichtbare Plätze: kopf, brust, beine, haende, fuesse, waffe, nebenhand). An- und Ausziehen melden die Mitspieler neu, nur bei Änderung.
 * Aufruf (im Ordner realtime, nach „node build.mjs“): node test/mitspieler-welt.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* Teil 1: die Auswahl der Plätze */
{ const datei = join(tmpdir(), `riftmere-mitspieler-${process.pid}.mjs`);
  await build({ stdin: { contents: 'export * from "./server/src/mitspieler";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
  const M = await import(datei); unlinkSync(datei);
  const s = M.sichtbarAngelegt({ waffe: "ritterschwert", nebenhand: "rundschild", hals: "kette_x", ring: "ring_x", kopf: "" });
  check(JSON.stringify(s) === JSON.stringify({ waffe: "ritterschwert", nebenhand: "rundschild" }), "nur sichtbare, belegte Plätze (ohne Hals, Ring und Leeres)");
  check(JSON.stringify(M.sichtbarAngelegt(undefined)) === "{}", "ohne Ausrüstung: leeres Feld");
  check(M.angSchluessel(s) !== M.angSchluessel({ waffe: "ritterschwert" }) && M.angSchluessel(s) === M.angSchluessel({ nebenhand: "rundschild", waffe: "ritterschwert" }), "Schlüssel ändert sich nur, wenn sich die Ausrüstung ändert"); }
/* Teil 2: in der Welt */
const A = "00000000-0000-0000-0000-00000000a001", B = "00000000-0000-0000-0000-00000000b002";
const TA = "tok_anna_" + "x".repeat(30), TB = "tok_benn_" + "x".repeat(30);
const NUTZER = { [TA]: A, [TB]: B }, NAME = { [A]: "Anna", [B]: "Ben" };
const held = (inv) => ({ geschlecht: "mann", frisur: "scheitel", bart: "ohne", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: inv });
const HELD = { [A]: held({ angelegt: { waffe: "ritterschwert", nebenhand: "rundschild" }, rucksack: [], v: 2 }), [B]: held({ angelegt: { waffe: "ritterschwert" }, rucksack: [], v: 2 }) };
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
  send(404, {}); }); }).listen(8994);
let srv, log = "";
function welt(token) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8993/?welt=1&ort=waldweg", { origin: "http://localhost:8765" }), s = { ws, inv: null, namen: [], warte: [] }; an(ws, s);
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "geraet" + String(token).slice(4, 8) })); fertig(s); }); }); }
function zone(token, lx, ly) { return new Promise((fertig) => { const ws = new WebSocket(`ws://localhost:8993/?kampf=welt_osthof&ort=welt_osthof&lx=${lx}&ly=${ly}`, { origin: "http://localhost:8765" }), s = { ws, inv: null, namen: [], warte: [] }; an(ws, s);
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "geraet" + String(token).slice(4, 8) })); fertig(s); }); }); }
function an(ws, s) { ws.on("close", (c, g) => { s.zu = c + " " + String(g); }); ws.on("message", (roh) => { const m = JSON.parse(String(roh)); if (m.t === "inventar") s.inv = m.inv; if (m.t === "namen") s.namen.push(m.liste); for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } }); }
const warte = (s, fn, ms = 5000) => new Promise((r) => { const t = setTimeout(() => r(null), ms); s.warte.push({ f: fn, r: (m) => { clearTimeout(t); r(m); } }); });
const sende = (s, m) => s.ws.send(JSON.stringify(m)), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const annaIn = (liste) => (liste || []).find((h) => h.name === "Anna");
try {
  srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8993", SUPABASE_URL: "http://localhost:8994", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
  srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8993);
  const annaW = await welt(TA); await warte(annaW, (m) => m.t === "inventar");
  const anna = await zone(TA, 70.5, 14.5); await schlaf(800);
  const ben = await zone(TB, 72.5, 14.5);
  const erst = (() => { const l = ben.namen.find((l) => annaIn(l) && annaIn(l).ang && annaIn(l).ang.nebenhand === "rundschild"); return l ? { liste: l } : null; })() || await warte(ben, (m) => m.t === "namen" && annaIn(m.liste) && annaIn(m.liste).ang && annaIn(m.liste).ang.nebenhand === "rundschild");
  check(Boolean(erst), "Ben sieht Annas Ausrüstung in der Namensmeldung: " + JSON.stringify(erst ? annaIn(erst.liste).ang : null));
  check(Boolean(erst) && annaIn(erst.liste).ang.waffe === "ritterschwert" && !("hals" in annaIn(erst.liste).ang), "Waffe und Schild dabei, nichts Unsichtbares");
  sende(annaW, { t: "pos", x: 0, y: 0, wx: 6500, wy: 6500 }); await schlaf(300);
  const vorher = ben.namen.length; sende(annaW, { t: "inv", tat: "ablegen", platz: "nebenhand" });
  const invNeu = await warte(annaW, (m) => m.t === "inventar", 3000); check(Boolean(invNeu) && !invNeu.inv.angelegt.nebenhand, "Anna hat den Schild abgelegt");
  const neu = await warte(ben, (m) => m.t === "namen" && annaIn(m.liste) && annaIn(m.liste).ang && !annaIn(m.liste).ang.nebenhand);
  check(Boolean(neu), "Anna legt den Schild ab: Ben bekommt die neue Ausrüstung gemeldet");
  await schlaf(1500); const danach = ben.namen.length - vorher;
  check(danach >= 1 && danach <= 2, `sparsam: nur bei Änderung neu gemeldet (${danach} Meldung(en) in 1,5 s)`);
} catch (e) { check(false, "Fehler: " + (e && e.message)); }
finally { if (srv) srv.kill(); sb.close(); process.exitCode = 0; }
if (f) console.log(log.split("\n").slice(-30).join("\n"));
console.log(f ? `\nMitspieler-Ausrüstung: ${f} FEHLER` : "\nMitspieler-Ausrüstung: alles in Ordnung"); process.exit(f ? 1 : 0);
