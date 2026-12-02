/*
 * Riftmere – Bildzeiten messen (Auftrag des Nutzers 02.12.; client/src/bildzeit.ts, server/src/statistik.ts statBildzeit, Migration 056), ohne Browser:
 *  – Messung: mittlere FPS, p95, Bilder über 33/100 ms, längster Hänger, Top-3-Orte mit Rucklern; Hintergrund-Lücken (> 5 s) zählen nicht
 *  – Rückkehr aus dem Hintergrund (iOS-App): die ersten 2 s und eine Lücke über 1 s nach Verborgen-Sein zählen nicht
 *  – Geräteklasse aus dem User-Agent (iPhone, iPad auch als „Macintosh“ mit Touch, Android-Handy/-Tablet, Desktop)
 *  – Server: nur gültige Meldungen (zufällige Sitzungskennung, bekanntes Gerät), Werte gekappt, keine Konto-Kennung; fehlt Migration 056, bleiben sie im Speicher
 * Aufruf: node test/bildzeit.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-bildzeit-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as B from "./client/src/bildzeit"; export * as St from "./server/src/statistik";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { B, St } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };

console.log("\nMessung");
{ /* Leitstelle 02.12.: unter dem Ladeschirm (der Motor baut dort bis 60 ms je Bild) zählt nichts – vorher landeten diese Bilder als Ruckler beim Start-Chunk */
  const m = new B.Bildzeiten(); let letzt = 0, t = 0, laden = true; const ort = () => "osthof/c205_200";
  for (let i = 0; i < 100; i++) { t += 60; letzt = B.bildSchritt(m, letzt, t, !laden, ort); } laden = false;
  for (let i = 0; i < 100; i++) { t += 16.7; letzt = B.bildSchritt(m, letzt, t, !laden, ort); } const a = m.abschluss();
  check(a && a.bilder === 99 && a.ueber33 === 0 && a.orte.length === 0, `Ladeschirm zählt nicht: 100 Lade-Bilder à 60 ms, danach 100 Spielbilder → ${a && a.bilder} Bilder, ${a && a.ueber33} Ruckler`); }
{ const m = new B.Bildzeiten(); for (let i = 0; i < 950; i++) m.bild(16.7, "waldmark/c100_100"); for (let i = 0; i < 40; i++) m.bild(40, "weidenhain/c101_104"); for (let i = 0; i < 9; i++) m.bild(120, "waldmark/c100_100"); m.bild(800, "graufurt/c104_101"); m.bild(60000, "waldmark/c100_100");
  const a = m.abschluss();
  check(a.bilder === 1000 && a.ueber33 === 50 && a.ueber100 === 10 && a.haenger_ms === 800, `1000 Bilder (die 60-s-Lücke im Hintergrund zählt nicht), 50 über 33 ms, 10 über 100 ms, längster Hänger 800 ms`);
  check(a.p95_ms === 17 && Math.abs(a.fps - 1000 * 1000 / (950 * 16.7 + 40 * 40 + 9 * 120 + 800)) < 0.1, `p95 ${a.p95_ms} ms (950 von 1000 Bildern flüssig), ${a.fps} FPS im Mittel`);
  check(a.orte.length === 3 && a.orte[0].ort === "weidenhain/c101_104" && a.orte[0].ruckler === 40 && a.orte[1].ruckler === 9, "Top-3-Orte nach Rucklern: " + a.orte.map((o) => o.ort + "=" + o.ruckler).join(", "));
  check(m.abschluss() === null, "danach zurückgesetzt (nichts zu melden)"); }

console.log("\nGeräteklasse");
{ const g = B.geraetVon;
  check(JSON.stringify(g("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", true, 390)) === '{"geraet":"handy","klasse":"iphone"}', "iPhone → handy/iphone");
  check(JSON.stringify(g("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", true, 820)) === '{"geraet":"tablet","klasse":"ipad"}', "iPad (meldet sich als Macintosh, mit Touch) → tablet/ipad");
  check(g("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari", true, 412).geraet === "handy" && g("Mozilla/5.0 (Linux; Android 13; SM-X700) Safari", true, 800).geraet === "tablet", "Android-Handy und -Tablet");
  check(JSON.stringify(g("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome", false, 1080)) === '{"geraet":"rechner","klasse":"desktop"}', "Windows → rechner/desktop"); }

