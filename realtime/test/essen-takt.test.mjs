/*
 * Riftmere – Essen und Trinken kosten im Kampf Takte (Wunsch des Nutzers 1.12.; shared/sim.ts angriffVerzoegern):
 *  – der nächste Angriff des Helden verschiebt sich um 3 Kampf-Ticks (1,5 s), das Ziel bleibt, danach geht es von selbst weiter
 *  – Essen und Trank im selben Takt: die Verzögerung zählt einmal (max, nicht addiert); ist der Angriff ohnehin später, ändert sich nichts
 * Die Sperren (Essen 1 Bissen je 3 Ticks, Trank eigene 3 Ticks nur im Kampf) prüft splitterbinden-welt.test.mjs am echten Server.
 * Aufruf: node test/essen-takt.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const AUS = join(tmpdir(), `riftmere-essen-takt-${process.pid}.mjs`);
await build({ stdin: { contents: `export { Sim, angriffVerzoegern, ESSEN_TICKS } from "./shared/sim.ts"; export { TICK } from "./shared/kampfwerte.ts"; export { DT } from "./shared/config.ts";`, resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" },
  bundle: true, platform: "node", format: "esm", outfile: AUS, logLevel: "error" });
const { Sim, angriffVerzoegern, ESSEN_TICKS, TICK, DT } = await import(AUS); unlinkSync(AUS);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; };
/* wie sim.test.mjs: ein Held, ein Gegner daneben, alle anderen weg */
function duell(seed) { const s = new Sim("schildwaechter", seed), h = s.ich, m = s.wesen.find((w) => !w.held); for (const w of s.wesen) if (!w.held && w !== m) w.tot = true; s.monsterZahl = 1;
  h.x = 12.5; h.y = 5.5; h.ruhe = 0; m.x = 13.7; m.y = 5.5; m.heim = { x: m.x, y: m.y }; m.gruppe = 99; m.lp = m.max = 1e9; return { s, h, m }; }
/** Zeitpunkte (Simulationszeit), zu denen der Gegner Leben verliert = Treffer des Helden */
function schlaege(s, m, bis, nachher) { const t = []; let lp = m.lp; while (s.zeit < bis) { s.schritt(); if (m.lp < lp) { t.push(s.zeit); if (nachher) nachher(t.length); } lp = m.lp; } return t; }

check(ESSEN_TICKS === 3 && Math.abs(ESSEN_TICKS * TICK - 1.5) < 1e-9, `3 Kampf-Ticks = 1,5 s (TICK ${TICK})`);
{ /* ohne Essen: der übliche Abstand zwischen zwei Schlägen */
  const { s, h, m } = duell(5); h.zielId = m.id; const t = schlaege(s, m, 30); const abst = t.slice(1).map((x, i) => x - t[i]), takt = Math.min(...abst);
  check(t.length >= 4, `der Held schlägt von selbst weiter (${t.length} Treffer in 30 s, Abstand ${takt.toFixed(2)} s)`);
  /* mit Essen direkt nach dem zweiten Schlag: der nächste kommt frühestens 1,5 s später, das Ziel bleibt */
  const b = duell(5); b.h.zielId = b.m.id; let zielDanach = null;
  const t2 = schlaege(b.s, b.m, 30, (n) => { if (n === 2) { angriffVerzoegern(b.h); zielDanach = b.h.zielId; } });
  const lücke = t2[2] - t2[1];
  check(zielDanach === b.m.id && b.h.zielId === b.m.id, "das Ziel bleibt (kein neues Anklicken)");
  check(lücke >= Math.max(takt, ESSEN_TICKS * TICK) - DT - 1e-6, `nach dem Essen: nächster Schlag nach ${lücke.toFixed(2)} s (üblich ${takt.toFixed(2)} s, mindestens 1,5 s)`);
  check(t2.length >= 4, `danach geht es von selbst weiter (${t2.length} Treffer)`);
  /* Essen und Trank im selben Takt: einmal, nicht addiert */
  const c = duell(5); c.h.cdA = 0.2; angriffVerzoegern(c.h); const einmal = c.h.cdA; angriffVerzoegern(c.h); check(c.h.cdA === einmal && Math.abs(einmal - (1.5 - DT / 2)) < 1e-9, `zweimal im selben Takt: ${einmal.toFixed(3)} s, nicht ${(2 * einmal).toFixed(3)}`);
  /* ist der Angriff ohnehin später (langsame Waffe), verschiebt das Essen nichts */
  c.h.cdA = 2.4; angriffVerzoegern(c.h); check(c.h.cdA === 2.4, "Rest schon länger als 3 Ticks: bleibt (max, nicht addiert)");
  }
console.log(f ? `\nEssen und Trank im Kampf: ${f} FEHLER` : "\nEssen und Trank im Kampf: alles in Ordnung"); process.exit(f ? 1 : 0);
