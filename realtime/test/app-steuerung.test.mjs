/*
 * Riftmere – App-Steuerung beim Start (/app.json, Auftrag des Nutzers 17.12., Teil 5): Wartung, Mindest- und empfohlene Version mit Store-Links, Hinweiszeile –
 * aus einer Datei auf dem Server, ohne Build änderbar. Ohne Datei keine Sperre; Unsinn wird verworfen.
 * Aufruf (im Ordner realtime, nach node build.mjs): node test/app-steuerung.test.mjs
 */
import { serverBereit } from "./server-bereit.mjs";
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import fs from "node:fs"; import { spawn } from "node:child_process";
const datei = join(tmpdir(), `riftmere-app-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../server/src/appsteuerung.ts", import.meta.url).pathname], bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const A = await import(datei); fs.unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
console.log("\nPrüfen");
const P = A.appSteuerungPruefen, jetzt = Date.parse("2026-12-17T12:00:00Z");
check(JSON.stringify(P(null)) === JSON.stringify({ version: { min: 0, empfohlen: 0 } }), "nichts: keine Sperre");
{ const r = P({ wartung: { text: "Kurze Wartung | Short maintenance", bis: "2026-12-17T13:00:00Z" }, version: { min: 118, empfohlen: 120, store: { ios: "https://apps.apple.com/x", android: "javascript:alert(1)" } }, hinweis: "Neues Event! | New event!", fremd: 1 }, jetzt);
  check(r.wartung && r.wartung.bis && r.version.min === 118 && r.version.empfohlen === 120 && r.version.store.ios && !r.version.store.android && r.hinweis && !("fremd" in r), "gültige Datei: Wartung, Versionen, nur https-Store-Link, Hinweis; Fremdes fällt weg"); }
check(!P({ wartung: { text: "vorbei", bis: "2026-12-17T11:00:00Z" } }, jetzt).wartung, "vergangene Wartung fällt weg");
check(P({ version: { min: 120, empfohlen: 100 } }).version.empfohlen === 120 && P({ version: { min: -5, empfohlen: "x" } }).version.min === 0, "empfohlen nie unter min, Unsinn wird 0");
{ const r = P({ version: { min: { ios: 40, android: 118 }, empfohlen: { ios: 30, android: 125 } } }).version, z = P({ version: { min: { android: 118 }, empfohlen: 50 } }).version;
  check(r.min.ios === 40 && r.min.android === 118 && r.empfohlen.ios === 40 && r.empfohlen.android === 125 && z.min.ios === 0 && z.empfohlen.ios === 50 && z.empfohlen.android === 118, "je Plattform { ios, android }: eigene Nummern, fehlende Plattform 0, eine Zahl gilt für beide, empfohlen nie unter min"); }
check(P({ hinweis: "x".repeat(1000) }).hinweis.length === 300, "Hinweis höchstens 300 Zeichen");

console.log("\nÜber HTTP (Spielserver, localhost:8917)");
const steuer = join(tmpdir(), `app-steuerung-${process.pid}.json`); try { fs.unlinkSync(steuer); } catch { /* fehlt */ }
const srv = spawn(process.execPath, ["server/dist/server.js"], { env: { ...process.env, PORT: "8917", APP_STEUERUNG: steuer, ERLAUBTE_HERKUNFT: "http://localhost:8765" }, stdio: ["ignore", "pipe", "pipe"] });
const warte = (ms) => new Promise((r) => setTimeout(r, ms)); await serverBereit(srv, 8917);
try {
  let r = await fetch("http://localhost:8917/app.json"), j = await r.json();
  check(r.status === 200 && r.headers.get("access-control-allow-origin") === "*" && j.version.min === 0 && !j.wartung, "ohne Datei: 200, offen für die App, keine Sperre");
  fs.writeFileSync(steuer, JSON.stringify({ wartung: { text: "Wartung bis 18 Uhr | Maintenance until 6 pm" }, version: { min: 119, empfohlen: 121 }, hinweis: "Hallo | Hello" }));
  await warte(5300); j = await (await fetch("http://localhost:8917/app.json")).json();
  check(j.wartung && /Wartung/.test(j.wartung.text) && j.version.min === 119 && j.version.empfohlen === 121 && j.hinweis === "Hallo | Hello", "Datei geändert: der Server liefert den neuen Stand ohne Neustart");
} finally { srv.kill(); try { fs.unlinkSync(steuer); } catch { /* weg */ } }
console.log(f ? `\n✗ ${f} Fehler` : "\n✓ alles gut"); process.exit(f ? 1 : 0);
