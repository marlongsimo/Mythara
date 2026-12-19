/*
 * Riftmere – Nias Salon (#207) Ende zu Ende über den Spielserver (server/src/welt.ts, Nachricht „salon“; shared/salon.ts), nachgebildete Supabase.
 *  – Anna (600 Splitter, gespeichert noch mit Zopf und Langbart von v3) wechselt am Salon zur Frau: 500 Splitter weg, das Aussehen landet über
 *    rpg_held_aussehen_setzen in der Datenbank, Startwaffe und Werte bleiben, Bert sieht sie als Frau. Zu weit weg, ungültig, unverändert: abgelehnt, nichts bezahlt.
 *  – Nia als Figur (salon_nia): Gespräch mit Gruß und Antworten, kein „Hier ist niemand“.
 *  – Bert (100 Splitter): zu wenig – abgelehnt, nichts abgezogen. Carl: Speichern schlägt fehl – die Splitter kommen zurück. Gäste: nur mit Konto.
 * Aufruf: node test/salon-welt.test.mjs   (nach node build.mjs)
 */
import { serverBereit } from "./server-bereit.mjs";
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const A = "00000000-0000-0000-0000-00000000d001", B = "00000000-0000-0000-0000-00000000d002", C = "00000000-0000-0000-0000-00000000d003";
const TA = "tok_anna_" + "x".repeat(30), TB = "tok_bert_" + "x".repeat(30), TC = "tok_carl_" + "x".repeat(30), NUTZER = { [TA]: A, [TB]: B, [TC]: C }, NAME = { [A]: "Anna", [B]: "Bert", [C]: "Carl" };
const held = (n, a = {}) => ({ geschlecht: "mann", frisur: "zopf_eng", bart: "wikinger", haarfarbe: "schwarz", hautfarbe: "braun", waffe: "bogen", skill_fernkampf: 4321, ...a,
  quests: { die_gesperrte_strasse: { s: "fertig" } }, inventar: { angelegt: { waffe: "jagdbogen", brust: "lederpanzer" }, rucksack: [{ g: "splitter", n }], v: 2 } });
const HELD = { [A]: held(600), [B]: held(100, { frisur: "offen", bart: "kurz" }), [C]: held(700) }, AUFRUFE = [];
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, [{ handle: NAME[wer(req.url)] }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_aktiver_held")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_siege") || req.url.startsWith("/rest/v1/rpg_echtzeit_position")) return send(200, []);
  if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, HELD[wer(req.url)] ? [HELD[wer(req.url)]] : []);
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { const a = JSON.parse(b); HELD[a.p_user].inventar = a.p_inventar; return send(200, true); }
  if (req.url === "/rest/v1/rpc/rpg_held_aussehen_setzen") { const a = JSON.parse(b); AUFRUFE.push(a); if (a.p_user === C) return send(500, { message: "kaputt" });
    Object.assign(HELD[a.p_user], { geschlecht: a.p_aussehen.g, frisur: a.p_aussehen.frisur, bart: a.p_aussehen.bart, haarfarbe: a.p_aussehen.haar, hautfarbe: a.p_aussehen.haut }); return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  send(404, {}); }); }).listen(8912);
let log = ""; const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8911", SUPABASE_URL: "http://localhost:8912", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", ANKERHOLM: "0" } });
srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8911);
function spieler(token, aussehen) { return new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8911/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, inv: null, alle: [], warte: [] };
  ws.on("message", (r) => { const m = JSON.parse(String(r)); s.alle.push(m); if (m.t === "inventar") s.inv = m.inv; for (const w of [...s.warte]) if (w.f(m)) { s.warte.splice(s.warte.indexOf(w), 1); w.r(m); } });
  ws.on("open", () => { ws.send(JSON.stringify(token ? { t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) } : { t: "anmeldung", aussehen, held: "schildwaechter" })); fertig(s); }); }); }
