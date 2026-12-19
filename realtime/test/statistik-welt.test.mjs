/*
 * Riftmere – Spielerstatistik (#217) mit dem echten Spielserver und nachgebildeter Supabase:
 * Anna (Konto) und ein Gast melden sich an, beide schicken ihre Ladezeit; der Server bucht gebündelt (STAT_FLUSH_MS verkürzt) über rpg_stat_buchen:
 * aktiv/konto und aktiv/gast, zwei Ladezeiten, eine Spielerzeile unter Pseudonym (nicht die Konto-Kennung). Eine zweite Ladezeit je Verbindung zählt nicht.
 * Aufruf: node test/statistik-welt.test.mjs   (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000c217", TA = "tok_anna_" + "x".repeat(30), BUCHUNGEN = [];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "") === "Bearer " + TA ? send(200, { id: A, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege") || req.url.startsWith("/rest/v1/rpg_echtzeit_position") || req.url.startsWith("/rest/v1/rpg_update?")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "frau", frisur: "bob", bart: "ohne", haarfarbe: "schwarz", hautfarbe: "hell", waffe: "schwert", quests: {}, inventar: { angelegt: {}, rucksack: [], v: 2 } }]);
  if (req.url === "/rest/v1/rpc/rpg_stat_buchen") { BUCHUNGEN.push(JSON.parse(b).p); return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8916);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8915", SUPABASE_URL: "http://localhost:8916", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "0", STAT_SALZ: "nur-fuer-den-test", STAT_FLUSH_MS: "1500" } });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8915);
function verbinden(token) { return new Promise((ok) => { const ws = new WebSocket("ws://localhost:8915/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, ich: null };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); if (m.t === "ich") s.ich = m; }); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test" })); ok(s); }); }); }
const warte = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
try {
  const anna = await verbinden(TA), gast = await verbinden("");
  check(await warte(() => anna.ich && gast.ich), "Anna (Konto) und ein Gast sind angemeldet");
  anna.ws.send(JSON.stringify({ t: "ladezeit", verbindung: 1400, figur: 8000, bereit: 10500, geraet: "handy" })); anna.ws.send(JSON.stringify({ t: "ladezeit", verbindung: 1, figur: 1, bereit: 1, geraet: "handy" }));
  gast.ws.send(JSON.stringify({ t: "ladezeit", verbindung: 2000, figur: 12000, bereit: 16000, geraet: "rechner" }));
  await new Promise((r) => setTimeout(r, 1200)); anna.ws.close(); gast.ws.close();
  check(await warte(() => BUCHUNGEN.some((b) => b.spieler.length)), "der Server bucht gebündelt (rpg_stat_buchen)");
  const alle = { tag: BUCHUNGEN.flatMap((b) => b.tag), spieler: BUCHUNGEN.flatMap((b) => b.spieler), ladezeit: BUCHUNGEN.flatMap((b) => b.ladezeit) };
  const z = (k) => alle.tag.filter((x) => x.art === "aktiv" && x.schluessel === k).reduce((s, x) => s + x.anzahl, 0);
  check(z("konto") === 1 && z("gast") === 1, `aktiv: ein Konto, ein Gast (${z("konto")}/${z("gast")})`);
  check(alle.ladezeit.length === 2 && alle.ladezeit.some((l) => l.geraet === "handy" && l.figur === 8000) && alle.ladezeit.some((l) => l.geraet === "rechner" && l.bereit === 16000), "zwei Ladezeiten (je Verbindung nur die erste)");
  const sp = alle.spieler; check(sp.length >= 1 && sp.every((x) => /^[0-9a-f]{64}$/.test(x.pseudo)) && !JSON.stringify(BUCHUNGEN).includes(A) && !JSON.stringify(BUCHUNGEN).includes("Anna"), "Spielerzeile unter Pseudonym – weder Konto-Kennung noch Name in den Daten");
  check(sp.reduce((s, x) => s + x.sekunden, 0) >= 1 && sp.some((x) => x.geraet === "handy"), "Spielzeit und Gerät der Sitzung gebucht");
} catch (e) { console.error(e); f++; }
finally { srv.kill(); sb.close(); }
if (f) console.log(log.slice(-1500));
console.log(f ? `\nSpielerstatistik im Server: ${f} FEHLER` : "\nSpielerstatistik im Server: alles in Ordnung"); process.exit(f ? 1 : 0);