console.log("\nServer");
{ St.statZuruecksetzen(); const gut = { sitzung: "0123456789abcdef", geraet: "handy", klasse: "iphone", gpu: "Apple GPU\u0000<script>", breite: 390, hoehe: 844, dpr: 3, bilder: 6000, fps: 50.04, p95_ms: 28, ueber33: 120, ueber100: 6, haenger_ms: 420,
    orte: [{ ort: "waldmark/c12_10", ruckler: 80 }, { ort: "../böse;drop", ruckler: 3 }, { ort: "a", ruckler: 1 }, { ort: "b", ruckler: 1 }], nutzer: "geheim", name: "Anna" };
  check(St.statBildzeit(gut) && St.statBildzeit({ ...gut, sitzung: "Anna" }) === false && St.statBildzeit({ ...gut, geraet: "toaster" }) === false && St.statBildzeit({ ...gut, bilder: 0 }) === false, "nur gültige Meldungen (Sitzung 16 Hex, bekanntes Gerät, Bilder > 0)");
  const b = St.statBildzeiten()[0];
  check(b && !("nutzer" in b) && !("name" in b) && b.gpu === "Apple GPUscript" && b.orte.length === 3 && b.orte[1].ort === "/bsedrop" && b.fps === 50, `keine Konto-Kennung, Text bereinigt (GPU „${b && b.gpu}“, Ort „${b && b.orte[1].ort}“), höchstens 3 Orte`);
  check(St.statBildzeit({ ...gut, ueber33: 99999999, haenger_ms: -5 }) && St.statBildzeiten()[1].ueber33 === 6000 && St.statBildzeiten()[1].haenger_ms === null, "Werte gekappt (Ruckler höchstens so viele wie Bilder, unsinnige weg)");
  const gesendet = []; let fehlt = true; const sb = async (pfad, init) => { if (fehlt) throw new Error("PGRST202 rpg_stat_bildzeit_buchen"); gesendet.push({ pfad, p: JSON.parse(init.body).p }); return 2; };
  check((await St.statBildzeitBuchen(sb)) === false && St.statBildzeiten().length === 2, "Migration 056 fehlt: bleibt im Speicher");
  fehlt = false; check((await St.statBildzeitBuchen(sb)) === true && gesendet.length === 1 && gesendet[0].pfad === "/rest/v1/rpc/rpg_stat_bildzeit_buchen" && gesendet[0].p.length === 2 && St.statBildzeiten().length === 0, "mit Migration: gebündelt gebucht, Speicher leer"); }
console.log("\nRückkehr aus dem Hintergrund (Leitstelle 02.12.)");
{ const m = new B.Bildzeiten(); let t = 1000; const bild = (dt) => { t += dt; m.bild(dt, "osthof/c1_1", t); };
  for (let i = 0; i < 100; i++) bild(16.7);
  m.verborgen(); t += 30000; m.rueckkehr(t); /* App 30 s weg, wieder da */
  for (let i = 0; i < 20; i++) bild(80); /* Neuaufbau: zähe Bilder in den ersten 2 s (das erste Bild danach hat keine Zeit, der Browser setzt letzt zurück) */
  t += 400; for (let i = 0; i < 60; i++) bild(16.7);
  const a = m.abschluss();
  check(a.bilder === 160 && a.ueber33 === 0 && a.haenger_ms < 20 && m.verworfen === 20, `Rückkehr: Neuaufbau verworfen (${m.verworfen} Bilder), keine Ruckler, Hänger ${a.haenger_ms} ms`); }
{ const m = new B.Bildzeiten(); let t = 1000; m.verborgen(); t += 1500; m.bild(1500, "x", t); t += 16.7; m.bild(16.7, "x", t); t += 1200; m.bild(1200, "x", t);
  const a = m.abschluss(); check(a.bilder === 2 && a.haenger_ms === 1200 && m.verworfen === 1, "Lücke über 1 s nach Verborgen-Sein zählt nicht; ein späterer echter Hänger schon"); }
{ const m = new B.Bildzeiten(); for (let i = 0; i < 10; i++) m.bild(40, "y"); const a = m.abschluss(); check(a.ueber33 === 10 && m.verworfen === 0, "ohne Rückkehr: Ruckler zählen wie bisher"); }
{ St.statZuruecksetzen(); St.statBildzeit({ sitzung: "0123456789abcdef", geraet: "handy", klasse: "iphone", bilder: 1000, orte: [{ ort: "osthof/c1_1", ruckler: 50, bilder: 900 }, { ort: "moor/c2_2", ruckler: 30, bilder: 99999 }, { ort: "alt/c3_3", ruckler: 5 }] });
  const o = St.statBildzeiten()[0].orte; check(o[0].bilder === 900 && o[1].bilder === 1000 && !("bilder" in o[2]), "Server: Bilder je Ort übernommen, auf die Bilder der Meldung gekappt, alte Meldungen ohne"); St.statZuruecksetzen(); }
{ const m = new B.Bildzeiten(); for (let i = 0; i < 90; i++) m.bild(16, "a"); for (let i = 0; i < 10; i++) m.bild(40, "a"); const a = m.abschluss(); check(a.orte[0].bilder === 100 && a.orte[0].ruckler === 10, "Browser: je Ort Ruckler und Bilder (10 von 100)"); }
console.log(f ? `\nBildzeiten: ${f} FEHLER` : "\nBildzeiten: alles in Ordnung"); process.exit(f ? 1 : 0);
