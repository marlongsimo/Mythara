/*
 * Riftmere – Godot-App darf sich verbinden (Leitstelle 11.12.): die Herkunft „riftmere://app“ ist fest im Server erlaubt,
 * zusätzlich zu ERLAUBTE_HERKUNFT (die Variable bleibt unverändert). Fremde Herkunft bleibt abgewiesen.
 * Aufruf (im Ordner realtime, nach „node build.mjs“): node test/herkunft-godot.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), WebSocket = require("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* wie auf Hetzner: eine Liste ohne die App-Herkunft */
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8995", SUPABASE_URL: "http://localhost:8996", SUPABASE_SERVICE_KEY: "sb_secret_test", ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
const verbinden = (origin) => new Promise((r) => { const ws = new WebSocket("ws://localhost:8995/?welt=1&ort=waldweg", { origin }); const t = setTimeout(() => { ws.terminate(); r("zeit"); }, 4000);
  ws.on("open", () => { clearTimeout(t); ws.close(); r("offen"); }); ws.on("unexpected-response", (_q, res) => { clearTimeout(t); r("abgelehnt " + res.statusCode); }); ws.on("error", () => { clearTimeout(t); r("fehler"); }); });
const vorab = async (origin) => { const res = await fetch("http://localhost:8995/konto/welten", { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST" } }); return { status: res.status, acao: res.headers.get("access-control-allow-origin") }; };
try {
  await serverBereit(srv, 8995);
  check(await verbinden("riftmere://app") === "offen", "WebSocket mit Herkunft riftmere://app: angenommen (ohne Eintrag in ERLAUBTE_HERKUNFT)");
  check(await verbinden("http://localhost:8765") === "offen", "die Herkunft aus ERLAUBTE_HERKUNFT gilt weiter");
  check(await verbinden("https://riftmere.de") === "offen", "riftmere.de gilt weiter");
  check(/^abgelehnt/.test(await verbinden("https://fremd.example")), "fremde Herkunft: abgewiesen");
  const a = await vorab("riftmere://app"); check(a.status === 204 && a.acao === "riftmere://app", `Konto-Endpunkt (/konto/welten) erlaubt riftmere://app (${a.status}, ${a.acao})`);
  const b = await vorab("https://fremd.example"); check(b.status === 403 && !b.acao, `Konto-Endpunkt weist fremde Herkunft ab (${b.status})`);
} catch (e) { check(false, "Fehler: " + (e && e.message)); }
finally { srv.kill(); }
if (f) console.log(log.split("\n").slice(-15).join("\n"));
console.log(f ? `\nHerkunft Godot-App: ${f} FEHLER` : "\nHerkunft Godot-App: alles in Ordnung"); process.exit(f ? 1 : 0);
