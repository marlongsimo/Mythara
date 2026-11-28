/*
 * Mythara – alle 3D-Modelle unter img/ müssen Meshopt-komprimiert sein (EXT_meshopt_compression), sonst lädt das Spiel unnötig große Dateien.
 * Wunsch der Leitstelle (nach Ausgabe 1b). Läuft im Workflow „Tests“ (Job server) und in „Modelle“ (nur bei geänderten .glb).
 * Abhilfe bei Fehlern:  cd realtime && node werkzeug/modelle_komprimieren.mjs
 * Aufruf:  node .github/scripts/glb-pruefen.mjs   (im Hauptordner)
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
const IMG = "img";
if (!existsSync(IMG)) { console.log("kein img/ – nichts zu prüfen"); process.exit(0); }
const alle = (d) => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? alle(f) : n.endsWith(".glb") ? [f] : []; });
const ohne = [];
for (const f of alle(IMG)) { try { const b = readFileSync(f); if (b.readUInt32LE(0) !== 0x46546c67) { ohne.push(f + " (keine glb-Datei)"); continue; }
  const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString("utf8"));
  if (!(j.extensionsUsed || []).includes("EXT_meshopt_compression") && (j.meshes || []).length) ohne.push(f); }
  catch (e) { ohne.push(f + " (nicht lesbar: " + e.message + ")"); } }
if (ohne.length) { console.log(`::error::${ohne.length} Modelle unter img/ sind nicht Meshopt-komprimiert – bitte „cd realtime && node werkzeug/modelle_komprimieren.mjs“`); for (const f of ohne) console.log("  " + f); process.exit(1); }
console.log("alle Modelle unter img/ sind Meshopt-komprimiert");
