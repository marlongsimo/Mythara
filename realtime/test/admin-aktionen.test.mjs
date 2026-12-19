/*
 * Riftmere – Admin-Werkzeuge (Wunsch des Nutzers 17.12.): Liste und Ausführung vom Server (shared/adminaktionen.ts, server/src/welt.ts).
 * Teil 1 ohne Server: „Ladungen auffüllen“ füllt die angelegte ladbare Waffe, den Wegstein und jeden Reise-Schmuck (angelegt, Rucksack, Bank).
 * Teil 2 mit dem Spielserver: nur Admins in Riftmere Admin bekommen die Liste und dürfen ausführen.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/admin-aktionen.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
const orte = join(tmpdir(), `riftmere-orte-akt-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { LAEDEN } from "./shared/laeden"; export { BANKSCHALTER } from "./shared/bank";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: orte, logLevel: "error" });
const { LAEDEN, BANKSCHALTER } = await import(orte);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a071", B = "00000000-0000-0000-0000-00000000b071", TA = "tok_anna_" + "x".repeat(30), TB = "tok_ben__" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B };
const log = [], adminStand = new Map(), wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(o === null ? "" : JSON.stringify(o)); };
  log.push({ url: req.url, methode: req.method, body: b, t: Date.now() });
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false, created_at: "2026-01-01T00:00:00Z" }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(req.url) === A ? [{ user_id: A }] : []);
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: wer(req.url) === A ? "Anna" : "Ben" }]);
  if (req.url.startsWith("/rest/v1/rpg_admin_stand?user_id")) { const s = adminStand.get(wer(req.url)); return send(200, s ? [{ stand: s }] : []); }
  if (req.url.startsWith("/rest/v1/rpg_admin_stand?on_conflict")) { const o = JSON.parse(b); adminStand.set(o.user_id, o.stand); res.writeHead(201); return res.end(); }
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "frau", frisur: "kurz", bart: "ohne", haarfarbe: "grau", hautfarbe: "hell", waffe: "schwert", inventar: null, quests: {}, questpunkte: 0, skill_geschick: 0, skill_staerke: 0, skill_fernkampf: 0, skill_magie: 0, skill_lp: 0, skill_defense: 0, created_at: "2026-01-01T00:00:00Z" }]);
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(200, []); }); }).listen(8901);
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8902", SUPABASE_URL: "http://localhost:8901", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
let srvLog = ""; srv.stdout.on("data", (d) => (srvLog += d)); srv.stderr.on("data", (d) => (srvLog += d));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const verbinden = (token, wahl) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8902/?welt=1&ort=waldmark" + (wahl ? "&weltid=" + wahl : ""), { origin: "http://localhost:8765" }), x = { ws, alle: [] };
  ws.on("message", (r) => x.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(x); }); });
const frage = async (x, m) => { const vor = x.alle.length; x.ws.send(JSON.stringify({ t: "admin_stand", ...m })); for (let i = 0; i < 30; i++) { await warte(100); const a = x.alle.slice(vor).find((n) => n.t === "admin_stand"); if (a) return a; } return null; };
const inv = (x) => [...x.alle].reverse().find((m) => m.t === "inventar");
/** Zugriffe aufs echte Konto von Anna (A): alles mit ihrer echten Kennung außer Anmeldung, Admin-Liste, Profil und dem einmaligen Aussehen-Lesen */
const echtAnna = (von) => log.slice(von).filter((l) => (l.url.includes(A) || l.body.includes(A)) && !l.url.startsWith("/rest/v1/rpg_admin_stand") && !l.url.startsWith("/rest/v1/rpg_admins") && !l.url.startsWith("/rest/v1/rpg_profiles") && !(l.url.includes("select=geschlecht") && l.methode === "GET"));
/* ───── Teil 1: das Auffüllen am Inventar ───── */
const invDatei = join(tmpdir(), `riftmere-akt-inv-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as I from "./server/src/inventar.ts"; export { ADMIN_AKTIONEN } from "./shared/adminaktionen.ts"; export { WAFFE_LADUNG_MAX, LADUNG_MAX } from "./shared/splitterbinden.ts"; export * as SM from "./shared/schmuck.ts";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: invDatei, logLevel: "error" });
const { I, ADMIN_AKTIONEN, WAFFE_LADUNG_MAX, LADUNG_MAX, SM } = await import(invDatei);
console.log("\nLadungen auffüllen (am Inventar)");
check(ADMIN_AKTIONEN.some((a) => a.id === "ladungen_auffuellen" && a.name && a.kategorie), "Liste enthält „Ladungen auffüllen“ (id, name, kategorie)");
{ const DB = {}, isb = async (p) => (p.startsWith("/rest/v1/rpg_held?") ? [DB.u] : null);
  DB.u = { waffe: "schwert", quests: {}, inventar: { v: 3, merker: ["reise_leer"], angelegt: { waffe: "wuestenwind", hals: "amulett_der_wacht" }, rucksack: [{ g: "ring_waage", n: 1, d: { reise: 2 } }, "hafenanhaenger", { g: "wegstein", n: 1 }], bank: [["hafenanhaenger", 1]], ladungen: { wegstein: 3 } } };
  await I.inventarLaden(isb, "u"); const was = I.ladungenAuffuellen(isb, "u"), inv = I.inventarVon("u");
  check(inv.angelegtD.waffe.ladungen === WAFFE_LADUNG_MAX, `Wüstenwind (Spezial) auf ${WAFFE_LADUNG_MAX} Ladungen`);
  check(inv.ladungen.wegstein === LADUNG_MAX, `Wegstein auf ${LADUNG_MAX}`);
  check(SM.reiseRest("amulett_der_wacht", inv.angelegtD.hals) === 5 && SM.reiseRest("ring_waage", inv.rucksack[0].d) === 5 && SM.reiseRest("hafenanhaenger", inv.rucksack[1].d) === 5 && SM.reiseRest("hafenanhaenger", inv.bank[0][2]) === 5, "Reise-Schmuck angelegt, im Rucksack und in der Bank voll");
  check(was.length === 3 && was.some((t) => /Reise-Schmuck: 4/.test(t)), `Meldung nennt alles (${was.join(" | ")})`);
  check(I.ladungenAuffuellen(isb, "u").length === 0, "zweimal: schon alles voll, nichts zu melden"); }
{ const DB = { v: { waffe: "schwert", quests: {}, inventar: { v: 3, merker: ["reise_leer"], angelegt: { waffe: "schwert" }, rucksack: [] } } }, isb = async (p) => (p.startsWith("/rest/v1/rpg_held?") ? [DB.v] : null);
  await I.inventarLaden(isb, "v"); check(I.ladungenAuffuellen(isb, "v").length === 0 && !(I.inventarVon("v").angelegtD || {}).waffe, "gewöhnliches Schwert (nicht ladbar) bleibt ungeladen"); }

/* ───── Teil 2: nur Admins in Riftmere Admin ───── */
const aktion = async (x, m) => { const vor = x.alle.length; x.ws.send(JSON.stringify(m)); for (let i = 0; i < 30; i++) { await warte(100); const a = x.alle.slice(vor).find((n) => n.t === m.t); if (a) return a; } return null; };
await warte(1300);
try {
  console.log("\nMit dem Spielserver");
  const a = await verbinden(TA, "admin"); await warte(2500);
  let r = await aktion(a, { t: "admin_aktionen" }); check(r && r.ok && Array.isArray(r.liste) && r.liste.some((x) => x.id === "ladungen_auffuellen" && x.name && x.kategorie), "Admin in Riftmere Admin: Liste kommt vom Server");
  r = await aktion(a, { t: "admin_aktion", id: "ladungen_auffuellen" }); check(r && r.ok && r.id === "ladungen_auffuellen" && typeof r.text === "string", `ausführen: ok („${r && r.text}“)`);
  r = await aktion(a, { t: "admin_aktion", id: "gibtsnicht" }); check(r && !r.ok, "unbekanntes Werkzeug: abgelehnt");
  { const vor = a.alle.length; r = await aktion(a, { t: "admin_aktion", id: "fenster_probe" }); await warte(300); const f = a.alle.slice(vor).find((m) => m.t === "fenster" && m.id === "probe");
    check(r && r.ok && f && Array.isArray(f.teile) && f.teile.some((b) => b.art === "liste"), "Werkzeug „Server-Fenster ausprobieren“: der Server schickt das Fenster");
    const vor2 = a.alle.length; a.ws.send(JSON.stringify({ t: "fenster", id: "probe", knopf: "ok", werte: { menge: 5, wahl: "a" } })); await warte(400);
    check(a.alle.slice(vor2).some((m) => m.t === "chat" && /Fenster: ok/.test(m.text) && /"menge":5/.test(m.text)), "Knopf der App kommt beim Server an (mit Werten)"); }
  const a1 = await verbinden(TA, ""); await warte(2500);
  r = await aktion(a1, { t: "admin_aktion", id: "ladungen_auffuellen" }); check(r && !r.ok, "derselbe Admin in Riftmere 1: abgelehnt");
  const abgewiesen = await verbinden(TB, "admin");
  const code = await Promise.race([new Promise(resolve => abgewiesen.ws.once("close", resolve)), warte(5000).then(() => null)]);
  check(code === 4403 && !abgewiesen.alle.some(m => ["ich", "weltid", "inventar", "admin_aktionen"].includes(m.t)),
    "Nicht-Admin: Adminwahl abgelehnt, keine Sitzung in Riftmere 1");
  abgewiesen.ws.close();
  const b = await verbinden(TB, ""); await warte(2500);
  r = await aktion(b, { t: "admin_aktionen" }); check(r && !r.ok && !r.liste, "Nicht-Admin: keine Liste");
  a.ws.close(); a1.ws.close(); b.ws.close(); await warte(500);
} finally { srv.kill(); sb.close(); }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
