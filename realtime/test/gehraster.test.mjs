/*
 * Riftmere – Gehraster der Kampfwelt ohne Text-Umweg (Ladezeit am Handy, Leitstelle 02.12., Befund Bugs):
 *  – weltRaster() baut das Raster direkt aus den Lauflängen; Feld für Feld gleich dem alten Weg (Lauflängen → Zeilen → setzeKarte)
 *  – setzeKarte nimmt das fertige Raster (geteilt, nie beschrieben): zweites Setzen kostet fast nichts, kein Wasser auf der Weltkarte
 *  – schnell: am Rechner deutlich unter 1 s (vorher etwa 2,2 s; 4× gedrosselt im Browser vorher 8,7 s, nachher 0,1 s)
 *  – kleine Karten (Kampagnen) unverändert über Zeilen
 * Aufruf: node test/gehraster.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-gehraster-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * as KT from "./shared/karten"; export * as K from "./shared/karte"; export { WELTKAMPF } from "./shared/weltzonen";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { KT, K, WELTKAMPF } = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };

const t0 = performance.now(); K.setzeKarte(KT.KARTEN.welt, KT.FEIN); const dt = performance.now() - t0; const A = K.karteJetzt();
check(dt < 1000, `setzeKarte(welt): ${dt.toFixed(0)} ms (vorher etwa 2.200 ms)`);
/* der alte Weg, wie er bis 02.12. in karten.ts stand: Lauflängen per Regex, je Region in Zeilen, frei wo irgendeine Region frei ist */
const X0 = Math.min(...WELTKAMPF.map((z) => z.x0)), Y0 = Math.min(...WELTKAMPF.map((z) => z.y0)), B = Math.max(...WELTKAMPF.map((z) => z.x0 + z.b)) - X0, H = Math.max(...WELTKAMPF.map((z) => z.y0 + z.h)) - Y0;
const alt = new Uint8Array(B * H);
for (const z of WELTKAMPF) { const dx = z.x0 - X0, dy = z.y0 - Y0; (z.lauf || z.zeilen).forEach((l, j) => { let i = dx; for (const m of l.matchAll(/(\d*)([^\d])/g)) { const n = m[1] ? Number(m[1]) : 1; if (m[2] === ".") alt.fill(1, (dy + j) * B + i, (dy + j) * B + i + n); i += n; } }); }
check(A.KB === B && A.KH === H, `Größe ${A.KB} × ${A.KH}`);
let anders = 0, frei = 0; for (let k = 0; k < alt.length; k++) { if (alt[k] === A.FELS[k]) anders++; if (alt[k]) frei++; }
check(anders === 0 && frei > 1e6, `Feld für Feld gleich dem alten Weg (${frei} freie Felder, ${anders} Abweichungen)`);
check(A.WASSER.length === A.FELS.length && !A.WASSER.some((v) => v), "kein Wasser auf der Weltkarte");
const t1 = performance.now(); K.setzeKarte(KT.KARTEN.welt, KT.FEIN); const B2 = K.karteJetzt();
check(B2.FELS === A.FELS && performance.now() - t1 < 100, `zweites Setzen: dasselbe Feld, ${(performance.now() - t1).toFixed(1)} ms`);
check(K.begehbar(A.START[0].x, A.START[0].y), "Startpunkt begehbar");
{ const z = KT.KARTEN.welt.zeilen; let ok = z.length === H; for (let j = 0; ok && j < H; j += 211) for (let i = 0; i < B; i += 17) if ((z[j][i] === ".") !== !A.FELS[j * B + i]) { ok = false; break; } check(ok, "Alt-Leser: zeilen passen zum Raster"); }
{ const k = Object.entries(KT.KARTEN).find(([id, x]) => id !== "welt" && !x.raster && x.zeilen && x.zeilen.length < 40); K.setzeKarte(k[1], KT.FEIN); const C = K.karteJetzt();
  check(C.KB === k[1].zeilen[0].length * (k[1].feinZeilen ? 1 : KT.FEIN) && C.FELS !== A.FELS, `kleine Karte „${k[0]}“ wie bisher über Zeilen (${C.KB} × ${C.KH})`); }
console.log(f ? `\n${f} Fehler` : "\nAlles grün"); process.exit(f ? 1 : 0);
