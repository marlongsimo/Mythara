/*
 * Riftmere – Sicherheitsprüfung 16.12. (Laden-Kreislauf): Kein Händler und kein Trödler zahlt für einen Gegenstand mehr, als er im billigsten Laden kostet.
 * Sonst brächte Kaufen hier und Verkaufen dort endlos Splitter (Befund: gebratener Seeaal, Netzbucht 10 → Fischmarkt Kielmund 11). Ohne Server.
 * Aufruf (im Ordner realtime): node test/laden-kreislauf.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-laden-kreislauf-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/laeden";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
const gekauft = new Set(Object.values(M.LAEDEN).filter((L) => !L.troedler).flatMap((L) => L.waren.map((w) => w.g)));
let n = 0; const zuHoch = [];
for (const L of Object.values(M.LAEDEN)) for (const g of gekauft) { const a = M.ankaufPreis(L, g); if (a === null) continue; n++; const b = M.billigsterPreis(g); if (b !== undefined && a > b) zuHoch.push(`${L.id}: ${g} ${a} > ${b}`); }
check(n > 50 && !zuHoch.length, `${n} Ankaufpreise geprüft: keiner über dem billigsten Ladenpreis` + (zuHoch.length ? " – " + zuHoch.slice(0, 5).join("; ") : ""));
const aal = "fisch_seeaal_gebraten", fm = M.LAEDEN.kielmund_fischmarkt;
check(fm && M.ankaufPreis(fm, aal) === 10 && M.billigsterPreis(aal) === 10, `Befund Seeaal: Ankauf ${fm ? M.ankaufPreis(fm, aal) : "–"} ≤ billigster Preis ${M.billigsterPreis(aal)}`);
const T = Object.values(M.LAEDEN).find((L) => L.troedler);
check(!T || [...gekauft].every((g) => { const a = M.ankaufPreis(T, g); return a === null || a <= M.billigsterPreis(g); }), "Trödler zahlt nie mehr als der billigste Laden");
console.log(f ? `\nLaden-Kreislauf: ${f} FEHLER` : "\nLaden-Kreislauf: alles in Ordnung"); process.exit(f ? 1 : 0);
