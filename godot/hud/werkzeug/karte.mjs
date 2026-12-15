// Aktualisiert in hud/daten/karte.json die Symbole aus den Spielsystemen (realtime/shared/kartensymbole.ts: SPIEL_SYMBOLE, SPIEL_SYMBOL_NAMEN –
// Fanggründe, Bindesteine, Kochstellen, Taverne). Die Symbole der Welt, Ortsnamen und Gebiete bleiben unverändert (kommen aus der Welt-Pipeline).
// Läuft wiederholbar: Einträge mit Spielsymbol-Kennung werden entfernt und neu angehängt; zweiter Lauf ändert nichts.
// Ausnahme Taverne: weitere Tavernen kommen aus den Läden (laeden.ts, ladenArt in client/src/ladensymbole.ts) – dort wird nur der Eintrag
// ersetzt, der an derselben Stelle wie die Spiel-Taverne steht (10 Felder). Läden und Banken fasst dieses Werkzeug nicht an.
// Start (aus godot): node hud/werkzeug/karte.mjs   (braucht realtime/node_modules mit esbuild)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
import { RT } from "../../pfade.mjs";
const hier = path.dirname(url.fileURLToPath(import.meta.url)), req = createRequire(path.join(RT, "package.json"));
const lade = (f) => { const o = req("esbuild").buildSync({ entryPoints: [path.join(RT, f)], bundle: true, platform: "node", format: "cjs", write: false, logLevel: "silent" }); const m = { exports: {} }; new Function("module", "exports", "require", o.outputFiles[0].text)(m, m.exports, req); return m.exports; };
const { SPIEL_SYMBOLE, SPIEL_SYMBOL_NAMEN } = lade("shared/kartensymbole.ts");
const datei = path.join(hier, "..", "daten", "karte.json");
const karte = JSON.parse(fs.readFileSync(datei, "utf8"));
const spiel = new Set(Object.keys(SPIEL_SYMBOL_NAMEN));
const r1 = (v) => Math.round(v * 10) / 10;
const alt = karte.symbole.length;
const nah = (s) => SPIEL_SYMBOLE.some((q) => q.s === s.s && Math.hypot(q.x - s.x, q.y - s.y) < 10);
karte.symbole = karte.symbole.filter((s) => !(spiel.has(s.s) && (s.s === "taverne" ? nah(s) : true))).concat(SPIEL_SYMBOLE.map((s) => ({ s: s.s, x: r1(s.x), y: r1(s.y) })));
karte.symbolNamen = { ...karte.symbolNamen, ...SPIEL_SYMBOL_NAMEN };
fs.writeFileSync(datei, JSON.stringify(karte));
console.log(`karte.json: ${alt} → ${karte.symbole.length} Symbole (davon ${SPIEL_SYMBOLE.length} aus den Spielsystemen)`);
