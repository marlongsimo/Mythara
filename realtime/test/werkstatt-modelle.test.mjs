/*
 * Riftmere – #227: jede Esse und jeder Amboss aus shared/handwerk.ts (STATIONEN, WERKSTAETTEN) liegt am Modell in der Schmiede, nicht in der Tür.
 * Die Modelle kommen aus dem Bauplan (welt/bibliothek/bauplaene.json): Amboss = innen.moebel art "amboss", Esse = der Kamin über dem Essenblock
 * (zubehoer art "esse" von x0 bis x1). Lage wie in werkzeug/welt/bedienstellen.mjs: x = X + o.x + m.x·s·(spiegeln ? −1 : 1), y = Y + o.y − m.d·s.
 * Geprüft: Abstand Stelle ↔ nächstes Modell derselben Art < 1,5 Felder. Aufruf (im Ordner realtime): node test/werkstatt-modelle.test.mjs
 */
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const R = new URL("..", import.meta.url).pathname, datei = join(tmpdir(), `riftmere-werkstattmodelle-${process.pid}.mjs`);
await build({ stdin: { contents: 'export { STATIONEN, WERKSTAETTEN } from "./shared/handwerk";', resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const { STATIONEN, WERKSTAETTEN } = await import(datei);
const bp = JSON.parse(readFileSync(join(R, "welt/bibliothek/bauplaene.json"), "utf8")), PLAENE = Array.isArray(bp) ? bp : bp.bauplaene || Object.values(bp);
const BAU = new Map((Array.isArray(PLAENE) ? PLAENE : Object.values(PLAENE)).map((p) => [p.id, p]));
/* Modellpunkte je Bauplan, in Bauplan-Koordinaten (x quer, d Tiefe ab Vorderkante) */
const punkte = (p) => { const aus = []; for (const m of p.innen?.moebel || []) if (m.art === "amboss") aus.push({ art: "amboss", x: m.x, d: m.d });
  for (const e of (p.zubehoer || []).filter((z) => z.art === "esse")) for (const k of (p.zubehoer || []).filter((z) => z.art === "kamin" && z.x >= e.x0 && z.x <= e.x1)) aus.push({ art: "esse", x: k.x, d: k.d });
  return aus; };
const modelle = [];
for (const n of readdirSync(join(R, "welt/regionen"))) { const rj = join(R, "welt/regionen", n, "region.json"), oj = join(R, "welt/regionen", n, "objekte.json"); if (!existsSync(rj) || !existsSync(oj)) continue;
  const [X, Y] = JSON.parse(readFileSync(rj, "utf8")).ursprung.map((v) => v * 32), oo = JSON.parse(readFileSync(oj, "utf8")), liste = Array.isArray(oo) ? oo : oo.objekte || [];
  for (const o of liste) { const p = BAU.get(o.objekt); if (!p) continue; const s = o.s ?? 1;
    for (const m of punkte(p)) modelle.push({ art: m.art, haus: `${n}/${o.id}`, x: X + o.x + m.x * s * (o.spiegeln ? -1 : 1), y: Y + o.y - m.d * s }); } }
let f = 0; const check = (ok, t) => { console.log((ok ? "  ✓ " : "  ✗ ") + t); if (!ok) f++; };
console.log(`\nEsse und Amboss am Modell (${modelle.length} Modelle in Bauplänen)`);
check(modelle.some((m) => m.art === "esse") && modelle.some((m) => m.art === "amboss"), "Baupläne liefern Essen und Ambosse");
const stellen = [{ id: "esse (STATIONEN)", station: "esse", ...STATIONEN.esse }, { id: "amboss (STATIONEN)", station: "amboss", ...STATIONEN.amboss }, ...WERKSTAETTEN.filter((w) => w.station === "esse" || w.station === "amboss")];
for (const w of stellen) { let best = null, d = Infinity; for (const m of modelle) if (m.art === w.station) { const a = Math.hypot(m.x - w.x, m.y - w.y); if (a < d) { d = a; best = m; } }
  check(d < 1.5, `${w.id} ${w.x}|${w.y}: ${best ? `${best.haus} ${best.x.toFixed(1)}|${best.y.toFixed(1)}, Abstand ${d.toFixed(2)}` : "kein Modell"}`); }
console.log(f ? `\n${f} Fehler` : "\nWerkstatt-Modelle: alles in Ordnung"); process.exit(f ? 1 : 0);
