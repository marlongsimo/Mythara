/* Gesamttest für Build 120 (Leitstelle 17.12.): echter Spielserver + Supabase-Nachbildung + Godot-Szene ci/gesamt_probe.tscn.
   Aufruf (aus godot/, Server gebaut: cd ../realtime && node build.mjs): GODOT=<Godot> node ci/gesamt_probe.mjs
   ALT=1 SERVER_JS=<alter server.js>: derselbe Ablauf gegen einen alten Server (Rückfallwege der App). */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import fs from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { createRequire } from "node:module";
const RT = new URL("../../realtime/", import.meta.url).pathname, req = createRequire(join(RT, "package.json"));
const tmp = join(tmpdir(), `riftmere-gesamt-${process.pid}.mjs`);
await req("esbuild").build({ stdin: { contents: 'export * from "./shared/bank"; export * from "./shared/kontor"; export * from "./shared/handwerk"; export * from "./shared/holz"; export * from "./shared/laeden";', resolveDir: RT, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: tmp, logLevel: "silent" });
const S = await import(tmp); fs.unlinkSync(tmp);
const REGION = "osthof", START = { x: 6480, y: 6440 };
const nah = (liste) => [...liste].sort((a, b) => Math.hypot(a.x - START.x, a.y - START.y) - Math.hypot(b.x - START.x, b.y - START.y))[0];
const bank = nah([...(S.BANKSCHALTER || []), ...(S.BANKIERS || [])]), kontor = nah(S.KONTORE || []), baum = nah(S.HOLZBAEUME || []);
const werk = (S.WERKSTAETTEN || []).find((w) => w.id === "werkbank_osthof") || nah(S.WERKSTAETTEN || []);
const ZIELE = { npcs: ["fenna", "odo", "wenzel"], ziele: [
  { ziel: { art: "laden", id: "waffen" }, dann: null, stand: [START.x, START.y], erwarte: [] },
  kontor && { ziel: { art: "kontor", id: kontor.id }, dann: null, stand: [kontor.x, kontor.y], erwarte: [], ab_ok: true }, /* Kontore liegen in Sandwaage/Steinhag: von hier aus „Der Weg ist versperrt.“ ist eine richtige Antwort */
  bank && { ziel: { art: "bank", id: bank.id }, dann: null, stand: [bank.x, bank.y], erwarte: [] },
  werk && { ziel: { art: "station", id: werk.id }, dann: null, stand: [werk.x, werk.y], erwarte: [] },
  baum && { ziel: { art: "sammel", id: baum.id }, dann: { t: "holz", tat: "start", id: baum.id }, stand: [baum.x, baum.y], erwarte: ["holz", "sammeln", "inventar"] },
].filter(Boolean) };
console.log("ZIELE", JSON.stringify(ZIELE.ziele.map((z) => z.ziel)));
const ID = "00000000-0000-0000-0000-00000000a001", TOKEN = "tok_anna_" + "x".repeat(30);
const HELD = { geschlecht: "mann", frisur: "scheitel", bart: "vollbart", haarfarbe: "dunkelbraun", hautfarbe: "mittel", waffe: "schwert", skill_geschick: 400, skill_staerke: 400, skill_fernkampf: 0, skill_magie: 0,
  inventar: { v: 3, angelegt: { waffe: "schwert", ring: "ring_waage" }, angelegtD: {}, rucksack: [{ g: "axt", n: 1 }] }, quests: {}, questpunkte: 0, created_at: "2026-01-01T00:00:00Z" };
const wer = (url) => (url.match(/user_id=eq\.([0-9a-f-]+)/) || [])[1];
const sb = createServer((rq, res) => { let b = ""; rq.on("data", (c) => (b += c)); rq.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (rq.url === "/auth/v1/user") return (rq.headers.authorization || "").includes(TOKEN) ? send(200, { id: ID, is_anonymous: false }) : send(401, {});
  if (rq.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(rq.url) === ID ? [{ user_id: ID }] : []);
  if (rq.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (rq.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, [{ region: REGION, x: START.x, y: START.y }]);
  if (rq.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: "Anna" }]);
  if (rq.url.startsWith("/rest/v1/rpg_held?")) return send(200, [HELD]);
  if (rq.url.startsWith("/rest/v1/rpc/")) return send(200, { ok: true });
  if (rq.url.startsWith("/rest/v1/")) return send(200, []);
  send(404, {}); }); }).listen(8799);
const steuer = join(tmpdir(), `app_steuerung_${process.pid}.json`);
fs.writeFileSync(steuer, JSON.stringify({ wartung: { text: "Kurze Wartung – gleich geht es weiter. | Short maintenance.", bis: "2030-01-01T18:00:00+01:00" }, version: { min: 100, empfohlen: 121, store: { ios: "https://apps.apple.com/app/id1", android: "https://play.google.com/store/apps/details?id=x" } }, hinweis: "Neu: Probe | New: probe" }));
const log = []; const srv = spawn(process.execPath, [process.env.SERVER_JS || "../realtime/server/dist/server.js"], { env: { ...process.env, PORT: "8787", SUPABASE_URL: "http://localhost:8799", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "https://riftmere.de", APP_STEUERUNG: steuer, BUCHUNG_RUHE_MS: "800", BUCHUNG_SPAETESTENS_MS: "3000" }, stdio: ["ignore", "pipe", "pipe"] });
srv.stdout.on("data", (d) => log.push(String(d))); srv.stderr.on("data", (d) => log.push(String(d)));
await new Promise((r) => setTimeout(r, 1500));
const g = spawn(process.env.GODOT, ["--headless", "--path", ".", process.env.SZENE || "res://ci/gesamt_probe.tscn"], { env: { ...process.env, TOKEN, REGION, ZIELE: JSON.stringify(ZIELE) }, stdio: ["ignore", "pipe", "pipe"] });
g.stdout.on("data", (d) => process.stdout.write(String(d).split("\n").filter((z) => /  ok  |FEHLER|GESAMT|SCRIPT ERROR|empfangen|Dauer|CHAT/.test(z)).map((z) => z + "\n").join("")));
g.stderr.on("data", (d) => { const s = String(d); if (/SCRIPT ERROR|Parse Error/.test(s)) process.stdout.write(s); });
const code = await new Promise((r) => g.on("exit", r));
srv.kill(); sb.close(); fs.unlinkSync(steuer);
if (process.env.SERVERLOG) console.log(log.join("").slice(-4000));
process.exit(code ?? 1);
