/*
 * Welt-Test „Wege sind sicher“ (KANON, Nutzer 28.11.): Auf klaren Wegen (Erdweg, Steinweg, Pflaster) greift kein Gegner an.
 * Für jeden Gegner der offenen Welt aus shared/weltzonen.ts: Abstand Lager → nächstes Wegfeld > Wandern + Aggro + 2 Felder Reserve;
 * Streifgebiete: im Rechteck plus Aggro + 2 liegt kein Wegfeld. Friedliche Gegner (aggressiv: false) zählen nicht.
 * Bewusste Ausnahmen (Wegelagerer einer Quest, mit Grund) stehen in welt/wegsicher_ausnahmen.json. Gleiche Regel wie werkzeug/welt/wegsicher.py.
 * Aufruf (im Ordner realtime, nach weltzonen.py): node test/welt-wegsicher.test.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WELT } from "../werkzeug/welt/laden.mjs";

let ok = true; const check = (b, t, e = []) => { console.log(`  ${b ? "✓" : "✗"} ${t}`); if (!b) { ok = false; for (const z of e.slice(0, 20)) console.log("      " + z); } };
const C = 32, RESERVE = 2, WEG = new Set(["e", "k", "p"]), RT = join(WELT, "..");
const cfg = readFileSync(join(RT, "shared", "config.ts"), "utf8"), K_AGGRO = +cfg.match(/AGGRO:\s*([\d.]+)/)[1];
const ART = {}; for (const m of cfg.matchAll(/^ {2}([a-z_0-9]+): \{ name:([\s\S]*?)(?=^ {2}[a-z_0-9]+: \{ name:|$(?![\s\S]))/gm)) { const a = m[2].match(/aggroReich:\s*([\d.]+)/); ART[m[1]] = { aggro: a ? +a[1] : null, friedlich: /aggressiv:\s*false/.test(m[2]) }; }
const zt = join(RT, "shared", "weltzonen.ts"); if (!existsSync(zt)) { console.log("✗ shared/weltzonen.ts fehlt – erst python3 werkzeug/weltzonen.py"); process.exit(1); }
const ZONEN = readFileSync(zt, "utf8").split("\n").map((l) => l.trim()).filter((l) => l.startsWith('{"region"')).map((l) => JSON.parse(l.replace(/,$/, "")));
const AUS = existsSync(join(WELT, "wegsicher_ausnahmen.json")) ? JSON.parse(readFileSync(join(WELT, "wegsicher_ausnahmen.json"), "utf8")).ausnahmen : [];
const ausgenommen = (z, l, x, y) => AUS.some((a) => (a.region === z.region || !a.region) && (!a.art || a.art === l.art) && Math.hypot(a.x - x, a.y - y) <= (a.r ?? 3));

/* Wegfelder der Oberwelt (Feld-Raster) und Abstandsabfrage über ein grobes Raster der Wegfelder */
const weg = new Map(), regionen = new Set();
for (const n of readdirSync(join(WELT, "regionen"))) { const rp = join(WELT, "regionen", n, "region.json"); if (!existsSync(rp)) continue; const r = JSON.parse(readFileSync(rp, "utf8")); if (r.ebene || r.entwurf) continue; regionen.add(n);
  const ux = r.ursprung[0] * C, uy = r.ursprung[1] * C;
  readFileSync(join(WELT, "regionen", n, "gelaende.txt"), "utf8").split("\n").forEach((z, j) => { for (let i = 0; i < z.length; i++) if (WEG.has(z[i])) { const x = ux + i, y = uy + j, k = `${x >> 4},${y >> 4}`; if (!weg.has(k)) weg.set(k, []); weg.get(k).push([x + 0.5, y + 0.5]); } }); }
const wegab = (x, y, max) => { let best = Infinity; const r = Math.ceil(max / 16) + 1; for (let a = (x >> 4) - r; a <= (x >> 4) + r; a++) for (let b = (y >> 4) - r; b <= (y >> 4) + r; b++) for (const [px, py] of weg.get(`${a},${b}`) || []) { const d = Math.hypot(px - x, py - y); if (d < best) best = d; } return best; };
const wegImRechteck = (x0, y0, x1, y1) => { let n = 0; for (let a = Math.floor(x0) >> 4; a <= Math.floor(x1) >> 4; a++) for (let b = Math.floor(y0) >> 4; b <= Math.floor(y1) >> 4; b++) for (const [px, py] of weg.get(`${a},${b}`) || []) if (px >= x0 && px <= x1 && py >= y0 && py <= y1) n++; return n; };

const fehler = [], streif = []; let geprueft = 0, aus = 0;
for (const z of ZONEN) { if (!regionen.has(z.region)) continue; const za = z.aggro;
  for (const l of z.lager) { const a = ART[l.art] || {}; if (a.friedlich || (za === 0 && a.aggro == null)) continue;
    const aggro = a.aggro ?? l.aggro ?? za ?? K_AGGRO, wd = l.wandern ?? z.wandern ?? 4, x = z.x0 + l.x * 2, y = z.y0 + l.y * 2; geprueft++;   /* wie sim.ts: Gegnerart, dann Lager (LAGER_REICH), dann Zone */
    if (ausgenommen(z, l, x, y)) { aus++; continue; }
    if (l.streif) { const s = l.streif.map((v) => v * 2), r = aggro + RESERVE, n = wegImRechteck(z.x0 + s[0] - r, z.y0 + s[1] - r, z.x0 + s[2] + r, z.y0 + s[3] + r); if (n) streif.push(`${z.name}: ${l.art} – Streifgebiet erreicht ${n} Wegfelder`); continue; }
    const noetig = wd + aggro + RESERVE, d = wegab(x, y, noetig + 1); if (d < noetig) fehler.push(`${z.name}: ${l.art} bei ${x}|${y} – Weg ${d.toFixed(1)} Felder, nötig ${noetig}`); } }
console.log(`\nWege sind sicher: ${geprueft} Gegner geprüft, ${aus} bewusste Ausnahmen (welt/wegsicher_ausnahmen.json)`);
check(!fehler.length, `kein Gegner erreicht mit Wandern + Aggro + ${RESERVE} einen Weg (${fehler.length} Verstöße)`, fehler);
check(!streif.length, "kein Streifgebiet erreicht mit Aggro + Reserve einen Weg", [...new Set(streif)]);
check(AUS.every((a) => a.grund && a.grund.length > 10), "jede Ausnahme hat einen Grund");
console.log(ok ? "\nWege sind sicher: alles in Ordnung" : "\nWege sind sicher: FEHLER"); process.exit(ok ? 0 : 1);
