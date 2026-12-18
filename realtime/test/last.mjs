/*
 * Riftmere – Lastprüfung des Spielservers (Auftrag 07.12.2026, vor dem Start der Kampagne).
 * Startet einen echten Spielserver (server/dist/server.js) mit nachgebildeter Supabase und N simulierten Spielern.
 * Jeder Spieler: Welt-Verbindung mit Konto, Kampfwelt als Kanal (wie der Browser seit Zonen Stufe 3), läuft umher,
 * greift Gegner in der Nähe an (Autoangriff), meldet seine Stelle und schreibt alle ~20 s in den Chat.
 * Gemessen: CPU und RAM des Serverprozesses, Abstand der Zustände („z“, Soll 50 ms bei TICK 20), Chat-Laufzeit (eigene Nachricht zurück), Abbrüche.
 *
 * Aufruf (im Ordner realtime, nach node build.mjs):
 *   node test/last.mjs 25 50 100 200          Stufen nacheinander, je LAST_S Sekunden (Vorgabe 60)
 *   KERNE=0 node test/last.mjs 50             Server auf Kern 0 festhalten (taskset), damit „% eines Kerns“ eindeutig ist
 *   SERVER=wss://… node test/last.mjs 25      gegen einen fremden Server (nur Testinstanz! braucht dort gültige Tokens – nicht vorgesehen)
 * Kein Teil der Testliste: läuft Minuten und misst nur.
 */
import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url), WebSocket = require("ws");
const STUFEN = process.argv.slice(2).map(Number).filter((n) => n > 0); if (!STUFEN.length) STUFEN.push(25);
const DAUER = (Number(process.env.LAST_S) || 60) * 1000, SB_PORT = 8771, PORT = 8772, U = [5952, 4960];
/* Startstellen in der Kampfwelt (Weltkoordinaten in Feldern, wie gegnerlast.test.mjs) – Spieler verteilen sich darum */
const ORTE = [[6230, 7150], [7100, 6900], [6560, 5900]];
const tok = (i) => "tok_last" + String(i).padStart(4, "0") + "x".repeat(26), uid = (i) => "00000000-0000-0000-0000-" + String(1e11 + i).slice(-12);
const NUTZER = new Map(); for (let i = 0; i < 1000; i++) NUTZER.set(tok(i), uid(i));
const held = () => ({ geschlecht: "mann", frisur: "kurz", bart: "ohne", haarfarbe: "braun", hautfarbe: "hell", waffe: "schwert", skill_lp: 0, lp_stand: null, quests: {}, inventar: { angelegt: { waffe: "trainingsschwert" }, rucksack: [], v: 2, merker: [] } });
const HELD = new Map(); let sbAnfragen = 0;
const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { sbAnfragen++; const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
  if (req.url === "/auth/v1/user") { const id = NUTZER.get((req.headers.authorization || "").replace("Bearer ", "")); return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
  if (req.url.startsWith("/rest/v1/rpg_profiles")) { const w = wer(req.url); return send(200, w ? [{ handle: "Last" + w.slice(-4) }] : []); }
  if (req.url.startsWith("/rest/v1/rpg_echtzeit_werte")) return send(200, [{ ep: {} }]);
  if (req.url.startsWith("/rest/v1/rpg_held?")) { const w = wer(req.url); if (!w) return send(200, []); if (!HELD.has(w)) HELD.set(w, held()); return send(200, [HELD.get(w)]); }
  if (req.url === "/rest/v1/rpc/rpg_held_inventar_setzen") { try { const a = JSON.parse(b); if (HELD.has(a.p_user)) HELD.get(a.p_user).inventar = a.p_inventar; } catch { /* egal */ } return send(200, true); }
  if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
  if (req.url.startsWith("/rest/v1/")) return send(200, []);
  send(404, {}); }); }).listen(SB_PORT);

const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const TAKT = Math.round(1000 / 20);

function serverStarten() {
  const env = { ...process.env, PORT: String(PORT), SUPABASE_URL: "http://localhost:" + SB_PORT, SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765", MAX_SPIELER: "2000", MAX_WELT: "2000", NODE_OPTIONS: process.env.SERVER_NODE_OPTIONS || "" /* Speichergrenze wie auf Render, nur für den Server */ };
  const [cmd, args] = process.env.KERNE ? ["taskset", ["-c", process.env.KERNE, process.execPath, "server/dist/server.js"]] : [process.execPath, process.env.PROFIL ? ["--cpu-prof", "--cpu-prof-dir=" + process.env.PROFIL, "-e", "process.on('SIGTERM', () => process.exit(0)); require('./server/dist/server.js')"] : ["server/dist/server.js"]];
  const p = spawn(cmd, args, { env, stdio: ["ignore", "pipe", "pipe"] }); let log = ""; p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d)); p.log = () => log; p.on("exit", (c, sig) => { if (p.erwartet) return; console.error("SERVER BEENDET code=" + c + " signal=" + sig + "\n" + log.slice(-1800)); process.exit(2); }); return p; }
