/*
 * Riftmere – einfache Bot-Markierung (Sicherheitsprüfung 16.12.): gleichförmige Abstände über viele Aktionen und sehr lange Sitzungen ergeben eine
 * Protokollzeile „Bot-Verdacht“, unregelmäßiges (menschliches) Spiel nicht. Nichts wird gesperrt. Ohne Server.
 * Aufruf (im Ordner realtime): node test/bot-markierung.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-bot-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./server/src/botmerker";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const zeilen = []; M.botMelderSetzen((z) => zeilen.push(z));
let t = 1_000_000; M.botSitzung("bot", true, t); for (let i = 0; i < 80; i++) { t += 2400 + (i % 2); M.botAktion("bot", t); }
check(zeilen.some((z) => /bot – .*fast gleichen Abstand/.test(z)), "Bot: 80 Aktionen im Abstand 2,4 s → „Bot-Verdacht“");
check(zeilen.filter((z) => /bot –/.test(z)).length === 1, "nur eine Zeile, nicht je Aktion");
zeilen.length = 0; let z = 1; const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
t = 1_000_000; M.botSitzung("mensch", true, t); for (let i = 0; i < 200; i++) { t += 1500 + zufall() * 3000; M.botAktion("mensch", t); }
check(!zeilen.length, "Mensch: unregelmäßige Abstände → keine Zeile");
M.botSitzung("lang", true, 0); M.botAktion("lang", 13 * 3600_000); check(zeilen.some((x) => /lang – seit 13 h/.test(x)), "13 h am Stück → Zeile");
M.botSitzung("lang", false); M.botSitzung("lang", true, 20 * 3600_000); zeilen.length = 0; M.botAktion("lang", 21 * 3600_000); check(!zeilen.length, "nach neuem Anmelden zählt die Zeit neu");
console.log(f ? `\nBot-Markierung: ${f} FEHLER` : "\nBot-Markierung: alles in Ordnung"); process.exit(f ? 1 : 0);
