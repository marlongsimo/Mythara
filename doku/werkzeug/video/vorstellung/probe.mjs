// node probe.mjs x y region schritte.mjs  – lädt, führt schritte(p, R) aus
import * as R from "./rec.mjs";
const [x, y, reg, datei] = process.argv.slice(2);
await R.starten();
const p = await R.oeffnen([+x, +y, reg]);
try { const m = await import("./" + datei); await m.default(p, R); } catch (e) { console.error("FEHLER", e); }
console.error("seitenfehler:", p.fehler.filter((f) => !/404/.test(f)).slice(0, 5));
await R.ende(); process.exit(0);
