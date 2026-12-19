/*
 * Riftmere – eigener Spielstand der Admin-Welt, Ende zu Ende (Migration 061; server/src/adminstand.ts, adminvoreinstellung.ts).
 * Echter Spielserver gegen eine mitschreibende Ersatz-Datenbank: Admin wählt Voreinstellungen und setzt Werte nur in Riftmere Admin;
 * Gegenprobe: das echte Konto (rpg_held, Inventar, Quests, Skills …) wird dabei weder geschrieben noch – bis auf Aussehen/Startwaffe – gelesen;
 * Im separaten Prozess für Riftmere 1 hat derselbe Admin seinen echten Stand und keinen Zugriff auf admin_stand.
 * Eine unberechtigte Admin-Wahl wird auf beiden Servern abgelehnt.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/admin-spielstand-welt.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
const orte = join(tmpdir(), `riftmere-orte-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { LAEDEN } from "./shared/laeden"; export { BANKSCHALTER } from "./shared/bank";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: orte, logLevel: "error" });
const { LAEDEN, BANKSCHALTER } = await import(orte);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000a061", B = "00000000-0000-0000-0000-00000000b061", TA = "tok_anna_" + "x".repeat(30), TB = "tok_ben__" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B };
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
  send(200, []); }); }).listen(8961);
// Positionen nur im Testprozess vorgeben, wie beim Lauf über test/parallel.mjs.
const starten = (welt) => spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, POSITION_APP: "1", WELT: welt, WELT_NAME: welt, PORT: "8962", SUPABASE_URL: "http://localhost:8961", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
let srvLog = "";
function prozess(welt) {
  const kind = starten(welt);
  for (const stream of [kind.stdout, kind.stderr]) stream.on("data", d => { srvLog += d; });
  return kind;
}
let srv = prozess("admin");
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const verbinden = (token, wahl) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8962/?welt=1&ort=waldmark" + (wahl ? "&weltid=" + wahl : ""), { origin: "http://localhost:8765" }), x = { ws, alle: [] };
  x.ende = new Promise(resolve => ws.once("close", resolve));
  ws.on("message", (r) => x.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(x); }); });
async function abgelehnt(token, wahl, text) {
  const x = await verbinden(token, wahl);
  const code = await Promise.race([x.ende, warte(3000).then(() => null)]);
  check(code === 4403 && !x.alle.some(m => ["ich", "weltid", "inventar", "admin_stand"].includes(m.t)), text + " (Code " + code + ")");
  x.ws.close();
}
const frage = async (x, m) => { const vor = x.alle.length; x.ws.send(JSON.stringify({ t: "admin_stand", ...m })); for (let i = 0; i < 30; i++) { await warte(100); const a = x.alle.slice(vor).find((n) => n.t === "admin_stand"); if (a) return a; } return null; };
const inv = (x) => [...x.alle].reverse().find((m) => m.t === "inventar");
/** Zugriffe aufs echte Konto von Anna (A): alles mit ihrer echten Kennung außer Anmeldung, Admin-Liste, Profil und dem einmaligen Aussehen-Lesen */
const echtAnna = (von) => log.slice(von).filter((l) => (l.url.includes(A) || l.body.includes(A)) && !l.url.startsWith("/rest/v1/rpg_admin_stand") && !l.url.startsWith("/rest/v1/rpg_admins") && !l.url.startsWith("/rest/v1/rpg_profiles") && !(l.url.includes("select=geschlecht") && l.methode === "GET"));
await warte(1300);
try {
  console.log("\nAdmin in Riftmere Admin: eigener Spielstand");
  const start = log.length; let a = await verbinden(TA, "admin"); await warte(2500);
  check((a.alle.find((m) => m.t === "weltid") || {}).id === "admin", "Anna (Admin) ist in Riftmere Admin");
  let r = await frage(a, { tat: "lesen" }); check(r && r.ok && r.stand.voreinstellung === "frisch" && r.stand.skills.geschick === 1 && r.stand.quests.fertig === 0, "erster Besuch: frischer eigener Stand (Stufe 1, keine Quests)");
  r = await frage(a, { tat: "voreinstellung", name: "max" }); check(r && r.ok && r.neuLaden && Object.values(r.stand.skills).every((l) => l === 100) && r.stand.splitter === 1000000 && r.stand.bank >= 100, `Voreinstellung „max“: alle Skills 100, 1.000.000 Splitter, ${r && r.stand.bank} Ausrüstungsteile in der Bank`);
  r = await frage(a, { tat: "skill", skill: "magie", level: 55 }); check(r && r.ok && r.stand.skills.magie === 55, "Einzelwert: Magie auf 55");
  r = await frage(a, { tat: "skill", skill: "bergbau", level: 12 }); check(r && r.ok && r.stand.berufe.bergbau === 12, "Einzelwert: Beruf Bergbau auf 12");
  r = await frage(a, { tat: "merker", id: "splitterstein_kielmund", an: true }); check(r && r.ok && r.stand.merker.includes("splitterstein_kielmund"), "Merker setzen (Splitterstein Kielmund gebunden)");
  r = await frage(a, { tat: "alleQuests", stand: "fertig" }); check(r && r.ok && r.stand.quests.fertig === r.stand.quests.gesamt && r.stand.quests.gesamt > 10, `alle Quests fertig (${r && r.stand.quests.fertig})`);
  r = await frage(a, { tat: "skill", skill: "gibtsnicht", level: 5 }); check(r && !r.ok, "unbekannter Skill: abgelehnt");
  a.ws.close(); await warte(1500); a = await verbinden(TA, "admin"); await warte(2500);
  { const i = inv(a), rs = JSON.stringify(i || {}); check(i && rs.includes("splitter") && rs.includes("1000000"), "neu angemeldet: Inventar kommt aus dem Admin-Stand (1.000.000 Splitter)"); }
  check(echtAnna(start).length === 0, `Gegenprobe: kein Zugriff aufs echte Konto während Riftmere Admin (${echtAnna(start).map((l) => l.methode + " " + l.url.slice(0, 60)).join(" | ") || "keiner"})`);
  console.log("\nGegenprobe: Laden, Bank, Handel, Gründer-Pet in Riftmere Admin");
  { const L = Object.values(LAEDEN).find((l) => l.waren && l.waren.length && l.x !== undefined), w = L.waren[0], B = BANKSCHALTER[0], vor = a.alle.length, start2 = log.length;
    const zahl = (txt, g) => (txt.match(new RegExp('"' + g + '"', "g")) || []).length, vorher = JSON.stringify((inv(a) || {}).inv || {});
    a.ws.send(JSON.stringify({ t: "pos", x: 1, y: 1, wx: L.x, wy: L.y })); await warte(300); a.ws.send(JSON.stringify({ t: "kaufen", laden: L.id, g: w.g })); await warte(900);
    const nachher = JSON.stringify((inv(a) || {}).inv || {}), gekauft = zahl(nachher, w.g) > zahl(vorher, w.g) && nachher !== vorher;
    const bankSplitter = () => (inv(a)?.inv?.bank ?? []).reduce((summe, [g, n]) => summe + (g === "splitter" ? n : 0), 0);
    const bankVorher = bankSplitter();
    a.ws.send(JSON.stringify({ t: "pos", x: 1, y: 1, wx: B.x, wy: B.y })); await warte(300); a.ws.send(JSON.stringify({ t: "bank", tat: "ein", g: "splitter", menge: 1000 })); await warte(900);
    check(gekauft, `Laden in Riftmere Admin: ${w.g} bei ${L.name} gekauft (bezahlt aus dem Admin-Stand)`);
    check(bankSplitter() === bankVorher + 1000, "Bank in Riftmere Admin: 1.000 Splitter eingezahlt");
    check(!a.alle.slice(vor).some((m) => m.t === "pet" && m.tat === "fund"), "kein Gründer-Pet aus der Admin-Welt");
    check(echtAnna(start2).length === 0 && !log.slice(start2).some((l) => l.url.includes("rpg_held_inventar_setzen") && l.body.includes(A)), "Gegenprobe: Laden und Bank schreiben nichts ins echte Konto"); }
  a.ws.close(); await warte(2600);
  check(adminStand.has(A) && adminStand.get(A).voreinstellung === "max" && !adminStand.has("admin:" + A) && !/Admin-Stand sichern/.test(srvLog), "gesichert in rpg_admin_stand unter der echten Kennung (ohne Fehler)");
  await abgelehnt(TA, "", "Adminprozess lehnt Anmeldung ohne explizite Admin-Wahl ab");
  await abgelehnt(TB, "admin", "Kein Adminrecht, kein Rückfall auf Riftmere 1");
  check(!log.some(l => l.methode !== "GET" && !l.url.startsWith("/rest/v1/rpg_admin_stand?on_conflict=")), "Adminprozess schreibt nur den Admin-Spielstand");
  if (srv.exitCode !== null || srv.signalCode !== null) throw Error("Adminserver vorzeitig beendet: " + srvLog.slice(-800));
  const beendet = new Promise(resolve => srv.once("exit", resolve));
  srv.kill();
  await beendet;
  srv = prozess("beta");
  await warte(1300);
  console.log("\nDerselbe Admin in Riftmere 1, und ein Nicht-Admin");
  const a1 = await verbinden(TA, ""); await warte(2500);
  check((a1.alle.find((m) => m.t === "weltid") || {}).id === "beta" && !JSON.stringify(inv(a1) || {}).includes("1000000"), "Anna in Riftmere 1: ihr echter Stand (keine Admin-Splitter)");
  r = await frage(a1, { tat: "voreinstellung", name: "max" }); check(r && !r.ok && !r.stand, "Anna in Riftmere 1: admin_stand abgelehnt");
  await abgelehnt(TB, "admin", "Auch der reguläre Server lehnt die unberechtigte Admin-Wahl ab");
  const b = await verbinden(TB, ""); await warte(2500); r = await frage(b, { tat: "lesen" });
  { const ichB = (b.alle.find((m) => m.t === "ich") || {}).id; /* Handel: Anna (Riftmere 1) ↔ Ben (Riftmere 1) geht – Anna aus der Admin-Welt wäre „nicht hier“ (film.test) */ void ichB; } check((b.alle.find((m) => m.t === "weltid") || {}).id === "beta" && r && !r.ok, "Ben (kein Admin): explizite Anmeldung in Riftmere 1, admin_stand abgelehnt");
  check(!/Admin-Weiche: blockiert/.test(srvLog), "die Weiche musste nichts blockieren (alle Zugriffe bekannt)");
  a1.ws.close(); b.ws.close(); await warte(500);
} finally { srv.kill(); sb.close(); }
if (/Admin-Weiche: blockiert/.test(srvLog)) console.log(srvLog.split("\n").filter((l) => /blockiert/.test(l)).slice(0, 5).join("\n"));
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
