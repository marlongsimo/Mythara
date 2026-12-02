/*
 * Riftmere – Teleport-Streuung (Schutz gegen Bots, Nutzer 02.12.; shared/sim.ts ankunftStreuen, server welt.ts/index.ts):
 *  – jeder Teleport (Wegstein, Splitternetz, Reise-Schmuck, Heim, Wachtsiegel, Freund) landet zufällig im Bereich 4 × 6 Felder um die Ankunft
 *  – nur begehbare Felder (kein Fels, kein Wasser, keine Wand), nicht auf einem Wesen, außer Reichweite der Gegner
 *  – ist der Bereich blockiert, das nächste freie Feld; viele Sprünge ergeben mehrere verschiedene Felder
 * Geprüft auf der echten Weltkarte an allen Zielen (alte Wegstein-Ziele, Splittersteine, Amulett der Wacht, Heim).
 * Aufruf: node test/teleport-streuen.test.mjs
 */
import { build } from "esbuild"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { unlinkSync } from "node:fs";
const datei = join(tmpdir(), `riftmere-streuen-${process.pid}.mjs`);
await build({ stdin: { contents: 'export * from "./shared/sim"; export * from "./shared/config"; export * from "./shared/karte"; export { KARTEN, FEIN } from "./shared/karten"; export { WEGSTEIN_ZIELE, HEIM } from "./shared/wegstein"; export { SPLITTERSTEINE, steinGesetzt } from "./shared/splitternetz"; export { REISE_SCHMUCK } from "./shared/schmuck";',
  resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: datei, logLevel: "error" });
const M = await import(datei); unlinkSync(datei);
let f = 0; const check = (ok, t) => { console.log((ok ? "✓ " : "✗ ") + t); if (!ok) f++; return ok; };
M.setzeKarte(M.KARTEN.welt, M.FEIN); const U = M.KARTEN.welt.ursprung, sim = M.Sim.welt(7, undefined, true); sim.ursprung = [U[0], U[1]];
const gegner = () => sim.wesen.filter((w) => !w.tot && !w.held && w.team !== 0 && M.MONSTER[w.typ] && M.MONSTER[w.typ].aggressiv !== false);
const reich = (w) => (M.MONSTER[w.typ].aggroReich ?? w.lagerAggro ?? M.K.AGGRO);
const ziele = [{ name: "Heim", ...M.HEIM }, ...M.WEGSTEIN_ZIELE.map((z) => ({ name: "Wegstein " + z.id, x: z.x, y: z.y })), ...M.SPLITTERSTEINE.filter(M.steinGesetzt).map((z) => ({ name: "Splitterstein " + z.id, x: z.x, y: z.y })),
  ...Object.values(M.REISE_SCHMUCK).flatMap((R) => R.ziele.flatMap((z) => [{ name: "Amulett " + z.id, x: z.x, y: z.y }, ...(z.ausgebaut ? [{ name: "Amulett " + z.id + " (Burg)", x: z.ausgebaut.x, y: z.ausgebaut.y }] : [])]))];
console.log(`\n${ziele.length} Ziele, je 300 Sprünge`);
let zufall = 12345; const rnd = () => ((zufall = (zufall * 1103515245 + 12345) % 2147483648) / 2147483648);
for (const z of ziele) { const p = { x: z.x - U[0], y: z.y - U[1] }, ci = Math.floor(p.x), cj = Math.floor(p.y), G = gegner(), felder = new Set(); let ausserhalb = 0, schlecht = 0;
  for (let k = 0; k < 300; k++) { const q = sim.ankunftStreuen(p, rnd), i = Math.floor(q.x), j = Math.floor(q.y); felder.add(i + "," + j);
    if (i < ci - 2 || i > ci + 1 || j < cj - 3 || j > cj + 2) ausserhalb++;
    if (!M.begehbar(q.x, q.y) || G.some((w) => Math.hypot(w.x - q.x, w.y - q.y) <= reich(w))) schlecht++; }
  check(ausserhalb === 0 && schlecht === 0 && felder.size >= 3, `${z.name}: alle im Bereich 4 × 6, begehbar, außer Gegner-Reichweite – ${felder.size} verschiedene Felder`); }

console.log("\nBlockiert und Randfälle");
{ const z = M.HEIM, p = { x: z.x - U[0], y: z.y - U[1] }, ci = Math.floor(p.x), cj = Math.floor(p.y);
  /* ein Gegner mitten in den Bereich: kein Feld in seiner Reichweite, notfalls außerhalb des Bereichs */
  const art = Object.keys(M.MONSTER).find((a) => M.MONSTER[a].aggressiv !== false && !M.MONSTER[a].aggroReich && M.MONSTER[a].lp < 200);
  const w = sim.angreifer(art, { x: ci + 0.5, y: cj + 0.5 }, 0); w.lagerAggro = 6; let schlecht = 0, aussen = 0;
  for (let k = 0; k < 100; k++) { const q = sim.ankunftStreuen(p, rnd); if (!M.begehbar(q.x, q.y) || Math.hypot(w.x - q.x, w.y - q.y) <= 6) schlecht++; if (Math.floor(q.x) < ci - 2 || Math.floor(q.x) > ci + 1 || Math.floor(q.y) < cj - 3 || Math.floor(q.y) > cj + 2) aussen++; }
  check(schlecht === 0 && aussen === 100, `Gegner (${art}, Reichweite 6) im Bereich: das nächste freie Feld außerhalb, nie in seiner Reichweite`);
  w.tot = true; sim.wesen = sim.wesen.filter((x) => x !== w); }
{ /* im Wasser oder Fels: trotzdem ein begehbares Feld */ let p = null; for (let j = 100; j < M.KH - 100 && !p; j += 7) for (let i = 100; i < M.KB - 100; i += 7) if (M.fels(i, j) && M.fels(i - 1, j) && M.fels(i + 1, j)) { p = { x: i + 0.5, y: j + 0.5 }; break; }
  const q = p && sim.ankunftStreuen(p, rnd); check(Boolean(q && M.begehbar(q.x, q.y)), `Ankunft in einer Wand (${p && p.x}|${p && p.y}): landet auf begehbarem Feld (${q && q.x}|${q && q.y})`); }
{ /* der Held betritt die Kampfwelt genau an der gestreuten Stelle (sie ist frei) */ const p = { x: M.HEIM.x - U[0], y: M.HEIM.y - U[1] }; let gleich = 0;
  for (let k = 0; k < 20; k++) { const q = sim.ankunftStreuen(p, rnd), id = sim.beitreten("schildwaechter", 0, q), h = sim.nach(id); if (h.x === q.x && h.y === q.y) gleich++; sim.wesen = sim.wesen.filter((x) => x !== h); }
  check(gleich === 20, `Kampfwelt betreten: der Held steht genau auf dem gewürfelten Feld (${gleich}/20) – Browser und Server zeigen dieselbe Stelle`); }
console.log(f ? `\nTeleport-Streuung: ${f} FEHLER` : "\nTeleport-Streuung: alles in Ordnung"); process.exit(f ? 1 : 0);
