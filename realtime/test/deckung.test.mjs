/*
 * Riftmere – #201 Modularer Baukasten: was angelegte Teile am Helden verdecken (client/src/welt3d/deckung.ts).
 *  – Regeln mit festen Testdaten (Vereinigung der Stellen, Haar/Bart aus, alte Teile ohne Angabe wie bisher)
 *  – die echten Modelle (img/figuren-echt3d): Körper mit 8 Stellen und Hautbezug, Teile mit Deckung – geprüft, sobald die Baukasten-Modelle da sind
 * Aufruf (im Ordner realtime): node test/deckung.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, existsSync, unlinkSync } from "node:fs";
const WURZEL = new URL("..", import.meta.url).pathname, DATEI = join(tmpdir(), `riftmere-deckung-${process.pid}.mjs`);
await build({ entryPoints: [join(WURZEL, "client/src/welt3d/deckung.ts")], bundle: true, platform: "node", format: "esm", outfile: DATEI, logLevel: "error" });
const { datenAn, deckungAn, deckungIn, hautBezug, hautFest, hautStelle, verdecktDurch } = await import(DATEI); unlinkSync(DATEI);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const teil = (id) => id.replace(/[.[\]:/]/g, ""); /* wie held3d.ts */

console.log("Regeln");
{ const D = new Map([
    [teil("kopf.helm.eisenwacht"), { verdeckt: ["schaedel", "gesicht"], haar: false, bart: false }],
    [teil("kopf.helm.frostschleier"), { verdeckt: ["schaedel"], haar: false, bart: true }],
    [teil("ruestung.brust.steinvogt"), { verdeckt: ["rumpf"], haar: true, bart: true }],
    [teil("ruestung.beine.jaeger"), { verdeckt: ["becken", "beine", "fuesse"], haar: true, bart: true }]]);
  const a = verdecktDurch(["waffe.schwert", "kopf.helm.eisenwacht", "ruestung.brust.steinvogt", "ruestung.beine.jaeger"], D, teil);
  check([...a.stellen].sort().join() === "becken,beine,fuesse,gesicht,rumpf,schaedel", `Vereinigung der verdeckten Stellen (${[...a.stellen].join(", ")}); Arme und Hände bleiben bei der Löwenwacht frei`);
  check(a.haarAus && a.bartAus, "geschlossener Helm: Frisur und Bart aus");
  const b = verdecktDurch(["kopf.helm.frostschleier"], D, teil); check(b.haarAus && !b.bartAus && !b.stellen.has("gesicht"), "Helm mit freiem Gesicht: Frisur aus, Bart bleibt");
  const c = verdecktDurch(["ruestung.brust.steinvogt"], D, teil); check(!c.haarAus && !c.bartAus && c.stellen.size === 1, "ohne Helm: Frisur und Bart bleiben");
  const d = verdecktDurch(["kopf.helm.alt"], D, teil); check(d.haarAus && !d.bartAus && d.stellen.size === 0, "Helm ohne Angabe (alt oder noch ladend): wie bisher – Frisur aus, Bart bleibt, kein Körper aus");
  const e = verdecktDurch([], D, teil); check(e.stellen.size === 0 && !e.haarAus && !e.bartAus, "nichts angelegt: alles sichtbar"); }
{ const eltern = { userData: { verdeckt: ["rumpf", 3], haar: false } }, kind = { userData: {}, parent: eltern };
  const d = deckungAn(kind); check(d && d.verdeckt.join() === "rumpf" && d.haar === false && d.bart === true, "Deckung vom Elternknoten, fehlender Bart = bleibt, ungültige Stellen fallen weg");
  check(deckungAn({ userData: { stelle: "rumpf" } }) === null && datenAn(null, "x") === null, "Knoten ohne Deckung: keine");
  const netze = [{ isMesh: true, userData: { verdeckt: ["rumpf"], haar: true, bart: true } }, { isMesh: true, userData: { verdeckt: ["arme", "rumpf"], haar: true, bart: false } }, { isMesh: false, userData: { verdeckt: ["beine"] } }, { isMesh: true, userData: {} }];
  const ganz = deckungIn({ traverse: (fn) => netze.forEach(fn) });
  check(ganz && ganz.verdeckt.join() === "rumpf,arme" && ganz.haar && !ganz.bart, `Teil aus mehreren Netzen: Deckung aus allen Netzen (${ganz && ganz.verdeckt.join(", ")}; Bart aus, sobald ein Netz ihn verdeckt)`);
  check(deckungIn({ traverse: (fn) => [{ isMesh: true, userData: {} }].forEach(fn) }) === null, "Teil ohne Angabe an allen Netzen: keine Deckung");
  check(hautFest({ userData: { stelle: "rumpf", haut_fest: true } }) && !hautFest({ userData: { haut_fest: "ja" } }) && !hautFest({ userData: {} }), "#202: feste Hautfarbe nur bei haut_fest: true");
  check(hautStelle({ userData: { stelle: "arme", haut: true } }) && !hautStelle({ userData: { stelle: "rumpf", haut: false } }) && hautStelle({ userData: { stelle: "rumpf" } }), "#202: Hautfarbe nur auf Hautstellen (haut: false = Kleidung bleibt), ohne Angabe wie bisher");
  check(hautBezug({ userData: { stelle: "arme", haut_bezug: 135.1 } }) === 135.1 && hautBezug({ userData: { haut_bezug: 0 } }) === null && hautBezug({ userData: {} }) === null, "Hautbezug aus der Grundfigur, sonst keiner"); }

