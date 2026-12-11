/*
 * Riftmere – Ortsmauern ohne Lücken (Hotfix 11.12., Wälle aus #342): Palisaden sind 0,8 Felder dünn; lagen sie auf einer Feldgrenze (y = …,85),
 * traf keine Zeile 4 von 9 Messpunkten – im Gehraster blieb die Mauer offen, man lief hindurch. sperrFelder (shared/welt/bau.ts) schließt das.
 * Aufruf (im Ordner realtime): node test/mauer-luecken.test.mjs
 */
import { build } from "esbuild"; import { writeFileSync, unlinkSync, readFileSync } from "node:fs";
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const r = await build({ stdin: { contents: 'export { sperrFelder } from "./shared/welt/bau";', resolveDir: ".", loader: "ts" }, bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent" });
const datei = new URL("./mauer-luecken.gebaut.mjs", import.meta.url); writeFileSync(datei, r.outputFiles[0].text);
const { sperrFelder } = await import(datei.href); unlinkSync(datei);
const B = JSON.parse(readFileSync("welt/bibliothek/objekte.json", "utf8")), L = Array.isArray(B) ? B : B.objekte || Object.values(B), def = L.find((o) => o && o.id === "dorf_palisade_01");
check(def && def.kollision && def.kollision.h < 1, `Palisade aus der Bibliothek: dünne Kollision (${JSON.stringify(def && def.kollision)})`);
/* waagerechte Mauer wie die Nordseite der Waldmark: Stücke alle 2 Felder bei y = 56,35 (Weltfeld …,35 wie in der Waldmark), Tor (Lücke) bei x = 30–33 */
const set = new Set(); for (let x = 17; x <= 45; x += 2) if (x < 30 || x > 33) for (const [i, j] of sperrFelder({ objekt: "dorf_palisade_01", x, y: 56.35 }, def)) set.add(i + "," + j);
const spalteZu = (i) => [55, 56, 57].some((j) => set.has(i + "," + j));
const mauer = []; for (let i = 17; i <= 28; i++) mauer.push(i); const offen = mauer.filter((i) => !spalteZu(i));
check(!offen.length, `waagerechte Mauer ohne Lücke (Spalten 17–28 gesperrt${offen.length ? ", offen: " + offen.join(" ") : ""})`);
check(!spalteZu(31) && !spalteZu(32), "am Tor (Spalten 31–32) bleibt der Weg frei");
check([...set].every((k) => [55, 56].includes(Number(k.split(",")[1]))), "die Mauer ist nur eine Zeile dick (keine Doppelreihe)");
/* senkrechte Mauer (dreh 90) auf einer Feldgrenze */
const s2 = new Set(); for (let y = 10; y <= 20; y += 2) for (const [i, j] of sperrFelder({ objekt: "dorf_palisade_01", x: 40.35, y, dreh: 90 }, def)) s2.add(i + "," + j);
const zeilen = []; for (let j = 10; j <= 20; j++) if (![39, 40, 41, 42].some((i) => s2.has(i + "," + j))) zeilen.push(j);
check(!zeilen.length, `senkrechte Mauer (dreh 90) ohne Lücke${zeilen.length ? " – offen: " + zeilen.join(" ") : ""}`);
console.log(f ? `\nMauer-Lücken: ${f} FEHLER` : "\nMauer-Lücken: alles in Ordnung"); process.exit(f ? 1 : 0);
