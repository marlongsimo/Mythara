/*
 * Riftmere – Filmmodus für Admins (#212):
 *  1. Filmkamera (client/src/welt3d/film.ts) ohne Browser: gesperrt ohne Freigabe, freie Kamera mit Tasten (der Held bekommt sie nicht),
 *     Fahrt über Wegpunkte mit Ende-Ereignis, Kreisfahrt, Zeitlupe, Namensschilder, Ausblenden mit Rückgabe, Aus setzt alles zurück.
 *  2. Server: nur ein Konto in rpg_admins bekommt { t: "film", erlaubt: true }.
 * Aufruf: node test/film.test.mjs (nach node build.mjs)
 */
import { build } from "esbuild"; import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { createRequire } from "node:module"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* 1. Filmkamera */
{ const aus = mkdtempSync(tmpdir() + "/film-") + "/film.mjs"; await build({ entryPoints: ["client/src/welt3d/film.ts"], bundle: true, platform: "node", format: "esm", outfile: aus, logLevel: "error" });
  globalThis.window = new EventTarget(); const { filmAnbinden } = await import(aus); const THREE = require("three");
  const M = { ziel: new THREE.Vector3(10, 1, 20), gieren: 0, neigen: 0.9, abstand: 26, held: { x: 10, z: 20 }, schilder: { style: {} }, zeitMal: 1, film: null };
  const F = filmAnbinden(M), R = window.RIFT_FILM, ev = []; window.addEventListener("ez-film", (e) => ev.push(e.detail));
  const taste = (key, an = true) => { let gestoppt = false; const e = new Event(an ? "keydown" : "keyup"); e.key = key; e.stopImmediatePropagation = () => { gestoppt = true; }; e.preventDefault = () => {}; window.dispatchEvent(e); return gestoppt; };
  R.an(); check(!F.an && M.film === F, "ohne Freigabe des Servers bleibt der Filmmodus aus");
  window.dispatchEvent(new CustomEvent("ez-film-erlaubt", { detail: { erlaubt: true } })); R.an(); check(F.an && ev.at(-1).an && ev.at(-1).erlaubt, "Freigabe (Admin) → an, Ereignis ez-film");
  check(!taste("w"), "Tasten gehen ohne freie Kamera weiter an den Helden");
  R.frei(true); check(taste("w") === true, "freie Kamera: W wird abgefangen (der Held läuft nicht)"); const z0 = M.ziel.z; F.schritt(1); check(M.ziel.z < z0 - 7 && F.schritt(0) === true, `W schiebt das Ziel nach vorn (${z0} → ${M.ziel.z.toFixed(1)})`); taste("w", false);
  taste("e"); const y0 = M.ziel.y; F.schritt(0.5); taste("e", false); check(M.ziel.y > y0, "E hebt die Kamera");
  check(F.grenzen().abstand[1] === 160 && F.grenzen().neigen[0] < 0.1, "im Filmmodus weitere Grenzen für Abstand und Neigung");
  const p = R.pose(); check(["x", "y", "z", "gieren", "neigen", "abstand"].every((k) => typeof p[k] === "number"), "pose() liefert x, y, z, gieren, neigen, abstand");
  const ziel = { x: p.x + 40, y: p.y + 10, z: p.z, gieren: p.gieren + 1, neigen: 0.5, abstand: 12 }; R.fahrt([p, ziel], 4); for (let i = 0; i < 20; i++) F.schritt(0.1);
  const mitte = M.ziel.x; for (let i = 0; i < 25; i++) F.schritt(0.1);
  check(mitte > p.x && mitte < ziel.x && Math.abs(M.ziel.x - ziel.x) < 1e-6 && Math.abs(M.abstand - 12) < 1e-6, `Fahrt: unterwegs dazwischen (${mitte.toFixed(1)}), am Ende genau am Ziel`);
  check(ev.some((d) => d.fahrt === "ende"), "Fahrt-Ende als ez-film { fahrt: \"ende\" }");
  R.frei(false); R.kreis({ tempo: 0.5 }); const g0 = M.gieren; check(F.schritt(1) === false && Math.abs(M.gieren - g0 - 0.5) < 1e-9, "Kreisfahrt: dreht um den Helden (das Ziel folgt weiter dem Helden)");
  R.zeitlupe(0.25); check(M.zeitMal === 0.25, "Zeitlupe setzt nur den Darstellungstakt (zeitMal)"); R.zeitlupe(0); check(M.zeitMal === 0.05, "Zeitlupe begrenzt (mindestens 0,05)");
  const a = R.ausblenden({ hud: true, namen: true }); check(a.hud && a.namen && !a.chat && M.schilder.style.visibility === "hidden" && ev.at(-1).aus.hud, "ausblenden gibt den Stand zurück und meldet ihn; Namensschilder aus");
  R.fahrt([{ x: NaN }], 3); check(!ev.at(-1).fahrt || ev.at(-1).fahrt === false, "ungültige Wegpunkte werden ignoriert");
  R.aus(); check(!F.an && !F.frei && M.zeitMal === 1 && M.schilder.style.visibility === "" && !taste("w"), "Aus: alles zurück (Zeit normal, Namen sichtbar, Tasten wieder beim Helden)");
  window.dispatchEvent(new CustomEvent("ez-film-erlaubt", { detail: { erlaubt: false } })); R.an(); check(!F.an, "Freigabe entzogen → bleibt aus"); }
