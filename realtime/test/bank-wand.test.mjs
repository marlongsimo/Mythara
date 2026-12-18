/*
 * Riftmere – Bank nicht durch die Wand (Bugfix des Nutzers 15.12. und Build 112, Befund Godot-Bugs): nahAnBank und nahAnBankkiste (shared/bank.ts) zählten nur den Abstand
 * (≤ BANK_WEIT), auch durch eine Mauer. Jetzt muss der Spieler in wenigen Schritten über freie Felder bis an den Schalter, den Schalter des Bankiers oder die Kiste kommen.
 * Geprüft je Schalter und Kiste: an der Stelle selbst ja; auf jedem freien Feld im Abstand, von dem aus man nur um die Wand herum hinkäme: nein.
 * Aufruf (im Ordner realtime): node test/bank-wand.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-bank-wand-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { BANKSCHALTER, BANKKISTEN, BANKIERS, BANK_WEIT, nahAnBank, nahAnBankkiste, schalterSicht } from "./shared/bank"; export { versperrt, werkstattErreichbar } from "./shared/handwerk"; import "./shared/zunft";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/** freie Felder im Abstand BANK_WEIT um die Stelle, die man nicht in wenigen Schritten erreicht (hinter einer Wand) */
const hinterWand = (z) => { const aus = []; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = Math.floor(z.x) + dx + 0.5, y = Math.floor(z.y) + dy + 0.5;
  if (Math.hypot(x - z.x, y - z.y) > M.BANK_WEIT || M.versperrt(Math.floor(x), Math.floor(y)) || M.werkstattErreichbar(x, y, z)) continue; aus.push([x, y]); } return aus; };
let wand = 0, durch = [], amOrt = [];
for (const S of M.BANKSCHALTER) { if (!M.nahAnBank(S.ort, S.x, S.y)) amOrt.push(S.id);
  for (const [x, y] of hinterWand(S)) { wand++; if (M.nahAnBank(S.ort, x, y) && !M.BANKSCHALTER.some((T) => T !== S && Math.hypot(T.x - x, T.y - y) <= M.BANK_WEIT && M.werkstattErreichbar(x, y, T))) durch.push(`${S.id}@${x},${y}`); } }
check(!amOrt.length, `an jedem Schalter geht die Bank auf (${M.BANKSCHALTER.length})` + (amOrt.length ? " – nicht: " + amOrt.join(", ") : ""));
check(wand > 0 && !durch.length, `hinter der Wand eines Schalters geht sie nicht auf (${wand} Felder geprüft)` + (durch.length ? " – durch die Wand: " + durch.slice(0, 5).join("; ") : ""));
let kWand = 0; const kDurch = [], kOrt = [];
for (const K of M.BANKKISTEN) { if (!M.nahAnBankkiste(K.ort, K.x, K.y)) kOrt.push(K.id);
  for (const [x, y] of hinterWand(K)) { kWand++; if (M.nahAnBankkiste(K.ort, x, y) && !M.BANKKISTEN.some((T) => T !== K && Math.hypot(T.x - x, T.y - y) <= M.BANK_WEIT && M.werkstattErreichbar(x, y, T))) kDurch.push(`${K.id}@${x},${y}`); } }
check(!kOrt.length, `an jeder Bankkiste geht sie auf (${M.BANKKISTEN.length})` + (kOrt.length ? " – nicht: " + kOrt.join(", ") : ""));
check(!kDurch.length, `hinter der Wand einer Bankkiste nicht (${kWand} Felder geprüft)` + (kDurch.length ? " – durch die Wand: " + kDurch.slice(0, 5).join("; ") : ""));
/* Bankier: wer an seinem Schalter steht, kommt an die Bank; hinter der Rückwand des Bankhauses nicht */
const B = M.BANKIERS.find((b) => b.schalter === "bankschalter_links"), S = B && M.BANKSCHALTER.find((s) => s.id === B.schalter);
check(B && S && M.nahAnBank(B.ort, S.x, S.y), "beim Bankier (Lorenz, Waldmark) vom Schalter aus: ja");
const hinten = B && hinterWand(B).filter(([x, y]) => !M.BANKSCHALTER.some((T) => Math.hypot(T.x - x, T.y - y) <= M.BANK_WEIT && M.werkstattErreichbar(x, y, T)));
check(hinten && hinten.every(([x, y]) => !M.nahAnBank(B.ort, x, y)), `beim Bankier durch die Wand: nein (${hinten ? hinten.length : 0} Felder)`);
/* Build 112 (Godot-Bugs): vor der Südwand der Waldmark-Bank, neben der Tür – der Weg durch die Tür ist kurz, aber die Mauer steht zwischen Held und Schalter (freie Sicht) */
check(!M.nahAnBank("waldmark", 6457.5, 6429.5) && !M.nahAnBank("waldmark", 6456.5, 6429.5), "vor der Südwand neben der Tür (Waldmark): nein");
check(M.nahAnBank("waldmark", 6458.5, 6429.5), "in der offenen Tür der Waldmark-Bank: ja");
check(M.schalterSicht(6457.5, 6427.5, { x: 6457.6, y: 6427.1 }) && !M.schalterSicht(6457.5, 6429.5, { x: 6457.6, y: 6427.1 }), "freie Sicht: am Stehplatz ja, durch die Mauer nein");
console.log(f ? `\nBank-Wand: ${f} FEHLER` : "\nBank-Wand: alles in Ordnung"); process.exit(f ? 1 : 0);
