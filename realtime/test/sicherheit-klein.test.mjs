/*
 * Riftmere – Sicherheitsprüfung 16.12., Kleinigkeiten: Kanal-Öffnungen gedrosselt (höchstens 3 je 5 s, weitere kommen verzögert, keine geht verloren),
 * Laufziel höchstens LAUF_WEIT_MAX Felder vom Helden. Ohne Server. (Koop-Beitritt nur aus der Gruppe: der Browser-Test koop prüft den echten Ablauf.)
 * Aufruf (im Ordner realtime): node test/sicherheit-klein.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const R = new URL("..", import.meta.url).pathname;
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const datei = join(tmpdir(), `riftmere-sicherheit-klein-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/kanal"; export { Sim, LAUF_WEIT_MAX } from "./shared/sim"; export { KARTEN, FEIN } from "./shared/karten"; export { setzeKarte } from "./shared/karte";', resolveDir: R, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error", external: ["ws"] });
const M = await import(datei); unlinkSync(datei);
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
/* Kanal: 5 Öffnungen auf einmal → 3 sofort, die letzte kommt nach dem Fenster, die vierte wird von der fünften ersetzt */
{ const traeger = { readyState: 1, send: () => {} }, stand = { k: null }, auf = [];
  for (let i = 1; i <= 5; i++) M.kanalRahmen(traeger, "K!" + JSON.stringify({ t: "auf", q: "kampf=welt&n=" + i }), stand, (k, q) => auf.push(q));
  check(auf.length === 3, `3 Öffnungen sofort (${auf.length})`);
  await schlaf(M.KANAL_AUF_FENSTER_MS + 200);
  check(auf.length === 4 && auf[3].endsWith("n=5"), `danach die letzte Anfrage (${auf.slice(3).join(",")}), die vierte ersetzt`);
  for (let i = 6; i <= 8; i++) M.kanalRahmen(traeger, "K!" + JSON.stringify({ t: "auf", q: "kampf=welt&n=" + i }), stand, (k, q) => auf.push(q));
  check(auf.length === 6, `im neuen Fenster: noch 2 sofort, die dritte verzögert (${auf.length})`);
  traeger.readyState = 3; await schlaf(M.KANAL_AUF_FENSTER_MS + 200);
  check(auf.length === 6, "Verbindung zu: die verzögerte Öffnung entfällt"); }
/* Laufziel */
{ M.setzeKarte(M.KARTEN.kreuzwald, M.FEIN); const s = M.Sim.welt(3, undefined, true); const id = s.beitreten("schildwaechter", 0, { x: 30, y: 6 }); const h = s.nach(id);
  s.eingabe({ t: "lauf", x: h.x + 6, y: h.y }, id); check(h.pfad.length > 0, "nahes Laufziel: Weg wird gesucht");
  s.eingabe({ t: "lauf", x: h.x + M.LAUF_WEIT_MAX + 50, y: h.y }, id); check(h.pfad.length > 0, `Laufziel weiter als ${M.LAUF_WEIT_MAX} Felder: übergangen (der alte Weg bleibt)`);
  s.eingabe({ t: "richtung", x: 0, y: 0 }, id); h.pfad = []; s.eingabe({ t: "lauf", x: 1e6, y: 1e6 }, id); check(h.pfad.length === 0, "Ziel weit außerhalb: kein Weg"); }
console.log(f ? `\nSicherheit klein: ${f} FEHLER` : "\nSicherheit klein: alles in Ordnung"); process.exit(f ? 1 : 0);
