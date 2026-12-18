/* Echter Kampf gegen den echten Spielserver (realtime/server/dist), mit nachgebildetem Supabase wie realtime/test/kampf-v1-welt.test.mjs.
   Aufruf (aus godot/, Server gebaut: cd ../realtime && node build.mjs): GODOT=<Godot> node ci/kampf_mitschnitt.mjs <ausgabe.json> [region] [dauer_ms]
   Startet Server und Supabase-Nachbildung, dann die Godot-Szene ci/kampf_mitschnitt.tscn (Held greift an, bis zwei Gegner tot sind) und schreibt den Mitschnitt. */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import path from "node:path";
const AUS = path.resolve(process.argv[2] || "mitschnitt.json"), REGION = process.argv[3] || "waldweg", DAUER = process.argv[4] || "60000";
const ID = "00000000-0000-0000-0000-00000000a001", TOKEN = "tok_anna_" + "x".repeat(30);
const STELLE = { [ID]: { region: REGION, x: Number(process.env.X || 6536), y: Number(process.env.Y || 6583) } };
const HELD = { [ID]: { geschlecht: "mann", frisur: "scheitel", bart: "vollbart", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: process.env.WAFFE || "schwert", skill_geschick: Number(process.env.SKILL || 400), skill_staerke: Number(process.env.SKILL || 400), skill_fernkampf: 0, skill_magie: 0 } };
const wer = (url) => (url.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") return (req.headers.authorization || "").includes(TOKEN) ? send(200, { id: ID, is_anonymous: false }) : send(401, {});
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, STELLE[wer(req.url)] ? [STELLE[wer(req.url)]] : []);
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, { ok: true });
  if (req.url.startsWith("/rest/v1/")) return send(200, []);
  send(404, {}); }); }).listen(8799);
const log = []; const srv = spawn(process.execPath, ["../realtime/server/dist/server.js"], { env: { ...process.env, PORT: "8787", SUPABASE_URL: "http://localhost:8799", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "https://riftmere.de", BUCHUNG_RUHE_MS: "800", BUCHUNG_SPAETESTENS_MS: "3000" }, stdio: ["ignore", "pipe", "pipe"] });
srv.stdout.on("data", (d) => log.push(String(d))); srv.stderr.on("data", (d) => log.push(String(d)));
await new Promise((r) => setTimeout(r, 1500));
const g = spawn(process.env.GODOT, ["--headless", "--path", ".", "res://ci/kampf_mitschnitt.tscn"], { env: { ...process.env, TOKEN, REGION, DAUER_MS: DAUER, MITSCHNITT: AUS }, stdio: ["ignore", "pipe", "pipe"] });
g.stdout.on("data", (d) => process.stdout.write(String(d).split("\n").filter((z) => /HELD|ZIEL|TOT|MITSCHNITT|SCRIPT ERROR|Fehler|STATUS/.test(z)).join("\n") + ""));
g.stderr.on("data", (d) => { const s = String(d); if (/SCRIPT ERROR/.test(s)) process.stdout.write(s); });
await new Promise((r) => g.on("exit", r));
srv.kill(); sb.close();
if (process.env.SERVERLOG) console.log(log.join("").slice(-3000));