/* CPU (Sekunden) und RSS (MB) aus /proc – bei taskset ist der Kindprozess node selbst (taskset ersetzt sich per exec) */
const HZ = 100; const procLesen = (pid) => { const s = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" "); return { cpu: (Number(s[11]) + Number(s[12])) / HZ, rss: Number(s[21]) * 4096 / 1048576 }; };

function bot(i, zaehl) { return new Promise((fertig) => {
  const [ox, oy] = ORTE[i % ORTE.length], wx = ox + ((i * 7) % 11) - 5, wy = oy + ((i * 13) % 11) - 5;
  const ws = new WebSocket(`ws://localhost:${PORT}/?welt=1&ort=${process.env.ORT || "waldmark"}${process.env.SDV === "0" ? "" : "&sd=1"}`, { origin: "http://localhost:8765" });
  const leser = ZD && DeltaLeser ? new DeltaLeser() : null;
  const B = { ws, i, ich: 0, held: 0, letzteZ: 0, zAbst: [], chatRtt: [], chatOffen: new Map(), zu: null, z: null, kanalAuf: false, uhr: [] };
  ws.on("message", (roh) => { const t = String(roh);
    if (t.startsWith("K!")) { const m = JSON.parse(t.slice(2)); if (m.t === "zu") { zaehl.kanalZu++; B.kanalAuf = false; } return; }
    if (t[0] === "K") { if (process.env.ARTEN) { zaehl.arten = zaehl.arten || {}; zaehl.arten.K = (zaehl.arten.K || 0) + t.length; } let m; try { m = JSON.parse(t.slice(1)); } catch { return; }
      if (m.t === "zd" && leser) { const z = leser.lesen(m.z); if (!z) return; m = { t: "z", z }; if (process.env.DUMP && zaehl.dump.length < 400 && B.i === 3) zaehl.dump.push(t); }
      if (m.t === "z") { const j = performance.now(); if (B.letzteZ) B.zAbst.push(j - B.letzteZ); B.letzteZ = j; zaehl.z++; zaehl.bytes += t.length; B.z = m.z; if (m.z.ich && m.z.ich.id) B.held = m.z.ich.id; } return; }
    let m; try { m = JSON.parse(t); } catch { return; } zaehl.bytes += t.length; if (process.env.SDUMP && m.t === 'spieler' && B.i === 3 && (zaehl.sd = zaehl.sd || []).length < 60) zaehl.sd.push(t); if (process.env.ARTEN) { zaehl.arten = zaehl.arten || {}; zaehl.arten[m.t] = (zaehl.arten[m.t] || 0) + t.length; }
    if (m.t === "ich") { B.ich = m.id; /* Kampfwelt öffnen, wie kampf.ts über kanal.ts */ ws.send("K!" + JSON.stringify({ t: "auf", q: `kampf=welt&ort=welt&lx=${(wx - U[0]).toFixed(2)}&ly=${(wy - U[1]).toFixed(2)}${ZD && DeltaLeser ? "&zd=" + (process.env.ZDV || 2) : ""}` })); B.kanalAuf = true;
      setTimeout(() => ws.send("K" + JSON.stringify({ t: "anmeldung", token: tok(i), geraet: "last-" + i })), 50); }
    if (m.t === "chat" && m.i === B.ich && B.chatOffen.has(m.text)) { B.chatRtt.push(performance.now() - B.chatOffen.get(m.text)); B.chatOffen.delete(m.text); } });
  ws.on("close", (code) => { B.zu = code; zaehl.zu++; zaehl.codes[code] = (zaehl.codes[code] || 0) + 1; });
  ws.on("error", () => { zaehl.fehler++; });
  ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token: tok(i), geraet: "last-" + i })); fertig(B); });
  /* Verhalten: alle 2–4 s neue Richtung oder Gegner angreifen, alle 250 ms Stelle melden, alle ~20 s Chat */
  let rx = 0, ry = 0, px = wx, py = wy, n = 0;
  B.uhr.push(setInterval(() => { if (ws.readyState !== 1 || !B.kanalAuf) return; n++;
    const k = (m) => ws.send("K" + JSON.stringify(m));
    if (n % 3 === 0) { const h = B.z && B.z.w ? B.z.w.find((e) => e[0] === B.held) : null, g = h && B.z.w.filter((e) => e[1] !== 1 && e[0] !== B.held).sort((a, b) => Math.hypot(a[4] - h[4], a[5] - h[5]) - Math.hypot(b[4] - h[4], b[5] - h[5]))[0];
      if (g && Math.random() < 0.6) { k({ t: "auto", an: true }); k({ t: "ziel", id: g[0] }); zaehl.angriffe++; }
      else { const a = Math.random() * Math.PI * 2; rx = Math.cos(a); ry = Math.sin(a); k({ t: "richtung", x: rx, y: ry }); } }
    else if (n % 3 === 2) k({ t: "richtung", x: 0, y: 0 }); }, 1000 + (i % 7) * 100));
  B.uhr.push(setInterval(() => { if (ws.readyState !== 1) return; px += rx * 0.3; py += ry * 0.3; ws.send(JSON.stringify({ t: "pos", x: 0, y: 0, wx: Math.round(px), wy: Math.round(py) })); }, 250));
  B.uhr.push(setInterval(() => { if (ws.readyState !== 1) return; const text = `hallo ${i} ${Date.now() % 100000}`; B.chatOffen.set(text, performance.now()); ws.send(JSON.stringify({ t: "chat", text })); zaehl.chat++; }, 18000 + (i % 10) * 400));
}); }

