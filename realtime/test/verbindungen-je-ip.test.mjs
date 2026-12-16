/*
 * Riftmere – Sicherheitsprüfung 16.12.: Verbindungen je Adresse. Mehr als VERBINDUNGEN_JE_IP offene Verbindungen einer Adresse ergeben eine Protokollzeile
 * (Adresse nur als Prüfwert); mit VERBINDUNGEN_JE_IP_SCHARF=1 wird die nächste abgewiesen (4429). Andere Adressen (X-Forwarded-For) sind davon nicht betroffen.
 * Echter Spielserver (localhost:8888), ohne Supabase-Anmeldung (nur Verbindungen). Aufruf (nach node build.mjs): node test/verbindungen-je-ip.test.mjs
 */
import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const WebSocket = createRequire(import.meta.url)("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
async function lauf(scharf) { let log = ""; const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8888", SUPABASE_URL: "http://localhost:8887", SUPABASE_SERVICE_KEY: "sb_secret_test",
  ERLAUBTE_HERKUNFT: "http://localhost:8765", VERBINDUNGEN_JE_IP: "3", VERBINDUNGEN_JE_IP_SCHARF: scharf ? "1" : "0" }, stdio: ["ignore", "pipe", "pipe"] });
  srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await schlaf(1500);
  const auf = (ip) => new Promise((ok) => { const ws = new WebSocket("ws://localhost:8888/?welt=1&ort=waldmark", { origin: "http://localhost:8765", headers: { "x-forwarded-for": ip } }), r = { ws, zu: null };
    ws.on("close", (c) => (r.zu = c)); ws.on("open", () => setTimeout(() => ok(r), 150)); ws.on("error", () => ok(r)); });
  const a = []; for (let i = 0; i < 5; i++) a.push(await auf("203.0.113.7")); const b = await auf("198.51.100.9"); await schlaf(300);
  srv.kill(); a.forEach((r) => r.ws.close()); b.ws.close(); return { a, b, log }; }
{ const { a, log } = await lauf(false);
  check(/Viele Verbindungen von einer Adresse: [0-9a-f]{10} 4 offen/.test(log) && !/203\.0\.113\.7/.test(log), "nur melden: Zeile mit Prüfwert, keine Adresse im Protokoll");
  check(a.every((r) => r.zu !== 4429), "nur melden: niemand abgewiesen"); }
{ const { a, b } = await lauf(true);
  check(a.slice(0, 3).every((r) => r.zu !== 4429) && a.slice(3).every((r) => r.zu === 4429), `scharf: die 4. und 5. Verbindung abgewiesen (${a.map((r) => r.zu).join(",")})`);
  check(b.zu !== 4429, "scharf: eine andere Adresse kommt herein"); }
console.log(f ? `\nVerbindungen je Adresse: ${f} FEHLER` : "\nVerbindungen je Adresse: alles in Ordnung"); process.exit(f ? 1 : 0);