/* 2. Server: Freigabe nur für Admins */
{ const A = "00000000-0000-0000-0000-00000000a001", B = "00000000-0000-0000-0000-00000000b002", NUTZER = { ["tok_anna_" + "x".repeat(30)]: A, ["tok_ben__" + "x".repeat(30)]: B }, NAME = { [A]: "Anna", [B]: "Ben" };
  const wer = (u) => (/user_id=eq\.([^&]+)/.exec(u) || [])[1];
  const sb = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (req.url === "/auth/v1/user") { const id = NUTZER[(req.headers.authorization || "").replace("Bearer ", "")]; return id ? send(200, { id, is_anonymous: false }) : send(401, {}); }
    if (req.url.startsWith("/rest/v1/rpg_admins")) return send(200, wer(req.url) === A ? [{ user_id: A }] : []);
    if (req.url.startsWith("/rest/v1/rpg_profiles")) return send(200, NAME[wer(req.url)] ? [{ handle: NAME[wer(req.url)] }] : []);
    if (req.url.startsWith("/rest/v1/rpg_held?")) return send(200, [{ geschlecht: "mann", frisur: "kurz", bart: "ohne", haarfarbe: "braun", hautfarbe: "hell", waffe: "schwert", inventar: null, quests: {} }]);
    if (req.url.startsWith("/rest/v1/rpc/")) return send(200, true);
    send(200, []); }); }).listen(8991);
  const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8992", SUPABASE_URL: "http://localhost:8991", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
  await new Promise((r) => setTimeout(r, 1200));
  const spieler = (token) => new Promise((fertig) => { const ws = new WebSocket("ws://localhost:8992/?welt=1&ort=waldmark", { origin: "http://localhost:8765" }), s = { ws, alle: [] };
    ws.on("message", (r) => s.alle.push(JSON.parse(String(r)))); ws.on("open", () => { ws.send(JSON.stringify({ t: "anmeldung", token, geraet: "test-" + token.slice(4, 8) })); fertig(s); }); });
  try { const a = await spieler("tok_anna_" + "x".repeat(30)), b = await spieler("tok_ben__" + "x".repeat(30)); await new Promise((r) => setTimeout(r, 2500));
    check(a.alle.some((m) => m.t === "ich") && a.alle.some((m) => m.t === "film" && m.erlaubt === true), "Admin (Anna, in rpg_admins) bekommt { t: \"film\", erlaubt: true }");
    check(b.alle.some((m) => m.t === "ich") && !b.alle.some((m) => m.t === "film"), "kein Admin (Ben): keine Freigabe");
    a.ws.close(); b.ws.close(); } finally { srv.kill(); sb.close(); } }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