/* Bandbreite (Systeme #244): Kanal mit zd=1 bekommt nur Änderungen („zd“); ZD=0 misst den alten Vollzustand */
const ZD = process.env.ZD !== "0"; let DeltaLeser = null; if (ZD) { try { ({ DeltaLeser } = await import("./sim.gebaut.mjs")); } catch { /* alter Stand */ } }
const ergebnisse = [];
for (const N of STUFEN) {
  const srv = serverStarten(); await schlaf(1500);
  const zaehl = { z: 0, bytes: 0, zu: 0, fehler: 0, kanalZu: 0, chat: 0, angriffe: 0, codes: {}, dump: [] }; sbAnfragen = 0;
  const bots = []; for (let i = 0; i < N; i++) { bots.push(await bot(i, zaehl)); if (i % 10 === 9) await schlaf(100); } /* Anmeldung gestaffelt wie ein Ansturm (≈ 100/s) */
  await schlaf(5000); for (const b of bots) b.zAbst.length = 0; /* Einschwingen */
  const w0 = bots.map((b) => (b.ws._socket ? b.ws._socket.bytesRead : 0)), p0 = procLesen(srv.pid), t0 = performance.now(), z0 = zaehl.z, by0 = zaehl.bytes, rssMax = [];
  const proben = []; while (performance.now() - t0 < DAUER) { await schlaf(5000); const p = procLesen(srv.pid); rssMax.push(p.rss); proben.push(p); }
  const p1 = procLesen(srv.pid), draht = bots.reduce((a, b, k) => a + (b.ws._socket ? b.ws._socket.bytesRead : 0) - w0[k], 0), sek = (performance.now() - t0) / 1000;
  const abst = bots.flatMap((b) => b.zAbst), rtt = bots.flatMap((b) => b.chatRtt), lebend = bots.filter((b) => b.ws.readyState === 1).length;
  /* CPU-Spitze über 5-s-Fenster */ let spitze = 0; for (let k = 1; k < proben.length; k++) spitze = Math.max(spitze, (proben[k].cpu - proben[k - 1].cpu) / 5);
  const r = { spieler: N, verbunden: lebend, kanal: bots.filter((b) => b.held).length, cpuKern: +((p1.cpu - p0.cpu) / sek * 100).toFixed(1), cpuSpitze: +(spitze * 100).toFixed(1), rssMB: Math.round(Math.max(...rssMax)),
    zJeSpielerS: +((zaehl.z - z0) / sek / Math.max(1, lebend)).toFixed(1), zMittel: +(abst.reduce((a, b) => a + b, 0) / Math.max(1, abst.length)).toFixed(1), zP95: Math.round(pct(abst, 0.95)), zP99: Math.round(pct(abst, 0.99)), zMax: Math.round(Math.max(0, ...abst)),
    chatP50: Math.round(pct(rtt, 0.5)), chatP95: Math.round(pct(rtt, 0.95)), chatGesendet: zaehl.chat, chatZurueck: rtt.length, drahtKbitJeSpieler: Math.round(draht * 8 / 1000 / ((performance.now() - t0) / 1000) / Math.max(1, lebend)), kbitJeSpieler: Math.round((zaehl.bytes - by0) * 8 / 1000 / sek / Math.max(1, lebend)), abbrueche: zaehl.zu, kanalZu: zaehl.kanalZu, fehler: zaehl.fehler, angriffe: zaehl.angriffe, sbJeS: +(sbAnfragen / (sek + 5)).toFixed(1),
    weggelassen: (srv.log().match(/Zustände weggelassen.*?(\d+) von/g) || []).length, codes: JSON.stringify(zaehl.codes), serverFehler: (srv.log().match(/Unerwarteter Fehler|Welt-Schritt:/g) || []).length };
  if (process.env.DUMP) (await import('node:fs')).writeFileSync(process.env.DUMP, zaehl.dump.join('\n')); if (process.env.ARTEN) console.log('ARTEN KB', JSON.stringify(Object.fromEntries(Object.entries(zaehl.arten || {}).map(([k, v]) => [k, Math.round(v / 1000)]))));
  if (process.env.SDUMP) (await import('node:fs')).writeFileSync(process.env.SDUMP, (zaehl.sd || []).join('\n')); ergebnisse.push(r); console.log(JSON.stringify(r));
  for (const b of bots) { for (const u of b.uhr) clearInterval(u); try { b.ws.close(); } catch { /* zu */ } }
  await schlaf(500); srv.erwartet = true; srv.kill(); await schlaf(800);
  if (process.env.LOG) console.log(srv.log().slice(-3000));
}
console.table(ergebnisse); sb.close(); process.exit(0);