/** glTF-JSON einer .glb (nur der JSON-Block) */
const gltf = (p) => { const b = readFileSync(p); const n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()); };
console.log("Echte Modelle (img/figuren-echt3d)");
for (const g of ["mann", "frau"]) { const p = join(WURZEL, "..", "img/figuren-echt3d", `base${g}3d.glb`); if (!existsSync(p)) { check(false, `base${g}3d.glb fehlt`); continue; }
  const k = gltf(p).nodes.filter((n) => /^koerper/.test(n.name || ""));
  if (!k.some((n) => n.extras && n.extras.stelle)) { console.log(`  (base${g}3d: noch der Körper von vor dem Baukasten – ${k.length} Netz(e) ohne Stellen; held3d nutzt dann den alten Hautbezug)`); continue; }
  const stellen = k.map((n) => n.extras && n.extras.stelle).filter(Boolean).sort();
  const GRUND = ["arme", "becken", "beine", "fuesse", "gesicht", "haende", "rumpf", "schaedel"]; /* dazu dürfen Stellen kommen, die nichts verdeckt (hals) */
  check(GRUND.every((s) => stellen.includes(s)) && new Set(stellen).size === stellen.length, `base${g}3d: Körperstellen (${stellen.join(", ")})`);
  check(k.every((n) => n.extras && ((typeof n.extras.haut_bezug === "number" && n.extras.haut_bezug > 0) || n.extras.haut_fest === true)), `base${g}3d: jede Stelle trägt den Hautbezug oder eine feste Haut (#202) (${k[0].extras && k[0].extras.haut_bezug})`);
  const haut = k.filter((n) => n.extras && n.extras.haut === true).map((n) => n.extras.stelle).sort(), kleid = k.filter((n) => n.extras && n.extras.haut === false).map((n) => n.extras.stelle);
  if (k.some((n) => n.extras && "haut" in n.extras)) check(haut.includes("gesicht") && haut.includes("haende") && !haut.includes("rumpf") && kleid.includes("rumpf"), `base${g}3d: Hautstellen ${haut.join(", ")} · Kleidung ${kleid.join(", ")}`);
  const ordner = p.replace(/\.glb$/, ".teile"); if (!existsSync(ordner)) continue; const { readdirSync } = await import("node:fs");
  const dateien = readdirSync(ordner).filter((d) => /^(kopf\.helm|ruestung)\..*\.glb$/.test(d) && !/\.mobil\.glb$/.test(d)); let ohne = [], fremd = [];
  for (const d of dateien) { const ex = gltf(join(ordner, d)).nodes.map((n) => n.extras).filter((x) => x && "verdeckt" in x); if (!ex.length) ohne.push(d); else for (const s of ex[0].verdeckt) if (!stellen.includes(s)) fremd.push(d + ":" + s); }
  check(dateien.length - ohne.length > 0, `base${g}3d: ${dateien.length - ohne.length} von ${dateien.length} Helmen und Rüstungsteilen sagen, was sie verdecken`);
  if (ohne.length) console.log(`  (ohne Angabe – Körper bleibt darunter sichtbar, Helm blendet nur die Frisur aus: ${ohne.join(", ")})`);
  /* eine Stelle, die der Körper (noch) nicht hat, schadet nicht – sie blendet nichts aus (Fabrik: „ausschnitt“) */
  if (fremd.length) console.log(`  (base${g}3d: Stellen ohne Körpernetz in verdeckt – ohne Wirkung: ${[...new Set(fremd.map((x) => x.split(":")[1]))].join(", ")} an ${fremd.length} Teil(en))`); }

console.log(f ? `Deckung (#201): ${f} FEHLER` : "Deckung (#201): alles in Ordnung"); process.exit(f ? 1 : 0);
