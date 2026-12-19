/*
 * Riftmere – Update-Ablauf (#209) Ende zu Ende mit dem echten Spielserver (Uhr vorgespult über test/tod-uhr.cjs), nachgebildete Supabase.
 *  – POST /update nur mit Schlüssel (UPDATE_SCHLUESSEL), Zeitpunkt in der Datenbank (rpg_update_setzen, Migration 054), GET /update zeigt ihn
 *  – Anna und Bert handeln gerade: 15 min vorher Countdown, Erinnerungen 10/5/1, ab 10 min Sperre; beim Zeitpunkt „live“, Handel abgebrochen, Trennen mit 4503
 *  – wer sich danach anmeldet, wird mit „laeuft“ abgewiesen; ein neuer Server nach dem Zeitpunkt (der neue Stand) räumt den Plan ab
 * Aufruf: node test/update-welt.test.mjs   (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { writeFileSync, unlinkSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000f001", B = "00000000-0000-0000-0000-00000000f002", S = "00000000-0000-0000-0000-00000000f003", TA = "tok_anna_" + "x".repeat(30), TB = "tok_bert_" + "x".repeat(30), TS = "tok_spae_" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B, [TS]: S }, NAME = { [A]: "Anna", [B]: "Bert", [S]: "Spät" };
const held = () => ({ geschlecht: "frau", frisur: "bob", bart: "ohne", haarfarbe: "schwarz", hautfarbe: "hell", waffe: "schwert", quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: { angelegt: { waffe: "ritterschwert" }, rucksack: [{ g: "splitter", n: 50 }, "apfel"], v: 2 } });
const HELD = { [A]: held(), [B]: held(), [S]: held() }, PLAN = { um: null, text: null }, PLAN_AUFRUFE = [];
const UHR = join(tmpdir(), `riftmere-update-uhr-${process.pid}`), vorspulen = (ms) => writeFileSync(UHR, String(ms)); vorspulen(0);
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: NAME[wer(req.url)] }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held") || req.url.startsWith("/rest/v1/rpg_echtzeit_siege") || req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url.startsWith("/rest/v1/rpg_update?")) return send(200, [{ ...PLAN }]);
  if (req.url === "/rest/v1/rpc/rpg_update_setzen") { const a = JSON.parse(b); PLAN.um = a.p_um; PLAN.text = a.p_text; PLAN_AUFRUFE.push(a); return send(200, true); }
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8914);
const env = { ...process.env, PORT: "8913", SUPABASE_URL: "http://localhost:8914", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "0", UPDATE_SCHLUESSEL: "geheim_nur_fuer_den_test",
  TOD_UHR: UHR, NODE_OPTIONS: `--require ${new URL("./tod-uhr.cjs", import.meta.url).pathname}` };
let log = "", srv = null; const starten = async () => { srv = spawn(process.execPath, ["server/dist/server.js"], { env }); srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, env.PORT); };
const http = async (method, body, schluessel) => { const r = await fetch("http://localhost:8913/update", { method, headers: { "content-type": "application/json", ...(schluessel ? { authorization: "Bearer " + schluessel } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { code: r.status, j: await r.json() }; };
function spieler(token) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8913/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, inv: null, alle: [], warte: [], zu: null };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "inventar") s.inv = m.inv; for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } });
  ws.on("close", (code, grund) => { s.zu = { code, grund: String(grund) }; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(s); }); }); }
const warte = (s, fn, ms = 6000) => new Promise((r) => { const t = setTimeout(() => r(null), ms); s.warte.push({ f: fn, r: (x) => { clearTimeout(t); r(x); } }); });
const sende = (s, m) => { if (s.ws.readyState === 1) s.ws.send(JSON.stringify(m)); }, wach = (...l) => { for (const s of l) sende(s, { t: "pos", x: 0, y: 0, wx: 6440, wy: 6440 }); } /* sonst meldet der Server nach 5½ min Ruhe ab – die Uhr springt */, schlaf = (ms) => new Promise((r) => setTimeout(r, ms)), MIN = 60000;
try {
  await starten();
  { const r = await http("GET"); check(r.code === 200 && r.j.plan === null && !r.j.sperre, "GET /update: kein Plan"); }
  { const r = await http("POST", { um: "19:00" }); check(r.code === 401, "POST ohne Schlüssel: abgelehnt"); }
  { const r = await http("POST", { um: "irgendwann" }, "geheim_nur_fuer_den_test"); check(r.code === 400, `unlesbarer Zeitpunkt: abgelehnt („${r.j.text}“)`); }
  const UM = Date.now() + 20 * MIN;
  { const r = await http("POST", { um: new Date(UM).toISOString(), text: "Nias Salon" }, "geheim_nur_fuer_den_test");
    check(r.code === 200 && r.j.plan && Math.abs(r.j.plan.um - UM) < 1000 && r.j.plan.text === "Nias Salon", "Plan gesetzt: in 20 Minuten, „Nias Salon“");
    check(PLAN_AUFRUFE.length === 1 && Math.abs(Date.parse(PLAN.um) - UM) < 1000, "… und in der Datenbank gemerkt (rpg_update_setzen)"); }
  const [anna, bert] = await Promise.all([spieler(TA), spieler(TB)]); await Promise.all([anna, bert].map((s) => warte(s, (m) => m.t === "inventar"))); await schlaf(300);
  for (const s of [anna, bert]) sende(s, { t: "pos", x: 0, y: 0, wx: 6440, wy: 6440 }); await schlaf(300);
  { const w = warte(bert, (m) => m.t === "handel" && m.tat === "anfrage"); sende(anna, { t: "handel", tat: "anfrage", an: "Bert" }); await w;
    const o = warte(anna, (m) => m.t === "handel" && m.tat === "auf", 4000); sende(bert, { t: "handel", tat: "annehmen_anfrage", von: "Anna" }); const m = await o;
    check(Boolean(m) || anna.alle.some((x) => x.t === "handel" && x.tat !== "anfrage" && x.tat !== "nein"), "Anna und Bert handeln gerade"); }
  { const w = warte(anna, (m) => m.t === "update"), c = warte(anna, (m) => m.t === "chat" && /in 15 Minuten/.test(m.text || "")), wb = warte(bert, (m) => m.t === "update" && m.stufe === "countdown"); vorspulen(5 * MIN + 2000); const m = await w, ch = await c, mb = await wb;
    check(m && m.stufe === "countdown" && m.minuten === 15 && Math.abs(m.um - UM) < 1000 && m.text === "Nias Salon" && !m.sperre, `15 min vorher: Countdown an alle (${m ? Math.round(m.rest / 1000) + " s" : "–"})`);
    check(Boolean(ch) && Boolean(mb), `Chat: „${ch ? ch.text : "–"}“ – Bert bekommt es auch`); }
  { /* wer erst mitten im Countdown kommt, bekommt den Stand und die Ankündigung beim Anmelden */
    const spaet = await spieler(TS), istC = (m) => m.t === "chat" && /Update um/.test(m.text || ""); const u = await warte(spaet, (m) => m.t === "update"); const c = spaet.alle.find(istC) || await warte(spaet, istC);
    check(u && u.stufe === "countdown" && c && /in 1[45] Minuten/.test(c.text), `Spätkommer: Stand und Ankündigung beim Anmelden („${c ? c.text : "–"}“)`); spaet.ws.close(); }
  { const w = warte(anna, (m) => m.t === "update" && m.minuten === 10); wach(anna, bert); await schlaf(300); vorspulen(10 * MIN + 2000); const m = await w; const r = await http("GET");
    check(m && m.stufe === "erinnerung" && m.sperre && r.j.sperre, "10 min vorher: Erinnerung, neue Instanzen gesperrt (GET /update: sperre)"); }
  { const w5 = warte(anna, (m) => m.t === "update" && m.minuten === 5); wach(anna, bert); await schlaf(300); vorspulen(15 * MIN + 2000); const m5 = await w5;
    const w1 = warte(anna, (m) => m.t === "update" && m.minuten === 1); wach(anna, bert); await schlaf(300); vorspulen(19 * MIN + 2000); const m1 = await w1;
    check(Boolean(m5 && m1) && anna.alle.filter((x) => x.t === "update").length === 4, "Erinnerungen bei 5 und 1 Minute – insgesamt vier Meldungen"); }
  { const live = warte(anna, (m) => m.t === "update" && m.stufe === "live"), handel = warte(bert, (m) => m.t === "handel" && m.tat === "zu"); wach(anna, bert); await schlaf(300); vorspulen(20 * MIN + 1000);
    const m = await live, h = await handel; await schlaf(800);
    check(Boolean(m), "beim Zeitpunkt: „live“ an alle");
    check(Boolean(h) && /aktualisiert/.test(h.grund), `offener Handel abgebrochen („${h ? h.grund : "–"}“)`);
    check(anna.zu && anna.zu.code === 4503 && bert.zu && bert.zu.code === 4503, `alle getrennt mit 4503 (${anna.zu && anna.zu.code}, ${bert.zu && bert.zu.code}) – der Browser geht zur Willkommensseite`);
    check(anzahlSplitter(HELD[A].inventar) === 50 && anzahlSplitter(HELD[B].inventar) === 50, "beide behalten ihre Sachen (gespeicherte Inventare unverändert)"); }
  { const s = await spieler(TB); const m = await warte(s, (x) => x.t === "update"); await schlaf(400); check(m && m.stufe === "laeuft" && s.zu && s.zu.code === 4503, "Anmeldung während des Live-Gangs: „laeuft“, abgewiesen"); }
  { const r = await http("GET"); check(r.j.plan === null && r.j.stand && r.j.stand.stufe === "laeuft", "GET /update: Plan erledigt, Live-Gang läuft"); }
  /* der neue Stand startet (nach dem Zeitpunkt): der Plan in der Datenbank ist erledigt */
  srv.kill(); await schlaf(500); PLAN.um = new Date(UM).toISOString(); PLAN.text = "Nias Salon"; await starten(); await schlaf(800);
  { const r = await http("GET"); check(r.j.plan === null && !r.j.stand && PLAN.um === null, "neuer Server nach dem Zeitpunkt: kein Plan, in der Datenbank gelöscht, Anmeldung offen"); }
  /* ein Plan in der Zukunft übersteht einen Neustart */
  srv.kill(); await schlaf(500); PLAN.um = new Date(Date.now() + 40 * MIN).toISOString(); await starten(); await schlaf(800);
  { const r = await http("GET"); check(r.j.plan && Math.abs(r.j.plan.um - Date.parse(PLAN.um)) < 1000, "Plan in der Zukunft: nach einem Neustart wieder geladen"); }
  { const r = await http("POST", { absagen: true }, "geheim_nur_fuer_den_test"); check(r.code === 200 && r.j.plan === null && PLAN.um === null, "abgesagt (auch in der Datenbank)"); }
} catch (e) { console.error(e); f++; }
finally { if (srv) srv.kill(); sb.close(); try { unlinkSync(UHR); } catch { /* weg */ } }
function anzahlSplitter(inv) { return (inv.rucksack || []).reduce((n, x) => n + (x && typeof x !== "string" && x.g === "splitter" ? x.n : 0), 0); }
if (f && log) console.log(log.slice(-2500));
console.log(f ? `\nUpdate-Welt (#209): ${f} FEHLER` : "\nUpdate-Welt (#209): alles in Ordnung"); process.exit(f ? 1 : 0);