const warte = (s, fn, ms = 4000) => new Promise((r) => { const t = setTimeout(() => r(null), ms); s.warte.push({ f: fn, r: (x) => { clearTimeout(t); r(x); } }); });
const sende = (s, m) => s.ws.send(JSON.stringify(m)), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const splitter = (s) => (s.inv.rucksack || []).reduce((n, x) => n + (typeof x !== "string" && x.g === "splitter" ? x.n : 0), 0);
const SALON = { x: 6465.5, y: 6429.6 }, FRAU = { g: "frau", frisur: "pferdeschwanz", bart: "ohne", haar: "orange", haut: "dunkel" };
const salon = async (s, aussehen) => { const w = warte(s, (m) => m.t === "salon"); sende(s, { t: "salon", aussehen }); return w; };
try {
  const [anna, bert, carl] = await Promise.all([spieler(TA), spieler(TB), spieler(TC)]); await Promise.all([anna, bert, carl].map((s) => warte(s, (m) => m.t === "inventar"))); await schlaf(300);
  sende(anna, { t: "pos", x: 0, y: 0, wx: 6455, wy: 6450 }); await schlaf(150);
  { const m = await salon(anna, FRAU); check(m && m.tat === "nein" && /näher/.test(m.text) && splitter(anna) === 600, `zu weit weg: abgelehnt, nichts bezahlt („${m && m.text}“)`); }
  for (const s of [anna, bert, carl]) sende(s, { t: "pos", x: 0, y: 0, wx: SALON.x, wy: SALON.y + 1 }); await schlaf(200);
  { const m = await salon(anna, { ...FRAU, frisur: "knoten" }); check(m && m.tat === "nein" && splitter(anna) === 600, `ungültiges Aussehen (Männerfrisur bei der Frau): abgelehnt („${m && m.text}“)`); }
  { const m = await salon(anna, { g: "mann", frisur: "langzopf", bart: "lang", haar: "schwarz", haut: "braun" }); check(m && m.tat === "nein" && /schon/.test(m.text) && splitter(anna) === 600, `unverändert (alter Zopf = Langer Zopf): nichts zu tun („${m && m.text}“)`); }
  { const m = await salon(anna, FRAU); await warte(anna, (x) => x.t === "inventar", 2000);
    check(m && m.tat === "ok" && m.held && m.held.aussehen.g === "frau" && m.held.waffe === "bogen" && m.preis === 500, `Geschlechtswechsel bei Nia: ok, Startwaffe bleibt („${m && m.text}“)`);
    check(splitter(anna) === 100, `500 Splitter bezahlt (${splitter(anna)} übrig)`);
    const H = HELD[A]; check(H.geschlecht === "frau" && H.frisur === "pferdeschwanz" && H.bart === "ohne" && H.hautfarbe === "dunkel" && H.waffe === "bogen" && H.skill_fernkampf === 4321, "gespeichert über rpg_held_aussehen_setzen – Werte und Startwaffe unverändert");
    check(anna.inv.angelegt.brust === "lederpanzer", "die angelegte Rüstung bleibt angelegt (die Figur zeigt ihre Fassung für die Frau)"); }
  { const m = await warte(bert, (x) => x.t === "spieler" && (x.liste || []).some((o) => o.n === "Anna" && o.a && o.a.aussehen.g === "frau"), 5000); check(Boolean(m), "Bert sieht Anna mit dem neuen Aussehen"); }
  { const m = await salon(anna, { ...FRAU, haar: "grau" }); check(m && m.tat === "nein" && /fehlen/.test(m.text) && splitter(anna) === 100, `nur noch 100 Splitter: abgelehnt („${m && m.text}“)`); }
  { const m = await salon(bert, FRAU); check(m && m.tat === "nein" && /fehlen dir 400/.test(m.text) && splitter(bert) === 100, `Bert mit 100 Splittern: abgelehnt, nichts abgezogen („${m && m.text}“)`); }
  { const m = await salon(carl, FRAU); await warte(carl, (x) => x.t === "inventar", 2000); check(m && m.tat === "nein" && splitter(carl) === 700 && HELD[C].geschlecht === "mann", `Speichern schlägt fehl: abgelehnt, Splitter zurück (${splitter(carl)}) („${m && m.text}“)`); }
  /* Nia als Figur am Salon (15.12., Godot): Gespräch statt „Hier ist niemand“, Antwort beendet es (den Spiegel öffnet der Client) */
  { const w = warte(bert, (m) => m.t === "dialog"); sende(bert, { t: "rede", npc: "salon_nia" }); const d = await w;
    check(d && d.dialog && d.dialog.name === "Nia" && /Spiegel/.test(d.dialog.zeilen[0].text) && d.dialog.antworten.length === 2, `Nia spricht (${d && d.dialog ? d.dialog.antworten.map((x) => x.id).join("/") : JSON.stringify(d)})`);
    const w2 = warte(bert, (m) => m.t === "dialog"); sende(bert, { t: "antwort", npc: "salon_nia", a: "spiegel" }); const e = await w2; check(e && e.ende && !e.fehler, "Antwort an Nia: Gespräch zu (Spiegel öffnet der Client)"); }
  check(AUFRUFE.length === 2, `Datenbank nur bei bezahlten Wünschen gefragt (${AUFRUFE.length}×)`);
  const gast = await spieler("", { aussehen: FRAU, waffe: "stab" }); await warte(gast, (m) => m.t === "ich"); sende(gast, { t: "pos", x: 0, y: 0, wx: SALON.x, wy: SALON.y + 1 }); await schlaf(150);
  { const m = await salon(gast, { ...FRAU, haar: "grau" }); check(m && m.tat === "nein" && /Konto/.test(m.text), `Gast: nur mit Konto („${m && m.text}“)`); }
  for (const s of [anna, bert, carl, gast]) s.ws.close();
} catch (e) { console.error(e); f++; }
finally { srv.kill(); sb.close(); }
if (f && log) console.log(log.slice(-2000));
console.log(f ? `\nSalon-Welt (#207): ${f} FEHLER` : "\nSalon-Welt (#207): alles in Ordnung"); process.exit(f ? 1 : 0);
