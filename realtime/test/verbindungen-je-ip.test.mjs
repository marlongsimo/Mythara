/*
 * Riftmere – Sicherheitsprüfung 16.12.: Verbindungen je Adresse. Mehr als VERBINDUNGEN_JE_IP offene Verbindungen einer Adresse ergeben eine Protokollzeile
 * (Adresse nur als Prüfwert). Abgewiesen wird niemand (Nutzer 16.12.: Abweisen später).
 * Echter Spielserver (localhost:8888), ohne Supabase-Anmeldung (nur Verbindungen). Aufruf (nach node build.mjs): node test/verbindungen-je-ip.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { spawn } from "node:child_process"; import { createRequire } from "node:module";
const WebSocket = createRequire(import.meta.url)("ws");
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
async function lauf() { let log = ""; const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8888", SUPABASE_URL: "http://localhost:8887", SUPABASE_SERVICE_KEY: "sb_secret_test",
  ERLAUBTE_HERKUNFT: "http://localhost:8765", VERBINDUNGEN_JE_IP: "3" }, stdio: ["ignore", "pipe", "pipe"] });
  srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d)); await serverBereit(srv, 8888);
  const auf = (ip) => new Promise((ok) => { const ws = new WebSocket("ws://localhost:8888/?welt=1&ort=waldmark", { origin: "http://localhost:8765", headers: { "x-forwarded-for": ip } }), r = { ws, zu: null };
    ws.on("close", (c) => (r.zu = c)); ws.on("open", () => setTimeout(() => ok(r), 150)); ws.on("error", () => ok(r)); });
  const a = []; for (let i = 0; i < 5; i++) a.push(await auf("203.0.113.7")); const b = await auf("198.51.100.9"); await schlaf(300);
  srv.kill(); a.forEach((r) => r.ws.close()); b.ws.close(); return { a, b, log }; }
{ const { a, log } = await lauf();
  check(/Viele Verbindungen von einer Adresse: [0-9a-f]{10} 4 offen/.test(log) && !/203\.0\.113\.7/.test(log), "nur melden: Zeile mit Prüfwert, keine Adresse im Protokoll");
  check(a.every((r) => r.zu !== 4429), "nur melden: niemand abgewiesen"); }
console.log(f ? `\nVerbindungen je Adresse: ${f} FEHLER` : "\nVerbindungen je Adresse: alles in Ordnung"); process.exit(f ? 1 : 0);
